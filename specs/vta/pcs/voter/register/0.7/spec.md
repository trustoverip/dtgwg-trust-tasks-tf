---
slug: vta/pcs/voter/register
version: "0.7"
title: "VTA PCS — Voter Register"
summary: "A voter's client asks its VTA for the blinded request that obtains the voter's ticket for one election; the VTA derives a voter key for that election alone and keeps the blinding state."
status: draft
targetFrameworkVersion: "0.8.0"
category: identity
keywords:
  - pcs
  - voting
  - election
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
    The request makes the VTA derive, and act with, the key the voter's ticket will be issued
    to. Where the transport does not already authenticate the caller, the proof is the only
    thing between that key and anyone who can reach the VTA.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: >-
    Consequential under SPEC §3, so SPEC §7.3 item 17 sets REQUIRED as the floor: a duplicate
    can only be absorbed inside a bounded window.
sideEffects:
  level: mutating
  rationale: >-
    On first use for an election, allocates the election's voter-key path and records the
    election (manifest digest, voting key, ballot box). Records the blinding state of the
    request, which voter/accept needs to unblind the community's answer.
retryClass: harmless
subjectPath: /contextId
exposure:
  discloses: metadata
  ingests: metadata
  actsAsSubject: true
  rationale: >-
    The VTA exercises the election's voter key to build a blinded request in the voter's name.
    Out: the request the community blind-signs — a commitment it cannot open — and the PCS
    identifier of a key used for this election alone. The key and the blinding state stay in
    the VTA.
retention:
  class: durable
  rationale: >-
    The election's record and the blinding state last until the ticket is accepted; the record
    lasts until the election is tallied or cancelled (CONVENTIONS §5.3).
errorCodes:
  - code: vta/pcs/voter/register:manifestMismatch
    meaning: "`manifestDigest` is neither the manifest's digest under conventions §10.1 nor the digest of its whole RFC 8785 canonicalization: the client read another manifest than the one passed."
    retryable: false
  - code: vta/pcs/voter/register:electionChanged
    meaning: "The engine holds this election under another manifest digest or voting key."
    retryable: false
  - code: vta/pcs/voter/register:unsupportedSuite
    meaning: "The parameters name a suite the engine does not implement."
    retryable: false
  - code: vta/pcs/voter/register:parametersInvalid
    meaning: "The voting parameters cannot be decoded."
    retryable: false
  - code: vta/pcs/voter/register:unsupportedSecrecy
    meaning: "The manifest's secrecy level is one whose cast task this engine does not serve: `open` is cast with vta/pcs/vote, `sealed` and `talliedEncrypted` with vta/pcs/vote-encrypted."
    retryable: false
  - code: vta/pcs/voter/register:ticketHeld
    meaning: "The engine already holds the voter's ticket for this election. One key and one ticket per election; there is nothing to request."
    retryable: false
  - code: vta/pcs/voter/register:memberNotHeld
    meaning: "`member` names a DID the engine holds no `authentication` key of, or one the caller may not act as."
    retryable: false
  - code: vta/pcs/voter/register:smallGroupNotConfirmed
    meaning: "The manifest is a small group vote's and the request does not state `smallGroupConfirmed: true`: the member must be told that the vote is not secret, and confirm it, before a ticket is requested (VTI-VOT-067)."
    retryable: false
  - code: vta/pcs/voter/register:membershipCredentialRequired
    meaning: "The manifest's roll rule is `credential` and the request names `member` but no `membershipCredential`, so the engine cannot build a ticket request the community would accept (vtc/elections/tickets/issue/0.3 `presentationRequired`, or `electionUnknown` for an election whose roll names a member party). Or `membershipCredential` is given without `member`, or under any other rule."
    retryable: false
  - code: vta/pcs/voter/register:membershipCredentialUnusable
    meaning: "`membershipCredential` names no credential in the vault the caller may present as `member`, or one whose subject is not `member`, whose issuer is not `manifest.roll.memberOf`, or whose validity period has ended."
    retryable: false
related:
  - vtc/elections/tickets/issue
  - vta/pcs/voter/accept
  - vta/pcs/vote
  - vta/pcs/root-request
  - vault/credentials/present
  - vault/credentials/query
---

## Abstract

The **VTA PCS — Voter Register** Trust Task is the first half of obtaining a voter's **ticket** for one election. The VTA derives a voter key for that election alone, builds the blinded request of [`vtc/elections/tickets/issue`](../../../../../vtc/elections/tickets/issue/0.3/spec.md) for the ticket class `voter/<electionId>`, and keeps the blinding state. The client sends the request to the community, signed by the voter's member DID, and hands the community's answer to [`vta/pcs/voter/accept`](../../../../../vta/pcs/voter/accept/0.1/spec.md). The engine's custody rules are those of the PCS engine ([VTA conventions §2](../../../../../vta/_shared/0.4/CONVENTIONS.md#2-custody)). The family's shared rules are in [`CONVENTIONS.md`](../../../../../voting/_shared/0.1/CONVENTIONS.md).

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.8.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

## Changes from 0.6

**The whole manifest only** (VTI-VOT-014). `manifest` is the `Manifest` of `voting/_shared/0.5`. `0.6` also admitted its `ManifestProjection`. The two have one digest, so an engine could not tell that the texts the member is asked to vote on were left out. A projection is now refused with `malformedRequest`.

**Longer DIDs.** The members of this task that hold a DID admit 8,192 characters (they admitted 2,048), so that a post-quantum `did:peer` fits. The manifest does not follow yet: `voting/_shared/0.5` admits 2,048 for each DID in it. Until a later version of it admits more, no election has a longer `community`, and a `listed` roll cannot name a longer `member`.

The request narrows, so this version does not declare `extends`. The response is unchanged. An engine that also serves `0.6` **SHOULD** refuse a projection there too. The manifest digest is computed as in `0.6`, so an election whose ticket was requested under `0.6` goes on under this version. `0.6` remains published.

## Changes from 0.5 to 0.6

- **The manifest digest of `voting/_shared/0.5`** (VTI-VOT-011, VTI-VOT-012; Conformance items 6 and 10). The engine computes `manifestDigest` as [conventions §10.1](../../../../../voting/_shared/0.1/CONVENTIONS.md#10-projections-commitments-the-crowd-floor-and-batches) gives it — the SHA-256 multihash of the RFC 8785 (JCS) canonicalization of the manifest's projection without text — so that a ticket requested for an election created under [`vtc/elections/create/0.6`](../../../../../vtc/elections/create/0.6/spec.md) names the digest the community and the ballot box hold. In `0.5` it took the digest over the whole manifest, which differs from it for any manifest carrying text, and every such ticket request failed `manifestMismatch` at the community.
- **An election registered before.** The request may name `manifestDigest`, the digest the community published ([`vtc/elections/show`](../../../../../vtc/elections/show/0.8/spec.md)). Where it is not the §10.1 digest and is the whole manifest's digest, the engine records that the election runs under the earlier rule and uses it for every later task of the election; where it is neither, the engine refuses with the new code **`manifestMismatch`**. Without it, the §10.1 digest is used.
- **The manifest or its projection.** `manifest` may be the `Manifest` or its `ManifestProjection` of `voting/_shared/0.5` (VTI-VOT-012): neither the ticket nor the digest needs a text. A projection serves only an election under the §10.1 rule.

`manifestDigest` in the response changes meaning, so this version does not declare `extends`. `0.5` remains published.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements), and the rules of the [voting conventions](../../../../../voting/_shared/0.1/CONVENTIONS.md) and of the [PCS engine conventions](../../../../../vta/_shared/0.4/CONVENTIONS.md), in addition to the requirements stated here.

A conforming **producer** (the client) **MUST**:

1. Pass the manifest, with its texts, and the voting parameters exactly as the community published them. Where `manifest.smallGroup` is true, first tell the member what [conventions §10.5](../../../../../voting/_shared/0.1/CONVENTIONS.md#105-small-group-votes) requires, prominently and by itself, and set `smallGroupConfirmed` to `true` only once the member has confirmed it for this election (VTI-VOT-067); never set it by default, from a remembered choice or on the member's behalf.
2. Send the community the response's `ticketDocument` unchanged when it carries one; otherwise send the response payload — `electionId`, `manifestDigest` and `request` — as the payload of a `vtc/elections/tickets/issue/0.3` document signed by the DID the roll admits, adding under a `credential` roll the presentation that request requires, which it obtains with [`vault/credentials/present`](../../../../../vault/credentials/present/0.1/spec.md) bound to that document's `id` and the community. Pass the community's response to `vta/pcs/voter/accept`.
3. Name the voter's membership DID as `member` where the engine holds its key, so that the request reaches the community signed as the voter without the client holding that key. Under a `credential` roll, `member` is the DID the membership credential names as its subject, and the client names that credential as `membershipCredential` — the one the member chose to present, after being shown whose credential counts ([`vtc/elections/show`](../../../../../vtc/elections/show/0.9/spec.md), VTI-VOT-090).

A conforming **consumer** (the PCS engine) **MUST**:

1. Validate the document per [SPEC §7.2](/SPEC.md#72-consumer-requirements).
2. Refuse a caller without standing under [Authorization](#authorization) with `permissionDenied`.
3. Refuse a suite it does not implement with `vta/pcs/voter/register:unsupportedSuite`, and a `votingKey` it cannot decode with `vta/pcs/voter/register:parametersInvalid`.
4. Refuse with `malformedRequest` a manifest whose `community` is not `community`, and a `manifest` that carries `titleDigest`, `descriptionDigest`, a question's `textDigest` or an option's `labelDigest`: it is a projection ([conventions §10.1](../../../../../voting/_shared/0.1/CONVENTIONS.md#10-projections-commitments-the-crowd-floor-and-batches)), and the texts the member votes on are missing from it (VTI-VOT-014). Where `manifest.smallGroup` is true, refuse with `vta/pcs/voter/register:smallGroupNotConfirmed` unless `smallGroupConfirmed` is `true` (VTI-VOT-067).
5. Refuse with `vta/pcs/voter/register:unsupportedSecrecy` a manifest whose `secrecy` is a level whose cast task it does not serve: [`vta/pcs/vote`](../../../vote/0.7/spec.md) for `open`, [`vta/pcs/vote-encrypted`](../../../vote-encrypted/0.7/spec.md) for `sealed` and `talliedEncrypted`. A ticket is the same at every level; only the cast differs.
6. Compute `manifestDigest` as [conventions §10.1](../../../../../voting/_shared/0.1/CONVENTIONS.md#10-projections-commitments-the-crowd-floor-and-batches) gives it: the SHA-256 multihash of the RFC 8785 (JCS) canonicalization of the manifest's projection without text. Where the request names `manifestDigest` and it differs from that digest: if the request's `manifestDigest` is the SHA-256 multihash of the whole manifest's RFC 8785 canonicalization, use that digest instead and record that the election runs under that earlier rule; otherwise refuse with `vta/pcs/voter/register:manifestMismatch`.
7. Where it already records this election for (`contextId`, `community`, `manifest.electionId`):
   1. refuse with `vta/pcs/voter/register:ticketHeld` if it holds the ticket;
   2. refuse with `vta/pcs/voter/register:electionChanged` if the recorded manifest digest or voting key differs from this request's;
   3. otherwise return the request it kept, unchanged — under the same key and the same blinding state — so that the community's answer to a request already sent can still be unblinded; and, where the request names `member`, the `ticketDocument` it kept for that `member`, unchanged — so that the community answers a resend with its first answer rather than as a second request — or, if it kept none for it, one built as item 9 provides.
8. Otherwise allocate a fresh derivation path under the context's base for this election alone (VTI-VOT-023, [CONVENTIONS §5.2](../../../../../voting/_shared/0.1/CONVENTIONS.md#5-custody-vta)), derive the voter key from it, and build the blinded root request for the class `voter/<electionId>` under the deployment `<community>#voting-pcs` ([CONVENTIONS §3.1–3.2](../../../../../voting/_shared/0.1/CONVENTIONS.md#3-cryptographic-binding)).
9. Where the request names `member`: refuse with `vta/pcs/voter/register:memberNotHeld` unless the engine holds an `authentication` key of `member` that the caller may act as, under the same rule by which it acts as a persona elsewhere. Where `manifest.roll.rule` is `credential`, refuse with `vta/pcs/voter/register:membershipCredentialRequired` unless the request names `membershipCredential`, and with `vta/pcs/voter/register:membershipCredentialUnusable` unless the vault holds under it a credential the caller may present as `member`, whose subject is `member`, whose issuer is `manifest.roll.memberOf` and whose validity period has not ended; under any other rule, or without `member`, a request naming `membershipCredential` is refused `vta/pcs/voter/register:membershipCredentialRequired`. Then build `ticketDocument` — a `vtc/elections/tickets/issue/0.3` request document with a fresh random `id`, `issuer` `member`, `recipient` `community`, an `issuedAt` of now and, where it sets one, an `expiresAt` no later than the manifest's `votingClosesAt`, whose payload is exactly this response's `electionId`, `manifestDigest` and `request`, and, under a `credential` roll, `presentation`: a presentation of that one credential, made as `member`, with `nonce` the document's `id` and `domain` (or, for an SD-JWT, `aud`) `community`, disclosing nothing the community's check does not read — and sign it with that key for `authentication`. The engine signs only this document type, only with this payload, and presents only this credential, only to `community`, only bound to this document: neither `member` nor `membershipCredential` confers any other signature or presentation. These checks come before item 8, so a refused `member` or `membershipCredential` allocates nothing.
10. Record the election — the path, `manifestDigest` and the rule it was computed by, `votingKey` and the manifest's `ballotBox` — keep the request, its blinding state and any `ticketDocument` under the protection of the context's key records ([VTA conventions §2.3](../../../../../vta/_shared/0.4/CONVENTIONS.md#2-custody)), and return the request and the `ticketDocument`: never the key, nor the blinding state.

A consumer **MUST NOT** derive a voter key from a path used for any other key, nor reuse one election's voter key for another. A key per election is what keeps the PCS identifier the community records from linking one election's ticket to the next.

The retry class ([SPEC §7.3](/SPEC.md#73-specification-requirements) item 25) is `harmless`: a repeat returns the request the engine kept, unchanged, and makes no second one.

## Authorization

The authority is **standing over the context** the voter belongs to ([conventions §4](../../../../../voting/_shared/0.1/CONVENTIONS.md#4-authorization)). Where it is expressed as a capability, the registered value is **`pcsVoter`** — see `Capability` in [`device/_shared`](../../../../../device/_shared/0.2/device-binding.schema.json). It is not `sign`, and a VTA **MUST NOT** require `sign` for this task, nor satisfy it under `pcsVetter` or `pcsApplicant`. Signing `ticketDocument` as `member` is part of this task, not a general signature: it needs `pcsVoter` and standing to act as `member`, and nothing more — exactly as `vta/pcs/vote` signs the cast. Presenting `membershipCredential` in it is likewise part of this task: it is a presentation of one credential the member holds, to the one community and bound to the one document item 9 fixes, and needs no standing beyond that and the standing to present the credential from the vault that [`vault/credentials/present`](../../../../../vault/credentials/present/0.1/spec.md) would need. Verifying the `issuer`, the transport identity or the `proof` establishes who asked ([SPEC §7.2 item 10](/SPEC.md#72-consumer-requirements)), never that they may.

## Definitions

- **`contextId`** — the context the voter key belongs to.
- **`community`** — the community's DID.
- **`parameters`** — the community's published voting parameters (`VotingParameters`).
- **`manifest`** — the election's manifest (`Manifest`), with its texts.
- **`electionId`**, **`manifestDigest`** (response) — the election, and the digest the engine computed. The client compares it with the digest the community and the ballot box show.
- **`request`** (response) — the blinded ticket request. With `electionId` and `manifestDigest` it is exactly the `vtc/elections/tickets/issue` payload to send.
- **`smallGroupConfirmed`** (request) — the client's statement that the member was told a small group vote is not secret, and confirmed it.
- **`member`** (request) — the voter's membership DID at the community, when the engine holds its key; under a `credential` roll, the subject of the membership credential for `manifest.roll.memberOf`.
- **`membershipCredential`** (request) — under a `credential` roll, with `member`: the vault handle of the membership credential the engine presents in `ticketDocument`.
- **`ticketDocument`** (response) — the `vtc/elections/tickets/issue/0.3` request, signed as `member`, to send unchanged; under a `credential` roll it carries the presentation of `membershipCredential`. Present exactly when the request named `member`.

## Request

The client sends the request to its VTA. The payload is the top-level schema in [`payload.schema.json`](payload.schema.json).

### Example

```json
{
  "id": "urn:uuid:7c1d0e5a-0000-4000-8000-000000a01001",
  "type": "https://trusttasks.org/spec/vta/pcs/voter/register/0.7#request",
  "issuer": "did:key:z6MkfClientWalletExampleKey1111111111111111111",
  "recipient": "did:webvh:QmVta:vta.example.com",
  "issuedAt": "2026-11-02T09:00:00Z",
  "threadId": "urn:uuid:7c1d0e5a-0000-4000-8000-000000a01009",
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
    }
  }
}
```

## Response

The VTA answers with the payload under `$anchor: "response"` in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error`, not a `#response` document.

### Example

```json
{
  "id": "urn:uuid:7c1d0e5a-0000-4000-8000-000000a01002",
  "type": "https://trusttasks.org/spec/vta/pcs/voter/register/0.7#response",
  "issuer": "did:webvh:QmVta:vta.example.com",
  "recipient": "did:key:z6MkfClientWalletExampleKey1111111111111111111",
  "issuedAt": "2026-11-02T09:00:01Z",
  "threadId": "urn:uuid:7c1d0e5a-0000-4000-8000-000000a01009",
  "payload": {
    "electionId": "board-2026",
    "manifestDigest": "zQmbWqxBEKC3P8tqsKc98xmWNzrzDtRLMiMPL8wBuTGsMnR",
    "request": {
      "label": "voter/board-2026",
      "id": "z4FvpxtP31f2HAEo4V9ffW3VRH1yZJAXY",
      "request": {
        "encoding": "zdjd2scJfUZZT8yfFVfG4UK8RADYCWWni",
        "t0": "zpKvJZS5uaUfGsbMyNW1JVTu1PXZPynmc",
        "proof": "zUCxgm6Xt5yph6DZFZW57AHAA1PdCt1Ny"
      }
    }
  }
}
```

## Security & Privacy

### Data carried

In: the manifest and the community's voting parameters, both public to the voter. Out: a PCS identifier and a commitment the community cannot open. The community learns, when the client sends the request, that the signer asked for a ticket — which it must, to apply the roll — and nothing it can later match against a cast: the ticket it signs is one it never sees ([CONVENTIONS §2](../../../../../voting/_shared/0.1/CONVENTIONS.md#2-separation)).

### Correlation

The identifier is that of a key used for this election alone, so two elections' requests are not linked by it. Within the election the community pairs the identifier with the signer by design; the blind issuance is what keeps that pairing from reaching the cast. The engine's audit records the operation, the caller, the context, the community, the election and the time, and never a tag (VTI-VOT-100).

### Retention

The blinding state lasts until `vta/pcs/voter/accept` consumes it. The election's record lasts until the election is tallied or cancelled; the voter key is never stored, only its path.

### Consent/purpose

To obtain the ticket that lets the voter cast a ballot in this election. Nothing else. This section is descriptive: per [SPEC §7.3 item 13](/SPEC.md#73-specification-requirements) it does not declare whether consent, approval or a step-up is required.
