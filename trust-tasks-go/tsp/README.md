# trust-tasks-go/tsp

The [Trust Tasks](https://trusttasks.org) ToIP Trust Spanning Protocol (TSP)
transport binding ([`bindings/tsp/0.3`](https://trusttasks.org/binding/tsp/0.3))
for Go, built on
[`github.com/affinidi/affinidi-tsp-go`](https://github.com/affinidi/affinidi-tsp-go).
The Go counterpart of the Rust `trust-tasks-tsp` crate and the Dart
`trust_tasks_tsp` package: all three seal the same envelope object, so a document
sealed by one opens in the others.

```console
go get github.com/trustoverip/dtgwg-trust-tasks-tf/trust-tasks-go/tsp
```

## A separate module

This is its **own Go module**, not part of `trust-tasks-go`. The core module has
no dependencies — its selling point — and this one pulls in `affinidi-tsp-go` and
its cryptography. Keeping them apart means a consumer who only wants the types
and the §7.2 pipeline still gets a dependency-free core.

It requires the tagged `affinidi-tsp-go` v0.2.0, which speaks TSP 1.0 (see
[TSP version](#tsp-version)). The module itself has no release tag yet, so
`go get` resolves a pseudo-version of this repository.

## Sending

```go
wire, err := tsp.PackTrustTask(doc, alice, bob.Public())
```

`doc` is anything that marshals to a Trust Task document (a
`*trusttasks.Document[P]`, or `json.RawMessage`). The message is a **Direct** TSP
message, HPKE-sealed and signed; its payload is the envelope object
`{"type": "https://trusttasks.org/binding/tsp/0.1/envelope", "document": …}`. A
TSP VID **is** a framework VID, so nothing is transformed.

### The envelope, and a delivery id

`Envelope` is that object without the seal — for an application whose own TSP
stack seals and opens messages (`env.Bytes()` is the plaintext to seal,
`ParseEnvelope(plaintext)` reads what an open returned), and the way to request
an end-to-end delivery receipt (binding §2.1):

```go
env, err := tsp.NewEnvelope(doc)
env, err = env.WithDeliveryID(deliveryID) // 1 to 256 characters (runes); *InvalidDeliveryIDError otherwise
wire, err := tsp.PackEnvelope(env, alice, bob.Public())
```

`messaging/receipt` says how to choose the id: unique among this sender's
deliveries to the recipient, never reused for another recipient, not derived
from the content, and kept on a retry of the same delivery.

### Nested and routed carriage

```go
wire, err := tsp.PackTrustTaskNested(doc, alice, bob.Public(), mediator.Public())
wire, err := tsp.PackTrustTaskRouted(doc, alice, bob.Public(), firstHop.Public(), []string{bob.VID})
```

Both seal the Direct message end to end to the final receiver, then wrap it in
an outer TSP 1.0 `XHOP` message sealed to the intermediary (nested: no hops) or
to the first hop (routed: the onward route, ending at the receiver).
`PackEnvelopeNested` / `PackEnvelopeRouted` take an `Envelope`, so a delivery
id travels sealed in the inner message, seen only by the receiver. The receiver
opens the inner message exactly as a direct one; opening and forwarding the
outer layer is the intermediary's job (`affinidi-tsp-go`'s `Open` hands it the
`*HOP`).

## Receiving

```go
// One per process: its replay guard is the duplicate-execution record.
consumer := tsp.NewConsumer(bob)

sender := lookUp(tsp.AdvertisedSender(wire)) // the Go TSP library resolves no VIDs

received, err := tsp.Receive(ctx, consumer, wire, sender, acl_grant.Spec,
	decodeGrant, handleGrant)
if err != nil {
	var envErr *tsp.EnvelopeError
	if errors.As(err, &envErr) { /* never reached the pipeline (§4) */ }
}
if received.Reply != nil {
	send(tsp.PackReply(bob, sender, received.Reply)) // sealed back to the sender
}
```

`Receive` opens the sealed message under the sender identity you supply (the Go
TSP library does no DID resolution — read `AdvertisedSender` and look the sender
up in your own store), or, when you pass a nil sender, the one
`consumer.Resolver` (an `affinidi-tsp-go` `VidResolver`, such as
`NewStaticResolver`) returns for the advertised sender. Set
`consumer.AllowedSenders` to open messages only from those VIDs: the advertised
sender is checked before any identity is resolved or used, and one not on the
list is refused `FailSenderNotAllowed`. It then runs the SPEC §7.2 pipeline with the authenticated
sender as the transport identity (§3). `received.Outcome` is the core library's
`ConsumeOutcome`; `received.Reply` is the document to seal back, or nil when §8.1
or §7.1 says to stay silent.

`consumer.RecognizedExtensions` names the `ext` namespaces the consumer
implements (SPEC §4.5.2); a document marking any other one critical is refused
`unsupportedExtension`. The handler's context carries the core's
`trusttasks.DeliveryFrom(ctx)`, so a handler can withhold its response from the
duplicate-execution record and recognise a re-delivery.

### Delivery receipts

The envelope's `deliveryId` is surfaced beside the document — `Unpacked.DeliveryID`
from `UnpackTrustTask`, and `Received.DeliveryID` — never inside it, and it is no
part of the §7.2 pipeline or its duplicate record: the same document under
another delivery id is still a duplicate. An id that is not a string of 1 to 256
characters is dropped, not refused. `received.DeliveryReceipt(id)` (or
`unpacked.DeliveryReceipt(id)`) builds the `messaging/receipt` 0.1 document —
`confirms` the id as received, from the local VID to the authenticated sender,
`issuedAt` in whole seconds — or returns nil when none was requested. Sending it
is yours, sealed with `PackTrustTask` (a receipt never requests a receipt), once
the message is held, and again for a duplicate. To read the id before the
pipeline runs, call `UnpackTrustTask` and then `Consume` instead of `Receive`.

### What is refused

Before the pipeline, with no reply possible — TSP has no anonymous sender, so
these leave nothing authenticated to answer (§4). They come back as an
`*EnvelopeError` whose `Failure` is one of `FailNotForThisReceiver` (bad framing,
wrong receiver, a failed signature or a payload that does not open), `FailNotSealed` (a
signed-only message; §2 requires sealing), `FailNotFinalRecipient` (a
routed/nested layer this VID only relays, §5.2), `FailWrongEnvelopeType`,
`FailInvalidBody`, `FailUnsupportedTSPVersion` (a peer on a TSP draft; see
[TSP version](#tsp-version)), or `FailSenderNotAllowed`. The envelope object is
read by exact member name: a payload that names `type`, `document` or
`deliveryId` twice, or as a member differing from one of them only by case
(which `encoding/json` would otherwise have matched), is `FailInvalidBody`.

Inside the pipeline, answered with a `trust-task-error` sealed back to the
authenticated sender: a body that does not deserialise is `malformedRequest`; an
in-band `issuer` that is not the authenticated sender is `identityMismatch`,
sealed to the sender that actually authenticated.

### Duplicates

**On by default.** §7 records that TSP data messages "do not inherently prevent
replay", and under routed/nested carriage an intermediary may re-send the sealed
inner message. The record is keyed on the document `id`, never the TSP envelope,
which is resealed with fresh material on every send: the same document again is a
duplicate replied to with the first response; a different document under the same
`id` is `idConflict`; a store that cannot be consulted fails closed with
`unavailable`. The default record is in-process — replicas must share a `Guard`.

### Proofs

TSP authenticates the sender end-to-end in Direct and nested modes, so a document
may omit `proof` over this binding (§5.3) — unless its specification requires one.
Set `Consumer.ProofVerifier` to accept proofs; without one, a proof-bearing
document is refused rather than having its proof ignored. Proofs are verified over
the document exactly as it arrived.

## Scope

It packs **Direct**, **nested** and **routed** messages (§5) and opens Direct
ones. Relaying is the intermediary's job on the wire: a nested or routed layer
handed to `UnpackTrustTask` surfaces as `FailNotFinalRecipient`.

## TSP version

It speaks **TSP 1.0** (`YTSP-BAA`, the `TSPVersion` constant) through
`affinidi-tsp-go` v0.2, as the Rust `trust-tasks-tsp` crate (on `affinidi-tsp`)
and `@openvtc/trust-tasks-tsp` (on `@openvtc/vti-tsp-js`) do. TSP has no version
negotiation: a message from a peer still on a draft — Rev 3 (`YTSP-AAC`), which
this module spoke before, or Rev 2 (`YTSP-AAB`) — is refused
`FailUnsupportedTSPVersion` from its version marker, before any key is used, and
`AdvertisedSender` reads no sender from it. You need not resolve one to learn
that: `Receive` and `UnpackTrustTask` refuse it before touching the sender
identity, so pass nil when `AdvertisedSender` is empty and the operator still
sees the version mismatch. Such a peer has to upgrade. MINOR
never gates a message (TSP 1.0 §3.1): a 1.x message with a MINOR this module does
not know is opened like any other, and one that then fails to open is
`FailNotForThisReceiver`.

## Interoperability

The sealed envelope object is the same `{type, document, deliveryId?}` shape
the Rust `trust-tasks-tsp` crate and the Dart `trust_tasks_tsp` package seal.
The tests run the repository's shared vectors: `interop_test.go` opens every
message of `fixtures/tsp/messages.json` — a TSP 1.0 message packed by the Rust
`affinidi-tsp` 0.5.0 and one packed by `trust-tasks-tsp` with a delivery id,
whose receipt it builds — and refuses the Rev 3 message from the
`affinidi-tsp-go` this module used before and the Rev 2 one from
`@openvtc/vti-tsp-js` 0.2; `envelope_test.go` runs `fixtures/tsp/envelopes.json`
(encode, delivery-id bounds, decode).

## License

Apache-2.0.
