---
slug: hcp/export/initiate
version: "0.1"
title: "HCP — Initiate Chunked Export"
summary: A Management Client, acting for the person, asks a Human Context Protocol provider to stage the person's export for retrieval in chunks, for an export too large for one hcp/export document.
status: draft
targetFrameworkVersion: "0.6.0"
category: data-exchange
keywords: [hcp, human-context-protocol, export, portability, chunked-transfer, governance]
parties:
  - role: Management Client (HCP), acting for the Context Subject or a delegate
    requirement: REQUIRED
    member: issuer
  - role: HCP Provider
    requirement: REQUIRED
    member: recipient
proofRequirement:
  request: REQUIRED
  response: REQUIRED
  rationale: >-
    The response commits the provider to the staged export by its size, its whole digest and every chunk's digest,
    so it carries the provider's signature: that commitment is what lets the Management Client verify each chunk on
    arrival and the reassembled export as the provider made it, and it stands in for the signature an
    hcp/export/0.1 response would carry. The request proof is REQUIRED, as on hcp/export/0.1: it establishes the
    VID every later task of the transfer is bound to, and lets the provider refuse a token lifted from another VID.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: >-
    The task stages a copy of the person's whole context and appends an audit event, so a re-delivered request must
    be placeable in the provider's duplicate-execution window and absorbed instead of staging and auditing twice.
sideEffects:
  level: mutating
  rationale: >-
    The provider stages a copy of the export for the life of the transfer and appends a `context.exported` audit
    event (HCP 5.4.1, 8.1). Nothing the person holds changes.
exposure:
  discloses: metadata
  actsAsSubject: false
  ingests: secret
  rationale: >-
    The response discloses the export's size and digests, not its content; the content moves only through
    hcp/transfer/get-chunk. The request carries the Management Client's access token where it carries one, a bearer
    secret.
retention:
  class: durable
  rationale: >-
    The provider keeps the `context.exported` audit event, which records the options used (HCP 5.4.1, 8.2). The
    staged export is kept only for the life of the transfer and discarded when it ends. The access token is not
    retained.
errorCodes:
  - code: hcp:invalidToken
    meaning: >-
      HCP `invalid-token` (HCP 5.5): "Missing, malformed, or expired authorization evidence", here the access token
      the request presents. Defined once for the family in
      [the hcp family conventions](/specs/hcp/_shared/0.1/CONVENTIONS.md#1-family-error-codes).
    retryable: false
  - code: hcp/export/initiate:tooLarge
    meaning: >-
      The export cannot be divided into at most 4096 chunks no larger than the chunk size the provider may use for
      this Management Client, or exceeds a smaller cap the provider sets for one transfer. Retrying the same
      request cannot succeed; the Management Client asks again with narrower options (without versions or the
      audit log, or excluding deleted entries), or uses HCP's HTTP Binding. Nothing is staged and no event is
      recorded.
    retryable: false
related:
  - hcp/export
  - hcp/transfer/get-chunk
  - hcp/transfer/end
  - hcp/import/initiate
---

## Abstract

The **HCP — Initiate Chunked Export** Trust Task asks an *HCP Provider* to stage the *Context Subject*'s export — the document [`hcp/export/0.1`](../../0.1/spec.md) would return — so that a *Management Client* can retrieve it in chunks with [`hcp/transfer/get-chunk`](../../../transfer/get-chunk/0.1/spec.md) and end the transfer with [`hcp/transfer/end`](../../../transfer/end/0.1/spec.md).

It exists because an export can exceed what one Trust Task document can carry. `hcp/export/0.1` bounds its response at 14 MiB, and the transports the `hcp/*` family uses carry far less in one message: a mediator commonly accepts at most 1 MiB, every layer of encoding included, and a REST receiver commonly less. An export over that ceiling is not delivered slowly; it is refused, often by an intermediary that tells neither party why. This task and its companions move the same export in chunks small enough to fit one message each. `hcp/export/0.1` remains the task for a context that fits one document.

The algorithm is not new. It is the `chunkedTrustTask` algorithm the backup family defines in [`backup/initiate-export/0.1`](/specs/backup/initiate-export/0.1/spec.md#chunked-transfer), applied unchanged — manifest, chunk-size and chunk-count bounds, pull retrieval, resume, expiry — and the descriptor, manifest and chunk shapes are that family's own shared definitions ([`backup-transfer.schema.json`](/specs/vta/_shared/0.1/backup-transfer.schema.json)). What this section adds is what an HCP export needs on top: which bytes are staged, who may move them, what is audited, and what ends a transfer early.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

HCP 2.0-draft-3 is itself a draft, and its editors have not published or endorsed this carriage ([SPEC §9.4](/SPEC.md#94-carried-protocols)). This specification carries no HCP operation of its own: it is a transfer mechanism of the `hcp/*` Trust Task family, which HCP does not need because its HTTP Binding has no message-size ceiling ([SPEC §9.4](/SPEC.md#94-carried-protocols) item 6). It therefore declares no `carries`.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here, and the requirements of [Chunked transfer](#chunked-transfer) below.

## Authorization

The authority is **the Context Subject's own authority over their data**, which a Management Client exercises for them, exactly as for [`hcp/export/0.1`](../../0.1/spec.md#authorization) (HCP 5.4, 6.1.9): an export is a governance operation, never available to a *Context Client*. It is evidenced by the Management Client's access token in `accessToken`, which the provider validates exactly as over HCP's HTTP Binding. `accessToken` is OPTIONAL. Where the request carries none, the provider authenticates the request's `issuer` VID, by the request's REQUIRED `proof`, as a Management Client the Authorizing Principal enrolled (HCP 3.2.3), and refuses any other issuer with `permissionDenied`, with the same fixed `message` as every other not-authorized refusal, *pending HCP confirmation* ([question 56](../../../_shared/0.1/QUESTIONS.md)). A delegate's export is scoped as [`hcp/export/0.1`](../../0.1/spec.md) scopes it ([question 40](../../../_shared/0.1/QUESTIONS.md)).

That authority is established here, once, and binds the transfer: every later task of the transfer is answered only for the VID that sent this request (see [Chunked transfer](#chunked-transfer)).

## Definitions

- **Management Client**, **Context Client**, **HCP Provider**, **Context Subject**, **Authorizing Principal** and **delegate** have their HCP 2.0-draft-3 meanings.
- **Transfer**: what one `hcp/export/initiate` or `hcp/import/initiate` opens, named by its `bundleId`.
- **Descriptor**, **manifest**, **chunk**: as defined by the backup family's [Chunked transfer](/specs/backup/initiate-export/0.1/spec.md#chunked-transfer) and its shared [`ChunkedDescriptor`](/specs/vta/_shared/0.1/backup-transfer.schema.json).

## Request

The Management Client sends the request to the provider. The payload is the top-level schema in [`payload.schema.json`](payload.schema.json): [`hcp/export/0.1`](../../0.1/spec.md)'s options (`excludeDeleted`, `includeVersions`, `includeAudit`), OPTIONAL `maxChunkSize`, and `accessToken` where the Management Client uses one.

### A chunked export with versions

```json
{
  "id": "urn:uuid:5b7d9f1a-3c2e-4a6b-8d0f-1e3a5c7b9d21",
  "type": "https://trusttasks.org/spec/hcp/export/initiate/0.1#request",
  "issuer": "did:web:wallet.person.example",
  "recipient": "did:web:context.provider.example",
  "issuedAt": "2026-12-03T09:00:00Z",
  "threadId": "urn:uuid:8e0a2c4e-6f1b-4d3a-9c5e-7b9d1f3a5c60",
  "payload": {
    "includeVersions": true,
    "maxChunkSize": 131072
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-12-03T09:00:00Z",
    "verificationMethod": "did:web:wallet.person.example#key-1",
    "proofPurpose": "authentication",
    "proofValue": "z5Kq3nT8rLcB2xV9mH3pK1sY5dF6gJ0aNe2uR3oZvC8iX4kD7tM1yQ9wE6bS5hA2jU8lG3fO7pL0vZ4zK1cN6mY4"
  }
}
```

## Response

The provider answers once the export is staged and `context.exported` is recorded. The payload is the sub-schema reachable via `$anchor: "response"` in [`payload.schema.json`](payload.schema.json): `descriptor`, a [`ChunkedDescriptor`](/specs/vta/_shared/0.1/backup-transfer.schema.json) whose `bundleId` names the transfer and whose manifest, `expectedSha256`, `expectedSizeBytes` and `expiresAt` commit the provider to the staged bytes. Failures use `trust-task-error`, not a `#response` document (see [Errors](#errors)).

### A 300 KiB export in three chunks

```json
{
  "id": "urn:uuid:2c4e6a8c-0b1d-4f3a-a5c7-9e1b3d5f7a82",
  "type": "https://trusttasks.org/spec/hcp/export/initiate/0.1#response",
  "issuer": "did:web:context.provider.example",
  "recipient": "did:web:wallet.person.example",
  "issuedAt": "2026-12-03T09:00:02Z",
  "threadId": "urn:uuid:8e0a2c4e-6f1b-4d3a-9c5e-7b9d1f3a5c60",
  "payload": {
    "descriptor": {
      "bundleId": "4f1c8b2e-9a3d-4e6f-b7c1-2d5e8a0f3b64",
      "algorithm": "chunkedTrustTask",
      "chunks": {
        "chunkSize": 131072,
        "chunkCount": 3,
        "chunkDigests": [
          "uEiCX28OngdF9MDyrCPJ32XdELRyzWWybPtpBMBHto8WYzA",
          "uEiCazIyiSOMjeW5RJAAROvH-cyJL7K52xqRxIh-jPkNUHQ",
          "uEiD7SkRXafHE7uDILBXUpTXoCFZqSASra1O9fNpbn7Tdpg"
        ]
      },
      "expectedSha256": "9a5f0e3c7b2d4f1a8e6c0b9d3f5a7c1e2b4d6f8a0c3e5b7d9f1a2c4e6b8d0f3a",
      "expectedSizeBytes": 307200,
      "expiresAt": "2026-12-03T09:30:02Z"
    }
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-12-03T09:00:02Z",
    "verificationMethod": "did:web:context.provider.example#key-1",
    "proofPurpose": "assertionMethod",
    "proofValue": "z3Fq8nT2rLcB6xV1mH9pK5sY3dF0gJ4aNe8uR1oZvC2iX6kD3tM7yQ5wE0bS9hA4jU2lG7fO1pL6vZ8zK3cN0mY7"
  }
}
```

## Errors

| Situation | Trust Task error |
|---|---|
| The request is malformed | `malformedRequest` |
| The access token is missing where needed, malformed or expired | `hcp:invalidToken`, `retryable: false` |
| The caller is not a Management Client acting for the Context Subject or a delegate | `permissionDenied`, with one fixed `message` |
| The export cannot be staged within the chunk bounds or the provider's cap | `hcp/export/initiate:tooLarge`, `retryable: false` |
| The provider is rate-limiting or cannot stage now | `unavailable`, with `retryAfter` where known |

## Chunked transfer

This section defines chunked transfer for the `hcp/*` family, in both directions. [`hcp/import/initiate`](../../../import/initiate/0.1/spec.md), [`hcp/import/finalize`](../../../import/finalize/0.1/spec.md), [`hcp/transfer/get-chunk`](../../../transfer/get-chunk/0.1/spec.md), [`hcp/transfer/put-chunk`](../../../transfer/put-chunk/0.1/spec.md) and [`hcp/transfer/end`](../../../transfer/end/0.1/spec.md) refer to it rather than restating it.

### The algorithm, reused

A transfer follows the `chunkedTrustTask` algorithm of [`backup/initiate-export/0.1`](/specs/backup/initiate-export/0.1/spec.md#chunked-transfer) in every respect it defines: the manifest and its consistency rules, the digests and how they are compared, the chunk-size bound of 262144 bytes with its derivation and `maxChunkSize`, the chunk-count bound of 4096, retrieval by pull with non-consuming, resumable, any-order requests, verification of every chunk on arrival and of the reassembled bytes before use, and expiry with a sliding window under a ceiling fixed at the start. Where that section says *bundle*, read *transfer*; *producer*, the Management Client; *recipient*, the provider; `get-chunk`, `put-chunk` and `abort`, [`hcp/transfer/get-chunk`](../../../transfer/get-chunk/0.1/spec.md), [`hcp/transfer/put-chunk`](../../../transfer/put-chunk/0.1/spec.md) and [`hcp/transfer/end`](../../../transfer/end/0.1/spec.md). Its password, encryption and `complete-export` do not apply: an HCP transfer's bytes are not encrypted by the transfer, and a transfer is ended with `hcp/transfer/end`.

### The bytes

Each transfer moves one UTF-8 JSON text:

- **An export** (this task): the HCP export document (HCP 5.4.1) — exactly the value [`hcp/export/0.1`](../../0.1/spec.md) returns as `export` for the same options and at the same moment.
- **An import** ([`hcp/import/initiate`](../../../import/initiate/0.1/spec.md)): an HCP export document — exactly the value [`hcp/import/0.2`](../../../import/0.2/spec.md) carries as `export`. An export retrieved by this task can therefore be uploaded unchanged.
- **An import's result** ([`hcp/import/finalize`](../../../import/finalize/0.1/spec.md)): the [`hcp/import/0.2`](../../../import/0.2/spec.md) response payload, which has one outcome per entry and so can itself exceed one document.

The reassembled bytes **MUST** be verified against the descriptor's `expectedSha256` and `expectedSizeBytes`, and then parsed and checked against the schema of the value they stand for, before any of it is relied on.

### Binding

A transfer belongs to the VID that sent the request that opened it. The provider **MUST** answer every later task of the transfer only for that VID, and **MUST** refuse any other with the task's `notFound`, which also covers a `bundleId` it does not hold and one of the wrong kind for the task (an import transfer to `get-chunk`, a staged export to `put-chunk`), so that a caller cannot learn which transfers exist. A `bundleId` is random, at least 122 bits of it, and opaque: it is never derived from the person, the Management Client or the content.

No task after the first carries an access token, and no chunk ever does. The provider **MUST** end a transfer, and refuse its later tasks with `terminalState`, once the authority that opened it has ended: the token presented at initiation has expired or been revoked, or the Management Client's enrolment has been withdrawn.

### Life and cleanup

A transfer ends at the first of: [`hcp/transfer/end`](../../../transfer/end/0.1/spec.md), its `expiresAt`, the end of the authority that opened it, or, for an import, a refused [`hcp/import/finalize`](../../../import/finalize/0.1/spec.md) whose failure the transfer cannot recover from. When it ends the provider **MUST** discard every byte it staged or received for it.

A staged export is a copy of the person's whole context. The provider **SHOULD** set the expiry ceiling no longer than an export of the size staged plausibly takes to move, **MUST NOT** include staged or received transfer bytes in its own backups, and **MUST** end every live transfer whose bytes include an entry it hard-deletes ([`hcp/entries/hard-delete`](../../../entries/hard-delete/0.1/spec.md)), so that an erased entry cannot be retrieved from a copy staged before the erasure.

### Audit

An export transfer appends one `context.exported` event (HCP 5.4.1, 8.1), recording the options, when this task stages the export, before its response is sent — the same event [`hcp/export/0.1`](../../0.1/spec.md) appends. Retrieving chunks appends nothing. An import transfer appends exactly the events [`hcp/import/0.2`](../../../import/0.2/spec.md) appends, when [`hcp/import/finalize`](../../../import/finalize/0.1/spec.md) runs it, and none for a dry run. Opening, uploading to and ending a transfer append no HCP event.

### Repeated requests

Each task states its own. In every case a re-delivered document with the same `id` and content is absorbed by [SPEC §7.2 item 11](/SPEC.md#72-consumer-requirements), and the duplicate-execution record **MUST** outlive the acceptance window the provider applies to `issuedAt`, *pending HCP confirmation* ([question 61](../../../_shared/0.1/QUESTIONS.md)). A Management Client that gets a stale refusal re-issues as a new document; for this task that is a new transfer, with its own event.

## Security & Privacy

### Data carried

The request carries export options and the Management Client's access token where it carries one, a bearer secret that **MUST** travel only to the provider and that the provider **MUST NOT** log or retain beyond the exchange; a kept copy records its digest instead, as on [`hcp/export/0.1`](../../0.1/spec.md). The response carries the export's size and digests and no content. A producer **MUST NOT** put a token or any context in `ext`.

The staged export is the person's whole context, every status included, possibly health and other High-sensitivity categories, and where asked their audit log. It is moved only by [`hcp/transfer/get-chunk`](../../../transfer/get-chunk/0.1/spec.md), to the VID that started the transfer, and is discarded when the transfer ends (see [Life and cleanup](#life-and-cleanup)).

### Correlation

The provider learns which Management Client moved which transfer, and when. `bundleId` is random and per transfer, and links only the documents of one transfer. `threadId` **SHOULD** be the initiating request's for every document of the transfer.

### Consent/purpose

Moving a whole context is the person's own act through their Management Client. The Management Client **SHOULD** show the person what is being exported or imported, and with which options, before it starts the transfer; whether it asks for confirmation is its own policy ([SPEC §7.3 item 13](/SPEC.md#73-specification-requirements)).

### Retention

The provider keeps the `context.exported` audit event. It keeps the staged export only for the life of the transfer and never in its backups.
