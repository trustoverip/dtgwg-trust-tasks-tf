---
slug: vtc/boards/anonymous/withdraw
version: '0.1'
title: "VTC Boards — Anonymous — Withdraw"
summary: "The author of an idea or note posted anonymously withdraws it by a fresh attestation carrying the same tag."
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
- role: "author (one-time key)"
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
  rationale: "Withdraws an idea or a note; a withdrawn note's text is shown to nobody but the board's facilitators (VTI-BRD-021)."
exposure:
  discloses: metadata
  ingests: metadata
  actsAsSubject: false
  rationale: "In: a post and an attestation that names no member. Out: the post, withdrawn."
retention:
  class: durable
  rationale: "The withdrawn post stays a board record."
errorCodes:
- code: vtc/boards/anonymous/withdraw:notFound
  meaning: "No board has this identifier whose audience is an event (VTI-EVT-250)."
  retryable: false
- code: vtc/boards/anonymous/withdraw:notAnonymous
  meaning: "The board's audience is an event whose roster is not `anonymous`: use the board's ordinary task."
  retryable: false
- code: vtc/boards/anonymous/withdraw:attestationInvalid
  meaning: "The attestation does not verify under the community's key, to the identity of the board's event, bound to this document (VTI-EVT-213, 214)."
  retryable: false
- code: vtc/boards/anonymous/withdraw:attestationReplayed
  meaning: "This attestation was carried before (VTI-EVT-214)."
  retryable: false
- code: vtc/boards/anonymous/withdraw:ideaNotFound
  meaning: "No idea posted anonymously on this board has this identifier."
  retryable: false
- code: vtc/boards/anonymous/withdraw:noteNotFound
  meaning: "No note posted anonymously on this board has this identifier."
  retryable: false
- code: vtc/boards/anonymous/withdraw:notAuthor
  meaning: "The attestation's tag is not the one the post was made with (VTI-BRD-012, VTI-BRD-021)."
  retryable: false
- code: vtc/boards/anonymous/withdraw:notProposed
  meaning: "The idea is no longer `proposed`, or is being opened (VTI-BRD-012)."
  retryable: false
- code: vtc/boards/anonymous/withdraw:alreadyWithdrawn
  meaning: "The note is already withdrawn."
  retryable: false
knownImplementations:
  - https://github.com/OpenVTC/verifiable-trust-infrastructure
related:
- vtc/boards/anonymous/propose
- vtc/boards/anonymous/note
- vtc/boards/ideas/withdraw
- vtc/boards/notes/withdraw
---
## Abstract

The **VTC Boards — Anonymous — Withdraw** Trust Task withdraws an idea or a note posted with vtc/boards/anonymous/propose or vtc/boards/anonymous/note, on proof that the withdrawer holds the tag the post was made with (VTI-EVT-252, VTI-BRD-012, VTI-BRD-021).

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
4. Accept exactly one of `ideaId` and `noteId`; answer `ideaNotFound` or `noteNotFound` for a post on this board that was not made anonymously or does not exist.
5. Refuse with `notAuthor` unless the attestation's tag is the one kept beside the post. The registration need not still be `going`: a registrant who has withdrawn may still withdraw what they wrote.
6. For an idea, refuse with `notProposed` unless it is `proposed` and not being opened (VTI-BRD-012); for a note, refuse with `alreadyWithdrawn` one already withdrawn.
7. Withdraw the post and answer it, still with no member as its author. Audit the act by post, never by tag or member (VTI-EVT-091).

## Authorization

**The holder of the tag the post was made with**, proven by a fresh attestation carrying it (VTI-EVT-252). The signer is a key made for this document and carries no standing.

## Definitions

- `EventPcsAttestation` — see [`event.schema.json`](../../../../events/_shared/0.4/event.schema.json).
- `Idea`, `Note`, `Author` — see [`board.schema.json`](../../../_shared/0.2/board.schema.json). A post made by this task is shown with an `Author` that has no member: `{}`.
- **Tag** — the value an attestation carries, determined by the member's key and the event's identity (VTI-EVT-213).

## Request

The author (one-time key) (`issuer`) sends the community maintainer (`recipient`) a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### Withdraw a note

```json
{
  "id": "urn:uuid:3b7c2e10-8d4a-4f6b-9c1e-000000000709",
  "type": "https://trusttasks.org/spec/vtc/boards/anonymous/withdraw/0.1#request",
  "issuer": "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK",
  "recipient": "did:example:community",
  "issuedAt": "2026-12-02T08:00:00Z",
  "payload": {
    "boardId": "brd_CircleTopics2026",
    "noteId": "bnt_AnonymousNote0001",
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
    "verificationMethod": "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK#z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK",
    "created": "2026-12-02T08:00:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z3ExampleProofValueNotReal"
  }
}
```

## Response

The community maintainer answers with a document of type `https://trusttasks.org/spec/vtc/boards/anonymous/withdraw/0.1#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)), never a `#response` document.

### Withdrawn

```json
{
  "id": "urn:uuid:3b7c2e10-8d4a-4f6b-9c1e-000000000710",
  "type": "https://trusttasks.org/spec/vtc/boards/anonymous/withdraw/0.1#response",
  "issuer": "did:example:community",
  "recipient": "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK",
  "issuedAt": "2026-12-02T08:00:01Z",
  "threadId": "urn:uuid:3b7c2e10-8d4a-4f6b-9c1e-000000000709",
  "payload": {
    "note": {
      "noteId": "bnt_AnonymousNote0001",
      "boardId": "brd_CircleTopics2026",
      "ideaId": "ida_CardsWithoutNames01",
      "author": {},
      "text": "Yes please — I would come to this.",
      "createdAt": "2026-12-01T19:05:01Z",
      "state": "withdrawn"
    }
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:example:community#key-1",
    "created": "2026-12-02T08:00:01Z",
    "proofPurpose": "authentication",
    "proofValue": "z3ExampleProofValueNotReal"
  }
}
```

## Security & Privacy

### Data carried

In: the board, the post and an attestation. Out: the post, withdrawn. No member identifier travels in either direction.

### Correlation

The document is signed by a key made for it alone (VTI-EVT-214) and SHOULD reach the community over a connection that does not identify the member, after a pause. The tag is the registration's, unlinkable to the member or to their tag at any other event; the community shows neither it nor which posts share it (VTI-EVT-252).

### Retention

**Durable** as any withdrawn post. The community keeps the tag beside the post only to hold the registration to the board's limits and to let the post be withdrawn by the same tag, and the attestation's binding only as long as it needs to refuse a replay.

### Consent/purpose

Only the author can take back what they wrote, and proving it costs them no more than writing it did.
