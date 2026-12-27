---
slug: registry/did/rotate/status
version: "0.1"
title: Registry — DID Key Rotation Status
summary: An administrator asks a trust registry whether a rotation of the registry's own keys has finished, by the reference the registry gave when it started.
status: draft
targetFrameworkVersion: "0.8.0"
category: governance
keywords:
  - trust-registry
  - did-rotation
  - key-rotation
  - status
  - admin
authors:
  - Glenn Gore (https://github.com/stormer78)
parties:
  - role: Registry administrator
    requirement: REQUIRED
    member: issuer
  - role: Trust registry
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: REQUIRED
  rationale: The answer goes only to an administrator, so the registry must be able to attribute the question from the document itself, over any transport.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: The answer is released only to an administrator, so a captured request replayed later must be placeable in time and refusable.
sideEffects:
  level: none
  rationale: Reads the registry's record of a rotation.
delivery: synchronous
retryClass: none
exposure:
  discloses: metadata
  actsAsSubject: false
errorCodes:
  - code: registry/did/rotate/status:unknownChange
    meaning: The registry has no rotation with this changeId, or no longer keeps it. Whether the keys were rotated can still be read from the DID's log.
    retryable: false
uncheckedRules:
  - member: "/$defs/Response/properties/rotation/properties/newVersionId"
    rule: "`newVersionId` is present exactly when `state` is `completed`."
    source: "Definitions, `rotation`"
related:
  - registry/did/rotate
---

## Abstract

[`registry/did/rotate`](../../0.3/spec.md) answers when a rotation has started, not when it is finished. The **Registry — DID Key Rotation Status** Trust Task is how the administrator follows it: given the `changeId`, the registry reports the rotation's state.

A finished rotation shows in the registry's public DID log. One that failed, or whose outcome the registry does not know, shows nowhere else.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.8.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** (the registry) **MUST**:

1. Establish that the proof's signer is an administrator (see Authorization) before it looks for the rotation, and refuse anyone else with `permissionDenied`, whether or not the `changeId` exists.
2. Answer for every `changeId` it has given out, across restarts, until at least 7 days after the rotation is `completed` or `failed`, and `unknownChange` for any other. It **MUST** keep a `started` rotation until it has finished, and an `unknown` one until it is resolved or until at least 7 days after a later rotation is `completed`.
3. Report the state under the rules of [`registry/did/rotate`](../../0.3/spec.md#conformance): `failed` only where it knows that nothing was published.

A `started` rotation may still wait for an administrator of the registry's agent to approve it ([`registry/did/rotate`](../../0.3/spec.md#conformance)). If that is declined or lapses, the rotation is `failed` and its `reason` says so.

A **producer** (the administrator) **SHOULD** leave at least 30 seconds between questions about one rotation, and more as it goes on. A rotation can take days, because the registry's old keys are removed only when nobody can still be using them; `completed` does not wait for that removal.

## Authorization

The authority this task assumes is **administration of the registry**, as for [`registry/did/rotate`](../../0.3/spec.md#authorization). Any administrator may ask, not only the one who started the rotation. Knowing a `changeId` is not an authority.

## Definitions

- `changeId` — the registry's reference for the rotation, from the response to `registry/did/rotate` or the details of its `alreadyRunning` error.
- `rotation` — its state now, as [`Rotation`](../../../../_shared/0.2/registry.schema.json) defines it.

## Request

The *registry administrator* (`issuer`) sends the *trust registry* (`recipient`) a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### An administrator follows a rotation

```json
{
  "id": "urn:uuid:6d7c8b9a-0f1e-4cdd-8cfb-0ab9c8d7e603",
  "type": "https://trusttasks.org/spec/registry/did/rotate/status/0.1",
  "issuer": "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK",
  "recipient": "did:webvh:QmRegistryScidExample:registry.example",
  "issuedAt": "2027-01-13T10:00:00Z",
  "payload": {
    "changeId": "rot-7f3a91c2"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK#z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK",
    "created": "2027-01-13T10:00:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z3kg…"
  }
}
```

## Response

The *trust registry* answers with the `#response` document (`$anchor: "response"`). Its `rotation` carries `newVersionId` when the state is `completed`, and a `reason` when it is `failed` or `unknown`. Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)); a rotation that failed is not a failure of this task.

### The new keys are published

```json
{
  "id": "urn:uuid:7e8d9cab-1a2f-4dee-9d0c-1bcad9e8f704",
  "threadId": "urn:uuid:6d7c8b9a-0f1e-4cdd-8cfb-0ab9c8d7e603",
  "type": "https://trusttasks.org/spec/registry/did/rotate/status/0.1#response",
  "issuer": "did:webvh:QmRegistryScidExample:registry.example",
  "recipient": "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK",
  "issuedAt": "2027-01-13T10:00:01Z",
  "payload": {
    "rotation": {
      "did": "did:webvh:QmRegistryScidExample:registry.example",
      "changeId": "rot-7f3a91c2",
      "state": "completed",
      "newVersionId": "5-QmNewEntryHashExample"
    }
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:webvh:QmRegistryScidExample:registry.example#key-0",
    "created": "2027-01-13T10:00:01Z",
    "proofPurpose": "authentication",
    "proofValue": "z3kg…"
  }
}
```

## Security & Privacy

### Data carried

The request carries a reference. The response carries the registry's public DID, a state, a public version id, or a `reason` in words. The `reason` **MUST NOT** hold key material, a credential, or the address of the registry's agent.

### Correlation

`changeId` joins the questions about one rotation to the request that started it. The registry learns which administrators follow it and when.

### Retention

The registry keeps the rotation's state at least as long as the conformance rules say, and its audit trail longer. The administrator's copy of the answer is out of date as soon as the state moves, and needs no keeping once the rotation is finished.

### Consent/purpose

The purpose is to let an administrator see a rotation through, and decide whether another is needed. A `failed` or `unknown` state tells a reader that the registry may still use its old keys, which is why it goes to administrators only.
