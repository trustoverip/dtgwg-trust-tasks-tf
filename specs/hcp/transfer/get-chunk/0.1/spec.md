---
slug: hcp/transfer/get-chunk
version: "0.1"
title: "HCP — Get Transfer Chunk"
summary: A Management Client retrieves one chunk of a staged HCP transfer — a chunked export or a chunked import's result — by index.
status: draft
targetFrameworkVersion: "0.6.0"
category: data-exchange
keywords: [hcp, human-context-protocol, export, import, chunked-transfer]
parties:
  - role: Management Client (HCP) that started the transfer
    requirement: REQUIRED
    member: issuer
  - role: HCP Provider
    requirement: REQUIRED
    member: recipient
proofRequirement:
  request: REQUIRED
  response: REQUIRED
  rationale: >-
    The request releases part of the person's context, and the only authority for that is having started the
    transfer, a comparison against an issuer that has to be attributable on every chunk. The response carries that
    context and is signed on that ground; its integrity is also anchored by the signed descriptor's digests.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: >-
    Retrieval is non-consuming, so a replay releases nothing the Management Client could not ask for again, but it
    releases it to whoever can read the reply; bounding replay limits a captured request to the window it was made in.
sideEffects:
  level: mutating
  rationale: >-
    Returns staged bytes and alters none of them, but it is not a pure read: the provider MAY move the transfer's
    expiry later on serving a chunk.
exposure:
  discloses: secret
  actsAsSubject: false
  ingests: none
  rationale: >-
    Each response carries part of the person's context in the clear: an export's entries, possibly health and other
    High-sensitivity categories, or an import's outcomes. The chunks together are the whole.
retention:
  class: exchange
  rationale: >-
    Nothing about the request is kept beyond the transfer. The bytes are the transfer's, and go when it ends.
errorCodes:
  - code: hcp/transfer/get-chunk:notFound
    meaning: >-
      The provider holds no live staged export or import result under this `bundleId` for this VID. Deliberately conflates "no such
      transfer", "the wrong kind of transfer" and "not yours", so that a caller cannot learn which transfers exist.
    retryable: false
  - code: hcp/transfer/get-chunk:chunkOutOfRange
    meaning: >-
      `index` is not below the manifest's `chunkCount`. Returned only to the VID the transfer belongs to, which
      already holds the manifest, so it discloses nothing.
    retryable: false
  - code: hcp/transfer/get-chunk:terminalState
    meaning: >-
      The transfer has ended — by hcp/transfer/end, expiry, finalization, or the end of the authority that opened it.
      Nothing more is accepted or served under this identifier.
    retryable: false
related:
  - hcp/export/initiate
  - hcp/import/finalize
  - hcp/transfer/end
---

## Abstract

The **HCP — Get Transfer Chunk** Trust Task asks an *HCP Provider* for one chunk of a staged transfer: an export staged by [`hcp/export/initiate`](../../../export/initiate/0.1/spec.md), or a chunked import's result staged by [`hcp/import/finalize`](../../../import/finalize/0.1/spec.md). It is the backup family's `get-chunk` ([`backup/get-chunk/0.1`](/specs/backup/get-chunk/0.1/spec.md)) applied to an HCP transfer: the Management Client pulls each chunk, verifies it against the signed manifest, and asks again for any it lacks. Nothing is pushed. The algorithm is defined once, under [Chunked transfer](/specs/hcp/export/initiate/0.1/spec.md#chunked-transfer).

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

The Management Client sends one request per chunk to the provider. The payload is the top-level schema in [`payload.schema.json`](payload.schema.json): `bundleId` and `index`.

### The second chunk of an export

```json
{
  "id": "urn:uuid:9a1c3e5a-7b2d-4f6c-8e0a-4c6e8a0c2e51",
  "type": "https://trusttasks.org/spec/hcp/transfer/get-chunk/0.1#request",
  "issuer": "did:web:wallet.person.example",
  "recipient": "did:web:context.provider.example",
  "issuedAt": "2026-12-03T09:01:00Z",
  "threadId": "urn:uuid:8e0a2c4e-6f1b-4d3a-9c5e-7b9d1f3a5c60",
  "payload": {
    "bundleId": "4f1c8b2e-9a3d-4e6f-b7c1-2d5e8a0f3b64",
    "index": 1
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-12-03T09:01:00Z",
    "verificationMethod": "did:web:wallet.person.example",
    "proofPurpose": "authentication",
    "proofValue": "z2Hq6nT1rLcB9xV4mH7pK2sY8dF5gJ3aNe1uR9oZvC4iX7kD2tM5yQ3wE9bS7hA1jU5lG4fO8pL3vZ1zK9cN2mY8"
  }
}
```

## Response

The provider answers with the chunk. The payload is the sub-schema reachable via `$anchor: "response"` in [`payload.schema.json`](payload.schema.json): `bundleId` and `index` echoed, `digestMultibase` restated from the manifest, `data`, the chunk's bytes base64url-encoded, and the transfer's current `expiresAt`. Failures use `trust-task-error`, not a `#response` document (see [Errors](#errors)).

### The second chunk

```json
{
  "id": "urn:uuid:0b2d4f6b-8c3e-4a7d-9f1b-5d7f9b1d3f62",
  "type": "https://trusttasks.org/spec/hcp/transfer/get-chunk/0.1#response",
  "issuer": "did:web:context.provider.example",
  "recipient": "did:web:wallet.person.example",
  "issuedAt": "2026-12-03T09:01:01Z",
  "threadId": "urn:uuid:8e0a2c4e-6f1b-4d3a-9c5e-7b9d1f3a5c60",
  "payload": {
    "bundleId": "4f1c8b2e-9a3d-4e6f-b7c1-2d5e8a0f3b64",
    "index": 1,
    "digestMultibase": "uEiAnJa6i0t6nNvvjjkHstRj2CYy2isdzYsXjT6r7NWVnxQ",
    "data": "eyJlbnRyaWVzIjpbXX0",
    "expiresAt": "2026-12-03T09:31:01Z"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-12-03T09:01:01Z",
    "verificationMethod": "did:web:context.provider.example",
    "proofPurpose": "assertionMethod",
    "proofValue": "z2Hq6nT1rLcB9xV4mH7pK2sY8dF5gJ3aNe1uR9oZvC4iX7kD2tM5yQ3wE9bS7hA1jU5lG4fO8pL3vZ1zK9cN2mY8"
  }
}
```

## Errors

| Situation | Trust Task error |
|---|---|
| The request is malformed | `malformedRequest` |
| No staged export or import result under this `bundleId` for this VID | `hcp/transfer/get-chunk:notFound`, `retryable: false` |
| `index` is not below `chunkCount` | `hcp/transfer/get-chunk:chunkOutOfRange`, `retryable: false` |
| The transfer has ended | `hcp/transfer/get-chunk:terminalState`, `retryable: false` |
| The provider is rate-limiting | `unavailable`, with `retryAfter` |

## Repeated requests

Retrieval is non-consuming: the same index is answered with the same bytes for as long as the transfer is live, whether or not the request is a re-delivery of the same document. A provider **MAY** bound how many chunk requests one VID has outstanding.

## Security & Privacy

### Data carried

The request carries a transfer identifier and an index, and no token. The response carries part of the person's context in the clear; the transfer adds no encryption beyond the transport's. A chunk **MUST** be sent only to the VID the transfer belongs to. A producer **MUST NOT** put a token or any context in `ext`.

### Correlation

The provider learns which Management Client moved which transfer, and when. `bundleId` is random and per transfer, and links only the documents of one transfer. `threadId` **SHOULD** be the initiating request's for every document of the transfer.

### Consent/purpose

Moving a whole context is the person's own act through their Management Client. The Management Client **SHOULD** show the person what is being exported or imported, and with which options, before it starts the transfer; whether it asks for confirmation is its own policy ([SPEC §7.3 item 13](/SPEC.md#73-specification-requirements)).

### Retention

Neither party keeps a chunk beyond the transfer except the Management Client, which keeps the reassembled export or result as the person's own copy.
