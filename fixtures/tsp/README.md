# Shared TSP binding vectors

Vectors for binding [`tsp/0.3`](../../bindings/tsp/0.3/spec.md) that **every** TSP binding runs: `trust-tasks-tsp` (Rust) does (`tests/tsp_version.rs`, `tests/envelope.rs`, `tests/envelope_vectors.rs`, `tests/delivery_id.rs`), and so do `@openvtc/trust-tasks-tsp` (`trust-tasks-ts-tsp`, `test/vectors.test.ts`) and `trust_tasks_tsp` (`trust-tasks-dart-tsp`: `test/interop_test.dart`, `test/envelope_vectors_test.dart`). `trust-tasks-go/tsp` still carries inline copies of the three original messages (`interop_test.go`) and moves to these files next. A change that makes one runtime disagree should fail that runtime's CI.

Hex strings are lowercase. Failure names are the ones the four libraries already share: `invalidBody`, `wrongEnvelopeType`, `unsupportedTspVersion`, and `invalidDeliveryId` for a delivery id a producer refuses.

## `messages.json` — sealed TSP messages

```jsonc
{
  "description": "…",
  "now": "2026-06-01T12:00:30Z",          // consume an opened document at this instant
  "parties": {
    "did:example:alice": { "ed25519Seed": "<hex 32>", "ed25519Public": "<hex 32>",
                           "x25519Private": "<hex 32>", "x25519Public": "<hex 32>" },
    "did:example:bob":   { … }
  },
  "messages": [
    {
      "name": "tsp-1.0-trust-tasks-tsp-delivery-id",
      "producedBy": "…",
      "tspVersionCode": "YTSP-BAA",       // YTSP-AAC = Rev 3, YTSP-AAB = Rev 2
      "sender": "did:example:alice",       // a key of `parties`
      "recipient": "did:example:bob",
      "wire": "<hex: the CESR qb2 TSP message>",
      "expect": "open",                    // or "unsupportedTspVersion"
      // expect "open" only:
      "payload": "<the decrypted envelope, as JSON text>",
      "document": { … },                   // the Trust Task document it carries
      "deliveryId": "dlv-…",               // null: no receipt requested
      "receipt": { "type": "https://trusttasks.org/spec/messaging/receipt/0.1",
                   "issuer": "did:example:bob", "recipient": "did:example:alice",
                   "payload": { "confirms": "dlv-…" } }   // null when deliveryId is null
      // expect "unsupportedTspVersion" only:
      "major": 0
    }
  ]
}
```

Open each message as `recipient`: its X25519 private key opens the HPKE-Base seal, and `sender`'s Ed25519 public key verifies the signature (the Ed25519 seed is the 32-byte private key). The alice seed is 32 `0x01` bytes and her X25519 key 32 `0x65` bytes; bob's are `0x02` and `0x66`.

- `tsp-1.0-affinidi-tsp` — TSP 1.0, packed by `affinidi-tsp` 0.5.0's `direct::pack`; no delivery id.
- `tsp-1.0-trust-tasks-tsp-delivery-id` — TSP 1.0, packed by `trust-tasks-tsp`'s `pack_envelope` with a `deliveryId` (binding §2.1). A consumer surfaces the id beside the document, never inside it, and the receipt it would send is `receipt` (its `id` and `issuedAt` are the consumer's own).
- `tsp-rev-3-affinidi-tsp-go`, `tsp-rev-2-vti-tsp-js` — TSP drafts. A consumer refuses both as `unsupportedTspVersion` from the version marker, before it uses any key or resolves the sender, whichever sender key it is handed (§2.2).

HPKE draws a fresh ephemeral key on every seal, so no message is reproducible byte for byte. To add one, seal it with fixed keys from `parties`, add an entry, and run every TSP binding's tests; never regenerate an existing entry in place.

## `envelopes.json` — the envelope object without the seal

The plaintext a TSP message seals (binding §2): `{"type": "https://trusttasks.org/binding/tsp/0.1/envelope", "document": {…}, "deliveryId": "…"}`.

```jsonc
{
  "encode": [        // a producer wraps `document`, adding `deliveryId` when not null
    { "name": "…", "document": { … }, "deliveryId": null, "envelope": "<JSON text>" }
  ],
  "deliveryIds": [   // whether a producer accepts the id
    { "deliveryId": "…", "expect": "ok" },               // or "invalidDeliveryId"
  ],
  "decode": [        // a consumer reads the decrypted `payload`
    { "name": "…", "payload": "<JSON text>", "expect": "ok", "document": { … }, "deliveryId": null, "why": "…" },
    { "name": "…", "payload": "<JSON text>", "expect": "invalidBody" }   // or "wrongEnvelopeType"
  ]
}
```

- **encode**: the producer's output must parse to the same JSON value as `envelope`. Member order is not significant on the wire, so only `trust-tasks-tsp` also compares the bytes (compact, members sorted).
- **deliveryIds**: a delivery id is 1 to 256 *characters*, counted as Unicode scalar values — as JSON Schema's `maxLength` counts them, and as `messaging/receipt`'s `confirms` is bounded. Not UTF-8 bytes, and not UTF-16 code units: 256 emoji are 512 UTF-16 code units and still allowed, which a JavaScript `string.length` gets wrong.
- **decode**: `payload` is JSON *text*, stored as a string so member order, duplicate members, whitespace and a byte order mark reach every runtime exactly as written. A `deliveryId` that is not a string of 1 to 256 characters is **dropped, never refused**: the envelope opens with `deliveryId` null and the document is delivered as one that asked for no receipt (binding §2.1 keeps the id out of the framework pipeline, so a bad one costs the producer its receipt, not the document). A payload that is not a JSON object, has a leading BOM, lacks a string `type` or a `document`, or names `type`, `document` or `deliveryId` twice is `invalidBody`; any other `type` is `wrongEnvelopeType`, compared exactly. Members other than those three are ignored.
