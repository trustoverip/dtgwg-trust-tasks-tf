//! ML-DSA keys published in a resolved DID document (`did:web` style), read by
//! [`CachedDidResolver`] from a `mldsa-44-pub` / `mldsa-65-pub` /
//! `mldsa-87-pub` Multikey (multicodec `0x1210`, `0x1211`, `0x1212`) or an
//! RFC 9964 AKP `publicKeyJwk`.
//!
//! Each ML-DSA cryptosuite verifies only with its own parameter set's key: a
//! proof made under one suite is refused when the issuer's document publishes
//! a key of another parameter set, or a classical key, at its
//! verificationMethod. Documents are seeded into the resolver's cache, so no
//! network is involved.

#![cfg(feature = "ml-dsa")]

use std::sync::Arc;

use affinidi_crypto::ml_dsa::ParameterSet;
use affinidi_did_resolver_cache_sdk::{config::DIDCacheConfigBuilder, DIDCacheClient};
use affinidi_secrets_resolver::secrets::Secret;
use serde_json::{json, Value};
use trust_tasks_proof::affinidi::{
    sign_trust_task, CachedDidResolver, CryptoSuite, SignOptions, Verifier,
};
use trust_tasks_rs::VerificationError;

const DID: &str = "did:web:issuer.example";
const VM: &str = "did:web:issuer.example#key-1";

/// The ML-DSA parameter sets.
#[derive(Clone, Copy, Debug)]
enum Set {
    MlDsa44,
    MlDsa65,
    MlDsa87,
}

impl Set {
    fn secret(self, kid: Option<&str>, seed: u8) -> Secret {
        let seed = [seed; 32];
        match self {
            Set::MlDsa44 => Secret::generate_ml_dsa_44(kid, Some(&seed)),
            Set::MlDsa65 => Secret::generate_ml_dsa_65(kid, Some(&seed)),
            Set::MlDsa87 => Secret::generate_ml_dsa_87(kid, Some(&seed)),
        }
    }

    fn parameter_set(self) -> ParameterSet {
        match self {
            Set::MlDsa44 => ParameterSet::MlDsa44,
            Set::MlDsa65 => ParameterSet::MlDsa65,
            Set::MlDsa87 => ParameterSet::MlDsa87,
        }
    }
}

/// Every ML-DSA suite `affinidi-data-integrity` defines, with the parameter
/// set it takes.
const SUITES: [(CryptoSuite, Set); 5] = [
    (CryptoSuite::MlDsa44Jcs2024, Set::MlDsa44),
    (CryptoSuite::MlDsa44Rdfc2024, Set::MlDsa44),
    (CryptoSuite::MlDsa65Jcs2024, Set::MlDsa65),
    (CryptoSuite::MlDsa65Rdfc2024, Set::MlDsa65),
    (CryptoSuite::MlDsa87Jcs2024, Set::MlDsa87),
];

/// How a verification method publishes its key.
#[derive(Clone, Copy, Debug)]
enum Encoding {
    Multikey,
    Jwk,
}

fn ml_dsa_method(set: Set, seed: u8, encoding: Encoding) -> Value {
    let secret = set.secret(None, seed);
    match encoding {
        Encoding::Multikey => json!({
            "id": VM,
            "type": "Multikey",
            "controller": DID,
            "publicKeyMultibase": secret.get_public_keymultibase().expect("multikey"),
        }),
        Encoding::Jwk => {
            let jwk =
                affinidi_crypto::ml_dsa::public_jwk(set.parameter_set(), secret.get_public_bytes())
                    .expect("AKP JWK");
            json!({
                "id": VM,
                "type": "JsonWebKey",
                "controller": DID,
                "publicKeyJwk": serde_json::to_value(jwk).unwrap(),
            })
        }
    }
}

fn ed25519_method(seed: u8) -> Value {
    json!({
        "id": VM,
        "type": "Multikey",
        "controller": DID,
        "publicKeyMultibase": Secret::generate_ed25519(None, Some(&[seed; 32]))
            .get_public_keymultibase()
            .expect("multikey"),
    })
}

fn did_document(method: Value) -> Value {
    json!({
        "@context": ["https://www.w3.org/ns/did/v1", "https://w3id.org/security/multikey/v1"],
        "id": DID,
        "verificationMethod": [method],
        "authentication": [VM],
        "assertionMethod": [VM],
    })
}

async fn verifier_for(method: Value) -> Verifier {
    let doc: affinidi_did_common::Document =
        serde_json::from_value(did_document(method)).expect("DID document");
    let mut client = DIDCacheClient::new(DIDCacheConfigBuilder::default().build())
        .await
        .expect("local DIDCacheClient");
    client.add_did_document(DID, doc).await;
    Verifier::with_resolver(Arc::new(CachedDidResolver::new(Arc::new(client))))
}

fn unsigned(rdfc: bool) -> Value {
    let mut doc = json!({
        "id": "urn:uuid:ml-dsa-resolver-1",
        "type": "https://example.com/spec/heartbeat/0.1",
        "issuer": DID,
        "recipient": "did:web:auditor.example",
        "issuedAt": "2026-12-01T00:00:00Z",
        "payload": { "nonce": 1 },
    });
    if rdfc {
        // RDFC expands the document as JSON-LD in safe mode, so every member
        // needs a definition: the credentials examples context's `@vocab`
        // supplies the Trust Task members.
        doc["@context"] = json!([
            "https://www.w3.org/ns/credentials/v2",
            "https://www.w3.org/ns/credentials/examples/v2"
        ]);
    }
    doc
}

async fn signed(suite: CryptoSuite, secret: &Secret) -> Value {
    let rdfc = matches!(
        suite,
        CryptoSuite::MlDsa44Rdfc2024 | CryptoSuite::MlDsa65Rdfc2024
    );
    sign_trust_task(
        &unsigned(rdfc),
        secret,
        SignOptions::new().with_cryptosuite(suite),
    )
    .await
    .expect("sign")
}

#[tokio::test]
async fn each_ml_dsa_suite_verifies_with_its_key_from_a_resolved_document() {
    for (suite, set) in SUITES {
        let proof = signed(suite, &set.secret(Some(VM), 1)).await;
        assert_eq!(proof["proof"]["cryptosuite"], suite.to_string());
        for encoding in [Encoding::Multikey, Encoding::Jwk] {
            verifier_for(ml_dsa_method(set, 1, encoding))
                .await
                .verify_raw(&proof)
                .await
                .unwrap_or_else(|e| panic!("{suite} with a {encoding:?} {set:?} key: {e:?}"));
        }
    }
}

/// A suite takes only its own parameter set: a document publishing another
/// set's key, or a classical key, at the verificationMethod is refused, and
/// so is an ML-DSA key under a classical suite.
#[tokio::test]
async fn cross_pairings_are_refused() {
    for (suite, set) in SUITES {
        let proof = signed(suite, &set.secret(Some(VM), 2)).await;
        for other in [Set::MlDsa44, Set::MlDsa65, Set::MlDsa87] {
            if other.parameter_set() == set.parameter_set() {
                continue;
            }
            for encoding in [Encoding::Multikey, Encoding::Jwk] {
                let err = verifier_for(ml_dsa_method(other, 2, encoding))
                    .await
                    .verify_raw(&proof)
                    .await
                    .expect_err("a key of another parameter set");
                assert!(
                    matches!(err, VerificationError::IssuerMismatch(_)),
                    "{suite} against a {encoding:?} {other:?} key: {err:?}"
                );
            }
        }
        let err = verifier_for(ed25519_method(2))
            .await
            .verify_raw(&proof)
            .await
            .expect_err("an Ed25519 key");
        assert!(
            matches!(err, VerificationError::IssuerMismatch(_)),
            "{suite} against an Ed25519 key: {err:?}"
        );
    }

    // An eddsa-jcs-2022 proof against a document publishing an ML-DSA key.
    let ed = Secret::generate_ed25519(Some(VM), Some(&[2; 32]));
    let proof = sign_trust_task(&unsigned(false), &ed, SignOptions::new())
        .await
        .expect("sign");
    for set in [Set::MlDsa44, Set::MlDsa65, Set::MlDsa87] {
        let err = verifier_for(ml_dsa_method(set, 2, Encoding::Multikey))
            .await
            .verify_raw(&proof)
            .await
            .expect_err("an ML-DSA key under eddsa-jcs-2022");
        assert!(
            matches!(err, VerificationError::IssuerMismatch(_)),
            "eddsa-jcs-2022 against a {set:?} key: {err:?}"
        );
    }
}

/// The right parameter set but another key of it is a forgery, not a
/// mismatch.
#[tokio::test]
async fn a_key_of_the_right_set_but_not_the_signers_is_refused() {
    for (suite, set) in SUITES {
        let proof = signed(suite, &set.secret(Some(VM), 3)).await;
        let err = verifier_for(ml_dsa_method(set, 4, Encoding::Multikey))
            .await
            .verify_raw(&proof)
            .await
            .expect_err("another key");
        assert!(
            matches!(err, VerificationError::SignatureInvalid),
            "{suite}: {err:?}"
        );
    }
}

#[tokio::test]
async fn a_tampered_proof_is_refused() {
    for (suite, set) in SUITES {
        let proof = signed(suite, &set.secret(Some(VM), 5)).await;
        let verifier = verifier_for(ml_dsa_method(set, 5, Encoding::Multikey)).await;
        verifier.verify_raw(&proof).await.expect("untampered");

        // The signed document changed after signing.
        let mut payload = proof.clone();
        payload["payload"]["nonce"] = json!(2);
        let err = verifier.verify_raw(&payload).await.expect_err("payload");
        assert!(
            matches!(err, VerificationError::SignatureInvalid),
            "{suite} payload: {err:?}"
        );

        // The proof's own options changed after signing.
        let mut created = proof.clone();
        created["proof"]["created"] = json!("2026-12-01T00:00:01Z");
        let err = verifier.verify_raw(&created).await.expect_err("created");
        assert!(
            matches!(err, VerificationError::SignatureInvalid),
            "{suite} created: {err:?}"
        );

        // One signature character changed, in the suite's own base.
        let mut sig = proof.clone();
        let value = proof["proof"]["proofValue"].as_str().unwrap();
        let (head, rest) = value.split_at(20);
        let flipped = if rest.starts_with('A') { 'B' } else { 'A' };
        sig["proof"]["proofValue"] = json!(format!("{head}{flipped}{}", &rest[1..]));
        let err = verifier.verify_raw(&sig).await.expect_err("proofValue");
        assert!(
            matches!(err, VerificationError::SignatureInvalid),
            "{suite} proofValue: {err:?}"
        );
    }
}

/// With the feature on, the classical path through the same resolver is
/// unchanged.
#[tokio::test]
async fn an_ed25519_key_still_verifies() {
    let ed = Secret::generate_ed25519(Some(VM), Some(&[6; 32]));
    let proof = sign_trust_task(&unsigned(false), &ed, SignOptions::new())
        .await
        .expect("sign");
    assert_eq!(proof["proof"]["cryptosuite"], "eddsa-jcs-2022");
    verifier_for(ed25519_method(6))
        .await
        .verify_raw(&proof)
        .await
        .expect("eddsa-jcs-2022 verifies");
}

/// `proofValue` as the signature bytes, from either multibase base.
fn signature_bytes(value: &str) -> Vec<u8> {
    use base64::Engine;
    match value.split_at(1) {
        ("z", _) => affinidi_encoding::decode_base58btc(value).expect("base58btc"),
        ("u", rest) => base64::engine::general_purpose::URL_SAFE_NO_PAD
            .decode(rest)
            .expect("base64url"),
        _ => panic!("unexpected multibase prefix: {value}"),
    }
}

/// The same proof with its signature re-encoded in `base`. `proofValue` is not
/// signed over, so the result is a valid proof wherever the verifier accepts
/// the base.
fn with_base(proof: &Value, base: char) -> Value {
    use base64::Engine;
    let bytes = signature_bytes(proof["proof"]["proofValue"].as_str().unwrap());
    let value = match base {
        'z' => affinidi_encoding::encode_base58btc(&bytes),
        'u' => format!(
            "u{}",
            base64::engine::general_purpose::URL_SAFE_NO_PAD.encode(&bytes)
        ),
        _ => unreachable!(),
    };
    let mut proof = proof.clone();
    proof["proof"]["proofValue"] = json!(value);
    proof
}

/// An `mldsa44-*` proof verifies with `proofValue` in base64url (`u`), the
/// encoding the W3C Quantum-Resistant Cryptosuites draft gives it, and in
/// base58btc (`z`), which affinidi-data-integrity 0.10.1 signs.
#[tokio::test]
async fn mldsa44_proofs_verify_in_base64url_and_base58btc() {
    for suite in [CryptoSuite::MlDsa44Jcs2024, CryptoSuite::MlDsa44Rdfc2024] {
        let proof = signed(suite, &Set::MlDsa44.secret(Some(VM), 1)).await;
        let verifier = verifier_for(ml_dsa_method(Set::MlDsa44, 1, Encoding::Multikey)).await;
        for base in ['u', 'z'] {
            let encoded = with_base(&proof, base);
            assert!(encoded["proof"]["proofValue"]
                .as_str()
                .unwrap()
                .starts_with(base));
            verifier
                .verify_raw(&encoded)
                .await
                .unwrap_or_else(|e| panic!("{suite} in '{base}': {e:?}"));
        }
    }
}

/// Only `mldsa44-*` takes both bases: `mldsa65-*` stays base64url and
/// `mldsa87-jcs-2024` base58btc, refused in the other before decoding.
#[tokio::test]
async fn other_ml_dsa_suites_keep_one_base() {
    for (suite, set, wrong) in [
        (CryptoSuite::MlDsa65Jcs2024, Set::MlDsa65, 'z'),
        (CryptoSuite::MlDsa65Rdfc2024, Set::MlDsa65, 'z'),
        (CryptoSuite::MlDsa87Jcs2024, Set::MlDsa87, 'u'),
    ] {
        let proof = signed(suite, &set.secret(Some(VM), 1)).await;
        let verifier = verifier_for(ml_dsa_method(set, 1, Encoding::Multikey)).await;
        verifier
            .verify_raw(&proof)
            .await
            .unwrap_or_else(|e| panic!("{suite} as signed: {e:?}"));
        let err = verifier
            .verify_raw(&with_base(&proof, wrong))
            .await
            .expect_err("the suite's other base");
        assert!(
            matches!(&err, VerificationError::MalformedProof(d) if d.starts_with("proofValue: not multibase")),
            "{suite} in '{wrong}': {err:?}"
        );
    }
}
