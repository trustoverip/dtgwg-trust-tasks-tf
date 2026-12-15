---
slug: hcp/transfer/end
version: "0.1"
title: "HCP — End Transfer"
summary: A Management Client ends a chunked HCP transfer — a staged export, an import being uploaded, or a staged import result — so the provider discards what it holds for it at once.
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
  response: RECOMMENDED
  rationale: >-
    Ending a transfer discards a staged copy of the person's context or an unfinished import; the only authority
    for it is having started the transfer, a comparison against an attributable issuer. The response proof is
    RECOMMENDED so the Management Client can show the copy was discarded.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: >-
    A re-delivered request must be placeable in the provider's duplicate-execution window and answered as before.
sideEffects:
  level: destructive
  rationale: >-
    The provider discards every byte it staged or received for the transfer; it cannot be resumed.
exposure:
  discloses: none
  actsAsSubject: true
  ingests: none
  rationale: >-
    An acknowledgement. The request carries a transfer identifier only.
retention:
  class: transient
  rationale: >-
    Nothing is kept: ending a transfer is what makes the provider keep nothing of it.
errorCodes:
  - code: hcp/transfer/end:notFound
    meaning: >-
      The provider holds no live transfer under this `bundleId` for this VID. Deliberately conflates "no such
      transfer", "the wrong kind of transfer" and "not yours", so that a caller cannot learn which transfers exist.
    retryable: false
related:
  - hcp/export/initiate
  - hcp/import/initiate
  - hcp/import/finalize
---

## Abstract

The **HCP — End Transfer** Trust Task ends a chunked transfer — an export staged by [`hcp/export/initiate`](../../../export/initiate/0.1/spec.md), an import opened by [`hcp/import/initiate`](../../../import/initiate/0.1/spec.md), or an import result staged by [`hcp/import/finalize`](../../../import/finalize/0.1/spec.md) — so that the *HCP Provider* discards what it holds for it now rather than at expiry. A Management Client **SHOULD** send it as soon as it holds and has verified every chunk it needs, and to abandon a transfer. It is the backup family's `abort` and `complete-export` in one, since an HCP transfer has no `downloaded` state to report. The algorithm is defined once, under [Chunked transfer](/specs/hcp/export/initiate/0.1/spec.md#chunked-transfer).

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

HCP 2.0-draft-3 is itself a draft, and its editors have not published or endorsed this carriage ([SPEC §9.4](/SPEC.md#94-carried-protocols)). This specification carries no HCP operation of its own: it is a transfer mechanism of the `hcp/*` Trust Task family, which HCP does not need because its HTTP Binding has no message-size ceiling ([SPEC §9.4](/SPEC.md#94-carried-protocols) item 6). It therefore declares no `carries`.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here, and the requirements of [Chunked transfer](/specs/hcp/export/initiate/0.1/spec.md#chunked-transfer).

## Authorization

The authority is **having started the transfer**: the provider answers only the VID that opened it ([Binding](/specs/hcp/export/initiate/0.1/spec.md#binding)), and refuses any other with `hcp/transfer/end:notFound`. Ending is permitted even after the authority that opened the transfer has ended, since it only discards. The REQUIRED request `proof` makes the comparison possible; it is not itself the authority.

## Definitions

Terms are as in [`hcp/export/initiate`](/specs/hcp/export/initiate/0.1/spec.md#definitions).

## Request

The Management Client sends the request to the provider. The payload is the top-level schema in [`payload.schema.json`](payload.schema.json): `bundleId`.

### Ending a retrieved export

```json
{
  "id": "urn:uuid:6b8d0f2b-4c5e-4a7d-9b1f-0d2f4a6c8e95",
  "type": "https://trusttasks.org/spec/hcp/transfer/end/0.1#request",
  "issuer": "did:web:wallet.person.example",
  "recipient": "did:web:context.provider.example",
  "issuedAt": "2026-12-03T09:02:00Z",
  "threadId": "urn:uuid:8e0a2c4e-6f1b-4d3a-9c5e-7b9d1f3a5c60",
  "payload": {
    "bundleId": "4f1c8b2e-9a3d-4e6f-b7c1-2d5e8a0f3b64"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-12-03T09:02:00Z",
    "verificationMethod": "did:web:wallet.person.example",
    "proofPurpose": "authentication",
    "proofValue": "z2Hq6nT1rLcB9xV4mH7pK2sY8dF5gJ3aNe1uR9oZvC4iX7kD2tM5yQ3wE9bS7hA1jU5lG4fO8pL3vZ1zK9cN2mY8"
  }
}
```

## Response

The provider answers once it has discarded the transfer. The payload is the sub-schema reachable via `$anchor: "response"` in [`payload.schema.json`](payload.schema.json): `bundleId` echoed and `ended`, always true. Failures use `trust-task-error`, not a `#response` document (see [Errors](#errors)).

### Ended

```json
{
  "id": "urn:uuid:8d0f2b4d-6e7a-4c9b-a3d5-2f4a6c8e0b16",
  "type": "https://trusttasks.org/spec/hcp/transfer/end/0.1#response",
  "issuer": "did:web:context.provider.example",
  "recipient": "did:web:wallet.person.example",
  "issuedAt": "2026-12-03T09:02:01Z",
  "threadId": "urn:uuid:8e0a2c4e-6f1b-4d3a-9c5e-7b9d1f3a5c60",
  "payload": {
    "bundleId": "4f1c8b2e-9a3d-4e6f-b7c1-2d5e8a0f3b64",
    "ended": true
  }
}
```

## Errors

| Situation | Trust Task error |
|---|---|
| The request is malformed | `malformedRequest` |
| No transfer under this `bundleId` for this VID | `hcp/transfer/end:notFound`, `retryable: false` |

## Repeated requests

Ending sets a state. Ending a transfer of this VID that has already ended — by this task, expiry or finalization — succeeds with `ended: true` while the provider still remembers the transfer, and is `notFound` once it does not, which a Management Client treats the same way.

## Security & Privacy

### Data carried

The request carries a transfer identifier, and the response its acknowledgement. Neither carries a token or any context. A producer **MUST NOT** put either in `ext`.

### Correlation

The provider learns which Management Client moved which transfer, and when. `bundleId` is random and per transfer, and links only the documents of one transfer. `threadId` **SHOULD** be the initiating request's for every document of the transfer.

### Consent/purpose

Moving a whole context is the person's own act through their Management Client. The Management Client **SHOULD** show the person what is being exported or imported, and with which options, before it starts the transfer; whether it asks for confirmation is its own policy ([SPEC §7.3 item 13](/SPEC.md#73-specification-requirements)).

### Retention

Nothing is kept of the transfer once it has ended.
