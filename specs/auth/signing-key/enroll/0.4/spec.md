---
slug: auth/signing-key/enroll
version: "0.4"
extends: "0.3"
title: "Auth — Signing Key Enroll"
summary: A freshly generated key is enrolled as a delegation of an identity, so documents it signs are authorized by that identity's standing. The identity may authorize it with its own signature, and one enrolment may replace one of its active keys.
status: draft
targetFrameworkVersion: "0.7.0"
category: authentication
keywords:
  - signing-key
  - delegation
  - console
  - did-key
  - step-up
parties:
  - role: key being enrolled
    requirement: REQUIRED
    member: issuer
    identifierScope: pairwise
  - role: consumer holding the identity's standing
    requirement: REQUIRED
    member: recipient
    identifierScope: public
proofRequirement:
  request: REQUIRED
  response: RECOMMENDED
  rationale: >-
    The request's proof is the proof of possession: it is made by the key being enrolled, and a delegation written for a key nobody demonstrated holding would let an enrolling party point the identity's authority at a key someone else controls. The response is the holder's record of what was enrolled and on what terms; a proof lets it be relied on after the transport session is gone.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: >-
    Consequential, so SPEC §7.3 item 17 sets REQUIRED as the floor. It is also the substantive need: an enrolment replayed after the key was revoked is refused by the tombstone, but one replayed before it was ever used would re-open a delegation its holder had abandoned, and §7.2 item 11 can only absorb a duplicate inside a bounded window.
sideEffects:
  level: mutating
  rationale: >-
    Writes one delegation record naming a key and the identity it acts for. It confers no role, scope or capability — the identity's own standing, read at execution time, remains the only authority a signed document can reach — and it is reversed by auth/signing-key/revoke. Not destructive: nothing is removed and no authority moves away from anyone.
exposure:
  discloses: metadata
  ingests: metadata
  actsAsSubject: false
  rationale: >-
    The request carries a public key, an identity DID and an optional label; the response echoes the stored delegation. Nothing secret moves in either direction — the private half of the key never leaves the holder, and the authority evidence the consumer asks for is a separate exchange. The label is free text the holder chose, and is the one member that can carry personal detail (a device owner's name).
retention:
  class: durable
  rationale: >-
    The delegation is the record every later document signed by the key is authorized against, so it lives until revoked or expired, and is kept as a tombstone after revocation so a burned key can never be enrolled again and a holder can see why a device stopped working.
errorCodes:
  - code: auth/signing-key/enroll:keyNotIssuer
    meaning: "`signingKeyDid` is not the document's `issuer`, or the proof was not made by it. The enrolment must be signed by the key being enrolled — that signature is the proof of possession."
    retryable: false
  - code: auth/signing-key/enroll:selfDelegation
    meaning: "`signingKeyDid` equals `identityDid`. A delegation names a separate key; an identity already signs as itself."
    retryable: false
  - code: auth/signing-key/enroll:keyHoldsStanding
    meaning: "The key already holds standing of its own at the consumer (for example an access-control entry). It is an identity rather than a key, and a delegation to it would take effect only once that standing was removed — turning a de-escalation into a hand-over."
    retryable: false
  - code: auth/signing-key/enroll:alreadyEnrolled
    meaning: "The key is already enrolled — for this identity or another. Re-pointing a key at a different identity is a hand-over, not an edit; revoke it and generate a new key."
    retryable: false
  - code: auth/signing-key/enroll:keyRevoked
    meaning: "The key was enrolled and revoked. A revoked key is burned and cannot be enrolled again; generate a new one."
    retryable: false
  - code: auth/signing-key/enroll:expiryInPast
    meaning: "`expiresAt` is not in the future, so the delegation would authorize nothing."
    retryable: false
  - code: auth/signing-key/enroll:tooManyKeys
    meaning: "The identity already holds as many active delegations as the consumer allows, and the enrolment names no `replaces`. Enrol again naming one of them in `replaces`, or revoke one (auth/signing-key/revoke) first. `details.maxActiveKeys` MAY state the cap. `details.activeKeys` lists the identity's active delegations so the holder can choose one to replace; a consumer MUST NOT include it unless it has accepted this enrolment's authority evidence (Conformance item 8)."
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      maxProperties: 2
      properties:
        maxActiveKeys:
          type: integer
          minimum: 1
        activeKeys:
          type: array
          maxItems: 16
          items:
            type: object
            additionalProperties: false
            required:
              - signingKeyDid
              - createdAt
              - expiresAt
            properties:
              signingKeyDid:
                type: string
                pattern: "^did:key:z[1-9A-HJ-NP-Za-km-z]+$"
                maxLength: 256
              deviceLabel:
                type: string
                minLength: 1
                maxLength: 128
              createdAt:
                type: string
                format: date-time
              expiresAt:
                type: string
                format: date-time
              lastUsedAt:
                type: string
                format: date-time
  - code: auth/signing-key/enroll:authorizationInvalid
    meaning: "The `authorization` member is not a valid auth/signing-key/authorize/0.1 document for this enrolment: its proof does not verify, it is not issued by `identityDid`, it is not addressed to this consumer, it is outside its acceptance window, its `id` was already spent, or its payload differs from this payload with `authorization` removed."
    retryable: false
  - code: auth/signing-key/enroll:replaceNotFound
    meaning: "`replaces` names no active delegation of `identityDid` at this consumer. The same answer is given for a key that does not exist, is revoked or expired, or acts for a different identity, so the code reveals nothing about another identity's keys."
    retryable: false
related:
  - auth/signing-key/authorize
  - auth/signing-key/list
  - auth/signing-key/revoke
  - auth/step-up/approve-request
  - auth/step-up/approve-response
  - auth/passkey/enroll/start
---

## Abstract

A party that holds standing at a consumer — a community administrator, say — often works from a surface that cannot hold that identity's signing key: a web console, whose only credentials are a session cookie and a passkey. Such a surface cannot author a signed Trust Task document, so every operation it performs has to travel over a bearer session instead, which is exactly the channel the framework's sender-bound documents exist to replace.

This task closes that gap without handing the surface the identity's key. The surface generates a key of its own — in a browser, a **non-extractable** WebCrypto Ed25519 key — derives a `did:key` from its public half, and enrols it here as a **delegation**: one sentence, *"key K may act as identity D, for scope S, until T"*. A delegation carries no role and no capability of its own: its `scope` only narrows which of D's operations K may be used for, and its expiry, which the consumer sets and caps, bounds how long. A document signed by K is authorized by D's standing, read fresh at execution time, so it can never reach further than D can, and removing or demoting D's standing disarms every key delegated from D at once.

The document is issued and signed by K itself. That signature proves K is held by the party asking; what it cannot prove is that the party asking is D, which is why the payload names D and why the consumer establishes it from separate authority evidence — in the reference implementation, a user-verified passkey gesture by D bound to this one enrolment (see [Authorization](#authorization)).

### Changes from 0.1

- **The identity may authorize with its own signature.** 0.1 assumed the enrolling party could offer only a passkey. A holder whose identity key is reachable — a wallet whose key is held by the holder's agent, a command-line tool — can now carry the identity's own signed authorization of this exact enrolment ([`auth/signing-key/authorize/0.1`](../../authorize/0.1/spec.md)) in `authorization`, and needs no step-up. A signature by the identity is stronger evidence of control than a passkey bound to it, and is the only evidence available to a holder that signs in with that key and has no passkey at the consumer at all.
- **One enrolment may replace one active key.** At the consumer's cap, a holder whose other keys live on browsers it no longer has could neither list nor revoke them — both need a working key — and so could not enrol. `replaces` names the key to swap out, under the same authority evidence; `tooManyKeys` lists the active keys to choose from, once that evidence has been accepted.

It is a sibling of `auth/passkey/*` because the thing managed is the same kind of thing: a credential of an identity, enrolled by its holder, listed, and individually revocable. It is not `device/register`, which registers a device as a consumer in its own right with its own row and its own capability set — exactly the independent authority a delegation is designed not to be.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

## Changes from 0.3

- `identityDid` admits up to 8,192 characters (was 4,096), so a party identified by a post-quantum `did:peer:2` (Ed25519, X25519, ML-DSA-87, ML-KEM-1024 and X-Wing keys with DIDComm and TSP services, about 7,740 characters) fits: the bound the registry sets for every DID member.
- The schema pins [`auth/_shared/0.5`](../../../_shared/0.5/signing-key.schema.json) (was `0.4`), whose DID members admit up to 8,192 characters (was 4,096).
- `targetFrameworkVersion` is 0.7.0 (was 0.6.0).
- Nothing else changes. A larger maximum only loosens a bound, so every 0.3 document is a 0.4 document and this version declares `extends: "0.3"`.

## Changes from 0.2 to 0.3

- `identityDid` admits up to 4,096 characters (was 2,048), so a DID such as an ML-DSA-65 or ML-DSA-87 `did:key` (up to 3,552 characters) fits.
- The schema pins [`auth/_shared/0.4`](../../../_shared/0.4/signing-key.schema.json) `signing-key` (was `0.1`), whose `SigningKey.identityDid` admits up to 4,096 characters (was 2,048).
- Nothing else changes. A larger maximum only loosens a bound, so every 0.2 document is a 0.3 document and this version declares `extends: "0.2"`.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **producer** (the holder of the new key):

1. **MUST** generate the key itself and **SHOULD** make its private half non-extractable where the platform allows. The key is possession of a device profile; it is one factor, and exporting it would make it possession of a file.
2. **MUST** set `issuer` and `payload.signingKeyDid` to the key's `did:key`, and sign the document with that key.
3. **MUST** name in `identityDid` the identity the key is to act for, and **MUST** be prepared to supply whatever authority evidence the consumer requires for that identity — by carrying the identity's signed `authorization`, or by answering an inline `stepUpRequest` (see Authorization).
4. **MAY** carry in `authorization` an [`auth/signing-key/authorize/0.1`](../../authorize/0.1/spec.md) document signed by `identityDid`, whose payload is this document's payload with `authorization` removed. A producer that adds, removes or changes any other member afterwards **MUST** obtain a new authorization: the consumer compares the two.
5. **SHOULD** generate a new key for every enrolment. A consumer never enrols a key twice — a revoked key is burned and an expired delegation still occupies its key — so reusing a key whose delegation lapsed cannot succeed.
6. **MAY** name in `replaces` one of the identity's active keys to revoke in the same step, typically one the holder chose from `tooManyKeys`' `details.activeKeys`.

A conforming **consumer**:

1. Applies the [SPEC §7.2](/SPEC.md#72-consumer-requirements) pipeline, and **MUST** refuse with `keyNotIssuer` unless `payload.signingKeyDid` equals `issuer` and the proof's verification method resolves to that DID.
2. **MUST** refuse with `selfDelegation`, `keyHoldsStanding`, `alreadyEnrolled`, `keyRevoked` or `expiryInPast` when the corresponding rule in the error code table holds. These concern the key, not the identity, and **SHOULD** be checked first, so a refusal on them reveals nothing about `identityDid`.
3. **MUST NOT** write the delegation until it has established, from authority evidence it accepts, that the enrolling party controls `identityDid` and that `identityDid` holds the standing the delegation is meant to borrow (see Authorization). The key's own proof is never that evidence.
4. **The evidence binds this exact enrolment.** **MUST NOT** accept evidence of control over `identityDid` unless that evidence is bound to a digest of the whole enrolment document — its `type` and its complete `payload`, `signingKeyDid`, `identityDid`, `scope` and `expiresAt` included — and **MUST** verify, by recomputing that digest over the document as received, that the document it is about to enrol is exactly the one the evidence covers. Evidence bound to anything less — a session, the identity alone, or a payload with any member changed — **MUST NOT** be accepted for an enrolment. A captured approval then cannot enrol a different key, the same key for a different identity, the same key on wider terms, or remove a key it never named in `replaces`. An `authorization` satisfies this item by the payload comparison of item 13 rather than by a digest.
5. **No prompts to the identity's devices before standing is known.** Where a consumer answers an enrolment whose standing it has not yet checked with a request for evidence, that request **MUST** be one the requester completes on an authenticator it presents itself — an inline request, answered by the producer that sent the enrolment — and **MUST NOT** cause any prompt to be delivered to the identity's registered devices, wallet or other channels. A consumer that obtains the evidence by delivering an approval prompt to the identity (a push to its devices, a notification, a message to its wallet) **MUST** first establish that `identityDid` holds the standing the delegation would borrow, and **MUST** rate-limit such prompts per identity. See [Approval fatigue](#approval-fatigue).
6. **MUST** give every delegation an expiry: the earlier of the requested `expiresAt` and the consumer's own maximum lifetime, or the consumer's default lifetime when none was requested. It **MUST NOT** enrol a delegation without one, **SHOULD NOT** allow a lifetime longer than 30 days, and **MUST** return the expiry it set in the response and in [`auth/signing-key/list`](../../list/0.1/spec.md).
7. **MUST** accept a document signed by the key only for operations within the delegation's `scope`, and only while the delegation is active. For `console`, that is the operations the identity performs through the consumer's administration surface, each still authorized by the identity's own standing. **MUST NOT** accept a proof by a delegated key anywhere a specification requires an `assertionMethod` attestation — in particular [`auth/step-up/approve-response`](../../../step-up/approve-response/0.7/spec.md), [`task-consent/decision`](../../../../task-consent/decision/0.2/spec.md) and [`confirm/response`](../../../../confirm/response/0.1/spec.md) — whatever its scope. A delegated key is never listed under the identity's `assertionMethod` relationship, for the reason [`auth/authenticate/0.4`](../../../authenticate/0.4/spec.md) gives for its `sessionKey`: it is an operational credential, and an approver's decision is an attestation.
8. **SHOULD** cap the number of active delegations per identity, refusing beyond it with `tooManyKeys`, and **SHOULD** rate-limit enrolment attempts per source and per `identityDid`, answering with `unavailable` and a `retryAfter`, because an unauthenticated caller can start the evidence flow of item 5 with a throwaway key. It **MUST** decide the cap only after it has accepted the enrolment's authority evidence and checked `identityDid`'s standing, counting a key named in a valid `replaces` as already gone. It **SHOULD** list the identity's active delegations in `details.activeKeys` and **MUST NOT** list them before that evidence is accepted: until then the requester has shown only that it can generate a key and type a DID.
9. **MUST** serialise the check that the key is not already enrolled with the write that enrols it, so that two concurrent enrolments of one key — for two different identities — cannot both succeed and silently re-point it. The revocation a `replaces` asks for, the cap check and the write **MUST** be in the same critical section, so that concurrent replacements cannot both pass the cap or both revoke one key.
10. **MUST** record `identityDid` as the identity the delegation acts for, and **MUST** thereafter resolve a document signed by the key to that identity's standing read at execution time, never to a copy of it taken at enrolment.
11. **MUST** answer a document signed by a key that holds standing of its own from that standing alone, and **MUST NOT** fall back to a delegation when that standing refuses. A demoted identity's key must not route around the demotion.
12. **MUST** audit the enrolment against `identityDid`, naming the key as the acting credential, and **MUST** audit a replacement as a revocation of the replaced key by `identityDid`.
13. **The identity's own authorization.** Where `authorization` is present, **MUST** verify it as [`auth/signing-key/authorize/0.1`](../../authorize/0.1/spec.md) requires of its consumer — its own proof, `issuer` equal to `identityDid`, addressed to this consumer, inside its acceptance window, its `id` not already spent, and its payload equal to this payload with `authorization` removed — and **MUST** refuse with `authorizationInvalid` on any failure, without falling back to a step-up. A valid `authorization` is authority evidence of control over `identityDid` for item 3; the consumer **MUST NOT** then also ask for a step-up, and **MUST** still check `identityDid`'s standing before writing.
14. **Replacement.** Where `replaces` is present, **MUST** refuse with `replaceNotFound` unless it names a delegation of `identityDid` that is active, and **MUST** give that answer whatever the reason, so the code cannot be used to test another identity's keys. It **MUST** check this only after accepting the authority evidence. On success it **MUST** revoke the named delegation exactly as [`auth/signing-key/revoke`](../../revoke/0.1/spec.md) would, in the critical section of item 9.
15. **A replacement is a new enrolment.** A producer that receives `tooManyKeys` and re-sends naming `replaces` has changed the payload, so evidence obtained for the first document — an approval bound to its digest, or an `authorization` over its payload — does not cover the second. The consumer **MUST** require fresh evidence, and a producer **SHOULD** say so before asking the holder a second time.

## Authorization

The authority this task presupposes is **control of `identityDid`**, and the standing of `identityDid` that the delegation will borrow — at a community, an administrator's access-control entry. The key's proof establishes neither. It establishes only that the party asking holds the key, which is necessary (so an identity's authority cannot be pointed at somebody else's key) and nowhere near sufficient (anyone can generate a key and name any identity).

What establishes control is a consumer's policy decision, and this specification does not make it. It defines two kinds of evidence a consumer may accept.

### The identity's own signature

A producer that can reach `identityDid`'s key — a wallet whose signing key is held by the holder's agent, a tool holding it directly — carries [`auth/signing-key/authorize/0.1`](../../authorize/0.1/spec.md) in `authorization`: a document issued and signed by `identityDid`, addressed to the consumer, whose payload is this enrolment's terms (Conformance item 13). The consumer verifies it, checks standing, and enrols in one exchange. No step-up is asked for and nothing is delivered to the identity's devices; the holder's agreement was obtained by the agent that signed, which [`auth/signing-key/authorize`](../../authorize/0.1/spec.md) producer item 3 requires.

This is the stronger evidence of the two. A passkey shows possession of an authenticator registered to the identity at this consumer; a signature by a key the identity's own DID document lists shows control of the identity itself, verifiable by anyone, with no registration at the consumer at all. It is also the only evidence available to a holder who signs in to the consumer with that key and has never registered a passkey there.

### An operation-bound step-up

The reference implementation — the VTC admin console — also establishes control with an **operation-bound step-up**: a user-verified WebAuthn assertion from a passkey registered to `identityDid`, bound by digest to this one enrolment document and consumed by it. Its shape is [`auth/step-up/approve-request/0.5`](../../../step-up/approve-request/0.5/spec.md) *Inline delivery*:

1. The consumer receives the enrolment, runs Conformance items 1–2, and finds no approval bound to it. It refuses with `permissionDenied`, carrying `details.stepUpRequest` — an `approve-request/0.3` payload whose `subject` is `identityDid`, whose `boundTo` is the digest of the document's type and whole payload (Conformance item 4) salted with the request's `challenge`, and which has no `sessionId`. It is delivered only inline, to the producer that sent the enrolment (Conformance item 5).
2. The producer surfaces the request to the human behind `identityDid`, obtains the gesture, and returns [`auth/step-up/approve-response/0.8`](../../../step-up/approve-response/0.8/spec.md) with `evidence.kind: webauthn`, `identityDid` as `issuer`, and **no proof**: the producer holds K, not a key of `identityDid`, and a proof by K would be refused (item 7). The consumer verifies the assertion against the parked ceremony, requires user verification, and requires the credential to be registered to `identityDid`. Nothing is elevated; one enrolment is authorized.
3. The producer re-sends the identical enrolment. The consumer recomputes the digest over it, finds the approval, removes it **before** writing, checks that `identityDid` holds the standing it requires, and enrols with an expiry it sets. A payload differing in any member — another key, another identity, a later expiry — has a different digest and finds nothing.

Two properties of that design are worth a reviewer's attention:

- **The passkey is the second factor, and the key never stands in for it.** Possession of a signing key is one factor. A delegation exists only after a gesture by a passkey of the identity, so a script that steals a session cannot leave a durable signing credential behind it.
- **The refusal is not an oracle for who holds standing.** A consumer following this design **SHOULD** answer step 1 identically whether or not `identityDid` holds standing — for instance with discoverable-credential options that name no credentials — and check standing only at step 3, after a gesture only the identity could make. Otherwise an unauthenticated party could learn which DIDs are administrators by enrolling throwaway keys against them. That ordering is safe only because the step-up is completed by the requester on its own authenticator and nothing reaches the identity's devices; a design that pushes an approval prompt to the identity must check standing first (Conformance item 5).

### Choosing among them

A consumer **MAY** accept either kind, or other authority evidence it defines. Whatever it accepts, the decision is the consumer's alone ([SPEC §7.2](/SPEC.md#72-consumer-requirements) item 10); this section describes what the task assumes, not an obligation to authorize anyone.

## Definitions

- **Delegation** — the consumer's record that `signingKeyDid` may sign documents that are authorized by `identityDid`'s standing. It confers nothing of its own.
- **`signingKeyDid`** — the key being enrolled, as a `did:key`. It is the document's `issuer`.
- **`identityDid`** — the identity the key will act for.
- **Standing** — whatever the consumer authorizes `identityDid` by: at a community, its access-control entry.
- **`scope`** — which operations the key may be accepted for; `console` in this version.
- **Expiry** — when the delegation stops authorizing documents, set and capped by the consumer (Conformance item 6).
- **`deviceLabel`** — a name for where the key lives, for the humans choosing which key to revoke.
- **`replaces`** — an active key of the same identity to revoke in the same step as this enrolment (Conformance item 14).
- **`authorization`** — the identity's own signed authorization of this enrolment, an [`auth/signing-key/authorize/0.1`](../../authorize/0.1/spec.md) document (Conformance item 13).

## Request

The key being enrolled (`issuer`) sends the request to the consumer (`recipient`). The payload is the top-level schema in [`payload.schema.json`](payload.schema.json).

### A browser console enrols its key for an administrator

```json
{
  "id": "urn:uuid:5b0e3a2e-6f4c-4b8f-9d2a-1f0c2b7e4a01",
  "type": "https://trusttasks.org/spec/auth/signing-key/enroll/0.4#request",
  "issuer": "did:key:z6MkiTBz1ymuepAQ4HEHYSF1H8quG5GLVVQR3djdX3mDooWp",
  "recipient": "did:web:community.example",
  "issuedAt": "2026-09-28T10:00:00Z",
  "threadId": "urn:uuid:5b0e3a2e-6f4c-4b8f-9d2a-1f0c2b7e4aff",
  "payload": {
    "signingKeyDid": "did:key:z6MkiTBz1ymuepAQ4HEHYSF1H8quG5GLVVQR3djdX3mDooWp",
    "identityDid": "did:web:alice.example",
    "scope": "console",
    "deviceLabel": "Work laptop — Chrome"
  }
}
```

### A wallet-signed-in administrator replaces a lost browser's key

The identity signed the terms itself — through the wallet, with the key its agent holds — so no step-up follows. `replaces` names the key the holder chose from a `tooManyKeys` refusal's `details.activeKeys`.

```json
{
  "id": "urn:uuid:0c9e8d7f-6a5b-4c3d-9e2f-1a0b9c8d7e01",
  "type": "https://trusttasks.org/spec/auth/signing-key/enroll/0.4",
  "issuer": "did:key:z6MkiTBz1ymuepAQ4HEHYSF1H8quG5GLVVQR3djdX3mDooWp",
  "recipient": "did:web:community.example",
  "issuedAt": "2026-10-02T10:00:05Z",
  "payload": {
    "signingKeyDid": "did:key:z6MkiTBz1ymuepAQ4HEHYSF1H8quG5GLVVQR3djdX3mDooWp",
    "identityDid": "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK",
    "scope": "console",
    "deviceLabel": "Home laptop — Firefox",
    "replaces": "did:key:z6MkjchhfUsD6mmvni8mCdXHw216Xrm9bQe2mBH1P5RDjVJG",
    "authorization": {
      "id": "urn:uuid:7f1d2c3b-4a5e-4f60-8a71-b2c3d4e5f601",
      "type": "https://trusttasks.org/spec/auth/signing-key/authorize/0.1",
      "issuer": "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK",
      "recipient": "did:web:community.example",
      "issuedAt": "2026-10-02T10:00:00Z",
      "payload": {
        "signingKeyDid": "did:key:z6MkiTBz1ymuepAQ4HEHYSF1H8quG5GLVVQR3djdX3mDooWp",
        "identityDid": "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK",
        "scope": "console",
        "deviceLabel": "Home laptop — Firefox",
        "replaces": "did:key:z6MkjchhfUsD6mmvni8mCdXHw216Xrm9bQe2mBH1P5RDjVJG"
      },
      "proof": {
        "type": "DataIntegrityProof",
        "cryptosuite": "eddsa-jcs-2022",
        "verificationMethod": "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK#z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK",
        "created": "2026-10-02T09:59:00Z",
        "proofPurpose": "authentication",
        "proofValue": "z5LgJjQhKUmBMLXqvpQHYWkcVzEtfRDdKhRbHrXhY3zmQYMVFi2kUxB2ZDhNNnnCwAp6DS5nXHnS3xd8NyK8ntUCP"
      }
    }
  }
}
```

### At the cap, after the evidence is accepted

```json
{
  "id": "urn:uuid:0c9e8d7f-6a5b-4c3d-9e2f-1a0b9c8d7e02",
  "type": "https://trusttasks.org/spec/trust-task-error/0.5",
  "issuer": "did:web:community.example",
  "recipient": "did:key:z6MkiTBz1ymuepAQ4HEHYSF1H8quG5GLVVQR3djdX3mDooWp",
  "issuedAt": "2026-10-02T10:00:01Z",
  "payload": {
    "code": "auth/signing-key/enroll:tooManyKeys",
    "message": "the identity already holds 5 active signing keys",
    "retryable": false,
    "details": {
      "maxActiveKeys": 5,
      "activeKeys": [
        {
          "signingKeyDid": "did:key:z6MkjchhfUsD6mmvni8mCdXHw216Xrm9bQe2mBH1P5RDjVJG",
          "deviceLabel": "Old laptop — Chrome",
          "createdAt": "2026-09-10T08:00:00Z",
          "expiresAt": "2026-10-10T08:00:00Z",
          "lastUsedAt": "2026-09-12T17:42:00Z"
        }
      ]
    }
  }
}
```

## Response

The consumer (`recipient` of the request, now responding) answers with the sub-schema reachable via `$anchor: "response"`: the delegation as stored, with the expiry the consumer set. A refusal is a `trust-task-error`. The first answer to a well-formed enrolment is, under the reference design, a `permissionDenied` carrying `details.stepUpRequest` — not a failure of the enrolment but the request for its authority evidence.

### The enrolment is recorded

```json
{
  "id": "urn:uuid:5b0e3a2e-6f4c-4b8f-9d2a-1f0c2b7e4a02",
  "type": "https://trusttasks.org/spec/auth/signing-key/enroll/0.4#response",
  "issuer": "did:web:community.example",
  "recipient": "did:key:z6MkiTBz1ymuepAQ4HEHYSF1H8quG5GLVVQR3djdX3mDooWp",
  "issuedAt": "2026-09-28T10:00:31Z",
  "threadId": "urn:uuid:5b0e3a2e-6f4c-4b8f-9d2a-1f0c2b7e4aff",
  "payload": {
    "signingKey": {
      "signingKeyDid": "did:key:z6MkiTBz1ymuepAQ4HEHYSF1H8quG5GLVVQR3djdX3mDooWp",
      "identityDid": "did:web:alice.example",
      "scope": "console",
      "deviceLabel": "Work laptop — Chrome",
      "createdAt": "2026-09-28T10:00:31Z",
      "expiresAt": "2026-10-28T10:00:31Z",
      "active": true
    }
  }
}
```

## Security & Privacy

### Data carried

The request carries a public key, an identity DID, a scope, an optional label and an optional requested expiry; the response echoes the stored delegation. The label is the only free-text member: it is bounded at 128 characters, read by the identity and by administrators, retained with the delegation, and untrusted — a surface rendering it **MUST** attribute it to the enrolling identity. A producer **SHOULD NOT** put a person's name or any identifier in it beyond what distinguishes one device from another. The private key never moves.

### Correlation

The consumer is declared with identifier scope `public`: it is the one party every holder of a delegation addresses, and the delegation is meaningful only at the consumer that recorded it, so a caller has to be able to recognise it. A pairwise identifier for it would leave a holder unable to tell which consumer a key is enrolled at.

The `did:key` is generated per device profile and is used only to sign documents to consumers the identity already deals with, so it adds no correlation handle the identity's own DID did not already provide — which is why the key's party is declared `pairwise`. The consumer learns which identity each key acts for; that is the point of the task. A key **SHOULD NOT** be enrolled at more than one consumer: doing so would let those consumers join the identity's activity across them by the key alone.

### Retention

The delegation is kept for as long as it can authorize a document, and afterwards as a tombstone, so a revoked key cannot be enrolled again and a holder can see that a device was disowned rather than never enrolled. A consumer **SHOULD** exclude delegations from backups it can restore onto different infrastructure: a restored consumer must not resurrect signing authority for a device profile that may no longer exist.

### Consent/purpose

The purpose is to let a surface that cannot hold an identity's key author documents in that identity's name, within that identity's existing standing. Reusing a delegation as evidence of anything else — as a second factor, as proof that a human approved a given document, as standing in its own right — is outside that purpose. In particular a consumer that requires a user-verified gesture for some operation **MUST NOT** accept a signature by a delegated key as that gesture.

### Approval fatigue

An enrolment is a request a stranger can make: anyone can generate a key and name any identity. If each such request made the identity's phone buzz with "approve sign-in?", an attacker could send them until a tired or confused holder tapped *approve* — the push-fatigue attack that defeats push-based MFA in practice. This task is designed so that cannot happen. The reference design's step-up is answered on the *requester's* own authenticator, so a stranger's enrolment reaches no device of the identity at all and can be completed only by someone who already holds the identity's passkey. A consumer that nonetheless chooses to push an approval to the identity is held, by Conformance item 5, to checking standing first and rate-limiting the prompts, and **SHOULD** show the holder the key, label, scope and expiry being approved — the values the digest of item 4 binds — so that what the holder approves is exactly what is enrolled.
