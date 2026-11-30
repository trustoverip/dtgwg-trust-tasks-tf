# trust_tasks_didcomm

The [Trust Tasks](https://trusttasks.org) DIDComm v2.1 transport binding
([`bindings/didcomm/0.2`](https://trusttasks.org/binding/didcomm/0.2)) for Dart,
built on Affinidi's [`package:didcomm`](https://pub.dev/packages/didcomm). The
Dart counterpart of the Rust
[`trust-tasks-didcomm`](https://crates.io/crates/trust-tasks-didcomm) crate;
see [Interoperability](#interoperability) for what is tested against it.

```console
dart pub add trust_tasks trust_tasks_didcomm
```

Requires Dart 3.6 or later.

## Sending

```dart
final envelope = await packTrustTask(
  document.toJson((p) => p.toJson()),
  sender: aliceDidManager,          // an ssi DidManager
  recipient: bobDidDocument,        // resolved however you resolve DIDs
);
```

The envelope is always **authcrypt** (ECDH-1PU): the binding requires it, and it
is what lets the recipient know who sent the document without trusting anything
in it. `thid` and `pthid` are set from the document's `threadId` and
`parentThreadId`, falling back to its `id` (§3.1).

### Delivery receipts

```dart
final envelope = await packTrustTask(
  document, sender: alice, recipient: bobDoc,
  deliveryId: 'dlv-${newUrnUuid()}',   // 1 to 256 characters
);
```

A `deliveryId` adds a `delivery_id` header, which asks the consumer for an
end-to-end [`messaging/receipt`](https://trusttasks.org/spec/messaging/receipt/0.1)
(§2.1). It is never written to `thid`. An id outside 1 to 256 characters
(counted as Unicode scalar values) throws `ArgumentError`.

### Through mediators

When the recipient's DIDComm service lists `routingKeys`, wrap the envelope in a
Routing Protocol 2.0 `forward` per mediator:

```dart
final envelope = await packTrustTask(
  document, sender: alice, recipient: bobDoc,
  route: routeVia(routingKeys),        // resolved VerificationMethods, in order
);
// or Route([Hop(mediator1Keys), Hop([routingKey], name: '…')])
```

Each layer is `{id, type, body: {next}, attachments: [{data: {json: <JWE>}}]}`,
anoncrypted (`ECDH-ES+A256KW`, `A256CBC-HS512`) to its hop's keys, with no
`from` or `to`; `next` names the following hop (its key id, the DID of a hop
with several keys, or `Hop.name`), and the innermost names the recipient's DID.
This is the shape `trust-tasks-go/didcomm`, affinidi and didcomm-rust write;
`package:didcomm`'s own `ForwardMessage` adds a `to` and writes the attachment as
a JSON *string*, so it is not used. `wrapForward` wraps any JWE, and
`packReply(received, route: …)` routes a reply.

## Receiving

```dart
// One per process: its replay guard is the duplicate-execution record.
final consumer = DidcommConsumer(
  recipient: bobDidManager,
  allowedSenders: {aliceDid},        // optional; checked before decryption
);

final received = await consumer.receive<acl_grant.Payload, acl_grant.Response>(
  envelope,
  spec: acl_grant.spec,
  decode: acl_grant.Payload.fromJson,
  encode: (p) => p.toJson(),
  encodeResponse: (r) => r.toJson(),
  handler: (doc, parties) async => respondWith(doc, newUrnUuid(), await grant(doc)),
);

if (received.reply != null) {
  await send(await consumer.packReply(received)); // authcrypt, back to the sender
}
```

`receive` opens the envelope, then runs the SPEC §7.2 pipeline with the
authenticated sender as the transport identity (§3). `received.outcome` is the
core library's sealed `ConsumeOutcome`; `received.reply` is the document to send
back, or null when §8.1 or §6.1 says to stay silent.

A later version of the specification whose declared `extends` chain (SPEC
§5.2) reaches `spec`'s version is read as `spec`'s — pruned to the members its
schema knows, answered as `<received type>#response`; any other version is
`unsupportedVersion`, and another specification `unsupportedType`. Pass
`extendsIndex:` for third-party specifications.

`received.deliveryId` is the message's `delivery_id` header, when the producer
asked for a receipt; it plays no part in the pipeline (the same document under
another delivery id is still a duplicate), and a header that is not a string of
1 to 256 characters is dropped, not refused. Build the receipt with
`received.transport.deliveryReceipt(newUrnUuid())` — `confirms` the id as
received, from this consumer to the authenticated sender, stamped in whole
seconds — and send it with `packTrustTask`, without a `deliveryId`. When to send
it is `messaging/receipt`'s.

Pass `recognizedExtensions:` to name the `ext` namespaces you implement; a
document marking any other one critical is refused `unsupportedExtension` (SPEC
§4.5.2). A handler may withhold its response from the duplicate record through
the core's `Delivery.current`, as with `consumeInbound`.

A caller that decrypts messages itself (a `MediatorClient` delivery loop) passes
the `PlainTextMessage` and the **authenticated** sender DID to
`openTrustTaskMessage`, then `consumer.consume`.

Pass `onEvent:` to see what the reply deliberately does not say — a handler's
exception (which still propagates to you), why a proof failed, the identity
disagreement behind a suppressed refusal. It receives a `ServerEvent` from
`package:trust_tasks`, never changes the outcome, and whatever it throws is
dropped.

### What is refused, and how

Before the pipeline, with **no** reply possible — there is no authenticated
sender to address one to (§4). These throw `EnvelopeException`:

| `EnvelopeFailure` | Cause |
|---|---|
| `unauthenticatedSender` | anoncrypt, signed-only or plaintext |
| `senderNotAllowed` | not in `allowedSenders` — refused **before** decryption, so an unlisted `did:web` is never fetched |
| `undecryptable` | not for this recipient, tampered, or inconsistent headers |
| `unqualifiedSenderKid` | the `skid` names no key |
| `wrongEnvelopeType` | a DIDComm message that is not a Trust Task envelope |
| `invalidBody` | no Trust Task `id` and `type` in the body |

Inside the pipeline, answered with a `trust-task-error` to the authenticated
sender: a body that does not deserialise and a `thid`/`threadId` disagreement
are `malformedRequest` (§3.1, §4); an in-band `issuer` that is not the
authenticated sender is `identityMismatch`, addressed to the sender that
actually authenticated.

A document larger than its specification's declared `maxDocumentBytes` (SPEC
§12.4) is `malformedRequest` too — checked once its `type` is routed, before the
duplicate record is written, and measured as the compact JSON encoding of the
document the envelope carried. A document read forward along `extends` is not
held to the implemented version's bound (its own version may declare a larger
one), and a specification that declares no bound gets none here.

### Duplicates

**On by default, and it matters most on this transport.** DIDComm guarantees no
freshness and a mediator may redeliver (§6), so an ordinary queue retry would
execute a consequential task twice. The record is keyed on the *document* `id`,
never the DIDComm message `id` or `thid`, because a redelivery is a fresh DIDComm
message around the same document:

- the same document again → `DuplicateOutcome`, replied to with the first
  response, handler not called;
- a different document under the same `id` → `idConflict`;
- a record that cannot be consulted → `unavailable`, handler not called.

The default record is in-process. **Replicas must share a `replayGuard`.**

### Proofs

Authcrypt authenticates the sender, so a document may omit `proof` over this
binding (§5) — unless its specification requires one. Pass a `proofVerifier`
(for example `DataIntegrityProofVerifier` from `trust_tasks_proof`) to accept
proofs; without one, a proof-bearing document is refused rather than having its
proof silently ignored. Proofs are verified over the document exactly as it
arrived.

## Interoperability

Tested against committed vectors, not a live peer (`test/interop_test.dart`):

- every entry of the shared
  [`fixtures/didcomm/messages.json`](https://github.com/trustoverip/dtgwg-trust-tasks-tf/tree/main/fixtures/didcomm)
  — packed by the Rust crate (with a `delivery_id`), by affinidi directly, by
  the Go binding, and by this package — opens here with its document, delivery
  id, thread headers and receipt. The Rust crate opens the same entries
  (`trust-tasks-didcomm/tests/interop.rs`), so this package's entry is the
  Dart → Rust direction;
- a Go-wrapped two-mediator forward is peeled here layer by layer, and a
  Dart-wrapped one is peeled by affinidi in the Rust tests
  (`affinidi_peels_a_dart_produced_forward`).

The vectors' parties are `did:example` identities, which ssi cannot resolve, so
the tests open the authcrypt layer with the sender's key from the vector and
hand the message to `openTrustTaskMessage` — the step `unpackTrustTask` takes
after decryption. A Rust reply consumed through `DidcommConsumer` is not
covered.

## License

Apache-2.0.
