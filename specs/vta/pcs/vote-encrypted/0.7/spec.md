---
slug: vta/pcs/vote-encrypted
version: "0.7"
title: "VTA PCS — Vote Encrypted"
summary: "The voter's VTA checks a ballot against the manifest, encrypts it to the election key as the election's level requires, and returns the cast signed by a key made for it alone."
status: draft
targetFrameworkVersion: "0.8.0"
category: identity
keywords:
  - pcs
  - voting
  - ballot
  - encrypted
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
    As `vta/pcs/vote`: the request makes the VTA exercise the election's voter key and the ticket.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: >-
    Consequential under SPEC §3, so SPEC §7.3 item 17 sets REQUIRED as the floor.
sideEffects:
  level: mutating
  rationale: >-
    As `vta/pcs/vote`: records the cast it built, so a receipt can be checked against it.
retryClass: harmless
subjectPath: /contextId
exposure:
  discloses: metadata
  ingests: metadata
  actsAsSubject: true
  rationale: >-
    In: the plaintext ballot, which stays in the VTA. Out: the encrypted cast, signed by a one-time key.
retention:
  class: durable
  rationale: >-
    The cast's board leaf, and what else Conformance item 8 records of it, are kept with the
    voter's receipts for it, so a receipt can be checked against the board.
errorCodes:
  - code: vta/pcs/vote-encrypted:notFound
    meaning: "The engine holds no ticket for this election."
    retryable: false
  - code: vta/pcs/vote-encrypted:wrongLevel
    meaning: "The manifest's level is open: use vta/pcs/vote."
    retryable: false
  - code: vta/pcs/vote-encrypted:parametersInvalid
    meaning: "The voting parameters cannot be decoded, or name a voting key other than the one the ticket was issued under."
    retryable: false
  - code: vta/pcs/vote-encrypted:electionKeyInvalid
    meaning: "A step of `ceremony` is not its trustee's (CONVENTIONS §9.6), or the ceremony does not form an election key."
    retryable: false
  - code: vta/pcs/vote-encrypted:ballotInvalid
    meaning: "The ballot does not answer the manifest, or a tallied-encrypted ballot asks a question that is not a choice."
    retryable: false
  - code: vta/pcs/vote-encrypted:manifestMismatch
    meaning: "The manifest's digest, computed by the rule recorded at vta/pcs/voter/register, is not the digest recorded there, the manifest names another community, or the ballot's `electionId` or `manifestDigest` is not the manifest's."
    retryable: false
  - code: vta/pcs/vote-encrypted:notOpen
    meaning: "Voting is not open."
    retryable: false
related:
  - vta/pcs/vote
  - voting/ballot/cast-encrypted
---

## Abstract

The **VTA PCS — Vote Encrypted** Trust Task is [`vta/pcs/vote`](../../vote/0.7/spec.md) for the encrypted levels (CONVENTIONS §9.5): the ballot is sealed to the election key, or encrypted option by option with proofs, and the attestation binds the encrypted form. The family's shared rules are in [`CONVENTIONS.md`](../../../../voting/_shared/0.1/CONVENTIONS.md).

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.8.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

## Changes from 0.6

**The whole manifest only** (VTI-VOT-014). `manifest` is the `Manifest` of `voting/_shared/0.5`. `0.6` also admitted its `ManifestProjection`. The two have one digest, so an engine could not tell that the texts the member is asked to vote on were left out. A projection is now refused with `malformedRequest`.

**The member is shown the texts** (Conformance). A client shows each question by its `text` and each option by its `label`, and never a `key` in their place.

**Longer DIDs.** The members of this task that hold a DID admit 8,192 characters (they admitted 2,048), so that a post-quantum `did:peer` fits. The manifest does not follow yet: `voting/_shared/0.5` admits 2,048 for each DID in it. Until a later version of it admits more, no election has a longer `community` or `ballotBox`.

The request narrows, so this version does not declare `extends`. The response is unchanged. An engine that also serves `0.6` **SHOULD** refuse a projection there too. The manifest digest is computed as in `0.6`, so an election whose ticket was requested under `0.6` goes on under this version. `0.6` remains published.

## Changes from 0.5 to 0.6

- **The digest recorded at `voter/register`** (VTI-VOT-011; Conformance item 4). The engine computes the manifest's digest by the rule [`vta/pcs/voter/register/0.6`](../../voter/register/0.6/spec.md) recorded for the election — [conventions §10.1](../../../../voting/_shared/0.1/CONVENTIONS.md#10-projections-commitments-the-crowd-floor-and-batches), over the projection without text, unless the election runs under the earlier whole-manifest rule — binds the cast to it, and refuses with the new code **`manifestMismatch`** a manifest whose digest is not the one recorded, or that names another community. `0.5` built the cast "as `vta/pcs/vote` does", which took the whole manifest's digest, so every cast in an election created under [`vtc/elections/create/0.6`](../../../../vtc/elections/create/0.6/spec.md) with any text failed at the ballot box.
- **The manifest or its projection.** `manifest` may be the `Manifest` or the `ManifestProjection` of `voting/_shared/0.5` (VTI-VOT-012).

Encrypted casts are never committed (conventions §10.2 applies to `open` elections), so the cast is otherwise built as before. The rules for a lost response, and against storing the ballot or the response, are now stated ([Retry safety](#retry-safety)). The request accepts a projection, which `0.5`'s schema refuses, and the digest changes rule, so this version does not declare `extends`. `0.5` remains published.

**Behaviour change, made in place** after `0.6` was published, as a draft's may be ([SPEC §5.3](/SPEC.md#53-maturity-levels)): what the engine records of a cast is now stated, and includes what [`vta/pcs/voter/receipt/0.2`](../../voter/receipt/0.2/spec.md) needs to hold a receipt to the cast it answers (Conformance item 8). The code **`parametersInvalid`** is also added, for voting parameters that cannot be decoded or are not those the ticket was issued under (Conformance item 4). `vta/pcs/vote` has always had it. This task gave such a refusal no code, so an engine could answer it only with the framework's `taskFailed`, which an engine that predates the code still sends.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements), and the rules of the family's [conventions](../../../../voting/_shared/0.1/CONVENTIONS.md), in addition to the requirements stated here.

A conforming **producer** (the client) **MUST**:

1. Pass the ceremony vtc/elections/show carries (or, on a board the voter may read, voting/trustees/status's `steps`), the manifest and parameters exactly as published, and send the returned document to the ballot box itself, unchanged.
2. Hold the returned document until it has the ballot box's response, and resend that same document when the ballot box's response is lost, not calling this task again for the same ballot: encryption is randomised, so a new cast of the same ballot is a different cast to the ballot box, refused or recorded as a replacement as the manifest's `revote` rule says.
3. When this task's own response is lost, call this task again in a new document: the client never held the first cast, so it was never sent.

A conforming producer **MUST** show the member each question by its `text`, and each option by its `label`, from the manifest it passes, before the member answers. It **MUST NOT** show a `key` as if it were the text: where the manifest has no text for a question or an option, it says so (VTI-VOT-014).

A conforming producer **SHOULD NOT** set `idempotencyKey` on the request ([Retry safety](#retry-safety)).

A conforming **consumer** (the VTA) **MUST**, in this order:

1. Validate the document per [SPEC §7.2](/SPEC.md#72-consumer-requirements).
2. Refuse with `vta/pcs/vote-encrypted:notFound` unless it holds the ticket.
3. Refuse with `vta/pcs/vote-encrypted:wrongLevel` for an open manifest.
4. Compute the manifest's digest by the rule recorded at [`vta/pcs/voter/register`](../../voter/register/0.7/spec.md) for the election ([conventions §10.1](../../../../voting/_shared/0.1/CONVENTIONS.md#10-projections-commitments-the-crowd-floor-and-batches), unless the election was recorded under the earlier whole-manifest rule), and refuse with `vta/pcs/vote-encrypted:manifestMismatch` where it is not the digest recorded there, the manifest's `community` is not `community`, or the ballot's `electionId` or `manifestDigest` is not the manifest's (VTI-VOT-011).
   Refuse with `vta/pcs/vote-encrypted:parametersInvalid` a `votingKey` it cannot decode or that is not the one the ticket was issued under, as [`vta/pcs/vote/0.7`](../../vote/0.7/spec.md) item 5 does.
   Refuse with `vta/pcs/vote-encrypted:ballotInvalid` a ballot that does not answer the manifest (as `vta/pcs/vote`), or, tallied-encrypted, one with a question other than a choice.
5. Refuse with `vta/pcs/vote-encrypted:notOpen` outside the manifest's voting window.
6. Refuse with `vta/pcs/vote-encrypted:electionKeyInvalid` unless every step of `ceremony` is its trustee's (CONVENTIONS §9.6, the proof verified by the VTA itself) and the steps, replayed to `votingOpensAt`, form the election key. It encrypts under that key and no other: a key handed to it is one a community or a client could hold.
7. Build the encrypted form (CONVENTIONS §9.4 or §9.5) bound to this cast's tag, the attestation over its JCS bytes, and the cast document signed by a key made for it alone, as [`vta/pcs/vote/0.7`](../../vote/0.7/spec.md) does, the cast bound to the digest item 4 computed.
8. Before returning it, record of the cast what [`vta/pcs/vote/0.7`](../../vote/0.7/spec.md) item 11 records, under the same protection and the same prohibitions: the leaf hash of its board entry, here `{"kind": "encryptedCast", "cast": <cast>}`, its `tag` and hash, the `did:key` it is issued by, and the value that tells whether two casts are of the same ballot, made from the plaintext ballot.

A consumer **MUST** refuse with `malformedRequest`, before building anything, a `manifest` that carries `titleDigest`, `descriptionDigest`, a question's `textDigest` or an option's `labelDigest`: it is a projection ([conventions §10.1](../../../../voting/_shared/0.1/CONVENTIONS.md#10-projections-commitments-the-crowd-floor-and-batches)), and the texts the member votes on are missing from it (VTI-VOT-014).

A consumer **MUST NOT** write the plaintext ballot, the randomness it was encrypted with, or its response to durable storage, including as the record of a document it accepted or as the outcome of an `idempotencyKey` ([SPEC §7.2](/SPEC.md#72-consumer-requirements) items 11 and 14).

## Retry safety

The retry class ([SPEC §7.3](/SPEC.md#73-specification-requirements) item 25) is `harmless`, for the reasons [`vta/pcs/vote/0.7`](../../vote/0.7/spec.md#retry-safety) gives, and its rules apply here: every cast under one ticket carries the same tag and the ballot box counts at most one ballot per tag (VTI-VOT-041), so a repeat counts nothing. A consumer **MUST** ignore an `idempotencyKey` on this task and builds a new cast; the document it returns carries no key. A stored request would hold the plaintext ballot, and a stored response would tie the caller to the cast's tag.

## Authorization

As `vta/pcs/vote`: standing over the context, as `pcsVoter`.

## Definitions

- **`ceremony`** — the trustees' signed steps the election key forms from (CONVENTIONS §9.6).
- **`castDocument`** — the signed cast.

## Request

The payload is the top-level schema in [`payload.schema.json`](payload.schema.json).

### Example

```json
{
  "id": "urn:uuid:5a0e2c11-0000-4000-8000-0000000c1001",
  "type": "https://trusttasks.org/spec/vta/pcs/vote-encrypted/0.7#request",
  "issuer": "did:key:z6MkfClientWalletExampleKey1111111111111111111",
  "recipient": "did:webvh:QmVta:vta.example.com",
  "issuedAt": "2026-11-02T09:00:00Z",
  "payload": {
    "contextId": "personal",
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
            {
              "key": "ana",
              "label": "Ana"
            },
            {
              "key": "ben",
              "label": "Ben"
            }
          ],
          "minSelections": 1,
          "maxSelections": 1,
          "optional": false
        }
      ],
      "secrecy": "talliedEncrypted",
      "roll": {
        "rule": "members"
      },
      "registrationOpensAt": "2026-11-01T00:00:00Z",
      "votingOpensAt": "2026-11-08T00:00:00Z",
      "votingClosesAt": "2026-11-15T00:00:00Z",
      "revote": "replace",
      "board": {
        "visibility": "public",
        "auditors": []
      },
      "ballotBox": "did:webvh:QmBallotBox:vote.example.net",
      "allowEarlyClose": false,
      "resultsBeforeClose": false,
      "textReleaseThreshold": 10,
      "trustees": {
        "dids": [
          "did:webvh:QmTrustee:alice.example",
          "did:webvh:QmTrustee2:bob.example",
          "did:webvh:QmTrustee3:carol.example"
        ],
        "threshold": 2
      },
      "binding": true
    },
    "ballot": {
      "electionId": "board-2026",
      "manifestDigest": "zQmbWqxBEKC3P8tqsKc98xmWNzrzDtRLMiMPL8wBuTGsMnR",
      "answers": [
        {
          "question": "chair",
          "choice": [
            "ana"
          ]
        }
      ]
    },
    "ceremony": [
      {
        "id": "urn:uuid:0e2f9b1c-5d4a-4e3b-9a8c-7d6e5f4a3b2c",
        "type": "https://trusttasks.org/spec/voting/trustees/enrol/0.1",
        "issuer": "did:webvh:QmTrustee2:bob.example",
        "recipient": "did:webvh:QmBallotBox:vote.example.net",
        "issuedAt": "2026-11-02T09:00:01Z",
        "payload": {
          "community": "did:webvh:QmCommunity:vtc.example.org",
          "electionId": "board-2026",
          "transportKey": {
            "trustee": 2,
            "key": "z4Lp9VmXkCq2Jt7HbR1NfWd8YsGa3Ue6ZoQi5MxKcTvPy",
            "pok": {
              "c": "z3Hs8WkqL2mNvB7cR9xTyE4uJpQ1aZf6gDoK5iMt8n",
              "z": "z3Hs8WkqL2mNvB7cR9xTyE4uJpQ1aZf6gDoK5iMt8n"
            }
          }
        },
        "proof": {
          "type": "DataIntegrityProof",
          "cryptosuite": "eddsa-jcs-2022",
          "verificationMethod": "did:webvh:QmTrustee2:bob.example#key-0",
          "proofPurpose": "authentication",
          "created": "2026-11-02T09:00:01Z",
          "proofValue": "z4ExampleTrusteeProofValue"
        }
      }
    ]
  }
}
```

## Response

The answer is the payload under `$anchor: "response"` in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error`, not a `#response` document.

### Example

```json
{
  "id": "urn:uuid:5a0e2c11-0000-4000-8000-0000000c1002",
  "type": "https://trusttasks.org/spec/vta/pcs/vote-encrypted/0.7#response",
  "issuer": "did:webvh:QmVta:vta.example.com",
  "recipient": "did:key:z6MkfClientWalletExampleKey1111111111111111111",
  "issuedAt": "2026-11-02T09:00:01Z",
  "threadId": "urn:uuid:5a0e2c11-0000-4000-8000-0000000c1001",
  "payload": {
    "castDocument": {
      "id": "urn:uuid:0e2f9b1c-5d4a-4e3b-9a8c-7d6e5f4a3b2c",
      "type": "https://trusttasks.org/spec/voting/ballot/cast-encrypted/0.1",
      "issuer": "did:key:z6MkpVoteCastKey2222222222222222222222222222222",
      "recipient": "did:webvh:QmBallotBox:vote.example.net",
      "issuedAt": "2026-11-08T09:00:01Z",
      "payload": {},
      "proof": {}
    },
    "tag": "z3Hs8WkqL2mNvB7cR9xTyE4uJpQ1aZf6gDoK5iMt8n"
  }
}
```

## Security & Privacy

### Data carried

The plaintext ballot stays in the VTA; only its encryption leaves.

### Correlation

As `vta/pcs/vote`.

### Retention

As `vta/pcs/vote`.

### Consent/purpose

To cast the voter's ballot.
