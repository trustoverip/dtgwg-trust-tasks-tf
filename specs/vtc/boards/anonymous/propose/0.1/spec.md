---
slug: vtc/boards/anonymous/propose
version: '0.1'
title: "VTC Boards — Anonymous — Propose"
summary: "A registrant of an anonymous event proposes an idea on the event's board by an attestation carrying their registration's tag; the idea is shown without an author."
status: draft
targetFrameworkVersion: 0.6.0
category: governance
keywords:
- vtc
- boards
- events
- pcs
- zero-knowledge
- privacy
parties:
- role: "registrant (one-time key)"
  requirement: REQUIRED
  member: issuer
  identifierScope: pairwise
- role: "community maintainer"
  requirement: REQUIRED
  member: recipient
  identifierScope: public
proofRequirement:
  requirement: REQUIRED
  rationale: "The document is signed by a key made for it alone, so the proof binds the attestation to this document (VTI-EVT-214) rather than to a member."
issuedAtRequirement:
  requirement: REQUIRED
  rationale: "Consequential, so SPEC §7.3 item 17 sets REQUIRED as the floor: a replay could only be absorbed inside a bounded window."
sideEffects:
  level: mutating
  rationale: "Adds an idea held by its tag; its proposer can withdraw it with vtc/boards/anonymous/withdraw."
exposure:
  discloses: metadata
  ingests: metadata
  actsAsSubject: false
  rationale: "In: an idea and an attestation that names no member. Out: the idea, shown without an author."
retention:
  class: durable
  rationale: "The idea is a board record."
errorCodes:
- code: vtc/boards/anonymous/propose:notFound
  meaning: "No board has this identifier whose audience is an event (VTI-EVT-250)."
  retryable: false
- code: vtc/boards/anonymous/propose:notAnonymous
  meaning: "The board's audience is an event whose roster is not `anonymous`: use the board's ordinary task."
  retryable: false
- code: vtc/boards/anonymous/propose:attestationInvalid
  meaning: "The attestation does not verify under the community's key, to the identity of the board's event, bound to this document (VTI-EVT-213, 214)."
  retryable: false
- code: vtc/boards/anonymous/propose:attestationReplayed
  meaning: "This attestation was carried before (VTI-EVT-214)."
  retryable: false
- code: vtc/boards/anonymous/propose:notGoing
  meaning: "No registration that is `going` on the board's event holds the attestation's tag (VTI-EVT-252)."
  retryable: false
- code: vtc/boards/anonymous/propose:proposalsClosed
  meaning: "The board is not taking proposals: outside its proposal window, or closed (VTI-BRD-010)."
  retryable: false
- code: vtc/boards/anonymous/propose:limitReached
  meaning: "The tag already has the board's `maxIdeasPerMember` ideas that are not withdrawn or declined (VTI-BRD-010, VTI-EVT-252)."
  retryable: false
- code: vtc/boards/anonymous/propose:topicUnknown
  meaning: "The board states topics and `topic` is not one of them, or omits `topic`."
  retryable: false
- code: vtc/boards/anonymous/propose:formatUnknown
  meaning: "The board states formats and `format` is not one of them, or omits `format`."
  retryable: false
knownImplementations:
  - https://github.com/OpenVTC/verifiable-trust-infrastructure
related:
- vtc/boards/anonymous/note
- vtc/boards/anonymous/withdraw
- vtc/boards/ideas/propose
- vtc/events/anonymous/register
---
## Abstract

The **VTC Boards — Anonymous — Propose** Trust Task proposes an idea on a board whose audience is an `anonymous` event (VTI-EVT-250 – 252). The proposal carries a fresh attestation whose tag a registration that is `going` holds; the idea is shown to everyone, the hosts included, without its author (VTI-EVT-251).

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

It implements VTI-EVT-251 and VTI-EVT-252 of the VTI Community Events chapter over the Community Boards chapter (VTI-BRD-010 – 022); the design is recorded in the VTC events design note (Verifiable Trust Infrastructure, `docs/05-design-notes/vtc-events.md`), phase 6.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** (the community) **MUST**:

1. Accept the document from any signer — it is signed by a key made for it alone (VTI-EVT-214) — and charge it to the operation budget for senders without standing. **MUST NOT** take it from a key the community knows as a member's (VTI-EVT-252).
2. Answer `notFound` for a board that does not exist or whose audience is not an event; refuse with `notAnonymous` a board whose audience is an event whose roster is not `anonymous` — post there with the board's ordinary tasks.
3. Verify the attestation as vtc/events/anonymous/register does, to the identity of the board's event, bound to that event, this task's name, the document's `id` and its signer (VTI-EVT-213, 214), before anything else; refuse `attestationInvalid` or `attestationReplayed` as their meanings state.
4. Refuse with `notGoing` unless a registration that is `going` on the board's event holds the attestation's tag.
5. Refuse outside the proposal window or on a closed or archived board (`proposalsClosed`), beyond the board's limit counted per tag (`limitReached`), and a topic or format the board does not state where it states them (`topicUnknown`, `formatUnknown`) (VTI-BRD-010).
6. Store the idea `proposed` with a fresh `ideaId`, keeping the tag beside it and nothing that identifies a member, and answer it with a `proposer` that has no member (`{}`). **MUST NOT** show the tag, or which ideas and notes share one, to anyone (VTI-EVT-252).
7. Audit the proposal by idea, never by tag or member (VTI-EVT-091).

## Authorization

**The holder of a tag that a registration `going` on the board's event holds**, proven by a fresh attestation carrying it (VTI-EVT-252). The signer is a key made for this document and carries no standing.

## Definitions

- `EventPcsAttestation` — see [`event.schema.json`](../../../../events/_shared/0.4/event.schema.json).
- `Idea`, `Note`, `Author` — see [`board.schema.json`](../../../_shared/0.2/board.schema.json). A post made by this task is shown with an `Author` that has no member: `{}`.
- **Tag** — the value an attestation carries, determined by the member's key and the event's identity (VTI-EVT-213).

## Request

The registrant (one-time key) (`issuer`) sends the community maintainer (`recipient`) a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### Propose an idea anonymously

```json
{
  "id": "urn:uuid:3b7c2e10-8d4a-4f6b-9c1e-000000000705",
  "type": "https://trusttasks.org/spec/vtc/boards/anonymous/propose/0.1#request",
  "issuer": "did:key:z6MkpTHR8VNsBxYAAWHut2Geadd9jSwuBV8xRoAnwWsdvktH",
  "recipient": "did:example:community",
  "issuedAt": "2026-12-01T19:00:00Z",
  "payload": {
    "boardId": "brd_CircleTopics2026",
    "title": "Coping with the holidays",
    "description": "Sharing what helps when the season is hard.",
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
    "created": "2026-12-01T19:00:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z3ExampleProofValueNotReal"
  }
}
```

## Response

The community maintainer answers with a document of type `https://trusttasks.org/spec/vtc/boards/anonymous/propose/0.1#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)), never a `#response` document.

### Proposed

```json
{
  "id": "urn:uuid:3b7c2e10-8d4a-4f6b-9c1e-000000000706",
  "type": "https://trusttasks.org/spec/vtc/boards/anonymous/propose/0.1#response",
  "issuer": "did:example:community",
  "recipient": "did:key:z6MkpTHR8VNsBxYAAWHut2Geadd9jSwuBV8xRoAnwWsdvktH",
  "issuedAt": "2026-12-01T19:00:01Z",
  "threadId": "urn:uuid:3b7c2e10-8d4a-4f6b-9c1e-000000000705",
  "payload": {
    "idea": {
      "ideaId": "ida_CardsWithoutNames01",
      "boardId": "brd_CircleTopics2026",
      "state": "proposed",
      "title": "Coping with the holidays",
      "description": "Sharing what helps when the season is hard.",
      "proposer": {},
      "proposedAt": "2026-12-01T19:00:01Z",
      "noteCount": 0
    }
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:example:community#key-1",
    "created": "2026-12-01T19:00:01Z",
    "proofPurpose": "authentication",
    "proofValue": "z3ExampleProofValueNotReal"
  }
}
```

## Security & Privacy

### Data carried

In: the board, the idea and an attestation (a tag, a re-randomised class credential and a proof). Out: the idea without an author. No member identifier travels in either direction.

### Correlation

The document is signed by a key made for it alone (VTI-EVT-214) and SHOULD reach the community over a connection that does not identify the member, after a pause. The tag is the registration's, unlinkable to the member or to their tag at any other event; the community shows neither it nor which posts share it (VTI-EVT-252).

### Retention

**Durable** as any idea. The community keeps the tag beside the post only to hold the registration to the board's limits and to let the post be withdrawn by the same tag, and the attestation's binding only as long as it needs to refuse a replay.

### Consent/purpose

A proposer changes an idea posted so by withdrawing it and proposing another (VTI-EVT-252).
