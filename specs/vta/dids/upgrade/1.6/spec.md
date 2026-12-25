---
slug: vta/dids/upgrade
version: "1.6"
extends: "1.5"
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
    meaning: "The change would remove or replace a key a holder of record holds before the holder holds its successor (CONVENTIONS.md §22.5); `details.holders` names the evidence and `details.safeSequence` the order to follow. Re-send with `acknowledgeHolderBreak` where §22.5 allows."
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
related:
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
it can never become an `attestation` or `update` key. It **SHOULD** be retired, because a
raise is the natural moment for a clean cut. It **MAY** be kept, as the `operational` key
and nothing else: that is the custody it already had, and VTI-KEY-201 keeps everything it
signed before the raise an artefact of the lower level, which a verifier requiring the new
level refuses whether the key is present or not. Keeping it spares the operator a traffic-key
rotation and nothing more. The choice is a SHOULD rather than a MUST so that the cost of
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
   (`vta/dids:notApplicableToRole`). Recommend `retire` in the preview.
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
   `https://trusttasks.org/spec/auth/step-up/approve-response/0.7`, and as its `hint` an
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
[`approve-response/0.7`](../../../../auth/step-up/approve-response/0.7/spec.md) from its human, and on a `recorded` acknowledgement sends
the request again as `continuation: resubmit` directs — a new document in the same thread,
with the same payload and the same `previewId`. The approval is bound to that `previewId`, so
the VTA applies exactly the previewed plan or nothing, and a plan that has expired or been
moved past is `vta/dids:previewStale` as before. Where quorum is required, the VTA then
answers `pendingApproval` (§6.4).


### Keys held outside the VTA

A VTA serving this version **MUST** apply [conventions §22](../../_shared/0.7/CONVENTIONS.md#22-keys-held-outside-the-vta) to every change it makes: it **MUST** refuse with `vta/dids:notOwner` a change to an identity whose key owner it is not (§22.1), and, until it implements §22.3 for this task, **MUST** refuse with `vta/dids:heldElsewhere` a raise of an identity with a holder of record (§22.2): the raise replaces its keys, key-agreement keys included, and the holder cannot decrypt or sign with the new ones until it holds them unless the request carries `acknowledgeHolderBreak: true`, and **MUST** refuse with `vta/dids:wouldStrandTransport`, whatever the request carries, one that would strand the VTA's own transport (§22.4). A VTA that implements §22.3 for this task applies `previousKeys: retire` **with overlap**: the raise leaves each replaced key listed beside its replacement, first among the keys of its algorithm, and the VTA retires it by a later change once §22.3 allows — on its own, as at the end of a rotation's overlap, or by [`vta/dids/keys/retire`](../../keys/retire/1.6/spec.md) (conventions §3.5 item 2, as amended in 0.6). Whatever `previousKeys` says, the raise **MUST** carry each post-quantum key-agreement key into the `messaging` role (§22.6), so a service advertising `didcomm/v2;env=pq-hybrid` stays servable.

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
  "type": "https://trusttasks.org/spec/vta/dids/upgrade/1.6",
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
  "type": "https://trusttasks.org/spec/vta/dids/upgrade/1.6",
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
  "type": "https://trusttasks.org/spec/vta/dids/upgrade/1.6#response",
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
that the level can never be lowered; that credentials issued before the raise stay at the
old level until re-issued; at level 2, that the new keys are in this VTA's backups; and at
level 3, that they never leave this VTA and that the recovery key is the only way back if it
is lost.

## Changes from 1.5

- The shared definitions are pinned at [`vta/dids/_shared/0.7`](../../_shared/0.7/CONVENTIONS.md#22-algorithms-by-role), which takes `KeyType` and `KeyOrigin` from [`keys/_shared/0.6`](../../../../keys/_shared/0.6/key-record.schema.json) — appending `mlkem1024p384`, the hybrid `MLKEM1024-P384` key the JOSE algorithm `HPKE-10-KE` encrypts to, which §2.2 admits for the `messaging` role as a `keyAgreement` key only — and is otherwise 0.6.
- A raise carries a `mlkem1024p384` `messaging` key into the new level's `messaging` role, never dropping it and never swapping it for another type (Conformance item 2, conventions §3.5 item 2). A VTA refuses a 1.5 request for an identity that holds one (conventions §14 item 9). Nothing else changes; §22 is as in 1.5.
- `targetFrameworkVersion` is 0.8.0, and the version declares `delivery: synchronous` and its retry class. `retryClass` is `duplicating`: a request can mint a key, and a repeat that is not bound to a consumed preview could mint a second.
- `extends: "1.5"`: a consumer implementing 1.5 accepts 1.6 documents. `1.5` remains published.

## Changes from 1.4 to 1.5

- The shared conventions are pinned at [`vta/dids/_shared/0.6`](../../_shared/0.6/CONVENTIONS.md#22-keys-held-outside-the-vta), which adds §22, keys held outside the VTA; the schemas stay at `_shared/0.5`.
- `previousKeys: retire` retires the replaced keys **with overlap** (§3.5 item 2, VTI-KEY-147, VTI-KEY-229), resolving the contradiction between 0.5's §3.5 ("removes every replaced key") and VTI-KEY-147 in favour of overlap; post-quantum key-agreement keys are carried, never dropped (VTI-KEY-232).
- `acknowledgeHolderBreak` is added, and `vta/dids:heldElsewhere`, `vta/dids:wouldStrandTransport`, `vta/dids:notOwner` and `vta/dids:capabilityStranded` are declared.
- No `extends`: a consumer implementing 1.4 would raise without the holder gate, so it must not read a 1.5 document as 1.4.

## Changes from 1.3 to 1.4

- The shared definitions are pinned at [`vta/dids/_shared/0.5`](../../_shared/0.6/CONVENTIONS.md#21-cryptographic-posture), which takes `KeyType` from `keys/_shared/0.5` — appending `mlkem768x25519`, the hybrid key the Trust Spanning Protocol encrypts to, which §2.2 admits for the `messaging` role and only a posture change adds — and adds the cryptographic posture of §21: the `CryptoPosture` an identity declares, the `declareCryptoPosture`, `setServiceAccept` and `requirePreRotation` changes and the warnings a preview may carry, and the preview's `cryptoPosture`. A VTA keeps an identity's declared posture true across this task's changes (§21.1, §21.3).
- `vta/dids:pqRequired` is declared: a VTA whose own identity is `pq` refuses a request without post-quantum protection with it (§21.5). Nothing else changes.
- `extends: "1.3"`: a consumer implementing 1.3 accepts 1.4 documents. `1.3` remains published.

## Changes from 1.2 to 1.3
- `mlkem768` and `mlkem1024` (ML-KEM, US NIST FIPS 203) are accepted wherever a key type is, and a `messaging` key may be one: the shared definitions are pinned at [`vta/dids/_shared/0.4`](../../_shared/0.4/CONVENTIONS.md#22-algorithms-by-role), which takes `KeyType` from `keys/_shared/0.4` and admits ML-KEM for the `messaging` role beside `x25519`. Nothing else changes.
- `extends: "1.2"`: a consumer implementing 1.2 accepts 1.3 documents. `1.2` remains published.

## Changes from 1.1 to 1.2

- `mldsa87` (ML-DSA-87) is accepted wherever a key type is: the key-role definitions are pinned at [`vta/dids/_shared/0.3`](../../_shared/0.3/key-roles.schema.json), whose `KeyType` is [`keys/_shared/0.3`](../../../../keys/_shared/0.3/key-record.schema.json)'s, and the conventions at [0.3](../../_shared/0.3/CONVENTIONS.md), whose §2.2 admits `mldsa87` for the signing roles. An `mldsa87` key signs Data Integrity proofs under `mldsa87-jcs-2024`, which the W3C Quantum-Resistant Cryptosuites draft does not define, and no TSP message (CONVENTIONS.md §2.2).
- [`vta/dids/_shared/0.3`](../../../../vta/dids/_shared/0.3/key-roles.schema.json) declares the bounds a new version owes (CONTRIBUTING-SPECS.md, "Bounds and URL members"): a threshold group's `participants` and `members` at most 32, and a role layout's `algorithms` at most 16. A bound added where there was none narrows the schema, so this version does not declare `extends: "1.1"`; a document within the bounds is otherwise one 1.1 accepts. `1.1` remains published.

## Changes from 1.0 to 1.1
- **A step-up hold is answered with a next step, not an error.** 1.0 refused a request
  needing a step-up with the error code `vta/dids:stepUpRequired`, carrying the step-up
  request in `details.stepUpRequest` and the plan in `details.preview`. A hold is not a
  refusal, and [SPEC §8.6](/SPEC.md#86-reserved-response-type-slugs) forbids answering one
  with an error response, so 1.1 drops the code and answers with a `trust-task-next-step`
  ([A step-up hold is a next step](#a-step-up-hold-is-a-next-step)): the step-up request
  travels as the `hint` of an entry naming `auth/step-up/approve-response`, as
  [`approve-request/0.6`](../../../../auth/step-up/approve-request/0.6/spec.md) defines, and the plan as the `hint` of an entry naming this
  task, in the form a dry run returns it. The binding is unchanged: the step-up is bound to the
  `previewId`, and the plan applied is exactly the one previewed. The decision is recorded in
  [trustoverip/dtgwg-trust-tasks-spec#36](https://github.com/trustoverip/dtgwg-trust-tasks-spec/issues/36).
- `layout` declares `maxItems: 8`, the upper bound the registry now requires of every request-side array (CONTRIBUTING-SPECS.md, "Bounds and URL members"). Otherwise the payload schema is 1.0's unchanged. The version does not declare `extends: "1.0"`,
  because it drops a declared error code, which the declared-extension rule does not admit.
- `1.0` remains published, and a client **MAY** accept both forms of the hold while the VTAs
  it talks to move to 1.1.
