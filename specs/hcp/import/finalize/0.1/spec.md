---
slug: hcp/import/finalize
version: "0.1"
title: "HCP — Finalize Chunked Import"
summary: A Management Client asks a Human Context Protocol provider to assemble a chunked import, verify it and run it as hcp/import does, staging the result for retrieval in chunks.
status: draft
targetFrameworkVersion: "0.6.0"
category: data-exchange
keywords: [hcp, human-context-protocol, import, portability, chunked-transfer, governance]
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
    The request makes the import take effect, so it is signed, and its proof is what binds it to the VID that opened
    the transfer. The response commits the provider to the staged result by its digests and stands in for the
    signature an hcp/import/0.1 response would carry, so it is signed too.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: >-
    The task writes the person's context and appends audit events, so a re-delivered request must be placeable in
    the provider's duplicate-execution window and answered with the original result, never run twice.
sideEffects:
  level: mutating
  rationale: >-
    As hcp/import/0.1: entries are added, standing rules and directives in the export take effect, and categories
    are replaced where `categoryMap` says (HCP 5.4.3). A dry run changes nothing. The result is staged for the life
    of its transfer.
exposure:
  discloses: metadata
  actsAsSubject: true
  ingests: none
  rationale: >-
    The Management Client exercises the Context Subject's authority to import into their instance. The response
    discloses the staged result's size and digests; the result itself, one outcome per entry, moves through
    hcp/transfer/get-chunk. The request carries no token.
retention:
  class: durable
  rationale: >-
    The imported entries are the person's context from then on, and the provider appends the events hcp/import/0.1
    appends. The staged result is kept only for the life of its transfer.
errorCodes:
  - code: hcp/import/finalize:notFound
    meaning: >-
      The provider holds no live import transfer under this `bundleId` for this VID. Deliberately conflates "no such
      transfer", "not an import" and "not yours".
    retryable: false
  - code: hcp/import/finalize:incomplete
    meaning: >-
      Chunks are missing. The Management Client uploads them with hcp/transfer/put-chunk and sends a new finalize.
      Nothing is run and the transfer stays open.
    retryable: false
  - code: hcp/import/finalize:digestMismatch
    meaning: >-
      The assembled bytes do not match `expectedSha256` or `expectedSizeBytes`. Nothing is run and the transfer is
      ended; the Management Client starts a new one.
    retryable: false
  - code: hcp/import/finalize:terminalState
    meaning: >-
      The transfer has ended — by hcp/transfer/end, expiry, an earlier finalize, or the end of the authority that
      opened it. Nothing is run.
    retryable: false
related:
  - hcp/import
  - hcp/import/initiate
  - hcp/transfer/put-chunk
  - hcp/transfer/get-chunk
  - hcp/transfer/end
---

## Abstract

The **HCP — Finalize Chunked Import** Trust Task ends the upload of a chunked import opened with [`hcp/import/initiate`](../../initiate/0.1/spec.md): the *HCP Provider* assembles the chunks, verifies them against the committed digest and size, parses the HCP export document, and runs the import exactly as [`hcp/import/0.2`](../../0.2/spec.md) does, with the `dryRun` and `categoryMap` fixed at initiation. The import's result — one outcome per entry, which can itself exceed one document — is staged and retrieved with [`hcp/transfer/get-chunk`](../../../transfer/get-chunk/0.1/spec.md).

It follows [Chunked transfer](/specs/hcp/export/initiate/0.1/spec.md#chunked-transfer).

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

The Management Client sends the request to the provider once every chunk is stored. The payload is the top-level schema in [`payload.schema.json`](payload.schema.json): `bundleId`, the import transfer.

### Finalizing the dry run

```json
{
  "id": "urn:uuid:3e5a7c9e-1b2d-4f4a-8c6e-0a2c4e6a8c15",
  "type": "https://trusttasks.org/spec/hcp/import/finalize/0.1#request",
  "issuer": "did:web:wallet.person.example",
  "recipient": "did:web:context.provider.example",
  "issuedAt": "2026-12-03T10:05:00Z",
  "threadId": "urn:uuid:6a8c0e2a-4b1d-4f3c-8e5a-7c9e1b3d5f40",
  "payload": {
    "bundleId": "9c2e4a6c-8b0d-4f1a-a3c5-7e9b1d3f5a28"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-12-03T10:05:00Z",
    "verificationMethod": "did:web:wallet.person.example",
    "proofPurpose": "authentication",
    "proofValue": "z4Gq2nT7rLcB1xV8mH5pK3sY9dF2gJ6aNe4uR7oZvC1iX3kD9tM2yQ8wE4bS1hA6jU3lG9fO5pL2vZ7zK6cN1mY3"
  }
}
```

## Response

The provider answers once the import has run (or, for a dry run, has been evaluated) and its result is staged. The payload is the sub-schema reachable via `$anchor: "response"` in [`payload.schema.json`](payload.schema.json): `result`, the result transfer's [`ChunkedDescriptor`](/specs/vta/_shared/0.1/backup-transfer.schema.json). Failures use `trust-task-error`, not a `#response` document (see [Errors](#errors)).

### The result fits one chunk

```json
{
  "id": "urn:uuid:5c7e9a1c-3d2f-4b6a-9e8c-2a4c6e8a0c37",
  "type": "https://trusttasks.org/spec/hcp/import/finalize/0.1#response",
  "issuer": "did:web:context.provider.example",
  "recipient": "did:web:wallet.person.example",
  "issuedAt": "2026-12-03T10:05:03Z",
  "threadId": "urn:uuid:6a8c0e2a-4b1d-4f3c-8e5a-7c9e1b3d5f40",
  "payload": {
    "result": {
      "bundleId": "0d2f4b6d-8c1e-4a3b-b5d7-9f1a3c5e7b40",
      "algorithm": "chunkedTrustTask",
      "chunks": {
        "chunkSize": 131072,
        "chunkCount": 1,
        "chunkDigests": [
          "uEiBwNd2rOCvb024P8oQbpPkfpbkDcvzCd0n2AbzPZc9Vjg"
        ]
      },
      "expectedSha256": "1e2b4d6f8a0c3e5b7d9f1a2c4e6b8d0f3a9a5f0e3c7b2d4f1a8e6c0b9d3f5a7c",
      "expectedSizeBytes": 4210,
      "expiresAt": "2026-12-03T10:35:03Z"
    }
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-12-03T10:05:03Z",
    "verificationMethod": "did:web:context.provider.example",
    "proofPurpose": "assertionMethod",
    "proofValue": "z4Gq2nT7rLcB1xV8mH5pK3sY9dF2gJ6aNe4uR7oZvC1iX3kD9tM2yQ8wE4bS1hA6jU3lG9fO5pL2vZ7zK6cN1mY3"
  }
}
```

## Errors

| Situation | Trust Task error |
|---|---|
| The request is malformed | `malformedRequest` |
| No live import transfer under this `bundleId` for this VID | `hcp/import/finalize:notFound`, `retryable: false` |
| Chunks are missing | `hcp/import/finalize:incomplete`, `retryable: false` |
| The assembled bytes do not match the committed digest or size | `hcp/import/finalize:digestMismatch`, `retryable: false` |
| The transfer has ended | `hcp/import/finalize:terminalState`, `retryable: false` |
| The assembled document is refused as a whole | as [`hcp/import/0.2`](../../0.2/spec.md#errors) |
| The provider is rate-limiting or cannot run the import now | `unavailable`, with `retryAfter` where known; the transfer stays open |

## Rules

- **Order.** The provider **MUST** check, in order: the transfer (`notFound`, `terminalState`), that every chunk is held (`incomplete`), the assembled bytes against `expectedSizeBytes` and `expectedSha256` (`digestMismatch`), and only then parse and validate the document and run the import.
- **The import is hcp/import/0.2's.** Validation, all-or-nothing behaviour, one outcome per entry, the treatment of rules, directives and categories, and the audit events are exactly [`hcp/import/0.2`](../../0.2/spec.md)'s for an import request carrying the assembled document and the options fixed at initiation. A document that `hcp/import/0.2` would refuse as a whole is refused here with the same error, and the transfer is ended.
- **The result.** On success the provider stages the [`hcp/import/0.2`](../../0.2/spec.md) response payload as the bytes of a result transfer and answers its descriptor. The upload's bytes are discarded at once. The result transfer is bound to the same VID and ends as any transfer does.

## Repeated requests

A re-delivered document with the same `id` and content is absorbed by [SPEC §7.2 item 11](/SPEC.md#72-consumer-requirements) and answered with the original response, the same result transfer; the import never runs twice ([question 61](../../../_shared/0.1/QUESTIONS.md)). A new finalize document for a transfer already finalized is refused with `terminalState`.

## Security & Privacy

### Data carried

The request carries a transfer identifier and no token. The response carries the result's size and digests and no outcome. The result, which names entry ids and outcomes, moves only through [`hcp/transfer/get-chunk`](../../../transfer/get-chunk/0.1/spec.md) to the VID that started the transfer. A producer **MUST NOT** put a token or any context in `ext`.

### Correlation

The provider learns which Management Client moved which transfer, and when. `bundleId` is random and per transfer, and links only the documents of one transfer. `threadId` **SHOULD** be the initiating request's for every document of the transfer.

### Consent/purpose

Moving a whole context is the person's own act through their Management Client. The Management Client **SHOULD** show the person what is being exported or imported, and with which options, before it starts the transfer; whether it asks for confirmation is its own policy ([SPEC §7.3 item 13](/SPEC.md#73-specification-requirements)).

### Retention

The provider keeps the imported context and the audit events, as [`hcp/import/0.2`](../../0.2/spec.md) does. It discards the upload's bytes when the import has run, and keeps the staged result only for the life of its transfer, never in its backups.
