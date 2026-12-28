//! [`CachedDidResolver`] — bridges the Affinidi DID resolver cache SDK to
//! [`ProofPurposeResolver`], so [`Verifier`](crate::affinidi::Verifier) can verify proofs
//! against keys published in real DID documents (`did:web`, `did:webvh`,
//! `did:peer`, `did:key`, `did:jwk`, …) rather than only against
//! locally-derivable `did:key:`s.
//!
//! ```rust,ignore
//! use std::sync::Arc;
//! use affinidi_did_resolver_cache_sdk::{config::DIDCacheConfigBuilder, DIDCacheClient};
//! use trust_tasks_proof::affinidi::{Verifier, CachedDidResolver};
//!
//! let client = DIDCacheClient::new(DIDCacheConfigBuilder::default().build()).await?;
//! let resolver = Arc::new(CachedDidResolver::new(Arc::new(client)));
//! let verifier = Verifier::with_resolver(resolver);
//! ```
//!
//! ## What's resolved
//!
//! The adapter handles every DID method the resolver cache supports in
//! its local mode (`did:key`, `did:peer`, `did:jwk`, `did:web`, …; see
//! [`affinidi_did_resolver_cache_sdk::DIDMethod`] for the canonical
//! list). For each resolved DID document it:
//!
//! 1. requires the document's `id` to be the DID the verification method
//!    names, and the method's `controller` to be that same DID;
//! 2. requires the method to be listed — by absolute DID URL, by a
//!    `#fragment` relative to the document id, or embedded — under the
//!    verification relationship the proof's `proofPurpose` names
//!    ([`ProofPurposeResolver`]). A key listed only under `keyAgreement`,
//!    under another relationship, or only under `verificationMethod` is
//!    refused;
//! 3. decodes its public key from `publicKeyMultibase` **or**
//!    `publicKeyJwk`, to determine both the key type and raw key bytes.
//!
//! ## Key types
//!
//! Ed25519, X25519, P-256, P-384 and secp256k1 always; with the `ml-dsa`
//! feature, ML-DSA-44, ML-DSA-65 and ML-DSA-87 too — a `mldsa-44-pub`,
//! `mldsa-65-pub` or `mldsa-87-pub` Multikey (multicodec `0x1210`, `0x1211`,
//! `0x1212`), or an RFC 9964 AKP `publicKeyJwk` whose `alg` names the
//! parameter set. The resolved key carries its parameter set, and the
//! cryptosuite accepts only its own: an `mldsa65-*` proof made with an
//! ML-DSA-44 key, or the reverse, is refused before any signature is checked.
//! Without the feature an ML-DSA key is refused as an unsupported multicodec.
//!
//! `CachedDidResolver` deliberately does **not** implement the upstream
//! [`VerificationMethodResolver`] trait, which carries no purpose and so
//! could only accept a key listed under *any* relationship. A caller
//! verifying through `DataIntegrityProof::verify` passes
//! [`PurposeBound::new(&resolver, purpose)`](super::PurposeBound), which
//! implements that trait for one proof's purpose.
//!
//! ## Where resolution may go
//!
//! Resolving `did:web`, `did:webvh`, `did:webs` or `did:scid` fetches from a
//! host the DID names — and the DID comes from the document being verified,
//! so whoever sent it chooses where this resolver sends requests. Two limits
//! apply to every resolution:
//!
//! * **A deadline** — [`DEFAULT_RESOLUTION_TIMEOUT`] unless
//!   [`CachedDidResolver::with_timeout`] sets another. A resolution that has
//!   not finished by then fails, however many fetches it involves.
//! * **A host policy** — a DID whose host is `localhost`, a loopback,
//!   private-network, link-local, shared-address or unspecified IP literal is
//!   refused before the client is called.
//!   [`CachedDidResolver::allow_private_hosts`] lifts that (local development,
//!   or DID hosts on a trusted private network), and
//!   [`CachedDidResolver::with_host_filter`] adds an allow-list of your own.
//!   This screens what the DID *names*; a public hostname that resolves to a
//!   private address is the client's to refuse, which the SDK's
//!   `DIDCacheConfigBuilder::with_host_policy` does by default.
//!
//! ## A key newer than the cached document
//!
//! An issuer that adds a signing key, or gives one it has a new role, and uses
//! it at once is refused by every consumer whose cached copy of its document
//! is older. [`CachedDidResolver::with_refresh`] lets the
//! [`Verifier`](crate::affinidi::Verifier) resolve that document again, past
//! the cache, before it refuses the proof:
//!
//! * only when the copy came from the cache and does not list the method under
//!   the proof's purpose, or does not have it at all. A bad signature, or a
//!   key the document marks as revoked or expired, causes no new resolution;
//! * at most once for a document, and once an interval for a DID, whether the
//!   resolution succeeds or not. A sender naming methods that do not exist
//!   causes no more than that, and one that hangs up does not stop it;
//! * for a fixed number of DIDs at the same time. A proof over that number is
//!   refused without a new resolution;
//! * for did:scid, from the source the client last verified for the identity,
//!   never from a `?src=` in the proof. A client that has no source for it,
//!   as one that uses a cache server, does not resolve it again;
//! * within the deadline and the host policy above. When it fails, the cached
//!   copy stays and the proof is refused for the reason it had.
//!
//! The limit belongs to the resolver and its clones. Make one and keep it: a
//! new one for each request would forget what the last one did. A client that
//! uses a cache server gets that server's answer, which may be a cached one
//! too ([`DIDCacheClient::answered_by_cache_server`]).
//!
//! ## What isn't (yet)
//!
//! * SLH-DSA, and any other key type not listed above.

use std::net::{IpAddr, Ipv4Addr, Ipv6Addr};
use std::sync::Arc;
use std::time::{Duration, SystemTime};

use affinidi_crypto::KeyType;
#[allow(unused_imports)] // doc links
use affinidi_data_integrity::VerificationMethodResolver;
use affinidi_data_integrity::{DataIntegrityError, ResolvedKey};
use affinidi_did_common::verification_method::{VerificationMethod, VerificationRelationship};
use affinidi_did_common::Document;

use super::purpose::{
    is_quantum_resistant_codec, verification_method_not_listed, verification_method_unavailable,
};
use super::refresh::RefreshLimit;
use affinidi_did_resolver_cache_sdk::{DIDCacheClient, DIDMethod};
use affinidi_encoding::{ED25519_PUB, P256_PUB, P384_PUB, SECP256K1_PUB, X25519_PUB};
#[cfg(feature = "ml-dsa")]
use affinidi_encoding::{ML_DSA_44_PUB, ML_DSA_65_PUB, ML_DSA_87_PUB};
use async_trait::async_trait;

use super::purpose::{split_vm, ProofPurpose, ProofPurposeResolver};

/// How long one resolution may take, unless
/// [`CachedDidResolver::with_timeout`] says otherwise.
pub const DEFAULT_RESOLUTION_TIMEOUT: Duration = Duration::from_secs(10);

/// An interval for [`CachedDidResolver::with_refresh`]: how long a DID that was
/// resolved again is not resolved again once more. A sender that names methods
/// which do not exist can keep a key added meanwhile unknown for this long.
pub const DEFAULT_REFRESH_INTERVAL: Duration = Duration::from_secs(30);

/// A caller-supplied predicate over the host a DID names; see
/// [`CachedDidResolver::with_host_filter`].
type HostFilter = Arc<dyn Fn(&str) -> bool + Send + Sync>;

/// A [`ProofPurposeResolver`] that delegates DID resolution to the Affinidi DID resolver cache, then walks
/// the resulting DID document to pull out the named verification method's
/// key material.
///
/// Every resolution has a deadline ([`DEFAULT_RESOLUTION_TIMEOUT`], or
/// [`Self::with_timeout`]) and a host policy: a DID naming `localhost` or a
/// loopback, private-network or link-local address is refused before the
/// client is called ([`Self::allow_private_hosts`] opts out), and
/// [`Self::with_host_filter`] restricts resolution to the hosts it accepts.
#[derive(Clone)]
pub struct CachedDidResolver {
    client: Arc<DIDCacheClient>,
    timeout: Duration,
    allow_private_hosts: bool,
    host_filter: Option<HostFilter>,
    refresh: Option<Arc<RefreshLimit>>,
}

impl CachedDidResolver {
    /// Wrap a configured [`DIDCacheClient`], with
    /// [`DEFAULT_RESOLUTION_TIMEOUT`] and the default host policy (DIDs
    /// naming a loopback or private host are refused).
    pub fn new(client: Arc<DIDCacheClient>) -> Self {
        Self {
            client,
            timeout: DEFAULT_RESOLUTION_TIMEOUT,
            allow_private_hosts: false,
            host_filter: None,
            refresh: None,
        }
    }

    /// The deadline for one resolution. A zero duration is raised to one
    /// millisecond rather than taken as "no deadline".
    pub fn with_timeout(mut self, timeout: Duration) -> Self {
        self.timeout = timeout.max(Duration::from_millis(1));
        self
    }

    /// Accept DIDs naming `localhost` or a loopback, private-network or
    /// link-local address. Off by default: those hosts are this machine and
    /// its network, which a sender should not be able to point the verifier
    /// at. Turn it on for local development, or where the DID hosts are
    /// trusted and private. The client's own host policy
    /// (`DIDCacheConfigBuilder::with_host_policy`) applies independently.
    pub fn allow_private_hosts(mut self, allow: bool) -> Self {
        self.allow_private_hosts = allow;
        self
    }

    /// Resolve only DIDs whose host `filter` accepts — an allow-list of the
    /// hosts this deployment expects to meet. The host is passed lowercased,
    /// without port, brackets or path. It applies to DIDs that name a host;
    /// `did:key`, `did:peer` and `did:jwk` resolve locally and are not
    /// screened. Runs after the private-host check.
    pub fn with_host_filter<F>(mut self, filter: F) -> Self
    where
        F: Fn(&str) -> bool + Send + Sync + 'static,
    {
        self.host_filter = Some(Arc::new(filter));
        self
    }

    /// Before a proof is refused because the cached document does not list its
    /// verification method for its purpose, resolve the document again past
    /// the cache, at most once an `interval` for one DID (the module docs say
    /// when). That runs in a tokio task of its own. Off by
    /// default; [`DEFAULT_REFRESH_INTERVAL`] suits most consumers. An interval
    /// under a second is raised to one.
    ///
    /// Clones share the limit. Keep one resolver for all requests.
    pub fn with_refresh(mut self, interval: Duration) -> Self {
        let interval = interval.max(Duration::from_secs(1));
        self.refresh = Some(Arc::new(RefreshLimit::new(interval)));
        self
    }

    /// The host policy, applied before any resolution.
    fn check_host(&self, did: &str) -> Result<(), DataIntegrityError> {
        let Some(host) = did_host(did) else {
            return Ok(());
        };
        if !self.allow_private_hosts && is_non_public_host(&host) {
            return Err(DataIntegrityError::Resolver(
                "the verificationMethod's DID names a host this resolver does not contact"
                    .to_string(),
            ));
        }
        if let Some(filter) = &self.host_filter {
            if !filter(&host) {
                return Err(DataIntegrityError::Resolver(
                    "the verificationMethod's DID names a host this resolver does not contact"
                        .to_string(),
                ));
            }
        }
        Ok(())
    }

    /// Borrow the underlying cache client (useful for sharing the same
    /// resolver between, say, the proof verifier and a DIDComm secrets
    /// resolver).
    pub fn client(&self) -> &Arc<DIDCacheClient> {
        &self.client
    }

    /// Resolve `vm` if the DID naming it lists it under `purpose`.
    async fn resolve_for(
        &self,
        vm: &str,
        purpose: ProofPurpose,
    ) -> Result<ResolvedKey, DataIntegrityError> {
        let (did, _) = split_vm(vm)?;
        let (doc, cached) = self.resolve_document(did).await?;
        let method = authorised_method(&doc, did, vm, purpose, cached)?;

        // Multikey `publicKeyMultibase` or `publicKeyJwk`.
        let (codec, public_key_bytes) = method.decode_public_key().map_err(|e| {
            DataIntegrityError::Resolver(format!("decode the verificationMethod's key: {e}"))
        })?;
        let key_type = codec_to_key_type(codec).ok_or_else(|| {
            DataIntegrityError::Resolver(format!(
                "unsupported multicodec 0x{codec:x} on the verificationMethod"
            ))
        })?;
        Ok(ResolvedKey::new(key_type, public_key_bytes))
    }
}

impl CachedDidResolver {
    /// The controller document of `did`, through the cache, within the
    /// timeout, and whether it came from the cache. A fetch that fails or does
    /// not finish is [`verification_method_unavailable`]: the key was not obtained, which
    /// is `indeterminate`, not a refuted proof (SPEC §4.7.4).
    async fn resolve_document(&self, did: &str) -> Result<(Document, bool), DataIntegrityError> {
        self.check_host(did)?;
        let resolved = tokio::time::timeout(self.timeout, self.client.resolve(did))
            .await
            .map_err(|_| {
                verification_method_unavailable(
                    "resolving the verificationMethod's DID did not finish in time",
                )
            })?
            .map_err(|e| {
                verification_method_unavailable(format!(
                    "resolve the verificationMethod's DID: {e}"
                ))
            })?;
        Ok((resolved.doc, resolved.cache_hit))
    }
}

#[async_trait]
impl ProofPurposeResolver for CachedDidResolver {
    async fn resolve_vm_for_purpose(
        &self,
        vm: &str,
        purpose: ProofPurpose,
    ) -> Result<ResolvedKey, DataIntegrityError> {
        self.resolve_for(vm, purpose).await
    }

    /// Read from the cached resolution the members were verified against
    /// (the cache answers the same document within its lifetime).
    async fn quantum_resistant_methods(
        &self,
        issuer: &str,
        purpose: ProofPurpose,
    ) -> Result<Vec<String>, DataIntegrityError> {
        let (doc, _) = self.resolve_document(issuer).await?;
        let did = &*affinidi_did_common::scid::strip_scid_src(issuer);
        if doc.id.as_str() != did {
            return Err(DataIntegrityError::Resolver(
                "the resolved DID document's id is not the issuer".to_string(),
            ));
        }
        let absolute = |id: &str| match id.strip_prefix('#') {
            Some(fragment) => format!("{issuer}#{fragment}"),
            None => id.to_string(),
        };
        let mut methods = Vec::new();
        for entry in relationship(&doc, purpose) {
            let method = match entry {
                VerificationRelationship::VerificationMethod(m) => Some((**m).clone()),
                VerificationRelationship::Reference(id) => {
                    let id = absolute(id);
                    doc.verification_method
                        .iter()
                        .find(|m| absolute(m.id.as_str()) == id)
                        .cloned()
                }
                // `VerificationRelationship` is non-exhaustive: a form this
                // crate does not know names no key it can read.
                _ => None,
            };
            // Only the issuer's own methods can make a member (§4.7.4 item 3).
            let Some(method) = method.filter(|m| m.controller.as_str() == did) else {
                continue;
            };
            // A key this resolver cannot decode is not counted; one it can,
            // of a quantum-resistant type, is — whatever features are on.
            if method
                .decode_public_key()
                .is_ok_and(|(codec, _)| is_quantum_resistant_codec(codec))
            {
                methods.push(absolute(method.id.as_str()));
            }
        }
        Ok(methods)
    }

    /// Past the client's cache, where [`Self::with_refresh`] allows it.
    async fn refresh(&self, did: &str) -> bool {
        let Some(limit) = &self.refresh else {
            return false;
        };
        // A document made from the DID itself is never out of date.
        let method = did.split(':').nth(1).map(DIDMethod::try_from);
        if !method.is_some_and(|m| m.map_or(true, |m| m.is_mutable())) {
            return false;
        }
        // One did:scid identity, whatever locator it is named with. The proof
        // chose that locator, so the document comes from the one the client
        // last verified for the identity: the cached document's.
        let identity = affinidi_did_common::scid::strip_scid_src(did).into_owned();
        let target = if identity.starts_with("did:scid:") {
            let Some(src) = self.client.scid_sources().source(&identity) else {
                return false;
            };
            format!("{identity}?src={src}")
        } else {
            identity.clone()
        };
        if self.check_host(&target).is_err() {
            return false;
        }
        let (client, timeout) = (self.client.clone(), self.timeout);
        limit
            .run(&identity, async move {
                tokio::time::timeout(timeout, client.refresh(&target))
                    .await
                    .is_ok_and(|resolved| resolved.is_ok())
            })
            .await
    }
}

/// The host a DID fetches its document from, lowercased and without port,
/// brackets or path: `did:web:<host>…`, `did:webs:<host>…`,
/// `did:webvh:<scid>:<host>…`, or a `src=` locator (`did:scid`). `None` for a
/// DID that names no host.
fn did_host(did: &str) -> Option<String> {
    let (base, query) = match did.split_once('?') {
        Some((b, q)) => (b, Some(q)),
        None => (did, None),
    };
    let from_query = query.and_then(|q| {
        q.split('&')
            .find_map(|kv| kv.strip_prefix("src="))
            .map(|v| v.split('/').next().unwrap_or(v))
    });
    let mut parts = base.split(':');
    let authority = match (parts.next(), parts.next()) {
        (Some("did"), Some("web" | "webs")) => parts.next(),
        (Some("did"), Some("webvh")) => parts.nth(1),
        _ => None,
    };
    let raw = authority.or(from_query)?;
    let decoded = percent_decode(raw).to_ascii_lowercase();
    let host = if let Some(v6) = decoded.strip_prefix('[') {
        v6.split_once(']').map_or(v6, |(h, _)| h).to_string()
    } else {
        decoded.split(':').next().unwrap_or("").to_string()
    };
    (!host.is_empty()).then_some(host)
}

/// `%XX` decoding, enough for the `%3A` (port) and `%5B`/`%5D` (IPv6
/// brackets) a DID uses in its host; an invalid escape is kept as written.
fn percent_decode(s: &str) -> String {
    let bytes = s.as_bytes();
    let mut out = Vec::with_capacity(bytes.len());
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] == b'%'
            && i + 2 < bytes.len()
            && bytes[i + 1].is_ascii_hexdigit()
            && bytes[i + 2].is_ascii_hexdigit()
        {
            let hex = |c: u8| (c as char).to_digit(16).unwrap_or(0) as u8;
            out.push(hex(bytes[i + 1]) << 4 | hex(bytes[i + 2]));
            i += 3;
            continue;
        }
        out.push(bytes[i]);
        i += 1;
    }
    String::from_utf8_lossy(&out).into_owned()
}

/// `localhost` (and names under it), or an IP literal that is not a public
/// unicast address.
fn is_non_public_host(host: &str) -> bool {
    let host = host.trim_end_matches('.');
    if host == "localhost" || host.ends_with(".localhost") {
        return true;
    }
    match host.parse::<IpAddr>() {
        Ok(IpAddr::V4(ip)) => is_non_public_v4(ip),
        Ok(IpAddr::V6(ip)) => is_non_public_v6(ip),
        Err(_) => false,
    }
}

fn is_non_public_v4(ip: Ipv4Addr) -> bool {
    let [a, b, ..] = ip.octets();
    ip.is_loopback()
        || ip.is_private()
        || ip.is_link_local()
        || ip.is_unspecified()
        || ip.is_broadcast()
        || ip.is_documentation()
        || a == 0
        // 100.64.0.0/10, shared address space (carrier-grade NAT).
        || (a == 100 && (b & 0xc0) == 64)
        // 198.18.0.0/15, benchmarking.
        || (a == 198 && (b & 0xfe) == 18)
        || a >= 240
}

fn is_non_public_v6(ip: Ipv6Addr) -> bool {
    if let Some(v4) = ip.to_ipv4_mapped() {
        return is_non_public_v4(v4);
    }
    let first = ip.segments()[0];
    ip.is_loopback()
        || ip.is_unspecified()
        // fc00::/7, unique local.
        || (first & 0xfe00) == 0xfc00
        // fe80::/10, link-local.
        || (first & 0xffc0) == 0xfe80
}

/// The relationship list a purpose names.
fn relationship(doc: &Document, purpose: ProofPurpose) -> &[VerificationRelationship] {
    match purpose {
        ProofPurpose::AssertionMethod => &doc.assertion_method,
        ProofPurpose::Authentication => &doc.authentication,
        ProofPurpose::CapabilityInvocation => &doc.capability_invocation,
        ProofPurpose::CapabilityDelegation => &doc.capability_delegation,
    }
}

/// The verification method `vm` names in `doc`, provided `doc` is `did`'s
/// document, the relationship `purpose` names lists the method, and its
/// controller is `did`. Errors name the rule that failed, never the document or
/// its keys. A method a `cached` document does not list under `purpose` is
/// [`verification_method_not_listed`], unless the document marks it as ended.
fn authorised_method(
    doc: &Document,
    did: &str,
    vm: &str,
    purpose: ProofPurpose,
    cached: bool,
) -> Result<VerificationMethod, DataIntegrityError> {
    // A did:scid identity is the DID; a `?src=` locator on the reference is
    // only where to fetch its log, and its document lists keys under the bare
    // DID. Every other DID is compared exactly as given.
    let did = &*affinidi_did_common::scid::strip_scid_src(did);
    let vm = &*affinidi_did_common::scid::strip_scid_src(vm);
    if doc.id.as_str() != did {
        return Err(DataIntegrityError::Resolver(
            "the resolved DID document's id is not the verificationMethod's DID".to_string(),
        ));
    }
    // A reference is an absolute DID URL or a fragment relative to `did`.
    let names_vm = |id: &str| match id.strip_prefix('#') {
        Some(fragment) => {
            vm.strip_prefix(did).and_then(|rest| rest.strip_prefix('#')) == Some(fragment)
        }
        None => id == vm,
    };
    let embedded = |r: &VerificationRelationship| match r {
        VerificationRelationship::VerificationMethod(m) if names_vm(m.id.as_str()) => {
            Some((**m).clone())
        }
        _ => None,
    };

    // `Some(None)`: listed by reference; `Some(Some(m))`: embedded.
    let listed = relationship(doc, purpose).iter().find_map(|r| match r {
        VerificationRelationship::Reference(id) if names_vm(id) => Some(None),
        other => embedded(other).map(Some),
    });
    let method = match listed {
        None => {
            let refused =
                format!("verificationMethod is not listed under {purpose} in its DID document");
            // A key whose end the document states is not one it is behind on.
            let ended = doc
                .verification_method
                .iter()
                .filter(|m| names_vm(m.id.as_str()))
                .cloned()
                .chain(
                    [
                        &doc.assertion_method,
                        &doc.authentication,
                        &doc.capability_invocation,
                        &doc.capability_delegation,
                        &doc.key_agreement,
                    ]
                    .into_iter()
                    .flatten()
                    .filter_map(embedded),
                )
                .any(|m| has_ended(&m, affinidi_time::now()));
            return Err(if cached && !ended {
                verification_method_not_listed(refused)
            } else {
                DataIntegrityError::Resolver(refused)
            });
        }
        Some(Some(method)) => method,
        // A reference names a method defined in the document's
        // `verificationMethod` set. It is never resolved to a method embedded
        // under another relationship: that method is authorised for that
        // relationship only, and borrowing it here would let the purpose's
        // list vouch for a key defined for a different purpose.
        Some(None) => doc
            .verification_method
            .iter()
            .find(|m| names_vm(m.id.as_str()))
            .cloned()
            .ok_or_else(|| {
                DataIntegrityError::Resolver(
                    "verificationMethod is referenced but not defined under verificationMethod \
                     in its DID document"
                        .to_string(),
                )
            })?,
    };
    if method.controller.as_str() != did {
        return Err(DataIntegrityError::Resolver(
            "verificationMethod's controller is not the DID that names it".to_string(),
        ));
    }
    Ok(method)
}

/// Whether the document marks `method` as revoked, or as expired by `now`. An
/// `expires` that is not a time counts as passed.
fn has_ended(method: &VerificationMethod, now: SystemTime) -> bool {
    method.revoked.is_some()
        || method
            .expires
            .as_deref()
            .is_some_and(|at| affinidi_time::parse_rfc3339(at).map_or(true, |at| at <= now))
}

/// Map an `affinidi-encoding` public-key multicodec value to the
/// corresponding [`KeyType`]. Returns `None` for unrecognised codecs so
/// the caller can surface a typed `Resolver` error.
///
/// An AKP `publicKeyJwk` reaches here as the multicodec of the parameter set
/// its `alg` names (`affinidi-did-common` maps it), so one table serves both
/// encodings.
fn codec_to_key_type(codec: u64) -> Option<KeyType> {
    match codec {
        c if c == ED25519_PUB => Some(KeyType::Ed25519),
        c if c == X25519_PUB => Some(KeyType::X25519),
        c if c == P256_PUB => Some(KeyType::P256),
        c if c == P384_PUB => Some(KeyType::P384),
        c if c == SECP256K1_PUB => Some(KeyType::Secp256k1),
        #[cfg(feature = "ml-dsa")]
        c if c == ML_DSA_44_PUB => Some(KeyType::MlDsa44),
        #[cfg(feature = "ml-dsa")]
        c if c == ML_DSA_65_PUB => Some(KeyType::MlDsa65),
        #[cfg(feature = "ml-dsa")]
        c if c == ML_DSA_87_PUB => Some(KeyType::MlDsa87),
        _ => None,
    }
}

#[cfg(test)]
mod host_tests {
    use super::*;

    #[test]
    fn did_host_reads_each_method() {
        assert_eq!(
            did_host("did:web:example.com").as_deref(),
            Some("example.com")
        );
        assert_eq!(
            did_host("did:web:Example.COM%3A8443:users:alice").as_deref(),
            Some("example.com")
        );
        assert_eq!(
            did_host("did:webvh:QmScid:host.example:a").as_deref(),
            Some("host.example")
        );
        assert_eq!(
            did_host("did:webs:127.0.0.1%3A7676:Eaid").as_deref(),
            Some("127.0.0.1")
        );
        assert_eq!(
            did_host("did:web:%5B%3A%3A1%5D%3A80").as_deref(),
            Some("::1")
        );
        assert_eq!(
            did_host("did:scid:vh:1:QmScid?src=10.0.0.5%3A8000").as_deref(),
            Some("10.0.0.5")
        );
        assert_eq!(did_host("did:key:z6MkExample"), None);
        assert_eq!(did_host("did:peer:2.Ez6L"), None);
    }

    #[test]
    fn non_public_hosts() {
        for host in [
            "localhost",
            "api.localhost",
            "127.0.0.1",
            "10.1.2.3",
            "172.16.0.1",
            "192.168.1.1",
            "169.254.169.254",
            "100.64.0.1",
            "0.0.0.0",
            "::1",
            "::",
            "fd00::1",
            "fe80::1",
            "::ffff:127.0.0.1",
        ] {
            assert!(is_non_public_host(host), "{host}");
        }
        for host in [
            "example.com",
            "8.8.8.8",
            "2001:4860::8888",
            "localhost.example",
        ] {
            assert!(!is_non_public_host(host), "{host}");
        }
    }

    #[test]
    fn percent_decode_keeps_invalid_escapes() {
        assert_eq!(percent_decode("a%3Ab"), "a:b");
        assert_eq!(percent_decode("a%3"), "a%3");
        assert_eq!(percent_decode("a%zzb"), "a%zzb");
        assert_eq!(percent_decode("é%"), "é%");
    }
}
