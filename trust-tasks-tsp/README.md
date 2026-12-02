# trust-tasks-tsp

The ToIP **Trust Spanning Protocol** (TSP) transport binding for the
[Trust Tasks](https://trusttasks.org/) framework, built on
[`affinidi-tsp`](https://crates.io/crates/affinidi-tsp). It implements
[`bindings/tsp/0.3`](https://trusttasks.org/binding/tsp/0.3)
(binding URI `https://trusttasks.org/binding/tsp/0.3`).

A Trust Task document rides as the authenticated, encrypted payload of a TSP
1.0 message — sealed to the recipient's *Verifiable Identifier* (VID) with
HPKE-Base, the producer's VID inside the sealed payload (ESSR), and signed from
the producer's VID. On unwrap, the
authenticated sender VID becomes the framework's transport-authenticated sender
for [SPEC §4.8.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/blob/main/SPEC.md#481-precedence-of-in-band-over-transport-derived-identity)
precedence. TSP has no anonymous sender mode, so every envelope this binding
accepts carries a verified sender, surfaced verbatim (a TSP VID *is* the
framework VID).

```sh
cargo add trust-tasks-tsp
```

or, through the facade, `cargo add trust-tasks --features tsp`
and use `trust_tasks::tsp`.

## Wire shape

The TSP message payload is the JSON serialisation of the binding envelope:

```json
{
  "type": "https://trusttasks.org/binding/tsp/0.1/envelope",
  "document": { "…": "the full Trust Task document" }
}
```

The same `{type, document}` object is sealed by the TypeScript, Go and Dart TSP
bindings. The envelope `type` has not changed since `tsp/0.1`.

## TSP version

The crate speaks TSP 1.0 (`YTSP-BAA`, `TSP_VERSION`) through `affinidi-tsp`
0.5, and nothing else, as binding `tsp/0.3` §2.2 requires. A message from a peer
still on a TSP draft (Rev 3 `YTSP-AAC`, Rev 2 `YTSP-AAB`) is refused from its
version marker, before any key is used, as `TspError::UnsupportedTspVersion`.
Read the sender of an inbound message with `advertised_sender(&wire)`, which
refuses a draft before you resolve the sender; `affinidi_tsp::MetaEnvelope::parse`
reads any version, because a relay has to. Do not answer a refused message —
nothing in it is authenticated — but report it to the operator: TSP has no
version negotiation, so the peer has to upgrade. A 1.x message with a MINOR this
crate does not know is not refused for it.

## API

| Item | What it does |
|---|---|
| `pack_trust_task(&doc, &sender, &recipient)` | Seal a document as a **Direct** TSP message from a `PrivateVid` to a `ResolvedVid`. `doc` may be any serializable document, including a `TrustTask<serde_json::Value>` or an `ErrorResponse`. |
| `pack_trust_task_nested(…)`, `pack_trust_task_routed(…)` | The same inner Direct message, wrapped for a single intermediary (**Nested**, metadata privacy) or relayed through hops (**Routed**). Relaying is the mediator's job; the consumer always opens the innermost Direct message. |
| `pack_envelope(&envelope, &sender, &recipient)`, `pack_envelope_nested(…)`, `pack_envelope_routed(…)` | The same three carriages for an `Envelope` you built — the way to send a `deliveryId` (`Envelope::new(&doc)?.with_delivery_id(id)?`), which requests an end-to-end delivery receipt (binding §2.1). `pack_trust_task(…)` is `pack_envelope(&Envelope::new(&doc)?, …)`. |
| `advertised_sender(&wire)` | The sender VID the message names in its cleartext envelope, read without keys and unauthenticated — what to resolve before unpacking. A TSP draft is `TspError::UnsupportedTspVersion` here. |
| `unpack_trust_task::<P>(&wire, &recipient, &sender)` | Open and verify the seal, check the envelope, and return `(TrustTask<P>, TspHandler)`. It stops there: the SPEC §7.2 consumer checks still have to run. |
| `open_trust_task(&wire, &recipient, &sender)` → `Opened` | Every transport-level check of `unpack_trust_task`, stopping before the document is parsed: `document()` as received, `transport()` (the `TspHandler`), `delivery_id()`, `into_trust_task::<P>()`. Hand it to `TspConsumer::receive_opened` / `receive_opened_dispatched`. |
| `TspConsumer` | The guarded inbound path: unseal, then run `consume_inbound` with §7.2 item 11's duplicate-execution record and the consequential freshness bound **on by default**. `receive` for one payload type, `receive_dispatched` with an `AsyncDispatcher` for a consumer that routes on `type`; `receive_opened` / `receive_opened_dispatched` take an `Opened` message, so the caller reads its delivery id first. A `document` that does not deserialise is answered `malformedRequest` to the verified sender (binding §4) as `ConsumeOutcome::Rejected`. Dereferences to `trust_tasks_rs::GuardedConsumer`, the core it shares with the DIDComm bindings, whose `consume` / `consume_dispatched` take a message another TSP stack already opened. |
| `Envelope`, `ENVELOPE_TYPE` | The envelope object without the seal, for an application whose own TSP stack seals and opens messages (a messaging SDK holding the keys). `Envelope::new(&doc)?.to_bytes()` is the plaintext to seal — byte-for-byte what `pack_trust_task` seals; `Envelope::from_bytes(&plaintext)?` checks the envelope `type` (`TspError::WrongEnvelopeType`) and keeps the `document` as received (`document()`, `into_document()`, `into_trust_task::<P>()`). `with_delivery_id(id)` / `delivery_id()` carry binding §2.1's optional `deliveryId`, which requests an end-to-end delivery receipt (1 to 256 characters; `from_bytes` drops an id outside that rather than refusing the envelope). Without one the bytes are a `tsp/0.1` envelope's. It makes none of the checks on the TSP message itself that `unpack_trust_task` makes, and none of the §7.2 consumer checks: pass the document to `GuardedConsumer::consume_body` / `consume_body_dispatched` with a `TspHandler` naming the VIDs your stack authenticated. |
| `TspHandler`, `BINDING_URI` | The `TransportHandler` carrying the authenticated local and peer VIDs into the pipeline; it reports the binding URI `https://trusttasks.org/binding/tsp/0.3`. It also carries the envelope's `deliveryId` — `delivery_id()`, set by `unpack_trust_task` and `open_trust_task`, or `with_delivery_id(id)?` by an application whose own stack opened the message — which it never hands to the pipeline. |
| `TspHandler::delivery_receipt(id)`, `RECEIPT_TYPE` | The `messaging/receipt` 0.1 document a delivery id asks for, or `None` when none was requested: `confirms` the id exactly, from the local VID to the TSP-authenticated sender, `issuedAt` now in whole seconds. Sending it is yours (below). |
| `TSP_VERSION` | `"1.0"`, the one TSP version the crate seals and opens. |
| `TspError` | Envelope-layer failures (TSP version, seal, signature, carriage, envelope type). These are errors rather than framework error responses: there is no authenticated party to answer. |

## Delivery receipts

A producer that wants end-to-end evidence that the consumer holds a message
adds a `deliveryId` to the envelope (binding `tsp/0.3` §2.1): an id of 1 to 256
characters (Unicode scalar values) that is unique among its deliveries to that
recipient, never reused for another, not derived from the content, and kept on
a retry. Under routed or nested carriage the receipt is the only end-to-end
delivery evidence there is — a hop that forwards a message is not the consumer.

```rust,ignore
let envelope = Envelope::new(&doc)?.with_delivery_id(&delivery_id)?;
let wire = pack_envelope(&envelope, &alice, &bob_resolved)?;
```

The consumer reads it before the pipeline runs, and sends the receipt once it
durably holds the message — after the item-11 record has been consulted, and
again for a duplicate. Receipting is a **SHOULD** and may be declined in
silence; the library builds the receipt but never sends one by itself.

```rust,ignore
let opened = open_trust_task(&wire, &bob, &alice_resolved)?;
let receipt = opened.transport().delivery_receipt(new_id());
let outcome = INBOUND.receive_opened(opened, &bob.id, /* … */).await?;
if let Some(receipt) = receipt {
    send(pack_trust_task(&receipt, &bob, &alice_resolved)?); // no deliveryId on a receipt
}
```

The delivery id never reaches the pipeline: it is not the document `id`, not a
`threadId`, and not an input to the duplicate-execution record, so a document
re-sent under another delivery id is still a duplicate. A `deliveryId` that is
not a string of 1 to 256 characters is dropped — the document is delivered as
one that asked for no receipt — never refused. Settling a delivery on a
receipt you receive is yours too (`messaging/receipt`, Consumer rules): only a
receipt from the party the delivery was addressed to, never answered.

## Shared test vectors

`tests/tsp_version.rs`, `tests/envelope*.rs` and `tests/delivery_id.rs` read
the cross-language vectors in
[`fixtures/tsp/`](https://github.com/trustoverip/dtgwg-trust-tasks-tf/tree/main/fixtures/tsp):
the TSP 1.0 and draft messages with the keys that open them, and the envelope
encode / decode cases.

Use `TspConsumer` unless you have a reason not to. Binding §7 records that TSP
data messages do not inherently prevent replay, and under routed or nested
carriage an intermediary may re-send the sealed inner message — so an ordinary
re-forward executes a consequential task twice unless the consumer keeps the
record. The record is keyed on the document `id`, never on the envelope, which
is resealed with fresh material on every send. `TspConsumer::with_replay_guard`
takes a shared store for replicated consumers;
`TspConsumer::without_replay_record` exists for tasks where repeated execution
is safe and intended.

## Example

```sh
cargo run -p trust-tasks-tsp --example local_roundtrip
```

[`examples/local_roundtrip.rs`](https://github.com/trustoverip/dtgwg-trust-tasks-tf/blob/main/trust-tasks-tsp/examples/local_roundtrip.rs)
seals a document from one VID to another in-process and runs it through the
receiving pipeline.

## Versioning

This crate exposes `trust-tasks-rs` types in its public API, so every breaking
release of `trust-tasks-rs` is a breaking release of this crate too; otherwise
it versions on its own. Depend on the `trust-tasks` facade to take the crates
as one.

## License

Apache-2.0 — see
[`LICENSE`](https://github.com/trustoverip/dtgwg-trust-tasks-tf/blob/main/trust-tasks-tsp/LICENSE),
included in the published crate.
