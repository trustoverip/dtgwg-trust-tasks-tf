---
slug: vta/dids/changes/list
version: "0.4"
extends: "0.3"
title: "VTA DIDs — Changes List"
summary: "An administrator sees the key changes that wait for a service holding the keys: which step each is at, who has answered, and what comes next."
status: draft
targetFrameworkVersion: "0.8.0"
category: key-management
keywords:
  - vta
  - did
  - rotation
  - holder of record
  - list
authors:
  - Glenn Gore (https://github.com/stormer78)
parties:
  - role: Administrator
    requirement: REQUIRED
    member: issuer
  - role: VTA
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: REQUIRED
  rationale: "The answer names keys that are not published yet and says which published key is not in use. The VTA must be able to attribute the question to an administrator from the document itself, over any transport."
issuedAtRequirement:
  requirement: REQUIRED
  rationale: "The answer goes only to an administrator, so a captured request replayed later must be placeable in time and refusable."
sideEffects:
  level: none
  rationale: "Reads the VTA's records of changes."
delivery: synchronous
retryClass: none
exposure:
  discloses: metadata
  actsAsSubject: false
  ingests: none
  rationale: "Key ids, some of them not published yet, the holders' credential identifiers, times, administrators and their stated reasons. No key material."
retention:
  class: transient
  rationale: "The answer describes a moment that the next step supersedes. The VTA's own record and audit trail are the evidence."
uncheckedRules:
  - member: "/$defs/Response/properties/changes/items/properties/waitingFor"
    rule: "`waitingFor` is present exactly when `state` is `waitingForHolder`."
    source: "CONVENTIONS.md §22.8"
errorCodes:
  - code: vta/dids:pqRequired
    meaning: The VTA's own identity is `pq`, and the request's proof carries no verifying ML-DSA proof, or the request came over a channel without post-quantum protection (CONVENTIONS.md §21.5).
    retryable: false
related:
  - vta/dids/changes/advance
  - vta/dids/changes/abort
  - vta/dids/changes/request
  - vta/dids/keys/rotate
  - vta/dids/keys/list
  - vta/contexts/secrets/changed
  - vta/contexts/secrets/adopted
---

## Abstract

A VTA may own the keys of a DID that a service operates: a mediator, a registry, a community
node. The service is then the *holder of record* of those keys, and changing them takes days
and the service's help. The VTA delivers the new keys, publishes them once the service has
proved it holds them, and removes the old ones once it has switched
([conventions §22.3](../../../_shared/0.7/CONVENTIONS.md#223-deliver-publish-switch-remove)).

**VTA DIDs — Changes List** shows an administrator where each such change stands: what it is
waiting for, since when, and on whose word it got there. It also shows the rotations that
services have asked for and that wait for an administrator to decide. It is also how to follow the change
that [`keys/rotate`](../../../keys/rotate/1.7/spec.md) answered with `waitingForHolder`.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.8.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here. The [key-role conventions](../../../_shared/0.7/CONVENTIONS.md) are part of this specification, §22.8 above all.

A conforming **consumer** (the VTA) **MUST**:

1. Return only changes to identities in contexts the caller administers (see Authorization). It
   leaves others out without saying so: a `did`, `contextId` or `changeId` the caller may not
   see gets the same empty answer as one that does not exist.
2. Return the open changes, and with `includeEnded` or `changeId` also the ended ones it still
   keeps, among them every one that ended less than 30 days ago
   ([conventions §22.8](../../../_shared/0.7/CONVENTIONS.md#228-seeing-advancing-and-ending-a-change)).
   Raises and moves back to `classical`
   ([§22.10](../../../_shared/0.7/CONVENTIONS.md#2210-raising-an-identity-a-service-holds))
   are among them, and so are keys removed without waiting for their holder
   ([§22.5](../../../_shared/0.7/CONVENTIONS.md#225-until-223-is-implemented)), with
   `kind: "removal"`.
3. Report `state` as it is recorded, and `publishing`, never an earlier state, while it does
   not know whether an entry it let out is published.
4. Say for every gate that was met whether the holder or an administrator confirmed it.
5. Show a `revocation`, a `removal` or a `lowering` as `unanswered`, and not as `completed`, once 90
   days have passed since `startedAt` and a holder has neither answered nor been confirmed by an
   administrator
   ([`vta/contexts/secrets/changed/0.4`](../../../../contexts/secrets/changed/0.4/spec.md),
   *A notice that nobody answers*). The holder's `confirmations` stay as they are.
6. Name in `declined` every holder whose last answer about an open change of the page is `declined`
   ([`vta/contexts/secrets/adopted/0.4`](../../../../contexts/secrets/adopted/0.4/spec.md)), with the
   reason it gave. An entry goes once the holder answers `loaded` or `switched`, an administrator confirms
   the gate for it, or the change ends. The change itself is shown as before, still waiting.
7. Carry no challenge, proof of possession or key material, in any member or in `ext`.

The answer also carries, in `requests`, what holders of record have asked for with
[`changes/request`](../../request/0.2/spec.md) in the same contexts. One that is `started` can
wait again ([conventions
§22.9](../../../_shared/0.7/CONVENTIONS.md#229-a-holder-asks-for-a-rotation), item 7). A producer
that shows one to a person **MUST** show who asked, and `reason` as that service's own unchecked
words.

A change that still waits for approvals is not listed: it has delivered nothing, and its
request's own answer (`pendingApproval`) carries it.

A **producer** that shows a change to a person **SHOULD** make a gate an administrator
confirmed look different from one the holder proved, and **SHOULD** point out a change whose
`adoptBefore` has passed. It **SHOULD** show the keys in a raise's `carried` as still in use, and
the rotation of their roles as the next step. A
rotation or a raise does not time out, whichever answer it waits for: it waits until the holder
answers or an administrator acts.

A `revocation`, a `removal` or a `lowering` is different. Its keys are gone already, and only the
holder's answer is open. A **producer** that shows one to a person **SHOULD** say so, and that a holder
that has not answered may still be using the old keys until it next fetches. For `unanswered` it
**MUST NOT** say that the holder destroyed the keys, or that it still has them.

A **producer** that shows a holder's `declined` to a person **MUST** show `message` as plain text and as
that service's own unchecked words. It **SHOULD** show it where the change can be advanced or aborted, and
say what each does: at `loaded` the change can be aborted and nothing was published; at `switched` it
cannot, and to advance it may leave the service unable to work.

There is no `get` task. A filter on `changeId` is enough here, because "no such change" and
"not yours to see" have the same answer.

## Authorization

The authority this task assumes is **administration of the context the identity belongs to**:
context `admin` or `super-admin`
([conventions §7](../../../_shared/0.7/CONVENTIONS.md#7-authorization)). The proof establishes
who asks, not that they may. Being the holder of the keys, or knowing a `changeId`, is no
authority: a holder learns what it has to do from
[`vta/contexts/secrets/changed`](../../../../contexts/secrets/changed/0.4/spec.md). A holder
whose credential also administers the context may read, as any administrator may, and may
change nothing (conventions §22.8).

## Request

The *administrator* (`issuer`) sends the *VTA* (`recipient`) a document whose `payload`
validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### Every open change in a context

```json
{
  "id": "urn:uuid:c4a1b2c3-0000-4000-8000-000000000001",
  "type": "https://trusttasks.org/spec/vta/dids/changes/list/0.4",
  "issuer": "did:key:z6MkAdmin",
  "recipient": "did:webvh:QmVtaScid:vta.example",
  "issuedAt": "2027-01-11T10:00:00Z",
  "payload": { "contextId": "registry" },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2027-01-11T10:00:00Z",
    "verificationMethod": "did:key:z6MkAdmin#z6MkAdmin",
    "proofPurpose": "authentication",
    "proofValue": "z3FXQ..."
  }
}
```

## Response

A `#response` whose payload is the sub-schema at `$anchor: "response"`. Failures use
`trust-task-error`.

### A rotation waits for the registry to switch

The registry proved it holds the new key, the VTA published it, and the cache horizon has
passed. The registry has been told to switch.

```json
{
  "id": "urn:uuid:c4a1b2c3-0000-4000-8000-000000000002",
  "type": "https://trusttasks.org/spec/vta/dids/changes/list/0.4#response",
  "issuer": "did:webvh:QmVtaScid:vta.example",
  "recipient": "did:key:z6MkAdmin",
  "issuedAt": "2027-01-11T10:00:01Z",
  "threadId": "urn:uuid:c4a1b2c3-0000-4000-8000-000000000001",
  "payload": {
    "changes": [
      {
        "changeId": "urn:uuid:5f0e7d21-6c3b-4a9e-9d10-2b3c4d5e6f70",
        "did": "did:webvh:QmRegistryScid:registry.example",
        "contextId": "registry",
        "kind": "rotation",
        "roles": ["messaging"],
        "state": "waitingForHolder",
        "waitingFor": "switched",
        "predecessors": ["did:webvh:QmRegistryScid:registry.example#z6LSOldMessaging"],
        "successors": ["did:webvh:QmRegistryScid:registry.example#z6LSNewMessaging"],
        "publishedInVersionId": "6-QmEntrySix",
        "holders": [
          {
            "holder": "did:key:z6MkRegistryCredential",
            "confirmations": [{ "gate": "loaded", "confirmedBy": "holder", "recordedAt": "2027-01-10T09:00:20Z" }],
            "lastNoticeAt": "2027-01-11T09:05:00Z",
            "adoptBefore": "2027-01-12T09:05:00Z"
          }
        ],
        "startedBy": "did:key:z6MkAdmin",
        "startedAt": "2027-01-10T09:00:00Z"
      }
    ]
  }
}
```

### A raise waits for the registry to load its new keys

Nothing is published yet. The keys in `carried` stay in use, also after the raise is
`completed`.

```json
{
  "id": "urn:uuid:c4a1b2c3-0000-4000-8000-000000000003",
  "type": "https://trusttasks.org/spec/vta/dids/changes/list/0.4#response",
  "issuer": "did:webvh:QmVtaScid:vta.example",
  "recipient": "did:key:z6MkAdmin",
  "issuedAt": "2027-01-10T09:30:01Z",
  "threadId": "urn:uuid:c4a1b2c3-0000-4000-8000-000000000001",
  "payload": {
    "changes": [
      {
        "changeId": "urn:uuid:3d1c0b7a-2f4e-4c6d-8a9b-5e6f7a8b9c0d",
        "did": "did:webvh:QmRegistryScid:registry.example",
        "contextId": "registry",
        "kind": "raise",
        "roles": ["operational", "messaging", "attestation", "update"],
        "state": "waitingForHolder",
        "waitingFor": "loaded",
        "carried": [
          "did:webvh:QmRegistryScid:registry.example#key-0",
          "did:webvh:QmRegistryScid:registry.example#key-1"
        ],
        "successors": [
          "did:webvh:QmRegistryScid:registry.example#z2DsRegOp65",
          "did:webvh:QmRegistryScid:registry.example#mlkem1024-0"
        ],
        "holders": [
          {
            "holder": "did:key:z6MkRegistryCredential",
            "confirmations": [],
            "lastNoticeAt": "2027-01-10T09:00:00Z",
            "adoptBefore": "2027-01-11T09:00:00Z"
          }
        ],
        "startedBy": "did:key:z6MkSuperAdmin",
        "startedAt": "2027-01-10T09:00:00Z"
      }
    ]
  }
}
```

### After a move back to `classical`

The identity has the document without the post-quantum keys. Only the registry's answer that it
stopped using them is open.

```json
{
  "id": "urn:uuid:c4a1b2c3-0000-4000-8000-000000000004",
  "type": "https://trusttasks.org/spec/vta/dids/changes/list/0.4#response",
  "issuer": "did:webvh:QmVtaScid:vta.example",
  "recipient": "did:key:z6MkAdmin",
  "issuedAt": "2027-01-14T10:00:01Z",
  "threadId": "urn:uuid:c4a1b2c3-0000-4000-8000-000000000001",
  "payload": {
    "changes": [
      {
        "changeId": "urn:uuid:7b9d2e4f-1a3c-4e5d-8f60-9c8b7a6d5e4f",
        "did": "did:webvh:QmRegistryScid:registry.example",
        "contextId": "registry",
        "kind": "lowering",
        "roles": ["operational", "messaging"],
        "state": "waitingForHolder",
        "waitingFor": "retired",
        "predecessors": [
          "did:webvh:QmRegistryScid:registry.example#z2DsRegOp65",
          "did:webvh:QmRegistryScid:registry.example#mlkem1024-0"
        ],
        "removedInVersionId": "9-QmEntryNine",
        "holders": [
          {
            "holder": "did:key:z6MkRegistryCredential",
            "confirmations": [],
            "lastNoticeAt": "2027-01-14T09:00:00Z",
            "adoptBefore": "2027-01-15T09:00:00Z"
          }
        ],
        "startedBy": "did:key:z6MkSuperAdmin",
        "startedAt": "2027-01-14T09:00:00Z"
      }
    ]
  }
}
```

### Keys removed without waiting for the registry

An administrator removed the registry's old messaging key, and gave the signing key's id a new key in
the same change. The registry has not answered yet.

```json
{
  "id": "urn:uuid:c4a1b2c3-0000-4000-8000-000000000005",
  "type": "https://trusttasks.org/spec/vta/dids/changes/list/0.4#response",
  "issuer": "did:webvh:QmVtaScid:vta.example",
  "recipient": "did:key:z6MkAdmin",
  "issuedAt": "2027-03-04T10:30:00Z",
  "threadId": "urn:uuid:c4a1b2c3-0000-4000-8000-000000000001",
  "payload": {
    "changes": [
      {
        "changeId": "urn:uuid:c7e8f9a0-1b2c-4d3e-8f4a-5b6c7d8e9f01",
        "did": "did:webvh:QmRegistryScid:registry.example",
        "contextId": "registry",
        "kind": "removal",
        "roles": ["operational", "messaging"],
        "state": "waitingForHolder",
        "waitingFor": "removed",
        "predecessors": ["did:webvh:QmRegistryScid:registry.example#key-1"],
        "replaced": [
          {
            "keyId": "did:webvh:QmRegistryScid:registry.example#key-0",
            "formerPublicKeyMultibase": "z6MkpTHR8VNsBxYAAWHut2Geadd9jSwuBV8xRoAnwWsdvktH"
          }
        ],
        "successors": ["did:webvh:QmRegistryScid:registry.example#z6LSReplacementExample"],
        "removedInVersionId": "10-QmEntryTen",
        "holders": [
          {
            "holder": "did:key:z6MkRegistryCredential",
            "confirmations": [],
            "lastNoticeAt": "2027-03-04T10:00:00Z",
            "adoptBefore": "2027-03-04T10:05:00Z"
          }
        ],
        "startedBy": "did:key:z6MkAdmin",
        "startedAt": "2027-03-04T10:00:00Z",
        "reason": "The registry host was replaced and is not back yet"
      }
    ]
  }
}
```

### Nobody answered for 90 days

The same change in June. The keys left the document in March. Nothing shows whether the registry
still has them.

```json
{
  "id": "urn:uuid:c4a1b2c3-0000-4000-8000-000000000006",
  "type": "https://trusttasks.org/spec/vta/dids/changes/list/0.4#response",
  "issuer": "did:webvh:QmVtaScid:vta.example",
  "recipient": "did:key:z6MkAdmin",
  "issuedAt": "2027-06-03T09:00:00Z",
  "threadId": "urn:uuid:c4a1b2c3-0000-4000-8000-000000000001",
  "payload": {
    "changes": [
      {
        "changeId": "urn:uuid:c7e8f9a0-1b2c-4d3e-8f4a-5b6c7d8e9f01",
        "did": "did:webvh:QmRegistryScid:registry.example",
        "contextId": "registry",
        "kind": "removal",
        "roles": ["messaging"],
        "state": "unanswered",
        "predecessors": ["did:webvh:QmRegistryScid:registry.example#key-1"],
        "removedInVersionId": "10-QmEntryTen",
        "holders": [
          {
            "holder": "did:key:z6MkRegistryCredential",
            "confirmations": [],
            "lastNoticeAt": "2027-06-02T08:00:00Z",
            "adoptBefore": "2027-06-02T08:05:00Z"
          }
        ],
        "startedBy": "did:key:z6MkAdmin",
        "startedAt": "2027-03-04T10:00:00Z",
        "endedAt": "2027-06-02T10:00:00Z"
      }
    ]
  }
}
```

### A registry cannot follow a rotation

The rotation would replace the registry's Ed25519 key by an ML-DSA-65 key. The registry answered that it
cannot work without the first. Nothing is published, so the administrator can abort the change.

```json
{
  "id": "urn:uuid:c4a1b2c3-0000-4000-8000-000000000007",
  "type": "https://trusttasks.org/spec/vta/dids/changes/list/0.4#response",
  "issuer": "did:webvh:QmVtaScid:vta.example",
  "recipient": "did:key:z6MkAdmin",
  "issuedAt": "2027-03-10T10:00:01Z",
  "threadId": "urn:uuid:c4a1b2c3-0000-4000-8000-000000000001",
  "payload": {
    "changes": [
      {
        "changeId": "urn:uuid:d8f9a0b1-2c3d-4e5f-8a6b-7c8d9e0f1a23",
        "did": "did:webvh:QmRegistryScid:registry.example",
        "contextId": "registry",
        "kind": "rotation",
        "roles": ["operational"],
        "state": "waitingForHolder",
        "waitingFor": "loaded",
        "predecessors": ["did:webvh:QmRegistryScid:registry.example#key-0"],
        "successors": ["did:webvh:QmRegistryScid:registry.example#z2DsRegNew65"],
        "holders": [
          {
            "holder": "did:key:z6MkRegistryCredential",
            "confirmations": [],
            "lastNoticeAt": "2027-03-10T09:00:00Z",
            "adoptBefore": "2027-03-11T09:00:00Z"
          }
        ],
        "startedBy": "did:key:z6MkAdmin",
        "startedAt": "2027-03-10T09:00:00Z"
      }
    ],
    "declined": [
      {
        "changeId": "urn:uuid:d8f9a0b1-2c3d-4e5f-8a6b-7c8d9e0f1a23",
        "holder": "did:key:z6MkRegistryCredential",
        "gate": "loaded",
        "reason": "neededKeyReplaced",
        "keys": ["did:webvh:QmRegistryScid:registry.example#key-0"],
        "message": "The DID document asks for a classical and a post-quantum signature. Replace the Ed25519 key by another Ed25519 key.",
        "recordedAt": "2027-03-10T09:00:21Z"
      }
    ]
  }
}
```

## Security & Privacy

### Data carried

Key ids, holders' credential identifiers, times, and the administrators' identifiers and
reasons. The unpublished key ids and the distinction between the key in use and the one that is
not are withheld from the public projection of
[`keys/list`](../../../keys/list/1.4/spec.md) for the reasons in
[conventions §11](../../../_shared/0.7/CONVENTIONS.md#11-what-a-caller-sees), and this answer
goes to administrators only for the same reasons. What a service says in `declined` shows what its release
cannot do, and is given to nobody else either. An administrator **MUST NOT** put key
material in a `reason`.

### Correlation

The answer links each identity to the credential of the service that operates it, which the
identity's document does not. A VTA **SHOULD** log requests without their answers.

### Retention

The caller needs the answer only while it shows it. The VTA keeps ended changes for at least 30
days and their audit rows for as long as its audit trail.

### Consent/purpose

The purpose is to let an administrator follow a change and see when one is stuck.

## Changes from 0.3

- The answer gains **`declined`**: the holders that say they cannot follow a change, and why
  (consumer item 6). Before, such a change looked the same as one whose holder is switched off.

Nothing else changes: every member and constraint of 0.3 is kept, so this version declares
`extends: "0.3"`. A VTA that implements only 0.3 has nothing to show here. A caller that implements only 0.3
gets the 0.3 answer, which shows the change as waiting and nothing more.

## Changes from 0.2 to 0.3

- The answer also has the changes of kind `removal`: keys that were removed, or replaced under the same
  key id, on an administrator's acknowledgement and not on the holder's switch
  ([conventions §22.5](../../../_shared/0.7/CONVENTIONS.md#225-until-223-is-implemented)). They wait for
  `removed`, and `replaced` names the key ids that now name another key. 0.2 leaves them out.
- A revocation, a removal or a move back to `classical` whose holder never answered ends after 90 days
  as `unanswered`. 0.2 has no such state and leaves such a change out once it has ended. 0.2 also said
  that nothing times out, which holds for a rotation or a raise, whichever answer it waits for.

- An item of `requests` that is `started` is not final: it becomes `waitingForApproval`,
  `expired` or `outdated` if a rotation made for it is ended before it is published
  ([conventions §22.9](../../../_shared/0.7/CONVENTIONS.md#229-a-holder-asks-for-a-rotation), item 7).
  0.2 called `started` final.

The request is unchanged, and so is the answer for every other change. The answer can hold values that
a client of 0.2 does not know, so this version does not declare `extends`. `0.2` remains published.

## Changes from 0.1 to 0.2

- The answer also has the changes of kind `raise`, with the keys they keep in `carried`
  ([conventions §22.10](../../../_shared/0.7/CONVENTIONS.md#2210-raising-an-identity-a-service-holds)).
  0.1 leaves them out.
- It also has the changes of kind `lowering`: after a move back to `classical`, which holders have
  not yet said that they stopped using the keys it removed (the same section). 0.1 leaves them out.

Nothing changes for a rotation, a revocation or a request. The answer can hold values that
a client of 0.1 does not know, so `0.2` does not declare `extends`. `0.1` remains published.
