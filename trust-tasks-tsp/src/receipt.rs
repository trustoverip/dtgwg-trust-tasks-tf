//! The `messaging/receipt` document a delivery id asks for.

use serde_json::{json, Value};
use trust_tasks_rs::{issued_at_now, TrustTask, TypeUri};

/// Type URI of the [`messaging/receipt`] 0.1 Trust Task: the delivery receipt a
/// `deliveryId` requests (binding `tsp/0.3` §2.1).
///
/// [`messaging/receipt`]: https://trusttasks.org/spec/messaging/receipt/0.1
pub const RECEIPT_TYPE: &str = "https://trusttasks.org/spec/messaging/receipt/0.1";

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
