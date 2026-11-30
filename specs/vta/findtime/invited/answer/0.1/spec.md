---
slug: vta/findtime/invited/answer
version: "0.1"
title: "VTA Find Time — Invited — Answer"
summary: "A client asks its VTA to answer a held request to find a time for the principal, sent to the host as the invited identifier and stated as the principal's own."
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
  - role: VTA (the invitee's own)
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: REQUIRED
  rationale: >-
    The VTA sends as the invited identifier at the principal's request (VTI-PEV-063), so who asked must be attributable.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: >-
    Consequential, so SPEC §7.3 item 17 sets REQUIRED as the floor: a replay could only be absorbed inside a bounded window.
sideEffects:
  level: mutating
  rationale: >-
    Sends the principal's answers to the host.
subjectPath: /contextId
exposure:
  discloses: metadata
  ingests: metadata
  actsAsSubject: true
  rationale: >-
    Out to the host: one answer per candidate time and an optional display name, stated as the invitee's own. In: the invitee's view.
retention:
  class: transient
  rationale: >-
    The answers are the host's to hold; the VTA keeps only that it answered, and by whom.
errorCodes:
  - code: vta/findtime/invited/answer:notFound
    meaning: "No `findTime` notification for this host and request is held in this trust context, or the caller has no standing in it."
    retryable: false
  - code: vta/findtime/invited/answer:noMatchingProtocol
    meaning: "The invited identifier's DID document and the host's share no transport, so nothing was sent (VTI-TRN-023)."
    retryable: false
  - code: vta/findtime/invited/answer:hostUnreachable
    meaning: "No reply came from the host within the VTA's wait. A retry resends the same document (VTI-PEV-063)."
    retryable: true
  - code: vta/findtime/invited/answer:hostRefused
    meaning: "The host answered with an error, carried unchanged in `details`."
    retryable: false
knownImplementations:
  - https://github.com/OpenVTC/verifiable-trust-infrastructure
related:
  - vta/findtime/invitee/answer
  - vta/findtime/invited/show
  - vta/findtime/settings/set
---

## Abstract

The **VTA Find Time — Invited — Answer** Trust Task: a client asks its VTA to answer a held request to find a time for the principal, sent to the host as the invited identifier and stated as the principal's own. It is part of finding a time with a person's contacts ([Events Hosted by a Person](https://trustoverip.github.io/dtgwg-vti-spec/), VTI-PEV-050 – VTI-PEV-063).

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

The design it implements is recorded in the VTC events design note (Verifiable Trust Infrastructure, `docs/05-design-notes/vtc-events.md`, decision 19).

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** **MUST**:

1. Validate the document per [SPEC §7.2](/SPEC.md#72-consumer-requirements).
2. Answer `notFound` where no `findTime` notification for this host and request is held in `contextId`, or the caller lacks standing there.
3. Send `vta/findtime/invitee/answer` with `answeredBy: invitee`, signed as the invited identifier, addressed to the host, with the same document identifier on a resend (VTI-PEV-063, VTI-PEV-034); report a refusal as `hostRefused`.
4. Stop answering that request on the agent's own account from then on (VTI-PEV-062).

## Authorization

**Standing in the trust context of the invited identifier** (VTI-PEV-063).

## Definitions

- `VtaFindTime*` — see [`findtime.schema.json`](../../../_shared/0.1/findtime.schema.json).

## Request

The sender sends a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

```json
{
  "id": "urn:uuid:7d1c9a2e-3f4b-4c5d-8e6f-0000000f0001",
  "type": "https://trusttasks.org/spec/vta/findtime/invited/answer/0.1",
  "issuer": "did:key:z6MkWalletClient",
  "recipient": "did:web:vta.example",
  "issuedAt": "2026-11-30T09:00:00Z",
  "payload": {
    "contextId": "personal",
    "host": "did:webvh:QmHost:alice.example:persona",
    "requestId": "ftr_Q2FmZmVlR2FyZGVuMDE",
    "answers": [
      {
        "slotId": "sat-am",
        "choice": "ifNeedBe"
      },
      {
        "slotId": "sun-pm",
        "choice": "yes"
      }
    ]
  }
}
```

## Response

The recipient answers with a document of type `https://trusttasks.org/spec/vta/findtime/invited/answer/0.1#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)), never a `#response` document.

```json
{
  "id": "urn:uuid:7d1c9a2e-3f4b-4c5d-8e6f-0000000f0002",
  "type": "https://trusttasks.org/spec/vta/findtime/invited/answer/0.1#response",
  "issuer": "did:web:vta.example",
  "recipient": "did:key:z6MkWalletClient",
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
      "myAnswersBy": "invitee"
    }
  }
}
```

## Security & Privacy

### Data carried

Out to the host: one answer per candidate time and an optional display name, stated as the invitee's own. In: the invitee's view.

### Correlation

The host answers only the identifier its request names, and the invitee's agent reads and answers only as that identifier (VTI-PEV-052, VTI-PEV-061), so no other identifier of the invitee is linked to the request. What leaves an invitee's agent is one answer per candidate time, never an interval or the entry that made a time busy (VTI-PEV-062, VTI-CAL-066).

### Retention

The answers are the host's to hold; the VTA keeps only that it answered, and by whom.

### Consent/purpose

Invitees are only the contacts the principal names (VTI-PEV-051); an invitee's agent answers only where its principal chose so for that host, and the principal's own answer always wins (VTI-PEV-054, VTI-PEV-060).
