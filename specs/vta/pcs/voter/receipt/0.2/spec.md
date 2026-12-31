---
slug: vta/pcs/voter/receipt
version: "0.2"
extends: "0.1"
title: "VTA PCS — Voter Receipt"
summary: "A voter's client hands its VTA the ballot box's receipt for a cast, and optionally a checkpoint and an inclusion proof; the VTA checks the receipt is the voter's, keeps it, and says whether the cast is in the checkpoint."
status: draft
targetFrameworkVersion: "0.8.0"
category: identity
keywords:
  - pcs
  - voting
  - election
  - receipt
  - transparency-log
  - vta
parties:
  - role: Client driving the PCS engine
    requirement: REQUIRED
    member: issuer
    identifierScope: pairwise
  - role: PCS engine (the VTA)
    requirement: REQUIRED
    member: recipient
proofRequirement:
  request: REQUIRED
  response: RECOMMENDED
  rationale: >-
    The request makes the VTA store evidence the voter may later rely on against the ballot
    box, and tells the voter whether their vote is counted. Where the transport does not
    already authenticate the caller, the proof is the only thing between that evidence and
    anyone who can reach the VTA.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: >-
    Consequential under SPEC §3, so SPEC §7.3 item 17 sets REQUIRED as the floor: a duplicate
    can only be absorbed inside a bounded window.
sideEffects:
  level: mutating
  rationale: >-
    Keeps the receipt with the election's record in the engine.
retryClass: harmless
subjectPath: /contextId
exposure:
  discloses: metadata
  ingests: metadata
  actsAsSubject: false
  rationale: >-
    Out: a status and the cast's board position, both already on the board. No key is used:
    the receipt is recognised as the voter's by the board entry the engine built at vta/pcs/vote.
retention:
  class: durable
  rationale: >-
    The receipt is the voter's evidence that the ballot box admitted the cast; it is kept so
    the voter can check the cast against the board at close and contest an omission.
errorCodes:
  - code: vta/pcs/voter/receipt:notFound
    meaning: "The engine records no election in this context and community for which it accepted a ticket."
    retryable: false
  - code: vta/pcs/voter/receipt:receiptInvalid
    meaning: "The receipt is not a voting/ballot/cast or voting/ballot/cast-encrypted #response for this election signed by the election's ballot box, it is addressed to a key that no cast this engine built was sent as, or it acknowledges an entry that is not a cast this engine built for the voter."
    retryable: false
  - code: vta/pcs/voter/receipt:evidenceInvalid
    meaning: "The checkpoint is not a head of this election signed by its ballot box, or the inclusion proof is not for the receipt's entry and the checkpoint's tree size, or is malformed. The evidence says nothing either way; the receipt is still kept."
    retryable: false
related:
  - voting/ballot/cast
  - voting/ballot/cast-encrypted
  - voting/board/head
  - voting/board/inclusion
  - vtc/elections/show
  - vta/pcs/vote
---

## Abstract

The **VTA PCS — Voter Receipt** Trust Task keeps the ballot box's receipt for a cast the voter's VTA built, and checks that the cast is on the board. The client passes the signed [`voting/ballot/cast`](../../../../../voting/ballot/cast/0.1/spec.md) response it received; the VTA verifies it is the ballot box's and acknowledges this voter's cast, and keeps it. Given a checkpoint — a signed [`voting/board/head`](../../../../../voting/board/head/0.1/spec.md), such as the one the community kept at close and shows in [`vtc/elections/show`](../../../../../vtc/elections/show/0.9/spec.md) — and a [`voting/board/inclusion`](../../../../../voting/board/inclusion/0.1/spec.md) proof, it answers whether the cast is in that head. The engine keeps receipts under its custody rules ([VTA conventions §2](../../../../../vta/_shared/0.4/CONVENTIONS.md#2-custody)). The family's shared rules are in [`CONVENTIONS.md`](../../../../../voting/_shared/0.1/CONVENTIONS.md).

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.8.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

## Changes from 0.1

For an election registered under [`voting/election/register/0.5`](../../../../../voting/election/register/0.5/spec.md), an `open` election whose manifest does not allow a result before close records each cast as a **`committedCast`** entry — its tag and a commitment — and appends the cast in the clear as a **`revealedCast`** entry once voting has closed (VTI-VOT-061, [conventions §10.2](../../../../../voting/_shared/0.1/CONVENTIONS.md#10-projections-commitments-the-crowd-floor-and-batches)). The receipt's `entryHash` then names the committed entry, whose leaf hash the engine cannot compute, since the commitment's random value is the ballot box's. This version lets the engine recognise it and check its reveal:

- **`entry`** (optional) — the board entry at the receipt's leaf index. Where the receipt's `entryHash` is not a cast leaf hash the engine recorded, the engine accepts the receipt when `entryHash` is the leaf hash of `entry` and `entry` is a `committedCast` entry carrying a tag the engine recorded at [`vta/pcs/vote/0.5`](../../../vote/0.5/spec.md) for this election (Conformance item 4).
- **`reveal`** and **`revealInclusion`** (optional, after close) — the `revealedCast` entry naming the receipt's entry, and its audit path in the checkpoint. The engine checks the reveal is in the checkpoint, that its cast is the one the receipt answers, or another of the same ballot — by the cast hash it recorded — and that the commitment recomputes from the revealed cast and random value; it answers the appended statuses **`revealed`** or **`revealMismatch`** (item 8). A `revealMismatch` is evidence that the ballot box did not count the voter's cast as committed, which the client shows the voter (VTI-VOT-053).
- **Receipts and checkpoints of the newer versions.** A receipt may be a `voting/ballot/cast/0.2` response and a checkpoint a `voting/board/head/0.2` response. A receipt's head may be one the ballot box has not yet published (VTI-VOT-054): it is the ballot box's commitment, and a checkpoint published later is checked against the cast as before.

The request gains optional members and the response appends enum values, so this version declares `extends: "0.1"`. `0.1` remains published.

**Behaviour change, made in place** after `0.2` was published, as a draft's may be ([SPEC §5.3](/SPEC.md#53-maturity-levels)): **a receipt and its reveal are held to the cast the receipt answers** (Conformance items 4, 7 and 8). As first published, `0.2` accepted any cast the engine had built for the election. A ballot box that dropped a revote could answer it with the earlier cast's place on the board, and the engine would answer `included` and then `revealed` for a ballot the voter had replaced. The engine now finds the cast by the receipt's `recipient`, the one-time key the cast was sent as, and answers `notIncluded` or `revealMismatch` where the board shows another ballot in its place. A receipt addressed to a key no cast was sent as is `receiptInvalid`. No member, status or error code changes. An engine records what this needs at [`vta/pcs/vote`](../../../vote/0.6/spec.md) and [`vta/pcs/vote-encrypted`](../../../vote-encrypted/0.6/spec.md); a cast recorded before it did so is checked as before.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements), and the rules of the [voting conventions](../../../../../voting/_shared/0.1/CONVENTIONS.md) and of the [PCS engine conventions](../../../../../vta/_shared/0.4/CONVENTIONS.md), in addition to the requirements stated here.

A conforming **producer** (the client) **MUST**:

1. Pass `receipt` and `checkpoint` whole, exactly as received — never re-serialised from a typed form, whose output need not be the bytes that were signed.
2. Fetch the inclusion proof from the ballot box itself, from its own connection, and pass both `checkpoint` and `inclusion` or neither.
3. Show the voter a `notIncluded` or `revealMismatch` status, plainly and without being asked (VTI-VOT-053), and **SHOULD** fetch the inclusion proof again before the voter raises it with the community.

A conforming **consumer** (the PCS engine) **MUST**:

1. Validate the document per [SPEC §7.2](/SPEC.md#72-consumer-requirements).
2. Refuse a caller without standing under [Authorization](#authorization) with `permissionDenied`.
3. Refuse with `vta/pcs/voter/receipt:notFound` if it records no election (`contextId`, `community`, `electionId`) for which it accepted a ticket. The ticket itself need not still be held: this task is most useful after close, and the ticket is discarded at tally.
4. Refuse with `vta/pcs/voter/receipt:receiptInvalid` unless `receipt`:
   1. is a `https://trusttasks.org/spec/voting/ballot/cast/0.1#response`, `https://trusttasks.org/spec/voting/ballot/cast/0.2#response` or `https://trusttasks.org/spec/voting/ballot/cast-encrypted/0.1#response` document whose `issuer` is the ballot box recorded at voter/register, and whose `proof` verifies, over the document as received, by a verification method of that DID;
   2. names this election in its payload's `electionId`;
   3. names an `entryHash` the engine recorded at [`vta/pcs/vote`](../../../../../vta/pcs/vote/0.7/spec.md) for this election, or — for a committed cast (VTI-VOT-061) — the RFC 9162 leaf hash of `entry`, where `entry` is a `committedCast` board entry whose `tag` is a tag the engine recorded at `vta/pcs/vote` for this election. That entry is a cast the engine built with the voter's ticket, so it carries the voter's tag ([CONVENTIONS §3.6](../../../../../voting/_shared/0.1/CONVENTIONS.md#3-cryptographic-binding)), and no receipt for another voter's cast can pass;
   4. names as its `recipient` the one-time `did:key` the engine recorded for a cast it built for this election: the ballot box answers the `issuer` of the document it was sent, and each cast is sent as a key of its own. That cast is **the cast the receipt answers**. Where the engine holds a cast for this election that it recorded without its key, before it recorded these, it accepts a receipt whose `recipient` is no recorded key, and the cast that receipt answers is unknown.
5. Keep the receipt whole with the election's record — beside any earlier receipt, since each revote has its own, and once: a receipt identical to one already kept is not kept again.
6. With no `checkpoint`, answer `kept` and the receipt's leaf index.
7. With a `checkpoint` and an `inclusion`:
   1. refuse with `vta/pcs/voter/receipt:evidenceInvalid`, the receipt still kept, unless `checkpoint` is a `https://trusttasks.org/spec/voting/board/head/0.1#response` or `https://trusttasks.org/spec/voting/board/head/0.2#response` document issued by the same ballot box, whose `proof` verifies over the document as received and whose head names this election;
   2. answer `notIncluded` if the receipt's leaf index is not less than the head's `treeSize`: the ballot box admitted the cast and the head omits it;
   3. refuse with `vta/pcs/voter/receipt:evidenceInvalid` unless `inclusion.leafIndex` is the receipt's leaf index, `inclusion.treeSize` is the head's `treeSize`, and `inclusion.path` has the length RFC 9162 §2.1.3 gives for that index and size;
   4. compute the root from the entry hash the engine recorded for the cast the receipt answers, or for a committed cast the leaf hash of `entry` that item 4 checked — not from `inclusion.entryHash` — and `inclusion.path` (RFC 9162 §2.1.3.2, SHA-256), and answer `included` if it equals the head's `rootHash` and `notIncluded` otherwise. Where the receipt's `entryHash` is that of another cast of the same ballot, or the cast the receipt answers is unknown, or either cast was recorded without its key, the entry hash is the receipt's. A receipt that names a cast of another ballot is therefore `notIncluded`: the ballot box signed for one cast and showed the place of another.

8. Refuse with `malformedRequest` a request carrying `reveal` without each of `entry`, `checkpoint`, `inclusion` and `revealInclusion`, or `revealInclusion` without `reveal`. With `reveal`, after item 7 has answered `included` for the committed entry, check the reveal [conventions §10.2](../../../../../voting/_shared/0.1/CONVENTIONS.md#10-projections-commitments-the-crowd-floor-and-batches):
   1. refuse with `vta/pcs/voter/receipt:evidenceInvalid` unless `reveal` is a `revealedCast` entry, `revealInclusion.treeSize` is the head's `treeSize` and `revealInclusion.path` has the length RFC 9162 §2.1.3 gives for `revealInclusion.leafIndex` and that size;
   2. answer `notIncluded` unless the root computed from the leaf hash of `reveal` and `revealInclusion.path` equals the head's `rootHash`;
   3. answer `revealMismatch` unless `reveal.leafIndex` is the receipt's leaf index, the SHA-256 multihash of the RFC 8785 canonicalization of `reveal.cast` is the cast hash the engine recorded for the cast the receipt answers, or for another cast of the same ballot, `reveal.cast.tag` is `entry.tag`, and `entry.commitment` recomputes from `reveal.cast` and `reveal.nonce`. Where the cast the receipt answers is unknown, or it or the revealed cast was recorded without its key, any cast hash the engine recorded for this election will do;
   4. otherwise answer `revealed`.

Two casts are **of the same ballot** where the values the engine recorded for telling so at [`vta/pcs/vote`](../../../vote/0.7/spec.md) item 11 are equal. The exception for them is what keeps an honest ballot box from being accused: it counts one ballot per tag, and answers a second cast of the ballot it has counted with the first one's receipt ([`voting/ballot/cast`](../../../../../voting/ballot/cast/0.2/spec.md) item 10), addressed to the second one's key. Resending the same document is no exception: it carries the same key and is answered for the same cast.

Until a committed cast is revealed, its entry shows the voter's tag and not which cast it is of. The engine then answers `included` whichever it is, and in an election that is never disclosed ([conventions §10.3](../../../../../voting/_shared/0.1/CONVENTIONS.md#103-the-crowd-floor-and-the-text-threshold)) no later answer corrects it.

A `notIncluded` or `revealMismatch` status is evidence against the ballot box, and the engine keeps the checkpoint, inclusions and entries that produced it with the receipt, whose `recipient` says which cast it was given for.

The retry class ([SPEC §7.3](/SPEC.md#73-specification-requirements) item 25) is `harmless`: a receipt already kept is not kept again (item 5). A client presents the same receipt more than once by design — when it arrives, with a later checkpoint, and with the reveal after close — and each is checked afresh against the evidence it carries.

## Authorization

The authority is **standing over the context** the voter belongs to ([conventions §4](../../../../../voting/_shared/0.1/CONVENTIONS.md#4-authorization)). Where it is expressed as a capability, the registered value is **`pcsVoter`** — see `Capability` in [`device/_shared`](../../../../../device/_shared/0.2/device-binding.schema.json). It is not `sign`, and a VTA **MUST NOT** require `sign` for this task, nor satisfy it under `pcsVetter` or `pcsApplicant`. Verifying the `issuer`, the transport identity or the `proof` establishes who asked ([SPEC §7.2 item 10](/SPEC.md#72-consumer-requirements)), never that they may.

## Definitions

- **`contextId`**, **`community`**, **`electionId`** — the election's record in the engine.
- **`receipt`** — the ballot box's signed `voting/ballot/cast` or `voting/ballot/cast-encrypted` response.
- **`checkpoint`** — a signed `voting/board/head` response: the `document` of a checkpoint `vtc/elections/show` lists, or one the client read from the ballot box itself.
- **`inclusion`** — the audit path of `voting/board/inclusion` for the receipt's entry in the checkpoint's tree.
- **`entry`** — the board entry at the receipt's leaf index, as the receipt carried it in its own `entry` or `voting/board/read` returned it; needed for a committed cast.
- **`reveal`**, **`revealInclusion`** — the `revealedCast` entry naming the receipt's entry, and its audit path (an `Inclusion`) in the checkpoint's tree.
- **`status`** (response) — `kept`, `included`, `notIncluded`, `revealed` or `revealMismatch`.
- **`leafIndex`** (response) — the board position the receipt assigns to the cast.

## Request

The client sends the request to its VTA. The payload is the top-level schema in [`payload.schema.json`](payload.schema.json).

### Example

```json
{
  "id": "urn:uuid:7c1d0e5a-0000-4000-8000-000000a04001",
  "type": "https://trusttasks.org/spec/vta/pcs/voter/receipt/0.2#request",
  "issuer": "did:key:z6MkfClientWalletExampleKey1111111111111111111",
  "recipient": "did:webvh:QmVta:vta.example.com",
  "issuedAt": "2026-11-15T09:00:00Z",
  "threadId": "urn:uuid:7c1d0e5a-0000-4000-8000-000000a04009",
  "payload": {
    "contextId": "personal/communities",
    "community": "did:webvh:QmCommunity:vtc.example.org",
    "electionId": "board-2026",
    "receipt": {
      "id": "urn:uuid:9b2e4c71-5d3a-4f08-a6e1-0c7d8b3f2a95",
      "type": "https://trusttasks.org/spec/voting/ballot/cast/0.1#response",
      "issuer": "did:webvh:QmBallotBox:vote.example.net",
      "recipient": "did:key:z6MkpVoteCastKey2222222222222222222222222222222",
      "issuedAt": "2026-11-09T19:02:11Z",
      "threadId": "urn:uuid:3f6b9d2e-81c4-4a7f-9e05-6d1c2b8a4f70",
      "payload": {
        "electionId": "board-2026",
        "outcome": "counted",
        "leafIndex": 41,
        "entryHash": "zQmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG",
        "head": {
          "electionId": "board-2026",
          "treeSize": 42,
          "rootHash": "zQmSrPmbaUKA3ZodhzPWZnpFgcPMFWF4QsxXbkWfEptTBJd",
          "issuedAt": "2026-11-09T19:02:11Z"
        },
        "receiptToken": "z8VtQ3pXk2mJd7rLs5nWb9cYh4gFa6eUo1iZ"
      },
      "proof": {
        "type": "DataIntegrityProof",
        "cryptosuite": "eddsa-jcs-2022",
        "verificationMethod": "did:webvh:QmBallotBox:vote.example.net#key-1",
        "created": "2026-11-09T19:02:11Z",
        "proofPurpose": "assertionMethod",
        "proofValue": "z3kg…"
      }
    },
    "checkpoint": {
      "id": "urn:uuid:c1a7e2d4-6b38-4f91-8d05-2e9f4a7b1c63",
      "type": "https://trusttasks.org/spec/voting/board/head/0.1#response",
      "issuer": "did:webvh:QmBallotBox:vote.example.net",
      "recipient": "did:webvh:QmCommunity:vtc.example.org",
      "issuedAt": "2026-11-15T00:00:05Z",
      "payload": {
        "head": {
          "electionId": "board-2026",
          "treeSize": 213,
          "rootHash": "zQmNLei78zWmzUdBeRYh8XhKdLpsmELx8Sy8hdxqbpbYnc1",
          "issuedAt": "2026-11-15T00:00:05Z"
        }
      },
      "proof": {
        "type": "DataIntegrityProof",
        "cryptosuite": "eddsa-jcs-2022",
        "verificationMethod": "did:webvh:QmBallotBox:vote.example.net#key-1",
        "created": "2026-11-15T00:00:05Z",
        "proofPurpose": "assertionMethod",
        "proofValue": "z3kg…"
      }
    },
    "inclusion": {
      "leafIndex": 41,
      "treeSize": 213,
      "entryHash": "zQmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG",
      "path": [
        "zQmT5NvUtoM5nWFfrQdVrFtvGfKFmG7AHE8P34isapyhCxX",
        "zQmPZ9gcCEpqKTo6aq61g2nXGUhM4iCL3ewB6LDXZCtioEB",
        "zQmUNLLsPACCz1vLxQVkXqqLX5R1X345qqfHbsf67hvA3Nn"
      ]
    }
  }
}
```

## Response

The VTA answers with the payload under `$anchor: "response"` in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error`, not a `#response` document.

### Example

```json
{
  "id": "urn:uuid:7c1d0e5a-0000-4000-8000-000000a04002",
  "type": "https://trusttasks.org/spec/vta/pcs/voter/receipt/0.2#response",
  "issuer": "did:webvh:QmVta:vta.example.com",
  "recipient": "did:key:z6MkfClientWalletExampleKey1111111111111111111",
  "issuedAt": "2026-11-15T09:00:01Z",
  "threadId": "urn:uuid:7c1d0e5a-0000-4000-8000-000000a04009",
  "payload": {
    "electionId": "board-2026",
    "status": "included",
    "leafIndex": 41
  }
}
```

## Security & Privacy

### Data carried

In: a receipt naming a board entry, its position and a `receiptToken`, and, optionally, a public head and an audit path. Out: a status and the board position. Nothing the board does not already show.

### Correlation

The receipt pairs the voter's cast with the voter inside the VTA, which acts for the voter; that is the voter's own record and leaves the VTA under no task. The one-time key the engine keeps for each cast is the `recipient` of the receipt it keeps already, and pairs nothing more. The engine's audit records only the operation, the caller, the context, the community, the election and the time, never a tag, a leaf index or an entry hash (VTI-VOT-100). Fetching the inclusion proof reveals interest in one leaf to the ballot box, which is why the client fetches it from its own connection, not the VTA.

### Retention

Receipts, and the evidence of any `notIncluded` status, are kept with the election's record after the ticket is discarded at tally or cancellation, for as long as the voter's principal keeps them; they hold no key and admit no further cast.

### Consent/purpose

To keep the voter's evidence that the cast was admitted, and to tell the voter whether it was counted. This section is descriptive: per [SPEC §7.3 item 13](/SPEC.md#73-specification-requirements) it does not declare whether consent, approval or a step-up is required.
