---
slug: vtc/events/attachments/leave
version: '0.1'
title: "VTC Events — Attachments — Leave"
summary: "A registrant leaves an opt-in room they entered; the community owes the removal of their admission where nothing else admits them."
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
  rationale: "Leaving is the registrant's own act, attributable after the transport has closed (VTI-EVT-246)."
issuedAtRequirement:
  requirement: REQUIRED
  rationale: "Consequential, so SPEC §7.3 item 17 sets REQUIRED as the floor: a replay could only be absorbed inside a bounded window."
sideEffects:
  level: mutating
  rationale: "Ends the entry; the admission is removed where no other source admits it. Recoverable by entering again."
exposure:
  discloses: metadata
  ingests: metadata
  actsAsSubject: true
  rationale: "In: the attachment. Out: whether anything changed."
retention:
  class: durable
  rationale: "The ended entry is kept in the room's admission history as any removed source is."
errorCodes:
- code: vtc/events/attachments/leave:eventsOff
  meaning: "The community has events turned off (VTI-EVT-007)."
  retryable: false
- code: vtc/events/attachments/leave:attachmentNotFound
  meaning: "No attachment of this event has this identifier."
  retryable: false
- code: vtc/events/attachments/leave:notOptIn
  meaning: "The attachment is not an opt-in room (VTI-EVT-244)."
  retryable: false
- code: vtc/events/attachments/leave:notFound
  meaning: "No event by this identifier exists, or the caller may not see it; also answered while the community has events turned off (VTI-EVT-007)."
  retryable: false
knownImplementations:
  - https://github.com/OpenVTC/verifiable-trust-infrastructure
related:
- vtc/events/attachments/enter
- vtc/events/attachments/list
---
## Abstract

The **VTC Events — Attachments — Leave** Trust Task ends a registrant's entry to an opt-in room (VTI-EVT-246). The community then owes the removal of their admission to the room wherever no other source still admits them (VTI-DIR-092); they stay registered for the event.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

The design it implements is recorded in the VTC events design note (Verifiable Trust Infrastructure, `docs/05-design-notes/vtc-events.md`), phase 6, and the VTI Community Events chapter (VTI-EVT-246).

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** (the community) **MUST**:

1. Answer `vtc/events/attachments/leave:notFound` alike for an event that does not exist and one the signer may not see, and refuse with `eventsOff` while events are turned off (VTI-EVT-007).
2. Refuse an attachment of this event that does not exist with `attachmentNotFound`, and one that is not an `optInRoom` with `notOptIn`.
3. End the signer's entry, if one stands, and owe the removal of its admission where no other source still admits it (VTI-DIR-092, VTI-DIR-093); answer `changed` false where no entry stood.
4. Leave the signer's registration as it is, and audit the act by reference (VTI-EVT-091).

## Authorization

**The identifier that entered**, signing as itself. The proof establishes who asked, never that they may ([SPEC §7.2](/SPEC.md#72-consumer-requirements) item 10).

## Definitions

- `EventAttachmentId` — see [`attachment.schema.json`](../../_shared/0.1/attachment.schema.json).

## Request

The registrant (`issuer`) sends the community maintainer (`recipient`) a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### Leave an opt-in room

```json
{
  "id": "urn:uuid:3b7c2e10-8d4a-4f6b-9c1e-000000000703",
  "type": "https://trusttasks.org/spec/vtc/events/attachments/leave/0.1#request",
  "issuer": "did:example:ana",
  "recipient": "did:example:community",
  "issuedAt": "2026-12-02T09:00:00Z",
  "payload": {
    "eventId": "evt_PeerSupportCircle01",
    "attachmentId": "att_QuietCornerRoom0001"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:example:ana#key-1",
    "created": "2026-12-02T09:00:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z3ExampleProofValueNotReal"
  }
}
```

## Response

The community maintainer answers with a document of type `https://trusttasks.org/spec/vtc/events/attachments/leave/0.1#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)), never a `#response` document.

### Left

```json
{
  "id": "urn:uuid:3b7c2e10-8d4a-4f6b-9c1e-000000000704",
  "type": "https://trusttasks.org/spec/vtc/events/attachments/leave/0.1#response",
  "issuer": "did:example:community",
  "recipient": "did:example:ana",
  "issuedAt": "2026-12-02T09:00:01Z",
  "threadId": "urn:uuid:3b7c2e10-8d4a-4f6b-9c1e-000000000703",
  "payload": {
    "attachmentId": "att_QuietCornerRoom0001",
    "changed": true
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:example:community#key-1",
    "created": "2026-12-02T09:00:01Z",
    "proofPurpose": "authentication",
    "proofValue": "z3ExampleProofValueNotReal"
  }
}
```

## Security & Privacy

### Data carried

In: an event and an attachment. Out: whether anything changed.

### Correlation

As vtc/events/attachments/enter: the identifier that entered, and nothing else.

### Retention

The entry's end is recorded beside its start, as any admission source's is (VTI-DIR-092).

### Consent/purpose

Leaving costs the registrant nothing else: they stay registered, and stay hidden from everyone outside the room.
