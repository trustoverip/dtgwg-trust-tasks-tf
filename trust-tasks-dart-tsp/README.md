# trust_tasks_tsp

The [Trust Tasks](https://trusttasks.org) ToIP Trust Spanning Protocol (TSP)
transport binding ([`bindings/tsp/0.3`](https://trusttasks.org/binding/tsp/0.3))
for Dart, built on
[`affinidi_tsp`](https://github.com/affinidi/affinidi-tsp-dart). The Dart
counterpart of the Rust
[`trust-tasks-tsp`](https://crates.io/crates/trust-tasks-tsp) crate: it seals
the same envelope object, so a document sealed by either opens in the other.

> **Not yet on pub.dev.** Its dependency `affinidi_tsp` is published, but this
> package has not had its first release yet. Until it does, depend on it through
> a git reference.

Requires Dart 3.10 or later (the floor `affinidi_tsp` 0.2 sets).

## Sending

```dart
final wire = await packTrustTask(
  document.toJson((p) => p.toJson()),
  sender: alicePrivateVid,   // a TSP PrivateVid (didManager.toTspPrivateVid())
  receiver: bobPublicVid,    // resolved with SsiVidResolver().resolve(bob.id)
);
```

The message is a **Direct** TSP message, HPKE-sealed and signed. Its payload is
the envelope object with `type` `https://trusttasks.org/binding/tsp/0.1/envelope`
and `document` set to the Trust Task document. A TSP VID **is** a framework VID,
so nothing is transformed on the way in or out.

TSP signing is Ed25519; a VID's HPKE key agreement is derived from it, so build
identities from Ed25519 keys.

### Nested and routed carriage

```dart
// Nested: the Direct message to bob, wrapped in a layer sealed to his mediator.
final nested = await packTrustTaskNested(
  document, sender: alice, receiver: bob, intermediary: mediator,
);

// Routed: the layer is sealed to the first hop; the onward route ends at bob.
final routed = await packTrustTaskRouted(
  document, sender: alice, receiver: bob,
  firstHop: mediator, onwardRoute: [bob.id],
);
```

The intermediary opens only its own layer — an `affinidi_tsp` `HopPayload`
whose `inner` is the Direct message, sealed end to end to the receiver — and
forwards it. The receiver opens that inner message with `unpackTrustTask` or
`TspConsumer`, exactly as a Direct one.

### The envelope, and a delivery receipt

`TspEnvelope` is the envelope object without the seal: `TspEnvelope(document)`
and `toBytes()` give the plaintext `packTrustTask` seals, and
`TspEnvelope.fromBytes(plaintext)` reads one (refusing it `invalidBody` or
`wrongEnvelopeType` as `unpackTrustTask` does), for an application whose own
TSP stack seals and opens messages.

It is also how to request an end-to-end delivery receipt (§2.1):

```dart
final envelope = TspEnvelope(document).withDeliveryId(deliveryId);
final wire = await packEnvelope(envelope, sender: alice, receiver: bob);
// packEnvelopeNested / packEnvelopeRouted seal it in the inner message.
```

A delivery id is 1 to 256 characters, counted as Unicode scalar values
(`String.runes`, not `String.length`); `withDeliveryId` throws
`InvalidDeliveryIdException` otherwise. Choose it as `messaging/receipt` says:
unique among your deliveries to that recipient, never reused for another, not
derived from the content, and kept on a retry of the same delivery. A receipt
never carries one.

## Receiving

```dart
// One per process: its replay guard is the duplicate-execution record.
final consumer = TspConsumer(
  recipient: bobPrivateVid,
  allowedSenders: {aliceVid},   // optional; checked before the sender is resolved
);

final received = await consumer.receive<acl_grant.Payload, acl_grant.Response>(
  wire,
  spec: acl_grant.spec,
  decode: acl_grant.Payload.fromJson,
  encode: (p) => p.toJson(),
  encodeResponse: (r) => r.toJson(),
  handler: (doc, parties) async => respondWith(doc, newUrnUuid(), await grant(doc)),
);

if (received.reply != null) {
  await send(await consumer.packReply(received)); // sealed back to the sender
}
```

`receive` reads the message's named sender, resolves it (an allowlist is checked
first), opens the sealed message, then runs the SPEC §7.2 pipeline with the
authenticated sender as the transport identity (§3). It is `open` followed by
`consume`, and either half can be called alone. `received.outcome` is the
core library's sealed `ConsumeOutcome`; `received.reply` is the document to seal
back, or null when §8.1 or §7.1 says to stay silent.

A later version of the specification whose declared `extends` chain (SPEC
§5.2) reaches `spec`'s version is read as `spec`'s — pruned to the members its
schema knows, answered as `<received type>#response`; any other version is
`unsupportedVersion`, and another specification `unsupportedType`. Pass
`extendsIndex:` for third-party specifications.

Pass `recognizedExtensions:` with the `ext` namespaces you implement: a
document that marks any other namespace critical (`extCritical`, SPEC §4.5.2) is
refused `unsupportedExtension`. None are recognized by default.

A handler may keep its response out of the duplicate-execution record with
`Delivery.current!.withholdResponse()` (core `trust_tasks` 0.14.2): a duplicate
is then handed to it again with `Delivery.current!.isRedelivery` true, to answer
without executing it again.

Pass `onEvent:` to see what the reply deliberately does not say — a handler's
exception (which still propagates to you), why a proof failed, the identity
disagreement behind a suppressed refusal. It receives a `ServerEvent` from
`package:trust_tasks`, never changes the outcome, and whatever it throws is
dropped.

### Delivery receipts

A message whose envelope carries a `deliveryId` asks for a `messaging/receipt`
(§2.1). The id is surfaced beside the document, never inside it —
`received.deliveryId`, `unpacked.deliveryId`, `transport.deliveryId` — and never
reaches the pipeline: the same document under another delivery id is still a
duplicate. An id that is not a string of 1 to 256 characters is dropped, and the
document processed as one that asked for no receipt.

The library builds the receipt; sending it is yours, once the message is durably
held (after the record was consulted — receipt a duplicate too), or not at all:

```dart
final opened = await consumer.open(wire);
final received = await consumer.consume(opened, spec: …);
final receipt = await consumer.packDeliveryReceipt(received.transport);
if (receipt != null) await send(receipt); // sealed to the authenticated sender
```

`TspTransport.deliveryReceipt(id)` returns the receipt document itself (`confirms`
the id as received, `issuer` the local VID, `recipient` the authenticated sender,
`issuedAt` whole seconds), or null when none was requested.

### What is refused

Before the pipeline, with no reply possible — TSP has no anonymous sender, so
these leave nothing authenticated to answer (§4). They throw
`TspEnvelopeException`:

| `TspFailure` | Cause |
|---|---|
| `notForThisReceiver` | not a TSP message this VID can open — bad framing, wrong receiver, a failed signature or a payload that does not open, or an unresolvable sender |
| `senderNotAllowed` | not in `allowedSenders` — refused **before** the sender VID is resolved |
| `notSealed` | a signed-only message; §2 requires the payload sealed as well as signed |
| `notFinalRecipient` | a routed/nested message this VID only relays (§5.2) |
| `wrongEnvelopeType`, `invalidBody` | not a Trust Task envelope object: `invalidBody` for a payload that is not a JSON object (a byte order mark included), lacks a string `type` or a `document`, or names `type`, `document` or `deliveryId` twice; `wrongEnvelopeType` for any other `type` |
| `unsupportedTspVersion` | a peer on a TSP draft (MAJOR other than 1) — refused from the version marker, **before** the allowlist and sender resolution; see [TSP version](#tsp-version) |

Inside the pipeline, answered with a `trust-task-error` sealed back to the
authenticated sender: a body that does not deserialise is `malformedRequest`
(§4); an in-band `issuer` that is not the authenticated sender is
`identityMismatch`, sealed to the sender that actually authenticated.

A document larger than its specification's declared `maxDocumentBytes` (SPEC
§12.4) is `malformedRequest` too — checked once its `type` is routed, before the
duplicate record is written, and measured as the compact JSON encoding of the
document the envelope carried. A document read forward along `extends` is not
held to the implemented version's bound (its own version may declare a larger
one), and a specification that declares no bound gets none here.

### Duplicates

**On by default.** §7 records that TSP data messages "do not inherently prevent
replay", and under routed/nested carriage an intermediary may re-send the sealed
inner message. The record is keyed on the document `id`, never the TSP envelope,
which is resealed with fresh material on every send:

- the same document again → `DuplicateOutcome`, replied to with the first
  response, handler not called;
- a different document under the same `id` → `idConflict`;
- a record that cannot be consulted → `unavailable`, handler not called.

The default record is in-process. **Replicas must share a `replayGuard`.**

### Proofs

TSP authenticates the sender end-to-end in Direct and nested modes, so a
document may omit `proof` over this binding (§5.3) — unless its specification
requires one. Pass a `proofVerifier` (for example `DataIntegrityProofVerifier`
from `trust_tasks_proof`) to accept proofs; without one, a proof-bearing
document is refused rather than having its proof ignored. Proofs are verified
over the document exactly as it arrived.

## Scope

This package carries **Direct** messages (§5.1) and seals **nested** and
**routed** ones (§5.2): `packTrustTaskNested` / `packTrustTaskRouted`, and their
`packEnvelope*` forms for an envelope with a delivery id. On the receiving side
the consumer runs the message it is the final recipient of — the inner Direct
message an intermediary forwarded opens through the same path as any other —
while a layer this VID only relays is surfaced as `notFinalRecipient` rather
than executed. Relaying (opening a hop layer and forwarding its inner message)
is the intermediary's TSP stack's job, through `affinidi_tsp`'s `Tsp.open` and
`HopPayload`.

## TSP version

It speaks **TSP 1.0** (`YTSP-BAA`, the `tspVersion` constant) through
`affinidi_tsp` 0.2, as the Rust `trust-tasks-tsp` crate (on `affinidi-tsp`) and
`@openvtc/trust-tasks-tsp` (on `@openvtc/vti-tsp-js`) do. TSP has no version
negotiation: a message from a peer still on a draft — Rev 3 (`YTSP-AAC`), which
this package spoke before, or Rev 2 (`YTSP-AAB`) — is refused
`unsupportedTspVersion` from its version marker, before any key is used, and
`advertisedSender` reads no sender from it. Such a peer has to upgrade. MINOR
never gates a message (TSP 1.0 §3.1): a 1.x message with a MINOR this package does
not know is opened like any other, and one that then fails to open is
`notForThisReceiver`.

## Interoperability

The sealed envelope object is the one the Rust `trust-tasks-tsp` crate seals
(`{"type": …, "document": …}`, plus `deliveryId` when one is set, and nothing
else), pinned by a test. The tests run the repository's shared TSP vectors:
`test/interop_test.dart` opens every TSP 1.0 message in
`fixtures/tsp/messages.json` — one packed by the Rust `affinidi-tsp` 0.5.0 and
one by `trust-tasks-tsp` with a delivery id, whose receipt it builds — and
refuses its Rev 3 (`affinidi-tsp-go`) and Rev 2 (`@openvtc/vti-tsp-js` 0.2)
messages; `test/envelope_vectors_test.dart` runs `fixtures/tsp/envelopes.json`.

## License

Apache-2.0.
