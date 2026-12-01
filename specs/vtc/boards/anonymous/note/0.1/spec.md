---
slug: vtc/boards/anonymous/note
version: '0.1'
title: "VTC Boards — Anonymous — Note"
summary: "A registrant of an anonymous event attaches a note to the event's board, or to an idea on it, by an attestation carrying their registration's tag; the note is shown without an author."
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
  rationale: "Adds a note held by its tag; its author can withdraw it with vtc/boards/anonymous/withdraw. Nobody can change its text (VTI-BRD-021)."
exposure:
  discloses: metadata
  ingests: metadata
  actsAsSubject: false
  rationale: "In: a note and an attestation that names no member. Out: the note, shown without an author."
retention:
  class: durable
  rationale: "The note is a board record."
errorCodes:
- code: vtc/boards/anonymous/note:notFound
  meaning: "No board has this identifier whose audience is an event (VTI-EVT-250)."
  retryable: false
- code: vtc/boards/anonymous/note:notAnonymous
  meaning: "The board's audience is an event whose roster is not `anonymous`: use the board's ordinary task."
  retryable: false
- code: vtc/boards/anonymous/note:attestationInvalid
  meaning: "The attestation does not verify under the community's key, to the identity of the board's event, bound to this document (VTI-EVT-213, 214)."
  retryable: false
- code: vtc/boards/anonymous/note:attestationReplayed
  meaning: "This attestation was carried before (VTI-EVT-214)."
  retryable: false
- code: vtc/boards/anonymous/note:notGoing
  meaning: "No registration that is `going` on the board's event holds the attestation's tag (VTI-EVT-252)."
  retryable: false
- code: vtc/boards/anonymous/note:ideaNotFound
  meaning: "No idea on this board has this identifier."
  retryable: false
- code: vtc/boards/anonymous/note:boardClosed
  meaning: "The board is closed or archived (VTI-BRD-005)."
  retryable: false
- code: vtc/boards/anonymous/note:ideaWithdrawn
  meaning: "The idea is withdrawn (VTI-BRD-020)."
  retryable: false
- code: vtc/boards/anonymous/note:rateLimited
  meaning: "The tag added too many notes too recently; retry later (VTI-BRD-020)."
  retryable: true
knownImplementations:
  - https://github.com/OpenVTC/verifiable-trust-infrastructure
related:
- vtc/boards/anonymous/propose
- vtc/boards/anonymous/withdraw
- vtc/boards/notes/add
---
## Abstract

The **VTC Boards — Anonymous — Note** Trust Task attaches a note to a board whose audience is an `anonymous` event, or to an idea on it (VTI-EVT-250 – 252). The note carries a fresh attestation whose tag a registration that is `going` holds, and is shown without its author (VTI-EVT-251). It is never carried into any election (VTI-BRD-022).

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
5. Answer `ideaNotFound` for an idea not on this board; refuse on a closed or archived board (`boardClosed`) and on a withdrawn idea (`ideaWithdrawn`); bound the rate at which one tag adds notes (`rateLimited`) (VTI-BRD-020).
6. Store the note `visible` with a fresh `noteId`, keeping the tag beside it and nothing that identifies a member, and answer it with an `author` that has no member (`{}`). **MUST NOT** show the tag, or which ideas and notes share one, to anyone (VTI-EVT-252).
7. **MUST NOT** carry a note's text into any election, manifest, ballot or ballot box (VTI-BRD-022).

## Authorization

**The holder of a tag that a registration `going` on the board's event holds**, proven by a fresh attestation carrying it (VTI-EVT-252). The signer is a key made for this document and carries no standing.

## Definitions

- `EventPcsAttestation` — see [`event.schema.json`](../../../../events/_shared/0.4/event.schema.json).
- `Idea`, `Note`, `Author` — see [`board.schema.json`](../../../_shared/0.2/board.schema.json). A post made by this task is shown with an `Author` that has no member: `{}`.
- **Tag** — the value an attestation carries, determined by the member's key and the event's identity (VTI-EVT-213).

## Request

The registrant (one-time key) (`issuer`) sends the community maintainer (`recipient`) a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### Add a note anonymously

```json
{
  "id": "urn:uuid:3b7c2e10-8d4a-4f6b-9c1e-000000000707",
  "type": "https://trusttasks.org/spec/vtc/boards/anonymous/note/0.1#request",
  "issuer": "did:key:z6MkpTHR8VNsBxYAAWHut2Geadd9jSwuBV8xRoAnwWsdvktH",
  "recipient": "did:example:community",
  "issuedAt": "2026-12-01T19:05:00Z",
  "payload": {
    "boardId": "brd_CircleTopics2026",
    "ideaId": "ida_CardsWithoutNames01",
    "text": "Yes please — I would come to this.",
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
    "created": "2026-12-01T19:05:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z3ExampleProofValueNotReal"
  }
}
```

## Response

The community maintainer answers with a document of type `https://trusttasks.org/spec/vtc/boards/anonymous/note/0.1#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)), never a `#response` document.

### Added

```json
{
  "id": "urn:uuid:3b7c2e10-8d4a-4f6b-9c1e-000000000708",
  "type": "https://trusttasks.org/spec/vtc/boards/anonymous/note/0.1#response",
  "issuer": "did:example:community",
  "recipient": "did:key:z6MkpTHR8VNsBxYAAWHut2Geadd9jSwuBV8xRoAnwWsdvktH",
  "issuedAt": "2026-12-01T19:05:01Z",
  "threadId": "urn:uuid:3b7c2e10-8d4a-4f6b-9c1e-000000000707",
  "payload": {
    "note": {
      "noteId": "bnt_AnonymousNote0001",
      "boardId": "brd_CircleTopics2026",
      "ideaId": "ida_CardsWithoutNames01",
      "author": {},
      "text": "Yes please — I would come to this.",
      "createdAt": "2026-12-01T19:05:01Z",
      "state": "visible"
    }
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:example:community#key-1",
    "created": "2026-12-01T19:05:01Z",
    "proofPurpose": "authentication",
    "proofValue": "z3ExampleProofValueNotReal"
  }
}
```

## Security & Privacy

### Data carried

In: the board, the note and an attestation. Out: the note without an author. No member identifier travels in either direction.

### Correlation

The document is signed by a key made for it alone (VTI-EVT-214) and SHOULD reach the community over a connection that does not identify the member, after a pause. The tag is the registration's, unlinkable to the member or to their tag at any other event; the community shows neither it nor which posts share it (VTI-EVT-252).

### Retention

**Durable** as any note. The community keeps the tag beside the post only to hold the registration to the board's limits and to let the post be withdrawn by the same tag, and the attestation's binding only as long as it needs to refuse a replay.

### Consent/purpose

A board's notes are how its audience says what it thinks of an idea; on an anonymous event, saying so must not undo the roster's promise (VTI-EVT-251).
