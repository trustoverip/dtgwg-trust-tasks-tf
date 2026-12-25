---
slug: vta/dids/keys/add
version: "1.6"
extends: "1.5"
title: "VTA DIDs — Keys Add"
summary: "An administrator adds a newly minted key to the attestation, operational or messaging role of a key-role identity — a post-quantum attestation key beside a classical one — under any eligible DID method."
status: draft
targetFrameworkVersion: "0.8.0"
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
delivery: synchronous
retryClass: duplicating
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
    meaning: "The key type cannot serve the role, is not in the VTA's accepted set, or cannot be minted for the role's custody. It is also the answer to a request of a task version that cannot carry a `mlkem1024p384` key the request names or the identity holds (CONVENTIONS.md §14 item 9)."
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
([conventions §14](../../../_shared/0.7/CONVENTIONS.md#14-algorithm-agility-and-post-quantum-keys)).

The key is minted by the role's origin — generated for `attestation`, derived for
`operational` and `messaging` — when the preview is computed, so the approval binds the exact
public key. It is published `active`: an added key replaces nothing, so no verifier relies
on its absence, and the cache horizon does not apply.

`update` keys move by rotation, and `authenticator` keys are enrolled by the passkey
ceremony; both are refused here (`vta/dids:notApplicableToRole`).

## Status of this Document

This is a **draft** *Trust Task specification* per [SPEC.md §5.3](/SPEC.md#53-maturity-levels); the schema **MAY** change without notice.

## Conformance

[[RFC2119]](https://www.rfc-editor.org/rfc/rfc2119) and [[RFC8174]](https://www.rfc-editor.org/rfc/rfc8174) key-word conventions apply. The [key-role conventions](../../../_shared/0.7/CONVENTIONS.md) are part of this specification.

A conforming **consumer** (the VTA) **MUST**:

1. Refuse an identity that is not a key-role identity, and refuse `update` or
   `authenticator`. Refuse an identity whose method has no profile eligible for key roles
   (`vta/dids:methodNotEligible`, [§3.2](../../../_shared/0.7/CONVENTIONS.md#32-eligibility)),
   carrying the criteria it fails in `details.missing`.
2. Refuse a `keyType` that does not suit the role, is not accepted, or that it cannot mint
   for the role's custody (`vta/dids:unsupportedKeyType`), and never substitute one. Refuse
   `mlkem768x25519` the same way: only a posture change adds the Trust Spanning Protocol key
   ([conventions §2.2](../../../_shared/0.7/CONVENTIONS.md#22-algorithms-by-role),
   [§21.3](../../../_shared/0.7/CONVENTIONS.md#213-keys-follow-services)). Accept `mlkem1024p384`
   for the `messaging` role only, publish it in `keyAgreement` and in no other relationship
   ([keys/_shared/0.6 §11.1](../../../../../keys/_shared/0.6/CONVENTIONS.md#111-the-method)), and refuse it for any other
   role (`vta/dids:unsupportedKeyType`), and for a role a holder of record holds
   ([conventions §22.7](../../../_shared/0.7/CONVENTIONS.md#227-a-mlkem1024p384-key-and-a-holder-of-record)).
   A 1.5 request cannot name it: refuse one that does
   ([conventions §14](../../../_shared/0.7/CONVENTIONS.md#14-algorithm-agility-and-post-quantum-keys) item 9).
3. Mint the key at preview time by the role's origin
   ([§5.1](../../../_shared/0.7/CONVENTIONS.md#51-generated-and-derived-roles-and-why)), publish
   it in exactly the role's relationship and in `keyRoles` under a fragment derived from the
   key, with its custodian record created atomically.
4. Refuse, with `vta/dids:assuranceLevelMismatch`, an addition that would render a lower
   level than the identity's
   ([§3.4](../../../_shared/0.7/CONVENTIONS.md#34-key-assurance-levels)) — at level 3, an
   `attestation` key it would derive from the seed, keep in a backup or protect at rest
   with the seed rather than independently of it (§3.4.1). It **MUST** refuse rather than
   publish a key of the lower level. A key type the level's custody cannot hold at all is
   `vta/dids:unsupportedKeyType` (item 2).
5. Follow [conventions §6](../../../_shared/0.7/CONVENTIONS.md#6-approval), and audit
   `did.keys.add`, including refusals.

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

## Authorization

Context `admin` or `super-admin` for `operational` and `messaging`; `super-admin` for
`attestation` ([conventions §7](../../../_shared/0.7/CONVENTIONS.md#7-authorization)).

## Request

```json
{
  "id": "urn:uuid:a1d2d000-0000-4000-8000-000000000001",
  "type": "https://trusttasks.org/spec/vta/dids/keys/add/1.6",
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

A `messaging` role that holds an X25519 key takes an ML-KEM-1024 key beside it the same way; the VTA publishes it in `keyAgreement` as a `Multikey` under `mlkem-1024-pub` ([conventions §2.2](../../../_shared/0.7/CONVENTIONS.md#22-algorithms-by-role)):

```json
{
  "id": "urn:uuid:a1d2d000-0000-4000-8000-000000000003",
  "type": "https://trusttasks.org/spec/vta/dids/keys/add/1.6",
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

A `messaging` role also takes an `mlkem1024p384` key, which a party that opens JOSE `HPKE-10-KE` messages encrypts to; the VTA publishes it in `keyAgreement` only, as a `JsonWebKey` ([conventions §2.2](../../../_shared/0.7/CONVENTIONS.md#22-algorithms-by-role)):

```json
{
  "id": "urn:uuid:a1d2d000-0000-4000-8000-000000000005",
  "type": "https://trusttasks.org/spec/vta/dids/keys/add/1.6",
  "issuer": "did:key:z6MkContextAdmin",
  "recipient": "did:webvh:QmVtaScid:vta.example",
  "issuedAt": "2026-12-14T09:00:00Z",
  "payload": {
    "did": "did:webvh:QmGwScid:gateway.example",
    "role": "messaging",
    "keyType": "mlkem1024p384",
    "expectedVersionId": "5-QmEntryFive",
    "dryRun": true,
    "reason": "JOSE HPKE-10-KE key agreement for the gateway"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-12-14T09:00:00Z",
    "verificationMethod": "did:key:z6MkContextAdmin#z6MkContextAdmin",
    "proofValue": "z5Ab...",
    "proofPurpose": "authentication"
  }
}
```

## Response

```json
{
  "id": "urn:uuid:a1d2d000-0000-4000-8000-000000000002",
  "type": "https://trusttasks.org/spec/vta/dids/keys/add/1.6#response",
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

The response to the `mlkem1024p384` request above previews the added key. `publicKeyMultibase` is `u` and the unpadded base64url of the 1,665-byte public key (2,221 characters; the `HPKE-10-KE` example key of draft-ietf-jose-hpke-pq-pqt-02, Appendix A.6), as `keys/_shared/0.6` §11.4 defines. The previewed `document` shows the method as it will be published, a `JsonWebKey` of type `AKP` whose `pub` is the same bytes without the prefix (§11.1), listed under `keyAgreement` only:

```json
{
  "id": "urn:uuid:a1d2d000-0000-4000-8000-000000000006",
  "type": "https://trusttasks.org/spec/vta/dids/keys/add/1.6#response",
  "issuer": "did:webvh:QmVtaScid:vta.example",
  "recipient": "did:key:z6MkContextAdmin",
  "issuedAt": "2026-12-14T09:00:01Z",
  "threadId": "urn:uuid:a1d2d000-0000-4000-8000-000000000005",
  "payload": {
    "did": "did:webvh:QmGwScid:gateway.example",
    "outcome": "preview",
    "preview": {
      "previewId": "pv_22bb33cc44dd55ee66ff",
      "method": "webvh",
      "baseVersionId": "5-QmEntryFive",
      "expiresAt": "2026-12-14T10:00:00Z",
      "updateKeyRotates": true,
      "changes": [
        { "op": "addKey", "role": "messaging", "verificationMethod": "did:webvh:QmGwScid:gateway.example#kem-1", "keyType": "mlkem1024p384", "publicKeyMultibase": "u9ALOt9bAhXcL6nyuwPy-cqzMgPbADhIWe-g3IFA6fFUeidZ_SDun5zbISBE1i5YKT9STKCBYVlCUZlAo8lnMtbc73bNy3DNkQvii6TptYNmPTXmwauN5qsUFM5ouqjFtwBhQTFkVR1i5YuOynqhC4fp5Z3lcEesDFRQxhwGJlNgxiNGWkNKkeWBVELxU4yUPHUt366Z5_8eFxGxpRALKxrfNamuU5zeokAxmLAsVKZkwfIISxQV6EgQ0JCgApfRXp1gaHWk_5hBrD6WKlwagDFWO9npfrhFtHHNCm5U_FdTNheampphf0LJpdOLL2BGZWtqYn7xDuegxEJCBiWoBoEl4wpMcz4kqIDchWzTAvaCLtXvB0FOYlKqGY_MosDMIfYRpfkxlTdKDxMxWC_YZdTQCW9aGZqu-gqw5RCmwkzUUxKrMW8lVWbRXHsGa1WQmMTJlTLGGRnBP54YwisvJp3tRvzy3y-JXDadAxeK5u9UJIMZLvgmAs9cC3xt79YahZbo8FzIRCQIpUJsh7uC7VaG7f4KzgDZSEIaIqMRKY7uTUvasmiZbtoBMU_GPrwZ0XmFNi3R5bua0ieBu0RWducQaqrlQAPYVfRkuFHkPsMmcFToVmQtq4YlhE3hsSpdVIVs-PEGeKcciBDtJEIkJzxt2tsDPfagb7DlQQmqMsTg5d9K-2FYFUny6n3sXL3wdffoM2kG_XLwmpPERyxOi2uq_rYYazOHBWPxCdPg-bBkWy4uLOqp81vSHx0R-JpavAMEfs0dzLAFYo7a8BEpUcmNo4cciVsoOV7lUkqNskhXCtSeoSKw8zDxCo0ye1cMGNuogZnKNCPhGUSo9igeAcGqkHofMS3B4SJcnHYMMD0QJ7eDE_Hh0cMsT54aueuuJ8PauLHuT4mokG1s2exZP3uaXG1BmPMtpARyCJTNax2Qd1OVqqxukummV33Ja8pdC2zULU_XATzZjBdiQZ6e3R3vLQgtH5vpvnzBHvbRHAbKJdQS_szVihbeUxgEdGSwtcgHNQMMamedO3qmHYsRqc9lPo-W34_CUhyDHq6K8n0kgcxFBI-RmM_iE8RIyfrulMyNPXdnJ1dJociljcSUyjpZIRgE5BCeS7sGp1ZJ6c8w7JhiSDEWTl2OUb9GsbXNLo6PMrIBWkgl_A5EpMipqwgLQPHTCTmIJF0usHcYnMtECT7U1dPQVKgSvNusaXldU5miARrvOn0osBnk_uzPBayCi8DU7chRXMnoMSQlhOmeNIwS6d9RM64HI0oAcwAAFkYyV-pMvqRuz4Ax-EWlHubrGDvbMWTwMNpZOhzNhwDIslaggOoqHqZMegozO4qkjcueLDPBBZTamjdeShbkQfvcSRix_fdphv6sdnXyN7Umr9kxA_3dLS4m0AFuPBACn_Sohc-gLwRSHLueo3vut9VUbltNXTyQSHBzC_TgYVtCBPLKWlSvGhNw5eXiARYI659l2ObeD-8JQFjwN1fEcesBjfXWJKOhJoYbC2dUO6fLKolxt72UU5ZWcdwYjq9W1WEO8z6C1s_QqaDOrKCtuLRCO03lcXLIkKHkwAaspTVw3nhB8_6kn1heCfjafA1lds2dx-4zBechsq2E7l6GnobhnhUp0-HQXuGeTSiO4aamm0tou3-inXpNzuXsR6CYPG2q1RYAlgWoLJAMijgTMRNxtvGSPg1d52qxDXBQIpJOTScQf3fONnHBb5GZHTmiQ-BW9zyhPM5KUEoZ07nx_beEhzrtMX8VZOJe5swcdalMC8MejzOYvLhh7jdFYkeIbbgkxMBMZEkHHtfijFgC0T7qCLTkQAtXA6wKZLgjHwxsWDjsTDuuXglDFxxhv_dJNUXLD6XQe4vkDxnEI3xFBzVmoZ6VsRmwKdZVo3WylBShYO1h8YBaT8iARj8x6NekIPsaFFbs_KOhLR_ttA7ETiGCrn_U_E4UFjCqyGcZPEFvPc7YNcyMi60ujwIh1pWQEIDG8I5qsZwMPRXY1MXY_ipyOVmE2sxUbhWGDrHgxl7Rm0swGBmY8JdBH_dZ7IqQUmpfcFmsztkfIoV36-la8UmqjSN56xacvlWK6Wwj7RTcE5jkstUY_rBwX1kBU8IITnA8irT2vsR028wS2lsVFIVcmlGloIbCU6Oazzm3MujqBobbHMKqXnv9Op437pCNlilyNtAXS_6ZEcLdUIe3wTTxAd5idwaPiZKy9o3KyjiWZ", "relationships": ["keyAgreement"] },
        { "op": "rotateUpdateKey", "role": "update" }
      ],
      "document": { "id": "did:webvh:QmGwScid:gateway.example", "verificationMethod": [ { "id": "did:webvh:QmGwScid:gateway.example#kem-1", "type": "JsonWebKey", "controller": "did:webvh:QmGwScid:gateway.example", "publicKeyJwk": { "kty": "AKP", "alg": "HPKE-10-KE", "pub": "9ALOt9bAhXcL6nyuwPy-cqzMgPbADhIWe-g3IFA6fFUeidZ_SDun5zbISBE1i5YKT9STKCBYVlCUZlAo8lnMtbc73bNy3DNkQvii6TptYNmPTXmwauN5qsUFM5ouqjFtwBhQTFkVR1i5YuOynqhC4fp5Z3lcEesDFRQxhwGJlNgxiNGWkNKkeWBVELxU4yUPHUt366Z5_8eFxGxpRALKxrfNamuU5zeokAxmLAsVKZkwfIISxQV6EgQ0JCgApfRXp1gaHWk_5hBrD6WKlwagDFWO9npfrhFtHHNCm5U_FdTNheampphf0LJpdOLL2BGZWtqYn7xDuegxEJCBiWoBoEl4wpMcz4kqIDchWzTAvaCLtXvB0FOYlKqGY_MosDMIfYRpfkxlTdKDxMxWC_YZdTQCW9aGZqu-gqw5RCmwkzUUxKrMW8lVWbRXHsGa1WQmMTJlTLGGRnBP54YwisvJp3tRvzy3y-JXDadAxeK5u9UJIMZLvgmAs9cC3xt79YahZbo8FzIRCQIpUJsh7uC7VaG7f4KzgDZSEIaIqMRKY7uTUvasmiZbtoBMU_GPrwZ0XmFNi3R5bua0ieBu0RWducQaqrlQAPYVfRkuFHkPsMmcFToVmQtq4YlhE3hsSpdVIVs-PEGeKcciBDtJEIkJzxt2tsDPfagb7DlQQmqMsTg5d9K-2FYFUny6n3sXL3wdffoM2kG_XLwmpPERyxOi2uq_rYYazOHBWPxCdPg-bBkWy4uLOqp81vSHx0R-JpavAMEfs0dzLAFYo7a8BEpUcmNo4cciVsoOV7lUkqNskhXCtSeoSKw8zDxCo0ye1cMGNuogZnKNCPhGUSo9igeAcGqkHofMS3B4SJcnHYMMD0QJ7eDE_Hh0cMsT54aueuuJ8PauLHuT4mokG1s2exZP3uaXG1BmPMtpARyCJTNax2Qd1OVqqxukummV33Ja8pdC2zULU_XATzZjBdiQZ6e3R3vLQgtH5vpvnzBHvbRHAbKJdQS_szVihbeUxgEdGSwtcgHNQMMamedO3qmHYsRqc9lPo-W34_CUhyDHq6K8n0kgcxFBI-RmM_iE8RIyfrulMyNPXdnJ1dJociljcSUyjpZIRgE5BCeS7sGp1ZJ6c8w7JhiSDEWTl2OUb9GsbXNLo6PMrIBWkgl_A5EpMipqwgLQPHTCTmIJF0usHcYnMtECT7U1dPQVKgSvNusaXldU5miARrvOn0osBnk_uzPBayCi8DU7chRXMnoMSQlhOmeNIwS6d9RM64HI0oAcwAAFkYyV-pMvqRuz4Ax-EWlHubrGDvbMWTwMNpZOhzNhwDIslaggOoqHqZMegozO4qkjcueLDPBBZTamjdeShbkQfvcSRix_fdphv6sdnXyN7Umr9kxA_3dLS4m0AFuPBACn_Sohc-gLwRSHLueo3vut9VUbltNXTyQSHBzC_TgYVtCBPLKWlSvGhNw5eXiARYI659l2ObeD-8JQFjwN1fEcesBjfXWJKOhJoYbC2dUO6fLKolxt72UU5ZWcdwYjq9W1WEO8z6C1s_QqaDOrKCtuLRCO03lcXLIkKHkwAaspTVw3nhB8_6kn1heCfjafA1lds2dx-4zBechsq2E7l6GnobhnhUp0-HQXuGeTSiO4aamm0tou3-inXpNzuXsR6CYPG2q1RYAlgWoLJAMijgTMRNxtvGSPg1d52qxDXBQIpJOTScQf3fONnHBb5GZHTmiQ-BW9zyhPM5KUEoZ07nx_beEhzrtMX8VZOJe5swcdalMC8MejzOYvLhh7jdFYkeIbbgkxMBMZEkHHtfijFgC0T7qCLTkQAtXA6wKZLgjHwxsWDjsTDuuXglDFxxhv_dJNUXLD6XQe4vkDxnEI3xFBzVmoZ6VsRmwKdZVo3WylBShYO1h8YBaT8iARj8x6NekIPsaFFbs_KOhLR_ttA7ETiGCrn_U_E4UFjCqyGcZPEFvPc7YNcyMi60ujwIh1pWQEIDG8I5qsZwMPRXY1MXY_ipyOVmE2sxUbhWGDrHgxl7Rm0swGBmY8JdBH_dZ7IqQUmpfcFmsztkfIoV36-la8UmqjSN56xacvlWK6Wwj7RTcE5jkstUY_rBwX1kBU8IITnA8irT2vsR028wS2lsVFIVcmlGloIbCU6Oazzm3MujqBobbHMKqXnv9Op437pCNlilyNtAXS_6ZEcLdUIe3wTTxAd5idwaPiZKy9o3KyjiWZ" } } ], "keyAgreement": ["did:webvh:QmGwScid:gateway.example#kem-0", "did:webvh:QmGwScid:gateway.example#kem-1"], "keyRoles": { "messaging": ["did:webvh:QmGwScid:gateway.example#kem-0", "did:webvh:QmGwScid:gateway.example#kem-1"] } }
    },
    "keys": [
      { "verificationMethod": "did:webvh:QmGwScid:gateway.example#kem-1", "role": "messaging", "relationships": ["keyAgreement"], "keyType": "mlkem1024p384", "publicKeyMultibase": "u9ALOt9bAhXcL6nyuwPy-cqzMgPbADhIWe-g3IFA6fFUeidZ_SDun5zbISBE1i5YKT9STKCBYVlCUZlAo8lnMtbc73bNy3DNkQvii6TptYNmPTXmwauN5qsUFM5ouqjFtwBhQTFkVR1i5YuOynqhC4fp5Z3lcEesDFRQxhwGJlNgxiNGWkNKkeWBVELxU4yUPHUt366Z5_8eFxGxpRALKxrfNamuU5zeokAxmLAsVKZkwfIISxQV6EgQ0JCgApfRXp1gaHWk_5hBrD6WKlwagDFWO9npfrhFtHHNCm5U_FdTNheampphf0LJpdOLL2BGZWtqYn7xDuegxEJCBiWoBoEl4wpMcz4kqIDchWzTAvaCLtXvB0FOYlKqGY_MosDMIfYRpfkxlTdKDxMxWC_YZdTQCW9aGZqu-gqw5RCmwkzUUxKrMW8lVWbRXHsGa1WQmMTJlTLGGRnBP54YwisvJp3tRvzy3y-JXDadAxeK5u9UJIMZLvgmAs9cC3xt79YahZbo8FzIRCQIpUJsh7uC7VaG7f4KzgDZSEIaIqMRKY7uTUvasmiZbtoBMU_GPrwZ0XmFNi3R5bua0ieBu0RWducQaqrlQAPYVfRkuFHkPsMmcFToVmQtq4YlhE3hsSpdVIVs-PEGeKcciBDtJEIkJzxt2tsDPfagb7DlQQmqMsTg5d9K-2FYFUny6n3sXL3wdffoM2kG_XLwmpPERyxOi2uq_rYYazOHBWPxCdPg-bBkWy4uLOqp81vSHx0R-JpavAMEfs0dzLAFYo7a8BEpUcmNo4cciVsoOV7lUkqNskhXCtSeoSKw8zDxCo0ye1cMGNuogZnKNCPhGUSo9igeAcGqkHofMS3B4SJcnHYMMD0QJ7eDE_Hh0cMsT54aueuuJ8PauLHuT4mokG1s2exZP3uaXG1BmPMtpARyCJTNax2Qd1OVqqxukummV33Ja8pdC2zULU_XATzZjBdiQZ6e3R3vLQgtH5vpvnzBHvbRHAbKJdQS_szVihbeUxgEdGSwtcgHNQMMamedO3qmHYsRqc9lPo-W34_CUhyDHq6K8n0kgcxFBI-RmM_iE8RIyfrulMyNPXdnJ1dJociljcSUyjpZIRgE5BCeS7sGp1ZJ6c8w7JhiSDEWTl2OUb9GsbXNLo6PMrIBWkgl_A5EpMipqwgLQPHTCTmIJF0usHcYnMtECT7U1dPQVKgSvNusaXldU5miARrvOn0osBnk_uzPBayCi8DU7chRXMnoMSQlhOmeNIwS6d9RM64HI0oAcwAAFkYyV-pMvqRuz4Ax-EWlHubrGDvbMWTwMNpZOhzNhwDIslaggOoqHqZMegozO4qkjcueLDPBBZTamjdeShbkQfvcSRix_fdphv6sdnXyN7Umr9kxA_3dLS4m0AFuPBACn_Sohc-gLwRSHLueo3vut9VUbltNXTyQSHBzC_TgYVtCBPLKWlSvGhNw5eXiARYI659l2ObeD-8JQFjwN1fEcesBjfXWJKOhJoYbC2dUO6fLKolxt72UU5ZWcdwYjq9W1WEO8z6C1s_QqaDOrKCtuLRCO03lcXLIkKHkwAaspTVw3nhB8_6kn1heCfjafA1lds2dx-4zBechsq2E7l6GnobhnhUp0-HQXuGeTSiO4aamm0tou3-inXpNzuXsR6CYPG2q1RYAlgWoLJAMijgTMRNxtvGSPg1d52qxDXBQIpJOTScQf3fONnHBb5GZHTmiQ-BW9zyhPM5KUEoZ07nx_beEhzrtMX8VZOJe5swcdalMC8MejzOYvLhh7jdFYkeIbbgkxMBMZEkHHtfijFgC0T7qCLTkQAtXA6wKZLgjHwxsWDjsTDuuXglDFxxhv_dJNUXLD6XQe4vkDxnEI3xFBzVmoZ6VsRmwKdZVo3WylBShYO1h8YBaT8iARj8x6NekIPsaFFbs_KOhLR_ttA7ETiGCrn_U_E4UFjCqyGcZPEFvPc7YNcyMi60ujwIh1pWQEIDG8I5qsZwMPRXY1MXY_ipyOVmE2sxUbhWGDrHgxl7Rm0swGBmY8JdBH_dZ7IqQUmpfcFmsztkfIoV36-la8UmqjSN56xacvlWK6Wwj7RTcE5jkstUY_rBwX1kBU8IITnA8irT2vsR028wS2lsVFIVcmlGloIbCU6Oazzm3MujqBobbHMKqXnv9Op437pCNlilyNtAXS_6ZEcLdUIe3wTTxAd5idwaPiZKy9o3KyjiWZ", "state": "pending" }
    ]
  }
}
```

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

## Changes from 1.5

- The shared definitions are pinned at [`vta/dids/_shared/0.7`](../../../_shared/0.7/CONVENTIONS.md#22-algorithms-by-role), which takes `KeyType` and `KeyOrigin` from [`keys/_shared/0.6`](../../../../../keys/_shared/0.6/key-record.schema.json) — appending `mlkem1024p384`, the hybrid `MLKEM1024-P384` key the JOSE algorithm `HPKE-10-KE` encrypts to, which §2.2 admits for the `messaging` role as a `keyAgreement` key only — and is otherwise 0.6.
- `mlkem1024p384` is accepted for the `messaging` role (Conformance item 2) and refused for every other, and for a role a holder of record holds (conventions §22.7). The response carries it in `keyType` and `publicKeyMultibase` as `keys/_shared/0.6` §11.4 defines. A VTA refuses a 1.5 request that names it (conventions §14 item 9). Nothing else changes.
- `targetFrameworkVersion` is 0.8.0, and the version declares `delivery: synchronous` and its retry class. `retryClass` is `duplicating`: a request can mint a key, and a repeat that is not bound to a consumed preview could mint a second.
- `extends: "1.5"`: a consumer implementing 1.5 accepts the new version's documents. `1.5` remains published.

## Changes from 1.4 to 1.5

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
