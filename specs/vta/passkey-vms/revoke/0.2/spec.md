---
slug: vta/passkey-vms/revoke
version: "0.2"
title: VTA Passkey-VM — Revoke
summary: An administrator removes a passkey verificationMethod from a VTA-managed DID document, identified by its URL fragment, via a WebVH log entry.
status: draft
targetFrameworkVersion: "0.8.0"
category: authentication
keywords:
  - vta
  - passkey
  - webauthn
  - verification-method
  - did
  - revoke
  - webvh
authors:
  - Glenn Gore (https://github.com/stormer78)
parties:
  - role: DID administrator
    requirement: REQUIRED
    member: issuer
  - role: VTA
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: REQUIRED
  rationale: Revocation mutates a DID document (the verificationMethod is removed via a WebVH log entry) and is admin-gated. The VTA MUST attribute the change to a producer holding the admin role on the target DID's context; transport-independent producer identity is required so the removal is non-repudiable and auditable.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: Revoking a verification method removes it irreversibly. Replayed after a replacement was enrolled it removes the replacement, and can leave the agent with no usable authenticator at all.
sideEffects:
  level: destructive
  rationale: "Removes a passkey verificationMethod from a live DID document via a log entry."
consequences:
  - "The VTA stops accepting the passkey at once. Anything else that relies on it stops once the change resolves. Where the DID's log has witnesses, that may be only after they have signed, and until then others may still accept the passkey."
subjectPath: /did
retryClass: duplicating
exposure:
  discloses: none
  actsAsSubject: false
errorCodes:
  - code: vta/passkey-vms/revoke:didNotFound
    meaning: The target DID is not managed by this VTA.
    retryable: false
  - code: vta/passkey-vms/revoke:fragmentNotFound
    meaning: No verificationMethod with the given `fragment` exists on the DID. Nothing was removed.
    retryable: false
  - code: "vta/passkey-vms:witnessNotListed"
    meaning: "The log names a witness that is not on the VTA's list of witnesses (vta/webvh CONVENTIONS.md §2). `details.witnesses` names it. The revoking entry could not come into force, so none is signed. The VTA stops accepting the passkey itself all the same, but others accept it until the list is repaired and the request is sent again, as a new document without the earlier `idempotencyKey`."
    retryable: false
related:
  - vta/passkey-vms/enroll-challenge
  - vta/passkey-vms/enroll-submit
  - vta/passkey-vms/list
---

## Abstract

The **VTA Passkey-VM — Revoke** Trust Task removes a passkey `Multikey` verificationMethod from a VTA-managed DID document. A *DID administrator* names the verificationMethod by its URL `fragment`; the *VTA* removes it from the DID document via a WebVH log entry and says whether that entry is in force. After revocation the DID no longer publishes that key, so any WebAuthn assertion against it will fail to verify for resolvers that have picked up the update.

Use [`vta/passkey-vms/list`](../../list/0.1/spec.md) to discover the `fragment` values currently on a DID.

This task is **idempotent in effect** but not in outcome: revoking a fragment that does not exist yields `vta/passkey-vms/revoke:fragmentNotFound` rather than a silent success, so a caller can tell whether it actually removed anything.

## Status of this Document

This is a **draft** *Trust Task specification* per [SPEC.md §5.3](/SPEC.md#53-maturity-levels); the schema **MAY** change without notice. Feedback via the [issue tracker](https://github.com/trustoverip/dtgwg-trust-tasks-tf/issues).

## Changes from 0.1

- The response gains `outcome`, always present, and `witnessing`: the entry may wait for the log's witnesses ([`vta/webvh` CONVENTIONS](../../../webvh/_shared/0.1/CONVENTIONS.md)). It was an empty object.
- The VTA stops accepting the passkey at once, whatever the witnesses do.
- `vta/passkey-vms:witnessNotListed` is declared, and so is `retryClass`. It means what the `vta/webvh` code of this name means there, and here the VTA has stopped accepting the passkey all the same.

0.2 does not `extend` 0.1: a caller of 0.1 reads a success as a passkey that is gone from the DID document.

## Conformance

[[RFC2119]](https://www.rfc-editor.org/rfc/rfc2119) and [[RFC8174]](https://www.rfc-editor.org/rfc/rfc8174) key-word conventions apply.

A conforming **producer** (the DID administrator) **MUST**:

1. Emit a *Trust Task document* whose `type` is `https://trusttasks.org/spec/vta/passkey-vms/revoke/0.2`, with itself as `issuer` and the VTA as `recipient`.
2. Populate `payload.did` and `payload.fragment`. `fragment` is the verificationMethod id with the leading `#` removed.
3. Include a `proof` member per [SPEC.md §4.7](/SPEC.md#47-proof).

A conforming **consumer** (the VTA) **MUST**:

1. Validate the document per [SPEC.md §7.2](/SPEC.md#72-consumer-requirements) and verify the `proof`.
2. Where the producer does not hold the admin role on the target DID's context, respond with the framework's `permissionDenied` ([SPEC.md §8.3](/SPEC.md#83-standard-error-codes)).
3. Where the target DID is not managed by this VTA, respond with `vta/passkey-vms/revoke:didNotFound`.
4. Where no verificationMethod with the given `fragment` exists on the DID, respond with `vta/passkey-vms/revoke:fragmentNotFound`.
5. On success, remove the verificationMethod via a WebVH log entry and return the `outcome`.

### When the log has witnesses

The passkey is gone from the DID document only when enough of the log's witnesses have signed the entry
that removes it. A VTA serving this version **MUST** follow
[`vta/webvh` CONVENTIONS](../../../webvh/_shared/0.1/CONVENTIONS.md), and treats the request as the
revocation of a key (§4 there), because a lost or stolen device is why a passkey is revoked:

- it **MUST** stop accepting the passkey itself at once, before it asks any witness, and a restart
  **MUST NOT** undo that. Where the passkey was the last one somebody could use to approve something at
  the VTA, that person can't approve until another is enrolled;
- it serves the request while another entry waits. `witnessing` then describes that entry,
  `stoppedKeys.revokingEntry` is `queued`, and the revoking entry is made right after it;
- **other parties still accept the passkey** until the revoking entry is in force and published. A
  consumer that shows the answer to a person **MUST** say so in plain words;
- where the revoking entry can't come into force because the log names a witness that is not on the VTA's
  list, it refuses with `vta/passkey-vms:witnessNotListed`. Nothing is signed or queued then, so **other
  parties go on accepting the passkey** until the list is repaired and the request is sent again, as a new document
  without the earlier `idempotencyKey`. A consumer
  that shows this refusal to a person **MUST** say both.

## Definitions

* **DID administrator.** The party invoking the task; identified by `issuer`. Holds the admin role on the target DID's context.
* **VTA.** The Verifiable Trust Agent that manages the DID and applies the WebVH update; identified by `recipient`.
* **Fragment.** The verificationMethod URL fragment — the portion of the VM id after `#` (e.g. `passkey-3q2r1s0tUvWxYz`).

## Request

A *request* document carries `type: https://trusttasks.org/spec/vta/passkey-vms/revoke/0.2` with a payload that validates against the top-level schema in `payload.schema.json`.

### Revoke a passkey by fragment

```json
{
  "id": "6f2h7i9g-3e87-4g56-f285-9h5j7e3g11i7",
  "type": "https://trusttasks.org/spec/vta/passkey-vms/revoke/0.2",
  "issuer": "did:web:admin.example",
  "recipient": "did:web:vta.example",
  "issuedAt": "2026-05-16T12:00:00Z",
  "payload": {
    "did": "did:webvh:QmcExampleScid:example.com",
    "fragment": "passkey-3q2r1s0tUvWxYz"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:web:admin.example#key-1",
    "created": "2026-05-16T12:00:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z3kg..."
  }
}
```

## Response

A success *response* document carries `type: https://trusttasks.org/spec/vta/passkey-vms/revoke/0.2#response`, with a payload that validates against the `$anchor: "response"` sub-schema in `payload.schema.json`.

The response payload carries `outcome`, and `witnessing` while the revoking entry waits.

Failures use `trust-task-error` ([SPEC.md §8](/SPEC.md#8-error-responses)), not the `#response` variant.

### Successful revocation

Response to the request example:

```json
{
  "id": "7g3i8j0h-4f98-4h67-g396-0i6k8f4h22j8",
  "type": "https://trusttasks.org/spec/vta/passkey-vms/revoke/0.2#response",
  "threadId": "6f2h7i9g-3e87-4g56-f285-9h5j7e3g11i7",
  "issuer": "did:web:vta.example",
  "recipient": "did:web:admin.example",
  "issuedAt": "2026-05-16T12:00:01Z",
  "payload": {
    "outcome": "applied"
  }
}
```

The answer while the witnesses have not signed (`payload` only):

```json
{
  "outcome": "awaitingWitnesses",
  "witnessing": {
    "versionId": "5-QmNewEntryHash",
    "since": "2026-12-31T10:12:03Z",
    "changes": [
      "keysRemoved",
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
    "nextAttemptAt": "2026-12-31T10:13:03Z",
    "alert": "revocationWaiting",
    "stoppedKeys": {
      "verificationMethods": [
        "did:webvh:QmcExampleScid:example.com#passkey-3q2r1s0tUvWxYz"
      ],
      "since": "2026-12-31T10:12:03Z",
      "revokingEntry": "waiting",
      "unavailable": []
    }
  }
}
```

## Security & Privacy

**Revocation is a security-critical operation.** Removing a passkey verificationMethod is how a compromised or retired authenticator is taken out of service. Because it changes who can authenticate as the DID, it is admin-gated and the **REQUIRED** `proof` makes the removal non-repudiable. The resulting WebVH log entry is the durable audit record.

**Propagation is not instantaneous.** Revocation removes the key from the DID document, but verifiers that have cached an earlier DID-document version may continue to accept assertions against the removed key until they re-resolve. Relying parties **SHOULD** resolve the current DID-document version before honouring a high-value WebAuthn assertion. Revocation is necessary but not by itself sufficient for immediate cut-off.

**Distinguish "not found" from "removed".** A revoke against an absent fragment returns `vta/passkey-vms/revoke:fragmentNotFound` rather than a silent success, so an operator cannot mistake a typo'd fragment for a successful revocation.

The optional `ext` extension (see [SPEC.md §4.5.1](/SPEC.md#451-the-ext-extension-member)) is signed alongside the rest of the payload; producers **MUST NOT** place data in `ext` that they would not be comfortable signing.

### Data carried

The request names a DID and the `fragment` of the passkey to remove. The fragment is derived from the hash of the
passkey's credential id, and is already public in the DID document. Nothing from the authenticator is carried.

**What of the passkey stays public.** The new entry takes the verificationMethod out of the DID's current document, not
out of its log. The entry that added it still shows everybody its credential id, public key, transports and label, and
the new one adds when the passkey was revoked.

While the entry waits, `witnessing` carries the log's witnesses, what each has answered, the names the VTA's own list has
for them, who asked for the entry, and in `stoppedKeys` the passkey. That goes to callers who may manage the DID, and is
not published.

### Correlation

The log ties the revoked passkey to the DID for good, together with the DID's other passkeys, past and present: how many
there were, and how long each was in use. A revocation tells anyone who reads the log that a device was retired or lost,
and when. It does not say who asked. Who signed the entry as a witness is public in the proofs beside the log.

### Retention

The published entry and its witness proofs are kept as long as the log is, which means for good. A waiting entry, and the
proofs collected for it, are kept at the VTA until enough witnesses have signed: a revocation is never cancelled, dropped
or replaced ([`vta/webvh` CONVENTIONS](../../../webvh/_shared/0.1/CONVENTIONS.md) §2 and §4). Each witness that is asked
learns of the revocation before it is public, and keeps what it signed by its own rules. The VTA keeps who asked in its
audit trail, under its own retention policy.

### Consent/purpose

The request serves one purpose: to stop a passkey from acting for the DID. An administrator of the DID's context asks for
it, and needs no agreement from the passkey's holder, because a lost or stolen device can't give one. A consumer
**SHOULD** tell the holder, who otherwise only notices when signing in fails. A witness's signature says that the entry is
a correct next step of the log. It is not a judgement on the revocation, and a witness that does not sign delays it.
