---
slug: vtc/resources/bookings/book
version: "0.2"
extends: "0.1"
title: VTC Resources — Bookings — Book
summary: "Book a resource \u2014 for an event the caller hosts, taking the event's span, or standalone, for a time the caller chooses. The reply is the receipt."
status: draft
targetFrameworkVersion: "0.8.0"
category: governance
keywords:
- vtc
- resources
- booking
parties:
- role: event host or booker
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
issuedAtRequirement:
  requirement: REQUIRED
  rationale: 'Consequential, so SPEC §7.3 item 17 sets REQUIRED as the floor; a replay would book, change or cancel again.'
sideEffects:
  level: mutating
  rationale: "Stores a booking holding its slot; a member's standalone booking also creates an unlisted event of its own (VTI-RES-023)."
retryClass: duplicating
exposure:
  discloses: metadata
  ingests: metadata
  actsAsSubject: false
  rationale: "Names the resource and the event or time; answers the booking."
retention:
  class: durable
  rationale: "Kept until the period for registrants' answers after it ends (VTI-RES-061)."
errorCodes:
- code: vtc/resources/bookings/book:resourcesOff
  meaning: "The community offers no bookable resources. Nothing was stored."
  retryable: false
- code: vtc/resources/bookings/book:notFound
  meaning: "No resource by this identifier exists, or the caller may neither book nor manage it, or no event by `eventId` that the caller hosts; also answered while the community offers no resources."
  retryable: false
- code: vtc/resources/bookings/book:resourceRetired
  meaning: "The resource is retired (VTI-RES-003)."
  retryable: false
- code: vtc/resources/bookings/book:notForEvents
  meaning: "The resource is booked standalone only (VTI-RES-012)."
  retryable: false
- code: vtc/resources/bookings/book:notStandalone
  meaning: "The resource is booked for events only (VTI-RES-012)."
  retryable: false
- code: vtc/resources/bookings/book:eventUnavailable
  meaning: "The event is cancelled or has ended (VTI-RES-020)."
  retryable: false
- code: vtc/resources/bookings/book:occurrenceUnknown
  meaning: "`occurrence` is not an occurrence the series' rule gives, or was given for an event that is not a series."
  retryable: false
- code: vtc/resources/bookings/book:lengthInvalid
  meaning: "The time is shorter or longer than the resource takes, or a standalone `start` is not on the resource's step (VTI-RES-012)."
  retryable: false
- code: vtc/resources/bookings/book:tierNotOffered
  meaning: "The caller's proven tier may not book this resource."
  retryable: false
- code: vtc/resources/bookings/book:slotNotOffered
  meaning: "The time is not one the caller's tier is offered now (VTI-RES-010)."
  retryable: false
- code: vtc/resources/bookings/book:slotTaken
  meaning: "Another booking holds the time. Nothing was stored; for a standalone booking `details.nextSlots` offers the next free slots of the same length (VTI-RES-021)."
  retryable: true
  detailsSchema: {"type": "object", "additionalProperties": false, "properties": {"nextSlots": {"type": "array", "maxItems": 10, "items": {"type": "object", "additionalProperties": false, "properties": {"start": {"type": "string", "maxLength": 64}, "end": {"type": "string", "maxLength": 64}}}}}}
- code: vtc/resources/bookings/book:limitReached
  meaning: "The caller has made their tier's limit of bookings for the period (VTI-RES-011)."
  retryable: false
- code: vtc/resources/bookings/book:capacityExceeded
  meaning: "The event is published and its places could exceed the resource's capacity (VTI-RES-030)."
  retryable: false
- code: vtc/resources/bookings/book:presentationInvalid
  meaning: "The presentation does not verify, or names no partner the `known` tier admits."
  retryable: false
related:
- vtc/resources/slots/list
- vtc/resources/bookings/cancel
- vtc/events/show
---

## Abstract

The **VTC Resources — Bookings — Book** Trust Task: book a resource — for an event the caller hosts, taking the event's span, or standalone, for a time the caller chooses. The reply is the receipt. It implements VTI-RES-011 – 012, 020 – 023, 030, 060, 062 – 063 of the VTI Community Resources chapter. A resource is a community-owned variant of a booking page (vtc/booking/*), and a booking for an event follows the event (vtc/events/*).

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.8.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

The design it implements is recorded in the VTC events design note (Verifiable Trust Infrastructure, `docs/05-design-notes/vtc-events.md`, decision 20), and the requirements in the VTI Community Resources chapter.

## Changes from 0.1

A booking for an event is now admitted by a **tier** of the resource, as a standalone booking is (VTI-RES-020; Conformance item 2). The host booking it must be placed in a tier of the resource, as `vtc/resources/show` places a caller — by membership, a presentation verified before the resource is looked up, or a relationship the community's records hold, never on the booker's word (VTI-RES-011) — and is refused with `tierNotOffered` where no tier admits them; that tier is the booker's tier, and its windows, minimum notice, approval and limit apply to the booking exactly as to a standalone one (items 4 and 6). In `0.1` a host of the event could book any resource that takes event bookings, whatever its tiers. The event must still be neither cancelled nor ended (`eventUnavailable`).

The request, the response and the error codes are unchanged, so this version declares `extends: "0.1"`. `0.1` remains published.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** (the community) **MUST**:

1. Accept exactly one of `eventId` and `start` with `end`; refuse any other combination with `malformedRequest`. `occurrence` only with `eventId`, and `title` only with `start`.
2. For a booking for an event: accept only a host of the event (VTI-EVT-070) — answering `notFound` alike for an event that does not exist and one the caller does not host — and refuse a key a member portal holds for a member (VTI-RES-063); refuse `notForEvents`, `eventUnavailable` — an event that is cancelled or has ended — and `occurrenceUnknown` as the codes state. Then place the host in a tier of the resource as vtc/resources/show does, by what the host proves and never on their word, and refuse `tierNotOffered` where no tier of the resource admits them (VTI-RES-011, VTI-RES-020). That tier is the booker's tier for items 4 and 6: its windows, minimum notice, approval and limit apply to the booking as to a standalone one. The time is the event's whole span, or the occurrence's (VTI-RES-012).
3. For a standalone booking: place the caller in a tier as vtc/resources/show does, charging a guest's request to the bounds for senders without standing (VTI-RES-011, 062); refuse `notStandalone` and `tierNotOffered` as the codes state.
4. Refuse `lengthInvalid` and `limitReached` as the codes state, the limit being the booker's tier's; check the time is still offered to the booker's tier — within its windows and minimum notice — at the moment of booking, under one lock with every other booking of the resource, refusing `slotNotOffered`, and a time another `pending` or `confirmed` booking holds with `slotTaken` (VTI-RES-010, 021).
5. Refuse a booking for a published event whose places could exceed the resource's capacity with `capacityExceeded` (VTI-RES-030).
6. Store the booking `pending` where the caller's tier needs approval, holding its slot until a manager decides it, and `confirmed` otherwise (VTI-RES-022).
7. For a member's standalone booking, create an unlisted event in the community's own calendar: roster `hidden`, the booker its only host and its only party (audience scope `parties`), `title` (absent: the resource's name) as its title and the resource's `placeSummary` as its place, and answer it as `event` (VTI-RES-023). A standalone booking by a party who is not a member is no event.
8. Answer the booking, and the event where one was created: the booker's receipt (VTI-EVT-092). Record the booking in its audit trail by reference (VTI-RES-060).

Nothing this task records confers authority (VTI-EVT-002).

The retry class ([SPEC §7.3](/SPEC.md#73-specification-requirements) item 25) is `duplicating`: each accepted booking stores a booking and may create an event, and nothing here makes a repeat answer with the first. A producer sets `idempotencyKey` ([SPEC §4.14](/SPEC.md#414-the-idempotencykey-member)) so that a repeat is answered with the first outcome.

## Authorization

**For an event, a host of the event** (VTI-EVT-070); **standalone, a booker in any tier the resource admits**, proven by the document's signature ([SPEC §7.2](/SPEC.md#72-consumer-requirements) item 10). A booker's tier is what they prove, never what they assert (VTI-RES-011). Booking for an event is a host's act: it **MUST NOT** be accepted from a key a member portal holds for a member (VTI-RES-063).

## Definitions

- `Resource`, `ResourceBooking`, `ResourceBookedInterval`, `ResourceKind`, `ResourceUse` — see [`resource.schema.json`](../../../_shared/0.1/resource.schema.json).
- `BookingAvailability`, `BookingTierRule`, `BookingTier`, `BookingSlot` — see the booking family's [`booking.schema.json`](../../../../booking/_shared/0.2/booking.schema.json).
- `EventId`, `EventInstant`, `EventRef`, `MembershipPresentation` — see the events family's [`event.schema.json`](../../../../events/_shared/0.4/event.schema.json).

## Request

The event host or booker (`issuer`) sends the community maintainer (`recipient`) a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### Example

```json
{
  "id": "urn:uuid:3c9e1a52-7b4d-4e6f-9a1b-000000000901",
  "type": "https://trusttasks.org/spec/vtc/resources/bookings/book/0.2#request",
  "issuer": "did:example:mary",
  "recipient": "did:example:community",
  "issuedAt": "2026-11-29T10:05:00Z",
  "payload": {
    "resourceId": "res_WorkshopGround0001",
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
  "type": "https://trusttasks.org/spec/vtc/resources/bookings/book/0.2#response",
  "issuer": "did:example:community",
  "recipient": "did:example:mary",
  "issuedAt": "2026-11-29T10:05:01Z",
  "threadId": "urn:uuid:3c9e1a52-7b4d-4e6f-9a1b-000000000901",
  "payload": {
    "booking": {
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
