---
slug: vtc/events/attachments/enter
version: '0.1'
title: "VTC Events — Attachments — Enter"
summary: "A registrant who is going on a hidden roster enters an opt-in room by their own request, after its disclosure; the community offers them admission."
status: draft
targetFrameworkVersion: 0.6.0
category: governance
keywords:
- vtc
- events
- rooms
- privacy
parties:
- role: "registrant"
  requirement: REQUIRED
  member: issuer
  identifierScope: any
- role: "community maintainer"
  requirement: REQUIRED
  member: recipient
  identifierScope: public
proofRequirement:
  requirement: REQUIRED
  rationale: "Entering is the registrant's own act, attributable to the identifier they registered by after the transport has closed (VTI-EVT-246)."
issuedAtRequirement:
  requirement: REQUIRED
  rationale: "Consequential, so SPEC §7.3 item 17 sets REQUIRED as the floor: a replay could only be absorbed inside a bounded window."
sideEffects:
  level: mutating
  rationale: "Records the entry and offers the registrant admission to the room; recoverable with vtc/events/attachments/leave."
exposure:
  discloses: metadata
  ingests: metadata
  actsAsSubject: true
  rationale: "In: the attachment and the digest of the disclosure shown. Out: the attachment."
retention:
  class: durable
  rationale: "The entry stands until the registrant leaves, their registration stops being `going`, or the room is detached."
errorCodes:
- code: vtc/events/attachments/enter:eventsOff
  meaning: "The community has events turned off (VTI-EVT-007)."
  retryable: false
- code: vtc/events/attachments/enter:eventCancelled
  meaning: "The event is cancelled."
  retryable: false
- code: vtc/events/attachments/enter:attachmentNotFound
  meaning: "No attachment of this event has this identifier."
  retryable: false
- code: vtc/events/attachments/enter:notOptIn
  meaning: "The attachment is not an opt-in room (VTI-EVT-244)."
  retryable: false
- code: vtc/events/attachments/enter:notGoing
  meaning: "The signer holds no registration that is `going` on this event (VTI-EVT-246)."
  retryable: false
- code: vtc/events/attachments/enter:disclosureChanged
  meaning: "`disclosureDigest` is not the digest of the room's current disclosure: read it again with vtc/events/attachments/list and show it before entering (VTI-EVT-246)."
  retryable: false
- code: vtc/events/attachments/enter:notFound
  meaning: "No event by this identifier exists, or the caller may not see it; also answered while the community has events turned off (VTI-EVT-007)."
  retryable: false
knownImplementations:
  - https://github.com/OpenVTC/verifiable-trust-infrastructure
related:
- vtc/events/attachments/leave
- vtc/events/attachments/list
- vtc/rooms/offers/accept
- vtc/events/personas/register
---
## Abstract

The **VTC Events — Attachments — Enter** Trust Task lets a registrant who is `going` on an event whose roster is `hidden` enter an opt-in room attached to it (VTI-EVT-244, 246). The request names the disclosure the registrant was shown, by its digest; the community then offers admission to the identifier that registered, which accepts it with key material of its own as any room's admission is accepted (`vtc/rooms/offers/accept`).

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

The design it implements is recorded in the VTC events design note (Verifiable Trust Infrastructure, `docs/05-design-notes/vtc-events.md`), phase 6, and the VTI Community Events chapter (VTI-EVT-244, VTI-EVT-246).

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** (the community) **MUST**:

1. Answer `vtc/events/attachments/enter:notFound` alike for an event that does not exist and one the signer may not see, and while events are turned off refuse with `eventsOff` (VTI-EVT-007); refuse on a cancelled event with `eventCancelled`.
2. Refuse an attachment of this event that does not exist with `attachmentNotFound`, and one that is not an `optInRoom` with `notOptIn`.
3. Require that the signer is the identifier a registration on this event that is `going` was made by — the identifier the member is a member by, or the persona identifier of a persona registration (VTI-EVT-230); on a series registered by occurrence, a registration going for an occurrence that has not ended. Refuse otherwise with `notGoing`.
4. Refuse with `disclosureChanged` unless `disclosureDigest` is the SHA-256 digest of the room's current disclosure.
5. Record the entry as a source of the signer's admission to the room (VTI-DIR-092) and offer admission to the signer's identifier; admit only on its accepting with key material of its own (VTI-DIR-091). A second entry while one stands answers `changed` false.
6. Owe the removal of the admission when the entry no longer stands — on vtc/events/attachments/leave, on the registration being withdrawn or removed or ceasing to be `going`, or on the room being detached — where no other source still admits it (VTI-EVT-246, VTI-DIR-092).
7. **MUST NOT** disclose who entered, to the event's hosts or anyone else, except as the room shows its members to each other; audit the entry by reference (VTI-EVT-091).

## Authorization

**A registrant who is `going`**, signing as the identifier they registered by. A persona signs as itself. The proof establishes who asked, never that they may ([SPEC §7.2](/SPEC.md#72-consumer-requirements) item 10).

## Definitions

- `EventAttachment`, `EventAttachmentId` — see [`attachment.schema.json`](../../_shared/0.1/attachment.schema.json).
- **Disclosure digest** — the SHA-256 digest of the disclosure's text, encoded as UTF-8, in base64url without padding.

## Request

The registrant (`issuer`) sends the community maintainer (`recipient`) a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### Enter an opt-in room

```json
{
  "id": "urn:uuid:3b7c2e10-8d4a-4f6b-9c1e-000000000701",
  "type": "https://trusttasks.org/spec/vtc/events/attachments/enter/0.1#request",
  "issuer": "did:example:ana",
  "recipient": "did:example:community",
  "issuedAt": "2026-12-01T18:00:00Z",
  "payload": {
    "eventId": "evt_PeerSupportCircle01",
    "attachmentId": "att_QuietCornerRoom0001",
    "disclosureDigest": "n4bQgYhMfWWaL-qgxVrQFaO_TxsrC4Is0V1sFbDwCgg"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:example:ana#key-1",
    "created": "2026-12-01T18:00:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z3ExampleProofValueNotReal"
  }
}
```

## Response

The community maintainer answers with a document of type `https://trusttasks.org/spec/vtc/events/attachments/enter/0.1#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)), never a `#response` document.

### Entered — admission offered

```json
{
  "id": "urn:uuid:3b7c2e10-8d4a-4f6b-9c1e-000000000702",
  "type": "https://trusttasks.org/spec/vtc/events/attachments/enter/0.1#response",
  "issuer": "did:example:community",
  "recipient": "did:example:ana",
  "issuedAt": "2026-12-01T18:00:01Z",
  "threadId": "urn:uuid:3b7c2e10-8d4a-4f6b-9c1e-000000000701",
  "payload": {
    "attachment": {
      "attachmentId": "att_QuietCornerRoom0001",
      "eventId": "evt_PeerSupportCircle01",
      "kind": "optInRoom",
      "roomId": "did:example:room:quiet-corner",
      "disclosure": "Everyone in this room sees who else is in it.",
      "attachedAt": "2026-11-20T09:00:00Z"
    },
    "changed": true
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:example:community#key-1",
    "created": "2026-12-01T18:00:01Z",
    "proofPurpose": "authentication",
    "proofValue": "z3ExampleProofValueNotReal"
  }
}
```

## Security & Privacy

### Data carried

In: an event, an attachment and a digest. Out: the attachment. Admission itself travels by the community rooms tasks.

### Correlation

The registrant is identified by the identifier they registered by; a member who does not want to be recognised in the room registers, and enters, under a persona (VTI-EVT-230). The community maintainer's identifier scope is public.

### Retention

**Durable** while the entry stands; the admission follows it (VTI-DIR-092).

### Consent/purpose

Meeting the other registrants who chose to. Those in the room see each other, which the disclosure states and the digest proves was shown.
