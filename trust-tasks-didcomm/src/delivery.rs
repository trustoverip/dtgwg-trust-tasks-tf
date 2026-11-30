//! Delivery ids and delivery receipts (binding `didcomm/0.2` §2.1).
//!
//! A producer that wants end-to-end evidence that the consumer holds a message
//! adds a `delivery_id` header ([`DELIVERY_ID_HEADER`]) — a string of 1 to 256
//! characters — to the DIDComm message. The consumer answers it with a
//! [`messaging/receipt`](RECEIPT_TYPE) document, carried back as an ordinary
//! envelope of this binding.

use std::fmt;

use serde_json::{json, Value};
use trust_tasks_rs::{issued_at_now, TrustTask, TypeUri};

/// The DIDComm header carrying the delivery id (binding `didcomm/0.2` §2.1).
pub const DELIVERY_ID_HEADER: &str = "delivery_id";

/// The longest delivery id the binding allows, in characters — Unicode scalar
/// values, as JSON Schema's `maxLength` counts them, not UTF-8 bytes or UTF-16
/// code units (binding `didcomm/0.2` §2.1: a string of 1 to 256 characters).
pub const MAX_DELIVERY_ID_LEN: usize = 256;

/// Type URI of the [`messaging/receipt`] 0.1 Trust Task: the delivery receipt a
/// `delivery_id` requests (binding `didcomm/0.2` §2.1).
///
/// [`messaging/receipt`]: https://trusttasks.org/spec/messaging/receipt/0.1
pub const RECEIPT_TYPE: &str = "https://trusttasks.org/spec/messaging/receipt/0.1";

/// A delivery id the binding does not allow: not 1 to
/// [`MAX_DELIVERY_ID_LEN`] characters. Returned by [`DeliveryId::new`].
#[derive(Debug, Clone, PartialEq, Eq, thiserror::Error)]
#[error("a delivery id is 1 to {MAX_DELIVERY_ID_LEN} characters (got {length})")]
pub struct InvalidDeliveryId {
    length: usize,
}

impl InvalidDeliveryId {
    /// The refused id's length, in characters.
    pub fn length(&self) -> usize {
        self.length
    }
}

/// A delivery id the binding allows: a string of 1 to
/// [`MAX_DELIVERY_ID_LEN`] characters, by which a producer requests an
/// end-to-end delivery receipt. Send one with
/// [`pack_trust_task_with_delivery_id`](crate::pack_trust_task_with_delivery_id).
///
/// The producer chooses it under `messaging/receipt`: unique among its
/// deliveries to this recipient, never reused for another recipient, not
/// derived from the content, and kept on a retry of the same delivery.
#[derive(Debug, Clone, PartialEq, Eq, Hash)]
pub struct DeliveryId(String);

impl DeliveryId {
    /// Check `id` against the binding's bounds. Fails when it is not 1 to
    /// [`MAX_DELIVERY_ID_LEN`] characters.
    pub fn new(id: impl Into<String>) -> Result<Self, InvalidDeliveryId> {
        let id = id.into();
        let length = id.chars().count();
        if (1..=MAX_DELIVERY_ID_LEN).contains(&length) {
            Ok(Self(id))
        } else {
            Err(InvalidDeliveryId { length })
        }
    }

    /// The id.
    pub fn as_str(&self) -> &str {
        &self.0
    }

    /// The id, as an owned string.
    pub fn into_string(self) -> String {
        self.0
    }
}

impl AsRef<str> for DeliveryId {
    fn as_ref(&self) -> &str {
        &self.0
    }
}

impl fmt::Display for DeliveryId {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(&self.0)
    }
}

/// The delivery id a received header carries, if it is one the binding
/// allows. Anything else — not a string, empty, too long — is dropped, never
/// refused: §2.1 keeps the header out of the framework pipeline, so a bad one
/// costs the producer its receipt, not the document.
pub(crate) fn received_delivery_id(header: Option<&Value>) -> Option<DeliveryId> {
    match header {
        Some(Value::String(id)) => DeliveryId::new(id.clone()).ok(),
        _ => None,
    }
}

/// The receipt for `delivery_id`, from `local` to the authenticated `peer`
/// (`messaging/receipt` Producer rules 2 and 4).
pub(crate) fn receipt_document(
    id: String,
    delivery_id: &str,
    local: &str,
    peer: &str,
) -> Option<TrustTask<Value>> {
    let type_uri: TypeUri = RECEIPT_TYPE.parse().ok()?;
    let mut doc = TrustTask::new(id, type_uri, json!({ "confirms": delivery_id }));
    doc.issuer = Some(local.to_string());
    doc.recipient = Some(peer.to_string());
    doc.issued_at = Some(issued_at_now());
    Some(doc)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_delivery_id_is_1_to_256_characters() {
        assert_eq!(DeliveryId::new("").unwrap_err().length(), 0);
        assert!(DeliveryId::new("é".repeat(256)).is_ok());
        assert_eq!(DeliveryId::new("x".repeat(257)).unwrap_err().length(), 257);
    }

    #[test]
    fn a_header_the_binding_does_not_allow_is_dropped() {
        for header in [
            json!(""),
            json!("x".repeat(257)),
            json!(7),
            json!(null),
            json!(["a"]),
        ] {
            assert_eq!(received_delivery_id(Some(&header)), None, "{header}");
        }
        assert_eq!(received_delivery_id(None), None);
        assert_eq!(
            received_delivery_id(Some(&json!("dlv-1"))).map(DeliveryId::into_string),
            Some("dlv-1".to_string())
        );
    }
}
