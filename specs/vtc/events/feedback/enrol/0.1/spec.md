---
slug: vtc/events/feedback/enrol
version: '0.1'
title: "VTC Events — Feedback — Enrol"
summary: "A respondent's agent obtains, by blind issuance, the credential for an anonymous feedback form's class, proving a recorded check-in."
status: draft
targetFrameworkVersion: 0.6.0
category: governance
keywords:
- vtc
- events
- feedback
- pcs
- zero-knowledge
- privacy
parties:
- role: "respondent's agent"
  requirement: REQUIRED
  member: issuer
  identifierScope: any
- role: "community maintainer"
  requirement: REQUIRED
  member: recipient
  identifierScope: public
proofRequirement:
  requirement: REQUIRED
  rationale: "On an identified event the respondent signs as the identifier their check-in was recorded under; on an anonymous event a key made for this document alone carries an attestation."
issuedAtRequirement:
  requirement: REQUIRED
  rationale: "Consequential, so SPEC §7.3 item 17 sets REQUIRED as the floor: a replay could only be absorbed inside a bounded window."
sideEffects:
  level: mutating
  rationale: "Records that the respondent obtained the form's credential, so a second request is refused."
exposure:
  discloses: metadata
  ingests: metadata
  actsAsSubject: false
  rationale: "In: a blinded request and, on an anonymous event, an attestation. Out: a blind pre-credential the community cannot open."
retention:
  class: durable
  rationale: "The record of issuance is deleted with the form's answers (VTI-EVT-298)."
errorCodes:
- code: vtc/events/feedback/enrol:eventsOff
  meaning: "The community has events turned off (VTI-EVT-007)."
  retryable: false
- code: vtc/events/feedback/enrol:notFound
  meaning: "No form by this identifier exists, or the caller may not see it."
  retryable: false
- code: vtc/events/feedback/enrol:notAnonymousForm
  meaning: "The form is not `anonymous`: answer it with vtc/events/feedback/answer."
  retryable: false
- code: vtc/events/feedback/enrol:formNotOpen
  meaning: "The form is waiting, below its floor, or closed (VTI-EVT-293, 296)."
  retryable: false
- code: vtc/events/feedback/enrol:notRespondent
  meaning: "No recorded check-in for what the form is for is held by the signer, or by the attestation's tag (VTI-EVT-291)."
  retryable: false
- code: vtc/events/feedback/enrol:alreadyIssued
  meaning: "The form's credential was already issued to this respondent (VTI-EVT-295)."
  retryable: false
- code: vtc/events/feedback/enrol:requestInvalid
  meaning: "The blinded request does not decode or its proof does not verify."
  retryable: false
- code: vtc/events/feedback/enrol:attestationInvalid
  meaning: "The attestation does not verify under the community's key, to the identity of the form's event, bound to this document (VTI-EVT-213, 214)."
  retryable: false
- code: vtc/events/feedback/enrol:attestationReplayed
  meaning: "This attestation was carried before (VTI-EVT-214)."
  retryable: false
knownImplementations:
  - https://github.com/OpenVTC/verifiable-trust-infrastructure
related:
- vtc/events/feedback/anonymous/answer
- vtc/events/classes/enrol
- vta/pcs/member/enrol-request
- vta/pcs/member/enrol-accept
---

## Abstract

The **VTC Events — Feedback — Enrol** Trust Task is how a respondent's agent obtains, by blind issuance, a credential for an `anonymous` form's class (VTI-EVT-295). The community issues it knowing who checked in, as it already does, and never sees the credential — so an answer made with it cannot be linked to the enrolment.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

It implements VTI-EVT-295 and 296 of the VTI Community Events chapter; the design is recorded in the VTC events design note (Verifiable Trust Infrastructure, `docs/05-design-notes/vtc-events.md`), phase 9, decision 21.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** (the community) **MUST**:

1. Answer `notFound` for a form the caller may not see; refuse a form that is not `anonymous` (`notAnonymousForm`) or not `open` (`formNotOpen`).
2. On an event whose roster is not `anonymous`, take the document only signed as the identifier a check-in for what the form is for was recorded under, refusing `notRespondent` otherwise, and never from a member portal's delegated key: enrolment is the respondent's agent's act. On an event whose roster is `anonymous`, take it only with `attestation`, verified as vtc/events/anonymous/checkin verifies one to the event's identity, bound to this task's name, the document's `id` and its signer, in a document signed by a key made for it alone, whose tag a checked-in registration holds (VTI-EVT-213 – 215).
3. Refuse `alreadyIssued` where this respondent — identifier or tag — already obtained the form's credential, and `requestInvalid`, `attestationInvalid` and `attestationReplayed` as their meanings state, issuing nothing on any refusal.
4. Issue blind: one pre-credential under the form's class label, never learning the credential (VTI-EVT-295); record the issuance before answering.
5. Charge the request to the respondent's budget where it is signed as a member, and to the bounds for senders without standing otherwise (VTI-EVT-299).

## Authorization

**A respondent's own agent**: signing as the identifier the check-in was recorded under, or on an `anonymous` event by an attestation whose tag a checked-in registration holds (VTI-EVT-295). Never a member portal's delegated key.

## Definitions

`FeedbackClassLabel` — see [`feedback.schema.json`](../../_shared/0.1/feedback.schema.json). `EventMultibase`, `EventPcsAttestation` — see [`event.schema.json`](../../../_shared/0.5/event.schema.json). **Blind issuance** — the community signs a commitment it cannot open; only the respondent's agent can unblind the credential (VTI-EVT-212).

## Request

The respondent's agent (`issuer`) sends the community maintainer (`recipient`) a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### Example

```json
{
  "id": "urn:uuid:5f2d8c10-1a3b-4c5d-9e6f-000000000901",
  "type": "https://trusttasks.org/spec/vtc/events/feedback/enrol/0.1#request",
  "issuer": "did:example:sam",
  "recipient": "did:example:community",
  "issuedAt": "2026-12-10T21:30:00Z",
  "payload": {
    "formId": "fbk_BuildNightDec10Form01",
    "pcsIdentity": "zQ3shZc2UkAfJCdc1TR8E66J85h48P19mxcSvquTzPSnSqgxT",
    "request": "z3u2en7t5LR2WJQ2YcVPYa1XxYz8XoJ7v1q5pFh3pE6Kp6uJmKq9ZcN3"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:example:sam#key-1",
    "created": "2026-12-10T21:30:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z3ExampleProofValueNotReal"
  }
}
```

## Response

The community maintainer answers with a document of type `https://trusttasks.org/spec/vtc/events/feedback/enrol/0.1#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)), never a `#response` document.

### Example — answered

```json
{
  "id": "urn:uuid:5f2d8c10-1a3b-4c5d-9e6f-000000000902",
  "type": "https://trusttasks.org/spec/vtc/events/feedback/enrol/0.1#response",
  "issuer": "did:example:community",
  "recipient": "did:example:sam",
  "issuedAt": "2026-12-10T21:30:00Z",
  "threadId": "urn:uuid:5f2d8c10-1a3b-4c5d-9e6f-000000000901",
  "payload": {
    "formId": "fbk_BuildNightDec10Form01",
    "classLabel": "feedback/fbk_BuildNightDec10Form01",
    "preCredential": "z4h7Xr2pQ9vB3nK8mW5tY1sL6cF8dJ2gH4aZ7eR3uN9xV5"
  }
}
```

## Security & Privacy

### Data carried

A blinded request and, on an `anonymous` event, an attestation; a blind pre-credential.

### Correlation

The community maintainer's identifier scope is public: it is addressed by the public DID its members already know it by. On an identified event the community learns that a respondent enrolled, as it already knew they checked in; it cannot link the credential it issued to any answer.

### Retention

**Durable** until the retention period: the record of issuance is deleted with the form's answers (VTI-EVT-298).

### Consent/purpose

Learning how an event went from those who came, without learning more about them than the form's mode allows (VTI-EVT-292).
