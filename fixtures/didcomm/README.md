# Shared DIDComm binding vectors

Authcrypt messages for binding [`didcomm/0.2`](../../bindings/didcomm/0.2/spec.md) that every DIDComm binding opens: `trust-tasks-didcomm` (Rust) in `tests/interop.rs`, `trust-tasks-go/didcomm` in `parity_test.go` (which keeps its `testdata/` fixtures too, for the multi-recipient `apv` check), and `trust_tasks_didcomm` (`trust-tasks-dart-didcomm`) in `test/interop_test.dart`.

DIDComm v2.1 authcrypt is not byte-deterministic (a fresh ephemeral key, IV and CEK per message), so interop is asserted by one library packing and every other opening. To add a vector, pack it with fixed keys, add an entry, and run every DIDComm binding's tests; never regenerate an existing entry in place.

## `messages.json`

```jsonc
{
  "description": "…",
  "now": "2026-06-01T12:00:30Z",            // consume an opened document at this instant
  "messages": [
    {
      "name": "authcrypt-trust-tasks-didcomm-delivery-id",
      "producedBy": "…",
      "sender":    { "did": "did:example:alice", "kid": "did:example:alice#key-x25519-1",
                     "x25519Private": "<hex 32>", "x25519Public": "<hex 32>" },
      "recipient": { "did": "did:example:bob", "kid": "did:example:bob#key-x25519-1",
                     "x25519Private": "<hex 32>", "x25519Public": "<hex 32>" },
      "jwe": "<the JWE, general JSON serialization, as a string>",
      "expect": "open",
      "plaintext": "<the decrypted DIDComm message, as JSON text>",
      "document": { … },                     // the message `body`: the Trust Task document
      "deliveryId": "dlv-…",                 // the `delivery_id` header; null when absent
      "thid": "…", "pthid": "…",             // the thread headers; null when absent
      "receipt": { "type": "https://trusttasks.org/spec/messaging/receipt/0.1",
                   "issuer": "did:example:bob", "recipient": "did:example:alice",
                   "payload": { "confirms": "dlv-…" } }   // null when deliveryId is null
    }
  ]
}
```

Open each `jwe` as `recipient` (its `kid` and X25519 private key) from `sender` (its `kid` and X25519 public key): ECDH-1PU+A256KW with A256CBC-HS512, `apu = base64url(skid)`, `apv = base64url(SHA-256(sorted recipient kids joined by "."))`, and the tag-in-KDF key derivation. The sender must come out authenticated as `sender.kid`.

- `authcrypt-trust-tasks-didcomm-delivery-id` — packed by `trust-tasks-didcomm`'s `pack_trust_task_with_delivery_id` (on `affinidi-messaging-didcomm` 0.16.0) from a document with `threadId` and `parentThreadId`: `thid` and `pthid` are populated from them (§3.1) and the delivery id travels in its own `delivery_id` header (§2.1), never in `thid`. Keys: alice `0x07` × 32, bob `0x09` × 32.
- `authcrypt-affinidi` — packed by `affinidi-messaging-didcomm` 0.15.8's `jwe::encrypt::authcrypt` over a hand-built plaintext; the same JWE as `trust-tasks-go/didcomm/testdata/authcrypt-interop.fixture.json`, whose README holds the harness. Same keys.
- `authcrypt-trust-tasks-go` — packed by `trust-tasks-go/didcomm`'s `PackTrustTask`, which rolls its own ECDH-1PU on the Go standard library (sender scalar `0x11` × 32, recipient `0x13` × 32). It was `trust-tasks-didcomm/tests/fixtures/go-authcrypt-interop.json`.
- `authcrypt-trust-tasks-dart-didcomm-delivery-id` — packed by `trust_tasks_didcomm`'s `packTrustTask(…, deliveryId:)` (on `package:didcomm`, version in `producedBy`) from a document with `threadId` and `parentThreadId`, like the Rust entry. Keys: alice `0x07` × 32, bob `0x09` × 32. Written by `TRUST_TASKS_WRITE_DIDCOMM_FIXTURES=1 dart test test/interop_test.dart` in `trust-tasks-dart-didcomm`, which adds a missing entry and never rewrites one. `package:didcomm` resolves an authcrypt sender only through ssi's resolver, which knows no `did:example`, so the Dart test opens every entry with the sender's key from the entry (`test/support/fixed_keys.dart`) and hands the message to `openTrustTaskMessage`.

A consumer surfaces `deliveryId` beside the document, never inside it, and never passes it to the §7.2 pipeline. A `delivery_id` header that is not a string of 1 to 256 characters (Unicode scalar values) is dropped — the message is opened as one that asked for no receipt — never refused. The receipt a consumer would send is `receipt`; its `id` and `issuedAt` are the consumer's own.
