---
slug: vta/pcs/trustee/enrol
version: "0.5"
title: "VTA PCS — Trustee Enrol"
summary: "The trustee's VTA generates the election's transport key and returns the voting/trustees/enrol request signed as the trustee."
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
  level: mutating
  rationale: >-
    On first use for the election, generates and keeps the transport key's secret; a repeat returns the same key.
retryClass: harmless
subjectPath: /contextId
exposure:
  discloses: metadata
  ingests: metadata
  actsAsSubject: true
  rationale: >-
    In: the manifest and its digest. Out: the transport key and its proof, signed as the trustee. The secret stays in the VTA.
retention:
  class: durable
  rationale: >-
    The transport secret is kept until the trustee's shares are opened.
errorCodes:
  - code: vta/pcs/trustee/enrol:trusteeNotHeld
    meaning: "The VTA holds no `authentication` key of `trustee` that the caller may act as, or the manifest does not name `trustee` as a trustee."
    retryable: false
  - code: vta/pcs/trustee/enrol:notTrustee
    meaning: "The manifest's `trustees.dids` does not list `trustee`."
    retryable: false
  - code: vta/pcs/trustee/enrol:manifestMismatch
    meaning: "`manifestDigest` is neither the manifest's digest under conventions §10.1 nor, for a manifest that is not a projection, the digest of its whole RFC 8785 canonicalization; the manifest names another community or election; or the trustee enrolled in this election under another digest."
    retryable: false
  - code: vta/pcs/trustee/enrol:rulesNotStated
    meaning: "The manifest carries no text, so its digest is the same under either rule, and the request names no `crowdFloor`: the VTA cannot tell which rules the election runs under. For an election registered under `voting/election/register/0.5` or later, send its `crowdFloor`; one registered earlier is enrolled in with `0.4`."
    retryable: false
related:
  - voting/trustees/enrol
  - vta/pcs/trustee/deal
---

## Abstract

The **VTA PCS — Trustee Enrol** Trust Task makes the trustee's VTA the custodian of its transport key (CONVENTIONS §9.6 item 1): the secret never leaves the VTA, and the client carries the signed enrolment to the ballot box. The family's shared rules are in [`CONVENTIONS.md`](../../../../../voting/_shared/0.1/CONVENTIONS.md).

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.8.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

## Changes from 0.4

- **The manifest digest of `voting/_shared/0.5`** (VTI-VOT-011, VTI-VOT-012; Conformance item 4). Every proof a trustee makes is bound to the election by its manifest digest ([conventions §9.2, §9.3](../../../../../voting/_shared/0.1/CONVENTIONS.md#92-election-context-and-ciphertexts)). The VTA now computes that digest as [conventions §10.1](../../../../../voting/_shared/0.1/CONVENTIONS.md#101-the-manifest-digest-and-the-projection-without-text) gives it — over the manifest's projection without text — and records it, so that the enrolment verifies in an election registered with [`voting/election/register/0.5`](../../../../../voting/election/register/0.5/spec.md). `0.4` took the digest over the whole manifest, so every step of a trustee in such an election would have been refused as another election's.
- **An election registered before.** The request may name `manifestDigest`, the digest the election was registered under. Where it is not the §10.1 digest and is the whole manifest's, the VTA records that the election runs under the earlier rule and uses it for every later task of the election; where it is neither, it refuses with the new code **`manifestMismatch`**. Without it, the §10.1 digest is used.
- **The manifest or its projection.** `manifest` may be the `Manifest` or the `ManifestProjection` of `voting/_shared/0.5`, so that a trustee takes part in an election whose ballot box holds only the projection.
- **The rules an election runs under** (Conformance item 4). The optional member `crowdFloor` names the floor registered with the election. A manifest may carry no text at all, and then both digest rules give the same digest; without this member the VTA could take an earlier election for one that needs a ticket count, which it could then never decrypt, or a later one for an election that needs none. A request that leaves it open is refused with **`rulesNotStated`**.
- Targets framework 0.8.0 and declares its retry class.

The request accepts a projection, which `0.4`'s schema refuses, and the digest changes rule, so this version does not declare `extends`. `0.4` remains published.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements), and the rules of the family's [conventions](../../../../../voting/_shared/0.1/CONVENTIONS.md), in addition to the requirements stated here.

A conforming **producer** (the client) **MUST**:

1. Pass the manifest exactly as the community published it, or its projection exactly as [`voting/election/show`](../../../../../voting/election/show/0.5/spec.md) answers it, name as `manifestDigest` the digest the election was registered under and as `crowdFloor` the crowd floor registered with it (`election.manifestDigest` and `election.crowdFloor` in that answer, the second absent for an election registered before `voting/election/register/0.5`), and send the returned document unchanged.

A conforming **consumer** (the VTA) **MUST**, in this order:

1. Validate the document per [SPEC §7.2](/SPEC.md#72-consumer-requirements).
2. Refuse with `vta/pcs/trustee/enrol:trusteeNotHeld` unless it holds an `authentication` key of `trustee` the caller may act as.
3. Refuse with `vta/pcs/trustee/enrol:notTrustee` unless `trustee` is in the manifest's `trustees.dids`.
4. Compute the manifest's digest as [conventions §10.1](../../../../../voting/_shared/0.1/CONVENTIONS.md#101-the-manifest-digest-and-the-projection-without-text) gives it. Where the request names `manifestDigest` and it differs from that digest: if `manifest` is not a projection and `manifestDigest` is the SHA-256 multihash of the whole manifest's RFC 8785 canonicalization, use that digest instead and record that the election runs under that earlier rule; otherwise refuse with `vta/pcs/trustee/enrol:manifestMismatch`. Refuse with the same code where the manifest's `community` or `electionId` is not the request's, or where this trustee already enrolled in this election under another digest. Then settle which rules the election runs under: those of `voting/election/register/0.5` where the request names `crowdFloor` or the manifest carries a text and the digest is the §10.1 one; the earlier rules where the digest is the whole manifest's. Refuse with `manifestMismatch` a `crowdFloor` named with the whole manifest's digest where the two digests differ, and with `vta/pcs/trustee/enrol:rulesNotStated` a manifest that carries no text, whose two digests are equal, with no `crowdFloor`. Refuse with `manifestMismatch` a `crowdFloor` that is not 2 where `manifest.smallGroup` is true, or is below 10 where it is not. Record the digest, the rules, the `crowdFloor` and whether the election is a small group vote (VTI-VOT-067, [conventions §10.5](../../../../../voting/_shared/0.1/CONVENTIONS.md#105-small-group-votes)).
5. Generate, once per (context, community, election, trustee), a transport secret `k` from a path allocated under the context's base, and keep it under the context's key records; a repeat uses the same.
6. Return the voting/trustees/enrol request for `T = k·G` with its Schnorr proof, bound to the digest item 4 recorded, signed as `trustee` for `authentication`.

The retry class ([SPEC §7.3](/SPEC.md#73-specification-requirements) item 25) is `harmless`: a repeat uses the transport key and the digest the first enrolment fixed.

## Authorization

The authority is **standing over the context** the trustee persona lives in, expressed as the capability **`pcsTrustee`**, and standing to act as `trustee`. It is not `sign`: the VTA signs only this task's document as the trustee.

## Definitions

- **`manifest`** — the election's manifest, or its projection without text.
- **`manifestDigest`** (optional) — the digest the election was registered under.
- **`crowdFloor`** (optional) — the crowd floor registered with the election; sent for every election registered under `voting/election/register/0.5` or later.
- **`document`** — the signed enrolment.

## Request

The payload is the top-level schema in [`payload.schema.json`](payload.schema.json).

### Example

```json
{
  "id": "urn:uuid:5a0e2c11-0000-4000-8000-0000000c1001",
  "type": "https://trusttasks.org/spec/vta/pcs/trustee/enrol/0.5#request",
  "issuer": "did:key:z6MkfClientWalletExampleKey1111111111111111111",
  "recipient": "did:webvh:QmVta:vta.example.com",
  "issuedAt": "2026-11-02T09:00:00Z",
  "payload": {
    "contextId": "trustees",
    "community": "did:webvh:QmCommunity:vtc.example.org",
    "electionId": "board-2026",
    "trustee": "did:webvh:QmTrustee:alice.example",
    "crowdFloor": 10,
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
  "type": "https://trusttasks.org/spec/vta/pcs/trustee/enrol/0.5#response",
  "issuer": "did:webvh:QmVta:vta.example.com",
  "recipient": "did:key:z6MkfClientWalletExampleKey1111111111111111111",
  "issuedAt": "2026-11-02T09:00:01Z",
  "threadId": "urn:uuid:5a0e2c11-0000-4000-8000-0000000c1001",
  "payload": {
    "document": {
      "id": "urn:uuid:0e2f9b1c-5d4a-4e3b-9a8c-7d6e5f4a3b2c",
      "type": "https://trusttasks.org/spec/voting/trustees/enrol/0.1",
      "issuer": "did:webvh:QmTrustee:alice.example",
      "recipient": "did:webvh:QmBallotBox:vote.example.net",
      "issuedAt": "2026-11-02T09:00:01Z",
      "payload": {},
      "proof": {}
    }
  }
}
```

## Security & Privacy

### Data carried

A public key and proof out; the secret stays.

### Correlation

Trustees are public by design (VTI-VOT-090); nothing here concerns a voter.

### Retention

The transport secret is kept until the ceremony completes; the manifest digest and its rule until the election is decrypted or cancelled.

### Consent/purpose

The VTA acts as the trustee only for this election's ceremony and decryption.
