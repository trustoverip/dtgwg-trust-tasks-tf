//! Cross-library DIDComm authcrypt interop over the shared vectors in
//! `fixtures/didcomm/messages.json`: a JWE the **Go** binding
//! (`trust-tasks-go/didcomm`, its own ECDH-1PU on the Go standard library)
//! packed, one `affinidi-messaging-didcomm` packed directly, and one this
//! crate packed with a `delivery_id` and both thread headers. Each is opened
//! twice: with affinidi's low-level `decrypt_bound`, checking the sender is
//! authenticated and the plaintext recovered, and through this binding's
//! [`open_trust_task`], checking the document, the delivery id and the
//! thread headers a consumer reads.
//!
//! The affinidi → Go direction is asserted by a Go test over an
//! affinidi-produced fixture (`trust-tasks-go/didcomm/testdata/`).

use std::path::PathBuf;

use affinidi_crypto::jose::key_agreement::{Curve, PrivateKeyAgreement, PublicKeyAgreement};
use affinidi_messaging_didcomm::identity::{PrivateIdentity, ResolvedIdentity};
use affinidi_messaging_didcomm::jwe::decrypt::{decrypt_bound, SenderKey};
use affinidi_messaging_didcomm::DIDCommAgent;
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
