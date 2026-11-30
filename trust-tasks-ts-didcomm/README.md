# @openvtc/trust-tasks-didcomm

The [Trust Tasks](https://trusttasks.org) DIDComm v2.1 transport binding
([`bindings/didcomm/0.2`](https://trusttasks.org/binding/didcomm/0.2)) for
TypeScript, on
[`@openvtc/vti-didcomm-js`](https://www.npmjs.com/package/@openvtc/vti-didcomm-js):
authcrypt (ECDH-1PU + A256KW + A256CBC-HS512) over X25519 or P-256,
byte-compatible with `affinidi-messaging-didcomm`, the library the VTA and the
ATM mediator use. The counterpart of the Rust `trust-tasks-didcomm` crate, the
Go `trust-tasks-go/didcomm` module and the Dart `trust_tasks_didcomm` package:
all seal the same envelope, and the tests here open messages packed by the Go
binding and by `affinidi-messaging-didcomm`.

```console
npm install @openvtc/trust-tasks @openvtc/trust-tasks-didcomm
```

Requires **Node.js 20.19 or later** (`engines`), or a browser or React Native
runtime with the global Web Crypto API (`crypto.subtle`, and
`crypto.randomUUID`, which browsers expose only in a secure context). The
package is ESM.

## Keys

The binding is key-based and does no DID resolution of its own: you hold your
key-agreement private key, and you resolve a sender's public key in a callback.
`@openvtc/vti-didcomm-js`'s resolver (`did:key`, `did:peer`, `did:webvh`,
`did:webs`) is one way to implement that callback.

```ts
import { identityFromRawKey, peerKeyFromRawKey } from "@openvtc/trust-tasks-didcomm";

const me = identityFromRawKey("did:example:bob", "did:example:bob#key-x25519-1", x25519PrivateKey);
const alice = peerKeyFromRawKey("did:example:alice#key-x25519-1", alicePublicKey);
```

## Sending

```ts
const wire = await packTrustTask(document, {
  sender: me,
  recipient: alice,                 // its DID becomes the DIDComm `to`
  deliveryId: "dlv-42",             // optional: request a messaging/receipt (§2.1)
  route: routeVia(mediatorKey),     // optional: the recipient's mediators, one forward per hop
});
```

The DIDComm message has the binding's envelope `type`, a fresh DIDComm `id`,
`from` and `to`, the document as `body`, `thid` from the document's `threadId`
(falling back to its `id`) and `pthid` from its `parentThreadId` (§3.1). With
a `route` it is wrapped in a `routing/2.0/forward` per hop, anoncrypted to the
hop's key, the first hop outermost. The route is the Go binding's shape and
naming: `{ hops: [{ keys, name? }] }`, in the order of the recipient's service
`routingKeys` (`routeVia(...keys)` builds one hop per key). Each forward's
`next` names the following hop — its `name`, else its only key's `kid`, else
the DID its keys share — and the innermost names the recipient's DID. A hop
sealed to several keys is refused: `@openvtc/vti-didcomm-js` anoncrypts to one
recipient only (it opens multi-recipient anoncrypt, but cannot seal it).

## Receiving

```ts
// One per process: its replay guard is the duplicate-execution record.
const consumer = new DidcommConsumer({
  recipient: me,
  resolveSender: (did, skid) => lookUp(did, skid),   // -> { kid: skid, publicJwk }
  allowedSenders: new Set(["did:example:alice"]),    // optional, checked before anything is decrypted
});

const received = await consumer.receive(wire, SPEC, async (doc, parties) =>
  respondWith(doc, newUrnUuid(), await grant(doc, parties)),
);

if (received.reply !== undefined) {
  await send(await consumer.packReply(received)); // sealed back to the authenticated sender
}
const receipt = deliveryReceipt(received);          // when the sender asked for one
if (receipt) await send(await packTrustTask(receipt, { sender: me, recipient: received.senderKey }));
```

`receive` **throws** `DidcommEnvelopeError` for a message that never reaches the
pipeline (§4) — nothing authenticated can be answered for those:

| `failure` | |
|---|---|
| `notAuthcrypt` | plaintext, anoncrypt, a bare JWS, or not a JWE |
| `unqualifiedSenderKid` | the `skid` has no `#fragment` |
| `senderNotAllowed` | the advertised sender is not in `allowedSenders` (checked before resolution) |
| `notForThisRecipient` | no recipient entry for this key, or a `to` that does not name this DID |
| `senderUnresolved` | `resolveSender` threw or returned another key |
| `decrypt` | unwrap or decryption failed: a forged `skid`, tampering, another recipient's key |
| `senderMismatch` | the plaintext `from` is not the authenticated sender |
| `invalidMessage`, `wrongEnvelopeType` | not a DIDComm message, or not this binding's `type` |

After the sender is authenticated, everything is an outcome with a `reply`
addressed to that sender: a body that is not a Trust Task document, or whose
`threadId`/`parentThreadId` disagree with `thid`/`pthid`, is `malformedRequest`
(§3.1, §4); a later version is read forward along `extends`
(`extendsIndex` for a third-party chain); a document larger than the
specification's `maxDocumentBytes` is refused; and the §7.2 pipeline runs with
the duplicate-execution record and the consequential freshness window on by
default (`guard` to share it between replicas). The record is keyed on the
document `id`, never the DIDComm `id` or `thid`: a mediator re-delivery is a new
DIDComm message carrying the same document. A proof, when a `proofVerifier` is
configured, is verified over the document as received; without one, a
proof-bearing document is refused rather than accepted unverified.

`unpackTrustTask` is the envelope half alone, for a caller that reads the body's
`type` before choosing the specification and then calls `consumer.consume`.

## What it does not do

- Open anything but authcrypt (§2). Anoncrypt, including a forward addressed to
  this identity, is a mediator's job.
- Accept a message that opens only under the pre-0.14 ECDH-1PU key derivation,
  which `affinidi-messaging-didcomm` 0.15.9 no longer accepts either.
- Resolve DIDs, or pick routing keys from a DID document: pass a `route`.
- Seal a forward hop to several keys (see above).
- Multi-recipient packing: one recipient per message, as in the other bindings.
