---
slug: vtc/resources/show
version: '0.2'
title: VTC Resources — Show
summary: "Read one resource as the caller may see it: its availability and the rule for the caller's proven tier, or all of it for a manager."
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
  rationale: "Reads a resource; persists nothing."
exposure:
  discloses: metadata
  ingests: none
  actsAsSubject: false
  rationale: "The resource as the caller may see it; never its bookings."
retention:
  class: transient
  rationale: "A read."
errorCodes:
- code: vtc/resources/show:notFound
  meaning: "No resource by this identifier exists, or the caller's proven tier may not book it and they do not manage it; also answered while the community offers no resources."
  retryable: false
- code: vtc/resources/show:presentationInvalid
  meaning: "The presentation does not verify, or names no partner the `known` tier admits."
  retryable: false
related:
- vtc/resources/list
- vtc/resources/slots/list
---

## Abstract

The **VTC Resources — Show** Trust Task: read one resource as the caller may see it: its availability and the rule for the caller's proven tier, or all of it for a manager. It implements VTI-RES-001, 011, 051, 013, 014 of the VTI Community Resources chapter. A resource is a community-owned variant of a booking page (vtc/booking/*), and a booking for an event follows the event (vtc/events/*).

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

The design it implements is recorded in the VTC events design note (Verifiable Trust Infrastructure, `docs/05-design-notes/vtc-events.md`, decision 20), and the requirements in the VTI Community Resources chapter.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** (the community) **MUST**:

1. Place the caller in a tier as a booking page does (VTI-RES-011, VTI-BKG-031): by membership, by a presentation verified before the resource is looked up, by a relationship the community's records hold, or as a guest bearing the resource's link code.
2. Answer `notFound` alike for a resource that does not exist, a retired one the caller does not manage, and one no tier the caller proves may book and they do not manage.
3. Answer a booker the resource with their own tier's rule only; answer a manager all of it, the guest link included (VTI-RES-013, 051). Never answer the link to a booker, a guest included, and never answer a booking.
4. Accept a `linkCode` only as the code of the resource's current link; answer `notFound` to a code that is not, a revoked link's included (VTI-RES-014), as to a guest whose tier the resource does not offer.

Nothing this task records confers authority (VTI-EVT-002).

## Authorization

**A booker in any tier, or a manager of the resource**, proven by the document's signature ([SPEC §7.2](/SPEC.md#72-consumer-requirements) item 10). A booker's tier is what they prove — membership, a verified presentation, a relationship the community's records hold — never what they assert (VTI-RES-011, VTI-BKG-031).

## Definitions

- `Resource`, `ResourceBooking`, `ResourceBookedInterval`, `ResourceKind`, `ResourceUse` — see [`resource.schema.json`](../../_shared/0.2/resource.schema.json).
- `BookingAvailability`, `BookingTierRule`, `BookingTier`, `BookingSlot` — see the booking family's [`booking.schema.json`](../../../booking/_shared/0.2/booking.schema.json).
- `EventId`, `EventInstant`, `EventRef`, `MembershipPresentation` — see the events family's [`event.schema.json`](../../../events/_shared/0.4/event.schema.json).

## Request

The booker or resource manager (`issuer`) sends the community maintainer (`recipient`) a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### Example

```json
{
  "id": "urn:uuid:3c9e1a52-7b4d-4e6f-9a1b-000000000901",
  "type": "https://trusttasks.org/spec/vtc/resources/show/0.2#request",
  "issuer": "did:example:mary",
  "recipient": "did:example:community",
  "issuedAt": "2026-11-29T10:05:00Z",
  "payload": {
    "resourceId": "res_WorkshopGround0001"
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
  "type": "https://trusttasks.org/spec/vtc/resources/show/0.2#response",
  "issuer": "did:example:community",
  "recipient": "did:example:mary",
  "issuedAt": "2026-11-29T10:05:01Z",
  "threadId": "urn:uuid:3c9e1a52-7b4d-4e6f-9a1b-000000000901",
  "payload": {
    "resource": {
      "resourceId": "res_WorkshopGround0001",
      "name": "Workshop",
      "kind": "room",
      "status": "active",
      "use": "both",
      "capacity": 20,
      "placeSummary": "Workshop, ground floor",
      "availability": {
        "timeZone": "Europe/London",
        "weekly": [
          {
            "day": "monday",
            "startTime": "17:00",
            "endTime": "22:00"
          },
          {
            "day": "tuesday",
            "startTime": "17:00",
            "endTime": "22:00"
          },
          {
            "day": "wednesday",
            "startTime": "17:00",
            "endTime": "22:00"
          },
          {
            "day": "thursday",
            "startTime": "17:00",
            "endTime": "22:00"
          }
        ]
      },
      "bufferAfterMinutes": 30,
      "minimumNoticeMinutes": 1440,
      "tiers": [
        {
          "tier": "members"
        }
      ],
      "createdAt": "2026-11-29T10:00:00Z",
      "updatedAt": "2026-11-29T10:00:00Z"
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
