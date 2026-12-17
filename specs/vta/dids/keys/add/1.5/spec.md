---
slug: vta/dids/keys/add
version: "1.5"
extends: "1.4"
title: "VTA DIDs — Keys Add"
summary: "An administrator adds a newly minted key to the attestation, operational or messaging role of a key-role identity — a post-quantum attestation key beside a classical one — under any eligible DID method."
status: draft
targetFrameworkVersion: "0.6.0"
category: key-management
keywords:
  - vta
  - did
  - key roles
  - add key
  - post-quantum
  - proof set
parties:
  - role: Administrator
    requirement: REQUIRED
    member: issuer
  - role: VTA
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: REQUIRED
  rationale: "Adding a key widens what can speak for the identity; for the attestation role, what can sign its credentials. The VTA must attribute the addition independently of the transport."
issuedAtRequirement:
  requirement: REQUIRED
  rationale: "A replayed addition would add a second key. Only a window in which the document is too old to execute prevents that."
sideEffects:
  level: destructive
  rationale: "Publishes a new key in a role of a public identity, in an append-only history; under did:webvh the change also moves the update key."
consequences:
  - "A new key is published in the role and can sign (or, for messaging, receive) for the identity."
  - "Under did:webvh, the change also moves the identity's update key to its committed successor."
subjectPath: /did
exposure:
  discloses: metadata
  actsAsSubject: false
  ingests: none
  rationale: "Returns the preview and the new key's public record. No key material."
retention:
  class: durable
  rationale: "The key's custodian record and the audit row are part of the identity's key history."
errorCodes:
  - code: "vta/dids:notFound"
    meaning: "No such identity is held by this VTA, or the caller cannot reach its context."
    retryable: false
  - code: "vta/dids:versionConflict"
    meaning: "The identity's latest version no longer matches `expectedVersionId`."
    retryable: false
  - code: "vta/dids:previewStale"
    meaning: "The `previewId` is unknown, expired, applied, based on a superseded version, or for a different request."
    retryable: false
  - code: "vta/dids:unsupportedKeyType"
    meaning: "The key type cannot serve the role, is not in the VTA's accepted set, or cannot be minted for the role's custody."
    retryable: false
  - code: "vta/dids:rotationInProgress"
    meaning: "The role already has a change staged, overlapping or awaiting approval."
    retryable: false
  - code: "vta/dids:notKeyRoleIdentity"
    meaning: "The identity was not created with key roles. Create a new identity with key roles instead."
    retryable: false
  - code: "vta/dids:notApplicableToRole"
    meaning: "`update` and `authenticator` keys are not added by this task."
    retryable: false
  - code: "vta/dids:methodNotEligible"
    meaning: "The identity's method has no eligible profile — a held identity under a method such as `did:key`, whose identifier is its key; `details.missing` lists the criteria it fails."
    retryable: false
  - code: "vta/dids:assuranceLevelMismatch"
    meaning: "The added key would render a lower level than the identity's: at level 3, an `attestation` key the VTA would derive from the seed, keep in a backup or protect at rest with the seed. A level is raised with `vta/dids/upgrade` and never lowered."
    retryable: false
  - code: "vta/dids:pqRequired"
    meaning: "The VTA's own identity is `pq`, and the request's proof carries no verifying ML-DSA proof, or the request came over a channel without post-quantum protection (CONVENTIONS.md §21.5)."
    retryable: false
related:
  - vta/dids/keys/list
  - vta/dids/keys/retire
  - vta/dids/keys/rotate
  - auth/step-up/approve-request
  - auth/step-up/approve-response
  - trust-task-next-step
---

## Abstract

**VTA DIDs — Keys Add** puts a newly minted key into the `attestation`, `operational` or
`messaging` role of a key-role identity, beside the keys already there. Its main use is
algorithm agility: an ML-DSA-44 `attestation` key beside an Ed25519 one, so the identity's
credentials carry a proof set a post-quantum verifier can require (VTI-KEY-103, VTI-KEY-104)
while a classical verifier checks the Ed25519 proof
([conventions §14](../../../_shared/0.5/CONVENTIONS.md#14-algorithm-agility-and-post-quantum-keys)).

The key is minted by the role's origin — generated for `attestation`, derived for
`operational` and `messaging` — when the preview is computed, so the approval binds the exact
public key. It is published `active`: an added key replaces nothing, so no verifier relies
on its absence, and the cache horizon does not apply.

`update` keys move by rotation, and `authenticator` keys are enrolled by the passkey
ceremony; both are refused here (`vta/dids:notApplicableToRole`).

## Status of this Document

This is a **draft** *Trust Task specification* per [SPEC.md §5.3](/SPEC.md#53-maturity-levels); the schema **MAY** change without notice.

## Conformance

[[RFC2119]](https://www.rfc-editor.org/rfc/rfc2119) and [[RFC8174]](https://www.rfc-editor.org/rfc/rfc8174) key-word conventions apply. The [key-role conventions](../../../_shared/0.5/CONVENTIONS.md) are part of this specification.

A conforming **consumer** (the VTA) **MUST**:

1. Refuse an identity that is not a key-role identity, and refuse `update` or
   `authenticator`. Refuse an identity whose method has no profile eligible for key roles
   (`vta/dids:methodNotEligible`, [§3.2](../../../_shared/0.5/CONVENTIONS.md#32-eligibility)),
   carrying the criteria it fails in `details.missing`.
2. Refuse a `keyType` that does not suit the role, is not accepted, or that it cannot mint
   for the role's custody (`vta/dids:unsupportedKeyType`), and never substitute one. Refuse
   `mlkem768x25519` the same way: only a posture change adds the Trust Spanning Protocol key
   ([conventions §2.2](../../../_shared/0.5/CONVENTIONS.md#22-algorithms-by-role),
   [§21.3](../../../_shared/0.5/CONVENTIONS.md#213-keys-follow-services)).
3. Mint the key at preview time by the role's origin
   ([§5.1](../../../_shared/0.5/CONVENTIONS.md#51-generated-and-derived-roles-and-why)), publish
   it in exactly the role's relationship and in `keyRoles` under a fragment derived from the
   key, with its custodian record created atomically.
4. Refuse, with `vta/dids:assuranceLevelMismatch`, an addition that would render a lower
   level than the identity's
   ([§3.4](../../../_shared/0.5/CONVENTIONS.md#34-key-assurance-levels)) — at level 3, an
   `attestation` key it would derive from the seed, keep in a backup or protect at rest
   with the seed rather than independently of it (§3.4.1). It **MUST** refuse rather than
   publish a key of the lower level. A key type the level's custody cannot hold at all is
   `vta/dids:unsupportedKeyType` (item 2).
5. Follow [conventions §6](../../../_shared/0.5/CONVENTIONS.md#6-approval), and audit
   `did.keys.add`, including refusals.

### A step-up hold is a next step

This version answers a step-up hold as [SPEC §8.6](/SPEC.md#86-reserved-response-type-slugs)
requires: with a *next step*, never an *error response*. It replaces the second paragraph of
[conventions §6.2](../../../_shared/0.5/CONVENTIONS.md#62-step-up-is-bound-to-the-preview), which refused the request
with `vta/dids:stepUpRequired`; the rest of §6.2 applies unchanged, so the step-up is still
bound, and bound to the `previewId`. A conforming consumer (the VTA):

1. **MUST** answer a request whose `previewId` names a live plan, and which its policy holds
   for a bound step-up it does not yet have, with a
   [`trust-task-next-step/0.1`](../../../../../trust-task-next-step/0.1/spec.md) document whose `continuation` is `resubmit` and
   whose `expects` has one entry: `typeUri`
   `https://trusttasks.org/spec/auth/step-up/approve-response/0.7`, and as its `hint` an
   [`auth/step-up/approve-request/0.7`](../../../../../auth/step-up/approve-request/0.7/spec.md) payload delivered as that specification's
   *Inline delivery* says — `boundTo` a digest of the task type and `previewId` salted with
   the step-up's `challenge`, `sessionId` absent, and a `reason` naming the identity, the role
   and the operation in words (§6.2).
2. **MUST** answer a request with no `previewId`, which its policy would hold for a step-up,
   by computing and storing the preview as for a dry run (§6.1) and answering with a next
   step whose `continuation` is `proceed` and whose `expects` has one entry: `typeUri` this
   task's own Type URI, and as its `hint` the `#response` payload the dry run would have
   returned — `outcome: "preview"` with the `preview`, its `previewId` included — valid
   against this specification's response schema. Nothing is applied, and no step-up is
   issued, until a request carries that `previewId` back.
3. **MUST NOT** answer either hold with `permissionDenied`, `taskFailed` or any other
   *error response*. A step-up the approver declines ends the hold: the VTA answers the
   request as refused (`permissionDenied`) when the producer next sends it.

The producer renders the VTA's preview, never one it computed (§6.1), obtains the
[`approve-response/0.7`](../../../../../auth/step-up/approve-response/0.7/spec.md) from its human, and on a `recorded` acknowledgement sends
the request again as `continuation: resubmit` directs — a new document in the same thread,
with the same payload and the same `previewId`. The approval is bound to that `previewId`, so
the VTA applies exactly the previewed plan or nothing, and a plan that has expired or been
moved past is `vta/dids:previewStale` as before. Where quorum is required, the VTA then
answers `pendingApproval` (§6.4).

## Authorization

Context `admin` or `super-admin` for `operational` and `messaging`; `super-admin` for
`attestation` ([conventions §7](../../../_shared/0.5/CONVENTIONS.md#7-authorization)).

## Request

```json
{
  "id": "urn:uuid:a1d2d000-0000-4000-8000-000000000001",
  "type": "https://trusttasks.org/spec/vta/dids/keys/add/1.5",
  "issuer": "did:key:z6MkSuperAdmin",
  "recipient": "did:webvh:QmVtaScid:vta.example",
  "issuedAt": "2026-11-05T09:00:00Z",
  "payload": {
    "did": "did:webvh:QmVtcScid:vtc.example",
    "role": "attestation",
    "keyType": "mldsa44",
    "expectedVersionId": "4-QmEntryFour",
    "dryRun": true,
    "reason": "Post-quantum attestation proofs alongside Ed25519"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-11-05T09:00:00Z",
    "verificationMethod": "did:key:z6MkSuperAdmin#z6MkSuperAdmin",
    "proofPurpose": "authentication",
    "proofValue": "z5Ab..."
  }
}
```

A `messaging` role that holds an X25519 key takes an ML-KEM-1024 key beside it the same way; the VTA publishes it in `keyAgreement` as a `Multikey` under `mlkem-1024-pub` ([conventions §2.2](../../../_shared/0.5/CONVENTIONS.md#22-algorithms-by-role)):

```json
{
  "id": "urn:uuid:a1d2d000-0000-4000-8000-000000000003",
  "type": "https://trusttasks.org/spec/vta/dids/keys/add/1.5",
  "issuer": "did:key:z6MkContextAdmin",
  "recipient": "did:webvh:QmVtaScid:vta.example",
  "issuedAt": "2026-12-14T09:00:00Z",
  "payload": {
    "did": "did:webvh:QmVtcScid:vtc.example",
    "role": "messaging",
    "keyType": "mlkem1024",
    "expectedVersionId": "5-QmEntryFive",
    "dryRun": true,
    "reason": "Post-quantum key agreement alongside X25519"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-12-14T09:00:00Z",
    "verificationMethod": "did:key:z6MkContextAdmin#z6MkContextAdmin",
    "proofPurpose": "authentication",
    "proofValue": "z5Ab..."
  }
}
```

## Response

```json
{
  "id": "urn:uuid:a1d2d000-0000-4000-8000-000000000002",
  "type": "https://trusttasks.org/spec/vta/dids/keys/add/1.5#response",
  "issuer": "did:webvh:QmVtaScid:vta.example",
  "recipient": "did:key:z6MkSuperAdmin",
  "issuedAt": "2026-11-05T09:00:01Z",
  "threadId": "urn:uuid:a1d2d000-0000-4000-8000-000000000001",
  "payload": {
    "did": "did:webvh:QmVtcScid:vtc.example",
    "outcome": "preview",
    "preview": {
      "previewId": "pv_11aa22bb33cc44dd55ee",
      "method": "webvh",
      "baseVersionId": "4-QmEntryFour",
      "expiresAt": "2026-11-05T10:00:00Z",
      "updateKeyRotates": true,
      "changes": [
        { "op": "addKey", "role": "attestation", "verificationMethod": "did:webvh:QmVtcScid:vtc.example#z2SyPq", "keyType": "mldsa44", "publicKeyMultibase": "z2SyPq", "relationships": ["assertionMethod"] },
        { "op": "rotateUpdateKey", "role": "update" }
      ],
      "document": { "id": "did:webvh:QmVtcScid:vtc.example", "keyRoles": { "attestation": ["did:webvh:QmVtcScid:vtc.example#z6MkAttest", "did:webvh:QmVtcScid:vtc.example#z2SyPq"] } }
    },
    "keys": [
      { "verificationMethod": "did:webvh:QmVtcScid:vtc.example#z2SyPq", "role": "attestation", "relationships": ["assertionMethod"], "keyType": "mldsa44", "publicKeyMultibase": "z2SyPq", "state": "pending" }
    ]
  }
}
```

(`document` abbreviated.) Failures use `trust-task-error`.

## Security & Privacy

### Data carried

A role and an algorithm in; the preview and the new key's public record out. No key material.

### Correlation

The new key is public. Its fragment is derived from the key, so it reveals nothing about the
deployment.

### Retention

The custodian record and the audit row are kept for the identity's life.

### Consent/purpose

The purpose is to widen a role, usually for algorithm agility. The consent surface renders the
preview, including the update-key movement under did:webvh.

## Changes from 1.4

- The shared definitions are pinned at [`vta/dids/_shared/0.5`](../../../_shared/0.5/CONVENTIONS.md#21-cryptographic-posture), which takes `KeyType` from `keys/_shared/0.5` — appending `mlkem768x25519`, the hybrid key the Trust Spanning Protocol encrypts to, which §2.2 admits for the `messaging` role and only a posture change adds — and adds the cryptographic posture of §21: the `CryptoPosture` an identity declares, the `declareCryptoPosture`, `setServiceAccept` and `requirePreRotation` changes and the warnings a preview may carry, and the preview's `cryptoPosture`. A VTA keeps an identity's declared posture true across this task's changes (§21.1, §21.3).
- `vta/dids:pqRequired` is declared: a VTA whose own identity is `pq` refuses a request without post-quantum protection with it (§21.5).
- `mlkem768x25519` is refused here with `vta/dids:unsupportedKeyType` (Conformance item 2): only a posture change adds it. Nothing else changes.
- `extends: "1.4"`: a consumer implementing 1.4 accepts 1.5 documents. `1.4` remains published.

## Changes from 1.3 to 1.4
- `mlkem768` and `mlkem1024` (ML-KEM, US NIST FIPS 203) are accepted wherever a key type is, and a `messaging` key may be one: the shared definitions are pinned at [`vta/dids/_shared/0.4`](../../../_shared/0.4/CONVENTIONS.md#22-algorithms-by-role), which takes `KeyType` from `keys/_shared/0.4` and admits ML-KEM for the `messaging` role beside `x25519`. Nothing else changes.
- `extends: "1.3"`: a consumer implementing 1.3 accepts 1.4 documents. `1.3` remains published.

## Changes from 1.2 to 1.3

- **Two family codes the task can reach are declared.** [Conventions §17](../../../_shared/0.3/CONVENTIONS.md#17-family-error-codes) requires every task that can reach a family code to declare it, and 1.2 omitted two: `vta/dids:methodNotEligible`, for a held identity whose method is not eligible for key roles (as [`keys/list/1.1`](../../list/1.1/spec.md) and [`update/1.2`](../../../update/1.2/spec.md) already declare), and `vta/dids:assuranceLevelMismatch`, for an addition that would lower a level-3 identity's level. Conformance items 1 and 4 say when each is sent. A 1.2 consumer could already send both; this version only says so.
- The payload schema is 1.2's unchanged, and declaring a code drops none, so this version declares `extends: "1.2"`. `1.2` remains published.

## Changes from 1.1 to 1.2

- `mldsa87` (ML-DSA-87) is accepted wherever a key type is: the key-role definitions are pinned at [`vta/dids/_shared/0.3`](../../../_shared/0.3/key-roles.schema.json), whose `KeyType` is [`keys/_shared/0.3`](../../../../../keys/_shared/0.3/key-record.schema.json)'s, and the conventions at [0.3](../../../_shared/0.3/CONVENTIONS.md), whose §2.2 admits `mldsa87` for the signing roles. An `mldsa87` key signs Data Integrity proofs under `mldsa87-jcs-2024`, which the W3C Quantum-Resistant Cryptosuites draft does not define, and no TSP message (CONVENTIONS.md §2.2).
- [`vta/dids/_shared/0.3`](../../../../../vta/dids/_shared/0.3/key-roles.schema.json) declares the bounds a new version owes (CONTRIBUTING-SPECS.md, "Bounds and URL members"): a threshold group's `participants` and `members` at most 32, and a role layout's `algorithms` at most 16. A bound added where there was none narrows the schema, so this version does not declare `extends: "1.1"`; a document within the bounds is otherwise one 1.1 accepts. `1.1` remains published.

## Changes from 1.0 to 1.1
- **A step-up hold is answered with a next step, not an error.** 1.0 refused a request
  needing a step-up with the error code `vta/dids:stepUpRequired`, carrying the step-up
  request in `details.stepUpRequest` and the plan in `details.preview`. A hold is not a
  refusal, and [SPEC §8.6](/SPEC.md#86-reserved-response-type-slugs) forbids answering one
  with an error response, so 1.1 drops the code and answers with a `trust-task-next-step`
  ([A step-up hold is a next step](#a-step-up-hold-is-a-next-step)): the step-up request
  travels as the `hint` of an entry naming `auth/step-up/approve-response`, as
  [`approve-request/0.6`](../../../../../auth/step-up/approve-request/0.6/spec.md) defines, and the plan as the `hint` of an entry naming this
  task, in the form a dry run returns it. The binding is unchanged: the step-up is bound to the
  `previewId`, and the plan applied is exactly the one previewed. The decision is recorded in
  [trustoverip/dtgwg-trust-tasks-spec#36](https://github.com/trustoverip/dtgwg-trust-tasks-spec/issues/36).
- The payload schema is 1.0's unchanged. The version does not declare `extends: "1.0"`,
  because it drops a declared error code, which the declared-extension rule does not admit.
- `1.0` remains published, and a client **MAY** accept both forms of the hold while the VTAs
  it talks to move to 1.1.
