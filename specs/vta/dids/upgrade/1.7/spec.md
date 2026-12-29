---
slug: vta/dids/upgrade
version: "1.7"
title: "VTA DIDs — Upgrade"
summary: "A super-administrator raises an identity's key assurance level in place — from a single key to role-separated or recoverable, or from role-separated to recoverable — with fresh keys for every role whose custody tightens, without changing the identifier. A level is never lowered."
status: draft
targetFrameworkVersion: "0.8.0"
category: did-management
keywords:
  - vta
  - did
  - key roles
  - key assurance level
  - upgrade
  - recovery key
parties:
  - role: Super-administrator
    requirement: REQUIRED
    member: issuer
  - role: VTA
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: REQUIRED
  rationale: "A raise mints the keys that will sign the identity's credentials, moves its change authority and, at level 3, commits the key that can take the identity over. The VTA must attribute it to a super-administrator independently of the transport, and an approval is bound to the request it ratifies."
issuedAtRequirement:
  requirement: REQUIRED
  rationale: "Replayed, a raise would mint a second set of keys against a version the identity has moved past. Only a window in which the document is too old to execute prevents that."
sideEffects:
  level: destructive
  rationale: "Publishes a history entry that replaces the identity's attestation keys and update authority, declares a level that can never be lowered, and at level 3 commits a recovery key. It cannot be withdrawn."
consequences:
  - "Every role whose custody the new level tightens gets new keys; the keys they replace stop speaking for the identity."
  - "Credentials signed before the raise stay credentials of the lower level: verifiers that require the new level will want them re-issued."
  - "Every status list is re-signed at once under the new attestation keys."
  - "The new level can never be lowered; a lower level needs a new identity."
  - "At level 3, the recovery key you supply becomes the only way to recover the identity if this VTA is lost."
subjectPath: /did
delivery: synchronous
retryClass: duplicating
exposure:
  discloses: metadata
  actsAsSubject: false
  ingests: metadata
  rationale: "Returns the preview, the new public key records and the re-issuance obligation. The request carries the target level, a layout, and at level 3 the recovery key's public half; no private key material in either direction."
retention:
  class: durable
  rationale: "The raise is part of the identity's key history: its custodian records and audit row are kept for the identity's life."
errorCodes:
  - code: "vta/dids:notFound"
    meaning: "No such identity is held by this VTA, or the caller cannot reach its context."
    retryable: false
  - code: "vta/dids:versionConflict"
    meaning: "The identity's latest version no longer matches `expectedVersionId`."
    retryable: false
  - code: "vta/dids:previewStale"
    meaning: "The `previewId` is unknown, expired, applied, computed against a superseded version, or for a different request."
    retryable: false
  - code: "vta/dids:unsupportedKeyType"
    meaning: "The layout names an algorithm that cannot serve its role, is not accepted, or that this VTA cannot mint for the role's custody at the new level. It is also the answer to a request of a task version that cannot carry a `mlkem1024p384` key the request names or the identity holds (CONVENTIONS.md §14 item 9)."
    retryable: false
  - code: "vta/dids:rotationInProgress"
    meaning: "A role of the identity has a change staged, overlapping or awaiting approval or a recovery proof."
    retryable: false
  - code: "vta/dids:recoveryCommitmentRequired"
    meaning: "Raising to level 3 without a recovery key, or with one in this VTA's protection boundary, or whose proof of possession does not verify."
    retryable: false
  - code: "vta/dids:methodNotEligible"
    meaning: "The identity's method has no profile eligible for key roles; `details.missing` lists the criteria it fails. Such an identity reaches a higher level only as a new identity."
    retryable: false
  - code: "vta/dids:methodParameterUnsupported"
    meaning: "A `methodParameters` member is not in the profile's `UpdateParameters`."
    retryable: false
  - code: "vta/dids:notApplicableToRole"
    meaning: "The layout includes `authenticator` or `update`, omits `operational` or `messaging`, or was given for a raise from level 2."
    retryable: false
  - code: "vta/dids:assuranceLevelMismatch"
    meaning: "`toLevel` is not higher than the identity's level, or a recovery commitment was given for a raise to level 2."
    retryable: false
  - code: "vta/dids:witnessRequired"
    meaning: "Raising to level 3 under a method with witnesses, and neither the identity nor `methodParameters` names a witness enforcing CONVENTIONS.md §5.4."
    retryable: false
  - code: "vta/dids/upgrade:compromiseTimeInFuture"
    meaning: "`compromisedSince` is later than the request's `issuedAt`."
    retryable: false
  - code: "vta/dids:pqRequired"
    meaning: "The VTA's own identity is `pq`, and the request's proof carries no verifying ML-DSA proof, or the request came over a channel without post-quantum protection (CONVENTIONS.md §21.5)."
    retryable: false
  - code: "vta/dids:heldElsewhere"
    meaning: "The change would remove or replace a key a holder of record holds before the holder holds its successor (CONVENTIONS.md §22.5); `details.holders` names the evidence and `details.safeSequence` the order to follow. For `previousKeys: retire`, `acknowledgeHolderBreak` does not override it."
    retryable: false
  - code: "vta/dids:lastKeyOfRole"
    meaning: "`previousKeys` is `revoke` and a holder of record would be left with no key of the role (CONVENTIONS.md §22.4). The revocation is available only offline."
    retryable: false
  - code: "vta/dids:wouldStrandTransport"
    meaning: "The identity is one the VTA's own transport depends on, and the change would strand it (§22.4). No member overrides it; the change is available only offline."
    retryable: false
  - code: "vta/dids:notOwner"
    meaning: "This VTA is not the identity's key owner (§22.1); `details.owner` names the party that is."
    retryable: false
  - code: "vta/dids:capabilityStranded"
    meaning: "The change would leave a service advertising a capability no remaining key serves (§22.6)."
    retryable: false
  - code: "vta/dids:partyToChange"
    meaning: "The caller is the holder of record of the identity's keys, or the identity itself, and so a party to the change (CONVENTIONS.md §22.8). An administrator who is not a party makes it."
    retryable: false
related:
  - vta/dids/posture/set
  - vta/dids/changes/list
  - vta/dids/changes/advance
  - vta/dids/changes/abort
  - vta/dids/keys/rotate
  - vta/dids/create
  - vta/dids/keys/list
  - vta/dids/recover
  - vtc/credentials/reissue
  - auth/step-up/approve-request
  - auth/step-up/approve-response
  - trust-task-next-step
---

## Abstract

**VTA DIDs — Upgrade** raises the [key assurance level](../../_shared/0.7/CONVENTIONS.md#34-key-assurance-levels)
of an identity this VTA holds, in place, by one history entry the identity's current update
authority authorizes (VTI-KEY-147,
[conventions §3.5](../../_shared/0.7/CONVENTIONS.md#35-raising-a-level)). It is the one task
in the family that accepts a level-1 identity — a single key in both `authentication` and
`assertionMethod`, as every DID created before key roles has — and it is how such an
identity reaches level 2 without its members, registries and relying parties having to learn
a new DID.

The entry:

1. **mints fresh keys** for every role whose custody the new level tightens — from level 1,
   every role and a routine update key with its committed successor; from level 2 to 3, the
   `attestation` keys and the routine update key and successor — by the new level's origin
   rules ([§5.1](../../_shared/0.7/CONVENTIONS.md#51-generated-and-derived-roles-and-why));
2. **settles the keys it replaces**, as `previousKeys` says: retiring them (RECOMMENDED),
   revoking them from `compromisedSince`, or, from level 1 only, keeping the single key
   as the `operational` key;
3. **declares the new level** in `keyAssurance`, and at level 3 commits the recovery key and
   names a witness.

No key keeps its place unless its custody already meets the new level. The single key of a
level-1 identity has signed attestation artefacts and been held by the service process, so
it can never become an `attestation` or `update` key. Unless a service holds it, it **SHOULD** be
retired, because a
raise is the natural moment for a clean cut. It **MAY** be kept, as the `operational` key
and nothing else: that is the custody it already had, and VTI-KEY-201 keeps everything it
signed before the raise an artefact of the lower level, which a verifier requiring the new
level refuses whether the key is present or not. Keeping it spares the operator a traffic-key
rotation and nothing more. Where a service holds the keys, `keep` is the way to raise the
identity, and rotations replace the keys afterwards
([§22.10](../../_shared/0.7/CONVENTIONS.md#2210-raising-an-identity-a-service-holds)). The choice is a SHOULD rather than a MUST so that the cost of
raising never includes a re-issue the operator did not need.

The raise does not certify the identity's past. What the replaced keys signed stays an
artefact of the lower level (VTI-KEY-201): a verifier that requires the new level refuses it,
and one that accepts the lower level accepts it as it always would have. The node re-signs
every status list at once and re-issues what its relying parties need at the new level
(VTI-KEY-149). A level is never lowered (VTI-KEY-148).

## Status of this Document

This is a **draft** *Trust Task specification* per [SPEC.md §5.3](/SPEC.md#53-maturity-levels); the schema **MAY** change without notice.

## Conformance

[[RFC2119]](https://www.rfc-editor.org/rfc/rfc2119) and [[RFC8174]](https://www.rfc-editor.org/rfc/rfc8174) key-word conventions apply. The [key-role conventions](../../_shared/0.7/CONVENTIONS.md) and the governing [method profile](../../_shared/0.5/method-profiles/README.md) are part of this specification.

A conforming **consumer** (the VTA) **MUST**:

1. Establish the identity's current level as a verifier would (VTI-KEY-199), and refuse
   `toLevel` not higher than it (`vta/dids:assuranceLevelMismatch`). Refuse an identity whose
   method has no profile eligible for key roles (`vta/dids:methodNotEligible`).
2. From level 1, mint the `layout` (or the default layout) by the new level's origin rules,
   refusing `authenticator` and `update` entries and a layout without `operational` and
   `messaging` (`vta/dids:notApplicableToRole`); from level 2, refuse `layout` and mint
   replacements of the predecessors' algorithms. Never substitute an algorithm
   (`vta/dids:unsupportedKeyType`). Carry a `mlkem1024p384` `messaging` key across the raise
   as any other post-quantum key-agreement key
   ([§3.5](../../_shared/0.7/CONVENTIONS.md#35-raising-a-level) item 2): a `JsonWebKey` method
   under `keyAgreement` only, never dropped and never swapped for another type.
3. Mint a new routine update key and its committed successor by the new level's origin rules,
   and move the update authority to it in the same entry, authorized by the identity's
   current update authority.
4. Settle every replaced key as `previousKeys` says. `retire`: remove it from its
   relationship and from `keyRoles`, with overlap. `revoke`: revoke it as
   [§9.1](../../_shared/0.7/CONVENTIONS.md#91-how-a-revocation-is-recorded) records, with
   `compromisedSince` required and not in the future. `keep`: from level 1 only, leave the
   single key in `authentication`, list it under `keyRoles.operational`, mint no other
   `operational` key for its algorithm, and refuse `keep` from level 2
   (`vta/dids:notApplicableToRole`). Recommend `retire` in the preview, or, for a level-1
   identity whose keys a holder of record holds, `keep`.
5. Render `keyAssurance` with `toLevel`. At level 3: require `recoveryCommitment`, verify its
   proof of possession over the `previewId` and refuse a key in its own boundary
   (`vta/dids:recoveryCommitmentRequired`); name it in `keyAssurance.recoveryCommitment`;
   and require a witness enforcing [§5.4](../../_shared/0.7/CONVENTIONS.md#54-witnesses-and-the-recovery-commitment),
   from the identity's parameters or `methodParameters` (`vta/dids:witnessRequired`). At
   level 2, refuse `recoveryCommitment` and warn `roleKeysInBackups`.
6. At level 3, move every generated key out of the backup partition before the entry is
   published, and report `inBackups: false` from then on.
7. Follow the preview, step-up and approval rules of
   [conventions §6](../../_shared/0.7/CONVENTIONS.md#6-approval) — a bound step-up always, and
   two approvers for a raise to level 3 where two eligible approvers exist (§6.5) — and
   create every custodian record in the same atomic step as the entry.
8. After publishing, re-sign every status list under the new `attestation` keys at once, and
   report in `followUp` what must be re-issued. Audit `did.upgrade`, including refusals.

A conforming consumer **MUST NOT** publish an entry that declares a lower level than the
identity's current one, by this task or any other.

### A step-up hold is a next step

This version answers a step-up hold as [SPEC §8.6](/SPEC.md#86-reserved-response-type-slugs)
requires: with a *next step*, never an *error response*. It replaces the second paragraph of
[conventions §6.2](../../_shared/0.7/CONVENTIONS.md#62-step-up-is-bound-to-the-preview), which refused the request
with `vta/dids:stepUpRequired`; the rest of §6.2 applies unchanged, so the step-up is still
bound, and bound to the `previewId`. A conforming consumer (the VTA):

1. **MUST** answer a request whose `previewId` names a live plan, and which its policy holds
   for a bound step-up it does not yet have, with a
   [`trust-task-next-step/0.1`](../../../../trust-task-next-step/0.1/spec.md) document whose `continuation` is `resubmit` and
   whose `expects` has one entry: `typeUri`
   `https://trusttasks.org/spec/auth/step-up/approve-response/0.8`, and as its `hint` an
   [`auth/step-up/approve-request/0.7`](../../../../auth/step-up/approve-request/0.7/spec.md) payload delivered as that specification's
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
[`approve-response/0.8`](../../../../auth/step-up/approve-response/0.8/spec.md) from its human, and on a `recorded` acknowledgement sends
the request again as `continuation: resubmit` directs — a new document in the same thread,
with the same payload and the same `previewId`. The approval is bound to that `previewId`, so
the VTA applies exactly the previewed plan or nothing, and a plan that has expired or been
moved past is `vta/dids:previewStale` as before. A VTA **MAY** still accept an
[`approve-response/0.7`](../../../../auth/step-up/approve-response/0.7/spec.md) beside 0.8. Where quorum is required, the VTA then
answers `pendingApproval` (§6.4).


### Keys held outside the VTA

A VTA serving this version **MUST** apply
[conventions §22](../../_shared/0.7/CONVENTIONS.md#22-keys-held-outside-the-vta) to every change it
makes. It **MUST** refuse a change to an identity whose key owner it is not (§22.1) with
`vta/dids:notOwner`. Where a holder of record holds the identity's keys (§22.2), a conforming
consumer (the VTA):

1. **MUST** make a raise from level 1 with `previousKeys: keep` as
   [conventions §22.10](../../_shared/0.7/CONVENTIONS.md#2210-raising-an-identity-a-service-holds)
   says. `keep` then covers every key the holder has: the single key as the `operational` key, and
   each key-agreement key in `messaging`, under the identifiers they have. The VTA mints no
   `operational` or `messaging` key of an algorithm it keeps, whether `layout` is absent or names
   it.
2. **MUST** answer the request that starts such a raise with `outcome: "waitingForHolder"` and the
   `change`, without waiting for the holder, and publishes nothing until every holder has answered
   `loaded` as §22.10 requires. That holds for a raise that adds no `operational` or `messaging`
   key as well.
3. **MUST** refuse `previousKeys: retire`, from any level, with `vta/dids:heldElsewhere` where it
   would replace a key a holder has. `acknowledgeHolderBreak` does not override it.
   `details.safeSequence` says to raise with `keep` and then rotate `operational` and `messaging`
   with [`keys/rotate`](../../keys/rotate/1.7/spec.md). It **MUST** refuse `revoke` online with
   `vta/dids:lastKeyOfRole` where it would revoke the last key a holder has of a role (§22.4).
4. **MUST** refuse with `vta/dids:wouldStrandTransport`, whatever the request carries, a raise that
   would strand the VTA's own transport (§22.4).
5. **MUST** refuse the holder of record, and the identity itself, with `vta/dids:partyToChange`.
6. **MUST** refuse a request of version 1.6 or earlier for such an identity with
   `vta/dids:heldElsewhere`, whatever it acknowledges: those versions cannot say
   `waitingForHolder`. A VTA that cannot take the holder through the raise refuses a request of
   this version the same way, with what to do about it in `details.safeSequence`.

Whenever it keeps a key, the VTA **MUST** name what it keeps in `carried` and warn
`carriedKeysInUse`, and `holderReadinessUnknown` where §22.10 requires it. Whatever `previousKeys` says, the raise **MUST** carry each post-quantum
key-agreement key into the `messaging` role (§22.6), so a service advertising
`didcomm/v2;env=pq-hybrid` stays servable.

A raise that waits is followed with [`changes/list`](../../changes/list/0.2/spec.md), moved on with
[`changes/advance`](../../changes/advance/0.2/spec.md) and, until it is published, ended with
[`changes/abort`](../../changes/abort/0.2/spec.md).

## Authorization

`super-admin`, under the VTA's access-control list
([conventions §7](../../_shared/0.7/CONVENTIONS.md#7-authorization)): a raise mints
`attestation` keys and moves the update authority, which are `super-admin` cells. A caller
that cannot reach the identity's context is answered `vta/dids:notFound`.

## Payload

`payload.did`, `payload.toLevel` and `payload.previousKeys` are REQUIRED.
`payload.recoveryCommitment` is REQUIRED when `toLevel` is 3 and refused otherwise;
`payload.compromisedSince` is REQUIRED when `previousKeys` is `revoke` and refused otherwise.
`layout`, `methodParameters`, `expectedVersionId`, `dryRun`, `previewId` and `reason` are
OPTIONAL.

## Request

### Raise a community's single-key identity to level 2

```json
{
  "id": "urn:uuid:7e7e7e7e-0000-4000-8000-000000000001",
  "type": "https://trusttasks.org/spec/vta/dids/upgrade/1.7",
  "issuer": "did:key:z6MkSuperAdmin",
  "recipient": "did:webvh:QmVtaScid:vta.example",
  "issuedAt": "2026-11-10T09:00:00Z",
  "payload": {
    "did": "did:webvh:QmVtcScid:vtc.example",
    "toLevel": 2,
    "previousKeys": "retire",
    "expectedVersionId": "4-QmEntryFour",
    "dryRun": true,
    "reason": "Stop the community service holding the key that signs credentials"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-11-10T09:00:00Z",
    "verificationMethod": "did:key:z6MkSuperAdmin#z6MkSuperAdmin",
    "proofPurpose": "authentication",
    "proofValue": "z5Qa..."
  }
}
```

### Raise it from level 2 to level 3, with a second VTA as recovery custodian

```json
{
  "id": "urn:uuid:7e7e7e7e-0000-4000-8000-000000000003",
  "type": "https://trusttasks.org/spec/vta/dids/upgrade/1.7",
  "issuer": "did:key:z6MkSuperAdmin",
  "recipient": "did:webvh:QmVtaScid:vta.example",
  "issuedAt": "2027-02-01T09:00:00Z",
  "payload": {
    "did": "did:webvh:QmVtcScid:vtc.example",
    "toLevel": 3,
    "previousKeys": "retire",
    "recoveryCommitment": {
      "keyType": "ed25519",
      "publicKeyMultibase": "z6MkRecoveryOnVta2",
      "label": "Recovery VTA at the second site",
      "custodian": { "kind": "vta", "did": "did:webvh:QmVta2Scid:vta2.example" }
    },
    "methodParameters": { "witnesses": { "threshold": 1, "witnesses": ["did:key:z6MkWitnessAtVta2"] } },
    "expectedVersionId": "9-QmEntryNine",
    "dryRun": true
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2027-02-01T09:00:00Z",
    "verificationMethod": "did:key:z6MkSuperAdmin#z6MkSuperAdmin",
    "proofPurpose": "authentication",
    "proofValue": "z2Rb..."
  }
}
```

The recovery custodian here also operates the witness, which is already outside this VTA's
boundary. The apply request repeats the payload without `dryRun`, with the `previewId` and
`recoveryCommitment.proofOfPossession`.

## Response

### The preview of the raise to level 2

```json
{
  "id": "urn:uuid:7e7e7e7e-0000-4000-8000-000000000002",
  "type": "https://trusttasks.org/spec/vta/dids/upgrade/1.7#response",
  "issuer": "did:webvh:QmVtaScid:vta.example",
  "recipient": "did:key:z6MkSuperAdmin",
  "issuedAt": "2026-11-10T09:00:01Z",
  "threadId": "urn:uuid:7e7e7e7e-0000-4000-8000-000000000001",
  "payload": {
    "did": "did:webvh:QmVtcScid:vtc.example",
    "outcome": "preview",
    "fromLevel": 1,
    "assuranceLevel": 2,
    "preview": {
      "previewId": "pv_2b3c4d5e6f708192a3b4",
      "method": "webvh",
      "baseVersionId": "4-QmEntryFour",
      "expiresAt": "2026-11-10T10:00:00Z",
      "updateKeyRotates": true,
      "assuranceLevel": 2,
      "changes": [
        { "op": "retireKey", "role": "operational", "verificationMethod": "did:webvh:QmVtcScid:vtc.example#key-0" },
        { "op": "addKey", "role": "attestation", "verificationMethod": "did:webvh:QmVtcScid:vtc.example#z6MkAttest", "keyType": "ed25519", "publicKeyMultibase": "z6MkAttest", "relationships": ["assertionMethod"] },
        { "op": "addKey", "role": "operational", "verificationMethod": "did:webvh:QmVtcScid:vtc.example#z6MkOper", "keyType": "ed25519", "publicKeyMultibase": "z6MkOper", "relationships": ["authentication"] },
        { "op": "addKey", "role": "messaging", "verificationMethod": "did:webvh:QmVtcScid:vtc.example#z6LSMsg", "keyType": "x25519", "publicKeyMultibase": "z6LSMsg", "relationships": ["keyAgreement"] },
        { "op": "rotateUpdateKey", "role": "update" },
        { "op": "commitUpdateKey", "role": "update", "commitment": "QmRoutineNextHash" },
        { "op": "declareAssuranceLevel", "role": "update", "assuranceLevel": 2 }
      ],
      "document": {
        "id": "did:webvh:QmVtcScid:vtc.example",
        "keyRoles": {
          "attestation": ["did:webvh:QmVtcScid:vtc.example#z6MkAttest"],
          "operational": ["did:webvh:QmVtcScid:vtc.example#z6MkOper"],
          "messaging": ["did:webvh:QmVtcScid:vtc.example#z6LSMsg"]
        },
        "keyAssurance": { "level": 2 }
      },
      "warnings": ["roleKeysInBackups", "noWitnesses", "singleKeyRole"]
    },
    "followUp": { "statusListsToResign": 3 }
  }
}
```

(`document` abbreviated. The `retireKey` change names the level-1 key under the role it is
retired from; it was never bound to one, and the preview names it `operational` because it
was in `authentication`.) Failures use `trust-task-error`.

### A registry's identity raised, its keys kept

A super-administrator raises a trust registry's identity with `previousKeys: keep`. It has an
Ed25519 and an X25519 key, so the raise adds no key the registry needs. The registry is asked all
the same, and nothing is published until it answers. Both keys stay in use.

```json
{
  "id": "urn:uuid:7e7e7e7e-0000-4000-8000-000000000006",
  "type": "https://trusttasks.org/spec/vta/dids/upgrade/1.7#response",
  "issuer": "did:webvh:QmVtaScid:vta.example",
  "recipient": "did:key:z6MkSuperAdmin",
  "issuedAt": "2027-01-10T09:00:01Z",
  "threadId": "urn:uuid:7e7e7e7e-0000-4000-8000-000000000005",
  "payload": {
    "did": "did:webvh:QmRegistryScid:registry.example",
    "outcome": "waitingForHolder",
    "change": {
      "changeId": "urn:uuid:5b2e8c1d-7a3f-4d60-9c4b-2f1a6e7d8c90",
      "did": "did:webvh:QmRegistryScid:registry.example",
      "contextId": "registry",
      "kind": "raise",
      "roles": ["operational", "messaging", "attestation", "update"],
      "state": "waitingForHolder",
      "waitingFor": "loaded",
      "carried": [
        "did:webvh:QmRegistryScid:registry.example#key-0",
        "did:webvh:QmRegistryScid:registry.example#key-1"
      ],
      "holders": [
        { "holder": "did:key:z6MkRegistryCredential", "confirmations": [], "lastNoticeAt": "2027-01-10T09:00:00Z", "adoptBefore": "2027-01-11T09:00:00Z" }
      ],
      "startedBy": "did:key:z6MkSuperAdmin",
      "startedAt": "2027-01-10T09:00:00Z"
    },
    "carried": [
      "did:webvh:QmRegistryScid:registry.example#key-0",
      "did:webvh:QmRegistryScid:registry.example#key-1"
    ]
  }
}
```

Once the raise has completed, the administrator rotates `operational` and `messaging`. Each rotation delivers its new key
to the registry before it is published.

## Security & Privacy

### Data carried

The request carries the target level, a layout, method parameters, and at level 3 a recovery
key's public half with a possession proof and the operator's declaration of its custodian;
the response, the preview, public key records and the re-issuance counts. No private key
material in either direction, or in `ext`. `reason` and the custodian declaration are never
published.

### Correlation

The raise is public: the history shows that every key was replaced and the level declared,
which relying parties need to see. The new keys' fragments are derived from the keys, and
nothing in the document reveals custody, operators or the custodian (VTI-KEY-150). Like an
`attestation` rotation, a raise is a coarse timestamp on everything signed after it
(VTI-KEY-153).

### Retention

The VTA keeps the raise's record, custodian records and audit row for the identity's life.

### Consent/purpose

The purpose is to give an existing identity a higher level of key protection without
changing its identifier. The consent surface renders the VTA's preview and states in words
that the level can never be lowered; where keys are kept, that they stay in use and that rotating
`operational` and `messaging` is the next step; that credentials issued before the raise stay at the
old level until re-issued; at level 2, that the new keys are in this VTA's backups; and at
level 3, that they never leave this VTA and that the recovery key is the only way back if it
is lost.

## Changes from 1.6

- `outcome` gains **`waitingForHolder`**, appended, and the response gains the optional `change`:
  the answer where a holder of record holds the identity's keys. It is asked, and given any key it
  needs, before anything is published
  ([Keys held outside the VTA](#keys-held-outside-the-vta)).
- Where a holder of record holds the keys, `previousKeys: keep` raises the identity without a
  break: it keeps the key-agreement keys as well as the single key. 1.6 refused every raise of such
  an identity, and named a form of `retire` with overlap for a VTA that had the phases. No VTA
  served it. `retire` is refused here, because it replaces every key of a working service in the
  change that moves its level; rotations do that afterwards, one role at a time.
- The response gains the optional `carried`, and the preview may warn `carriedKeysInUse`
  and `holderReadinessUnknown`.
- `vta/dids:lastKeyOfRole` is declared: `revoke` is refused online for keys a service holds.
- `vta/dids:partyToChange` is declared: the holder of the keys does not start their change.
- A step-up asks for `auth/step-up/approve-response/0.8`, whose proof is made for
  `authentication`. 0.7 may still be accepted beside it.

Nothing changes for an identity whose keys only the VTA holds. The preview and the change in the answer can hold values that
a client of 1.6 does not know, so this version does not declare `extends`. `1.6` remains published.
