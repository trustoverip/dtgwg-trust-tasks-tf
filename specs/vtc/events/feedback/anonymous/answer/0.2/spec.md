---
slug: vtc/events/feedback/anonymous/answer
version: "0.2"
extends: "0.1"
title: "VTC Events — Feedback — Anonymous — Answer"
summary: "A respondent answers an anonymous feedback form, changes or withdraws their answer, by an attestation whose tag is the answer's only identifier."
status: draft
targetFrameworkVersion: "0.8.0"
category: governance
keywords:
- vtc
- events
- feedback
- pcs
- zero-knowledge
- privacy
parties:
- role: "respondent (one-time key)"
  requirement: REQUIRED
  member: issuer
  identifierScope: pairwise
- role: "community maintainer"
  requirement: REQUIRED
  member: recipient
  identifierScope: public
proofRequirement:
  requirement: REQUIRED
  rationale: "The document is signed by a key made for it alone, so the proof binds the attestation to this document (VTI-EVT-295) rather than to a respondent."
issuedAtRequirement:
  requirement: REQUIRED
  rationale: "Consequential, so SPEC §7.3 item 17 sets REQUIRED as the floor: a replay could only be absorbed inside a bounded window."
sideEffects:
  level: mutating
  rationale: "Stores, replaces or deletes the one answer held by the attestation's tag."
retryClass: harmless
exposure:
  discloses: metadata
  ingests: personal
  actsAsSubject: false
  rationale: "In: answers, which may be free text, and an attestation that names nobody. Out: whether the tag holds an answer."
retention:
  class: durable
  rationale: "Answers are deleted no later than the community's retention period after the form closes (VTI-EVT-298)."
errorCodes:
- code: vtc/events/feedback/anonymous/answer:eventsOff
  meaning: "The community has events turned off (VTI-EVT-007)."
  retryable: false
- code: vtc/events/feedback/anonymous/answer:notFound
  meaning: "No form by this identifier exists."
  retryable: false
- code: vtc/events/feedback/anonymous/answer:notAnonymousForm
  meaning: "The form is not `anonymous`: answer it with vtc/events/feedback/answer."
  retryable: false
- code: vtc/events/feedback/anonymous/answer:formNotOpen
  meaning: "The form is waiting, below its floor, or closed (VTI-EVT-293, 296)."
  retryable: false
- code: vtc/events/feedback/anonymous/answer:belowFloor
  meaning: "The form is open but fewer of its class credentials have been issued than the floor: no answer is taken until they reach it (VTI-EVT-296, VTI-CRD-053). Send the answer again once vtc/events/feedback/show shows `credentialsIssued` at the floor."
  retryable: true
- code: vtc/events/feedback/anonymous/answer:attestationInvalid
  meaning: "The attestation does not verify under the community's key, to the form's identity, under the form's class, bound to this document (VTI-EVT-295)."
  retryable: false
- code: vtc/events/feedback/anonymous/answer:attestationReplayed
  meaning: "This attestation was carried before (VTI-EVT-295)."
  retryable: false
- code: vtc/events/feedback/anonymous/answer:answerInvalid
  meaning: "An answer names a question the form does not have, does not fit its question's kind, choices or scale, or a required question is unanswered. Details name it."
  retryable: false
- code: vtc/events/feedback/anonymous/answer:notAnswered
  meaning: "`withdraw` asked for, and the tag holds no answer to withdraw."
  retryable: false
knownImplementations:
  - https://github.com/OpenVTC/verifiable-trust-infrastructure
related:
- vtc/events/feedback/enrol
- vtc/events/feedback/answer
- vtc/boards/anonymous/propose
- vta/pcs/member/attest
---

## Abstract

The **VTC Events — Feedback — Anonymous — Answer** Trust Task answers an `anonymous` feedback form (VTI-EVT-295). The answer carries a fresh attestation, made with the credential vtc/events/feedback/enrol issued, to the form's own identity; its tag — the same for one respondent at one form, unlinkable to anything else — is the answer's only identifier.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.8.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

It implements VTI-EVT-295 – 299 of the VTI Community Events chapter; the design is recorded in the VTC events design note (Verifiable Trust Infrastructure, `docs/05-design-notes/vtc-events.md`), phase 9, decision 21.

## Changes from 0.1

An answer to an `anonymous` form is hidden only among the respondents issued the form's class credential, not among those who checked in (VTI-EVT-295). So a community now refuses every answer, with the appended code **`belowFloor`**, until the number of the form's class credentials it has issued reaches the floor — the community's crowd floor, never below 10 (VTI-EVT-296, VTI-CRD-053; Conformance item 3). It refuses before it verifies the attestation, so the attestation is not spent, and a respondent's agent **MAY** hold the answer and send it once [`vtc/events/feedback/show/0.3`](../../../show/0.3/spec.md) shows the count at the floor. The code is retryable.

The request and the response are unchanged and the code is appended, so this version declares `extends: "0.1"`. `0.1` remains published.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** (the community) **MUST**:

1. Accept the document from any signer — it is signed by a key made for it alone — and charge it to the bounds for senders without standing (VTI-EVT-299). **MUST NOT** take it from a key the community knows as a member's, a persona's or a guest's (VTI-EVT-295).
2. Answer `notFound` for a form that does not exist; refuse a form that is not `anonymous` (`notAnonymousForm`) or not `open` (`formNotOpen`).
3. Refuse with `belowFloor` while the number of the form's class credentials it has issued is below the form's floor (VTI-EVT-296, VTI-CRD-053), before it verifies or records the attestation, so that a held answer can be sent again with the same attestation.
4. Verify the attestation to the form's identity, under the form's class label, bound to the form, this task's name, the document's `id` and its signer, before anything else but item 3; refuse `attestationInvalid` or `attestationReplayed` as their meanings state.
5. Refuse `answerInvalid` as its meaning states; given `withdraw`, refuse `notAnswered` where the tag holds no answer.
6. Hold at most one answer per tag, replacing an earlier one, and delete it on `withdraw`; keep nothing that identifies a respondent, and **MUST NOT** show the tag to anyone (VTI-EVT-295).
7. Audit the answer by the form's reference alone, never its content or tag (VTI-EVT-299).

The retry class ([SPEC §7.3](/SPEC.md#73-specification-requirements) item 25) is `harmless`: the community holds at most one answer per tag, so a repeat leaves one answer.

## Authorization

**The holder of the form's class credential**, proven by a fresh attestation to the form's identity (VTI-EVT-295). The signer is a key made for this document and carries no standing.

## Definitions

`FeedbackAnswers`, `FeedbackPcsAttestation` — see [`feedback.schema.json`](../../../_shared/0.1/feedback.schema.json). **Tag** — the value an attestation carries, determined by the respondent's key and the form's identity.

## Request

The respondent (one-time key) (`issuer`) sends the community maintainer (`recipient`) a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### Example

```json
{
  "id": "urn:uuid:5f2d8c10-1a3b-4c5d-9e6f-000000000901",
  "type": "https://trusttasks.org/spec/vtc/events/feedback/anonymous/answer/0.2#request",
  "issuer": "did:key:z6MkpTHR8VNsBxYAAWHut2Geadd9jSwuBV8xRoAnwWsdvktH",
  "recipient": "did:example:community",
  "issuedAt": "2026-12-10T21:30:00Z",
  "payload": {
    "formId": "fbk_BuildNightDec10Form01",
    "answers": {
      "overall": 4,
      "again": true,
      "better": "More tables near the power sockets."
    },
    "attestation": {
      "suite": "pcs-bls12-381-v1",
      "attestation": "z3u2en7t5LR2WJQ2YcVPYa1XxYz8XoJ7v1q5pFh3pE6Kp6uJmKq9ZcN2",
      "tag": "zQ3shVc2UkAfJCdc1TR8E66J85h48P19mxcSvquTzPSnSqgxS",
      "classLabel": "feedback/fbk_BuildNightDec10Form01"
    }
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:key:z6MkpTHR8VNsBxYAAWHut2Geadd9jSwuBV8xRoAnwWsdvktH#z6MkpTHR8VNsBxYAAWHut2Geadd9jSwuBV8xRoAnwWsdvktH",
    "created": "2026-12-10T21:30:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z3ExampleProofValueNotReal"
  }
}
```

## Response

The community maintainer answers with a document of type `https://trusttasks.org/spec/vtc/events/feedback/anonymous/answer/0.2#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)), never a `#response` document.

### Example — answered

```json
{
  "id": "urn:uuid:5f2d8c10-1a3b-4c5d-9e6f-000000000902",
  "type": "https://trusttasks.org/spec/vtc/events/feedback/anonymous/answer/0.2#response",
  "issuer": "did:example:community",
  "recipient": "did:key:z6MkpTHR8VNsBxYAAWHut2Geadd9jSwuBV8xRoAnwWsdvktH",
  "issuedAt": "2026-12-10T21:30:00Z",
  "threadId": "urn:uuid:5f2d8c10-1a3b-4c5d-9e6f-000000000901",
  "payload": {
    "formId": "fbk_BuildNightDec10Form01",
    "answered": true
  }
}
```

## Security & Privacy

### Data carried

Answers, which may hold free text, and an attestation that names nobody; whether the tag holds an answer.

### Correlation

The community maintainer's identifier scope is public: it is addressed by the public DID its members already know it by. The signer is a key made for this document alone; the tag is unlinkable to the respondent's enrolment, to their check-in, and to their tags at other forms.

### Retention

**Durable** until the retention period: deleted no later than the community's retention period after the form closes, counts excepted (VTI-EVT-298).

### Consent/purpose

Learning how an event went from those who came, without learning more about them than the form's mode allows (VTI-EVT-292).
