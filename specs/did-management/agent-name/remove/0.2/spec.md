---
slug: did-management/agent-name/remove
version: "0.2"
title: DID Management — Remove Agent Name
summary: Release an agent name from a hosted DID. The name stops resolving and becomes claimable by anyone. The submitted DID document must no longer claim it via `alsoKnownAs`.
status: draft
targetFrameworkVersion: "0.7.0"
category: did-management
keywords: [did, did-hosting, agent-name, alsoKnownAs, release]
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
  rationale: Releasing a name is an evidentiary transition an auditor retains — the name leaves this DID's control and may be re-registered by another party.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: Removing an agent name frees the name for re-registration, so a replayed removal takes down whatever has since claimed it. The effect is irreversible from the registry side and the payload names only the name, never the moment.
sideEffects:
  level: destructive
  rationale: "The name stops resolving and its reservation is released, so it can be claimed by a different DID. Not reversible by re-issuing the same request — reclaiming requires the name still be free."
subjectPath: /mnemonic
exposure:
  discloses: none
  actsAsSubject: false
errorCodes:
  - code: did-management/agent-name/remove:notOwner
    meaning: The caller is not the DID slot's current owner or an admin.
    retryable: false
  - code: did-management/agent-name/remove:notFound
    meaning: No such name is bound to this DID.
    retryable: false
  - code: did-management/agent-name/remove:alsoKnownAsMismatch
    meaning: The submitted `didData` still claims the name via `alsoKnownAs`. A release MUST be accompanied by a document that no longer claims the name, so the two states cannot diverge.
    retryable: false
  - code: did-management/agent-name/remove:invalidDidData
    meaning: The submitted `didData` failed proof or structural validation for the target DID.
    retryable: false
  - code: did-management:unknownDomain
    meaning: The submitted `domain` is not a known hosting domain. See [category conventions](../../../_shared/0.1/CONVENTIONS.md#2-unknown-domain-error).
    retryable: false
related: [did-management/agent-name/update, did-management/agent-name/list, auth/step-up/approve-request, auth/step-up/approve-response, trust-task-next-step]
---

## Abstract

The **DID Management — Remove Agent Name** Trust Task releases an agent name from a hosted DID. Unlike [`agent-name/update`](../../update/0.2/spec.md) with `state: parked` — which parks a name while keeping it reserved — remove **frees the name entirely**: it stops resolving and becomes claimable by any other DID on the host.

## Status of this Document

Draft.

## The `alsoKnownAs` invariant, in reverse

[`agent-name/update`](../../update/0.2/spec.md) with `state: active` requires the submitted document to *claim* the name. Remove requires the mirror: the submitted `didData` must **no longer** claim the name via `alsoKnownAs`. The host verifies this and rejects with `alsoKnownAsMismatch` otherwise.

The reason is symmetry of the invariant. If the host stopped serving a name while the document still claimed it, the DID would advertise an `alsoKnownAs` entry that no longer resolves — a dangling claim a resolver cannot verify. So the release of the redirect and the removal of the `alsoKnownAs` entry land in one commit, driven by one signed document.

## Step-up

Releasing a name is **destructive**: once free, the name may be registered by a different party, and the previous holder cannot unilaterally get it back. A consumer **MUST** gate this task behind operator **step-up** — an elevated authentication assurance level satisfied by an operator-signed approval (see [`auth/step-up/approve-response`](../../../../auth/step-up/approve-response/0.8/spec.md)) — and, until it is satisfied, hold the request and answer with a next step (below).

Per the framework, this requirement is a **consumer policy** derived from the task's destructive classification; it is not, and cannot be, delegated to the registry. The declaration here is descriptive guidance, not a wire-enforceable flag.

## A step-up hold is a next step

A request the host holds for operator step-up is understood and will run once the step-up arrives, so it is answered as [SPEC.md §8.6](/SPEC.md#86-reserved-response-type-slugs) requires: with a *next step*, never an *error response*. The host:

1. **MUST** answer with a [`trust-task-next-step/0.1`](../../../../trust-task-next-step/0.1/spec.md) document in the request's thread, whose `continuation` is `resubmit` and whose `expects` has one entry: `typeUri` `https://trusttasks.org/spec/auth/step-up/approve-response/0.7`, and as its `hint` an [`auth/step-up/approve-request/0.7`](../../../../auth/step-up/approve-request/0.7/spec.md) payload delivered as that specification's *Inline delivery* says — `boundTo` naming this request, `sessionId` absent, and a `reason` naming the name and the DID and saying in words that this is releasing the name.
2. **MUST NOT** answer the hold with `permissionDenied`, `taskFailed` or any other *error response*. A step-up the operator declines ends the hold: this task produces no decision of its own, so the host answers the request as refused (`permissionDenied`) when the producer next sends it.

The producer obtains the [`approve-response/0.7`](../../../../auth/step-up/approve-response/0.7/spec.md) from its operator and, on a `recorded` acknowledgement, sends the request again as `continuation: resubmit` directs — a new document in the same thread, with the same payload.

## Changes from 0.1

- **A step-up hold is a next step.** 0.1 answered a request that lacked operator step-up with the error `stepUpRequired`. The request is understood and will run once the step-up arrives, which is a hold, not a failure (trustoverip/dtgwg-trust-tasks-spec#36). 0.2 answers with a next step carrying an inline `approve-request/0.7`, as [`vta/dids`](../../../../vta/dids/create/1.5/spec.md) does, and drops the code.
- Security & Privacy has the four sub-headings.

`0.1` remains published. A producer **SHOULD** read a 0.1 host's `stepUpRequired` as the hold it now is.

## Request

```json
{ "id": "rm-1", "type": "https://trusttasks.org/spec/did-management/agent-name/remove/0.2",
  "issuer": "did:key:z6MkAlice", "recipient": "did:web:did.example.com",
  "issuedAt": "2026-07-20T09:00:00Z",
  "payload": { "mnemonic": "alice", "name": "alice",
    "didData": "<jsonl: a new signed log entry whose document alsoKnownAs no longer contains example.com/@alice>" } }
```

## Response

```json
{ "id": "rm-1-r", "type": "https://trusttasks.org/spec/did-management/agent-name/remove/0.2#response",
  "threadId": "rm-1", "issuer": "did:web:did.example.com", "recipient": "did:key:z6MkAlice",
  "issuedAt": "2026-07-20T09:00:01Z",
  "payload": { "record": { "mnemonic": "alice", "owner": "did:key:z6MkAlice",
    "createdAt": "2026-07-01T10:00:00Z", "updatedAt": "2026-07-20T09:00:01Z",
    "versionCount": 3, "domain": "did.example.com", "disabled": false } } }
```

## Security & Privacy

### Data carried

The request names the DID slot, the name and a new signed log entry for the DID whose `alsoKnownAs` no longer claims the name. The response carries the slot's `DidRecord`. A next step carries an inline step-up request whose `reason` describes the release in words.

### Correlation

The name stops resolving, so anyone who looked it up learns that it no longer points at this DID. The new log entry is public, as every DID log entry is.

### Retention

A released name carries no memory of its former holder. An operator who wants to retire a name **without** letting anyone else take it should use [`agent-name/update`](../../update/0.2/spec.md) with `state: parked`, which keeps the reservation.

The host keeps the DID log, including the entry that dropped the name, for as long as it hosts the DID.

### Consent/purpose

The name is released at the DID owner's (or an admin's) request, approved by an operator through a step-up bound to the request. Per [SPEC §7.3 item 13](/SPEC.md#73-specification-requirements) the step-up is the host's policy; this specification describes how the hold is answered when the policy asks for one.
