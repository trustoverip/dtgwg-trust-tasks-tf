---
slug: vta/dids/keys/rotate
version: "1.8"
extends: "1.7"
title: "VTA DIDs — Keys Rotate"
summary: "An administrator rotates one key role of a key-role identity: successors staged, switched in at the cache horizon, predecessors retired after an overlap. For the update role, the authority moves on or the recovery commitment is replaced."
status: draft
targetFrameworkVersion: "0.8.0"
category: key-management
keywords:
  - vta
  - did
  - key roles
  - rotate
  - pre-rotation
  - overlap
  - recovery key
parties:
  - role: Administrator
    requirement: REQUIRED
    member: issuer
  - role: VTA
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: REQUIRED
  rationale: "A rotation changes which keys speak for an identity. The VTA must attribute the change to a specific administrator independently of the transport."
issuedAtRequirement:
  requirement: REQUIRED
  rationale: "Replayed after a later rotation, a rotation would retire the keys that rotation installed. Only a window in which the document is too old to execute prevents that."
sideEffects:
  level: destructive
  rationale: "Replaces the keys of a role — for attestation, the key that signs the identity's credentials and status lists; for update, the change authority or its recovery commitment. Published changes cannot be withdrawn, and a retired attestation key is destroyed."
consequences:
  - "A new key takes over this role. From its activation the old key is never used again."
  - "When the overlap ends the old key is removed from the identity; a retired attestation or messaging key is destroyed."
  - "Replacing the recovery commitment changes the only key that can recover the identity if its VTA is lost."
  - "Under did:webvh, every change also moves the identity's update key to its committed successor."
subjectPath: /did
delivery: synchronous
retryClass: duplicating
exposure:
  discloses: metadata
  actsAsSubject: false
  ingests: metadata
  rationale: "Returns the preview, the rotation record and public key records. A recovery-commitment replacement carries the new recovery key's public half. No private key material."
uncheckedRules:
  - member: "/$defs/Response/properties/preview/properties/droppedAlgorithms"
    rule: "`droppedAlgorithms` is present exactly when `warnings` has `roleLosesAlgorithm`."
    source: "Conformance item 10"
retention:
  class: durable
  rationale: "The rotation record, custodian records and audit rows are the identity's rotation history."
errorCodes:
  - code: "vta/dids:notFound"
    meaning: "No such identity is held by this VTA, or the caller cannot reach its context."
    retryable: false
  - code: "vta/dids:keyNotFound"
    meaning: "A key named in `replace` is not an active key of the role."
    retryable: false
  - code: "vta/dids:versionConflict"
    meaning: "The identity's latest version no longer matches `expectedVersionId`."
    retryable: false
  - code: "vta/dids:previewStale"
    meaning: "The `previewId` is unknown, expired, applied, based on a superseded version, or for a different request."
    retryable: false
  - code: "vta/dids:unsupportedKeyType"
    meaning: "The successor's key type cannot serve the role, is not accepted, or cannot be minted for the role's custody. It is also the answer to a request of a task version that cannot carry a `mlkem1024p384` key the request names or the identity holds (CONVENTIONS.md §14 item 9)."
    retryable: false
  - code: "vta/dids:rotationInProgress"
    meaning: "The role already has a change staged, overlapping or awaiting approval."
    retryable: false
  - code: "vta/dids:recoveryCommitmentRequired"
    meaning: "The replacement recovery key is in this VTA's boundary, or its proof of possession does not verify."
    retryable: false
  - code: "vta/dids:notKeyRoleIdentity"
    meaning: "The identity was not created with key roles. Create a new identity with key roles instead."
    retryable: false
  - code: "vta/dids:notApplicableToRole"
    meaning: "`authenticator` is not rotated; `replace`, `keyType`, `activatesAt`, `overlapUntil` and `autoRetire` are not for `update`; `recoveryCommitment` is only for `update`."
    retryable: false
  - code: "vta/dids/keys/rotate:overlapTooShort"
    meaning: "`activatesAt` is before the publishing change's cache horizon, or `overlapUntil` is not after `activatesAt`."
    retryable: false
  - code: "vta/dids:assuranceLevelMismatch"
    meaning: "`recoveryCommitment` for an identity below level 3."
    retryable: false
  - code: "vta/dids:recoveryProofInvalid"
    meaning: "With `useRecoveryKey`, the recovery proof does not verify over the previewed change under the committed recovery key."
    retryable: false
  - code: "vta/dids:pqRequired"
    meaning: "The VTA's own identity is `pq`, and the request's proof carries no verifying ML-DSA proof, or the request came over a channel without post-quantum protection (CONVENTIONS.md §21.5)."
    retryable: false
  - code: "vta/dids:heldElsewhere"
    meaning: "A holder of record holds the role (CONVENTIONS.md §22.2), and this VTA cannot take that holder through the change: it does not implement §22.3 for this task, or it has no credential to send the notices to. `details.holders` names the evidence and `details.safeSequence` what to do instead."
    retryable: false
  - code: "vta/dids:wouldStrandTransport"
    meaning: "The identity is one the VTA's own transport depends on, and this VTA cannot take its holder through the change (§22.4). No member overrides it; the change is available only offline."
    retryable: false
  - code: "vta/dids:notOwner"
    meaning: "This VTA is not the identity's key owner (§22.1); `details.owner` names the party that is."
    retryable: false
  - code: "vta/dids:partyToChange"
    meaning: "The caller is the holder of record of the role, or the identity itself, and so a party to the change (CONVENTIONS.md §22.8). It asks with `vta/dids/changes/request`; an administrator who is not a party rotates."
    retryable: false
  - code: "vta/dids:capabilityStranded"
    meaning: "Once the predecessors are retired, a service of the document would be left without a key that can serve what it advertises, and this request cannot change the service (CONVENTIONS.md §22.6). Keep or add a key that serves it, or change the service, first."
    retryable: false
related:
  - vta/dids/changes/request
  - vta/dids/changes/list
  - vta/dids/changes/advance
  - vta/dids/changes/abort
  - vta/dids/keys/list
  - vta/dids/keys/retire
  - vta/dids/keys/revoke
  - vta/dids/keys/add
  - auth/step-up/approve-request
  - auth/step-up/approve-response
  - trust-task-next-step
---

## Abstract

**VTA DIDs — Keys Rotate** is the **planned** rotation of one role of a key-role identity.
It replaces keys believed sound; everything they signed stays valid. A key believed
compromised is not rotated but revoked, with [`keys/revoke`](../../revoke/1.6/spec.md), a
different act with a different record — an ML-KEM key included, with `keys/revoke` 1.3
([ML-KEM keys](#ml-kem-keys-retire-and-revoke)).

For `attestation`, `operational` and `messaging`, a rotation has the four phases of
[conventions §10](../../../_shared/0.7/CONVENTIONS.md#10-overlap-by-role), and this task starts
the first: the successor is published `staged`; at `activatesAt` — no earlier than the
publishing change's cache horizon — the VTA switches to it; at `overlapUntil` the predecessor
is retired (by the VTA when `autoRetire` holds, or by [`keys/retire`](../../retire/1.6/spec.md);
an ML-KEM predecessor by `keys/retire` 1.3, [ML-KEM keys](#ml-kem-keys-retire-and-revoke)).
Publishing before use is what makes the rotation invisible to relying parties (VTI-KEY-122).

Where another party holds the role's keys — a mediator or a registry this VTA mints for —
the rotation first delivers the successor to that *holder of record* and publishes nothing
until the holder has proved it holds it
([conventions §22.3](../../../_shared/0.7/CONVENTIONS.md#223-deliver-publish-switch-remove)).
The answer is then `waitingForHolder`, and
[`vta/dids/changes/list`](../../../changes/list/0.3/spec.md) follows it.

For `update` there is no overlap, and two things can be asked for:

- **Move the routine authority** (no `recoveryCommitment`): the authority moves to its
  committed routine successor and a fresh one is committed, as the method profile says. Under
  did:webvh every change does this anyway; under did:webs this is a rotation event, which
  needs the recovery custodian.
- **Replace the recovery commitment** (`recoveryCommitment` given, or
  `thresholdRecoveryCommitment` for a threshold custodian; level 3 only): the identity
  commits to a new recovery key, or a new group of member keys, with proofs of possession,
  in place of the old.
  This is the one change that, made by an adversary, silently disarms recovery. So the
  current recovery key authorizes it (`useRecoveryKey: true`): the change reveals that key,
  the custodian checks and signs it as for a recovery
  ([conventions §5.6](../../../_shared/0.7/CONVENTIONS.md#56-recovery-custodians)), and a
  witness can verify it from the entry alone. A threshold custodian's t members each
  check, approve and sign it, which is the two-approver rule counted by the witness. Only where
  the recovery key is lost is the replacement authorized by the routine key, and then the
  VTI specification requires a quorum where two approvers exist (VTI-KEY-181).

## Status of this Document

This is a **draft** *Trust Task specification* per [SPEC.md §5.3](/SPEC.md#53-maturity-levels); the schema **MAY** change without notice.

## Conformance

[[RFC2119]](https://www.rfc-editor.org/rfc/rfc2119) and [[RFC8174]](https://www.rfc-editor.org/rfc/rfc8174) key-word conventions apply. The [key-role conventions](../../../_shared/0.7/CONVENTIONS.md) and the governing [method profile](../../../_shared/0.5/method-profiles/README.md) are part of this specification.

A conforming **consumer** (the VTA) **MUST**:

1. Rotate only the keys of `role` — those in `replace`, or every active key of the role —
   and change nothing else except `keyRoles` and what the method requires of the update
   authority.
2. Mint one successor per predecessor at preview time, of `keyType` or else of the
   predecessor's algorithm, by the role's origin, and refuse rather than substitute. Refuse
   (`vta/dids:unsupportedKeyType`) a `keyType` of `mlkem1024p384` where a predecessor (one in `replace`, or
   every active key of the role where `replace` is absent) is of another type, and any other `keyType` where a predecessor is
   `mlkem1024p384`: the two are different KEMs and neither replaces the other
   ([conventions §14](../../../_shared/0.7/CONVENTIONS.md#14-algorithm-agility-and-post-quantum-keys) item 7).
3. Publish each successor `staged` in the role's relationship and `keyRoles`, under a
   fragment derived from the key, with its custodian record created atomically; report the
   cache horizon as `rotation.cacheHorizonAt`; default `activatesAt` to it and refuse an
   earlier one, or an `overlapUntil` not after it (`overlapTooShort`).
4. At `activatesAt`, switch and audit `did.keys.activate`; for `messaging`, keep both
   private halves and decrypt with either until retirement.
5. When `autoRetire` is not false, retire each predecessor at `overlapUntil` as
   `keys/retire` would, under this request's authorization, destroying an `attestation` or
   `messaging` predecessor, and audit `did.keys.autoRetire`.
6. For `update`, refuse the schedule members, `replace` and `keyType`; move the authority as
   the profile says; and with `recoveryCommitment` or `thresholdRecoveryCommitment` (never
   both; [conventions §5.7](../../../_shared/0.7/CONVENTIONS.md#57-threshold-custodians)) —
   refused below level 3 (`vta/dids:assuranceLevelMismatch`) — verify every proof of
   possession over the `previewId`, refuse a key in its own boundary, and replace the commitment — never
   otherwise. With `useRecoveryKey: true`, compute the change as one the recovery key
   authorizes, answer `awaitingRecoveryProof` with `preview.recoverySigning`, and verify
   `recoveryProof` over exactly that change before publishing
   (`vta/dids:recoveryProofInvalid`); without it, require the quorum of
   [conventions §6.5](../../../_shared/0.7/CONVENTIONS.md#65-what-each-change-requires).
7. Treat a revocation of any key in this rotation as superseding it (rotation `aborted`).
8. Refuse `authenticator`.
9. Where a holder of record holds the role, follow [A role held outside the VTA](#a-role-held-outside-the-vta).
10. Where the rotation takes an algorithm away from the role, warn `roleLosesAlgorithm` in the
    preview and name every such algorithm in `droppedAlgorithms`. An algorithm is taken away when
    the role has an active key of it now, and has none left once the successors are active and the
    predecessors are retired. Only a `keyType` can do that: without one, every successor keeps its
    predecessor's algorithm
    ([conventions §14](../../../_shared/0.7/CONVENTIONS.md#14-algorithm-agility-and-post-quantum-keys) item 1).
    Where the request waits for a step-up, its `reason` names those algorithms too, because that
    text is what the approver reads.
11. Where the rotation retires its predecessors itself (`autoRetire` is not false), refuse it with
    `vta/dids:capabilityStranded`, before a successor is minted, if the document would then have a
    service that advertises a capability no remaining key serves, and the retirement does not remove
    that advertisement ([conventions §22.6](../../../_shared/0.7/CONVENTIONS.md#226-advertisements-stay-true)).
    Where `autoRetire` is false, the predecessors still serve it, and `keys/retire` makes this check.

A **producer** that shows the preview to a person **MUST** show the warning and the algorithms.
Rotating a role that holds an Ed25519 and an ML-DSA-65 key with `keyType: "ed25519"` and no
`replace` is the usual way to lose one by mistake. To change one key, name it in `replace`.

### A role held outside the VTA

Where a holder of record holds a key of the role
([conventions §22.2](../../../_shared/0.7/CONVENTIONS.md#222-the-holder-of-record)), a
conforming consumer (the VTA):

1. **MUST** first obtain every approval its policy requires, as for any other rotation, and
   only then deliver the successors, with
   [`vta/contexts/secrets/changed`](../../../../contexts/secrets/changed/0.2/spec.md). A plan
   nobody has approved delivers nothing.
2. **MUST** answer the request that starts the change with `outcome: "waitingForHolder"` and
   the `change`, without waiting for the holder. It **MUST NOT** answer `applied`: nothing is
   published. It has no `rotation` record to give until the successors are published.
3. **MUST** run the change as
   [conventions §22.3](../../../_shared/0.7/CONVENTIONS.md#223-deliver-publish-switch-remove)
   says, under this request's authorization, `autoRetire` included: a predecessor is removed
   at `overlapUntil` or when the holder has acknowledged the switch, whichever is later.
4. **MUST** read `activatesAt` and `overlapUntil` as earliest times. The publication waits for
   the holder, so its cache horizon is not known when the request is made. Where the horizon
   falls after `activatesAt`, the VTA moves `activatesAt` to it and `overlapUntil` by the same
   amount.
5. **MUST** compute the entry it publishes against the identity's version at that time, which
   may be later than the previewed one, and **MUST** make in it the key changes that were
   approved and no others. If it cannot — a predecessor was revoked, say — it publishes
   nothing, and the change is `superseded`.
6. **MUST** refuse another change to the role with `vta/dids:rotationInProgress` while this one
   is open, except a revocation, which supersedes it (item 7 above). The error's `message` names
   the open change, and says that [`changes/list`](../../../changes/list/0.3/spec.md), `0.2` or later, shows it
   where it is a raise ([conventions §22.8](../../../_shared/0.7/CONVENTIONS.md#228-seeing-advancing-and-ending-a-change)).
7. **MUST** refuse, with `vta/dids:heldElsewhere`, a request of version 1.5 or earlier for such
   a role: those versions cannot say `waitingForHolder`. A VTA that cannot take the holder
   through these steps refuses a request of this version the same way.

A party to the change cannot start it: the VTA **MUST** refuse the holder of record, and the
identity itself, with `vta/dids:partyToChange`
([conventions §22.8](../../../_shared/0.7/CONVENTIONS.md#228-seeing-advancing-and-ending-a-change)).
A holder asks with [`changes/request`](../../../changes/request/0.2/spec.md). A rotation an
administrator starts while such a request is open serves it, needs a bound step-up whatever the
VTA's policy says otherwise, and names the asker in that step-up's `reason`
([conventions §22.9](../../../_shared/0.7/CONVENTIONS.md#229-a-holder-asks-for-a-rotation)).

A change that waits is followed with [`changes/list`](../../../changes/list/0.3/spec.md). An
administrator who knows that the holder has done its part, although its answer cannot arrive,
says so with [`changes/advance`](../../../changes/advance/0.4/spec.md), and ends a change that
is not yet published with [`changes/abort`](../../../changes/abort/0.2/spec.md).

### ML-KEM keys, retire and revoke

[`keys/retire/1.2`](../../retire/1.5/spec.md) and [`keys/revoke/1.2`](../../revoke/1.5/spec.md)
are pinned to `vta/dids/_shared/0.3` and `keys/_shared/0.3`, whose `KeyType` has no
`mlkem768` or `mlkem1024`: neither can name an ML-KEM key in its request or report one in its
response. A VTA **MUST** refuse a `keys/retire` 1.2 or `keys/revoke` 1.2 request that names
an ML-KEM key, or whose result would need one in its response, with
`vta/dids:unsupportedKeyType`, and **MUST NOT** answer it with the ML-KEM key left out
([conventions §14](../../../_shared/0.7/CONVENTIONS.md#14-algorithm-agility-and-post-quantum-keys)
item 6). [`keys/retire/1.3`](../../retire/1.5/spec.md) and
[`keys/revoke/1.3`](../../revoke/1.5/spec.md) take `vta/dids/_shared/0.5` and name ML-KEM keys
like any other, so a rotation involving one is handled as every other rotation is:

- with `autoRetire: false`, it is completed (the predecessor retired) or aborted (the
  successor retired) with `keys/retire` 1.3;
- an ML-KEM key believed compromised is revoked with `keys/revoke` 1.3, whose replacement is
  an ML-KEM key of the same or a higher parameter set
  ([conventions §14](../../../_shared/0.7/CONVENTIONS.md#14-algorithm-agility-and-post-quantum-keys)
  item 7), and a revocation of one in this rotation aborts it (item 7).

A `mlkem1024p384` key is a `messaging` key like these, rotated and retired the same way, but it is not an
ML-KEM key for this purpose ([conventions §14](../../../_shared/0.7/CONVENTIONS.md#14-algorithm-agility-and-post-quantum-keys)
item 8): it serves JOSE `HPKE-10-KE` and no DIDComm envelope, and it is rotated only into another `mlkem1024p384` key (Conformance item 2). A 1.4 request cannot name it
([§14](../../../_shared/0.7/CONVENTIONS.md#14-algorithm-agility-and-post-quantum-keys) item 9).

A rotation that leaves the identity with no ML-KEM key under `keyAgreement` also removes any
advertisement of a post-quantum key agreement from the same version of the document
(conventions §14 item 8).

*Note (non-normative): the VTA's own identity.* A role key's verification method id is
derived from the key (conventions §2.1 item 7, VTI-KEY-150), and under did:webs it is the
key itself (`#<CESR key>`, [method profile `webs`
§4](../../../_shared/0.5/method-profiles/webs.md#4-rendering)). Under did:webs a role rotation is
a new key-role designation anchored by an interaction event, which the current key state
signs and the recovery custodian takes no part in. Rotating a role key of the identity the
VTA itself acts as — its `operational` key (its `authentication` key, the one its Trust Task
documents and its DIDComm sender prove with), its `messaging` key, or its `attestation`
key — therefore changes the key ids the VTA signs, encrypts and decrypts under, not only the
key material. An implementation **may** need to reload the new keys into every component
that holds them, or restart, at `activatesAt` and again at retirement; peers holding a cached
document see the new id at the cache horizon, which is why the successor is published
`staged` first. A rotation of the update authority changes no role key and needs neither.

### A step-up hold is a next step

This version answers a step-up hold as [SPEC §8.6](/SPEC.md#86-reserved-response-type-slugs)
requires: with a *next step*, never an *error response*. It replaces the second paragraph of
[conventions §6.2](../../../_shared/0.7/CONVENTIONS.md#62-step-up-is-bound-to-the-preview), which refused the request
with `vta/dids:stepUpRequired`; the rest of §6.2 applies unchanged, so the step-up is still
bound, and bound to the `previewId`. A conforming consumer (the VTA):

1. **MUST** answer a request whose `previewId` names a live plan, and which its policy holds
   for a bound step-up it does not yet have, with a
   [`trust-task-next-step/0.1`](../../../../../trust-task-next-step/0.1/spec.md) document whose `continuation` is `resubmit` and
   whose `expects` has one entry: `typeUri`
   `https://trusttasks.org/spec/auth/step-up/approve-response/0.8`, and as its `hint` an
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
[`approve-response/0.8`](../../../../../auth/step-up/approve-response/0.8/spec.md) from its human, and on a `recorded` acknowledgement sends
the request again as `continuation: resubmit` directs — a new document in the same thread,
with the same payload and the same `previewId`. The approval is bound to that `previewId`, so
the VTA applies exactly the previewed plan or nothing, and a plan that has expired or been
moved past is `vta/dids:previewStale` as before. A VTA **MAY** still accept an
[`approve-response/0.7`](../../../../../auth/step-up/approve-response/0.7/spec.md) beside 0.8. Where quorum is required, the VTA then
answers `pendingApproval` (§6.4).

## Authorization

Context `admin` or `super-admin` for `operational` and `messaging`; `super-admin` for
`attestation` and `update` ([conventions §7](../../../_shared/0.7/CONVENTIONS.md#7-authorization)).
For a role a holder of record holds, never that holder, whatever its entry allows.

## Request

### Apply a previewed rotation of a VTC's attestation key

```json
{
  "id": "urn:uuid:9e8d7c6b-0000-4000-8000-000000000001",
  "type": "https://trusttasks.org/spec/vta/dids/keys/rotate/1.8",
  "issuer": "did:key:z6MkSuperAdmin",
  "recipient": "did:webvh:QmVtaScid:vta.example",
  "issuedAt": "2026-11-06T08:40:00Z",
  "payload": {
    "did": "did:webvh:QmVtcScid:vtc.example",
    "role": "attestation",
    "overlapUntil": "2026-11-14T09:00:00Z",
    "expectedVersionId": "5-QmEntryFive",
    "previewId": "pv_1b2c3d4e5f60718293a4",
    "reason": "Annual attestation key rotation"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-11-06T08:40:00Z",
    "verificationMethod": "did:key:z6MkSuperAdmin#z6MkSuperAdmin",
    "proofPurpose": "authentication",
    "proofValue": "z3FXQ..."
  }
}
```

### Replace the recovery commitment

```json
{
  "id": "urn:uuid:9e8d7c6b-0000-4000-8000-000000000011",
  "type": "https://trusttasks.org/spec/vta/dids/keys/rotate/1.8",
  "issuer": "did:key:z6MkSuperAdmin",
  "recipient": "did:webvh:QmVtaScid:vta.example",
  "issuedAt": "2026-11-06T09:00:00Z",
  "payload": {
    "did": "did:webvh:QmVtcScid:vtc.example",
    "role": "update",
    "recoveryCommitment": { "keyType": "ed25519", "publicKeyMultibase": "z6MkNewRecovery", "proofOfPossession": "z58Rk...", "label": "Board safe, token 3" },
    "expectedVersionId": "5-QmEntryFive",
    "previewId": "pv_99887766554433221100",
    "reason": "Recovery token custodian changed"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-11-06T09:00:00Z",
    "verificationMethod": "did:key:z6MkSuperAdmin#z6MkSuperAdmin",
    "proofPurpose": "authentication",
    "proofValue": "z4Gh..."
  }
}
```

## Response

The VTA's policy requires two approvals for an attestation rotation; the initiator's is
recorded and the plan waits for the second.

```json
{
  "id": "urn:uuid:9e8d7c6b-0000-4000-8000-000000000002",
  "type": "https://trusttasks.org/spec/vta/dids/keys/rotate/1.8#response",
  "issuer": "did:webvh:QmVtaScid:vta.example",
  "recipient": "did:key:z6MkSuperAdmin",
  "issuedAt": "2026-11-06T08:40:01Z",
  "threadId": "urn:uuid:9e8d7c6b-0000-4000-8000-000000000001",
  "payload": {
    "did": "did:webvh:QmVtcScid:vtc.example",
    "outcome": "pendingApproval",
    "approvals": {
      "required": 2,
      "received": 1,
      "approvals": [ { "approver": "did:key:z6MkSuperAdmin", "evidence": "webauthn", "recordedAt": "2026-11-06T08:39:40Z" } ],
      "expiresAt": "2026-11-06T09:40:00Z"
    },
    "preview": {
      "previewId": "pv_1b2c3d4e5f60718293a4",
      "method": "webvh",
      "baseVersionId": "5-QmEntryFive",
      "expiresAt": "2026-11-06T09:40:00Z",
      "updateKeyRotates": true,
      "changes": [
        { "op": "addKey", "role": "attestation", "verificationMethod": "did:webvh:QmVtcScid:vtc.example#z6MkNewAttest", "keyType": "ed25519", "publicKeyMultibase": "z6MkNewAttest", "relationships": ["assertionMethod"] },
        { "op": "rotateUpdateKey", "role": "update" }
      ],
      "document": { "id": "did:webvh:QmVtcScid:vtc.example", "keyRoles": { "attestation": ["did:webvh:QmVtcScid:vtc.example#z6MkAttest", "did:webvh:QmVtcScid:vtc.example#z6MkNewAttest"] } }
    },
    "rotation": {
      "rotationId": "rot-0007",
      "role": "attestation",
      "kind": "planned",
      "state": "pendingApproval",
      "predecessors": ["did:webvh:QmVtcScid:vtc.example#z6MkAttest"],
      "successors": ["did:webvh:QmVtcScid:vtc.example#z6MkNewAttest"],
      "cacheHorizonAt": "2026-11-07T09:41:00Z",
      "activatesAt": "2026-11-07T09:41:00Z",
      "overlapUntil": "2026-11-14T09:00:00Z",
      "autoRetire": true
    }
  }
}
```

(`document` abbreviated.) Failures use `trust-task-error`.

### A dry run that would drop ML-DSA

The `operational` role holds an Ed25519 and an ML-DSA-65 key. The request named `keyType:
"ed25519"` and no `replace`, so both keys would be followed by an Ed25519 one.

```json
{
  "id": "urn:uuid:9e8d7c6b-0000-4000-8000-000000000032",
  "type": "https://trusttasks.org/spec/vta/dids/keys/rotate/1.8#response",
  "issuer": "did:webvh:QmVtaScid:vta.example",
  "recipient": "did:key:z6MkAdmin",
  "issuedAt": "2027-01-12T09:00:01Z",
  "threadId": "urn:uuid:9e8d7c6b-0000-4000-8000-000000000031",
  "payload": {
    "did": "did:webvh:QmVtcScid:vtc.example",
    "outcome": "preview",
    "preview": {
      "previewId": "pv_5c6d7e8f901a2b3c4d5e",
      "method": "webvh",
      "baseVersionId": "8-QmEntryEight",
      "expiresAt": "2027-01-12T10:00:00Z",
      "updateKeyRotates": true,
      "changes": [
        { "op": "addKey", "role": "operational", "verificationMethod": "did:webvh:QmVtcScid:vtc.example#z6MkNewOperA", "keyType": "ed25519", "publicKeyMultibase": "z6MkNewOperA", "relationships": ["authentication"] },
        { "op": "addKey", "role": "operational", "verificationMethod": "did:webvh:QmVtcScid:vtc.example#z6MkNewOperB", "keyType": "ed25519", "publicKeyMultibase": "z6MkNewOperB", "relationships": ["authentication"] },
        { "op": "rotateUpdateKey", "role": "update" }
      ],
      "document": { "id": "did:webvh:QmVtcScid:vtc.example" },
      "warnings": ["roleLosesAlgorithm"],
      "droppedAlgorithms": ["mldsa65"]
    }
  }
}
```

(`document` abbreviated.)

### The keys are held by a registry

An administrator rotated the `messaging` role of a trust registry's DID. The VTA minted the
successor and sent the registry a notice. Nothing is published yet.

```json
{
  "id": "urn:uuid:9e8d7c6b-0000-4000-8000-000000000022",
  "type": "https://trusttasks.org/spec/vta/dids/keys/rotate/1.8#response",
  "issuer": "did:webvh:QmVtaScid:vta.example",
  "recipient": "did:key:z6MkAdmin",
  "issuedAt": "2027-01-10T09:00:00Z",
  "threadId": "urn:uuid:9e8d7c6b-0000-4000-8000-000000000021",
  "payload": {
    "did": "did:webvh:QmRegistryScid:registry.example",
    "outcome": "waitingForHolder",
    "change": {
      "changeId": "urn:uuid:5f0e7d21-6c3b-4a9e-9d10-2b3c4d5e6f70",
      "did": "did:webvh:QmRegistryScid:registry.example",
      "contextId": "registry",
      "kind": "rotation",
      "roles": ["messaging"],
      "state": "waitingForHolder",
      "waitingFor": "loaded",
      "predecessors": ["did:webvh:QmRegistryScid:registry.example#z6LSOldMessaging"],
      "successors": ["did:webvh:QmRegistryScid:registry.example#z6LSNewMessaging"],
      "holders": [
        { "holder": "did:key:z6MkRegistryCredential", "confirmations": [], "lastNoticeAt": "2027-01-10T09:00:00Z", "adoptBefore": "2027-01-11T09:00:00Z" }
      ],
      "startedBy": "did:key:z6MkAdmin",
      "startedAt": "2027-01-10T09:00:00Z"
    }
  }
}
```

## Security & Privacy

### Data carried

A role and a schedule in, and for a recovery replacement the new recovery key's public half
and possession proof; the preview, rotation record and public key records out. No private
key material.

### Correlation

The changes publish when the role's keys changed. An operator **SHOULD** rotate attestation
keys on a schedule independent of any member's admission, renewal or departure, and not more
often than policy requires (VTI-KEY-153). The recovery key is committed by hash where the
method allows, so replacing it publishes nothing about its custodian.

### Retention

The rotation record and custodian records are kept for the identity's life.

### Consent/purpose

The purpose is to replace sound keys on the operator's schedule. The consent surface renders
the preview and the schedule in words ("the new key is published now, starts signing on
7 November at 09:41 once every cached copy can have seen it, and the old key is removed on
14 November"); for a recovery replacement it names the custodian label and says the old
recovery key will no longer recover the identity.

## Changes from 1.7

- **`vta/dids:capabilityStranded`** is declared (Conformance item 11). The conventions already
  required this refusal ([§22.6](../../../_shared/0.7/CONVENTIONS.md#226-advertisements-stay-true)), but
  1.7 did not declare its code.

Nothing else changes: the payload schema is that of 1.7, so this version declares `extends: "1.7"`.
`1.7` remains published.

## Changes from 1.6 to 1.7

- **The preview warns `roleLosesAlgorithm`** where the rotation leaves the role without an
  algorithm it has now, and names it in **`droppedAlgorithms`** (Conformance item 10). A `keyType`
  given for a role with keys of several algorithms gives them all the same successor type, and 1.6
  had no warning for that. The preview's type is `RotationPreview`, which is
  `IdentityChangePreview` with that value and that member added.

No request changes. The answer can hold a warning and a member that a client of 1.6 does not know,
so this version does not declare `extends`. `1.6` remains published.

## Changes from 1.5 to 1.6

- `outcome` gains **`waitingForHolder`**, appended, and the response gains the optional
  `change`: the answer where a holder of record holds the role, whose keys are delivered and
  proved before anything is published ([A role held outside the VTA](#a-role-held-outside-the-vta)).
  1.5 had no way to say this, so a 1.5 request for such a role is refused with
  `vta/dids:heldElsewhere`.
- `vta/dids:heldElsewhere`, `vta/dids:wouldStrandTransport` and `vta/dids:notOwner` are declared.
  The conventions already gave them to every task of the family.
- `vta/dids:partyToChange` is declared: the holder of the keys does not start their rotation.
- A step-up asks for `auth/step-up/approve-response/0.8`, whose proof is made for
  `authentication`, so that an administrator whose identity separates its keys by role can
  answer it. 0.7 may still be accepted beside it.

Nothing changes for a role nobody but the VTA holds, so this version declares `extends: "1.5"`.
