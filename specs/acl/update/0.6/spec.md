---
slug: acl/update
version: "0.6"
title: ACL — Update
summary: Amend an existing AclEntry 0.5 — widen its act scope, or replace its approve, capability, key or purpose scope, permission to re-delegate, label, expiry or step-up — optionally only if the entry is still at the version the caller read. Role changes and act narrowing go elsewhere.
status: draft
targetFrameworkVersion: "0.8.0"
category: access-control
keywords:
  - acl
  - access-control
  - authorization
  - capability
  - amend
  - precondition
parties:
  - role: Granting authority
    requirement: REQUIRED
    member: issuer
  - role: ACL maintainer
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: REQUIRED
  rationale: An amendment changes what a subject may do or approve, and is bounded by — and attributed to — the authority of the party that made it. It has the same evidentiary standing as the grant it modifies and may be relied on after the transport has closed.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: Every member replaces the stored value wholesale, so an out-of-order or replayed copy widens or narrows access by reverting to an earlier state rather than by expressing an intent. Placing the document in time is how the maintainer tells the two apart.
sideEffects:
  level: mutating
  rationale: "Replaces attributes of an existing entry; recoverable by amending again, or by acl/revoke/0.4."
retryClass: harmless
consequences:
  - The subject's act scope, approve scope, capabilities, approvable capabilities, allowed keys, expiry or step-up requirement change at its next authorization decision.
  - "Setting `capabilities` to `ceiling` returns the entry to its role's full ceiling; clearing `expiresAt` makes a time-boxed grant permanent."
  - Widening `approve` or `approveCapabilities` lets the subject ratify operations it could not previously approve.
  - Narrowing `capabilities`, `approveCapabilities`, `approve`, `keys`, `purposes` or `redelegate` is a privilege reduction and binds live sessions.
exposure:
  discloses: none
  ingests: metadata
  actsAsSubject: false
  rationale: The payload names one subject and the attributes being set; the response echoes the realized entry to its amender and asserts nothing about anyone else.
retention:
  class: durable
  rationale: An accepted amendment is part of the entry's evidentiary history — in particular a reduction, which an auditor needs to find distinctly from a cosmetic change.
subjectPath: /subject
errorCodes:
  - code: acl/update:notFound
    meaning: No entry exists for `subject`. This task amends; use acl/grant to create.
    retryable: false
  - code: acl/update:roleChangeNotPermitted
    meaning: The payload attempted a role change. Use acl/change-role, which requires the current role.
    retryable: false
  - code: acl/update:narrowingNotPermitted
    meaning: The replacement `act` removes act scope the entry currently holds. Use acl/revoke/0.4.
    retryable: false
  - code: acl/update:invalidActScope
    meaning: The replacement act or approve scope cannot be held at this maintainer — it names a context the maintainer does not hold, or uses the `contexts` shape at a maintainer without contexts.
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      required: [member]
      properties:
        member:
          type: string
          enum: [act, approve]
        offendingContexts:
          type: array
          items: { type: string }
  - code: acl/update:unknownCapability
    meaning: A capability in the replacement `capabilities` or `approveCapabilities` is not in the maintainer's capability registry.
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      required: [capabilities]
      properties:
        capabilities:
          type: array
          items: { type: string }
  - code: acl/update:capabilityOutsideCeiling
    meaning: A non-additive capability in the replacement set lies outside the ceiling of the entry's role.
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      required: [role, capabilities]
      properties:
        role: { type: string }
        capabilities:
          type: array
          items: { type: string }
  - code: acl/update:additiveRequiresUnrestricted
    meaning: The replacement set adds an `additive` capability and the amending party does not hold unrestricted act authority.
    retryable: false
  - code: acl/update:additiveWithinCeiling
    meaning: A capability is marked `additive` although the role's ceiling already includes it.
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      required: [capabilities]
      properties:
        capabilities:
          type: array
          items: { type: string }
  - code: acl/update:approveWiderThanGranter
    meaning: The replacement approve scope or approvable capabilities exceed what the amending party may itself approve.
    retryable: false
  - code: acl/update:delegationExceedsGranter
    meaning: The amended entry would hold authority the amending party does not hold — on act scope, a capability or its qualifier, the key filter, or expiry.
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      required: [axes]
      properties:
        axes:
          type: array
          minItems: 1
          items:
            type: string
            enum: [act, capabilities, keys, expiresAt, stepUp, redelegate]
  - code: acl/update:purposeOutsideDelegator
    meaning: The replacement `purposes` are wider than the amending party's own — `any` from a party holding a list, a purpose its list does not name, or `modelTraining` its own list does not name (`any` never includes it). Evaluated against the amending party's stored entry.
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      required: [purposes]
      properties:
        purposes:
          type: array
          minItems: 1
          items: { type: string }
  - code: acl/update:purposeRefused
    meaning: The maintainer's policy does not permit granting a purpose in the replacement `purposes`. Refused when the amendment is written, naming the purpose — never resolved by writing the replacement without it.
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      required: [purposes]
      properties:
        purposes:
          type: array
          minItems: 1
          items: { type: string }
  - code: acl/update:subjectRevoked
    meaning: The amendment would widen the subject's entry into a scope the subject was revoked from, and the maintainer holds a revocation record for it (VTI-ACL-086). A maintainer that keeps no revocation records never returns it. Only a separate, audited lift of the record (acl/lift-revocation) clears it.
    retryable: false
  - code: acl/update:versionConflict
    meaning: The `expectedVersion` precondition failed — the entry has been written since the amending party read it — and nothing was written. The details carry the entry's current version and the entry as it now stands, so the caller can recompute its amendment from the state that won instead of re-reading into the same race.
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      required: [expectedVersion, currentVersion, currentEntry]
      properties:
        expectedVersion:
          type: integer
          minimum: 1
        currentVersion:
          type: integer
          minimum: 1
        currentEntry:
          type: object
          description: The entry as it now stands, as acl/show/0.5 would return it — an AclEntry 0.5, with its `version`.
  - code: acl/update:writerUnclaimed
    meaning: The amending party's own entry still carries a `claimBy` bootstrap claim deadline, so it may modify no entry for another subject until it has rotated with acl/swap-key (VTI-ACL-053, VTI-CLT-014).
    retryable: false
  - code: acl/update:entrySuspended
    meaning: The entry is suspended because its writer or delegator departed. It is not amended while suspended; an administrator who could have written it re-establishes it (acl/suspended/re-establish/0.1), or it is revoked or withdrawn.
    retryable: false
related:
  - acl/grant
  - acl/lift-revocation
  - acl/change-role
  - acl/change-act
  - acl/revoke
  - acl/show
---

## Abstract

The **ACL — Update** Trust Task amends an entry that already exists. Version 0.6 operates on [AclEntry 0.5](../../_shared/0.5/acl-entry.schema.json), which distinguishes an **ordinary entry** from a **delegation** (`delegator`) and records the entry that wrote it (`writer`) ([CONVENTIONS §9](../../_shared/0.5/CONVENTIONS.md)). An amendment changes neither: it never turns one kind into the other or moves an entry to another writer. An amendment of a delegation is bounded by its delegating entry as well as by the amending party, and 0.5's re-delegation of an amended entry to the amending party is gone. 0.6 adds one replaceable member, **`redelegate`**, the permission for a delegation to delegate onward (VTI-ACL-073), and refuses an amendment by a party whose own entry still awaits its bootstrap claim (`writerUnclaimed`, VTI-ACL-053) and of an entry that is suspended (`entrySuspended`). The replaceable members are the replaceable members are the explicit act scope (`act`, widening only), the approve scope (`approve`), the capability scope (`capabilities`), the approvable-capability scope (`approveCapabilities`), the key scope (`keys`), the purpose scope (`purposes`), `label`, `expiresAt` `redelegate` and `stepUp`. 0.1's `scopes` and `allowedKeys` are gone, replaced by `act` and `keys`, and 0.1's "explicit `null` clears the filter" is gone with them: every authority-bearing replacement is an explicit scope.

Version 0.5 made an amendment **conditional on what its producer read**. An amendment is usually computed from a read: a client reads the entry, changes one thing, and restates the rest as it found it — necessarily so where one member carries several independent things, as `capabilities` carries both a narrowing and the resource-qualified grants beside it. Under 0.4 nothing tied the write to the state that was read, so a change made by another party in between was silently undone by the restatement and re-written under the amending party's name; where that change was the removal of a grant, a revocation was reversed by a party that never asked for it. Under 0.5 the producer names the entry's `version` as it read it in `expectedVersion`, and the maintainer refuses the amendment with **`versionConflict`**, writing nothing, if the entry has changed since. The entry states its `version` from [AclEntry 0.4](../../_shared/0.4/acl-entry.schema.json) onward ([CONVENTIONS §13](../../_shared/0.5/CONVENTIONS.md)).

Version 0.4 added the error code **`subjectRevoked`**: a maintainer that keeps a revocation record for each subject it revokes (VTI-ACL-083 – 089 of the VTI specification) refuses an amendment that would widen an entry back into a scope its subject was revoked from.

The task fills the gap the rest of the family leaves: [`acl/grant`](../../grant/0.5/spec.md) creates and is not a role-change path, [`acl/change-role/0.3`](../../change-role/0.3/spec.md) moves the role and nothing else, and [`acl/revoke/0.4`](../../revoke/0.4/spec.md) removes an entry or narrows its act scope. None of them can say "this entry keeps its role but holds one fewer capability" without a revoke-then-grant window in which the subject holds nothing.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.8.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)). It supersedes [`acl/update/0.5`](../0.5/spec.md). It does **not** extend it: its response carries an [AclEntry 0.5](../../_shared/0.5/acl-entry.schema.json), whose `suspension` a 0.5 reader would not know confers nothing, and a 0.5 consumer handed a 0.6 document would drop a `redelegate: false` reduction it did not know. Its rules for writers follow the VTI specification (VTI-ACL-074 – 079).

## Changes from 0.5

- Entries are [AclEntry 0.5](../../_shared/0.5/acl-entry.schema.json): `delegator` replaces `delegatedBy`, and `redelegate`, `writer`, `claimBy` and `suspension` are new. None of `delegator`, `writer`, `claimBy` and `suspension` is settable here.
- `redelegate` is replaceable, bounded like any widening (consumer item 5) and a reduction when withdrawn (item 8).
- Consumer item 5: an amendment of a **delegation** is bounded by its delegating entry as well as by the amending party, and is refused when it would exceed it; the 0.5 alternative — re-delegating the entry to the amending party — is gone, and item 10 no longer moves `delegatedBy`. An amendment of an **ordinary entry** is bounded by the amending party alone.
- Consumer items 13 and 14 and the codes `writerUnclaimed` and `entrySuspended`. `delegationExceedsGranter` names the `stepUp` and `redelegate` axes too.

## Changes from 0.4 to 0.5

- `expectedVersion`, an optional precondition on the payload, and the error code `versionConflict` whose details carry the entry's current version and the entry as it now stands. Consumer item 12 says how it is evaluated; the producer rule says when to send it (SHOULD, for any amendment computed from a read).
- Entries are [AclEntry 0.4](../../_shared/0.4/acl-entry.schema.json): every entry states `version`, assigned by the maintainer on every write. The response's `entry` carries the version the amendment was written at.
- Every 0.4 member and error code is kept. No `extends`: a 0.4 consumer would ignore the precondition.

## Changes from 0.3 to 0.4

- One error code, `subjectRevoked`, and consumer item 11, which says when it is returned.

## Changes from 0.2 to 0.3

- Entries are [AclEntry 0.3](../../_shared/0.3/acl-entry.schema.json): every entry states `purposes` — `{"scope": "any"}` or `{"scope": "listed", "purposes": [...]}` — what its subject may use content it reads for (VTI-ACL-100 – 110). No other member changes.
- `purposes` is replaceable here, wholesale. Widening it — a list to `any`, or adding a purpose — is a grant and is bounded by the granter's own purposes (`purposeOutsideDelegator`); a purpose the maintainer's policy will not grant is `purposeRefused`. Narrowing it is a privilege reduction, audited as one and applied at the subject's next purpose-bound operation.
- This is a new version rather than an extension of 0.2 (no `extends`): its response carries an entry with a REQUIRED member 0.2's does not have.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **producer** **MUST** send `subject` plus only the members being changed, omit what should stay, send explicit `null` to clear `label`, `expiresAt` or a `stepUp` member, and state every authority-bearing replacement in its explicit form (`{"scope": "ceiling"}`, `{"scope": "all"}`, `{"scope": "none"}` or a listed set) — there is no null form for those.

A conforming producer that computes any replacement from an entry it read — from [`acl/show/0.5`](../../show/0.5/spec.md), [`acl/list/0.6`](../../list/0.6/spec.md), or the response to an earlier `acl/update` — **SHOULD** send that entry's `version` as `expectedVersion`. It **SHOULD** do so in particular whenever a replacement restates something it does not mean to change: a `capabilities` list that carries both a narrowing and resource-qualified grants, re-sent whole to change one of them, is the case this member exists for. On `versionConflict` it **SHOULD** recompute its amendment from `currentEntry` in the refusal's details, confirming with its operator where the change it would now make differs from the one it was asked to make, rather than re-sending the same replacement with the new version — that would undo the intervening change exactly as an unconditional write does.

A conforming **consumer** **MUST**:

1. Refuse an unknown subject with `notFound`; this task does not create.
2. Refuse any role member with `roleChangeNotPermitted` (the schema rejects it; the code is for a consumer that reached the payload another way).
3. Compare a replacement `act` with the stored one and refuse a narrowing with `narrowingNotPermitted`.
4. Check every replacement capability as [`acl/grant/0.5`](../../grant/0.5/spec.md) does — `unknownCapability`, `capabilityOutsideCeiling`, `additiveWithinCeiling`, `additiveRequiresUnrestricted` — and never accept a replacement by dropping a capability.
5. Evaluate the **amended** entry against the amending party's stored entry ([CONVENTIONS §9](../../_shared/0.5/CONVENTIONS.md)) and refuse one that exceeds it with `delegationExceedsGranter` or `approveWiderThanGranter`. Replacing a listed set with `ceiling` (capabilities, approvable capabilities) or `all` (keys), lifting an expiry, widening an approve scope and stating `redelegate: true` are grants, bounded like one. Where the entry is a **delegation** (`delegator`), the amended entry is **also** bounded by its delegating entry as it stands: one that exceeds it on any axis is refused with `delegationExceedsGranter`, since the excess would confer nothing at use and the entry would misstate what its subject may do. An **ordinary** entry is bounded by the amending party alone; its writer's later narrowing does not reach it, and its writer's departure transfers or suspends it ([CONVENTIONS §15](../../_shared/0.5/CONVENTIONS.md)).
6. Refuse an amendment whose subject is the amending party itself with `permissionDenied`. Refuse a replacement `purposes` wider than the amending party's own with `purposeOutsideDelegator`, and one naming a purpose its policy will not grant with `purposeRefused` — never by writing the replacement without it.
7. Apply each replacement wholesale. An omitted member leaves the stored value unchanged.
8. Treat a replacement that narrows `capabilities`, `approveCapabilities`, `approve`, `keys` or `purposes`, or that states `redelegate: false` where the entry stated `true`, as a **privilege reduction**: record it in the audit trail as a reduction, distinguishable from a cosmetic amendment, and apply it at the subject's next authorization decision rather than letting the wider authority survive until a session, token or cached decision expires.
9. Treat `stepUp` as the requirement the maintainer applies to every operation the subject performs under the entry, on every transport and in addition to any approval rule (VTI-APV-026). A replacement may make it stricter (`delegated` is stricter than `self`, either stricter than none). It **MUST NOT** leave the entry with a requirement weaker than the amending party's own entry carries — refused with `delegationExceedsGranter` (VTI-ACL-053) — and an explicit `null` clears a member only where the result still meets that bound. A relaxation the bound allows is a privilege increase, gated and audited as one.
10. Record the amendment with the amending party's identity (`updatedBy`) and any `reason`, and assign the entry a new `version` ([CONVENTIONS §13](../../_shared/0.5/CONVENTIONS.md)), which the response's `entry` carries. An amendment **MUST NOT** change `delegator`, `writer`, `claimBy`, `suspension`, `createdAt` or `createdBy`.
11. Where it keeps revocation records, refuse with `subjectRevoked` an amendment that would leave the entry's reach — the contexts its `act` and `approve` name, or `all` where either is `all` or neither names one — overlapping its subject's revoked scope. Two scopes overlap where either is `all` or a context of one is the same as, an ancestor of, or a descendant of a context of the other. The check **MUST** be made in the same atomic step as the write, the refusal **MUST** be audited, and it **MUST NOT** disclose the revoked scope outside the amending party's act scope.
12. Where `expectedVersion` is present, compare it with the entry's current `version` and, if they differ, refuse with `versionConflict` and write nothing. The comparison **MUST** be made in the same atomic step as the write, so that no other write to the entry can fall between them. It is made after the amending party's authority over the entry as it stands is established (see [Authorization](#authorization)) — a party refused that authority is refused with `permissionDenied`, and learns nothing of the entry — and before the replacement is evaluated. The refusal's details **MUST** carry `expectedVersion`, `currentVersion` and `currentEntry`, the entry as it now stands: a refusal that omits them obliges a re-read, between which and the retry the entry can change again. A consumer that accepts this task version **MUST NOT** ignore `expectedVersion`.
13. Refuse an amendment by a party whose own entry still carries `claimBy` with `writerUnclaimed` (item 6 already refuses its amendment of its own entry), so that an unclaimed bootstrap identifier modifies nothing that could outlive its claim window (VTI-ACL-053). Refuse an amendment by a party whose own entry is suspended with `permissionDenied`.
14. Refuse an amendment of a suspended entry with `entrySuspended`, after establishing the amending party's authority over it as item 12 does. A suspended entry is re-established ([`acl/suspended/re-establish/0.1`](../../suspended/re-establish/0.1/spec.md)), revoked or withdrawn, never amended into force ([CONVENTIONS §15](../../_shared/0.5/CONVENTIONS.md)).

The retry class ([SPEC §7.3](/SPEC.md#73-specification-requirements) item 25) is `harmless`: each replacement sets a stated value, so repeating an amendment that took effect leaves the entry with the same values. That holds only while nothing else has changed the entry. A producer that may have to retry **SHOULD** send `expectedVersion`: a repeat of an amendment that took effect is then refused with `versionConflict`, whose `currentEntry` shows whether it did, and it cannot overwrite a later amendment.

### What it deliberately cannot do

**It cannot change a role.** That transition belongs to `acl/change-role`, which requires the current role as a compare-and-swap. Two callers amending the same entry concurrently would otherwise silently overwrite one another on the attribute where a lost update is a privilege change rather than a cosmetic one.

**It cannot narrow `act`.** Narrowing where a subject may act is the reduction an auditor most needs to find, and it should appear in exactly one place — [`acl/revoke/0.4`](../../revoke/0.4/spec.md). If it were expressible here, a revocation could be performed by a task whose name says "amend". A change that takes some contexts away and gives others is a move, made in one step by [`acl/change-act/0.1`](../../change-act/0.1/spec.md).

**The five narrowings it does carry.** `acl/revoke/0.4` narrows only the act scope; it cannot express a reduction of capabilities, approvable capabilities, approve scope, keys or purposes, so refusing them here as well would leave them tightenable by no task at all. The exception relocates the obligations rather than relaxing them: item 8 above is the revocation doctrine, applied here.

**It cannot change half of a member.** Every member is still replaced wholesale. A producer that wants to change only the narrowing in `capabilities` and not the resource-qualified grants beside it, or the reverse, restates the half it is not changing — and sends `expectedVersion`, so that the restatement can only ever restate the state it read. A delta form (add these grants, remove those) was considered and left out: against a `ceiling` scope it has no meaning without first fixing the ceiling into a list, which freezes the entry against capabilities its role later gains; and the precondition already closes the race for every member, act and approve scopes included, where a delta would close it for one.

## Authorization

**Authority: the amending party's own stored entry, as a ceiling over the amended entry.** An amendment is a re-grant of the entry as it will stand afterwards, so what entitles the producer is the same as for [`acl/grant/0.5`](../../grant/0.5/spec.md): every element of the amended entry must be contained in the amending party's live entry, and an additive capability requires unrestricted act authority. The bound is evaluated over the whole resulting entry, not only the members sent — a party that may amend one member of an entry still may not leave it holding authority the party lacks. Where the maintainer's contexts are hierarchical, the amending party must also be able to modify the entry as it stands: its act scope must cover every context in the entry's act and approve scopes, not merely overlap them.

Narrowing is held to the same bound and no other: a party entitled to amend an entry may narrow it. The `proof` identifies the amending party so its stored entry can be read and the change attributed; it is not the authorization. Whether a particular amendment — clearing an expiry, widening approve authority — is additionally subject to an approval or a step-up is the maintainer's policy and is not declared here.

## Definitions

* **Replacement.** Every member replaces the stored value; omitted leaves it. Authority-bearing members are replaced only by an explicit scope; `label`, `expiresAt` and `stepUp` members accept explicit `null` to clear.
* **Narrowing.** A replacement under which the entry may do, reach or approve strictly less on that member's axis.
* **Privilege reduction.** A narrowing of any axis, including those this task carries. Audited as a reduction and effective at the next authorization decision.
* **Version.** The entry's `version`: assigned by the maintainer on every write of the entry, never reused for the subject, compared for equality only ([CONVENTIONS §13](../../_shared/0.5/CONVENTIONS.md)).
* **Precondition.** `expectedVersion`: the version the producer read. An amendment carrying one is applied only to that version of the entry.
* Other terms — ordinary entry, delegation, writer, claim deadline — are as in [`acl/grant/0.5`](../../grant/0.5/spec.md) and [CONVENTIONS](../../_shared/0.5/CONVENTIONS.md).

## Request

The amending party sends the ACL maintainer a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### Narrow a repository manager to one repository

Bob held `git.repo.manage` across the `acme` namespace; the community narrows him to one repository, by id. This is a privilege reduction: the maintainer audits it as one and it binds Bob's next request. Carol's client computed the replacement from the entry it read at version 6, and says so.

```json
{
  "id": "urn:uuid:1b7c2d9e-6a54-4f1b-9c3d-2e8f7a6b5c41",
  "type": "https://trusttasks.org/spec/acl/update/0.6#request",
  "issuer": "did:web:carol.example",
  "recipient": "did:web:community.example",
  "issuedAt": "2026-10-02T11:00:00Z",
  "payload": {
    "subject": "did:web:bob.example",
    "expectedVersion": 6,
    "capabilities": {
      "scope": "listed",
      "grants": [{ "capability": "git.repo.manage", "resource": "git-repo:github.com/acme/r#4211" }]
    },
    "reason": "Scope reduced to the payments repository."
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:web:carol.example#key-1",
    "created": "2026-10-02T11:00:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z2pQExampleProofValue"
  }
}
```

### Widen a context administrator's act scope

Alice's act scope grows from one context to two. Widening is permitted here; narrowing it back would go through `acl/revoke/0.4`.

```json
{
  "id": "urn:uuid:2c8d3e0f-7b65-4a2c-8d4e-3f9a8b7c6d52",
  "type": "https://trusttasks.org/spec/acl/update/0.6#request",
  "issuer": "did:web:root-admin.example",
  "recipient": "did:web:vta.example",
  "issuedAt": "2026-10-02T11:05:00Z",
  "payload": {
    "subject": "did:web:alice.example",
    "act": { "scope": "contexts", "contexts": ["ctx/payments", "ctx/refunds"] }
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:web:root-admin.example#key-1",
    "created": "2026-10-02T11:05:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z3qRExampleProofValue"
  }
}
```

## Response

The ACL maintainer answers with a document of type `https://trusttasks.org/spec/acl/update/0.6#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json).

* `entry` — the realized AclEntry the maintainer now holds, after the amendment, with the `version` the write assigned.

Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)), not the `#response` variant.

### Narrowing accepted

Response to the first request example:

```json
{
  "id": "urn:uuid:3d9e4f1a-8c76-4b3d-9e5f-4a0b9c8d7e63",
  "type": "https://trusttasks.org/spec/acl/update/0.6#response",
  "threadId": "urn:uuid:1b7c2d9e-6a54-4f1b-9c3d-2e8f7a6b5c41",
  "issuer": "did:web:community.example",
  "recipient": "did:web:carol.example",
  "issuedAt": "2026-10-02T11:00:01Z",
  "payload": {
    "entry": {
      "subject": "did:web:bob.example",
      "role": "repo-manager",
      "act": { "scope": "all" },
      "keys": { "scope": "none" },
      "purposes": { "scope": "any" },
      "capabilities": {
        "scope": "listed",
        "grants": [{ "capability": "git.repo.manage", "resource": "git-repo:github.com/acme/r#4211" }]
      },
      "approve": { "scope": "all" },
      "approveCapabilities": {
        "scope": "listed",
        "grants": [{ "capability": "git.repo.manage", "resource": "git-ns:github.com/acme" }]
      },
      "createdAt": "2026-10-02T10:05:01Z",
      "createdBy": "did:web:carol.example",
      "writer": "did:web:carol.example",
      "updatedAt": "2026-10-02T11:00:01Z",
      "updatedBy": "did:web:carol.example",
      "version": 7,
      "expiresAt": "2027-04-02T00:00:00Z"
    }
  }
}
```

The approve axis is independent and unchanged: Bob may still approve `git.repo.manage` across `acme`, though he may now exercise it only on one repository. A maintainer that wants the two to move together sends both members. The entry is now at version 7; a further amendment computed from this response names 7.

### Refused: the entry changed since it was read

Suppose instead that between Carol's read and her write, Dave — responding to a suspected compromise of Bob's key — had set Bob's `capabilities` to `{"scope": "none"}`, moving the entry to version 7. Carol's replacement, computed from version 6, would hand Bob `git.repo.manage` again, under Carol's name, and Carol would never know she had undone Dave's removal. With `expectedVersion` the maintainer refuses it and writes nothing, and the details show Carol the entry as Dave left it:

```json
{
  "id": "urn:uuid:5f1a6b3c-0e98-4d5f-9a7b-6c2d1e0f9a85",
  "type": "https://trusttasks.org/spec/trust-task-error/0.6",
  "threadId": "urn:uuid:1b7c2d9e-6a54-4f1b-9c3d-2e8f7a6b5c41",
  "issuer": "did:web:community.example",
  "recipient": "did:web:carol.example",
  "issuedAt": "2026-10-02T11:00:01Z",
  "payload": {
    "code": "acl/update:versionConflict",
    "message": "The entry for did:web:bob.example is at version 7, not 6. Nothing was written.",
    "retryable": false,
    "details": {
      "expectedVersion": 6,
      "currentVersion": 7,
      "currentEntry": {
        "subject": "did:web:bob.example",
        "role": "repo-manager",
        "act": { "scope": "all" },
        "keys": { "scope": "none" },
        "purposes": { "scope": "any" },
        "capabilities": { "scope": "none" },
        "approve": { "scope": "all" },
        "approveCapabilities": {
          "scope": "listed",
          "grants": [{ "capability": "git.repo.manage", "resource": "git-ns:github.com/acme" }]
        },
        "createdAt": "2026-10-02T10:05:01Z",
        "createdBy": "did:web:carol.example",
        "writer": "did:web:carol.example",
        "updatedAt": "2026-10-02T10:58:40Z",
        "updatedBy": "did:web:dave.example",
        "version": 7,
        "expiresAt": "2027-04-02T00:00:00Z"
      }
    }
  }
}
```

Carol's client does not re-send its replacement with `expectedVersion: 7`: the capability it would write is now a grant, not a narrowing, and that is a different decision for Carol to make.

### Refused: an act-scope narrowing

Had the second request instead dropped `ctx/payments`, the maintainer would refuse it and direct the caller to `acl/revoke/0.4`:

```json
{
  "id": "urn:uuid:4e0f5a2b-9d87-4c4e-8f6a-5b1c0d9e8f74",
  "type": "https://trusttasks.org/spec/trust-task-error/0.6",
  "threadId": "urn:uuid:2c8d3e0f-7b65-4a2c-8d4e-3f9a8b7c6d52",
  "issuer": "did:web:vta.example",
  "recipient": "did:web:root-admin.example",
  "issuedAt": "2026-10-02T11:05:01Z",
  "payload": {
    "code": "acl/update:narrowingNotPermitted",
    "message": "The replacement act scope removes ctx/payments. Use acl/revoke/0.4.",
    "retryable": false
  }
}
```

## Security & Privacy

### Data carried

The request carries one subject identifier and the replacement values of the members being changed; the response carries the realized entry. Context paths and resource qualifiers can reveal organizational structure, and a capability change can reveal a change in a person's standing. A producer **MUST NOT** place in `label`, `reason` or `ext` anything it would not be comfortable signing and having retained, and **SHOULD NOT** put personal data there. The smallest payload is `subject` plus the one member being changed.

Four replacements are privilege **increases** that warrant at least the gate of the original grant: clearing `expiresAt` (a time-boxed grant becomes permanent), setting `capabilities` to `ceiling` (the entry returns to its role's full ceiling), setting `keys` to `all` (every key its act scope covers), and widening `approve` or `approveCapabilities` (a subject able to approve can ratify operations it could not authorize). Each is spelt as an explicit value rather than as the removal of a filter, so an increase is always visible in the payload and no serializer behaviour — dropping a null, omitting an empty list — can produce one.

An amendment sent without `expectedVersion` is applied to the entry as it stands, whatever has happened to it since its producer read it. Where the replacement restates something read — a whole `capabilities` list re-sent to change one grant in it — it can silently undo a change made in between, including a removal made as a compromise response, and re-write the removed authority under the amending party's name. That is why a producer computing an amendment from a read **SHOULD** send it. A `versionConflict` refusal discloses the current entry, and so is returned only to a party already established as entitled to amend the entry as it stands (consumer item 12).

### Correlation

The maintainer learns who amended which entry and how; an intermediary without transport confidentiality learns the same and can join the subject across tasks on its VID. `threadId` joins request to response. A sequence of amendments to one subject is, by design, correlatable at the maintainer — it is the entry's history.

### Retention

An accepted amendment is **durable** evidence, retained for at least the life of the entry and any audit obligation over it. A reduction especially: it is the record that authority was withdrawn, and an auditor reconstructing an incident needs it distinct from a cosmetic change. The duplicate-execution record is bounded by the acceptance window `issuedAt` supplies.

### Consent/purpose

The data is collected to change and enforce an access-control decision and attribute the change. It **SHOULD NOT** be reused beyond that purpose. Whether a given amendment needs an approval or a step-up is the maintainer's policy and is not declared here.
