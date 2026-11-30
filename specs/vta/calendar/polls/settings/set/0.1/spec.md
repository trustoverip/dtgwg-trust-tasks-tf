---
slug: vta/calendar/polls/settings/set
version: "0.1"
title: "VTA Calendar — Polls — Settings — Set"
summary: "A client turns on or off, for one community, the VTA answering that community's scheduling polls for the principal from their calendar — one answer per candidate time and nothing else."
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
  - role: VTA
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: RECOMMENDED
  rationale: >-
    A change to the principal's own calendar, normally carried by an authenticated transport between a client and its own VTA. Nothing outside the VTA relies on the document.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: >-
    The task changes a record, so the VTA must be able to place the request in a bounded window to
    absorb a repeat (SPEC §7.2 item 11).
sideEffects:
  level: mutating
  rationale: >-
    The choice is kept until changed.
subjectPath: /contextId
exposure:
  discloses: none
  ingests: metadata
  actsAsSubject: false
  rationale: >-
    In: a context, a community, a choice and the contexts it counts. Out: the choice. To the community, while enabled: one answer per candidate time of each poll the member is notified of.
retention:
  class: durable
  rationale: >-
    The choice is kept until changed.
errorCodes: 
  - code: vta/calendar/polls/settings/set:syncOff
    meaning: "The context's `sync` is off, so the VTA holds no events to answer from (VTI-CAL-010)."
    retryable: false
  - code: vta/calendar/polls/settings/set:contextUnknown
    meaning: "`alsoCount` names a context the VTA does not hold, or one the caller has no standing in."
    retryable: false
knownImplementations:
  - https://github.com/OpenVTC/verifiable-trust-infrastructure
related:
  - vta/calendar/polls/settings/show
  - vta/calendar/busy/share
  - vtc/events/polls/answer
  - vtc/events/polls/show
---

## Abstract

The **VTA Calendar — Polls — Settings — Set** Trust Task: a client turns on or off, for one community, the VTA answering that community's scheduling polls for the principal (VTI-CAL-062 – 066). While on, the VTA learns of a poll only from a `schedulingPoll` notification addressed to the principal's membership identifier, reads it as that identifier, and answers each candidate time `yes`, `ifNeedBe` or `no` from the principal's calendar, stated as its own — until the principal answers the poll themselves. It is part of the member's calendar a VTA keeps for its principal ([The Member's Calendar](https://trustoverip.github.io/dtgwg-vti-spec/), VTI-CAL-*).

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

The design it implements is recorded in the VTC events design note (Verifiable Trust Infrastructure, `docs/05-design-notes/vtc-events.md`, decision 19).

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** (the VTA) **MUST**:

1. Validate the document per [SPEC §7.2](/SPEC.md#72-consumer-requirements).
2. Refuse with `permissionDenied` a caller without standing under [Authorization](#authorization), and answer nothing about any context the caller lacks standing in (VTI-CAL-001); refuse with `contextUnknown` an `alsoCount` naming a context the VTA does not hold or the caller has no standing in.
3. Refuse with `syncOff` turning answering on in a context whose `sync` is off (VTI-CAL-010).
4. Keep the principal's choice for the context and the community, record the caller and audit the change (VTI-CAL-062, VTI-CAL-071).
5. While enabled, answer the community's polls only as VTI-CAL-063 – 066 state: learn of a poll only from a `schedulingPoll` notification addressed to the membership identifier, read and answer as that identifier, compute each answer from the entries of `contextId` and of the contexts in `alsoCount`, state it as the agent's (`answeredBy: agent`), send nothing but the answers, and stop once the principal has answered the poll themselves or it closes.
6. When disabled, stop answering at once, leaving answers already given as they stand.

## Authorization

**Standing in the trust context**: an access control entry whose act scope covers the context the request names ([VTI-ACL](https://trustoverip.github.io/dtgwg-vti-spec/)). The calendar is the principal's, held per context (VTI-CAL-001), so a party without that standing learns nothing of it. Every context named in `alsoCount` needs the same standing.

## Definitions

- `VtaCalendarContextId`, `VtaCalendarDid`, `VtaCalendarInstant` — see [`calendar.schema.json`](../../../../_shared/0.3/calendar.schema.json).
- `VtaCalendarPollAnswering` — the principal's choice for one community; defined in [`vta/calendar/polls/settings/set`](../../set/0.1/payload.schema.json).

## Request

The client sends its VTA a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

```json
{
  "id": "urn:uuid:5c2e8f1a-4b3d-4e6f-8a1b-0000000d0001",
  "type": "https://trusttasks.org/spec/vta/calendar/polls/settings/set/0.1",
  "issuer": "did:key:z6MkWalletClient",
  "recipient": "did:web:vta.example",
  "issuedAt": "2026-11-29T09:00:00Z",
  "payload": {
    "contextId": "personal",
    "community": "did:webvh:QmRiverside:riverside-makers.example",
    "enabled": true
  }
}
```

## Response

The VTA answers with a document of type `https://trusttasks.org/spec/vta/calendar/polls/settings/set/0.1#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)), never a `#response` document.

```json
{
  "id": "urn:uuid:5c2e8f1a-4b3d-4e6f-8a1b-0000000d0002",
  "type": "https://trusttasks.org/spec/vta/calendar/polls/settings/set/0.1#response",
  "issuer": "did:web:vta.example",
  "recipient": "did:key:z6MkWalletClient",
  "issuedAt": "2026-11-29T09:00:01Z",
  "threadId": "urn:uuid:5c2e8f1a-4b3d-4e6f-8a1b-0000000d0001",
  "payload": {
    "choice": {
      "contextId": "personal",
      "community": "did:webvh:QmRiverside:riverside-makers.example",
      "enabled": true,
      "updatedAt": "2026-11-29T09:00:01Z"
    }
  }
}
```

## Security & Privacy

### Data carried

In: a context, a community, a choice and the contexts it counts. Out: the choice. To the community, while enabled: one answer per candidate time of each poll the member is notified of, and nothing of the calendar it was computed from.

### Correlation

The VTA reads a poll only as the identifier the principal holds their membership of that community under (VTI-CAL-063, VTI-CAL-011), and counts entries of another trust context only where the principal names it in `alsoCount` (VTI-CAL-064), so answering adds no link between the principal's identifiers or contexts that a community could see. What reaches the community is one answer per candidate time, stated as the agent's, and nothing of the calendar it came from (VTI-CAL-066).

### Retention

The choice is kept until changed.

### Consent/purpose

The principal's own calendar, answering for them only where they chose, per community (VTI-CAL-062). The principal's own answer always wins: the VTA stops once they answer a poll themselves (VTI-CAL-065, VTI-EVT-276).
