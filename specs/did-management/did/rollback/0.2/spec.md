---
slug: did-management/did/rollback
version: "0.2"
title: DID Management — Rollback
summary: A DID owner reverts the slot's log chain to a prior published version, discarding the entries above that point, and only when the log's head is still the one the owner saw.
status: draft
targetFrameworkVersion: "0.7.0"
category: did-management
keywords: [did, did-hosting, rollback, revert, compare-and-swap]
authors:
  - Glenn Gore (https://github.com/stormer78)
parties:
  - role: DID owner
    requirement: REQUIRED
    member: issuer
    identifierScope: public
  - role: DID hosting service
    requirement: REQUIRED
    member: recipient
    identifierScope: public
proofRequirement:
  requirement: REQUIRED
  rationale: Rollback is destructive (entries above the target are discarded); the maintainer SHOULD retain a signed record of who authorised the revert and at what point in the chain.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: A rollback discards log entries irreversibly. The expected head bounds which entries a replay can discard, but if the same head entry is published again after the rollback, a replay would discard the entries above the target a second time. The issue time bounds that window.
sideEffects:
  level: destructive
  rationale: "Reverts the log chain to a prior version, discarding all entries above that point."
consequences:
  - "Discards the log entries above the target version; the discarded history cannot be recovered."
  - "A version that was resolvable and is discarded may later be published again with different content, so a resolver or watcher that cached it sees two documents for one version number."
subjectPath: /mnemonic
exposure:
  discloses: none
  actsAsSubject: false
errorCodes:
  - code: did-management/did/rollback:notOwner
    meaning: The caller is not the slot's owner or an admin.
    retryable: false
  - code: did-management/did/rollback:invalidTargetVersion
    meaning: The submitted `targetVersion` is not lower than the current `versionCount`, or is less than 1.
    retryable: false
  - code: did-management/did/rollback:headMismatch
    meaning: The log's current head is not the entry `expectedHeadDigestMultibase` names. The log changed after the requester read it, so the rollback would discard entries the requester never saw. Re-read the log and decide again.
    retryable: false
  - code: did-management:unknownDomain
    meaning: The submitted `domain` is not a known hosting domain. See [category conventions](../../../_shared/0.1/CONVENTIONS.md#2-unknown-domain-error).
    retryable: false
related:
  - did-management/did/register
  - did-management/did/log
---

## Abstract

The **DID Management — Rollback** Trust Task discards the log entries above `targetVersion`, returning the chain to that point. It is destructive, and there is no rollback of a rollback. The slot's owner uses it to recover from a mistaken publish, or from a key compromise that signed entries the owner does not want carried forward.

A rollback names the head it was decided against (`expectedHeadDigestMultibase`). The host refuses it when the head has moved, so a rollback discards exactly the entries its requester saw, never one published after the requester last read the log.

## Status of this Document

This is a **draft** *Trust Task specification* per [SPEC.md §5.3](/SPEC.md#53-maturity-levels); the schema **MAY** change without notice.

## Changes from 0.1

- **`expectedHeadDigestMultibase` (REQUIRED).** In 0.1, which entries a rollback discarded depended on when it executed, not on anything in the payload. A rollback delayed past a publish its sender never saw discarded that entry too ([#1223](https://github.com/trustoverip/dtgwg-trust-tasks-tf/issues/1223)). The host now compares the digest of its current head entry with this value, and refuses with `headMismatch` when they differ. An expected `versionCount` would not be enough: after a second rollback and a republish, the count can match while the entries differ.
- **`headMismatch`** is a new error code. `invalidTargetVersion` now also covers a `targetVersion` equal to the current `versionCount`, which would discard nothing.
- **Rewriting a published version is stated as a hazard.** A rollback may discard a version that resolvers have already seen, and a later publish can reuse its number with different content. This version keeps that ability, because recovering from a compromised key needs it. It says so in `consequences` and in *Security & Privacy*.
- Bounds on every member, and the parties' `identifierScope`, as the current framework requires.

## Conformance

[[RFC2119]](https://www.rfc-editor.org/rfc/rfc2119) and [[RFC8174]](https://www.rfc-editor.org/rfc/rfc8174) key-word conventions apply.

A conforming **producer** (the DID owner) **MUST**:

1. Emit a *Trust Task document* whose `type` is `https://trusttasks.org/spec/did-management/did/rollback/0.2`, with itself as `issuer` and the hosting service as `recipient`, carrying a `proof`.
2. Read the log (for example with [`did-management/did/log`](../../log/0.1/spec.md)) and set `expectedHeadDigestMultibase` to the digest of the head entry it read: a multihash over the exact bytes of that entry as the host serves it, multibase-encoded. For `webvh` that is the JSON Lines line without its line terminator; for `web`, the DID document as served.
3. Set `targetVersion` to the version the log returns to, lower than the head's version.

A conforming **consumer** (the hosting service) **MUST**:

1. Validate the document per [SPEC.md §7.2](/SPEC.md#72-consumer-requirements), and refuse a caller that is neither the slot's owner nor an admin with `notOwner`.
2. Refuse a `targetVersion` below 1, or not lower than the current `versionCount`, with `invalidTargetVersion`.
3. Compute the digest of its current head entry with the hash function `expectedHeadDigestMultibase` names, and refuse with `headMismatch` when it differs. Comparing the decoded multihash bytes, never the multibase strings, because the same digest has more than one multibase encoding.
4. Make the check of item 3 and the trim one atomic step, serialised with every publish to the slot, so that no entry can be appended between the check and the trim.
5. Trim the chain to `targetVersion`, and return the updated record and `removedVersions`.
6. Audit every rollback at higher severity than an ordinary publish, recording the discarded entries' digests.

## Request

```json
{
  "id": "urn:uuid:6b0f3a52-8c1e-4d27-9a40-1e5b7c2d9f31",
  "type": "https://trusttasks.org/spec/did-management/did/rollback/0.2",
  "issuer": "did:key:z6MkAliceOwnerExample",
  "recipient": "did:web:did.example.com",
  "issuedAt": "2026-12-17T10:00:00Z",
  "payload": {
    "mnemonic": "alice",
    "targetVersion": 3,
    "expectedHeadDigestMultibase": "uEiAW5c3Y8GZ5NfrmGZchzrS6btzwfPdh6UwauJUgEFkGbQ"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-12-17T10:00:00Z",
    "verificationMethod": "did:key:z6MkAliceOwnerExample#z6MkAliceOwnerExample",
    "proofPurpose": "authentication",
    "proofValue": "z3hRollbackRequestExampleProofValue"
  }
}
```

## Response

```json
{
  "id": "urn:uuid:0c4e8d17-5a92-4b3f-8e61-7d2a9c4b1e05",
  "type": "https://trusttasks.org/spec/did-management/did/rollback/0.2#response",
  "threadId": "urn:uuid:6b0f3a52-8c1e-4d27-9a40-1e5b7c2d9f31",
  "issuer": "did:web:did.example.com",
  "recipient": "did:key:z6MkAliceOwnerExample",
  "issuedAt": "2026-12-17T10:00:01Z",
  "payload": {
    "record": {
      "mnemonic": "alice",
      "owner": "did:key:z6MkAliceOwnerExample",
      "createdAt": "2026-06-01T10:00:00Z",
      "updatedAt": "2026-12-17T10:00:01Z",
      "versionCount": 3,
      "domain": "did.example.com",
      "disabled": false
    },
    "removedVersions": 2
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-12-17T10:00:01Z",
    "verificationMethod": "did:web:did.example.com#key-1",
    "proofPurpose": "authentication",
    "proofValue": "z4kRollbackResponseExampleProofValue"
  }
}
```

## Security & Privacy

### Data carried

The request names a slot (`mnemonic`, and optionally `domain`), a target version, and the digest of the head entry the requester saw. The digest commits to an entry the host already serves publicly, and discloses nothing the log does not. The response carries the slot's [`DidRecord`](../../../_shared/0.1/did-record.schema.json) and a count of discarded entries.

### Correlation

The record joins the slot to its owner's identifier, as every task in this family does. Both parties' identifier scopes are `public`. The host's identifier is the one resolvers already reach the hosting domain by. The owner's is the identifier the slot records as its owner, against which every mutation in this family is authorized; a pairwise identifier per request would leave the host no stable owner to check. `threadId` correlates the request and its response. The expected head digest is the digest of a public log entry, so it adds no join the log did not already allow.

### Retention

The host keeps the audit record of item 6, including the digests of the entries it discarded, for as long as it keeps the slot's audit trail. That record is what lets an owner, or a watcher, explain a version that resolved one way before the rollback and another way after it.

### Consent/purpose

The purpose is to let a slot's owner discard entries it did not intend to publish, or that a compromised key signed. Rewriting a published version is a hazard for every party that relies on the log being append-only. A `did:webvh` resolver or watcher that cached a discarded version will see two documents for one version number once the owner publishes again. An owner **SHOULD** prefer a new entry that restores the earlier state, or rotates the keys, where that serves the same purpose, and keep rollback for entries that must not be carried forward. A host **MAY** refuse to roll back past a version that witnesses have already approved.
