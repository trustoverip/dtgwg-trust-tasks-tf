//! [`sign_trust_task`] — the sign-side counterpart to the
//! [`Verifier`](super::Verifier).
//!
//! Produces documents that the stock [`Verifier`](super::Verifier)
//! accepts by construction: the proof is computed over the document with
//! the `proof` member removed (the same canonicalisation contract the
//! verify side applies), and the in-band `issuer` is checked *before*
//! signing to equal the DID of the signer's `verificationMethod` — the
//! §4.7/§4.8 issuer binding the verify side enforces. A document that
//! would fail its own round-trip is rejected at sign time rather than at
//! the consumer.
//!
//! Defaults match the reference ecosystem's signing profile:
//! `proofPurpose: authentication` — a Trust Task document's proof shows
//! that the party controlling the issuer identifier produced it, and
//! `assertionMethod` is reserved for keys a specification authorises to
//! attest — and the `eddsa-jcs-2022` cryptosuite. Both are applied here
//! whenever the caller does not choose, overriding the upstream and
//! signer-declared defaults so the emitted proof is deterministic.
//! Override either via [`SignOptions`]; a `proofPurpose` naming no signing
//! relationship (`keyAgreement`, or an unknown value) is refused.
//!
//! The signer's key must be listed under the chosen relationship in the
//! issuer's DID document, or the stock verifier refuses the proof.
//!
//! ```rust,ignore
//! use trust_tasks_proof::affinidi::{sign_trust_task, SignOptions};
//!
//! // `doc` is the Trust Task document as serde_json::Value, `issuer`
//! // already set to the DID the secret's verification method belongs to.
//! let signed = sign_trust_task(&doc, &secret, SignOptions::new()).await?;
//! assert!(signed.get("proof").is_some());
//! ```

use affinidi_data_integrity::crypto_suites::CryptoSuite;
use affinidi_data_integrity::signer::Signer;
use affinidi_data_integrity::{DataIntegrityError, DataIntegrityProof, SignOptions};
use serde_json::Value;

use super::purpose::ProofPurpose;

/// Errors surfaced by [`sign_trust_task`].
#[derive(Debug, thiserror::Error)]
#[non_exhaustive]
pub enum SignError {
    /// The supplied document is not a JSON object; a Trust Task document
    /// is always a top-level object (SPEC.md §4.1).
    #[error("Trust Task document must be a JSON object")]
    NotAnObject,

    /// The document carries no in-band `issuer` member. The stock
    /// verifier binds every proof to the in-band issuer (SPEC.md §4.7 /
    /// §4.8), so a proof minted without one could never verify; set
    /// `issuer` before signing.
    #[error("document carries no in-band `issuer` to bind the proof to")]
    MissingIssuer,

    /// The document's `issuer` is not the DID controlling the signer's
    /// `verificationMethod`. Signing would succeed cryptographically but
    /// the emitted document would be rejected by every conforming
    /// verifier as an issuer-spoofing attempt.
    #[error(
        "signer's verificationMethod is controlled by {vm_did}, not the document issuer {issuer}"
    )]
    IssuerMismatch {
        /// DID portion (before `#`) of the signer's `verificationMethod`.
        vm_did: String,
        /// The document's in-band `issuer`.
        issuer: String,
    },

    /// The produced proof failed to serialise back to JSON.
    #[error("serialise proof: {0}")]
    Serialize(#[from] serde_json::Error),

    /// The proof this function emitted could not be read back into the
    /// framework's typed [`Proof`](trust_tasks_rs::Proof).
    ///
    /// Raised only by [`ProofExt::sign`](crate::ProofExt::sign), which
    /// lifts the emitted `proof` member onto a typed document. Reaching
    /// it means the upstream Data Integrity crate emitted a proof object
    /// that is not shaped like SPEC.md §4.7 — a dependency-version
    /// mismatch, not a caller error.
    #[error("read back the emitted proof: {0}")]
    ProofRoundTrip(String),

    /// The underlying Data Integrity signing operation failed.
    #[error(transparent)]
    DataIntegrity(#[from] DataIntegrityError),

    /// [`sign_trust_task_set`] was given no signer: a proof set holds at
    /// least one proof (SPEC.md §4.7.4 item 1).
    #[error("a proof set needs at least one signer")]
    NoSigners,
}

/// The `@context` a proof over `doc` carries: the document's own, when it is
/// an array of strings (the only form the upstream proof type can hold).
fn proof_context(doc: &serde_json::Map<String, Value>) -> Option<Vec<String>> {
    doc.get("@context")?
        .as_array()?
        .iter()
        .map(|v| v.as_str().map(str::to_string))
        .collect()
}

/// Sign a Trust Task document and return it with an embedded `proof`.
///
/// The proof is computed over the document with the `proof` member
/// removed, exactly as the [`Verifier`](super::Verifier) canonicalises on
/// the verify side. **Any existing `proof` member is discarded and
/// replaced** — re-signing an already-signed document is treated as "mint
/// a fresh proof over the current content", never as appending a proof
/// set or signing over the old proof.
///
/// A document carrying an `@context` array of strings gets a proof carrying
/// the same `@context`, as the cryptosuites' Create Proof algorithm requires
/// (eddsa-jcs-2022 / ecdsa-jcs-2019 §3.3.1 step 2); any other `@context`
/// gets a proof without one, and a context set in `options` is not used. A
/// document without `@context` gets the proof it always did.
///
/// Defaults: `proofPurpose` falls back to `"authentication"` and the
/// cryptosuite to [`CryptoSuite::EddsaJcs2022`] whenever the caller sets
/// neither — deliberately overriding the upstream (`assertionMethod`) and
/// the signer's own declared defaults so the proof does not silently vary
/// with the dependency or signer implementation. Pass
/// [`SignOptions::with_cryptosuite`] / [`SignOptions::with_proof_purpose`]
/// to choose different values. A `proofPurpose` that names no signing
/// relationship is refused with [`SignError::DataIntegrity`].
///
/// The document **must** already carry an in-band `issuer` equal to the
/// DID of the signer's `verificationMethod` (the portion before `#`,
/// compared by exact string equality per SPEC.md §4.8). This is the same
/// binding the stock verifier enforces; checking it here means a document
/// that could never verify is refused before a signature is produced.
///
/// `signer` is anything implementing the upstream
/// [`Signer`](affinidi_data_integrity::signer::Signer) trait —
/// an `affinidi_secrets_resolver::secrets::Secret` works directly, as do
/// KMS/HSM-backed remote signers.
pub async fn sign_trust_task(
    doc: &Value,
    signer: &dyn Signer,
    options: SignOptions,
) -> Result<Value, SignError> {
    let mut options = options;
    if options.cryptosuite.is_none() {
        options.cryptosuite = Some(CryptoSuite::EddsaJcs2022);
    }
    let (unsigned, proof) = sign_unsigned(doc, signer, options).await?;
    let mut signed = unsigned;
    signed.insert("proof".to_string(), serde_json::to_value(&proof)?);
    Ok(Value::Object(signed))
}

/// Sign a Trust Task document with a **proof set** — one proof per signer —
/// and return it with the set embedded as an array (SPEC.md §4.7.4; VC Data
/// Integrity §2.1).
///
/// A set lets the issuer sign with a classical key and a quantum-resistant
/// one together, so the document stays protected for a consumer that verifies
/// both if either algorithm is broken. Each member is independent: it is
/// computed over the document with the **whole** `proof` member removed —
/// exactly as [`sign_trust_task`] computes a single proof — together with its
/// own proof options, and no member signs another. Any existing `proof` is
/// discarded, as in [`sign_trust_task`].
///
/// Every signer's verification method must belong to the in-band `issuer`
/// (the set binds no other signer), and every member carries the same
/// `proofPurpose` — `options`' or `authentication`. Each member's cryptosuite
/// is its signer's ([`Signer::cryptosuite`]: `eddsa-jcs-2022` for Ed25519,
/// `mldsa65-jcs-2024` for ML-DSA-65 with the `ml-dsa` feature); a
/// cryptosuite set in `options` is ignored, because one suite cannot fit
/// keys of different types.
///
/// Emit a set only to a recipient known to accept one — the governing
/// specification or trust framework calls for sets, or the recipient has
/// declared a posture that includes them — and a single proof otherwise
/// (§4.7.4, "Producing and accepting proof sets"): a consumer that cannot
/// verify every member refuses the whole document.
///
/// ```rust,ignore
/// // An Ed25519 key and an ML-DSA-65 key, both listed under `authentication`
/// // in the issuer's DID document (feature `ml-dsa`).
/// let signed = sign_trust_task_set(&doc, &[&ed25519_secret, &mldsa65_secret], SignOptions::new()).await?;
/// assert_eq!(signed["proof"].as_array().unwrap().len(), 2);
/// ```
pub async fn sign_trust_task_set(
    doc: &Value,
    signers: &[&dyn Signer],
    options: SignOptions,
) -> Result<Value, SignError> {
    if signers.is_empty() {
        return Err(SignError::NoSigners);
    }
    let mut members = Vec::with_capacity(signers.len());
    let mut unsigned = None;
    for signer in signers {
        let mut member_options = options.clone();
        member_options.cryptosuite = Some(signer.cryptosuite());
        let (doc_without_proof, proof) = sign_unsigned(doc, *signer, member_options).await?;
        members.push(serde_json::to_value(&proof)?);
        unsigned.get_or_insert(doc_without_proof);
    }
    let mut signed = unsigned.expect("at least one signer");
    signed.insert("proof".to_string(), Value::Array(members));
    Ok(Value::Object(signed))
}

/// The document without its `proof`, and one proof over it by `signer`. The
/// cryptosuite is the caller's to choose before calling.
async fn sign_unsigned(
    doc: &Value,
    signer: &dyn Signer,
    options: SignOptions,
) -> Result<(serde_json::Map<String, Value>, DataIntegrityProof), SignError> {
    let Some(obj) = doc.as_object() else {
        return Err(SignError::NotAnObject);
    };

    // ─── 1. Strip any existing proof: the signature is over the document
    //        minus `proof`, and a re-sign replaces rather than nests.
    let mut unsigned = obj.clone();
    unsigned.remove("proof");

    // ─── 2. Pre-flight the issuer binding (SPEC §4.7/§4.8): the verify
    //        side rejects any proof whose verificationMethod DID differs
    //        from the in-band issuer, so refuse to mint one.
    let issuer = unsigned
        .get("issuer")
        .and_then(|v| v.as_str())
        .ok_or(SignError::MissingIssuer)?;
    let vm = signer.verification_method();
    let vm_did = vm.split('#').next().unwrap_or(vm);
    if vm_did != issuer {
        return Err(SignError::IssuerMismatch {
            vm_did: vm_did.to_string(),
            issuer: issuer.to_string(),
        });
    }

    // ─── 3. Apply the ecosystem defaults when the caller picked none.
    //        Done here (not left to the upstream or signer defaults) so
    //        the emitted proof is deterministic across implementations.
    //        A purpose no verifier accepts is refused before signing.
    let mut options = options;
    let purpose = match options.proof_purpose.as_deref() {
        None => ProofPurpose::Authentication,
        Some(value) => ProofPurpose::parse(value)?,
    };
    options.proof_purpose = Some(purpose.as_str().to_string());

    // ─── 3a. eddsa-jcs-2022 / ecdsa-jcs-2019 §3.3.1 step 2: "If
    //        unsecuredDocument.@context is present, set proof.@context to
    //        unsecuredDocument.@context." The upstream proof type holds a
    //        `@context` only as an array of strings, so a document whose
    //        `@context` is a single string or names an inline context gets a
    //        proof without one — which the cryptosuite verifies too (step 4 of
    //        Verify Proof applies only when the proof carries `@context`). A
    //        context set through `SignOptions::with_context` is replaced: any
    //        other value would make the stock verifier refuse the proof.
    options.context = proof_context(&unsigned);

    // ─── 4. Sign the proof-less document.
    let unsigned = Value::Object(unsigned);
    let proof = DataIntegrityProof::sign(&unsigned, signer, options).await?;

    let Value::Object(unsigned) = unsigned else {
        unreachable!("constructed as an object above");
    };
    Ok((unsigned, proof))
}
