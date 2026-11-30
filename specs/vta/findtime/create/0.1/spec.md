---
slug: vta/findtime/create
version: "0.1"
title: "VTA Find Time — Create"
summary: "A client asks its VTA to hold a request to find a time: candidate times proposed to named contacts, each told by a `findTime` notification sent as the host."
status: draft
targetFrameworkVersion: "0.6.0"
category: data-exchange
keywords:
  - calendar
  - events
  - vta
parties:
  - role: Client acting for the principal
    requirement: REQUIRED
    member: issuer
    identifierScope: pairwise
  - role: VTA (the host's own)
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: REQUIRED
  rationale: >-
    The VTA sends notifications as the host on the strength of the request, so who asked must be attributable after the transport has closed (VTI-PEV-050, VTI-PEV-051).
issuedAtRequirement:
  requirement: REQUIRED
  rationale: >-
    Consequential, so SPEC §7.3 item 17 sets REQUIRED as the floor: a replay could only be absorbed inside a bounded window.
sideEffects:
  level: mutating
  rationale: >-
    Creates a request and issues a `findTime` notification to each invitee.
subjectPath: /contextId
exposure:
  discloses: metadata
  ingests: metadata
  actsAsSubject: true
  rationale: >-
    Out to each invitee: a `findTime` notification naming the host and the request's identifier, nothing else (VTI-NTF-078). The request's title and times are read by the invitee from the host.
retention:
  class: durable
  rationale: >-
    The request is kept until deleted; its answers are deleted a period after it closes, keeping counts (VTI-PEV-057).
errorCodes:
  - code: vta/findtime/create:hostUnknown
    meaning: "`host` is not an identifier this VTA holds in the context."
    retryable: false
  - code: vta/findtime/create:slotsInvalid
    meaning: "A candidate time's `when` does not resolve, two share a key, or there are fewer than 2 or more than 30."
    retryable: false
  - code: vta/findtime/create:inviteeInvalid
    meaning: "An invitee is the host itself, or appears twice."
    retryable: false
knownImplementations:
  - https://github.com/OpenVTC/verifiable-trust-infrastructure
related:
  - vta/findtime/show
  - vta/findtime/close
  - vta/findtime/invitee/show
  - vta/events/create
---

## Abstract

The **VTA Find Time — Create** Trust Task: a client asks its VTA to hold a request to find a time: candidate times proposed to named contacts, each told by a `findTime` notification sent as the host. It is part of finding a time with a person's contacts ([Events Hosted by a Person](https://trustoverip.github.io/dtgwg-vti-spec/), VTI-PEV-050 – VTI-PEV-063).

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

The design it implements is recorded in the VTC events design note (Verifiable Trust Infrastructure, `docs/05-design-notes/vtc-events.md`, decision 19).

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** **MUST**:

1. Validate the document per [SPEC §7.2](/SPEC.md#72-consumer-requirements).
2. Refuse with `permissionDenied` a caller without standing in `contextId`, and with `hostUnknown` a `host` the VTA does not hold there.
3. Refuse with `slotsInvalid` candidate times that do not resolve, repeat a key, or number fewer than 2 or more than 30; and with `inviteeInvalid` an invitee that is the host or appears twice.
4. Hold the request in `contextId` with its voters setting fixed (VTI-PEV-050), and tell each invitee by a `findTime` notification issued as the host, sent as the host (VTI-PEV-051, VTI-NTF-078), recorded before it is sent.
5. Audit the creation and each invitation by reference, never the title or the times (VTI-PEV-057).

## Authorization

**Standing in the host's trust context**: an access control entry whose act scope covers `contextId` (VTI-PEV-003).

## Definitions

- `VtaFindTime*` — see [`findtime.schema.json`](../../_shared/0.1/findtime.schema.json).

## Request

The sender sends a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

```json
{
  "id": "urn:uuid:7d1c9a2e-3f4b-4c5d-8e6f-0000000f0001",
  "type": "https://trusttasks.org/spec/vta/findtime/create/0.1",
  "issuer": "did:key:z6MkWalletClient",
  "recipient": "did:web:vta.example",
  "issuedAt": "2026-11-30T09:00:00Z",
  "payload": {
    "contextId": "personal",
    "host": "did:webvh:QmHost:alice.example:persona",
    "title": "Coffee to plan the garden",
    "voters": "hostsOnly",
    "slots": [
      {
        "slotId": "sat-am",
        "when": {
          "start": "2026-12-05T10:00:00",
          "timeZone": "Europe/London",
          "duration": "PT1H"
        }
      },
      {
        "slotId": "sun-pm",
        "when": {
          "start": "2026-12-06T15:00:00",
          "timeZone": "Europe/London",
          "duration": "PT1H"
        }
      }
    ],
    "invitees": [
      "did:key:z6MkBobPairwise"
    ]
  }
}
```

## Response

The recipient answers with a document of type `https://trusttasks.org/spec/vta/findtime/create/0.1#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)), never a `#response` document.

```json
{
  "id": "urn:uuid:7d1c9a2e-3f4b-4c5d-8e6f-0000000f0002",
  "type": "https://trusttasks.org/spec/vta/findtime/create/0.1#response",
  "issuer": "did:web:vta.example",
  "recipient": "did:key:z6MkWalletClient",
  "issuedAt": "2026-11-30T09:00:01Z",
  "threadId": "urn:uuid:7d1c9a2e-3f4b-4c5d-8e6f-0000000f0001",
  "payload": {
    "request": {
      "requestId": "ftr_Q2FmZmVlR2FyZGVuMDE",
      "contextId": "personal",
      "host": "did:webvh:QmHost:alice.example:persona",
      "title": "Coffee to plan the garden",
      "voters": "hostsOnly",
      "state": "open",
      "slots": [
        {
          "slotId": "sat-am",
          "when": {
            "start": "2026-12-05T10:00:00",
            "timeZone": "Europe/London",
            "duration": "PT1H"
          }
        },
        {
          "slotId": "sun-pm",
          "when": {
            "start": "2026-12-06T15:00:00",
            "timeZone": "Europe/London",
            "duration": "PT1H"
          }
        }
      ],
      "invitees": [
        {
          "invitee": "did:key:z6MkBobPairwise",
          "answered": true
        }
      ],
      "tallies": [
        {
          "slotId": "sat-am",
          "yes": 1,
          "ifNeedBe": 0,
          "no": 0,
          "answers": [
            {
              "invitee": "did:key:z6MkBobPairwise",
              "choice": "yes"
            }
          ]
        },
        {
          "slotId": "sun-pm",
          "yes": 0,
          "ifNeedBe": 0,
          "no": 1,
          "answers": [
            {
              "invitee": "did:key:z6MkBobPairwise",
              "choice": "no"
            }
          ]
        }
      ],
      "createdAt": "2026-11-30T09:00:01Z"
    }
  }
}
```

## Security & Privacy

### Data carried

Out to each invitee: a `findTime` notification naming the host and the request's identifier, nothing else (VTI-NTF-078). The request's title and times are read by the invitee from the host.

### Correlation

The host answers only the identifier its request names, and the invitee's agent reads and answers only as that identifier (VTI-PEV-052, VTI-PEV-061), so no other identifier of the invitee is linked to the request. What leaves an invitee's agent is one answer per candidate time, never an interval or the entry that made a time busy (VTI-PEV-062, VTI-CAL-066).

### Retention

The request is kept until deleted; its answers are deleted a period after it closes, keeping counts (VTI-PEV-057).

### Consent/purpose

Invitees are only the contacts the principal names (VTI-PEV-051); an invitee's agent answers only where its principal chose so for that host, and the principal's own answer always wins (VTI-PEV-054, VTI-PEV-060).
