# @openvtc/trust-tasks-tsp

The [Trust Tasks](https://trusttasks.org) ToIP Trust Spanning Protocol (TSP)
transport binding ([`bindings/tsp/0.3`](https://trusttasks.org/binding/tsp/0.3))
for TypeScript, on
[`@openvtc/vti-tsp-js`](https://www.npmjs.com/package/@openvtc/vti-tsp-js) — the
pure-TypeScript TSP the VTA browser plugin uses (browser, Node, React Native, no
WASM). It speaks **TSP 1.0** (`YTSP-BAA`), the released specification, which is
byte-compatible with the Rust `affinidi-tsp` the VTA and Keyring use. The
counterpart of the Rust `trust-tasks-tsp` crate, the Dart
`trust_tasks_tsp` package and the Go `trust-tasks-go/tsp` module: all seal the
same envelope object.

```console
npm install @openvtc/trust-tasks @openvtc/trust-tasks-tsp
```

Requires **Node.js 20.19 or later** (`engines`), or a browser or React Native
runtime with the global Web Crypto API (`crypto.randomUUID`, which browsers
expose only in a secure context). The package is ESM; its `exports` carry a
`default` condition, so `require()` also works on a Node.js that can load ESM
synchronously (20.19+, 22.12+).

## Sending

```ts
const wire = await packTrustTask(document, {
  senderVid, receiverVid,
  keys: { senderSigningKey, receiverEncryptionKey },
});
```

The message is a **Direct** TSP 1.0 message, HPKE-Base sealed and signed. Its payload
is the envelope object `{"type": "https://trusttasks.org/binding/tsp/0.1/envelope",
"document": …}`. A TSP VID **is** a framework VID, so nothing is transformed.

### A delivery receipt

To ask the consumer for an end-to-end delivery receipt (binding §2.1), build the
envelope yourself and add a `deliveryId` — 1 to 256 characters, counted as
Unicode code points (`InvalidDeliveryIdError` otherwise):

```ts
const wire = await packEnvelope(new Envelope(document).withDeliveryId(deliveryId), params);
```

Choose the id under `messaging/receipt`: unique among your deliveries to this
receiver, never reused for another receiver, not derived from the content, and
kept on a retry of the same delivery.

### Nested and routed carriage

`packTrustTaskNested` (and `packEnvelopeNested`) seal the Direct message to the
final receiver, then wrap it in a **Nested** message sealed to an
`intermediary: { vid, encryptionKey }`, typically the receiver's mediator.
`packTrustTaskRouted` (and `packEnvelopeRouted`) wrap it in a **Routed** message
sealed to `firstHop: { vid, encryptionKey }` and carrying `onwardRoute`, the
VIDs it is forwarded through after the first hop, ending at the receiver. A
relay opens its layer with `@openvtc/vti-tsp-js`'s `unpack` (and `nextHop`) and
forwards the inner message, which the receiver opens like a Direct one.

### The envelope on its own

An application whose own TSP stack seals and opens messages needs only the
envelope object: `new Envelope(document).withDeliveryId(id).toBytes()` is the
plaintext to seal, and `Envelope.fromBytes(plaintext)` reads what the open
returned (`document` as received, `deliveryId`). It applies the same rules as
`unpackTrustTask`: `invalidBody` for a payload that is not a JSON object (a byte
order mark included) or names `type`, `document` or `deliveryId` twice,
`wrongEnvelopeType` for any other `type`; a `deliveryId` that is not 1 to 256
characters is dropped, not refused.

`@openvtc/vti-tsp-js` is key-based and does no DID resolution: you pass the raw
Ed25519 signing key and X25519 encryption keys for each party. Under HPKE-Base the
sender's own X25519 key takes no part in sealing or opening: the sender is
authenticated by the Ed25519 signature over the message.

## Receiving

```ts
// One per process: its replay guard is the duplicate-execution record.
const consumer = new TspConsumer({
  recipientVid,
  decryptionKey,   // the recipient's X25519 private key
  signingKey,      // the recipient's Ed25519 private key, for sealed replies
  resolveSender: (vid) => lookUp(vid),   // -> { encryptionKey, signingKey } (public);
                                         //    encryptionKey is what a reply is sealed to
});

const received = await consumer.receive(wire, spec, async (doc, parties) =>
  respondWith(doc, newUrnUuid(), await grant(doc, parties)),
);

if (received.reply !== undefined) {
  await send(await consumer.packReply(received)); // sealed back to the sender
}
```

`receive` reads the message's named sender (`advertisedSender`), checks the
allowlist, resolves the sender's public keys, opens the sealed message, then runs
the SPEC §7.2 pipeline with the authenticated sender as the transport identity
(§3). `received.outcome` is the core `ConsumeOutcome`; `received.reply` is the
document to seal back, or `undefined` when §8.1 or §7.1 says to stay silent.

`consumer.open(wire)` is the transport half of `receive` on its own, and
`consumer.consume(opened, spec, handler)` the pipeline: open first to read what
the pipeline never sees — the envelope's `deliveryId` (`opened.deliveryId`, also
on `received.deliveryId`). Build the receipt with
`consumer.deliveryReceipt(received)` (`messaging/receipt` 0.1, from this
consumer to the authenticated sender, `issuedAt` in whole seconds, or
`undefined` when none was asked for) and send it with
`consumer.packDocument(receipt, received.transport.peer)`; sending it is yours.
A delivery id is never part of the duplicate-execution record: the same
document under another delivery id is still a duplicate, which is owed a
receipt too.

Options: `recognizedExtensions` lists the `ext` namespaces you implement (SPEC
§4.5.2; a document marking another one critical is refused
`unsupportedExtension`), and `extendsIndex` is where a later version's
`extends` declaration is looked up when it is read forward to the version you
implement (SPEC §5.2) — a third-party chain the registry does not know.

A handler **refuses** by returning an `ErrorResponse` (build it with the core's
`rejectWith`), not by throwing.

### What is refused

Before the pipeline, with no reply possible — TSP has no anonymous sender (§4).
These throw `TspEnvelopeError` whose `failure` is `notForThisReceiver` (bad
framing, wrong receiver, a failed signature or a payload that does not open, an
unresolvable or disallowed sender), `unsupportedTspVersion` (see below),
`notFinalRecipient` (a routed/nested layer this VID only
relays), `senderMismatch` (`unpackTrustTask` was told the sender VID whose key
it holds, and the message names another), `wrongEnvelopeType` or `invalidBody`.
A message that is signed but not sealed does not open (`@openvtc/vti-tsp-js`
opens only HPKE-sealed messages), so it is `notForThisReceiver`.

Inside the pipeline, answered with a `trust-task-error` sealed back to the
authenticated sender: an in-band `issuer` that is not the authenticated sender is
`identityMismatch`, sealed to the sender that actually authenticated.

### Duplicates

**On by default.** The record is keyed on the document `id`, never the TSP
envelope (resealed with fresh material on every send). A re-forward of the same
document is a duplicate replied to with the first response; a different document
under the same `id` is `idConflict`; a store that cannot be consulted fails closed
with `unavailable`. Supply a shared `guard` behind a load balancer.

### Proofs

TSP authenticates the sender end-to-end (§5.3), so a document may omit `proof`
unless its specification requires one. Set `proofVerifier` (for example the
`DataIntegrityProofVerifier` from `@openvtc/trust-tasks-proof`) to accept proofs;
without one, a proof-bearing document is refused rather than ignored.

### Peers on a TSP draft

Only TSP 1.0 is read and written. A message from a peer still on a draft —
Rev 2 (`YTSP-AAB`, which earlier releases of this package spoke) or Rev 3
(`YTSP-AAC`) — is refused from its version marker, before any key is used, with
`failure: "unsupportedTspVersion"` and a message naming the version it declared.
TSP has no version negotiation, so such a peer has to upgrade; nothing is sent
back. MINOR never gates a message: a TSP 1.x message with a MINOR this package
does not know is opened like any other, and one that then fails to open is
`notForThisReceiver`.

## Scope

Sending: Direct, Nested and Routed carriage (§5), each with or without a
`deliveryId`. Receiving: Direct messages, which is what a nested or routed
message is once the relays have unwrapped it; a routed or nested layer
addressed to this VID surfaces as `notFinalRecipient` — relaying is
`@openvtc/vti-tsp-js`'s `unpack` / `nextHop`, not this package's.

## License

Apache-2.0.
