---
slug: vtc/events/sessions/show
version: '0.1'
title: "VTC Events — Sessions — Show"
summary: "A reader reads one session: its time, track, accepted speakers, seats and — where released to them — its access details."
status: draft
targetFrameworkVersion: 0.6.0
category: governance
keywords:
- vtc
- events
- sessions
parties:
- role: "reader"
  requirement: REQUIRED
  member: issuer
  identifierScope: any
- role: "community maintainer"
  requirement: REQUIRED
  member: recipient
  identifierScope: public
proofRequirement:
  requirement: REQUIRED
  rationale: "What the reader sees depends on who asks: the hosts' view, a seat holder's, a speaker's, or the audience's."
issuedAtRequirement:
  requirement: REQUIRED
  rationale: "A read whose answer depends on who asks and when; a bounded window keeps a captured request from being replayed later."
sideEffects:
  level: none
  rationale: "Reads a session; changes nothing."
exposure:
  discloses: metadata
  ingests: none
  actsAsSubject: false
  rationale: "In: a session. Out: the session as the reader may see it."
retention:
  class: transient
  rationale: "Nothing is stored."
errorCodes:
- code: vtc/events/sessions/show:eventsOff
  meaning: "The community has events turned off (VTI-EVT-007)."
  retryable: false
- code: vtc/events/sessions/show:notFound
  meaning: "No session by this identifier exists, or the caller may not see its event (VTI-EVT-023)."
  retryable: false
knownImplementations:
  - https://github.com/OpenVTC/verifiable-trust-infrastructure
related:
- vtc/events/sessions/list
- vtc/events/sessions/seats/reserve
- vtc/events/speakers/accept
---

## Abstract

The **VTC Events — Sessions — Show** Trust Task answers one session to anyone who may see its event (VTI-EVT-302): its time, track, accepted speakers and seats as the reader may see them, and its access details where they are released to the reader — a registrant who is going (and, for a session with seats, holds one), or the session's accepted speaker. A party asked to speak at it sees the request (VTI-EVT-305).

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

It implements VTI-EVT-302, 305 and 310 of the VTI Community Events chapter (Sessions); the design is recorded in the VTC events design note (Verifiable Trust Infrastructure, `docs/05-design-notes/vtc-events.md`), phase 9, decisions 22 – 24.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** (the community) **MUST**:

1. Answer `notFound` for a session whose event the caller may not see (VTI-EVT-023); a draft's sessions to its hosts alone, and to a party asked to speak at one.
2. Show the session as `vtc/events/sessions/list` shows it, with `seats.mine` to a registrant asking for their own, and `access` only as VTI-EVT-302 releases it.
3. Show a party asked to speak at the session their own request, invited or accepted, and nothing of any other party's (VTI-EVT-305).

Nothing this task records confers authority (VTI-EVT-002).

## Authorization

**Anyone who may see the event** (VTI-EVT-020, 023), and a party asked to speak at the session.

## Definitions

`EventSessionId`, `EventSession` — see [`event-session.schema.json`](../../_shared/0.1/event-session.schema.json).

## Request

The reader (`issuer`) sends the community maintainer (`recipient`) a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### Example

```json
{
  "id": "urn:uuid:7a3e9c20-4b1d-4e6f-8a2c-719206000001",
  "type": "https://trusttasks.org/spec/vtc/events/sessions/show/0.1#request",
  "issuer": "did:example:carol",
  "recipient": "did:example:community",
  "issuedAt": "2026-12-11T18:00:00Z",
  "payload": {
    "sessionId": "ses_RustWorkshopRoomB001"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:example:carol#key-1",
    "created": "2026-12-11T18:00:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z3ExampleProofValueNotReal"
  }
}
```

## Response

The community maintainer answers with a document of type `https://trusttasks.org/spec/vtc/events/sessions/show/0.1#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)), never a `#response` document.

### Example — answered

```json
{
  "id": "urn:uuid:7a3e9c20-4b1d-4e6f-8a2c-719206900001",
  "type": "https://trusttasks.org/spec/vtc/events/sessions/show/0.1#response",
  "issuer": "did:example:community",
  "recipient": "did:example:carol",
  "issuedAt": "2026-12-11T18:00:00Z",
  "threadId": "urn:uuid:7a3e9c20-4b1d-4e6f-8a2c-719206000001",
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
          "exact": 14
        },
        "mine": true
      },
      "createdAt": "2026-11-20T09:05:00Z",
      "updatedAt": "2026-11-20T09:05:00Z",
      "access": {
        "places": [
          {
            "name": "Room B, first floor",
            "description": "Up the stairs on the left."
          }
        ],
        "notes": "Bring a laptop."
      }
    }
  }
}
```

## Security & Privacy

### Data carried

A session; the session as the reader may see it, with its access details to those VTI-EVT-302 names.

### Correlation

The community maintainer's identifier scope is public: it is addressed by the public DID its members already know it by. Hosts are named by the identifiers they hold their membership under.

### Retention

**Transient**: nothing is stored.

### Consent/purpose

Telling a seat holder where to go, and nobody else more than the programme.
