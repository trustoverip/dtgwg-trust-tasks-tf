---
slug: hcp/import/initiate
version: "0.1"
title: "HCP — Initiate Chunked Import"
summary: A Management Client, acting for the person, opens a chunked import into a Human Context Protocol provider, committing to the bytes and options before any chunk moves.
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
  response: RECOMMENDED
  rationale: >-
    The request commits the Management Client to the upload by its size, its whole digest and every chunk's digest,
    and to the import's options, so it is signed: the provider can show which Management Client started which import
    and on what terms, and it fixes the VID every later task of the transfer is bound to. The response proof is
    RECOMMENDED so the Management Client can show the provider accepted the terms.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: >-
    The task opens a transfer the person's context will be written through, so a re-delivered request must be
    placeable in the provider's duplicate-execution window and answered with the original transfer, not a second.
sideEffects:
  level: mutating
  rationale: >-
    The provider opens a transfer and reserves room for the upload until it is finalized, ended or expires. Nothing
    the person holds changes until hcp/import/finalize runs the import.
exposure:
  discloses: none
  actsAsSubject: true
  ingests: secret
  rationale: >-
    The Management Client exercises the Context Subject's authority to import into their own instance (HCP 5.4.3).
    The request carries the Management Client's access token where it carries one, a bearer secret.
retention:
  class: exchange
  rationale: >-
    The transfer and its committed terms are kept for the life of the transfer only. The access token is not retained.
errorCodes:
  - code: hcp:invalidToken
    meaning: >-
      HCP `invalid-token` (HCP 5.5): "Missing, malformed, or expired authorization evidence", here the access token
      the request presents. Defined once for the family in
      [the hcp family conventions](/specs/hcp/_shared/0.1/CONVENTIONS.md#1-family-error-codes).
    retryable: false
  - code: hcp/import/initiate:invalidManifest
    meaning: >-
      The manifest is inconsistent: `chunkCount` is not ⌈`expectedSizeBytes` ÷ `chunkSize`⌉, `chunkDigests` does
      not hold exactly `chunkCount` entries, or a digest names a hash the provider does not implement. Nothing is
      opened.
    retryable: false
  - code: hcp/import/initiate:tooLarge
    meaning: >-
      `expectedSizeBytes` exceeds the cap the provider sets for one import. Nothing is opened. The Management Client
      splits the import, or uses HCP's HTTP Binding.
    retryable: false
related:
  - hcp/import
  - hcp/transfer/put-chunk
  - hcp/import/finalize
  - hcp/transfer/end
  - hcp/export/initiate
---

## Abstract

The **HCP — Initiate Chunked Import** Trust Task opens a chunked import: a *Management Client* commits to the HCP export document it will upload — its size, its whole digest and each chunk's digest — and to the import's options, then uploads it with [`hcp/transfer/put-chunk`](../../../transfer/put-chunk/0.1/spec.md) and runs the import with [`hcp/import/finalize`](../../finalize/0.1/spec.md).

It exists for an import too large for one [`hcp/import/0.2`](../../0.2/spec.md) request. It follows [Chunked transfer](/specs/hcp/export/initiate/0.1/spec.md#chunked-transfer), which applies the backup family's `chunkedTrustTask` algorithm unchanged. `hcp/import/0.2` remains the task for an import that fits one document.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

HCP 2.0-draft-3 is itself a draft, and its editors have not published or endorsed this carriage ([SPEC §9.4](/SPEC.md#94-carried-protocols)). This specification carries no HCP operation of its own: it is a transfer mechanism of the `hcp/*` Trust Task family, which HCP does not need because its HTTP Binding has no message-size ceiling ([SPEC §9.4](/SPEC.md#94-carried-protocols) item 6). It therefore declares no `carries`.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here, and the requirements of [Chunked transfer](/specs/hcp/export/initiate/0.1/spec.md#chunked-transfer).

## Authorization

The authority is **the Context Subject's own authority to import into their instance**, exercised by a Management Client exactly as for [`hcp/import/0.2`](../../0.2/spec.md#authorization) (HCP 5.4.3, 6.1.9): an import is a governance operation, never available to a *Context Client*. It is evidenced by the access token in `accessToken`, validated as over HCP's HTTP Binding; where the request carries none, the provider authenticates the `issuer` VID, by the REQUIRED `proof`, as a Management Client the Authorizing Principal enrolled, and refuses any other issuer with `permissionDenied`, *pending HCP confirmation* ([question 56](../../../_shared/0.1/QUESTIONS.md)). A delegate's import is scoped as `hcp/import/0.2` scopes it ([question 40](../../../_shared/0.1/QUESTIONS.md)).

That authority is established here, once, and binds the transfer: [`hcp/transfer/put-chunk`](../../../transfer/put-chunk/0.1/spec.md), [`hcp/import/finalize`](../../finalize/0.1/spec.md) and [`hcp/transfer/end`](../../../transfer/end/0.1/spec.md) are answered only for the VID that sent this request (see [Binding](/specs/hcp/export/initiate/0.1/spec.md#binding)).

## Definitions

Terms are as in [`hcp/export/initiate`](/specs/hcp/export/initiate/0.1/spec.md#definitions). `dryRun` and `categoryMap` are [`hcp/import/0.2`](../../0.2/spec.md)'s, fixed here so that the upload cannot be re-aimed at a different outcome after it is sent.

## Request

The Management Client sends the request to the provider. The payload is the top-level schema in [`payload.schema.json`](payload.schema.json): `expectedSha256`, `expectedSizeBytes` and `chunks`, the manifest, all REQUIRED; OPTIONAL `dryRun` and `categoryMap`; and `accessToken` where the Management Client uses one.

### Opening a two-chunk import as a dry run

```json
{
  "id": "urn:uuid:1d3f5b7d-9e2a-4c6b-8f0d-3a5c7e9b1d42",
  "type": "https://trusttasks.org/spec/hcp/import/initiate/0.1#request",
  "issuer": "did:web:wallet.person.example",
  "recipient": "did:web:context.provider.example",
  "issuedAt": "2026-12-03T10:00:00Z",
  "threadId": "urn:uuid:6a8c0e2a-4b1d-4f3c-8e5a-7c9e1b3d5f40",
  "payload": {
    "expectedSha256": "4b2d6f8a0c3e5b7d9f1a2c4e6b8d0f3a9a5f0e3c7b2d4f1a8e6c0b9d3f5a7c1e",
    "expectedSizeBytes": 200000,
    "chunks": {
      "chunkSize": 131072,
      "chunkCount": 2,
      "chunkDigests": [
        "uEiDYAaoft93MMwpeMXM3LqavSj0I7FgHRHjoWqVgPpJmWA",
        "uEiAnJa6i0t6nNvvjjkHstRj2CYy2isdzYsXjT6r7NWVnxQ"
      ]
    },
    "dryRun": true
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-12-03T10:00:00Z",
    "verificationMethod": "did:web:wallet.person.example",
    "proofPurpose": "authentication",
    "proofValue": "z4Gq2nT7rLcB1xV8mH5pK3sY9dF2gJ6aNe4uR7oZvC1iX3kD9tM2yQ8wE4bS1hA6jU3lG9fO5pL2vZ7zK6cN1mY3"
  }
}
```

## Response

The provider answers when it has checked the manifest and opened the transfer. The payload is the sub-schema reachable via `$anchor: "response"` in [`payload.schema.json`](payload.schema.json): `bundleId`, the transfer's identifier, and `expiresAt`. Failures use `trust-task-error`, not a `#response` document (see [Errors](#errors)).

### The transfer is open

```json
{
  "id": "urn:uuid:7f9b1d3f-5a2c-4e8b-9d1f-6c8e0a2c4e93",
  "type": "https://trusttasks.org/spec/hcp/import/initiate/0.1#response",
  "issuer": "did:web:context.provider.example",
  "recipient": "did:web:wallet.person.example",
  "issuedAt": "2026-12-03T10:00:01Z",
  "threadId": "urn:uuid:6a8c0e2a-4b1d-4f3c-8e5a-7c9e1b3d5f40",
  "payload": {
    "bundleId": "9c2e4a6c-8b0d-4f1a-a3c5-7e9b1d3f5a28",
    "expiresAt": "2026-12-03T10:30:01Z"
  }
}
```

## Errors

| Situation | Trust Task error |
|---|---|
| The request is malformed | `malformedRequest` |
| The access token is missing where needed, malformed or expired | `hcp:invalidToken`, `retryable: false` |
| The caller is not a Management Client acting for the Context Subject or a delegate | `permissionDenied`, with one fixed `message` |
| The manifest is inconsistent or names an unimplemented hash | `hcp/import/initiate:invalidManifest`, `retryable: false` |
| The upload is larger than the provider accepts for one import | `hcp/import/initiate:tooLarge`, `retryable: false` |
| The provider is rate-limiting or cannot open a transfer now | `unavailable`, with `retryAfter` where known |

## Repeated requests

A re-delivered document with the same `id` and content is absorbed by [SPEC §7.2 item 11](/SPEC.md#72-consumer-requirements) and answered with the original response: the same `bundleId`, not a second transfer. The duplicate-execution record outlives the acceptance window ([question 61](../../../_shared/0.1/QUESTIONS.md)). A new document opens a new transfer.

## Security & Privacy

### Data carried

The request carries the upload's terms, the import's options and the Management Client's access token where it carries one, a bearer secret that **MUST** travel only to the provider and that the provider **MUST NOT** log or retain beyond the exchange. It carries no context; the context moves only through `hcp/transfer/put-chunk`. A producer **MUST NOT** put a token or any context in `ext`.

### Correlation

The provider learns which Management Client moved which transfer, and when. `bundleId` is random and per transfer, and links only the documents of one transfer. `threadId` **SHOULD** be the initiating request's for every document of the transfer.

### Consent/purpose

Moving a whole context is the person's own act through their Management Client. The Management Client **SHOULD** show the person what is being exported or imported, and with which options, before it starts the transfer; whether it asks for confirmation is its own policy ([SPEC §7.3 item 13](/SPEC.md#73-specification-requirements)).

### Retention

The provider keeps the transfer's terms and the bytes received for it only for the life of the transfer, never in its backups (see [Life and cleanup](/specs/hcp/export/initiate/0.1/spec.md#life-and-cleanup)).
