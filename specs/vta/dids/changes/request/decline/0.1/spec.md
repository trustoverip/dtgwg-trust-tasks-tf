---
slug: vta/dids/changes/request/decline
version: "0.1"
title: "VTA DIDs — Changes Request Decline"
summary: "An administrator declines a service's request to have its keys rotated. Nothing changes, and the service can read why."
status: draft
targetFrameworkVersion: "0.8.0"
category: key-management
keywords:
  - vta
  - did
  - rotation
  - holder of record
  - decline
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
  rationale: "The service is told that an administrator refused. The VTA must attribute that to a specific administrator independently of the transport."
issuedAtRequirement:
  requirement: REQUIRED
  rationale: "An old refusal must not be usable against a later request."
sideEffects:
  level: mutating
  rationale: "Ends the request for good. No key is touched, and the service may ask again after 24 hours."
consequences:
  - "The service keeps its present keys, and is told that its request was declined."
subjectPath: /did
delivery: synchronous
retryClass: harmless
exposure:
  discloses: metadata
  actsAsSubject: false
  ingests: metadata
  rationale: "Takes a request id and an answer for the service, and returns the request record. No key material."
retention:
  class: durable
  rationale: "That a rotation was asked for and declined, and by whom, is part of the identity's key history."
errorCodes:
  - code: vta/dids:notFound
    meaning: No such identity is held by this VTA, or the caller cannot reach its context.
    retryable: false
  - code: vta/dids/changes/request/decline:notOpen
    meaning: The identity has no request with this `requestId` that waits for an administrator. It was decided, lapsed or never existed.
    retryable: false
  - code: vta/dids:partyToChange
    meaning: The caller made the request, or holds the identity's keys (CONVENTIONS.md §22.8). An administrator who is not a party decides.
    retryable: false
  - code: vta/dids:pqRequired
    meaning: The VTA's own identity is `pq`, and the request's proof carries no verifying ML-DSA proof, or the request came over a channel without post-quantum protection (CONVENTIONS.md §21.5).
    retryable: false
related:
  - vta/dids/changes/request
  - vta/dids/changes/request/status
  - vta/dids/changes/list
  - vta/dids/keys/rotate
---

## Abstract

An administrator who sees in [`changes/list`](../../../list/0.1/spec.md) that a service asks for
new keys has two answers. To agree is to rotate the keys, with
[`keys/rotate`](../../../../keys/rotate/1.6/spec.md). **VTA DIDs — Changes Request Decline** is
the other: the request ends, nothing changes, and the service can read why.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.8.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **../../../../_shared/0.7OULD**, **../../../../_shared/0.7OULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here. The [key-role conventions](../../../../_shared/0.7/CONVENTIONS.md) are part of this specification, §22.9 above all.

A conforming **consumer** (the VTA) **MUST**:

1. Refuse a caller that cannot reach the identity's context with `vta/dids:notFound`, one that
   can but lacks the authority with `permissionDenied`, and a party with
   `vta/dids:partyToChange`, before it says anything about the request.
2. Decide once between this and a rotation that serves the request, so that a request is never
   both.
3. Record the request as `declined`, with the time, before it answers, and accept no other for
   the identity until 24 hours later
   ([conventions §22.9](../../../../_shared/0.7/CONVENTIONS.md#229-a-holder-asks-for-a-rotation) item 5).
4. Leave alone a rotation already started for one of the request's roles. It is ended with
   [`changes/abort`](../../../abort/0.1/spec.md), while that is possible.
5. Tell the service only that it was declined, and `answer`; never by whom.
6. Audit it as `did.changes.request.decline`, refusals included.

A repeat of the same document is answered as the first was. A VTA **MUST NOT** require a step-up
for this task: declining leaves every key as it is, and saying no must be easier than saying yes.

## Authorization

The authority this task assumes is **the authority to make the change asked for**: that of
[`keys/rotate`](../../../../keys/rotate/1.6/spec.md) for one of the roles asked for
([conventions §7](../../../../_shared/0.7/CONVENTIONS.md#7-authorization)), held by somebody who is not a party to
it.

## Request

The *administrator* (`issuer`) sends the *VTA* (`recipient`) a document whose `payload`
validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### Not this week

```json
{
  "id": "urn:uuid:c4a1b2c3-0000-4000-8000-000000000035",
  "type": "https://trusttasks.org/spec/vta/dids/changes/request/decline/0.1",
  "issuer": "did:key:z6MkAdmin",
  "recipient": "did:webvh:QmVtaScid:vta.example",
  "issuedAt": "2027-01-12T11:30:00Z",
  "payload": {
    "did": "did:webvh:QmRegistryScid:registry.example",
    "requestId": "urn:uuid:8d2c4b10-7e5f-4c61-a0b3-9f1e2d3c4b5a",
    "answer": "Not during the move. Ask again next week."
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2027-01-12T11:30:00Z",
    "verificationMethod": "did:key:z6MkAdmin#z6MkAdmin",
    "proofPurpose": "authentication",
    "proofValue": "z3FXQ..."
  }
}
```

## Response

A `#response` whose payload is the sub-schema at `$anchor: "response"`: the request, now
`declined`. Failures use `trust-task-error`.

### Declined

```json
{
  "id": "urn:uuid:c4a1b2c3-0000-4000-8000-000000000036",
  "type": "https://trusttasks.org/spec/vta/dids/changes/request/decline/0.1#response",
  "issuer": "did:webvh:QmVtaScid:vta.example",
  "recipient": "did:key:z6MkAdmin",
  "issuedAt": "2027-01-12T11:30:01Z",
  "threadId": "urn:uuid:c4a1b2c3-0000-4000-8000-000000000035",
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

A request id, and an answer the service will read and may show to its own administrators. An
administrator **MUST NOT** put anything confidential in it.

### Correlation

The service learns that somebody with authority at the VTA declined, and when, but not who.

### Retention

The VTA keeps the request until at least 30 days after it was declined, and its audit row as
long as its audit trail.

### Consent/purpose

The purpose is to answer a service that would otherwise wait until its request lapses.
