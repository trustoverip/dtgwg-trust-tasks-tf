---
slug: vtc/events/speakers/appoint
version: '0.1'
title: "VTC Events — Speakers — Appoint"
summary: "An event's hosts ask a party to speak at a session, naming the identifier they are to speak as; the party is named on the programme only once they accept."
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
  rationale: "Asking someone to speak is a host's act; the request must be attributable after the transport has closed."
issuedAtRequirement:
  requirement: REQUIRED
  rationale: "Consequential, so SPEC §7.3 item 17 sets REQUIRED as the floor: a replay could only be absorbed inside a bounded window."
sideEffects:
  level: mutating
  rationale: "Records the request and notifies the party (VTI-NTF-077); names nobody on the programme."
exposure:
  discloses: metadata
  ingests: metadata
  actsAsSubject: false
  rationale: "In: a session and an identifier. Out: the request, to the hosts; to the party, an `eventSpeaker` notification that carries nothing of the session."
retention:
  class: durable
  rationale: "Kept until the party answers or the request is removed, then as the event is kept (VTI-EVT-090)."
errorCodes:
- code: vtc/events/speakers/appoint:eventsOff
  meaning: "The community has events turned off (VTI-EVT-007)."
  retryable: false
- code: vtc/events/speakers/appoint:notFound
  meaning: "No session by this identifier exists, or the caller may not see its event (VTI-EVT-023)."
  retryable: false
- code: vtc/events/speakers/appoint:sessionCancelled
  meaning: "The session, or its event, is cancelled."
  retryable: false
- code: vtc/events/speakers/appoint:alreadyAsked
  meaning: "The session already has a request for this identifier."
  retryable: false
- code: vtc/events/speakers/appoint:tooManySpeakers
  meaning: "The session already has ten requests, invited or accepted (VTI-EVT-305)."
  retryable: false
knownImplementations:
  - https://github.com/OpenVTC/verifiable-trust-infrastructure
related:
- vtc/events/speakers/accept
- vtc/events/speakers/decline
- vtc/events/speakers/remove
- vtc/events/speakers/list
---

## Abstract

The **VTC Events — Speakers — Appoint** Trust Task asks a party to speak at a session (VTI-EVT-305, 306): a host names the identifier the party is to speak as — the identifier they hold their membership under, a persona's identifier, or a guest's own — and the community records the request and notifies that identifier with an `eventSpeaker` notification (VTI-NTF-077). Nobody is named on the programme until the party accepts by their own signed request.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

It implements VTI-EVT-305 – 307 of the VTI Community Events chapter (Sessions); the design is recorded in the VTC events design note (Verifiable Trust Infrastructure, `docs/05-design-notes/vtc-events.md`), phase 9, decisions 22 – 24.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** (the community) **MUST**:

1. Refuse a caller who is not a host of the session's event (VTI-EVT-070) with `permissionDenied`, and refuse a document signed by a member portal's delegated key (VTI-EVT-095); answer `notFound` for a session whose event the caller may not see.
2. Refuse a cancelled session or event (`sessionCancelled`), a second request for the same identifier (`alreadyAsked`) and an eleventh (`tooManySpeakers`).
3. Record the request `invited`, show it to the event's hosts and to the party alone, and name nobody on the programme (VTI-EVT-305).
4. Notify the identifier with an `eventSpeaker` notification (VTI-NTF-077), recorded before it is sent.
5. Audit the request by reference (VTI-EVT-311).

Nothing this task records confers authority (VTI-EVT-002).

## Authorization

**A host of the session's event** (VTI-EVT-070). Never from a portal-held key (VTI-EVT-095).

## Definitions

`EventSessionId`, `EventSpeaker` — see [`event-session.schema.json`](../../../sessions/_shared/0.1/event-session.schema.json).

## Request

The event host (`issuer`) sends the community maintainer (`recipient`) a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### Example — ask Ada to give the keynote

```json
{
  "id": "urn:uuid:7a3e9c20-4b1d-4e6f-8a2c-887712000001",
  "type": "https://trusttasks.org/spec/vtc/events/speakers/appoint/0.1#request",
  "issuer": "did:example:mary",
  "recipient": "did:example:community",
  "issuedAt": "2026-11-20T10:00:00Z",
  "payload": {
    "sessionId": "ses_KeynoteOpeningTalk01",
    "identifier": "did:example:ada-persona"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:example:mary#key-1",
    "created": "2026-11-20T10:00:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z3ExampleProofValueNotReal"
  }
}
```

## Response

The community maintainer answers with a document of type `https://trusttasks.org/spec/vtc/events/speakers/appoint/0.1#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)), never a `#response` document.

### Example — answered

```json
{
  "id": "urn:uuid:7a3e9c20-4b1d-4e6f-8a2c-887712900001",
  "type": "https://trusttasks.org/spec/vtc/events/speakers/appoint/0.1#response",
  "issuer": "did:example:community",
  "recipient": "did:example:mary",
  "issuedAt": "2026-11-20T10:00:00Z",
  "threadId": "urn:uuid:7a3e9c20-4b1d-4e6f-8a2c-887712000001",
  "payload": {
    "speaker": {
      "speakerId": "spk_AdaKeynoteSpeaker01",
      "sessionId": "ses_KeynoteOpeningTalk01",
      "eventId": "evt_SummitDecember2026Day1",
      "identifier": "did:example:ada-persona",
      "state": "invited",
      "invitedAt": "2026-11-20T10:00:00Z"
    }
  }
}
```

## Security & Privacy

### Data carried

A session and an identifier; the request.

### Correlation

The community maintainer's identifier scope is public: it is addressed by the public DID its members already know it by. Hosts are named by the identifiers they hold their membership under.

### Retention

**Durable** until answered or removed, then as the event is kept.

### Consent/purpose

Nobody is named as speaking without having said so themselves (VTI-EVT-305).
