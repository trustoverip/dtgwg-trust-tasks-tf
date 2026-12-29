---
slug: vta/dids/create
version: "1.6"
extends: "1.5"
title: "VTA DIDs — Create"
summary: "An administrator has a VTA create a key-role identity at key assurance level 2 or 3, under any eligible DID method, from a key-role DID template: every key minted fresh for its role and level, and at level 3 an external recovery key and a witness."
status: draft
targetFrameworkVersion: "0.8.0"
category: did-management
keywords:
  - vta
  - did
  - key roles
  - create
  - did template
  - pre-rotation
  - recovery key
  - key assurance level
parties:
  - role: Administrator
    requirement: REQUIRED
    member: issuer
  - role: VTA
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: REQUIRED
  rationale: "Creating a node's durable identity mints the keys that will sign its credentials and govern its identifier. The VTA must attribute the creation to an administrator independently of the transport, and an approval is bound to the request it ratifies."
issuedAtRequirement:
  requirement: REQUIRED
  rationale: "A replayed creation would mint a second identity and a second set of keys. Only a window in which the document is too old to execute prevents that."
sideEffects:
  level: destructive
  rationale: "Publishes the first version of a public, append-only identifier history and generates non-exportable keys that no backup can restore. Neither can be withdrawn, only superseded or deactivated."
consequences:
  - "A new identity is published and cannot be unpublished, only deactivated."
  - "At level 2, its attestation and update keys are held only by this VTA and are in its backups: a restore brings them back, and a stolen backup is a copy of them."
  - "At level 3, its attestation and update keys are generated inside the VTA and can never leave it or be restored from a backup, and the recovery key you supply becomes the only way to recover the identity if this VTA is lost."
  - "Its level can later be raised, never lowered."
subjectPath: /contextId
delivery: synchronous
retryClass: duplicating
exposure:
  discloses: metadata
  actsAsSubject: false
  ingests: metadata
  rationale: "Returns the preview, the new identity's public key records and its first published version. The request carries a template name, variables, the level and at level 3 the recovery key's public half; no private key material in either direction."
retention:
  class: durable
  rationale: "The creation record, the keys' custodian records and the audit row are the start of the identity's key history."
errorCodes:
  - code: "vta/dids:notFound"
    meaning: "The context does not exist or the caller cannot reach it."
    retryable: false
  - code: "vta/dids:previewStale"
    meaning: "The `previewId` is unknown, expired, applied, or for a different request."
    retryable: false
  - code: "vta/dids:unsupportedKeyType"
    meaning: "The template's layout names an algorithm that cannot serve its role, is not accepted, or that this VTA cannot mint for the role's custody."
    retryable: false
  - code: "vta/dids:methodNotEligible"
    meaning: "The method has no profile, or its profile is ineligible for key roles; `details.missing` lists the criteria it fails."
    retryable: false
  - code: "vta/dids:methodParameterUnsupported"
    meaning: "A `methodParameters` member is not defined by the method profile's `CreateParameters`."
    retryable: false
  - code: "vta/dids:recoveryCommitmentRequired"
    meaning: "At level 3, the recovery key is missing, is in this VTA's protection boundary, or its proof of possession does not verify."
    retryable: false
  - code: "vta/dids:notApplicableToRole"
    meaning: "The template's layout includes a role that is not created (`authenticator`) or omits one that is required."
    retryable: false
  - code: "vta/dids:assuranceLevelMismatch"
    meaning: "A recovery commitment was given for a level-2 identity."
    retryable: false
  - code: "vta/dids/create:assuranceLevelBelowTemplate"
    meaning: "`assuranceLevel` is below the floor the template sets in `defaults.keyAssurance.minimum` (CONVENTIONS.md §4 item 7)."
    retryable: false
  - code: "vta/dids:postureUnsupported"
    meaning: "The method cannot publish a key the requested posture's suite needs, or the VTA cannot mint one; `details.missing` names what is missing."
    retryable: false
  - code: "vta/dids:ownIdentityClassical"
    meaning: "`posture` is `pq` while the VTA's own identity is `classical`, so the VTA could not reach the new identity (CONVENTIONS.md §21.5)."
    retryable: false
  - code: "vta/dids:witnessRequired"
    meaning: "A level-3 identity under a method with witnesses, `methodParameters` names no witness enforcing CONVENTIONS.md §5.4, and the method profile's next-key threshold does not stand in for one."
    retryable: false
  - code: "vta/dids/create:templateNotFound"
    meaning: "No template of that name is visible in the requested scope."
    retryable: false
  - code: "vta/dids/create:templateNotKeyRole"
    meaning: "The template is not a key-role template: not `schemaVersion` 3, or its `document` carries key members, or a member the method profile renders nothing for (method profile `webs` §4)."
    retryable: false
  - code: "vta/dids:pqRequired"
    meaning: "The VTA's own identity is `pq`, and the request's proof carries no verifying ML-DSA proof, or the request came over a channel without post-quantum protection (CONVENTIONS.md §21.5)."
    retryable: false
related:
  - vta/dids/upgrade
  - vta/dids/keys/list
  - vta/dids/update
  - vta/dids/keys/rotate
  - vta/did-templates/create
  - auth/step-up/approve-request
  - auth/step-up/approve-response
  - trust-task-next-step
---

## Abstract

**VTA DIDs — Create** is how a key-role identity comes into existence at key assurance
level 2 or 3 ([conventions §3.4](../../_shared/0.5/CONVENTIONS.md#34-key-assurance-levels)).
The other way in is [`upgrade`](../../upgrade/1.7/spec.md), which raises an existing
identity in place; the rest of the family refuses an identity at level 1
([§3.1](../../_shared/0.5/CONVENTIONS.md#31-only-key-role-identities)).

The caller chooses the level. **Level 2** separates the roles and keeps the `attestation`
and `update` keys in the VTA, which may derive them and back them up, so a restore brings
the identity back; it protects against compromise of the node's service process. **Level 3**
also generates those keys and keeps them out of every backup, commits a recovery key held by
a custodian outside the VTA, and requires a witness; it protects against theft of a backup,
and against compromise or loss of the VTA itself.

The caller names a DID method, a **key-role DID template** and the template's variables. The
template's `keyRoles` layout says which keys the identity has in which role; its `document`
supplies the non-key members — services, `alsoKnownAs`. The VTA mints every key fresh by its
role's custody rules at the chosen level — at level 3, `attestation` and `update` keys
generated inside its protection boundary; at level 2, derived or generated at its choice;
`operational` and `messaging` keys derived under the context — renders every key member of
the document from the layout, renders `keyAssurance`, and commits a routine update
successor, beside which, at level 3, it commits the **recovery key** the caller supplies
from a custodian outside the VTA
([§5.3](../../_shared/0.5/CONVENTIONS.md#53-the-change-authority-a-routine-key-and-a-recovery-key),
[§5.6](../../_shared/0.5/CONVENTIONS.md#56-recovery-custodians)).

What the template cannot do is the point of the design. It cannot name a relationship, so it
cannot put an operational key in `assertionMethod`; it cannot supply a key, so no key with
unknown custody enters the identity; and at level 3 it cannot omit the recovery commitment.

The method-specific part — where the identity is hosted, its witnesses, its presented form —
is `methodParameters`, validated against the [method profile](../../_shared/0.5/method-profiles/README.md).

## Status of this Document

This is a **draft** *Trust Task specification* per [SPEC.md §5.3](/SPEC.md#53-maturity-levels); the schema **MAY** change without notice.

## Conformance

[[RFC2119]](https://www.rfc-editor.org/rfc/rfc2119) and [[RFC8174]](https://www.rfc-editor.org/rfc/rfc8174) key-word conventions apply. The [key-role conventions](../../_shared/0.5/CONVENTIONS.md) and the governing [method profile](../../_shared/0.5/method-profiles/README.md) are part of this specification.

A conforming **consumer** (the VTA) **MUST**:

1. Refuse a method with no eligible profile (`vta/dids:methodNotEligible`), and validate
   `methodParameters` against the profile's `CreateParameters`.
2. Resolve `template` in `templateContext`'s scope (else the global scope) and refuse it
   unless it is a key-role template ([conventions §4](../../_shared/0.5/CONVENTIONS.md#4-creation)
   items 1–2). Refuse `assuranceLevel` below the template's `defaults.keyAssurance.minimum`
   (conventions §4 item 7, `vta/dids/create:assuranceLevelBelowTemplate`). Render its
   `document` with the VTA's template renderer, which checks the variables, and with nothing
   that names a key.
3. Mint one key per algorithm per role in the layout, by the role's origin
   ([§5.1](../../_shared/0.5/CONVENTIONS.md#51-generated-and-derived-roles-and-why)),
   **when the preview is computed**, held `pending`. Refuse an algorithm it cannot mint for
   the role's custody — for example an X25519 or ML-DSA key it cannot generate as an
   internal key — with `vta/dids:unsupportedKeyType`, and never substitute one.
4. Render `verificationMethod`, the relationships, `keyRoles` and `keyAssurance` from the
   minted keys, §2 and §3.4.2, with fragments derived from the keys, and commit the routine
   update successor — and at level 3 the recovery key — as the method profile says.
5. At level 3, require `recoveryCommitment`, verify its `proofOfPossession` over the
   `previewId` on the apply request, refuse a recovery key it generated or can derive
   (`vta/dids:recoveryCommitmentRequired`), record `custodian` in custody and nowhere else,
   and refuse a method with witnesses when `methodParameters` names none and the method
   profile's next-key threshold does not stand in for one
   ([§5.4](../../_shared/0.5/CONVENTIONS.md#54-witnesses-and-the-recovery-commitment);
   `vta/dids:witnessRequired`). At level 2, refuse `recoveryCommitment`
   (`vta/dids:assuranceLevelMismatch`), and warn `roleKeysInBackups` and, where no witness
   is named, `noWitnesses`.
6. Follow the preview, step-up and approval rules of
   [conventions §6](../../_shared/0.5/CONVENTIONS.md#6-approval), and create every custodian
   record in the same atomic step as the first version.
7. Audit `did.create`, including refusals.
8. Apply `posture`, or its configured default for new identities
   ([conventions §21](../../_shared/0.5/CONVENTIONS.md#21-cryptographic-posture)): for
   `hybrid` or `pq`, mint the posture suite's post-quantum keys beside the layout's (§21.2) —
   a `messaging` key only for a channel the rendered document has (§21.3) — in the same
   preview, render each DIDComm service's `accept` list as §21.4 says, turn pre-rotation on,
   and declare `cryptoPosture` in the first version. Refuse a posture the method or the VTA
   cannot hold (`vta/dids:postureUnsupported`), and `pq` while its own identity is
   `classical` (`vta/dids:ownIdentityClassical`); warn `draftSuite` for a key whose suite only
   an unpublished W3C draft defines, and `provisionalCodePoints` for a TSP key. Never declare
   a posture the version does not hold every key of (§21.1 item 2).

A conforming consumer **MUST NOT** accept a key, a key identifier, a document carrying keys,
or an existing history in any member or in `ext`. Importing an identity minted elsewhere is
not creation; it is [`recover`](../../recover/1.3/spec.md), or a method-specific task for a
level-1 identity.

### A step-up hold is a next step

This version answers a step-up hold as [SPEC §8.6](/SPEC.md#86-reserved-response-type-slugs)
requires: with a *next step*, never an *error response*. It replaces the second paragraph of
[conventions §6.2](../../_shared/0.5/CONVENTIONS.md#62-step-up-is-bound-to-the-preview), which refused the request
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

The caller's context `admin` (or `super-admin`) authority over `contextId`, under the
VTA's access-control list ([conventions §7](../../_shared/0.5/CONVENTIONS.md#7-authorization)).
The request's proof establishes who the caller is; the ACL entry is the authority. A context
the caller cannot reach is answered `vta/dids:notFound`. The VTA's policy decides whether a
step-up or quorum is required; the VTI specification sets a bound step-up as the floor at
level 3, and recommends one at level 2 (VTI-KEY-180).

### A service that holds `context-did-create`

A VTA **MAY** also let a service create an identity for a context in its reach that has no
primary DID, where the service's ACL entry holds the additive capability
`context-did-create` ([VTI-CTX-043](https://trustoverip.github.io/dtgwg-vti-spec/)). This is
an exception to [conventions §7](../../_shared/0.5/CONVENTIONS.md#7-authorization), which
grants this task to no service acting under its own authority. Under that grant:

1. The VTA **MUST** make the new DID the context's primary DID, unless the context was given
   another one before the creation finished. It then **MUST NOT** replace that one: the new
   identity exists, and is not the context's primary DID.
2. The answer to an applied creation **MUST** say which happened, in `primary`: `true` where
   the new DID became the context's primary DID, `false` where the context was given another
   one first. `outcome` is `applied` either way, because the identity exists. No other answer
   carries `primary`: not a preview or a wait for approval, and not a creation by an
   administrator.
3. At level 2 the grant is the approval, and no step-up is needed. At level 3 the step-up
   remains required.

## Payload

`payload.contextId`, `payload.method`, `payload.template` and `payload.assuranceLevel` are
REQUIRED; `payload.recoveryCommitment` is REQUIRED at level 3 and refused at level 2.
`posture`, `templateContext`, `templateVars`, `methodParameters`, `label`, `dryRun`,
`previewId` and `reason` are OPTIONAL. There is no `expectedVersionId`: nothing exists yet to have moved.

In the response, `primary` is present exactly when a service created the identity under
`context-did-create` and `outcome` is `applied`
([A service that holds `context-did-create`](#a-service-that-holds-context-did-create)).

## Request

### Preview the creation of a VTC's identity at level 3, with a threshold custodian

```json
{
  "id": "urn:uuid:5a0c6c1e-0000-4000-8000-000000000001",
  "type": "https://trusttasks.org/spec/vta/dids/create/1.6",
  "issuer": "did:key:z6MkContextAdmin",
  "recipient": "did:webvh:QmVtaScid:vta.example",
  "issuedAt": "2026-11-02T09:00:00Z",
  "payload": {
    "contextId": "vtc-example",
    "method": "webvh",
    "template": "vtc-host-key-roles",
    "templateVars": { "VTC_URL": "https://vtc.example" },
    "assuranceLevel": 3,
    "methodParameters": { "serverId": "webvh-host-1", "ttlSeconds": 3600, "witnesses": { "threshold": 1, "witnesses": ["did:key:z6MkWitnessOne"] } },
    "recoveryCommitment": {
      "threshold": 2,
      "label": "Recovery group: three member VTAs",
      "members": [
        { "keyType": "ed25519", "publicKeyMultibase": "z6MkMemberA", "custodian": { "kind": "vta", "did": "did:webvh:QmA:vta-a.example" } },
        { "keyType": "ed25519", "publicKeyMultibase": "z6MkMemberB", "custodian": { "kind": "vta", "did": "did:webvh:QmB:vta-b.example" } },
        { "keyType": "ed25519", "publicKeyMultibase": "z6MkMemberC", "custodian": { "kind": "vta", "did": "did:webvh:QmC:vta-c.example" } }
      ]
    },
    "dryRun": true
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-11-02T09:00:00Z",
    "verificationMethod": "did:key:z6MkContextAdmin#z6MkContextAdmin",
    "proofPurpose": "authentication",
    "proofValue": "z4Fy..."
  }
}
```

The apply request repeats the payload without `dryRun`, with the `previewId` the preview
returned and `recoveryCommitment.proofOfPossession` added. For a threshold custodian, every
member adds its own `proofOfPossession` over the same `previewId`, after checking what it
signs for ([conventions §5.7](../../_shared/0.5/CONVENTIONS.md#57-threshold-custodians)).

### Preview the creation of a VTC's identity at level 2

```json
{
  "id": "urn:uuid:5a0c6c1e-0000-4000-8000-000000000003",
  "type": "https://trusttasks.org/spec/vta/dids/create/1.6",
  "issuer": "did:key:z6MkContextAdmin",
  "recipient": "did:webvh:QmVtaScid:vta.example",
  "issuedAt": "2026-11-02T09:00:00Z",
  "payload": {
    "contextId": "vtc-small",
    "method": "webvh",
    "template": "vtc-host-key-roles",
    "templateVars": { "VTC_URL": "https://small.example" },
    "assuranceLevel": 2,
    "posture": "hybrid",
    "methodParameters": { "serverId": "webvh-host-1" },
    "dryRun": true
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-11-02T09:00:00Z",
    "verificationMethod": "did:key:z6MkContextAdmin#z6MkContextAdmin",
    "proofPurpose": "authentication",
    "proofValue": "z3Hk..."
  }
}
```

No recovery commitment and no witness; the preview warns `roleKeysInBackups` and
`noWitnesses`. `posture: "hybrid"` adds an ML-DSA-65 `operational` key and, for the
template's DIDComm service, an ML-KEM-1024 `messaging` key beside the layout's keys, puts
`didcomm/v2;env=pq-hybrid` in that service's `accept` list, and declares
`"cryptoPosture": "hybrid"`.

## Response

### The preview

```json
{
  "id": "urn:uuid:5a0c6c1e-0000-4000-8000-000000000002",
  "type": "https://trusttasks.org/spec/vta/dids/create/1.6#response",
  "issuer": "did:webvh:QmVtaScid:vta.example",
  "recipient": "did:key:z6MkContextAdmin",
  "issuedAt": "2026-11-02T09:00:01Z",
  "threadId": "urn:uuid:5a0c6c1e-0000-4000-8000-000000000001",
  "payload": {
    "did": "did:webvh:QmNewScid:vtc.example",
    "contextId": "vtc-example",
    "method": "webvh",
    "outcome": "preview",
    "assuranceLevel": 3,
    "preview": {
      "previewId": "pv_7c1d2e3f40516273a8b9",
      "method": "webvh",
      "expiresAt": "2026-11-02T10:00:00Z",
      "updateKeyRotates": false,
      "assuranceLevel": 3,
      "changes": [
        { "op": "addKey", "role": "attestation", "verificationMethod": "did:webvh:QmNewScid:vtc.example#z6MkAttest", "keyType": "ed25519", "publicKeyMultibase": "z6MkAttest", "relationships": ["assertionMethod"] },
        { "op": "addKey", "role": "operational", "verificationMethod": "did:webvh:QmNewScid:vtc.example#z6MkOper", "keyType": "ed25519", "publicKeyMultibase": "z6MkOper", "relationships": ["authentication"] },
        { "op": "addKey", "role": "messaging", "verificationMethod": "did:webvh:QmNewScid:vtc.example#z6LSMsg", "keyType": "x25519", "publicKeyMultibase": "z6LSMsg", "relationships": ["keyAgreement"] },
        { "op": "commitUpdateKey", "role": "update", "commitment": "QmRoutineNextHash" },
        { "op": "replaceRecoveryCommitment", "role": "update", "commitment": "QmRecoveryHash" },
        { "op": "declareAssuranceLevel", "role": "update", "assuranceLevel": 3 }
      ],
      "document": {
        "id": "did:webvh:QmNewScid:vtc.example",
        "assertionMethod": ["did:webvh:QmNewScid:vtc.example#z6MkAttest"],
        "authentication": ["did:webvh:QmNewScid:vtc.example#z6MkOper"],
        "keyAgreement": ["did:webvh:QmNewScid:vtc.example#z6LSMsg"],
        "keyRoles": {
          "attestation": ["did:webvh:QmNewScid:vtc.example#z6MkAttest"],
          "operational": ["did:webvh:QmNewScid:vtc.example#z6MkOper"],
          "messaging": ["did:webvh:QmNewScid:vtc.example#z6LSMsg"]
        },
        "keyAssurance": { "level": 3, "recoveryCommitment": "QmRecoveryHash" }
      },
      "warnings": ["singleKeyRole"]
    }
  }
}
```

(`document` abbreviated.) Failures use `trust-task-error`.

### A service's creation, applied

A service that holds `context-did-create` created an identity for its context. The new DID is
the context's primary DID.

```json
{
  "id": "urn:uuid:5a0c6c1e-0000-4000-8000-000000000005",
  "type": "https://trusttasks.org/spec/vta/dids/create/1.6#response",
  "issuer": "did:webvh:QmVtaScid:vta.example",
  "recipient": "did:key:z6MkGatewayService",
  "issuedAt": "2026-11-02T09:10:01Z",
  "threadId": "urn:uuid:5a0c6c1e-0000-4000-8000-000000000004",
  "payload": {
    "did": "did:webvh:QmTenantScid:tenant-7.example",
    "contextId": "gateway/tenant-7",
    "method": "webvh",
    "outcome": "applied",
    "primary": true,
    "assuranceLevel": 2,
    "newVersionId": "1-QmFirstEntry"
  }
}
```

Had the context been given another primary DID while this creation ran, the answer would be the
same with `"primary": false`: the identity exists, and the context keeps the other one.

## Security & Privacy

### Data carried

The request carries a template name, its variables, method parameters, the level, and at
level 3 the recovery key's public half with a possession proof and the operator's
declaration of its custodian; the response, the preview and public key records. The
custodian declaration is custody data: the VTA never publishes it. No
private key material in either direction, or in `ext`. Template variables are rendered into a
public document: a producer **MUST NOT** put anything in them it would not publish.

### Correlation

The identity is public by design (VTI-KEY-007). Fragments are derived from keys, and nothing
in the document reveals the node's layout, custody or operators (VTI-KEY-150). The document
declares the level, which a verifier needs, and at level 3 names which commitment is the
recovery commitment, which a witness needs; neither says who holds what. The recovery key is
committed by hash where the method allows, so its public half is not published until used;
its custodian's label and kind are custody data only.

### Retention

The VTA keeps the creation record, custodian records and audit row for the identity's life.

### Consent/purpose

The purpose is to establish an identity whose keys are separated by role from its first
version. The consent surface renders the VTA's preview — every key, the document, the
warnings — and states in words what the level means: at level 2, that the attestation and
update keys are in this VTA's backups and nowhere else; at level 3, that they can never
leave this VTA and that the recovery key is the only way back if it is lost.

## Changes from 1.5

- **`primary`** (optional boolean) is added to the response. 1.5 let a service with
  `context-did-create` create an identity for a context without a primary DID, and had no
  member that said whether the new DID became that primary DID
  ([A service that holds `context-did-create`](#a-service-that-holds-context-did-create)).
- `delivery` and `retryClass` are declared, and `targetFrameworkVersion` is 0.8.0 (was 0.6.0).
- `extends: "1.5"`: the member is optional, so a consumer implementing 1.5 accepts 1.6
  documents. `1.5` remains published.

## Changes from 1.4 to 1.5

- **`posture`.** A new identity starts in a cryptographic posture — `classical`, `hybrid` or `pq` — and the VTA mints the posture suite's post-quantum keys, renders the DIDComm `accept` lists, turns pre-rotation on and declares `cryptoPosture` in the first version ([conventions §21](../../_shared/0.5/CONVENTIONS.md#21-cryptographic-posture); Conformance item 8). Absent, the VTA's configured default applies. Three family codes the task can now reach are declared: `vta/dids:postureUnsupported`, `vta/dids:ownIdentityClassical` and `vta/dids:pqRequired`.
- The shared definitions are pinned at [`vta/dids/_shared/0.5`](../../_shared/0.5/CONVENTIONS.md), which takes `KeyType` from `keys/_shared/0.5` — appending `mlkem768x25519`, the hybrid key the Trust Spanning Protocol encrypts to, which §2.2 admits for the `messaging` role and only a posture adds — and defines `CryptoPosture`, the posture changes and warnings a preview may carry, and the preview's `cryptoPosture`.
- `extends: "1.4"`: the new member is optional and the codes are added, so a consumer implementing 1.4 accepts 1.5 documents, and a 1.4 document is a `classical`-or-default request here. `1.4` remains published.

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
- The payload schema is 1.1's unchanged. The version does not declare `extends: "1.1"`,
  because it drops a declared error code, which the declared-extension rule does not admit.
- `1.1` remains published, and a client **MAY** accept both forms of the hold while the VTAs
  it talks to move to 1.2.
