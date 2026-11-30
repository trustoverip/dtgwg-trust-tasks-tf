---
slug: vtc/events/feedback/create
version: '0.1'
title: "VTC Events — Feedback — Create"
summary: "An event's hosts make a feedback form, put after the event to those who checked in, in a mode fixed now: identified, hosts only, or anonymous."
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
  rationale: "Making a form is a host's act; the request must be attributable after the transport has closed."
issuedAtRequirement:
  requirement: REQUIRED
  rationale: "Consequential, so SPEC §7.3 item 17 sets REQUIRED as the floor: a replay could only be absorbed inside a bounded window."
sideEffects:
  level: mutating
  rationale: "Stores the form; it opens when the event ends."
exposure:
  discloses: metadata
  ingests: metadata
  actsAsSubject: false
  rationale: "In: the form's questions and mode. Out: the form."
retention:
  class: durable
  rationale: "A form is kept until it closes, and its answers until the community's retention removes them (VTI-EVT-298)."
errorCodes:
- code: vtc/events/feedback/create:eventsOff
  meaning: "The community has events turned off (VTI-EVT-007)."
  retryable: false
- code: vtc/events/feedback/create:notFound
  meaning: "No event by this identifier exists, or the caller may not see it (VTI-EVT-023)."
  retryable: false
- code: vtc/events/feedback/create:eventCancelled
  meaning: "The event is cancelled: nobody will check in to it."
  retryable: false
- code: vtc/events/feedback/create:occurrenceUnknown
  meaning: "`occurrence` names no occurrence of the event, or the event is not a series."
  retryable: false
- code: vtc/events/feedback/create:questionsInvalid
  meaning: "A question is malformed: `choices` or `scale` missing or present against its kind, or a `questionId` named twice. Details name it."
  retryable: false
- code: vtc/events/feedback/create:anonymityUnavailable
  meaning: "`mode` is `anonymous` and the community runs no predicate credential system for its members (VTI-EVT-292)."
  retryable: false
- code: vtc/events/feedback/create:closesAtInvalid
  meaning: "`closesAt` is before the event or occurrence ends, or more than 30 days after it (VTI-EVT-293)."
  retryable: false
knownImplementations:
  - https://github.com/OpenVTC/verifiable-trust-infrastructure
related:
- vtc/events/feedback/show
- vtc/events/feedback/close
- vtc/events/feedback/results
- vtc/events/registrations/register
---

## Abstract

The **VTC Events — Feedback — Create** Trust Task makes a feedback form for an event, or for one occurrence of a series (VTI-EVT-290). The form opens when what it is for ends, is put to those with a recorded check-in (VTI-EVT-291), and is answered in a mode fixed now (VTI-EVT-292): `identified`, `hostsOnly` or `anonymous`.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

It implements VTI-EVT-290, 292 and 293 of the VTI Community Events chapter; the design is recorded in the VTC events design note (Verifiable Trust Infrastructure, `docs/05-design-notes/vtc-events.md`), phase 9, decision 21.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** (the community) **MUST**:

1. Refuse a caller who is not a host of the event (VTI-EVT-070) with `permissionDenied`, and refuse a document signed by a member portal's delegated key (VTI-EVT-095); answer `notFound` for an event the caller may not see.
2. Refuse a cancelled event (`eventCancelled`), an `occurrence` the event does not have (`occurrenceUnknown`), malformed questions (`questionsInvalid`) and a `closesAt` before the end or more than 30 days after it (`closesAtInvalid`).
3. Take an absent `mode` as `anonymous` where the community runs a predicate credential system for its members (VTI-EVT-210) and `hostsOnly` where it does not; refuse `anonymous` where it does not with `anonymityUnavailable` (VTI-EVT-292).
4. For an `anonymous` form, make it an identity of its own in the predicate credential system, used for this form alone, and answer it in `anonymity` with the form's class label and the community's floor (VTI-EVT-295, 296).
5. Store the form `waiting`, with `closesAt` defaulting to 7 days after the end, and fix `mode` for its life.
6. Audit the form by reference (VTI-EVT-299).

Nothing this task records confers authority (VTI-EVT-002).

## Authorization

**A host of the event** (VTI-EVT-070). Never from a portal-held key (VTI-EVT-095). The proof establishes who asked, never that they may ([SPEC §7.2](/SPEC.md#72-consumer-requirements) item 10).

## Definitions

`FeedbackQuestion`, `FeedbackMode`, `FeedbackForm` — see [`feedback.schema.json`](../../_shared/0.1/feedback.schema.json). `EventId`, `LocalDateTime` — see [`event.schema.json`](../../../_shared/0.5/event.schema.json).

## Request

The event host (`issuer`) sends the community maintainer (`recipient`) a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### Example

```json
{
  "id": "urn:uuid:5f2d8c10-1a3b-4c5d-9e6f-000000000901",
  "type": "https://trusttasks.org/spec/vtc/events/feedback/create/0.1#request",
  "issuer": "did:example:mary",
  "recipient": "did:example:community",
  "issuedAt": "2026-12-10T21:30:00Z",
  "payload": {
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
    ]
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

The community maintainer answers with a document of type `https://trusttasks.org/spec/vtc/events/feedback/create/0.1#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)), never a `#response` document.

### Example — answered

```json
{
  "id": "urn:uuid:5f2d8c10-1a3b-4c5d-9e6f-000000000902",
  "type": "https://trusttasks.org/spec/vtc/events/feedback/create/0.1#response",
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
      "mode": "anonymous",
      "state": "waiting",
      "opensAt": "2026-12-10T21:00:00Z",
      "closesAt": "2026-12-17T21:00:00Z",
      "anonymity": {
        "suite": "pcs-bls12-381-v1",
        "pcsIdentity": "zQ3shp7vxH1Vxk3m8fQe3N6J5kR9cA2wYb4LtZu7pDs1Xq9gE",
        "classLabel": "feedback/fbk_BuildNightDec10Form01",
        "floor": 10,
        "checkedIn": 24
      }
    }
  }
}
```

## Security & Privacy

### Data carried

An event, questions, a mode and a closing time; the form.

### Correlation

The community maintainer's identifier scope is public: it is addressed by the public DID its members already know it by. Hosts are named by the identifiers they hold their membership under.

### Retention

**Durable** until the form closes; its answers until the community's retention removes them (VTI-EVT-298).

### Consent/purpose

Learning how an event went from those who came, without learning more about them than the form's mode allows (VTI-EVT-292).
