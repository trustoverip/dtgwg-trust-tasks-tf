---
slug: vtc/events/speakers/list
version: '0.1'
title: "VTC Events — Speakers — List"
summary: "An event's hosts list the requests that parties speak at its sessions; a party lists the requests made to the identifier they sign as."
status: draft
targetFrameworkVersion: 0.6.0
category: governance
keywords:
- vtc
- events
- sessions
- speakers
parties:
- role: "reader"
  requirement: REQUIRED
  member: issuer
  identifierScope: any
- role: "community maintainer"
  requirement: REQUIRED
  member: recipient
  identifierScope: public
proofRequirement:
  requirement: REQUIRED
  rationale: "What the reader sees depends on who asks: an event's hosts see its requests; a party sees its own."
issuedAtRequirement:
  requirement: REQUIRED
  rationale: "A read whose answer depends on who asks and when; a bounded window keeps a captured request from being replayed later."
sideEffects:
  level: none
  rationale: "Reads requests; changes nothing."
exposure:
  discloses: metadata
  ingests: none
  actsAsSubject: false
  rationale: "In: an event, or `mine`. Out: the requests the reader may see."
retention:
  class: transient
  rationale: "Nothing is stored."
errorCodes:
- code: vtc/events/speakers/list:eventsOff
  meaning: "The community has events turned off (VTI-EVT-007)."
  retryable: false
- code: vtc/events/speakers/list:notFound
  meaning: "No event by this identifier exists, or the caller may not see it (VTI-EVT-023)."
  retryable: false
knownImplementations:
  - https://github.com/OpenVTC/verifiable-trust-infrastructure
related:
- vtc/events/speakers/appoint
- vtc/events/speakers/accept
---

## Abstract

The **VTC Events — Speakers — List** Trust Task answers requests that parties speak (VTI-EVT-305): with `eventId`, every request for that event's sessions to its hosts, and its accepted speakers to anyone who may see the event; with `mine`, every request made to the identifier the caller signs as, across the community's events, so a party finds what they were asked.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

It implements VTI-EVT-305 – 306 of the VTI Community Events chapter (Sessions); the design is recorded in the VTC events design note (Verifiable Trust Infrastructure, `docs/05-design-notes/vtc-events.md`), phase 9, decisions 22 – 24.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** (the community) **MUST**:

1. Take exactly one of `eventId` and `mine`.
2. With `eventId`: answer `notFound` for an event the caller may not see; answer every request, invited and accepted, to the event's hosts, and only accepted speakers to anyone else.
3. With `mine`: answer the requests made to the identifier the document is signed as, and nothing of anyone else's; never answer `mine` to a document signed by a member portal's delegated key on another identifier's behalf.
4. Answer at most `limit` (default 50), with a cursor.

Nothing this task records confers authority (VTI-EVT-002).

## Authorization

**With `eventId`, anyone who may see the event** (VTI-EVT-020, 023); the full view to its hosts. **With `mine`, the party themselves.**

## Definitions

`EventSpeaker` — see [`event-session.schema.json`](../../../sessions/_shared/0.1/event-session.schema.json). `EventId` — see [`event.schema.json`](../../../_shared/0.5/event.schema.json).

## Request

The reader (`issuer`) sends the community maintainer (`recipient`) a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### Example — what was I asked?

```json
{
  "id": "urn:uuid:7a3e9c20-4b1d-4e6f-8a2c-370042000001",
  "type": "https://trusttasks.org/spec/vtc/events/speakers/list/0.1#request",
  "issuer": "did:example:ada-persona",
  "recipient": "did:example:community",
  "issuedAt": "2026-11-20T12:00:00Z",
  "payload": {
    "mine": true
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:example:ada-persona#key-1",
    "created": "2026-11-20T12:00:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z3ExampleProofValueNotReal"
  }
}
```

## Response

The community maintainer answers with a document of type `https://trusttasks.org/spec/vtc/events/speakers/list/0.1#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)), never a `#response` document.

### Example — answered

```json
{
  "id": "urn:uuid:7a3e9c20-4b1d-4e6f-8a2c-370042900001",
  "type": "https://trusttasks.org/spec/vtc/events/speakers/list/0.1#response",
  "issuer": "did:example:community",
  "recipient": "did:example:ada-persona",
  "issuedAt": "2026-11-20T12:00:00Z",
  "threadId": "urn:uuid:7a3e9c20-4b1d-4e6f-8a2c-370042000001",
  "payload": {
    "items": [
      {
        "speakerId": "spk_AdaKeynoteSpeaker01",
        "sessionId": "ses_KeynoteOpeningTalk01",
        "eventId": "evt_SummitDecember2026Day1",
        "identifier": "did:example:ada-persona",
        "state": "invited",
        "invitedAt": "2026-11-20T10:00:00Z"
      }
    ]
  }
}
```

## Security & Privacy

### Data carried

An event or `mine`; requests.

### Correlation

The community maintainer's identifier scope is public: it is addressed by the public DID its members already know it by. Hosts are named by the identifiers they hold their membership under.

### Retention

**Transient**: nothing is stored.

### Consent/purpose

A party learns what they were asked; nobody else sees a request they did not make or answer.
