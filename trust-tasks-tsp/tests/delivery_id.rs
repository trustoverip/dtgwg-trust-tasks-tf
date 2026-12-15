//! Delivery ids and receipts (binding `tsp/0.3` §2.1): a producer sends a
//! `deliveryId` with [`pack_envelope`] (and its nested and routed forms), and
//! the consumer reads it — from [`unpack_trust_task`]'s handler, from
//! [`open_trust_task`], and around [`TspConsumer::receive_opened`] — without
//! it ever reaching the framework pipeline. The receipt is built from the
//! handler and addressed to the TSP-authenticated sender.
//!
//! The opened message is the shared vector in `fixtures/tsp/messages.json`,
//! which the TypeScript, Go and Dart TSP bindings open too.

use std::path::PathBuf;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Arc;

use affinidi_tsp::message::direct;
use affinidi_tsp::message::routed::{next_hop, RouteStep};
use affinidi_tsp::PrivateVid;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::time::SystemTime;
use trust_tasks_rs::{
    AsyncDispatcher, ConsumeOutcome, ErrorResponse, NoValidator, Payload, PayloadPolicy,
    ProofPolicy, ProofVerifier, ResolvedParties, TransportHandler, TrustTask, VerificationError,
};
use trust_tasks_tsp::{
    open_trust_task, pack_envelope, pack_envelope_nested, pack_envelope_routed, pack_trust_task,
    unpack_trust_task, Envelope, TspConsumer, TspHandler, RECEIPT_TYPE,
};

fn fixture() -> Value {
    let path = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../fixtures/tsp/messages.json");
    serde_json::from_str(&std::fs::read_to_string(path).expect("read fixture")).expect("fixture")
}

fn message(name: &str) -> Value {
    fixture()["messages"]
        .as_array()
        .expect("messages")
        .iter()
        .find(|m| m["name"] == name)
        .cloned()
        .unwrap_or_else(|| panic!("no fixture message {name}"))
}

fn unhex(hex: &str) -> Vec<u8> {
    (0..hex.len())
        .step_by(2)
        .map(|i| u8::from_str_radix(&hex[i..i + 2], 16).expect("hex"))
        .collect()
}

fn key(hex: &Value) -> [u8; 32] {
    unhex(hex.as_str().expect("key"))
        .try_into()
        .expect("32 bytes")
}

fn party(vid: &str) -> PrivateVid {
    let keys = &fixture()["parties"][vid];
    PrivateVid::from_keys(vid, key(&keys["ed25519Seed"]), key(&keys["x25519Private"]))
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
struct Echo {
    text: String,
}

impl Payload for Echo {
    const TYPE_URI: &'static str = "https://trusttasks.org/spec/example/echo/0.1";
}

struct NoVerifier;

#[async_trait::async_trait]
impl ProofVerifier for NoVerifier {
    async fn verify<P>(&self, _doc: &TrustTask<P>) -> Result<(), VerificationError>
    where
        P: Serialize + Send + Sync,
    {
        Ok(())
    }
}

const DELIVERY_ID: &str = "dlv-0b6e2c84-1d9a-4f37-8e51-7a3c9d2f6b10";

fn echo(id: &str, alice: &PrivateVid, bob: &PrivateVid) -> TrustTask<Echo> {
    let mut doc = TrustTask::for_payload(id, Echo { text: "hi".into() });
    doc.issuer = Some(alice.id.clone());
    doc.recipient = Some(bob.id.clone());
    doc.issued_at = Some(trust_tasks_rs::issued_at_now());
    doc
}

fn with_delivery_id(doc: &TrustTask<Echo>, id: &str) -> Envelope {
    Envelope::new(doc)
        .expect("envelope")
        .with_delivery_id(id)
        .expect("delivery id")
}

/// The receipt a handler builds, checked against `messaging/receipt`'s
/// Producer rules: `confirms` echoes the id exactly, from the local VID to
/// the authenticated sender, stamped now in whole seconds.
fn assert_receipt(handler: &TspHandler, delivery_id: &str, before: SystemTime) {
    let receipt = handler
        .delivery_receipt("urn:uuid:receipt-1")
        .expect("a receipt was requested");
    assert_eq!(receipt.id, "urn:uuid:receipt-1");
    assert_eq!(receipt.type_uri.to_string(), RECEIPT_TYPE);
    assert_eq!(receipt.payload, json!({ "confirms": delivery_id }));
    assert_eq!(receipt.issuer.as_deref(), handler.local());
    assert_eq!(receipt.recipient.as_deref(), handler.peer());
    let issued_at = receipt.issued_at.as_ref().expect("issuedAt").system_time();
    let whole = |t: SystemTime| affinidi_time::from_unix_seconds(affinidi_time::unix_seconds(t));
    assert_eq!(Some(issued_at), whole(issued_at), "whole seconds");
    assert!(Some(issued_at) >= whole(before));
    // No delivery id travels with a receipt; it carries none of its own.
    assert!(receipt.thread_id.is_none());
}

/// The shared vector: a message `trust-tasks-tsp` packed with a delivery id
/// opens with it, on every surface, and the document is unchanged by it.
#[tokio::test]
async fn the_shared_vector_opens_with_its_delivery_id() {
    let vector = message("tsp-1.0-trust-tasks-tsp-delivery-id");
    let wire = unhex(vector["wire"].as_str().unwrap());
    let alice = party("did:example:alice");
    let bob = party("did:example:bob");
    let expected_id = vector["deliveryId"].as_str().unwrap();
    let before = std::time::SystemTime::now();

    let (doc, handler) =
        unpack_trust_task::<Value>(&wire, &bob, &alice.to_resolved()).expect("opens");
    assert_eq!(serde_json::to_value(&doc).unwrap(), vector["document"]);
    assert_eq!(handler.delivery_id(), Some(expected_id));
    assert_receipt(&handler, expected_id, before);

    let receipt = handler.delivery_receipt("urn:uuid:receipt-1").unwrap();
    let expected = &vector["receipt"];
    assert_eq!(receipt.type_uri.to_string(), expected["type"]);
    assert_eq!(receipt.issuer.as_deref(), expected["issuer"].as_str());
    assert_eq!(receipt.recipient.as_deref(), expected["recipient"].as_str());
    assert_eq!(receipt.payload, expected["payload"]);

    let opened = open_trust_task(&wire, &bob, &alice.to_resolved()).expect("opens");
    assert_eq!(opened.delivery_id(), Some(expected_id));
    assert_eq!(opened.document(), &vector["document"]);
    assert_eq!(opened.transport().peer(), Some("did:example:alice"));

    // A message that asked for no receipt gets none.
    let plain = message("tsp-1.0-affinidi-tsp");
    let wire = unhex(plain["wire"].as_str().unwrap());
    let (_, handler) =
        unpack_trust_task::<Value>(&wire, &bob, &alice.to_resolved()).expect("opens");
    assert_eq!(handler.delivery_id(), None);
    assert!(handler.delivery_receipt("urn:uuid:receipt-2").is_none());
}

#[test]
fn pack_envelope_sends_the_delivery_id_and_pack_trust_task_none() {
    let alice = PrivateVid::generate("did:example:alice");
    let bob = PrivateVid::generate("did:example:bob");
    let doc = echo("urn:uuid:d1", &alice, &bob);

    let wire = pack_envelope(
        &with_delivery_id(&doc, DELIVERY_ID),
        &alice,
        &bob.to_resolved(),
    )
    .expect("pack");
    let (received, handler) =
        unpack_trust_task::<Echo>(&wire, &bob, &alice.to_resolved()).expect("unpack");
    assert_eq!(received, doc, "the delivery id is not part of the document");
    assert_eq!(handler.delivery_id(), Some(DELIVERY_ID));
    // It is not a party either: the pipeline sees the two VIDs only.
    let parties = handler.derive_parties();
    assert_eq!(parties.issuer.as_deref(), Some(alice.id.as_str()));
    assert_eq!(parties.recipient.as_deref(), Some(bob.id.as_str()));

    // `pack_envelope` of a plain envelope is `pack_trust_task`.
    let wire = pack_envelope(&Envelope::new(&doc).unwrap(), &alice, &bob.to_resolved()).unwrap();
    let (_, handler) = unpack_trust_task::<Echo>(&wire, &bob, &alice.to_resolved()).unwrap();
    assert_eq!(handler.delivery_id(), None);
    let wire = pack_trust_task(&doc, &alice, &bob.to_resolved()).unwrap();
    let (_, handler) = unpack_trust_task::<Echo>(&wire, &bob, &alice.to_resolved()).unwrap();
    assert_eq!(handler.delivery_id(), None);
}

/// Nested and routed carriage seal the delivery id in the inner message, which
/// only the consumer opens.
#[test]
fn nested_and_routed_carry_the_delivery_id_to_the_consumer() {
    let alice = PrivateVid::generate("did:example:alice");
    let bob = PrivateVid::generate("did:example:bob");
    let mediator = PrivateVid::generate("did:example:mediator");
    let envelope = with_delivery_id(&echo("urn:uuid:d2", &alice, &bob), DELIVERY_ID);

    let wire = pack_envelope_nested(
        &envelope,
        &alice,
        &bob.to_resolved(),
        &mediator.to_resolved(),
    )
    .expect("pack nested");
    let inner = direct::unpack(&wire, &mediator.decryption_key, &alice.verifying_key)
        .expect("intermediary unwrap")
        .payload;
    let (_, handler) = unpack_trust_task::<Echo>(&inner, &bob, &alice.to_resolved()).unwrap();
    assert_eq!(handler.delivery_id(), Some(DELIVERY_ID));

    let wire = pack_envelope_routed(
        &envelope,
        &alice,
        &bob.to_resolved(),
        &mediator.to_resolved(),
        std::slice::from_ref(&bob.id),
    )
    .expect("pack routed");
    let unwrapped = direct::unpack(&wire, &mediator.decryption_key, &alice.verifying_key)
        .expect("relay unwrap");
    let inner = match next_hop(&unwrapped).expect("route") {
        RouteStep::Forward { inner, .. } => inner,
        RouteStep::Deliver { .. } => panic!("expected a forward step"),
    };
    let (_, handler) = unpack_trust_task::<Echo>(&inner, &bob, &alice.to_resolved()).unwrap();
    assert_eq!(handler.delivery_id(), Some(DELIVERY_ID));
}

/// A `deliveryId` outside 1 to 256 characters costs the producer its receipt,
/// not the document (`fixtures/tsp/envelopes.json` pins the envelope reading).
#[test]
fn an_invalid_delivery_id_is_dropped_not_refused() {
    let alice = PrivateVid::generate("did:example:alice");
    let bob = PrivateVid::generate("did:example:bob");
    let doc = echo("urn:uuid:d3", &alice, &bob);
    for delivery_id in [json!(""), json!("x".repeat(257)), json!(7)] {
        let payload = serde_json::to_vec(&json!({
            "type": trust_tasks_tsp::ENVELOPE_TYPE,
            "document": doc,
            "deliveryId": delivery_id,
        }))
        .unwrap();
        let wire = direct::pack(
            &payload,
            affinidi_tsp::MessageType::Direct,
            &alice.id,
            &bob.id,
            &alice.signing_key,
            &bob.encryption_key,
        )
        .unwrap()
        .bytes;
        let (received, handler) =
            unpack_trust_task::<Echo>(&wire, &bob, &alice.to_resolved()).expect("opens");
        assert_eq!(received, doc);
        assert_eq!(handler.delivery_id(), None, "{delivery_id}");
        assert!(handler.delivery_receipt("urn:uuid:r").is_none());
    }
}

#[test]
fn a_handler_takes_a_delivery_id_within_the_bounds_only() {
    let handler = TspHandler::new(
        Some("did:example:bob".into()),
        Some("did:example:alice".into()),
    );
    assert!(handler.clone().with_delivery_id("").is_err());
    assert!(handler.clone().with_delivery_id("x".repeat(257)).is_err());
    let handler = handler.with_delivery_id(DELIVERY_ID).unwrap();
    assert_eq!(handler.delivery_id(), Some(DELIVERY_ID));
    assert_receipt(&handler, DELIVERY_ID, std::time::SystemTime::now());

    // No authenticated peer, no receipt: there is nobody to address it to.
    let anonymous = TspHandler::new(Some("did:example:bob".into()), None)
        .with_delivery_id(DELIVERY_ID)
        .unwrap();
    assert!(anonymous.delivery_receipt("urn:uuid:r").is_none());
}

/// Binding §2.1 item 2: the delivery id is not an input to the item-11
/// record. The same document re-sent under a *different* delivery id is still
/// the duplicate it is — and each delivery's id is read before the pipeline,
/// so the consumer can receipt both (`messaging/receipt` Producer rule 3).
#[tokio::test]
async fn the_delivery_id_does_not_reach_the_pipeline() {
    let alice = PrivateVid::generate("did:example:alice");
    let bob = PrivateVid::generate("did:example:bob");
    let consumer = TspConsumer::new();
    let doc = echo("urn:uuid:d4", &alice, &bob);
    let runs = AtomicUsize::new(0);

    let mut outcomes = Vec::new();
    for delivery_id in ["dlv-first", "dlv-second"] {
        let wire = pack_envelope(
            &with_delivery_id(&doc, delivery_id),
            &alice,
            &bob.to_resolved(),
        )
        .unwrap();
        let opened = open_trust_task(&wire, &bob, &alice.to_resolved()).expect("opens");
        assert_eq!(opened.delivery_id(), Some(delivery_id));
        let receipt = opened.transport().delivery_receipt("urn:uuid:receipt");
        let outcome = consumer
            .receive_opened::<Echo, Echo, NoVerifier, NoValidator, _, _>(
                opened,
                &bob.id,
                ProofPolicy::<NoVerifier>::AcceptUnverified,
                PayloadPolicy::<NoValidator>::AcceptUnvalidated,
                std::time::SystemTime::now(),
                || "urn:uuid:error".to_string(),
                |doc, _parties: ResolvedParties| {
                    runs.fetch_add(1, Ordering::SeqCst);
                    async move { Ok(doc.respond_with("urn:uuid:resp", Echo { text: "ok".into() })) }
                },
            )
            .await
            .expect("opened");
        // Held, and checked against the record: the receipt goes back to the
        // authenticated sender, sealed with no delivery id of its own.
        let receipt = receipt.expect("requested");
        assert_eq!(receipt.payload["confirms"], delivery_id);
        let sealed = pack_trust_task(&receipt, &bob, &alice.to_resolved()).unwrap();
        let (back, handler) =
            unpack_trust_task::<Value>(&sealed, &alice, &bob.to_resolved()).unwrap();
        assert_eq!(back.type_uri.to_string(), RECEIPT_TYPE);
        assert_eq!(handler.delivery_id(), None, "a receipt requests no receipt");
        outcomes.push(outcome);
    }
    assert!(matches!(outcomes[0], ConsumeOutcome::Handled(_)));
    assert!(
        matches!(outcomes[1], ConsumeOutcome::Duplicate { .. }),
        "keyed on the document id, not the delivery id: {:?}",
        outcomes[1]
    );
    assert_eq!(runs.load(Ordering::SeqCst), 1);
}

/// `receive_opened_dispatched` runs the dispatched pipeline over an opened
/// message, as `receive_dispatched` does over the wire.
#[tokio::test]
async fn receive_opened_dispatched_routes_on_type() {
    let alice = PrivateVid::generate("did:example:alice");
    let bob = PrivateVid::generate("did:example:bob");
    let runs = Arc::new(AtomicUsize::new(0));
    let counter = runs.clone();
    let dispatcher: AsyncDispatcher<ResolvedParties, Result<TrustTask<Value>, ErrorResponse>> =
        AsyncDispatcher::new().on_async::<Echo, _, _>(move |doc, _parties| {
            let counter = counter.clone();
            async move {
                counter.fetch_add(1, Ordering::SeqCst);
                Ok(doc.respond_with("urn:uuid:resp", json!({ "text": "ok" })))
            }
        });

    let wire = pack_envelope(
        &with_delivery_id(&echo("urn:uuid:d5", &alice, &bob), DELIVERY_ID),
        &alice,
        &bob.to_resolved(),
    )
    .unwrap();
    let opened = open_trust_task(&wire, &bob, &alice.to_resolved()).unwrap();
    assert_eq!(opened.delivery_id(), Some(DELIVERY_ID));
    let outcome = TspConsumer::new()
        .receive_opened_dispatched(
            opened,
            &bob.id,
            ProofPolicy::<NoVerifier>::AcceptUnverified,
            PayloadPolicy::<NoValidator>::AcceptUnvalidated,
            &dispatcher,
            std::time::SystemTime::now(),
            || "urn:uuid:error".to_string(),
            |parties| parties,
        )
        .await
        .unwrap();
    assert!(matches!(outcome, ConsumeOutcome::Handled(_)), "{outcome:?}");
    assert_eq!(runs.load(Ordering::SeqCst), 1);
}
