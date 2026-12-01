---
slug: vtc/events/sessions/update
version: '0.1'
title: "VTC Events — Sessions — Update"
summary: "An event's hosts change a session: its title, time, track, place, access details, seats, room or attachments."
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
  rationale: "Changing an event's programme is a host's act; the request must be attributable after the transport has closed."
issuedAtRequirement:
  requirement: REQUIRED
  rationale: "Consequential, so SPEC §7.3 item 17 sets REQUIRED as the floor: a replay could only be absorbed inside a bounded window."
sideEffects:
  level: mutating
  rationale: "Changes the session; a change to its time, place or access details raises the event's sequence."
exposure:
  discloses: metadata
  ingests: metadata
  actsAsSubject: false
  rationale: "In: the members to change. Out: the session in the hosts' view."
retention:
  class: durable
  rationale: "Kept as the event is kept (VTI-EVT-090)."
errorCodes:
- code: vtc/events/sessions/update:eventsOff
  meaning: "The community has events turned off (VTI-EVT-007)."
  retryable: false
- code: vtc/events/sessions/update:notFound
  meaning: "No session by this identifier exists, or the caller may not see its event (VTI-EVT-023)."
  retryable: false
- code: vtc/events/sessions/update:eventCancelled
  meaning: "The session's event is cancelled."
  retryable: false
- code: vtc/events/sessions/update:sessionCancelled
  meaning: "The session is cancelled; a cancelled session does not change."
  retryable: false
- code: vtc/events/sessions/update:clearConflict
  meaning: "A member is both given and named in `clear`."
  retryable: false
- code: vtc/events/sessions/update:capacityBelowSeats
  meaning: "`capacity` is below the number of seats held, or `clear` removes the capacity of a session where seats are held (VTI-EVT-308)."
  retryable: false
- code: vtc/events/sessions/update:outsideEvent
  meaning: "The session would not lie wholly within the event's span: `startsAfterMinutes` plus `durationMinutes` runs past the event's end (VTI-EVT-301)."
  retryable: false
- code: vtc/events/sessions/update:resourceBookingUnknown
  meaning: "`resourceBookingId` is not a booking of a resource held for this event, or it is not accepted (VTI-EVT-304, VTI-RES-020)."
  retryable: false
- code: vtc/events/sessions/update:roomTaken
  meaning: "Another scheduled session overlapping this one in time is held in the same resource booking (VTI-EVT-304)."
  retryable: false
- code: vtc/events/sessions/update:capacityExceedsRoom
  meaning: "`capacity` is more than the resource's capacity (VTI-EVT-304, VTI-RES-030)."
  retryable: false
- code: vtc/events/sessions/update:attachmentUnknown
  meaning: "`attachmentIds` names an attachment the event does not have (VTI-EVT-304)."
  retryable: false
knownImplementations:
  - https://github.com/OpenVTC/verifiable-trust-infrastructure
related:
- vtc/events/sessions/create
- vtc/events/sessions/remove
- vtc/events/sessions/show
---

## Abstract

The **VTC Events — Sessions — Update** Trust Task changes a session of an event (VTI-EVT-300 – 304). A change to its time, place or access details raises the event's `sequence`, so that registrants' agents revise what they show (VTI-EVT-303).

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

It implements VTI-EVT-300 – 304 and 308 of the VTI Community Events chapter (Sessions); the design is recorded in the VTC events design note (Verifiable Trust Infrastructure, `docs/05-design-notes/vtc-events.md`), phase 9, decisions 22 – 24.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** (the community) **MUST**:

1. Refuse a caller who is not a host of the session's event (VTI-EVT-070) with `permissionDenied`, and refuse a document signed by a member portal's delegated key (VTI-EVT-095); answer `notFound` for a session whose event the caller may not see.
2. Refuse a cancelled event (`eventCancelled`), a cancelled session (`sessionCancelled`) and a member both given and cleared (`clearConflict`).
3. Check the session as changed as `vtc/events/sessions/create` checks a new one (`outsideEvent`, `resourceBookingUnknown`, `roomTaken`, `capacityExceedsRoom`, `attachmentUnknown`), and refuse a capacity below the seats held (`capacityBelowSeats`).
4. Where the event is published and the change moves the session, changes its place summary or its access details, raise the event's `sequence` (VTI-EVT-006, 303); a seat stays held across a change of time (VTI-EVT-309).
5. Answer the session in the hosts' view with `changed`, and audit the change by reference (VTI-EVT-311).

Nothing this task records confers authority (VTI-EVT-002).

## Authorization

**A host of the session's event** (VTI-EVT-070). Never from a portal-held key (VTI-EVT-095).

## Definitions

`EventSession` and its parts — see [`event-session.schema.json`](../../_shared/0.1/event-session.schema.json). `PlaceSummary`, `AccessDetails` — see [`event.schema.json`](../../../_shared/0.5/event.schema.json).

## Request

The event host (`issuer`) sends the community maintainer (`recipient`) a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### Example — move the keynote fifteen minutes later

```json
{
  "id": "urn:uuid:7a3e9c20-4b1d-4e6f-8a2c-866315000001",
  "type": "https://trusttasks.org/spec/vtc/events/sessions/update/0.1#request",
  "issuer": "did:example:mary",
  "recipient": "did:example:community",
  "issuedAt": "2026-11-25T10:00:00Z",
  "payload": {
    "sessionId": "ses_KeynoteOpeningTalk01",
    "startsAfterMinutes": 45
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:example:mary#key-1",
    "created": "2026-11-25T10:00:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z3ExampleProofValueNotReal"
  }
}
```

## Response

The community maintainer answers with a document of type `https://trusttasks.org/spec/vtc/events/sessions/update/0.1#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)), never a `#response` document.

### Example — answered

```json
{
  "id": "urn:uuid:7a3e9c20-4b1d-4e6f-8a2c-866315900001",
  "type": "https://trusttasks.org/spec/vtc/events/sessions/update/0.1#response",
  "issuer": "did:example:community",
  "recipient": "did:example:mary",
  "issuedAt": "2026-11-25T10:00:00Z",
  "threadId": "urn:uuid:7a3e9c20-4b1d-4e6f-8a2c-866315000001",
  "payload": {
    "session": {
      "sessionId": "ses_KeynoteOpeningTalk01",
      "eventId": "evt_SummitDecember2026Day1",
      "title": "Opening keynote: keeping our own calendars",
      "track": "Main stage",
      "startsAfterMinutes": 45,
      "durationMinutes": 45,
      "startsAt": "2026-12-12T09:45:00Z",
      "endsAt": "2026-12-12T10:30:00Z",
      "placeSummary": "Main hall",
      "resourceBookingId": "rbk_MainHallSummitBooking1",
      "status": "scheduled",
      "speakers": [
        {
          "speakerId": "spk_AdaKeynoteSpeaker01",
          "sessionId": "ses_KeynoteOpeningTalk01",
          "eventId": "evt_SummitDecember2026Day1",
          "identifier": "did:example:ada-persona",
          "state": "accepted",
          "displayName": "Ada",
          "invitedAt": "2026-11-20T10:00:00Z",
          "acceptedAt": "2026-11-21T08:00:00Z"
        }
      ],
      "createdAt": "2026-11-20T09:00:00Z",
      "updatedAt": "2026-11-25T10:00:00Z"
    },
    "changed": true
  }
}
```

## Security & Privacy

### Data carried

A session and the members to change; the session.

### Correlation

The community maintainer's identifier scope is public: it is addressed by the public DID its members already know it by. Hosts are named by the identifiers they hold their membership under.

### Retention

**Durable**, as the event is kept (VTI-EVT-090).

### Consent/purpose

Keeping an event's programme accurate for those who may see it.
