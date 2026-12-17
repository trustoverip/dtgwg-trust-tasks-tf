---
slug: did-management/agent-name/update
version: "0.2"
title: DID Management — Update Agent Name
summary: Set the binding state of a human-memorable agent name (`/@alice`) on a hosted DID — `active` binds, refreshes, or resumes it; `parked` stops it resolving while keeping the reservation. Supersedes the separate set / enable / disable verbs.
status: draft
targetFrameworkVersion: "0.7.0"
category: did-management
keywords: [did, did-hosting, agent-name, alsoKnownAs, redirect, state, park]
authors:
  - Glenn Gore (https://github.com/stormer78)
parties:
  - role: DID owner
    requirement: REQUIRED
    member: issuer
  - role: DID hosting service
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: REQUIRED
  rationale: A binding-state transition is an evidentiary change — the name becomes (or ceases to be) publicly resolvable to the DID — so the maintainer retains a signed record. The submitted `didData` is itself signed, but the request that instructs the host to serve or park the redirect is a separate authorization worth retaining.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: An agent-name update repoints a human-meaningful name at a DID. Replayed out of order it repoints the name back at a DID the owner has already moved away from, which is how a name comes to resolve to retired key material.
sideEffects:
  level: mutating
  rationale: "Transitions a name→DID binding between `active` and `parked`. Both directions are reversible with another update; the reservation itself is never released by this task (that is agent-name/remove, which stays destructive)."
subjectPath: /mnemonic
exposure:
  discloses: none
  actsAsSubject: false
errorCodes:
  - code: did-management/agent-name/update:notOwner
    meaning: The caller is not the DID slot's current owner or an admin.
    retryable: false
  - code: did-management/agent-name/update:nameReserved
    meaning: The requested name is on the host's reserved list (e.g. `admin`, `support`) and cannot be claimed by a tenant.
    retryable: false
  - code: did-management/agent-name/update:nameTaken
    meaning: The name is already bound to a different DID on this hosting domain.
    retryable: false
  - code: did-management/agent-name/update:notFound
    meaning: "`state: parked` was requested for a name that is not bound to this DID. Parking requires an existing binding; there is no reservation to keep."
    retryable: false
  - code: did-management/agent-name/update:alsoKnownAsMismatch
    meaning: "The submitted `didData`'s `alsoKnownAs` does not match the requested state: it must claim the name for `active` and must not claim it for `parked`."
    retryable: false
  - code: did-management/agent-name/update:invalidDidData
    meaning: The submitted `didData` failed proof or structural validation for the target DID.
    retryable: false
  - code: did-management:unknownDomain
    meaning: The submitted `domain` is not a known hosting domain. See [category conventions](../../../_shared/0.1/CONVENTIONS.md#2-unknown-domain-error).
    retryable: false
related: [did-management/agent-name/remove, did-management/agent-name/check, did-management/agent-name/list, did-management/did/register, auth/step-up/approve-request, auth/step-up/approve-response, trust-task-next-step]
---

## Abstract

The **DID Management — Update Agent Name** Trust Task sets the binding state of a human-memorable **agent name** on a hosted DID. An agent name is a URL whose path begins with `/@` (`example.com/@alice`) and which resolves — by HTTP redirect — to a DID.

The task is declarative: the payload names the **desired state**, not a transition.

- **`state: active`** — the name is bound to the DID and resolves. This one value covers what were previously three situations with two tasks: binding a free name, refreshing an existing binding (the old `agent-name/set`), and resuming a parked one (the old `agent-name/enable`).
- **`state: parked`** — the name stops resolving, but the host keeps it reserved to this DID so nobody else can claim it (the old `agent-name/disable`).

Requesting the state the binding is already in succeeds as an idempotent refresh — there is no `alreadyEnabled` / `notDisabled` error class, because a declarative request for the current state is not a fault.

This task supersedes [`agent-name/set`](../../set/0.1/spec.md), [`agent-name/enable`](../../enable/0.1/spec.md), and [`agent-name/disable`](../../disable/0.1/spec.md), whose payloads were field-for-field identical and differed only in the verb.

## Why `remove` is not a state of this task

[`agent-name/remove`](../../remove/0.2/spec.md) remains its own task, deliberately. Releasing a name is **destructive**: once free, the name may be claimed by a different DID, and the previous holder cannot unilaterally get it back. Both states of *this* task are `mutating` — each is reversible by another update. Folding `remove` in as a third state (`released`) would force the merged task to carry the maximum side-effect class of its members, making every routine rename or park look destructive to a consent surface, and would erase the audit distinction between "the owner parked their name" and "the owner released the name into the free pool". The framework's side-effect classification exists precisely so that consumers can gate the destructive class differently; keeping the destructive verb on its own slug keeps that gate — and its audit trail — separately addressable.

## Status of this Document

Draft.

## The `alsoKnownAs` invariant

An agent name is only meaningful if the DID it points at claims it back: a resolved DID Document's `alsoKnownAs` MUST contain the agent name, and a resolver that finds otherwise rejects the name. The submitted `didData` must therefore agree with the requested state, and the two effects land in one commit:

- **`active`** — `didData`'s `alsoKnownAs` MUST contain the requested name (canonicalised — see [`agent-name/set` 0.1 §Canonicalisation](../../set/0.1/spec.md#canonicalisation), which this task inherits unchanged); the host publishes `didData` as a new version of the DID **and** records/refreshes the binding in the same commit.
- **`parked`** — `didData`'s `alsoKnownAs` MUST NOT contain the name; the host publishes `didData` and marks the binding parked in the same commit, keeping the reservation.

Either direction of disagreement is rejected with `alsoKnownAsMismatch`. There is no window in which the served state and the document's claim diverge.

## A step-up hold is a next step

A request the host holds for operator step-up is understood and will run once the step-up arrives, so it is answered as [SPEC.md §8.6](/SPEC.md#86-reserved-response-type-slugs) requires: with a *next step*, never an *error response*. The host:

1. **MUST** answer with a [`trust-task-next-step/0.1`](../../../../trust-task-next-step/0.1/spec.md) document in the request's thread, whose `continuation` is `resubmit` and whose `expects` has one entry: `typeUri` `https://trusttasks.org/spec/auth/step-up/approve-response/0.7`, and as its `hint` an [`auth/step-up/approve-request/0.7`](../../../../auth/step-up/approve-request/0.7/spec.md) payload delivered as that specification's *Inline delivery* says — `boundTo` naming this request, `sessionId` absent, and a `reason` naming the name and the DID and saying in words that this is parking the name.
2. **MUST NOT** answer the hold with `permissionDenied`, `taskFailed` or any other *error response*. A step-up the operator declines ends the hold: this task produces no decision of its own, so the host answers the request as refused (`permissionDenied`) when the producer next sends it.

The producer obtains the [`approve-response/0.7`](../../../../auth/step-up/approve-response/0.7/spec.md) from its operator and, on a `recorded` acknowledgement, sends the request again as `continuation: resubmit` directs — a new document in the same thread, with the same payload.

## Changes from 0.1

- **A step-up hold is a next step.** 0.1 answered a request that lacked operator step-up with the error `stepUpRequired`. The request is understood and will run once the step-up arrives, which is a hold, not a failure (trustoverip/dtgwg-trust-tasks-spec#36). 0.2 answers with a next step carrying an inline `approve-request/0.7`, as [`vta/dids`](../../../../vta/dids/create/1.5/spec.md) does, and drops the code.
- Security & Privacy has the four sub-headings.

`0.1` remains published. A producer **SHOULD** read a 0.1 host's `stepUpRequired` as the hold it now is.

## Request

### Bind (or refresh, or resume) a name

```json
{ "id": "upd-1", "type": "https://trusttasks.org/spec/did-management/agent-name/update/0.2",
  "issuer": "did:key:z6MkAlice", "recipient": "did:web:did.example.com",
  "issuedAt": "2026-07-20T09:00:00Z",
  "payload": { "mnemonic": "alice", "name": "alice", "state": "active",
    "didData": "<jsonl: a new signed log entry whose document alsoKnownAs contains example.com/@alice>" } }
```

### Park a name

```json
{ "id": "upd-2", "type": "https://trusttasks.org/spec/did-management/agent-name/update/0.2",
  "issuer": "did:key:z6MkAlice", "recipient": "did:web:did.example.com",
  "issuedAt": "2026-07-21T09:00:00Z",
  "payload": { "mnemonic": "alice", "name": "alice", "state": "parked",
    "didData": "<jsonl: a new signed log entry whose document alsoKnownAs no longer contains example.com/@alice>" } }
```

`payload.name` is the name's **local part**, without the leading `@` — the `alice` in `/@alice`. The hosting domain comes from the DID, not this field.

## Response

```json
{ "id": "upd-1-r", "type": "https://trusttasks.org/spec/did-management/agent-name/update/0.2#response",
  "threadId": "upd-1", "issuer": "did:web:did.example.com", "recipient": "did:key:z6MkAlice",
  "issuedAt": "2026-07-20T09:00:01Z",
  "payload": { "record": { "mnemonic": "alice", "owner": "did:key:z6MkAlice",
    "createdAt": "2026-07-01T10:00:00Z", "updatedAt": "2026-07-20T09:00:01Z",
    "versionCount": 2, "domain": "did.example.com", "disabled": false } } }
```

Note `record.disabled` refers to the **DID slot**, not the name — a DID with an active slot can carry a parked name. Per-name state is read back via [`agent-name/list`](../../list/0.1/spec.md).

## Security & Privacy

### Data carried

The request names the DID slot, the name, the requested state and a new signed log entry for the DID whose `alsoKnownAs` agrees with that state. The response carries the slot's `DidRecord`. A next step carries an inline step-up request whose `reason` describes the change in words.

- **The document is the authority.** A conformant resolver re-verifies `alsoKnownAs` itself; the host is a cache of that authorisation, not the authority for it.

### Correlation

An active name resolves publicly to the DID, which is its purpose; parking it stops that. The new log entry is public, as every DID log entry is.

- **Reserved names.** A host MUST maintain a reserved list and reject `active` requests for names on it with `nameReserved`. Names such as `admin`, `support`, `security`, `abuse` are what a victim expects to belong to the operator; letting a tenant claim them is a ready-made phishing primitive.
- **Cross-DID collision.** A host MUST reject an `active` request for a name already bound to another DID on the same domain (`nameTaken`) rather than silently re-pointing it.

### Retention

- **Parked names occupy the namespace.** A parked name remains reserved indefinitely; a host applying quotas SHOULD count parked names against a tenant's allocation.

The host keeps the DID log for as long as it hosts the DID.

### Consent/purpose

The name is bound or parked at the DID owner's (or an admin's) request.

- **Parking disrupts dependents.** `state: parked` takes a live name out of service. A host's policy may gate the parking direction behind operator step-up — a policy derived from the operation's impact, not a registry-enforceable flag — and holds the request with a next step until the step-up is satisfied (*A step-up hold is a next step*).
