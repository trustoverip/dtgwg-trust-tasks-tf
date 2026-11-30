---
slug: vtc/events/sessions/remove
version: '0.1'
title: "VTC Events — Sessions — Remove"
summary: "An event's hosts remove a session: deleted from a draft, cancelled on a published event with its seats released."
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
  rationale: "Removing part of an event's programme is a host's act; the request must be attributable after the transport has closed."
issuedAtRequirement:
  requirement: REQUIRED
  rationale: "Consequential, so SPEC §7.3 item 17 sets REQUIRED as the floor: a replay could only be absorbed inside a bounded window."
sideEffects:
  level: destructive
  rationale: "Deletes the session from a draft, or cancels it on a published event, releasing its seats and ending its speakers' requests."
exposure:
  discloses: metadata
  ingests: metadata
  actsAsSubject: false
  rationale: "In: a session. Out: whether it was deleted or cancelled."
retention:
  class: durable
  rationale: "A cancelled session is kept as the event is kept (VTI-EVT-090)."
errorCodes:
- code: vtc/events/sessions/remove:eventsOff
  meaning: "The community has events turned off (VTI-EVT-007)."
  retryable: false
- code: vtc/events/sessions/remove:notFound
  meaning: "No session by this identifier exists, or the caller may not see its event (VTI-EVT-023)."
  retryable: false
- code: vtc/events/sessions/remove:sessionCancelled
  meaning: "The session is already cancelled."
  retryable: false
knownImplementations:
  - https://github.com/OpenVTC/verifiable-trust-infrastructure
related:
- vtc/events/sessions/create
- vtc/events/sessions/update
- vtc/events/speakers/remove
---

## Abstract

The **VTC Events — Sessions — Remove** Trust Task removes a session from an event (VTI-EVT-303): from a draft it is deleted; on a published event it is cancelled — kept and shown as cancelled to those who held a seat, its seats released, its speakers' requests ended — and the event's `sequence` raised.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

It implements VTI-EVT-303 and 306 of the VTI Community Events chapter (Sessions); the design is recorded in the VTC events design note (Verifiable Trust Infrastructure, `docs/05-design-notes/vtc-events.md`), phase 9, decisions 22 – 24.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** (the community) **MUST**:

1. Refuse a caller who is not a host of the session's event (VTI-EVT-070) with `permissionDenied`, and refuse a document signed by a member portal's delegated key (VTI-EVT-095); answer `notFound` for a session whose event the caller may not see; refuse one already cancelled (`sessionCancelled`).
2. On a draft event, delete the session and every record of it.
3. On a published event, mark the session `cancelled`, release every seat held for it, end every request that a party speak at it and withdraw each `eventSpeaker` notification not yet answered (VTI-NTF-077), and raise the event's `sequence` (VTI-EVT-006, 303).
4. Audit the removal by reference (VTI-EVT-311).

Nothing this task records confers authority (VTI-EVT-002).

## Authorization

**A host of the session's event** (VTI-EVT-070). Never from a portal-held key (VTI-EVT-095).

## Definitions

`EventSessionId`, `EventSession` — see [`event-session.schema.json`](../../_shared/0.1/event-session.schema.json).

## Request

The event host (`issuer`) sends the community maintainer (`recipient`) a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### Example

```json
{
  "id": "urn:uuid:7a3e9c20-4b1d-4e6f-8a2c-404803000001",
  "type": "https://trusttasks.org/spec/vtc/events/sessions/remove/0.1#request",
  "issuer": "did:example:mary",
  "recipient": "did:example:community",
  "issuedAt": "2026-12-01T09:00:00Z",
  "payload": {
    "sessionId": "ses_RustWorkshopRoomB001"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:example:mary#key-1",
    "created": "2026-12-01T09:00:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z3ExampleProofValueNotReal"
  }
}
```

## Response

The community maintainer answers with a document of type `https://trusttasks.org/spec/vtc/events/sessions/remove/0.1#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)), never a `#response` document.

### Example — answered

```json
{
  "id": "urn:uuid:7a3e9c20-4b1d-4e6f-8a2c-404803900001",
  "type": "https://trusttasks.org/spec/vtc/events/sessions/remove/0.1#response",
  "issuer": "did:example:community",
  "recipient": "did:example:mary",
  "issuedAt": "2026-12-01T09:00:00Z",
  "threadId": "urn:uuid:7a3e9c20-4b1d-4e6f-8a2c-404803000001",
  "payload": {
    "deleted": false,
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
      "status": "cancelled",
      "speakers": [],
      "seats": {
        "capacity": 20,
        "taken": {
          "exact": 0
        }
      },
      "createdAt": "2026-11-20T09:05:00Z",
      "updatedAt": "2026-12-01T09:00:00Z"
    }
  }
}
```

## Security & Privacy

### Data carried

A session; whether it was deleted or cancelled.

### Correlation

The community maintainer's identifier scope is public: it is addressed by the public DID its members already know it by. Hosts are named by the identifiers they hold their membership under.

### Retention

A cancelled session is **durable**, as the event is kept; a deleted one is gone.

### Consent/purpose

Telling those who held a seat that the session will not happen, rather than letting it vanish.
