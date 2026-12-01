---
slug: vta/findtime/invitee/answer
version: "0.1"
title: "VTA Find Time — Invitee — Answer"
summary: "An invitee, or the invitee's VTA, answers a request to find a time: one answer per candidate time, stated as the invitee's or the agent's."
status: draft
targetFrameworkVersion: "0.6.0"
category: data-exchange
keywords:
  - calendar
  - events
  - vta
parties:
  - role: Invitee, or the invitee's VTA
    requirement: REQUIRED
    member: issuer
    identifierScope: pairwise
  - role: Host (a persona identifier the host's VTA collects for)
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: REQUIRED
  rationale: >-
    The host takes answers only from the identifier its request names (VTI-PEV-052), so the signer must be proven.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: >-
    Consequential, so SPEC §7.3 item 17 sets REQUIRED as the floor: a replay could only be absorbed inside a bounded window.
sideEffects:
  level: mutating
  rationale: >-
    Replaces the invitee's answers.
exposure:
  discloses: metadata
  ingests: metadata
  actsAsSubject: false
  rationale: >-
    In: one answer per candidate time and, optionally, a display name — never an interval or the entry that made a time busy (VTI-CAL-066). Out: the invitee's view.
retention:
  class: durable
  rationale: >-
    Answers are kept until deleted a period after the request closes, keeping counts (VTI-PEV-057).
errorCodes:
  - code: vta/findtime/invitee/answer:notFound
    meaning: "No request with this identifier names the signer as an invitee (VTI-PEV-052)."
    retryable: false
  - code: vta/findtime/invitee/answer:closed
    meaning: "The request is closed and takes no answer (VTI-PEV-056)."
    retryable: false
  - code: vta/findtime/invitee/answer:slotUnknown
    meaning: "An answer names a time the request does not hold, or names one twice."
    retryable: false
  - code: vta/findtime/invitee/answer:inviteeAnswered
    meaning: "The answer is stated as the agent's, and the invitee has already answered this request themselves (VTI-PEV-054)."
    retryable: false
knownImplementations:
  - https://github.com/OpenVTC/verifiable-trust-infrastructure
related:
  - vta/findtime/invitee/show
  - vta/findtime/invited/answer
  - vta/findtime/settings/set
---

## Abstract

The **VTA Find Time — Invitee — Answer** Trust Task: an invitee, or the invitee's VTA, answers a request to find a time: one answer per candidate time, stated as the invitee's or the agent's. It is part of finding a time with a person's contacts ([Events Hosted by a Person](https://trustoverip.github.io/dtgwg-vti-spec/), VTI-PEV-050 – VTI-PEV-063).

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

The design it implements is recorded in the VTC events design note (Verifiable Trust Infrastructure, `docs/05-design-notes/vtc-events.md`, decision 19).

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** **MUST**:

1. Validate the document per [SPEC §7.2](/SPEC.md#72-consumer-requirements).
2. Accept it only as VTI-PEV-052 states, answering every other sender `notFound`, and charge it to the budget for senders without standing.
3. Refuse with `closed` an answer to a closed request, and with `slotUnknown` an answer naming a time not held or twice.
4. Refuse with `inviteeAnswered` an answer stated as the agent's once the invitee has answered themselves; let an agent's answer replace only answers the agent gave (VTI-PEV-054).
5. Keep who gave the answers, tell it to that invitee alone, and count both alike (VTI-PEV-054).
6. Answer the invitee's view as `invitee/show` does, as the host, never naming the VTA.

## Authorization

**An invitee**: the request names the proven signer as an invitee (VTI-PEV-052).

## Definitions

- `VtaFindTime*` — see [`findtime.schema.json`](../../../_shared/0.1/findtime.schema.json).

## Request

The sender sends a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

```json
{
  "id": "urn:uuid:7d1c9a2e-3f4b-4c5d-8e6f-0000000f0001",
  "type": "https://trusttasks.org/spec/vta/findtime/invitee/answer/0.1",
  "issuer": "did:key:z6MkBobPairwise",
  "recipient": "did:webvh:QmHost:alice.example:persona",
  "issuedAt": "2026-11-30T09:00:00Z",
  "payload": {
    "requestId": "ftr_Q2FmZmVlR2FyZGVuMDE",
    "answeredBy": "agent",
    "answers": [
      {
        "slotId": "sat-am",
        "choice": "yes"
      },
      {
        "slotId": "sun-pm",
        "choice": "no"
      }
    ]
  }
}
```

## Response

The recipient answers with a document of type `https://trusttasks.org/spec/vta/findtime/invitee/answer/0.1#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)), never a `#response` document.

```json
{
  "id": "urn:uuid:7d1c9a2e-3f4b-4c5d-8e6f-0000000f0002",
  "type": "https://trusttasks.org/spec/vta/findtime/invitee/answer/0.1#response",
  "issuer": "did:webvh:QmHost:alice.example:persona",
  "recipient": "did:key:z6MkBobPairwise",
  "issuedAt": "2026-11-30T09:00:01Z",
  "threadId": "urn:uuid:7d1c9a2e-3f4b-4c5d-8e6f-0000000f0001",
  "payload": {
    "request": {
      "requestId": "ftr_Q2FmZmVlR2FyZGVuMDE",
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
      "tallies": [
        {
          "slotId": "sat-am",
          "yes": 1,
          "ifNeedBe": 0,
          "no": 0
        },
        {
          "slotId": "sun-pm",
          "yes": 0,
          "ifNeedBe": 0,
          "no": 1
        }
      ],
      "myAnswers": [
        {
          "slotId": "sat-am",
          "choice": "yes"
        },
        {
          "slotId": "sun-pm",
          "choice": "no"
        }
      ],
      "myAnswersBy": "agent"
    }
  }
}
```

## Security & Privacy

### Data carried

In: one answer per candidate time and, optionally, a display name — never an interval or the entry that made a time busy (VTI-CAL-066). Out: the invitee's view.

### Correlation

The host answers only the identifier its request names, and the invitee's agent reads and answers only as that identifier (VTI-PEV-052, VTI-PEV-061), so no other identifier of the invitee is linked to the request. What leaves an invitee's agent is one answer per candidate time, never an interval or the entry that made a time busy (VTI-PEV-062, VTI-CAL-066).

### Retention

Answers are kept until deleted a period after the request closes, keeping counts (VTI-PEV-057).

### Consent/purpose

Invitees are only the contacts the principal names (VTI-PEV-051); an invitee's agent answers only where its principal chose so for that host, and the principal's own answer always wins (VTI-PEV-054, VTI-PEV-060).
