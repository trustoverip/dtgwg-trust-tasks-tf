//! End-to-end roundtrip: alice TSP-seals a Trust Task document for bob, bob
//! unpacks it, and the framework's TransportHandler pipeline applies SPEC.md
//! §4.8.1 precedence on the authenticated peer VID.
//!
//! Runs entirely in-process using `affinidi-tsp`'s `PrivateVid::generate` — no
//! mediator, no network, no configuration file.

use affinidi_tsp::message::routed::{next_hop, RouteStep};
use affinidi_tsp::{message::direct, MessageType, MetaEnvelope, PrivateVid};
use serde::{Deserialize, Serialize};
use serde_json::json;
use trust_tasks_rs::{Payload, TransportHandler, TrustTask};
use trust_tasks_tsp::{
    pack_trust_task, pack_trust_task_nested, pack_trust_task_routed, unpack_trust_task, TspError,
    BINDING_URI, ENVELOPE_TYPE,
};

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
struct GrantPayload {
    subject: String,
    role: String,
}

impl Payload for GrantPayload {
    const TYPE_URI: &'static str = "https://example.com/spec/grant/0.1";
}

struct Pair {
    alice: PrivateVid,
    bob: PrivateVid,
}

fn setup() -> Pair {
    Pair {
        alice: PrivateVid::generate("did:example:alice"),
        bob: PrivateVid::generate("did:example:bob"),
    }
}

fn grant_doc(issuer: &str, recipient: &str) -> TrustTask<GrantPayload> {
    let mut doc = TrustTask::for_payload(
        "urn:uuid:test-grant",
        GrantPayload {
            subject: "did:web:carol.example".into(),
            role: "moderator".into(),
        },
    );
    doc.issuer = Some(issuer.to_string());
    doc.recipient = Some(recipient.to_string());
    doc.issued_at = Some(trust_tasks_rs::issued_at_now());
    doc
}

#[test]
fn nested_roundtrip_through_intermediary() {
    let p = setup();
    let mediator = PrivateVid::generate("did:example:mediator");

    let doc = grant_doc(&p.alice.id, &p.bob.id);

    // Producer: inner Direct sealed end-to-end to bob, wrapped in an outer Nested
    // envelope sealed to the mediator (a metadata-privacy carriage).
    let wire = pack_trust_task_nested(
        &doc,
        &p.alice,
        &p.bob.to_resolved(),
        &mediator.to_resolved(),
    )
    .expect("pack nested");

    // On the wire it is addressed to the intermediary, not bob — bob's identity
    // stays hidden from anyone but the intermediary.
    //
    // The *kind* is hidden too, and that is a change since the Rev 2 draft
    // rather than a weaker assertion. Rev 2 carried the message type in the
    // cleartext envelope, so a relay could tell a nested message from a direct
    // one without holding any key. Rev 3 and TSP 1.0 encrypt it: `MetaEnvelope::message_type`
    // is documented as a keys-free placeholder that always reads `Direct`, and
    // a relay needing the real kind has to open the message. Asserting `Nested`
    // here would be asserting the leak.
    let meta = MetaEnvelope::parse(&wire).expect("parse meta");
    assert_eq!(
        meta.message_type,
        MessageType::Direct,
        "the real kind is encrypted; a keys-free parse must not reveal it"
    );
    assert_eq!(meta.receiver, mediator.id);
    assert_eq!(meta.sender, p.alice.id);

    // Intermediary unwraps its outer layer (sealed to it) to reveal the inner Direct
    // message — exactly what the messaging mediator does on the wire.
    let alice_resolved = p.alice.to_resolved();
    let unwrapped = direct::unpack(&wire, &mediator.decryption_key, &alice_resolved.signing_key)
        .expect("intermediary unwrap");
    let inner = unwrapped.payload;

    // Consumer opens the innermost Direct exactly as in the direct case — the binding
    // is oblivious to how the message was carried.
    let (received, handler) =
        unpack_trust_task::<GrantPayload>(&inner, &p.bob, &p.alice.to_resolved())
            .expect("unpack inner");

    assert_eq!(received.payload, doc.payload);
    assert_eq!(received.id, doc.id);
    assert_eq!(handler.peer(), Some(p.alice.id.as_str()));
    assert_eq!(handler.local(), Some(p.bob.id.as_str()));
}

#[test]
fn routed_roundtrips_through_a_relay() {
    let p = setup();
    let mediator = PrivateVid::generate("did:example:mediator");

    let doc = grant_doc(&p.alice.id, &p.bob.id);

    // Producer: inner Direct sealed to bob, wrapped in a Routed envelope sealed to the
    // first hop (the mediator), with the onward route ending at bob.
    let wire = pack_trust_task_routed(
        &doc,
        &p.alice,
        &p.bob.to_resolved(),
        &mediator.to_resolved(),
        std::slice::from_ref(&p.bob.id),
    )
    .expect("pack routed");

    // On the wire it is addressed to the first hop, not bob — and as with the
    // nested case above, TSP 1.0 encrypts the message kind, so a keys-free parse
    // reads the `Direct` placeholder rather than `Routed`. The hop learns it is
    // routing by opening the message, not by reading the envelope.
    let meta = MetaEnvelope::parse(&wire).expect("parse meta");
    assert_eq!(
        meta.message_type,
        MessageType::Direct,
        "the real kind is encrypted; a keys-free parse must not reveal it"
    );
    assert_eq!(meta.receiver, mediator.id);
    assert_eq!(meta.sender, p.alice.id);

    // The first hop unwraps its routing layer (sealed to it) and reads the next hop —
    // exactly what the messaging mediator does on the wire.
    let alice_resolved = p.alice.to_resolved();
    let unwrapped = direct::unpack(&wire, &mediator.decryption_key, &alice_resolved.signing_key)
        .expect("relay unwrap");
    let inner = match next_hop(&unwrapped).expect("decode route") {
        RouteStep::Forward {
            next,
            remaining,
            inner,
        } => {
            assert_eq!(next, p.bob.id, "forwarded to bob");
            assert!(remaining.is_empty(), "bob is the last hop");
            inner
        }
        RouteStep::Deliver { .. } => panic!("expected a forward step to bob"),
    };

    // The consumer opens the innermost Direct exactly as in the direct/nested cases.
    let (received, handler) =
        unpack_trust_task::<GrantPayload>(&inner, &p.bob, &p.alice.to_resolved())
            .expect("unpack inner");

    assert_eq!(received.payload, doc.payload);
    assert_eq!(received.id, doc.id);
    assert_eq!(handler.peer(), Some(p.alice.id.as_str()));
    assert_eq!(handler.local(), Some(p.bob.id.as_str()));
}

#[test]
fn direct_roundtrip_with_verified_sender() {
    let p = setup();

    let doc = grant_doc(&p.alice.id, &p.bob.id);
    let wire = pack_trust_task(&doc, &p.alice, &p.bob.to_resolved()).expect("pack");

    let (received, handler) =
        unpack_trust_task::<GrantPayload>(&wire, &p.bob, &p.alice.to_resolved()).expect("unpack");

    assert_eq!(received.payload, doc.payload);
    assert_eq!(received.id, doc.id);
    assert_eq!(received.issuer.as_deref(), Some(p.alice.id.as_str()));
    assert_eq!(received.recipient.as_deref(), Some(p.bob.id.as_str()));

    assert_eq!(handler.binding_uri(), BINDING_URI);
    assert_eq!(handler.peer(), Some(p.alice.id.as_str()));
    assert_eq!(handler.local(), Some(p.bob.id.as_str()));

    let resolved = handler
        .resolve_parties(&received)
        .expect("identity consistent");
    assert_eq!(resolved.issuer.as_deref(), Some(p.alice.id.as_str()));
    assert_eq!(resolved.recipient.as_deref(), Some(p.bob.id.as_str()));
}

#[test]
fn forged_in_band_issuer_triggers_identity_mismatch() {
    let p = setup();

    // The document claims an issuer that is not the VID that actually sealed it.
    let doc = grant_doc("did:web:attacker.example", &p.bob.id);
    let wire = pack_trust_task(&doc, &p.alice, &p.bob.to_resolved()).expect("pack");

    let (received, handler) =
        unpack_trust_task::<GrantPayload>(&wire, &p.bob, &p.alice.to_resolved()).expect("unpack");
    assert_eq!(received.issuer.as_deref(), Some("did:web:attacker.example"));
    assert_eq!(handler.peer(), Some(p.alice.id.as_str()));

    // §4.8.1: in-band issuer must match the transport-authenticated sender.
    let err = handler.resolve_parties(&received).unwrap_err();
    assert!(
        err.to_string().contains("issuer"),
        "expected an issuer mismatch, got: {err}"
    );
}

#[test]
fn envelope_is_sealed_and_carries_the_framework_type() {
    assert_eq!(
        ENVELOPE_TYPE,
        "https://trusttasks.org/binding/tsp/0.1/envelope"
    );

    let p = setup();
    let doc = grant_doc(&p.alice.id, &p.bob.id);
    let wire = pack_trust_task(&doc, &p.alice, &p.bob.to_resolved()).expect("pack");

    assert!(affinidi_tsp::is_tsp(&wire), "wire is a TSP message");
    // The envelope is encrypted — its plaintext type must not appear on the wire.
    assert!(
        !String::from_utf8_lossy(&wire).contains(ENVELOPE_TYPE),
        "the envelope must be sealed, not in cleartext"
    );
}

#[test]
fn rejects_a_non_trust_task_envelope() {
    let p = setup();

    // A valid TSP message whose payload is not a Trust Tasks envelope.
    let payload = serde_json::to_vec(&json!({
        "type": "https://example.com/some-other-protocol",
        "document": { "hello": "world" }
    }))
    .unwrap();
    let wire = direct::pack(
        &payload,
        MessageType::Direct,
        &p.alice.id,
        &p.bob.id,
        &p.alice.signing_key,
        &p.bob.to_resolved().encryption_key,
    )
    .unwrap()
    .bytes;

    let err = unpack_trust_task::<GrantPayload>(&wire, &p.bob, &p.alice.to_resolved()).unwrap_err();
    assert!(
        matches!(err, TspError::WrongEnvelopeType(_)),
        "expected WrongEnvelopeType, got: {err}"
    );
}

#[test]
fn verifying_against_the_wrong_sender_fails() {
    let p = setup();
    let carol = PrivateVid::generate("did:example:carol");

    let doc = grant_doc(&p.alice.id, &p.bob.id);
    let wire = pack_trust_task(&doc, &p.alice, &p.bob.to_resolved()).expect("pack");

    // bob tries to verify alice's message against carol's keys — the authenticated
    // seal does not check out.
    let err = unpack_trust_task::<GrantPayload>(&wire, &p.bob, &carol.to_resolved()).unwrap_err();
    assert!(
        matches!(err, TspError::Upstream(_) | TspError::SenderMismatch { .. }),
        "expected an authentication failure, got: {err}"
    );
}

/// The receiver VID in the clear is the one the sender wrote; the seal only
/// shows the message was encrypted to bob's key. A message sealed to bob's key
/// but naming another VID — the document addressed to that VID too — is not
/// opened as bob's, so bob never answers as that VID.
#[test]
fn a_message_naming_another_receiver_is_refused() {
    let p = setup();
    let other = "did:example:someone-else";

    let doc = grant_doc(&p.alice.id, other);
    let envelope = serde_json::to_vec(&json!({
        "type": ENVELOPE_TYPE,
        "document": serde_json::to_value(&doc).unwrap(),
    }))
    .unwrap();
    let wire = direct::pack(
        &envelope,
        MessageType::Direct,
        &p.alice.id,
        other,
        &p.alice.signing_key,
        &p.bob.to_resolved().encryption_key,
    )
    .unwrap()
    .bytes;

    let err = unpack_trust_task::<GrantPayload>(&wire, &p.bob, &p.alice.to_resolved()).unwrap_err();
    assert!(
        err.to_string().contains("not addressed to this receiver"),
        "expected a receiver refusal, got: {err}"
    );
}
