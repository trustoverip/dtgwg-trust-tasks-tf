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
//! A second fixture, `go-forward-interop.json`, is the same authcrypt envelope
//! wrapped by Go's `WrapForward` in two `routing/2.0/forward` layers, each
//! anoncrypted (ECDH-ES+A256KW) to a mediator's keys — the first mediator's
//! layer to two keys. `affinidi_peels_a_go_produced_forward` opens each layer
//! the way the Affinidi mediator does (`unpack_bound`, then `unwrap_forward`)
//! and then the inner authcrypt as the recipient. Regenerate it with
//! `TRUST_TASKS_WRITE_FORWARD_FIXTURE=1 go test -run TestWriteForwardInteropFixture .`
//! in `trust-tasks-go/didcomm`.
//!
//! The **TypeScript** binding (`trust-tasks-ts-didcomm`, on `@openvtc/vti-didcomm-js`)
//! is held to the same test: `fixtures/ts-authcrypt-interop.json` is a JWE it
//! packed with fixed X25519 keys (`npm run rust-interop-fixture` in that
//! package regenerates it), opened here with affinidi. The affinidi → TypeScript
//! direction, and the Go forward route, are asserted by that package's tests.

use affinidi_crypto::jose::key_agreement::{Curve, PrivateKeyAgreement, PublicKeyAgreement};
use affinidi_messaging_didcomm::jwe::decrypt::{decrypt_bound, SenderKey};
use affinidi_messaging_didcomm::message::forward::{unwrap_forward, FORWARD_MESSAGE_TYPE};
use affinidi_messaging_didcomm::message::unpack::unpack_bound;
use affinidi_messaging_didcomm::UnpackResult;

fn unhex(s: &str) -> Vec<u8> {
    (0..s.len())
        .step_by(2)
        .map(|i| u8::from_str_radix(&s[i..i + 2], 16).unwrap())
        .collect()
}

#[test]
fn affinidi_unpacks_a_go_produced_jwe() {
    let raw = include_str!("fixtures/go-authcrypt-interop.json");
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
    .expect("affinidi failed to decrypt the Go-produced JWE");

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
    assert_eq!(plaintext["body"]["payload"]["text"], "hello from go");
}

#[test]
fn affinidi_peels_a_go_produced_forward() {
    let raw = include_str!("fixtures/go-forward-interop.json");
    let f: serde_json::Value = serde_json::from_str(raw).unwrap();

    let mut layer = f["jwe"].as_str().unwrap().to_string();
    let hops = f["hops"].as_array().unwrap();
    assert_eq!(hops.len(), 2, "the fixture routes through two mediators");
    for (i, hop) in hops.iter().enumerate() {
        let mut opened = Vec::new();
        // Every key of the hop opens its layer, to the same forward.
        for key in hop["keys"].as_array().unwrap() {
            let kid = key["kid"].as_str().unwrap();
            let private = PrivateKeyAgreement::from_raw_bytes(
                Curve::X25519,
                &unhex(key["privX25519"].as_str().unwrap()),
            )
            .unwrap();
            let unpacked = unpack_bound(&layer, Some(kid), Some(&private), None, None)
                .unwrap_or_else(|e| {
                    panic!("hop {i}: affinidi failed to open the layer as {kid}: {e}")
                });
            let UnpackResult::Encrypted {
                message,
                authenticated,
                sender_kid,
                ..
            } = unpacked
            else {
                panic!("hop {i}: the forward layer is not encrypted");
            };
            assert!(!authenticated, "hop {i}: a forward layer is anoncrypt");
            assert_eq!(sender_kid, None);
            assert_eq!(message.typ, FORWARD_MESSAGE_TYPE);
            let (next, inner) = unwrap_forward(&message).expect("unwrap the forward");
            assert_eq!(next, hop["next"].as_str().unwrap(), "hop {i}: next");
            opened.push(serde_json::from_str::<serde_json::Value>(&inner).unwrap());
        }
        assert!(opened.windows(2).all(|w| w[0] == w[1]));
        layer = serde_json::to_string(&opened[0]).unwrap();
    }
    assert_eq!(
        hops.last().unwrap()["next"],
        f["recipientDid"],
        "the last forward names the recipient"
    );

    // What the last mediator delivers is the recipient's authcrypt envelope.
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
    let sender_kid = f["senderKid"].as_str().unwrap();
    let out = decrypt_bound(
        &layer,
        f["recipientKid"].as_str().unwrap(),
        &recipient_private,
        Some(SenderKey::new(sender_kid, &sender_public)),
    )
    .expect("affinidi failed to decrypt the forwarded authcrypt envelope");
    assert!(out.authenticated);
    assert_eq!(out.sender_kid.as_deref(), Some(sender_kid));
    let plaintext: serde_json::Value = serde_json::from_slice(&out.plaintext).unwrap();
    assert_eq!(
        plaintext["type"],
        "https://trusttasks.org/binding/didcomm/0.1/envelope"
    );
    assert_eq!(
        plaintext["body"]["payload"]["text"],
        "hello from go, via two mediators"
    );
}

#[test]
fn affinidi_unpacks_a_typescript_produced_jwe() {
    let raw = include_str!("fixtures/ts-authcrypt-interop.json");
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
    let sender_kid = f["senderKid"].as_str().unwrap();
    let out = decrypt_bound(
        f["jwe"].as_str().unwrap(),
        f["recipientKid"].as_str().unwrap(),
        &recipient_private,
        Some(SenderKey::new(sender_kid, &sender_public)),
    )
    .expect("affinidi failed to decrypt the TypeScript-produced JWE");
    assert!(out.authenticated, "authcrypt sender not authenticated");
    assert_eq!(out.sender_kid.as_deref(), Some(sender_kid));

    let plaintext: serde_json::Value = serde_json::from_slice(&out.plaintext).unwrap();
    let body = &plaintext["body"];
    assert_eq!(body["payload"]["text"], "hello from typescript");
    assert_eq!(plaintext["from"], "did:example:alice");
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
