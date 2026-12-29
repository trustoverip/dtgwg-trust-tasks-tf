---
slug: keys/derive-and-sign
version: "0.1"
title: Keys — Derive and Sign
summary: A producer asks a custodian to derive a key at a given path and sign with it in one step, without the key being added to the custodian's stored key set.
status: draft
targetFrameworkVersion: "0.5.0"
category: key-management
keywords:
  - keys
  - signing
  - derivation
  - hierarchical-deterministic
  - custody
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
  rationale: As with keys/sign, the custodian is exercising a private key on the producer's say-so and must be able to attribute the request. The derived key is reachable by path rather than by stored identifier, so the custodian's policy has one less handle to check against — making producer authentication more important, not less, and leaving the proof as the load-bearing control. Forgery of the request is the threat, and the resulting signature is a durable artefact relied on by parties beyond this exchange.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: The task signs caller-supplied bytes with the subject's key, so a replayed request produces a second valid signature over material the subject authorised once. A signature cannot be withdrawn afterwards, only refused beforehand.
sideEffects:
  level: none
  rationale: "No key record is created and no stored state changes; the derived key is used and discarded. The signature is a durable artefact."
exposure:
  discloses: none
  actsAsSubject: true
  rationale: The custodian exercises the private half of the key derived at the requested path, producing a signature attributable to that derived identity — an identity the response names, since nothing was stored for the caller to look it up afterwards.
errorCodes:
  - code: keys:invalidArgument
    meaning: A payload member is well-formed against the schema but unusable for this request. See [category conventions](../../_shared/0.1/CONVENTIONS.md#1-family-error-codes).
    retryable: false
related:
  - keys/sign
  - keys/derive-and-sign-document
  - keys/create
---

## Abstract

The **Keys — Derive and Sign** Trust Task combines derivation and signing: the *key custodian* derives a key at the requested path, signs the supplied bytes with it, [framed](#what-the-custodian-signs) under a fixed tag, returns the signature and the derived public key, and adds nothing to its stored key set.

This exists for identities that are **addressed by path rather than by name**. A producer that needs to sign as a particular derived identity — one per context, per tenant, per document — would otherwise have to create and store a key record for each, and then manage the lifecycle of records it only ever uses once. Derivation is deterministic, so the same path yields the same identity every time without anything being stored.

The response carries `publicKey` for a reason that is easy to miss: the producer generally does **not** know which identity it just signed as. Nothing was stored, so there is no record to read it from afterwards.

## Status of this Document

This is a **draft** *Trust Task specification* per [SPEC.md §5.3](/SPEC.md#53-maturity-levels); the schema **MAY** change without notice. Feedback via the [issue tracker](https://github.com/trustoverip/dtgwg-trust-tasks-tf/issues).

**Corrected in place**, as a draft's text may be ([SPEC §5.2](/SPEC.md#52-compatibility-rules)): this version said that the custodian signs the decoded bytes "verbatim" and does not wrap them. It signs the [framed input](#what-the-custodian-signs), as [`keys/sign`](../../sign/0.3/spec.md#what-the-custodian-signs) does. A verifier that checked signatures over the payload alone has to change. No member, type or constraint changes.

## Conformance

[[RFC2119]](https://www.rfc-editor.org/rfc/rfc2119) and [[RFC8174]](https://www.rfc-editor.org/rfc/rfc8174) key-word conventions apply.

A conforming **producer** **MUST**:

1. Emit a *Trust Task document* whose `type` is `https://trusttasks.org/spec/keys/derive-and-sign/0.1`, with itself as `issuer` and the custodian as `recipient`.
2. Populate `keyType`, `derivationPath`, the base64url-encoded `payload` without the frame, and an `algorithm` the derived key can perform.
3. Have every party that verifies the signature, itself included, do so over the [framed input](#what-the-custodian-signs).

A conforming **consumer** (the key custodian) **MUST**:

1. Validate the document per [SPEC.md §7.2](/SPEC.md#72-consumer-requirements).
2. Decide, from its own policy, whether this producer may derive and sign **at this path**, refusing with `permissionDenied` ([SPEC.md §8.3](/SPEC.md#83-standard-error-codes)) otherwise. A path is not a stored record, so there is no per-key ACL to fall back on — the policy has to be expressed over paths.
3. Refuse an `algorithm` the derived key type cannot perform, with `keys:invalidArgument`.
4. Sign the [framed input](#what-the-custodian-signs), with the decoded bytes unchanged after the tag. It **MUST NOT** sign the decoded bytes without the frame.
5. Return the derived `publicKey` alongside the signature, and **not** the derived private key.
6. **Not** create a stored key record as a side effect. A producer expecting a durable key uses [`keys/create`](../../create/0.2/spec.md).

## What the custodian signs

The custodian does not sign the decoded `payload` bytes alone. It signs this *framed input*:

```
UTF-8("vti.vta.opaque-signing.v1") || 0x00 || payload
```

that is, the 25 bytes of the tag, one zero byte, and then the bytes `payload` decodes to, unchanged. For the payload `hello` the framed input is, in hexadecimal, `7674692e7674612e6f70617175652d7369676e696e672e763100` followed by `68656c6c6f`.

- **A verifier checks the signature over the framed input.** Over the payload alone it does not verify.
- The framing is applied once, whatever the payload holds. A payload that itself begins with the tag is framed like any other. The tag contains no zero byte, so the first zero byte always ends it.
- The named `algorithm` then signs the framed input as its message: `ES256`, for instance, over its SHA-256 digest.

The custodian cannot tell what the payload means, so its signature must not be able to pass for a statement in another protocol: a token, a credential proof, a commit signature. That is what the frame prevents. A producer that needs such a signature uses the task whose bytes the custodian builds itself: [`keys/derive-and-sign-document`](../../derive-and-sign-document/0.1/spec.md) for a Data Integrity proof by the derived key.

The input is the one [`keys/sign`](../../sign/0.3/spec.md#what-the-custodian-signs) signs, so one verifier serves both tasks.

## Authorization

The authorization evidence this task presupposes is the consumer's own decision, made per request, that **this producer may derive and sign at this path**, as Conformance item 2 already requires.

Recorded because the shape is unusual and easy to get wrong: a path is not a stored record, so there is no per-key ACL to fall back on, and a policy expressed over key identifiers will not cover this task at all. `exposure.actsAsSubject` is `true` — an over-broad path policy lets a producer act under the subject's authority, not merely read something it should not.

The authorization decision is the *consumer*'s alone. This section describes the evidence the task assumes, not an obligation to authorize any particular party, and per [SPEC §7.2](/SPEC.md#72-consumer-requirements) item 10 verifying the `proof` establishes who asked, never that they may.

## Definitions

* **Producer.** The party requesting the signature; identified by `issuer`.
* **Key custodian.** The party holding the seed and deriving; identified by `recipient`.
* **Derivation path.** The hierarchical-deterministic path selecting the key; deterministic against the custodian's seed.

## Request

A *request* document carries `type: https://trusttasks.org/spec/keys/derive-and-sign/0.1` with a payload that validates against the top-level schema in `payload.schema.json`.

```json
{
  "id": "c6d7e8f9-0112-4237-3445-566778899001",
  "type": "https://trusttasks.org/spec/keys/derive-and-sign/0.1",
  "issuer": "did:web:app.example",
  "recipient": "did:web:custodian.example",
  "issuedAt": "2026-07-31T09:45:00Z",
  "payload": {
    "keyType": "ed25519",
    "derivationPath": "m/26'/9'/0'",
    "payload": "dGVuYW50LWNoYWxsZW5nZQ",
    "algorithm": "EdDSA"
  }
}
```

## Response

A success *response* document carries `type: https://trusttasks.org/spec/keys/derive-and-sign/0.1#response`, with a payload that validates against the `$anchor: "response"` sub-schema in `payload.schema.json`.

```json
{
  "id": "d7e8f901-1223-4348-4556-677889900112",
  "type": "https://trusttasks.org/spec/keys/derive-and-sign/0.1#response",
  "threadId": "c6d7e8f9-0112-4237-3445-566778899001",
  "issuer": "did:web:custodian.example",
  "recipient": "did:web:app.example",
  "issuedAt": "2026-07-31T09:45:01Z",
  "payload": {
    "publicKey": "z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK",
    "signature": "vB2sT9c1h2G5nP8aQ3q2-7wRLBt0FVsn6dR3ZLC8s0Xh0zvR3sVQ1qWvS0m8xJ7bB4kEwT",
    "algorithm": "EdDSA"
  }
}
```

Failures (`permissionDenied`, `keys:invalidArgument`) use `trust-task-error` ([SPEC.md §8](/SPEC.md#8-error-responses)), not the `#response` variant.

## Security & Privacy

Everything the [`keys/sign`](../../sign/0.3/spec.md) Security section says about opaque bytes applies here, with one addition that makes this task sharper.

**Authority is over paths, not over records.** With `keys/sign`, a custodian can consult a stored record and whatever scope it carries. Here there is no record: the producer names a path, and the custodian either derives it or does not. A policy that authorizes a path *prefix* therefore authorizes every identity beneath it — which may be exactly what an operator wants for a tenant subtree, and is a serious over-grant if the prefix is chosen carelessly. Custodians **SHOULD** express these policies over the narrowest prefix that satisfies the use case, and **SHOULD NOT** default to authorizing the seed root.

Because the same path always yields the same key, a producer that can obtain one signature at a path can obtain any number — this is a stable identity, not an ephemeral one, despite nothing being stored.
