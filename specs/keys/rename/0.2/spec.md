---
slug: keys/rename
version: "0.2"
title: Keys — Rename
summary: A producer changes the identifier a custodian addresses a key by, leaving the key material untouched.
status: draft
targetFrameworkVersion: "0.6.0"
category: key-management
keywords:
  - keys
  - rename
  - identifier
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
  rationale: The identifier is what signing requests name, so changing it changes which requests reach this key. That is an authorization-relevant edit and must be attributable.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: Names are how other tasks select a key, so a stale rename repoints a name at a key the operator has already moved it off, and every subsequent signing request follows the name.
sideEffects:
  level: mutating
  rationale: "Changes the stored identifier. The key material and its public half are unchanged."
subjectPath: /keyId
exposure:
  discloses: none
  actsAsSubject: false
errorCodes:
  - code: keys:notFound
    meaning: No key record on this custodian carries the named `keyId`. See [category conventions](../../_shared/0.2/CONVENTIONS.md#1-family-error-codes).
    retryable: false
  - code: keys:alreadyExists
    meaning: A key record already carries the target identifier; the custodian refuses rather than overwrite it. See [category conventions](../../_shared/0.2/CONVENTIONS.md#1-family-error-codes).
    retryable: false
  - code: keys:invalidArgument
    meaning: The request is well-formed against the schema but cannot be carried out as a rename — `keyId` names a key bound to a DID document the custodian maintains, `newKeyId` is a DID URL, or a DID URL `keyId` comes with `keyOwner`. See [category conventions](../../_shared/0.2/CONVENTIONS.md#1-family-error-codes).
    retryable: false
related:
  - keys/show
  - keys/list
  - keys/revoke
---

## Abstract

The **Keys — Rename** Trust Task changes the identifier a *key custodian* addresses a key by. Nothing cryptographic changes: the same private key, the same public half, the same signatures verify afterwards.

What does change is **which requests reach it**. `keyId` is what [`keys/sign`](../../sign/0.2/spec.md) names, so a rename silently redirects every producer still using the old identifier — they will get "no such key", not the key they meant.

## Status of this Document

This is a **draft** *Trust Task specification* per [SPEC.md §5.3](/SPEC.md#53-maturity-levels); the schema **MAY** change without notice. Feedback via the [issue tracker](https://github.com/trustoverip/dtgwg-trust-tasks-tf/issues).

## Changes from 0.1

Free-standing key names are scoped to their owner ([category conventions §6](../../_shared/0.2/CONVENTIONS.md#6-key-identifier-scope)), and the custodian no longer tells a producer which keys it may not reach exist:

- Request **`keyOwner`** (optional DID) is added. Without it, a `keyId` that is not a DID URL resolves in the producer's own namespace and nowhere else; with it, in the named owner's. It grants nothing: the custodian decides whether the producer may act on the key it finds exactly as before. A DID URL `keyId` names its key on its own, and a request carrying both is refused with `keys:invalidArgument`.
- A key that exists but that this producer may not act on is answered **exactly** as a key that does not exist ([§6.4](../../_shared/0.2/CONVENTIONS.md#64-answering-a-name-the-producer-may-not-reach)). `permissionDenied` remains only for a producer that may not use this task at all, decided before any key is looked up.
- The shared `KeyRecord` is pinned at `_shared/0.2`, which adds `owner`.
- The new name a rename assigns is checked, and kept, in the key's own namespace; a producer allowed to rename a key may therefore learn whether a name is taken in that namespace, and in no other.

Breaking on the wire — the meaning of a bare `keyId` changes — released as a `MINOR` increment under [§5.2](/SPEC.md#52-compatibility-rules)'s `draft` allowance. `0.1` remains published. This version does not declare `extends`: a consumer of `0.1` that ignored `keyOwner` would resolve the name in the wrong namespace, so `keyOwner` must never be silently dropped.

## Conformance

[[RFC2119]](https://www.rfc-editor.org/rfc/rfc2119) and [[RFC8174]](https://www.rfc-editor.org/rfc/rfc8174) key-word conventions apply.

A conforming **producer** **MUST** emit a *Trust Task document* whose `type` is `https://trusttasks.org/spec/keys/rename/0.2`, with itself as `issuer`, the custodian as `recipient`, and both `keyId` and `newKeyId` populated.

A conforming **consumer** (the key custodian) **MUST**:

1. Validate the document per [SPEC.md §7.2](/SPEC.md#72-consumer-requirements).
2. Refuse with `permissionDenied` ([SPEC.md §8.3](/SPEC.md#83-standard-error-codes)) only a producer that may not rename keys at all, a decision made before any key is looked up.
3. Resolve `keyId` in the namespace [category conventions §6.3](../../_shared/0.2/CONVENTIONS.md#63-naming-a-key-in-a-request) names: the producer's own, or `keyOwner`'s where it is present. Refuse with `keys:notFound`, indistinguishably, a `keyId` the named namespace does not hold and one it holds that this producer may not act on: the same code, the same message, and no difference in timing a custodian can avoid ([category conventions §6.4](../../_shared/0.2/CONVENTIONS.md#64-answering-a-name-the-producer-may-not-reach)).
3a. Refuse with `keys:invalidArgument` ([category conventions §1](../../_shared/0.2/CONVENTIONS.md#1-family-error-codes)) a request that:
    - names, by item 3, a key bound to a DID document the custodian maintains: a verification method of that document, which is named by its DID URL ([category conventions §6.1](../../_shared/0.2/CONVENTIONS.md#61-two-kinds-of-key-name)), or one of the DID's update keys, which the custodian names by a DID URL although no verification relationship lists it. The DID URL is how the custodian and every verifier find the DID's key, and the only thing in the record that says the key belongs to the DID; renamed, the DID loses its own key. Such a key is replaced by rotating the DID's keys, never relabelled (VTI-KEY-021: a key authorized for one purpose is not used for another). A `did:key` document is derived from its key and maintained by no one, so this does not reach its key;
    - carries a `newKeyId` that is a DID URL. A rename never gives a key a DID-URL identifier: a free-standing key may not have one ([§6.1](../../_shared/0.2/CONVENTIONS.md#61-two-kinds-of-key-name)), and a key bound to a DID document is never renamed;
    - carries a DID URL `keyId` together with `keyOwner` ([§6.3](../../_shared/0.2/CONVENTIONS.md#63-naming-a-key-in-a-request) item 3).

    The first case is decided only for a key item 3 resolved within the producer's reach; any other is answered `keys:notFound`, so this code never tells a producer that a key it cannot reach exists. `permissionDenied` remains item 2's alone. *(Added after first publication. §6.1 and §6.3 item 3 already required this code, and [§1](../../_shared/0.2/CONVENTIONS.md#1-family-error-codes) requires a task that can reach it to declare it, which this version did not; the refusal of a DID-bound `keyId` is new. A custodian that maintains no DIDs is unaffected by it.)*
4. Refuse with `keys:alreadyExists` where a record already carries `newKeyId`. A rename **MUST NOT** overwrite another key's record — doing so would silently repoint every signing request naming that identifier at different material.
5. Leave the key material, `publicKey`, `createdAt` and `origin` unchanged, and return the new identifier with the time of the change.

## Authorization

*Stated in anticipation of [SPEC §7.3](/SPEC.md#73-specification-requirements) item 15, which binds specifications targeting framework 0.4; this one targets 0.1, where the declaration is not yet required.*

The authorization evidence this task presupposes is the producer's **authority over the named key**, established by the custodian exactly as for any other operation on that key. Renaming changes no key material and produces no signature, but the label is how every other task addresses the key, so a caller that may not use a key may not relabel it either.

The authorization decision is the *consumer*'s alone. This section describes the evidence the task assumes, not an obligation to authorize any particular party, and per [SPEC §7.2](/SPEC.md#72-consumer-requirements) item 10 verifying the `proof` establishes who asked, never that they may.

## Definitions

* **Producer.** The party renaming; identified by `issuer`.
* **Key custodian.** The party holding the key; identified by `recipient`.

## Request

A *request* document carries `type: https://trusttasks.org/spec/keys/rename/0.2` with a payload that validates against the top-level schema in `payload.schema.json`.

```json
{
  "id": "8293a4b5-c6d7-4e83-f901-122334455667",
  "type": "https://trusttasks.org/spec/keys/rename/0.2",
  "issuer": "did:web:operator.example",
  "recipient": "did:web:custodian.example",
  "issuedAt": "2026-07-31T09:35:00Z",
  "payload": {
    "keyId": "app-signing-key",
    "newKeyId": "app-signing-key-2026"
  }
}
```

## Response

A success *response* document carries `type: https://trusttasks.org/spec/keys/rename/0.2#response`, with a payload that validates against the `$anchor: "response"` sub-schema in `payload.schema.json`.

```json
{
  "id": "93a4b5c6-d7e8-4f94-0112-233445566778",
  "type": "https://trusttasks.org/spec/keys/rename/0.2#response",
  "threadId": "8293a4b5-c6d7-4e83-f901-122334455667",
  "issuer": "did:web:custodian.example",
  "recipient": "did:web:operator.example",
  "issuedAt": "2026-07-31T09:35:01Z",
  "payload": {
    "keyId": "app-signing-key-2026",
    "updatedAt": "2026-07-31T09:35:01Z"
  }
}
```

Failures (`permissionDenied`, `keys:notFound`, `keys:alreadyExists`, `keys:invalidArgument`) use `trust-task-error` ([SPEC.md §8](/SPEC.md#8-error-responses)), not the `#response` variant.

## Security & Privacy

A rename is cryptographically inert and operationally sharp. Every producer configured with the old identifier breaks at its next signing request, and breaks by *failing*, which is the safe direction — but a custodian that resolved the old name to the renamed key "helpfully" would turn a rename into an alias, and an alias into an ambiguity about which key a request meant.

Refusing a colliding `newKeyId` matters for the same reason in reverse: allowing the collision would repoint requests at material the producer never named.

A key bound to a DID document is never renamed (item 3a). Its DID URL is what the DID publishes and what every verifier and every one of the custodian's own DID operations looks the key up by; a bare name would leave the DID without its key and leave a key that still acts for the DID looking free-standing to anything that reads its identifier.

### Data carried

The request carries two key identifiers, `keyId` and `newKeyId`, and optionally `keyOwner`, the DID that owns the namespace the key lives in. Identifiers are operator-chosen free text, so they may carry whatever an operator put in them: a service name, a person's name, a project. The response carries the same record metadata as [`keys/show`](../../show/0.2/spec.md) and never any key material.

### Correlation

`keyOwner` names a DID. A producer that renames another owner's key tells the custodian that it knows that owner and that key. The custodian already knows both, so nothing new reaches it. The renamed key keeps its `owner`, and the new name is checked only in that owner's namespace. So the most a producer learns from `keys:alreadyExists` is whether a name is taken in a namespace whose key it is already allowed to rename ([category conventions §6.4](../../_shared/0.2/CONVENTIONS.md#64-answering-a-name-the-producer-may-not-reach)).

### Retention

The custodian keeps the renamed record for the key's whole lifetime, as `keys/create` records it. The old identifier is not kept as an alias, which is the point of the rename. A custodian **SHOULD** record the rename in its audit trail (producer, owner, old and new identifiers), because that record is the only way to explain afterwards why a producer configured with the old name started failing.

### Consent/purpose

A rename acts on the key's owner's namespace. Where the producer is not the owner, the custodian's policy, not `keyOwner`, decides whether the producer may rename the key, exactly as it decides any other act on another owner's key. This specification sets no purpose limitation beyond that.
