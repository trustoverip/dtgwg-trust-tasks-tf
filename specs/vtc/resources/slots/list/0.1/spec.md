---
slug: vtc/resources/slots/list
version: '0.1'
title: VTC Resources — Slots — List
summary: "A resource's time in a range as anyone who may book it sees it: when it is booked, and the free slots of a length \u2014 never who booked it or for what."
status: draft
targetFrameworkVersion: 0.6.0
category: governance
keywords:
- vtc
- resources
- booking
parties:
- role: booker or resource manager
  requirement: REQUIRED
  member: issuer
  identifierScope: any
- role: community maintainer
  requirement: REQUIRED
  member: recipient
  identifierScope: public
proofRequirement:
  requirement: REQUIRED
  rationale: 'Who may book, manage or read a resource is decided by the proven signer and the tier they prove; an unattributable request gets nothing (VTI-RES-011).'
sideEffects:
  level: none
  rationale: "Reads a resource's time; persists nothing."
exposure:
  discloses: metadata
  ingests: none
  actsAsSubject: false
  rationale: "Booked intervals and free slots only (VTI-RES-051)."
retention:
  class: transient
  rationale: "A read."
errorCodes:
- code: vtc/resources/slots/list:notFound
  meaning: "No resource by this identifier exists, or the caller may neither book nor manage it; also answered while the community offers no resources."
  retryable: false
- code: vtc/resources/slots/list:rangeInvalid
  meaning: "`to` is not after `from`, or more than 62 days after it."
  retryable: false
- code: vtc/resources/slots/list:lengthInvalid
  meaning: "`lengthMinutes` is shorter or longer than the resource takes (VTI-RES-012)."
  retryable: false
- code: vtc/resources/slots/list:notStandalone
  meaning: "The resource is booked for events only, so it offers no standalone slots; `booked` is still answered with `lengthMinutes` absent."
  retryable: false
- code: vtc/resources/slots/list:presentationInvalid
  meaning: "The presentation does not verify, or names no partner the `known` tier admits."
  retryable: false
related:
- vtc/resources/bookings/book
---

## Abstract

The **VTC Resources — Slots — List** Trust Task: a resource's time in a range as anyone who may book it sees it: when it is booked, and the free slots of a length — never who booked it or for what. It implements VTI-RES-010 – 012, 051 of the VTI Community Resources chapter. A resource is a community-owned variant of a booking page (vtc/booking/*), and a booking for an event follows the event (vtc/events/*).

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

The design it implements is recorded in the VTC events design note (Verifiable Trust Infrastructure, `docs/05-design-notes/vtc-events.md`, decision 20), and the requirements in the VTI Community Resources chapter.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** (the community) **MUST**:

1. Place the caller in a tier as vtc/resources/show does.
2. Answer `booked`: the merged intervals in the range, each widened by the resource's buffers, of every `pending` or `confirmed` booking — and nothing else of them (VTI-RES-051).
3. Where `lengthMinutes` is given, answer `slots`: each slot of that length, starting on a multiple of the resource's step, that fits wholly inside the caller's tier's availability (or the resource's), its minimum notice and horizon and the caller's limit, clear of `booked` (VTI-RES-010); refuse `lengthInvalid` and `notStandalone` as the codes state.
4. Never say why a slot is not offered (VTI-BKG-041).

Nothing this task records confers authority (VTI-EVT-002).

## Authorization

**A booker in any tier, or a manager of the resource**, proven by the document's signature ([SPEC §7.2](/SPEC.md#72-consumer-requirements) item 10). A booker's tier is what they prove — membership, a verified presentation, a relationship the community's records hold — never what they assert (VTI-RES-011, VTI-BKG-031).

## Definitions

- `Resource`, `ResourceBooking`, `ResourceBookedInterval`, `ResourceKind`, `ResourceUse` — see [`resource.schema.json`](../../../_shared/0.1/resource.schema.json).
- `BookingAvailability`, `BookingTierRule`, `BookingTier`, `BookingSlot` — see the booking family's [`booking.schema.json`](../../../../booking/_shared/0.2/booking.schema.json).
- `EventId`, `EventInstant`, `EventRef`, `MembershipPresentation` — see the events family's [`event.schema.json`](../../../../events/_shared/0.4/event.schema.json).

## Request

The booker or resource manager (`issuer`) sends the community maintainer (`recipient`) a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### Example

```json
{
  "id": "urn:uuid:3c9e1a52-7b4d-4e6f-9a1b-000000000901",
  "type": "https://trusttasks.org/spec/vtc/resources/slots/list/0.1#request",
  "issuer": "did:example:mary",
  "recipient": "did:example:community",
  "issuedAt": "2026-11-29T10:05:00Z",
  "payload": {
    "resourceId": "res_WorkshopGround0001",
    "from": "2026-12-01T00:00:00Z",
    "to": "2026-12-05T00:00:00Z",
    "lengthMinutes": 120
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:example:mary#key-1",
    "created": "2026-11-29T10:05:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z3ExampleProofValueNotReal"
  }
}
```

## Response

The community maintainer answers with a document whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)), never a `#response` document.

### Example

```json
{
  "id": "urn:uuid:3c9e1a52-7b4d-4e6f-9a1b-000000000902",
  "type": "https://trusttasks.org/spec/vtc/resources/slots/list/0.1#response",
  "issuer": "did:example:community",
  "recipient": "did:example:mary",
  "issuedAt": "2026-11-29T10:05:01Z",
  "threadId": "urn:uuid:3c9e1a52-7b4d-4e6f-9a1b-000000000901",
  "payload": {
    "resourceId": "res_WorkshopGround0001",
    "tier": "members",
    "timeZone": "Europe/London",
    "booked": [
      {
        "start": "2026-12-03T18:30:00Z",
        "end": "2026-12-03T21:00:00Z"
      }
    ],
    "slots": [
      {
        "start": "2026-12-01T17:00:00Z",
        "end": "2026-12-01T19:00:00Z"
      },
      {
        "start": "2026-12-02T17:00:00Z",
        "end": "2026-12-02T19:00:00Z"
      }
    ]
  }
}
```

## Security & Privacy

### Data carried

What the request and response schemas state, and nothing else: resources, free and booked time, and bookings as the caller may read them. Who booked and for what goes only to the resource's managers, the booker and the event's hosts (VTI-RES-050).

### Correlation

The community maintainer's identifier scope is public: it is addressed by the public DID its members, partners and guests already know it by. Members are named by their community-scoped `entryId`; a booker who is not a member by their own identifier, shown only to those who may read the booking. Everyone else sees a resource's time only as free or booked (VTI-RES-051).

### Retention

Resources until retired and their retention ends; bookings until the period the community states for registrants' answers after they end (VTI-RES-061); the audit trail as the community keeps it (VTI-RES-060).

### Consent/purpose

A community sharing what it owns among its members. A booking confers nothing (VTI-EVT-002); nobody learns who booked a resource unless they manage it, booked it, or host the event it is for.
