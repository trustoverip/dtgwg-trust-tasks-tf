---
slug: vtc/events/speakers/decline
version: '0.1'
title: "VTC Events — Speakers — Decline"
summary: "A party asked to speak at a session declines, or steps down after accepting, signed as the identifier the request names."
status: draft
targetFrameworkVersion: 0.6.0
category: governance
keywords:
- vtc
- events
- sessions
- speakers
parties:
- role: "speaker"
  requirement: REQUIRED
  member: issuer
  identifierScope: any
- role: "community maintainer"
  requirement: REQUIRED
  member: recipient
  identifierScope: public
proofRequirement:
  requirement: REQUIRED
  rationale: "Only the party themselves may decline or step down; an unattributable request gets nothing."
issuedAtRequirement:
  requirement: REQUIRED
  rationale: "Consequential, so SPEC §7.3 item 17 sets REQUIRED as the floor."
sideEffects:
  level: destructive
  rationale: "Ends the request: the party is no longer asked, or no longer named on the programme."
exposure:
  discloses: metadata
  ingests: metadata
  actsAsSubject: true
  rationale: "In: a request. Out: that it ended."
retention:
  class: transient
  rationale: "The request is deleted; the audit keeps its reference (VTI-EVT-311)."
errorCodes:
- code: vtc/events/speakers/decline:eventsOff
  meaning: "The community has events turned off (VTI-EVT-007)."
  retryable: false
- code: vtc/events/speakers/decline:notFound
  meaning: "No request by this identifier exists, or it was not made to the signer (VTI-EVT-305)."
  retryable: false
knownImplementations:
  - https://github.com/OpenVTC/verifiable-trust-infrastructure
related:
- vtc/events/speakers/accept
- vtc/events/speakers/appoint
---

## Abstract

The **VTC Events — Speakers — Decline** Trust Task: a party asked to speak at a session declines it, or — having accepted — steps down (VTI-EVT-305). The request is ended and the party is no longer named on the programme.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

It implements VTI-EVT-305 – 307 of the VTI Community Events chapter (Sessions); the design is recorded in the VTC events design note (Verifiable Trust Infrastructure, `docs/05-design-notes/vtc-events.md`), phase 9, decisions 22 – 24.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** (the community) **MUST**:

1. Answer `notFound` alike for a request that does not exist and one not made to the signer, signed as the identifier the request names; refuse a document signed by a member portal's delegated key (VTI-EVT-095).
2. Delete the request and, where it was accepted, take the party off the programme; withdraw nothing for the `eventSpeaker` notification, which lapses on the party's own answer (VTI-NTF-077).
3. Audit the decline by reference (VTI-EVT-311).

Nothing this task records confers authority (VTI-EVT-002).

## Authorization

**The party the request names, signed as that identifier** (VTI-EVT-305).

## Definitions

`EventSpeakerId` — see [`event-session.schema.json`](../../../sessions/_shared/0.1/event-session.schema.json).

## Request

The speaker (`issuer`) sends the community maintainer (`recipient`) a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### Example

```json
{
  "id": "urn:uuid:7a3e9c20-4b1d-4e6f-8a2c-934177000001",
  "type": "https://trusttasks.org/spec/vtc/events/speakers/decline/0.1#request",
  "issuer": "did:example:ada-persona",
  "recipient": "did:example:community",
  "issuedAt": "2026-11-22T08:00:00Z",
  "payload": {
    "speakerId": "spk_AdaKeynoteSpeaker01"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:example:ada-persona#key-1",
    "created": "2026-11-22T08:00:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z3ExampleProofValueNotReal"
  }
}
```

## Response

The community maintainer answers with a document of type `https://trusttasks.org/spec/vtc/events/speakers/decline/0.1#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)), never a `#response` document.

### Example — answered

```json
{
  "id": "urn:uuid:7a3e9c20-4b1d-4e6f-8a2c-934177900001",
  "type": "https://trusttasks.org/spec/vtc/events/speakers/decline/0.1#response",
  "issuer": "did:example:community",
  "recipient": "did:example:ada-persona",
  "issuedAt": "2026-11-22T08:00:00Z",
  "threadId": "urn:uuid:7a3e9c20-4b1d-4e6f-8a2c-934177000001",
  "payload": {
    "ended": true
  }
}
```

## Security & Privacy

### Data carried

A request; that it ended.

### Correlation

Signed as the identifier the request names; nothing else of the party is disclosed.

### Retention

**Transient**: the request is deleted.

### Consent/purpose

A speaker may always withdraw their name.
