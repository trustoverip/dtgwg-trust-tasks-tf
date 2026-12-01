---
slug: vta/calendar/agenda/add
version: '0.1'
title: "VTA Calendar — Agenda — Add"
summary: "A client puts a session of an event the principal is going to on their personal agenda, held only at the VTA, and asks for a seat where the session has seats."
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
  rationale: "A change to the principal's own calendar, normally carried by an authenticated transport between a client and its own VTA; a seat request it leads to is signed by the VTA as the principal's identifier."
issuedAtRequirement:
  requirement: REQUIRED
  rationale: "The task changes a record, and may reserve a seat, so the VTA must be able to place the request in a bounded window to absorb a repeat (SPEC §7.2 item 11)."
sideEffects:
  level: mutating
  rationale: "Adds the session to the personal agenda; where asked, reserves a seat at the community as the principal's identifier."
subjectPath: /contextId
exposure:
  discloses: metadata
  ingests: metadata
  actsAsSubject: false
  rationale: "In: an event and a session. Out: the agenda item. To the community: nothing, unless a seat is asked for — then a seat request, and nothing else of the agenda (VTI-CAL-080)."
retention:
  class: durable
  rationale: "Kept until removed, or until the session's event has ended and the calendar's retention removes it."
errorCodes:
- code: vta/calendar/agenda/add:contextUnknown
  meaning: "`contextId` is not a context the VTA holds, or the caller has no standing in it."
  retryable: false
- code: vta/calendar/agenda/add:syncOff
  meaning: "The context's `sync` is off, so the VTA reads no events for it (VTI-CAL-010)."
  retryable: false
- code: vta/calendar/agenda/add:notFound
  meaning: "The community answered no such session, or the principal may not see its event."
  retryable: false
- code: vta/calendar/agenda/add:notGoing
  meaning: "The principal holds no registration for the event that is `going` (VTI-CAL-081)."
  retryable: false
- code: vta/calendar/agenda/add:noSeats
  meaning: "`reserveSeat` is true and the session has no capacity: nothing to reserve, and nothing was added."
  retryable: false
- code: vta/calendar/agenda/add:communityUnreachable
  meaning: "The community did not answer in time; nothing was changed at the VTA. Retry."
  retryable: true
- code: vta/calendar/agenda/add:communityRefused
  meaning: "The community refused the seat request; details carry its error code unchanged (VTI-CAL-083). Nothing was changed at the VTA."
  retryable: false
knownImplementations:
  - https://github.com/OpenVTC/verifiable-trust-infrastructure
related:
- vta/calendar/agenda/remove
- vta/calendar/agenda/list
- vtc/events/sessions/seats/reserve
- vta/pcs/member/attest
---

## Abstract

The **VTA Calendar — Agenda — Add** Trust Task puts a session on the principal's personal agenda (VTI-CAL-080 – 083): the VTA reads the session from its community as the identifier it reads the event as (VTI-CAL-011), keeps it, and shows it in the calendar as a `mine` entry for the session's time (vta/calendar/list 0.4). The agenda is the principal's alone; the community never learns it. Where the session has seats and the principal asks for one, the VTA reserves it as the identifier the principal registered by — or, on an `anonymous` event, makes the signed request and returns it for the client to send (VTI-EVT-214).

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

It implements VTI-CAL-080 – 083 of the VTI Member's Calendar chapter (The personal agenda); the design is recorded in the VTC events design note (Verifiable Trust Infrastructure, `docs/05-design-notes/vtc-events.md`), phase 9, decisions 22 – 23.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** (the VTA) **MUST**:

1. Refuse a caller without standing in `contextId` with `permissionDenied`, a context the VTA does not hold (`contextUnknown`) and one whose `sync` is off (`syncOff`).
2. Read the session from the community with vtc/events/sessions/show as the identifier the VTA reads the event as (VTI-CAL-011); answer `notFound` where the community does, and `notGoing` where the principal's registration for the event is not `going` (VTI-CAL-081).
3. Where `reserveSeat` is true: refuse a session without capacity (`noSeats`); otherwise reserve with vtc/events/sessions/seats/reserve, signed as the identifier the registration was made by — the membership identifier or a persona's — and on a community's refusal add nothing and answer `communityRefused` with its code (VTI-CAL-083). On an `anonymous` event, make the request with the attestation operation `seatReserve` (vta/pcs/member/attest) and return it as `document` for the client to send; the seat is then `requested`.
4. Keep the item at the VTA alone, never send the agenda — or any session not asked for a seat — to the community or anyone else (VTI-CAL-080), and show it in the calendar (VTI-CAL-082). A repeat answers the item unchanged.
5. Audit a seat it reserves by the session's reference, and nothing of the agenda itself (VTI-CAL-084).

## Authorization

**A party with authority in the context.**

## Definitions

`VtaCalendarAgendaItem` and its parts — see [`calendar.schema.json`](../../../_shared/0.4/calendar.schema.json). `EventSessionId` — see the events family's [`event-session.schema.json`](../../../../../vtc/events/sessions/_shared/0.1/event-session.schema.json).

## Request

The Client acting for the principal (`issuer`) sends the VTA (`recipient`) a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### Example — add the workshop and reserve a seat

```json
{
  "id": "urn:uuid:7a3e9c20-4b1d-4e6f-8a2c-110341000001",
  "type": "https://trusttasks.org/spec/vta/calendar/agenda/add/0.1#request",
  "issuer": "did:example:carol-client",
  "recipient": "did:example:vta",
  "issuedAt": "2026-12-05T18:05:00Z",
  "payload": {
    "contextId": "ctx-riverside",
    "community": "did:example:community",
    "eventId": "evt_SummitDecember2026Day1",
    "sessionId": "ses_RustWorkshopRoomB001",
    "reserveSeat": true
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:example:carol-client#key-1",
    "created": "2026-12-05T18:05:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z3ExampleProofValueNotReal"
  }
}
```

## Response

The VTA answers with a document of type `https://trusttasks.org/spec/vta/calendar/agenda/add/0.1#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)), never a `#response` document.

### Example — answered

```json
{
  "id": "urn:uuid:7a3e9c20-4b1d-4e6f-8a2c-110341900001",
  "type": "https://trusttasks.org/spec/vta/calendar/agenda/add/0.1#response",
  "issuer": "did:example:vta",
  "recipient": "did:example:carol-client",
  "issuedAt": "2026-12-05T18:05:00Z",
  "threadId": "urn:uuid:7a3e9c20-4b1d-4e6f-8a2c-110341000001",
  "payload": {
    "item": {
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
  }
}
```

## Security & Privacy

### Data carried

An event and a session; the agenda item, and on an `anonymous` event a signed seat request.

### Correlation

The agenda stays at the VTA. A seat is reserved as the identifier the registration was made by, so it links nothing the registration does not already link; on an `anonymous` event the request carries only an attestation and a key made for it alone (VTI-EVT-214).

### Retention

**Durable** at the VTA until removed or past.

### Consent/purpose

Planning the principal's day without telling the community which talks they chose (VTI-CAL-080); a seat only where the principal asks for one.
