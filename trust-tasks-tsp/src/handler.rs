//! [`TspHandler`] — the framework's [`TransportHandler`] for the TSP binding.
//!
//! Constructed per-exchange by [`unpack_trust_task`](crate::unpack_trust_task)
//! (one per inbound message). The handler reports the locally-controlled VID as
//! `recipient` and the TSP-authenticated peer VID as `issuer`, then lets the
//! framework's default [`TransportHandler::resolve_parties`] apply SPEC §4.8.1
//! precedence unchanged. Because a TSP VID *is* a framework VID, no
//! normalisation is applied — comparison is exact string equality.

use serde_json::Value;
use trust_tasks_rs::{TransportContext, TransportHandler, TrustTask};

use crate::envelope::{delivery_id_length_ok, InvalidDeliveryId};
use crate::receipt::receipt_document;

/// Stable identifier for the TSP binding, per SPEC §9.3: binding `tsp/0.3`,
/// which requires TSP 1.0. The envelope `type` is still the `tsp/0.1` one.
pub const BINDING_URI: &str = "https://trusttasks.org/binding/tsp/0.3";

/// A [`TransportHandler`] for one TSP exchange.
///
/// `local` is the VID this party controls (the `VID_rcvr` it unwrapped the
/// message for). `peer` is the TSP-authenticated sender VID (`VID_sndr`). Both
/// are `Option<String>` to satisfy the trait's shape, but for a successfully
/// unpacked TSP message both are always `Some` — TSP has no unauthenticated
/// sender mode.
///
/// It also carries the envelope's `deliveryId` (binding `tsp/0.3` §2.1), when
/// the producer requested a delivery receipt: [`Self::delivery_id`], and
/// [`Self::delivery_receipt`] to build the receipt. The delivery id is never
/// handed to the framework pipeline — [`TransportHandler::derive_parties`]
/// reports the two VIDs and nothing else.
#[derive(Debug, Clone)]
pub struct TspHandler {
    local: Option<String>,
    peer: Option<String>,
    delivery_id: Option<String>,
}

impl TspHandler {
    /// Construct a handler from the recipient and authenticated-sender VIDs.
    pub fn new(local: impl Into<Option<String>>, peer: impl Into<Option<String>>) -> Self {
        Self {
            local: local.into(),
            peer: peer.into(),
            delivery_id: None,
        }
    }

    /// Builder: the delivery id the envelope carried (binding `tsp/0.3`
    /// §2.1), for an application whose own TSP stack opened the message and
    /// read it with [`Envelope::delivery_id`](crate::Envelope::delivery_id).
    /// [`unpack_trust_task`](crate::unpack_trust_task) and
    /// [`open_trust_task`](crate::open_trust_task) set it themselves.
    ///
    /// Fails when the id is not 1 to
    /// [`MAX_DELIVERY_ID_LEN`](crate::MAX_DELIVERY_ID_LEN) characters.
    pub fn with_delivery_id(
        self,
        delivery_id: impl Into<String>,
    ) -> Result<Self, InvalidDeliveryId> {
        let delivery_id = delivery_id.into();
        if !delivery_id_length_ok(&delivery_id) {
            return Err(InvalidDeliveryId::new(&delivery_id));
        }
        Ok(self.with_checked_delivery_id(Some(delivery_id)))
    }

    /// Set a delivery id [`Envelope::from_bytes`](crate::Envelope::from_bytes)
    /// already checked.
    pub(crate) fn with_checked_delivery_id(self, delivery_id: Option<String>) -> Self {
        Self {
            delivery_id,
            ..self
        }
    }

    /// The local party's VID, if set.
    pub fn local(&self) -> Option<&str> {
        self.local.as_deref()
    }

    /// The TSP-authenticated peer VID, if set.
    pub fn peer(&self) -> Option<&str> {
        self.peer.as_deref()
    }

    /// The `deliveryId` the envelope carried, if any: the producer's request
    /// for an end-to-end delivery receipt (binding `tsp/0.3` §2.1).
    ///
    /// An envelope whose `deliveryId` is not a string of 1 to
    /// [`MAX_DELIVERY_ID_LEN`](crate::MAX_DELIVERY_ID_LEN) characters is
    /// opened as one that requested no receipt: the id is dropped, the
    /// document is not refused.
    ///
    /// It is not the document `id`, not a `threadId`, and not an input to the
    /// SPEC §7.2 item 11 duplicate-execution record (§2.1 item 2); nothing in
    /// this crate passes it to the framework pipeline.
    pub fn delivery_id(&self) -> Option<&str> {
        self.delivery_id.as_deref()
    }

    /// The [`messaging/receipt`](crate::RECEIPT_TYPE) document that answers
    /// this message's delivery id, or `None` when the message requested no
    /// receipt (or either VID is unset).
    ///
    /// `confirms` is the delivery id exactly as received, `issuer` the local
    /// VID, `recipient` the TSP-authenticated sender — never an in-band
    /// `issuer` — and `issuedAt` now, in whole seconds. `id` is the new
    /// document's identifier.
    ///
    /// Sending it is the caller's: binding §2.1 makes the receipt a
    /// **SHOULD**, sent once the consumer *durably holds* the message
    /// (`messaging/receipt` Producer rule 3: after the item-11 record has been
    /// consulted, and again for a duplicate), and **MAY** be declined in
    /// silence. Seal it back to the sender with
    /// [`pack_trust_task`](crate::pack_trust_task), which sets no
    /// `deliveryId`: a receipt **must not** request a receipt.
    pub fn delivery_receipt(&self, id: impl Into<String>) -> Option<TrustTask<Value>> {
        receipt_document(
            id.into(),
            self.delivery_id.as_deref()?,
            self.local.as_deref()?,
            self.peer.as_deref()?,
        )
    }
}

impl TransportHandler for TspHandler {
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
