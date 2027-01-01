# acl — category conventions (AclEntry 0.6)

This document records the conventions shared by every specification under the
`acl/` category that references
[`acl-entry.schema.json`](acl-entry.schema.json) **0.6**. It is descriptive;
where it could conflict with a specific spec, **that spec's own front matter and
payload schema are authoritative.** The 0.1 – 0.5 conventions
([`../0.1/CONVENTIONS.md`](../0.1/CONVENTIONS.md),
[`../0.2/CONVENTIONS.md`](../0.2/CONVENTIONS.md),
[`../0.3/CONVENTIONS.md`](../0.3/CONVENTIONS.md),
[`../0.4/CONVENTIONS.md`](../0.4/CONVENTIONS.md),
[`../0.5/CONVENTIONS.md`](../0.5/CONVENTIONS.md)) continue to govern the tasks
on those versions.

**What 0.6 adds to 0.5:** two suspension causes, for the two departures 0.5
could not name (§15 items 1 and 8).

- `removed`: a maintainer removes entries other than by a revocation, a lapse
  or a withdrawal — when the context an entry was scoped to, or the identity it
  was held for, is deleted, or when an ephemeral provisioning entry is replaced
  by the entry it rolls over to. That removal is a departure, and suspends
  every dependant it does not transfer to an adopting entry the removing
  operation itself names (§15 item 4).
- `authorityRemoved`: removing `service-owner` from an entry (or moving an entry
  of a service to another context, §15 item 1), without removing
  the entry, is a departure for the dependants it wrote under that capability
  (VTI-ACL-074, VTI-CTX-045 item 2).

0.5 had no cause for either, and a maintainer had to state `revoked`, which
tells an administrator reviewing the suspension that a revocation was made — and
a revocation record written (VTI-ACL-083) — when none was. Nothing else
changes: 0.6 keeps every member, required member, constraint and definition of
0.5, and the tasks that pin it (§10) each extend the version they follow. §17
says how a maintainer renders either cause to a task still on 0.5.

**What 0.5 adds to 0.4:** the distinction the VTI specification draws between
an **ordinary entry** and a **delegation**, and what happens to both when the
entry that wrote them goes.

- `delegator` replaces `delegatedBy`. 0.4 read every grant as a delegation,
  bounded at every use by its granter. The VTI specification does not: an
  ordinary entry is bounded by its writer **when it is written** (VTI-ACL-053),
  and only an entry its writer marks as a delegation stands or falls with the
  writer's authority at every use (VTI-ACL-071). The writer marks it by naming
  itself as `delegator`; absent means ordinary (§9).
- `redelegate` is the explicit permission to re-delegate, absent meaning not
  permitted (VTI-ACL-073). 0.4 left it to a capability in each maintainer's
  registry (§9).
- `claimBy` is a bootstrap claim deadline beside `expiresAt` (VTI-CLT-014):
  past it an unrotated entry confers nothing, and until `acl/swap-key` clears it
  the entry writes no entry for another subject (§14).
- `writer` records the entry that wrote the entry, followed through rotation,
  so that the dependants of any entry can be found (VTI-ACL-074), and
  `suspension` marks an entry suspended because its writer or delegator
  departed — an entry that then confers nothing until it is re-established or
  withdrawn (VTI-ACL-075 – 078, §15).
- `AclEntryIntent` is the entry a producer asks for: an AclEntry without its
  maintainer-populated members, which `acl/grant/0.5` takes in place of a whole
  entry whose `version` and provenance a producer was told to leave out.

§15 follows the VTI specification's rules for a departing writer
(VTI-ACL-074 – 079).

**What 0.4 added to 0.3:** one member, `version` — the version of the entry as
stored, REQUIRED, assigned by the maintainer on every write (§13). It confers
nothing. It exists so that a party that read an entry can name the state it
read, and so that an amendment computed from that read is refused, rather than
applied over a change made in between. No authority-bearing member changed. 0.4
also bounded the request-side lists 0.3 left unbounded: at most 256 contexts in
an authority scope, 512 grants in a capability or approvable-capability scope,
and 256 keys in a key scope.

**What 0.3 added to 0.2:** one axis, `purposes` — what the subject may use
content it reads *for* (§12). It is REQUIRED and explicit like `act`, `keys`
and `capabilities`, and nothing else changes. The requirements are the VTI
specification's VTI-ACL-100 – 110.

The one idea behind every change since 0.2: **authority is stated, never inferred
from a shape.** A grant is a statement about authority; whether a list is empty,
absent or omitted by a serializer is a property of an encoder. Where the second
is allowed to imply the first, the authority a deployment holds depends on a
library's configuration.

## 1. Shared schema components

[`acl-entry.schema.json`](acl-entry.schema.json) — `$defs`:

| Definition | What it is |
|---|---|
| `AclEntry` | One access-control entry: subject, role, act scope, approve scope, capabilities, approvable capabilities, key scope, purpose scope, its delegator and permission to re-delegate where it is a delegation, its writer, its claim deadline, step-up, its suspension where it is suspended, and the version of the entry as stored. |
| `AclEntryIntent` | The entry a producer asks for: `AclEntry` without `version`, `writer`, `suspension` and the provenance members. |
| `Suspension` | Why, since when and until when a dependant is suspended: the departed subject, the cause, `suspendedAt` and the `withdrawAfter` deadline (§15). |
| `Dependant` | One dependant of an entry — an entry, a grant carried on an entry, an appointment, a group binding, or a creator or owner record — by kind, subject and resource (§15). |
| `SuspendedDependant` | A dependant with its `Suspension`, and the entry itself where it is one. |
| `AuthorityScope` | The explicit three-shape scope used for both `act` and `approve`: `{"scope":"all"}`, `{"scope":"none"}`, or `{"scope":"contexts","contexts":[…]}` with at least one path. |
| `KeyScope` | The explicit key scope: `{"scope":"all"}`, `{"scope":"none"}`, or `{"scope":"listed","keys":[…]}` with at least one key. |
| `PurposeScope` | The explicit purpose scope: `{"scope":"any"}` or `{"scope":"listed","purposes":[…]}` with at least one `Purpose`. |
| `Purpose` | A purpose: a lowerCamelCase name registered in the VTI specification's purpose registry, or an absolute IRI. |
| `CapabilityScope` | The explicit capability scope: `{"scope":"ceiling"}`, `{"scope":"none"}`, or `{"scope":"listed","grants":[CapabilityGrant, …]}` with at least one grant. |
| `ApproveCapabilityScope` | The same three shapes for approvable capabilities, with `CapabilityRef` grants. |
| `CapabilityRef` | A capability, optionally qualified by a resource. Names a capability without granting it — role ceilings, `approveCapabilities`. |
| `CapabilityGrant` | A `CapabilityRef` held by an entry, optionally marked `additive`. |
| `Capability`, `ResourceQualifier`, `ContextPath` | The opaque identifier grammars. |

Other families reuse `CapabilityRef` / `CapabilityGrant` by cross-file `$ref`
(the `vtc/roles` role definitions do), so a capability means the same thing on
an entry and on the role that bounds it.

## 2. Recipient party and proof convention

Unchanged from 0.1. Every `acl/` task is addressed to the **ACL maintainer**
(`member: recipient`, `REQUIRED`). Tasks that mutate the list declare
`proofRequirement: REQUIRED`; read-only tasks declare `RECOMMENDED`.

## 3. Cross-slug extended error codes

Unchanged from 0.1 §4: a consumer surfacing a rule declared on a related spec
namespaces the code under the slug it is *processing*
(`acl/update:capabilityOutsideCeiling`, never `acl/grant:…`). Local parts are
lowerCamelCase.

## 4. Every axis is explicit

Six members state authority. Five take exactly one of three explicit shapes,
and `purposes` one of two. `act`, `keys`, `capabilities` and `purposes` are
**REQUIRED**; `approve` and
`approveCapabilities` are optional, and their absence means **none**:

| Member | Unrestricted | Nothing | Narrowed (never empty) |
|---|---|---|---|
| `act` | `{"scope":"all"}` | `{"scope":"none"}` | `{"scope":"contexts","contexts":[…]}` |
| `approve` (absent = none) | `{"scope":"all"}` | `{"scope":"none"}` | `{"scope":"contexts","contexts":[…]}` |
| `keys` | `{"scope":"all"}` — every key `act` reaches | `{"scope":"none"}` | `{"scope":"listed","keys":[…]}` |
| `capabilities` | `{"scope":"ceiling"}` — the role's full ceiling | `{"scope":"none"}` | `{"scope":"listed","grants":[…]}` |
| `approveCapabilities` (absent = none) | `{"scope":"ceiling"}` — the role's approve ceiling | `{"scope":"none"}` | `{"scope":"listed","grants":[…]}` |
| `purposes` | `{"scope":"any"}` — every purpose but `modelTraining` | — (a subject that may read nothing is narrowed by `act` and `capabilities`) | `{"scope":"listed","purposes":[…]}` |

For `act` in particular:

| Value | Meaning |
|---|---|
| `{"scope": "all"}` | Unrestricted — every context the maintainer holds. On an administrative role, a super-administrator. |
| `{"scope": "none"}` | May act nowhere. A least-privilege approver says this. |
| `{"scope": "contexts", "contexts": ["…", …]}` | The named contexts and their descendants, and nowhere else. `contexts` is never empty. |

Rules a consumer applies:

1. **An empty list is invalid** on every axis — `contexts`, `keys`, `grants`, `purposes` —
   not a fourth value. It is not the unrestricted value and it is not `none`;
   the schema rejects it, and a consumer that receives one by a path that
   skipped validation MUST refuse the entry.
2. **An entry without `act`, `keys`, `capabilities` or `purposes` is malformed** and MUST
   be refused. There is no default.
3. **Role and act scope are independent.** A consumer MUST NOT compute either
   from the other, and MUST refuse an entry that omits either.
4. A maintainer **without contexts** — a community node, for instance, that
   narrows administrative authority by resource qualifier (§6) rather than by
   location — states `all` or `none` only, and SHOULD refuse a `contexts`
   value it cannot interpret rather than ignore it.

## 5. Absence derives no authority

0.1 had three members whose meaning depended on absent-vs-empty: `scopes`,
`allowedKeys` and `approve.scopes`. 0.2 has none. Every authority-bearing
member is either REQUIRED and explicit (`act`, `keys`, `capabilities`,
`purposes`) or, where
optional, means **none** when absent (`approve`, `approveCapabilities`, and
since 0.5 `redelegate`, whose absence does not permit re-delegation).
Nothing a serializer can do to those members — omitting an empty array,
dropping a null, applying a default — turns a narrow grant into a wide one: the
result is a document that fails validation, or one that confers less.

Four members restrict rather than confer, and narrow the entry only when
present: `expiresAt`, `claimBy`, `delegator` and `suspension`. Dropping one of
those does widen what a rendering of the entry says, which is why a consumer
evaluates them on **its own stored entry** at every decision, never on an
entry a party sends it, and why `AclEntryIntent` cannot carry `suspension` at
all. A client that relays an entry it read MUST NOT drop them.

The unrestricted value on each axis is spelt out (`all`, `ceiling`, `any`), so a
reader never has to infer "unrestricted" from a missing list. Implementations in
typed languages SHOULD model each scope as a closed sum type and SHOULD NOT give
any of them a default value.

## 6. Capabilities

A **capability** names one power that can be gated separately from the role
that ordinarily implies it. Capability identifiers and the registry they come
from are the maintainer's; this family keeps them opaque. A capability MAY be
qualified by a **resource** (`git.repo.manage` @ `git-ns:github.com/acme`):
an unqualified capability covers every resource of its kind, and a qualified one
covers its resource and the resources inside it, by the maintainer's
containment rule.

The effective capability set of an entry is:

```
capabilities = ceiling  → effective = role.ceiling
capabilities = none     → effective = ∅
capabilities = listed   → effective = (role.ceiling ∩ grants[non-additive]) ∪ grants[additive]
```

Four rules, each refused **when the grant is written**, never applied by
silently dropping the offending capability:

1. **Outside the ceiling.** A non-additive capability the role's ceiling does
   not include is refused (`capabilityOutsideCeiling`). Refusing by name sends
   the author back to the role, which is the decision that needs revisiting.
2. **Unknown.** A capability the maintainer does not recognise is refused
   (`unknownCapability`), and a consumer reading a stored entry never treats an
   unrecognised capability as granted. A node built before a capability was
   registered has no basis for granting it.
3. **Additive.** An additive capability is one no role implies. It is marked
   `additive: true`, and granting it requires the granter to hold unrestricted
   act authority (`additiveRequiresUnrestricted`). `additive: true` on a
   capability the ceiling already includes is refused (`additiveWithinCeiling`):
   otherwise the flag would let an ordinary capability survive a later role
   change that should have removed it.
4. **Containment of a qualifier.** A grant at a qualifier is bounded by the
   granter's own holding: the granter must hold the capability at a qualifier at
   least as wide (§9).

A qualified capability confers nothing without a live entry for the same
subject. It is a member of the entry, not a right held beside it.

## 7. Act vs approve — two independent axes

| Axis | Location | Capability | Answers |
|---|---|---|---|
| **act** | `act` | `capabilities` | may this subject *do* X? |
| **approve** | `approve` | `approveCapabilities` | may this subject *ratify someone else doing* X? |

They are independent in both directions, and a consumer **MUST** resolve them
separately:

1. **Approve authority is not authority to act.** Answering "may this party do
   X" from `approve` grants an approver the power it was only meant to sign off
   on.
2. **Absent `approve` and absent `approveCapabilities` mean none.** A consumer that has not implemented the
   member confers less than the producer intended. Producers SHOULD state
   `{"scope": "none"}` rather than rely on the omission.
3. **`approveCapabilities` is bounded by `approve`.** With `approve` absent or
   `none`, `approveCapabilities` confers nothing, whatever it lists.
4. **The least-privilege approver is expressible**: `act: {scope: none}`,
   `capabilities: {scope: none}`, an approve scope, and the capabilities it
   may approve. It satisfies an approval inside its approve scope and cannot
   initiate any change.

## 8. Mapping a 0.1 entry onto 0.2

0.1's `scopes` was ambiguous on the wire: at several maintainers an empty or
absent list meant *unrestricted* for an administrative role and *authorized
nowhere* for every other role. The meaning lived in a maintainer convention the
document did not carry, which is why 0.2 replaces it rather than amending it.

A maintainer that serves both versions maps 0.1 → 0.2 as follows, and SHOULD
document the role set it applies rule 2 to:

| 0.1 | 0.2 |
|---|---|
| `scopes` non-empty | `act: {"scope": "contexts", "contexts": scopes}` |
| `scopes` absent or empty, and the maintainer's documented convention reads that as unrestricted **for this role** | `act: {"scope": "all"}` |
| `scopes` absent or empty, any other case | `act: {"scope": "none"}` — the least-authority reading |
| `approve.all: true` | `approve: {"scope": "all"}` |
| `approve.scopes` non-empty (and `all` absent or false) | `approve: {"scope": "contexts", "contexts": approve.scopes}` |
| `approve` absent, `approve.scopes` empty | `approve` absent (none) |
| `allowedKeys` absent (or `null`) | `keys: {"scope": "all"}` |
| `allowedKeys` empty | `keys: {"scope": "none"}` |
| `allowedKeys` non-empty | `keys: {"scope": "listed", "keys": allowedKeys}` |
| `label`, timestamps, `stepUp`, `ext` | unchanged |
| — | `capabilities: {"scope": "ceiling"}` (0.1 had no narrowing) |
| — | `approveCapabilities: {"scope": "ceiling"}` where the entry's 0.1 `approve` conferred anything; absent otherwise |
| — | `delegatedBy` from the maintainer's provenance where it has it; otherwise absent |

A maintainer that cannot determine which convention produced a 0.1 entry MUST
take the least-authority row. Going the other way — rendering a 0.2 entry as
0.1 for a 0.1 client — a maintainer MUST NOT render `act: {scope: none}` as an
empty `scopes` list to a client whose convention would read it as
unrestricted; it SHOULD refuse to render an entry 0.1 cannot express
(`capabilities` other than `ceiling`, `approveCapabilities` other than
`ceiling` or absent, `act: none` on an administrative role) rather than render a lossy approximation.

## 8a. Mapping a 0.2 entry onto 0.3

| 0.2 | 0.3 |
|---|---|
| every member | unchanged |
| — | `purposes: {"scope": "any"}` |

`any` is the authority a 0.2 entry already held, because 0.2 had no purpose
narrowing; writing it makes that authority a statement rather than an inference
(VTI-ACL-101). A maintainer writes it on every entry it holds **before** it
serves a purpose-bound operation under that entry, and never serves one under
an entry that does not state it.

Going the other way — rendering a 0.3 entry as 0.2 for a 0.2 client — a
maintainer MUST NOT drop a `listed` purpose scope silently: a 0.2 client would
read the entry as wider than it is, and might delegate from it. It SHOULD refuse
to render an entry whose `purposes` is not `any`, or render it with a note in
`ext` the client is told to read, rather than render the narrower entry as an
unnarrowed one.

## 9. Bounds on the writer, ordinary entries and delegations

Every write — a create or a modify, by any task — is bounded by **the writer's
own stored entry** when it is written (VTI-ACL-053). A consumer evaluates it
against that stored entry, never against a credential summarising it, and
refuses the write of a writer with no live entry, of a writer whose entry is
suspended (§15), and of a writer whose entry still carries a `claimBy` deadline
for any subject other than its own (§14). The resulting entry MUST NOT exceed
the writer on any axis:

| Axis | Bound | Code |
|---|---|---|
| role | not above the writer's | `permissionDenied` |
| act scope | within the writer's act scope | `delegationExceedsGranter` |
| capabilities | each held by the writer at a qualifier at least as wide | `delegationExceedsGranter` |
| additive capabilities | writer has `act: {scope: all}` | `additiveRequiresUnrestricted` |
| approve scope / approvable capabilities | within the writer's own approve scope and approvable set | `approveWiderThanGranter` |
| keys | where the writer's `keys` is not `all`, within the writer's keys | `delegationExceedsGranter` |
| expiry | where the writer's entry expires, no later | `delegationExceedsGranter` |
| step-up | where the writer's entry carries a step-up requirement, one at least as strict | `delegationExceedsGranter` |
| re-delegation | `redelegate: true` only where the writer's own entry states `true` | `delegationExceedsGranter` |
| purposes | where the writer's `purposes` is a list, within it; `modelTraining` only where the writer's own list names it | `purposeOutsideDelegator` |

**Every axis that can be narrowed can be widened again**, so the bound applies
to all of them: replacing a capability list with `ceiling`, a key list with
`all`, a purpose list with `any`, lifting an expiry or widening an approve
scope is a grant, and is bounded like one. The codes keep their 0.4 names,
`delegationExceedsGranter` and `purposeOutsideDelegator`, although since 0.5
they bound every writer and not only a delegator.

The maintainer records the writer of every entry in `writer` and its author in
`createdBy`, and MUST be able to answer, for any action, which entry authorized
it and who created that entry (VTI-ACL-072).

### Ordinary entries and delegations

The entry a writer writes is one of two kinds, and the writer chooses which
(VTI-ACL-071):

| | Ordinary entry | Delegation |
|---|---|---|
| On the wire | no `delegator` | `delegator` names the writer |
| Bounded by the writer | when written | when written **and at every use**, against the delegating entry as it stands then |
| When the writer narrows | unchanged: it was the node's decision, made by someone entitled to make it | loses at once what the delegating entry lost |
| When the writer's entry is not live | transferred or suspended in the same operation as the departure (§15) | confers nothing, and is transferred or suspended like an ordinary entry (§15) |
| Typical use | an administrator enrolling another administrator, a member, a service | an entry for the writer's own software agent, device or assistant: authority that acts *for* the writer |

1. **The writer can only name itself.** A producer marks a grant as a
   delegation by stating `delegator` equal to its own subject; a consumer
   MUST refuse any other value. The delegating entry is the writer's entry,
   followed through its rotation (VTI-CLT-025), so `delegator` is rewritten when
   that entry is rotated.
2. **A delegation is checked at every use.** A consumer MUST NOT honour, at an
   authorization decision, any authority a delegation holds that its delegating
   entry does not hold at that moment, and MUST honour none while the
   delegating entry is not live, suspended or past an uncleared `claimBy`. This
   is not a re-evaluation the maintainer schedules: it is part of every
   decision.
3. **An ordinary entry is not re-evaluated** when its writer later narrows,
   and nothing in this family withdraws it on that account. It is answered for
   by someone else only when its writer departs (§15). A maintainer that wants
   an entry to lapse with its writer's authority has the writer write it as a
   delegation.
4. **An amendment does not change the kind.** `acl/update` changes neither
   `delegator` nor `writer`. An amendment of a delegation is bounded by its
   delegating entry as well as by the amending party, and one that would leave
   the delegation beyond its delegating entry is refused with
   `delegationExceedsGranter`, because the excess would confer nothing at use.
   0.4's re-delegation of an amended entry to the amending party is gone: an
   entry that should act for another party is written anew, as that party's
   delegation.

### Re-delegation

**Re-delegation** is the writing of a delegation whose delegating entry is
itself a delegation (VTI-ACL-073). A consumer MUST refuse it unless that
delegating entry states `redelegate: true`, and a re-delegated entry MUST NOT
be wider on any axis than the entry it derives from — which item 2 above
holds at every use, along the whole chain. `redelegate` is itself bounded
(the table above): a writer whose own entry does not state `true` cannot write
an entry that does. 0.4 left this permission to a capability in each
maintainer's registry; 0.5 states it on the entry, absent meaning not
permitted, so that a reader of an entry can tell whether its subject may
delegate onward without knowing the maintainer's registry.

## 10. Which task changes what

| Change | Task |
|---|---|
| Add a subject, as an ordinary entry or a delegation, optionally with a claim deadline | [`acl/grant/0.5`](../../grant/0.5/spec.md) |
| Move a subject's role | [`acl/change-role/0.3`](../../change-role/0.3/spec.md) — requires the current role (compare-and-swap) |
| Move an entry to other contexts, some taken away and others given in one write | [`acl/change-act/0.1`](../../change-act/0.1/spec.md) — requires the current act scope (compare-and-swap) |
| Amend act (widening), approve, capabilities, approvable capabilities, keys, purposes, permission to re-delegate, label, expiry, step-up | [`acl/update/0.6`](../../update/0.6/spec.md) — optionally conditional on the entry's `version` (§13) |
| Remove an entry, transferring or suspending its dependants (§15), or narrow its act scope | [`acl/revoke/0.5`](../../revoke/0.5/spec.md) |
| Find the suspended dependants an administrator covers / re-establish one | [`acl/suspended/list/0.2`](../../suspended/list/0.2/spec.md) / [`acl/suspended/re-establish/0.1`](../../suspended/re-establish/0.1/spec.md) |
| Move an entry to a new subject (rotation) | [`acl/swap-key/0.4`](../../swap-key/0.4/spec.md) (§14) |
| Read one / enumerate | [`acl/show/0.6`](../../show/0.6/spec.md) / [`acl/list/0.7`](../../list/0.7/spec.md) |

`acl/change-role/0.3` still carries AclEntry 0.3; a maintainer serving them writes the same
stored entry, assigns it a new version all the same (§13), and renders it to
them as §16 says. `acl/grant/0.5`, `acl/update/0.6` and
`acl/suspended/re-establish/0.1` still carry AclEntry 0.5: none of them returns
a suspended entry — a grant writes a new one, an update refuses a suspended
one, and a re-establishment lifts the suspension — so none of them carries a
`Suspension`, and a maintainer renders their entries as §17 says. A party that wants to see whether an entry is a delegation,
suspended or awaiting its claim reads it with `acl/show/0.6`.

Two boundaries carry over from 0.1 and are enforced, not advisory:

- **`acl/grant` refuses a role change** on an existing subject.
- **`acl/update` refuses a narrowing of `act`**, directing the caller to
  `acl/revoke/0.5`, or to `acl/change-act/0.1` where the entry is to have other
  contexts instead.

`claimBy` is set only by `acl/grant` and cleared only by `acl/swap-key`;
`delegator` and `writer` are set when an entry is written and changed only by a
rotation of the delegating or writing entry, a transfer or a re-establishment
(§15). No amendment changes them.

`capabilities`, `approveCapabilities`, `approve`, `keys` and `purposes` are narrowed
through `acl/update/0.6`, because `acl/revoke/0.5` narrows only the act scope. A narrowing on any of them **is a privilege reduction all the
same**, and a consumer MUST audit it distinctly as a reduction and apply it at
the subject's next authorization decision — never deferring it to the expiry of
a session, token or cached decision.

## 11. Granting authority-conferring powers

Granting the ability to grant — approve scope, `approveCapabilities`, or any
capability the maintainer classes as authority-conferring — is the escalation
vector: a subject that can confer it can manufacture an approver, or an
administrator, for an operation it could not itself authorize. Maintainers
**SHOULD** gate such grants more strictly than ordinary ones and **SHOULD**
audit them distinctly. Whether that gate is a step-up, a consent or an N-of-M
approval is the maintainer's policy; no specification in this family declares
it.

## 12. Purpose of use

`purposes` says what the subject may use content it reads **for**
(VTI-ACL-100 – 110). It bounds **purpose-bound operations**: those that
disclose to the caller content held for the principal — a read of agent memory
(`vta/memory/get`, `vta/memory/list` with values), opening a data room's record
for the principal — and any refusal that carries such content, such as a
version conflict that returns the value it conflicted with (VTI-ACL-102). It
does not bound writes that disclose nothing, nor any operation that reads only
metadata.

1. **The request names the purpose.** A request for a purpose-bound operation
   names the one purpose its caller will use the content for, in the task's own
   `purpose` member. Where the entry lists exactly one purpose, a request MAY
   omit it, and that purpose applies. Where the entry states `any`, a request
   that names none is served and its purpose is recorded as unstated
   (VTI-ACL-103).
2. **A purpose the entry does not grant is refused**, and so is a request that
   names none under an entry listing more than one. The refusal is the task's
   `purposeNotGranted`, distinct from its access refusal, and discloses no
   content (VTI-ACL-104).
3. **`any` never grants `modelTraining`** — training, fine-tuning or evaluating
   a machine-learning model on the content. That purpose is granted only by an
   entry whose list names it (VTI-ACL-105), and delegated only by a granter
   whose own list names it (§9).
4. **Every purpose-bound operation is audited with its purpose**, served or
   refused, or with a statement that none was named (VTI-ACL-106). A purpose is
   not personal data.
5. **Purposes are compared by exact string equality.** A purpose is a
   lowerCamelCase name registered in the VTI specification's purpose registry
   (Appendix H: `personalisation`, `taskExecution`, `analytics`,
   `modelTraining`), or an absolute IRI naming one defined elsewhere, such as a
   W3C Data Privacy Vocabulary purpose. A consumer MUST NOT treat a purpose it
   does not recognise as equal to any other — not to a registered name, not to
   another IRI it believes broader (VTI-ACL-109).
6. **Policy may refuse a purpose when the entry is written** (`purposeRefused`,
   naming it), never by writing the entry without it (VTI-ACL-108).
7. **A purpose is a declaration, not a proof.** No maintainer can observe what
   a subject does with content. The value of the member is that it binds the
   subject to what it declared, in an audit record it cannot alter, at the
   moment it declared it.

## 13. The entry's version, and amending what you read

An entry's `version` names the state of the entry as stored. It exists for one
reason: an amendment is usually computed from a read. A client reads the entry,
changes one member, and — where one wire member carries several independent
things, as `capabilities` carries both a narrowing and any resource-qualified
grants beside it — restates the rest as it read them. Without a precondition,
a change another party made between the read and the write is silently undone
by the restatement, and re-written under the amending party's name. Where the
change undone was a removal, a revocation is reversed by a party that never
asked for it.

1. **The maintainer assigns it.** A maintainer assigns `version` whenever it
   writes an entry — on creation and on every change, by any task that changes
   the stored entry (`acl/grant`, `acl/update`, `acl/change-role`, `acl/change-act`, an
   `acl/revoke` narrowing, `acl/swap-key`), including a task version whose
   response cannot carry it (AclEntry 0.3 has no `version`). A producer never
   sets it: `acl/grant/0.5` takes an `AclEntryIntent`, which has none.
2. **It never names two states of a subject's entry.** Each write assigns a
   value greater than every version the maintainer has previously assigned to
   an entry for the same subject, including an entry since removed. So an entry
   removed and granted again does not return to a version a stale reader holds.
   A single counter across the whole ACL is the simplest way to meet this.
3. **It is compared for equality only.** A reader MUST NOT infer from two
   values how many writes lie between them, nor anything about other entries.
4. **A write that changes nothing need not assign one.** A maintainer MAY keep
   the version of an entry an accepted amendment left unchanged; it MUST assign
   a new one whenever any member of the stored entry changes, `updatedAt` and
   `updatedBy` included.
5. **Amending from a read.** A party that computes an amendment from an entry it
   read **SHOULD** name the version it read as `acl/update`'s `expectedVersion`.
   The maintainer then applies the amendment only if the entry's current version
   is the one named, in the same atomic step as the write, and otherwise refuses
   it with `versionConflict`, writing nothing. The refusal carries the current
   version and entry, so the caller can recompute from the state that won
   instead of re-reading into the same race.
6. **The precondition is never ignored.** A consumer that accepts a task version
   declaring `expectedVersion` MUST evaluate it when present; one that does not
   implement the precondition MUST NOT accept that task version. This is why
   `acl/update/0.5` did not declare `extends` over 0.4: a 0.4 consumer handed a
   0.5 document would ignore the member and apply the write unconditionally.

### Mapping a 0.3 entry onto 0.4

| 0.3 | 0.4 |
|---|---|
| every member | unchanged |
| — | `version`: assigned by the maintainer when it first renders the entry as 0.4, and kept until the entry next changes |

Rendering a 0.4 entry as 0.3 drops `version`; nothing else is lost.

## 14. The bootstrap claim deadline

`claimBy` is the window an enrolling administrator gives a bootstrap identifier
to rotate onto an identifier its client minted (VTI-CLT-014). It sits beside
`expiresAt`, which is the grant's steady-state life, so that one entry carries
a short claim window and a long life without a second, successor entry
(VTI-ACL-054 – 058, withdrawn in its favour).

1. **Set once, by the writer.** A producer states `claimBy` in `acl/grant`'s
   `AclEntryIntent`, earlier than `expiresAt` where both are present. No other
   task sets, moves or clears it, except the rotation of item 4.
2. **Unrotated past the deadline, the entry confers nothing** (VTI-ACL-004),
   evaluated at every authorization decision, not only when a session is
   established. Its lapse is a departure (§15): every dependant is suspended.
3. **Until it is cleared, the entry writes for nobody else** (VTI-ACL-053). A
   consumer MUST refuse a create or modify by an entry carrying `claimBy` of an
   entry for any subject other than the writer's own, so that authority written
   by an unclaimed bootstrap identifier cannot outlive its claim window. The
   task-specific code is `writerUnclaimed`.
4. **Rotation clears it.** [`acl/swap-key/0.4`](../../swap-key/0.4/spec.md) moves the entry to the new subject and
   clears `claimBy` in the same atomic operation, preserving the entry's role,
   act scope, capabilities, keys, approve scope, purposes and `expiresAt`
   exactly (VTI-CLT-029), and its `writer`, `delegator`, `createdAt` and
   `createdBy`.
5. **An entry that will not rotate carries no `claimBy`**, and its writer
   SHOULD give it a short `expiresAt` instead (VTI-CLT-014).

## 15. When a writer departs

This section follows the VTI specification (VTI-ACL-074 – 079). An administrator who leaves takes their own authority with them, but the
entries, delegations, appointments and records they wrote stay behind. Each of
those is either taken over, in the same operation, by an administrator who
could have written it now, or stops working until one does.

1. **Departure.** An entry departs when it is removed by a revocation
   (`acl/revoke`, including each removal of a sweep), when it lapses at its
   `expiresAt` or at an uncleared `claimBy`, when it is withdrawn as a
   suspended dependant (item 6), or when the maintainer removes it in any other
   way — for example because the context it was scoped to, or the identity it
   was held for, was deleted, or because it was an ephemeral provisioning
   entry replaced by the entry it rolled over to. That last is a **removal**:
   like a lapse or a withdrawal it is not a revocation, and writes no
   revocation record (VTI-ACL-083). A rotation is not a departure: the entry
   moves to a new subject and everything that depends on it moves with it.
   Narrowing an entry is not a departure either: an ordinary entry it wrote is
   unchanged, and a delegation is already bounded at every use (§9) — with one
   exception: removing `service-owner` from an entry, without removing the
   entry, is a departure for the dependants it wrote under that capability
   (VTI-ACL-074, VTI-CTX-045 item 2). The entry stays, but the **authority** it
   wrote them under is **removed**, and they are transferred — another service
   owner of the same service whose reach covers a dependant may adopt it
   (VTI-ACL-075 item 1) — or suspended. Moving the
   entry of a service owner, or of a part of its service, to another context
   ([`acl/change-act/0.1`](../../change-act/0.1/spec.md)) removes that authority
   where it was: every dependant the entry wrote within the service and no
   longer covers is suspended in the same way.
2. **Dependants.** The dependants of a departing entry are every entry it wrote
   (`writer`) or is the delegator of (`delegator`), every grant carried on
   another entry that it wrote (a `sign-attestation` grant, VTI-ACL-112), every
   appointment or group binding naming it as appointer or delegator, and every
   record making it the creator or owner of an object, the creator record of a
   context included. A maintainer MUST record, with everything it writes, the
   entry that wrote it, so that the dependants of any entry can be found. Only a
   transfer changes that record (items 3 and 5): an amendment, or a grant that
   re-asserts or widens an existing entry, by another party leaves `writer` as
   it was.
3. **Transfer or suspend, atomically.** In the same atomic operation as the
   departure, each dependant is either **transferred** to an **adopting entry**
   — a live entry, other than the departing one and the dependant itself, that
   holds an administrative role and could itself write the dependant at that
   moment under §9 (and, for a delegation, its at-use bound) — which becomes
   its writer, delegator, appointer, creator or owner and nothing else about it
   changes; or **suspended**, carrying a `Suspension` and conferring no
   authority until it is re-established or withdrawn. An object whose creator
   or owner record is suspended accepts no action that rests on that record. A
   maintainer that cannot record the transfer or suspension of every dependant
   MUST NOT remove the entry.
4. **The revoker states the disposition** ([`acl/revoke/0.5`](../../revoke/0.5/spec.md)). A revocation of an entry with
   dependants is refused unless the request states their disposition: an
   adopting entry, or suspension. The maintainer transfers to a stated adopting
   entry every dependant that entry could write, suspends the rest
   (`adopterIneligible`), and reports which it did for each. It never chooses
   an adopting entry the revoker did not state. A revocation that states the
   departing entry is **compromised** suspends every dependant and transfers
   none, whatever adopting entry it states: an attacker's writes and the
   administrator's own cannot be told apart at the moment of revocation. A
   departure by lapse or by withdrawal, which no caller directs, suspends every
   dependant. A removal (item 1), or the removal of `service-owner` from an
   entry, transfers a dependant only to an adopting entry that meets item 3 and
   that the removing operation itself names — as a provisioning rollover names
   the entry it rolls over to — and suspends every other; the maintainer
   never chooses an adopting entry the operation did not name.
5. **Re-establishing** ([`acl/suspended/re-establish/0.1`](../../suspended/re-establish/0.1/spec.md)). A suspended dependant is re-established by its
   transfer, after the departure, to an adopting entry that meets item 3 at
   that moment, on the request of that entry's holder. A maintainer MUST
   refuse it otherwise, and MUST NOT re-establish a dependant that has been
   withdrawn, has passed its own expiry, or whose subject holds a revocation
   record overlapping its reach. Re-establishing never widens the dependant on
   any axis. A dependant that was not re-established is restored only by being
   written anew.
6. **Disclosure and withdrawal** ([`acl/suspended/list/0.2`](../../suspended/list/0.2/spec.md)). A maintainer MUST disclose each suspended
   dependant, with the departed entry and its deadline (`withdrawAfter`), to
   every administrator whose act scope covers it, and to no one else — not by
   whether the list is empty, and not to the dependant's subject beyond what
   its own entry shows. It MUST withdraw a dependant not re-established by
   its deadline, and SHOULD NOT state a review period longer than thirty days.
   Withdrawing removes the dependant, or its creator or owner record; it is a
   departure of the dependant (so its own dependants are suspended in turn),
   and it is **not a revocation**: it writes no revocation record
   (VTI-ACL-083).
7. **Audit.** Every transfer, suspension, re-establishment and withdrawal is an
   audit event naming the departed entry, the dependant and, for a transfer or
   re-establishment, the adopting entry (VTI-ACL-079).
8. **The cause.** Each `Suspension` states why the dependant was suspended
   rather than transferred, by how its departed entry departed:

   | Departure | `cause` |
   |---|---|
   | revoked, stating suspension (item 4) | `revoked` |
   | revoked as compromised (item 4) | `compromised` |
   | revoked, naming an adopting entry that could not write this dependant (item 4) | `adopterIneligible` |
   | lapsed at `expiresAt` | `expired` |
   | lapsed at an uncleared `claimBy` (§14) | `claimLapsed` |
   | withdrawn as a suspended dependant (item 6) | `withdrawn` |
   | removed other than by any of these (item 1) — for example, its context or identity was deleted, or it was a provisioning entry rolled over to another | `removed` (new in 0.6) |
   | not removed, but the authority the dependant was written under within a service was taken from it: `service-owner` was removed, or the entry was moved to another context (item 1) | `authorityRemoved` (new in 0.6) |

   A maintainer MUST NOT state `revoked` for a departure that was not a
   revocation: an administrator reviewing the suspension reads `revoked` as a
   revocation having been made, and a revocation record written, for the
   departed subject. Under `authorityRemoved`, `departed` names an entry that
   still stands: what departed is the authority the dependant was written
   under, not the writer.

Dependants that are not access control entries — appointments, group
bindings, creator and owner records — belong to other families' objects. This
family reports them by kind and identifier (`Dependant`) so that one
revocation can account for all of them; the families that define them say what
a suspended one stops doing.

## 16. Mapping a 0.4 entry onto 0.5

| 0.4 | 0.5 |
|---|---|
| every member but `delegatedBy` | unchanged |
| `delegatedBy` present | `delegator: delegatedBy` — 0.4 read every grant as a delegation, so the entry keeps the at-use bound it already had. A maintainer that knows an entry was meant as an ordinary grant MAY instead omit `delegator`, recording the change in its audit trail. |
| `delegatedBy` absent | no `delegator`: an ordinary entry |
| — | `writer`: from the maintainer's provenance, the subject of the entry that wrote it where it has one (in 0.4, the `delegatedBy` granter); absent where no stored entry wrote it |
| — | `redelegate` absent: re-delegation not permitted. A maintainer that expressed the permission as a capability (§9 of 0.4) MAY state `redelegate: true` on the entries holding it, and SHOULD then stop honouring the capability for that purpose. |
| — | `claimBy`, `suspension`: absent |

Rendering a 0.5 entry as 0.4 for a 0.4 client: `delegator` becomes
`delegatedBy`, and an ordinary entry's `writer` MAY be rendered as
`delegatedBy`, which a 0.4 client reads as bounding the entry more than it
does — the safe direction. A maintainer MUST NOT render a **suspended** entry,
or one past an uncleared `claimBy`, to a client that cannot see why it confers
nothing, as though it were in force: it SHOULD omit it from a listing and
answer a lookup for it as for an entry that does not exist, or refuse. Rendering
to an AclEntry 0.3 or 0.1 client follows the same rule.

## 17. Rendering a 0.6 entry for a 0.5 reader

An AclEntry 0.6 is an AclEntry 0.5 except that its `suspension.cause` may be
`removed` or `authorityRemoved`. A maintainer renders an entry, a `Suspension`
or a `SuspendedDependant` to a task still on 0.5 unchanged, unless it carries
either of those causes, which a 0.5 schema refuses. Such a suspension it MUST
NOT render with another cause — in particular not `revoked`, which states a
revocation that was not made. It SHOULD instead omit the dependant from a
0.5 listing and answer a 0.5 lookup for the entry as for an entry that does not
exist, or refuse, as §16 says for an entry a reader cannot see is suspended. A
consumer that needs every suspension reads it with
[`acl/suspended/list/0.2`](../../suspended/list/0.2/spec.md) or
[`acl/show/0.6`](../../show/0.6/spec.md).
