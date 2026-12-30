---
slug: vta/dids/changes/request
version: "0.2"
title: "VTA DIDs — Changes Request"
summary: "A service that holds the keys of its DID asks for them to be rotated. The request waits until an administrator of the VTA rotates them or declines; the service cannot approve it."
status: draft
targetFrameworkVersion: "0.8.0"
category: key-management
keywords:
  - vta
  - did
  - rotation
  - holder of record
  - request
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
  rationale: "Only the service that holds the keys may ask, and an administrator decides on who asked. The VTA must know that from the document itself, over any transport."
issuedAtRequirement:
  requirement: REQUIRED
  rationale: "A captured request replayed later must be placeable in time and refusable."
sideEffects:
  level: mutating
  rationale: "Records a question and tells the administrators. No key is created, delivered or changed by it, and it lapses by itself."
consequences:
  - "Administrators of the identity's context are told that the service asks for new keys."
  - "The service cannot ask again for this identity while the request waits or can still wait again, nor for 24 hours after it was declined or has expired."
subjectPath: /did
delivery: synchronous
retryClass: harmless
exposure:
  discloses: metadata
  actsAsSubject: false
  ingests: metadata
  rationale: "Takes a DID, role names and a reason, and returns the recorded request. No key material."
retention:
  class: durable
  rationale: "Who asked for a rotation, and what an administrator made of it, is part of the identity's key history."
errorCodes:
  - code: vta/dids/changes/request:alreadyOpen
    meaning: The identity already has a request that waits for an administrator, or one that is `started` and can still wait again (CONVENTIONS.md §22.9 item 4). Nothing was recorded for this one. `details.requestId` names the open one where the caller made it.
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      properties:
        requestId:
          type: string
          minLength: 1
          maxLength: 256
          description: The open request, to follow in vta/dids/changes/request/status.
  - code: vta/dids/changes/request:tooSoon
    meaning: A request for the identity was declined or has expired, and its `decidedAt` is less than 24 hours ago (CONVENTIONS.md §22.9 item 5). `details.notBefore` says when the VTA takes another.
    retryable: true
    detailsSchema:
      type: object
      additionalProperties: false
      required: [notBefore]
      properties:
        notBefore:
          type: string
          format: date-time
          description: When another request is accepted.
  - code: vta/dids:rotationInProgress
    meaning: A role asked for already has a change that has not ended. The caller learns of it from `vta/contexts/secrets/changed`, so there is nothing to ask for.
    retryable: false
  - code: vta/dids:notOwner
    meaning: This VTA is not the identity's key owner (CONVENTIONS.md §22.1); `details.owner` names the party that is.
    retryable: false
  - code: vta/dids:pqRequired
    meaning: The VTA's own identity is `pq`, and the request's proof carries no verifying ML-DSA proof, or the request came over a channel without post-quantum protection (CONVENTIONS.md §21.5).
    retryable: false
related:
  - vta/dids/changes/request/status
  - vta/dids/changes/request/decline
  - vta/dids/changes/list
  - vta/dids/keys/rotate
  - vta/contexts/secrets/changed
  - registry/did/rotate
---

## Abstract

A service such as a trust registry holds the keys of its DID, but a VTA owns them. The service
may want them rotated, for example because one of its own administrators asked it to. **VTA
DIDs — Changes Request** lets it ask.

Asking changes nothing. The request waits at the VTA until an administrator of the VTA rotates
the keys with [`keys/rotate`](../../../keys/rotate/1.7/spec.md) and their own step-up, or
declines. The service follows it with [`request/status`](../status/0.2/spec.md) and has no way
to approve it.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.8.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here. The [key-role conventions](../../../_shared/0.7/CONVENTIONS.md) are part of this specification, §22.9 above all.

A conforming **consumer** (the VTA) **MUST**:

1. Accept the request only from a holder of record of an `operational` or `messaging` key of
   `did` ([conventions §22.2](../../../_shared/0.7/CONVENTIONS.md#222-the-holder-of-record)), and for that
   identity alone. It answers every other caller `permissionDenied`, in the same words whether
   or not it holds the identity.
2. Refuse the request where the identity has an open one (`alreadyOpen`), which includes a
   `started` one that can still wait again
   ([conventions §22.9](../../../_shared/0.7/CONVENTIONS.md#229-a-holder-asks-for-a-rotation)
   item 4). Refuse it where one was declined or has expired and its `decidedAt` is less than 24
   hours ago (`tooSoon`), and where the caller holds no key of a role it names
   (`permissionDenied`). It decides the first two once, so that of two requests at the same time
   only one is recorded.
3. Record it as `waitingForApproval` with an `expiresAt` at most 7 days ahead, before it
   answers, and tell the administrators of the identity's context.
4. Do nothing else for it: mint no key, compute no preview and start no step-up
   ([conventions §22.9](../../../_shared/0.7/CONVENTIONS.md#229-a-holder-asks-for-a-rotation) item 1).
5. Give the asker no part in the decision, whatever its entry in the access-control list allows
   (conventions §22.9 item 3).
6. Audit it as `did.changes.request`, refusals included.

A repeat of the same document is answered with the request it recorded, whose `state` may have
moved on, and may have gone back from `started` to `waitingForApproval`
(conventions §22.9 item 7).

A **producer** (the service) **MUST NOT** report the rotation as started on this answer to
anybody it answers to in turn, without saying that it may still wait for approval. It
**MUST NOT** use the request to report a compromised key, which cannot wait.

## Changes from 0.1

Version 0.1 says that `started`, which the answer to a repeat can carry, is final. Here a request
leaves it again if a rotation started for it is ended before it is published. For that reason a
`started` request can still be the open one that `alreadyOpen` names. The members, values and
error codes are those of 0.1.

A VTA that serves this version **MUST** serve [`request/status`](../status/0.2/spec.md) 0.2,
which says what else it serves and what a client of 0.1 sees.

## Authorization

The authority this task assumes is **being the holder of record of the identity's keys**, under
the credential the VTA recorded when it delivered them. It allows asking, and nothing else. An
administrator has no use for this task, and rotates.

## Request

The *holder of record* (`issuer`) sends the *VTA* (`recipient`) a document whose `payload`
validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### A registry asks for its keys to be rotated

```json
{
  "id": "urn:uuid:c4a1b2c3-0000-4000-8000-000000000031",
  "type": "https://trusttasks.org/spec/vta/dids/changes/request/0.2",
  "issuer": "did:key:z6MkRegistryCredential",
  "recipient": "did:webvh:QmVtaScid:vta.example",
  "issuedAt": "2027-01-12T09:00:00Z",
  "payload": {
    "did": "did:webvh:QmRegistryScid:registry.example",
    "reason": "Quarterly rotation asked for by a registry administrator"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2027-01-12T09:00:00Z",
    "verificationMethod": "did:key:z6MkRegistryCredential#z6MkRegistryCredential",
    "proofPurpose": "authentication",
    "proofValue": "z3FXQ..."
  }
}
```

## Response

A `#response` whose payload is the sub-schema at `$anchor: "response"`: the request as it was
recorded. Failures use `trust-task-error`.

### Waiting for an administrator

```json
{
  "id": "urn:uuid:c4a1b2c3-0000-4000-8000-000000000032",
  "type": "https://trusttasks.org/spec/vta/dids/changes/request/0.2#response",
  "issuer": "did:webvh:QmVtaScid:vta.example",
  "recipient": "did:key:z6MkRegistryCredential",
  "issuedAt": "2027-01-12T09:00:01Z",
  "threadId": "urn:uuid:c4a1b2c3-0000-4000-8000-000000000031",
  "payload": {
    "request": {
      "requestId": "urn:uuid:8d2c4b10-7e5f-4c61-a0b3-9f1e2d3c4b5a",
      "did": "did:webvh:QmRegistryScid:registry.example",
      "roles": [
        "operational",
        "messaging"
      ],
      "state": "waitingForApproval",
      "requestedBy": "did:key:z6MkRegistryCredential",
      "requestedAt": "2027-01-12T09:00:01Z",
      "expiresAt": "2027-01-19T09:00:01Z",
      "reason": "Quarterly rotation asked for by a registry administrator"
    }
  }
}
```

## Security & Privacy

### Data carried

A DID the caller operates, role names and a reason. A producer **MUST NOT** put key material, a
credential or personal data in `reason`.

The caller writes the `reason`, and an attacker with a stolen credential writes it too. An
administrator is about to act on it, so a VTA **MUST** show it as the service's own unchecked
words, never as part of its own message, and **MUST NOT** act on anything it says.

What an attacker with the service's credential gains is a question, at most one a day, that an
administrator may answer with a rotation. The new keys then go to the holder of record, so an
administrator **SHOULD** check with the people who run the service before agreeing to a request
nobody expected.

### Correlation

The VTA already knows which credential operates the identity. The answer tells the caller
nothing about administrators, other requests or other identities.

### Retention

The VTA keeps a request while it waits, while a change in its `changeIds` has not ended, and
until at least 30 days after that. It keeps its audit row as long as its audit trail.

### Consent/purpose

The purpose is to let a service ask for what only an administrator may decide.
