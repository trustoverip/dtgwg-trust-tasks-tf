---
slug: vta/dids/changes/advance
version: "0.4"
title: "VTA DIDs — Changes Advance"
summary: "An administrator confirms, in place of a service whose answer cannot arrive, that the service has reached one step of a key change. It shortens no waiting time."
status: draft
targetFrameworkVersion: "0.8.0"
category: key-management
keywords:
  - vta
  - did
  - rotation
  - holder of record
  - out of band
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
  rationale: "The confirmation stands in for a holder's proof that it can use a key, and lets a key be published or removed on an administrator's word. The VTA must attribute it to that administrator independently of the transport."
issuedAtRequirement:
  requirement: REQUIRED
  rationale: "A confirmation is true when it is made. One held back and delivered later, after the holder lost the key again, must be refusable."
sideEffects:
  level: destructive
  rationale: "Lets the change take its next step without the holder's proof: publishing a key in an append-only history, or removing one the holder may still depend on."
consequences:
  - "If the service does not hold the new key, messages sent to it with that key are lost."
  - "If the service has not switched, removing the old key cuts it off."
  - "If the service still has a revoked key, it is no longer reminded to destroy it."
  - "The next step is taken by the VTA when its waiting time has passed, possibly days from now."
subjectPath: /did
delivery: synchronous
retryClass: harmless
exposure:
  discloses: metadata
  actsAsSubject: false
  ingests: metadata
  rationale: "Takes a holder's identifier and a reason, and returns the change record. No key material."
retention:
  class: durable
  rationale: "The confirmation is the only evidence for a step nobody proved. It is kept with the change and in the audit trail."
uncheckedRules:
  - member: "/$defs/Response/properties/change/properties/waitingFor"
    rule: "`waitingFor` is present exactly when `state` is `waitingForHolder`."
    source: "CONVENTIONS.md §22.8"
errorCodes:
  - code: vta/dids:notFound
    meaning: No such identity is held by this VTA, or the caller cannot reach its context.
    retryable: false
  - code: vta/dids/changes:unknownChange
    meaning: The VTA has no change with this `changeId` for this identity, or no longer keeps it.
    retryable: false
  - code: vta/dids:partyToChange
    meaning: The caller holds keys of the change, is the identity being changed, or is the service that asked for or started the change. A party never moves its own change (CONVENTIONS.md §22.8); an administrator who is not one can.
    retryable: false
  - code: vta/dids/changes/advance:notWaiting
    meaning: The change is not waiting for this holder at this gate. It is waiting at another gate, for another holder or only for time, or it has ended. List it again before asking for anything else.
    retryable: false
  - code: vta/dids:wouldStrandTransport
    meaning: The VTA's own transport depends on the identity, so only the holder's proof counts online (CONVENTIONS.md §22.4). The confirmation is available only offline.
    retryable: false
  - code: vta/dids:pqRequired
    meaning: The VTA's own identity is `pq`, and the request's proof carries no verifying ML-DSA proof, or the request came over a channel without post-quantum protection (CONVENTIONS.md §21.5).
    retryable: false
related:
  - vta/dids/changes/list
  - vta/dids/changes/abort
  - vta/dids/keys/rotate
  - vta/contexts/secrets/adopted
  - auth/step-up/approve-request
  - auth/step-up/approve-response
  - trust-task-next-step
---

## Abstract

A planned change to keys that a service holds waits, at three gates, for that service to answer:
`loaded` before the new keys are published, `switched` before the old ones are removed, and
`retired` to close it
([conventions §22.3](../../../_shared/0.7/CONVENTIONS.md#223-deliver-publish-switch-remove)). A
service may have done its part and be unable to say so: it was given the key by hand, or it
runs software that cannot answer.

A removal made without waiting for the service
([conventions §22.5](../../../_shared/0.7/CONVENTIONS.md#225-until-223-is-implemented)) has one gate,
`removed`, which closes it. A revocation for compromise has one too, `revoked`: the service has
destroyed the revoked keys.

**VTA DIDs — Changes Advance** lets an administrator say it instead, for one holder and one
gate. The VTA records the administrator's word as exactly that, and goes on when the change's
own waiting times have passed.

Confirming what is not so breaks the service. A `loaded` that is not true publishes a key
nobody can decrypt with; a `switched` that is not true removes a key still in use. A `removed` that is not true changes no key,
but it ends the notices, and the record then says that the service is up to date when it is not. A
`revoked` that is not true changes no key either, and is worse: the service is no longer told that it
may be using a key somebody stole. A change that
should not go on is ended with [`changes/abort`](../../abort/0.2/spec.md) while it is not
published. A holder that has only not answered yet needs nothing: the VTA repeats its notices.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.8.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here. The [key-role conventions](../../../_shared/0.7/CONVENTIONS.md) are part of this specification, §22.8 above all.

A conforming **consumer** (the VTA) **MUST**:

1. Refuse a caller that cannot reach the identity's context with `vta/dids:notFound`, one that
   can but lacks the authority with `permissionDenied`, and a party to the change with
   `vta/dids:partyToChange`, before it says anything else about the change
   ([conventions §22.8](../../../_shared/0.7/CONVENTIONS.md#228-seeing-advancing-and-ending-a-change)).
2. Accept the confirmation only where the change is waiting for `holder` at `gate`
   (`notWaiting` otherwise). A gate that is already met for that holder is a success that
   changes nothing, and the first record of who met it stays.
3. Refuse it, whatever the approval, where the VTA's own transport depends on the identity
   (`vta/dids:wouldStrandTransport`). The gates `removed` and `revoked` are exempt: the keys are gone
   already, and confirming either changes no key.
4. Record the gate for that holder as `confirmedBy: "administrator"`, with the administrator and
   the `reason`, and audit it, before it takes any step because of it. The audit row comes
   first: where it cannot be written, the VTA **MUST NOT** record the gate, and answers `unavailable`.
   Refusals are audited too.
5. Take the next step only when every holder has met the gate and the step's own time has come.
   No confirmation brings a cache horizon, `activatesAt`, `overlapUntil` or the end of a key's
   hold forward.
6. For a `removal`, accept `removed` and no other gate, and for a `revocation`, `revoked` and no
   other. It closes the change once every holder has met
   it. It publishes nothing, and it stops the notices to that holder. After 90 days without an answer
   the change has ended (`unanswered`), and the request is `notWaiting`.
7. Never take `revoked` for the revocation itself, or for a reason to put a key back: the keys were
   revoked when the change was published, and stay so whatever is confirmed.

A **producer** **MUST** send the `gate` its administrator was shown, and not a later one it
found on asking again. It **SHOULD** say, before the administrator confirms, what is lost if
the service does not have the key, and for `revoked`, that nobody has proved that the service
destroyed it.

### A step-up hold is a next step

Where the VTA's policy holds the request for a step-up, the VTA **MUST** answer with a
[`trust-task-next-step/0.1`](../../../../../trust-task-next-step/0.1/spec.md) whose `continuation`
is `resubmit` and whose `expects` has one entry: `typeUri`
`https://trusttasks.org/spec/auth/step-up/approve-response/0.8`, and as its `hint` an
[`auth/step-up/approve-request/0.7`](../../../../../auth/step-up/approve-request/0.7/spec.md)
payload. Its `boundTo` is a digest of this task's type and the request's payload salted with the
step-up's `challenge`, and `sessionId` is absent. Its `reason` says in words which identity, holder
and gate the administrator confirms, and that nobody has proved it. There is no preview: the change
was previewed when it was started, and its keys have not changed since. The approval is spent on
that payload alone, and on nothing the change may later wait for. A declined step-up is answered
`permissionDenied`.

For the gate `revoked` the step-up is always required, and only one that shows a person was there
counts ([conventions
§22.11](../../../_shared/0.7/CONVENTIONS.md#2211-approval-of-a-request-without-a-preview), items 1, 2
and 5). A program's signature is not enough.

## Authorization

The authority this task assumes is **the authority to make the change**: that of
[`keys/rotate`](../../../keys/rotate/1.7/spec.md) for every role in it
([conventions §7](../../../_shared/0.7/CONVENTIONS.md#7-authorization)), held by somebody who is
**not a party to it**. The administrator who started the change is not a party by that alone.
Holding the keys is the opposite of authority here: a holder proves with
[`vta/contexts/secrets/adopted`](../../../../contexts/secrets/adopted/0.3/spec.md), and never
confirms for itself. The proof on the document establishes which administrator speaks, and
nothing about the holder's keys. The approval the VTI specification sets as the floor for a
VTA's policy is in
[conventions §6.5](../../../_shared/0.7/CONVENTIONS.md#65-what-each-change-requires).

For a change of kind `removal` it is the authority that the task which removed the keys requires, and
for a `revocation` that of [`keys/revoke`](../../../keys/revoke/1.6/spec.md) for every role in it.
Either is `super-admin` where the VTA's offline command removed or revoked them. No second person is
asked for a `revocation`, as none is for revoking. For one of kind
`raise` or `lowering` it is the authority to start it: `super-admin`
([conventions §22.10](../../../_shared/0.7/CONVENTIONS.md#2210-raising-an-identity-a-service-holds)).

## Request

The *administrator* (`issuer`) sends the *VTA* (`recipient`) a document whose `payload`
validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### The key was loaded by hand

```json
{
  "id": "urn:uuid:c4a1b2c3-0000-4000-8000-000000000011",
  "type": "https://trusttasks.org/spec/vta/dids/changes/advance/0.4",
  "issuer": "did:key:z6MkAdmin",
  "recipient": "did:webvh:QmVtaScid:vta.example",
  "issuedAt": "2027-01-10T15:00:00Z",
  "payload": {
    "did": "did:webvh:QmRegistryScid:registry.example",
    "changeId": "urn:uuid:5f0e7d21-6c3b-4a9e-9d10-2b3c4d5e6f70",
    "holder": "did:key:z6MkRegistryCredential",
    "gate": "loaded",
    "reason": "Loaded on the registry host by hand; its log shows the new key id"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2027-01-10T15:00:00Z",
    "verificationMethod": "did:key:z6MkAdmin#z6MkAdmin",
    "proofPurpose": "authentication",
    "proofValue": "z3FXQ..."
  }
}
```

### A service that will not come back

The registry's old messaging key was removed without waiting for it, and the host is gone.

```json
{
  "id": "urn:uuid:c4a1b2c3-0000-4000-8000-000000000013",
  "type": "https://trusttasks.org/spec/vta/dids/changes/advance/0.4",
  "issuer": "did:key:z6MkAdmin",
  "recipient": "did:webvh:QmVtaScid:vta.example",
  "issuedAt": "2027-03-06T09:00:00Z",
  "payload": {
    "did": "did:webvh:QmRegistryScid:registry.example",
    "changeId": "urn:uuid:c7e8f9a0-1b2c-4d3e-8f4a-5b6c7d8e9f01",
    "holder": "did:key:z6MkRegistryCredential",
    "gate": "removed",
    "reason": "Host decommissioned and its disk wiped; ticket 4711"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2027-03-06T09:00:00Z",
    "verificationMethod": "did:key:z6MkAdmin#z6MkAdmin",
    "proofPurpose": "authentication",
    "proofValue": "z3FXQ..."
  }
}
```

### A service that cannot say it destroyed a revoked key

```json
{
  "id": "urn:uuid:c4a1b2c3-0000-4000-8000-000000000015",
  "type": "https://trusttasks.org/spec/vta/dids/changes/advance/0.4",
  "issuer": "did:key:z6MkAdmin",
  "recipient": "did:webvh:QmVtaScid:vta.example",
  "issuedAt": "2027-03-09T11:00:00Z",
  "payload": {
    "did": "did:webvh:QmRegistryScid:registry.example",
    "changeId": "urn:uuid:d1f2a3b4-5c6d-4e7f-9a8b-7c6d5e4f3a21",
    "holder": "did:key:z6MkRegistryCredential",
    "gate": "revoked",
    "reason": "Old release cannot answer; key file deleted on both hosts, checked by two operators"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2027-03-09T11:00:00Z",
    "verificationMethod": "did:key:z6MkAdmin#z6MkAdmin",
    "proofPurpose": "authentication",
    "proofValue": "z3FXQ..."
  }
}
```

## Response

A `#response` whose payload is the sub-schema at `$anchor: "response"`: the change as it stands
now. It says nothing about steps still to come except the time of the next one. Failures use
`trust-task-error`.

### Recorded; the VTA is publishing

```json
{
  "id": "urn:uuid:c4a1b2c3-0000-4000-8000-000000000012",
  "type": "https://trusttasks.org/spec/vta/dids/changes/advance/0.4#response",
  "issuer": "did:webvh:QmVtaScid:vta.example",
  "recipient": "did:key:z6MkAdmin",
  "issuedAt": "2027-01-10T15:00:01Z",
  "threadId": "urn:uuid:c4a1b2c3-0000-4000-8000-000000000011",
  "payload": {
    "change": {
      "changeId": "urn:uuid:5f0e7d21-6c3b-4a9e-9d10-2b3c4d5e6f70",
      "did": "did:webvh:QmRegistryScid:registry.example",
      "contextId": "registry",
      "kind": "rotation",
      "roles": ["messaging"],
      "state": "publishing",
      "predecessors": ["did:webvh:QmRegistryScid:registry.example#z6LSOldMessaging"],
      "successors": ["did:webvh:QmRegistryScid:registry.example#z6LSNewMessaging"],
      "holders": [
        {
          "holder": "did:key:z6MkRegistryCredential",
          "confirmations": [
            {
              "gate": "loaded",
              "confirmedBy": "administrator",
              "administrator": "did:key:z6MkAdmin",
              "reason": "Loaded on the registry host by hand; its log shows the new key id",
              "recordedAt": "2027-01-10T15:00:01Z"
            }
          ],
          "lastNoticeAt": "2027-01-10T09:00:00Z",
          "adoptBefore": "2027-01-11T09:00:00Z"
        }
      ],
      "startedBy": "did:key:z6MkAdmin",
      "startedAt": "2027-01-10T09:00:00Z"
    }
  }
}
```

### The removal is closed

```json
{
  "id": "urn:uuid:c4a1b2c3-0000-4000-8000-000000000014",
  "type": "https://trusttasks.org/spec/vta/dids/changes/advance/0.4#response",
  "issuer": "did:webvh:QmVtaScid:vta.example",
  "recipient": "did:key:z6MkAdmin",
  "issuedAt": "2027-03-06T09:00:01Z",
  "threadId": "urn:uuid:c4a1b2c3-0000-4000-8000-000000000013",
  "payload": {
    "change": {
      "changeId": "urn:uuid:c7e8f9a0-1b2c-4d3e-8f4a-5b6c7d8e9f01",
      "did": "did:webvh:QmRegistryScid:registry.example",
      "contextId": "registry",
      "kind": "removal",
      "roles": ["messaging"],
      "state": "completed",
      "predecessors": ["did:webvh:QmRegistryScid:registry.example#key-1"],
      "removedInVersionId": "10-QmEntryTen",
      "holders": [
        {
          "holder": "did:key:z6MkRegistryCredential",
          "confirmations": [
            {
              "gate": "removed",
              "confirmedBy": "administrator",
              "administrator": "did:key:z6MkAdmin",
              "reason": "Host decommissioned and its disk wiped; ticket 4711",
              "recordedAt": "2027-03-06T09:00:01Z"
            }
          ],
          "lastNoticeAt": "2027-03-06T08:00:00Z",
          "adoptBefore": "2027-03-06T08:05:00Z"
        }
      ],
      "startedBy": "did:key:z6MkAdmin",
      "startedAt": "2027-03-04T10:00:00Z",
      "endedAt": "2027-03-06T09:00:01Z"
    }
  }
}
```

## Security & Privacy

### Data carried

A holder's identifier and the administrator's reason in, and the change record out. No key
material and no proof: a producer **MUST NOT** put a private key, or anything a holder signed or
opened, in `reason` or `ext`.

What this task gives an attacker is a way past the holder's proof. That is why a party to the
change may not use it, why it names one gate and one holder, and why it shortens no wait: every
cache horizon left to run is time in which another administrator sees the confirmation and, at
the first gate, can still end the change. At `revoked` it gives an attacker a service that is no longer told of
a stolen key. No key comes back into use by it, the service drops the key when it next loads its
bundle, and the audit trail says who confirmed. Somebody who controls a full administrator's
credential is not stopped by it. Keeping such credentials away from services is what
[conventions §7](../../../_shared/0.7/CONVENTIONS.md#7-authorization) is for.

### Correlation

The request links the identity to its holder's credential, for the VTA that already knows both.
The publication that may follow is public, and does not show that an administrator confirmed it.

### Retention

The VTA keeps the confirmation with the change, and its audit row as long as its audit trail:
if messages are lost, it is where to look first.

### Consent/purpose

The purpose is to let a change go on whose holder cannot answer for itself. A confirmation is
used for one gate of one change, and is evidence of nothing about the holder.

## Changes from 0.3

- `gate` also takes `revoked`, the only gate of a change of kind `revocation`. Until now only the VTA's
  offline command could confirm it, and a VTA in an enclave has none. Without a confirmation, the change
  still ends by itself after 90 days (`unanswered`).
- It needs the authority to revoke, `super-admin` where the keys were revoked offline, and always the
  step-up of a person.
- For every gate, nothing is recorded where the audit row cannot be written.

Everything else is unchanged, the answer included. A 0.3 document means the same here, and a client that confirms `revoked` needs 0.4. `0.3` remains
published.

## Changes from 0.2 to 0.3

- `gate` also takes `removed`, the only gate of a change of kind `removal`: keys removed, or replaced
  under the same key id, without waiting for the holder
  ([conventions §22.5](../../../_shared/0.7/CONVENTIONS.md#225-until-223-is-implemented)). 0.2 answers
  `vta/dids/changes:unknownChange` for one.
- `change` can be of that kind, and then may have `replaced`. It can also be `unanswered`, as
  [`changes/list/0.3`](../../list/0.3/spec.md) says.

Nothing changes for a rotation, a revocation, a raise or a move back to `classical`. The answer can hold
values that a client of 0.2 does not know, so this version does not declare `extends`. `0.2` remains
published.

## Changes from 0.1 to 0.2

- `change` can be of kind `raise`, and then has `carried`
  ([conventions §22.10](../../../_shared/0.7/CONVENTIONS.md#2210-raising-an-identity-a-service-holds)).
  0.1 answers `vta/dids/changes:unknownChange` for one.
- It can be of kind `lowering`, a move back to `classical` whose only gate is `retired` (the same
  section). 0.1 answers `unknownChange` for one too.
- Confirming a gate of a raise or of a `lowering` needs `super-admin`, as starting it does.

Nothing changes for a rotation or a revocation. The answer can hold values that
a client of 0.1 does not know, so `0.2` does not declare `extends`. `0.1` remains published.
