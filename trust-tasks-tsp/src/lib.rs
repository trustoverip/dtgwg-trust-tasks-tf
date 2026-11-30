//! ToIP Trust Spanning Protocol (TSP) transport binding for the Trust Tasks
//! framework.
//!
//! Wraps [`affinidi-tsp`](https://crates.io/crates/affinidi-tsp) so a Trust Task
//! document can ride as the authenticated, encrypted payload of a TSP 1.0
//! message — sealed to the recipient's *Verifiable Identifier* (VID) with
//! HPKE-Base, the producer's VID inside the sealed payload (ESSR), and signed
//! from the producer's VID. On unwrap, the
//! authenticated sender VID becomes the framework's transport-authenticated
//! sender for [SPEC §4.8.1] precedence.
//!
//! ## Binding URI
//!
//! `https://trusttasks.org/binding/tsp/0.3` ([`BINDING_URI`]). The envelope
//! `type` is unchanged since `tsp/0.1` ([`ENVELOPE_TYPE`]).
//!
//! ## TSP version
//!
//! The crate speaks TSP 1.0 ([`TSP_VERSION`]) and nothing else, as binding
//! `tsp/0.3` §2.2 requires. A message from a peer still on a TSP draft (Rev 2
//! or Rev 3) is refused from its version marker, before any key is used, as
//! [`TspError::UnsupportedTspVersion`] — by [`advertised_sender`] before the
//! sender is resolved, and by [`unpack_trust_task`] and [`TspConsumer`]. It
//! must not be answered. An unknown 1.x MINOR is not refused.
//!
//! ## Wire shape
//!
//! The TSP message **payload** (the plaintext TSP seals) is the JSON
//! serialisation of the binding *envelope object*:
//!
//! ```json
//! {
//!   "type": "https://trusttasks.org/binding/tsp/0.1/envelope",
//!   "document": { /* the full TrustTask<P> */ }
//! }
//! ```
//!
//! Unlike the DIDComm binding — which normalises a `sender_kid` to its bare DID —
//! a TSP VID *is* the framework VID, so no transformation is applied: the
//! authenticated `VID_sndr` is surfaced verbatim as the transport-authenticated
//! `issuer`. TSP has no anonymous/unauthenticated sender mode, so every envelope
//! this binding accepts carries a verified sender.
//!
//! The producer can ship a plain **Direct** message ([`pack_trust_task`], sealed
//! straight to the consumer) or relay it through intermediaries ([SPEC binding §5]):
//! a **Nested** envelope sealed to a single intermediary for metadata privacy
//! ([`pack_trust_task_nested`]), or a **Routed** envelope relayed through one or more
//! hops ([`pack_trust_task_routed`]). Routed/Nested relaying — where the messaging
//! mediator unwraps its outer layer and forwards the sealed inner — is the mediator's
//! job on the wire; the **consumer always opens the innermost Direct message**, which
//! [`unpack_trust_task`] handles regardless of how it was carried.
//!
//! ## Delivery receipts
//!
//! Binding `tsp/0.3` §2.1: a producer requests an end-to-end delivery receipt
//! by adding a `deliveryId` to the envelope — [`Envelope::with_delivery_id`],
//! sealed with [`pack_envelope`] (or [`pack_envelope_nested`] /
//! [`pack_envelope_routed`]). The consumer finds it on the transport handler
//! ([`TspHandler::delivery_id`]) that [`unpack_trust_task`] returns, or on the
//! [`Opened`] message [`open_trust_task`] returns, which
//! [`TspConsumer::receive_opened`] then runs through the guarded pipeline. The
//! delivery id never enters the pipeline: it is not the document `id`, not a
//! `threadId`, and not an input to the item-11 record. An id that is not a
//! string of 1 to [`MAX_DELIVERY_ID_LEN`] characters is dropped — the message
//! is opened as one that asked for no receipt — never refused.
//!
//! Sending the receipt is the caller's, once the message is durably held
//! (a **SHOULD**, and it **MAY** be declined in silence):
//! [`TspHandler::delivery_receipt`] builds the [`RECEIPT_TYPE`] document,
//! addressed to the TSP-authenticated sender, and [`pack_trust_task`] seals it
//! with no `deliveryId`, as §2.1 item 3 requires.
//!
//! ## Sealing through your own TSP stack
//!
//! The pack and unpack functions take raw VID keys and do the TSP seal
//! themselves. An application whose own TSP stack seals and opens messages —
//! a messaging SDK holding the keys and relationships — uses [`Envelope`]
//! instead: [`Envelope::new`] + [`Envelope::to_bytes`] give the plaintext to
//! seal, and [`Envelope::from_bytes`] checks the envelope `type` of the
//! plaintext its stack opened and yields the `document` as received. Binding
//! `tsp/0.2` §2.1's `deliveryId`, by which a producer requests a delivery
//! receipt, is [`Envelope::with_delivery_id`] / [`Envelope::delivery_id`]. That
//! skips the checks [`unpack_trust_task`] makes on the TSP message itself
//! (Direct carriage, cleartext sender and receiver VIDs), which are then the
//! application's stack's to make, and every SPEC §7.2 consumer check.
//!
//! ## The guarded inbound path
//!
//! [`unpack_trust_task`] opens the seal and stops there. The consumer
//! obligations of SPEC §7.2 still have to run over the document it returns,
//! and two of them are stateful: item 11's duplicate-execution record and the
//! freshness bound that lets that record be dropped.
//!
//! [`TspConsumer`] is that path with both wired, **on by default**. Binding §7
//! records that TSP data messages "do not inherently prevent replay", and
//! under §5's routed and nested carriage an intermediary may re-send the
//! sealed inner message — so an ordinary re-forward, with no attacker
//! involved, executes a consequential task twice unless the consumer keeps the
//! record. The record is keyed on the document `id` and never on the envelope,
//! which is resealed with fresh material on every send.
//!
//! A consumer that takes documents of **any** type and routes them on `type`
//! uses [`TspConsumer::receive_dispatched`] with a
//! [`trust_tasks_rs::AsyncDispatcher`]: an unknown type is answered
//! `unsupportedType`, and the record and freshness bound apply as they do to
//! [`TspConsumer::receive`]. [`pack_trust_task`] seals any document, the
//! dispatcher's error responses included.
//!
//! ## Sketch
//!
//! ```rust,ignore
//! use affinidi_tsp::PrivateVid;
//! use trust_tasks_tsp::{pack_trust_task, unpack_trust_task};
//!
//! // alice (producer) seals a document for bob:
//! let wire = pack_trust_task(&doc, &alice_private, &bob_resolved)?;
//!
//! // bob (consumer) opens it (alice's VID resolved for verification):
//! let (doc, handler) = unpack_trust_task::<MyPayload>(&wire, &bob_private, &alice_resolved)?;
//! ```
//!
//! [SPEC §4.8.1]: https://github.com/trustoverip/dtgwg-trust-tasks-tf/blob/main/SPEC.md#481-precedence-of-in-band-over-transport-derived-identity
//! [SPEC binding §5]: ../../bindings/tsp/0.3/spec.md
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

mod envelope;
mod error;
mod handler;
pub mod inbound;
mod pack;
mod receipt;

pub use envelope::{Envelope, InvalidDeliveryId, ENVELOPE_TYPE, MAX_DELIVERY_ID_LEN};
pub use error::TspError;
pub use handler::{TspHandler, BINDING_URI};
pub use inbound::TspConsumer;
pub use pack::{
    advertised_sender, open_trust_task, pack_envelope, pack_envelope_nested, pack_envelope_routed,
    pack_trust_task, pack_trust_task_nested, pack_trust_task_routed, unpack_trust_task, Opened,
    TSP_VERSION,
};
pub use receipt::RECEIPT_TYPE;
