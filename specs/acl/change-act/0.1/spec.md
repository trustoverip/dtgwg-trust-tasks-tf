---
slug: acl/change-act
version: "0.1"
title: ACL — Change Act
summary: An administrator of both moves a subject's AclEntry from its current contexts to others in one step, with a compare-and-swap on the entry as it was read, so the entry never has both and never has neither.
status: draft
targetFrameworkVersion: "0.8.0"
category: access-control
keywords:
  - acl
  - access-control
  - authorization
  - context
  - move
  - act-scope
parties:
  - role: Changing authority
    requirement: REQUIRED
    member: issuer
  - role: ACL maintainer
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: REQUIRED
  rationale: A move withdraws access in one place and gives it in another, in one act. The administrators of both places, and anyone who relied on the earlier grant, need to verify afterwards who did it, without depending on the transport it came over.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: A move withdraws and gives access at once, and is never to be carried out twice. The issue time bounds how long the maintainer has to remember the document to refuse a copy of it, and places the two halves in the audit trail.
sideEffects:
  level: mutating
  rationale: "Replaces an entry's act scope; recoverable by moving it back, except that keys a service has already fetched cannot be taken back, and that suspended dependants are re-established one by one."
retryClass: harmless
consequences:
  - The subject loses its access in the contexts taken away, and has it in the contexts given, from its next authorization decision; there is no moment with both and none with neither.
  - Everything else the entry holds — its role, capabilities, keys and purposes — applies in the new contexts.
  - An entry that lets a service fetch its keys can fetch those of the new context and no longer those of the old one; the keys it already has stay with it until they are rotated.
  - Entries that a service owner, or a part of its service, wrote beneath the old context are suspended.
exposure:
  discloses: metadata
  ingests: metadata
  actsAsSubject: false
  rationale: The request names one subject, its contexts and its additive capabilities; the response returns the resulting entry, and the kinds and subjects of any dependants suspended, to an administrator of both places.
retention:
  class: durable
  rationale: The accepted document is the record that access ended in one place and began in another, and by whose decision; an auditor of either place reads it beside the original grant.
subjectPath: /subject
uncheckedRules:
  - member: "/$defs/Response/properties/suspended/items"
    rule: "A dependant carries `subject`, `resource`, or both, as its `kind` requires."
    source: "Recipient"
errorCodes:
  - code: acl/change-act:notFound
    meaning: No entry exists for `subject`. This task moves an entry; use acl/grant to create one.
    retryable: false
  - code: acl/change-act:stateMismatch
    meaning: The entry's current act scope is not `fromAct`; the move was based on stale state, or has already been made. Nothing was written.
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      required: [currentAct]
      properties:
        currentAct:
          type: object
          description: The entry's act scope as it now stands, an AuthorityScope.
  - code: acl/change-act:versionConflict
    meaning: The entry is not at `expectedVersion` — it has been written since the changing authority read it. Nothing was written. The details carry the entry as it now stands.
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
          description: The entry as it now stands, as acl/show/0.6 would return it — an AclEntry 0.6, with its `version`.
  - code: acl/change-act:notMove
    meaning: "`toAct` does not both take away somewhere the entry may act and give somewhere it may not. Adding contexts only is acl/update/0.6; taking contexts away only is acl/revoke/0.5. An entry outside a service that holds `context-secrets-release` or `context-messaging-release` is the exception: the capability reaches its one context and none beneath it (VTI-CTX-031), so a change from that context to one beneath or above it is a move."
    retryable: false
  - code: acl/change-act:invalidActScope
    meaning: "`toAct` names a context the maintainer does not hold, or the maintainer has no contexts."
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      properties:
        offendingContexts:
          type: array
          items: { type: string }
  - code: acl/change-act:singleContextRequired
    meaning: The entry holds a capability that is allowed only on an entry with exactly one context, and `toAct` names more than one.
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      required: [capabilities]
      properties:
        capabilities:
          type: array
          items: { type: string }
  - code: acl/change-act:additiveMismatch
    meaning: "`additiveCapabilities` is not exactly the set of additive capabilities the entry holds. The details name the ones it holds, so that the changing authority can see what the move would give for the new contexts before it asks again."
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      required: [additiveCapabilities]
      properties:
        additiveCapabilities:
          type: array
          description: The additive capabilities the entry holds, each a CapabilityRef; empty where it holds none.
          items: { type: object }
  - code: acl/change-act:additiveRequiresUnrestricted
    meaning: The entry holds an additive capability and the changing authority does not hold unrestricted act authority. To move the entry without the capability, remove it with acl/update/0.6 first.
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      required: [capabilities]
      properties:
        capabilities:
          type: array
          items: { type: string }
  - code: acl/change-act:delegationExceedsGranter
    meaning: The moved entry would hold authority the changing authority does not hold itself — a context in `toAct` it does not administer, or any other axis of the entry — or, where the entry is a delegation, authority its delegating entry does not hold.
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
  - code: acl/change-act:approveWiderThanGranter
    meaning: The entry's approve scope or approvable capabilities, which the move carries over, exceed what the changing authority may itself approve.
    retryable: false
  - code: acl/change-act:purposeOutsideDelegator
    meaning: The entry's `purposes`, which the move carries over, are wider than the changing authority's own.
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
  - code: acl/change-act:subjectRevoked
    meaning: The move would bring the entry into a scope its subject was revoked from, and the maintainer holds a revocation record for it (VTI-ACL-086). A maintainer that keeps no revocation records never returns it. Only a separate, audited lift of the record (acl/lift-revocation) clears it.
    retryable: false
  - code: acl/change-act:lastAuthorityProtected
    meaning: The move would leave the contexts taken away with no holder of a privileged role the maintainer's policy protects there, as acl/revoke would.
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      properties:
        protectedRole: { type: string }
  - code: acl/change-act:writerUnclaimed
    meaning: The changing authority's own entry still carries a `claimBy` bootstrap claim deadline, so it may modify no entry for another subject until it has rotated with acl/swap-key (VTI-ACL-053, VTI-CLT-014).
    retryable: false
  - code: acl/change-act:entrySuspended
    meaning: The entry is suspended because its writer or delegator departed. It is not moved while suspended; an administrator who could have written it re-establishes it (acl/suspended/re-establish/0.1), or it is revoked or withdrawn.
    retryable: false
related:
  - acl/grant
  - acl/update
  - acl/revoke
  - acl/change-role
  - acl/show
  - acl/suspended/list
  - acl/suspended/re-establish
---

## Abstract

The **ACL — Change Act** Trust Task moves an entry to other contexts in one step. The producer states the act scope it believes is current (`fromAct`), the one the entry is to have (`toAct`) and the version of the entry it read. The maintainer makes the change in one write, or not at all.

Without it a move takes two tasks, because [`acl/update`](../../update/0.6/spec.md) takes no context away and [`acl/revoke`](../../revoke/0.5/spec.md) adds none. Between the two the entry has both the old and the new contexts, or only what they have in common; if the second task fails, it stays that way. And an entry with a capability that is allowed on exactly one context, such as the one that lets a service fetch its keys, cannot be moved like that at all: it can only be deleted and granted anew, and the subject has no access in between.

A move is access taken away and access given. So the party that makes it administers the old contexts **and** the new ones, both halves are in the audit trail, and every approval rule that holds for taking access away, for changing it or for giving it holds for the move too.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.8.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)). It is the first version, and uses [AclEntry 0.6](../../_shared/0.6/acl-entry.schema.json) and its [CONVENTIONS](../../_shared/0.6/CONVENTIONS.md).

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **producer** (the changing authority):

1. **MUST** state in `fromAct` the act scope it read, and in `toAct` the whole act scope the entry is to have, including any context it keeps.
2. **MUST** name in `additiveCapabilities` every additive capability the entry holds, and **SHOULD** show its operator what each lets the subject do in the new contexts before sending it.
3. **MUST** send the `version` it read as `expectedVersion`. After `stateMismatch`, `versionConflict` or `additiveMismatch` it **SHOULD** show its operator the entry as it now is, rather than send the same move again with the new values.

A conforming **consumer** (the ACL maintainer) **MUST**, in this order:

1. Refuse a move whose subject is the changing authority itself with `permissionDenied`. There is no exception to this, whatever the changing authority's role or act scope, and whatever a maintainer allows an administrator to do to its own entry by other tasks.
2. Establish that the changing authority is an administrator of the old and of the new contexts, before it discloses anything about the entry:
   1. Before it looks the subject up, refuse with `permissionDenied` a changing authority whose own stored entry does not hold an administrative role or is suspended, and with `writerUnclaimed` one whose own entry still carries `claimBy`. The one exception to the role is the one VTI-CTX-041 and VTI-CTX-042 make: a service owner, or a part of its service, may move an entry it may itself write within that service.
   2. Refuse an unknown subject with `notFound`, and with `permissionDenied` a changing authority whose stored act scope does not cover every context in the entry's act scope and in its approve scope; overlap is not enough (VTI-ACL-050). The refusal says nothing else about the entry.
   3. Refuse with `delegationExceedsGranter`, naming the axis `act`, a `toAct` that is not within the changing authority's stored act scope, and only then, with `invalidActScope`, one that names a context the maintainer does not hold. In this order the answer does not tell a party which contexts exist where it administers nothing.
3. Refuse a suspended entry with `entrySuspended`; an entry whose act scope is not exactly the set of contexts in `fromAct` with `stateMismatch`; and one whose current version is not `expectedVersion` with `versionConflict`.
4. Refuse with `notMove` a `toAct` that does not both take something away and give something. What counts is where the entry may act, descendants included: from a context to one beneath it is a narrowing, and from a context to one above it is a widening. An entry outside a service that holds `context-secrets-release` or `context-messaging-release` is the exception: the capability reaches its one context and none beneath it (VTI-CTX-031), so a change from that context to one beneath or above it is a move.
5. Hold the entry, as it will stand, to what it holds a grant to ([CONVENTIONS §9](../../_shared/0.6/CONVENTIONS.md)). It is evaluated against the changing authority's stored entry on every axis, not only the act scope: a role above its own is `permissionDenied`, approve authority beyond its own is `approveWiderThanGranter`, a purpose beyond its own is `purposeOutsideDelegator`, and any other excess is `delegationExceedsGranter`. Where the entry is a delegation, it is also bounded by its delegating entry as that stands, and an excess over that on any axis is refused with the same codes.
6. Hold the entry's capabilities to what giving them for the new contexts requires, as [Capabilities that come along](#capabilities-that-come-along) says: `additiveMismatch`, `additiveRequiresUnrestricted` and `singleContextRequired`. It **MUST NOT** accept a move and drop a capability.
7. Where it keeps revocation records, refuse with `subjectRevoked` a move that would leave the entry's reach overlapping its subject's revoked scope, as [`acl/update/0.6`](../../update/0.6/spec.md) item 11 says. Refuse with `lastAuthorityProtected` a move that takes away what its policy would not let [`acl/revoke/0.5`](../../revoke/0.5/spec.md) take away.
8. Apply every approval rule that would hold either half, as [Approval rules](#approval-rules) says.
9. Make the move as [One step](#one-step) says, and carry out what follows from it: [sessions](#sessions-and-work-in-progress), [pending changes](#pending-approvals), [fetched keys](#an-entry-that-lets-a-service-fetch-its-keys) and [a service's entries](#entries-written-within-a-service).
10. Record it in the audit trail as [Audit](#audit) says.
11. Persist the document as the evidentiary record, and return the resulting entry.

The retry class ([SPEC §7.3](/SPEC.md#73-specification-requirements) item 25) is `harmless`: the same move sent again in a new document finds another act scope than `fromAct` and is refused with `stateMismatch`, whose `currentAct` shows that the move was made. Where the entry has been moved back meanwhile, it finds another version and is refused with `versionConflict`, because a version is never used twice.

### One step

The maintainer **MUST** make the move as a single atomic write, together with the checks of items 2 to 7, the audit records, and every suspension and removed record it brings with it. Every authorization decision sees the entry as it was before or as it is after: never with the contexts of both, never with only those in common, and never absent. A maintainer that stops during the move **MUST** come back with the one or the other. Where any part cannot be written, it **MUST NOT** change anything, and the request fails. A maintainer whose audit trail cannot take part in that write records the move durably before making it, and records also if it was then not made; it **MUST NOT** make a move without its record.

The move changes `act`, sets `updatedAt` and `updatedBy`, and assigns a new `version` ([CONVENTIONS §13](../../_shared/0.6/CONVENTIONS.md)). It **MUST NOT** change any other member. In particular:

* `writer` and `delegator` stay: the entry is still the one that was written, and the party that moved it does not become its writer.
* `approve` stays. Where the entry may act and where it may approve are two independent axes, and [`acl/update/0.6`](../../update/0.6/spec.md) already replaces an approve scope in one step. Moving an administrator completely therefore takes `acl/update` as well, in this order: first `acl/update` takes the approve scope away in the contexts the administrator leaves, then this task moves the entry, then `acl/update` gives the approve scope in the new contexts. At no moment does the administrator then have more than it had or is to have, and a step that fails leaves it with less.
* `keys` stays. A list that names only keys of the old contexts reaches no key in the new ones; `{"scope": "all"}` reaches every key of the new ones.

A move is not a revocation, and not a departure except for what the entry wrote [within a service](#entries-written-within-a-service). It writes no revocation record, so the entry can be moved back, and it does not touch the ordinary entries the moved entry wrote. A delegation it wrote is bounded at every use by what the moved entry now holds ([CONVENTIONS §9](../../_shared/0.6/CONVENTIONS.md)), so it confers nothing in the contexts taken away.

### Capabilities that come along

Everything the entry holds applies in the new contexts, so for them the move is a grant:

1. **Named.** An additive capability is never given without being named. The maintainer **MUST** compare `additiveCapabilities` with the additive grants the entry holds, each with its resource, and refuse any difference with `additiveMismatch`.
2. **By somebody who may give it.** An additive capability requires unrestricted act authority of the party that grants it, and so of the party that moves it; the maintainer **MUST** refuse another with `additiveRequiresUnrestricted`. The one exception is the one for a grant: within a service, a party may move an entry with a capability it may itself delegate to that entry, to a context strictly beneath its own (VTI-CTX-042).
3. **On one context.** Some capabilities are allowed only on an entry with exactly one context: `context-secrets-release` (VTI-CTX-031), `service-owner` (VTI-CTX-039) and `context-messaging-release` (VTI-CTX-044). The maintainer **MUST** refuse a `toAct` with more than one for such an entry, with `singleContextRequired`. As the move is one write, the entry has exactly one context at every moment.
4. **With its whole reach shown.** Within a service, the capabilities reach the context and every context beneath it. The maintainer **MUST** show the changing authority, before the move, what it shows before a grant of them: that they reach every context beneath the new one, those not yet created included (VTI-CTX-045 item 3).

An administrator that may not give an additive capability, or does not want the entry to keep it, removes it with [`acl/update/0.6`](../../update/0.6/spec.md) first. That only takes authority away, and the move then needs no more than an ordinary one.

### Approval rules

Whether a move needs an approval is the maintainer's policy. But a move does the work of other tasks, and **MUST NOT** be a way round the rules a maintainer has set for them. Before the move, the maintainer **MUST** apply, beside any rule for `acl/change-act` itself:

* for each context taken away, the rule that would hold `acl/revoke` of this entry's access there;
* for each context given, the rules that would hold `acl/grant` of an entry such as this one there, and `acl/update` adding the context, those for a capability it holds included.

Every one of them **MUST** be satisfied, a rule that asks for a step-up like one that asks for consent. Where a rule forbids either half outright, the move is refused with `permissionDenied`. A rule that is met in the old context says nothing about the new one, or the reverse. Where the maintainer asks for the consent of a second party to a grant of a capability (VTI-CTX-032), it asks for the same to move an entry that has it.

Where a rule is not yet satisfied, the maintainer holds the whole move at the version the request names, answers with [`trust-task-next-step`](../../../trust-task-next-step/0.1/spec.md), and changes nothing until all of them are. An approver is shown the subject, both act scopes, and the entry's role and all its capabilities, the additive ones marked, at the version the request names. It approves this document: an approval given for an `acl/grant`, `acl/update` or `acl/revoke` does not count for a move, nor the reverse. An approver holds approve authority in all the contexts of the move, old and new (VTI-APV-006), and sees the whole move, because nobody should approve what they cannot see. Neither the changing authority nor the subject counts as an approver. Where nobody may approve for both places, the maintainer **MUST** refuse the move at once with `permissionDenied`, and not hold it until it expires. When the last approval is in, the maintainer **MUST** make every check of this specification again, against the entries as they then stand (VTI-APV-017); a move whose entry has changed meanwhile, in any way, is refused with `stateMismatch` or `versionConflict`, and the approvals are spent.

### Sessions and work in progress

The move binds the subject at its **next authorization decision** (VTI-ACL-080). The maintainer **MUST NOT** let access in the contexts taken away last until a session, a token or a cached decision expires, and **MUST NOT** honour a list of contexts a session or token carries over what the entry says. A subscription or stream that gives the subject something from a context taken away ends with the move.

The session itself need not end: the subject has not been revoked. A maintainer **MAY** end it, so that the subject signs in again and gets a token that fits the entry. A request that was decided before the move is completed; one that is decided after it is refused if it is about a context taken away.

### Pending approvals

* **What the subject asked for, and is waiting for an approval.** It is checked again when it is carried out, against the entry as it then stands (VTI-APV-017). In a context taken away it is refused, even if all approvals are in.
* **What the subject is asked to approve.** Nothing changes, because the move does not change its approve scope.
* **Other changes of this entry that are waiting for an approval.** Their approvers saw an entry for the old contexts. The maintainer **MUST NOT** carry out such a change after the move, unless it only takes authority away, such as removing the entry. It ends the request as it ends one that has expired, and the requester asks again. Otherwise an approval to let a service fetch the keys of one context would give it the keys of another.

### An entry that lets a service fetch its keys

An entry with `context-secrets-release` or `context-messaging-release` lets a service fetch the keys of the DID of its one context with `vta/contexts/secrets`, and within a service those of every context beneath it too. After the move:

1. The service can fetch the keys of the **new** context's DID, under the same conditions as before, and nothing more of the **old** one's. Within a service, the same holds for the DID of every context beneath them (VTI-CTX-040). It holds for a repeat of a request that was answered before the move as well.
2. The maintainer **MUST** remove, in the same write, every record it made under the capability that this entry holds the keys of a DID of a context taken away, one for each DID (VTI-CTX-032, VTI-CTX-035, VTI-CTX-045), so that no change of those keys waits for a service that will not answer. It makes one for a new DID only when the service first fetches keys there.
3. **The keys the service already has cannot be taken back.** Where the entry has fetched any, the maintainer **SHOULD** alert the administrators of the contexts taken away, name every DID whose keys were fetched, and recommend rotating those keys, as it does when the capability is removed.

The service does not learn of the move from this task. Whoever makes it also sets the service up for the new context; until then the service asks for the old one and is refused.

### Entries written within a service

A service owner, and a part of its service that may re-delegate, writes entries for other parts, each for a context beneath its own (VTI-CTX-042). Moving the writer takes from it the authority it wrote them under, as removing `service-owner` would ([CONVENTIONS §15](../../_shared/0.6/CONVENTIONS.md) item 1). So the maintainer **MUST**, in the same write, suspend every dependant the moved entry wrote within the service and no longer covers, whether the moved entry has `service-owner` or not, with the cause `authorityRemoved`, and list them in `suspended`. Left standing, they would confer nothing for now but come back to life unseen if the entry were ever moved back.

Another service owner or an administrator who could have written one may re-establish it ([`acl/suspended/re-establish/0.1`](../../suspended/re-establish/0.1/spec.md)) until its deadline. For the keys those entries have fetched, the maintainer does what items 2 and 3 above say.

### Audit

The maintainer **MUST** record a move as two events: access **taken away**, recorded as it records a narrowing by `acl/revoke`, and access **given**, recorded as it records a grant. Somebody who looks for either finds the move without knowing this task. Each event names the subject, the changing authority, the contexts it is about, the additive capabilities the entry holds and any `reason`, and the `id` of the request document, which ties the two together.

An event names only its own contexts, and says that it is half of a move. The administrator of the old context who reads the trail of that context then learns that the entry went elsewhere, but not where, unless it administers that place as well. `reason` appears in both, and so the producer **SHOULD NOT** name either place in it. An approval is the one exception: whoever is asked to [approve the move](#approval-rules) is shown both places. A refused move is recorded as any refused change of an entry is.

## Authorization

**Authority: standing to modify the entry where it is, and to grant it where it goes.** The changing authority's own stored entry must hold an administrative role and cover the entry as it stands, as for taking access away, and the new contexts with everything the entry will hold there, as for giving it (items 2, 5 and 6). An administrator of the old context alone cannot push an entry into somebody else's, and an administrator of the new one alone cannot pull one out.

**Nobody moves their own entry** (item 1). A move is a grant, and a party that could give itself another context would be limited by nothing but its own word. An administrator with two identifiers is, to the maintainer, two parties; a maintainer that wants a second person to agree says so with an approval rule.

`stateMismatch`, `versionConflict` and `additiveMismatch` are concurrency failures, not permission ones. They disclose the entry as it stands, and so are answered only after item 2, to an administrator of both places.

The `proof` identifies the changing authority so its stored entry can be read and the change attributed; it is not the authorization.

## Definitions

* **Changing authority.** The party that makes the move; `issuer`.
* **ACL maintainer.** The party that holds and enforces the list; `recipient`.
* **Subject.** The party whose entry is moved; `payload.subject`.
* **Move.** A change of an entry's act scope that takes away at least one place where the entry may act and gives at least one where it may not. Contexts in both scopes are kept. An entry outside a service that holds `context-secrets-release` or `context-messaging-release` is the exception: the capability reaches its one context and none beneath it (VTI-CTX-031), so a change from that context to one beneath or above it is a move.
* **Taken away / given.** What the entry may act in under `fromAct` and not under `toAct`, and the reverse. For a capability that reaches one context only, its context under `fromAct` is taken away and its context under `toAct` given.
* **Additive capability.** A capability no role implies, granted to an entry beside its role ([CONVENTIONS §6](../../_shared/0.6/CONVENTIONS.md)).
* **Service owner.** An entry with `service-owner` (VTI-CTX-039).

## Request

The changing authority sends the ACL maintainer a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### Move a service to another context

A registry runs for `ctx/registry-test` and fetches its keys itself. It is to run for `ctx/registry` from now on. Its entry holds `context-secrets-release`, so the administrator, who has unrestricted act authority, names it.

```json
{
  "id": "urn:uuid:6a1d0c52-3f0e-4b8a-9d57-0b7f5c2e8a11",
  "type": "https://trusttasks.org/spec/acl/change-act/0.1#request",
  "issuer": "did:web:root-admin.example",
  "recipient": "did:web:vta.example",
  "issuedAt": "2027-01-04T09:00:00Z",
  "payload": {
    "subject": "did:web:registry-service.example",
    "fromAct": { "scope": "contexts", "contexts": ["ctx/registry-test"] },
    "toAct": { "scope": "contexts", "contexts": ["ctx/registry"] },
    "additiveCapabilities": [{ "capability": "context-secrets-release" }],
    "expectedVersion": 12,
    "reason": "The registry goes into production."
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:web:root-admin.example#key-1",
    "created": "2027-01-04T09:00:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z4mTExampleProofValue"
  }
}
```

### Move an administrator, keeping one context

Alice administers `ctx/payments` and `ctx/refunds`, and is to have `ctx/invoices` in place of `ctx/refunds`. Carol administers all three.

```json
{
  "id": "urn:uuid:0f9b7e34-58c1-4f6d-a2b9-7c1e4d3a6b22",
  "type": "https://trusttasks.org/spec/acl/change-act/0.1#request",
  "issuer": "did:web:carol.example",
  "recipient": "did:web:vta.example",
  "issuedAt": "2027-01-04T09:30:00Z",
  "payload": {
    "subject": "did:web:alice.example",
    "fromAct": { "scope": "contexts", "contexts": ["ctx/payments", "ctx/refunds"] },
    "toAct": { "scope": "contexts", "contexts": ["ctx/payments", "ctx/invoices"] },
    "expectedVersion": 4
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:web:carol.example#key-1",
    "created": "2027-01-04T09:30:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z5nUExampleProofValue"
  }
}
```

If Carol did not administer `ctx/refunds`, the answer would be `permissionDenied`; if she did not administer `ctx/invoices`, it would be `delegationExceedsGranter`. In both cases Alice's entry stays as it is.

## Response

The ACL maintainer answers with a document of type `https://trusttasks.org/spec/acl/change-act/0.1#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json).

* `entry` — the resulting AclEntry, with the `version` the move assigned; `entry.act` names the contexts of the request's `toAct`.
* `suspended` — the dependants suspended with the move of an entry that [wrote others within a service](#entries-written-within-a-service). Absent where there were none. [`acl/suspended/list/0.2`](../../suspended/list/0.2/spec.md) has each one's deadline.

A move that is held for an approval is answered with [`trust-task-next-step`](../../../trust-task-next-step/0.1/spec.md). Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)).

### The service was moved

```json
{
  "id": "urn:uuid:7b2e1d63-4a1f-4c9b-8e68-1c8a6d3f9b33",
  "type": "https://trusttasks.org/spec/acl/change-act/0.1#response",
  "threadId": "urn:uuid:6a1d0c52-3f0e-4b8a-9d57-0b7f5c2e8a11",
  "issuer": "did:web:vta.example",
  "recipient": "did:web:root-admin.example",
  "issuedAt": "2027-01-04T09:00:01Z",
  "payload": {
    "entry": {
      "subject": "did:web:registry-service.example",
      "role": "application",
      "act": { "scope": "contexts", "contexts": ["ctx/registry"] },
      "keys": { "scope": "all" },
      "purposes": { "scope": "any" },
      "capabilities": {
        "scope": "listed",
        "grants": [{ "capability": "context-secrets-release", "additive": true }]
      },
      "createdAt": "2026-11-02T10:00:00Z",
      "createdBy": "did:web:root-admin.example",
      "writer": "did:web:root-admin.example",
      "updatedAt": "2027-01-04T09:00:01Z",
      "updatedBy": "did:web:root-admin.example",
      "version": 13
    }
  }
}
```

The service still has the keys of the DID of `ctx/registry-test`. The administrator rotates them if that DID stays in use.

### Refused: the entry is somewhere else by now

Another administrator had already moved Alice's entry, to `ctx/disputes` in place of `ctx/refunds`. Carol administers that one as well.

```json
{
  "id": "urn:uuid:8c3f2e74-5b20-4dac-9f79-2d9b7e4a0c44",
  "type": "https://trusttasks.org/spec/trust-task-error/0.7",
  "threadId": "urn:uuid:0f9b7e34-58c1-4f6d-a2b9-7c1e4d3a6b22",
  "issuer": "did:web:vta.example",
  "recipient": "did:web:carol.example",
  "issuedAt": "2027-01-04T09:30:01Z",
  "payload": {
    "code": "acl/change-act:stateMismatch",
    "message": "The entry of did:web:alice.example is for other contexts than stated. Nothing was changed.",
    "retryable": false,
    "details": { "currentAct": { "scope": "contexts", "contexts": ["ctx/payments", "ctx/disputes"] } }
  }
}
```

## Security & Privacy

### Data carried

The request carries one subject identifier, the contexts its entry is in and goes to, and the names of its additive capabilities; the response carries the resulting entry and, for an entry of a service, the subjects of the entries suspended. Context paths can reveal how an organization is structured, and a move can reveal that a person's work has changed. A producer **MUST NOT** put personal data in `reason` or `ext`. The smallest payload is `subject`, `fromAct`, `toAct`, `expectedVersion` and, where the entry holds any, `additiveCapabilities`.

**What the move gives is easy to overlook.** The request names contexts, but everything the entry holds comes along. That is why the resulting entry is bounded, not only the act scope; why additive capabilities are named in the request; why an approver sees everything the entry holds; and why any change of the entry stops the move.

**Keys outlive the access to them.** A service that fetched keys keeps them, whatever its entry says. After the move it can still sign or decrypt as the DIDs of the old contexts until those keys are rotated. Where the entry is moved because the service is no longer trusted, a move is the wrong task: [`acl/revoke/0.5`](../../revoke/0.5/spec.md) with `compromised`, and a rotation of the keys, are the right ones.

### Correlation

The maintainer learns who moved whom, from where to where, and when; an intermediary without transport confidentiality learns the same. The two audit events are joined on the request's `id` by design. `threadId` joins request and response. The administrators of only one of the two places learn from the audit trail that there was a move, and not where the other place is; somebody asked to approve it learns both.

### Retention

The accepted document is **durable** evidence, kept beside the grant of the entry for at least as long as the entry and any audit obligation over it. The record that protects against carrying out the same document twice is bounded by the acceptance window `issuedAt` supplies. A copy that arrives after an undone move does not apply again either, since the entry is then at a later version than `expectedVersion`.

### Consent/purpose

The data is collected to change where a subject may act, and to record who changed it. It **SHOULD NOT** be reused for other purposes. Whether a move needs the approval of a third party or a step-up follows from the rules the maintainer has set, and is not declared here.
