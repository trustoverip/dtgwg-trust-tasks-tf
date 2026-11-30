---
slug: vtc/booking/pages/hosts/accept
version: '0.1'
title: VTC Booking — Pages — Hosts — Accept
summary: 'A member invited to host a team page accepts, becoming one of its hosts.'
status: draft
targetFrameworkVersion: 0.6.0
category: governance
keywords:
- vtc
- booking
- calendar
parties:
- role: member (a host of a team page)
  requirement: REQUIRED
  member: issuer
  identifierScope: any
- role: community maintainer
  requirement: REQUIRED
  member: recipient
  identifierScope: public
proofRequirement:
  requirement: REQUIRED
  rationale: 'Only the member themselves may take on or give up hosting a page; an unattributable request gets nothing (VTI-BKG-061).'
issuedAtRequirement:
  requirement: REQUIRED
  rationale: 'Consequential, so SPEC §7.3 item 17 sets REQUIRED as the floor; a replay would change who hosts a page again.'
sideEffects:
  level: mutating
  rationale: 'Makes the signer a host of the page: slots are offered for them and bookings may be made with them.'
exposure:
  discloses: metadata
  ingests: metadata
  actsAsSubject: false
  rationale: 'The page in the hosts'' view; busy time to nobody (VTI-BKG-041).'
retention:
  class: durable
  rationale: 'Kept as the community keeps the page.'
errorCodes:
- code: vtc/booking/pages/hosts/accept:bookingOff
  meaning: 'The community offers no booking pages. Nothing was changed.'
  retryable: false
- code: vtc/booking/pages/hosts/accept:notFound
  meaning: 'No page by this identifier exists, or it has not invited the signer (VTI-BKG-061).'
  retryable: false
knownImplementations:
  - https://github.com/OpenVTC/verifiable-trust-infrastructure
related:
- vtc/booking/pages/create
- vtc/booking/pages/update
- vtc/booking/pages/show
- vtc/booking/busy/put
---

## Abstract

The **VTC Booking — Pages — Hosts — Accept** Trust Task: a member invited to host a team page accepts, becoming one of its hosts. It implements VTI-BKG-060 – 062 of the VTI Community Booking Pages chapter. A booking is an event (vtc/events/*), so everything the events family states of an event holds for one, except where this family says otherwise.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

The design it implements is recorded in the VTC events design note (Verifiable Trust Infrastructure, `docs/05-design-notes/vtc-events.md`, decision 28), and the requirements in the VTI Community Booking Pages chapter.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** (the community) **MUST**:

1. Answer `vtc/booking/pages/hosts/accept:notFound` alike for a page that does not exist and one that has not invited the signer, signed as their membership identifier; never accept on anyone else's behalf (VTI-BKG-061).
2. Refuse with `bookingOff` where the community offers no booking pages.
3. Mark the signer `accepted` with the time; from then on offer slots for them and book them as the page's mode states (VTI-BKG-062 – 064). A repeat answers `changed: false`.
4. Answer the page in the hosts' view.
5. Withdraw nothing for the signer's `bookingHost` notification: it lapses on their own acceptance (VTI-NTF-069).

## Authorization

**The member themselves**, proven by the document's signature ([SPEC §7.2](/SPEC.md#72-consumer-requirements) item 10), as their membership identifier. Nobody accepts or gives up hosting for another: not the page's owner, not an administrator, and not a member portal's delegated key (VTI-BKG-061).

## Definitions

- `BookingPage`, `BookingTeam`, `BookingTeamHost` — see [`booking.schema.json`](../../../../_shared/0.2/booking.schema.json).

## Request

The issuer sends the community maintainer (`recipient`) a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### Example

```json
{
  "id": "urn:uuid:5b2c7d1e-3f4a-4b8c-9d0e-000000000601",
  "type": "https://trusttasks.org/spec/vtc/booking/pages/hosts/accept/0.1#request",
  "issuer": "did:example:sam",
  "recipient": "did:example:community",
  "issuedAt": "2026-11-29T10:05:00Z",
  "payload": {
    "pageId": "bkp_Mt7Qw2Lk9Rn4Bv1X"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:example:sam#key-1",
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
  "id": "urn:uuid:5b2c7d1e-3f4a-4b8c-9d0e-000000000602",
  "type": "https://trusttasks.org/spec/vtc/booking/pages/hosts/accept/0.1#response",
  "issuer": "did:example:community",
  "recipient": "did:example:sam",
  "issuedAt": "2026-11-29T10:05:01Z",
  "threadId": "urn:uuid:5b2c7d1e-3f4a-4b8c-9d0e-000000000601",
  "payload": {
    "page": {
      "pageId": "bkp_Mt7Qw2Lk9Rn4Bv1X",
      "host": "dir_Pr1yaNatarajan00",
      "team": {
        "mode": "roundRobin",
        "hosts": [
          {
            "entryId": "dir_SamOkafor0000000",
            "state": "accepted",
            "acceptedAt": "2026-11-29T10:05:01Z"
          }
        ]
      },
      "title": "Office hours with the mentoring team",
      "availability": {
        "timeZone": "Europe/London",
        "weekly": [
          {
            "day": "tuesday",
            "startTime": "14:00",
            "endTime": "17:00"
          }
        ]
      },
      "meetingTypes": [
        {
          "meetingTypeId": "intro",
          "title": "Intro call",
          "lengthMinutes": 30,
          "tiers": [
            {
              "tier": "members"
            }
          ]
        }
      ],
      "createdAt": "2026-11-28T10:00:00Z",
      "updatedAt": "2026-11-29T10:05:01Z",
      "link": "https://riverside.example/#book=bkp_Mt7Qw2Lk9Rn4Bv1X"
    },
    "changed": true
  }
}
```

## Security & Privacy

### Data carried

What the request and response schemas state, and nothing else. Busy time a host's agent supplies is never answered to anyone (VTI-BKG-041).

### Correlation

The community maintainer's identifier scope is public. Hosts are named by their community-scoped `entryId`. A host's own bookings stay unlisted events with hidden rosters (VTI-BKG-050).

### Retention

As the community keeps the page; a host who leaves is removed from it, and their busy time for it discarded (VTI-BKG-066).

### Consent/purpose

A member choosing to offer their time on a page another member owns. Being invited hosts nothing; only the member's own acceptance does (VTI-BKG-061).
