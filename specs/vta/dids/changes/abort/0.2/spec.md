---
slug: vta/dids/changes/abort
version: "0.2"
title: "VTA DIDs — Changes Abort"
summary: "An administrator ends a key change that waits for a service, before anything is published. The new keys are destroyed; a published change is never undone."
status: draft
targetFrameworkVersion: "0.8.0"
category: key-management
keywords:
  - vta
  - did
  - rotation
  - holder of record
  - abort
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
  rationale: "Ending a change keeps the old keys in use. The VTA must attribute that to a specific administrator independently of the transport."
issuedAtRequirement:
  requirement: REQUIRED
  rationale: "An old request must not be usable against a change it was not made for, or long after the administrator decided."
sideEffects:
  level: destructive
  rationale: "Destroys the new keys' private halves. The identity's published document and its present keys are not touched."
consequences:
  - "The present keys stay in use, however good the reason was for replacing them."
  - "The new keys are destroyed. Starting again means a new change with new keys and new approvals."
subjectPath: /did
delivery: synchronous
retryClass: harmless
exposure:
  discloses: metadata
  actsAsSubject: false
  ingests: metadata
  rationale: "Takes a change id and a reason, and returns the change record. No key material."
retention:
  class: durable
  rationale: "That a rotation was started and stopped, and by whom, is part of the identity's key history."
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
  - code: vta/dids/changes/abort:alreadyPublished
    meaning: An entry of the change has left the VTA, so the change is published or may be, or it is a revocation or a move back to `classical`, which is published at once. It cannot be undone, only completed; `details.state` says where it stands.
    retryable: false
  - code: vta/dids:pqRequired
    meaning: The VTA's own identity is `pq`, and the request's proof carries no verifying ML-DSA proof, or the request came over a channel without post-quantum protection (CONVENTIONS.md §21.5).
    retryable: false
related:
  - vta/dids/changes/list
  - vta/dids/changes/advance
  - vta/dids/keys/rotate
  - vta/dids/keys/revoke
  - auth/step-up/approve-request
  - auth/step-up/approve-response
  - trust-task-next-step
---

## Abstract

A change to keys that a service holds publishes nothing until the service has proved that it
holds the new keys
([conventions §22.3](../../../_shared/0.7/CONVENTIONS.md#223-deliver-publish-switch-remove)).
Until then it can be dropped without anybody outside noticing. **VTA DIDs — Changes Abort**
does that: the VTA destroys the new keys, and the identity stays exactly as it is.

Once an entry of the change is out, others may rely on it, and there is no going back. The
change is completed, and an unwanted key is replaced by the next rotation, or revoked with
[`keys/revoke`](../../../keys/revoke/1.6/spec.md) if it may be compromised.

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
2. End the change only where no entry of it has left the VTA, and answer `alreadyPublished`
   otherwise, also when it does not know what became of such an entry. It decides this once
   against the publication, so that exactly one of the two happens, and records the decision
   before it answers.
3. Destroy the new keys' private halves, and stop releasing them, before it answers. It never
   uses them, or derives them again, for another change.
4. Leave everything else as it is: the document, the present keys and every other change. It
   does not take back a notice, a spent approval or an audit row, and cannot take back a copy
   the holder has loaded. The holder drops that copy when it next loads its keys.
5. Audit it as `did.changes.abort`, with the `reason`, refusals included.

A change that has already ended without being published, whether it is `aborted` or a revocation
`superseded` it before its first entry left the VTA, is a success that changes nothing. One that was
`superseded` after that is answered `alreadyPublished`.

### A step-up hold is a next step

Where the VTA's policy holds the request for a step-up, the VTA **MUST** answer with a
[`trust-task-next-step/0.1`](../../../../../trust-task-next-step/0.1/spec.md) whose `continuation`
is `resubmit` and whose `expects` has one entry: `typeUri`
`https://trusttasks.org/spec/auth/step-up/approve-response/0.8`, and as its `hint` an
[`auth/step-up/approve-request/0.7`](../../../../../auth/step-up/approve-request/0.7/spec.md)
payload. Its `boundTo` is a digest of this task's type and the request's payload salted with the
step-up's `challenge`, and `sessionId` is absent. Its `reason` says in words which identity keeps
its present keys, and which new keys are destroyed. There is no preview: nothing is published. The
approval is spent on that payload alone, and on nothing the change may later wait for. A declined
step-up is answered `permissionDenied`.

## Authorization

The authority this task assumes is **the authority to make the change**: that of
[`keys/rotate`](../../../keys/rotate/1.7/spec.md) for every role in it
([conventions §7](../../../_shared/0.7/CONVENTIONS.md#7-authorization)), held by somebody who is
**not a party to it**. Any such administrator may end it, not only the one who started it. The
service that holds the keys may not, and neither may one that asked for the change: whoever has
stolen a service's credential could otherwise keep the stolen keys in use by ending every
rotation. A service that cannot take the new keys only has to say nothing, and the change
waits.

For a change of kind `raise` it is the authority to start the raise: `super-admin`
([conventions §22.10](../../../_shared/0.7/CONVENTIONS.md#2210-raising-an-identity-a-service-holds)).

## Request

The *administrator* (`issuer`) sends the *VTA* (`recipient`) a document whose `payload`
validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### The registry is being replaced

```json
{
  "id": "urn:uuid:c4a1b2c3-0000-4000-8000-000000000021",
  "type": "https://trusttasks.org/spec/vta/dids/changes/abort/0.2",
  "issuer": "did:key:z6MkAdmin",
  "recipient": "did:webvh:QmVtaScid:vta.example",
  "issuedAt": "2027-01-10T16:00:00Z",
  "payload": {
    "did": "did:webvh:QmRegistryScid:registry.example",
    "changeId": "urn:uuid:5f0e7d21-6c3b-4a9e-9d10-2b3c4d5e6f70",
    "reason": "Host is being replaced this week; rotate after the move"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2027-01-10T16:00:00Z",
    "verificationMethod": "did:key:z6MkAdmin#z6MkAdmin",
    "proofPurpose": "authentication",
    "proofValue": "z3FXQ..."
  }
}
```

## Response

A `#response` whose payload is the sub-schema at `$anchor: "response"`: the change, now
`aborted`. Failures use `trust-task-error`.

### Ended before it was published

```json
{
  "id": "urn:uuid:c4a1b2c3-0000-4000-8000-000000000022",
  "type": "https://trusttasks.org/spec/vta/dids/changes/abort/0.2#response",
  "issuer": "did:webvh:QmVtaScid:vta.example",
  "recipient": "did:key:z6MkAdmin",
  "issuedAt": "2027-01-10T16:00:01Z",
  "threadId": "urn:uuid:c4a1b2c3-0000-4000-8000-000000000021",
  "payload": {
    "change": {
      "changeId": "urn:uuid:5f0e7d21-6c3b-4a9e-9d10-2b3c4d5e6f70",
      "did": "did:webvh:QmRegistryScid:registry.example",
      "contextId": "registry",
      "kind": "rotation",
      "roles": ["messaging"],
      "state": "aborted",
      "predecessors": ["did:webvh:QmRegistryScid:registry.example#z6LSOldMessaging"],
      "successors": ["did:webvh:QmRegistryScid:registry.example#z6LSNewMessaging"],
      "holders": [
        {
          "holder": "did:key:z6MkRegistryCredential",
          "confirmations": [],
          "lastNoticeAt": "2027-01-10T09:00:00Z",
          "adoptBefore": "2027-01-11T09:00:00Z"
        }
      ],
      "startedBy": "did:key:z6MkAdmin",
      "startedAt": "2027-01-10T09:00:00Z",
      "endedAt": "2027-01-10T16:00:01Z",
      "reason": "Host is being replaced this week; rotate after the move"
    }
  }
}
```

## Security & Privacy

### Data carried

A change id and a reason in, and the change record out. No key material: a producer **MUST NOT**
put any in `reason` or `ext`.

The harm an abusive abort can do is delay. The present keys stay, and the audit trail names who
ended the change. If those keys may be compromised, the answer is
[`keys/revoke`](../../../keys/revoke/1.6/spec.md), which waits for nothing and which nobody can
abort.

### Correlation

Nothing is published, so nobody outside learns that a change was started or ended. The holder
learns it from the VTA's next answer.

### Retention

The VTA keeps the ended change for at least 30 days and its audit row as long as its audit
trail. The new keys' public halves stay in both, so that a copy found later can be recognized.

### Consent/purpose

The purpose is to stop a change while stopping it costs nothing.

## Changes from 0.1

- `change` can be of kind `raise`, and then has `carried`
  ([conventions §22.10](../../../_shared/0.7/CONVENTIONS.md#2210-raising-an-identity-a-service-holds)).
  0.1 answers `vta/dids/changes:unknownChange` for one.
- A change of kind `lowering`, a move back to `classical`, is known too, and answered
  `alreadyPublished`: its keys were removed when the change was made (the same section). 0.1 answers
  `unknownChange`.
- Ending a raise needs `super-admin`, as starting it does.

Nothing changes for a rotation or a revocation. The answer can hold values that
a client of 0.1 does not know, so this version does not declare `extends`. `0.1` remains published.
