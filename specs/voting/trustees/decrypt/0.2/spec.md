---
slug: voting/trustees/decrypt
version: "0.2"
extends: "0.1"
title: "Voting — Trustees — Decrypt"
summary: "After voting closes, a trustee publishes its partial decryption of every target, each with a proof it used its share of the election key."
status: draft
targetFrameworkVersion: "0.8.0"
category: governance
keywords:
  - voting
  - trustee
  - threshold
  - decryption
parties:
  - role: Trustee
    requirement: REQUIRED
    member: issuer
    identifierScope: public
  - role: Ballot box (voting service)
    requirement: REQUIRED
    member: recipient
    identifierScope: public
proofRequirement:
  request: REQUIRED
  response: REQUIRED
  rationale: >-
    A partial decryption decides the result together with others. It must be attributable to the trustee.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: >-
    Consequential under SPEC §3, so SPEC §7.3 item 17 sets REQUIRED as the floor.
sideEffects:
  level: mutating
  rationale: >-
    Appends a `partials` entry; once every target has `t` verified partials, the ballot box opens the sealed ballots or reads the totals, and tallies.
retryClass: harmless
subjectPath: /community
exposure:
  discloses: metadata
  ingests: metadata
  actsAsSubject: false
  rationale: >-
    In: partial decryptions with proofs. Out: the summary and phase.
retention:
  class: durable
  rationale: >-
    On the board for as long as the board (VTI-VOT-063).
errorCodes:
  - code: voting/trustees/decrypt:electionUnknown
    meaning: "No election with this identifier exists for this community."
    retryable: false
  - code: voting/trustees/decrypt:notDecrypting
    meaning: "Voting has not closed, the community has not authorized decryption, the election is already decrypted, or the board does not yet hold the community's ticket count."
    retryable: false
  - code: voting/trustees/decrypt:partialInvalid
    meaning: "A partial decryption's target is not one of the election's, its proof does not verify, or the board already holds other partials from this trustee."
    retryable: false
  - code: voting/trustees/decrypt:belowCrowdFloor
    meaning: "The community's ticket count on the board is below the election's crowd floor: nothing of the election is ever decrypted (VTI-VOT-066)."
    retryable: false
  - code: voting/trustees/decrypt:belowTextThreshold
    meaning: "The manifest asks a text question and fewer distinct tags than its `textReleaseThreshold` were admitted: nothing of the election is ever decrypted (VTI-VOT-065)."
    retryable: false
related:
  - voting/trustees/status
  - voting/result/show
  - vta/pcs/trustee/decrypt
---

## Abstract

The **Voting — Trustees — Decrypt** Trust Task publishes one trustee's share of every decryption the result needs (CONVENTIONS §9.7): each counted sealed cast, or each option's total in a tallied-encrypted election. No decryption is made before voting closes (VTI-VOT-063). The family's shared rules are in [`CONVENTIONS.md`](../../../../voting/_shared/0.1/CONVENTIONS.md).

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.8.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

## Changes from 0.1

The ballot box enforces the crowd floor (VTI-CRD-053, VTI-VOT-066) for an election registered under [`voting/election/register/0.5`](../../../election/register/0.5/spec.md), whatever its roll rule: it accepts no partial decryption until the board holds the community's ticket count ([`voting/election/ticket-count`](../../../election/ticket-count/0.1/spec.md)) of at least the election's crowd floor (consumer item 5, `notDecrypting`), and none ever where the count is below it — refused with the appended code **`voting/trustees/decrypt:belowCrowdFloor`**. Nor does it accept one ever where the manifest asks a `text` question and fewer distinct tags than its `textReleaseThreshold` were admitted, refused with the appended code **`voting/trustees/decrypt:belowTextThreshold`** (VTI-VOT-065): a decrypted ballot shows its written answers to every reader of the board. A trustee's partials are held once: the same partials sent again append nothing, and others from the same trustee are refused with `partialInvalid` (consumer item 7). The request, the response and every other code are unchanged, so this version declares `extends: "0.1"`. `0.1` remains published.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements), and the rules of the family's [conventions](../../../../voting/_shared/0.1/CONVENTIONS.md), in addition to the requirements stated here.

A conforming **producer** (the trustee, through its client) **MUST**:

1. Sign the request as the trustee's DID, with the partials its VTA made ([`vta/pcs/trustee/decrypt`](../../../../vta/pcs/trustee/decrypt/0.2/spec.md)) for the targets [`voting/trustees/status`](../../status/0.1/spec.md) lists.

A conforming **consumer** (the ballot box) **MUST**, in this order:

1. Validate the document per [SPEC §7.2](/SPEC.md#72-consumer-requirements).
2. Refuse with `permissionDenied` unless the proven signer is the manifest's `trustees.dids` entry at the payload's trustee index (VTI-VOT-062).
3. Refuse with `voting/trustees/decrypt:electionUnknown` for an election not registered for `community`.
4. Refuse with `voting/trustees/decrypt:notDecrypting` unless voting has closed, the community's authorization is on the board (CONVENTIONS §9.7), and the election is not yet tallied.
5. Where the election was registered under [`voting/election/register/0.5`](../../../election/register/0.5/spec.md) (VTI-VOT-065, VTI-VOT-066, [conventions §10.3](../../../_shared/0.1/CONVENTIONS.md#10-projections-commitments-the-crowd-floor-and-batches)): refuse with `voting/trustees/decrypt:belowCrowdFloor` when the board holds a `ticketCount` entry stating fewer tickets than the election's crowd floor, with `voting/trustees/decrypt:notDecrypting` when it holds none, and with `voting/trustees/decrypt:belowTextThreshold` when the manifest asks a `text` question and the casts on the board carry fewer distinct tags than its `textReleaseThreshold`. The ballot box **MUST NOT** record a partial in any of these cases, or disclose one it holds.
6. Refuse with `voting/trustees/decrypt:partialInvalid` unless every partial's target is one of the election's targets, with its ciphertext as the ballot box computes it, and its Chaum–Pedersen proof verifies against the trustee's verification key.
7. Hold one `partials` entry per trustee. Where the board already holds this trustee's, answer the same partials again with the election as it stands, appending nothing, and refuse any others with `voting/trustees/decrypt:partialInvalid`. Otherwise append the entry. When every target has `t` verified partials of distinct trustees, open each sealed ballot (appending an `unsealed` entry per ballot) or read each total, then tally and append the result.

The retry class ([SPEC §7.3](/SPEC.md#73-specification-requirements) item 25) is `harmless`: the board holds one `partials` entry per trustee, so a repeat appends nothing (item 7), and one trustee's partials never count twice towards the threshold. A trustee whose response was lost sends the same partials again: their proofs are randomised, so partials made anew are not the same ones.

## Authorization

The authority is **being the trustee the manifest names at that index**, after voting has closed and once the crowd the community counted reaches the floor.

## Definitions

- **`trustee`** — the decrypting trustee.
- **`partials`** — one partial decryption per target.

## Request

The payload is the top-level schema in [`payload.schema.json`](payload.schema.json).

### Example

```json
{
  "id": "urn:uuid:5a0e2c11-0000-4000-8000-0000000c1001",
  "type": "https://trusttasks.org/spec/voting/trustees/decrypt/0.2#request",
  "issuer": "did:webvh:QmTrustee:alice.example",
  "recipient": "did:webvh:QmBallotBox:vote.example.net",
  "issuedAt": "2026-11-02T09:00:00Z",
  "payload": {
    "community": "did:webvh:QmCommunity:vtc.example.org",
    "electionId": "board-2026",
    "trustee": 1,
    "partials": [
      {
        "target": {
          "question": "chair",
          "option": "ana",
          "ciphertext": {
            "a": "z4Lp9VmXkCq2Jt7HbR1NfWd8YsGa3Ue6ZoQi5MxKcTvPy",
            "b": "z4Lp9VmXkCq2Jt7HbR1NfWd8YsGa3Ue6ZoQi5MxKcTvPy"
          }
        },
        "d": "z4Lp9VmXkCq2Jt7HbR1NfWd8YsGa3Ue6ZoQi5MxKcTvPy",
        "proof": {
          "c": "z3Hs8WkqL2mNvB7cR9xTyE4uJpQ1aZf6gDoK5iMt8n",
          "z": "z3Hs8WkqL2mNvB7cR9xTyE4uJpQ1aZf6gDoK5iMt8n"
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
  "type": "https://trusttasks.org/spec/voting/trustees/decrypt/0.2#response",
  "issuer": "did:webvh:QmBallotBox:vote.example.net",
  "recipient": "did:webvh:QmTrustee:alice.example",
  "issuedAt": "2026-11-02T09:00:01Z",
  "threadId": "urn:uuid:5a0e2c11-0000-4000-8000-0000000c1001",
  "payload": {
    "election": {
      "electionId": "board-2026",
      "community": "did:webvh:QmCommunity:vtc.example.org",
      "manifestDigest": "zQmbWqxBEKC3P8tqsKc98xmWNzrzDtRLMiMPL8wBuTGsMnR",
      "state": "registration",
      "ballotsAdmitted": 0,
      "head": {
        "electionId": "board-2026",
        "treeSize": 3,
        "rootHash": "zQmPXME1oRtoT627YKaDPDQ3PwA8tdP9rWuAAweLzqSwAWT",
        "issuedAt": "2026-11-02T09:00:01Z"
      }
    },
    "phase": "dealing"
  }
}
```

## Security & Privacy

### Data carried

Partial decryptions are below the threshold individually and reveal nothing on their own; together they reveal what the level allows — each ballot of a sealed election, only totals of a tallied-encrypted one.

### Correlation

The trustee's and the ballot box's identifier scope is `public`. Trustees are named in the manifest and public by design (VTI-VOT-090): anyone recounting the election must be able to tell which trustee published what, which a pairwise identifier would prevent. The ballot box's DID is public for the same reason — the community and every voter must reach the same box, and its signed heads are evidence only under a DID everyone knows. Nothing here concerns a voter.

### Retention

Kept on the board for as long as the board is (VTI-VOT-070): the result is recomputed from it.

### Consent/purpose

Collected to form the election key or decrypt its result, and for nothing else.
