---
slug: vtc/endorsements/revoke
version: "0.2"
title: VTC Endorsements — Revoke
summary: Revoke a community-issued statement credential, or a vetter role credential, by flipping its published status-list bit; a repeat revocation succeeds and reports that nothing changed.
status: draft
targetFrameworkVersion: "0.7.0"
category: credentials
keywords:
  - vtc
  - endorsements
  - credentials
  - revocation
  - status-list
authors:
  - Glenn Gore (https://github.com/stormer78)
parties:
  - role: community issuer
    requirement: REQUIRED
    member: issuer
  - role: community maintainer
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: REQUIRED
  rationale: Revocation withdraws a credential third parties rely on. The instruction MUST be attributable and non-repudiable.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: Revoking an endorsement, replayed after the member was endorsed again, removes the new endorsement. Endorsements are read by third parties, so the wrong one disappearing is visible to everyone and explicable by no one.
sideEffects:
  level: mutating
  rationale: "Flips the credential's published revocation bit; not reversible through this task."
consequences:
  - "Relying parties — including foreign communities — treat the endorsement as revoked from the next status-list fetch."
exposure:
  discloses: none
  actsAsSubject: false
errorCodes:
  - code: vtc/endorsements/revoke:notFound
    meaning: No endorsement with the supplied `endorsementId` exists in this community.
    retryable: false
---

## Abstract

The **VTC Endorsements — Revoke** Trust Task withdraws an issued endorsement by
flipping its bit on the community's shared Revocation status list, at the
`statusListIndex` allocated by `vtc/endorsements/issue`. Because that list is
published, revocation is visible to foreign verifiers without contacting this
community.

The credential revoked is a DTG Verifiable Statement Credential issued by
[`vtc/endorsements/issue`](../../issue/0.1/spec.md) — a `vetted/1` statement
recording the community's own identity check included — or the vetter role
credential — a Verifiable Authority Credential — issued by
[`vtc/vetting/vetters/grant`](../../../vetting/vetters/grant/0.1/spec.md), whose
record the community keeps under the same `endorsementId`. The member name is
kept from when both were endorsement credentials.

The response carries the registry-wide
[`RevocationReceipt`](../../../../credentials/_shared/0.2/credentials.schema.json)
plus the `statusListIndex` whose bit was flipped, so a caller can confirm the
published effect, and `changed`, which says whether this call revoked it.

## Changes from 0.1

- **Revoking a revoked endorsement succeeds.** 0.1 refused it with
  `alreadyRevoked`, an error for a request whose outcome already held. Under
  [SPEC.md §7.2](/SPEC.md#72-consumer-requirements) *Relationship to
  idempotency* a setting operation whose target already has the requested
  state succeeds, and may report whether the call changed anything
  (trustoverip/dtgwg-trust-tasks-spec#38). 0.2 drops the code and adds a
  required `changed` to the `#response`. On a repeat, `revocation` is the
  receipt of the revocation that took effect and `statusListIndex` its slot.
  The bit is still never flipped twice and no second audit envelope is
  emitted.
- The receipt is `credentials/_shared/0.2`'s `RevocationReceipt`, the same
  shape as 0.1's.

`0.1` remains published. A caller **SHOULD** read a 0.1 community's
`alreadyRevoked` as the success it now is, with `changed: false`.

## Conformance

Producer: supply `endorsementId`, optionally with a `reason` for the audit
record.

Consumer:

1. Verify the community-admin **or** issuer capability against the live ACL.
2. Respond `notFound` when the id is unknown.
3. Where the endorsement is already revoked, change nothing — do not re-flip
   the bit or re-emit audit envelopes — and return the `#response` document
   with `changed: false`, the receipt of the revocation that took effect, and
   its `statusListIndex`.
4. Otherwise flip the status-list bit, record `revokedAt` and the `reason`, and
   return the `#response` document with `changed: true`.

### Idempotency

Revocation is **idempotent**: a repeat succeeds and reports `changed: false`,
so the caller can still distinguish "I revoked it now" from "it was already
gone" without an error. This follows the framework's rule for setting
operations, the same rule `vta/credentials/revoke` follows from its 0.2.

> **History.** The superseded `credentials/endorsements/revoke/1.0` returned
> `200 OK` silently on re-revocation, and 0.1 replaced that with an error. 0.2
> keeps the success and adds the `changed` flag 1.0 lacked.

## Request

```json
{
  "id": "urn:uuid:6c1d2e3f-4a5b-4c6d-8e7f-9a0b1c2d3e4f",
  "type": "https://trusttasks.org/spec/vtc/endorsements/revoke/0.2",
  "issuer": "did:webvh:QmDanaScid1:kernel-vtc.example:dana",
  "recipient": "did:webvh:QmVtcScid:kernel-vtc.example",
  "issuedAt": "2026-12-17T09:00:00Z",
  "payload": {
    "endorsementId": "urn:uuid:3f1e2d4c-5b6a-4789-9abc-def012345678",
    "reason": "The vetted identity was found to be compromised."
  }
}
```

## Response

The second revocation of the same endorsement returns the first revocation's
receipt with `changed: false`:

```json
{
  "id": "urn:uuid:7d2e3f40-5b6c-4d7e-9f80-a1b2c3d4e5f6",
  "type": "https://trusttasks.org/spec/vtc/endorsements/revoke/0.2#response",
  "threadId": "urn:uuid:6c1d2e3f-4a5b-4c6d-8e7f-9a0b1c2d3e4f",
  "issuer": "did:webvh:QmVtcScid:kernel-vtc.example",
  "recipient": "did:webvh:QmDanaScid1:kernel-vtc.example:dana",
  "issuedAt": "2026-12-17T09:00:01Z",
  "payload": {
    "endorsementId": "urn:uuid:3f1e2d4c-5b6a-4789-9abc-def012345678",
    "revocation": {
      "credentialId": "urn:uuid:3f1e2d4c-5b6a-4789-9abc-def012345678",
      "revokedAt": "2026-12-16T18:42:10Z"
    },
    "statusListIndex": 4127,
    "changed": false
  }
}
```

## Security & Privacy

### Data carried

The request carries the endorsement's identifier and an optional `reason`. The response carries the identifier, the revocation receipt, the status-list slot and whether this call changed anything. No statement content moves in either direction. `reason` is free text recorded for audit: a caller **MUST NOT** put the endorsed member's personal data in it.

### Correlation

The published status list is the point: once the bit is flipped, any verifier holding the list learns that this credential was revoked, without contacting the community. The list reveals nothing else, and a repeat flips nothing, so it cannot be used to tell repeats apart. `notFound` and `changed` describe the endorsement's state, so the community returns them only after the admin-or-issuer gate.

### Retention

The revocation is permanent. The status-list slot is **not** reclaimed, because reusing it would silently un-revoke this credential for any verifier holding a cached copy of the list. The community keeps the revocation record, its instant and `reason`, for as long as it keeps the endorsement record. A repeat adds nothing to it.

### Consent/purpose

The endorsement is withdrawn at the decision of the community's administrators or the original issuer. The endorsed member is not asked, and this task states no consent requirement ([SPEC §7.3](/SPEC.md#73-specification-requirements) item 13). Behind the live-ACL admin-or-issuer gate with a REQUIRED framework proof, so every revocation is attributable.
