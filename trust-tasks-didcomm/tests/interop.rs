//! Cross-library DIDComm authcrypt interop: the **Go** binding
//! (`trust-tasks-go/didcomm`) rolls its own ECDH-1PU authcrypt on the Go
//! standard library. This test unpacks a JWE that Go produced, using the same
//! `affinidi-messaging-didcomm` this crate is built on, and checks the sender is
//! authenticated and the plaintext recovered — proving the Go binding is
//! wire-compatible with this one (Go → affinidi direction; the affinidi → Go
//! direction is asserted by a Go test over an affinidi-produced fixture).
//!
//! The fixture is a Go-packed JWE with fixed X25519 keys; regenerate it with the
//! generator described in `trust-tasks-go/didcomm/README.md`.
//!
//! The **TypeScript** binding (`trust-tasks-ts-didcomm`, on `@openvtc/vti-didcomm-js`)
//! is held to the same test: `fixtures/ts-authcrypt-interop.json` is a JWE it
//! packed with fixed X25519 keys (`npm run rust-interop-fixture` in that
//! package regenerates it), opened here with affinidi. The affinidi → TypeScript
//! direction is asserted by that package's tests over the affinidi-packed
//! fixtures in `trust-tasks-go/didcomm/testdata/`.

use affinidi_crypto::jose::key_agreement::{Curve, PrivateKeyAgreement, PublicKeyAgreement};
use affinidi_messaging_didcomm::jwe::decrypt::{decrypt_bound, SenderKey};

fn unhex(s: &str) -> Vec<u8> {
    (0..s.len())
        .step_by(2)
        .map(|i| u8::from_str_radix(&s[i..i + 2], 16).unwrap())
        .collect()
}

/// Open a fixture's JWE with affinidi, check the sender authenticated, and
/// return the plaintext DIDComm message.
fn open_fixture(raw: &str) -> serde_json::Value {
    let f: serde_json::Value = serde_json::from_str(raw).unwrap();

    let recipient_private = PrivateKeyAgreement::from_raw_bytes(
        Curve::X25519,
        &unhex(f["recipientPrivX25519"].as_str().unwrap()),
    )
    .unwrap();
    let sender_public = PublicKeyAgreement::from_raw_bytes(
        Curve::X25519,
        &unhex(f["senderPubX25519"].as_str().unwrap()),
    )
    .unwrap();
    let recipient_kid = f["recipientKid"].as_str().unwrap();
    let sender_kid = f["senderKid"].as_str().unwrap();
    let jwe = f["jwe"].as_str().unwrap();

    let out = decrypt_bound(
        jwe,
        recipient_kid,
        &recipient_private,
        Some(SenderKey::new(sender_kid, &sender_public)),
    )
    .expect("affinidi failed to decrypt the fixture's JWE");

    assert!(out.authenticated, "authcrypt sender not authenticated");
    assert_eq!(
        out.sender_kid.as_deref(),
        Some(sender_kid),
        "authenticated sender kid mismatch"
    );

    let plaintext: serde_json::Value = serde_json::from_slice(&out.plaintext).unwrap();
    assert_eq!(
        plaintext["type"],
        "https://trusttasks.org/binding/didcomm/0.1/envelope"
    );
    // DIDComm v2: `from` is the DID whose key authcrypt authenticated.
    assert_eq!(
        plaintext["from"].as_str(),
        sender_kid.split_once('#').map(|(did, _)| did)
    );
    plaintext
}

#[test]
fn affinidi_unpacks_a_go_produced_jwe() {
    let plaintext = open_fixture(include_str!("fixtures/go-authcrypt-interop.json"));
    assert_eq!(plaintext["body"]["payload"]["text"], "hello from go");
}

#[test]
fn affinidi_unpacks_a_typescript_produced_jwe() {
    let plaintext = open_fixture(include_str!("fixtures/ts-authcrypt-interop.json"));
    let body = &plaintext["body"];
    assert_eq!(body["payload"]["text"], "hello from typescript");
    assert_eq!(plaintext["to"], serde_json::json!(["did:example:bob"]));
    // Binding §3.1: `thid` is populated from the document's `threadId`.
    assert_eq!(plaintext["thid"], body["threadId"]);
    // Binding §2.1: the delivery receipt request rides as its own header.
    assert_eq!(plaintext["delivery_id"], "ts-interop-delivery-1");
    // And the message parses as the DIDComm `Message` the Rust binding reads.
    let msg: affinidi_messaging_didcomm::Message =
        serde_json::from_value(plaintext.clone()).unwrap();
    assert_eq!(msg.typ, trust_tasks_didcomm::ENVELOPE_TYPE);
}
