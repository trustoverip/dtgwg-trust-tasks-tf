---
slug: vta/dids/changes/request/status
version: "0.2"
title: "VTA DIDs — Changes Request Status"
summary: "A service asks what became of its request for new keys: still waiting, started, declined, lapsed or no longer applicable."
status: draft
targetFrameworkVersion: "0.8.0"
category: key-management
keywords:
  - vta
  - did
  - rotation
  - holder of record
  - status
authors:
  - Glenn Gore (https://github.com/stormer78)
parties:
  - role: Holder of record
    requirement: REQUIRED
    member: issuer
  - role: VTA
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: REQUIRED
  rationale: "The answer goes only to the service that asked. The VTA must know who is asking from the document itself, over any transport."
issuedAtRequirement:
  requirement: REQUIRED
  rationale: "A captured request replayed later must be placeable in time and refusable."
sideEffects:
  level: none
  rationale: "Reads the VTA's record of the request."
subjectPath: /did
delivery: synchronous
retryClass: none
exposure:
  discloses: metadata
  actsAsSubject: false
  ingests: none
  rationale: "Returns the caller's own request, its state, and what an administrator wrote for the caller to read."
retention:
  class: transient
  rationale: "The answer describes a moment. The VTA's own record and audit trail are the evidence."
errorCodes:
  - code: vta/dids/changes/request/status:unknownRequest
    meaning: The caller has no such request for this identity, or the VTA no longer keeps it. The answer is the same where the request is another party's.
    retryable: false
  - code: vta/dids:pqRequired
    meaning: The VTA's own identity is `pq`, and the request's proof carries no verifying ML-DSA proof, or the request came over a channel without post-quantum protection (CONVENTIONS.md §21.5).
    retryable: false
related:
  - vta/dids/changes/request
  - vta/dids/changes/request/decline
  - vta/contexts/secrets/changed
---

## Abstract

A service that asked for new keys with [`changes/request`](../../0.2/spec.md) waits for a
person. **VTA DIDs — Changes Request Status** tells it whether an administrator has started the
rotation, has declined, or has not decided yet.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.8.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here. The [key-role conventions](../../../../_shared/0.7/CONVENTIONS.md) are part of this specification, §22.9 above all.

A conforming **consumer** (the VTA) **MUST**:

1. Answer only the credential that made the request, or another the VTA records as the same
   holder of record, and answer `unknownRequest` to anyone else and for any request it does not
   keep.
2. Answer for a request while it waits, while a change in its `changeIds` has not ended, and until
   at least 30 days after that.
3. Report `started` only once a rotation of every role asked for has been approved and started,
   and name each in `changeIds` from the moment it starts. If one of them is ended before it is
   published, leave it out of `changeIds` and report the request as `waitingForApproval`,
   `expired` or `outdated`, as
   [conventions §22.9](../../../../_shared/0.7/CONVENTIONS.md#229-a-holder-asks-for-a-rotation)
   item 7 says.
4. Leave out who decided. `answer` is what the administrator wrote for the caller to read.

A **producer** (the service) **SHOULD** leave at least a minute between questions. It need not
ask to learn that keys are waiting for it, which
[`vta/contexts/secrets/changed`](../../../../../contexts/secrets/changed/0.2/spec.md) tells it.

A `started` request says that the rotation was approved, not that new keys are published, and it
can go back to `waitingForApproval`. A producer that reports how its request stands **SHOULD** go
on asking while it is `started`, until `changed` has told it to switch to the new keys of every
role it asked for. It **MUST NOT** report the keys as replaced because the request is `started`.

## Changes from 0.1

Version 0.1 says that `started` is final. Here a request leaves it again if a rotation started for
it is ended before it is published. The members, values and error codes are those of 0.1.

**Versions a VTA serves.** A VTA that serves this version **MUST** serve
[`changes/request`](../../0.2/spec.md) 0.2, and **SHOULD** serve 0.1 of both until they are
withdrawn. Every version answers from the same record, so a request made with one can be followed
with the other.

**What a client of 0.1 sees.** The VTA answers version 0.1 with the request as it stands. A client
that asks again after `started` can therefore be told `waitingForApproval`, `expired` or
`outdated`, which 0.1 does not announce. A client that stopped asking at `started` is told
neither that the rotation was ended nor that the request has expired. It misses no key: `changed`
tells it of every new one. If it asks for new keys while its request waits or can still wait
again, it is answered `alreadyOpen`, and `tooSoon` for 24 hours after the request has expired.

## Authorization

The authority this task assumes is **having made the request**, as the identity's holder of
record. Knowing a `requestId` is no authority.

## Request

The *holder of record* (`issuer`) sends the *VTA* (`recipient`) a document whose `payload`
validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### Has anybody decided?

```json
{
  "id": "urn:uuid:c4a1b2c3-0000-4000-8000-000000000033",
  "type": "https://trusttasks.org/spec/vta/dids/changes/request/status/0.2",
  "issuer": "did:key:z6MkRegistryCredential",
  "recipient": "did:webvh:QmVtaScid:vta.example",
  "issuedAt": "2027-01-12T12:00:00Z",
  "payload": {
    "did": "did:webvh:QmRegistryScid:registry.example",
    "requestId": "urn:uuid:8d2c4b10-7e5f-4c61-a0b3-9f1e2d3c4b5a"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2027-01-12T12:00:00Z",
    "verificationMethod": "did:key:z6MkRegistryCredential#z6MkRegistryCredential",
    "proofPurpose": "authentication",
    "proofValue": "z3FXQ..."
  }
}
```

## Response

A `#response` whose payload is the sub-schema at `$anchor: "response"`. Failures use
`trust-task-error`.

### Declined

```json
{
  "id": "urn:uuid:c4a1b2c3-0000-4000-8000-000000000034",
  "type": "https://trusttasks.org/spec/vta/dids/changes/request/status/0.2#response",
  "issuer": "did:webvh:QmVtaScid:vta.example",
  "recipient": "did:key:z6MkRegistryCredential",
  "issuedAt": "2027-01-12T12:00:01Z",
  "threadId": "urn:uuid:c4a1b2c3-0000-4000-8000-000000000033",
  "payload": {
    "request": {
      "requestId": "urn:uuid:8d2c4b10-7e5f-4c61-a0b3-9f1e2d3c4b5a",
      "did": "did:webvh:QmRegistryScid:registry.example",
      "roles": [
        "operational",
        "messaging"
      ],
      "state": "declined",
      "requestedBy": "did:key:z6MkRegistryCredential",
      "requestedAt": "2027-01-12T09:00:01Z",
      "expiresAt": "2027-01-19T09:00:01Z",
      "reason": "Quarterly rotation asked for by a registry administrator",
      "decidedAt": "2027-01-12T11:30:00Z",
      "answer": "Not during the move. Ask again next week."
    }
  }
}
```

## Security & Privacy

### Data carried

The caller's own request and its state. `answer` was written by a person: a service that passes
it on **MUST** treat it as text.

### Correlation

`changeIds` are the ones the holder already learns from the VTA's notices.

### Retention

The caller needs the answer only while it reports on the rotation.

### Consent/purpose

The purpose is to let a service say truthfully how its request stands.
