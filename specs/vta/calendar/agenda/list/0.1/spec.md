---
slug: vta/calendar/agenda/list
version: '0.1'
title: "VTA Calendar — Agenda — List"
summary: "A client reads the principal's personal agenda: the sessions they chose, with their times and seats, as the VTA holds them."
status: draft
targetFrameworkVersion: 0.6.0
category: data-exchange
keywords:
- calendar
- events
- sessions
- vta
parties:
- role: "Client acting for the principal"
  requirement: REQUIRED
  member: issuer
  identifierScope: pairwise
- role: "VTA"
  requirement: REQUIRED
  member: recipient
proofRequirement:
  requirement: RECOMMENDED
  rationale: "A read of the principal's own calendar, normally carried by an authenticated transport between a client and its own VTA."
issuedAtRequirement:
  requirement: REQUIRED
  rationale: "A read of private plans; a bounded window keeps a captured request from being replayed later."
sideEffects:
  level: none
  rationale: "Reads the agenda; sends nothing to any community."
subjectPath: /contextId
exposure:
  discloses: metadata
  ingests: none
  actsAsSubject: false
  rationale: "In: a context and an optional event. Out: the agenda items. To any community: nothing."
retention:
  class: transient
  rationale: "Nothing is stored."
errorCodes:
- code: vta/calendar/agenda/list:contextUnknown
  meaning: "`contextId` is not a context the VTA holds, or the caller has no standing in it."
  retryable: false
knownImplementations:
  - https://github.com/OpenVTC/verifiable-trust-infrastructure
related:
- vta/calendar/agenda/add
- vta/calendar/list
---

## Abstract

The **VTA Calendar — Agenda — List** Trust Task answers the principal's personal agenda (VTI-CAL-080) from what the VTA holds, earliest first: each session, its event and period as the community last answered them, and its seat. It asks no community anything.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

It implements VTI-CAL-080 and 082 of the VTI Member's Calendar chapter (The personal agenda); the design is recorded in the VTC events design note (Verifiable Trust Infrastructure, `docs/05-design-notes/vtc-events.md`), phase 9, decisions 22 – 23.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** (the VTA) **MUST**:

1. Refuse a caller without standing in `contextId` with `permissionDenied`, and a context the VTA does not hold (`contextUnknown`).
2. Answer the items the VTA holds, earliest first, narrowed to `eventId` where given, at most `limit` (default 50) with a cursor; send nothing to any community.

## Authorization

**A party with authority in the context.**

## Definitions

`VtaCalendarAgendaItem` — see [`calendar.schema.json`](../../../_shared/0.4/calendar.schema.json).

## Request

The Client acting for the principal (`issuer`) sends the VTA (`recipient`) a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### Example

```json
{
  "id": "urn:uuid:7a3e9c20-4b1d-4e6f-8a2c-524242000001",
  "type": "https://trusttasks.org/spec/vta/calendar/agenda/list/0.1#request",
  "issuer": "did:example:carol-client",
  "recipient": "did:example:vta",
  "issuedAt": "2026-12-11T08:00:00Z",
  "payload": {
    "contextId": "ctx-riverside"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:example:carol-client#key-1",
    "created": "2026-12-11T08:00:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z3ExampleProofValueNotReal"
  }
}
```

## Response

The VTA answers with a document of type `https://trusttasks.org/spec/vta/calendar/agenda/list/0.1#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)), never a `#response` document.

### Example — answered

```json
{
  "id": "urn:uuid:7a3e9c20-4b1d-4e6f-8a2c-524242900001",
  "type": "https://trusttasks.org/spec/vta/calendar/agenda/list/0.1#response",
  "issuer": "did:example:vta",
  "recipient": "did:example:carol-client",
  "issuedAt": "2026-12-11T08:00:00Z",
  "threadId": "urn:uuid:7a3e9c20-4b1d-4e6f-8a2c-524242000001",
  "payload": {
    "items": [
      {
        "contextId": "ctx-riverside",
        "community": "did:example:community",
        "eventId": "evt_SummitDecember2026Day1",
        "session": {
          "sessionId": "ses_RustWorkshopRoomB001",
          "title": "Hands-on: a Trust Task in an afternoon",
          "track": "Workshops",
          "seat": "held"
        },
        "period": {
          "startsAt": "2026-12-12T13:00:00Z",
          "endsAt": "2026-12-12T14:30:00Z"
        },
        "addedAt": "2026-12-05T18:05:00Z",
        "readAt": "2026-12-05T18:05:00Z"
      }
    ]
  }
}
```

## Security & Privacy

### Data carried

A context; the agenda.

### Correlation

Answered from the VTA's own records; no community learns the read.

### Retention

**Transient**: nothing is stored.

### Consent/purpose

Showing the principal their own plans.
