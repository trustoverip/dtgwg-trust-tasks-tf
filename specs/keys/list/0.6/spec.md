---
slug: keys/list
version: "0.6"
extends: "0.5"
title: Keys — List
summary: A producer enumerates the keys a custodian holds, optionally filtered by lifecycle state or scope, paged by cursor so a partial page is never mistaken for the whole set.
status: draft
targetFrameworkVersion: "0.6.0"
category: key-management
keywords:
  - keys
  - list
  - enumerate
  - inventory
  - pagination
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
  rationale: An inventory read is usually consumed over an authenticated transport; a proof matters when the listing is retained as evidence of what a custodian held at a point in time.
sideEffects:
  level: none
  rationale: "Read-only enumeration."
exposure:
  discloses: metadata
  actsAsSubject: false
errorCodes: []
related:
  - keys/show
  - keys/create
  - keys/revoke
---

## Abstract

The **Keys — List** Trust Task enumerates the key records a *key custodian* holds, optionally narrowed to a lifecycle `status` or a `contextId`. It is the inventory surface behind key audits and rotation sweeps.

The response carries `nextCursor` whenever more records remain. That member is not decoration: a rotation sweep that reads one short page and stops has silently skipped every key past the page boundary, and the presence or absence of `nextCursor` is what distinguishes "this is the first twenty" from "this is all of them".

## Status of this Document

This is a **draft** *Trust Task specification* per [SPEC.md §5.3](/SPEC.md#53-maturity-levels); the schema **MAY** change without notice. Feedback via the [issue tracker](https://github.com/trustoverip/dtgwg-trust-tasks-tf/issues).

## Changes from 0.5

- `mlkem768x25519`, the hybrid `MLKEM768-X25519` key the Trust Spanning Protocol encrypts to (HPKE KEM `0x647a`), is accepted wherever a key type is: the shared definitions are pinned at [`keys/_shared/0.5`](../../_shared/0.5/key-record.schema.json), whose `KeyType` appends it, and whose conventions publish it as [§10](../../_shared/0.5/CONVENTIONS.md#10-mlkem768-x25519-trust-spanning-protocol-verification-methods) defines. Nothing else changes.
- `extends: "0.5"`: a consumer implementing 0.5 accepts 0.6 documents. `0.5` remains published.

## Changes from 0.4 to 0.5
- `mlkem768` and `mlkem1024` (ML-KEM-768 and ML-KEM-1024, US NIST FIPS 203) are accepted wherever a key type is: the shared definitions are pinned at [`keys/_shared/0.4`](../../_shared/0.4/key-record.schema.json), whose `KeyType` appends them. An ML-KEM key encapsulates and never signs. Nothing else changes.
- `extends: "0.4"`: a consumer implementing 0.4 accepts 0.5 documents. `0.4` remains published.

## Changes from 0.3 to 0.4

- `mldsa87` (ML-DSA-87, US NIST FIPS 204 security category 5) is accepted wherever a key type is: the shared definitions are pinned at [`keys/_shared/0.3`](../../_shared/0.3/key-record.schema.json), whose `KeyType` appends `mldsa87`. Nothing else changes.
- `extends: "0.3"`: a consumer implementing 0.3 accepts 0.4 documents. `0.3` remains published.

## Changes from 0.2 to 0.3
Free-standing key names are scoped to their owner ([category conventions §6](../../_shared/0.2/CONVENTIONS.md#6-key-identifier-scope)):

- The shared `KeyRecord` is pinned at `_shared/0.2`, so every listed free-standing key carries `owner`. Two listed keys may share a `keyId`; `owner` tells them apart, and a producer acting on a key it does not own names it with that value as `keyOwner`.
- Request **`owner`** (optional DID) is added: return only keys in that owner's namespace. Like every filter here it narrows what policy already permits, and never widens it.

- Request **`cursor`** is bounded at 512 characters and **`limit`** at 100, per the registry's bounds convention; a custodian answering a request without `limit` chooses its own page size, no larger than 100.

The bounds narrow what `0.2` accepted, so this is breaking on the wire, released as a `MINOR` increment under [§5.2](/SPEC.md#52-compatibility-rules)'s `draft` allowance. `0.2` remains published.

## Conformance

[[RFC2119]](https://www.rfc-editor.org/rfc/rfc2119) and [[RFC8174]](https://www.rfc-editor.org/rfc/rfc8174) key-word conventions apply.

A conforming **producer** **MUST** emit a *Trust Task document* whose `type` is `https://trusttasks.org/spec/keys/list/0.6`, with itself as `issuer` and the custodian as `recipient`. Every payload member is an optional filter; an empty payload requests everything the producer may see.

A conforming **consumer** (the key custodian) **MUST**:

1. Validate the document per [SPEC.md §7.2](/SPEC.md#72-consumer-requirements).
2. Return only records this producer is permitted to see, each free-standing key with its `owner`. An `owner` filter naming a namespace the producer may see nothing in yields an empty page, exactly as one naming a namespace that holds no keys. Filtering by policy is **not** an error — the producer receives a smaller set, and paging walks that filtered set, not the custodian's full inventory.
3. Populate `nextCursor` on every response after which records matching the request's filters (*after* policy filtering) remain, and omit it on the last page.
4. **Not** include private key material.

A producer that intends to act on every key **MUST** page, passing each response's `nextCursor` back as `cursor`, until a response carries no `nextCursor`; a custodian **MAY** return fewer than the requested `limit`, so a short page is not by itself the end of the set.

## Definitions

* **Producer.** The party enumerating; identified by `issuer`.
* **Key custodian.** The party holding the keys; identified by `recipient`.

## Request

A *request* document carries `type: https://trusttasks.org/spec/keys/list/0.6` with a payload that validates against the top-level schema in `payload.schema.json`.

### Active keys in one scope

```json
{
  "id": "60718293-a4b5-4c62-d7e8-f90112233445",
  "type": "https://trusttasks.org/spec/keys/list/0.6",
  "issuer": "did:web:auditor.example",
  "recipient": "did:web:custodian.example",
  "issuedAt": "2026-07-31T09:30:00Z",
  "payload": {
    "status": "active",
    "contextId": "app",
    "limit": 2
  }
}
```

## Response

A success *response* document carries `type: https://trusttasks.org/spec/keys/list/0.6#response`, with a payload that validates against the `$anchor: "response"` sub-schema in `payload.schema.json`.

Note `nextCursor` beside two returned records — the producer has more to read before it has seen the scope:

```json
{
  "id": "718293a4-b5c6-4d72-e8f9-011223344556",
  "type": "https://trusttasks.org/spec/keys/list/0.6#response",
  "threadId": "60718293-a4b5-4c62-d7e8-f90112233445",
  "issuer": "did:web:custodian.example",
  "recipient": "did:web:auditor.example",
  "issuedAt": "2026-07-31T09:30:01Z",
  "payload": {
    "keys": [
      {
        "keyId": "app-signing-key",
        "owner": "did:web:app.example",
        "keyType": "ed25519",
        "status": "active",
        "publicKey": "z6MkpTHR8VNsBxYAAWHut2Geadd9jSwuBV8xRoAnwWsdvktH",
        "origin": "derived",
        "contextId": "app",
        "createdAt": "2026-07-31T09:20:01Z",
        "updatedAt": "2026-07-31T09:20:01Z"
      },
      {
        "keyId": "app-agreement-key",
        "owner": "did:web:app.example",
        "keyType": "x25519",
        "status": "active",
        "publicKey": "z6LSbysY2xFMRpGMhb7tFTLMpeuPRaqaWM1yECx2AtzE3KCc",
        "origin": "derived",
        "contextId": "app",
        "createdAt": "2026-07-31T09:21:00Z",
        "updatedAt": "2026-07-31T09:21:00Z"
      }
    ],
    "nextCursor": "b2Zmc2V0PTI"
  }
}
```

## Security & Privacy

### Data carried

The request carries optional filters (`status`, `contextId`) and paging members.
The response carries [`KeyRecord`](../../_shared/0.5/key-record.schema.json)s:
each names a key's identifier, type, lifecycle status and public key, and may
carry its derivation path, seed identifier, origin, label, exportability and
scope. Private key material is never included (Conformance item 4).

A full listing is a map of the custodian's key set: what exists, what it is for, and what is still usable. Custodians **SHOULD** return only what the producer is entitled to see and **SHOULD NOT** treat an unfiltered request as a request for everything.

Omitting `status` returns revoked keys as well as active ones, which is usually what an auditor wants and rarely what an application wants. Producers that mean "keys I could sign with" **MUST** filter on `status: "active"` rather than assuming the default excludes revoked material.

### Correlation

Public keys, key identifiers and seed identifiers are stable handles: a reader
can join a listed key to signatures and DID documents that use it, and keys
sharing a `seedId` or `contextId` to one another. `threadId` correlates request
and response, and `nextCursor`/`cursor` link the pages of one enumeration; a
custodian **MUST NOT** accept a cursor it did not issue. The specification
imposes no further rule on correlation.

### Retention

The task is a read-only enumeration and persists nothing at the custodian. Per
the `proofRequirement` rationale, a signed listing can be retained as evidence
of what a custodian held at a point in time; the specification sets no
retention period for it.

### Consent/purpose

The purpose is the inventory behind key audits and rotation sweeps. The
specification states no further purpose limitation on the listing.
