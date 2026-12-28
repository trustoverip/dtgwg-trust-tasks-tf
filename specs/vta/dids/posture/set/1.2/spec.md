---
slug: vta/dids/posture/set
version: "1.2"
title: "VTA DIDs — Posture Set"
summary: "A super-administrator moves an identity to a cryptographic posture — classical, hybrid or pq — and the VTA mints or retires its keys, rewrites its DIDComm accept lists, turns pre-rotation on and declares the posture, raising a single-key identity in place, in one change."
status: draft
targetFrameworkVersion: "0.8.0"
category: key-management
keywords:
  - vta
  - did
  - key roles
  - post-quantum
  - cryptographic posture
  - hybrid
  - ML-DSA
  - ML-KEM
parties:
  - role: Super-administrator
    requirement: REQUIRED
    member: issuer
  - role: VTA
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: REQUIRED
  rationale: "A posture change mints the keys that will sign for the identity and receive its messages, can raise its key assurance level and retire its post-quantum keys for good, and moves its change authority. The VTA must attribute it to a super-administrator independently of the transport, and an approval is bound to the request it ratifies."
issuedAtRequirement:
  requirement: REQUIRED
  rationale: "Replayed, a posture change would mint a second set of keys, or retire a set minted since, against a version the identity has moved past. Only a window in which the document is too old to execute prevents that."
sideEffects:
  level: destructive
  rationale: "Publishes a history entry that adds or retires keys in public roles, can raise the key assurance level for good, rewrites the identity's DIDComm accept lists and moves its update authority. A retired key is never brought back."
consequences:
  - "Parties that resolve the identity again see its new keys and posture; a sender holding a cached copy of the document keeps using the old keys until it resolves again."
  - "Moving to pq cuts off every party that sends, accepts or verifies only classically."
  - "Moving to a lower posture retires post-quantum keys for good; moving up again mints fresh ones."
  - "A single-key identity becomes a key-role identity at level 2, which can never be lowered."
  - "A single-key identity keeps the keys it had, and they stay in use until its operational and messaging roles are rotated."
  - "Under did:webvh, the change also moves the identity's update key to its committed successor."
subjectPath: /did
delivery: synchronous
retryClass: duplicating
exposure:
  discloses: metadata
  actsAsSubject: false
  ingests: none
  rationale: "Returns the preview and the public records of the keys the change mints, carries or retires. The request carries a posture and an optional parameter set; no key material in either direction."
retention:
  class: durable
  rationale: "The change is part of the identity's key history: its custodian records and audit row are kept for the identity's life."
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
    meaning: "A key the posture suite needs is not in the VTA's accepted set, or cannot be minted for its role's custody at the identity's level."
    retryable: false
  - code: "vta/dids:rotationInProgress"
    meaning: "A role of the identity has a change staged, overlapping or awaiting approval or a recovery proof."
    retryable: false
  - code: "vta/dids:methodNotEligible"
    meaning: "The identity's method has no profile eligible for key roles (a `did:key`, say), so it cannot hold a `hybrid` or `pq` posture; `details.missing` lists the criteria it fails."
    retryable: false
  - code: "vta/dids:postureUnsupported"
    meaning: "The identity's method cannot publish a key the posture suite needs (a did:webs identity's ML-KEM keys, say), or the VTA cannot mint one; `details.missing` names what is missing."
    retryable: false
  - code: "vta/dids:ownIdentityClassical"
    meaning: "`posture` is `pq` while the VTA's own identity is `classical`, so the VTA could no longer reach this identity."
    retryable: false
  - code: "vta/dids:pqRequired"
    meaning: "The VTA's own identity is `pq`, and the request's proof carries no verifying ML-DSA proof, or the request came over a channel without post-quantum protection."
    retryable: false
  - code: "vta/dids:witnessRequired"
    meaning: "The identity is at level 3 under a method with witnesses, and the change would leave it without a witness enforcing the level."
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
  - code: "vta/dids:partyToChange"
    meaning: "The caller is the holder of record of the identity's keys, or the identity itself, and so a party to the change (CONVENTIONS.md §22.8). An administrator who is not a party makes it."
    retryable: false
related:
  - vta/dids/changes/list
  - vta/dids/changes/advance
  - vta/dids/changes/abort
  - vta/dids/keys/rotate
  - vta/dids/upgrade
  - vta/dids/keys/list
  - vta/dids/keys/add
  - vta/dids/keys/retire
  - vta/dids/create
  - auth/step-up/approve-request
  - auth/step-up/approve-response
  - trust-task-next-step
---

## Abstract

**VTA DIDs — Posture Set** moves an identity this VTA holds to a
[cryptographic posture](../../../_shared/0.7/CONVENTIONS.md#21-cryptographic-posture) —
`classical`, `hybrid` or `pq` — in one history entry. The caller names the posture; the VTA
works out everything it implies and previews it:

1. **the keys** the posture suite requires
   ([§21.2](../../../_shared/0.7/CONVENTIONS.md#212-the-posture-suite)) — an ML-DSA-65
   `operational` key, an ML-DSA `attestation` key where the identity has the role, and a
   `messaging` key for each channel the document has: ML-KEM-1024 for a DIDComm service,
   the hybrid `MLKEM768-X25519` key for a TSP service
   ([§21.3](../../../_shared/0.7/CONVENTIONS.md#213-keys-follow-services)) — minted, or, when
   the posture is lowered, retired for good;
2. **a raise to key roles** where the identity is a single-key (level-1) identity: same
   identifier, its existing keys carried into their roles
   ([§21.7](../../../_shared/0.7/CONVENTIONS.md#217-changing-posture));
3. **every DIDComm service's `accept` list**, as
   [§21.4](../../../_shared/0.7/CONVENTIONS.md#214-didcomm-accept-lists) renders it for the
   posture;
4. **pre-rotation**, turned on where the posture requires it and it is off; and
5. **the declaration**, `cryptoPosture` in the document
   ([§21.1](../../../_shared/0.7/CONVENTIONS.md#211-the-declaration)).

A raise keeps the keys the identity had, and they stay in use. Two rotations then replace them
([§22.10](../../../_shared/0.7/CONVENTIONS.md#2210-raising-an-identity-a-service-holds)). Where a
service holds the identity's keys, the new ones are delivered to it first and nothing is
published until it has proved that it holds them. The answer is then `waitingForHolder`.

One value replaces the per-key requests a client would otherwise send — and the per-key
decisions every other party would otherwise make about what the identity supports.

## Status of this Document

This is a **draft** *Trust Task specification* per [SPEC.md §5.3](/SPEC.md#53-maturity-levels); the schema **MAY** change without notice.

## Conformance

[[RFC2119]](https://www.rfc-editor.org/rfc/rfc2119) and [[RFC8174]](https://www.rfc-editor.org/rfc/rfc8174) key-word conventions apply. The [key-role conventions](../../../_shared/0.7/CONVENTIONS.md) and the governing [method profile](../../../_shared/0.5/method-profiles/README.md) are part of this specification.

A conforming **consumer** (the VTA) **MUST**:

1. Refuse an identity whose method has no profile eligible for key roles when `posture` is
   `hybrid` or `pq` (`vta/dids:methodNotEligible`, carrying the criteria it fails in
   `details.missing`), and refuse a posture whose suite the method cannot publish, or whose
   keys the VTA cannot mint (`vta/dids:postureUnsupported`, naming the missing keys in
   `details.missing`). Never substitute a weaker key, and never declare a posture the version
   does not hold every key of (§21.1 item 2).
2. Refuse `pq` while the VTA's own identity is `classical` (`vta/dids:ownIdentityClassical`).
3. For `hybrid` or `pq` on a level-1 identity, raise it to level 2 in the same change, as
   [`vta/dids/upgrade/1.7`](../../../upgrade/1.7/spec.md) does from level 1, keeping the
   single key as the `operational` key and carrying every key-agreement key it already
   publishes — X25519 and ML-KEM alike, under their existing identifiers — into the
   `messaging` role. Where the VTA has a path that raises its own identity, it **MUST** use
   that path for its own identity rather than a second one. Name the keys it keeps in `carried`
   and warn `carriedKeysInUse`, and `holderReadinessUnknown` where §22.10 requires it.
4. Mint each key the posture requires and the identity lacks, by its role's origin
   ([§5.1](../../../_shared/0.7/CONVENTIONS.md#51-generated-and-derived-roles-and-why)),
   **when the preview is computed**, held `pending`; take the `attestation` key's parameter
   set from `attestationKeyType` (absent: `mldsa44`) and warn `draftSuite` for `mldsa65` or
   `mldsa87`; mint a `messaging` key only for a channel the document has (§21.3), and the
   `mlkem768x25519` key only for this task or `vta/dids/create`; warn
   `provisionalCodePoints` when it mints one. Keep, rather than replace, a key of the right
   type the identity already holds in the right role.
5. For a lower posture, retire every post-quantum key the lower posture does not hold, in
   the same change, as [`vta/dids/keys/retire/1.6`](../../../keys/retire/1.6/spec.md) would,
   remove every advertisement of a post-quantum key agreement with them (§14 item 8), and
   warn `keysRetiredForGood`. A retired key is never brought back: a later raise mints fresh
   keys.
6. Render each DIDComm messaging service's `accept` list for the posture
   (`setServiceAccept`, §21.4); where the document publishes an `mlkem768x25519` key and an
   X25519 one, name the TSP key from the TSP service (§21.6 item 2); turn pre-rotation on
   where the method's log is signed classically and it is off (`requirePreRotation`, §21.3);
   and declare the posture (`declareCryptoPosture`), removing the declaration for
   `classical`.
7. Warn `classicalPeersCutOff` when the change moves the identity to `pq`, and
   `cachedDocumentsSendClassical` on every change that alters a key or an `accept` list
   (§21.5).
8. Answer a `posture` the identity already holds completely with a preview listing no
   changes; applying it publishes nothing.
9. Follow [conventions §6](../../../_shared/0.7/CONVENTIONS.md#6-approval), create every
   custodian record in the same atomic step as the version, and audit `did.posture.set`,
   including refusals.

A conforming consumer **MUST NOT** accept a key, a key identifier or document content in any
member or in `ext`: the posture decides what is minted, and the VTA mints it.

### A step-up hold is a next step

This task answers a step-up hold as
[`vta/dids/keys/add/1.5`](../../../keys/add/1.5/spec.md#a-step-up-hold-is-a-next-step) does:
with a [`trust-task-next-step/0.1`](../../../../../trust-task-next-step/0.1/spec.md) document
bound to the `previewId`, never an *error response*
([SPEC §8.6](/SPEC.md#86-reserved-response-type-slugs)). The rules of that section apply with
this task's own Type URI and a `reason` that names the identity, the posture it moves to and,
for `pq`, that classical parties will be cut off.


### Keys held outside the VTA

A VTA serving this version **MUST** apply
[conventions §22](../../../_shared/0.7/CONVENTIONS.md#22-keys-held-outside-the-vta) to every
change it makes. It **MUST** refuse a change to an identity whose key owner it is not (§22.1) with
`vta/dids:notOwner`.

**Moving to a higher posture.** Where a holder of record holds the identity's `operational` or
`messaging` keys (§22.2), a conforming consumer (the VTA):

1. **MUST** make the change as
   [conventions §22.10](../../../_shared/0.7/CONVENTIONS.md#2210-raising-an-identity-a-service-holds)
   says, whether or not it also raises the level: it obtains every approval, delivers the new
   `operational` and `messaging` keys, and publishes the one version once every holder has
   `loaded` them.
2. **MUST** answer the request that starts it with `outcome: "waitingForHolder"` and the
   `change`, without waiting for the holder. It **MUST NOT** answer `applied`, and it gives no
   `newVersionId`: nothing is published.
3. **MUST** refuse the holder of record, and the identity itself, with `vta/dids:partyToChange`.
4. **MUST** refuse another change to the identity's keys or posture with
   `vta/dids:rotationInProgress` while this one is open, except a revocation of a key in it, carried keys included, or,
   once it is published, a move back to a lower posture. Either supersedes it.
5. **MUST** refuse a request of version 1.1 or earlier for such an identity with
   `vta/dids:heldElsewhere`: those versions cannot say `waitingForHolder`. A VTA that cannot take
   the holder through the change refuses a request of this version the same way, with what to do
   about it in `details.safeSequence`.

A change that waits is followed with [`changes/list`](../../../changes/list/0.2/spec.md), moved on
with [`changes/advance`](../../../changes/advance/0.2/spec.md) and, until it is published, ended
with [`changes/abort`](../../../changes/abort/0.2/spec.md).

**Moving to a lower posture.** Until it implements §22.3 for such a move, the VTA **MUST** refuse
with `vta/dids:heldElsewhere` one that retires keys a holder of record holds, unless the request
carries `acknowledgeHolderBreak: true`. With that member the move is one change that waits for no
holder, whether or not the VTA implements §22.3 for it and whether or not a raise is open
([§22.10](../../../_shared/0.7/CONVENTIONS.md#2210-raising-an-identity-a-service-holds)): it is the
way back from a raise whose service cannot answer. The VTA **MUST** refuse with
`vta/dids:wouldStrandTransport`,
whatever the request carries, one that would strand the VTA's own transport (§22.4). A VTA that
implements §22.3 for this move makes it, without that member, in two changes (§21.7 item 1): the first declares the
posture and rewrites every `accept` list so nothing advertises the keys being retired, and the
second retires them once §22.3 allows.

## Authorization

`super-admin`, under the VTA's access-control list
([conventions §7](../../../_shared/0.7/CONVENTIONS.md#7-authorization)): a posture change can
mint or retire `attestation` keys, raise the assurance level and move the update authority,
which are `super-admin` cells. A caller that cannot reach the identity's context is answered
`vta/dids:notFound`.

## Payload

`payload.did` and `payload.posture` are REQUIRED. `attestationKeyType`, `label`,
`expectedVersionId`, `dryRun`, `previewId` and `reason` are OPTIONAL; `expectedVersionId` is
expected for anything a person looked at.

## Request

### Preview moving a mediator's single-key identity to `hybrid`

```json
{
  "id": "urn:uuid:9a5e0000-0000-4000-8000-000000000001",
  "type": "https://trusttasks.org/spec/vta/dids/posture/set/1.2",
  "issuer": "did:key:z6MkSuperAdmin",
  "recipient": "did:webvh:QmVtaScid:vta.example",
  "issuedAt": "2026-12-16T09:00:00Z",
  "payload": {
    "did": "did:webvh:QmMediatorScid:mediator.example",
    "posture": "hybrid",
    "expectedVersionId": "7-QmEntrySeven",
    "dryRun": true,
    "reason": "Post-quantum signing and TSP for the mediator, beside its ML-KEM-1024 DIDComm key"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-12-16T09:00:00Z",
    "verificationMethod": "did:key:z6MkSuperAdmin#z6MkSuperAdmin",
    "proofPurpose": "authentication",
    "proofValue": "z4Qp..."
  }
}
```

The mediator's identity is a single-key did:webvh identity with an X25519 key, an
ML-KEM-1024 key at `#mlkem1024-0`, a DIDComm service and a TSP service.

## Response

### The preview

```json
{
  "id": "urn:uuid:9a5e0000-0000-4000-8000-000000000002",
  "type": "https://trusttasks.org/spec/vta/dids/posture/set/1.2#response",
  "issuer": "did:webvh:QmVtaScid:vta.example",
  "recipient": "did:key:z6MkSuperAdmin",
  "issuedAt": "2026-12-16T09:00:01Z",
  "threadId": "urn:uuid:9a5e0000-0000-4000-8000-000000000001",
  "payload": {
    "did": "did:webvh:QmMediatorScid:mediator.example",
    "posture": "hybrid",
    "outcome": "preview",
    "preview": {
      "previewId": "pv_3c4d5e6f708192a3b4c5",
      "method": "webvh",
      "baseVersionId": "7-QmEntrySeven",
      "expiresAt": "2026-12-16T10:00:00Z",
      "updateKeyRotates": true,
      "assuranceLevel": 2,
      "cryptoPosture": "hybrid",
      "changes": [
        { "op": "declareAssuranceLevel", "role": "update", "assuranceLevel": 2 },
        { "op": "addKey", "role": "operational", "verificationMethod": "did:webvh:QmMediatorScid:mediator.example#z2DsOp65", "keyType": "mldsa65", "publicKeyMultibase": "z2DsOp65", "relationships": ["authentication"] },
        { "op": "addKey", "role": "messaging", "verificationMethod": "did:webvh:QmMediatorScid:mediator.example#tsp-kem-0", "keyType": "mlkem768x25519", "publicKeyMultibase": "zTspKem", "relationships": ["keyAgreement"] },
        { "op": "setServiceAccept", "role": "messaging", "service": "did:webvh:QmMediatorScid:mediator.example#didcomm", "accept": ["didcomm/v2;env=pq-hybrid", "didcomm/v2"] },
        { "op": "requirePreRotation", "role": "update" },
        { "op": "rotateUpdateKey", "role": "update" },
        { "op": "commitUpdateKey", "role": "update", "commitment": "QmRoutineNextHash" },
        { "op": "declareCryptoPosture", "role": "update", "cryptoPosture": "hybrid" }
      ],
      "document": {
        "id": "did:webvh:QmMediatorScid:mediator.example",
        "keyRoles": {
          "operational": ["did:webvh:QmMediatorScid:mediator.example#key-0", "did:webvh:QmMediatorScid:mediator.example#z2DsOp65"],
          "messaging": ["did:webvh:QmMediatorScid:mediator.example#key-1", "did:webvh:QmMediatorScid:mediator.example#mlkem1024-0", "did:webvh:QmMediatorScid:mediator.example#tsp-kem-0"]
        },
        "keyAssurance": { "level": 2 },
        "cryptoPosture": "hybrid"
      },
      "warnings": ["roleKeysInBackups", "noWitnesses", "draftSuite", "provisionalCodePoints", "cachedDocumentsSendClassical", "carriedKeysInUse", "holderReadinessUnknown"]
    },
    "carried": [
      "did:webvh:QmMediatorScid:mediator.example#key-0",
      "did:webvh:QmMediatorScid:mediator.example#key-1",
      "did:webvh:QmMediatorScid:mediator.example#mlkem1024-0"
    ],
    "keys": [
      { "verificationMethod": "did:webvh:QmMediatorScid:mediator.example#z2DsOp65", "role": "operational", "relationships": ["authentication"], "keyType": "mldsa65", "publicKeyMultibase": "z2DsOp65", "state": "pending" },
      { "verificationMethod": "did:webvh:QmMediatorScid:mediator.example#tsp-kem-0", "role": "messaging", "relationships": ["keyAgreement"], "keyType": "mlkem768x25519", "publicKeyMultibase": "zTspKem", "state": "pending" }
    ]
  }
}
```

(`document` abbreviated: the TSP service names `#tsp-kem-0` as its `encryptionKey`.) The
identity has no `attestation` role, so no attestation key is minted; the single key stays as
the `operational` key and the X25519 and ML-KEM-1024 keys are carried into `messaging`. The
ML-DSA-65 key signs under `mldsa65-jcs-2024`, which only the W3C editor's draft defines, so
the preview warns `draftSuite`. Failures use `trust-task-error`.

### The keys are held by a registry

An administrator sent the approved plan for a trust registry whose identity has a single
signing key. The VTA minted the new keys and sent the registry a notice. Nothing is published
yet, and the registry goes on with the keys it has.

```json
{
  "id": "urn:uuid:9a5e0000-0000-4000-8000-000000000012",
  "type": "https://trusttasks.org/spec/vta/dids/posture/set/1.2#response",
  "issuer": "did:webvh:QmVtaScid:vta.example",
  "recipient": "did:key:z6MkSuperAdmin",
  "issuedAt": "2027-01-10T09:00:00Z",
  "threadId": "urn:uuid:9a5e0000-0000-4000-8000-000000000011",
  "payload": {
    "did": "did:webvh:QmRegistryScid:registry.example",
    "posture": "hybrid",
    "outcome": "waitingForHolder",
    "change": {
      "changeId": "urn:uuid:3d1c0b7a-2f4e-4c6d-8a9b-5e6f7a8b9c0d",
      "did": "did:webvh:QmRegistryScid:registry.example",
      "contextId": "registry",
      "kind": "raise",
      "roles": ["operational", "messaging", "attestation", "update"],
      "state": "waitingForHolder",
      "waitingFor": "loaded",
      "successors": [
        "did:webvh:QmRegistryScid:registry.example#z2DsRegOp65",
        "did:webvh:QmRegistryScid:registry.example#mlkem1024-0"
      ],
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

When the change is `completed`, `#key-0` and `#key-1` are still in use. The administrator then
rotates `operational`, replacing `#key-0`, and `messaging`, replacing `#key-1`.

## Security & Privacy

### Data carried

A posture and an optional parameter set in; the preview and the public records of the keys
it mints, carries or retires out. No key material.

### Correlation

The posture is public: it is declared in the identity's document so that every party reads
the same value. It says which algorithms the identity uses and nothing about its deployment.
No sealed-transfer key is published by any posture, so the document does not reveal whether
the identity receives sealed transfers.

### Retention

The custodian records and the audit row are kept for the identity's life.

### Consent/purpose

The purpose is to set what cryptography the identity uses and requires. The consent surface
renders the preview, including any raise of the assurance level, the update-key movement
under did:webvh, and the warnings: a move to `pq` cuts classical parties off, a lower
posture retires keys for good, and cached copies of the document go on being used until
they are resolved again. For a raise it says that the keys the identity had stay in use, that
rotating `operational` and `messaging` is the next step, and, where a service holds the keys, that
nothing is published until the service has the new ones.

## Changes from 1.1

- `outcome` gains **`waitingForHolder`**, appended, and the response gains the optional `change`:
  the answer where a holder of record holds the identity's keys. The new ones are delivered and
  proved before anything is published
  ([Keys held outside the VTA](#keys-held-outside-the-vta)). 1.1 had no way to say this, so a 1.1
  request for such an identity is refused with `vta/dids:heldElsewhere`.
- The response gains the optional `carried`, and the preview may warn `carriedKeysInUse` and
  `holderReadinessUnknown`: a raise
  keeps the keys the identity had, and they are in use until their roles are rotated.
- `vta/dids:partyToChange` is declared: the holder of the keys does not start their change.
- The shared definitions are pinned at
  [`vta/dids/_shared/0.7`](../../../_shared/0.7/CONVENTIONS.md#22-algorithms-by-role), whose
  `KeyType` also names `mlkem1024p384`, which no posture mints. A raise carries one like any other
  key-agreement key, and a VTA refuses a 1.1 request for an identity that holds one
  (conventions §14 item 9).
- `targetFrameworkVersion` is 0.8.0, and the version declares `delivery: synchronous` and its
  retry class. `retryClass` is `duplicating`: a request can mint a key, and a repeat that is not
  bound to a consumed preview could mint a second.

Nothing changes for an identity whose keys only the VTA holds. The preview and the change in the answer can hold values that
a client of 1.1 does not know, so this version does not declare `extends`. `1.1` remains published.
