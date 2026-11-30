---
slug: vtc/events/feedback/answer
version: '0.1'
title: "VTC Events — Feedback — Answer"
summary: "A respondent who checked in answers an identified or hosts-only feedback form, changes their answer, or withdraws it."
status: draft
targetFrameworkVersion: 0.6.0
category: governance
keywords:
- vtc
- events
- feedback
parties:
- role: "respondent"
  requirement: REQUIRED
  member: issuer
  identifierScope: any
- role: "community maintainer"
  requirement: REQUIRED
  member: recipient
  identifierScope: public
proofRequirement:
  requirement: REQUIRED
  rationale: "The answer is held as the respondent's: one per respondent, changed or withdrawn only by them (VTI-EVT-291)."
issuedAtRequirement:
  requirement: REQUIRED
  rationale: "Consequential, so SPEC §7.3 item 17 sets REQUIRED as the floor: a replay could only be absorbed inside a bounded window."
sideEffects:
  level: mutating
  rationale: "Stores, replaces or deletes the respondent's one answer."
exposure:
  discloses: metadata
  ingests: personal
  actsAsSubject: false
  rationale: "In: the respondent's answers, which may be free text. Out: whether the form holds an answer from them."
retention:
  class: durable
  rationale: "Answers are deleted no later than the community's retention period after the form closes (VTI-EVT-298)."
errorCodes:
- code: vtc/events/feedback/answer:eventsOff
  meaning: "The community has events turned off (VTI-EVT-007)."
  retryable: false
- code: vtc/events/feedback/answer:notFound
  meaning: "No form by this identifier exists, or the caller may not see it (VTI-EVT-294)."
  retryable: false
- code: vtc/events/feedback/answer:anonymousForm
  meaning: "The form is `anonymous`: answer it with vtc/events/feedback/anonymous/answer."
  retryable: false
- code: vtc/events/feedback/answer:notRespondent
  meaning: "The caller has no recorded check-in for what the form is for (VTI-EVT-291)."
  retryable: false
- code: vtc/events/feedback/answer:formNotOpen
  meaning: "The form is waiting, below its floor, or closed (VTI-EVT-293)."
  retryable: false
- code: vtc/events/feedback/answer:answerInvalid
  meaning: "An answer names a question the form does not have, does not fit its question's kind, choices or scale, or a required question is unanswered. Details name it."
  retryable: false
- code: vtc/events/feedback/answer:notAnswered
  meaning: "`withdraw` asked for, and the caller holds no answer to withdraw."
  retryable: false
knownImplementations:
  - https://github.com/OpenVTC/verifiable-trust-infrastructure
related:
- vtc/events/feedback/show
- vtc/events/feedback/anonymous/answer
- vtc/events/feedback/results
---

## Abstract

The **VTC Events — Feedback — Answer** Trust Task answers a feedback form whose mode is `identified` or `hostsOnly`, signed as the identifier the respondent's check-in was recorded under (VTI-EVT-291). A later answer replaces the earlier one; `withdraw` deletes it.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

It implements VTI-EVT-291 – 294, 298 and 299 of the VTI Community Events chapter; the design is recorded in the VTC events design note (Verifiable Trust Infrastructure, `docs/05-design-notes/vtc-events.md`), phase 9, decision 21.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** (the community) **MUST**:

1. Answer `notFound` for a form the caller may not see; refuse an `anonymous` form with `anonymousForm` — its answers name nobody (VTI-EVT-295).
2. Refuse a caller with no recorded check-in for what the form is for (`notRespondent`) — a member by the identifier they hold their membership under, a persona or a guest by its own identifier — and a form that is not `open` (`formNotOpen`) (VTI-EVT-291, 293).
3. Refuse `answerInvalid` as its meaning states; given `withdraw`, refuse `notAnswered` where the caller holds no answer.
4. Hold at most one answer per respondent, replacing an earlier one, and delete it on `withdraw`; under `hostsOnly`, hold who gave it only for that, and never disclose it (VTI-EVT-292).
5. Lapse the respondent's `eventFeedback` notification once they answer (VTI-NTF-076).
6. Accept a member portal's delegated key (VTI-EVT-095); charge a guest's answer to the bounds for senders without standing (VTI-EVT-299).
7. Audit the answer by the form's reference alone, never its content, and under `hostsOnly` never its respondent (VTI-EVT-299).

## Authorization

**A respondent**: a party with a recorded check-in for what the form is for, signing as the identifier it was recorded under (VTI-EVT-291).

## Definitions

`FeedbackAnswers` — see [`feedback.schema.json`](../../_shared/0.1/feedback.schema.json).

## Request

The respondent (`issuer`) sends the community maintainer (`recipient`) a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### Example

```json
{
  "id": "urn:uuid:5f2d8c10-1a3b-4c5d-9e6f-000000000901",
  "type": "https://trusttasks.org/spec/vtc/events/feedback/answer/0.1#request",
  "issuer": "did:example:sam",
  "recipient": "did:example:community",
  "issuedAt": "2026-12-10T21:30:00Z",
  "payload": {
    "formId": "fbk_BuildNightDec10Form01",
    "answers": {
      "overall": 4,
      "again": true,
      "better": "More tables near the power sockets."
    }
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

The community maintainer answers with a document of type `https://trusttasks.org/spec/vtc/events/feedback/answer/0.1#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)), never a `#response` document.

### Example — answered

```json
{
  "id": "urn:uuid:5f2d8c10-1a3b-4c5d-9e6f-000000000902",
  "type": "https://trusttasks.org/spec/vtc/events/feedback/answer/0.1#response",
  "issuer": "did:example:community",
  "recipient": "did:example:sam",
  "issuedAt": "2026-12-10T21:30:00Z",
  "threadId": "urn:uuid:5f2d8c10-1a3b-4c5d-9e6f-000000000901",
  "payload": {
    "formId": "fbk_BuildNightDec10Form01",
    "answered": true,
    "answeredAt": "2026-12-10T21:30:01Z"
  }
}
```

## Security & Privacy

### Data carried

A form and the respondent's answers, which may hold free text; whether an answer is held.

### Correlation

The community maintainer's identifier scope is public: it is addressed by the public DID its members already know it by. The respondent signs as the identifier their check-in was recorded under; under `hostsOnly` the community never discloses that link.

### Retention

**Durable** until the retention period: deleted no later than the community's retention period after the form closes, counts excepted (VTI-EVT-298).

### Consent/purpose

Learning how an event went from those who came, without learning more about them than the form's mode allows (VTI-EVT-292).
