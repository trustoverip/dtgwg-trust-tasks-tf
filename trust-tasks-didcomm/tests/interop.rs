//! Cross-library DIDComm authcrypt interop over the shared vectors in
//! `fixtures/didcomm/messages.json`: a JWE the **Go** binding
//! (`trust-tasks-go/didcomm`, its own ECDH-1PU on the Go standard library)
//! packed, one `affinidi-messaging-didcomm` packed directly, one this
//! crate packed with a `delivery_id` and both thread headers, and one the
//! **Dart** binding (`trust_tasks_didcomm`, on `package:didcomm`) packed the
//! same way. Each is opened
//! twice: with affinidi's low-level `decrypt_bound`, checking the sender is
//! authenticated and the plaintext recovered, and through this binding's
//! [`open_trust_task`], checking the document, the delivery id and the
//! thread headers a consumer reads.
//!
//! The affinidi → Go direction is asserted by a Go test over an
//! affinidi-produced fixture (`trust-tasks-go/didcomm/testdata/`).
//!
//! A second fixture, `tests/fixtures/go-forward-interop.json`, is an authcrypt
//! envelope wrapped by Go's `WrapForward` in two `routing/2.0/forward` layers,
//! each anoncrypted (ECDH-ES+A256KW) to a mediator's keys — the first mediator's
//! layer to two keys. `affinidi_peels_a_go_produced_forward` opens each layer
//! the way the Affinidi mediator does (`unpack_bound`, then `unwrap_forward`)
//! and then the inner authcrypt as the recipient. Regenerate it with
//! `TRUST_TASKS_WRITE_FORWARD_FIXTURE=1 go test -run TestWriteForwardInteropFixture .`
//! in `trust-tasks-go/didcomm`. `tests/fixtures/dart-forward-interop.json` is
//! the same route wrapped by the Dart binding's `packTrustTask(route:)`, peeled
//! by `affinidi_peels_a_dart_produced_forward`; it is written by
//! `TRUST_TASKS_WRITE_DIDCOMM_FIXTURES=1 dart test test/interop_test.dart` in
//! `trust-tasks-dart-didcomm`, which opens both forward fixtures and every
//! shared vector too.
//!
//! The **TypeScript** binding (`trust-tasks-ts-didcomm`, on `@openvtc/vti-didcomm-js`)
//! is held to the same test: `fixtures/ts-authcrypt-interop.json` is a JWE it
//! packed with fixed X25519 keys (`npm run rust-interop-fixture` in that
//! package regenerates it), opened here with affinidi. The affinidi → TypeScript
//! direction, and the Go forward route, are asserted by that package's tests.

use std::path::PathBuf;

use affinidi_crypto::jose::key_agreement::{Curve, PrivateKeyAgreement, PublicKeyAgreement};
use affinidi_messaging_didcomm::identity::{PrivateIdentity, ResolvedIdentity};
use affinidi_messaging_didcomm::jwe::decrypt::{decrypt_bound, SenderKey};
use affinidi_messaging_didcomm::message::forward::{unwrap_forward, FORWARD_MESSAGE_TYPE};
use affinidi_messaging_didcomm::message::unpack::unpack_bound;
use affinidi_messaging_didcomm::{DIDCommAgent, UnpackResult};
use serde_json::Value;
use trust_tasks_didcomm::open_trust_task;

fn unhex(s: &str) -> Vec<u8> {
    (0..s.len())
        .step_by(2)
        .map(|i| u8::from_str_radix(&s[i..i + 2], 16).unwrap())
        .collect()
}

fn messages() -> Vec<Value> {
    let path = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../fixtures/didcomm/messages.json");
    let fixture: Value =
        serde_json::from_str(&std::fs::read_to_string(path).expect("read fixture")).unwrap();
    fixture["messages"].as_array().expect("messages").clone()
}

fn private(party: &Value) -> PrivateKeyAgreement {
    PrivateKeyAgreement::from_raw_bytes(
        Curve::X25519,
        &unhex(party["x25519Private"].as_str().unwrap()),
    )
    .unwrap()
}

fn public(party: &Value) -> PublicKeyAgreement {
    PublicKeyAgreement::from_raw_bytes(
        Curve::X25519,
        &unhex(party["x25519Public"].as_str().unwrap()),
    )
    .unwrap()
}

#[test]
fn every_party_s_public_key_is_its_private_key_s() {
    for m in messages() {
        for side in ["sender", "recipient"] {
            assert_eq!(
                private(&m[side]).public_key().to_public_bytes(),
                public(&m[side]).to_public_bytes(),
                "{} {side}",
                m["name"]
            );
        }
    }
}

#[test]
fn affinidi_decrypts_every_vector() {
    for m in messages() {
        let name = m["name"].as_str().unwrap();
        let (sender, recipient) = (&m["sender"], &m["recipient"]);
        let sender_kid = sender["kid"].as_str().unwrap();
        let out = decrypt_bound(
            m["jwe"].as_str().unwrap(),
            recipient["kid"].as_str().unwrap(),
            &private(recipient),
            Some(SenderKey::new(sender_kid, &public(sender))),
        )
        .unwrap_or_else(|e| panic!("{name}: affinidi failed to decrypt: {e}"));

        assert!(out.authenticated, "{name}: sender not authenticated");
        assert_eq!(out.sender_kid.as_deref(), Some(sender_kid), "{name}");
        let plaintext: Value = serde_json::from_slice(&out.plaintext).unwrap();
        let expected: Value = serde_json::from_str(m["plaintext"].as_str().unwrap()).unwrap();
        assert_eq!(plaintext, expected, "{name}");
        assert_eq!(
            plaintext["type"],
            "https://trusttasks.org/binding/didcomm/0.1/envelope"
        );
    }
}

/// What a consumer of this binding reads from each vector: the document, the
/// `delivery_id` header and the thread headers.
#[test]
fn the_binding_opens_every_vector() {
    for m in messages() {
        let name = m["name"].as_str().unwrap();
        let (sender, recipient) = (&m["sender"], &m["recipient"]);
        let sender_did = sender["did"].as_str().unwrap();

        let mut agent = DIDCommAgent::new();
        agent.add_identity(PrivateIdentity {
            did: recipient["did"].as_str().unwrap().to_string(),
            key_agreement_kid: recipient["kid"].as_str().unwrap().to_string(),
            key_agreement_private: private(recipient),
            signing_kid: None,
            signing_private: None,
        });
        agent.add_peer(ResolvedIdentity::new(
            sender_did.to_string(),
            sender["kid"].as_str().unwrap().to_string(),
            public(sender),
        ));

        assert_eq!(m["expect"], "open", "{name}");
        let opened = open_trust_task(m["jwe"].as_str().unwrap(), &agent, Some(sender_did))
            .unwrap_or_else(|e| panic!("{name}: {e}"));
        assert_eq!(opened.document(), &m["document"], "{name}");
        assert_eq!(opened.delivery_id(), m["deliveryId"].as_str(), "{name}");
        assert_eq!(opened.thid(), m["thid"].as_str(), "{name}");
        assert_eq!(opened.pthid(), m["pthid"].as_str(), "{name}");
        assert_eq!(opened.transport().peer(), Some(sender_did), "{name}");

        let receipt = opened.transport().delivery_receipt("urn:uuid:receipt-1");
        match &m["receipt"] {
            Value::Null => assert!(receipt.is_none(), "{name}"),
            expected => {
                let receipt = receipt.unwrap_or_else(|| panic!("{name}: no receipt"));
                assert_eq!(receipt.type_uri.to_string(), expected["type"], "{name}");
                assert_eq!(receipt.issuer.as_deref(), expected["issuer"].as_str());
                assert_eq!(receipt.recipient.as_deref(), expected["recipient"].as_str());
                assert_eq!(receipt.payload, expected["payload"], "{name}");
            }
        }
    }
}

#[test]
fn affinidi_peels_a_go_produced_forward() {
    peel_forward(
        include_str!("fixtures/go-forward-interop.json"),
        "hello from go, via two mediators",
    );
}

#[test]
fn affinidi_peels_a_dart_produced_forward() {
    peel_forward(
        include_str!("fixtures/dart-forward-interop.json"),
        "hello from dart, via two mediators",
    );
}

/// Open each forward layer of the fixture `raw` the way the Affinidi mediator
/// does, then the authcrypt envelope inside as the recipient, whose document
/// payload's `text` is `text`.
fn peel_forward(raw: &str, text: &str) {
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
    assert_eq!(plaintext["body"]["payload"]["text"], text);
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
