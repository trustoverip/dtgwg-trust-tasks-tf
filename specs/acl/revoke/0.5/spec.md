---
slug: acl/revoke
version: "0.5"
extends: "0.4"
title: ACL — Revoke
summary: A revoking party removes a subject's AclEntry, stating whether everything it wrote or stands behind passes to a named adopting administrator or is suspended — or narrows its act scope.
status: draft
targetFrameworkVersion: "0.8.0"
category: access-control
keywords:
  - acl
  - access-control
  - authorization
  - revocation
  - remove
  - departure
  - suspension
  - compromise
parties:
  - role: Revoking party
    requirement: REQUIRED
    member: issuer
  - role: ACL maintainer
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: REQUIRED
  rationale: A revocation is the evidentiary counterpart to a grant, and since 0.4 it also decides who answers for everything the revoked entry wrote; the maintainer, the former subject, the adopting administrator and any downstream party need to verify, after the fact, who withdrew the authority, who took it over and when.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: A revoke replayed after the subject has legitimately been granted again removes them a second time, and moves whatever they have since written to the adopter the stale copy names; nothing in the payload distinguishes the stale copy from a fresh instruction.
sideEffects:
  level: mutating
  rationale: "Removes an entry and transfers or suspends its dependants, or narrows its act scope; an entry is recoverable via acl/grant, a suspended dependant via acl/suspended/re-establish until its deadline."
retryClass: harmless
consequences:
  - The subject loses the revoked authority at its next authorization decision — not when a session or token expires.
  - A removal transfers every entry, delegation, appointment and record the removed entry stands behind to the adopting administrator the request names, or suspends it; a suspended one confers nothing, and is withdrawn unless re-established by its deadline.
  - A revocation stated as compromised suspends every dependant and transfers none.
exposure:
  discloses: metadata
  ingests: metadata
  actsAsSubject: false
  rationale: The request names one subject, the authority to withdraw and an adopting administrator; the response returns to the revoking party the narrowed entry or null, and the subjects and kinds of the removed entry's dependants with what was done to each.
retention:
  class: durable
  rationale: The accepted document is the record that authority ended and of who took over what the revoked entry stood behind — the counterpart an auditor reads beside the grant it cancels.
subjectPath: /subject
uncheckedRules:
  - member: "/$defs/DependantOutcome/properties/dependant"
    rule: "A dependant carries `subject`, `resource`, or both, as its `kind` requires."
    source: "Recipient"
  - member: "/$defs/DependantOutcome/properties/suspension"
    rule: "`suspension` is present exactly when `outcome` is `suspended`."
    source: "Recipient"
errorCodes:
  - code: acl/revoke:subjectNotPresent
    meaning: The subject named in the payload is not currently in the ACL.
    retryable: false
  - code: acl/revoke:dispositionRequired
    meaning: The entry has dependants and the removal states no `disposition` (and is not stated `compromised`). The maintainer never chooses an adopting entry the revoker did not name (VTI-ACL-076); the revoker restates the request with an adopting entry or with suspension.
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      properties:
        dependantCount:
          type: integer
          minimum: 1
  - code: acl/revoke:adopterNotEntry
    meaning: The `disposition` names an adopting subject that holds no live, unsuspended entry with an administrative role at this maintainer, or names the subject being revoked. Nothing is removed. A named adopter that holds such an entry but could not write a particular dependant is not refused; that dependant is suspended (`adopterIneligible`).
    retryable: false
  - code: acl/revoke:lastAuthorityProtected
    meaning: The revocation would leave the ACL with no party able to perform a privileged operation; the maintainer's policy forbids it.
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      properties:
        protectedRole: { type: string }
        remainingHolders:
          type: array
          items: { type: string }
  - code: acl/revoke:notNarrowing
    meaning: The stated act scope is not strictly narrower than the entry's stored act scope. Widening, or restating, is acl/update/0.6.
    retryable: false
  - code: acl/revoke:invalidActScope
    meaning: The stated act scope names a context the maintainer does not hold, or uses the `contexts` shape at a maintainer without contexts.
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      properties:
        offendingContexts:
          type: array
          items: { type: string }
related:
  - acl/grant
  - acl/update
  - acl/change-role
  - acl/change-act
  - acl/list
  - acl/suspended/list
  - acl/suspended/re-establish
  - acl/lift-revocation
---

## Abstract

The **ACL — Revoke** Trust Task removes a subject's entry from an access-control list, or narrows the entry's act scope. Version 0.5 operates on [AclEntry 0.6](../../_shared/0.6/acl-entry.schema.json); like 0.4, it makes a removal answer for everything the removed entry stands behind:

1. **Removal** — `revocation: {"kind": "entry", "disposition": ...}`. The entry is gone, and so is the removed administrator's word behind anything it wrote. Its **dependants** — every entry it wrote or is the delegator of, the grants it wrote on other entries, the appointments and group bindings naming it, and the records making it the creator or owner of an object ([CONVENTIONS §15](../../_shared/0.6/CONVENTIONS.md)) — are, in the same atomic operation, either **transferred** to an adopting administrator the request names, or **suspended**.
2. **Removal of a compromised entry** — the same, with `compromised: true`. Every dependant is suspended and none transferred, whatever adopter the request names: an attacker's writes and the administrator's own cannot be told apart at the moment of revocation, so each is examined before anyone stands behind it again.
3. **Act-scope narrowing** — `revocation: {"kind": "act", "act": <AuthorityScope>}`. The entry stays with the stated, strictly narrower act scope. A narrowing is not a departure and touches no dependant. Taking contexts away and giving others in the same step is a move, made by [`acl/change-act/0.1`](../../change-act/0.1/spec.md); so is any change of the one context of an entry outside a service that holds `context-secrets-release` or `context-messaging-release`.
4. **Self-revocation** — any of the above with `issuer == payload.subject`, under the maintainer's self-revoke policy. Leaving is a departure like any other: the departing administrator states who takes over.

The maintainer never chooses an adopter: a removal of an entry with dependants that states no disposition is refused (`dispositionRequired`). A suspended dependant confers nothing; it is disclosed to the administrators who cover it ([`acl/suspended/list/0.2`](../../suspended/list/0.2/spec.md)), and is withdrawn unless an administrator who could write it now re-establishes it by its deadline ([`acl/suspended/re-establish/0.1`](../../suspended/re-establish/0.1/spec.md)).

Reductions of the other axes — capabilities, approvable capabilities, approve scope, keys, purposes — are not revocations in this task's vocabulary; they are carried by [`acl/update/0.6`](../../update/0.6/spec.md), which treats each as a privilege reduction with the same audit and immediacy obligations.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.8.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)). It supersedes and extends [`acl/revoke/0.4`](../0.4/spec.md), which superseded [`acl/revoke/0.3`](../0.3/spec.md) without extending it, because a 0.3 consumer would remove an entry with dependants and leave them standing. Its treatment of dependants follows the VTI specification (VTI-ACL-074 – 079).

## Changes from 0.4

- Entries are [AclEntry 0.6](../../_shared/0.6/acl-entry.schema.json), whose `suspension.cause` may be `removed` — the entry's writer or delegator departed by being removed other than by a revocation, a lapse or a withdrawal: its context or identity was deleted, or it was a provisioning entry rolled over to another — or `authorityRemoved` — its writer was not removed, but lost the authority it wrote the entry under: its `service-owner` capability was removed, or it was moved to another context by [`acl/change-act/0.1`](../../change-act/0.1/spec.md) ([CONVENTIONS §15](../../_shared/0.6/CONVENTIONS.md) items 1 and 8). An act-scope narrowing of a suspended entry returns it with its suspension as stored, so the response's `entry` may carry that cause.
- This task never suspends with `removed` or `authorityRemoved`: a removal by this task is a revocation, and each suspension it makes is `revoked`, `compromised` or `adopterIneligible` (consumer item 6). Nothing else changes.
- `extends: "0.4"`: a consumer implementing 0.4 accepts 0.5 documents. `0.4` remains published. A maintainer answering a 0.4 request does not render a `removed` or `authorityRemoved` suspension with another cause ([CONVENTIONS §17](../../_shared/0.6/CONVENTIONS.md)).

## Changes from 0.3 to 0.4

- Entries are [AclEntry 0.5](../../_shared/0.5/acl-entry.schema.json) ([CONVENTIONS §16](../../_shared/0.5/CONVENTIONS.md)).
- A removal is a departure (VTI-ACL-074). `RevokeEntry` gains `disposition` — an adopting entry (`adopt`) or suspension (`suspend`) — and `compromised`. A removal of an entry with dependants that states neither is refused with the new code `dispositionRequired`; one naming an adopter that holds no administrative entry, with `adopterNotEntry`.
- The response reports each dependant and whether it was transferred or suspended (`dependants`), and the adopter (`adopter`).
- 0.3's consumer item 6, re-evaluating the entries whose `delegatedBy` was the subject, is replaced by the transfer or suspension of every dependant: an ordinary entry the subject wrote is no longer narrowed by its writer's narrowing, but is answered for by someone else when its writer departs ([CONVENTIONS §9, §15](../../_shared/0.5/CONVENTIONS.md)).
- Where the maintainer keeps revocation records, a removal writes one in the same atomic operation (consumer item 9; VTI-ACL-083).
- `subject` is bounded at 8192 characters. Targets framework 0.8.0.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **producer** (the revoking party):

1. **MUST**, when removing an entry it knows or can find to have dependants, state a `disposition`, or state `compromised: true`.
2. **MUST** state `compromised: true` when it is revoking the entry because its key, or its holder's account, is or may be compromised, and **SHOULD NOT** state it otherwise: it suspends work the node may depend on until another administrator re-establishes it.
3. **SHOULD** name as adopter an administrator who knows the departing administrator's writes and will answer for them, and **SHOULD** read what was suspended in the response and re-establish or let lapse each suspended dependant deliberately.

A conforming **consumer** (the ACL maintainer) **MUST**:

1. Confirm the revoking party is the subject (self-revocation) or a party entitled to modify the subject's entry — at a maintainer with hierarchical contexts, one whose act scope covers every context in the entry's act scope and approve scope; overlap is not enough. Otherwise respond with `permissionDenied`.
2. Respond with `subjectNotPresent` where the subject has no entry.
3. For a narrowing, refuse an act scope that is not strictly narrower than the stored one with `notNarrowing`, and one the maintainer cannot hold with `invalidActScope`. A narrowing changes no dependant and returns no `dependants`.
4. Refuse a revocation that would leave the ACL with no holder of a privileged role the maintainer's policy protects with `lastAuthorityProtected`. At a maintainer with unrestricted administrators, that count is of unrestricted administrators, and it covers removal and narrowing alike.
5. For a removal, determine the entry's dependants ([CONVENTIONS §15](../../_shared/0.6/CONVENTIONS.md) item 2). Where there are any, refuse the removal with `dispositionRequired` unless it states a `disposition` or `compromised: true` (VTI-ACL-076). Where `disposition` is `adopt`, refuse with `adopterNotEntry` unless `adopter` is the subject of a live, unsuspended entry, other than the revoked one, that holds an administrative role.
6. For a removal, in the **same atomic operation** as the removal (VTI-ACL-075):
   - where `compromised` is true, suspend every dependant with the cause `compromised`, whatever `disposition` states;
   - otherwise, where `disposition` is `adopt`, transfer to the adopting entry every dependant it could itself write at that moment under [CONVENTIONS §9](../../_shared/0.6/CONVENTIONS.md) — and, for a delegation, hold at that moment — making it the dependant's writer, delegator, appointer, creator or owner and changing nothing else; and suspend each other dependant with the cause `adopterIneligible`;
   - otherwise suspend every dependant with the cause `revoked`.
   
   Each suspension states the departed subject, `suspendedAt` and a `withdrawAfter` deadline no later than the end of the review period the maintainer states, which **SHOULD NOT** exceed thirty days, and no later than the dependant's own expiry (VTI-ACL-078). It **MUST NOT** choose an adopting entry the request did not state. Where it cannot record the transfer or suspension of every dependant, it **MUST NOT** remove the entry.
7. Apply the revocation, and every suspension, at the **next authorization decision** made under the affected entries (VTI-ACL-080). It **MUST NOT** defer the effect to the expiry of an existing session, token or cached decision.
8. Audit the removal and, separately, every transfer and suspension, naming the departed entry, the dependant and, for a transfer, the adopting entry (VTI-ACL-079).
9. Where it keeps revocation records, write one for the subject in the same atomic operation as the removal, carrying its revoked scope, the revoking party and the time, widening an existing record rather than narrowing it, and **MUST NOT** remove the entry where it cannot (VTI-ACL-083). A narrowing writes none.
10. On acceptance, persist the document as the evidentiary record and return the resulting state, with `dependants` listing every dependant of a removed entry and what was done with it.

A revocation that is one step of a sweep over a context is enumerated with [`acl/list/0.7`](../../list/0.7/spec.md) in the `subtree` direction; a sweep that cannot remove every entry it found reports itself incomplete and names the entries that remain, rather than reporting success. Each removal of a sweep is a departure and states its disposition; a sweep run because the context is compromised states `compromised: true` throughout.

A departure that no request directs a disposition for — an entry lapsing at its `expiresAt` or at an uncleared `claimBy`, a suspended dependant withdrawn at its deadline, or an entry the maintainer removes other than by revocation, as when its context or identity is deleted — is not made by this task; the maintainer suspends every dependant of it all the same ([CONVENTIONS §14, §15](../../_shared/0.6/CONVENTIONS.md)).

The retry class ([SPEC §7.3](/SPEC.md#73-specification-requirements) item 25) is `harmless`: a repeat of a removal that took effect finds no entry (`subjectNotPresent`), a repeat of a narrowing finds nothing to narrow (`notNarrowing`), and neither moves or suspends a dependant again. A producer whose answer was lost **SHOULD** read the entry with [`acl/show`](../../show/0.6/spec.md) before revoking again in a new document, since a revocation repeated after the subject was granted again removes the new entry; it reads what was suspended with [`acl/suspended/list`](../../suspended/list/0.2/spec.md).

## Authorization

**Authority: standing to modify the subject's entry, or being the subject.** A revocation is a modification of the entry, so what entitles the revoking party is that its own stored entry covers all of the entry it is revoking — every context the entry may act or approve in — or that it is the subject withdrawing its own authority. Conformance item 1 enforces this. Narrowing is bounded only from above: a party entitled to modify an entry may narrow it to anything narrower.

**Naming an adopter is not authority over the dependants.** The revoking party chooses who is asked to take the dependants over, but each transfer is bounded by the adopter's authority, not the revoker's: a dependant the adopter could not itself write at that moment is suspended (item 6). A revoker therefore cannot use a transfer to place authority under an administrator who could not have written it. The adopter is not asked: an administrator is answerable for what it could have written in its own scope, and a transfer changes nothing but whose word the dependant stands on.

`lastAuthorityProtected` is **not** an authorization check. It fires after the caller has been authorized, and protects the resulting state — the ACL must keep a holder of a privileged role — not who asked.

Removing or narrowing another subject's **unrestricted act scope**, or an entry holding an **authority-conferring capability**, is the act an administrator could use to seize a community or node from its peers. Some maintainers therefore hold it for the consent of a party other than both the requester and the subject, and where no such party exists, require the requester's re-authentication, notify the subject and audit the removal at the highest severity (VTI-APV-019 of the VTI specification). That is maintainer policy, described here because it shapes how a revocation is processed; this specification does not require it.

The `proof` identifies the revoking party so its stored entry can be read and the revocation attributed; it is not the authorization.

## Definitions

* **Revoking party.** The party invoking the revocation; `issuer`. An entitled administrator or the subject.
* **ACL maintainer.** The party that holds and enforces the list; `recipient`.
* **Subject.** The party being removed or narrowed; `payload.subject`.
* **Departure.** The removal of an entry by this task, its lapse, its withdrawal as a suspended dependant (VTI-ACL-074), or its removal by the maintainer other than by revocation ([CONVENTIONS §15](../../_shared/0.6/CONVENTIONS.md) item 1). Without a removal, an entry of a service departs for what it wrote there when it loses `service-owner` or is moved to another context. A rotation and a narrowing are not departures.
* **Dependant.** Something the departing entry wrote or stands behind ([CONVENTIONS §15](../../_shared/0.6/CONVENTIONS.md) item 2).
* **Adopting entry.** A live entry, other than the departing one and the dependant itself, that holds an administrative role and could itself write the dependant at that moment (VTI-ACL-075 item 1).
* **Strictly narrower.** An act scope that reaches a proper subset of what the stored one reaches: a proper subset of its contexts (by the maintainer's ancestry predicate), or `none` from anything else. `all` is narrower than nothing.
* **Self-revocation.** `issuer == payload.subject`. Consumers recognise it explicitly and apply their self-revoke policy.

## Request

The revoking party sends the ACL maintainer a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### Removal, with an adopting administrator

Erin is leaving. Her entries and the context she created pass to Frank, who administers the same contexts.

```json
{
  "id": "urn:uuid:9e2a1c44-7b81-4d3e-9b51-7a3c89e3d1f4",
  "type": "https://trusttasks.org/spec/acl/revoke/0.5#request",
  "issuer": "did:web:root-admin.example",
  "recipient": "did:web:vta.example",
  "issuedAt": "2026-10-02T18:00:00Z",
  "payload": {
    "subject": "did:web:erin.example",
    "revocation": {
      "kind": "entry",
      "disposition": { "kind": "adopt", "adopter": "did:web:frank.example" }
    },
    "reason": "Erin has left the payments team."
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:web:root-admin.example#key-1",
    "created": "2026-10-02T18:00:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z4abExampleProofValue"
  }
}
```

### Removal of a compromised entry

Every dependant is suspended for review; nothing is transferred.

```json
{
  "id": "urn:uuid:1f3b2d55-8c92-4e4f-8c62-8b4d9af4e2a5",
  "type": "https://trusttasks.org/spec/acl/revoke/0.5#request",
  "issuer": "did:web:root-admin.example",
  "recipient": "did:web:vta.example",
  "issuedAt": "2026-10-02T18:10:00Z",
  "payload": {
    "subject": "did:web:mallory-admin.example",
    "revocation": {
      "kind": "entry",
      "disposition": { "kind": "suspend" },
      "compromised": true
    },
    "reason": "Signing key found on a public host."
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:web:root-admin.example#key-1",
    "created": "2026-10-02T18:10:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z6cdExampleProofValue"
  }
}
```

### Act-scope narrowing

Alice keeps `ctx/payments` and loses `ctx/refunds`. The payload states what remains.

```json
{
  "id": "urn:uuid:7a91c7b3-2e62-4a91-a3a4-9d61b75e2f03",
  "type": "https://trusttasks.org/spec/acl/revoke/0.5#request",
  "issuer": "did:web:root-admin.example",
  "recipient": "did:web:vta.example",
  "issuedAt": "2026-10-02T18:05:00Z",
  "payload": {
    "subject": "did:web:alice.example",
    "revocation": {
      "kind": "act",
      "act": { "scope": "contexts", "contexts": ["ctx/payments"] }
    },
    "reason": "Refunds moved to another team."
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:web:root-admin.example#key-1",
    "created": "2026-10-02T18:05:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z5bcExampleProofValue"
  }
}
```

## Response

The ACL maintainer answers with a document of type `https://trusttasks.org/spec/acl/revoke/0.5#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json).

* `entry` — `null` after a removal; the resulting AclEntry after a narrowing.
* `adopter` — after a removal, the adopting entry's subject where anything was transferred to it.
* `dependants` — after a removal, every dependant of the removed entry, each `transferred` or `suspended` with its `suspension`.

Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)).

### Removal: two dependants transferred, one suspended

Frank could write Erin's entry for the reconciler and take over the context she created, but not the delegation to her own assistant, which reaches a context Frank does not administer; that one is suspended until someone who could write it re-establishes it, or until 1 November.

```json
{
  "id": "urn:uuid:ae2a1c44-7b81-4d3e-9b51-7a3c89e3d1f5",
  "type": "https://trusttasks.org/spec/acl/revoke/0.5#response",
  "threadId": "urn:uuid:9e2a1c44-7b81-4d3e-9b51-7a3c89e3d1f4",
  "issuer": "did:web:vta.example",
  "recipient": "did:web:root-admin.example",
  "issuedAt": "2026-10-02T18:00:01Z",
  "payload": {
    "entry": null,
    "adopter": "did:web:frank.example",
    "dependants": [
      {
        "dependant": { "kind": "entry", "subject": "did:key:z6MkrJVnaZkeFzdQyMZu1cgjg7k1pZZ6pvBQ7XJPt4swbTQ2" },
        "outcome": "transferred"
      },
      {
        "dependant": { "kind": "creatorRecord", "resource": "ctx/payments/settlement" },
        "outcome": "transferred"
      },
      {
        "dependant": { "kind": "entry", "subject": "did:key:z6MkpTHR8VNsBxYAAWHut2Geadd9jSwuBV8xRoAnwWsdvktH" },
        "outcome": "suspended",
        "suspension": {
          "departed": "did:web:erin.example",
          "cause": "adopterIneligible",
          "suspendedAt": "2026-10-02T18:00:01Z",
          "withdrawAfter": "2026-11-01T18:00:01Z"
        }
      }
    ]
  }
}
```

### Narrowing

```json
{
  "id": "urn:uuid:8a91c7b3-2e62-4a91-a3a4-9d61b75e2f04",
  "type": "https://trusttasks.org/spec/acl/revoke/0.5#response",
  "threadId": "urn:uuid:7a91c7b3-2e62-4a91-a3a4-9d61b75e2f03",
  "issuer": "did:web:vta.example",
  "recipient": "did:web:root-admin.example",
  "issuedAt": "2026-10-02T18:05:01Z",
  "payload": {
    "entry": {
      "subject": "did:web:alice.example",
      "role": "admin",
      "act": { "scope": "contexts", "contexts": ["ctx/payments"] },
      "keys": { "scope": "all" },
      "purposes": { "scope": "any" },
      "capabilities": { "scope": "ceiling" },
      "approve": { "scope": "none" },
      "writer": "did:web:root-admin.example",
      "createdAt": "2026-10-02T10:00:01Z",
      "createdBy": "did:web:root-admin.example",
      "updatedAt": "2026-10-02T18:05:01Z",
      "updatedBy": "did:web:root-admin.example",
      "version": 44
    }
  }
}
```

### Refused: the entry has dependants and no disposition

```json
{
  "id": "urn:uuid:2a4c3e66-9da3-4f50-9d73-9c5eab05f3b6",
  "type": "https://trusttasks.org/spec/trust-task-error/0.6",
  "threadId": "urn:uuid:3b5d4f77-aeb4-4061-ae84-ad6fbc16a4c7",
  "issuer": "did:web:vta.example",
  "recipient": "did:web:root-admin.example",
  "issuedAt": "2026-10-02T18:20:01Z",
  "payload": {
    "code": "acl/revoke:dispositionRequired",
    "message": "did:web:erin.example stands behind 3 dependants; name an adopting administrator or state suspension.",
    "retryable": false,
    "details": { "dependantCount": 3 }
  }
}
```

## Security & Privacy

### Data carried

The request names one subject, the kind of revocation, an adopter and, for a narrowing, the resulting act scope; the response returns the narrowed entry or `null`, and for a removal the subjects and kinds of the removed entry's dependants and the identifiers of the objects it created or owned. Context paths and that list can reveal organizational structure, and a revocation of a natural person's access can itself be sensitive. A producer **MUST NOT** put personal data in `reason` or `ext` beyond what the audit trail needs.

**Why the disposition is stated, never chosen.** A maintainer that picked an adopter itself would put authority under an administrator who never agreed to answer for it, and one that silently kept dependants in force would act on the word of someone it no longer trusts. One that unwound them all would turn every departure into an outage. Requiring the revoker to choose, and bounding each transfer by the adopter's own authority, keeps the decision with the party who knows whether this is a routine departure or a compromise.

**Compromise.** A revocation stated as compromised transfers nothing, because the departing entry's writes include whatever an attacker made with it. The suspended dependants confer nothing until each is re-established by an administrator who examined it; those not re-established are withdrawn at their deadline. A revoker that states `compromised` on a routine departure causes an outage, not an exposure; one that omits it on a compromise transfers an attacker's writes to the adopter — the producer obligation of item 2 is the control.

**Atomicity.** The removal, every transfer and suspension, and any revocation record are one operation. A maintainer that removed the entry first and dealt with dependants afterwards would leave, between the two, authority standing on nobody's word.

### Correlation

The maintainer learns who revoked whom, who adopted what, and when; an intermediary without transport confidentiality learns the same. A revocation is correlatable by design with the grant it cancels and with the dependants it moves — that is its evidentiary value. `threadId` joins request and response.

### Retention

The accepted document is **durable**: maintainers **SHOULD** keep it alongside the grant it cancels. Where retention is bounded by privacy regulation, they **SHOULD** keep at least `id`, `threadId`, `issuer`, `issuedAt`, `payload.subject` and the adopter, so the audit trail of who answers for each transferred dependant stays intact even if other fields are trimmed.

### Consent/purpose

The data is collected to withdraw authority, to record the withdrawal and to record who took over what the withdrawn authority stood behind. It **SHOULD NOT** be reused for other purposes. Whether a particular revocation — notably of another unrestricted administrator — must first be consented to by a third party, or preceded by a step-up, is the maintainer's policy and is not declared here.
