---
slug: vta/dids/keys/list
version: "1.4"
extends: "1.3"
title: "VTA DIDs — Keys List"
summary: "Read the key roles of a key-role identity under any eligible DID method: each role's keys and states, the update authority and whether a recovery key is committed, and the rotation history — in a public or a custody projection."
status: draft
targetFrameworkVersion: "0.8.0"
category: key-management
keywords:
  - vta
  - did
  - key roles
  - list
  - rotation history
parties:
  - role: Caller
    requirement: REQUIRED
    member: issuer
  - role: VTA
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: RECOMMENDED
  rationale: "A read; the transport authenticates the caller, and the projection returned depends only on the caller's ACL entry."
sideEffects:
  level: none
  rationale: "Reads custodian and rotation records; changes nothing."
delivery: synchronous
retryClass: none
exposure:
  discloses: metadata
  actsAsSubject: false
  ingests: none
  rationale: "Public key records, and for an administrator the custody state: which boundary holds a key, overlap deadlines, initiators, approvers and reasons. No key material."
retention:
  class: transient
  rationale: "The answer describes a version that the next change supersedes; nothing in it is evidence."
errorCodes:
  - code: "vta/dids:unsupportedKeyType"
    meaning: "The key type cannot serve the role, is not in the VTA's accepted set, cannot be minted for the role's custody, or is one this version of the task cannot carry (`mlkem1024p384`, CONVENTIONS.md §14 item 9)."
    retryable: false
  - code: "vta/dids:notFound"
    meaning: "No such identity is held by this VTA, or the caller cannot reach its context."
    retryable: false
  - code: "vta/dids:notKeyRoleIdentity"
    meaning: "The identity was not created with key roles. Create a new identity with key roles instead."
    retryable: false
  - code: "vta/dids:methodNotEligible"
    meaning: "The identity's method has no eligible profile."
    retryable: false
  - code: "vta/dids:pqRequired"
    meaning: "The VTA's own identity is `pq`, and the request's proof carries no verifying ML-DSA proof, or the request came over a channel without post-quantum protection (CONVENTIONS.md §21.5)."
    retryable: false
related:
  - vta/dids/keys/add
  - vta/dids/keys/rotate
  - vta/dids/keys/retire
  - vta/dids/keys/revoke
---

## Abstract

**VTA DIDs — Keys List** answers what a key-role identity's keys are, role by role, and what
has happened to them. It is the read every client shows before and after a change: the keys
in each role with their states, the update authority — including whether a recovery key is
committed (`recoveryCommitted`), which a client **SHOULD** show prominently when it is
`false` — and, on request, the rotation history.

The answer is in one of two projections
([conventions §11](../../../_shared/0.7/CONVENTIONS.md#11-what-a-caller-sees)): `public`, which
says nothing the published history does not, or `custody`, which adds pending keys, the
boundary and protection behind each key, schedules, initiators, approvers and reasons. The
response states which.

This task does not offer a single-key `get`. A key is identified by its verification method
within one identity, and every question about a key is a question about its role, so a list
filtered by `roles` answers it; a key that is not there is a statement the caller can act on,
not an existence oracle, because only callers who can reach the identity's context get any
answer at all (`vta/dids:notFound` otherwise).

## Status of this Document

This is a **draft** *Trust Task specification* per [SPEC.md §5.3](/SPEC.md#53-maturity-levels); the schema **MAY** change without notice.

## Conformance

[[RFC2119]](https://www.rfc-editor.org/rfc/rfc2119) and [[RFC8174]](https://www.rfc-editor.org/rfc/rfc8174) key-word conventions apply. The [key-role conventions](../../../_shared/0.7/CONVENTIONS.md) are part of this specification.

A conforming **consumer** (the VTA) **MUST**:

1. Refuse an identity that is not a key-role identity, without guessing roles
   (`vta/dids:notKeyRoleIdentity`).
2. Choose the projection from the caller's ACL entry
   ([§7](../../../_shared/0.7/CONVENTIONS.md#7-authorization)), and withhold from the public
   projection everything §11 lists.
3. Return one `KeyRoleSummary` per role asked for, including an empty one, and for `update`
   report `recoveryCommitted` truthfully, and `assuranceLevel` as a verifier would establish it
   (VTI-KEY-199) — below the level the document declares, if its structure does not support
   it, which is a defect the VTA reports rather than hides.
4. Always include a `revoked` key the document still lists.

## Authorization

Any ACL role reaching the identity's context sees the public projection; context `admin` and
`super-admin` see the custody projection.

## Request

```json
{
  "id": "urn:uuid:3c2b1a00-0000-4000-8000-000000000001",
  "type": "https://trusttasks.org/spec/vta/dids/keys/list/1.4",
  "issuer": "did:key:z6MkContextAdmin",
  "recipient": "did:webvh:QmVtaScid:vta.example",
  "issuedAt": "2026-11-04T08:00:00Z",
  "payload": { "did": "did:webvh:QmVtcScid:vtc.example", "roles": ["attestation", "update"] }
}
```

## Response

```json
{
  "id": "urn:uuid:3c2b1a00-0000-4000-8000-000000000002",
  "type": "https://trusttasks.org/spec/vta/dids/keys/list/1.4#response",
  "issuer": "did:webvh:QmVtaScid:vta.example",
  "recipient": "did:key:z6MkContextAdmin",
  "issuedAt": "2026-11-04T08:00:01Z",
  "threadId": "urn:uuid:3c2b1a00-0000-4000-8000-000000000001",
  "payload": {
    "did": "did:webvh:QmVtcScid:vtc.example",
    "method": "webvh",
    "versionId": "4-QmEntryFour",
    "projection": "custody",
    "roles": [
      {
        "role": "attestation",
        "relationships": ["assertionMethod"],
        "keys": [
          {
            "verificationMethod": "did:webvh:QmVtcScid:vtc.example#z6MkAttest",
            "role": "attestation",
            "relationships": ["assertionMethod"],
            "keyType": "ed25519",
            "publicKeyMultibase": "z6MkAttest",
            "state": "active",
            "publishedInVersionId": "1-QmEntryOne",
            "custody": { "keyId": "vtc-example:attest-1", "origin": "internal", "exportable": false, "neverExportable": true, "inBackups": false, "protection": "enclave", "boundary": "vta-primary" }
          }
        ]
      },
      {
        "role": "update",
        "relationships": [],
        "recoveryCommitted": true,
        "keys": [
          { "role": "update", "updateKeyClass": "routine", "keyType": "ed25519", "publicKeyMultibase": "z6MkRoutineFour", "state": "active", "publishedInVersionId": "4-QmEntryFour" },
          { "role": "update", "updateKeyClass": "routine", "keyType": "ed25519", "commitment": "QmRoutineFiveHash", "state": "committed", "publishedInVersionId": "4-QmEntryFour" },
          { "role": "update", "updateKeyClass": "recovery", "keyType": "ed25519", "commitment": "QmRecoveryHash", "state": "committed", "publishedInVersionId": "1-QmEntryOne", "custody": { "exportable": false, "neverExportable": true, "inBackups": false, "protection": "externalCustodian", "boundary": "board-safe" } }
        ]
      }
    ]
  }
}
```

Failures use `trust-task-error`.

## Security & Privacy

### Data carried

Public key records; for administrators, custody state. No key material, in any member or
`ext`. Boundary labels are opaque and VTA-assigned.

### Correlation

The public projection adds nothing to what resolving the identity reveals. The custody
projection reveals the deployment's custody layout, which is why it is limited to the
identity's administrators; `staged` and `retiring` are withheld from everyone else because
they tell an observer which published key is not in use.

### Retention

Transient: a caller **SHOULD NOT** retain the custody projection beyond the session that
asked for it.

### Consent/purpose

The purpose is to show an identity's key state to those who manage or rely on it.

## Changes from 1.3

- The shared definitions are pinned at [`vta/dids/_shared/0.7`](../../../_shared/0.7/CONVENTIONS.md#22-algorithms-by-role), which takes `KeyType` and `KeyOrigin` from [`keys/_shared/0.6`](../../../../../keys/_shared/0.6/key-record.schema.json) — appending `mlkem1024p384`, the hybrid `MLKEM1024-P384` key the JOSE algorithm `HPKE-10-KE` encrypts to, which §2.2 admits for the `messaging` role as a `keyAgreement` key only — and is otherwise 0.6.
- A listing can carry a `mlkem1024p384` key (`keyType`, and `publicKeyMultibase` in the form `keys/_shared/0.6` §11.4 defines). A VTA refuses a 1.3 request for an identity that holds one (conventions §14 item 9) rather than list it without the key. Nothing else changes.
- `targetFrameworkVersion` is 0.8.0, and the version declares `delivery: synchronous` and its retry class. `retryClass` is `none`: a listing changes nothing.
- `extends: "1.3"`: a consumer implementing 1.3 accepts the new version's documents. `1.3` remains published.

## Changes from 1.2 to 1.3

- The shared definitions are pinned at [`vta/dids/_shared/0.5`](../../../_shared/0.5/CONVENTIONS.md#21-cryptographic-posture), which takes `KeyType` from `keys/_shared/0.5` — appending `mlkem768x25519`, the hybrid key the Trust Spanning Protocol encrypts to, which §2.2 admits for the `messaging` role and only a posture change adds — and adds the cryptographic posture of §21: the `CryptoPosture` an identity declares, the `declareCryptoPosture`, `setServiceAccept` and `requirePreRotation` changes and the warnings a preview may carry, and the preview's `cryptoPosture`. A VTA keeps an identity's declared posture true across this task's changes (§21.1, §21.3).
- `vta/dids:pqRequired` is declared: a VTA whose own identity is `pq` refuses a request without post-quantum protection with it (§21.5). Nothing else changes.
- `extends: "1.2"`: a consumer implementing 1.2 accepts 1.3 documents. `1.2` remains published.

## Changes from 1.1 to 1.2
- `mlkem768` and `mlkem1024` (ML-KEM, US NIST FIPS 203) are accepted wherever a key type is, and a `messaging` key may be one: the shared definitions are pinned at [`vta/dids/_shared/0.4`](../../../_shared/0.4/CONVENTIONS.md#22-algorithms-by-role), which takes `KeyType` from `keys/_shared/0.4` and admits ML-KEM for the `messaging` role beside `x25519`. Nothing else changes.
- `extends: "1.1"`: a consumer implementing 1.1 accepts 1.2 documents. `1.1` remains published.

## Changes from 1.0 to 1.1

- `mldsa87` (ML-DSA-87) is accepted wherever a key type is: the key-role definitions are pinned at [`vta/dids/_shared/0.3`](../../../_shared/0.3/key-roles.schema.json), whose `KeyType` is [`keys/_shared/0.3`](../../../../../keys/_shared/0.3/key-record.schema.json)'s, and the conventions at [0.3](../../../_shared/0.3/CONVENTIONS.md), whose §2.2 admits `mldsa87` for the signing roles. An `mldsa87` key signs Data Integrity proofs under `mldsa87-jcs-2024`, which the W3C Quantum-Resistant Cryptosuites draft does not define, and no TSP message (CONVENTIONS.md §2.2).
- [`vta/dids/_shared/0.3`](../../../../../vta/dids/_shared/0.3/key-roles.schema.json) declares the bounds a new version owes (CONTRIBUTING-SPECS.md, "Bounds and URL members"): a threshold group's `participants` and `members` at most 32, and a role layout's `algorithms` at most 16, and the request's `roles` at most 16. A bound added where there was none narrows the schema, so this version does not declare `extends: "1.0"`; a document within the bounds is otherwise one 1.0 accepts. `1.0` remains published.
