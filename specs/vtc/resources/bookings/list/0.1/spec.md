---
slug: vtc/resources/bookings/list
version: '0.1'
title: VTC Resources — Bookings — List
summary: "The bookings the caller may read: every booking of a resource they manage, the bookings for an event they host, or their own."
status: draft
targetFrameworkVersion: 0.6.0
category: governance
keywords:
- vtc
- resources
- booking
parties:
- role: booker, event host or resource manager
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
  rationale: "Reads bookings; persists nothing."
exposure:
  discloses: metadata
  ingests: none
  actsAsSubject: false
  rationale: "Bookings only to those VTI-RES-050 lets read them; an event only by its identifier (VTI-RES-052)."
retention:
  class: transient
  rationale: "A read."
errorCodes:
- code: vtc/resources/bookings/list:notFound
  meaning: "No resource or event by this identifier exists, or the caller does not manage the resource or host the event; also answered while the community offers no resources."
  retryable: false
- code: vtc/resources/bookings/list:rangeInvalid
  meaning: "`to` is not after `from`, or more than 366 days after it."
  retryable: false
related:
- vtc/resources/bookings/book
- vtc/resources/bookings/cancel
---

## Abstract

The **VTC Resources — Bookings — List** Trust Task: the bookings the caller may read: every booking of a resource they manage, the bookings for an event they host, or their own. It implements VTI-RES-041, 050, 052 of the VTI Community Resources chapter. A resource is a community-owned variant of a booking page (vtc/booking/*), and a booking for an event follows the event (vtc/events/*).

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

The design it implements is recorded in the VTC events design note (Verifiable Trust Infrastructure, `docs/05-design-notes/vtc-events.md`, decision 20), and the requirements in the VTI Community Resources chapter.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** (the community) **MUST**:

1. Accept exactly one of `resourceId`, `eventId` and `mine`; refuse any other combination with `malformedRequest`.
2. For `resourceId`, answer every booking of the resource only to a manager of it; for `eventId`, the bookings for the event only to a host of it; for `mine`, the caller's own bookings. Answer `notFound` alike for one that does not exist and one the caller may not read this way (VTI-RES-050).
3. Answer an event only by its identifier; a manager reads the event itself only as the events chapter lets them (VTI-RES-052).
4. Answer released bookings with `releasedBecause` (VTI-RES-041), and only bookings overlapping `from` – `to` where given, earliest first.

Nothing this task records confers authority (VTI-EVT-002).

## Authorization

**A manager of the resource, a host of the event, or the booker for their own bookings**, proven by the document's signature ([SPEC §7.2](/SPEC.md#72-consumer-requirements) item 10).

## Definitions

- `Resource`, `ResourceBooking`, `ResourceBookedInterval`, `ResourceKind`, `ResourceUse` — see [`resource.schema.json`](../../../_shared/0.1/resource.schema.json).
- `BookingAvailability`, `BookingTierRule`, `BookingTier`, `BookingSlot` — see the booking family's [`booking.schema.json`](../../../../booking/_shared/0.2/booking.schema.json).
- `EventId`, `EventInstant`, `EventRef`, `MembershipPresentation` — see the events family's [`event.schema.json`](../../../../events/_shared/0.4/event.schema.json).

## Request

The booker, event host or resource manager (`issuer`) sends the community maintainer (`recipient`) a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### Example

```json
{
  "id": "urn:uuid:3c9e1a52-7b4d-4e6f-9a1b-000000000901",
  "type": "https://trusttasks.org/spec/vtc/resources/bookings/list/0.1#request",
  "issuer": "did:example:mary",
  "recipient": "did:example:community",
  "issuedAt": "2026-11-29T10:05:00Z",
  "payload": {
    "eventId": "evt_IntroSoldering2611"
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
  "type": "https://trusttasks.org/spec/vtc/resources/bookings/list/0.1#response",
  "issuer": "did:example:community",
  "recipient": "did:example:mary",
  "issuedAt": "2026-11-29T10:05:01Z",
  "threadId": "urn:uuid:3c9e1a52-7b4d-4e6f-9a1b-000000000901",
  "payload": {
    "bookings": [
      {
        "bookingId": "rbk_Kq7Wn2Ls9Rd4Bt1X",
        "resourceId": "res_WorkshopGround0001",
        "start": "2026-12-03T18:30:00Z",
        "end": "2026-12-03T20:30:00Z",
        "eventId": "evt_IntroSoldering2611",
        "tier": "members",
        "status": "confirmed",
        "bookerEntryId": "dir_MaryOkonkwo00000",
        "createdAt": "2026-11-29T10:05:00Z",
        "updatedAt": "2026-11-29T10:05:00Z"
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
