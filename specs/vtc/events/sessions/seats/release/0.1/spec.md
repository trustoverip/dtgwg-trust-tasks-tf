---
slug: vtc/events/sessions/seats/release
version: '0.1'
title: "VTC Events — Sessions — Seats — Release"
summary: "A registrant gives up their seat in a session, signed as the identifier they registered by."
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
  rationale: "A seat is held for one registration; only its registrant may give it up."
issuedAtRequirement:
  requirement: REQUIRED
  rationale: "Consequential, so SPEC §7.3 item 17 sets REQUIRED as the floor."
sideEffects:
  level: mutating
  rationale: "Frees the seat for someone else."
exposure:
  discloses: metadata
  ingests: metadata
  actsAsSubject: true
  rationale: "In: a session. Out: the session, the caller no longer holding a seat."
retention:
  class: transient
  rationale: "The seat is deleted."
errorCodes:
- code: vtc/events/sessions/seats/release:eventsOff
  meaning: "The community has events turned off (VTI-EVT-007)."
  retryable: false
- code: vtc/events/sessions/seats/release:notFound
  meaning: "No session by this identifier exists, or the caller may not see its event (VTI-EVT-023)."
  retryable: false
- code: vtc/events/sessions/seats/release:anonymousEvent
  meaning: "The event's roster is `anonymous`: release with vtc/events/sessions/seats/anonymous/release (VTI-EVT-309)."
  retryable: false
knownImplementations:
  - https://github.com/OpenVTC/verifiable-trust-infrastructure
related:
- vtc/events/sessions/seats/reserve
- vta/calendar/agenda/remove
---

## Abstract

The **VTC Events — Sessions — Seats — Release** Trust Task gives up the signer's registration's seat in a session (VTI-EVT-308). Releasing a seat that is not held changes nothing.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

It implements VTI-EVT-308 – 310 of the VTI Community Events chapter (Sessions); the design is recorded in the VTC events design note (Verifiable Trust Infrastructure, `docs/05-design-notes/vtc-events.md`), phase 9, decisions 22 – 24.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** (the community) **MUST**:

1. Answer `notFound` for a session whose event the caller may not see; refuse an `anonymous` event (`anonymousEvent`); refuse a document signed by a member portal's delegated key on another identifier's behalf (VTI-EVT-095).
2. Delete the registration's seat; where it holds none, answer `changed: false`.
3. Answer the session as the registrant may see it, and audit the release by the session's reference (VTI-EVT-311).

Nothing this task records confers authority (VTI-EVT-002).

## Authorization

**The registrant holding the seat, signed as the identifier the registration was made by** (VTI-EVT-308).

## Definitions

`EventSessionId`, `EventSession` — see [`event-session.schema.json`](../../../_shared/0.1/event-session.schema.json).

## Request

The registrant (`issuer`) sends the community maintainer (`recipient`) a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### Example

```json
{
  "id": "urn:uuid:7a3e9c20-4b1d-4e6f-8a2c-848255000001",
  "type": "https://trusttasks.org/spec/vtc/events/sessions/seats/release/0.1#request",
  "issuer": "did:example:carol",
  "recipient": "did:example:community",
  "issuedAt": "2026-12-08T18:00:00Z",
  "payload": {
    "sessionId": "ses_RustWorkshopRoomB001"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:example:carol#key-1",
    "created": "2026-12-08T18:00:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z3ExampleProofValueNotReal"
  }
}
```

## Response

The community maintainer answers with a document of type `https://trusttasks.org/spec/vtc/events/sessions/seats/release/0.1#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)), never a `#response` document.

### Example — answered

```json
{
  "id": "urn:uuid:7a3e9c20-4b1d-4e6f-8a2c-848255900001",
  "type": "https://trusttasks.org/spec/vtc/events/sessions/seats/release/0.1#response",
  "issuer": "did:example:community",
  "recipient": "did:example:carol",
  "issuedAt": "2026-12-08T18:00:00Z",
  "threadId": "urn:uuid:7a3e9c20-4b1d-4e6f-8a2c-848255000001",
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
          "exact": 12
        },
        "mine": false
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

A session; the session.

### Correlation

Signed as the identifier the registration was made by.

### Retention

**Transient**: the seat is deleted.

### Consent/purpose

Letting someone else have the seat.
