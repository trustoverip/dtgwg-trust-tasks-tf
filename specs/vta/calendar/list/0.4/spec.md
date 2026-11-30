---
slug: vta/calendar/list
version: "0.4"
title: "VTA Calendar — List"
summary: "A client reads the principal's calendar across the trust contexts it has standing in: the events the principal registered for, as their communities or hosts answered them, the events the principal hosts, and the events it has only been told of, as their notifications state them."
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
    A read that changes nothing, normally carried by an authenticated transport between a client
    and its own VTA.
sideEffects:
  level: none
  rationale: "Reads the principal's calendar; persists nothing."
exposure:
  discloses: metadata
  ingests: none
  actsAsSubject: false
  rationale: >-
    Out: the principal's events in the contexts the caller may act in — titles, times and place summaries of `mine` entries, communities or hosts and periods of `notified` ones. In: filters.
retention:
  class: exchange
  rationale: >-
    The VTA remains the record; the page is the client's working copy for the view it renders.
errorCodes:
  - code: vta/calendar/list:rangeInvalid
    meaning: "`to` is not after `from`, or more than 400 days after it."
    retryable: false
knownImplementations:
  - https://github.com/OpenVTC/verifiable-trust-infrastructure
related:
  - vtc/events/meeting/actions/list
  - vta/events/list
  - vta/events/invitee/mine/list
  - vta/calendar/sync
  - vta/calendar/settings/show
  - vta/calendar/settings/update
  - vta/calendar/alerts/set
---

## Abstract

The **VTA Calendar — List** Trust Task: a client reads the principal's calendar across the trust contexts it has standing in: the events the principal registered for, as their communities or hosts answered them, the events the principal hosts, and the events it has only been told of, as their notifications state them. It is part of the member's calendar a VTA keeps for its principal across the communities it belongs to ([The Member's Calendar](https://trustoverip.github.io/dtgwg-vti-spec/), VTI-CAL-*).

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

The design it implements is recorded in the VTC events design note (Verifiable Trust Infrastructure, `docs/05-design-notes/vtc-events.md`, phase 3; events hosted by a person, phase 8; the personal agenda, phase 9).

### Changes from 0.3

0.4 shows the sessions on the principal's personal agenda (VTI-CAL-080 – 084): an entry may be a session of an event the principal is going to (`session`), held only at the VTA, at the session's own time. Calendar entries of 0.3 could carry none, so a 0.3 answer leaves them out.

### Changes from 0.2 to 0.3

0.3 shows the principal's action items (VTI-CAL-024): an entry may be an action item a meeting gave the principal (`actionItem`), read from its community as the member with vtc/events/meeting/actions/list and shown at its due date. Calendar entries of 0.2 could carry none, so a 0.2 answer leaves them out.

### Changes from 0.1 to 0.2

0.2 lets an entry be held by a person as well as a community: `community` is no longer required, and an entry names exactly one of `community` and `host`. An entry the principal hosts (`hosting`) is `mine` and carries the event as the VTA holds it (VTI-CAL-025); an event the principal was invited to by a person is read from its host as VTI-PEV-030 states and named by `host`. Calendar entries of 0.1 could carry neither, so a 0.1 answer leaves them out.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** (the VTA) **MUST**:

1. Validate the document per [SPEC §7.2](/SPEC.md#72-consumer-requirements).
2. Refuse with `permissionDenied` a caller without standing under [Authorization](#authorization), and answer nothing about any context the caller lacks standing in (VTI-CAL-001).
3. Answer only the contexts the caller has standing in, and of those only the ones `contextIds` names where given; never indicate that other contexts hold anything (VTI-CAL-002).
4. Return `mine` entries as their holders last answered them (VTI-CAL-013), and each event the principal hosts as the VTA holds it, as `mine` with `hosting` and with `host` its host, once it is published and until it is deleted (VTI-CAL-025) and `notified` entries only as their held `event` notification states them — community, event identifier, addressee and period, never a title (VTI-CAL-020, VTI-NTF-067).
5. Name each entry's holder by exactly one of `community` and `host`; never give access details in an entry, for any holder (VTI-PEV-024, VTI-EVT-061).
6. Mark a withdrawn notification `withdrawn` and leave a `mine` entry whose event was cancelled with its `cancelled` status (VTI-CAL-022).
7. Set `reminders` and `reminderSource` as VTI-CAL-040 – 041 compute them, and `overlaps` only among entries in the same answer (VTI-CAL-023).
8. **MUST NOT** read an event from its community or host, open a notified event, or send anything to any community or host because a client listed the calendar (VTI-CAL-021).
9. Return each action item the VTA last read for the principal (VTI-CAL-024) that has a due date within the range, as a `mine` entry of the context it was read in, held by its community, with `actionItem`, `eventId` the meeting it came from, `identifier` the membership identifier it was read as and `period` its due instant, whatever its status; never an item read under any other identifier, and never one of another member's (VTI-CAL-024, VTI-CAL-002). Remind of none (`reminderSource` `none`), and leave it out of `overlaps`.
10. Return each session on the principal's personal agenda (VTI-CAL-082) whose period falls in the range, as a `mine` entry of its context, held by its community, with `session`, `eventId` and `event` its event as last read, `identifier` the identifier the event was read as and `period` the session's; mark it `cancelled` where VTI-CAL-084 says, and remind of it as its event is reminded, before the session's start (VTI-CAL-082). Never send the agenda to any community.
11. Page with `cursor` and `limit`, refusing with `malformedRequest` a `cursor` it did not issue for the same caller and filters.

**Retry class** (VTI-OPS-060): the first — no durable effect.

## Authorization

**Standing in the trust context**: an access control entry whose act scope covers the context the request names — or, where it names none, each context the VTA answers for ([VTI-ACL](https://trustoverip.github.io/dtgwg-vti-spec/)). The calendar is the principal's, held per context (VTI-CAL-001), so a party without that standing learns nothing of it.

## Definitions

- `VtaCalendarEntry`, `VtaCalendarSettings`, `VtaCalendarFeed`, `VtaCalendarReceipt` and the other shapes — see [`calendar.schema.json`](../../_shared/0.4/calendar.schema.json).
- `EventId`, `EventRef`, `RegistrationStatus` — see the vtc/events family's shared definitions.

## Request

The client sends its VTA a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

```json
{
  "id": "urn:uuid:3b9d6c1e-2f4a-4b8c-9d0e-0000000c0001",
  "type": "https://trusttasks.org/spec/vta/calendar/list/0.4",
  "issuer": "did:key:z6MkWalletClient",
  "recipient": "did:web:vta.example",
  "issuedAt": "2026-11-27T09:00:00Z",
  "payload": {
    "from": "2026-11-30T00:00:00Z",
    "to": "2026-12-07T00:00:00Z"
  }
}
```

## Response

The VTA answers with a document of type `https://trusttasks.org/spec/vta/calendar/list/0.4#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)), never a `#response` document.

```json
{
  "id": "urn:uuid:3b9d6c1e-2f4a-4b8c-9d0e-0000000c0002",
  "type": "https://trusttasks.org/spec/vta/calendar/list/0.4#response",
  "issuer": "did:web:vta.example",
  "recipient": "did:key:z6MkWalletClient",
  "issuedAt": "2026-11-27T09:00:01Z",
  "threadId": "urn:uuid:3b9d6c1e-2f4a-4b8c-9d0e-0000000c0001",
  "payload": {
    "items": [
      {
        "contextId": "personal",
        "community": "did:webvh:QmRiverside:riverside-makers.example",
        "eventId": "evt_Kq7N2qLm4Rt8Vx1ZsP0a",
        "tier": "mine",
        "period": {
          "startsAt": "2026-11-30T18:30:00Z",
          "endsAt": "2026-11-30T20:00:00Z"
        },
        "identifier": "did:webvh:QmMember:riverside-makers.example:members:ada",
        "event": {
          "eventId": "evt_Kq7N2qLm4Rt8Vx1ZsP0a",
          "title": "Intro to Soldering",
          "when": {
            "start": "2026-11-30T18:30:00",
            "timeZone": "Europe/London",
            "duration": "PT1H30M"
          },
          "status": "published",
          "sequence": 2
        },
        "placeSummary": "The Makerspace",
        "registrationStatus": "going",
        "reminders": [
          1440,
          60
        ],
        "reminderSource": "event",
        "readAt": "2026-11-27T09:00:00Z"
      },
      {
        "contextId": "personal",
        "community": "did:web:openledger.example",
        "eventId": "evt_Op3nL3dg3rGu1ld0001",
        "tier": "notified",
        "period": {
          "startsAt": "2026-12-02T19:00:00Z",
          "endsAt": "2026-12-02T21:00:00Z"
        },
        "identifier": "did:key:z6MkLedgerMember",
        "notificationRecordId": "hn-4Tq8Zr2Lw9Ks6Pm1",
        "reminders": [],
        "reminderSource": "none"
      },
      {
        "contextId": "personal",
        "host": "did:webvh:QmAda:ada.example",
        "hosting": true,
        "eventId": "evt_D1nn3rFr1day000001",
        "tier": "mine",
        "period": {
          "startsAt": "2026-12-04T19:00:00Z",
          "endsAt": "2026-12-04T22:00:00Z"
        },
        "identifier": "did:webvh:QmAda:ada.example",
        "event": {
          "eventId": "evt_D1nn3rFr1day000001",
          "title": "Friday dinner",
          "when": {
            "start": "2026-12-04T19:00:00",
            "timeZone": "Europe/London",
            "duration": "PT3H"
          },
          "status": "published",
          "sequence": 1
        },
        "reminders": [
          120
        ],
        "reminderSource": "alert"
      },
      {
        "contextId": "personal",
        "community": "did:webvh:QmRiverside:riverside-makers.example",
        "eventId": "evt_B0ardM33t1ngN0v0001",
        "tier": "mine",
        "period": {
          "startsAt": "2026-12-05T17:00:00Z",
          "endsAt": "2026-12-05T17:00:00Z"
        },
        "identifier": "did:webvh:QmMember:riverside-makers.example:members:ada",
        "actionItem": {
          "actionId": "act_Dr4ftTh3Budg3tN0t3s",
          "title": "Draft the workshop budget",
          "dueAt": "2026-12-05T17:00:00Z",
          "status": "open"
        },
        "reminders": [],
        "reminderSource": "none",
        "readAt": "2026-11-27T09:00:00Z"
      }
    ]
  }
}
```

## Security & Privacy

### Data carried

Out: the principal's events in the contexts the caller may act in — titles, times and place summaries of `mine` entries, communities and periods of `notified` ones. In: filters.

### Correlation

The calendar joins the principal's communities in one view, which is its purpose; it is answered only to a party with standing in each context it covers and never across contexts (VTI-CAL-001, VTI-CAL-002), so a principal who keeps memberships in separate contexts keeps them apart here too. The VTA reads a community only as the membership identifier held there (VTI-CAL-011), so the calendar adds no link between the principal's identifiers that a community could see. An event the principal hosts is held in the host's own context (VTI-PEV-001) and shown only there, and one a person invited the principal to is read only as the identifier the invitation names (VTI-PEV-030), so a host learns nothing from the calendar either.

### Retention

The VTA remains the record; the page is the client's working copy for the view it renders.

### Consent/purpose

The principal's own calendar, kept by their own agent. The VTA reads a community only where the principal chose to sync that context (VTI-CAL-010), never opens a notified event by itself (VTI-CAL-021), and fires reminders itself so no community learns who wanted one (VTI-CAL-040 – 043).
