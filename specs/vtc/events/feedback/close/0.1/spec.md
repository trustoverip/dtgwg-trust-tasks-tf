---
slug: vtc/events/feedback/close
version: '0.1'
title: "VTC Events — Feedback — Close"
summary: "An event's hosts close a feedback form: it takes no more answers, and its results can be read."
status: draft
targetFrameworkVersion: 0.6.0
category: governance
keywords:
- vtc
- events
- feedback
parties:
- role: "event host"
  requirement: REQUIRED
  member: issuer
  identifierScope: any
- role: "community maintainer"
  requirement: REQUIRED
  member: recipient
  identifierScope: public
proofRequirement:
  requirement: REQUIRED
  rationale: "Closing a form is a host's act; the request must be attributable after the transport has closed."
issuedAtRequirement:
  requirement: REQUIRED
  rationale: "Consequential, so SPEC §7.3 item 17 sets REQUIRED as the floor: a replay could only be absorbed inside a bounded window."
sideEffects:
  level: mutating
  rationale: "Closes the form and withdraws its outstanding notifications."
exposure:
  discloses: metadata
  ingests: metadata
  actsAsSubject: false
  rationale: "In: a form. Out: the form, closed."
retention:
  class: durable
  rationale: "The form is kept until the community's retention removes its answers (VTI-EVT-298)."
errorCodes:
- code: vtc/events/feedback/close:eventsOff
  meaning: "The community has events turned off (VTI-EVT-007)."
  retryable: false
- code: vtc/events/feedback/close:notFound
  meaning: "No form by this identifier exists, or the caller may not see it."
  retryable: false
- code: vtc/events/feedback/close:alreadyClosed
  meaning: "The form is closed."
  retryable: false
knownImplementations:
  - https://github.com/OpenVTC/verifiable-trust-infrastructure
related:
- vtc/events/feedback/create
- vtc/events/feedback/results
---

## Abstract

The **VTC Events — Feedback — Close** Trust Task closes a feedback form before its closing time, or one that never opened (VTI-EVT-293, 296). A closed form takes no answers; under `hostsOnly` and `anonymous` its results can be read only once it is closed (VTI-EVT-297).

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

It implements VTI-EVT-293, 296 and 299 of the VTI Community Events chapter; the design is recorded in the VTC events design note (Verifiable Trust Infrastructure, `docs/05-design-notes/vtc-events.md`), phase 9, decision 21.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** (the community) **MUST**:

1. Refuse a caller who is not a host of the event with `permissionDenied`, and refuse a member portal's delegated key (VTI-EVT-095); answer `notFound` for a form the caller may not see, and `alreadyClosed` for one closed already.
2. Close the form, whatever its state, and withdraw every `eventFeedback` notification it sent that has not lapsed (VTI-NTF-076).
3. Start the retention period of VTI-EVT-298 from the close.
4. Audit the close by the form's reference (VTI-EVT-299).

## Authorization

**A host of the event** (VTI-EVT-070). Never from a portal-held key (VTI-EVT-095).

## Definitions

`FeedbackForm` — see [`feedback.schema.json`](../../_shared/0.1/feedback.schema.json).

## Request

The event host (`issuer`) sends the community maintainer (`recipient`) a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### Example

```json
{
  "id": "urn:uuid:5f2d8c10-1a3b-4c5d-9e6f-000000000901",
  "type": "https://trusttasks.org/spec/vtc/events/feedback/close/0.1#request",
  "issuer": "did:example:mary",
  "recipient": "did:example:community",
  "issuedAt": "2026-12-10T21:30:00Z",
  "payload": {
    "formId": "fbk_BuildNightDec10Form01"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:example:mary#key-1",
    "created": "2026-12-10T21:30:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z3ExampleProofValueNotReal"
  }
}
```

## Response

The community maintainer answers with a document of type `https://trusttasks.org/spec/vtc/events/feedback/close/0.1#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)), never a `#response` document.

### Example — answered

```json
{
  "id": "urn:uuid:5f2d8c10-1a3b-4c5d-9e6f-000000000902",
  "type": "https://trusttasks.org/spec/vtc/events/feedback/close/0.1#response",
  "issuer": "did:example:community",
  "recipient": "did:example:mary",
  "issuedAt": "2026-12-10T21:30:00Z",
  "threadId": "urn:uuid:5f2d8c10-1a3b-4c5d-9e6f-000000000901",
  "payload": {
    "form": {
      "formId": "fbk_BuildNightDec10Form01",
      "eventId": "evt_BuildNightDecember10",
      "title": "Build Night — how did it go?",
      "questions": [
        {
          "questionId": "overall",
          "label": "How was the evening?",
          "kind": "rating",
          "scale": 5,
          "required": true
        },
        {
          "questionId": "again",
          "label": "Would you come again?",
          "kind": "boolean"
        },
        {
          "questionId": "better",
          "label": "What would make it better?",
          "kind": "text"
        }
      ],
      "mode": "hostsOnly",
      "state": "closed",
      "opensAt": "2026-12-10T21:00:00Z",
      "closesAt": "2026-12-17T21:00:00Z",
      "respondents": 24,
      "answers": 17
    }
  }
}
```

## Security & Privacy

### Data carried

A form; the form, closed.

### Correlation

The community maintainer's identifier scope is public: it is addressed by the public DID its members already know it by. Hosts are named by the identifiers they hold their membership under.

### Retention

**Durable** until the community's retention removes the answers (VTI-EVT-298).

### Consent/purpose

Learning how an event went from those who came, without learning more about them than the form's mode allows (VTI-EVT-292).
