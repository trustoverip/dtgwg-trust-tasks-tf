---
slug: auth/challenge
version: "0.2"
title: Auth — Challenge
summary: A party requests a one-time nonce, bound to the subject it names, that it will sign to prove control of its VID; the auth service answers every valid request alike, never refusing or evicting at its per-subject limit nor disclosing whether the subject is enrolled.
status: draft
targetFrameworkVersion: "0.8.0"
category: authentication
keywords:
  - auth
  - authentication
  - challenge
  - nonce
  - did
  - login
  - enumeration
authors:
  - Glenn Gore (https://github.com/stormer78)
parties:
  - role: Subject
    requirement: REQUIRED
    member: issuer
  - role: Auth service
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: OPTIONAL
  rationale: A challenge request is a public nudge — no evidentiary value attaches to it. The auth service answers it alike whoever asked, because nothing of value is granted until the subsequent authenticate document, which IS proof-required.
sideEffects:
  level: none
  rationale: "Issues a short-lived one-time challenge nonce, held in bounded state or derived statelessly; no durable state change."
retryClass: none
subjectPath: /subject
exposure:
  discloses: none
  actsAsSubject: false
  ingests: metadata
  rationale: The request names a subject; the answer is the same in form and timing whether or not the auth service knows it, so it discloses nothing about the subject.
errorCodes: []
related:
  - auth/authenticate
  - auth/refresh
  - auth/passkey/login/start
---

## Abstract

The **Auth — Challenge** Trust Task asks an *auth service* to issue a fresh nonce, bound to a *subject*, that the subject will sign to prove control of its *VID*. The subject embeds the returned `challenge` value into a subsequent [`auth/authenticate/0.5`](../../authenticate/0.5/spec.md) document; the framework `proof` on that document, signed by the subject's VID, IS the authentication.

This task only buys a nonce. No credentials are minted, no sessions are recorded as authenticated, and no claims are made about the producer.

Anyone can ask for a challenge for any subject, so version 0.2 makes the endpoint answer every valid request alike (VTI-SES-005, VTI-SES-007):

- **No refusal for an unknown subject.** The auth service answers a subject it holds no entry for with a challenge indistinguishable from one for an enrolled subject; the refusal comes at authentication, and only to a party that proves control of the subject's key. 0.1's `subjectNotRecognized` was an enumeration oracle and is gone.
- **No refusal, and no eviction, at the per-subject limit.** Beyond the number of challenges it holds state for, the auth service issues each further challenge statelessly — for example as a keyed MAC over the subject, a nonce and an expiry — redeemable like any other. A prober can neither learn that someone is signing in as a subject nor cancel that person's challenge by asking for more.
- **One bound on unauthenticated callers.** What challenge issuance costs is charged to the auth service's bound on unauthenticated peers (VTI-TRN-029), which never depends on the subject named.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.8.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)). It supersedes [`auth/challenge/0.1`](../0.1/spec.md); it does not extend it, because `subject` is now REQUIRED and the refusals 0.1 defined are gone.

## Changes from 0.1

- `subject` is REQUIRED: a challenge is bound to the subject it was issued for (VTI-SES-002). 0.1's subject-agnostic challenge is gone.
- `auth/challenge:subjectNotRecognized` is removed. A subject the auth service holds no entry for receives a challenge like any other, refused only at authentication without disclosure (consumer items 3 and 6; VTI-SES-007).
- `auth/challenge:rateLimited`, defined per source identifier including the subject's DID, is removed. The per-subject limit never refuses nor evicts (consumer item 4; VTI-SES-005); the only refusal is the standard `unavailable` under the bound on unauthenticated peers, which never depends on the subject (consumer item 5; VTI-TRN-029).
- Stateless challenges beyond the per-subject limit, indistinguishable in form and timing from challenges held in state (consumer item 4).
- `challenge` is bounded at 22 – 512 characters, `sessionId` at 1024, `subject` at 8192. Targets framework 0.8.0; `ext` references framework schema 0.4.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **producer** (the subject, or the subject's user agent) **MUST**:

1. Emit a *Trust Task document* whose `type` is `https://trusttasks.org/spec/auth/challenge/0.2`, with itself as `issuer` and the auth service as `recipient`.
2. Populate `payload.subject` with the VID it intends to authenticate as.
3. **MAY** include a `payload.purpose` hint (e.g. `"login"`, `"step-up"`, `"sign-out"`) so the consumer can scope the nonce to the producer's declared intent.

A client that repeatedly obtains challenges but never obtains standing **SHOULD** report that to its operator: a client knows it was enrolled, and the auth service will not say whether it was (VTI-CLT-016).

A conforming **consumer** (the auth service) **MUST**:

1. Validate the document per [SPEC §7.2](/SPEC.md#72-consumer-requirements). The proof MAY be absent; if present it is verified per [SPEC §4.7](/SPEC.md#47-proof), but its absence is not an error, and its presence changes nothing about the answer.
2. Generate each `challenge` from a cryptographically secure random source with at least 128 bits of entropy (VTI-SES-001), bind it to `payload.subject` (VTI-SES-002), and give it an `expiresAt` it enforces (VTI-SES-003). The same `(sessionId, challenge)` pair **MUST NOT** be issued twice.
3. Answer **every** syntactically valid request with a `#response`, whether or not it holds an access control entry for `payload.subject`. For a subject it holds no effective entry for, it **MUST NOT** persist state for the challenge — it derives it statelessly, or holds it only within its bound on unauthenticated peers — and its answer **MUST NOT** differ in form or timing from one for an enrolled subject (VTI-SES-007).
4. Limit the number of outstanding challenges per subject that it holds state for. Reaching that limit **MUST NOT** cause a refusal, and **MUST NOT** evict or invalidate a challenge already issued. Beyond it, issue each challenge **statelessly** — for example as a keyed MAC over the subject, a nonce and an expiry, carried in `challenge` and `sessionId` — redeemable as any other challenge, and indistinguishable from one within the limit in form and timing (VTI-SES-005).
5. Charge every challenge it issues to its bound on **unauthenticated peers** (VTI-TRN-029). Where that bound is exhausted, it **MAY** refuse with the standard code `unavailable`, `retryable: true` and a `retryAfter`; the refusal **MUST NOT** depend on the subject named, nor on whether the subject is enrolled or has challenges outstanding. It **MUST NOT** refuse a request for any other reason than its syntax, or this bound.
6. At authentication ([`auth/authenticate/0.5`](../../authenticate/0.5/spec.md)), accept a challenge — stateful or stateless — at most once (VTI-SES-004): it records a stateless challenge only once a response that verifies redeems it, and keeps that record until the challenge's expiry. It refuses a response signed by any subject other than the one the challenge is bound to (VTI-SES-010), compares the presented challenge in constant time (VTI-SES-011), and refuses for want of an effective entry no earlier than authentication, in a way not distinguishable without demonstrating control of the subject's private key (VTI-SES-007).

The retry class ([SPEC §7.3](/SPEC.md#73-specification-requirements) item 25) is `none`: a repeat is answered with another challenge, which lapses at its `expiresAt` and confers nothing until its subject signs it, and it invalidates no challenge already issued (item 4).

A consumer **MUST NOT** disclose through any interface, to a caller that has not authenticated as the subject, whether an entry exists for it (VTI-SES-007).

## Definitions

* **Subject.** The party whose VID will be authenticated; `payload.subject`, and the `issuer` of the subsequent `auth/authenticate` document.
* **Auth service.** The party that issues challenges and verifies authenticate documents; `recipient`.
* **VID.** *Verifiable Identifier* — a DID, did:webvh URL, or any other producer-identifying scheme the consumer's trust framework accepts.
* **Challenge.** The base64url-encoded value the subject embeds in its authenticate document.
* **Stateless challenge.** A challenge the auth service can verify at redemption without having stored it at issuance — for example a keyed MAC over the subject, a nonce and an expiry, under a key only the auth service holds.
* **Session identifier.** The opaque correlation handle returned alongside the challenge; echoed unchanged into the authenticate document.

## Request

The producer sends the auth service a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### A subject requests a challenge to log in

```json
{
  "id": "urn:uuid:9c1f4a2d-5e3b-4b2f-9bb9-7c1d2e3f4a5c",
  "type": "https://trusttasks.org/spec/auth/challenge/0.2",
  "issuer": "did:web:alice.example",
  "recipient": "did:web:auth.example",
  "issuedAt": "2026-05-23T10:00:00Z",
  "payload": {
    "subject": "did:web:alice.example",
    "purpose": "login"
  }
}
```

## Response

A success *response* document carries `type: https://trusttasks.org/spec/auth/challenge/0.2#response`, with a payload that validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json).

The response payload is `{ challenge, sessionId, expiresAt }`. The subject **MUST** treat all three as opaque and echo `challenge` and `sessionId` verbatim into the authenticate document. Whether the challenge is held in state or derived statelessly, and whether the subject is enrolled, is not visible in it.

Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)): `malformedRequest` for a request that is not syntactically valid, and `unavailable` where the bound on unauthenticated peers is exhausted.

### Successful challenge

The same answer an unenrolled subject, or a subject at its per-subject limit, would receive.

```json
{
  "id": "urn:uuid:f1a2b3c4-d5e6-4890-9234-567890abcdee",
  "type": "https://trusttasks.org/spec/auth/challenge/0.2#response",
  "threadId": "urn:uuid:9c1f4a2d-5e3b-4b2f-9bb9-7c1d2e3f4a5c",
  "issuer": "did:web:auth.example",
  "recipient": "did:web:alice.example",
  "issuedAt": "2026-05-23T10:00:00Z",
  "payload": {
    "challenge": "ZGN3RvOXh0c3JydWxsbmJzcmVxdHJjQVZjbA",
    "sessionId": "ec5d3c89-3f49-49b2-9d7d-2a8c0a8a7b9b",
    "expiresAt": "2026-05-23T10:02:00Z"
  }
}
```

### Refused: the bound on unauthenticated callers is exhausted

```json
{
  "id": "urn:uuid:b1c2d3e4-f5a6-4890-9234-567890fedcbb",
  "type": "https://trusttasks.org/spec/trust-task-error/0.6",
  "threadId": "urn:uuid:9c1f4a2d-5e3b-4b2f-9bb9-7c1d2e3f4a5c",
  "issuer": "did:web:auth.example",
  "recipient": "did:web:alice.example",
  "issuedAt": "2026-05-23T10:00:00Z",
  "payload": {
    "code": "unavailable",
    "message": "challenge issuance is temporarily unavailable",
    "retryable": true,
    "retryAfter": "2026-05-23T10:00:30Z"
  }
}
```

## Security & Privacy

### Data carried

The request carries the subject's VID and an optional `purpose`; the response carries a nonce, an opaque session identifier and an expiry. The challenge document carries no evidentiary value — it proves nothing about the producer or the auth service. The cryptographic gate is the proof on the subsequent authenticate document.

**No enumeration.** An endpoint that answers differently for a known and an unknown subject tells an attacker who can guess identifiers which ones the auth service holds authority for — the first step in targeting the people behind them. Consumer items 3 and 6 make the answer uniform until the caller proves control of the subject's key.

**No refusal or eviction at the per-subject limit.** A service that refused at its per-subject limit would tell a prober which subjects others are signing in as, and one that evicted the oldest challenge would let the prober cancel a legitimate client's challenge before it is answered. A stateless challenge costs no state until a response signed by the subject's key redeems it, which leaves the prober nothing to fill (consumer item 4).

**Replay.** A challenge is single-use. A stateless challenge is recorded as spent when it is redeemed, until its expiry, so a second authenticate against it fails like a second authenticate against a stateful one.

**Entropy.** The 128-bit minimum is a floor, not a target. Consumers **SHOULD** use 192 – 256 bits. A stateless challenge's MAC key **MUST** be held only by the auth service and **SHOULD** be rotated; rotating it invalidates the stateless challenges outstanding, which their subjects recover from by asking again.

**Free text.** `purpose` is authored by the producer and is untrusted: a consumer **MAY** scope the issued nonce with it and **MAY** record it, but **MUST NOT** read it as an assertion about what the producer is doing, and any surface that renders it **MUST** attribute it to the requesting producer. It is never shown to the subject and is not covered by the proof on the subsequent authenticate document.

The optional `ext` extension ([SPEC §4.5.1](/SPEC.md#451-the-ext-extension-member)) is part of the producer's signed surface when a proof is included; producers **MUST NOT** place data in `ext` they would not be comfortable signing.

### Correlation

The auth service learns that someone asked to authenticate as the subject, from the request's transport source; it learns nothing more until authentication. A subject's challenges are unlinkable to each other by their values. An intermediary without transport confidentiality learns the subject's VID.

### Retention

Challenges held in state are kept until redeemed or expired; stateless challenges are recorded only when redeemed, until their expiry. A consumer that logs `purpose` or the subject retains them for as long as it retains the surrounding audit line, and **SHOULD NOT** log requests for subjects it holds no entry for beyond what its bound on unauthenticated peers needs.

### Consent/purpose

The data is collected to issue and later verify a one-time authentication challenge. It **SHOULD NOT** be reused for other purposes.
