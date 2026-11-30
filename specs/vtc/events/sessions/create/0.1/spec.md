---
slug: vtc/events/sessions/create
version: '0.1'
title: "VTC Events — Sessions — Create"
summary: "An event's hosts add a session to it: a part of the programme at a time within the event, in a track, with its own access details and seats where they choose."
status: draft
targetFrameworkVersion: 0.6.0
category: governance
keywords:
- vtc
- events
- sessions
parties:
- role: "event host"
  requirement: REQUIRED
  member: issuer
  identifierScope: any
- role: "community maintainer"
  requirement: REQUIRED
  member: recipient
  identifierScope: public
proofRequirement:
  requirement: REQUIRED
  rationale: "Adding to an event's programme is a host's act; the request must be attributable after the transport has closed."
issuedAtRequirement:
  requirement: REQUIRED
  rationale: "Consequential, so SPEC §7.3 item 17 sets REQUIRED as the floor: a replay could only be absorbed inside a bounded window."
sideEffects:
  level: mutating
  rationale: "Stores the session; on a published event it is on the programme at once."
exposure:
  discloses: metadata
  ingests: metadata
  actsAsSubject: false
  rationale: "In: the session's title, time, track and settings. Out: the session in the hosts' view."
retention:
  class: durable
  rationale: "Kept as the event is kept (VTI-EVT-090)."
errorCodes:
- code: vtc/events/sessions/create:eventsOff
  meaning: "The community has events turned off (VTI-EVT-007)."
  retryable: false
- code: vtc/events/sessions/create:notFound
  meaning: "No event by this identifier exists, or the caller may not see it (VTI-EVT-023)."
  retryable: false
- code: vtc/events/sessions/create:eventCancelled
  meaning: "The event is cancelled."
  retryable: false
- code: vtc/events/sessions/create:seriesUnsupported
  meaning: "The event is a series: a series takes no sessions in this revision (VTI-EVT-300)."
  retryable: false
- code: vtc/events/sessions/create:tooManySessions
  meaning: "The event already has 200 sessions (VTI-EVT-300)."
  retryable: false
- code: vtc/events/sessions/create:outsideEvent
  meaning: "The session would not lie wholly within the event's span: `startsAfterMinutes` plus `durationMinutes` runs past the event's end (VTI-EVT-301)."
  retryable: false
- code: vtc/events/sessions/create:resourceBookingUnknown
  meaning: "`resourceBookingId` is not a booking of a resource held for this event, or it is not accepted (VTI-EVT-304, VTI-RES-020)."
  retryable: false
- code: vtc/events/sessions/create:roomTaken
  meaning: "Another scheduled session overlapping this one in time is held in the same resource booking (VTI-EVT-304)."
  retryable: false
- code: vtc/events/sessions/create:capacityExceedsRoom
  meaning: "`capacity` is more than the resource's capacity (VTI-EVT-304, VTI-RES-030)."
  retryable: false
- code: vtc/events/sessions/create:attachmentUnknown
  meaning: "`attachmentIds` names an attachment the event does not have (VTI-EVT-304)."
  retryable: false
knownImplementations:
  - https://github.com/OpenVTC/verifiable-trust-infrastructure
related:
- vtc/events/sessions/update
- vtc/events/sessions/remove
- vtc/events/sessions/list
- vtc/events/speakers/appoint
---

## Abstract

The **VTC Events — Sessions — Create** Trust Task adds a session to an event: a part of its programme, at an offset from the event's start and for a duration within it, optionally in a track, with its own access details, a number of seats, the event's resource booking it is held in and the event's attachments it shows (VTI-EVT-300 – 304). Registration, tickets, check-in and attendance stay the event's (VTI-EVT-301).

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

It implements VTI-EVT-300 – 304 of the VTI Community Events chapter (Sessions); the design is recorded in the VTC events design note (Verifiable Trust Infrastructure, `docs/05-design-notes/vtc-events.md`), phase 9, decisions 22 – 24.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** (the community) **MUST**:

1. Refuse a caller who is not a host of the event (VTI-EVT-070) with `permissionDenied`, and refuse a document signed by a member portal's delegated key (VTI-EVT-095); answer `notFound` for an event the caller may not see.
2. Refuse a cancelled event (`eventCancelled`), a series (`seriesUnsupported`) and a 201st session (`tooManySessions`).
3. Refuse a session that does not lie wholly within the event's span (`outsideEvent`), a `resourceBookingId` that is not an accepted booking held for this event (`resourceBookingUnknown`), a session overlapping another scheduled one in the same booking (`roomTaken`), a `capacity` above the resource's (`capacityExceedsRoom`) and an attachment the event does not have (`attachmentUnknown`) (VTI-EVT-301, 304).
4. Store the session `scheduled`, at its offset from the event's start, so that it moves with the event (VTI-EVT-301); on a published event, raise the event's `sequence` (VTI-EVT-006, 303).
5. Answer the session in the hosts' view, and audit it by reference (VTI-EVT-311).

Nothing this task records confers authority (VTI-EVT-002).

## Authorization

**A host of the event** (VTI-EVT-070). Never from a portal-held key (VTI-EVT-095). The proof establishes who asked, never that they may ([SPEC §7.2](/SPEC.md#72-consumer-requirements) item 10).

## Definitions

`EventSession` and its parts — see [`event-session.schema.json`](../../_shared/0.1/event-session.schema.json). `EventId`, `PlaceSummary`, `AccessDetails` — see [`event.schema.json`](../../../_shared/0.5/event.schema.json). `ResourceBookingId` — see [`resource.schema.json`](../../../../resources/_shared/0.1/resource.schema.json). `EventAttachmentId` — see [`attachment.schema.json`](../../../attachments/_shared/0.1/attachment.schema.json).

## Request

The event host (`issuer`) sends the community maintainer (`recipient`) a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### Example — a workshop with twenty seats

```json
{
  "id": "urn:uuid:7a3e9c20-4b1d-4e6f-8a2c-917768000001",
  "type": "https://trusttasks.org/spec/vtc/events/sessions/create/0.1#request",
  "issuer": "did:example:mary",
  "recipient": "did:example:community",
  "issuedAt": "2026-11-20T09:05:00Z",
  "payload": {
    "eventId": "evt_SummitDecember2026Day1",
    "title": "Hands-on: a Trust Task in an afternoon",
    "track": "Workshops",
    "startsAfterMinutes": 240,
    "durationMinutes": 90,
    "placeSummary": "Room B",
    "capacity": 20,
    "attachmentIds": [
      "att_SummitWorkshopRoom01"
    ]
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:example:mary#key-1",
    "created": "2026-11-20T09:05:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z3ExampleProofValueNotReal"
  }
}
```

## Response

The community maintainer answers with a document of type `https://trusttasks.org/spec/vtc/events/sessions/create/0.1#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)), never a `#response` document.

### Example — answered

```json
{
  "id": "urn:uuid:7a3e9c20-4b1d-4e6f-8a2c-917768900001",
  "type": "https://trusttasks.org/spec/vtc/events/sessions/create/0.1#response",
  "issuer": "did:example:community",
  "recipient": "did:example:mary",
  "issuedAt": "2026-11-20T09:05:00Z",
  "threadId": "urn:uuid:7a3e9c20-4b1d-4e6f-8a2c-917768000001",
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
          "exact": 0
        }
      },
      "createdAt": "2026-11-20T09:05:00Z",
      "updatedAt": "2026-11-20T09:05:00Z"
    }
  }
}
```

## Security & Privacy

### Data carried

An event, and a session's title, time, track, place summary, access details and seats; the session.

### Correlation

The community maintainer's identifier scope is public: it is addressed by the public DID its members already know it by. Hosts are named by the identifiers they hold their membership under.

### Retention

**Durable**, as the event is kept (VTI-EVT-090).

### Consent/purpose

Publishing an event's programme to those who may see the event (VTI-EVT-302); a session's access details reach only those VTI-EVT-302 names.
