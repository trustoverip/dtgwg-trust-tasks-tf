---
slug: vta/webvh/dids/get
version: "1.1"
extends: "1.0"
title: "VTA WebVH DIDs — Get"
summary: "Fetch one did:webvh record the VTA holds, optionally with its full log, and the entry that waits for witnesses, if there is one."
status: draft
targetFrameworkVersion: "0.8.0"
category: did-management
keywords:
  - vta
  - webvh
  - did
  - get
  - log
authors:
  - Glenn Gore (https://github.com/stormer78)
parties:
  - role: Caller
    requirement: REQUIRED
    member: issuer
  - role: VTA
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: OPTIONAL
  rationale: "A read with no durable state change; the transport's authenticated sender is what the VTA resolves scope against."
sideEffects:
  level: none
  rationale: "Single-record read."
subjectPath: /did
retryClass: none
exposure:
  discloses: metadata
  actsAsSubject: false
errorCodes:
  - code: "vta/webvh/dids/get:notFound"
    meaning: "No such DID is held by this VTA, or the caller cannot reach its context."
    retryable: false
related:
  - vta/webvh/dids/list
  - vta/webvh/dids/create
  - vta/webvh/dids/update
---

## Abstract

**VTA WebVH DIDs — Get** returns what the VTA holds about one `did:webvh`, and
on request the DID's log.

The record is the VTA's bookkeeping. The **log** is the DID itself: the
append-only history a resolver replays to arrive at the current document, and
the only thing against which that document can be checked.

## Status of this Document

This is a **draft** *Trust Task specification* per [SPEC.md §5.3](/SPEC.md#53-maturity-levels); the schema **MAY** change without notice.

## Conformance

[[RFC2119]](https://www.rfc-editor.org/rfc/rfc2119) and [[RFC8174]](https://www.rfc-editor.org/rfc/rfc8174) apply.

A conforming **consumer** (the VTA) **MUST** return the log only when
`includeLog` is true, and **MUST NOT** treat its absence from a response as
information about the DID's history. With a log that needs witness proofs it **MUST** return
`witnessProofs` too.

A conforming **consumer** **MUST** answer `vta/webvh/dids/get:notFound` for a
DID the caller cannot reach, whether or not the VTA holds it.

### An entry that waits for witnesses

Where the DID's log has witnesses, a new entry may be signed and not yet in force
([`vta/webvh` CONVENTIONS](../../../_shared/0.1/CONVENTIONS.md)). While one waits, the VTA **MUST** return
`witnessing`, and **MUST NOT** count that entry in `record` or include it in `log`: both describe the DID as
others see it. Reading has no effect on the entry: the VTA asks the witnesses by itself.

A caller that asked for a change reads this task to learn whether it is in force. It is when `witnessing`
is absent and the log holds the entry's `versionId`.

**One exception: a revocation that is in force and not published.** `witnessing` then stays, with
`stoppedKeys`, until the host has the entry (CONVENTIONS.md §4), although `record` counts it and `log`
includes it. A caller recognises it by `witnessing.versionId` being the version of the last entry.

A consumer that shows `witnessing.stoppedKeys` to a person **MUST** say that others still accept those keys,
and what the DID cannot do meanwhile (CONVENTIONS §4).

## Authorization

Authority is **access to the DID's context** — the same resolution that gates
the keys the DID is signed with.

Verifying the producer's VID or `proof` establishes *who is asking*, never *what they may do* ([SPEC §7.2 item 10](/SPEC.md#72-consumer-requirements)). The role check follows, and is the authorization.

## Request

```json
{
  "id": "1a2b3c4d-0000-4000-8000-000000000001",
  "type": "https://trusttasks.org/spec/vta/webvh/dids/get/1.1",
  "issuer": "did:key:z6MkOperator",
  "recipient": "did:web:vta.example",
  "issuedAt": "2026-08-19T11:00:00Z",
  "payload": {
    "did": "did:webvh:QmScidAbCdEfGh:example.com:alice",
    "includeLog": true
  }
}
```

## Response

```json
{
  "id": "2b3c4d5e-0000-4000-8000-000000000002",
  "type": "https://trusttasks.org/spec/vta/webvh/dids/get/1.1#response",
  "issuer": "did:web:vta.example",
  "recipient": "did:key:z6MkOperator",
  "issuedAt": "2026-08-19T11:00:01Z",
  "threadId": "1a2b3c4d-0000-4000-8000-000000000001",
  "payload": {
    "record": {
      "did": "did:webvh:QmScidAbCdEfGh:example.com:alice",
      "serverId": "prod",
      "mnemonic": "alice",
      "scid": "QmScidAbCdEfGh",
      "contextId": "personal",
      "portable": true,
      "logEntryCount": 4,
      "preRotationCount": 3,
      "nextFragmentId": 5,
      "createdAt": "2026-08-19T11:00:01Z",
      "updatedAt": "2026-08-19T12:30:00Z"
    },
    "log": "{\"versionId\":\"1-QmScid…\"}\n{\"versionId\":\"2-…\"}\n"
  }
}
```

While an entry waits, the response also carries, beside `record`:

```json
{
  "witnessing": {
    "versionId": "5-QmNewEntryHashExample",
    "since": "2026-12-31T10:12:03Z",
    "changes": [
      "services",
      "updateKeys"
    ],
    "requestedBy": "did:key:z6MkCallerExample",
    "threshold": 2,
    "witnesses": [
      {
        "witness": "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK",
        "name": "north",
        "state": "signed",
        "lastAskedAt": "2026-12-31T10:12:03Z"
      },
      {
        "witness": "did:key:z6MkiTBz1ymuepAQ4HEHYSF1H8quG5GLVVQR3djdX3mDooWp",
        "name": "south",
        "state": "asked",
        "lastAskedAt": "2026-12-31T10:12:03Z"
      },
      {
        "witness": "did:key:z6MkpTHR8VNsBxYAAWHut2Geadd9jSwuBV8xRoAnwWsdvktH",
        "name": "west",
        "state": "refused",
        "lastAskedAt": "2026-12-31T10:12:03Z",
        "refusal": "permissionDenied"
      }
    ],
    "nextAttemptAt": "2026-12-31T10:13:03Z"
  }
}
```

## Security & Privacy

### Data carried

The log is a complete history: every key this DID has ever published, every
service it has advertised, and when each changed. It is public information by
design — a resolver fetches it — but returning it here hands a caller the whole
record in one response, which is why it is opt-in rather than always present.

`witnessing` carries what is not public: an entry others have not seen yet, and the VID that asked for it. It
is therefore given only to a caller that may read the DID. No key material travels in either direction.

### Correlation

The record says which context a DID belongs to, which its public log does not. `witnessing.requestedBy` ties a
change to the administrator who asked for it.

### Retention

The VTA keeps nothing because of a read. The caller holds the record and the log for as long as it needs them.

### Consent/purpose

The caller manages the DID, or checks what became of a change it asked for. No data subject's consent is
involved.

## Changes from 1.0

- `witnessing` and `witnessProofs` in the response. Nothing else changes.
