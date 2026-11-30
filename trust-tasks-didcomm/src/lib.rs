//! DIDComm v2.1 transport binding for the Trust Tasks framework.
//!
//! Wraps `affinidi-messaging-didcomm` so Trust Task documents can ride
//! inside an authcrypt'd DIDComm `Message` and survive any DIDComm-aware
//! transport (mediator pickup, raw HTTPS POST, message queue, paper
//! handoff for that matter).
//!
//! Authcrypt is the only inbound shape this binding accepts. Binding §2
//! makes it a **MUST** and §4 keeps anoncrypt, plaintext, and bare-JWS
//! envelopes out of the framework pipeline entirely: none of them yields
//! the transport-authenticated sender SPEC.md §4.8.1 needs, and a bare
//! JWS additionally has no recipient binding, so one signed message can
//! be delivered to every party in a deployment and each would accept it.
//!
//! ## Binding URI
//!
//! `https://trusttasks.org/binding/didcomm/0.2`
//!
//! The envelope `type` below deliberately did **not** change with the
//! binding's `0.1` → `0.2` minor (binding §1, §7.1) — only the binding
//! identifier did.
//!
//! ## Wire shape
//!
//! Each Trust Task document is packed into a DIDComm v2.1 `Message`
//! whose `type` is the framework-reserved URI:
//!
//! ```text
//! https://trusttasks.org/binding/didcomm/0.1/envelope
//! ```
//!
//! The `body` of that DIDComm message is the full `TrustTask<P>` JSON.
//! The outer envelope is then authcrypt'd (sender-authenticated +
//! encrypted to the recipient) before transmission. The authcrypt'd
//! `UnpackResult::Encrypted` carries a verified `sender_kid` (a DID URL
//! with a key fragment); the binding strips the fragment and uses the
//! DID as the framework's transport-authenticated `issuer` for SPEC.md
//! §4.8.1 precedence. A `sender_kid` carrying no fragment is an error —
//! see [`DidcommError::UnqualifiedSenderKid`].
//!
//! ## Accepting from many senders
//!
//! A consumer that receives from more than one peer declares a
//! [`SenderAllowlist`] and calls [`unpack_trust_task_from`], which reads
//! the envelope's `skid`, looks the sender up once, and decrypts once.
//!
//! ## Delivery receipts
//!
//! Binding `didcomm/0.2` §2.1: a producer requests an end-to-end delivery
//! receipt with a `delivery_id` header ([`DELIVERY_ID_HEADER`]) —
//! [`pack_trust_task_with_delivery_id`] with a [`DeliveryId`]. The consumer
//! finds it on the transport handler ([`DidcommHandler::delivery_id`]) that
//! [`unpack_trust_task`] returns, or on the [`Opened`] message
//! [`open_trust_task`] / [`open_trust_task_from`] return, which
//! [`DidcommConsumer::receive_opened`] then runs through the guarded pipeline.
//! The delivery id never enters the pipeline: it is not the document `id`,
//! not a `threadId` (§3.1 gives `thid` to that), and not an input to the
//! item-11 record. A header that is not a string of 1 to
//! [`MAX_DELIVERY_ID_LEN`] characters is dropped — the message is opened as
//! one that asked for no receipt — never refused.
//!
//! Sending the receipt is the caller's, once the message is durably held (a
//! **SHOULD**, and it **MAY** be declined in silence):
//! [`DidcommHandler::delivery_receipt`] builds the [`RECEIPT_TYPE`] document,
//! addressed to the authcrypt-verified sender, and [`pack_trust_task`] packs
//! it with no `delivery_id`, as §2.1 item 3 requires.
//!
//! ## The guarded inbound path
//!
//! [`unpack_trust_task`] opens the envelope and stops there. The consumer
//! obligations of SPEC.md §7.2 still have to run over the document it
//! returns, and two of them are stateful: item 11's duplicate-execution
//! record and the freshness bound that lets that record be dropped.
//!
//! [`DidcommConsumer`] is that path with both already wired, **on by
//! default**. It matters most here: §6 of the binding records that this
//! transport guarantees no freshness and that a mediator may re-deliver, so an
//! ordinary queue retry — no attacker involved — grants an ACL entry twice
//! unless the consumer keeps the record. The record is keyed on the document
//! `id` and never on the DIDComm `@id` or `thid`, because a redelivery
//! legitimately carries a fresh transport identifier for the same document.
//!
//! ## Sketch
//!
//! ```rust,ignore
//! use affinidi_messaging_didcomm::{DIDCommAgent, identity::PrivateIdentity};
//! use trust_tasks_didcomm::{pack_trust_task, unpack_trust_task};
//!
//! // alice (producer):
//! let mut agent = DIDCommAgent::new();
//! agent.add_identity(alice.clone());
//! agent.add_peer(bob.to_resolved());
//! let wire = pack_trust_task(&doc, &agent, &alice.did, &bob.did)?;
//!
//! // bob (consumer):
//! let mut agent = DIDCommAgent::new();
//! agent.add_identity(bob.clone());
//! agent.add_peer(alice.to_resolved());
//! let (doc, handler) = unpack_trust_task::<MyPayload>(&wire, &agent)?;
//! ```
//!
//! # Versioning
//!
//! This crate exposes `trust-tasks-rs` types in its own public API, so a
//! breaking change there breaks this crate's callers even when nothing here
//! changes. `cargo-semver-checks` cannot catch that: it compares each crate's
//! rustdoc against that crate's own published baseline, and does not track
//! type identity across dependency versions. The crates that share
//! `trust-tasks-rs` in their public API are therefore released as one
//! compatibility unit with a single shared version — see `version_group` in
//! `release-plz.toml`.

#![warn(missing_docs)]
#![warn(rust_2018_idioms)]

mod delivery;
mod error;
mod handler;
pub mod inbound;
mod pack;

pub use delivery::{
    DeliveryId, InvalidDeliveryId, DELIVERY_ID_HEADER, MAX_DELIVERY_ID_LEN, RECEIPT_TYPE,
};
pub use error::DidcommError;
pub use handler::{DidcommHandler, BINDING_URI};
pub use inbound::DidcommConsumer;
pub use pack::{
    advertised_sender_did, open_trust_task, open_trust_task_from, pack_trust_task,
    pack_trust_task_with_delivery_id, unpack_trust_task, unpack_trust_task_from, Opened,
    SenderAllowlist, ENVELOPE_TYPE,
};
