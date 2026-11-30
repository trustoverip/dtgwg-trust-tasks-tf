---
slug: vtc/events/sessions/list
version: '0.1'
title: "VTC Events — Sessions — List"
summary: "A reader lists an event's programme: its sessions, in start order, with their accepted speakers and seats as the reader may see them."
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
  rationale: "What the reader sees depends on who asks: the hosts' view, a seat holder's, or the audience's."
issuedAtRequirement:
  requirement: REQUIRED
  rationale: "A read whose answer depends on who asks and when; a bounded window keeps a captured request from being replayed later."
sideEffects:
  level: none
  rationale: "Reads the programme; changes nothing."
exposure:
  discloses: metadata
  ingests: none
  actsAsSubject: false
  rationale: "In: an event. Out: its sessions as the reader may see them; access details only where released to the reader."
retention:
  class: transient
  rationale: "Nothing is stored."
errorCodes:
- code: vtc/events/sessions/list:eventsOff
  meaning: "The community has events turned off (VTI-EVT-007)."
  retryable: false
- code: vtc/events/sessions/list:notFound
  meaning: "No event by this identifier exists, or the caller may not see it (VTI-EVT-023)."
  retryable: false
knownImplementations:
  - https://github.com/OpenVTC/verifiable-trust-infrastructure
related:
- vtc/events/sessions/show
- vtc/events/show
- vta/calendar/agenda/add
---

## Abstract

The **VTC Events — Sessions — List** Trust Task answers an event's programme to anyone who may see the event (VTI-EVT-302): its sessions in start order, each with its accepted speakers, its seats as the reader may see them, and its access details only where they are released to the reader. A draft's sessions are answered to its hosts alone.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

It implements VTI-EVT-302, 305 and 310 of the VTI Community Events chapter (Sessions); the design is recorded in the VTC events design note (Verifiable Trust Infrastructure, `docs/05-design-notes/vtc-events.md`), phase 9, decisions 22 – 24.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** (the community) **MUST**:

1. Answer `notFound` for an event the caller may not see (VTI-EVT-023), and for a draft to anyone but its hosts.
2. Answer the sessions earliest first, then by track and identifier, at most `limit` (default 50) with a cursor; `track` narrows them.
3. Show a session's accepted speakers to every reader and its invited ones only to the event's hosts (VTI-EVT-305); show seats as VTI-EVT-310 states; include `access` only where VTI-EVT-302 releases it to the reader; never show `resourceBookingId` to anyone but the hosts.
4. Record nothing of who read the programme (VTI-EVT-312).

Nothing this task records confers authority (VTI-EVT-002).

## Authorization

**Anyone who may see the event** (VTI-EVT-020, 023); a draft's hosts alone for a draft.

## Definitions

`EventSession` — see [`event-session.schema.json`](../../_shared/0.1/event-session.schema.json). `EventId` — see [`event.schema.json`](../../../_shared/0.5/event.schema.json).

## Request

The reader (`issuer`) sends the community maintainer (`recipient`) a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### Example

```json
{
  "id": "urn:uuid:7a3e9c20-4b1d-4e6f-8a2c-690815000001",
  "type": "https://trusttasks.org/spec/vtc/events/sessions/list/0.1#request",
  "issuer": "did:example:carol",
  "recipient": "did:example:community",
  "issuedAt": "2026-12-05T18:00:00Z",
  "payload": {
    "eventId": "evt_SummitDecember2026Day1"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:example:carol#key-1",
    "created": "2026-12-05T18:00:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z3ExampleProofValueNotReal"
  }
}
```

## Response

The community maintainer answers with a document of type `https://trusttasks.org/spec/vtc/events/sessions/list/0.1#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)), never a `#response` document.

### Example — answered

```json
{
  "id": "urn:uuid:7a3e9c20-4b1d-4e6f-8a2c-690815900001",
  "type": "https://trusttasks.org/spec/vtc/events/sessions/list/0.1#response",
  "issuer": "did:example:community",
  "recipient": "did:example:carol",
  "issuedAt": "2026-12-05T18:00:00Z",
  "threadId": "urn:uuid:7a3e9c20-4b1d-4e6f-8a2c-690815000001",
  "payload": {
    "items": [
      {
        "sessionId": "ses_KeynoteOpeningTalk01",
        "eventId": "evt_SummitDecember2026Day1",
        "title": "Opening keynote: keeping our own calendars",
        "track": "Main stage",
        "startsAfterMinutes": 30,
        "durationMinutes": 45,
        "startsAt": "2026-12-12T09:30:00Z",
        "endsAt": "2026-12-12T10:15:00Z",
        "placeSummary": "Main hall",
        "status": "scheduled",
        "speakers": [
          {
            "speakerId": "spk_AdaKeynoteSpeaker01",
            "sessionId": "ses_KeynoteOpeningTalk01",
            "identifier": "did:example:ada-persona",
            "state": "accepted",
            "displayName": "Ada",
            "acceptedAt": "2026-11-21T08:00:00Z"
          }
        ],
        "createdAt": "2026-11-20T09:00:00Z",
        "updatedAt": "2026-11-21T08:00:00Z"
      },
      {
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
          "mine": true
        },
        "createdAt": "2026-11-20T09:05:00Z",
        "updatedAt": "2026-11-20T09:05:00Z"
      }
    ]
  }
}
```

## Security & Privacy

### Data carried

An event; its programme as the reader may see it.

### Correlation

The community maintainer's identifier scope is public: it is addressed by the public DID its members already know it by. Hosts are named by the identifiers they hold their membership under.

### Retention

**Transient**: nothing is stored.

### Consent/purpose

Showing a programme to those who may see the event, without learning which sessions any reader means to attend (VTI-EVT-312).
