---
slug: vtc/events/speakers/accept
version: '0.1'
title: "VTC Events — Speakers — Accept"
summary: "A party asked to speak at a session accepts, signed as the identifier they were asked to speak as, and gives the name the programme shows."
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
  rationale: "Only the party themselves may agree to be named as a speaker; an unattributable request gets nothing (VTI-EVT-305)."
issuedAtRequirement:
  requirement: REQUIRED
  rationale: "Consequential, so SPEC §7.3 item 17 sets REQUIRED as the floor; a replay would put a name back on a programme."
sideEffects:
  level: mutating
  rationale: "Names the party on the programme, by the name they give and the identifier they accepted as."
exposure:
  discloses: metadata
  ingests: metadata
  actsAsSubject: true
  rationale: "In: a request and a name. Out: the request, accepted; the name and identifier on the programme."
retention:
  class: durable
  rationale: "Kept as the event is kept (VTI-EVT-090)."
errorCodes:
- code: vtc/events/speakers/accept:eventsOff
  meaning: "The community has events turned off (VTI-EVT-007)."
  retryable: false
- code: vtc/events/speakers/accept:notFound
  meaning: "No request by this identifier exists, or it was not made to the signer (VTI-EVT-305)."
  retryable: false
- code: vtc/events/speakers/accept:sessionCancelled
  meaning: "The session, or its event, is cancelled."
  retryable: false
knownImplementations:
  - https://github.com/OpenVTC/verifiable-trust-infrastructure
related:
- vtc/events/speakers/appoint
- vtc/events/speakers/decline
- vtc/events/sessions/show
---

## Abstract

The **VTC Events — Speakers — Accept** Trust Task: a party asked to speak at a session accepts (VTI-EVT-305). The request MUST be signed as the identifier the hosts named — never by a host, never by a member portal's delegated key — and gives the name the programme shows. A persona speaks as the persona; nothing links it to any member (VTI-EVT-305).

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

It implements VTI-EVT-305 – 307 of the VTI Community Events chapter (Sessions); the design is recorded in the VTC events design note (Verifiable Trust Infrastructure, `docs/05-design-notes/vtc-events.md`), phase 9, decisions 22 – 24.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** (the community) **MUST**:

1. Answer `notFound` alike for a request that does not exist and one not made to the signer, signed as the identifier the request names; never accept on anyone else's behalf, and refuse a document signed by a member portal's delegated key (VTI-EVT-095, 305).
2. Refuse a cancelled session or event (`sessionCancelled`).
3. Mark the request `accepted` with the time and `displayName`, and name the party on the programme by `displayName` and the identifier; a repeat answers `changed: false` and MAY change the name.
4. Release the session's access details — or the event's, where the session has none — to the speaker for the session (VTI-EVT-302).
5. Withdraw nothing for the `eventSpeaker` notification: it lapses on the party's own answer (VTI-NTF-077). Audit the acceptance by reference (VTI-EVT-311).

Nothing this task records confers authority (VTI-EVT-002).

## Authorization

**The party the request names, signed as that identifier** (VTI-EVT-305). Never from a portal-held key (VTI-EVT-095).

## Definitions

`EventSpeakerId`, `EventSpeakerDisplayName`, `EventSpeaker` — see [`event-session.schema.json`](../../../sessions/_shared/0.1/event-session.schema.json).

## Request

The speaker (`issuer`) sends the community maintainer (`recipient`) a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### Example — Ada accepts as her persona

```json
{
  "id": "urn:uuid:7a3e9c20-4b1d-4e6f-8a2c-735119000001",
  "type": "https://trusttasks.org/spec/vtc/events/speakers/accept/0.1#request",
  "issuer": "did:example:ada-persona",
  "recipient": "did:example:community",
  "issuedAt": "2026-11-21T08:00:00Z",
  "payload": {
    "speakerId": "spk_AdaKeynoteSpeaker01",
    "displayName": "Ada"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:example:ada-persona#key-1",
    "created": "2026-11-21T08:00:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z3ExampleProofValueNotReal"
  }
}
```

## Response

The community maintainer answers with a document of type `https://trusttasks.org/spec/vtc/events/speakers/accept/0.1#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)), never a `#response` document.

### Example — answered

```json
{
  "id": "urn:uuid:7a3e9c20-4b1d-4e6f-8a2c-735119900001",
  "type": "https://trusttasks.org/spec/vtc/events/speakers/accept/0.1#response",
  "issuer": "did:example:community",
  "recipient": "did:example:ada-persona",
  "issuedAt": "2026-11-21T08:00:00Z",
  "threadId": "urn:uuid:7a3e9c20-4b1d-4e6f-8a2c-735119000001",
  "payload": {
    "speaker": {
      "speakerId": "spk_AdaKeynoteSpeaker01",
      "sessionId": "ses_KeynoteOpeningTalk01",
      "eventId": "evt_SummitDecember2026Day1",
      "identifier": "did:example:ada-persona",
      "state": "accepted",
      "invitedAt": "2026-11-20T10:00:00Z",
      "displayName": "Ada",
      "acceptedAt": "2026-11-21T08:00:00Z"
    },
    "changed": true
  }
}
```

## Security & Privacy

### Data carried

A request and a display name; the request, accepted.

### Correlation

The speaker signs as the identifier the hosts named — a persona's where they chose one — so accepting links nothing to any other identifier of theirs.

### Retention

**Durable**, as the event is kept (VTI-EVT-090).

### Consent/purpose

The speaker's own agreement to be named on a programme, under the name they give.
