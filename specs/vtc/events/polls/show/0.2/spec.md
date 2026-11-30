---
slug: vtc/events/polls/show
version: '0.2'
title: VTC Events — Polls — Show
summary: 'Read a scheduling poll: its times, the counts for each, who answered what where the poll''s voters setting admits the caller, and the caller''s own answers with whether they or their agent gave them.'
status: draft
targetFrameworkVersion: 0.6.0
category: governance
keywords:
- vtc
- events
- calendar
parties:
- role: member or calendar runner
  requirement: REQUIRED
  member: issuer
  identifierScope: any
- role: community maintainer
  requirement: REQUIRED
  member: recipient
  identifierScope: public
proofRequirement:
  requirement: REQUIRED
  rationale: 'What the caller may do or see depends on who asks; the request must be attributable after the transport has closed.'
sideEffects:
  level: none
  rationale: 'Reads a poll; persists nothing.'
exposure:
  discloses: metadata
  ingests: none
  actsAsSubject: false
  rationale: 'Discloses counts, and answerers by entry only where the voters setting admits the caller.'
retention:
  class: transient
  rationale: 'A read.'
errorCodes:
- code: vtc/events/polls/show:notFound
  meaning: "No poll by this identifier exists, or the caller may not see it (VTI-EVT-023)."
  retryable: false
knownImplementations:
  - https://github.com/OpenVTC/verifiable-trust-infrastructure
related:
- vtc/events/polls/answer
---

## Abstract

The **VTC Events — Polls — Show** Trust Task reads a poll with its counts. Who answered what is shown only as the poll's voters setting allows (VTI-EVT-271); a member always sees their own answers, and whether they or their agent gave them (VTI-EVT-275).

Version 0.2 adds `myAnswersBy`, so that a member's agent answering from the member's calendar (VTI-CAL-062 – 066) can tell whether the member has answered the poll themselves, and stop (VTI-EVT-276).

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

The design it implements is recorded in the VTC events design note (Verifiable Trust Infrastructure, `docs/05-design-notes/vtc-events.md`), phase 6 and decision 19.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** (the community) **MUST**:

1. Answer `vtc/events/polls/show:notFound` alike for a poll that does not exist and one the caller may not see — a poll is seen by its creator, the hosts of its calendar, and the members its audience admits (VTI-EVT-270).
2. Answer every reader the counts for each time; answer who answered what only as the poll's `voters` setting admits the reader: `visible`, everyone who may see the poll; `hostsOnly`, its creator and the hosts of its calendar; `hidden`, nobody (VTI-EVT-271).
3. Answer the caller's own answers to them whatever the setting, with `myAnswersBy` stating whether the member or their agent gave them (VTI-EVT-275).
4. Never answer anyone but the member who answered whether an answer was the member's or their agent's: the counts and `voters` treat both alike.

Nothing this task records confers authority (VTI-EVT-002).

## Authorization

**Standing to see the poll** (VTI-EVT-270). A member's read — or their agent's, signed as the identifier the member holds their membership under (VTI-CAL-063): a portal holding a key the member authorized for `vtc/events` **MAY** sign it (VTI-EVT-095). The proof establishes who asked, never that they may ([SPEC §7.2](/SPEC.md#72-consumer-requirements) item 10).

## Definitions

The shared definitions this task uses are in the schemas its [`payload.schema.json`](payload.schema.json) references.

## Request

The member or calendar runner (`issuer`) sends the community maintainer (`recipient`) a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### Example

```json
{
  "id": "urn:uuid:7d1e9a40-6c2b-4e5f-8a9b-000000000601",
  "type": "https://trusttasks.org/spec/vtc/events/polls/show/0.2#request",
  "issuer": "did:example:mary",
  "recipient": "did:example:community",
  "issuedAt": "2026-12-05T10:40:00Z",
  "payload": {
    "pollId": "pol_AGM2026TimesPoll01"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:example:mary#key-1",
    "created": "2026-12-05T10:40:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z3ExampleProofValueNotReal"
  }
}
```

## Response

The community maintainer answers with a document of type `https://trusttasks.org/spec/vtc/events/polls/show/0.2#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)), never a `#response` document.

### Example — answered

```json
{
  "id": "urn:uuid:7d1e9a40-6c2b-4e5f-8a9b-000000000602",
  "type": "https://trusttasks.org/spec/vtc/events/polls/show/0.2#response",
  "issuer": "did:example:community",
  "recipient": "did:example:mary",
  "issuedAt": "2026-12-05T10:40:01Z",
  "threadId": "urn:uuid:7d1e9a40-6c2b-4e5f-8a9b-000000000601",
  "payload": {
    "poll": {
      "pollId": "pol_AGM2026TimesPoll01",
      "calendarId": "cal_HarbourRowingMain",
      "title": "AGM 2026",
      "slots": [
        {
          "slotId": "sat-5",
          "when": {
            "start": "2026-12-05T10:00:00",
            "timeZone": "Europe/London",
            "duration": "PT3H"
          }
        },
        {
          "slotId": "sun-6",
          "when": {
            "start": "2026-12-06T14:00:00",
            "timeZone": "Europe/London",
            "duration": "PT3H"
          }
        }
      ],
      "audience": {
        "scope": "members"
      },
      "voters": "hidden",
      "state": "open",
      "createdAt": "2026-11-20T09:00:00Z"
    },
    "tallies": [
      {
        "slotId": "sat-5",
        "yes": 22,
        "ifNeedBe": 6,
        "no": 3
      },
      {
        "slotId": "sun-6",
        "yes": 14,
        "ifNeedBe": 9,
        "no": 8
      }
    ],
    "myAnswers": {
      "sat-5": "yes",
      "sun-6": "ifNeedBe"
    },
    "myAnswersBy": "agent"
  }
}
```

## Security & Privacy

### Data carried

A poll; its counts and, as permitted, its answers.

### Correlation

The community maintainer's identifier scope is public: it is addressed by the public DID its members already know it by. Members are named by their community-scoped `entryId`, never by DID.

### Retention

Nothing beyond the audit record of the request.

### Consent/purpose

Seeing which time suits most. Whether an answer was the agent's is told to the member alone, since letting an agent answer says something about how the member keeps their calendar.
