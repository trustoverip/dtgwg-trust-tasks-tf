---
slug: vta/webvh/dids/rotate-keys
version: "1.2"
title: "VTA WebVH DIDs — Rotate Keys"
summary: "An administrator rotates a did:webvh's keys by appending a log entry that moves to the pre-committed successor."
status: draft
targetFrameworkVersion: "0.8.0"
category: did-management
keywords:
  - vta
  - webvh
  - did
  - rotate
  - keys
  - pre-rotation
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
  rationale: "A rotation changes which keys speak for an identity. The VTA must attribute the change to a specific administrator independently of the transport that carried it."
issuedAtRequirement:
  requirement: REQUIRED
  rationale: Rotation retires the DID's current keys. Replayed, it retires the keys installed by a later rotation, which restores the very key material the operator was rotating away from.
sideEffects:
  level: mutating
  rationale: "Appends a log entry and replaces the DID's active keys. The previous keys stop being authoritative."
subjectPath: /did
retryClass: duplicating
exposure:
  discloses: none
  actsAsSubject: false
errorCodes:
  - code: "vta/webvh/dids/rotate-keys:notFound"
    meaning: "No such DID is held by this VTA, or the caller cannot reach its context."
    retryable: false
  - code: "vta/webvh:heldElsewhere"
    meaning: "The change would remove or replace a key a holder of record holds before the holder holds its successor (vta/dids CONVENTIONS.md §22.5); `details.holders` names the evidence and `details.safeSequence` the order to follow. Re-send with `acknowledgeHolderBreak` where §22.5 allows."
    retryable: false
  - code: "vta/webvh:wouldStrandTransport"
    meaning: "The DID is one the VTA's own transport depends on, and the change would strand it (vta/dids CONVENTIONS.md §22.4). No member overrides it."
    retryable: false
  - code: "vta/webvh:awaitingWitnesses"
    meaning: "An earlier entry of the DID's log is signed and waits for its witnesses, so no other entry can be added (vta/webvh CONVENTIONS.md §2). `details.witnessing` describes it, for a caller that may read the DID."
    retryable: true
  - code: "vta/webvh:witnessNotListed"
    meaning: "The log names a witness that is not on the VTA's list of witnesses (vta/webvh CONVENTIONS.md §2). `details.witnesses` names it. The entry could not come into force, so nothing is signed."
    retryable: false
related:
  - vta/webvh/dids/update
  - vta/webvh/dids/get
  - vta/webvh/dids/create
---

## Abstract

> **Live for identities created before key roles.** This version is how a pre-role did:webvh identity — one key in both `authentication` and `assertionMethod`, also holding the log's update authority — is managed until it is replaced. A key-role identity is managed with [`vta/dids/keys/rotate/1.0`](../../../../dids/keys/rotate/1.0/spec.md) and the rest of the method-neutral `vta/dids/*` family, and a VTA **MUST** refuse this version for a key-role identity with the framework's `unsupportedVersion`, because it cannot change one key role without the others (`vta/dids/_shared/0.1/CONVENTIONS.md` §3.1).

**VTA WebVH DIDs — Rotate Keys** replaces the keys that speak for a `did:webvh`
by appending a log entry that moves to the successor committed by the previous
entry.

The SCID does not change: rotation appends to a log, it does not re-create one,
so the DID keeps its identity and its history.

## Status of this Document

This is a **draft** *Trust Task specification* per [SPEC.md §5.3](/SPEC.md#53-maturity-levels); the schema **MAY** change without notice.

## Conformance

[[RFC2119]](https://www.rfc-editor.org/rfc/rfc2119) and [[RFC8174]](https://www.rfc-editor.org/rfc/rfc8174) apply.

A conforming **consumer** (the VTA) **MUST NOT** change the DID's `scid`; the
`newScid` member of the response reports the existing one.

When `serverless` is true in the response, the consumer has appended the entry
locally and **MUST NOT** represent the rotation as published — resolvers see the
old keys until the caller serves `newLogEntry`.

`preRotationCount: 0` **MUST** be honoured as an instruction to stop committing
successors, not treated as "unspecified".


### When the log has witnesses

The entry that replaces the keys comes into force only when enough of the log's witnesses have signed
it, and until then the new keys are not used. A VTA serving this version **MUST** follow
[`vta/webvh` CONVENTIONS](../../../_shared/0.1/CONVENTIONS.md): it answers `awaitingWitnesses` with
`witnessing` when too few have signed, goes on asking by itself, and refuses other changes meanwhile.

- **A planned rotation** (`compromised` absent or false): the present keys stay in use until the entry
  is in force.
- **A stolen key** (`compromised: true`): the VTA stops using the present keys at once, before it asks
  any witness, and keeps the rotation going until it is in force. An identity managed with this task has
  one key for signing, so nothing is signed as the DID until then: `witnessing.stoppedKeys.unavailable`
  says so. Others still accept the stolen key until the entry is published, and a consumer showing the
  answer to a person **MUST** say that too (CONVENTIONS §4).

  `compromised: true` is served while another entry waits, which no other change is. The answer then
  names that entry and what it changes, `revokingEntry` is `queued`, and `newVersionId`, `newLogEntry` and
  the counts are absent, because the entry of this request is made only after that one. A person **MUST**
  be shown the waiting entry: whoever stole the key may have asked for it.

Without witnesses in force the entry is in force at once, and `compromised` changes only what is
recorded in the audit trail.

### Keys held outside the VTA

A same-identifier rotation cannot overlap: the old and new material share one verification-method identifier, so no document can list both. A VTA serving this version **MUST** therefore refuse, with `vta/webvh:heldElsewhere`, a rotation of a DID with a holder of record ([`vta/dids` conventions §22.2](../../../../dids/_shared/0.6/CONVENTIONS.md#222-the-holder-of-record) — provisioned for another party, its context's secrets ever exported, or the VTA's own mediator) unless the request carries `acknowledgeHolderBreak: true`, which it audits; and **MUST** refuse with `vta/webvh:wouldStrandTransport`, whatever the request carries, a rotation of a DID the VTA's own transport depends on (§22.4). The refusal names the safe sequence: raise the identity to level 2 with [`vta/dids/upgrade`](../../../../dids/upgrade/1.5/spec.md), then rotate by role with [`vta/dids/keys/rotate`](../../../../dids/keys/rotate/1.4/spec.md), which overlaps.

## Authorization

Authority is the **administrator role over the DID's context**.

Verifying the producer's VID or `proof` establishes *who is asking*, never *what they may do* ([SPEC §7.2 item 10](/SPEC.md#72-consumer-requirements)). The role check follows, and is the authorization.

## Request

```json
{
  "id": "1a2b3c4d-0000-4000-8000-000000000001",
  "type": "https://trusttasks.org/spec/vta/webvh/dids/rotate-keys/1.2",
  "issuer": "did:key:z6MkAdmin",
  "recipient": "did:web:vta.example",
  "issuedAt": "2026-08-19T11:00:00Z",
  "payload": {
    "did": "did:webvh:QmScidAbCdEfGh:example.com:alice",
    "preRotationCount": 3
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
  "type": "https://trusttasks.org/spec/vta/webvh/dids/rotate-keys/1.2#response",
  "issuer": "did:web:vta.example",
  "recipient": "did:key:z6MkAdmin",
  "issuedAt": "2026-08-19T11:00:01Z",
  "threadId": "1a2b3c4d-0000-4000-8000-000000000001",
  "payload": {
    "did": "did:webvh:QmScidAbCdEfGh:example.com:alice",
    "outcome": "applied",
    "newVersionId": "5-QmNewEntryHash",
    "newScid": "QmScidAbCdEfGh",
    "newLogEntry": "{\"versionId\":\"5-QmNewEntryHash\"}",
    "updateKeysCount": 1,
    "preRotationKeyCount": 3,
    "serverless": false
  }
}
```

The answer for a stolen key, while the witnesses have not signed (`payload` only):

```json
{
  "did": "did:webvh:QmScidAbCdEfGh:example.com:alice",
  "outcome": "awaitingWitnesses",
  "witnessing": {
    "versionId": "5-QmNewEntryHash",
    "since": "2026-12-31T10:12:03Z",
    "changes": [
      "keysAdded",
      "keysRemoved",
      "updateKeys"
    ],
    "requestedBy": "did:key:z6MkAdmin",
    "threshold": 2,
    "witnesses": [
      {
        "witness": "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK",
        "name": "north",
        "state": "signed",
        "lastAskedAt": "2026-12-31T10:12:03Z"
      },
      {
        "witness": "did:key:z6MkiTBz1ymuepAQ4HEHYSF1H8quG5GLVVQR3djdX3mDooWp",
        "name": "south",
        "state": "asked",
        "lastAskedAt": "2026-12-31T10:12:03Z"
      },
      {
        "witness": "did:key:z6MkpTHR8VNsBxYAAWHut2Geadd9jSwuBV8xRoAnwWsdvktH",
        "name": "west",
        "state": "refused",
        "lastAskedAt": "2026-12-31T10:12:03Z",
        "refusal": "permissionDenied"
      }
    ],
    "nextAttemptAt": "2026-12-31T10:13:03Z",
    "alert": "revocationWaiting",
    "stoppedKeys": {
      "verificationMethods": [
        "did:webvh:QmScidAbCdEfGh:example.com:alice#key-3"
      ],
      "since": "2026-12-31T10:12:03Z",
      "revokingEntry": "waiting",
      "unavailable": [
        "signing"
      ]
    }
  },
  "newVersionId": "5-QmNewEntryHash",
  "newScid": "QmScidAbCdEfGh",
  "newLogEntry": "{\"versionId\":\"5-QmNewEntryHash\"}",
  "updateKeysCount": 1,
  "preRotationKeyCount": 3,
  "serverless": false
}
```

## Security & Privacy

Rotation is the recovery mechanism for a compromised key, and it only works if a
successor was committed *before* the compromise. A DID running with
`preRotationCount: 0` cannot be recovered this way: whoever holds the stolen key
can append a rotation of their own, and a resolver has no basis to prefer the
owner's.

After a rotation, anything signed by the previous key remains verifiable against
the log entry that was current when it was signed. A consumer **MUST NOT** treat
a rotation as invalidating past signatures.

### Data carried

The request names a DID and, optionally, that its keys may be stolen and the acknowledgement
`acknowledgeHolderBreak`. The response carries the new public keys and the new log entry's version identifier. No private
key material travels in either direction.

### Correlation

The task names a service DID that is already public in its own log. It adds no identifier
that could correlate the caller across contexts.

### Retention

The VTA keeps the rotation's audit row, and, where the request carried
`acknowledgeHolderBreak`, the evidence of each holder the acknowledgement overrode, for the
life of the identity.

### Consent/purpose

A rotation is an administrative act on the caller's own infrastructure; it involves no
data subject's consent. Where the DID's keys are held by another party, the refusal of
[§ Keys held outside the VTA](#keys-held-outside-the-vta) is what makes that party's
interest visible before the change.

## Changes from 1.1

- An entry may wait for the log's witnesses
  ([`vta/webvh` CONVENTIONS](../../../_shared/0.1/CONVENTIONS.md)). The response gains `outcome`, always
  present, and `witnessing`; `newVersionId`, `newLogEntry` and the counts are absent while the entry is not
  made yet.
- `compromised` is added: the present keys are stopped at once.
- `vta/webvh:awaitingWitnesses` and `vta/webvh:witnessNotListed` are declared, and so is `retryClass`.

1.2 does not `extend` 1.1: a caller of 1.1 reads a success as a rotation that happened.

## Changes from 1.0 to 1.1

- A rotation of a DID held outside the VTA is refused unless acknowledged, and one of the VTA's own transport DID refused outright ([`vta/dids` conventions §22](../../../../dids/_shared/0.6/CONVENTIONS.md#22-keys-held-outside-the-vta), VTI-KEY-231, VTI-KEY-233). `acknowledgeHolderBreak` is added; `vta/webvh:heldElsewhere` and `vta/webvh:wouldStrandTransport` are declared.
