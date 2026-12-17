---
slug: vta/credentials/revoke
version: "0.2"
title: VTA Credentials — Revoke
summary: A context authority revokes a credential it previously issued, ending a cross-context share before its natural expiry.
status: draft
targetFrameworkVersion: "0.7.0"
category: credentials
keywords:
  - credentials
  - revocation
  - verifiable-credential
  - cross-domain
  - share
authors:
  - Glenn Gore (https://github.com/stormer78)
parties:
  - role: Issuing authority
    requirement: REQUIRED
    member: issuer
  - role: VTA
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: REQUIRED
  rationale: A revocation is an evidentiary record that an issued credential was withdrawn at a point in time; it is replayed by an auditor and relied on by verifiers, so transport-independent integrity is required.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: Revocation is irreversible and is read by every verifier afterwards. Replayed after the subject was issued a replacement it revokes the replacement, and the verifiers see only the outcome.
sideEffects:
  level: destructive
  rationale: "Revokes a previously-issued credential, ending a cross-context share before its natural expiry."
consequences:
  - "Relying parties treat the credential as revoked; the share cannot be resumed under it."
subjectPath: /credentialId
exposure:
  discloses: none
  actsAsSubject: false
errorCodes:
  - code: vta/credentials/revoke:notFound
    meaning: No issued credential with the given id is known to this VTA.
    retryable: false
related:
  - vta/credentials/issue
  - acl/revoke
  - vtc/endorsements/revoke
knownImplementations:
  - https://github.com/OpenVTC/verifiable-trust-infrastructure
---

## Abstract

The **VTA Credentials — Revoke** Trust Task withdraws a credential a VTA previously issued via [`vta/credentials/issue`](../../issue/0.3/spec.md), ending a cross-context share before its `validUntil`. The VTA records the revocation against the credential's id; a verifier that consults the VTA — or that relies on the VTA's short credential lifetimes — will no longer treat the credential as valid.

Revocation is **idempotent**: revoking a credential that is already revoked succeeds, and the `#response` reports `changed: false` with the original `revokedAt`, so the caller can still distinguish "I revoked it now" from "it was already gone".

This task complements the VTA's authoritative control surface — removing the consuming party's access ultimately rests on the VTA's ACL — but provides a credential-granular withdrawal for shares that were issued as standalone Verifiable Credentials.

### Credentials with published status

When the credential being revoked was issued under a claims profile that mandates a `credentialStatus` entry (see *Claims profiles* in [`vta/credentials/issue`](../../issue/0.3/spec.md) — currently `GovernancePolicyCredential`), recording the revocation is not enough: the consumer MUST also flip the credential's published status-list bit, and the `#response` reports the affected slot as `statusListIndex` so the caller can confirm the externally-visible effect. The slot is **never reclaimed** — reusing it would silently un-revoke the credential for any verifier holding a cached list (the same rule [`vtc/endorsements/revoke`](../../../../vtc/endorsements/revoke/0.2/spec.md) states, whose mechanics this adopts).

Two paths revoke a profile credential, and they differ on purpose. **Supersession** happens inside `vta/credentials/issue` (the single-active rule revokes the predecessor atomically and reports it as `supersedes`); an operator rotating policy never calls this task. **This task** is the emergency withdrawal — the policy is wrong and there is no successor yet. After it, no active policy credential exists for the domain, and a conforming enforcement component fails closed rather than reverting to local configuration.

## Status of this Document

This is a **draft** *Trust Task specification* per [SPEC.md §5.3](/SPEC.md#53-maturity-levels); the schema **MAY** change without notice. Feedback via the [issue tracker](https://github.com/trustoverip/dtgwg-trust-tasks-tf/issues).

## Changes from 0.1

- **Revoking a revoked credential succeeds.** 0.1 refused it with `alreadyRevoked`, an error for a request whose outcome, a revoked credential, already held. Under [SPEC.md §7.2](/SPEC.md#72-consumer-requirements) *Relationship to idempotency* a setting operation whose target already has the requested state succeeds, and may report whether the call changed anything (trustoverip/dtgwg-trust-tasks-spec#38). 0.2 drops the code, and its `#response` carries a required `changed`: `true` when this call revoked the credential, `false` when it was already revoked. `revokedAt` is then the original revocation's instant, not this call's.
- A retry of a lost revocation therefore succeeds instead of failing, and a caller that needs to know who revoked first still can.

`0.1` remains published. A producer **SHOULD** read a 0.1 VTA's `alreadyRevoked` as the success it now is, with `changed: false`.

## Conformance

[[RFC2119]](https://www.rfc-editor.org/rfc/rfc2119) and [[RFC8174]](https://www.rfc-editor.org/rfc/rfc8174) key-word conventions apply.

A conforming **producer** (the issuing authority) **MUST**:

1. Emit a *Trust Task document* whose `type` is `https://trusttasks.org/spec/vta/credentials/revoke/0.2`, with itself as `issuer` and the VTA as `recipient`.
2. Populate `payload.credentialId` with the id returned by the original issuance.
3. Include a `proof` member per [SPEC.md §4.7](/SPEC.md#47-proof).

A conforming **consumer** (the VTA) **MUST**:

1. Validate the document and verify the `proof`.
2. Respond with `vta/credentials/revoke:notFound` when the id is unknown.
3. Where the credential is already revoked, change nothing and return the `#response` document with `changed: false` and the `revokedAt` recorded by the revocation that took effect. It **MUST NOT** flip a status-list bit again or record a second revocation.
4. Otherwise mark the credential revoked (recording `revokedAt`) and return the `#response` document with `changed: true`.

## Authorization

*Stated in anticipation of [SPEC §7.3](/SPEC.md#73-specification-requirements) item 15, which binds specifications targeting framework 0.4; this one targets 0.1, where the declaration is not yet required.*

The authorization evidence this task presupposes is the producer's standing as the **issuing authority for the credential named by `payload.credentialId`** — in the ordinary case, the party that issued it. The VTA establishes that from the authenticated producer identity and its own issuance record.

Neither the `notFound` error nor the `changed` flag is that check. Both are statements about the credential's state, and a consumer that returns them without first establishing standing has told an unauthorized caller whether a credential exists and whether it is live. Where the producer lacks standing the VTA refuses with `permissionDenied`, and **SHOULD** do so without distinguishing an unknown credential from one the caller may not revoke.

The authorization decision is the *consumer*'s alone. This section describes the evidence the task assumes, not an obligation to authorize any particular party, and per [SPEC §7.2](/SPEC.md#72-consumer-requirements) item 10 verifying the `proof` establishes who asked, never that they may.

## Definitions

* **Issuing authority.** The party instructing revocation; identified by `issuer`.
* **VTA.** The party that issued the credential and holds its record; identified by `recipient`.
* **Credential id.** The `credentialId` returned by `vta/credentials/issue`.

## Request

```json
{
  "id": "2d51b8a0-7c33-4e12-9af4-1b6e0c2d3f55",
  "type": "https://trusttasks.org/spec/vta/credentials/revoke/0.2",
  "issuer": "did:web:vta.example",
  "recipient": "did:web:vta.example",
  "issuedAt": "2026-06-24T10:30:00Z",
  "payload": {
    "credentialId": "urn:uuid:c0ffee00-1234-4abc-9def-0123456789ab",
    "reason": "The operator withdrew the share."
  }
}
```

## Response

```json
{
  "id": "7a0e9c41-2f88-4b6d-a3e1-9c0b5d2e4f76",
  "type": "https://trusttasks.org/spec/vta/credentials/revoke/0.2#response",
  "issuer": "did:web:vta.example",
  "recipient": "did:web:vta.example",
  "issuedAt": "2026-06-24T10:30:01Z",
  "threadId": "2d51b8a0-7c33-4e12-9af4-1b6e0c2d3f55",
  "payload": {
    "credentialId": "urn:uuid:c0ffee00-1234-4abc-9def-0123456789ab",
    "revokedAt": "2026-06-24T10:30:01Z",
    "changed": true
  }
}
```

## Security & Privacy

### Data carried

The request carries the credential's identifier and an optional `reason`. The response carries the identifier, when the revocation took effect, whether this call changed anything, and, for a credential with published status, its status-list index. No credential contents move in either direction.

### Correlation and disclosure

`notFound`, `changed` and `revokedAt` all describe a credential's state, so a VTA returns them only after it has established the caller's standing (see *Authorization*). A caller without standing gets `permissionDenied` whether or not the credential exists or is live.

### Retention

The revocation is permanent and is recorded with its instant and `reason`. A repeat records nothing new, so the record shows when the credential was first revoked, not when someone last asked. The `reason` is free text read by auditors, and a producer **MUST NOT** put credential contents in it.

### Consent/purpose

The credential is revoked at the decision of the issuing authority. The subject and any holder are not asked, and this task states no consent requirement ([SPEC §7.3](/SPEC.md#73-specification-requirements) item 13). A REQUIRED proof makes every revocation attributable.

### Replay

`issuedAt` is REQUIRED for the reason the front matter gives, and the consumer applies its acceptance window to it. A repeat inside that window changes nothing.
