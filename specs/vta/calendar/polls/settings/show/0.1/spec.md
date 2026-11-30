---
slug: vta/calendar/polls/settings/show
version: "0.1"
title: "VTA Calendar — Polls — Settings — Show"
summary: "A client reads, for a trust context, the communities whose scheduling polls the VTA answers for the principal."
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
    A read that changes nothing, normally carried by an authenticated transport between a client and its own VTA.
sideEffects:
  level: none
  rationale: >-
    Reads the principal's choices; persists nothing.
subjectPath: /contextId
exposure:
  discloses: metadata
  ingests: none
  actsAsSubject: false
  rationale: >-
    Out: the context's answering choices. In: a context.
retention:
  class: transient
  rationale: >-
    A read.
errorCodes: []
knownImplementations:
  - https://github.com/OpenVTC/verifiable-trust-infrastructure
related:
  - vta/calendar/polls/settings/set
  - vta/calendar/busy/share
  - vtc/events/polls/answer
  - vtc/events/polls/show
---

## Abstract

The **VTA Calendar — Polls — Settings — Show** Trust Task: a client reads, for one trust context, the communities whose scheduling polls the VTA answers for the principal, and the contexts each counts (VTI-CAL-062 – 064). It is part of the member's calendar a VTA keeps for its principal ([The Member's Calendar](https://trustoverip.github.io/dtgwg-vti-spec/), VTI-CAL-*).

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

The design it implements is recorded in the VTC events design note (Verifiable Trust Infrastructure, `docs/05-design-notes/vtc-events.md`, decision 19).

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** (the VTA) **MUST**:

1. Validate the document per [SPEC §7.2](/SPEC.md#72-consumer-requirements).
2. Refuse with `permissionDenied` a caller without standing under [Authorization](#authorization), and answer nothing about any context the caller lacks standing in (VTI-CAL-001).
3. Answer each community in the context with a choice recorded, enabled or not, with the contexts it counts.

## Authorization

**Standing in the trust context**: an access control entry whose act scope covers the context the request names ([VTI-ACL](https://trustoverip.github.io/dtgwg-vti-spec/)). The calendar is the principal's, held per context (VTI-CAL-001), so a party without that standing learns nothing of it.

## Definitions

- `VtaCalendarContextId`, `VtaCalendarDid`, `VtaCalendarInstant` — see [`calendar.schema.json`](../../../../_shared/0.3/calendar.schema.json).
- `VtaCalendarPollAnswering` — the principal's choice for one community; defined in [`vta/calendar/polls/settings/set`](../../set/0.1/payload.schema.json).

## Request

The client sends its VTA a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

```json
{
  "id": "urn:uuid:5c2e8f1a-4b3d-4e6f-8a1b-0000000d0003",
  "type": "https://trusttasks.org/spec/vta/calendar/polls/settings/show/0.1",
  "issuer": "did:key:z6MkWalletClient",
  "recipient": "did:web:vta.example",
  "issuedAt": "2026-11-29T09:00:00Z",
  "payload": {
    "contextId": "personal"
  }
}
```

## Response

The VTA answers with a document of type `https://trusttasks.org/spec/vta/calendar/polls/settings/show/0.1#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)), never a `#response` document.

```json
{
  "id": "urn:uuid:5c2e8f1a-4b3d-4e6f-8a1b-0000000d0004",
  "type": "https://trusttasks.org/spec/vta/calendar/polls/settings/show/0.1#response",
  "issuer": "did:web:vta.example",
  "recipient": "did:key:z6MkWalletClient",
  "issuedAt": "2026-11-29T09:00:01Z",
  "threadId": "urn:uuid:5c2e8f1a-4b3d-4e6f-8a1b-0000000d0003",
  "payload": {
    "choices": [
      {
        "contextId": "personal",
        "community": "did:webvh:QmRiverside:riverside-makers.example",
        "enabled": true,
        "updatedAt": "2026-11-29T09:00:01Z"
      }
    ]
  }
}
```

## Security & Privacy

### Data carried

In: a context. Out: the principal's answering choices there.

### Correlation

The VTA reads a poll only as the identifier the principal holds their membership of that community under (VTI-CAL-063, VTI-CAL-011), and counts entries of another trust context only where the principal names it in `alsoCount` (VTI-CAL-064), so answering adds no link between the principal's identifiers or contexts that a community could see. What reaches the community is one answer per candidate time, stated as the agent's, and nothing of the calendar it came from (VTI-CAL-066).

### Retention

Nothing beyond the audit record of the request.

### Consent/purpose

The principal's own calendar, answering for them only where they chose, per community (VTI-CAL-062). The principal's own answer always wins: the VTA stops once they answer a poll themselves (VTI-CAL-065, VTI-EVT-276).
