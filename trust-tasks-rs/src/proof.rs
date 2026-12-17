//! W3C Data Integrity proof attached to a Trust Task document.
//!
//! Implements the shape required by SPEC.md §4.7. The proof object is
//! deliberately minimal — the framework does not constrain the cryptographic
//! suite, so unknown members are preserved via `extra` for forward
//! compatibility with future suites.
//!
//! # ⚠ This module models proof *structure* only
//!
//! This crate **does not** implement any Data Integrity cryptosuite. A
//! [`Proof`] that round-trips through serde tells you nothing about whether
//! the proof is valid — both a legitimately-signed proof and a fabricated
//! one parse to the same `Proof { … }`. Consumers that act on `proof`
//! presence without verifying it (the [`ProofVerifier`] seam below, or an
//! equivalent in a cryptosuite crate) are non-conforming per SPEC.md §7.2
//! item 7 and trivially vulnerable to forged-issuer attacks.
//!
//! The framework's `validate_basic`, `reject_with`, and `respond_with`
//! helpers deliberately do not touch `proof`. Verification belongs in a
//! cryptosuite-specific companion crate that plugs in through
//! [`ProofVerifier`].

use std::collections::BTreeMap;

use affinidi_time::Rfc3339Timestamp;
use serde::{Deserialize, Serialize};
use serde_json::Value;

use crate::document::TrustTask;

/// A W3C Data Integrity proof object as required by SPEC.md §4.7.
///
/// When present, the proof binds the document's content to the party
/// identified by the document's `issuer` member. Verification is the
/// responsibility of the caller — this crate models the structure but does not
/// implement any specific cryptosuite.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Proof {
    /// The proof type, typically `"DataIntegrityProof"`.
    #[serde(rename = "type")]
    pub proof_type: String,

    /// The cryptographic suite identifier, e.g. `"eddsa-rdfc-2022"`.
    pub cryptosuite: String,

    /// A URL identifying the verification material. Per SPEC.md §4.7, the
    /// `verificationMethod` MUST resolve to material controlled by the party
    /// identified by the document's `issuer` member.
    #[serde(rename = "verificationMethod")]
    pub verification_method: String,

    /// When the proof was created, as the proof carries it. The text is kept
    /// exactly, since the proof's signature covers it; the instant is
    /// [`Rfc3339Timestamp::system_time`].
    pub created: Rfc3339Timestamp,

    /// The relationship between the issuer and the assertion in the proof.
    #[serde(rename = "proofPurpose")]
    pub proof_purpose: String,

    /// The proof value, encoded according to the chosen cryptosuite.
    #[serde(rename = "proofValue")]
    pub proof_value: String,

    /// Any additional members carried by the proof (suite-specific or
    /// future-spec). Preserved on round-trip.
    #[serde(flatten)]
    pub extra: BTreeMap<String, Value>,
}

/// A document's `proof` member: one Data Integrity proof, or a **proof set**
/// — a non-empty array of them (SPEC.md §4.7, §4.7.4; VC Data Integrity
/// §2.1).
///
/// A set lets one document carry signatures by more than one key of its
/// `issuer`, typically a classical signature beside a quantum-resistant one.
/// Every member is an independent proof over the document with the whole
/// `proof` member removed; every member's verification method is the
/// `issuer`'s, and all carry the same `proofPurpose`. A consumer verifies
/// every member and the document's proof verifies only if all do — so code
/// that looks at proofs walks [`iter`](Self::iter), never just one.
///
/// Serialises as the bare object or the array it was read from. Reading an
/// empty array, or an array holding anything but a proof object, fails: the
/// framework makes that `malformedRequest`, never a document without a proof
/// (§4.7.4 item 1). For the same reason serialising an empty
/// [`Set`](Self::Set) fails rather than writing `[]`.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum ProofOrSet {
    /// A single proof object — the only form before framework 0.7.0.
    Single(Proof),
    /// A proof set: two or more proofs, or one held as an array. Must not be
    /// empty.
    Set(Vec<Proof>),
}

impl ProofOrSet {
    /// Every proof the member carries, in document order: the single proof,
    /// or each member of the set.
    pub fn iter(&self) -> std::slice::Iter<'_, Proof> {
        match self {
            ProofOrSet::Single(proof) => std::slice::from_ref(proof).iter(),
            ProofOrSet::Set(proofs) => proofs.iter(),
        }
    }

    /// Mutable access to every proof the member carries.
    pub fn iter_mut(&mut self) -> std::slice::IterMut<'_, Proof> {
        match self {
            ProofOrSet::Single(proof) => std::slice::from_mut(proof).iter_mut(),
            ProofOrSet::Set(proofs) => proofs.iter_mut(),
        }
    }

    /// How many proofs the member carries.
    pub fn len(&self) -> usize {
        match self {
            ProofOrSet::Single(_) => 1,
            ProofOrSet::Set(proofs) => proofs.len(),
        }
    }

    /// Whether this is an (invalid) empty set. A value read from a document
    /// never is.
    pub fn is_empty(&self) -> bool {
        self.len() == 0
    }

    /// Whether the member is written as an array.
    pub fn is_set(&self) -> bool {
        matches!(self, ProofOrSet::Set(_))
    }

    /// The proof, when the member is a single proof object.
    pub fn as_single(&self) -> Option<&Proof> {
        match self {
            ProofOrSet::Single(proof) => Some(proof),
            ProofOrSet::Set(_) => None,
        }
    }

    /// Every proof the member carries, as a vector.
    pub fn into_vec(self) -> Vec<Proof> {
        match self {
            ProofOrSet::Single(proof) => vec![proof],
            ProofOrSet::Set(proofs) => proofs,
        }
    }
}

impl From<Proof> for ProofOrSet {
    fn from(proof: Proof) -> Self {
        ProofOrSet::Single(proof)
    }
}

impl<'a> IntoIterator for &'a ProofOrSet {
    type Item = &'a Proof;
    type IntoIter = std::slice::Iter<'a, Proof>;

    fn into_iter(self) -> Self::IntoIter {
        self.iter()
    }
}

/// Why a proof set could not be built from a vector.
#[derive(Debug, Clone, PartialEq, Eq, thiserror::Error)]
#[error("a proof set must hold at least one proof (SPEC §4.7.4 item 1)")]
pub struct EmptyProofSet;

impl TryFrom<Vec<Proof>> for ProofOrSet {
    type Error = EmptyProofSet;

    /// A set of the given proofs; an empty vector is refused.
    fn try_from(proofs: Vec<Proof>) -> Result<Self, Self::Error> {
        if proofs.is_empty() {
            Err(EmptyProofSet)
        } else {
            Ok(ProofOrSet::Set(proofs))
        }
    }
}

impl Serialize for ProofOrSet {
    fn serialize<S: serde::Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        match self {
            ProofOrSet::Single(proof) => proof.serialize(serializer),
            ProofOrSet::Set(proofs) if proofs.is_empty() => {
                Err(serde::ser::Error::custom(EmptyProofSet))
            }
            ProofOrSet::Set(proofs) => proofs.serialize(serializer),
        }
    }
}

impl<'de> Deserialize<'de> for ProofOrSet {
    fn deserialize<D: serde::Deserializer<'de>>(deserializer: D) -> Result<Self, D::Error> {
        use serde::de::Error as _;
        // Decided by the JSON type rather than `#[serde(untagged)]`, so a
        // malformed member reports its own error instead of "did not match
        // any variant".
        match Value::deserialize(deserializer)? {
            value @ Value::Object(_) => Proof::deserialize(value)
                .map(ProofOrSet::Single)
                .map_err(D::Error::custom),
            Value::Array(members) if members.is_empty() => Err(D::Error::custom(EmptyProofSet)),
            Value::Array(members) => members
                .into_iter()
                .map(|member| {
                    if member.is_object() {
                        Proof::deserialize(member).map_err(D::Error::custom)
                    } else {
                        Err(D::Error::custom(
                            "every member of a proof set must be a proof object (SPEC §4.7.4 item 1)",
                        ))
                    }
                })
                .collect::<Result<Vec<_>, _>>()
                .map(ProofOrSet::Set),
            _ => Err(D::Error::custom(
                "proof must be a proof object or a non-empty array of them (SPEC §4.7)",
            )),
        }
    }
}

/// Plug-in seam for verifying a Trust Task document's `proof` member.
///
/// This crate intentionally implements **no** cryptosuites; verification
/// lives in companion crates (e.g. `trust-tasks-proof` with its `affinidi`
/// feature for the Affinidi Data Integrity stack). Consumer pipelines pick a verifier and
/// invoke it as part of their §7.2 validation step, alongside
/// [`crate::TrustTask::validate_basic`].
///
/// The trait is **async** — most verifiers need to resolve a
/// `verificationMethod` URI to verification material, which is naturally
/// I/O (DID resolution, JWKS fetch, …). Implementations that hold all
/// keys locally can simply `async`-no-op around their sync path.
///
/// A verifier MUST:
///
/// * Verify **every** proof when `proof` is a set ([`ProofOrSet::Set`]),
///   and succeed only if all verify (SPEC.md §4.7.4): one member that fails,
///   or names a suite the verifier does not implement, fails the document.
/// * Confirm the proof's `cryptosuite` matches an algorithm it implements;
///   reject otherwise with [`VerificationError::UnsupportedCryptosuite`].
/// * Resolve `verificationMethod` to verification material controlled by
///   the document's in-band `issuer` (SPEC.md §4.7, §4.8 paragraph 1).
/// * Validate the signature over the document with `proof` excluded per
///   the chosen Data Integrity suite's canonicalisation rules.
#[async_trait::async_trait]
pub trait ProofVerifier: Send + Sync {
    /// Verify `doc.proof` against `doc`'s content and `doc.issuer`.
    ///
    /// Returns `Ok(())` when the proof is valid. Implementations should
    /// match the spec's failure-mode taxonomy — see [`VerificationError`]
    /// variants — so the consumer pipeline can map to the right
    /// [`crate::StandardCode`] in its outbound `trust-task-error`
    /// response.
    async fn verify<P>(&self, doc: &TrustTask<P>) -> Result<(), VerificationError>
    where
        P: serde::Serialize + Send + Sync;

    /// Verify `received.proof` over the document **exactly as it arrived**.
    ///
    /// A signature covers the canonicalisation of the JSON the signer
    /// produced. [`verify`](Self::verify) has only a parsed `TrustTask<P>`
    /// to work from and must re-serialise it, which reproduces the signed
    /// document only when every member survives the round trip: a payload
    /// member `P` defaults rather than omits, a member `P` does not model,
    /// or a timestamp written `+00:00` or with a zero fraction all re-encode
    /// differently, and a genuine proof then fails. A consumer that still
    /// holds the received JSON should verify that —
    /// [`crate::ProofPolicy::VerifyReceived`] routes it here.
    ///
    /// The default parses `received` as a `TrustTask<Value>` and calls
    /// [`verify`](Self::verify), which keeps the payload exact but not the
    /// framework timestamps. A verifier that can work over the raw JSON
    /// should override it.
    async fn verify_received(&self, received: &Value) -> Result<(), VerificationError> {
        let doc: TrustTask<Value> = serde_json::from_value(received.clone()).map_err(|e| {
            VerificationError::MalformedProof(format!("received document is not a Trust Task: {e}"))
        })?;
        self.verify(&doc).await
    }
}

/// Reasons a [`ProofVerifier`] rejects a proof.
///
/// Mapping to [`crate::StandardCode`] for the wire:
/// [`VerificationMethodUnavailable`](Self::VerificationMethodUnavailable) →
/// [`crate::StandardCode::Indeterminate`] (SPEC.md §4.7.4); every other
/// variant → [`crate::StandardCode::ProofInvalid`]. The consumer composes the
/// `trust-task-error` response with that code per SPEC.md §7.2 item 7.
#[derive(Debug, thiserror::Error)]
pub enum VerificationError {
    /// The proof's `cryptosuite` is not implemented by this verifier.
    #[error("unsupported cryptosuite: {0}")]
    UnsupportedCryptosuite(String),

    /// The proof object is structurally invalid for the declared suite
    /// (missing required members, badly-encoded `proofValue`, etc.).
    #[error("malformed proof: {0}")]
    MalformedProof(String),

    /// The `verificationMethod` does not resolve to material controlled
    /// by the document's `issuer` — per SPEC.md §4.8 paragraph 1, the two
    /// MUST identify the same entity.
    #[error("verification method does not bind to document issuer: {0}")]
    IssuerMismatch(String),

    /// The signature did not verify over the canonicalised document.
    #[error("signature verification failed")]
    SignatureInvalid,

    /// A proof's verification method could not be obtained — the issuer's
    /// controller document could not be fetched in time, or the resolver was
    /// unreachable — so the proof was neither verified nor refuted. Reported
    /// as `indeterminate`, not `proofInvalid` (SPEC.md §4.7.4): the sender
    /// may retry. A method the issuer's document does not authorise is not
    /// this; that is a failed verification.
    #[error("verification method could not be obtained: {0}")]
    VerificationMethodUnavailable(String),

    /// Any other failure surfaced by the underlying cryptosuite
    /// implementation.
    #[error("proof verification failed: {0}")]
    Other(String),
}

/// Object-safe form of [`ProofVerifier`] used where a verifier must
/// be stored behind a trait object — for example, on a transport
/// binding's shared state (`Arc<dyn DynProofVerifier>`) — so the
/// concrete verifier type can be chosen at builder time rather than
/// being threaded through every generic parameter.
///
/// [`ProofVerifier::verify`] is generic over the payload type `P`,
/// which makes it not object-safe. `DynProofVerifier` erases that
/// parameter by operating on the JSON-form document
/// [`TrustTask<serde_json::Value>`]. That keeps the payload and the
/// timestamps' text exact, but the framework members are still re-serialised
/// (an unmodelled member of a modelled object, or a defaulted one, can
/// differ), so a holder of the received JSON should call
/// [`verify_received`](Self::verify_received) instead.
///
/// Use [`erase_verifier`] to wrap any concrete `ProofVerifier`.
#[async_trait::async_trait]
pub trait DynProofVerifier: Send + Sync {
    /// Verify `doc.proof` over the JSON-form document.
    async fn verify_json(
        &self,
        doc: &TrustTask<serde_json::Value>,
    ) -> Result<(), VerificationError>;

    /// Verify `received.proof` over the document exactly as it arrived —
    /// see [`ProofVerifier::verify_received`]. The default parses it and
    /// calls [`verify_json`](Self::verify_json).
    async fn verify_received(&self, received: &Value) -> Result<(), VerificationError> {
        let doc: TrustTask<Value> = serde_json::from_value(received.clone()).map_err(|e| {
            VerificationError::MalformedProof(format!("received document is not a Trust Task: {e}"))
        })?;
        self.verify_json(&doc).await
    }
}

/// Adapter wrapping any concrete [`ProofVerifier`] as a
/// [`DynProofVerifier`]. Produced by [`erase_verifier`].
pub struct ErasedVerifier<V>(pub V);

#[async_trait::async_trait]
impl<V: ProofVerifier + Send + Sync> DynProofVerifier for ErasedVerifier<V> {
    async fn verify_json(
        &self,
        doc: &TrustTask<serde_json::Value>,
    ) -> Result<(), VerificationError> {
        <V as ProofVerifier>::verify(&self.0, doc).await
    }

    async fn verify_received(&self, received: &Value) -> Result<(), VerificationError> {
        <V as ProofVerifier>::verify_received(&self.0, received).await
    }
}

/// A type-erased verifier is a [`ProofVerifier`], so one held as
/// `Arc<dyn DynProofVerifier>` can be handed to
/// [`ProofPolicy`](crate::ProofPolicy) — `ProofPolicy::VerifyReceived(&*arc,
/// &received)`.
#[async_trait::async_trait]
impl ProofVerifier for dyn DynProofVerifier {
    async fn verify<P>(&self, doc: &TrustTask<P>) -> Result<(), VerificationError>
    where
        P: serde::Serialize + Send + Sync,
    {
        let doc: TrustTask<Value> = serde_json::to_value(doc)
            .and_then(serde_json::from_value)
            .map_err(|e| {
                VerificationError::MalformedProof(format!("document is not a Trust Task: {e}"))
            })?;
        self.verify_json(&doc).await
    }

    async fn verify_received(&self, received: &Value) -> Result<(), VerificationError> {
        DynProofVerifier::verify_received(self, received).await
    }
}

/// Wrap a concrete [`ProofVerifier`] in an `Arc<dyn DynProofVerifier>`
/// so it can be stored on shared state — typically on a transport
/// binding's server-builder. The single-line version of:
///
/// ```rust,ignore
/// let verifier: Arc<dyn DynProofVerifier> =
///     Arc::new(ErasedVerifier(my_verifier));
/// ```
pub fn erase_verifier<V>(verifier: V) -> std::sync::Arc<dyn DynProofVerifier>
where
    V: ProofVerifier + Send + Sync + 'static,
{
    std::sync::Arc::new(ErasedVerifier(verifier))
}

#[cfg(test)]
mod proof_set_tests {
    use super::*;
    use serde_json::json;

    fn member(value: &str) -> Value {
        json!({
            "type": "DataIntegrityProof",
            "cryptosuite": "eddsa-jcs-2022",
            "verificationMethod": "did:key:z6Mk#z6Mk",
            "created": "2026-06-10T14:00:00Z",
            "proofPurpose": "authentication",
            "proofValue": value,
        })
    }

    #[test]
    fn a_single_proof_round_trips_as_an_object() {
        let proof: ProofOrSet = serde_json::from_value(member("zA")).unwrap();
        assert!(!proof.is_set());
        assert_eq!(proof.len(), 1);
        assert_eq!(serde_json::to_value(&proof).unwrap(), member("zA"));
    }

    #[test]
    fn a_proof_set_round_trips_as_an_array() {
        let set = json!([member("zA"), member("zB")]);
        let proof: ProofOrSet = serde_json::from_value(set.clone()).unwrap();
        assert!(proof.is_set());
        let values: Vec<_> = proof.iter().map(|p| p.proof_value.as_str()).collect();
        assert_eq!(values, ["zA", "zB"]);
        assert_eq!(serde_json::to_value(&proof).unwrap(), set);
    }

    #[test]
    fn a_one_member_array_stays_an_array() {
        let set = json!([member("zA")]);
        let proof: ProofOrSet = serde_json::from_value(set.clone()).unwrap();
        assert!(proof.is_set());
        assert_eq!(serde_json::to_value(&proof).unwrap(), set);
    }

    #[test]
    fn an_empty_or_non_object_set_is_refused() {
        for bad in [
            json!([]),
            json!([member("zA"), "zB"]),
            json!([[member("zA")]]),
            json!("zA"),
            json!(null),
        ] {
            assert!(
                serde_json::from_value::<ProofOrSet>(bad.clone()).is_err(),
                "{bad}"
            );
        }
        assert!(serde_json::to_value(ProofOrSet::Set(Vec::new())).is_err());
        assert_eq!(ProofOrSet::try_from(Vec::new()), Err(EmptyProofSet));
    }

    #[test]
    fn a_document_with_an_empty_proof_set_does_not_parse() {
        let doc = json!({
            "id": "a", "type": "https://trusttasks.org/spec/acl/grant/0.1",
            "payload": {}, "proof": []
        });
        assert!(serde_json::from_value::<TrustTask<Value>>(doc).is_err());
    }
}
