# trust-tasks-go/didcomm

The [DIDComm v2.1](https://identity.foundation/didcomm-messaging/spec/) transport
binding for [Trust Tasks](../../README.md) (`bindings/didcomm/0.2`), on the Go
standard library.

- **DIDComm v2.1 authcrypt** — ECDH-1PU key agreement, `A256KW` key wrapping,
  `A256CBC-HS512` content encryption, over X25519 key-agreement keys. The
  verified `skid` becomes the framework's transport-authenticated sender
  (SPEC §4.8.1). On receive, anoncrypt and plaintext are rejected — there is
  no authenticated sender to route a reply to (binding §2, §4).
- **Sending through a mediator.** Where the recipient's DIDComm service sits
  behind one or more mediators (its `routingKeys`, or a mediator DID as the
  endpoint), the authcrypt envelope is wrapped in DIDComm v2.1 Routing
  Protocol 2.0 `forward` messages, each anoncrypted (`ECDH-ES+A256KW`,
  `A256CBC-HS512`, X25519) to its mediator's keys. Anoncrypt is used only for
  those outer layers; the mediator unwraps them, and the recipient still
  receives — and requires — authcrypt.
- **No third-party dependencies.** The authcrypt JWE is rolled on
  `crypto/ecdh`, `crypto/aes`, `crypto/hmac` and the SHA-2 family, with the
  RFC 3394 key-wrap and RFC 7518 content-encryption primitives written in the
  module (the key-wrap is pinned to the RFC's own test vector). Its only
  requirement is the core `trust-tasks-go` module. Same roll-our-own basis as
  `trust-tasks-go/proof`, and the place PQC lands later.
- **Key-based, like `trust-tasks-go/tsp`.** The binding does no DID resolution:
  the consumer holds the recipient's X25519 private key and takes a
  `ResolveSender(did) → *PeerKey` callback for the sender's public key, looked
  up in your own store. The callback receives the bare DID of the envelope's
  `skid` — *claimed*, not yet authenticated: the key you return is what derives
  the key-encryption key, so a forged `skid` yields one that fails to unwrap.

This is a **separate module** from the core, so the core stays dependency-free.

## Install

```sh
go get github.com/trustoverip/dtgwg-trust-tasks-tf/trust-tasks-go/didcomm
```

## Pack / unpack

```go
alice, _ := didcomm.NewIdentity("did:example:alice", "did:example:alice#key-agreement-1", aliceX25519Priv)
bobKey, _ := didcomm.NewPeerKey("did:example:bob#key-agreement-1", bobX25519Pub)

wire, _ := didcomm.PackTrustTask(docJSON, alice, bobKey) // authcrypt to bob

unpacked, err := didcomm.UnpackTrustTask(wire, bob, func(senderDID string) (*didcomm.PeerKey, error) {
    return lookUp(senderDID) // your store
})
```

`PackTrustTask` sets the DIDComm `thid` from the document's `threadId` (or its
`id`) and `pthid` from `parentThreadId` (binding §3.1).

`UnpackTrustTask` opens only the recipient entry whose `kid` is exactly the
identity's `Kid`, and reports that identity's DID as `Transport.Local` — never a
value read from the envelope. Before opening, it checks the JWE: `apu` must be
the base64url `skid`, `apv` the base64url SHA-256 of the sorted recipient kids
(so the unprotected kids are bound to the protected header), every recipient
entry must carry a `kid`, `typ` (when present) must be
`application/didcomm-encrypted+json`, and a `crit` or `zip` header, a shared
`unprotected` header, `aad`, the flattened `header`/`encrypted_key` form, a
per-recipient header repeating a protected parameter, or JSON member names that
differ only by case are refused (`FailNotAuthcrypt`). After decrypting, a
plaintext `from` that is not the authenticated sender is `FailDecrypt`, and a
`to` that does not name the recipient is `FailNotForThisRecipient`. An empty
`"to": []` names no one and is refused the same way; an absent `to` (or `null`)
is accepted.

The `skid` must be a DID URL with a `#fragment` naming the verification
method: one without (`did:example:alice`, or a bare `#key-1`) is refused as
`FailUnqualifiedSenderKid` before the sender is resolved, and
`AdvertisedSender` returns `""` for it — never downgraded to "no sender", which
would believe the in-band `issuer` with the SPEC §4.8.1 cross-check skipped.
The decrypted DIDComm message is held to the same case rule as the JWE: two
members differing only by case, or a member that differs from one the binding
reads only by case (`"Body"`, `"THID"`), anywhere outside the `body`, is
`FailInvalidBody`. Such a pair inside the `body` is the document's, and the
core answers it `malformedRequest`.

### Accepting only known senders

```go
c := didcomm.NewConsumer(bob)
c.AllowedSenders = didcomm.NewSenderAllowlist("did:example:alice", "did:example:carol")
```

With `AllowedSenders` set, the DID the envelope's `skid` names is checked
against it **before** `ResolveSender` is called or anything is decrypted — an
unlisted sender (for `did:web`, a host the sender picked) costs no resolution
and no cryptography — and refused as `FailSenderNotAllowed`; the sender
authcrypt authenticates is checked again after opening. An empty allowlist
permits nothing; `nil` (the default) leaves `ResolveSender` the only gate.
`UnpackTrustTaskFrom(wire, recipient, allowlist, resolve)` is the same without
a consumer.

## Delivery receipts (`delivery_id`, binding §2.1)

```go
wire, _ := didcomm.PackTrustTaskWith(docJSON, alice, bobKey, didcomm.PackOptions{
    DeliveryID: "dlv-9d2c6a41", // 1 to 256 characters; CheckDeliveryID
})

// Consumer side:
r, err := didcomm.Receive(ctx, c, wire, resolveSender, spec, decodePayload, handler)
if receipt := r.DeliveryReceipt(didcomm.NewMessageID()); receipt != nil {
    out, _ := didcomm.PackReply(bob, senderKey, receipt) // sending it is yours
}
```

A producer that wants end-to-end evidence the consumer holds a message sets
`PackOptions.DeliveryID`; it travels in the DIDComm `delivery_id` header, never
in `thid`. An id that is not 1 to 256 characters (Unicode scalar values) is an
error on send. On receive it is surfaced as `Unpacked.DeliveryID` and
`Received.DeliveryID` — beside the document, never inside it, and never handed
to the §7.2 pipeline, so it is not part of the parties or the duplicate key (the
same document under another delivery id is still a `Duplicate`). A header that
is not a string of 1 to 256 characters is dropped, and the document processed as
one that asked for no receipt. `DeliveryReceipt` builds the
`messaging/receipt` 0.1 document — `confirms` the id as received, `issuer` the
local DID, `recipient` the authenticated sender, `issuedAt` in whole seconds —
which carries no delivery id of its own.

## Sending through a mediator

```go
// The recipient's service lists routingKeys [mediatorKid]; resolve each to its
// X25519 key the way you resolve senders.
mediatorKey, _ := didcomm.NewPeerKey("did:web:mediator.example#key-2", mediatorX25519Pub)

wire, _ := didcomm.PackTrustTaskWith(docJSON, alice, bobKey, didcomm.PackOptions{
    Route: didcomm.RouteVia(mediatorKey), // one hop per routing key, in the service's order
})
// POST wire to the mediator's endpoint.

// A reply to a sender behind a mediator takes its route the same way.
reply, _ := didcomm.PackReplyWith(bob, aliceKey, replyDoc, didcomm.PackOptions{Route: aliceRoute})
```

- `RouteVia(keys...)` is one hop per routing key, in the order the service
  lists them. The outermost layer is sealed to the first; each forward's
  `next` names the following routing key (its `Kid`), and the innermost names
  the recipient's DID.
- A hop can be sealed to several keys — `Route{Hops: []Hop{{Keys: […]}}}`,
  for example every key-agreement key of a mediator DID that is the service
  endpoint. Such a hop is named, as the previous hop's `next`, by the DID its
  keys share, or by `Hop.Name` when set.
- `WrapForward(packed, recipientDID, route)` wraps any DIDComm JWE, for a
  caller that packs the envelope itself.
- `PackTrustTask` and `PackReply` are unchanged; `PackOptions{}` (no route) is
  the same as calling them.
- The forward carries the inner JWE as an embedded JSON attachment
  (`attachments[0].data.json`) and names no `from` or `to`, as
  `affinidi-messaging-didcomm`'s `wrap_in_forward` writes it. The anoncrypt
  header has no `skid` or `apu`; `apv` is the same SHA-256 of the sorted
  recipient kids as authcrypt's, and the key derivation is the plain ECDH-ES
  Concat KDF (ephemeral–static secret only, no tag-in-KDF).

## Consume (§7.2 pipeline)

```go
c := didcomm.NewConsumer(bob) // duplicate-execution record + freshness on by default
r, err := didcomm.Receive(ctx, c, wire, resolveSender, spec, decodePayload, handler)
if err != nil {
    return err // r is nil: an *EnvelopeError (nothing can be answered), a caller mistake or your handler's error
}
if r.Reply != nil {
    reply, _ := didcomm.PackReply(bob, senderKey, r.Reply) // sealed back to the sender
}
```

The consumer keeps the SPEC §7.2 item-11 duplicate-execution record on by
default: DIDComm is store-and-forward and provides no replay protection
(binding §6), so a mediator re-delivery would otherwise execute a consequential
task twice. Where both a DIDComm thread header and its document member are
present and disagree, it answers `malformedRequest`, routed to the authenticated
sender (binding §3.1).

`Consumer.RecognizedExtensions` names the `ext` namespaces the consumer
implements (SPEC §4.5.2); a document marking any other critical is refused
`unsupportedExtension`. A handler can withhold its response from the record
with `trusttasks.DeliveryFrom(ctx).WithholdResponse()` (core v0.15.2), and is
then handed a re-delivery with `Redelivery()` true.

## Interop

The authcrypt profile (ECDH-1PU + A256KW + A256CBC-HS512, X25519) matches the
DIDComm v2 ecosystem exactly: the **tag-in-KDF** ECDH-1PU key derivation (the
content-encryption tag as a length-prefixed `SuppPrivInfo`) and `apv =
base64url(SHA-256(sorted recipient kids))` that `aries-askar`, `didcomm-python`,
`didcomm-rust` and `affinidi` all use.

Interop is asserted **both directions** against `affinidi-messaging-didcomm` (the
library the Rust and Dart Trust Tasks DIDComm bindings are built on):

- **Shared vectors**: `parity_test.go` opens every message of
  `fixtures/didcomm/messages.json` — packed by `trust-tasks-didcomm` (with
  `delivery_id`, `thid` and `pthid`), by affinidi, and by this binding — and
  checks the document, delivery id, thread headers and receipt.
- **affinidi → Go**: `interop_test.go` unpacks a JWE packed by affinidi
  (`testdata/authcrypt-interop.fixture.json`), and `interop_multi_test.go` one
  packed to two recipients (`testdata/authcrypt-interop-multi.fixture.json`),
  which pins the `apv` check to affinidi's computation.
- **Go → affinidi**: `trust-tasks-didcomm/tests/interop.rs` unpacks a JWE packed
  by this binding with affinidi, and peels a Go-wrapped forward through two
  mediators — the first sealed to two keys — the way the Affinidi mediator
  does (`unpack_bound`, `unwrap_forward`), then opens the authcrypt envelope
  inside as the recipient (`affinidi_peels_a_go_produced_forward`).

See `testdata/README.md` for the fixtures and how to regenerate them.
