---
slug: persona/disclosure/present
version: "1.1"
title: Persona Disclosure — Present
summary: Produce the signed disclosure a preview described, consuming the preview so that a disclosure can never occur without the summary having been produced first.
status: draft
targetFrameworkVersion: "0.7.0"
category: identity
keywords: [persona, disclosure, presentation, audit]
authors:
  - Glenn Gore (https://github.com/stormer78)
parties:
  - role: Application
    requirement: REQUIRED
    member: issuer
  - role: Agent
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: REQUIRED
  rationale: This is the operation that releases personal data to a third party. The audit record must name the key that asked for it, because a disclosure the holder later disputes is answerable only if the request is attributable.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: A disclosure is bound to a verifier challenge for freshness, and an agent that cannot place the request in time cannot enforce the preview's expiry.
sideEffects:
  level: mutating
  rationale: "Releases personal data to a third party, consumes the preview, and appends a permanent disclosure record. Not recoverable — a disclosed value cannot be un-disclosed."
exposure:
  discloses: secret
  ingests: none
  actsAsSubject: true
  rationale: The agent signs as the holder's persona and emits an artifact containing the holder's personal data for release to a named verifier. It exercises the subject's own authority, which is why the preview it consumes exists.
errorCodes:
  - code: persona/disclosure/present:previewNotFound
    meaning: The previewId is unknown, already consumed, or expired. A producer previews again rather than retrying; the second preview is a second decision, which is the intent.
    retryable: false
  - code: persona/disclosure/present:staleClaim
    meaning: A claim in the preview could not be re-derived at signing time. The disclosure is refused whole rather than issued short, because a verifier receiving fewer claims than were approved cannot tell that from a holder who approved fewer.
    retryable: false
related:
  - persona/disclosure/preview
  - auth/step-up/approve-request
  - auth/step-up/approve-response
  - trust-task-next-step
---

## Abstract

**Persona Disclosure — Present** produces the signed artifact.

It **consumes** the `previewId`, and that is the whole mechanism: the two calls
cannot be collapsed because the second requires a token only the first can mint.
There is no code path to a disclosure that did not first produce the summary a
human can be shown, and a maintainer cannot accidentally provide one.

A preview is **single-use**. A producer that wants to disclose twice previews
twice, which is correct rather than inconvenient — the second disclosure is a
second decision, and a token that could be replayed would let it ride the first
one.

By default the artifact is **ephemeral and carries no revocation status**.
Revoking something already read is meaningless, so status machinery would be
maintenance with no benefit. A holder who wants a counterparty to be able to
re-verify — and themselves to be able to revoke — asks for a durable credential
with `mint`, and takes on an artifact they must now maintain and someone else now
holds.

## Status of this Document

This is a **draft** *Trust Task specification* per [SPEC.md §5.3](/SPEC.md#53-maturity-levels); the schema **MAY** change without notice. Feedback via the [issue tracker](https://github.com/trustoverip/dtgwg-trust-tasks-tf/issues).

## Conformance

[[RFC2119]](https://www.rfc-editor.org/rfc/rfc2119) and [[RFC8174]](https://www.rfc-editor.org/rfc/rfc8174) key-word conventions apply.

A conforming **producer** **MUST** emit a *Trust Task document* whose `type` is
`https://trusttasks.org/spec/persona/disclosure/present/1.1`, populate
`contextId` and `previewId`, and include a `proof` per [SPEC.md §4.7](/SPEC.md#47-proof).

A conforming **maintainer** **MUST**:

1. Confine the caller to its own context.
2. Consume the preview, and **MUST NOT** honour a `previewId` twice.
3. Refuse an expired preview rather than re-deriving the disclosure from current state — the holder was shown one thing and re-deriving could disclose another.
4. Disclose exactly the claims the preview reported, at exactly the rungs it reported, through exactly the renderer it named.
5. Refuse the whole disclosure with `persona/disclosure/present:staleClaim` if any claim has ceased to be derivable since the preview, rather than issuing a shorter one. A verifier receiving fewer claims than were approved cannot distinguish that from a holder who approved fewer.
6. Hold the request, and answer with a next step as *A step-up hold is a next step* below says, when any claim in the preview resolves to `release: stepUp` and the maintainer holds no approval **bound to that `previewId`**. The approval is the maintainer's own state, not a member of this request: an approval a producer carried would be a bearer token, and a bearer token for a disclosure is replayable by whoever holds it. An approval bound to the *session* instead would make "each time" mean "once per login", which is the whole of what the requirement asks for. The hold MUST NOT consume the preview, since waiting for an approval must not cost the holder the decision they already made.
7. Bind the verifier's `challenge` into the artifact when supplied.
8. Append a disclosure record naming the verifier, the persona, the claim types, the purpose and the time — **before** returning the artifact, so a crash cannot release data that was never recorded.

### A step-up hold is a next step

A presentation held for a step-up is understood and will run once the approval arrives, so it is answered as [SPEC.md §8.6](/SPEC.md#86-reserved-response-type-slugs) requires: with a *next step*, never an *error response*. The maintainer:

1. **MUST** answer with a [`trust-task-next-step/0.1`](../../../../trust-task-next-step/0.1/spec.md) document in the request's thread, whose `continuation` is `resubmit` and whose `expects` has one entry: `typeUri` `https://trusttasks.org/spec/auth/step-up/approve-response/0.7`, and as its `hint` an [`auth/step-up/approve-request/0.7`](../../../../auth/step-up/approve-request/0.7/spec.md) payload delivered as that specification's *Inline delivery* says — `boundTo` a digest of this task type and the `previewId` salted with the step-up's `challenge`, `sessionId` absent, and a `reason` naming the verifier and the claims that need the approval, in words.
2. **MUST NOT** answer the hold with `permissionDenied`, `taskFailed` or any other *error response*, and **MUST NOT** consume the preview. A step-up the holder declines ends the hold: this task produces no decision of its own, so the maintainer answers the request as refused (`permissionDenied`) when the producer next sends it.

The producer obtains the [`approve-response/0.7`](../../../../auth/step-up/approve-response/0.7/spec.md) from the holder and, on a `recorded` acknowledgement, sends the request again as `continuation: resubmit` directs — a new document in the same thread, with the same `previewId`. The approval is bound to that `previewId`, so the maintainer discloses exactly the previewed claims or nothing.

## Changes from 1.0

- **A step-up hold is a next step.** 1.0 refused a presentation that needed an approval it did not yet hold with the error `stepUpRequired`. The presentation is understood and will run once the approval arrives, which is a hold, not a failure (trustoverip/dtgwg-trust-tasks-spec#36). 1.1 answers with a next step carrying an inline `approve-request/0.7` bound to the `previewId`, as [`vta/dids`](../../../../vta/dids/create/1.5/spec.md) does, and drops the code. The preview is still not consumed while the request is held.
- The request, the held next step and the response are given as complete examples.

`1.0` remains published. A producer **SHOULD** read a 1.0 maintainer's `stepUpRequired` as the hold it now is.

## Authorization

**Context-scoped**, confined to the caller's own context, and — uniquely in this
family — the agent **acts as the subject**: it signs with the persona's key.

That is why the preview exists. Every other task either reads or arranges; this
one exercises the holder's own authority toward a third party.

## Request

`previewId` identifies the approved disclosure. `challenge` binds it to the
verifier's request so it cannot be replayed elsewhere. `mint` opts into a durable
credential.

```json
{
  "id": "urn:uuid:4d5e6f70-8192-4a3b-9c4d-5e6f7a8b9c01",
  "type": "https://trusttasks.org/spec/persona/disclosure/present/1.1",
  "issuer": "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK",
  "recipient": "did:web:agent.alice.example",
  "issuedAt": "2026-12-17T09:00:00Z",
  "payload": {
    "contextId": "personal",
    "previewId": "01JFZ8Q4W7X2M3N5P6R8S9T0VA",
    "challenge": "c7d1e2f3a4b5"
  }
}
```

If a claim in the preview needs a fresh approval the maintainer does not hold, it holds the request:

```json
{
  "id": "urn:uuid:4d5e6f70-8192-4a3b-9c4d-5e6f7a8b9c02",
  "type": "https://trusttasks.org/spec/trust-task-next-step/0.1",
  "threadId": "urn:uuid:4d5e6f70-8192-4a3b-9c4d-5e6f7a8b9c01",
  "issuer": "did:web:agent.alice.example",
  "recipient": "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK",
  "issuedAt": "2026-12-17T09:00:01Z",
  "payload": {
    "expects": [
      {
        "typeUri": "https://trusttasks.org/spec/auth/step-up/approve-response/0.7",
        "reason": "Disclosing your date of birth needs your approval",
        "hint": {
          "subject": "did:web:alice.example",
          "challenge": "UHJlc2VudERpc2Nsb3N1cmVOb25jZTEy",
          "boundTo": "uEiD3n4bE1QbQ8nY2l0cGhYc2FsdGVkZGlnZXN0",
          "reason": "Disclose your date of birth to shop.example",
          "accepts": ["approverSigned"],
          "ttlSeconds": 300
        }
      }
    ],
    "continuation": "resubmit"
  }
}
```

## Response

The artifact, the subject it was issued under, and the identifier of the record
this disclosure wrote.

```json
{
  "id": "urn:uuid:4d5e6f70-8192-4a3b-9c4d-5e6f7a8b9c04",
  "type": "https://trusttasks.org/spec/persona/disclosure/present/1.1#response",
  "threadId": "urn:uuid:4d5e6f70-8192-4a3b-9c4d-5e6f7a8b9c01",
  "issuer": "did:web:agent.alice.example",
  "recipient": "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK",
  "issuedAt": "2026-12-17T09:01:10Z",
  "payload": {
    "disclosureId": "01JFZ8R1A2B3C4D5E6F7G8H9JK",
    "artifact": "eyJhbGciOiJFZERTQSJ9.…",
    "subject": "did:key:z6MkpTHR8VNsBxYAAWHut2Geadd9jSwuBV8xRoAnwWsdvktH",
    "disclosedAt": "2026-12-17T09:01:10Z"
  }
}
```

## Security & Privacy

### Data carried

The response carries **the holder's personal data in releasable form**, signed.
It is the most sensitive document in the family, and the only one whose contents
are intended to leave the holder's control.

A producer **MUST** relay the artifact to the verifier it was minted for and
**MUST NOT** retain it beyond that relay. The artifact is bound to a challenge,
so a retained copy is not usable elsewhere — but it remains a plaintext copy of
the holder's data outside the store that protected it.

### Correlation

The subject is **pairwise by default**, so two verifiers holding two artifacts
cannot join them by subject. What can still join them is a credential presented
at a linkable rung: an issuer signature is identical wherever it goes. That is
reported at preview and is the holder's decision to make, but a maintainer
**SHOULD** prefer an unlinkable rung whenever the credential supports one.

A minted durable credential is a lasting correlation handle by construction —
it is designed to be re-verified — which is the trade the holder accepts when
asking for one.

### Retention

The **disclosure record is permanent and append-only**, and is written before the
artifact is returned. That ordering is deliberate: a crash between signing and
recording would release data the holder could never afterwards discover they had
released.

The artifact itself is retained by the verifier under whatever terms the
relationship carries, and by nobody else. A maintainer **MUST NOT** retain a copy
of the artifact beyond what the disclosure record requires — the record is the
evidence, and a second copy of the payload is a second thing to lose.

### Consent/purpose

The purpose is release: the holder gives a named verifier specific claims for a
stated reason. This task exists as a separate call from the preview precisely so
that the release is distinguishable, in the record and in the code, from the
question of what a release would cost.

This specification does not require that a human approve — that is the
consumer's policy — but the token-consuming structure means the summary always
existed, and the disclosure record means the release is always answerable.
