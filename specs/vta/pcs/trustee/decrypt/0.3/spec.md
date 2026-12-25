---
slug: vta/pcs/trustee/decrypt
version: "0.3"
extends: "0.2"
title: "VTA PCS — Trustee Decrypt"
summary: "The trustee's VTA makes its partial decryption of each target, with proofs, and returns the voting/trustees/decrypt request signed as the trustee."
status: draft
targetFrameworkVersion: "0.8.0"
category: identity
keywords:
  - pcs
  - voting
  - trustee
  - vta
parties:
  - role: Client driving the trustee's VTA
    requirement: REQUIRED
    member: issuer
    identifierScope: pairwise
  - role: The trustee's VTA
    requirement: REQUIRED
    member: recipient
proofRequirement:
  request: REQUIRED
  response: RECOMMENDED
  rationale: >-
    The request makes the VTA act as the trustee with keys that decide the election's secrecy. Where the transport does not already authenticate the caller, the proof is the only thing between those keys and anyone who can reach the VTA.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: >-
    Consequential under SPEC §3, so SPEC §7.3 item 17 sets REQUIRED as the floor.
sideEffects:
  level: none
  rationale: >-
    Uses the key share; keeps nothing new.
retryClass: none
subjectPath: /contextId
exposure:
  discloses: metadata
  ingests: metadata
  actsAsSubject: true
  rationale: >-
    Out: partial decryptions with proofs.
retention:
  class: transient
  rationale: >-
    Nothing new is kept.
errorCodes:
  - code: vta/pcs/trustee/decrypt:trusteeNotHeld
    meaning: "The VTA holds no `authentication` key of `trustee` that the caller may act as, or the manifest does not name `trustee` as a trustee."
    retryable: false
  - code: vta/pcs/trustee/decrypt:keyNotHeld
    meaning: "This VTA holds no key share of the trustee for this election."
    retryable: false
  - code: vta/pcs/trustee/decrypt:authorizationInvalid
    meaning: "`authorization` is not a voting/trustees/authorize request signed by the election's community for this election, or `targets` are not the ones it pins, or its `closedAt` is in the future or before the manifest's `votingOpens`."
    retryable: false
  - code: vta/pcs/trustee/decrypt:alreadyDecrypted
    meaning: "This trustee has already decrypted another set of targets for this election."
    retryable: false
  - code: vta/pcs/trustee/decrypt:belowCrowdFloor
    meaning: "`ticketCount` is absent, is not the community's signed count for this election and manifest digest, or counts fewer tickets than the crowd floor (VTI-VOT-066). No partial decryption is made."
    retryable: true
  - code: vta/pcs/trustee/decrypt:belowTextThreshold
    meaning: "The manifest asks a text question, and the authorization pins fewer casts than its `textReleaseThreshold` (VTI-VOT-065). No partial decryption is made, now or later."
    retryable: false
related:
  - voting/trustees/decrypt
  - voting/trustees/status
---

## Abstract

The **VTA PCS — Trustee Decrypt** Trust Task makes the trustee's share of every decryption the result needs (CONVENTIONS §9.7), never before voting closes (VTI-VOT-063). The family's shared rules are in [`CONVENTIONS.md`](../../../../../voting/_shared/0.1/CONVENTIONS.md).

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.8.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

## Changes from 0.2

**The crowd floor, checked by the trustee** (VTI-VOT-066, VTI-CRD-053; [conventions §10.3](../../../../../voting/_shared/0.1/CONVENTIONS.md#10-projections-commitments-the-crowd-floor-and-batches); Conformance item 5). A ballot is hidden only among the parties who took a ticket, so under every roll rule trustees **MUST NOT** decrypt until the community's count of the tickets it issued reaches the crowd floor. The ballot box enforces this ([`voting/trustees/decrypt/0.2`](../../../../../voting/trustees/decrypt/0.2/spec.md)); the trustee's VTA now enforces it too, so that a ballot box alone cannot obtain a decryption below the floor. The request gains the optional member **`ticketCount`** — the community's signed [`voting/election/ticket-count`](../../../../../voting/election/ticket-count/0.1/spec.md) request, exactly as the board's `ticketCount` entry carries it — and the VTA refuses a decryption with the appended code **`belowCrowdFloor`** unless that count verifies as the community's for this election and manifest digest and is at least the floor: the larger of 10 and the floor the VTA's deployment states.

**The text threshold, checked by the trustee** (VTI-VOT-065; Conformance item 6). Where the manifest asks a `text` question, the VTA refuses with the appended code **`belowTextThreshold`** a decryption whose authorization pins fewer casts than the manifest's `textReleaseThreshold`: a decrypted ballot shows its written answers to every reader of the board.

The request gains an optional member and the error codes are appended, so this version declares `extends: "0.2"`. `0.2` remains published.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements), and the rules of the family's [conventions](../../../../../voting/_shared/0.1/CONVENTIONS.md), in addition to the requirements stated here.

A conforming **producer** (the client) **MUST**:

1. Pass the targets and the `authorization` voting/trustees/status reports — and the community's signed count it reports as `ticketCount` ([`voting/trustees/status/0.2`](../../../../../voting/trustees/status/0.2/spec.md)) — and send the returned document unchanged.

A conforming **consumer** (the VTA) **MUST**, in this order:

1. Validate the document per [SPEC §7.2](/SPEC.md#72-consumer-requirements).
2. Refuse with `vta/pcs/trustee/decrypt:trusteeNotHeld` unless it holds an `authentication` key of `trustee` the caller may act as.
3. Refuse with `vta/pcs/trustee/decrypt:keyNotHeld` unless it holds the trustee's key share for the election.
4. Refuse with `vta/pcs/trustee/decrypt:authorizationInvalid` unless `authorization` is a [`voting/trustees/authorize`](../../../../../voting/trustees/authorize/0.1/spec.md) request whose proof the VTA itself verifies as the community's — the `community` this election was enrolled for — naming this election and the manifest digest the VTA recorded for it ([`vta/pcs/trustee/enrol`](../../enrol/0.5/spec.md)), with a `closedAt` not in the future and not before the manifest's `votingOpens`, and `targets` number its `targetCount` and have the digest `targetsDigest` (CONVENTIONS §9.7). The ballot box alone cannot authorize a decryption.
5. Under every roll rule (VTI-VOT-066, [conventions §10.3](../../../../../voting/_shared/0.1/CONVENTIONS.md#10-projections-commitments-the-crowd-floor-and-batches)), refuse with `vta/pcs/trustee/decrypt:belowCrowdFloor` unless `ticketCount` is a [`voting/election/ticket-count`](../../../../../voting/election/ticket-count/0.1/spec.md) request whose proof the VTA itself verifies as the community's, naming this election and the manifest digest the `authorization` names, whose `ticketsIssued` is at least the crowd floor — the larger of 10 and the floor the VTA's deployment states, or 2 where the manifest the VTA recorded at enrolment is a small group vote's (VTI-VOT-067, [conventions §10.5](../../../../../voting/_shared/0.1/CONVENTIONS.md#105-small-group-votes)) and never on any later statement that it is one. Where the count is below the floor, the trustee **MUST NOT** decrypt for the election at all. An election registered under a version of [`voting/election/register`](../../../../../voting/election/register/0.5/spec.md) earlier than 0.5 has no count, and is decrypted with [`0.2`](../0.2/spec.md); a VTA that serves both **MUST** refuse `0.2` for an election it recorded, at enrolment, as running under the rules of `voting/election/register/0.5` ([`vta/pcs/trustee/enrol`](../../enrol/0.5/spec.md) Conformance item 4), so that the older version is no way around this check.
6. Where the manifest asks a `text` question (VTI-VOT-065), as [`vta/pcs/trustee/keys`](../../keys/0.6/spec.md) recorded, refuse with `vta/pcs/trustee/decrypt:belowTextThreshold` where the `authorization`'s `targetCount` — one target per counted sealed cast ([conventions §9.7](../../../../../voting/_shared/0.1/CONVENTIONS.md#97-decrypting)) — is below the manifest's `textReleaseThreshold`.
7. Decrypt one set of targets per election: keep the `targetsDigest` of the first decryption, and refuse with `vta/pcs/trustee/decrypt:alreadyDecrypted` any other.
8. Return the voting/trustees/decrypt request with one partial decryption per target, each with its Chaum–Pedersen proof, signed as `trustee`.

## Authorization

The authority is **standing over the context** the trustee persona lives in, expressed as the capability **`pcsTrustee`**, and standing to act as `trustee`. It is not `sign`: the VTA signs only this task's document as the trustee.

## Definitions

- **`targets`** — what to decrypt, exactly as the authorization pins.
- **`authorization`** — the community's authorization (CONVENTIONS §9.7).
- **`ticketCount`** — the community's signed count of the tickets it issued ([conventions §10.3](../../../../../voting/_shared/0.1/CONVENTIONS.md#103-the-crowd-floor-and-the-text-threshold)).

## Request

The payload is the top-level schema in [`payload.schema.json`](payload.schema.json).

### Example

```json
{
  "id": "urn:uuid:5a0e2c11-0000-4000-8000-0000000c1001",
  "type": "https://trusttasks.org/spec/vta/pcs/trustee/decrypt/0.3#request",
  "issuer": "did:key:z6MkfClientWalletExampleKey1111111111111111111",
  "recipient": "did:webvh:QmVta:vta.example.com",
  "issuedAt": "2026-11-15T09:00:00Z",
  "payload": {
    "contextId": "trustees",
    "community": "did:webvh:QmCommunity:vtc.example.org",
    "electionId": "board-2026",
    "trustee": "did:webvh:QmTrustee:alice.example",
    "targets": [
      {
        "question": "chair",
        "option": "ana",
        "ciphertext": {
          "a": "z4Lp9VmXkCq2Jt7HbR1NfWd8YsGa3Ue6ZoQi5MxKcTvPy",
          "b": "z4Lp9VmXkCq2Jt7HbR1NfWd8YsGa3Ue6ZoQi5MxKcTvPy"
        }
      }
    ],
    "authorization": {
      "id": "urn:uuid:5a0e2c11-0000-4000-8000-0000000c3001",
      "type": "https://trusttasks.org/spec/voting/trustees/authorize/0.1",
      "issuer": "did:webvh:QmCommunity:vtc.example.org",
      "recipient": "did:webvh:QmBallotBox:vote.example.net",
      "issuedAt": "2026-11-15T00:05:00Z",
      "payload": {
        "community": "did:webvh:QmCommunity:vtc.example.org",
        "electionId": "board-2026",
        "manifestDigest": "zQmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG",
        "head": {
          "electionId": "board-2026",
          "treeSize": 412,
          "rootHash": "zQmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG",
          "issuedAt": "2026-11-15T00:04:58Z"
        },
        "closedAt": "2026-11-15T00:00:00Z",
        "targetCount": 1,
        "targetsDigest": "zQmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG"
      },
      "proof": {
        "type": "DataIntegrityProof",
        "cryptosuite": "eddsa-jcs-2022",
        "verificationMethod": "did:webvh:QmCommunity:vtc.example.org#key-0",
        "proofPurpose": "authentication",
        "created": "2026-11-15T00:05:00Z",
        "proofValue": "z4ExampleCommunityProofValue"
      }
    },
    "ticketCount": {
      "id": "urn:uuid:5a0e2c11-0000-4000-8000-0000000c3002",
      "type": "https://trusttasks.org/spec/voting/election/ticket-count/0.1#request",
      "issuer": "did:webvh:QmCommunity:vtc.example.org",
      "recipient": "did:webvh:QmBallotBox:vote.example.net",
      "issuedAt": "2026-11-15T00:03:00Z",
      "payload": {
        "community": "did:webvh:QmCommunity:vtc.example.org",
        "electionId": "board-2026",
        "manifestDigest": "zQmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG",
        "ticketsIssued": 214
      },
      "proof": {
        "type": "DataIntegrityProof",
        "cryptosuite": "eddsa-jcs-2022",
        "verificationMethod": "did:webvh:QmCommunity:vtc.example.org#key-0",
        "proofPurpose": "authentication",
        "created": "2026-11-15T00:03:00Z",
        "proofValue": "z4ExampleCommunityProofValue"
      }
    }
  }
}
```

## Response

The answer is the payload under `$anchor: "response"` in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error`, not a `#response` document.

### Example

```json
{
  "id": "urn:uuid:5a0e2c11-0000-4000-8000-0000000c1002",
  "type": "https://trusttasks.org/spec/vta/pcs/trustee/decrypt/0.3#response",
  "issuer": "did:webvh:QmVta:vta.example.com",
  "recipient": "did:key:z6MkfClientWalletExampleKey1111111111111111111",
  "issuedAt": "2026-11-15T09:00:01Z",
  "threadId": "urn:uuid:5a0e2c11-0000-4000-8000-0000000c1001",
  "payload": {
    "document": {
      "id": "urn:uuid:0e2f9b1c-5d4a-4e3b-9a8c-7d6e5f4a3b2c",
      "type": "https://trusttasks.org/spec/voting/trustees/decrypt/0.1",
      "issuer": "did:webvh:QmTrustee:alice.example",
      "recipient": "did:webvh:QmBallotBox:vote.example.net",
      "issuedAt": "2026-11-15T09:00:01Z",
      "payload": {},
      "proof": {}
    }
  }
}
```

## Security & Privacy

### Data carried

Partial decryptions out; the key share stays.

### Correlation

Trustees are public by design (VTI-VOT-090); nothing here concerns a voter.

### Retention

Nothing new is kept.

### Consent/purpose

The VTA acts as the trustee only for this election's ceremony and decryption.
