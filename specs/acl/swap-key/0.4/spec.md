---
slug: acl/swap-key
version: "0.4"
extends: "0.3"
title: ACL — Swap Key
summary: An ACL holder atomically moves its own AclEntry to a new VID it minted and proves control of — preserving every axis of authority, clearing any bootstrap claim deadline, and closing the old VID's access in the same transaction.
status: draft
targetFrameworkVersion: "0.8.0"
category: access-control
keywords:
  - acl
  - access-control
  - key-rotation
  - did-rotation
  - swap
  - bootstrap
  - claim
authors:
  - Glenn Gore (https://github.com/stormer78)
parties:
  - role: ACL holder
    requirement: REQUIRED
    member: issuer
  - role: ACL maintainer
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: REQUIRED
  rationale: Swap-key changes which key controls an entry's authority. Without a verified proof by the current subject the maintainer cannot tell the swap from a takeover by a party that has captured a single access token; the separate `linkProof` by the new subject is what stops a holder of the current key alone from moving the entry to a key it does not control.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: Swapping the key on an ACL entry displaces the previous key irreversibly, so a replayed swap restores a key a later swap had already retired, re-arming a holder the maintainer meant to cut off. The maintainer needs a window in which to refuse the stale document.
sideEffects:
  level: destructive
  rationale: "Moves an ACL entry to a new VID and closes the old VID's access in the same transaction — the retired key can no longer authorize, and nothing restores it."
retryClass: harmless
consequences:
  - "Immediately closes the previous VID's access; the old key stops working."
  - "Clears a bootstrap claim deadline (`claimBy`): an entry that would have lapsed at it now lasts until its `expiresAt`."
exposure:
  discloses: none
  ingests: metadata
  actsAsSubject: false
  rationale: The request carries the current and the new VID and a proof by the new one; the response returns the holder's own entry to the holder.
retention:
  class: durable
  rationale: The accepted document is the evidence of the rotation chain — which VID an entry's authority passed to, and when — that an incident investigation reconstructs.
subjectPath: /currentSubject
errorCodes:
  - code: acl/swap-key:subjectNotFound
    meaning: The `currentSubject` is not present in the ACL.
    retryable: false
  - code: acl/swap-key:subjectAlreadyInUse
    meaning: The `newSubject` is already bound to a different AclEntry. A rotation never merges two entries.
    retryable: false
  - code: acl/swap-key:linkProofInvalid
    meaning: The supplied `linkProof` failed verification — it is not by `newSubject`, not bound to this maintainer, stale, replayed, or in a format the maintainer does not accept.
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      properties:
        reason:
          type: string
          enum: ["signatureInvalid", "nonceMismatch", "subjectMismatch", "audienceMismatch", "expired", "replayed", "formatUnsupported"]
  - code: acl/swap-key:notHolder
    meaning: The document's `issuer` is not the `currentSubject`. Only the subject of an entry may rotate it (VTI-CLT-030).
    retryable: false
  - code: acl/swap-key:claimLapsed
    meaning: The entry carried a `claimBy` bootstrap claim deadline that has passed, so it confers nothing and cannot be rotated; the subject asks its administrator to enrol it anew (VTI-ACL-004, VTI-CLT-014).
    retryable: false
  - code: acl/swap-key:subjectRevoked
    meaning: The `newSubject` was revoked within a scope the swapped entry reaches, and the maintainer holds a revocation record for it (VTI-ACL-086). A maintainer that keeps no revocation records never returns it. The holder mints a fresh VID and retries; only a separate, audited lift of the record (acl/lift-revocation) clears it.
    retryable: false
related:
  - acl/grant
  - acl/show
  - acl/lift-revocation
  - acl/revoke
  - auth/challenge
---

## Abstract

The **ACL — Swap Key** Trust Task is the rotation of the VTI specification's client onboarding (VTI-CLT-025 – 032): it moves an AclEntry from one *subject* (VID) to another, atomically, at the request of the entry's own subject. At no point do both `currentSubject` and `newSubject` hold access, and at no point is the entry missing.

Version 0.4 operates on [AclEntry 0.6](../../_shared/0.6/acl-entry.schema.json), whose suspension may have the cause `removed` or `authorityRemoved`; otherwise it is 0.3, which does three things 0.2 did not:

- **It clears `claimBy`.** An administrator enrolling a client's bootstrap identifier gives it a short claim window (`claimBy`) beside the grant's full life (`expiresAt`) ([`acl/grant/0.5`](../../grant/0.5/spec.md)). The client claims the entry by rotating it onto a key it minted, and the rotation clears the deadline in the same transaction (VTI-CLT-014, VTI-CLT-029). Until then the entry can write no entry for anyone else; past the deadline, unrotated, it confers nothing and can no longer be rotated (`claimLapsed`).
- **It preserves every axis exactly**, and says which: the role, act scope, capabilities, key narrowing, approve scope and approvable capabilities, purposes and `expiresAt` (VTI-CLT-029), and with them the entry's `delegator`, `redelegate`, `writer`, step-up, label, `suspension` and provenance. A rotation is a change of name, not of authority.
- **It requires proof of the new key, and only the subject may rotate.** `linkProof` is REQUIRED (VTI-CLT-026), and the administrative swap 0.2 allowed is gone (VTI-CLT-030): an entry rotated by anyone but its subject is a way to take it over.

A rotation is not a departure ([CONVENTIONS §15](../../_shared/0.6/CONVENTIONS.md)): everything that depends on the entry — the entries it wrote, the delegations it is the delegator of — moves with it.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.8.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)). It supersedes and extends [`acl/swap-key/0.3`](../0.3/spec.md), which superseded [`acl/swap-key/0.2`](../0.2/spec.md) without extending it: `linkProof` became REQUIRED, the response carries an AclEntry 0.5 or later rather than 0.1, and a 0.2 consumer handed a 0.3 document would leave `claimBy` in place.

## Changes from 0.3

- The response's `entry` is an [AclEntry 0.6](../../_shared/0.6/acl-entry.schema.json), whose `suspension.cause` may be `removed` or `authorityRemoved`: a rotation of a suspended entry moves its suspension unchanged (consumer item 6), and an entry whose writer or delegator departed by being removed other than by a revocation, a lapse or a withdrawal — its context or identity was deleted, or it was a provisioning entry rolled over to another — or whose writer lost the `service-owner` capability it wrote the entry under, is suspended with one of those causes ([CONVENTIONS §15](../../_shared/0.6/CONVENTIONS.md) items 1 and 8). Nothing else changes.
- `extends: "0.3"`: a consumer implementing 0.3 accepts 0.4 documents. `0.3` remains published. A maintainer answering a 0.3 request does not render a `removed` or `authorityRemoved` suspension with another cause ([CONVENTIONS §17](../../_shared/0.6/CONVENTIONS.md)).

## Changes from 0.2 to 0.3

- The response's `entry` is an [AclEntry 0.5](../../_shared/0.5/acl-entry.schema.json) (0.2 returned AclEntry 0.1).
- The rotation clears `claimBy` and preserves every other member but `subject`, `version`, `updatedAt` and `updatedBy` (consumer item 6). A rotation of an entry past an uncleared `claimBy` is refused with the new code `claimLapsed`.
- `linkProof` is REQUIRED and must be bound to the maintainer as its audience, short-lived and not replayable (VTI-CLT-026); the code `linkProofRequired` is gone, because the schema refuses a request without one. `linkProofInvalid`'s reasons are lowerCamelCase and gain `audienceMismatch` and `replayed`.
- Administrative swap is gone: an `issuer` other than `currentSubject` is always `notHolder` (VTI-CLT-030).
- The maintainer rewrites, in the same transaction, every `writer` and `delegator` that named the rotated entry (consumer item 7).
- Targets framework 0.8.0; `ext` references framework schema 0.4.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **producer** (the ACL holder) **MUST**:

1. Emit a *Trust Task document* whose `type` is `https://trusttasks.org/spec/acl/swap-key/0.4`, with itself — the entry's current subject — as `issuer`, the ACL maintainer as `recipient`, a `proof` by `currentSubject`'s key and an `issuedAt`.
2. Set `newSubject` to an identifier it minted for this rotation, and **MUST NOT** offer one taken from an earlier credential, a file it found in place, or another client (VTI-CLT-036).
3. Carry a `linkProof` by `newSubject` bound to the maintainer as its audience, short-lived and not replayable (see *Link proof*).
4. Where it will reconnect over a mediated transport, establish that `newSubject` is reachable over it before sending this task, and not send it otherwise (VTI-CLT-023, VTI-CLT-024).
5. Persist the replacement key material once the rotation is committed and before any other operation, and **MUST NOT** report the rotation complete before it has established that `newSubject` holds the entry (VTI-CLT-033, VTI-CLT-036).

A conforming **consumer** (the ACL maintainer) **MUST**:

1. Validate the document per [SPEC §7.2](/SPEC.md#72-consumer-requirements) and verify the `proof` against `currentSubject`.
2. Refuse with `notHolder` unless the document's `issuer` equals `payload.currentSubject` (VTI-CLT-027, VTI-CLT-030). There is no administrative swap.
3. Look up `payload.currentSubject` in the ACL. Absent → `subjectNotFound`. Where the entry carries a `claimBy` that has passed, refuse with `claimLapsed`: the entry has lapsed (VTI-ACL-004).
4. Verify `payload.newSubject` is not already an AclEntry subject. Present → `subjectAlreadyInUse`.
   4a. Where it keeps revocation records, verify `payload.newSubject` holds none whose revoked scope overlaps the entry's reach — the contexts its act and approve scopes name, or all of them where either is unrestricted or neither names one. Overlapping → `subjectRevoked`. The check **MUST** be made in the same atomic step as the swap, and the refusal **MUST** be audited. The swap **MUST NOT** lift the record.
5. Verify `linkProof`: that it is by `newSubject` (VTI-CLT-028), that it names this maintainer as its audience, that it is within the maintainer's freshness window, and that it has not been used before. Failure → `linkProofInvalid` with `details.reason`.
6. Apply the swap as a **single transaction** (VTI-CLT-025): rebind the entry's `subject` to `newSubject`, **clear `claimBy`**, assign a new `version` and set `updatedAt` and `updatedBy`, and change nothing else. The role, `act`, `capabilities`, `keys`, `approve`, `approveCapabilities`, `purposes` and `expiresAt` **MUST** be preserved exactly (VTI-CLT-029), and so **MUST** `delegator`, `redelegate`, `writer`, `stepUp`, `label`, `suspension`, `ext`, `createdAt` and `createdBy`. It **MUST NOT** compose the swap from a separate grant and revocation.
7. In the same transaction, rewrite every reference to the rotated entry by its old subject — each `writer` and `delegator` naming `currentSubject` on the entry's dependants — to `newSubject`, so that the dependants keep standing on the same entry ([CONVENTIONS §9, §15](../../_shared/0.6/CONVENTIONS.md)). A rotation is not a departure: it transfers and suspends nothing.
8. Leave `currentSubject` with no standing on completion (VTI-CLT-031): revoke every persistent authentication artifact bound to it (refresh tokens, server-side sessions, signed bearer tokens issued to it). It **MUST NOT** keep it as a grace-period credential, and **SHOULD** revoke short-lived access tokens too.
9. Audit the rotation, naming both the previous and the new subject (VTI-CLT-032), and return a `#response` carrying the rotated entry and `previousSubject`. A retry of a swap that already succeeded with identical parameters **MAY** be answered with the same response without effect.

A rotation of a **suspended** entry moves it, suspension included; it neither re-establishes it nor withdraws it.

The retry class ([SPEC §7.3](/SPEC.md#73-specification-requirements) item 25) is `harmless`: once a swap has taken effect `currentSubject` holds no entry, so a repeat rotates nothing. It is refused, or answered with the first response as item 9 allows. A holder whose answer was lost learns the outcome by authenticating as `newSubject`.

## Authorization

**Authority: being the entry's subject, and holding the new key.** A rotation changes nothing about what the entry may do, so it needs no authority over the entry beyond being its subject: the `proof` by `currentSubject` shows that, and consumer item 2 refuses everyone else. The `linkProof` by `newSubject` is the second half: it shows the subject holds the key the entry is moving to, so a party that captured the current key alone cannot move the entry to a key of its own choosing without also holding the new one — and the subject, who minted the new key, can. Neither proof is authority to change any axis: item 6 refuses to.

A rotation that would alter any axis of authority is not a rotation, and the schema leaves no member through which a request could ask for one (VTI-CLT-029). Whether a maintainer gates a rotation further — a step-up for an administrator's entry, say — is its policy and is not declared here.

## Definitions

* **ACL holder.** The entry's subject; `issuer` and `payload.currentSubject`.
* **ACL maintainer.** The party storing and enforcing the ACL; `recipient`.
* **Rotation.** The move of an entry to a new subject, preserving its authority exactly (VTI-CLT-025, VTI-CLT-029).
* **Bootstrap claim deadline** (`claimBy`). The instant by which an enrolled bootstrap identifier must be rotated, or its entry confers nothing ([CONVENTIONS §14](../../_shared/0.6/CONVENTIONS.md)).
* **Link proof.** Proof of control of `newSubject`, bound to the maintainer, short-lived and single-use.

## Link proof

`linkProof` proves that the holder controls `newSubject`. Whatever its format, a consumer **MUST** be able to establish four things from it, and refuses it otherwise:

1. **By `newSubject`.** Signed by a key `newSubject`'s DID document authorizes for authentication (`subjectMismatch`, `signatureInvalid`).
2. **For this maintainer.** It names the maintainer as its audience — a Data Integrity `domain`, a JWS `aud` — so a link proof made for one maintainer cannot be replayed at another (`audienceMismatch`).
3. **Short-lived.** It carries a creation time inside the maintainer's freshness window, or an expiry (`expired`).
4. **Single-use.** It is bound to a nonce the maintainer issued — an [`auth/challenge/0.2`](../../../auth/challenge/0.2/spec.md) challenge for `newSubject` — or to this document's `id`, and the maintainer refuses a second use of either (`nonceMismatch`, `replayed`).

Formats the maintainer accepts, and how the nonce is established, are its policy and **MUST** be documented. Common shapes are a Data Integrity proof by `newSubject` (as in the example below), a Verifiable Presentation by `newSubject` carrying the maintainer's challenge, and a JWS by `newSubject` over `{ currentSubject, newSubject, aud, nonce, exp }`.

## Request

The holder sends the ACL maintainer a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### A client claims its bootstrap entry

The client was enrolled under a bootstrap identifier with `claimBy` set; on first connection it rotates onto a key it minted, proving the new key over a challenge the maintainer issued to it.

```json
{
  "id": "urn:uuid:6b1d7f4c-8e63-4b2a-9c9f-3d4e5f6a7b82",
  "type": "https://trusttasks.org/spec/acl/swap-key/0.4#request",
  "issuer": "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK",
  "recipient": "did:web:vta.example",
  "issuedAt": "2026-10-02T10:41:00Z",
  "payload": {
    "currentSubject": "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK",
    "newSubject": "did:key:z6MkrJVnaZkeFzdQyMZu1cgjg7k1pZZ6pvBQ7XJPt4swbTQ2",
    "linkProof": {
      "type": "DataIntegrityProof",
      "cryptosuite": "eddsa-jcs-2022",
      "verificationMethod": "did:key:z6MkrJVnaZkeFzdQyMZu1cgjg7k1pZZ6pvBQ7XJPt4swbTQ2#z6MkrJVnaZkeFzdQyMZu1cgjg7k1pZZ6pvBQ7XJPt4swbTQ2",
      "created": "2026-10-02T10:41:00Z",
      "proofPurpose": "authentication",
      "domain": "did:web:vta.example",
      "challenge": "TWFpbnRhaW5lck5vbmNlVmFsdWU",
      "proofValue": "z6abExampleLinkProofValue"
    },
    "reason": "bootstrap-claim"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK#z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK",
    "created": "2026-10-02T10:41:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z3kgExampleProofValue"
  }
}
```

## Response

The ACL maintainer answers with a document of type `https://trusttasks.org/spec/acl/swap-key/0.4#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json).

* `entry` — the rotated AclEntry: the new `subject`, no `claimBy`, a new `version`, and everything else as it was.
* `previousSubject` — the rotated-out VID, which now has no standing.

Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)), not the `#response` variant.

### The claimed entry

The entry enrolled by [`acl/grant/0.5`](../../grant/0.5/spec.md)'s enrolment example, now under the client's own key. `claimBy` is gone; `expiresAt` — the grant's full life — is unchanged.

```json
{
  "id": "urn:uuid:7c2e8a5d-9f74-4c3b-8d0a-4e5f6a7b8c93",
  "type": "https://trusttasks.org/spec/acl/swap-key/0.4#response",
  "threadId": "urn:uuid:6b1d7f4c-8e63-4b2a-9c9f-3d4e5f6a7b82",
  "issuer": "did:web:vta.example",
  "recipient": "did:key:z6MkrJVnaZkeFzdQyMZu1cgjg7k1pZZ6pvBQ7XJPt4swbTQ2",
  "issuedAt": "2026-10-02T10:41:01Z",
  "payload": {
    "previousSubject": "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK",
    "entry": {
      "subject": "did:key:z6MkrJVnaZkeFzdQyMZu1cgjg7k1pZZ6pvBQ7XJPt4swbTQ2",
      "role": "application",
      "act": { "scope": "contexts", "contexts": ["ctx/payments"] },
      "keys": { "scope": "none" },
      "purposes": { "scope": "listed", "purposes": ["taskExecution"] },
      "capabilities": { "scope": "ceiling" },
      "label": "Payments reconciler",
      "writer": "did:web:root-admin.example",
      "createdAt": "2026-10-02T10:20:01Z",
      "createdBy": "did:web:root-admin.example",
      "updatedAt": "2026-10-02T10:41:01Z",
      "updatedBy": "did:key:z6MkrJVnaZkeFzdQyMZu1cgjg7k1pZZ6pvBQ7XJPt4swbTQ2",
      "version": 43,
      "expiresAt": "2026-12-31T00:00:00Z"
    }
  }
}
```

### Refused: the claim window has passed

```json
{
  "id": "urn:uuid:8d3f9b6e-0a85-4d4c-9e1b-5f6a7b8c9da4",
  "type": "https://trusttasks.org/spec/trust-task-error/0.6",
  "threadId": "urn:uuid:6b1d7f4c-8e63-4b2a-9c9f-3d4e5f6a7b82",
  "issuer": "did:web:vta.example",
  "recipient": "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK",
  "issuedAt": "2026-10-02T11:30:01Z",
  "payload": {
    "code": "acl/swap-key:claimLapsed",
    "message": "The entry's claim deadline passed at 2026-10-02T11:20:00Z; ask your administrator to enrol this client again.",
    "retryable": false
  }
}
```

## Security & Privacy

### Data carried

The request carries the current and the new VID, a `linkProof` by the new one and an optional `reason`; the response carries the rotated entry, whose scopes can reveal organizational structure. A producer **MUST NOT** place in `reason` or `ext` anything it would not be comfortable signing and having retained as evidence.

**Atomicity.** The maintainer commits the swap as a single transaction. A partial state — the entry under the new subject while the old one still authenticates, or the reverse — is either a brief over-privileged window or a brief outage, and a rotation committed to an identifier that cannot be reached is unrecoverable, which is why the client proves reachability first (producer item 4).

**Why `linkProof` is required.** If `currentSubject`'s key was copied before the swap — a bootstrap identifier pasted into a ticket is the common case (VTI-CLT-013) — a party holding the copy could otherwise move the entry to a key of its own. Requiring proof of the new key does not stop a party holding the bootstrap key from racing the client with a key *it* minted; what stops that is the claim window being short and the client noticing that it never obtained standing (VTI-CLT-016). It does stop a captured access token, or a relayed request, from moving the entry anywhere.

**Revoked successors.** A key the maintainer revoked keeps working wherever a copy of it survives. Consumer item 4a refuses a rotation onto it with `subjectRevoked`, and the holder mints a fresh VID; the swap never lifts a record ([`acl/lift-revocation`](../../lift-revocation/0.2/spec.md) does).

**Concurrent swaps.** A swap and a concurrent `acl/revoke` of the same entry, or two concurrent swaps with different `newSubject` values, **MUST** serialize: one wins, and the others fail with `subjectNotFound` or `subjectAlreadyInUse`.

### Correlation

The maintainer, and an intermediary on a transport without confidentiality, can link `currentSubject` to `newSubject` — that link is the purpose of the task. A holder rotating to break correlation with a past VID gains nothing against the maintainer; it does against a party that only ever sees the new VID.

### Retention

The accepted document is durable evidence of the rotation chain, and **SHOULD** be retained at least as long as the entry it rotates. A spent `linkProof` nonce is kept until its freshness window has passed, so that a replay can be refused.

### Consent/purpose

The data is collected to move an access-control entry to a new key and to attribute the rotation. It **SHOULD NOT** be reused for any other purpose.
