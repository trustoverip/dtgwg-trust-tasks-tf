---
slug: keys/show
version: "0.5"
extends: "0.4"
title: Keys — Show
summary: A producer asks a key custodian for the record it holds for one key, receiving the public half and lifecycle state.
status: draft
targetFrameworkVersion: "0.6.0"
category: key-management
keywords:
  - keys
  - show
  - lookup
  - public-key
authors:
  - Glenn Gore (https://github.com/stormer78)
parties:
  - role: Producer
    requirement: REQUIRED
    member: issuer
  - role: Key custodian
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: RECOMMENDED
  rationale: A single-key read is typically consumed over an authenticated transport; a proof becomes valuable when the answer is retained or relied upon by a third party — for example when the public key is pinned.
sideEffects:
  level: none
  rationale: "Read-only read of a single key record."
subjectPath: /keyId
exposure:
  discloses: metadata
  actsAsSubject: false
errorCodes:
  - code: keys:invalidArgument
    meaning: The request is well-formed against the schema but names its key in two incompatible ways — a DID URL `keyId` together with `keyOwner`. See [category conventions](../../_shared/0.2/CONVENTIONS.md#1-family-error-codes).
    retryable: false
related:
  - keys/list
  - keys/create
  - keys/sign
  - keys/revoke
---

## Abstract

The **Keys — Show** Trust Task returns the record a *key custodian* holds for one key: its public half, type, lifecycle status, origin, and — where the key was derived — the path and seed that reproduce it. It never returns private material.

A key the custodian does not hold is reported as `key: null`, not as an error: "no such key" is a legitimate answer to a legitimate question.

## Status of this Document

This is a **draft** *Trust Task specification* per [SPEC.md §5.3](/SPEC.md#53-maturity-levels); the schema **MAY** change without notice. Feedback via the [issue tracker](https://github.com/trustoverip/dtgwg-trust-tasks-tf/issues).

## Changes from 0.4

- `mlkem768x25519`, the hybrid `MLKEM768-X25519` key the Trust Spanning Protocol encrypts to (HPKE KEM `0x647a`), is accepted wherever a key type is: the shared definitions are pinned at [`keys/_shared/0.5`](../../_shared/0.5/key-record.schema.json), whose `KeyType` appends it, and whose conventions publish it as [§10](../../_shared/0.5/CONVENTIONS.md#10-mlkem768-x25519-trust-spanning-protocol-verification-methods) defines. Nothing else changes.
- `extends: "0.4"`: a consumer implementing 0.4 accepts 0.5 documents. `0.4` remains published.

## Changes from 0.3 to 0.4
- `mlkem768` and `mlkem1024` (ML-KEM-768 and ML-KEM-1024, US NIST FIPS 203) are accepted wherever a key type is: the shared definitions are pinned at [`keys/_shared/0.4`](../../_shared/0.4/key-record.schema.json), whose `KeyType` appends them. An ML-KEM key encapsulates and never signs. Nothing else changes.
- `extends: "0.3"`: a consumer implementing 0.3 accepts 0.4 documents. `0.3` remains published.

## Changes from 0.2 to 0.3

- `mldsa87` (ML-DSA-87, US NIST FIPS 204 security category 5) is accepted wherever a key type is: the shared definitions are pinned at [`keys/_shared/0.3`](../../_shared/0.3/key-record.schema.json), whose `KeyType` appends `mldsa87`. Nothing else changes.
- `extends: "0.2"`: a consumer implementing 0.2 accepts 0.3 documents. `0.2` remains published.

## Changes from 0.1 to 0.2
Free-standing key names are scoped to their owner ([category conventions §6](../../_shared/0.2/CONVENTIONS.md#6-key-identifier-scope)), and the custodian no longer tells a producer which keys it may not reach exist:

- Request **`keyOwner`** (optional DID) is added. Without it, a `keyId` that is not a DID URL resolves in the producer's own namespace and nowhere else; with it, in the named owner's. It grants nothing: the custodian decides whether the producer may act on the key it finds exactly as before. A DID URL `keyId` names its key on its own, and a request carrying both is refused with `keys:invalidArgument`.
- A key that exists but that this producer may not act on is answered **exactly** as a key that does not exist ([§6.4](../../_shared/0.2/CONVENTIONS.md#64-answering-a-name-the-producer-may-not-reach)). `permissionDenied` remains only for a producer that may not use this task at all, decided before any key is looked up.
- The shared `KeyRecord` is pinned at `_shared/0.2`, which adds `owner`.
- `0.1`'s recommendation to answer `permissionDenied` rather than `key: null` for a key the producer may not read is reversed.

Breaking on the wire — the meaning of a bare `keyId` changes — released as a `MINOR` increment under [§5.2](/SPEC.md#52-compatibility-rules)'s `draft` allowance. `0.1` remains published. This version does not declare `extends`: a consumer of `0.1` that ignored `keyOwner` would resolve the name in the wrong namespace, so `keyOwner` must never be silently dropped.

## Conformance

[[RFC2119]](https://www.rfc-editor.org/rfc/rfc2119) and [[RFC8174]](https://www.rfc-editor.org/rfc/rfc8174) key-word conventions apply.

A conforming **producer** **MUST** emit a *Trust Task document* whose `type` is `https://trusttasks.org/spec/keys/show/0.5`, with itself as `issuer`, the custodian as `recipient`, and `payload.keyId` naming the key.

A conforming **consumer** (the key custodian) **MUST**:

1. Validate the document per [SPEC.md §7.2](/SPEC.md#72-consumer-requirements).
2. Refuse with `permissionDenied` ([SPEC.md §8.3](/SPEC.md#83-standard-error-codes)) only a producer that may not read key records at all, a decision made before any key is looked up.
3. Resolve `keyId` in the namespace [category conventions §6.3](../../_shared/0.2/CONVENTIONS.md#63-naming-a-key-in-a-request) names: the producer's own, or `keyOwner`'s where it is present. Apply its policy to decide whether this producer may read the record it finds.
3a. Refuse with `keys:invalidArgument` ([category conventions §1](../../_shared/0.2/CONVENTIONS.md#1-family-error-codes)) a request that carries a DID URL `keyId` together with `keyOwner` ([§6.3](../../_shared/0.2/CONVENTIONS.md#63-naming-a-key-in-a-request) item 3): a DID URL names its key on its own, so the request names no namespace for item 3 to resolve in. This is decided from the request alone, before any key is looked up, so the code says nothing about whether any key exists. A key the producer may not read is still answered with item 4's `key: null`, never with an error. `permissionDenied` remains item 2's alone. *(Added after first publication. [Category conventions §6.3](../../_shared/0.2/CONVENTIONS.md#63-naming-a-key-in-a-request) item 3 and the Changes from 0.1 to 0.2 already required this code, and [§1](../../_shared/0.2/CONVENTIONS.md#1-family-error-codes) requires a task that can reach it to declare it, which this version did not. No new refusal is introduced.)*
4. Respond with `key` set to the record, or `null` where the named namespace holds no such key **or** holds one this producer may not read. The two **MUST** be indistinguishable ([category conventions §6.4](../../_shared/0.2/CONVENTIONS.md#64-answering-a-name-the-producer-may-not-reach)).
5. **Not** include private key material in the record.

`0.1` recommended the opposite — `permissionDenied` for a key the producer may not see, so that it would not be told the key does not exist. That answer is precisely what tells a producer that a key it may not see **does** exist, which is the oracle [category conventions §6.4](../../_shared/0.2/CONVENTIONS.md#64-answering-a-name-the-producer-may-not-reach) closes. A producer that needs to know why it cannot see a key asks the custodian's operator, not the custodian's protocol.

## Definitions

* **Producer.** The party reading the record; identified by `issuer`.
* **Key custodian.** The party holding the key; identified by `recipient`.

## Request

A *request* document carries `type: https://trusttasks.org/spec/keys/show/0.5` with a payload that validates against the top-level schema in `payload.schema.json`.

```json
{
  "id": "3d4e5f60-7182-4930-a4b5-c6d7e8f90112",
  "type": "https://trusttasks.org/spec/keys/show/0.5",
  "issuer": "did:web:app.example",
  "recipient": "did:web:custodian.example",
  "issuedAt": "2026-07-31T09:25:00Z",
  "payload": {
    "keyId": "app-signing-key"
  }
}
```

## Response

A success *response* document carries `type: https://trusttasks.org/spec/keys/show/0.5#response`, with a payload that validates against the `$anchor: "response"` sub-schema in `payload.schema.json`.

```json
{
  "id": "4e5f6071-8293-4a41-b5c6-d7e8f9011223",
  "type": "https://trusttasks.org/spec/keys/show/0.5#response",
  "threadId": "3d4e5f60-7182-4930-a4b5-c6d7e8f90112",
  "issuer": "did:web:custodian.example",
  "recipient": "did:web:app.example",
  "issuedAt": "2026-07-31T09:25:01Z",
  "payload": {
    "key": {
      "keyId": "app-signing-key",
      "owner": "did:web:app.example",
      "keyType": "ed25519",
      "status": "active",
      "publicKey": "z6MkpTHR8VNsBxYAAWHut2Geadd9jSwuBV8xRoAnwWsdvktH",
      "derivationPath": "m/26'/2'/0'/1'",
      "origin": "derived",
      "contextId": "app",
      "createdAt": "2026-07-31T09:20:01Z",
      "updatedAt": "2026-07-31T09:20:01Z"
    }
  }
}
```

### No such key

```json
{
  "id": "5f607182-93a4-4b52-c6d7-e8f901122334",
  "type": "https://trusttasks.org/spec/keys/show/0.5#response",
  "threadId": "4a5b6c7d-8e9f-40a1-b2c3-d4e5f6071829",
  "issuer": "did:web:custodian.example",
  "recipient": "did:web:app.example",
  "issuedAt": "2026-07-31T09:26:01Z",
  "payload": {
    "key": null
  }
}
```

Failures (`permissionDenied`, `keys:invalidArgument`) use `trust-task-error` ([SPEC.md §8](/SPEC.md#8-error-responses)), not the `#response` variant. A key that does not exist, or that the producer may not read, is not a failure: it is the `key: null` above.

## Security & Privacy

The record is metadata about key material, not the material itself. It nonetheless tells a reader that a given key exists, what it is for, and whether it is still usable — enough for an attacker to map a custodian's key set and pick a target. Custodians **SHOULD** scope reads the same way they scope signing.

`status` is the member relying parties care about most: a signature verified against a key whose record now reads `revoked` was still valid when made, and a consumer that conflates "revoked now" with "was never valid" will reach the wrong conclusion about historic artefacts.

### Data carried

The request carries a key identifier and optionally `keyOwner`, the DID that owns the key's namespace. The response carries the key's record (public key, type, status, origin, scope, `owner` and operator-authored `label`) or `null`. It never carries private material. An `internal` key's record is metadata like any other.

### Correlation

The record's `owner` names the DID that created or imported the key. A producer that may read another owner's keys therefore learns which DID owns which key. That is exactly what it needs in order to name the key with `keyOwner`, and it learns it only for keys it may read. For any other key the answer is `key: null`, indistinguishable from a key that does not exist ([category conventions §6.4](../../_shared/0.2/CONVENTIONS.md#64-answering-a-name-the-producer-may-not-reach)). A custodian that answered `permissionDenied` instead, as `0.1` recommended, would confirm to the producer that the key exists.

### Retention

A read changes nothing, and the custodian keeps nothing about it beyond whatever audit line its deployment keeps. The record it returns is kept by the custodian for the key's lifetime, under [`keys/create`](../../create/0.2/spec.md)'s retention.

### Consent/purpose

The record describes a key its owner holds at the custodian. Where the producer is not the owner, the custodian's policy, not `keyOwner`, decides whether it may read the record. This specification sets no purpose limitation beyond that.
