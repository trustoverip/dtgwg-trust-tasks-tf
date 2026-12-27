---
slug: registry/did/rotate
version: "0.3"
title: Registry — Rotate DID Keys
summary: An administrator asks a trust registry to rotate the keys of its own agent-managed DID. The registry answers that the rotation has started, with a reference to follow it by.
status: draft
targetFrameworkVersion: "0.8.0"
category: governance
keywords:
  - trust-registry
  - did-rotation
  - webvh
  - key-rotation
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
  rationale: Rotating the registry's identity keys is the most consequential administrative act the registry accepts; the instruction must be attributable and verifiable independently of the transport, and auditable after the fact.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: Rotating the registry's own DID keys retires the previous key irreversibly. A replayed rotation retires the key the registry is currently signing with, so this is the family's availability risk as much as its integrity one.
sideEffects:
  level: destructive
  rationale: Advances the registry's did:webvh log irreversibly and supersedes the current signing keys. It cannot be undone, only followed by another rotation.
delivery: synchronous
retryClass: duplicating
exposure:
  discloses: metadata
  actsAsSubject: false
errorCodes:
  - code: registry/did/rotate:alreadyRunning
    meaning: Another rotation of the registry's keys has started and not finished. Nothing was started for this request. Follow the running one before deciding whether another is needed.
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      required: [changeId]
      properties:
        changeId:
          type: string
          minLength: 1
          maxLength: 256
          description: The running rotation, to follow in registry/did/rotate/status.
uncheckedRules:
  - member: "/$defs/Response/properties/rotation/properties/newVersionId"
    rule: "`newVersionId` is present exactly when `state` is `completed`."
    source: "Definitions, `state`"
related:
  - registry/did/rotate/status
  - vta/contexts/secrets/changed
  - vta/dids/changes/request
---

## Abstract

The **Registry — Rotate DID Keys** Trust Task instructs a trust registry to rotate the key material of its **own** DID, whose keys an agent manages for it. The DID is preserved: the agent appends an entry with fresh keys to the DID's did:webvh log.

A rotation that loses no message takes longer than a request can wait. The agent delivers the new keys to the registry and has them acknowledged before it publishes them, and removes the old ones only when nobody can still be using them ([`vta/contexts/secrets/changed`](../../../../vta/contexts/secrets/changed/0.2/spec.md)). So the registry answers when the rotation has **started**, with a `changeId`, and the administrator follows it with [`registry/did/rotate/status`](../status/0.1/spec.md).

The agent may also want its own administrator to approve the rotation first. A registry can then only ask for one ([`vta/dids/changes/request`](../../../../vta/dids/changes/request/0.1/spec.md) at a VTA), and `started` first means **waiting for approval**. That can take days, and the answer can be no.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.8.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

## Changes from 0.2

- The response carries a `rotation` with a `changeId` and a `state`, in place of `did`, `newScid` and `newVersionId`. 0.2 could only report a finished rotation, so a registry had to hold the request open until its agent was done, and could not say that it did not know.
- `newScid` is gone. A rotation does not change the SCID, which is part of the DID.
- What a repeated request yields is stated, and `alreadyRunning` is a declared error code.

The request is unchanged. The response is breaking on the wire, released as a `MINOR` increment under [§5.2](/SPEC.md#52-compatibility-rules)'s `draft` allowance. `0.2` remains published.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **producer** (the administrator) **SHOULD** set `idempotencyKey` ([SPEC §4.14](/SPEC.md#414-the-idempotencykey-member)). It **MUST NOT** ask for another rotation because an answer did not arrive, or because a rotation is `unknown`, before it has checked the DID's log: the first one may have happened.

A conforming **consumer** (the registry) **MUST**:

1. Establish that the proof's signer is an administrator (see Authorization) before anything else.
2. Start at most one rotation for a request, however often that request arrives, across restarts. A repeat is answered with the `rotation` it started, whose `state` **MAY** have moved on.
3. Run one rotation at a time. While one has not finished it refuses any other request with `alreadyRunning`, naming the running one, and **MUST NOT** queue the request. An `unknown` rotation is not running: it **MUST NOT** hold up a later request, which an administrator makes after checking the DID's log.
4. Record the rotation and its `changeId` before it asks its agent, and answer `started` only once both are recorded. A `changeId` it has given out is one [`registry/did/rotate/status`](../status/0.1/spec.md) can answer for.
5. Report `completed` only once the new keys are published, and `failed` only where it knows that nothing was. Once it has asked its agent, a lost or unreadable answer is `unknown`, not `failed`. It **SHOULD** resolve an `unknown` rotation from the DID's log.
6. Answer without waiting for the rotation to finish. A rotation that has finished by then **MAY** be answered `completed`.

A rotation that waits for approval at the agent is `started`, and counts as running for item 3. If the approval is declined or lapses, nothing was published and the rotation is `failed`, with a `reason` that says so. The registry's administrator **SHOULD** be told, in the tool that shows the rotation, that `started` can mean that somebody else still has to approve it.

A registry that cannot start a rotation answers `trust-task-error` with a standard code ([SPEC §8.3](/SPEC.md#83-standard-error-codes)): `taskFailed` where it has no agent that manages its keys, or the agent refuses, for instance because the keys are held elsewhere.

## Authorization

The authority this task assumes is **administration of the registry**: the proof's signer is on the registry's administrator access-control list. Verifying the `proof` establishes who asked, never that they may ([SPEC §7.2 item 10](/SPEC.md#72-consumer-requirements)). The registry's own authority at its agent is a separate matter between those two, and this document does not carry it. An administrator of the registry is not thereby one of the agent: where the agent asks for approval, it comes from the agent's own administrators.

## Definitions

- `preRotationCount` — how many pre-rotation key commitments the agent publishes for the new key set. Absent: the agent's default.
- `label` — an audit label recorded with the rotation.
- `changeId` — the registry's reference for the rotation, opaque to the administrator. It **MAY** be the `changeId` the agent gives the change in `vta/contexts/secrets/changed`; nothing depends on it.
- `state` — `started`, `completed`, `failed` or `unknown`, as [`Rotation`](../../../_shared/0.2/registry.schema.json) defines them. `completed` and `failed` are final. `unknown` can become either. A `completed` rotation carries `newVersionId`, the did:webvh log entry that published the new keys, and no other state does. A `failed` or `unknown` one carries a `reason`.

## Request

The *registry administrator* (`issuer`) sends the *trust registry* (`recipient`) a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json). Both members are OPTIONAL; the empty payload `{}` requests a default rotation.

### An administrator asks for a rotation

```json
{
  "id": "urn:uuid:4b5a6f7e-8d9c-4abb-8ad9-e8f7a6b5c401",
  "idempotencyKey": "registry-rotation-2027-Q1",
  "type": "https://trusttasks.org/spec/registry/did/rotate/0.3",
  "issuer": "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK",
  "recipient": "did:webvh:QmRegistryScidExample:registry.example",
  "issuedAt": "2027-01-12T09:00:00Z",
  "payload": {
    "preRotationCount": 2,
    "label": "quarterly rotation 2027-Q1"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK#z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK",
    "created": "2027-01-12T09:00:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z3kg…"
  }
}
```

## Response

The *trust registry* answers with the `#response` document (`$anchor: "response"`), whose `rotation` gives the `did`, the `changeId` and the `state`. Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)).

### The rotation has started

```json
{
  "id": "urn:uuid:5c6b7a8f-9e0d-4bcc-9bea-f9a8b7c6d502",
  "threadId": "urn:uuid:4b5a6f7e-8d9c-4abb-8ad9-e8f7a6b5c401",
  "type": "https://trusttasks.org/spec/registry/did/rotate/0.3#response",
  "issuer": "did:webvh:QmRegistryScidExample:registry.example",
  "recipient": "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK",
  "issuedAt": "2027-01-12T09:00:01Z",
  "payload": {
    "rotation": {
      "did": "did:webvh:QmRegistryScidExample:registry.example",
      "changeId": "rot-7f3a91c2",
      "state": "started"
    }
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:webvh:QmRegistryScidExample:registry.example#key-0",
    "created": "2027-01-12T09:00:01Z",
    "proofPurpose": "authentication",
    "proofValue": "z3kg…"
  }
}
```

## Security & Privacy

### Data carried

The request carries the optional `preRotationCount` and an audit `label`, which **MUST NOT** hold a secret. The response carries the registry's public DID, an opaque reference and a state. Private key material never appears in either direction.

### Correlation

The task concerns the registry's own public identity, which every consumer already knows. The `issuer` and its `proof` tie the rotation to the administrator who ordered it; `threadId` ties the answer to the request, and `changeId` ties later status requests to both. A `changeId` **SHOULD** be unpredictable, so that it says nothing about other rotations.

### Retention

The registry **SHOULD** record every rotation, with its `label` and the administrator, in its audit trail, and **SHOULD** alert out of band on each one. It keeps the rotation's state for as long as [`registry/did/rotate/status`](../status/0.1/spec.md) requires. The did:webvh log keeps the rotation permanently.

### Consent/purpose

This is the highest-privilege task a registry exposes: whoever can rotate the registry's keys can eventually impersonate the registry. Consumers of the registry's DID **SHOULD** tolerate a rotation by resolving the DID afresh rather than pinning keys.
