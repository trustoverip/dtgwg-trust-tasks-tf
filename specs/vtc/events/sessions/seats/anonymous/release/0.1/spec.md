---
slug: vtc/events/sessions/seats/anonymous/release
version: '0.1'
title: "VTC Events — Sessions — Seats — Anonymous — Release"
summary: "A registrant of an anonymous event gives up their seat in a session by an attestation carrying their registration's tag."
status: draft
targetFrameworkVersion: 0.6.0
category: governance
keywords:
- vtc
- events
- sessions
- seats
- anonymous
- zero-knowledge
parties:
- role: "registrant (by a key made for this document alone)"
  requirement: REQUIRED
  member: issuer
  identifierScope: pairwise
- role: "community maintainer"
  requirement: REQUIRED
  member: recipient
  identifierScope: public
proofRequirement:
  requirement: REQUIRED
  rationale: "The document is signed by a key made for it alone, which the attestation is bound to (VTI-EVT-214); the proof binds the request to the attestation, never to a member."
issuedAtRequirement:
  requirement: REQUIRED
  rationale: "Consequential, so SPEC §7.3 item 17 sets REQUIRED as the floor; the attestation is also refused when carried before (VTI-EVT-214)."
sideEffects:
  level: mutating
  rationale: "Frees the seat."
exposure:
  discloses: metadata
  ingests: metadata
  actsAsSubject: false
  rationale: "In: a session and an attestation that names no member. Out: the session with the tag's seat; to the hosts, a count alone (VTI-EVT-310)."
retention:
  class: transient
  rationale: "The seat is deleted."
errorCodes:
- code: vtc/events/sessions/seats/anonymous/release:eventsOff
  meaning: "The community has events turned off (VTI-EVT-007)."
  retryable: false
- code: vtc/events/sessions/seats/anonymous/release:notFound
  meaning: "No session by this identifier exists, or the caller may not see its event (VTI-EVT-023)."
  retryable: false
- code: vtc/events/sessions/seats/anonymous/release:notAnonymous
  meaning: "The event's roster is not `anonymous`: use vtc/events/sessions/seats/reserve or release."
  retryable: false
- code: vtc/events/sessions/seats/anonymous/release:attestationInvalid
  meaning: "The attestation does not verify under the community's key, to this event's identity, bound to this document (VTI-EVT-213, 214)."
  retryable: false
- code: vtc/events/sessions/seats/anonymous/release:classNotInAudience
  meaning: "The attestation's class is not a live class of the event's audience in the current period (VTI-EVT-213)."
  retryable: false
- code: vtc/events/sessions/seats/anonymous/release:attestationReplayed
  meaning: "This attestation was carried before (VTI-EVT-214)."
  retryable: false
- code: vtc/events/sessions/seats/anonymous/release:signerKnown
  meaning: "The document is signed by a key the community knows as a member's, a persona's or a guest's; an anonymous seat is asked for by a key made for the document alone (VTI-EVT-214)."
  retryable: false
knownImplementations:
  - https://github.com/OpenVTC/verifiable-trust-infrastructure
related:
- vtc/events/sessions/seats/release
- vtc/events/anonymous/register
- vta/pcs/member/attest
---

## Abstract

The **VTC Events — Sessions — Seats — Anonymous — Release** Trust Task: on an event whose roster is `anonymous`, a registrant's agent releases a seat in a session by a fresh attestation to the event's identity whose tag is the registration's (VTI-EVT-213 – 215, 309), in a document signed by a key made for it alone. The member's agent makes it with vta/pcs/member/attest (`seatRelease`), and the client sends it from a connection that does not identify the member (VTI-EVT-214).

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

It implements VTI-EVT-308 – 311 of the VTI Community Events chapter (Sessions); the design is recorded in the VTC events design note (Verifiable Trust Infrastructure, `docs/05-design-notes/vtc-events.md`), phase 9, decisions 22 – 24.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** (the community) **MUST**:

1. Answer `notFound` for a session that does not exist; refuse an event whose roster is not `anonymous` (`notAnonymous`).
2. Verify the attestation as vtc/events/anonymous/register verifies one: under the community's key, to this event's identity, bound to this document's `id`, type and signer, for a live class of the event's audience, never carried before (`attestationInvalid`, `classNotInAudience`, `attestationReplayed`), in a document signed by a key the community does not know as a member's, a persona's or a guest's (`signerKnown`) (VTI-EVT-213, 214).
3. Delete the seat the registration the tag holds has in the session; where it holds none, answer `changed: false`.
4. Show the hosts a count of seats taken and nothing that tells which registration holds one (VTI-EVT-310); never show the tag.
5. Audit by the session's reference alone, never the tag (VTI-EVT-311), and charge the request to the bounds for senders without standing (VTI-TRN-029).

Nothing this task records confers authority (VTI-EVT-002).

## Authorization

**The holder of a `going` registration to the event, proven by an attestation carrying its tag** (VTI-EVT-215, 309). Nothing else identifies the caller.

## Definitions

`EventSessionId`, `EventSession` — see [`event-session.schema.json`](../../../../_shared/0.1/event-session.schema.json). `EventPcsAttestation` — see [`event.schema.json`](../../../../../_shared/0.5/event.schema.json).

## Request

The registrant (by a key made for this document alone) (`issuer`) sends the community maintainer (`recipient`) a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### Example

```json
{
  "id": "urn:uuid:7a3e9c20-4b1d-4e6f-8a2c-923909000001",
  "type": "https://trusttasks.org/spec/vtc/events/sessions/seats/anonymous/release/0.1#request",
  "issuer": "did:key:z6MkpTHR8VNsBxYAAWHut2Geadd9jSwuBV8xRoAnwWsdvktH",
  "recipient": "did:example:community",
  "issuedAt": "2026-12-05T18:05:00Z",
  "payload": {
    "sessionId": "ses_RustWorkshopRoomB001",
    "attestation": {
      "suite": "pcs-bls12-381-v1",
      "attestation": "z3u2en7t5LR2WJQ2YcVPYa1XxYz8XoJ7v1q5pFh3pE6Kp6uJmKq9ZcN2",
      "tag": "zQ3shVc2UkAfJCdc1TR8E66J85h48P19mxcSvquTzPSnSqgxS",
      "classLabel": "member/2026-12"
    }
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:key:z6MkpTHR8VNsBxYAAWHut2Geadd9jSwuBV8xRoAnwWsdvktH#z6MkpTHR8VNsBxYAAWHut2Geadd9jSwuBV8xRoAnwWsdvktH",
    "created": "2026-12-05T18:05:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z3ExampleProofValueNotReal"
  }
}
```

## Response

The community maintainer answers with a document of type `https://trusttasks.org/spec/vtc/events/sessions/seats/anonymous/release/0.1#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)), never a `#response` document.

### Example — answered

```json
{
  "id": "urn:uuid:7a3e9c20-4b1d-4e6f-8a2c-923909900001",
  "type": "https://trusttasks.org/spec/vtc/events/sessions/seats/anonymous/release/0.1#response",
  "issuer": "did:example:community",
  "recipient": "did:key:z6MkpTHR8VNsBxYAAWHut2Geadd9jSwuBV8xRoAnwWsdvktH",
  "issuedAt": "2026-12-05T18:05:00Z",
  "threadId": "urn:uuid:7a3e9c20-4b1d-4e6f-8a2c-923909000001",
  "payload": {
    "session": {
      "sessionId": "ses_RustWorkshopRoomB001",
      "eventId": "evt_SummitDecember2026Day1",
      "title": "Hands-on: a Trust Task in an afternoon",
      "track": "Workshops",
      "startsAfterMinutes": 240,
      "durationMinutes": 90,
      "startsAt": "2026-12-12T13:00:00Z",
      "endsAt": "2026-12-12T14:30:00Z",
      "placeSummary": "Room B",
      "attachmentIds": [
        "att_SummitWorkshopRoom01"
      ],
      "status": "scheduled",
      "speakers": [],
      "seats": {
        "capacity": 20,
        "taken": {
          "exact": 12
        },
        "mine": false
      },
      "createdAt": "2026-11-20T09:05:00Z",
      "updatedAt": "2026-11-20T09:05:00Z"
    },
    "changed": true
  }
}
```

## Security & Privacy

### Data carried

A session and an attestation naming no member; the session.

### Correlation

Signed by a key made for this document alone and sent from a connection that does not identify the member (VTI-EVT-214); the tag is the registration's at this event only and links to nothing at any other (VTI-EVT-213).

### Retention

**Transient**: the seat is deleted.

### Consent/purpose

Keeping a place in a session with limited room at an event where nobody, the hosts included, learns who registered (VTI-EVT-210).
