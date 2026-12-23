---
slug: vtc/events/feedback/results
version: "0.2"
extends: "0.1"
title: "VTC Events — Feedback — Results"
summary: "An event's hosts read a feedback form's results: counts per answer and the text answers, named only on an identified form."
status: draft
targetFrameworkVersion: "0.8.0"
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
  rationale: "Results are shown to the event's hosts alone (VTI-EVT-297)."
issuedAtRequirement:
  requirement: REQUIRED
  rationale: "A read whose answer depends on who asks and when; a bounded window keeps a captured request from being replayed later."
sideEffects:
  level: none
  rationale: "Reads the results; changes nothing."
retryClass: none
exposure:
  discloses: metadata
  ingests: none
  actsAsSubject: false
  rationale: "Out: counts and text answers, which may be personal; respondents only on an identified form."
retention:
  class: transient
  rationale: "Nothing is stored."
errorCodes:
- code: vtc/events/feedback/results:eventsOff
  meaning: "The community has events turned off (VTI-EVT-007)."
  retryable: false
- code: vtc/events/feedback/results:notFound
  meaning: "No form by this identifier exists, or the caller may not see it."
  retryable: false
- code: vtc/events/feedback/results:resultsWithheld
  meaning: "The form is `hostsOnly` or `anonymous` and not yet closed: its results are shown only once it closes (VTI-EVT-297)."
  retryable: false
knownImplementations:
  - https://github.com/OpenVTC/verifiable-trust-infrastructure
related:
- vtc/events/feedback/close
- vtc/events/feedback/show
---

## Abstract

The **VTC Events — Feedback — Results** Trust Task reads a feedback form's results (VTI-EVT-297): for each `choice`, `boolean` and rating question the number of each answer, and the text answers, each without its respondent unless the form is `identified`.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.8.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

It implements VTI-EVT-297 and 298 of the VTI Community Events chapter; the design is recorded in the VTC events design note (Verifiable Trust Infrastructure, `docs/05-design-notes/vtc-events.md`), phase 9, decision 21.

## Changes from 0.1

A community **MUST NOT** show the results of an `anonymous` form that closed with fewer of its class credentials issued than its floor (VTI-EVT-296, VTI-CRD-053): an answer there was hidden among too few respondents. Conformance item 2 refuses such a form with `resultsWithheld`, now and after it closes, and [`vtc/events/feedback/show/0.3`](../../show/0.3/spec.md) shows the count. The request, the response and the error codes are unchanged, so this version declares `extends: "0.1"`. `0.1` remains published.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** (the community) **MUST**:

1. Refuse a caller who is not a host of the event with `permissionDenied`; answer `notFound` for a form the caller may not see.
2. Refuse a `hostsOnly` or `anonymous` form that is not closed with `resultsWithheld` (VTI-EVT-297), and an `anonymous` form that closed with fewer of its class credentials issued than its floor with `resultsWithheld` for good (VTI-EVT-296, VTI-CRD-053).
3. Answer counts for every `choice`, `boolean` and `rating` question, and the text answers for every `text` question, naming each text answer's respondent only on an `identified` form, and ordering them, on a `hostsOnly` or `anonymous` form, in an order that does not follow their arrival (VTI-EVT-297).
4. After the answers are deleted on the retention schedule, answer the counts alone with `answersDeleted` (VTI-EVT-298).
5. Accept a member portal's delegated key for this read only where the community allows hosts' reads through it (VTI-EVT-095).

## Authorization

**A host of the event** (VTI-EVT-070).

## Definitions

`FeedbackResults` — see [`feedback.schema.json`](../../_shared/0.1/feedback.schema.json).

## Request

The event host (`issuer`) sends the community maintainer (`recipient`) a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### Example

```json
{
  "id": "urn:uuid:5f2d8c10-1a3b-4c5d-9e6f-000000000901",
  "type": "https://trusttasks.org/spec/vtc/events/feedback/results/0.2#request",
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

The community maintainer answers with a document of type `https://trusttasks.org/spec/vtc/events/feedback/results/0.2#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)), never a `#response` document.

### Example — answered

```json
{
  "id": "urn:uuid:5f2d8c10-1a3b-4c5d-9e6f-000000000902",
  "type": "https://trusttasks.org/spec/vtc/events/feedback/results/0.2#response",
  "issuer": "did:example:community",
  "recipient": "did:example:mary",
  "issuedAt": "2026-12-10T21:30:00Z",
  "threadId": "urn:uuid:5f2d8c10-1a3b-4c5d-9e6f-000000000901",
  "payload": {
    "results": {
      "formId": "fbk_BuildNightDec10Form01",
      "state": "closed",
      "answers": 17,
      "respondents": 24,
      "questions": [
        {
          "questionId": "overall",
          "answered": 17,
          "counts": {
            "3": 2,
            "4": 8,
            "5": 7
          }
        },
        {
          "questionId": "again",
          "answered": 15,
          "counts": {
            "true": 14,
            "false": 1
          }
        },
        {
          "questionId": "better",
          "answered": 2,
          "texts": [
            {
              "text": "More tables near the power sockets."
            },
            {
              "text": "Start half an hour later."
            }
          ]
        }
      ]
    }
  }
}
```

## Security & Privacy

### Data carried

A form; its counts and text answers, with respondents only on an `identified` form.

### Correlation

The community maintainer's identifier scope is public: it is addressed by the public DID its members already know it by. Text answers may identify their writer by what they say; the community never adds a name to them unless the form is `identified`.

### Retention

**Transient**: nothing is stored; the results are deleted with the answers (VTI-EVT-298).

### Consent/purpose

Learning how an event went from those who came, without learning more about them than the form's mode allows (VTI-EVT-292).
