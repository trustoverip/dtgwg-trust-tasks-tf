//! Proof sets (SPEC §4.7.4): an issuer signs one document with an Ed25519 key
//! and an ML-DSA-65 key together, and the verifier checks every member, all
//! or nothing, with the published-algorithm rule as an opt-in policy.
//!
//! The issuer's DID document is seeded into the resolver's cache, so no
//! network is involved.

#![cfg(feature = "ml-dsa")]

use std::sync::Arc;
use std::time::Duration;

use affinidi_did_resolver_cache_sdk::{config::DIDCacheConfigBuilder, DIDCacheClient};
use affinidi_secrets_resolver::secrets::Secret;
use serde_json::{json, Value};
use trust_tasks_proof::affinidi::{
    sign_trust_task, sign_trust_task_set, AffinidiSigner, CachedDidResolver, SignError,
    SignOptions, Verifier,
};
use trust_tasks_proof::ProofExt;
use trust_tasks_rs::{TrustTask, VerificationError};

const DID: &str = "did:web:issuer.example";
const ED_VM: &str = "did:web:issuer.example#ed";
const PQ_VM: &str = "did:web:issuer.example#pq";

fn ed25519() -> Secret {
    Secret::generate_ed25519(Some(ED_VM), Some(&[3; 32]))
}

fn mldsa65() -> Secret {
    Secret::generate_ml_dsa_65(Some(PQ_VM), Some(&[4; 32]))
}

fn method(id: &str, secret: &Secret) -> Value {
    json!({
        "id": id,
        "type": "Multikey",
        "controller": DID,
        "publicKeyMultibase": secret.get_public_keymultibase().expect("multikey"),
    })
}

/// The issuer's DID document: both keys published, Ed25519 under
/// `authentication` and `assertionMethod`, ML-DSA-65 under the relationships
/// `pq_under` names.
fn did_document(pq_under: &[&str]) -> Value {
    let mut doc = json!({
        "@context": ["https://www.w3.org/ns/did/v1", "https://w3id.org/security/multikey/v1"],
        "id": DID,
        "verificationMethod": [method(ED_VM, &ed25519()), method(PQ_VM, &mldsa65())],
        "authentication": [ED_VM],
        "assertionMethod": [ED_VM],
    });
    for relationship in pq_under {
        doc[*relationship]
            .as_array_mut()
            .unwrap()
            .push(json!("#pq"));
    }
    doc
}

async fn verifier(pq_under: &[&str]) -> Verifier {
    let doc: affinidi_did_common::Document =
        serde_json::from_value(did_document(pq_under)).expect("DID document");
    let mut client = DIDCacheClient::new(DIDCacheConfigBuilder::default().build())
        .await
        .expect("local DIDCacheClient");
    client.add_did_document(DID, doc).await;
    Verifier::with_resolver(Arc::new(CachedDidResolver::new(Arc::new(client))))
}

fn unsigned() -> Value {
    json!({
        "id": "9b2e7f14-3c5a-4e8d-a1f6-0d4b8c2e9a73",
        "type": "https://trusttasks.org/spec/acl/change-role/0.1",
        "issuer": DID,
        "recipient": "did:web:maintainer.example",
        "issuedAt": "2026-06-10T14:00:00Z",
        "payload": { "subject": "did:web:bob.example", "fromRole": "member", "toRole": "moderator" },
    })
}

async fn hybrid() -> Value {
    sign_trust_task_set(&unsigned(), &[&ed25519(), &mldsa65()], SignOptions::new())
        .await
        .expect("sign the set")
}

/// SPEC §4.7.4 Example 2a: Ed25519 beside ML-DSA-65.
#[tokio::test]
async fn an_ed25519_and_ml_dsa_65_set_verifies() {
    let signed = hybrid().await;
    let members = signed["proof"].as_array().expect("a proof set");
    assert_eq!(members.len(), 2);
    assert_eq!(members[0]["cryptosuite"], "eddsa-jcs-2022");
    assert_eq!(members[1]["cryptosuite"], "mldsa65-jcs-2024");
    for member in members {
        assert_eq!(member["proofPurpose"], "authentication");
        assert!(member.get("previousProof").is_none());
    }
    verifier(&["authentication"])
        .await
        .verify_raw(&signed)
        .await
        .expect("the set verifies");

    // It parses into the typed document as a set.
    let typed: TrustTask<Value> = serde_json::from_value(signed).unwrap();
    assert!(typed
        .proof
        .as_ref()
        .is_some_and(|p| p.is_set() && p.len() == 2));
}

/// Each member signs the document with the whole proof removed, so either
/// member alone is a valid single proof — which is why removal must be
/// caught by policy, not by the signatures.
#[tokio::test]
async fn a_member_removed_still_verifies_without_the_rule() {
    let mut signed = hybrid().await;
    let ed_only = signed["proof"][0].clone();
    signed["proof"] = ed_only;
    verifier(&["authentication"])
        .await
        .verify_raw(&signed)
        .await
        .expect("a single proof");
}

#[tokio::test]
async fn the_published_algorithm_rule_catches_a_stripped_member() {
    let verifier = verifier(&["authentication"])
        .await
        .with_published_algorithm_rule(true);
    verifier
        .verify_raw(&hybrid().await)
        .await
        .expect("the full set satisfies the rule");

    for stripped in [
        json!(hybrid().await["proof"][0]),
        json!([hybrid().await["proof"][0]]),
    ] {
        let mut doc = hybrid().await;
        doc["proof"] = stripped;
        let err = verifier
            .verify_raw(&doc)
            .await
            .expect_err("the ML-DSA member was removed");
        assert!(
            matches!(err, VerificationError::MalformedProof(ref m) if m.contains("published-algorithm")),
            "{err:?}"
        );
    }
}

/// The rule is scoped to the relationship the proof uses: an ML-DSA key
/// listed only under `assertionMethod` does not bind an `authentication`
/// proof.
#[tokio::test]
async fn the_rule_reads_only_the_proofs_relationship() {
    let doc = sign_trust_task(&unsigned(), &ed25519(), SignOptions::new())
        .await
        .unwrap();
    verifier(&["assertionMethod"])
        .await
        .with_published_algorithm_rule(true)
        .verify_raw(&doc)
        .await
        .expect("no quantum-resistant key under authentication");

    let err = verifier(&["authentication"])
        .await
        .with_published_algorithm_rule(true)
        .verify_raw(&doc)
        .await
        .expect_err("a quantum-resistant key under authentication");
    assert!(
        matches!(err, VerificationError::MalformedProof(_)),
        "{err:?}"
    );

    // Off by default.
    verifier(&["authentication"])
        .await
        .verify_raw(&doc)
        .await
        .expect("rule off");
}

/// One member that fails fails the document, whichever it is.
#[tokio::test]
async fn verification_is_all_or_nothing() {
    let verifier = verifier(&["authentication"]).await;
    for index in [0, 1] {
        let mut doc = hybrid().await;
        doc["proof"][index]["created"] = json!("2026-06-10T14:00:00Z");
        verifier
            .verify_raw(&doc)
            .await
            .expect_err("a tampered member");

        let mut doc = hybrid().await;
        doc["proof"][index]["cryptosuite"] = json!("experimental-jcs-2099");
        verifier
            .verify_raw(&doc)
            .await
            .expect_err("an unsupported member");
    }
}

#[tokio::test]
async fn structural_rules_are_enforced() {
    let verifier = verifier(&["authentication"]).await;

    let mut doc = hybrid().await;
    doc["proof"] = json!([]);
    assert!(matches!(
        verifier.verify_raw(&doc).await,
        Err(VerificationError::MalformedProof(_))
    ));

    let mut doc = hybrid().await;
    doc["proof"].as_array_mut().unwrap().push(json!("z123"));
    assert!(matches!(
        verifier.verify_raw(&doc).await,
        Err(VerificationError::MalformedProof(_))
    ));

    let mut doc = hybrid().await;
    doc["proof"][1]["previousProof"] = json!("urn:uuid:p1");
    assert!(matches!(
        verifier.verify_raw(&doc).await,
        Err(VerificationError::MalformedProof(_))
    ));

    // Different purposes: an assertionMethod member beside an authentication one.
    let assertion = sign_trust_task(
        &unsigned(),
        &ed25519(),
        SignOptions::new().with_proof_purpose("assertionMethod".to_string()),
    )
    .await
    .unwrap();
    let mut doc = hybrid().await;
    doc["proof"][1] = assertion["proof"].clone();
    let err = verifier.verify_raw(&doc).await.expect_err("mixed purposes");
    assert!(
        matches!(err, VerificationError::MalformedProof(ref m) if m.contains("proofPurpose")),
        "{err:?}"
    );
}

/// A member by another DID breaks "one signer": the set signer refuses to
/// make it, and the verifier refuses it.
#[tokio::test]
async fn every_member_is_the_issuers() {
    let stranger = Secret::generate_ed25519(Some("did:web:other.example#k"), Some(&[5; 32]));
    let signers: [&dyn AffinidiSigner; 2] = [&ed25519(), &stranger];
    let err = sign_trust_task_set(&unsigned(), &signers, SignOptions::new())
        .await
        .unwrap_err();
    assert!(matches!(err, SignError::IssuerMismatch { .. }), "{err:?}");

    let mut doc = hybrid().await;
    doc["proof"][1]["verificationMethod"] = json!("did:web:other.example#k");
    let err = verifier(&["authentication"])
        .await
        .verify_raw(&doc)
        .await
        .unwrap_err();
    assert!(
        matches!(err, VerificationError::IssuerMismatch(_)),
        "{err:?}"
    );

    assert!(matches!(
        sign_trust_task_set(&unsigned(), &[], SignOptions::new()).await,
        Err(SignError::NoSigners)
    ));
}

/// A verification method that cannot be obtained is `indeterminate`, not
/// `proofInvalid` — unless another member is refuted outright.
#[tokio::test]
async fn an_unobtainable_key_is_indeterminate() {
    let client = DIDCacheClient::new(DIDCacheConfigBuilder::default().build())
        .await
        .expect("local DIDCacheClient");
    // Nothing is seeded, and did:web:issuer.example is not fetched in a
    // millisecond.
    let verifier = Verifier::with_resolver(Arc::new(
        CachedDidResolver::new(Arc::new(client)).with_timeout(Duration::from_millis(1)),
    ));
    let err = verifier.verify_raw(&hybrid().await).await.unwrap_err();
    assert!(
        matches!(err, VerificationError::VerificationMethodUnavailable(_)),
        "{err:?}"
    );

    let mut doc = hybrid().await;
    doc["proof"][1]["proofPurpose"] = json!("keyAgreement");
    doc["proof"][0]["proofPurpose"] = json!("keyAgreement");
    let err = verifier.verify_raw(&doc).await.unwrap_err();
    assert!(
        matches!(err, VerificationError::MalformedProof(_)),
        "{err:?}"
    );
}

#[tokio::test]
async fn the_typed_document_signs_a_set() {
    let mut doc: TrustTask<Value> = serde_json::from_value(unsigned()).unwrap();
    doc.sign_set(&[&ed25519(), &mldsa65()], SignOptions::new())
        .await
        .unwrap();
    assert_eq!(doc.proof.as_ref().map(|p| p.len()), Some(2));
    let received = serde_json::to_value(&doc).unwrap();
    assert!(received["proof"].is_array());
    verifier(&["authentication"])
        .await
        .verify_raw(&received)
        .await
        .unwrap();
}
