---
slug: acl/grant
version: "0.5"
title: ACL — Grant
summary: A granting authority adds a subject to an access-control list, as an ordinary entry or as a delegation acting for it, with a role, explicit act and purpose scopes, and optionally an approve scope, capabilities, a permission to re-delegate and a claim deadline.
status: draft
targetFrameworkVersion: "0.8.0"
category: access-control
keywords:
  - acl
  - access-control
  - authorization
  - role
  - capability
  - delegation
  - grant
  - purpose
parties:
  - role: Granting authority
    requirement: REQUIRED
    member: issuer
  - role: ACL maintainer
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: REQUIRED
  rationale: A grant is the evidentiary record every later authorization decision is read from. It may be replayed by an auditor, corroborated by a downstream service, or relied on after the original transport has closed, and the bound it is evaluated against is the granter's authority — which the maintainer can only attribute if the granter cannot repudiate the document.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: A replayed grant re-admits a subject that has since been revoked, or re-asserts capabilities its granter has since lost. Only the duplicate-execution record of SPEC §7.2 item 11 stops the second execution, and that record is bounded by the acceptance window this member supplies.
sideEffects:
  level: mutating
  rationale: "Adds a subject to the ACL with a role, act scope, and optional approve scope and capabilities; recoverable via acl/revoke."
retryClass: harmless
consequences:
  - The subject can act wherever `act` reaches, with the effective capability set, from the next authorization decision.
  - A non-none `approve` lets the subject ratify other parties' actions — including actions it cannot perform itself.
  - An additive capability is held outside the role's ceiling and survives a later role change only if re-granted.
  - A delegation (`delegator`) holds, at every use, no more than the granter's entry holds then; an ordinary entry stands when the granter later narrows, and is transferred to an adopting administrator or suspended when the granter departs.
  - An entry with `claimBy` confers nothing past that instant unless its subject rotates it with acl/swap-key first.
  - The subject may use content it reads for the purposes `purposes` grants — `any` never including `modelTraining` — and every such read is audited with the purpose it named.
exposure:
  discloses: none
  ingests: metadata
  actsAsSubject: false
  rationale: The request carries a subject identifier and the authority to be held; the response echoes the realized entry back to its granter and discloses nothing about any other subject.
retention:
  class: durable
  rationale: The accepted document is the evidentiary record of the grant and of the entry that wrote it; deleting it removes the only attributable account of why the subject holds what it holds.
subjectPath: /entry/subject
errorCodes:
  - code: acl/grant:roleNotRecognized
    meaning: The role string is not part of the ACL maintainer's role vocabulary.
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      properties:
        offendingRole: { type: string }
        knownRoles:
          type: array
          items: { type: string }
  - code: acl/grant:invalidActScope
    meaning: The act or approve scope cannot be held at this maintainer — it names a context the maintainer does not hold, or uses the `contexts` shape at a maintainer that has no contexts. (An empty `contexts` list never reaches this check; the schema refuses it.)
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
  - code: acl/grant:unknownCapability
    meaning: A capability in `capabilities` or `approveCapabilities` is not in the maintainer's capability registry. It is refused, never treated as granted and never silently dropped.
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      required: [capabilities]
      properties:
        capabilities:
          type: array
          items: { type: string }
  - code: acl/grant:capabilityOutsideCeiling
    meaning: A non-additive capability lies outside the ceiling of the entry's role. The grant is refused rather than accepted with the capability omitted; the author revisits the role.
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
  - code: acl/grant:additiveRequiresUnrestricted
    meaning: The entry carries an `additive` capability and the granting authority does not hold unrestricted act authority (`act` of `all`).
    retryable: false
  - code: acl/grant:additiveWithinCeiling
    meaning: A capability is marked `additive` although the role's ceiling already includes it. The flag would let an ordinary capability survive a later role change, so it is refused.
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      required: [capabilities]
      properties:
        capabilities:
          type: array
          items: { type: string }
  - code: acl/grant:approveWiderThanGranter
    meaning: The entry's approve scope or approvable capabilities exceed what the granting authority may itself approve.
    retryable: false
  - code: acl/grant:delegationExceedsGranter
    meaning: The entry would hold authority the granting authority does not hold — on act scope, a capability or its qualifier, the key filter, or expiry — evaluated against the granter's stored entry.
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
  - code: acl/grant:purposeOutsideDelegator
    meaning: The entry's `purposes` are wider than the granting authority's own — `any` from a granter holding a list, a purpose the granter's list does not name, or `modelTraining` from a granter whose list does not name it (`any` never includes it). Evaluated against the granter's stored entry.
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
          description: The requested purposes the granter does not hold, or `["any"]` where the request asked for `any`.
  - code: acl/grant:purposeRefused
    meaning: The maintainer's policy does not permit granting a requested purpose (for example `modelTraining` on memory). Refused when the grant is written, naming the purpose — never resolved by writing the entry without it.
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
  - code: acl/grant:delegatorNotGranter
    meaning: The entry names a `delegator` other than the granting authority itself. A granter can only write a delegation that acts for it.
    retryable: false
  - code: acl/grant:redelegationNotPermitted
    meaning: The entry is a delegation and the granter's own entry is itself a delegation that does not state `redelegate` as `true` (VTI-ACL-073).
    retryable: false
  - code: acl/grant:writerUnclaimed
    meaning: The granting authority's own entry still carries a `claimBy` bootstrap claim deadline, so it may write no entry for another subject until it has rotated with acl/swap-key (VTI-ACL-053, VTI-CLT-014).
    retryable: false
  - code: acl/grant:invalidClaimBy
    meaning: The entry's `claimBy` is not earlier than its `expiresAt`, or is not in the future.
    retryable: false
  - code: acl/grant:subjectRevoked
    meaning: The subject was revoked within a scope this grant would reach, and the maintainer holds a revocation record for it (VTI-ACL-086). A maintainer that keeps no revocation records never returns it. Only a separate, audited lift of the record (acl/lift-revocation) clears it; nothing in a grant does.
    retryable: false
related:
  - acl/swap-key
  - acl/lift-revocation
  - acl/update
  - acl/revoke
  - acl/change-role
  - acl/show
  - acl/list
  - vtc/roles/define
---

## Abstract

The **ACL — Grant** Trust Task adds a subject to an access-control list. The *granting authority* declares to the *ACL maintainer* the *AclEntry* the maintainer should hold for the subject; the maintainer applies its own policy, bounds the entry by the granter's own authority, and — if it accepts — holds the realized entry and keeps the document as the evidentiary record.

Version 0.5 re-points the task at [AclEntry 0.5](../../_shared/0.5/acl-entry.schema.json) and takes an **`AclEntryIntent`** — the entry without the members only the maintainer writes. It lets the granter say three things 0.4 could not:

- **Whether the entry is a delegation.** 0.4 read every grant as a delegation, bounded at every use by its granter (`delegatedBy`). The VTI specification distinguishes an **ordinary entry**, bounded by its writer when it is written (VTI-ACL-053), from a **delegation**, which acts for its writer and holds, at every use, no more than the writer's entry holds then (VTI-ACL-071). The granter marks a delegation by naming itself as `delegator`; an ordinary entry names none ([CONVENTIONS §9](../../_shared/0.5/CONVENTIONS.md)).
- **Whether a delegation may delegate onward**, with `redelegate` — absent means it may not (VTI-ACL-073).
- **A bootstrap claim window**, with `claimBy` beside `expiresAt` (VTI-CLT-014): the subject must rotate onto an identifier its client minted ([`acl/swap-key`](../../swap-key/0.3/spec.md)) by then, or the entry confers nothing, and until it has, the entry can write for nobody else ([CONVENTIONS §14](../../_shared/0.5/CONVENTIONS.md)).

The maintainer records the entry that wrote the new entry as its `writer`, so that if the granter later departs, the maintainer can find the entry and transfer it to an adopting administrator or suspend it ([CONVENTIONS §15](../../_shared/0.5/CONVENTIONS.md)).

Version 0.4 added one error code, **`subjectRevoked`**. A maintainer that keeps a revocation record for each subject it revokes (VTI-ACL-083 – 089 of the VTI specification) refuses a grant that would give a revoked subject authority within the scope it was revoked from — a new entry, a re-assertion that widens an existing one, or the successor of a hand-off — rather than re-enrol it silently. The record is cleared only by [`acl/lift-revocation`](../../lift-revocation/0.2/spec.md).

Version 0.3 re-pointed the task at [AclEntry 0.3](../../_shared/0.3/acl-entry.schema.json), which added one REQUIRED axis: **`purposes`**, what the subject may use content it reads *for* — `any`, or a non-empty list of purposes (VTI-ACL-100 – 110 of the VTI specification). A purpose-bound read (agent memory, a data room record opened for the principal) names its purpose; the maintainer refuses one the entry does not grant and audits the purpose of every one. `any` never grants `modelTraining`.

Version 0.2 re-pointed the task at [AclEntry 0.2](../../_shared/0.2/acl-entry.schema.json). The change that motivated it was that **every element of authority is stated rather than inferred**. 0.1's `scopes` list meant "everywhere" for one role and "nowhere" for another when empty, depending on a maintainer convention the document did not carry; 0.2 replaced it with an explicit `act` scope (`all`, `none`, or a non-empty list of contexts), and replaced 0.1's `approve {all, scopes}` with the same explicit shape and 0.1's `allowedKeys` (absent meant every key) with an explicit, REQUIRED `keys` scope. It added capability-level authority — a narrowed, optionally resource-qualified capability set bounded by the role's ceiling, and a separate set of capabilities the subject may approve — and recorded the granter the entry was delegated from.

The task is **idempotent**: re-emitting an identical grant against an unchanged ACL produces no state change. It does not change roles ([`acl/change-role`](../../change-role/0.3/spec.md)), does not amend ([`acl/update`](../../update/0.6/spec.md)) and does not narrow ([`acl/revoke`](../../revoke/0.4/spec.md)). Role and capability vocabularies are opaque to this family; each maintainer publishes its own (the [`vtc/roles`](../../../vtc/roles/list/0.1/spec.md) family is one).

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.8.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)). It supersedes [`acl/grant/0.4`](../0.4/spec.md). It does **not** extend it: the request carries an `AclEntryIntent`, which refuses the maintainer-populated members 0.4 told a consumer to ignore, and the response carries an [AclEntry 0.5](../../_shared/0.5/acl-entry.schema.json), with a REQUIRED `version` and a `suspension` a 0.4 reader would not know confers nothing. Its rules for writers and departures follow the VTI specification (VTI-ACL-074 – 079).

## Changes from 0.4

- The request's `entry` is an [`AclEntryIntent`](../../_shared/0.5/acl-entry.schema.json): the entry without `version`, `writer`, `suspension` and the provenance members, which the schema now refuses rather than a consumer ignoring them.
- `delegator` replaces `delegatedBy`, and is the granter's to state: present (and equal to the granter) for a delegation, absent for an ordinary entry. An ordinary entry is bounded by the granter only when it is written (consumer items 4 and 9).
- `redelegate`, the permission to re-delegate, absent meaning not permitted; `claimBy`, the bootstrap claim deadline. Producer items 5 – 6, consumer items 12 – 14.
- The response is an [AclEntry 0.5](../../_shared/0.5/acl-entry.schema.json), with `version` and `writer`.
- Error codes `delegatorNotGranter`, `redelegationNotPermitted`, `writerUnclaimed` and `invalidClaimBy`; `delegationExceedsGranter` names the `stepUp` and `redelegate` axes too.
- Targets framework 0.8.0.

## Changes from 0.3 to 0.4

- One error code, `subjectRevoked`, and consumer item 11, which says when it is returned. No member of the payload or the response changes, and every 0.3 error code is kept, so 0.4 declares `extends: "0.3"`.

## Changes from 0.2 to 0.3

- The entry is [AclEntry 0.3](../../_shared/0.3/acl-entry.schema.json): `purposes` is REQUIRED — `{"scope": "any"}` or `{"scope": "listed", "purposes": [...]}` with at least one purpose, each a name registered in the VTI specification's purpose registry or an absolute IRI. No other member changes.
- Two error codes: `purposeOutsideDelegator`, for purposes wider than the granter's own, and `purposeRefused`, for a purpose the maintainer's policy will not grant.
- This is a new version rather than an extension of 0.2 (no `extends`): a member that is REQUIRED on the entry cannot be added to a version a 0.2 consumer still reads.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **producer** (the granting authority) **MUST**:

1. Emit a *Trust Task document* whose `type` is `https://trusttasks.org/spec/acl/grant/0.5`, with itself as `issuer` and the ACL maintainer as `recipient`, carrying a `proof` ([SPEC §4.7](/SPEC.md#47-proof)) and an `issuedAt`.
2. State `payload.entry.act` explicitly. It **MUST NOT** rely on any member's absence to confer authority, and **SHOULD** state `approve: {"scope": "none"}` rather than omit `approve` where it means none.
3. State `keys` and `capabilities` explicitly, and state `approveCapabilities` wherever the subject is meant to approve anything — its absence means none.
4. State `purposes` explicitly. A producer granting to a software agent **SHOULD** list the purposes the agent's task needs rather than state `any` (VTI-VTA-044), and **MUST NOT** expect `any` to grant `modelTraining`.
5. State `delegator`, equal to its own `issuer`, when the entry is to act *for* it — its own software agent, device or assistant — so that the entry holds no more than the producer holds at every use; and omit it for an ordinary administrative grant, which stands when the producer later narrows. It **MUST NOT** state `redelegate: true` unless it means the delegate to delegate onward.
6. When enrolling a bootstrap identifier that will rotate (VTI-CLT-014), state `claimBy` — a short window, earlier than `expiresAt` — beside the grant's full `expiresAt`. When the subject will not rotate, it **SHOULD** omit `claimBy` and state a short `expiresAt` instead.

A conforming **consumer** (the ACL maintainer) **MUST**, in addition to validating the document and verifying the `proof`:

1. Refuse an unrecognised role with `roleNotRecognized`. It **MUST NOT** fall back to a default role.
2. Refuse an `act` or `approve` scope it cannot hold with `invalidActScope`. An entry with no `act`, `keys`, `capabilities` or `purposes`, or with an empty `contexts`, `keys`, `grants` or `purposes` list, is refused at validation (`malformedRequest`) and is never read as unrestricted or as none.
3. Refuse an unrecognised capability with `unknownCapability`; refuse a non-additive capability outside the role's ceiling with `capabilityOutsideCeiling`; refuse an `additive` capability the ceiling already includes with `additiveWithinCeiling`. None of these is resolved by accepting the grant and dropping the capability.
4. Evaluate the entry against the **granter's stored entry** — never against a token or credential summarising it — and refuse the grant of a granter with no live entry, or whose entry is suspended, with `permissionDenied`. The resulting entry **MUST NOT** exceed the granter on any axis ([CONVENTIONS §9](../../_shared/0.5/CONVENTIONS.md)): an additive capability without unrestricted granter act authority is `additiveRequiresUnrestricted`; an approve scope or approvable set wider than the granter's own is `approveWiderThanGranter`; act scope, capabilities and qualifiers, keys, expiry, a step-up requirement less strict than the granter's, or `redelegate: true` from a granter whose entry does not state it, is `delegationExceedsGranter`; purposes beyond the granter's — `any` from a list, an unlisted purpose, or `modelTraining` the granter's own list does not name — is `purposeOutsideDelegator`; a role above the granter's is `permissionDenied`.
5. Refuse a grant whose subject is the granter itself with `permissionDenied`.
6. Refuse a purpose its policy will not grant with `purposeRefused`, naming it. It **MUST NOT** accept the grant with the purpose removed (VTI-ACL-108). It **MUST NOT** treat `any` as granting `modelTraining`, nor a purpose it does not recognise as equal to any other (VTI-ACL-105, VTI-ACL-109).
7. Where the subject already exists with a different role, refuse with `permissionDenied` and `details.reason` indicating that role changes use [`acl/change-role`](../../change-role/0.3/spec.md). Where it exists with the same role, the grant is an idempotent re-assertion or, if it widens, is handled as [`acl/update/0.6`](../../update/0.6/spec.md) would handle it; a grant **MUST NOT** narrow an existing entry.
8. Populate `version`, `writer` (the granter's entry, by its subject), `createdAt` and `createdBy` itself, and return the realized entry. A producer cannot supply them: the schema refuses them. On an existing entry (item 7) it **MUST NOT** change `writer`, `delegator`, `createdAt` or `createdBy`: only a transfer changes who an entry stands on (VTI-ACL-074).
9. Where the entry names a `delegator`, hold it, at **every** authorization decision under it, to no more than the delegating entry holds at that moment, and to nothing while the delegating entry is not live, is suspended or is past an uncleared `claimBy` (VTI-ACL-071). Where it names none, it is an ordinary entry: it **MUST NOT** be withdrawn or narrowed because the granter later narrows, and it **MUST** be transferred to an adopting entry or suspended when the granter departs ([CONVENTIONS §15](../../_shared/0.5/CONVENTIONS.md)). Either way the maintainer records the granter as the entry's `writer`.
10. On acceptance, persist the document as the evidentiary record of the grant.
11. Where it keeps revocation records, refuse with `subjectRevoked` any grant that would leave the subject holding an entry whose reach overlaps the subject's revoked scope: a new entry, a re-assertion under item 7 that widens an existing one, or the successor written by a hand-off the maintainer supports. Two scopes overlap where either is `all` or a context of one is the same as, an ancestor of, or a descendant of a context of the other. The refusal **MUST** be checked in the same atomic step as the write it refuses, **MUST** be audited, and **MUST NOT** disclose the revoked scope outside the granter's act scope, the revoking party or the time. No member of this task lifts a record ([`acl/lift-revocation`](../../lift-revocation/0.2/spec.md) does, separately).
12. Refuse a `delegator` other than the granter itself with `delegatorNotGranter`, and a delegation by a granter whose own entry is a delegation not stating `redelegate: true` with `redelegationNotPermitted` (VTI-ACL-073).
13. Refuse the grant with `writerUnclaimed` where the granter's own entry still carries `claimBy` (the subject is then another party, since item 5 refuses a grant to the granter itself), so that an unclaimed bootstrap identifier writes nothing that could outlive its claim window (VTI-ACL-053). 
14. Refuse a `claimBy` not earlier than `expiresAt`, or not in the future, with `invalidClaimBy`. Treat an entry past an uncleared `claimBy` as conferring no authority (VTI-ACL-004), and its lapse as a departure ([CONVENTIONS §14](../../_shared/0.5/CONVENTIONS.md)). It **MUST NOT** clear or move `claimBy` by any task but [`acl/swap-key`](../../swap-key/0.3/spec.md).

The retry class ([SPEC §7.3](/SPEC.md#73-specification-requirements) item 25) is `harmless`: an entry is held once per subject, so repeating a grant that took effect re-asserts the same entry (item 7) and leaves no second one. That holds only while nothing else has changed the entry. A producer whose answer was lost **SHOULD** read the entry with [`acl/show`](../../show/0.5/spec.md) before granting again in a new document, since a grant repeated after a revocation admits the subject again.

## Authorization

**Authority: the granting authority's own stored entry, as a ceiling.** A grant hands the subject part of what the granter itself holds — as an ordinary entry, bounded when it is written, or as a delegation, bounded at every use — so what entitles the producer to the outcome is that every element of the requested entry is contained in the granter's live entry: its role is not above the granter's, its act scope is within the granter's, each capability is held by the granter at a qualifier at least as wide, its approve scope and approvable capabilities are within the granter's own, its purposes are within the granter's own, its keys and expiry are no wider, its step-up requirement is no weaker and it permits no re-delegation the granter's entry does not. An additive capability additionally requires the granter to hold unrestricted act authority, and a granter whose own entry still awaits its claim may grant nothing. Conformance items 4, 5, 12 and 13 enforce this.

The maintainer's own role model then bounds the result a second time: the requested entry must fit inside its role's ceiling (item 3). The two bounds are independent — a granter may hold a capability the subject's role does not admit, and a role may admit a capability the granter does not hold — and the grant is accepted only where both admit it.

The `proof` establishes *who* asked and that the entry is *unaltered* ([SPEC §7.2 item 10](/SPEC.md#72-consumer-requirements)). It is what lets the maintainer look up the granter's stored entry and record it as the entry's `writer` (and, for a delegation, check that `delegator` names it); it is not itself the authorization. Maintainers commonly require more than a single authorized granter for some grants — granting an authority-conferring capability, or approve authority — and may route such a grant through an approval before it executes. That is the maintainer's policy; this specification describes what the grant assumes and does not require any such gate.

## Definitions

* **Granting authority.** The party invoking the grant; identified by `issuer`.
* **ACL maintainer.** The party that holds and enforces the access-control list; identified by `recipient`.
* **Subject.** The party being granted access; `payload.entry.subject`.
* **Role.** An opaque string naming a **ceiling** — the most an entry with that role may hold. It never grants anything itself.
* **Act scope** (`act`). Where the subject may make a change: `all`, `none`, or a non-empty list of contexts (and their descendants).
* **Approve scope** (`approve`). Where the subject may ratify a change made by someone else; same three shapes, independent of `act`; absent means none.
* **Capability.** One administrative power in the maintainer's registry, optionally **qualified** by a resource. `capabilities` states `ceiling` (the role's full ceiling), `none`, or a listed set that narrows the ceiling. An **additive** capability is one no role implies, held beside the role.
* **Approvable capabilities** (`approveCapabilities`). The capabilities the subject may approve an action needing, within its approve scope — `ceiling`, `none` or listed; absent means none.
* **Keys** (`keys`). The keys the subject may invoke a signing oracle on, within its act scope — `all`, `none` or listed.
* **Purposes** (`purposes`). What the subject may use content it reads for — `any` (every purpose but `modelTraining`) or a listed set. A **purpose-bound operation** — one that discloses content held for the principal, including a refusal that carries it — names its purpose, and the maintainer refuses and audits accordingly ([CONVENTIONS §12](../../_shared/0.5/CONVENTIONS.md)).
* **Ordinary entry.** An entry that names no `delegator`: bounded by its writer when written, and transferred or suspended when the writer departs.
* **Delegation** (`delegator`). An entry that acts for its writer, named as `delegator`, and holds at every use no more than the writer's entry then holds. **Re-delegation** — a delegation written under a delegation — requires the delegating entry's `redelegate: true`.
* **Writer** (`writer`). The entry that wrote the entry, by its subject, followed through rotation; recorded by the maintainer.
* **Claim deadline** (`claimBy`). The instant by which an enrolled bootstrap identifier must rotate, or its entry confers nothing.
* **Least-privilege approver.** An entry with `act: {scope: none}` and an approve scope other than none.

## Request

The granting authority sends the ACL maintainer a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### A context administrator at a key-holding maintainer

A super-administrator of a VTA-style maintainer makes Alice an administrator of one context. `capabilities` is `ceiling`, so Alice holds the full ceiling of the `admin` role — within `ctx/payments` only — and may use every key that context reaches. She approves nothing.

```json
{
  "id": "urn:uuid:4f3c9e2a-1b81-4d3e-9b51-7a3c89e3d1f2",
  "type": "https://trusttasks.org/spec/acl/grant/0.5#request",
  "issuer": "did:web:root-admin.example",
  "recipient": "did:web:vta.example",
  "issuedAt": "2026-10-02T10:00:00Z",
  "payload": {
    "entry": {
      "subject": "did:web:alice.example",
      "role": "admin",
      "act": { "scope": "contexts", "contexts": ["ctx/payments"] },
      "keys": { "scope": "all" },
      "purposes": { "scope": "any" },
      "capabilities": { "scope": "ceiling" },
      "approve": { "scope": "none" },
      "label": "Alice — payments context admin"
    },
    "reason": "Owns the payments integration."
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:web:root-admin.example#key-1",
    "created": "2026-10-02T10:00:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z3kgExampleProofValue"
  }
}
```

### A qualified, narrowed role at a community maintainer

A community administrator of a VTC-style maintainer (which has no contexts, so states `act` as `all` or `none`) makes Bob a repository manager for one git namespace. `capabilities` is `listed`, so it narrows the `repo-manager` ceiling to exactly these qualified grants; `keys` is `none` because the community operates no signing oracle for him. Bob may approve the same capability at the same qualifier.

```json
{
  "id": "urn:uuid:8a91c7b3-2e62-4a91-a3a4-9d61b75e2f01",
  "type": "https://trusttasks.org/spec/acl/grant/0.5#request",
  "issuer": "did:web:carol.example",
  "recipient": "did:web:community.example",
  "issuedAt": "2026-10-02T10:05:00Z",
  "payload": {
    "entry": {
      "subject": "did:web:bob.example",
      "role": "repo-manager",
      "act": { "scope": "all" },
      "keys": { "scope": "none" },
      "purposes": { "scope": "any" },
      "capabilities": {
        "scope": "listed",
        "grants": [{ "capability": "git.repo.manage", "resource": "git-ns:github.com/acme" }]
      },
      "approve": { "scope": "all" },
      "approveCapabilities": {
        "scope": "listed",
        "grants": [{ "capability": "git.repo.manage", "resource": "git-ns:github.com/acme" }]
      },
      "expiresAt": "2027-04-02T00:00:00Z"
    }
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:web:carol.example#key-1",
    "created": "2026-10-02T10:05:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z4rTExampleProofValue"
  }
}
```

### A least-privilege approver

Dana may approve vetter grants and may initiate nothing: `act` is `none`, `capabilities` and `keys` are `none`, and the approve axis names what she may ratify.

```json
{
  "id": "urn:uuid:c1d2e3f4-5a6b-4c7d-8e9f-0a1b2c3d4e5f",
  "type": "https://trusttasks.org/spec/acl/grant/0.5#request",
  "issuer": "did:web:carol.example",
  "recipient": "did:web:community.example",
  "issuedAt": "2026-10-02T10:10:00Z",
  "payload": {
    "entry": {
      "subject": "did:web:dana.example",
      "role": "approver",
      "act": { "scope": "none" },
      "keys": { "scope": "none" },
      "purposes": { "scope": "any" },
      "capabilities": { "scope": "none" },
      "approve": { "scope": "all" },
      "approveCapabilities": {
        "scope": "listed",
        "grants": [{ "capability": "vtc.vetting.manage" }]
      }
    }
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:web:carol.example#key-1",
    "created": "2026-10-02T10:10:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z5aBExampleProofValue"
  }
}
```

### Enrolling a client that will rotate

An administrator enrols a new client's bootstrap identifier with a one-hour claim window and a ninety-day life. Until the client rotates onto a key it minted ([`acl/swap-key`](../../swap-key/0.3/spec.md)), the entry can write nothing for anyone else; if it has not rotated by `claimBy`, the entry confers nothing at all.

```json
{
  "id": "urn:uuid:3e8b5d2a-6c41-4f0e-9a7d-1b2c3d4e5f60",
  "type": "https://trusttasks.org/spec/acl/grant/0.5#request",
  "issuer": "did:web:root-admin.example",
  "recipient": "did:web:vta.example",
  "issuedAt": "2026-10-02T10:20:00Z",
  "payload": {
    "entry": {
      "subject": "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK",
      "role": "application",
      "act": { "scope": "contexts", "contexts": ["ctx/payments"] },
      "keys": { "scope": "none" },
      "purposes": { "scope": "listed", "purposes": ["taskExecution"] },
      "capabilities": { "scope": "ceiling" },
      "claimBy": "2026-10-02T11:20:00Z",
      "expiresAt": "2026-12-31T00:00:00Z",
      "label": "Payments reconciler"
    }
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:web:root-admin.example#key-1",
    "created": "2026-10-02T10:20:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z7cdExampleProofValue"
  }
}
```

### A delegation to the granter's own assistant

Alice grants her assistant authority to act for her in one context. She names herself as `delegator`, so the assistant holds, at every use, no more than Alice's own entry holds then — if Alice is narrowed, so is the assistant, at once — and it may not delegate onward.

```json
{
  "id": "urn:uuid:4f9c6e3b-7d52-4a1f-8b8e-2c3d4e5f6a71",
  "type": "https://trusttasks.org/spec/acl/grant/0.5#request",
  "issuer": "did:web:alice.example",
  "recipient": "did:web:vta.example",
  "issuedAt": "2026-10-02T10:30:00Z",
  "payload": {
    "entry": {
      "subject": "did:key:z6MkpTHR8VNsBxYAAWHut2Geadd9jSwuBV8xRoAnwWsdvktH",
      "role": "initiator",
      "act": { "scope": "contexts", "contexts": ["ctx/payments"] },
      "keys": { "scope": "none" },
      "purposes": { "scope": "listed", "purposes": ["taskExecution"] },
      "capabilities": { "scope": "listed", "grants": [{ "capability": "payments.read" }] },
      "approve": { "scope": "none" },
      "delegator": "did:web:alice.example",
      "expiresAt": "2026-11-02T00:00:00Z",
      "label": "Alice's assistant"
    }
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:web:alice.example#key-1",
    "created": "2026-10-02T10:30:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z8deExampleProofValue"
  }
}
```

## Response

The ACL maintainer answers with a document of type `https://trusttasks.org/spec/acl/grant/0.5#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json).

* `entry` — the canonical AclEntry the maintainer now holds, with `version`, `writer`, `createdAt` and `createdBy` populated. The granting authority **SHOULD** treat it as the authoritative post-state, since the maintainer applies its own clock and may normalize fields.

Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)), not the `#response` variant.

### Successful grant

Response to the first request example:

```json
{
  "id": "urn:uuid:5e3c9e2a-1b81-4d3e-9b51-7a3c89e3d1f3",
  "type": "https://trusttasks.org/spec/acl/grant/0.5#response",
  "threadId": "urn:uuid:4f3c9e2a-1b81-4d3e-9b51-7a3c89e3d1f2",
  "issuer": "did:web:vta.example",
  "recipient": "did:web:root-admin.example",
  "issuedAt": "2026-10-02T10:00:01Z",
  "payload": {
    "entry": {
      "subject": "did:web:alice.example",
      "role": "admin",
      "act": { "scope": "contexts", "contexts": ["ctx/payments"] },
      "keys": { "scope": "all" },
      "purposes": { "scope": "any" },
      "capabilities": { "scope": "ceiling" },
      "approve": { "scope": "none" },
      "label": "Alice — payments context admin",
      "writer": "did:web:root-admin.example",
      "createdAt": "2026-10-02T10:00:01Z",
      "createdBy": "did:web:root-admin.example",
      "version": 41
    }
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:web:vta.example#key-1",
    "created": "2026-10-02T10:00:01Z",
    "proofPurpose": "authentication",
    "proofValue": "z6abExampleProofValue"
  }
}
```

### Refused: a capability outside the role's ceiling

Had the second request named `vtc.policy.admin` for a `repo-manager`, the maintainer would refuse the whole grant rather than accept it without the capability:

```json
{
  "id": "urn:uuid:9b02d8c4-3f73-4b02-b4b5-ae72c86f3012",
  "type": "https://trusttasks.org/spec/trust-task-error/0.6",
  "threadId": "urn:uuid:8a91c7b3-2e62-4a91-a3a4-9d61b75e2f01",
  "issuer": "did:web:community.example",
  "recipient": "did:web:carol.example",
  "issuedAt": "2026-10-02T10:05:01Z",
  "payload": {
    "code": "acl/grant:capabilityOutsideCeiling",
    "message": "vtc.policy.admin is not within the repo-manager role's ceiling.",
    "retryable": false,
    "details": {
      "role": "repo-manager",
      "capabilities": ["vtc.policy.admin"]
    }
  }
}
```

## Security & Privacy

### Data carried

The request carries one subject identifier and the authority that subject is to hold: a role, act and approve scopes, capabilities with their resource qualifiers, a key filter, an expiry, a claim deadline, whether the entry is the granter's delegation and may delegate onward, and an optional label and reason. Resource qualifiers and context paths can reveal organizational structure (which repositories, which payment contexts exist), and a role or capability can reveal a person's position in a regulated or sensitive community. A producer **MUST NOT** place in `label`, `reason` or `ext` anything it would not be comfortable signing and having retained as evidence, and **SHOULD NOT** put personal data there at all. The smallest payload that answers the task is a subject, a role and an explicit `act`; everything else narrows or adds authority and is the producer's choice.

A delegation and an ordinary entry differ in what happens later, not in what they grant now, so the choice belongs to the granter, who knows whether the subject acts for it. A granter that writes an ordinary entry for its own agent leaves the agent's authority standing after the granter is narrowed; one that writes a delegation for a colleague makes the colleague's authority depend on the granter's own. A `claimBy` window bounds how long a bootstrap identifier, which crossed a channel outside the trust system (VTI-CLT-013), can be relied on before its client proves it holds a key it minted.

The explicit `act` is a security property of the wire, not a convenience. An encoding in which an empty list means "everywhere" for one role and "nowhere" for another cannot be read correctly without both members, so every call site is one omission away from inverting a grant. 0.2 makes the empty list a validation failure. The same reasoning makes `keys`, `capabilities` and `purposes` REQUIRED and explicit, and makes an absent `approve` or `approveCapabilities` mean none: in 0.1, a serializer that omitted an empty `allowedKeys` turned "no keys" into "every key"; in 0.2 no omission can widen a grant.

### Correlation

The ACL maintainer learns the subject, the granter and the authority conferred, and with `writer` and `delegator` it can reconstruct who stands behind every entry and the chain of delegation behind every delegation — which is the purpose of the members. An intermediary on a transport without confidentiality can observe the same, and can join the subject across tasks on the subject VID. A producer can reduce correlation by granting to a pairwise subject identifier where the maintainer permits; the granter's identifier is unavoidable, since the grant is bounded by the granter's authority. `threadId` joins a request to its response and nothing else.

### Retention

The accepted document is **durable** evidence: it is the record of who granted what to whom, and the maintainer re-reads it when the granter departs, to transfer or suspend the entry, and — for a delegation — at every use. A maintainer **SHOULD** retain it for at least the life of the entry and of any audit obligation over it. The refused document is retained as an audit record of the attempt, at the maintainer's discretion. The duplicate-execution record of [SPEC §7.2 item 11](/SPEC.md#72-consumer-requirements) is bounded by the acceptance window `issuedAt` supplies; a window of minutes is typical for an interactive grant.

### Consent/purpose

The data is collected to record and enforce an access-control decision and to attribute it to the authority that made it. It **SHOULD NOT** be reused for profiling the subject beyond that purpose. Whether a particular grant must be approved by additional parties, or must be preceded by a step-up, is the maintainer's policy and is not declared here.
