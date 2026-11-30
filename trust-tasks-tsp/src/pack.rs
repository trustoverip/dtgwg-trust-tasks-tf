//! `pack_trust_task` / `unpack_trust_task` — convert a typed [`TrustTask`] into
//! and out of a TSP-sealed envelope.
//!
//! The TSP message payload is the JSON envelope object `{ "type":
//! ENVELOPE_TYPE, "document": <TrustTask<P>> }` ([`Envelope`]); TSP 1.0 seals
//! it to the recipient with HPKE-Base, the sender's VID inside the sealed
//! payload (ESSR), and signs it from the sender's VID. On unwrap the
//! authenticated `VID_sndr` is surfaced verbatim as the binding's
//! transport-authenticated peer (a TSP VID is a framework VID — no
//! transformation).

use affinidi_tsp::message::direct::{self, PackedMessage};
use affinidi_tsp::message::envelope::Envelope as TspFrame;
use affinidi_tsp::message::routed;
use affinidi_tsp::{MessageType, PrivateVid, ResolvedVid};
use serde::de::DeserializeOwned;
use serde::Serialize;
use trust_tasks_rs::TrustTask;

use crate::envelope::Envelope;
use crate::error::TspError;
use crate::handler::TspHandler;

/// The one TSP version this binding seals and opens: TSP 1.0 (`YTSP-BAA`),
/// through `affinidi-tsp` 0.5 (binding `tsp/0.3` §2.2).
///
/// A message in a TSP MAJOR other than 1 — the drafts Rev 3 (`YTSP-AAC`) and
/// Rev 2 (`YTSP-AAB`) among them — is refused as
/// [`TspError::UnsupportedTspVersion`]; an unknown 1.x MINOR is not a version
/// refusal (TSP 1.0 §3.1). TSP has no version negotiation, so a peer on a draft
/// has to upgrade.
pub const TSP_VERSION: &str = "1.0";

/// The sender VID a TSP message names in its cleartext envelope, read without
/// any key and without verifying anything — what a consumer receiving from
/// unknown senders resolves before calling [`unpack_trust_task`] or
/// [`TspConsumer`](crate::TspConsumer).
///
/// It is unauthenticated until the message is opened: use it only to decide
/// whether to open the message and to resolve the sender's keys.
///
/// A message in a TSP version this binding does not speak is refused here as
/// [`TspError::UnsupportedTspVersion`], before the sender is resolved (binding
/// `tsp/0.3` §2.2). Prefer this to `affinidi_tsp::MetaEnvelope::parse`, which
/// reads any version because a relay has to. Bytes that are not a TSP message
/// are [`TspError::Upstream`].
pub fn advertised_sender(wire: &[u8]) -> Result<String, TspError> {
    match TspFrame::decode_full(wire) {
        Ok(decoded) => Ok(decoded.envelope.sender),
        Err(e) => Err(version_refusal(&e).unwrap_or(TspError::Upstream(e))),
    }
}

/// [`TspError::UnsupportedTspVersion`] for a message whose version marker
/// declares a TSP MAJOR other than 1, read before any key is used.
fn refuse_unsupported_version(wire: &[u8]) -> Result<(), TspError> {
    match TspFrame::decode_full(wire) {
        Err(e) => version_refusal(&e).map_or(Ok(()), Err),
        Ok(_) => Ok(()),
    }
}

/// `affinidi-tsp` gates the MAJOR at the envelope and carries the MINOR, so
/// only its `VersionMismatch` is a version refusal.
fn version_refusal(e: &affinidi_tsp::TspError) -> Option<TspError> {
    match e {
        affinidi_tsp::TspError::VersionMismatch { found, .. } => {
            Some(TspError::UnsupportedTspVersion { major: *found })
        }
        _ => None,
    }
}

/// Wrap a Trust Task document in the binding envelope and TSP-seal it
/// (`Direct`) from `sender` to `recipient`.
///
/// `sender` is the producer's own [`PrivateVid`] (its signing + decryption
/// keys); `recipient` is the consumer's [`ResolvedVid`] (its public encryption
/// key), as obtained from a TSP VID resolver. Returns the raw TSP message bytes
/// (CESR qb2) ready for transport.
///
/// `doc` may be any serializable document — a typed one, a
/// `TrustTask<serde_json::Value>`, or the [`ErrorResponse`](trust_tasks_rs::ErrorResponse)
/// a dispatcher returns.
pub fn pack_trust_task<P>(
    doc: &TrustTask<P>,
    sender: &PrivateVid,
    recipient: &ResolvedVid,
) -> Result<Vec<u8>, TspError>
where
    P: Serialize,
{
    pack_envelope(&Envelope::new(doc)?, sender, recipient)
}

/// [`pack_trust_task`] for an [`Envelope`] the caller built — the way to send
/// a `deliveryId`, which requests an end-to-end delivery receipt (binding
/// `tsp/0.3` §2.1):
///
/// ```rust,ignore
/// let envelope = Envelope::new(&doc)?.with_delivery_id(&delivery_id)?;
/// let wire = pack_envelope(&envelope, &alice, &bob_resolved)?;
/// ```
///
/// `messaging/receipt` says how to choose the id: unique among this sender's
/// deliveries to `recipient`, never reused for another recipient, not derived
/// from the content, and kept on a retry of the same delivery. An envelope
/// carrying a receipt must not have one.
pub fn pack_envelope(
    envelope: &Envelope,
    sender: &PrivateVid,
    recipient: &ResolvedVid,
) -> Result<Vec<u8>, TspError> {
    Ok(seal_direct(envelope, sender, recipient)?.bytes)
}

/// Wrap a Trust Task document in the binding envelope, TSP-seal it (`Direct`) from
/// `sender` to the final `recipient`, then wrap *that* in an outer **`Nested`**
/// message sealed to `intermediary` (a metadata-privacy carriage — TSP §5.5).
///
/// On the wire the intermediary (typically the recipient's mediator) sees only the
/// outer envelope addressed to itself; it unwraps the `Nested` layer and forwards
/// the inner `Direct` message — sealed end-to-end to `recipient` — onward. The
/// recipient still opens the innermost `Direct` via [`unpack_trust_task`]; nothing
/// changes on the consumer side. `intermediary` is the intermediary's
/// [`ResolvedVid`] (its public encryption key).
pub fn pack_trust_task_nested<P>(
    doc: &TrustTask<P>,
    sender: &PrivateVid,
    recipient: &ResolvedVid,
    intermediary: &ResolvedVid,
) -> Result<Vec<u8>, TspError>
where
    P: Serialize,
{
    pack_envelope_nested(&Envelope::new(doc)?, sender, recipient, intermediary)
}

/// [`pack_trust_task_nested`] for an [`Envelope`] the caller built — one
/// carrying a `deliveryId`, say ([`pack_envelope`]). The delivery id is sealed
/// in the inner message, so only `recipient` sees it.
pub fn pack_envelope_nested(
    envelope: &Envelope,
    sender: &PrivateVid,
    recipient: &ResolvedVid,
    intermediary: &ResolvedVid,
) -> Result<Vec<u8>, TspError> {
    let inner = seal_direct(envelope, sender, recipient)?;
    let outer = routed::pack_nested(
        &inner,
        &sender.id,
        &intermediary.id,
        &sender.signing_key,
        &intermediary.encryption_key,
    )?;
    Ok(outer.bytes)
}

/// Wrap a Trust Task document in the binding envelope, TSP-seal it `Direct` to the
/// final `recipient`, then wrap *that* in a **`Routed`** message relayed through one or
/// more hops ([SPEC binding §5]).
///
/// The full relay path is `[first_hop, ..onward_route]`: the routing layer is sealed to
/// `first_hop`, and `onward_route` lists the VIDs it is forwarded through, ending at
/// `recipient`'s VID. Each hop unwraps its layer and forwards onward; only `recipient`
/// can open the inner Trust Task. `first_hop` is the first relay's [`ResolvedVid`] (its
/// public encryption key); `recipient` is the final recipient's. As with nested
/// carriage, the consumer side ([`unpack_trust_task`]) is unchanged — it still opens the
/// innermost `Direct` regardless of how the message was relayed.
pub fn pack_trust_task_routed<P>(
    doc: &TrustTask<P>,
    sender: &PrivateVid,
    recipient: &ResolvedVid,
    first_hop: &ResolvedVid,
    onward_route: &[String],
) -> Result<Vec<u8>, TspError>
where
    P: Serialize,
{
    pack_envelope_routed(
        &Envelope::new(doc)?,
        sender,
        recipient,
        first_hop,
        onward_route,
    )
}

/// [`pack_trust_task_routed`] for an [`Envelope`] the caller built — one
/// carrying a `deliveryId`, say ([`pack_envelope`]). A hop that accepts or
/// forwards the message is not the consumer (binding §2.1): only the
/// consumer's receipt is evidence of delivery.
pub fn pack_envelope_routed(
    envelope: &Envelope,
    sender: &PrivateVid,
    recipient: &ResolvedVid,
    first_hop: &ResolvedVid,
    onward_route: &[String],
) -> Result<Vec<u8>, TspError> {
    let inner = seal_direct(envelope, sender, recipient)?;
    let routed = routed::pack_routed(
        &inner.bytes,
        onward_route,
        &sender.id,
        &first_hop.id,
        &sender.signing_key,
        &first_hop.encryption_key,
    )?;
    Ok(routed.bytes)
}

/// TSP-seal the binding envelope `Direct` from `sender` to `recipient`,
/// returning the [`PackedMessage`] (so callers can either ship it directly or nest it).
fn seal_direct(
    envelope: &Envelope,
    sender: &PrivateVid,
    recipient: &ResolvedVid,
) -> Result<PackedMessage, TspError> {
    let payload = envelope.to_bytes();

    Ok(direct::pack(
        &payload,
        MessageType::Direct,
        &sender.id,
        &recipient.id,
        &sender.signing_key,
        &recipient.encryption_key,
    )?)
}

/// Unwrap a TSP message produced by [`pack_trust_task`] into a typed
/// [`TrustTask<P>`] plus a [`TspHandler`] populated with the authenticated peer
/// VID.
///
/// `recipient` is the consumer's own [`PrivateVid`], whose X25519 key opens the
/// HPKE-Base seal; `sender` is the [`ResolvedVid`] of the VID the message is
/// expected from, whose Ed25519 key verifies the signature — under TSP 1.0 that
/// signature, with the ESSR sender field inside the sealed payload, is what
/// authenticates the sender. A server receiving from unknown senders reads the
/// cleartext `VID_sndr` first with [`advertised_sender`], resolves it, then
/// calls this.
///
/// Refuses a message in a TSP MAJOR other than 1 (a peer on a TSP draft) as
/// [`TspError::UnsupportedTspVersion`], from its version marker and before any
/// key is used, whatever `sender` is passed. Rejects non-`Direct` carriage, any envelope whose cleartext sender does
/// not match the verified `sender` or whose cleartext receiver names a VID
/// other than `recipient`'s, and verifies the envelope `type`.
///
/// `P` is any deserializable payload: a generated type, or
/// `serde_json::Value` for a consumer that routes on `type` itself — see
/// [`TspConsumer::receive_dispatched`](crate::TspConsumer::receive_dispatched), which also keeps
/// the §7.2 item 11 record.
///
/// The envelope's `deliveryId`, when the producer requested a delivery
/// receipt (binding §2.1), is on the returned handler:
/// [`TspHandler::delivery_id`], and [`TspHandler::delivery_receipt`] builds
/// the receipt. It is not part of the document.
pub fn unpack_trust_task<P>(
    wire: &[u8],
    recipient: &PrivateVid,
    sender: &ResolvedVid,
) -> Result<(TrustTask<P>, TspHandler), TspError>
where
    P: DeserializeOwned,
{
    open_trust_task(wire, recipient, sender)?.into_trust_task()
}

/// A TSP message of this binding, opened and its envelope checked, the
/// carried `document` not yet parsed — what [`open_trust_task`] returns.
///
/// Hand it to [`TspConsumer::receive_opened`](crate::TspConsumer::receive_opened)
/// (or [`receive_opened_dispatched`](crate::TspConsumer::receive_opened_dispatched))
/// to run the guarded §7.2 pipeline over it, having first read what the
/// pipeline does not see — the `deliveryId` ([`Self::delivery_id`]) a
/// delivery receipt answers:
///
/// ```rust,ignore
/// let opened = open_trust_task(&wire, &bob, &alice_resolved)?;
/// let receipt = opened.transport().delivery_receipt(new_id());
/// let outcome = consumer.receive_opened(opened, &bob.id, /* … */).await?;
/// // Held, and checked against the item-11 record: send the receipt, if any.
/// if let Some(receipt) = receipt {
///     send(pack_trust_task(&receipt, &bob, &alice_resolved)?);
/// }
/// ```
///
/// It can only be built by [`open_trust_task`], so a value of this type has
/// passed every transport-level check of [`unpack_trust_task`].
#[derive(Debug, Clone)]
pub struct Opened {
    document: serde_json::Value,
    transport: TspHandler,
}

impl Opened {
    /// The carried document, as received — what a proof is verified over.
    pub fn document(&self) -> &serde_json::Value {
        &self.document
    }

    /// The authenticated parties, and the envelope's delivery id.
    pub fn transport(&self) -> &TspHandler {
        &self.transport
    }

    /// The envelope's `deliveryId`, if the producer requested a delivery
    /// receipt — [`TspHandler::delivery_id`].
    pub fn delivery_id(&self) -> Option<&str> {
        self.transport.delivery_id()
    }

    /// Deserialise the document as `TrustTask<P>` — the rest of
    /// [`unpack_trust_task`]. Fails with [`TspError::InvalidBody`] when it
    /// does not deserialise.
    pub fn into_trust_task<P>(self) -> Result<(TrustTask<P>, TspHandler), TspError>
    where
        P: DeserializeOwned,
    {
        let doc = serde_json::from_value(self.document).map_err(TspError::InvalidBody)?;
        Ok((doc, self.transport))
    }

    /// The document as received and the transport, for the consumer.
    pub(crate) fn into_parts(self) -> (serde_json::Value, TspHandler) {
        (self.document, self.transport)
    }
}

/// Open a TSP message: every transport-level rule of [`unpack_trust_task`],
/// stopping short of parsing the carried `document`. Returns it as received —
/// what a proof is verified over — with the authenticated parties and the
/// envelope's delivery id ([`Opened`]).
pub fn open_trust_task(
    wire: &[u8],
    recipient: &PrivateVid,
    sender: &ResolvedVid,
) -> Result<Opened, TspError> {
    // Binding `tsp/0.3` §2.2: a TSP draft is told apart from its version marker
    // before any key is used, so an operator sees "upgrade the peer" rather
    // than a failed decryption.
    refuse_unsupported_version(wire)?;

    let unpacked = direct::unpack(wire, &recipient.decryption_key, &sender.signing_key)?;

    if unpacked.message_type != MessageType::Direct {
        return Err(TspError::UnsupportedCarriage(unpacked.message_type));
    }

    // The signature verified against `sender`'s key; the cleartext envelope must
    // also name that VID, or it is claiming an identity it cannot prove.
    if unpacked.sender != sender.id {
        return Err(TspError::SenderMismatch {
            claimed: unpacked.sender,
            verified: sender.id.clone(),
        });
    }

    // The cleartext receiver VID is chosen by the sender: the seal proves only
    // that the message was encrypted to `recipient`'s key, not that the sender
    // addressed it to `recipient`'s VID. A message naming another VID is not
    // for this consumer, whose identity it would otherwise take as the
    // transport recipient (and so as the issuer of every answer). An empty
    // receiver is the NULL-VID form, opened as `recipient`.
    if !unpacked.receiver.is_empty() && unpacked.receiver != recipient.id {
        return Err(TspError::Upstream(affinidi_tsp::TspError::InvalidMessage(
            "the message is not addressed to this receiver".into(),
        )));
    }

    let envelope = Envelope::from_bytes(&unpacked.payload)?;

    // A TSP VID is a framework VID verbatim — no normalisation. The delivery
    // id rides on the handler, beside the parties, and never reaches the
    // pipeline (binding §2.1 item 2).
    let transport = TspHandler::new(Some(recipient.id.clone()), Some(sender.id.clone()))
        .with_checked_delivery_id(envelope.delivery_id().map(str::to_string));
    Ok(Opened {
        document: envelope.into_document(),
        transport,
    })
}
