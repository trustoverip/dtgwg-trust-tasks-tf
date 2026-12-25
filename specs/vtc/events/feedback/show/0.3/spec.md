---
slug: vtc/events/feedback/show
version: "0.3"
extends: "0.2"
title: "VTC Events — Feedback — Show"
summary: "A host or a respondent reads a feedback form, or an event's forms: its questions, mode and state, and to a respondent their own answer."
status: draft
targetFrameworkVersion: "0.8.0"
category: governance
keywords:
- vtc
- events
- feedback
parties:
- role: "reader"
  requirement: REQUIRED
  member: issuer
  identifierScope: any
- role: "community maintainer"
  requirement: REQUIRED
  member: recipient
  identifierScope: public
proofRequirement:
  requirement: REQUIRED
  rationale: "What the caller sees depends on who asks: a host's counts, a respondent's own answer."
issuedAtRequirement:
  requirement: REQUIRED
  rationale: "A read whose answer depends on who asks and when; a bounded window keeps a captured request from being replayed later."
sideEffects:
  level: none
  rationale: "Reads a form; changes nothing."
retryClass: none
exposure:
  discloses: metadata
  ingests: none
  actsAsSubject: false
  rationale: "In: a form or an event. Out: the forms, with counts to hosts and a respondent's own answer to them alone."
retention:
  class: transient
  rationale: "Nothing is stored."
errorCodes:
- code: vtc/events/feedback/show:eventsOff
  meaning: "The community has events turned off (VTI-EVT-007)."
  retryable: false
- code: vtc/events/feedback/show:notFound
  meaning: "No form or event by this identifier exists, or the caller may not see it (VTI-EVT-023, 294)."
  retryable: false
knownImplementations:
  - https://github.com/OpenVTC/verifiable-trust-infrastructure
related:
- vtc/events/feedback/create
- vtc/events/feedback/answer
- vtc/events/feedback/anonymous/answer
- vtc/events/feedback/enrol
---

## Abstract

The **VTC Events — Feedback — Show** Trust Task reads one feedback form, or every form of an event (VTI-EVT-294). It is the operation an `eventFeedback` notification opens (VTI-NTF-076), and how a registrant's agent finds a form on an `anonymous` event, which notifies nobody (VTI-EVT-293).

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.8.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

It implements VTI-EVT-293, 294 and 313 of the VTI Community Events chapter; the design is recorded in the VTC events design note (Verifiable Trust Infrastructure, `docs/05-design-notes/vtc-events.md`), phase 9, decision 21.

## Changes from 0.2

The form is now `vtc/events/feedback/_shared/0.3`'s, whose `anonymity` gains **`credentialsIssued`**: how many of an `anonymous` form's class credentials the community has issued (VTI-EVT-296). Conformance item 5 requires it on every open or closed `anonymous` form, to every reader of the form. An answer to such a form is hidden only among the respondents issued its credential, not among those who checked in, so the community takes no answer until that number reaches the floor ([`vtc/events/feedback/anonymous/answer/0.2`](../../anonymous/answer/0.2/spec.md)) and never shows the results of a form that closed below it ([`vtc/events/feedback/results/0.2`](../../results/0.2/spec.md)); a respondent's agent reads the count here to know when to send an answer it held. A form still below its check-in floor is shown to its hosts as `belowFloor`, as before.

The request and the error codes are unchanged and the member is optional, so this version declares `extends: "0.2"`. `0.2` remains published.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** (the community) **MUST**:

1. Show a form to its event's hosts and to its respondents (VTI-EVT-291); on an event whose roster is `anonymous`, show it to anyone the event's audience admits, since its respondents have no identifier the community could check. Answer `notFound` to anyone else, and for a form or event that does not exist.
2. Given `eventId`, answer every form of the event the caller may see, newest first; given `formId`, that form alone.
3. Show `respondents`, `answers` and `anonymity.checkedIn` to the event's hosts alone; show `answered`, and while the form is open `myAnswers`, to a respondent of an `identified` or `hostsOnly` form alone, and never another respondent's answer (VTI-EVT-294).
4. On an `anonymous` form, show in `anonymity` the community's verification key for class credentials and its deployment label, as `vtc/events/classes/show` answers them, beside the form's identity, class and floor (VTI-EVT-313): they are what a respondent's agent enrols for the form's class and attests under, and a respondent need hold no credential of the period to learn them.
5. On an `anonymous` form that is open or closed, show in `anonymity.credentialsIssued`, to every reader of the form, the number of the form's class credentials it has issued (VTI-EVT-296). A form whose number is below its floor takes no answer, and its hosts are shown that it is below the floor while it is; a form that closed below it never has results.
6. Accept a member portal's delegated key for this read (VTI-EVT-095).

## Authorization

**A host of the event, or a respondent** (VTI-EVT-291, 294); on an `anonymous` event, anyone its audience admits.

## Definitions

`FeedbackForm` — see [`feedback.schema.json`](../../_shared/0.3/feedback.schema.json).

## Request

The reader (`issuer`) sends the community maintainer (`recipient`) a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### Example

```json
{
  "id": "urn:uuid:5f2d8c10-1a3b-4c5d-9e6f-000000000901",
  "type": "https://trusttasks.org/spec/vtc/events/feedback/show/0.3#request",
  "issuer": "did:example:sam",
  "recipient": "did:example:community",
  "issuedAt": "2026-12-10T21:30:00Z",
  "payload": {
    "formId": "fbk_BuildNightDec10Form01"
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

The community maintainer answers with a document of type `https://trusttasks.org/spec/vtc/events/feedback/show/0.3#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)), never a `#response` document.

### Example — answered

```json
{
  "id": "urn:uuid:5f2d8c10-1a3b-4c5d-9e6f-000000000902",
  "type": "https://trusttasks.org/spec/vtc/events/feedback/show/0.3#response",
  "issuer": "did:example:community",
  "recipient": "did:example:sam",
  "issuedAt": "2026-12-10T21:30:00Z",
  "threadId": "urn:uuid:5f2d8c10-1a3b-4c5d-9e6f-000000000901",
  "payload": {
    "forms": [
      {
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
        "state": "open",
        "opensAt": "2026-12-10T21:00:00Z",
        "closesAt": "2026-12-17T21:00:00Z",
        "answered": true,
        "myAnswers": {
          "overall": 4,
          "again": true,
          "better": "More tables near the power sockets."
        }
      }
    ]
  }
}
```

## Security & Privacy

### Data carried

A form or an event; the forms as the caller may see them.

### Correlation

The community maintainer's identifier scope is public: it is addressed by the public DID its members already know it by. A respondent is the identifier their check-in was recorded under; on an `anonymous` event the read names no registration.

### Retention

**Transient**: nothing is stored.

### Consent/purpose

Learning how an event went from those who came, without learning more about them than the form's mode allows (VTI-EVT-292).
