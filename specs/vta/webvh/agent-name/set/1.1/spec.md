---
slug: vta/webvh/agent-name/set
version: "1.1"
title: "VTA WebVH Agent-Name — Set"
summary: "An administrator binds an agent name to a DID."
status: draft
targetFrameworkVersion: "0.8.0"
category: did-management
keywords:
  - vta
  - webvh
  - agent-name
  - set
  - did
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
  rationale: "A name speaks for a DID to anyone who resolves it; the VTA must attribute a change to a specific administrator independently of the transport."
issuedAtRequirement:
  requirement: REQUIRED
  rationale: An agent name is how counterparties address the agent, and setting it is an overwrite. A stale copy restores a name the operator has already changed, which sends correspondence to the wrong place.
sideEffects:
  level: mutating
  rationale: "Records a name binding for the DID."
subjectPath: /did
retryClass: duplicating
exposure:
  discloses: none
  actsAsSubject: false
errorCodes:
  - code: "vta/webvh/agent-name/set:notFound"
    meaning: "The DID is unknown to this VTA, unreachable by the caller, or does not hold this name."
    retryable: false
  - code: "vta/webvh:awaitingWitnesses"
    meaning: "An earlier entry of the DID's log is signed and waits for its witnesses, so no other entry can be added (vta/webvh CONVENTIONS.md §2). `details.witnessing` describes it, for a caller that may read the DID."
    retryable: true
  - code: "vta/webvh:witnessNotListed"
    meaning: "The log names a witness that is not on the VTA's list of witnesses (vta/webvh CONVENTIONS.md §2). `details.witnesses` names it. The entry could not come into force, so nothing is signed."
    retryable: false
related:
  - vta/webvh/agent-name/list
  - vta/webvh/agent-name/check
  - vta/webvh/agent-name/set
  - vta/webvh/agent-name/remove
---

## Abstract

**VTA WebVH Agent-Name — Set** binds an agent name to a DID.

An agent name is a human-readable handle — `example.com/@alice` — that resolves
to a DID. The direction matters: name → DID is an HTTP redirect served by the
name's own host and proves nothing on its own, because whoever controls a domain
can point a name at somebody else's DID. Only the DID's controller can add the
matching `alsoKnownAs` entry, so **DID → name is the authoritative direction**.

## Status of this Document

This is a **draft** *Trust Task specification* per [SPEC.md §5.3](/SPEC.md#53-maturity-levels); the schema **MAY** change without notice.

## Conformance

[[RFC2119]](https://www.rfc-editor.org/rfc/rfc2119) and [[RFC8174]](https://www.rfc-editor.org/rfc/rfc8174) apply.

A conforming **consumer** (the VTA) **MUST NOT** represent the binding as
verified. Recording it here is the VTA's half; the DID document's `alsoKnownAs`
is the other, and until both exist a resolver has no basis to trust the name.

### When the log has witnesses

The change is made by a new entry of the DID's log, which comes into force only when enough of the
log's witnesses have signed it. A VTA serving this version **MUST** follow
[`vta/webvh` CONVENTIONS](../../../_shared/0.1/CONVENTIONS.md): it answers `awaitingWitnesses` with
`witnessing` when too few have signed, goes on asking by itself, and refuses other changes meanwhile.

The name is bound only when the entry that claims it in `alsoKnownAs` is in force. Until then the VTA **MUST NOT** ask the host to serve the name, and the name may still be taken by someone else: the VTA does not hold it yet. If the host refuses it then, the VTA raises an alert to its operator, because the DID's log claims a name that does not resolve.

`enabled` says how the name stands now, not how it will. The caller reads later with
[`vta/webvh/dids/get`](../../../dids/get/1.1/spec.md) whether the entry is in force.

## Authorization

Authority is **access to the DID's context** for reads, and the **administrator
role over it** for changes: a name speaks for the DID, so the authority that
governs the DID governs its names.

The binding this task records is one half of a claim. It becomes authoritative
only when the DID document claims the name back through `alsoKnownAs`; a
consumer **MUST NOT** treat a name recorded here as proof of the binding.

Verifying the producer's VID or `proof` establishes *who is asking*, never *what they may do* ([SPEC §7.2 item 10](/SPEC.md#72-consumer-requirements)). The role check follows, and is the authorization.

## Request

```json
{
  "id": "1a2b3c4d-0000-4000-8000-000000000001",
  "type": "https://trusttasks.org/spec/vta/webvh/agent-name/set/1.1",
  "issuer": "did:key:z6MkAdmin",
  "recipient": "did:web:vta.example",
  "issuedAt": "2026-08-19T11:00:00Z",
  "payload": {
    "did": "did:webvh:QmScidAbCdEfGh:example.com:alice",
    "name": "alice"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-08-19T11:00:00Z",
    "verificationMethod": "did:key:z6MkAdmin#z6MkAdmin",
    "proofPurpose": "authentication",
    "proofValue": "z3FXQ..."
  }
}
```

## Response

```json
{
  "id": "2b3c4d5e-0000-4000-8000-000000000002",
  "type": "https://trusttasks.org/spec/vta/webvh/agent-name/set/1.1#response",
  "issuer": "did:web:vta.example",
  "recipient": "did:key:z6MkAdmin",
  "issuedAt": "2026-08-19T11:00:01Z",
  "threadId": "1a2b3c4d-0000-4000-8000-000000000001",
  "payload": {
    "did": "did:webvh:QmScidAbCdEfGh:example.com:alice",
    "name": "alice",
    "enabled": true,
    "outcome": "applied"
  }
}
```

The answer while the witnesses have not signed (`payload` only):

```json
{
  "did": "did:webvh:QmScidAbCdEfGh:example.com:alice",
  "name": "alice",
  "enabled": false,
  "outcome": "awaitingWitnesses",
  "witnessing": {
    "versionId": "5-QmNewEntryHash",
    "since": "2026-12-31T10:12:03Z",
    "changes": [
      "documentOther",
      "updateKeys"
    ],
    "requestedBy": "did:key:z6MkAdmin",
    "threshold": 1,
    "witnesses": [
      {
        "witness": "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK",
        "name": "north",
        "state": "asked",
        "lastAskedAt": "2026-12-31T10:12:03Z"
      }
    ],
    "nextAttemptAt": "2026-12-31T10:13:03Z"
  }
}
```

## Security & Privacy

A name recorded but never claimed back in the DID document is a name that
resolves without proving anything. Anyone reading the redirect learns where it
points; nobody learns that the DID agreed.

### Data carried

The request names a DID and a name. Once the entry is in force, the name is **published in the DID's log, for
everybody and for good**: the log only grows, so the name can still be read there after it is disabled or removed. A
name is often a person's own. A consumer that lets a person choose one **SHOULD** say this before the request is sent.

The answer repeats the DID and the name. While the entry waits, `witnessing` also carries the log's witnesses, what each
has answered, the names the VTA's own list has for them, and in `requestedBy` who asked for the entry. That goes to
callers who may manage the DID, and is not published. No key or credential is carried.

### Correlation

The name ties the DID to whatever else that name is known for, and every name a DID ever had ties them to
each other. A person who wants two names kept apart needs two DIDs.

Who signed the entry as a witness is public too, in the proofs beside the log, so DIDs that use the same witnesses can be
grouped by them. Who asked for the change is in neither.

### Retention

The published entry and its witness proofs are kept as long as the log is, which means for good. A waiting entry, and the
proofs collected for it, are kept at the VTA until enough witnesses have signed: it is never dropped or replaced
([`vta/webvh` CONVENTIONS](../../../_shared/0.1/CONVENTIONS.md) §2). Each witness that is asked learns of the entry before it is public, and keeps what it signed by its own rules.
The VTA keeps who asked in its audit trail, under its own retention policy.

### Consent/purpose

The request serves one purpose: to let people find the DID by a name they can read. An administrator of the DID's context asks for it. Where the name is a
person's, the administrator **SHOULD** have that person's agreement to its being published for good; the
task does not prove that they do. A witness's signature says that the entry is a correct next step of the log. It is not
agreement to the name.

## Changes from 1.0

- The entry may wait for the log's witnesses
  ([`vta/webvh` CONVENTIONS](../../../_shared/0.1/CONVENTIONS.md)). The response gains `outcome`, always
  present, and `witnessing`, and `enabled` is the state now.
- `vta/webvh:awaitingWitnesses` and `vta/webvh:witnessNotListed` are declared, and so is `retryClass`.

1.1 does not `extend` 1.0: a caller of 1.0 reads a success as a change that is made.
