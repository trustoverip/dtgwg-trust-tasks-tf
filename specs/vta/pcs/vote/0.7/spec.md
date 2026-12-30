---
slug: vta/pcs/vote
version: "0.7"
title: "VTA PCS — Vote"
summary: "A voter's client hands its VTA a ballot; the VTA checks it against the election's manifest, makes the ticket's attestation over it, and returns the complete voting/ballot/cast document — signed by a did:key used for this cast alone — for the client to send."
status: draft
targetFrameworkVersion: "0.8.0"
category: identity
keywords:
  - pcs
  - voting
  - election
  - ballot
  - zero-knowledge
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
    The request makes the VTA spend the voter's ticket on a ballot. Where the transport does
    not already authenticate the caller, the proof is the only thing between the voter's vote
    and anyone who can reach the VTA.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: >-
    Consequential under SPEC §3, so SPEC §7.3 item 17 sets REQUIRED as the floor: a duplicate
    can only be absorbed inside a bounded window.
sideEffects:
  level: mutating
  rationale: >-
    Records, under the election, the board leaf hash of the cast it built, its tag and the
    hash of the cast, so that voter/receipt can recognise the voter's own cast on the board,
    committed or in the clear. Nothing else: the one-time key is never stored.
retryClass: harmless
subjectPath: /contextId
exposure:
  discloses: metadata
  ingests: personal
  actsAsSubject: true
  rationale: >-
    The VTA exercises the voter's ticket to attest, as an eligible voter of the election, to the
    ballot. In: the ballot, the voter's choices and any text they wrote. Out: the signed cast
    document, which carries that ballot, its attestation and its tag, and names no voter.
retention:
  class: durable
  rationale: >-
    The leaf hash of each cast built, and what else item 11 records of it, are kept with the election's record for as long as the
    engine keeps the voter's receipts for it, so a receipt can be checked against the board.
errorCodes:
  - code: vta/pcs/vote:notFound
    meaning: "The engine holds no ticket for this election in this context and community."
    retryable: false
  - code: vta/pcs/vote:manifestMismatch
    meaning: "The manifest's digest is not the one recorded at voter/register, the manifest names another community, or the ballot's `electionId` or `manifestDigest` is not the manifest's."
    retryable: false
  - code: vta/pcs/vote:ballotInvalid
    meaning: "The ballot does not answer the manifest's questions as the manifest admits."
    retryable: false
  - code: vta/pcs/vote:notOpen
    meaning: "The engine's clock is outside the manifest's voting window."
    retryable: false
  - code: vta/pcs/vote:parametersInvalid
    meaning: "The voting parameters cannot be decoded, or name a voting key other than the one the ticket was issued under."
    retryable: false
related:
  - voting/ballot/cast
  - vta/pcs/voter/accept
  - vta/pcs/voter/receipt
  - vta/pcs/attest
---

## Abstract

The **VTA PCS — Vote** Trust Task turns a voter's ballot into a cast. The VTA checks the ballot against the election's manifest, makes the ticket's attestation over it for the election point ([CONVENTIONS §3.6](../../../../voting/_shared/0.1/CONVENTIONS.md#3-cryptographic-binding)), and returns the complete [`voting/ballot/cast`](../../../../voting/ballot/cast/0.2/spec.md) request document, signed by a `did:key` it generated for this cast alone and never stored. The client sends that document to the ballot box from its own connection; the VTA never sends it. The ticket and keys stay in the engine under its custody rules ([VTA conventions §2](../../../../vta/_shared/0.4/CONVENTIONS.md#2-custody)). The family's shared rules are in [`CONVENTIONS.md`](../../../../voting/_shared/0.1/CONVENTIONS.md).

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.8.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

## Changes from 0.6

**The whole manifest only** (VTI-VOT-014). `manifest` is the `Manifest` of `voting/_shared/0.5`. `0.6` also admitted its `ManifestProjection`. The two have one digest, so an engine could not tell that the texts the member is asked to vote on were left out. A projection is now refused with `malformedRequest`.

**The member is shown the texts** (Conformance). A client shows each question by its `text` and each option by its `label`, and never a `key` in their place.

**Longer DIDs.** The members of this task that hold a DID admit 8,192 characters (they admitted 2,048), so that a post-quantum `did:peer` fits. The manifest does not follow yet: `voting/_shared/0.5` admits 2,048 for each DID in it. Until a later version of it admits more, no election has a longer `community` or `ballotBox`.

The request narrows, so this version does not declare `extends`. The response is unchanged. An engine that also serves `0.6` **SHOULD** refuse a projection there too. The manifest digest is computed as in `0.6`, so an election whose ticket was requested under `0.6` goes on under this version. `0.6` remains published.

## Changes from 0.5 to 0.6

**The cast is a [`voting/ballot/cast/0.2`](../../../../voting/ballot/cast/0.2/spec.md) request document** (Conformance item 9), where `0.5` returned a `0.1` one. A ballot box answers in the form of the version a request names, and only the `0.2` receipt carries `entry`: the `committedCast` entry by which [`vta/pcs/voter/receipt/0.2`](../../voter/receipt/0.2/spec.md) recognises the voter's cast (VTI-VOT-061). A cast sent under `0.1` to an election registered under [`voting/election/register/0.5`](../../../../voting/election/register/0.5/spec.md) is committed all the same, but its receipt does not show the commitment, and on a private board its voter could never check that the cast was recorded.

A ballot box that does not serve `voting/ballot/cast/0.2` holds only elections registered under an earlier version of `voting/election/register`; a cast for one of those is built with `0.4`.

Nothing else changes. The document `castDocument` names is another, so this version does not declare `extends`. `0.5` remains published.

**Behaviour change, made in place** after `0.6` was published, as a draft's may be ([SPEC §5.3](/SPEC.md#53-maturity-levels)): the engine also records the one-time `did:key` each cast is sent as, and a value that tells whether two casts carry the same ballot (Conformance item 11). [`vta/pcs/voter/receipt/0.2`](../../voter/receipt/0.2/spec.md) needs both to hold a receipt to the cast it answers.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements), and the rules of the [voting conventions](../../../../voting/_shared/0.1/CONVENTIONS.md) and of the [PCS engine conventions](../../../../vta/_shared/0.4/CONVENTIONS.md), in addition to the requirements stated here.

A conforming **producer** (the client) **MUST**:

1. Send `castDocument` unchanged to the manifest's `ballotBox`, over the HTTPS binding or another binding the ballot box serves ([CONVENTIONS §2.4](../../../../voting/_shared/0.1/CONVENTIONS.md#2-separation)), from a connection that carries nothing else identifying the voter — never through the community's VTC, and never inside a document the voter signs.
2. Pass the ballot box's response, whole, to [`vta/pcs/voter/receipt`](../../../../vta/pcs/voter/receipt/0.2/spec.md).
3. When the ballot box's response is lost, resend the same `castDocument` (VTI-VOT-042), and not call this task again for the same ballot: the one-time key is gone, so the engine cannot re-sign the document, and a new cast of the same ballot, with a fresh attestation, is a different cast to the ballot box. It holds `castDocument` until it has the ballot box's response.
4. When this task's own response is lost, call this task again in a new document ([Retry safety](#retry-safety)): the client never held the first cast, so it was never sent.

A conforming producer **MUST** show the member each question by its `text`, and each option by its `label`, from the manifest it passes, before the member answers. It **MUST NOT** show a `key` as if it were the text: where the manifest has no text for a question or an option, it says so (VTI-VOT-014).

A conforming producer **SHOULD NOT** set `idempotencyKey` on the request ([Retry safety](#retry-safety)).

A conforming producer **SHOULD** let a random interval pass between this task and sending the cast, and **SHOULD NOT** call this task in the same exchange in which it accepted the ticket ([CONVENTIONS §6.3](../../../../voting/_shared/0.1/CONVENTIONS.md#6-privacy), VTI-VOT-033).

A conforming **consumer** (the PCS engine) **MUST**:

1. Validate the document per [SPEC §7.2](/SPEC.md#72-consumer-requirements).
2. Refuse a caller without standing under [Authorization](#authorization) with `permissionDenied`.
3. Compute `manifestDigest` by the rule recorded at [`vta/pcs/voter/register`](../../voter/register/0.7/spec.md) for the election — [conventions §10.1](../../../../voting/_shared/0.1/CONVENTIONS.md#10-projections-commitments-the-crowd-floor-and-batches), the SHA-256 multihash of the RFC 8785 (JCS) canonicalization of the manifest's projection without text, unless the election was recorded under the earlier rule, the multihash of the whole manifest's canonicalization — and refuse with `vta/pcs/vote:notFound` if it holds no ticket for (`contextId`, `community`, `manifest.electionId`).
4. Refuse with `vta/pcs/vote:manifestMismatch` (VTI-VOT-011) if `manifest.community` is not `community`, `manifestDigest` is not the digest recorded at voter/register, or the ballot's `electionId` or `manifestDigest` is not the manifest's.
5. Refuse with `vta/pcs/vote:parametersInvalid` a `votingKey` it cannot decode or that is not the one the ticket was issued under.
6. Refuse with `vta/pcs/vote:notOpen` when its clock is before the manifest's `votingOpensAt` or at or after its `votingClosesAt`.
7. Refuse with `vta/pcs/vote:ballotInvalid` (VTI-VOT-032) a ballot that does not answer the manifest as it admits — by the rules a ballot box applies at [`voting/ballot/cast`](../../../../voting/ballot/cast/0.2/spec.md):
   1. exactly one answer per question of the manifest, and none for a key the manifest does not name;
   2. each answer carries the member of its question's type — `choice`, `ranking`, `scores` or `text` — or `abstain`, which only an `optional` question admits;
   3. `choice`: options of the question only, at least `minSelections` and at most `maxSelections` of them;
   4. `ranking`: options of the question only, each once, every option unless the question is `partial`;
   5. `scores`: every option of the question exactly once, and no other key, each score within [`min`, `max`];
   6. `text`: at most the question's `maxLength` characters.
8. Build the cast ([CONVENTIONS §3.3–3.6](../../../../voting/_shared/0.1/CONVENTIONS.md#3-cryptographic-binding)): the election point `id_E`, the ballot context `app` with the ballot bytes taken as the RFC 8785 (JCS) canonicalization of `ballot`, then `attestation` and its `tag` from the ticket and the election's voter key.
9. Generate a fresh Ed25519 key pair and its `did:key`, used for this cast alone (VTI-VOT-003, [CONVENTIONS §5.1](../../../../voting/_shared/0.1/CONVENTIONS.md#5-custody-vta)), and build `castDocument`:
   1. `id` a random version 4 UUID URN; `type` `https://trusttasks.org/spec/voting/ballot/cast/0.2#request`; `issuer` that `did:key`; `recipient` the manifest's `ballotBox`; `issuedAt` the time of building; `expiresAt`, if set, the manifest's `votingClosesAt`;
   2. `payload` the `voting/ballot/cast/0.2` request payload — `community`, the manifest's `electionId` and the cast — with nothing the request to this task carried beyond what that payload requires — no `threadId`, `parentThreadId`, `idempotencyKey`, `ext` or other member taken from this request;
   3. `proof` a Data Integrity proof (`eddsa-jcs-2022`, `proofPurpose` `assertionMethod`) by that `did:key`.
10. Destroy the one-time private key once the proof is made. It **MUST NOT** be stored, logged or returned.
11. Record, under the election, the RFC 9162 leaf hash of the board entry `{"kind": "cast", "cast": <cast>}` ([CONVENTIONS §3.8](../../../../voting/_shared/0.1/CONVENTIONS.md#3-cryptographic-binding)), the cast's `tag`, and the SHA-256 multihash of the cast's RFC 8785 canonicalization — by which [`vta/pcs/voter/receipt/0.2`](../../voter/receipt/0.2/spec.md) recognises a `committedCast` entry, whose leaf hash the engine cannot compute, and its `revealedCast` (VTI-VOT-061, [conventions §10.2](../../../../voting/_shared/0.1/CONVENTIONS.md#10-projections-commitments-the-crowd-floor-and-batches)) — under the protection of the context's key records; and return `castDocument` and `tag`. Record with them, and before returning:
   1. the `did:key` the document is issued by, which the ballot box's receipt is addressed to;
   2. a value equal for two casts under this ticket exactly when their ballots have the same RFC 8785 canonicalization. It **MUST** be a message authentication code of that canonicalization, such as HMAC-SHA-256, under a secret that is discarded with the ticket — the ticket itself will do — and **MUST NOT** be a hash anyone can recompute, salted or not. There are so few ballots that such a hash gives the ballot away to whoever tries each one. Once the secret is gone the value can only be compared.

A consumer **MUST** refuse with `malformedRequest`, before building anything, a `manifest` that carries `titleDigest`, `descriptionDigest`, a question's `textDigest` or an option's `labelDigest`: it is a projection ([conventions §10.1](../../../../voting/_shared/0.1/CONVENTIONS.md#10-projections-commitments-the-crowd-floor-and-batches)), and the texts the member votes on are missing from it (VTI-VOT-014).

A consumer **MUST** refuse with `malformedRequest`, before building anything, a manifest whose `secrecy` is not `open`: its ballots are cast with [`vta/pcs/vote-encrypted`](../../vote-encrypted/0.7/spec.md), and a cleartext cast of one would disclose the ballot the election seals.

A consumer **MUST NOT** send the cast itself, to the ballot box or anyone else ([CONVENTIONS §2](../../../../voting/_shared/0.1/CONVENTIONS.md#2-separation), [§6.3](../../../../voting/_shared/0.1/CONVENTIONS.md#6-privacy)): the VTA is reachable as the voter's, and a cast that left from it would be paired with the voter by whoever watched it leave. It **SHOULD NOT** build a cast in reply to a request whose `threadId` is that of the `vta/pcs/voter/accept` that took the ticket (VTI-VOT-033).

**Revoting.** Calling this task again with another ballot builds another cast under the same ticket, so with the same `tag`, and a new one-time key. Whether a later cast replaces an earlier one or is refused is the manifest's `revote` rule, applied by the ballot box (VTI-VOT-041); the engine does not refuse a revote.

A consumer **MUST NOT** write the ballot, the cast, `castDocument` or its response to durable storage, whether as the election's record, as the record of a document it accepted ([SPEC §7.2](/SPEC.md#72-consumer-requirements) item 11) or as the outcome of an `idempotencyKey` (item 14). It records what item 11 above names and no more, and logs none of it.

## Retry safety

The retry class ([SPEC §7.3](/SPEC.md#73-specification-requirements) item 25) is `harmless` (VTI-OPS-060, [conventions §8](../../../../voting/_shared/0.1/CONVENTIONS.md#8-retry-safety)). What stops a second vote is the tag, not the record of a request: every cast this engine builds under one ticket carries the same `tag`, and the ballot box counts at most one ballot per tag (VTI-VOT-031, VTI-VOT-041). A repeat builds another cast of the same ballot and counts nothing by itself. All it leaves is the further cast's hashes in the voter's own record, which admit no cast.

A consumer **MUST** ignore an `idempotencyKey` on this task, and builds a new cast. To answer a repeat with the first response it would have to keep that response, and with it the ballot, beside the caller's identifier for as long as the key lives. That is the pairing of voter, tag and ballot this family keeps out of every record it can ([conventions §6](../../../../voting/_shared/0.1/CONVENTIONS.md#6-privacy)).

A redelivery of the same document is not executed again ([SPEC §7.2](/SPEC.md#72-consumer-requirements) item 11). The engine **MAY** answer it with the first response while that response is still in memory, and otherwise returns no cast. A client whose response was lost therefore does not depend on redelivery: it calls again in a new document.

## Authorization

The authority is **standing over the context** the voter belongs to ([conventions §4](../../../../voting/_shared/0.1/CONVENTIONS.md#4-authorization)). Where it is expressed as a capability, the registered value is **`pcsVoter`** — see `Capability` in [`device/_shared`](../../../../device/_shared/0.2/device-binding.schema.json). It is not `sign`, and a VTA **MUST NOT** require `sign` for this task, nor satisfy it under `pcsVetter` or `pcsApplicant`: the one-time key signs only the document the engine built, never bytes the caller supplies ([VTA conventions §2.4](../../../../vta/_shared/0.4/CONVENTIONS.md#2-custody)). Verifying the `issuer`, the transport identity or the `proof` establishes who asked ([SPEC §7.2 item 10](/SPEC.md#72-consumer-requirements)), never that they may.

Casting a vote is the most consequential act in this family, and a VTA's own policy may place a further gate on it. That gate is the VTA's to choose ([SPEC §7.3 item 13](/SPEC.md#73-specification-requirements)).

## Definitions

- **`contextId`**, **`community`** — with the manifest's `electionId`, the election's record in the engine.
- **`parameters`** — the community's published voting parameters.
- **`manifest`** — the election's manifest, with its texts.
- **`ballot`** — the voter's ballot (`Ballot`).
- **`castDocument`** (response) — the signed `voting/ballot/cast/0.2` request document to send.
- **`tag`** (response) — the cast's tag. The client may use it to find the voter's casts on the board.

## Request

The client sends the request to its VTA. The payload is the top-level schema in [`payload.schema.json`](payload.schema.json).

### Example

```json
{
  "id": "urn:uuid:7c1d0e5a-0000-4000-8000-000000a03001",
  "type": "https://trusttasks.org/spec/vta/pcs/vote/0.7#request",
  "issuer": "did:key:z6MkfClientWalletExampleKey1111111111111111111",
  "recipient": "did:webvh:QmVta:vta.example.com",
  "issuedAt": "2026-11-09T18:20:00Z",
  "threadId": "urn:uuid:7c1d0e5a-0000-4000-8000-000000a03009",
  "payload": {
    "contextId": "personal/communities",
    "community": "did:webvh:QmCommunity:vtc.example.org",
    "parameters": {
      "suite": "ps-ddh-bls12381",
      "votingKey": "z6MkvVotingKey1abcXYZ"
    },
    "manifest": {
      "electionId": "board-2026",
      "community": "did:webvh:QmCommunity:vtc.example.org",
      "title": "Board election 2026",
      "questions": [
        {
          "key": "chair",
          "type": "choice",
          "text": "Who should chair the board?",
          "options": [
            { "key": "ana", "label": "Ana" },
            { "key": "ben", "label": "Ben" }
          ],
          "minSelections": 1,
          "maxSelections": 1,
          "optional": false
        },
        {
          "key": "budget",
          "type": "choice",
          "text": "Approve the 2027 budget?",
          "options": [
            { "key": "yes" },
            { "key": "no" }
          ],
          "minSelections": 1,
          "maxSelections": 1,
          "optional": true
        }
      ],
      "secrecy": "open",
      "roll": { "rule": "members" },
      "registrationOpensAt": "2026-11-01T00:00:00Z",
      "votingOpensAt": "2026-11-08T00:00:00Z",
      "votingClosesAt": "2026-11-15T00:00:00Z",
      "revote": "replace",
      "board": { "visibility": "public", "auditors": [] },
      "ballotBox": "did:webvh:QmBallotBox:vote.example.net",
      "binding": true,
      "allowEarlyClose": false,
      "resultsBeforeClose": false,
      "textReleaseThreshold": 10
    },
    "ballot": {
      "electionId": "board-2026",
      "manifestDigest": "zQmbWqxBEKC3P8tqsKc98xmWNzrzDtRLMiMPL8wBuTGsMnR",
      "answers": [
        { "question": "chair", "choice": ["ana"] },
        { "question": "budget", "abstain": true }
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
  "id": "urn:uuid:7c1d0e5a-0000-4000-8000-000000a03002",
  "type": "https://trusttasks.org/spec/vta/pcs/vote/0.7#response",
  "issuer": "did:webvh:QmVta:vta.example.com",
  "recipient": "did:key:z6MkfClientWalletExampleKey1111111111111111111",
  "issuedAt": "2026-11-09T18:20:01Z",
  "threadId": "urn:uuid:7c1d0e5a-0000-4000-8000-000000a03009",
  "payload": {
    "castDocument": {
      "id": "urn:uuid:3f6b9d2e-81c4-4a7f-9e05-6d1c2b8a4f70",
      "type": "https://trusttasks.org/spec/voting/ballot/cast/0.2#request",
      "issuer": "did:key:z6MkpVoteCastKey2222222222222222222222222222222",
      "recipient": "did:webvh:QmBallotBox:vote.example.net",
      "issuedAt": "2026-11-09T18:20:01Z",
      "expiresAt": "2026-11-15T00:00:00Z",
      "payload": {
        "community": "did:webvh:QmCommunity:vtc.example.org",
        "electionId": "board-2026",
        "cast": {
          "ballot": {
            "electionId": "board-2026",
            "manifestDigest": "zQmbWqxBEKC3P8tqsKc98xmWNzrzDtRLMiMPL8wBuTGsMnR",
            "answers": [
              { "question": "chair", "choice": ["ana"] },
              { "question": "budget", "abstain": true }
            ]
          },
          "tag": "zTag8RkF3vQyW2mXo9sJpL4tBcN7dE1aHuG",
          "attestation": "zAtt5nVhQ2wK8rTyP4mLs9XcB3jD6fGzE1uN"
        }
      },
      "proof": {
        "type": "DataIntegrityProof",
        "cryptosuite": "eddsa-jcs-2022",
        "verificationMethod": "did:key:z6MkpVoteCastKey2222222222222222222222222222222#z6MkpVoteCastKey2222222222222222222222222222222",
        "created": "2026-11-09T18:20:01Z",
        "proofPurpose": "assertionMethod",
        "proofValue": "z3kg…"
      }
    },
    "tag": "zTag8RkF3vQyW2mXo9sJpL4tBcN7dE1aHuG"
  }
}
```

## Security & Privacy

### Data carried

In: the ballot — the voter's choices, and any text they wrote — with the manifest and parameters, which are public to the voter. Out: the cast document, which carries the same ballot, the attestation and the tag, signed by a key that names nobody. It carries no member, identifier or timing that the request to this task carried beyond the time of building.

### Correlation

The `did:key`, the document `id` and the attestation are fresh for each cast; the tag is the same for every cast of this ticket in this election and unlinkable across elections ([CONVENTIONS §1](../../../../voting/_shared/0.1/CONVENTIONS.md#1-terms)). What could pair a cast with its voter is the path it travels and when, which is why the client sends it, from its own connection and after a random interval ([CONVENTIONS §6](../../../../voting/_shared/0.1/CONVENTIONS.md#6-privacy)). The VTA sees the voter's ballot while it builds the cast, and keeps the cast's hashes and tag in its own custody — it acts for the voter, so that is the voter's own record — but its audit records only the operation, the caller, the context, the community, the election and the time, and never a tag, a ballot, a cast or a leaf hash (VTI-VOT-100).

### Retention

The one-time key is destroyed once the proof is made. The leaf hash, tag, hash and one-time `did:key` of each cast, and the value that tells whether two are of the same ballot, are kept with the election's record for as long as the engine keeps the voter's receipts for it ([`vta/pcs/voter/receipt`](../../../../vta/pcs/voter/receipt/0.2/spec.md)). The secret that value was made under goes with the ticket, once the election is tallied or cancelled at the latest. The ballot itself is not kept, nor is any response that carries it, including to answer a repeated request ([Retry safety](#retry-safety)).

### Consent/purpose

To cast the voter's ballot in the election. This section is descriptive: per [SPEC §7.3 item 13](/SPEC.md#73-specification-requirements) it does not declare whether consent, approval or a step-up is required.
