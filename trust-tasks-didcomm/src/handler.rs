//! [`DidcommHandler`] — the framework's [`TransportHandler`] for DIDComm
//! v2.1.
//!
//! Constructed per-exchange (one per inbound message on the consumer
//! side; once per peer on the producer side). The handler reports the
//! locally-controlled DID as `recipient` and the DIDComm-verified peer
//! DID as `issuer`, then lets the framework's default
//! [`TransportHandler::resolve_parties`] apply SPEC.md §4.8.1
//! precedence unchanged.

use serde_json::Value;
use trust_tasks_rs::{TransportContext, TransportHandler, TrustTask};

use crate::delivery::{receipt_document, DeliveryId};

/// Stable identifier for the DIDComm binding, per SPEC.md §9.2.
///
/// `bindings/didcomm/0.2` §1. The binding identifier moved with the minor;
/// the envelope `type` ([`ENVELOPE_TYPE`](crate::ENVELOPE_TYPE)) deliberately
/// did not, so a 0.1 and a 0.2 implementation stay mutually intelligible on
/// the wire (binding §7.1).
pub const BINDING_URI: &str = "https://trusttasks.org/binding/didcomm/0.2";

/// A [`TransportHandler`] for one DIDComm v2.1 exchange.
///
/// `local` is the DID this party controls. `peer` is the
/// authcrypt-verified sender DID on the consumer side, or the configured
/// remote DID on the producer side.
///
/// Both fields are `Option<String>` so a caller can model a party it has
/// not established. The consumer path in [`unpack_trust_task`](crate::unpack_trust_task)
/// never leaves either side `None`: binding §2/§4 admit only authcrypt, which
/// always yields both a verified sender and the DID it was sealed to. A
/// handler built with `peer = None` makes the framework fall back entirely to
/// the document's in-band `proof`, so construct one only where that is what
/// you mean.
///
/// On the consumer side it also carries the message's `delivery_id` header
/// (binding `didcomm/0.2` §2.1), when the producer requested a delivery
/// receipt: [`Self::delivery_id`], and [`Self::delivery_receipt`] to build
/// the receipt. The delivery id is never handed to the framework pipeline —
/// [`TransportHandler::derive_parties`] reports the two DIDs and nothing
/// else.
#[derive(Debug, Clone)]
pub struct DidcommHandler {
    local: Option<String>,
    peer: Option<String>,
    delivery_id: Option<DeliveryId>,
}

impl DidcommHandler {
    /// Construct a handler. Either side may be `None`.
    pub fn new(local: impl Into<Option<String>>, peer: impl Into<Option<String>>) -> Self {
        Self {
            local: local.into(),
            peer: peer.into(),
            delivery_id: None,
        }
    }

    /// Builder: the delivery id the message carried (binding `didcomm/0.2`
    /// §2.1), for an application whose own DIDComm stack opened the message.
    /// [`unpack_trust_task`](crate::unpack_trust_task) and
    /// [`open_trust_task`](crate::open_trust_task) set it themselves.
    #[must_use]
    pub fn with_delivery_id(self, delivery_id: DeliveryId) -> Self {
        self.with_received_delivery_id(Some(delivery_id))
    }

    pub(crate) fn with_received_delivery_id(self, delivery_id: Option<DeliveryId>) -> Self {
        Self {
            delivery_id,
            ..self
        }
    }

    /// The local party's DID, if set.
    pub fn local(&self) -> Option<&str> {
        self.local.as_deref()
    }

    /// The verified peer DID, if set.
    pub fn peer(&self) -> Option<&str> {
        self.peer.as_deref()
    }

    /// The `delivery_id` header the message carried, if any: the producer's
    /// request for an end-to-end delivery receipt (binding `didcomm/0.2`
    /// §2.1).
    ///
    /// A header that is not a string of 1 to
    /// [`MAX_DELIVERY_ID_LEN`](crate::MAX_DELIVERY_ID_LEN) characters is read
    /// as no request: it is dropped, and the document is not refused.
    ///
    /// It is not the document `id`, not a `threadId`, and not an input to the
    /// SPEC §7.2 item 11 duplicate-execution record (§2.1 item 2); nothing in
    /// this crate passes it to the framework pipeline.
    pub fn delivery_id(&self) -> Option<&str> {
        self.delivery_id.as_ref().map(DeliveryId::as_str)
    }

    /// The [`messaging/receipt`](crate::RECEIPT_TYPE) document that answers
    /// this message's delivery id, or `None` when the message requested no
    /// receipt (or either DID is unset).
    ///
    /// `confirms` is the delivery id exactly as received, `issuer` the local
    /// DID, `recipient` the authcrypt-verified sender — never an in-band
    /// `issuer` — and `issuedAt` now, in whole seconds. `id` is the new
    /// document's identifier.
    ///
    /// Sending it is the caller's: binding §2.1 makes the receipt a
    /// **SHOULD**, sent once the consumer *durably holds* the message
    /// (`messaging/receipt` Producer rule 3: after the item-11 record has been
    /// consulted, and again for a duplicate), and **MAY** be declined in
    /// silence. Pack it back to the sender with
    /// [`pack_trust_task`](crate::pack_trust_task), which sets no
    /// `delivery_id`: a receipt **must not** request a receipt.
    pub fn delivery_receipt(&self, id: impl Into<String>) -> Option<TrustTask<Value>> {
        receipt_document(
            id.into(),
            self.delivery_id()?,
            self.local.as_deref()?,
            self.peer.as_deref()?,
        )
    }
}

impl TransportHandler for DidcommHandler {
    fn binding_uri(&self) -> &str {
        BINDING_URI
    }

    fn derive_parties(&self) -> TransportContext {
        TransportContext {
            issuer: self.peer.clone(),
            recipient: self.local.clone(),
        }
    }
}
