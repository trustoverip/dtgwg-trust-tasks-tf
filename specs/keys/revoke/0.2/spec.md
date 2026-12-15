---
slug: keys/revoke
version: "0.2"
title: Keys — Revoke
summary: A producer retires a key from further use; the record is kept so signatures it already made remain attributable.
status: draft
targetFrameworkVersion: "0.6.0"
category: key-management
keywords:
  - keys
  - revoke
  - retire
  - lifecycle
authors:
  - Glenn Gore (https://github.com/stormer78)
parties:
  - role: Producer
    requirement: REQUIRED
    member: issuer
  - role: Key custodian
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: REQUIRED
  rationale: Revocation withdraws signing capacity and is irreversible. An unattributable revocation is a denial-of-service against whoever depended on the key, with no record of who caused it.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: Revocation destroys the key's usability irreversibly. Replayed after a replacement has been created under the same alias it revokes the replacement, and only a window in which the document is too old to execute prevents that.
sideEffects:
  level: destructive
  rationale: "Irreversible: a revoked key MUST NOT be reactivated. The record survives, but the key's usefulness does not."
subjectPath: /keyId
exposure:
  discloses: none
  actsAsSubject: false
errorCodes:
  - code: keys:notFound
    meaning: No key record on this custodian carries the named `keyId`. See [category conventions](../../_shared/0.2/CONVENTIONS.md#1-family-error-codes).
    retryable: false
  - code: keys:invalidArgument
    meaning: The request is well-formed against the schema but names its key in two incompatible ways — a DID URL `keyId` together with `keyOwner`. See [category conventions](../../_shared/0.2/CONVENTIONS.md#1-family-error-codes).
    retryable: false
  - code: keys/revoke:boundToIdentifier
    meaning: The key is published in a key role of a DID the custodian maintains. Revoking the custodian record alone would leave the DID publishing a key nobody will announce as withdrawn; the key is revoked for compromise, or retired, through that DID's key-role tasks instead (`vta/dids/keys/revoke`, `vta/dids/keys/retire`).
    retryable: false
related:
  - vta/dids/keys/revoke
  - vta/dids/keys/retire
  - keys/show
  - keys/list
  - keys/sign
  - keys/create
---

## Abstract

The **Keys — Revoke** Trust Task retires a key: the *key custodian* refuses further signing requests naming it, and the record survives with `status: "revoked"`.

**Revocation is not deletion, and the distinction is load-bearing.** Signatures the key made before revocation remain verifiable artefacts in the world, and a relying party that encounters one needs to be able to ask the custodian what that key was and when it was retired. A custodian that deleted the record would leave those signatures unattributable — the audit trail would say nothing rather than saying "retired at 09:40".

## Status of this Document

This is a **draft** *Trust Task specification* per [SPEC.md §5.3](/SPEC.md#53-maturity-levels); the schema **MAY** change without notice. Feedback via the [issue tracker](https://github.com/trustoverip/dtgwg-trust-tasks-tf/issues).

## Changes from 0.1

Free-standing key names are scoped to their owner ([category conventions §6](../../_shared/0.2/CONVENTIONS.md#6-key-identifier-scope)), and the custodian no longer tells a producer which keys it may not reach exist:

- Request **`keyOwner`** (optional DID) is added. Without it, a `keyId` that is not a DID URL resolves in the producer's own namespace and nowhere else; with it, in the named owner's. It grants nothing: the custodian decides whether the producer may act on the key it finds exactly as before. A DID URL `keyId` names its key on its own, and a request carrying both is refused with `keys:invalidArgument`.
- A key that exists but that this producer may not act on is answered **exactly** as a key that does not exist ([§6.4](../../_shared/0.2/CONVENTIONS.md#64-answering-a-name-the-producer-may-not-reach)). `permissionDenied` remains only for a producer that may not use this task at all, decided before any key is looked up.
- The shared `KeyRecord` is pinned at `_shared/0.2`, which adds `owner`.

Breaking on the wire — the meaning of a bare `keyId` changes — released as a `MINOR` increment under [§5.2](/SPEC.md#52-compatibility-rules)'s `draft` allowance. `0.1` remains published. This version does not declare `extends`: a consumer of `0.1` that ignored `keyOwner` would resolve the name in the wrong namespace, so `keyOwner` must never be silently dropped.

## Conformance

[[RFC2119]](https://www.rfc-editor.org/rfc/rfc2119) and [[RFC8174]](https://www.rfc-editor.org/rfc/rfc8174) key-word conventions apply.

A conforming **producer** **MUST** emit a *Trust Task document* whose `type` is `https://trusttasks.org/spec/keys/revoke/0.2`, with itself as `issuer`, the custodian as `recipient`, and `payload.keyId` naming the key.

A conforming **consumer** (the key custodian) **MUST**:

1. Validate the document per [SPEC.md §7.2](/SPEC.md#72-consumer-requirements).
2. Refuse with `permissionDenied` ([SPEC.md §8.3](/SPEC.md#83-standard-error-codes)) only a producer that may not revoke keys at all, a decision made before any key is looked up.
3. Resolve `keyId` in the namespace [category conventions §6.3](../../_shared/0.2/CONVENTIONS.md#63-naming-a-key-in-a-request) names: the producer's own, or `keyOwner`'s where it is present. Refuse with `keys:notFound`, indistinguishably, a `keyId` the named namespace does not hold and one it holds that this producer may not act on: the same code, the same message, and no difference in timing a custodian can avoid ([category conventions §6.4](../../_shared/0.2/CONVENTIONS.md#64-answering-a-name-the-producer-may-not-reach)).
3a. Refuse with `keys/revoke:boundToIdentifier` where the key is published in a key role of a DID the custodian maintains ([DID key-role conventions §5.5](../../../vta/dids/_shared/0.2/CONVENTIONS.md#55-exportability-and-backups)). A key a DID document still publishes is withdrawn in the document and in custody together, or not at all: revoking only the record leaves every verifier trusting a key the custodian can no longer use and will never announce as withdrawn. *(Added after first publication; a custodian that maintains no DIDs is unaffected.)*
3b. Refuse with `keys:invalidArgument` ([category conventions §1](../../_shared/0.2/CONVENTIONS.md#1-family-error-codes)) a request that carries a DID URL `keyId` together with `keyOwner` ([§6.3](../../_shared/0.2/CONVENTIONS.md#63-naming-a-key-in-a-request) item 3): a DID URL names its key on its own, so the request names no namespace for item 3 to resolve in. This is decided from the request alone, before any key is looked up, so the code says nothing about whether any key exists. Such a request never reaches item 3a: `keys/revoke:boundToIdentifier` remains the answer about a key item 3 resolved within the producer's reach, `keys:invalidArgument` is never an answer about a key, and a key the producer may not reach is still answered `keys:notFound`. `permissionDenied` remains item 2's alone. *(Added after first publication. [Category conventions §6.3](../../_shared/0.2/CONVENTIONS.md#63-naming-a-key-in-a-request) item 3 and this version's Changes from 0.1 already required this code, and [§1](../../_shared/0.2/CONVENTIONS.md#1-family-error-codes) requires a task that can reach it to declare it, which this version did not. No new refusal is introduced.)*
4. Set the record's status to `revoked`, **retain the record**, and refuse every subsequent [`keys/sign`](../../sign/0.2/spec.md) naming it.
5. **Never** return a revoked key to `active`. Reactivation would make the audit trail unfalsifiable in the wrong direction: a signature made during the revoked window would afterwards look as though it were made by a valid key.
6. Return the realized `status` and the `updatedAt` boundary under the `#response` variant.

Revoking an already-revoked key **SHOULD** succeed idempotently rather than erroring — the caller's intent is satisfied, and failing invites a retry loop against a key that is already retired.

## Authorization

*Stated in anticipation of [SPEC §7.3](/SPEC.md#73-specification-requirements) item 15, which binds specifications targeting framework 0.4; this one targets 0.1, where the declaration is not yet required.*

The authorization evidence this task presupposes is the producer's **authority over the named key**, which Conformance item 2 already requires the custodian to establish before acting.

This task is `destructive`: revocation cannot be undone by this exchange, and a key revoked in error is recovered only by whatever process the custodian provides outside it. The authority check is the only thing standing between a validly-signed request and that outcome.

The authorization decision is the *consumer*'s alone. This section describes the evidence the task assumes, not an obligation to authorize any particular party, and per [SPEC §7.2](/SPEC.md#72-consumer-requirements) item 10 verifying the `proof` establishes who asked, never that they may.

## Definitions

* **Producer.** The party revoking; identified by `issuer`.
* **Key custodian.** The party holding the key; identified by `recipient`.

## Request

A *request* document carries `type: https://trusttasks.org/spec/keys/revoke/0.2` with a payload that validates against the top-level schema in `payload.schema.json`.

```json
{
  "id": "a4b5c6d7-e8f9-4015-1223-344556677889",
  "type": "https://trusttasks.org/spec/keys/revoke/0.2",
  "issuer": "did:web:operator.example",
  "recipient": "did:web:custodian.example",
  "issuedAt": "2026-07-31T09:40:00Z",
  "payload": {
    "keyId": "app-signing-key-2026",
    "reason": "superseded by the 2027 signer"
  }
}
```

## Response

A success *response* document carries `type: https://trusttasks.org/spec/keys/revoke/0.2#response`, with a payload that validates against the `$anchor: "response"` sub-schema in `payload.schema.json`.

```json
{
  "id": "b5c6d7e8-f901-4126-2334-455667788990",
  "type": "https://trusttasks.org/spec/keys/revoke/0.2#response",
  "threadId": "a4b5c6d7-e8f9-4015-1223-344556677889",
  "issuer": "did:web:custodian.example",
  "recipient": "did:web:operator.example",
  "issuedAt": "2026-07-31T09:40:01Z",
  "payload": {
    "keyId": "app-signing-key-2026",
    "status": "revoked",
    "updatedAt": "2026-07-31T09:40:01Z"
  }
}
```

Failures (`permissionDenied`, `keys:notFound`, `keys/revoke:boundToIdentifier`, `keys:invalidArgument`) use `trust-task-error` ([SPEC.md §8](/SPEC.md#8-error-responses)), not the `#response` variant.

## Security & Privacy

Revocation is the fastest lever a custodian has when a key is suspected compromised, and it is one-way by design. Producers **SHOULD** treat it as such: there is no unrevoke, and the correct recovery from an unnecessary revocation is a new key, not a restored one.

`updatedAt` is the member relying parties reason with. It marks the boundary between signatures made while the key was in good standing and requests the custodian refused afterwards — which is what lets a verifier judge a historic artefact rather than dismissing everything the key ever signed.

Revocation does **not** invalidate past signatures, and consumers **MUST NOT** treat it as though it does unless their own policy says so. Conflating "retired" with "was never trustworthy" retroactively repudiates work that was legitimate when it happened.

### Data carried

The request carries a key identifier, optionally `keyOwner` (the DID that owns the key's namespace) and an optional free-text `reason`. `reason` is operator-authored and may name people or incidents, so a custodian treats it as it treats any audit text. The response carries the realized `status` and `updatedAt`, and never any key material.

### Correlation

`keyOwner` names a DID. A producer that revokes another owner's key tells the custodian it knows that owner and that key, which the custodian already knows. Nothing in the response confirms to a producer that a key outside its reach exists: such a key is answered with `keys:notFound`, exactly as an absent one ([category conventions §6.4](../../_shared/0.2/CONVENTIONS.md#64-answering-a-name-the-producer-may-not-reach)).

### Retention

The revoked record is kept, with `status: revoked` and its `updatedAt`, for as long as signatures the key made may still be relied on, which is the reason revocation does not delete. A custodian **SHOULD** keep the revocation, its producer and its `reason` in its audit trail for at least as long.

### Consent/purpose

Revocation acts on the key owner's namespace. Where the producer is not the owner, the custodian's policy decides whether it may revoke the key, exactly as for any other act on another owner's key. Revoking a key withdraws its owner's ability to sign with it, so a custodian **SHOULD** make a revocation by someone other than the owner visible to the owner.
