---
slug: vta/dids/recover
version: "1.6"
extends: "1.5"
title: "VTA DIDs — Recover"
summary: "A super-administrator of a replacement VTA takes over a key-role identity whose VTA was lost: the replacement generates new keys, and the identity's recovery custodian signs the one change that reveals the recovery key, publishes the new keys, and commits fresh successors."
status: draft
targetFrameworkVersion: "0.8.0"
category: did-management
keywords:
  - vta
  - did
  - key roles
  - recovery
  - disaster recovery
  - recovery key
parties:
  - role: Super-administrator of the recovering VTA
    requirement: REQUIRED
    member: issuer
  - role: Recovering VTA
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: REQUIRED
  rationale: "Recovery moves an identity's change authority to a new VTA. The VTA must attribute the request independently of the transport; the recovery custodian's own proof, carried in the payload, is what authorizes the identity's change."
issuedAtRequirement:
  requirement: REQUIRED
  rationale: "A replayed recovery would attempt a second takeover with a recovery key the first one used. Only a window in which the document is too old to execute prevents that."
sideEffects:
  level: destructive
  rationale: "Publishes a change made with the recovery key that replaces every key the lost VTA held and the recovery commitment itself. It cannot be withdrawn."
consequences:
  - "This VTA becomes the custodian of the identity; the lost VTA's keys stop being the identity's."
  - "The recovery key is used and replaced by the fresh one supplied."
  - "Every status list must be re-signed at once and other credentials re-issued by their renewal."
subjectPath: /did
delivery: synchronous
retryClass: duplicating
exposure:
  discloses: metadata
  actsAsSubject: false
  ingests: metadata
  rationale: "Ingests the identity's published history and a fresh recovery key's public half; returns the preview, the change to sign and the new public key records. No private key material."
retention:
  class: durable
  rationale: "The recovery is the start of the identity's custody at this VTA, and part of its key history."
errorCodes:
  - code: "vta/dids:notFound"
    meaning: "The context does not exist or the caller cannot reach it."
    retryable: false
  - code: "vta/dids:versionConflict"
    meaning: "The identity has moved past the version the plan was computed against — someone else holds its authority."
    retryable: false
  - code: "vta/dids:previewStale"
    meaning: "The `previewId` is unknown, expired, applied, or for a different request."
    retryable: false
  - code: "vta/dids:unsupportedKeyType"
    meaning: "A key the identity's roles require cannot be minted by this VTA for the role's custody. It is also the answer to a request of a task version that cannot carry a `mlkem1024p384` key the request names or the identity holds (CONVENTIONS.md §14 item 9)."
    retryable: false
  - code: "vta/dids:methodNotEligible"
    meaning: "The identity's method has no eligible profile."
    retryable: false
  - code: "vta/dids:notKeyRoleIdentity"
    meaning: "The identity is not a key-role identity, or commits no recovery key; it cannot be recovered this way."
    retryable: false
  - code: "vta/dids:methodParameterUnsupported"
    meaning: "A `methodParameters` member is not in the profile's `UpdateParameters`."
    retryable: false
  - code: "vta/dids:recoveryCommitmentRequired"
    meaning: "The fresh recovery key is in this VTA's boundary, or its proof of possession does not verify."
    retryable: false
  - code: "vta/dids:recoveryProofInvalid"
    meaning: "The recovery proof does not verify over the previewed change under the committed recovery key."
    retryable: false
  - code: "vta/dids/recover:historyUnavailable"
    meaning: "The identity's history could not be obtained or does not verify."
    retryable: true
  - code: "vta/dids/recover:alreadyHeld"
    meaning: "This VTA already holds the identity; use the key-role tasks instead."
    retryable: false
  - code: "vta/dids:assuranceLevelMismatch"
    meaning: "The identity is below level 3: it commits no recovery key, and is recovered by restoring its VTA's backup."
    retryable: false
  - code: "vta/dids:pqRequired"
    meaning: "The VTA's own identity is `pq`, and the request's proof carries no verifying ML-DSA proof, or the request came over a channel without post-quantum protection (CONVENTIONS.md §21.5)."
    retryable: false
related:
  - vta/dids/keys/revoke
  - vta/dids/keys/list
  - vtc/credentials/reissue
  - auth/step-up/approve-request
  - auth/step-up/approve-response
  - trust-task-next-step
---

## Abstract

**VTA DIDs — Recover** is how a level-3 identity survives the loss of its VTA (VTI-KEY-117).
An identity at level 1 or 2 has its keys in its VTA's backup and is recovered by restoring
it; this task refuses it (`vta/dids:assuranceLevelMismatch`). A level-3 identity's
`attestation` and `update` keys were generated in the lost VTA and are in no backup
([conventions §5](../../_shared/0.7/CONVENTIONS.md#5-custody)), so nothing restores them. What
survives is the **recovery key**, committed in every version and held by a custodian outside
the lost VTA. This task is sent to the **replacement** VTA:

1. It obtains and verifies the identity's history, and refuses an identity that commits no
   recovery key.
2. It generates new `attestation` and routine `update` keys — and `operational` and
   `messaging` keys, since the lost VTA's seed is not assumed available — and computes **one
   change** that reveals the recovery key, publishes the new keys in their roles, retires the
   lost `attestation` keys (`lostKeys: destroyed`) or revokes every lost key from
   `compromisedSince` (`lostKeys: mayBeExposed`), and commits a fresh routine successor and the
   fresh recovery commitment supplied: one recovery key, or a threshold custodian's member
   keys, so an identity recovers straight back to a threshold custodian. A lost
   `mlkem1024p384` `messaging` key is replaced only by a new `mlkem1024p384` key, published as a
   `JsonWebKey` under `keyAgreement` only, and no other key is replaced by one
   ([conventions §14](../../_shared/0.7/CONVENTIONS.md#14-algorithm-agility-and-post-quantum-keys)
   item 7); any other replacement is refused with `vta/dids:unsupportedKeyType`.
3. It answers `awaitingRecoveryProof` with the change for the custodian to check and sign. The
   custodian's proof comes back as `recoveryProof`; the VTA verifies it and publishes.

Afterwards the node re-signs every status list at once and re-issues every other attestation
artefact by its renewal (`followUp`). Whether a VTA is "lost" is not something this task can
establish: a recovery against a VTA that is merely unreachable leaves two VTAs each believing
it holds the identity, and the history moving past the plan's base is answered
`versionConflict`.

## Status of this Document

This is a **draft** *Trust Task specification* per [SPEC.md §5.3](/SPEC.md#53-maturity-levels); the schema **MAY** change without notice.

## Conformance

[[RFC2119]](https://www.rfc-editor.org/rfc/rfc2119) and [[RFC8174]](https://www.rfc-editor.org/rfc/rfc8174) key-word conventions apply. The [key-role conventions](../../_shared/0.7/CONVENTIONS.md) and the governing [method profile](../../_shared/0.5/method-profiles/README.md) are part of this specification.

A conforming **consumer** (the recovering VTA) **MUST**:

1. Verify the identity's history in full, whether supplied in `history` or resolved, and
   refuse one that does not verify, is not a key-role identity, or commits no recovery key;
   establish its level as a verifier would (VTI-KEY-199) and refuse one below level 3
   (`vta/dids:assuranceLevelMismatch`).
2. Mint every new key by its role's origin, at preview time, and compute the change as above.
   Replace a lost `mlkem1024p384` `messaging` key only with a new `mlkem1024p384` key, published
   as a `JsonWebKey` under `keyAgreement` only, and replace no other key with one; refuse any other
   replacement with `vta/dids:unsupportedKeyType`
   ([conventions §14](../../_shared/0.7/CONVENTIONS.md#14-algorithm-agility-and-post-quantum-keys) item 7).
3. Require `compromisedSince` with `lostKeys: mayBeExposed` and refuse it otherwise.
4. Verify the proof of possession of the fresh recovery key — of every member key, for a
   threshold custodian, over the same `previewId` — and refuse a key in its own boundary or
   one it generated or can derive. For a threshold custodian, render
   `keyAssurance.recoveryCommitment` as `{ threshold, commitments }` and keep only the
   commitments and custody records
   ([§5.7](../../_shared/0.7/CONVENTIONS.md#57-threshold-custodians)).
5. Verify `recoveryProof` over exactly the previewed change under the committed recovery key,
   and publish only then; refuse with `versionConflict` if the identity has moved past the
   plan's base.
6. Compute `followUp` where it can (it holds no signing record of the lost VTA, so the counts
   are absent unless the operator supplies the record separately), and audit
   `did.keys.recover`, `did.keys.recoveryRequested` and `did.keys.recoveryProof`.

Whatever the custodian's kind
([conventions §5.6](../../_shared/0.7/CONVENTIONS.md#56-recovery-custodians)), `recoveryProof`
has the same form. A separately held key's custodian signs out of band; a second VTA may be
sent the `RecoverySigningRequest`; for a threshold custodian, this VTA sends it to each `vta`
member and collects their proofs, each member having fetched the history and checked the
change itself before signing with its own key (VTI-KEY-214;
[§5.7](../../_shared/0.7/CONVENTIONS.md#57-threshold-custodians)), and `recoveryProof` is the
proof set of at least t of them. Fewer than t members reachable means the recovery waits;
nothing lowers the threshold (VTI-KEY-217).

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

## Authorization

`super-admin` of the recovering VTA, which is the authority to take an identity into its
custody. That authority does not reach the identity: the recovery custodian's proof does. A
request this VTA authorizes but the custodian does not sign publishes nothing.

## Request

```json
{
  "id": "urn:uuid:4d4d4d4d-0000-4000-8000-000000000001",
  "type": "https://trusttasks.org/spec/vta/dids/recover/1.6",
  "issuer": "did:key:z6MkNewVtaSuperAdmin",
  "recipient": "did:webvh:QmNewVtaScid:vta2.example",
  "issuedAt": "2026-12-01T10:00:00Z",
  "payload": {
    "did": "did:webvh:QmVtcScid:vtc.example",
    "contextId": "vtc-example",
    "lostKeys": "destroyed",
    "recoveryCommitment": { "keyType": "ed25519", "publicKeyMultibase": "z6MkRecoveryNext" },
    "dryRun": true,
    "reason": "Primary VTA enclave image lost after KMS key deletion"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-12-01T10:00:00Z",
    "verificationMethod": "did:key:z6MkNewVtaSuperAdmin#z6MkNewVtaSuperAdmin",
    "proofPurpose": "authentication",
    "proofValue": "z2Wx..."
  }
}
```

## Response

```json
{
  "id": "urn:uuid:4d4d4d4d-0000-4000-8000-000000000002",
  "type": "https://trusttasks.org/spec/vta/dids/recover/1.6#response",
  "issuer": "did:webvh:QmNewVtaScid:vta2.example",
  "recipient": "did:key:z6MkNewVtaSuperAdmin",
  "issuedAt": "2026-12-01T10:00:03Z",
  "threadId": "urn:uuid:4d4d4d4d-0000-4000-8000-000000000001",
  "payload": {
    "did": "did:webvh:QmVtcScid:vtc.example",
    "outcome": "preview",
    "preview": {
      "previewId": "pv_ffeeddccbbaa99887766",
      "method": "webvh",
      "baseVersionId": "9-QmEntryNine",
      "expiresAt": "2026-12-02T10:00:00Z",
      "updateKeyRotates": true,
      "changes": [
        { "op": "useRecoveryKey", "role": "update" },
        { "op": "retireKey", "role": "attestation", "verificationMethod": "did:webvh:QmVtcScid:vtc.example#z6MkNewAttest" },
        { "op": "addKey", "role": "attestation", "verificationMethod": "did:webvh:QmVtcScid:vtc.example#z6MkRecAttest", "keyType": "ed25519", "publicKeyMultibase": "z6MkRecAttest", "relationships": ["assertionMethod"] },
        { "op": "commitUpdateKey", "role": "update", "commitment": "QmRoutineFreshHash" },
        { "op": "replaceRecoveryCommitment", "role": "update", "commitment": "QmRecoveryNextHash" }
      ],
      "document": { "id": "did:webvh:QmVtcScid:vtc.example" },
      "warnings": ["recoveryKeyRevealed"]
    }
  }
}
```

(`changes` and `document` abbreviated.) Applying it answers `awaitingRecoveryProof` with
`preview.recoverySigning`, as [`keys/revoke`](../../keys/revoke/1.6/spec.md) does. Failures use
`trust-task-error`.

## Security & Privacy

### Data carried

The identity's public history and the public half of a fresh recovery key, or of each member key of a threshold custodian, in; the preview, the change
to sign and public key records out. No private key material. `reason` is never published.

### Correlation

The recovery is public: the history shows the recovery key used and every key replaced. That is
intended — relying parties need to see that the identity changed custody.

### Retention

The recovering VTA keeps the recovery record and audit rows for the identity's life.

### Consent/purpose

The purpose is to restore an identity's custody after its VTA is gone. The consent surface states
that the recovery key will be used and replaced, which keys are retired or revoked, and what the
node must re-issue.

## Changes from 1.5

- The shared definitions are pinned at [`vta/dids/_shared/0.7`](../../_shared/0.7/CONVENTIONS.md#22-algorithms-by-role), which takes `KeyType` and `KeyOrigin` from [`keys/_shared/0.6`](../../../../keys/_shared/0.6/key-record.schema.json) — appending `mlkem1024p384`, the hybrid `MLKEM1024-P384` key the JOSE algorithm `HPKE-10-KE` encrypts to, which §2.2 admits for the `messaging` role as a `keyAgreement` key only — and is otherwise 0.6.
- A lost `mlkem1024p384` `messaging` key is replaced only by a new `mlkem1024p384` key, never by another key type nor the reverse (Conformance item 2, conventions §14 item 7). A VTA refuses a 1.5 request for an identity that holds one (conventions §14 item 9). Nothing else changes.
- `targetFrameworkVersion` is 0.8.0, and the version declares `delivery: synchronous` and its retry class. `retryClass` is `duplicating`: a request can mint a key, and a repeat that is not bound to a consumed preview could mint a second.
- `extends: "1.5"`: a consumer implementing 1.5 accepts the new version's documents. `1.5` remains published.

## Changes from 1.4 to 1.5

- The shared definitions are pinned at [`vta/dids/_shared/0.5`](../../_shared/0.5/CONVENTIONS.md#21-cryptographic-posture), which takes `KeyType` from `keys/_shared/0.5` — appending `mlkem768x25519`, the hybrid key the Trust Spanning Protocol encrypts to, which §2.2 admits for the `messaging` role and only a posture change adds — and adds the cryptographic posture of §21: the `CryptoPosture` an identity declares, the `declareCryptoPosture`, `setServiceAccept` and `requirePreRotation` changes and the warnings a preview may carry, and the preview's `cryptoPosture`. A VTA keeps an identity's declared posture true across this task's changes (§21.1, §21.3).
- `vta/dids:pqRequired` is declared: a VTA whose own identity is `pq` refuses a request without post-quantum protection with it (§21.5). Nothing else changes.
- `extends: "1.4"`: a consumer implementing 1.4 accepts 1.5 documents. `1.4` remains published.

## Changes from 1.3 to 1.4
- `mlkem768` and `mlkem1024` (ML-KEM, US NIST FIPS 203) are accepted wherever a key type is, and a `messaging` key may be one: the shared definitions are pinned at [`vta/dids/_shared/0.4`](../../_shared/0.4/CONVENTIONS.md#22-algorithms-by-role), which takes `KeyType` from `keys/_shared/0.4` and admits ML-KEM for the `messaging` role beside `x25519`. Nothing else changes.
- `extends: "1.3"`: a consumer implementing 1.3 accepts 1.4 documents. `1.3` remains published.

## Changes from 1.2 to 1.3

- `mldsa87` (ML-DSA-87) is accepted wherever a key type is: the key-role definitions are pinned at [`vta/dids/_shared/0.3`](../../_shared/0.3/key-roles.schema.json), whose `KeyType` is [`keys/_shared/0.3`](../../../../keys/_shared/0.3/key-record.schema.json)'s, and the conventions at [0.3](../../_shared/0.3/CONVENTIONS.md), whose §2.2 admits `mldsa87` for the signing roles. An `mldsa87` key signs Data Integrity proofs under `mldsa87-jcs-2024`, which the W3C Quantum-Resistant Cryptosuites draft does not define, and no TSP message (CONVENTIONS.md §2.2).
- [`vta/dids/_shared/0.3`](../../../../vta/dids/_shared/0.3/key-roles.schema.json) declares the bounds a new version owes (CONTRIBUTING-SPECS.md, "Bounds and URL members"): a threshold group's `participants` and `members` at most 32, and a role layout's `algorithms` at most 16. A bound added where there was none narrows the schema, so this version does not declare `extends: "1.2"`; a document within the bounds is otherwise one 1.2 accepts. `1.2` remains published.

## Changes from 1.1 to 1.2
- **A step-up hold is answered with a next step, not an error.** 1.1 refused a request
  needing a step-up with the error code `vta/dids:stepUpRequired`, carrying the step-up
  request in `details.stepUpRequest` and the plan in `details.preview`. A hold is not a
  refusal, and [SPEC §8.6](/SPEC.md#86-reserved-response-type-slugs) forbids answering one
  with an error response, so 1.2 drops the code and answers with a `trust-task-next-step`
  ([A step-up hold is a next step](#a-step-up-hold-is-a-next-step)): the step-up request
  travels as the `hint` of an entry naming `auth/step-up/approve-response`, as
  [`approve-request/0.6`](../../../../auth/step-up/approve-request/0.6/spec.md) defines, and the plan as the `hint` of an entry naming this
  task, in the form a dry run returns it. The binding is unchanged: the step-up is bound to the
  `previewId`, and the plan applied is exactly the one previewed. The decision is recorded in
  [trustoverip/dtgwg-trust-tasks-spec#36](https://github.com/trustoverip/dtgwg-trust-tasks-spec/issues/36).
- `history` declares `maxItems: 8`, the upper bound the registry now requires of every request-side array (CONTRIBUTING-SPECS.md, "Bounds and URL members"). Otherwise the payload schema is 1.1's unchanged. The version does not declare `extends: "1.1"`,
  because it drops a declared error code, which the declared-extension rule does not admit.
- `1.1` remains published, and a client **MAY** accept both forms of the hold while the VTAs
  it talks to move to 1.2.
