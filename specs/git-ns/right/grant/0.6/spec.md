---
slug: git-ns/right/grant
version: "0.6"
extends: "0.5"
title: "Git Namespaces — Grant Right"
summary: "A member grants one git right on one forge-qualified resource — an elevated one only to someone else. The VTC checks it against the actor's own rights and fixed rules no policy can loosen, separation of duties among them, records it, and publishes it to its Trust Registry."
status: draft
targetFrameworkVersion: "0.7.0"
category: governance
keywords:
  - git
  - forge
  - github
  - forgejo
  - delegation
  - commit-signing
  - separation-of-duties
parties:
  - role: member
    requirement: REQUIRED
    member: issuer
    identifierScope: pairwise
  - role: VTC
    requirement: REQUIRED
    member: recipient
    identifierScope: public
proofRequirement:
  requirement: REQUIRED
  rationale: "A grant changes whose commits a repository's CI check accepts and who may govern it. It must be attributable to the actor on every transport, and it is the record an audit of the resource reads back."
issuedAtRequirement:
  requirement: REQUIRED
  rationale: "A grant replayed after the right was revoked would restore it. Placing the request in time is what lets the VTC refuse the replay."
sideEffects:
  level: mutating
  rationale: "Records a right and publishes it to the VTC's Trust Registry, and through a bridge to the forge's roles. Reversible with git-ns/right/revoke."
consequences:
  - "The right is published to the community's Trust Registry, where anyone can read that the subject holds it on the resource."
  - "Granting git.repo.own or git.repo.maintain also publishes an explicit git.commit.sign for the subject on the same repository."
exposure:
  discloses: metadata
  ingests: metadata
  actsAsSubject: false
  rationale: "The request carries a DID, a right, a resource and optional free text. The response returns the same record."
retention:
  class: durable
  rationale: "The grant is part of the audit history of the resource: whether a commit was trusted when it was made is answered from it."
errorCodes:
  - code: git-ns:unknownNamespace
    meaning: "No namespace bound to this VTC has this identifier, or contains this resource."
    retryable: false
  - code: git-ns:namespaceNotBound
    meaning: "The namespace is still `pending`. Nothing is created, adopted or granted in it until binding completes."
    retryable: false
  - code: git-ns:unknownRepo
    meaning: "The resource names no repository this VTC records."
    retryable: false
  - code: git-ns:repoNotActive
    meaning: "The repository's state does not allow this operation; each task says which states it accepts."
    retryable: false
  - code: git-ns:scopeViolation
    meaning: "The resource is wider than the actor's own scope, or is the wrong level for the right: a repository right named on a namespace, or a namespace right named on a repository."
    retryable: false
  - code: git-ns:escalation
    meaning: "No right the actor holds on this resource carries the authority to grant or revoke this right."
    retryable: false
  - code: git-ns:membersOnly
    meaning: "An elevated right (`git.ns.admin`, `git.repo.create`, `git.repo.own`) goes only to a current member of the community, and is granted only by one; the subject or the actor is not one."
    retryable: false
  - code: git-ns:policyDenied
    meaning: "The community's git-namespace policy refused the request after the fixed rules passed."
    retryable: false
  - code: git-ns:selfGrantNotAllowed
    meaning: "The subject is the actor, and the right is elevated (`git.ns.admin`, `git.repo.create` or `git.repo.own`). Someone else must grant it; when nobody else can, the actor may self-grant it explicitly with git-ns/right/break-glass."
    retryable: false
  - code: git-ns/right/grant:expiryInPast
    meaning: "`expiresAt` is not in the future."
    retryable: false
related:
  - git-ns/right/revoke
  - git-ns/right/break-glass
  - git-ns/right/ratify
  - git-ns/view
  - git-ns/namespace/bind
  - git-ns/repo/create
  - git-trust/grant
  - registry/authorization
---

## Abstract

A VTC can govern repositories on a forge — GitHub, a Forgejo instance such as Codeberg — through **namespaces** bound with [`git-ns/namespace/bind`](../../../../git-ns/namespace/bind/0.2/spec.md). Who may do what inside a namespace is a set of **rights**, each held by one DID on one forge-qualified resource. The VTC is the source of truth for them. It publishes them to its Trust Registry, where CI checks such as `did-git-sign verify-trust` read them, and a bridge projects them onto the forge's own roles.

This task grants one right. The VTC checks the grant against the rights the actor already holds, against a fixed set of rules no policy can loosen, and against the community's own policy. It then records the right and publishes it.

This specification also carries the family's **rights model**, which every other `git-ns` task refers to.

## Changes from 0.5

- The schema pins [`git-ns/_shared/0.8`](../../../_shared/0.8/git-ns.schema.json) (was `0.7`), whose DID members admit up to 8,192 characters (was 4,096).
- `targetFrameworkVersion` is 0.7.0 (was 0.6.0).
- Nothing else changes. A larger maximum only loosens a bound, so every 0.5 document is a 0.6 document and this version declares `extends: "0.5"`.

## Changes from 0.4 to 0.5

- The schema pins [`git-ns/_shared/0.7`](../../../_shared/0.7/git-ns.schema.json) (was `0.6`), whose `Did` admits up to 4,096 characters (was 2,048), so a DID such as an ML-DSA-65 or ML-DSA-87 `did:key` (up to 3,552 characters) fits wherever this task carries one.
- Nothing else changes. A larger maximum only loosens a bound, so every 0.4 document is a 0.5 document and this version declares `extends: "0.4"`.

## Changes from 0.3 to 0.4

- **Nested repository paths.** A repository resource is `<forge-host>/<owner>/<repo-path>`. On a forge with nested groups (GitLab) the repository path holds the subgroups between the top-level owner and the project, up to 21 segments: `gitlab.com/acme/platform/tools/cli` is one repository of the namespace `gitlab.com/acme`. The namespace is still the top-level owner alone, and a subgroup is not a resource, so no right is held on one. A segment may be up to 255 characters.
- The schema pins [`git-ns/_shared/0.6`](../../../_shared/0.6/git-ns.schema.json) (was `0.4`).
- **`breakGlass.at` → `recordedAt`** in every right record, through [`git-ns/_shared/0.6`](../../../_shared/0.6/git-ns.schema.json) (type unchanged: an RFC 3339 date-time, still REQUIRED), for the registry's naming consistency: an event instant is named for the event it records, never a bare `at`.

Accepting what `0.3` refused is backwards-compatible; the rename is not — a `0.3` document carrying a `breakGlass.at` is not a valid `0.4` document. The whole is released as a `MINOR` increment under [SPEC §5.2](/SPEC.md#52-compatibility-rules)'s `draft` allowance, and `0.3` remains published. A producer that also serves `0.3` **MUST NOT** put a resource `0.3` cannot carry — a repository path of more than one segment, or a segment longer than 100 characters — into a `0.3` document: a `0.3` consumer validates against the `0.3` schema and would refuse the whole document. It leaves such repositories, and the rights on them, out of a `0.3` answer instead. Everything else is unchanged from `0.3` and restated below, so that this version stands on its own.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

## Authorization

*Declared under [SPEC §7.3](/SPEC.md#73-specification-requirements) item 15.*

The entitlement is **a right the actor already holds, on a resource that contains the grant's resource, whose grant authority covers the right being granted** — the grant authority table below. Membership of the community is not enough, and neither is the community-administrator capability: a VTC administrator who holds no git right grants nothing through this task. A namespace's first `git.ns.admin` comes from binding it ([`git-ns/namespace/bind`](../../../../git-ns/namespace/bind/0.2/spec.md)); every later right traces back to it.

Per [SPEC §7.2](/SPEC.md#72-consumer-requirements) item 10, the `proof` establishes which DID is acting. The VTC then resolves that DID to its own rights records; the proof is never the authority itself.

## The rights model

### Rights

| Right | Resource | Holder may |
|---|---|---|
| `git.ns.admin` | namespace (`github.com/acme`) | everything below on every repository in the namespace; adopt repositories; unbind the namespace |
| `git.repo.create` | namespace | create a repository in the namespace with [`git-ns/repo/create`](../../../../git-ns/repo/create/0.4/spec.md), becoming its owner when the right is held by explicit record (see [repo/create](#tasks-the-separation-of-duties-rule-binds)) |
| `git.repo.own` | repository (`github.com/acme/widgets`) | grant and revoke `own`, `maintain` and `commit.sign` on this repository; transfer ownership; archive |
| `git.repo.maintain` | repository | merge and triage on the forge |
| `git.commit.sign` | repository or namespace | author commits the CI check accepts |

The right strings are carried verbatim: each is also the TRQP `action` under which the VTC publishes the right, with `authority` set to the VTC's DID.

**Implied rights.** `git.repo.own` implies `git.repo.maintain`, which implies `git.commit.sign`, on the same resource. `git.ns.admin` implies `git.repo.create` on its namespace and `git.repo.own` on every repository in it. Implication is evaluated by the VTC and is never a record. Because verifiers query only `git.commit.sign`, the VTC's registry projection **MUST** publish the implied `git.commit.sign` of every recorded `git.repo.own` and `git.repo.maintain` explicitly, on the same repository resource, and of every recorded `git.ns.admin` on its namespace resource. A namespace-level `git.commit.sign` counts for a repository only where the repository's check also queries its namespace as the fallback resource, so a bridge that sets up the check **MUST** configure that fallback.

### Grant authority

| The actor holds | May grant |
|---|---|
| `git.ns.admin` on a namespace | `git.ns.admin` and `git.repo.create` on that namespace; any right on a repository in it; `git.commit.sign` on the namespace |
| `git.repo.create` on a namespace | nothing — it is not re-delegable |
| `git.repo.own` on a repository | `git.repo.own`, `git.repo.maintain` and `git.commit.sign` on that repository only |
| `git.repo.maintain` on a repository | nothing, unless the community has configured maintainers to grant `git.commit.sign` on that repository |

Implied rights carry their authority: a namespace admin has an owner's authority on every repository in the namespace.

### The fixed rules

A VTC **MUST** enforce these in its own code, before and independently of policy. Community policy cannot waive any of them.

1. **Scope containment.** Containment is by whole path segment: `github.com/acme` contains `github.com/acme/widgets` and itself; it does not contain `github.com/acme-labs/x` or `codeberg.org/acme/widgets`. The forge host is a segment, so a right never crosses forges. A grant's resource **MUST** be contained by the resource of the right that authorises it, and **MUST** be the level its right applies to (namespace for `git.ns.admin` and `git.repo.create`, repository for `git.repo.own` and `git.repo.maintain`). Otherwise: `git-ns:scopeViolation`.
2. **No escalation.** Nobody grants a right their own rights do not carry grant authority for (the table above). Otherwise: `git-ns:escalation`. An actor holding no right on or above the resource at all is refused with the framework's `permissionDenied`.
3. **Last-owner invariant.** A repository that is not `unmanaged` always has at least one owner by explicit, *counting* record. Revoking or transferring away the last one is refused with `git-ns:lastOwner`. When the last owner leaves the community, ownership passes to the namespace admins by implication and the repository becomes `orphaned` until one of them names a new owner.
4. **Last-admin invariant.** A bound namespace always has at least one `git.ns.admin` by explicit, *counting* record. Revoking the last one is refused with `git-ns:lastAdmin`.

   A record **counts** toward rules 3 and 4 when it carries no `expiresAt` and is not an unratified break-glass record. A record made under [the single-administrator waiver](#the-single-administrator-waiver) of rule 7 is not a break-glass record, and counts. A record with an expiry lapses on its own, with nobody asked, so if it counted, an admin could resign in favour of a co-admin expiring next week and leave the namespace headless without any refusal having had the chance to fire. An unratified break-glass record is provisional: any other administrator may revoke it, which the invariants must not stop them doing. Records that do not count are still live — they confer their rights, are published, and keep a namespace from being headless — they only never make a revocation of someone else's record permissible.
5. **Members-only floor.** An *elevated* right — `git.ns.admin`, `git.repo.create` or `git.repo.own` — goes only to a subject that is a current member of the community, holding standing in the VTC's access-control records, and is granted only by an actor who is one. A non-member cannot be reached by the membership lifecycle that revokes rights on departure, and a DID the VTC does not know as a member — a fresh `did:key`, say — would otherwise let anyone who may grant an elevated right hand it to a second identity they control, sidestepping rule 7. Otherwise: `git-ns:membersOnly`. The floor binds every task that records an elevated right ([Tasks the rule binds](#tasks-the-separation-of-duties-rule-binds), `git-ns/repo/transfer` included), and community policy cannot waive it. Whether `git.repo.maintain` and `git.commit.sign` may go to non-members — an open-source contributor with a DID, signing commits — is the community's policy, not this rule.
6. **Policy may only narrow.** After the rules above pass, the VTC evaluates the community's git-namespace policy (which forges and visibilities are allowed, who may receive `git.repo.create`, whether and for how long non-members may hold `git.commit.sign`, and so on). Policy can refuse, with `git-ns:policyDenied`; it can never admit a request the rules above refuse.
7. **Separation of duties.** An actor **MUST NOT** grant an *elevated* right — `git.ns.admin`, `git.repo.create` or `git.repo.own` — to themselves. Otherwise: `git-ns:selfGrantNotAllowed`. The comparison is between the grant's `subject` and the DID the VTC resolved the actor to — after any delegation the VTC honours (a signing key acting for an administrator's DID, say), so a delegated key cannot grant its principal what the principal may not grant themselves. Self-grants of `git.repo.maintain` and `git.commit.sign` are allowed: neither carries authority over anyone else's rights. The refusal's message **SHOULD** name [`git-ns/right/break-glass`](../../break-glass/0.2/spec.md), which is the one way an actor records an elevated right for themselves — save only [the single-administrator waiver](#the-single-administrator-waiver) below, where nobody else could make the grant — and which makes that act explicit, justified, step-up-gated where the VTC's policy says so, and visible to every other administrator until one of them ratifies or revokes it. Community policy cannot waive this rule; it applies before policy is evaluated, as every rule above does.

   Rule 7 is checked before rule 5, so that a non-member granting themselves `git.ns.admin` hears why a self-grant is refused rather than that they are not a member.

### The single-administrator waiver

A community run by one person has nobody to make its administrator's elevated grants and nobody to ratify a break-glass, so rule 7 would leave that administrator unable to own a repository they create or adopt, or to reseat a namespace to themselves, except through break-glass records that stay unratified, and outside the invariants, for ever. A VTC whose **host operator** has configured it for single-administrator operation **MAY** therefore waive rule 7 for one operation by an actor, when **no party other than the actor is eligible to make the grant**: no other holder of a right whose grant authority covers the right on the resource (rules 1 and 2 — an owner of an existing repository can make another owner), and no other administrator who could ratify or revoke the break-glass record the self-grant would otherwise have to be. Single-administrator operation is a host-level setting, outside the community's git-namespace policy (the VTI specification states it as VTI-APV-022); community policy cannot turn it on, and cannot waive rule 7 by any other route. Where any other eligible party exists, rule 7 applies unchanged, whatever the host configuration: the grant goes through them, or through break-glass.

A VTC that waives rule 7 for an operation:

1. **MUST** require the actor's step-up bound to that operation — an authentication step the VTC asks for after every check that decides whether the operation is allowed and before anything is written, bound to the request document as sent (by its digest, say), so that it cannot be spent on any other operation. Until the step is done it answers with the refusal its own step-up mechanism defines, and the same document is sent again once it is.
2. **MUST** record an audit event at the **highest severity its audit history has**, naming the actor, the rule waived, the task and its document, the right and the resource, **before** it writes the record. If the audit event cannot be recorded, it **MUST** refuse the request and record nothing.
3. **MUST** keep with the record that it was made under the waiver — when, and by which task — and **MUST** mark the response so that the waiver is visible to the actor, in the response payload's `ext` under a member the VTC defines (this specification does not fix its name). A VTC **SHOULD** show the mark wherever its administrators read the namespace's rights. `RightRecord` carries no member for it, and the record is published exactly as any other.
4. Counts the record toward rules 3 and 4 like any other record without an `expiresAt`. Unlike an unratified break-glass record it is not provisional: there is no other administrator whose revocation the invariants would need to leave room for, and in such a community it is how rights are normally held. There is nothing to ratify.

The waiver lifts rule 7 and nothing else. Rules 1, 2 and 5 and the community's policy still apply, and policy may still refuse. It is available to every task the rule binds ([below](#tasks-the-separation-of-duties-rule-binds)), each of which applies it in the step where it would otherwise refuse with `git-ns:selfGrantNotAllowed`.

### Tasks the separation-of-duties rule binds

Fixed rule 7 binds every task that records a right on the actor's own authority, at every version a VTC implementing this specification serves:

| Task | What would be a self-grant |
|---|---|
| `git-ns/right/grant` | `subject` is the actor and `right` is elevated |
| `git-ns/drift/resolve` 0.3, `adopt` | the member the adoption names is the actor, and the right it records is elevated |
| [`git-ns/repo/adopt`](../../../repo/adopt/0.3/spec.md) | the actor names themselves in `owners` of a repository they do not already own by explicit record |
| `git-ns/namespace/reseat` 0.3 | `subject` is the administrator reseating |
| [`git-ns/repo/create`](../../../repo/create/0.4/spec.md) | the actor's `git.repo.create` is only implied by their `git.ns.admin`, and the repository's owners (the actor, when `owners` is absent) include the actor |

Each is refused with `git-ns:selfGrantNotAllowed`, which `git-ns/drift/resolve` 0.3 and `git-ns/namespace/reseat` 0.3 declare, unless [the single-administrator waiver](#the-single-administrator-waiver) applies; the break-glass task covers the same needs (a community administrator reseating a headless namespace to themselves is a break-glass of `git.ns.admin`).

One task records an elevated right for the actor by design and is **not** a self-grant: [`git-ns/namespace/bind`](../../../namespace/bind/0.2/spec.md), whose binding administrator receives the namespace's first `git.ns.admin` because no right exists yet that anyone else could grant.

`git-ns/repo/create` makes its creator the owner only on the strength of a `git.repo.create` held **by explicit record** — granted by someone else, or recorded through break-glass, which is itself audited and shown to every administrator until ratified or revoked. A `git.repo.create` that is only *implied* by `git.ns.admin` carries no creator ownership: without this, every namespace admin could give themselves `git.repo.own`, and with it a forge admin role, on as many repositories as they cared to create, with nobody else involved. Such an actor names someone else as owner, or breaks the glass once for `git.repo.create` on the namespace, after which the repositories they create are theirs. Where nobody else could make the grant, a VTC in single-administrator operation **MAY** instead waive rule 7 for each such creation ([the single-administrator waiver](#the-single-administrator-waiver)).

### Resources

Resources are forge-qualified and lowercase — `<forge-host>/<owner>` for a namespace, or `<forge-host>/<owner>/<repo-path>` for one repository — and are never accepted without their forge. The owner is always one segment: the organisation or user, or on a forge with nested groups the top-level group. The repository path is the rest of the repository's path on the forge: one segment on GitHub and Forgejo, and on GitLab the subgroups between the top-level group and the project followed by the project, 1 to 21 segments (`gitlab.com/acme/platform/tools/cli`). A resource with one segment after its forge host is therefore a namespace, and one with two or more a repository; a subgroup (`gitlab.com/acme/platform`) is neither, and no right is held on one. Each segment is 1 to 255 characters. A producer lowercases before sending, because forges compare owner and repository names case-insensitively and the registry compares by exact string. Rights on a repository are keyed internally by the forge's repository id, so that when the forge renames a repository the VTC moves its rights to the new resource, and a new repository later created at the old name inherits nothing.

## Definitions

**`subject`** — who receives the right. For `git.commit.sign` it is the DID whose commit signatures the CI check accepts.

**`right`**, **`resource`** — as in the rights model.

**`expiresAt`** — when the right lapses. The VTC withdraws a lapsed right from its registry projection and records the lapse, just as it would a revocation.

**`reason`** — the granter's free text, kept with the record.

## Request

The actor sends the grant to the VTC. See the top-level schema in [`payload.schema.json`](payload.schema.json). A conforming VTC:

1. Applies the [SPEC §7.2](/SPEC.md#72-consumer-requirements) pipeline and resolves the `issuer` to its rights records.
2. Refuses a resource inside no bound namespace with `git-ns:unknownNamespace`, and one inside a `pending` namespace with `git-ns:namespaceNotBound`.
3. For a repository resource, refuses one it does not record with `git-ns:unknownRepo`, and one that is `archived`, `detached` or `unmanaged` with `git-ns:repoNotActive`. A `pendingCreate` repository **MAY** receive grants; they are published when it becomes `active`.
4. Applies the fixed rules in order — rule 7 (or, where it applies, [the single-administrator waiver](#the-single-administrator-waiver)) before rule 5 — then policy.
5. Refuses an `expiresAt` that is not in the future with `git-ns/right/grant:expiryInPast`.
6. Where the subject already holds a live record of the same `right` on the same `resource`, **MUST** return that record unchanged and ignore `expiresAt` and `reason`. Repeating a grant is therefore safe ([SPEC §7.2](/SPEC.md#72-consumer-requirements) item 11). To change an expiry, revoke and grant again. An unratified break-glass record is returned unchanged too: ratifying one is [`git-ns/right/ratify`](../../ratify/0.2/spec.md)'s, never a side effect of a grant.
7. Otherwise records the right with `grantedBy` set to the `issuer`, and no `breakGlass`, and publishes it. The response **MUST NOT** be sent before the record is durable. Publication and forge projection are asynchronous; the record is what the response confirms.

During a migration from unqualified `owner/repo` resources, a VTC **MAY** also publish each `git.commit.sign` tuple in the unqualified form. It never accepts an unqualified resource on the wire.

### A namespace admin lets Bob create repositories

```json
{
  "id": "urn:uuid:6f992ea5-95bf-40b9-a6be-b7dec24cbf01",
  "type": "https://trusttasks.org/spec/git-ns/right/grant/0.6",
  "threadId": "urn:uuid:6f992ea5-95bf-40b9-a6be-b7dec24cbf01",
  "issuer": "did:webvh:QmAliceScid1:acme-vtc.example:alice",
  "recipient": "did:webvh:QmVtcScid7:acme-vtc.example",
  "issuedAt": "2026-09-23T10:00:00Z",
  "payload": {
    "subject": "did:webvh:QmBobScid2:acme-vtc.example:bob",
    "right": "git.repo.create",
    "resource": "github.com/acme",
    "reason": "Starting the gadgets line"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:webvh:QmAliceScid1:acme-vtc.example:alice#key-1",
    "created": "2026-09-23T10:00:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z1AUm77BtBhgbq5F32U342uC65uF2CTarSEpsY6TycKX63465sLaxoS1qT855iZWG2cAtJnL5yi4oAyY8FZYi7s"
  }
}
```

### Bob, owner of `github.com/acme/gadgets`, lets an outside contributor sign commits for ninety days

Whether Dan, who is not a member, may hold `git.commit.sign` at all is the community's policy; the fixed rules only require that Bob owns the repository.

```json
{
  "id": "urn:uuid:6f992ea5-95bf-40b9-a6be-b7dec24cbf03",
  "type": "https://trusttasks.org/spec/git-ns/right/grant/0.6",
  "threadId": "urn:uuid:6f992ea5-95bf-40b9-a6be-b7dec24cbf03",
  "issuer": "did:webvh:QmBobScid2:acme-vtc.example:bob",
  "recipient": "did:webvh:QmVtcScid7:acme-vtc.example",
  "issuedAt": "2026-09-23T11:00:00Z",
  "payload": {
    "subject": "did:webvh:QmDanScid4:dan.example",
    "right": "git.commit.sign",
    "resource": "github.com/acme/gadgets",
    "expiresAt": "2026-12-22T00:00:00Z",
    "reason": "External contributor for the 1.0 push"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:webvh:QmBobScid2:acme-vtc.example:bob#key-1",
    "created": "2026-09-23T11:00:00Z",
    "proofPurpose": "authentication",
    "proofValue": "zruBgAAFQz8BXbHiPTQCnaFN3AaPrStzvD6xULYjck5grZhMF4r27L3r6M1qS1pp7rMWZCELSxTeBJ4pqTR9KMx"
  }
}
```

### Carol, owner of a GitLab project two subgroups deep, lets Erin sign commits there

`gitlab.com/acme/platform/tools/cli` is one repository of the namespace `gitlab.com/acme`: the repository path holds the subgroups `platform` and `tools` and the project `cli`. A grant on the subgroup `gitlab.com/acme/platform` itself would be refused, since a subgroup is not a resource.

```json
{
  "id": "urn:uuid:3c1f7a52-8d0e-4b6a-9f2e-5a7d1c9e4b03",
  "type": "https://trusttasks.org/spec/git-ns/right/grant/0.6",
  "threadId": "urn:uuid:3c1f7a52-8d0e-4b6a-9f2e-5a7d1c9e4b03",
  "issuer": "did:webvh:QmCarolScid3:acme-vtc.example:carol",
  "recipient": "did:webvh:QmVtcScid7:acme-vtc.example",
  "issuedAt": "2026-10-13T09:00:00Z",
  "payload": {
    "subject": "did:webvh:QmErinScid5:acme-vtc.example:erin",
    "right": "git.commit.sign",
    "resource": "gitlab.com/acme/platform/tools/cli"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:webvh:QmCarolScid3:acme-vtc.example:carol#key-1",
    "created": "2026-10-13T09:00:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z3FXQjecWufY46yg5abdVZsXqLhxhueuSoZgNSARiKBk9czhSePTFehP8c3PGfb6a22gkfUKKuxvFpXXHdXpLpVkj"
  }
}
```

## Response

The VTC, now responding, returns the record, per the sub-schema reachable via `$anchor: "response"` in [`payload.schema.json`](payload.schema.json). Refusals use `trust-task-error` with `permissionDenied` or one of this specification's codes.

### The recorded right

```json
{
  "id": "urn:uuid:6f992ea5-95bf-40b9-a6be-b7dec24cbf02",
  "type": "https://trusttasks.org/spec/git-ns/right/grant/0.6#response",
  "threadId": "urn:uuid:6f992ea5-95bf-40b9-a6be-b7dec24cbf01",
  "issuer": "did:webvh:QmVtcScid7:acme-vtc.example",
  "recipient": "did:webvh:QmAliceScid1:acme-vtc.example:alice",
  "issuedAt": "2026-09-23T10:00:01Z",
  "payload": {
    "right": {
      "subject": "did:webvh:QmBobScid2:acme-vtc.example:bob",
      "right": "git.repo.create",
      "resource": "github.com/acme",
      "grantedBy": "did:webvh:QmAliceScid1:acme-vtc.example:alice",
      "grantedAt": "2026-09-23T10:00:01Z",
      "reason": "Starting the gadgets line"
    }
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:webvh:QmVtcScid7:acme-vtc.example#key-1",
    "created": "2026-09-23T10:00:01Z",
    "proofPurpose": "authentication",
    "proofValue": "zVby74ybhcW78BE5wAyg7Y4pQN5GGcDCZp9FC8eXPZ8wCJcFwLHi6Fc6T9P8Ma7EKVQQ7d5DWinWJJB3pyB4Nmc"
  }
}
```

### Dan's commit right

```json
{
  "id": "urn:uuid:6f992ea5-95bf-40b9-a6be-b7dec24cbf04",
  "type": "https://trusttasks.org/spec/git-ns/right/grant/0.6#response",
  "threadId": "urn:uuid:6f992ea5-95bf-40b9-a6be-b7dec24cbf03",
  "issuer": "did:webvh:QmVtcScid7:acme-vtc.example",
  "recipient": "did:webvh:QmBobScid2:acme-vtc.example:bob",
  "issuedAt": "2026-09-23T11:00:01Z",
  "payload": {
    "right": {
      "subject": "did:webvh:QmDanScid4:dan.example",
      "right": "git.commit.sign",
      "resource": "github.com/acme/gadgets",
      "grantedBy": "did:webvh:QmBobScid2:acme-vtc.example:bob",
      "grantedAt": "2026-09-23T11:00:01Z",
      "expiresAt": "2026-12-22T00:00:00Z",
      "reason": "External contributor for the 1.0 push"
    }
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:webvh:QmVtcScid7:acme-vtc.example#key-1",
    "created": "2026-09-23T11:00:01Z",
    "proofPurpose": "authentication",
    "proofValue": "z6KcSaifkLYVnwMJYGU6GdqtGuM9XY1ofD382spt35DWmSnAuVKZ7iXiNj1VTJsMPkjJAuQxikkvFxZ2x7U69nk"
  }
}
```

### Alice tries to make herself owner of `github.com/acme/widgets`

Alice is a namespace admin of `acme`, so she has an owner's authority on `widgets` by implication, and an explicit `git.repo.own` would give her the forge role that a namespace admin does not get. The grant names her as its own subject.

```json
{
  "id": "urn:uuid:6f992ea5-95bf-40b9-a6be-b7dec24cbf06",
  "type": "https://trusttasks.org/spec/trust-task-error/0.5",
  "threadId": "urn:uuid:6f992ea5-95bf-40b9-a6be-b7dec24cbf05",
  "issuer": "did:webvh:QmVtcScid7:acme-vtc.example",
  "recipient": "did:webvh:QmAliceScid1:acme-vtc.example:alice",
  "issuedAt": "2026-09-25T10:00:01Z",
  "payload": {
    "code": "git-ns:selfGrantNotAllowed",
    "message": "git.repo.own is an elevated right, and you cannot grant it to yourself. Ask another owner or namespace admin to grant it, or, if nobody else can, use git-ns/right/break-glass.",
    "retryable": false,
    "inResponseTo": {
      "typeUri": "https://trusttasks.org/spec/git-ns/right/grant/0.6",
      "id": "urn:uuid:6f992ea5-95bf-40b9-a6be-b7dec24cbf05"
    }
  }
}
```

## Security & Privacy

### Data carried

The request names one DID, one right and one resource, with an optional expiry and reason. The response returns the record. `reason` is free text: a granter **MUST NOT** put in it anything they would not show every owner and namespace admin of the resource, and a VTC **MUST NOT** publish it to the registry.

### Correlation

The VTC declares `identifierScope: public`. Its DID is the `authority` of every published right and is what each repository's CI check names as its trust anchor; a pairwise identifier would make the rights unverifiable to exactly the verifiers they are for. The actor declares `pairwise`: only this VTC needs to recognise it.

The right itself is public by design once published: the registry answers anonymous queries, so anyone can learn that `subject` holds `right` on `resource`. That is what makes the CI check verifiable, and a granter should treat every grant as a public statement linking the subject's DID to the resource. `grantedBy` and `reason` stay inside the VTC.

### Retention

Durable. The VTC keeps every grant, and its revocation or lapse, as an audit record for as long as it governs the namespace: whether a commit was trusted when it was made is answered from that history, as is a review of who granted what after a member leaves.

### Separation of duties

An elevated right carries authority over other people's rights, so a person who can give one to themselves can widen their own authority with nobody else involved, and nobody else need notice. Fixed rule 7 closes that path: every elevated right is either granted by someone other than its holder, or recorded through [`git-ns/right/break-glass`](../../break-glass/0.2/spec.md), where the act is explicit, justified, and shown to every other administrator until one of them ratifies or revokes it. Fixed rule 5 keeps an elevated right from going to, or being granted by, a DID the community does not know as a member, so a throwaway DID cannot stand in for a second person.

The rule does not stop two people colluding. **Two member DIDs held by one person are out of scope for the DID comparison:** a VTC compares DIDs, and cannot tell from them that two members are one human. Whether each member is a distinct person is the membership process's question (vetting, personhood), and the audit history, which names both granter and grantee, is what answers it after the fact.

### Consent/purpose

The purpose is to decide who may act on a repository and whose commits its CI check accepts. The VTC **MUST NOT** use grants, or the linking of DIDs to resources, for anything else. Whether the subject must agree to receive a right, and whether any grant warrants a step-up for the actor, are the VTC's policy; per [SPEC §7.3](/SPEC.md#73-specification-requirements) item 13, this specification does not decide them.
