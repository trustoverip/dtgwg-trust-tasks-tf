---
slug: vta/dids/keys/retire
version: "1.7"
extends: "1.6"
title: "VTA DIDs — Keys Retire"
summary: "An administrator retires a key of a key-role identity on schedule under any eligible DID method — completing a rotation by retiring the predecessor or aborting it by retiring the successor; a retired attestation or messaging key is destroyed."
status: draft
targetFrameworkVersion: "0.8.0"
category: key-management
keywords:
  - vta
  - did
  - key roles
  - retire
  - rotation
parties:
  - role: Administrator
    requirement: REQUIRED
    member: issuer
  - role: VTA
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: REQUIRED
  rationale: "Retiring a key removes it from an identity and, for the attestation and messaging roles, destroys it. The VTA must attribute that independently of the transport."
issuedAtRequirement:
  requirement: REQUIRED
  rationale: "A replayed retirement could remove a successor that a later rotation published. Only a window in which the document is too old to execute prevents that."
sideEffects:
  level: destructive
  rationale: "Removes a key from a public identity in an append-only history and destroys a retired attestation or messaging key, which can never sign or decrypt again."
consequences:
  - "The key is removed from the identity and never used again."
  - "A retired attestation or messaging key is destroyed; what an attestation key signed stays valid."
  - "Under did:webvh, the change also moves the identity's update key to its committed successor."
subjectPath: /did
delivery: synchronous
retryClass: harmless
exposure:
  discloses: metadata
  actsAsSubject: false
  ingests: none
  rationale: "Returns the preview and the affected key records. No key material."
retention:
  class: durable
  rationale: "The retirement is part of the identity's key history, and bounds what a destroyed attestation key can have signed (VTI-KEY-132)."
errorCodes:
  - code: "vta/dids:unsupportedKeyType"
    meaning: "The key type cannot serve the role, is not in the VTA's accepted set, cannot be minted for the role's custody, or is one this version of the task cannot carry (`mlkem1024p384`, CONVENTIONS.md §14 item 9)."
    retryable: false
  - code: "vta/dids:notFound"
    meaning: "No such identity is held by this VTA, or the caller cannot reach its context."
    retryable: false
  - code: "vta/dids:keyNotFound"
    meaning: "The key is not a published key of the identity, not in the stated role, or not in the named rotation."
    retryable: false
  - code: "vta/dids:versionConflict"
    meaning: "The identity's latest version no longer matches `expectedVersionId`."
    retryable: false
  - code: "vta/dids:previewStale"
    meaning: "The `previewId` is unknown, expired, applied, based on a superseded version, or for a different request."
    retryable: false
  - code: "vta/dids:wouldEmptyRole"
    meaning: "Retiring the key would leave its role with no active key."
    retryable: false
  - code: "vta/dids:notKeyRoleIdentity"
    meaning: "The identity was not created with key roles. Create a new identity with key roles instead."
    retryable: false
  - code: "vta/dids:notApplicableToRole"
    meaning: "`update` keys move by rotation and `authenticator` keys by the passkey ceremony; neither is retired here."
    retryable: false
  - code: "vta/dids/keys/retire:notYetActive"
    meaning: "Retiring the predecessor now would end a planned overlap before the cache horizon has passed and the successor has switched in."
    retryable: true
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
  - code: "vta/dids:holderNotConfirmed"
    meaning: "The key is the predecessor of a change that is waiting for its holder of record, which has not acknowledged the switch to the successor (§22.3). Retry once it has."
    retryable: true
  - code: "vta/dids:rotationInProgress"
    meaning: "The key is the successor of an open change to keys a holder of record holds. Before the change is published it is ended with `vta/dids/changes/abort`; after that it is not undone (§22.8)."
    retryable: false
  - code: "vta/dids:capabilityStranded"
    meaning: "Retiring the key would leave a service of the document without a key that can serve what it advertises, and this request cannot change the service (CONVENTIONS.md §22.6). Add a key that serves it, or change the service, first."
    retryable: false
related:
  - vta/dids/keys/rotate
  - vta/dids/keys/list
  - vta/dids/keys/revoke
  - auth/step-up/approve-request
  - auth/step-up/approve-response
  - trust-task-next-step
---

## Abstract

**VTA DIDs — Keys Retire** removes a sound key from its role on schedule. It completes a
rotation when it retires the predecessor — no earlier than the cache horizon of the change
that published the successor, and after the successor has switched in
([conventions §10.2](../../../_shared/0.7/CONVENTIONS.md#102-phases-of-a-planned-rotation)) —
and aborts one when it retires the successor, which never has to wait because nobody has been
asked to rely on that key alone. It also removes a key `keys/add` added.

A retired key leaves its relationship, `keyRoles` and `verificationMethod`. A retired
`attestation` or `messaging` key is **destroyed** when the change is published (VTI-KEY-125):
for an attestation key that is what lets the retirement bound the issuance time of
everything it signed (VTI-KEY-132). A `messaging` key a holder of record holds is destroyed
when its hold ends instead: the cache horizon of the change that removed it, plus the time a
message can still wait at a mediator. Until then it is
`retiring`, and goes to the holder alone, for decryption only
([conventions §8](../../../_shared/0.7/CONVENTIONS.md#8-key-states)). A key believed compromised is never retired; it is revoked
with [`keys/revoke`](../../revoke/1.6/spec.md), which records the compromise time — a retirement
records none, and a verifier will go on accepting what the key signed.

## Status of this Document

This is a **draft** *Trust Task specification* per [SPEC.md §5.3](/SPEC.md#53-maturity-levels); the schema **MAY** change without notice.

## Conformance

[[RFC2119]](https://www.rfc-editor.org/rfc/rfc2119) and [[RFC8174]](https://www.rfc-editor.org/rfc/rfc8174) key-word conventions apply. The [key-role conventions](../../../_shared/0.7/CONVENTIONS.md) are part of this specification.

A conforming **consumer** (the VTA) **MUST**:

1. Refuse `update` and `authenticator` keys, and a key not in the stated `role` or
   `rotationId`.
2. Refuse to retire a predecessor before the overlap rules allow (`notYetActive`), and refuse
   to leave a role empty (`wouldEmptyRole`).
3. Remove the key from its relationship, `keyRoles` and `verificationMethod`; it **MUST NOT**
   set `revoked` on it ([conventions §9.1](../../../_shared/0.7/CONVENTIONS.md#91-how-a-revocation-is-recorded)).
4. Destroy a retired `attestation` or `messaging` key's private half when the change is
   published, keep its record with `destroyed: true`, and audit `did.keys.retire` and
   `did.keys.destroy`. For a `messaging` key a holder of record holds, record its
   `holdUntil` when the change is published, report it `retiring`, and destroy it, and audit
   `did.keys.destroy`, when that instant passes. Until then, release it only to the holder,
   for decryption only ([conventions §8](../../../_shared/0.7/CONVENTIONS.md#8-key-states)).
5. Follow [conventions §6](../../../_shared/0.7/CONVENTIONS.md#6-approval).
6. Retire an `mlkem768` or `mlkem1024` `messaging` key as any other messaging key: remove its
   `Multikey` method from `keyAgreement`, `keyRoles` and `verificationMethod`, and destroy
   it (item 4). Where that leaves the identity with no ML-KEM key under `keyAgreement`, remove
   from the same version of the document any advertisement of a post-quantum key agreement,
   such as a post-quantum profile in a messaging service's `accept` list
   ([conventions §14](../../../_shared/0.7/CONVENTIONS.md#14-algorithm-agility-and-post-quantum-keys) item 8).
   Retire a `mlkem1024p384` `messaging` key the same way, removing its `JsonWebKey` method; it is not
   an ML-KEM key for item 8's purpose, so its retirement removes no advertisement.
7. Refuse with `vta/dids:capabilityStranded`, before anything is changed, to retire the last key
   that serves a capability a service of the document advertises, where item 6 does not remove the
   advertisement: a transport service whose key-agreement algorithm no remaining key provides, say
   ([conventions §22.6](../../../_shared/0.7/CONVENTIONS.md#226-advertisements-stay-true)).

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


### Keys held outside the VTA

A VTA serving this version **MUST** apply [conventions §22](../../../_shared/0.7/CONVENTIONS.md#22-keys-held-outside-the-vta) to every change it makes: it **MUST** refuse with `vta/dids:notOwner` a change to an identity whose key owner it is not (§22.1), and, until it implements §22.3 for this task, **MUST** refuse with `vta/dids:heldElsewhere` a retirement of a key a holder of record holds (§22.2), including the end of a rotation, unless the holder has proved it holds the successor and acknowledged the switch (§22.3) unless the request carries `acknowledgeHolderBreak: true`, and **MUST** refuse with `vta/dids:wouldStrandTransport`, whatever the request carries, one that would strand the VTA's own transport (§22.4).

A VTA that implements §22.3 for `keys/rotate` **MUST** refuse, while such a change is open, to retire its predecessor before the holder has acknowledged the switch (`vta/dids:holderNotConfirmed`), and to retire its successor at all (`vta/dids:rotationInProgress`): once the successor is published, the holder may already be using it alone ([conventions §22.8](../../../_shared/0.7/CONVENTIONS.md#228-seeing-advancing-and-ending-a-change)). `acknowledgeHolderBreak` overrides neither.

## Authorization

As [`keys/rotate`](../../rotate/1.7/spec.md): context `admin` for `operational` and
`messaging`, `super-admin` for `attestation`.

## Request

```json
{
  "id": "urn:uuid:0f1e2d3c-0000-4000-8000-000000000001",
  "type": "https://trusttasks.org/spec/vta/dids/keys/retire/1.7",
  "issuer": "did:key:z6MkSuperAdmin",
  "recipient": "did:webvh:QmVtaScid:vta.example",
  "issuedAt": "2026-11-14T09:05:00Z",
  "payload": {
    "did": "did:webvh:QmVtcScid:vtc.example",
    "verificationMethod": "did:webvh:QmVtcScid:vtc.example#z6MkAttest",
    "role": "attestation",
    "rotationId": "rot-0007",
    "expectedVersionId": "6-QmEntrySix",
    "previewId": "pv_aa00bb11cc22dd33ee44"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-11-14T09:05:00Z",
    "verificationMethod": "did:key:z6MkSuperAdmin#z6MkSuperAdmin",
    "proofPurpose": "authentication",
    "proofValue": "z2Lm..."
  }
}
```

## Response

```json
{
  "id": "urn:uuid:0f1e2d3c-0000-4000-8000-000000000002",
  "type": "https://trusttasks.org/spec/vta/dids/keys/retire/1.7#response",
  "issuer": "did:webvh:QmVtaScid:vta.example",
  "recipient": "did:key:z6MkSuperAdmin",
  "issuedAt": "2026-11-14T09:05:02Z",
  "threadId": "urn:uuid:0f1e2d3c-0000-4000-8000-000000000001",
  "payload": {
    "did": "did:webvh:QmVtcScid:vtc.example",
    "outcome": "applied",
    "newVersionId": "7-QmEntrySeven",
    "keys": [
      { "verificationMethod": "did:webvh:QmVtcScid:vtc.example#z6MkAttest", "role": "attestation", "relationships": [], "keyType": "ed25519", "publicKeyMultibase": "z6MkAttest", "state": "retired", "removedInVersionId": "7-QmEntrySeven" }
    ],
    "publication": { "selfPublish": false }
  }
}
```

Failures use `trust-task-error`.

## Security & Privacy

### Data carried

A key identifier in; key records out. No key material.

### Correlation

The retiring change publishes when a key left the identity, which the history reveals anyway.

### Retention

The key's record survives its destruction, so its past signatures stay attributable.

### Consent/purpose

The purpose is to end a key's service on schedule. The consent surface states that a retired
attestation key is destroyed and that what it signed stays valid.

## Changes from 1.6

- **`vta/dids:capabilityStranded`** is declared (Conformance item 7). The conventions already
  required this refusal ([§22.6](../../../_shared/0.7/CONVENTIONS.md#226-advertisements-stay-true)), but
  1.6 did not declare its code.

Nothing else changes: the payload schema is that of 1.6, so this version declares `extends: "1.6"`.
`1.6` remains published.

## Changes from 1.5 to 1.6

- The shared definitions are pinned at [`vta/dids/_shared/0.7`](../../../_shared/0.7/CONVENTIONS.md#22-algorithms-by-role), which takes `KeyType` and `KeyOrigin` from [`keys/_shared/0.6`](../../../../../keys/_shared/0.6/key-record.schema.json) — appending `mlkem1024p384`, the hybrid `MLKEM1024-P384` key the JOSE algorithm `HPKE-10-KE` encrypts to, which §2.2 admits for the `messaging` role as a `keyAgreement` key only — and is otherwise 0.6.
- A `mlkem1024p384` `messaging` key is retired as any other `messaging` key (Conformance item 6): its `JsonWebKey` method leaves `keyAgreement`, `keyRoles` and `verificationMethod`, and its private half is destroyed. Retiring one removes no post-quantum advertisement from the document. A VTA refuses a 1.5 request that names one, or whose result would carry one (conventions §14 item 9).
- `targetFrameworkVersion` is 0.8.0, and the version declares `delivery: synchronous` and its retry class. `retryClass` is `harmless`: a key is retired once, and a repeat finds it gone.
- `extends: "1.5"`: a consumer implementing 1.5 accepts the new version's documents. `1.5` remains published.

## Changes from 1.4 to 1.5

- The shared conventions are pinned at [`vta/dids/_shared/0.6`](../../../_shared/0.6/CONVENTIONS.md#22-keys-held-outside-the-vta) (§22, keys held outside the VTA).
- A retirement of a held key waits for the holder (§22.3, VTI-KEY-229); `acknowledgeHolderBreak` is added for the interim refusal (§22.5), and `vta/dids:heldElsewhere`, `vta/dids:wouldStrandTransport` and `vta/dids:notOwner` are declared. A VTA's own end-of-overlap retirement is held to the same gate.
- No `extends`: a consumer implementing 1.4 would retire without the holder gate.

## Changes from 1.3 to 1.4

- The shared definitions are pinned at [`vta/dids/_shared/0.5`](../../../_shared/0.6/CONVENTIONS.md#21-cryptographic-posture), which takes `KeyType` from `keys/_shared/0.5` — appending `mlkem768x25519`, the hybrid key the Trust Spanning Protocol encrypts to, which §2.2 admits for the `messaging` role and only a posture change adds — and adds the cryptographic posture of §21: the `CryptoPosture` an identity declares, the `declareCryptoPosture`, `setServiceAccept` and `requirePreRotation` changes and the warnings a preview may carry, and the preview's `cryptoPosture`. A VTA keeps an identity's declared posture true across this task's changes (§21.1, §21.3).
- `vta/dids:pqRequired` is declared: a VTA whose own identity is `pq` refuses a request without post-quantum protection with it (§21.5). Nothing else changes.
- `extends: "1.3"`: a consumer implementing 1.3 accepts 1.4 documents. `1.3` remains published.

## Changes from 1.2 to 1.3
- `mlkem768` and `mlkem1024` (ML-KEM, US NIST FIPS 203) are accepted wherever a key type is: the shared definitions are pinned at [`vta/dids/_shared/0.4`](../../../_shared/0.4/CONVENTIONS.md#22-algorithms-by-role), which takes `KeyType` from [`keys/_shared/0.4`](../../../../../keys/_shared/0.4/key-record.schema.json). An ML-KEM `messaging` key can therefore be named and reported here, and a rotation involving one is completed or aborted with this version; 1.2 refuses one with `vta/dids:unsupportedKeyType` ([conventions §14](../../../_shared/0.4/CONVENTIONS.md#14-algorithm-agility-and-post-quantum-keys) item 6).
- Retiring the last ML-KEM key also removes any post-quantum key-agreement advertisement from the document (conformance item 6).
- `extends: "1.2"`: a consumer implementing 1.2 accepts 1.3 documents. `1.2` remains published.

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
