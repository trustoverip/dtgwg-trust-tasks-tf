//! Delivery ids and receipts (binding `didcomm/0.2` §2.1): a producer sends a
//! `delivery_id` header with [`pack_trust_task_with_delivery_id`], and the
//! consumer reads it — from [`unpack_trust_task`]'s handler, from
//! [`open_trust_task`] / [`open_trust_task_from`], and around
//! [`DidcommConsumer::receive_opened`] — without it reaching the framework
//! pipeline. The receipt is built from the handler, addressed to the verified
//! sender. The cross-language vector is in `fixtures/didcomm/messages.json`
//! (`tests/interop.rs`).

use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Arc;

use affinidi_messaging_didcomm::{identity::PrivateIdentity, DIDCommAgent, Message};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use trust_tasks_didcomm::{
    open_trust_task, open_trust_task_from, pack_trust_task, pack_trust_task_with_delivery_id,
    unpack_trust_task, DeliveryId, DidcommConsumer, DidcommHandler, SenderAllowlist,
    DELIVERY_ID_HEADER, ENVELOPE_TYPE, RECEIPT_TYPE,
};
use trust_tasks_rs::{
    AsyncDispatcher, ConsumeOutcome, ErrorResponse, NoValidator, Payload, PayloadPolicy,
    ProofPolicy, ProofVerifier, ResolvedParties, TransportHandler, TrustTask, VerificationError,
};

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

const DELIVERY_ID: &str = "dlv-5e8a1c3f-2b7d-4e90-a6c4-1f9b3d7e2a58";

struct Pair {
    alice: String,
    bob: String,
    alice_agent: DIDCommAgent,
    bob_agent: DIDCommAgent,
}

fn setup() -> Pair {
    let alice = PrivateIdentity::generate("did:peer:alice");
    let bob = PrivateIdentity::generate("did:peer:bob");
    let (alice_did, bob_did) = (alice.did.clone(), bob.did.clone());
    let (alice_resolved, bob_resolved) = (alice.to_resolved(), bob.to_resolved());
    let mut alice_agent = DIDCommAgent::new();
    alice_agent.add_identity(alice);
    alice_agent.add_peer(bob_resolved);
    let mut bob_agent = DIDCommAgent::new();
    bob_agent.add_identity(bob);
    bob_agent.add_peer(alice_resolved);
    Pair {
        alice: alice_did,
        bob: bob_did,
        alice_agent,
        bob_agent,
    }
}

fn echo(p: &Pair, id: &str) -> TrustTask<Echo> {
    let mut doc = TrustTask::for_payload(id, Echo { text: "hi".into() });
    doc.issuer = Some(p.alice.clone());
    doc.recipient = Some(p.bob.clone());
    doc.thread_id = Some("urn:uuid:thread-1".into());
    doc.parent_thread_id = Some("urn:uuid:parent-1".into());
    doc.issued_at = Some(trust_tasks_rs::issued_at_now());
    doc
}

fn delivery_id(id: &str) -> DeliveryId {
    DeliveryId::new(id).expect("a valid delivery id")
}

#[test]
fn a_delivery_id_travels_in_its_own_header() {
    let p = setup();
    let doc = echo(&p, "urn:uuid:d1");
    let wire = pack_trust_task_with_delivery_id(
        &doc,
        &p.alice_agent,
        &p.alice,
        &p.bob,
        &delivery_id(DELIVERY_ID),
    )
    .expect("pack");

    let (received, handler) =
        unpack_trust_task::<Echo>(&wire, &p.bob_agent, Some(&p.alice)).expect("unpack");
    assert_eq!(received, doc, "the delivery id is not part of the document");
    assert_eq!(handler.delivery_id(), Some(DELIVERY_ID));
    let parties = handler.derive_parties();
    assert_eq!(parties.issuer.as_deref(), Some(p.alice.as_str()));
    assert_eq!(parties.recipient.as_deref(), Some(p.bob.as_str()));

    // Not `thid`: §3.1 gives that to the document's `threadId`.
    let opened = open_trust_task(&wire, &p.bob_agent, Some(&p.alice)).expect("open");
    assert_eq!(opened.delivery_id(), Some(DELIVERY_ID));
    assert_eq!(opened.thid(), Some("urn:uuid:thread-1"));
    assert_eq!(opened.pthid(), Some("urn:uuid:parent-1"));
    assert_eq!(opened.document(), &serde_json::to_value(&doc).unwrap());

    let allowlist = SenderAllowlist::new([p.alice.clone()]);
    let opened = open_trust_task_from(&wire, &p.bob_agent, &allowlist).expect("open");
    assert_eq!(opened.delivery_id(), Some(DELIVERY_ID));

    // Without one, nothing is surfaced and nothing is to be receipted.
    let wire = pack_trust_task(&doc, &p.alice_agent, &p.alice, &p.bob).unwrap();
    let (_, handler) = unpack_trust_task::<Echo>(&wire, &p.bob_agent, Some(&p.alice)).unwrap();
    assert_eq!(handler.delivery_id(), None);
    assert!(handler.delivery_receipt("urn:uuid:r").is_none());
}

#[test]
fn the_receipt_goes_to_the_verified_sender() {
    let p = setup();
    let wire = pack_trust_task_with_delivery_id(
        &echo(&p, "urn:uuid:d2"),
        &p.alice_agent,
        &p.alice,
        &p.bob,
        &delivery_id(DELIVERY_ID),
    )
    .unwrap();
    let (_, handler) = unpack_trust_task::<Echo>(&wire, &p.bob_agent, Some(&p.alice)).unwrap();

    let receipt = handler
        .delivery_receipt("urn:uuid:receipt-1")
        .expect("requested");
    assert_eq!(receipt.id, "urn:uuid:receipt-1");
    assert_eq!(receipt.type_uri.to_string(), RECEIPT_TYPE);
    assert_eq!(receipt.payload, json!({ "confirms": DELIVERY_ID }));
    assert_eq!(receipt.issuer.as_deref(), Some(p.bob.as_str()));
    assert_eq!(receipt.recipient.as_deref(), Some(p.alice.as_str()));
    let issued_at = receipt.issued_at.as_ref().unwrap().system_time();
    assert_eq!(
        Some(issued_at),
        affinidi_time::from_unix_seconds(affinidi_time::unix_seconds(issued_at)),
        "whole seconds"
    );

    // Packed back with `pack_trust_task`, it requests no receipt of its own.
    let wire = pack_trust_task(&receipt, &p.bob_agent, &p.bob, &p.alice).unwrap();
    let (back, handler) = unpack_trust_task::<Value>(&wire, &p.alice_agent, Some(&p.bob)).unwrap();
    assert_eq!(back.payload["confirms"], DELIVERY_ID);
    assert_eq!(handler.delivery_id(), None);
}

/// A `delivery_id` header outside 1 to 256 characters costs the producer its
/// receipt, not the document.
#[test]
fn an_invalid_header_is_dropped_not_refused() {
    let p = setup();
    let doc = echo(&p, "urn:uuid:d3");
    for header in [json!(""), json!("x".repeat(257)), json!(7), json!(null)] {
        let mut msg = Message::new(ENVELOPE_TYPE, serde_json::to_value(&doc).unwrap())
            .from(p.alice.clone())
            .to(vec![p.bob.clone()]);
        msg.extra
            .insert(DELIVERY_ID_HEADER.to_string(), header.clone());
        let wire = p
            .alice_agent
            .pack_authcrypt(&msg, &p.alice, &p.bob)
            .unwrap();
        let (received, handler) =
            unpack_trust_task::<Echo>(&wire, &p.bob_agent, Some(&p.alice)).expect("opens");
        assert_eq!(received, doc);
        assert_eq!(handler.delivery_id(), None, "{header}");
    }
}

#[test]
fn a_delivery_id_is_1_to_256_characters() {
    assert_eq!(DeliveryId::new("").unwrap_err().length(), 0);
    assert_eq!(DeliveryId::new("x".repeat(257)).unwrap_err().length(), 257);
    assert!(DeliveryId::new("\u{1F600}".repeat(256)).is_ok());
    assert_eq!(delivery_id(DELIVERY_ID).as_str(), DELIVERY_ID);

    let handler = DidcommHandler::new(Some("did:example:bob".into()), None)
        .with_delivery_id(delivery_id(DELIVERY_ID));
    assert_eq!(handler.delivery_id(), Some(DELIVERY_ID));
    assert!(
        handler.delivery_receipt("urn:uuid:r").is_none(),
        "no authenticated sender to address it to"
    );
}

/// Binding §2.1 item 2: the delivery id is not an input to the item-11
/// record. The same document re-sent under a different delivery id is still
/// a duplicate, and each delivery's id is read before the pipeline runs.
#[tokio::test]
async fn the_delivery_id_does_not_reach_the_pipeline() {
    let p = setup();
    let consumer = DidcommConsumer::new();
    let doc = echo(&p, "urn:uuid:d4");
    let runs = AtomicUsize::new(0);

    let mut outcomes = Vec::new();
    for id in ["dlv-first", "dlv-second"] {
        let wire = pack_trust_task_with_delivery_id(
            &doc,
            &p.alice_agent,
            &p.alice,
            &p.bob,
            &delivery_id(id),
        )
        .unwrap();
        let opened = open_trust_task(&wire, &p.bob_agent, Some(&p.alice)).unwrap();
        assert_eq!(opened.delivery_id(), Some(id));
        let outcome = consumer
            .receive_opened::<Echo, Echo, NoVerifier, NoValidator, _, _>(
                opened,
                &p.bob,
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
            .unwrap();
        outcomes.push(outcome);
    }
    assert!(
        matches!(outcomes[0], ConsumeOutcome::Handled(_)),
        "{:?}",
        outcomes[0]
    );
    assert!(
        matches!(outcomes[1], ConsumeOutcome::Duplicate { .. }),
        "{:?}",
        outcomes[1]
    );
    assert_eq!(runs.load(Ordering::SeqCst), 1);
}

/// `receive_opened` keeps the §3.1 thread cross-check: a `thid` that disagrees
/// with the document's `threadId` is still `malformedRequest`.
#[tokio::test]
async fn receive_opened_keeps_the_thread_cross_check() {
    let p = setup();
    let doc = echo(&p, "urn:uuid:d5");
    let msg = Message::new(ENVELOPE_TYPE, serde_json::to_value(&doc).unwrap())
        .from(p.alice.clone())
        .to(vec![p.bob.clone()])
        .thid("urn:uuid:another-thread");
    let wire = p
        .alice_agent
        .pack_authcrypt(&msg, &p.alice, &p.bob)
        .unwrap();
    let opened = open_trust_task(&wire, &p.bob_agent, Some(&p.alice)).unwrap();
    let outcome = DidcommConsumer::new()
        .receive_opened::<Echo, Echo, NoVerifier, NoValidator, _, _>(
            opened,
            &p.bob,
            ProofPolicy::<NoVerifier>::AcceptUnverified,
            PayloadPolicy::<NoValidator>::AcceptUnvalidated,
            std::time::SystemTime::now(),
            || "urn:uuid:error".to_string(),
            |_doc, _parties| async move { panic!("the handler ran") },
        )
        .await
        .unwrap();
    match outcome {
        ConsumeOutcome::Rejected(err) => {
            assert_eq!(err.payload.code.to_string(), "malformedRequest")
        }
        other => panic!("expected malformedRequest, got {other:?}"),
    }
}

#[tokio::test]
async fn receive_opened_dispatched_routes_on_type() {
    let p = setup();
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
    let wire = pack_trust_task_with_delivery_id(
        &echo(&p, "urn:uuid:d6"),
        &p.alice_agent,
        &p.alice,
        &p.bob,
        &delivery_id(DELIVERY_ID),
    )
    .unwrap();
    let opened = open_trust_task(&wire, &p.bob_agent, Some(&p.alice)).unwrap();
    let outcome = DidcommConsumer::new()
        .receive_opened_dispatched(
            opened,
            &p.bob,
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
