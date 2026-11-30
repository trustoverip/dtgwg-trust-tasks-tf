---
slug: vtc/events/speakers/remove
version: '0.1'
title: "VTC Events — Speakers — Remove"
summary: "An event's hosts withdraw a request that a party speak at a session, or take an accepted speaker off the programme."
status: draft
targetFrameworkVersion: 0.6.0
category: governance
keywords:
- vtc
- events
- sessions
- speakers
parties:
- role: "event host"
  requirement: REQUIRED
  member: issuer
  identifierScope: any
- role: "community maintainer"
  requirement: REQUIRED
  member: recipient
  identifierScope: public
proofRequirement:
  requirement: REQUIRED
  rationale: "Changing who speaks is a host's act; the request must be attributable after the transport has closed."
issuedAtRequirement:
  requirement: REQUIRED
  rationale: "Consequential, so SPEC §7.3 item 17 sets REQUIRED as the floor."
sideEffects:
  level: destructive
  rationale: "Ends the request; withdraws an unanswered `eventSpeaker` notification."
exposure:
  discloses: metadata
  ingests: metadata
  actsAsSubject: false
  rationale: "In: a request. Out: that it ended."
retention:
  class: transient
  rationale: "The request is deleted; the audit keeps its reference (VTI-EVT-311)."
errorCodes:
- code: vtc/events/speakers/remove:eventsOff
  meaning: "The community has events turned off (VTI-EVT-007)."
  retryable: false
- code: vtc/events/speakers/remove:notFound
  meaning: "No request by this identifier exists, or the caller may not see its event (VTI-EVT-023)."
  retryable: false
knownImplementations:
  - https://github.com/OpenVTC/verifiable-trust-infrastructure
related:
- vtc/events/speakers/appoint
- vtc/events/speakers/list
---

## Abstract

The **VTC Events — Speakers — Remove** Trust Task: an event's hosts end a request that a party speak at a session — before it is answered, withdrawing its `eventSpeaker` notification (VTI-NTF-077), or after it is accepted, taking the speaker off the programme (VTI-EVT-305, 306).

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

It implements VTI-EVT-305 – 307 of the VTI Community Events chapter (Sessions); the design is recorded in the VTC events design note (Verifiable Trust Infrastructure, `docs/05-design-notes/vtc-events.md`), phase 9, decisions 22 – 24.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** (the community) **MUST**:

1. Refuse a caller who is not a host of the request's event (VTI-EVT-070) with `permissionDenied`, and refuse a document signed by a member portal's delegated key (VTI-EVT-095); answer `notFound` for a request whose event the caller may not see.
2. Delete the request; where it was `invited`, withdraw its `eventSpeaker` notification (VTI-NTF-077); where it was `accepted`, take the speaker off the programme.
3. Audit the removal by reference (VTI-EVT-311).

Nothing this task records confers authority (VTI-EVT-002).

## Authorization

**A host of the request's event** (VTI-EVT-070). Never from a portal-held key (VTI-EVT-095).

## Definitions

`EventSpeakerId` — see [`event-session.schema.json`](../../../sessions/_shared/0.1/event-session.schema.json).

## Request

The event host (`issuer`) sends the community maintainer (`recipient`) a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### Example

```json
{
  "id": "urn:uuid:7a3e9c20-4b1d-4e6f-8a2c-917387000001",
  "type": "https://trusttasks.org/spec/vtc/events/speakers/remove/0.1#request",
  "issuer": "did:example:mary",
  "recipient": "did:example:community",
  "issuedAt": "2026-11-22T09:00:00Z",
  "payload": {
    "speakerId": "spk_AdaKeynoteSpeaker01"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:example:mary#key-1",
    "created": "2026-11-22T09:00:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z3ExampleProofValueNotReal"
  }
}
```

## Response

The community maintainer answers with a document of type `https://trusttasks.org/spec/vtc/events/speakers/remove/0.1#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)), never a `#response` document.

### Example — answered

```json
{
  "id": "urn:uuid:7a3e9c20-4b1d-4e6f-8a2c-917387900001",
  "type": "https://trusttasks.org/spec/vtc/events/speakers/remove/0.1#response",
  "issuer": "did:example:community",
  "recipient": "did:example:mary",
  "issuedAt": "2026-11-22T09:00:00Z",
  "threadId": "urn:uuid:7a3e9c20-4b1d-4e6f-8a2c-917387000001",
  "payload": {
    "ended": true
  }
}
```

## Security & Privacy

### Data carried

A request; that it ended.

### Correlation

The community maintainer's identifier scope is public: it is addressed by the public DID its members already know it by. Hosts are named by the identifiers they hold their membership under.

### Retention

**Transient**: the request is deleted.

### Consent/purpose

Keeping the programme accurate.
