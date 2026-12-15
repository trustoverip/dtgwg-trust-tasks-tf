---
slug: hcp/transfer/put-chunk
version: "0.1"
title: "HCP — Put Transfer Chunk"
summary: A Management Client uploads one chunk of a chunked HCP import, by index, checked against the manifest committed when the import was opened.
status: draft
targetFrameworkVersion: "0.6.0"
category: data-exchange
keywords: [hcp, human-context-protocol, import, chunked-transfer]
parties:
  - role: Management Client (HCP) that started the transfer
    requirement: REQUIRED
    member: issuer
  - role: HCP Provider
    requirement: REQUIRED
    member: recipient
proofRequirement:
  request: REQUIRED
  response: RECOMMENDED
  rationale: >-
    The request writes part of what will become the person's context, and the only authority for that is having
    started the transfer, a comparison against an issuer that has to be attributable on every chunk. The response
    proof is RECOMMENDED so the Management Client can show the provider stored the chunk.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: >-
    A re-delivered chunk must be placeable in the provider's duplicate-execution window and answered as before.
sideEffects:
  level: mutating
  rationale: >-
    The provider stores the chunk for the transfer and MAY move the transfer's expiry later. Nothing the person
    holds changes until hcp/import/finalize.
exposure:
  discloses: none
  actsAsSubject: true
  ingests: secret
  rationale: >-
    The request carries part of an HCP export document in the clear, possibly health and other High-sensitivity
    categories. The response is an acknowledgement.
retention:
  class: exchange
  rationale: >-
    Chunks are kept until hcp/import/finalize assembles them or the transfer ends, never longer.
errorCodes:
  - code: hcp/transfer/put-chunk:notFound
    meaning: >-
      The provider holds no live import transfer under this `bundleId` for this VID. Deliberately conflates "no such
      transfer", "the wrong kind of transfer" and "not yours", so that a caller cannot learn which transfers exist.
    retryable: false
  - code: hcp/transfer/put-chunk:chunkOutOfRange
    meaning: >-
      `index` is not below the manifest's `chunkCount`. Returned only to the VID the transfer belongs to, which
      already holds the manifest, so it discloses nothing.
    retryable: false
  - code: hcp/transfer/put-chunk:digestMismatch
    meaning: >-
      The chunk's bytes do not match the manifest's digest for this index, or their length is wrong for the index.
      The chunk is not stored; the Management Client sends it again.
    retryable: false
  - code: hcp/transfer/put-chunk:terminalState
    meaning: >-
      The transfer has ended — by hcp/transfer/end, expiry, finalization, or the end of the authority that opened it.
      Nothing more is accepted or served under this identifier.
    retryable: false
related:
  - hcp/import/initiate
  - hcp/import/finalize
  - hcp/transfer/end
---

## Abstract

The **HCP — Put Transfer Chunk** Trust Task uploads one chunk of a chunked import opened with [`hcp/import/initiate`](../../../import/initiate/0.1/spec.md). It is the backup family's `put-chunk` ([`backup/put-chunk/0.1`](/specs/backup/put-chunk/0.1/spec.md)) applied to an HCP import: each chunk is checked on arrival against the manifest the Management Client committed when it opened the import, so a bad chunk is refused and sent again rather than discovered only at finalize. The algorithm is defined once, under [Chunked transfer](/specs/hcp/export/initiate/0.1/spec.md#chunked-transfer).

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

HCP 2.0-draft-3 is itself a draft, and its editors have not published or endorsed this carriage ([SPEC §9.4](/SPEC.md#94-carried-protocols)). This specification carries no HCP operation of its own: it is a transfer mechanism of the `hcp/*` Trust Task family, which HCP does not need because its HTTP Binding has no message-size ceiling ([SPEC §9.4](/SPEC.md#94-carried-protocols) item 6). It therefore declares no `carries`.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here, and the requirements of [Chunked transfer](/specs/hcp/export/initiate/0.1/spec.md#chunked-transfer).

## Authorization

The authority is **having started the transfer**: the transfer belongs to the Management Client VID that sent the [`hcp/export/initiate`](/specs/hcp/export/initiate/0.1/spec.md) or [`hcp/import/initiate`](/specs/hcp/import/initiate/0.1/spec.md) request that opened it, whose authority that request established (a Management Client acting for the Context Subject, HCP 6.1.9). This task carries no access token. The provider **MUST** refuse, with this task's `notFound`, a `bundleId` it does not hold, one held for a different VID, and one of the wrong kind for this task, so that a caller cannot learn which transfers exist. The REQUIRED request `proof` is what makes the comparison against the initiating VID possible; it establishes who sent the document, not that they may.

The provider **MUST** also end the transfer, and refuse this task with `terminalState`, once the authority that started it has ended: the access token presented at initiation expired or was revoked, or the Management Client's enrolment was withdrawn. A transfer cannot outlive the authority that opened it.

## Definitions

Terms are as in [`hcp/export/initiate`](/specs/hcp/export/initiate/0.1/spec.md#definitions).

## Request

The Management Client sends one request per chunk to the provider, in any order. The payload is the top-level schema in [`payload.schema.json`](payload.schema.json): `bundleId`, `index`, `digestMultibase` and `data`.

### The first chunk of the import

```json
{
  "id": "urn:uuid:2d4f6b8d-0e1a-4c3f-a5b7-6f8b0d2f4a73",
  "type": "https://trusttasks.org/spec/hcp/transfer/put-chunk/0.1#request",
  "issuer": "did:web:wallet.person.example",
  "recipient": "did:web:context.provider.example",
  "issuedAt": "2026-12-03T10:01:00Z",
  "threadId": "urn:uuid:6a8c0e2a-4b1d-4f3c-8e5a-7c9e1b3d5f40",
  "payload": {
    "bundleId": "9c2e4a6c-8b0d-4f1a-a3c5-7e9b1d3f5a28",
    "index": 0,
    "digestMultibase": "uEiDYAaoft93MMwpeMXM3LqavSj0I7FgHRHjoWqVgPpJmWA",
    "data": "eyJlbnRyaWVzIjpbXX0"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-12-03T10:01:00Z",
    "verificationMethod": "did:web:wallet.person.example",
    "proofPurpose": "authentication",
    "proofValue": "z2Hq6nT1rLcB9xV4mH7pK2sY8dF5gJ3aNe1uR9oZvC4iX7kD2tM5yQ3wE9bS7hA1jU5lG4fO8pL3vZ1zK9cN2mY8"
  }
}
```

## Response

The provider answers once the chunk is checked and stored, or was already. The payload is the sub-schema reachable via `$anchor: "response"` in [`payload.schema.json`](payload.schema.json): `bundleId` and `index` echoed, `stored`, `remainingCount` and the transfer's current `expiresAt`. Failures use `trust-task-error`, not a `#response` document (see [Errors](#errors)).

### Stored, one chunk to go

```json
{
  "id": "urn:uuid:4f6b8d0f-2a3c-4e5b-b7d9-8b0d2f4a6c84",
  "type": "https://trusttasks.org/spec/hcp/transfer/put-chunk/0.1#response",
  "issuer": "did:web:context.provider.example",
  "recipient": "did:web:wallet.person.example",
  "issuedAt": "2026-12-03T10:01:01Z",
  "threadId": "urn:uuid:6a8c0e2a-4b1d-4f3c-8e5a-7c9e1b3d5f40",
  "payload": {
    "bundleId": "9c2e4a6c-8b0d-4f1a-a3c5-7e9b1d3f5a28",
    "index": 0,
    "stored": true,
    "remainingCount": 1,
    "expiresAt": "2026-12-03T10:31:01Z"
  }
}
```

## Errors

| Situation | Trust Task error |
|---|---|
| The request is malformed | `malformedRequest` |
| No import transfer under this `bundleId` for this VID | `hcp/transfer/put-chunk:notFound`, `retryable: false` |
| `index` is not below `chunkCount` | `hcp/transfer/put-chunk:chunkOutOfRange`, `retryable: false` |
| The bytes do not match the manifest for this index | `hcp/transfer/put-chunk:digestMismatch`, `retryable: false` |
| The transfer has ended | `hcp/transfer/put-chunk:terminalState`, `retryable: false` |
| The provider is rate-limiting | `unavailable`, with `retryAfter` |

## Repeated requests

Storing a chunk sets a state. A chunk sent again for an index already stored, whether a re-delivered document or a new one, succeeds with `stored: false` and changes nothing; the bytes are pre-committed by the manifest, so they cannot differ without failing `digestMismatch`.

## Security & Privacy

### Data carried

The request carries part of an HCP export document in the clear and no token. The response carries no context. A producer **MUST NOT** put a token or any context in `ext`.

### Correlation

The provider learns which Management Client moved which transfer, and when. `bundleId` is random and per transfer, and links only the documents of one transfer. `threadId` **SHOULD** be the initiating request's for every document of the transfer.

### Consent/purpose

Moving a whole context is the person's own act through their Management Client. The Management Client **SHOULD** show the person what is being exported or imported, and with which options, before it starts the transfer; whether it asks for confirmation is its own policy ([SPEC §7.3 item 13](/SPEC.md#73-specification-requirements)).

### Retention

The provider keeps received chunks only until finalize assembles them or the transfer ends, never in its backups (see [Life and cleanup](/specs/hcp/export/initiate/0.1/spec.md#life-and-cleanup)).
