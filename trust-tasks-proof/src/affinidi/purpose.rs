//! [`ProofPurpose`] and [`ProofPurposeResolver`] — resolving a proof's
//! `verificationMethod` only when the issuer authorised it for the purpose
//! the proof declares.
//!
//! W3C Data Integrity verifies a proof against the verification relationship
//! its `proofPurpose` names (Controlled Identifiers v1.0 §3.3, *Retrieve
//! Verification Method*, steps 10 and 11): the method's `controller` must be
//! the controller document's id, and the document must list the method under
//! that relationship. A key the issuer published for key agreement, or
//! authorised only to authenticate, has not been authorised to make
//! assertions. The upstream [`VerificationMethodResolver`] trait carries no
//! purpose, so it cannot apply this rule; [`ProofPurposeResolver`] does.
//!
//! [`Verifier`](super::Verifier) resolves every proof through a
//! [`ProofPurposeResolver`]. A caller driving
//! [`DataIntegrityProof::verify`](affinidi_data_integrity::DataIntegrityProof::verify)
//! directly wraps its resolver in [`PurposeBound`] to get the same check.

use affinidi_crypto::KeyType;
use affinidi_data_integrity::{
    DataIntegrityError, DidKeyResolver, ResolvedKey, VerificationMethodResolver,
};
use async_trait::async_trait;

/// A verification relationship a signature can be made under — the values a
/// proof's `proofPurpose` may take.
///
/// `keyAgreement` is deliberately absent: a key-agreement key never
/// authorises a signature, so [`ProofPurpose::parse`] refuses it.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum ProofPurpose {
    /// `assertionMethod` — the issuer asserts the document's content.
    AssertionMethod,
    /// `authentication` — the signer proves control of the identifier.
    Authentication,
    /// `capabilityInvocation` — the signer invokes a capability.
    CapabilityInvocation,
    /// `capabilityDelegation` — the signer delegates a capability.
    CapabilityDelegation,
}

impl ProofPurpose {
    /// Every purpose a signature can carry.
    pub const ALL: [ProofPurpose; 4] = [
        ProofPurpose::AssertionMethod,
        ProofPurpose::Authentication,
        ProofPurpose::CapabilityInvocation,
        ProofPurpose::CapabilityDelegation,
    ];

    /// The `proofPurpose` value, which is also the DID-document property
    /// naming the relationship.
    pub fn as_str(&self) -> &'static str {
        match self {
            ProofPurpose::AssertionMethod => "assertionMethod",
            ProofPurpose::Authentication => "authentication",
            ProofPurpose::CapabilityInvocation => "capabilityInvocation",
            ProofPurpose::CapabilityDelegation => "capabilityDelegation",
        }
    }

    /// Parse a proof's `proofPurpose`. `keyAgreement`, an empty value, and
    /// any value naming no signing relationship are refused.
    pub fn parse(value: &str) -> Result<Self, DataIntegrityError> {
        match value {
            "assertionMethod" => Ok(ProofPurpose::AssertionMethod),
            "authentication" => Ok(ProofPurpose::Authentication),
            "capabilityInvocation" => Ok(ProofPurpose::CapabilityInvocation),
            "capabilityDelegation" => Ok(ProofPurpose::CapabilityDelegation),
            "keyAgreement" => Err(DataIntegrityError::MalformedProof(
                "proofPurpose keyAgreement never authorises a signature".to_string(),
            )),
            _ => Err(DataIntegrityError::MalformedProof(
                "proofPurpose names no signing verification relationship".to_string(),
            )),
        }
    }
}

impl std::fmt::Display for ProofPurpose {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.write_str(self.as_str())
    }
}

impl std::str::FromStr for ProofPurpose {
    type Err = DataIntegrityError;

    fn from_str(s: &str) -> Result<Self, Self::Err> {
        Self::parse(s)
    }
}

/// Resolves a verification method to its public key **only if** the DID
/// that controls it authorised it for `purpose`.
///
/// An implementation MUST refuse a method whose controller is not the DID
/// the method identifier names, and a method not listed under the
/// relationship `purpose` names (by reference, absolute or relative to the
/// document id, or embedded). [`CachedDidResolver`](super::CachedDidResolver)
/// does this against the resolved DID document; the impl for
/// [`DidKeyResolver`] applies `did:key`'s implicit relationships.
///
/// An implementation that could not obtain the controller document at all —
/// a timeout, an unreachable resolver — should say so with
/// [`verification_method_unavailable`], so the verifier reports
/// `indeterminate` rather than `proofInvalid` (SPEC.md §4.7.4).
#[async_trait]
pub trait ProofPurposeResolver: Send + Sync {
    /// Resolve `vm` (an absolute DID URL) for a proof declaring `purpose`.
    async fn resolve_vm_for_purpose(
        &self,
        vm: &str,
        purpose: ProofPurpose,
    ) -> Result<ResolvedKey, DataIntegrityError>;

    /// The verification methods, as absolute DID URLs, that `issuer`'s
    /// controller document lists under the relationship `purpose` names and
    /// whose key is of a quantum-resistant type (ML-DSA, SLH-DSA) — what the
    /// published-algorithm rule of SPEC.md §4.7.4 reads
    /// ([`Verifier::with_published_algorithm_rule`](super::Verifier::with_published_algorithm_rule)).
    /// Empty when it lists none.
    ///
    /// The default refuses: a resolver that cannot list a document's
    /// relationships must not let the rule pass unchecked.
    async fn quantum_resistant_methods(
        &self,
        issuer: &str,
        purpose: ProofPurpose,
    ) -> Result<Vec<String>, DataIntegrityError> {
        let _ = (issuer, purpose);
        Err(DataIntegrityError::Resolver(
            "this resolver cannot list an issuer's verification relationships, which the \
             published-algorithm rule needs"
                .to_string(),
        ))
    }

    /// Resolve `did`'s controller document again, past any cache, so that
    /// [`Self::resolve_vm_for_purpose`] answers from the new one. `false` when
    /// there is no new document to look at.
    ///
    /// [`Verifier`](super::Verifier) calls this at most once for a document,
    /// and only when a proof names a method the cached document does not list
    /// ([`verification_method_not_listed`]). Anyone can cause that, so an
    /// implementation MUST limit how often it resolves one DID again, and MUST
    /// keep the cached document when the new resolution fails.
    ///
    /// The default is `false`: the proof is refused on the document at hand.
    async fn refresh(&self, did: &str) -> bool {
        let _ = did;
        false
    }
}

#[async_trait]
impl<R: ProofPurposeResolver + ?Sized> ProofPurposeResolver for &R {
    async fn resolve_vm_for_purpose(
        &self,
        vm: &str,
        purpose: ProofPurpose,
    ) -> Result<ResolvedKey, DataIntegrityError> {
        (**self).resolve_vm_for_purpose(vm, purpose).await
    }

    async fn quantum_resistant_methods(
        &self,
        issuer: &str,
        purpose: ProofPurpose,
    ) -> Result<Vec<String>, DataIntegrityError> {
        (**self).quantum_resistant_methods(issuer, purpose).await
    }

    async fn refresh(&self, did: &str) -> bool {
        (**self).refresh(did).await
    }
}

#[async_trait]
impl<R: ProofPurposeResolver + ?Sized> ProofPurposeResolver for std::sync::Arc<R> {
    async fn resolve_vm_for_purpose(
        &self,
        vm: &str,
        purpose: ProofPurpose,
    ) -> Result<ResolvedKey, DataIntegrityError> {
        (**self).resolve_vm_for_purpose(vm, purpose).await
    }

    async fn quantum_resistant_methods(
        &self,
        issuer: &str,
        purpose: ProofPurpose,
    ) -> Result<Vec<String>, DataIntegrityError> {
        (**self).quantum_resistant_methods(issuer, purpose).await
    }

    async fn refresh(&self, did: &str) -> bool {
        (**self).refresh(did).await
    }
}

/// What [`verification_method_unavailable`] puts before its detail, so
/// [`is_verification_method_unavailable`] can recognise the error. Upstream
/// [`DataIntegrityError`] has one variant for every resolver failure.
const UNAVAILABLE_PREFIX: &str = "verification method unavailable: ";

/// A resolver error saying the verification method could not be **obtained**
/// — the controller document could not be fetched, or not in time — as
/// opposed to one the issuer does not authorise. The [`Verifier`](super::Verifier)
/// reports it as
/// [`VerificationError::VerificationMethodUnavailable`](trust_tasks_rs::VerificationError::VerificationMethodUnavailable),
/// which a consumer answers with `indeterminate` (SPEC.md §4.7.4).
pub fn verification_method_unavailable(detail: impl std::fmt::Display) -> DataIntegrityError {
    DataIntegrityError::Resolver(format!("{UNAVAILABLE_PREFIX}{detail}"))
}

/// Whether `err` was made by [`verification_method_unavailable`].
pub fn is_verification_method_unavailable(err: &DataIntegrityError) -> bool {
    matches!(err, DataIntegrityError::Resolver(m) if m.starts_with(UNAVAILABLE_PREFIX))
}

/// What [`verification_method_not_listed`] puts before its detail.
const NOT_LISTED_PREFIX: &str = "verification method not listed: ";

/// A resolver error saying that a **cached** controller document does not list
/// the verification method under the proof's purpose, or does not have it at
/// all: the issuer may have added it, or given it that role, since. The
/// [`Verifier`](super::Verifier) then asks for the document once more
/// ([`ProofPurposeResolver::refresh`]) before it refuses the proof.
///
/// Not for a method the document marks as revoked or expired, nor for a
/// document that was just fetched.
pub fn verification_method_not_listed(detail: impl std::fmt::Display) -> DataIntegrityError {
    DataIntegrityError::Resolver(format!("{NOT_LISTED_PREFIX}{detail}"))
}

/// Whether `err` was made by [`verification_method_not_listed`].
pub fn is_verification_method_not_listed(err: &DataIntegrityError) -> bool {
    matches!(err, DataIntegrityError::Resolver(m) if m.starts_with(NOT_LISTED_PREFIX))
}

/// Whether `codec` is the multicodec of a quantum-resistant signature key:
/// ML-DSA-44/65/87 or SLH-DSA-SHA2-128s. Read from the codec, not from
/// [`KeyType`], whose quantum-resistant variants exist only with the `ml-dsa`
/// feature — the published-algorithm rule must see such a key either way.
pub(crate) fn is_quantum_resistant_codec(codec: u64) -> bool {
    use affinidi_encoding::{ML_DSA_44_PUB, ML_DSA_65_PUB, ML_DSA_87_PUB, SLH_DSA_SHA2_128S_PUB};
    [
        ML_DSA_44_PUB,
        ML_DSA_65_PUB,
        ML_DSA_87_PUB,
        SLH_DSA_SHA2_128S_PUB,
    ]
    .contains(&codec)
}

/// `did:key` defines its relationships implicitly: the key the identifier
/// encodes is authorised for `authentication`, `assertionMethod`,
/// `capabilityInvocation` and `capabilityDelegation`, and its only
/// verification method is `did:key:<id>#<id>` — or `did:key:<id>#vm` for an
/// ML-DSA or SLH-DSA key (w3c-ccg/did-key-spec#78; the pre-#78 `#<id>` of
/// those is still accepted). An X25519 `did:key` is a key-agreement key and
/// signs for nothing.
#[async_trait]
impl ProofPurposeResolver for DidKeyResolver {
    async fn resolve_vm_for_purpose(
        &self,
        vm: &str,
        _purpose: ProofPurpose,
    ) -> Result<ResolvedKey, DataIntegrityError> {
        let (did, _) = split_vm(vm)?;
        if !did.starts_with("did:key:") {
            return Err(DataIntegrityError::Resolver(
                "verificationMethod is not a did:key".to_string(),
            ));
        }
        // The fragment did:key fixes for the key type: the key id, or `vm`
        // for ML-DSA / SLH-DSA.
        if affinidi_encoding::did_key::decode_vm(vm, true).is_err() {
            return Err(DataIntegrityError::Resolver(
                "verificationMethod is not the did:key's own key (fragment must repeat the key id, or be `vm` for an ML-DSA / SLH-DSA key)"
                    .to_string(),
            ));
        }
        let key = self.resolve_vm(vm).await?;
        if key.key_type == KeyType::X25519 {
            return Err(DataIntegrityError::Resolver(
                "a did:key X25519 key is authorised for keyAgreement only".to_string(),
            ));
        }
        Ok(key)
    }

    /// A `did:key` lists its one key under every signing relationship, so
    /// the rule asks for a member by that key exactly when it is
    /// quantum-resistant. Both the `#vm` fragment and the pre-#78 `#<id>`
    /// name it.
    async fn quantum_resistant_methods(
        &self,
        issuer: &str,
        _purpose: ProofPurpose,
    ) -> Result<Vec<String>, DataIntegrityError> {
        let Some(multikey) = issuer.strip_prefix("did:key:") else {
            return Err(DataIntegrityError::Resolver(
                "the issuer is not a did:key".to_string(),
            ));
        };
        let (codec, _) = affinidi_encoding::did_key::decode(issuer).map_err(|e| {
            DataIntegrityError::Resolver(format!("decode the issuer's did:key: {e}"))
        })?;
        if !affinidi_encoding::did_key::uses_vm_fragment(codec) {
            return Ok(Vec::new());
        }
        Ok(vec![
            format!("{issuer}#{}", affinidi_encoding::did_key::VM_FRAGMENT),
            format!("{issuer}#{multikey}"),
        ])
    }
}

/// An upstream [`VerificationMethodResolver`] bound to one proof's purpose,
/// for callers verifying through
/// [`DataIntegrityProof::verify`](affinidi_data_integrity::DataIntegrityProof::verify)
/// rather than through [`Verifier`](super::Verifier):
///
/// ```rust,ignore
/// check_proof_bounds(&proof)?;
/// let purpose = ProofPurpose::parse(&proof.proof_purpose)?;
/// proof.verify(&doc, &PurposeBound::new(&resolver, purpose), options).await?;
/// ```
///
/// Call [`check_proof_bounds`](super::check_proof_bounds) first, as
/// [`Verifier`](super::Verifier) does: `verify` decodes `proofValue` and a
/// `did:key` id at a cost that grows with the square of their length, before
/// it checks any signature.
pub struct PurposeBound<R> {
    resolver: R,
    purpose: ProofPurpose,
}

impl<R> PurposeBound<R> {
    /// Bind `resolver` to `purpose`.
    pub fn new(resolver: R, purpose: ProofPurpose) -> Self {
        Self { resolver, purpose }
    }

    /// The purpose every resolution is checked against.
    pub fn purpose(&self) -> ProofPurpose {
        self.purpose
    }
}

#[async_trait]
impl<R: ProofPurposeResolver> VerificationMethodResolver for PurposeBound<R> {
    async fn resolve_vm(&self, vm: &str) -> Result<ResolvedKey, DataIntegrityError> {
        self.resolver.resolve_vm_for_purpose(vm, self.purpose).await
    }
}

/// Split an absolute verification-method DID URL into its DID and fragment.
/// A relative reference, or a DID URL with no fragment, is not a
/// verification method a proof can name.
pub(crate) fn split_vm(vm: &str) -> Result<(&str, &str), DataIntegrityError> {
    match vm.split_once('#') {
        Some((did, fragment)) if did.starts_with("did:") && !fragment.is_empty() => {
            Ok((did, fragment))
        }
        _ => Err(DataIntegrityError::Resolver(
            "verificationMethod must be an absolute DID URL with a fragment".to_string(),
        )),
    }
}
