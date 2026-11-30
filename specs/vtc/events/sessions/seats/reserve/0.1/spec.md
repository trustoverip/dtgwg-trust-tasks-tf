---
slug: vtc/events/sessions/seats/reserve
version: '0.1'
title: "VTC Events — Sessions — Seats — Reserve"
summary: "A registrant going to an event reserves a seat in one of its sessions that has seats, signed as the identifier they registered by."
status: draft
targetFrameworkVersion: 0.6.0
category: governance
keywords:
- vtc
- events
- sessions
- seats
parties:
- role: "registrant"
  requirement: REQUIRED
  member: issuer
  identifierScope: any
- role: "community maintainer"
  requirement: REQUIRED
  member: recipient
  identifierScope: public
proofRequirement:
  requirement: REQUIRED
  rationale: "A seat is held for one registration; only its registrant may take it."
issuedAtRequirement:
  requirement: REQUIRED
  rationale: "Consequential, so SPEC §7.3 item 17 sets REQUIRED as the floor: a replay could only be absorbed inside a bounded window."
sideEffects:
  level: mutating
  rationale: "Holds a seat for the registration."
exposure:
  discloses: metadata
  ingests: metadata
  actsAsSubject: true
  rationale: "In: a session. Out: the session with the caller's seat; to the hosts, a seat taken — and, on a `visible` roster only, by which registration (VTI-EVT-310)."
retention:
  class: durable
  rationale: "Kept until released, the registration stops being `going`, or the session is cancelled; then deleted with the registration (VTI-EVT-090)."
errorCodes:
- code: vtc/events/sessions/seats/reserve:eventsOff
  meaning: "The community has events turned off (VTI-EVT-007)."
  retryable: false
- code: vtc/events/sessions/seats/reserve:notFound
  meaning: "No session by this identifier exists, or the caller may not see its event (VTI-EVT-023)."
  retryable: false
- code: vtc/events/sessions/seats/reserve:anonymousEvent
  meaning: "The event's roster is `anonymous`: reserve with vtc/events/sessions/seats/anonymous/reserve (VTI-EVT-309)."
  retryable: false
- code: vtc/events/sessions/seats/reserve:notGoing
  meaning: "The signer holds no registration for the event that is `going` (VTI-EVT-308)."
  retryable: false
- code: vtc/events/sessions/seats/reserve:sessionCancelled
  meaning: "The session, or its event, is cancelled."
  retryable: false
- code: vtc/events/sessions/seats/reserve:noSeats
  meaning: "The session has no capacity: anyone going to the event may come, and nothing is reserved (VTI-EVT-308)."
  retryable: false
- code: vtc/events/sessions/seats/reserve:sessionFull
  meaning: "Every seat is held (VTI-EVT-308)."
  retryable: false
- code: vtc/events/sessions/seats/reserve:seatOverlap
  meaning: "The registration already holds a seat in a session overlapping this one in time (VTI-EVT-308)."
  retryable: false
- code: vtc/events/sessions/seats/reserve:sessionEnded
  meaning: "The session has ended."
  retryable: false
knownImplementations:
  - https://github.com/OpenVTC/verifiable-trust-infrastructure
related:
- vtc/events/sessions/seats/release
- vtc/events/sessions/show
- vta/calendar/agenda/add
---

## Abstract

The **VTC Events — Sessions — Seats — Reserve** Trust Task holds a seat in a session that has seats, for the signer's registration to its event (VTI-EVT-308). The signer is the identifier the registration was made by — the membership identifier, a persona's identifier, or a guest's own. A seat is the only thing a community learns of which sessions a registrant means to attend (VTI-EVT-312).

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

It implements VTI-EVT-308 – 310 and 312 of the VTI Community Events chapter (Sessions); the design is recorded in the VTC events design note (Verifiable Trust Infrastructure, `docs/05-design-notes/vtc-events.md`), phase 9, decisions 22 – 24.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** (the community) **MUST**:

1. Answer `notFound` for a session whose event the caller may not see; refuse an `anonymous` event (`anonymousEvent`), a signer with no `going` registration for the event (`notGoing`), a cancelled session (`sessionCancelled`), a session with no capacity (`noSeats`), a full one (`sessionFull`), one that has ended (`sessionEnded`) and one overlapping a session the registration already holds a seat in (`seatOverlap`).
2. Refuse a document signed by a member portal's delegated key on another identifier's behalf; a member portal acting as the member itself MAY reserve (VTI-EVT-095).
3. Hold one seat for the registration, under the events write lock so that two reservations never take the last seat; a repeat answers `changed: false`.
4. Answer the session as the registrant may see it, with `seats.mine`, and its access details where VTI-EVT-302 now releases them.
5. Audit the seat by the session's reference; on a `hidden` roster, never the registration (VTI-EVT-311).

Nothing this task records confers authority (VTI-EVT-002).

## Authorization

**A registrant of the event who is `going`, signed as the identifier the registration was made by** (VTI-EVT-308).

## Definitions

`EventSessionId`, `EventSession` — see [`event-session.schema.json`](../../../_shared/0.1/event-session.schema.json).

## Request

The registrant (`issuer`) sends the community maintainer (`recipient`) a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### Example

```json
{
  "id": "urn:uuid:7a3e9c20-4b1d-4e6f-8a2c-079296000001",
  "type": "https://trusttasks.org/spec/vtc/events/sessions/seats/reserve/0.1#request",
  "issuer": "did:example:carol",
  "recipient": "did:example:community",
  "issuedAt": "2026-12-05T18:05:00Z",
  "payload": {
    "sessionId": "ses_RustWorkshopRoomB001"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:example:carol#key-1",
    "created": "2026-12-05T18:05:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z3ExampleProofValueNotReal"
  }
}
```

## Response

The community maintainer answers with a document of type `https://trusttasks.org/spec/vtc/events/sessions/seats/reserve/0.1#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)), never a `#response` document.

### Example — answered

```json
{
  "id": "urn:uuid:7a3e9c20-4b1d-4e6f-8a2c-079296900001",
  "type": "https://trusttasks.org/spec/vtc/events/sessions/seats/reserve/0.1#response",
  "issuer": "did:example:community",
  "recipient": "did:example:carol",
  "issuedAt": "2026-12-05T18:05:00Z",
  "threadId": "urn:uuid:7a3e9c20-4b1d-4e6f-8a2c-079296000001",
  "payload": {
    "session": {
      "sessionId": "ses_RustWorkshopRoomB001",
      "eventId": "evt_SummitDecember2026Day1",
      "title": "Hands-on: a Trust Task in an afternoon",
      "track": "Workshops",
      "startsAfterMinutes": 240,
      "durationMinutes": 90,
      "startsAt": "2026-12-12T13:00:00Z",
      "endsAt": "2026-12-12T14:30:00Z",
      "placeSummary": "Room B",
      "attachmentIds": [
        "att_SummitWorkshopRoom01"
      ],
      "status": "scheduled",
      "speakers": [],
      "seats": {
        "capacity": 20,
        "taken": {
          "exact": 13
        },
        "mine": true
      },
      "createdAt": "2026-11-20T09:05:00Z",
      "updatedAt": "2026-11-20T09:05:00Z"
    },
    "changed": true
  }
}
```

## Security & Privacy

### Data carried

A session; the session with the caller's seat.

### Correlation

Signed as the identifier the registration was made by — a persona's where the registrant chose one (VTI-EVT-230) — so a seat links nothing more than the registration already does.

### Retention

**Durable** until released, then deleted with the registration (VTI-EVT-090).

### Consent/purpose

Keeping a place in a session with limited room; nothing else of a registrant's plans reaches the community (VTI-EVT-312).
