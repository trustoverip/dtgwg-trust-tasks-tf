---
slug: vtc/resources/create
version: '0.2'
title: VTC Resources — Create
summary: "A manager creates a bookable resource the community owns \u2014 a room, equipment or a vehicle \u2014 with its availability, tiers and what it may be booked for."
status: draft
targetFrameworkVersion: 0.6.0
category: governance
keywords:
- vtc
- resources
- booking
parties:
- role: resource manager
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
  rationale: "Stores a new resource; nothing is booked."
exposure:
  discloses: metadata
  ingests: metadata
  actsAsSubject: false
  rationale: "Names the resource, its availability and tiers; answers it in the managers' view."
retention:
  class: durable
  rationale: "Kept until retired and its retention ends (VTI-RES-003, 061)."
errorCodes:
- code: vtc/resources/create:resourcesOff
  meaning: "The community offers no bookable resources. Nothing was stored."
  retryable: false
- code: vtc/resources/create:availabilityInvalid
  meaning: "The availability is not usable: an unknown time zone, a range that ends before it starts, or two exceptions on one date (VTI-RES-010, VTI-BKG-020)."
  retryable: false
  detailsSchema: {"type": "object", "additionalProperties": false, "properties": {"field": {"type": "string", "maxLength": 128}, "reason": {"type": "string", "maxLength": 500}}}
- code: vtc/resources/create:tiersInvalid
  meaning: "A tier is named twice, `audience` is on a tier other than `members`, or `partners` / `relationships` on a tier other than `known` (VTI-RES-011, VTI-BKG-030)."
  retryable: false
  detailsSchema: {"type": "object", "additionalProperties": false, "properties": {"field": {"type": "string", "maxLength": 128}, "reason": {"type": "string", "maxLength": 500}}}
- code: vtc/resources/create:lengthInvalid
  meaning: "`minimumLengthMinutes` is greater than `maximumLengthMinutes` (VTI-RES-012)."
  retryable: false
related:
- vtc/resources/update
- vtc/resources/retire
- vtc/resources/bookings/book
---

## Abstract

The **VTC Resources — Create** Trust Task: a manager creates a bookable resource the community owns — a room, equipment or a vehicle — with its availability, tiers and what it may be booked for. It implements VTI-RES-001 – 002, 010 – 012, 060, 063, 013 of the VTI Community Resources chapter. A resource is a community-owned variant of a booking page (vtc/booking/*), and a booking for an event follows the event (vtc/events/*).

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

The design it implements is recorded in the VTC events design note (Verifiable Trust Infrastructure, `docs/05-design-notes/vtc-events.md`, decision 20), and the requirements in the VTI Community Resources chapter.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** (the community) **MUST**:

1. Accept only a signer holding `vtc.resources.manage` unqualified (VTI-RES-002), else `permissionDenied`; refuse a key a member portal holds for a member (VTI-RES-063).
2. Refuse with `resourcesOff` where the community offers no resources.
3. Refuse `availabilityInvalid`, `tiersInvalid` and `lengthInvalid` as the codes state, before anything is stored. A resource that names no tier admits the `members` tier alone (VTI-RES-011); `use` absent means `both`.
4. Store the resource `active` with a fresh `resourceId`, and answer it in the managers' view. Where its tiers offer `guests`, issue it a guest link (VTI-RES-013): an `https` trigger link (VTI-LNK-*) carrying a code of at least 256 bits of entropy, answered as `link` in the managers' view only.
5. Record the creation in its audit trail by reference, with the signer (VTI-RES-060).

Nothing this task records confers authority (VTI-EVT-002).

## Authorization

**`vtc.resources.manage`** unqualified (VTI-RES-002), proven by the document's signature ([SPEC §7.2](/SPEC.md#72-consumer-requirements) item 10). A manager's act: it **MUST NOT** be accepted from a key a member portal holds for a member (VTI-RES-063). The proof establishes who asked, never that they may.

## Definitions

- `Resource`, `ResourceBooking`, `ResourceBookedInterval`, `ResourceKind`, `ResourceUse` — see [`resource.schema.json`](../../_shared/0.2/resource.schema.json).
- `BookingAvailability`, `BookingTierRule`, `BookingTier`, `BookingSlot` — see the booking family's [`booking.schema.json`](../../../booking/_shared/0.2/booking.schema.json).
- `EventId`, `EventInstant`, `EventRef`, `MembershipPresentation` — see the events family's [`event.schema.json`](../../../events/_shared/0.4/event.schema.json).

## Request

The resource manager (`issuer`) sends the community maintainer (`recipient`) a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### Example

```json
{
  "id": "urn:uuid:3c9e1a52-7b4d-4e6f-9a1b-000000000901",
  "type": "https://trusttasks.org/spec/vtc/resources/create/0.2#request",
  "issuer": "did:example:mary",
  "recipient": "did:example:community",
  "issuedAt": "2026-11-29T10:05:00Z",
  "payload": {
    "name": "Workshop",
    "kind": "room",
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
    ]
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
  "type": "https://trusttasks.org/spec/vtc/resources/create/0.2#response",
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
