---
slug: vta/calendar/agenda/remove
version: '0.1'
title: "VTA Calendar — Agenda — Remove"
summary: "A client takes a session off the principal's personal agenda, releasing its seat at the community where one is held."
status: draft
targetFrameworkVersion: 0.6.0
category: data-exchange
keywords:
- calendar
- events
- sessions
- vta
parties:
- role: "Client acting for the principal"
  requirement: REQUIRED
  member: issuer
  identifierScope: pairwise
- role: "VTA"
  requirement: REQUIRED
  member: recipient
proofRequirement:
  requirement: RECOMMENDED
  rationale: "A change to the principal's own calendar, normally carried by an authenticated transport between a client and its own VTA."
issuedAtRequirement:
  requirement: REQUIRED
  rationale: "The task changes a record, and may release a seat, so the VTA must be able to place the request in a bounded window to absorb a repeat (SPEC §7.2 item 11)."
sideEffects:
  level: mutating
  rationale: "Removes the agenda item; releases a held seat unless asked not to."
subjectPath: /contextId
exposure:
  discloses: metadata
  ingests: metadata
  actsAsSubject: false
  rationale: "In: a session. Out: that it was removed. To the community: a seat release where one is held, and nothing else."
retention:
  class: transient
  rationale: "The item is deleted."
errorCodes:
- code: vta/calendar/agenda/remove:contextUnknown
  meaning: "`contextId` is not a context the VTA holds, or the caller has no standing in it."
  retryable: false
- code: vta/calendar/agenda/remove:syncOff
  meaning: "The context's `sync` is off, so the VTA reads no events for it (VTI-CAL-010)."
  retryable: false
- code: vta/calendar/agenda/remove:notFound
  meaning: "The session is not on the principal's agenda in this context."
  retryable: false
- code: vta/calendar/agenda/remove:communityUnreachable
  meaning: "The community did not answer in time; nothing was changed at the VTA. Retry."
  retryable: true
- code: vta/calendar/agenda/remove:communityRefused
  meaning: "The community refused the seat request; details carry its error code unchanged (VTI-CAL-083). Nothing was changed at the VTA."
  retryable: false
knownImplementations:
  - https://github.com/OpenVTC/verifiable-trust-infrastructure
related:
- vta/calendar/agenda/add
- vtc/events/sessions/seats/release
---

## Abstract

The **VTA Calendar — Agenda — Remove** Trust Task takes a session off the principal's personal agenda (VTI-CAL-080, 083). Where the principal holds a seat, the VTA releases it as the identifier the registration was made by — or, on an `anonymous` event, makes the signed release and returns it for the client to send — unless `keepSeat` says otherwise.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

It implements VTI-CAL-080 and 083 of the VTI Member's Calendar chapter (The personal agenda); the design is recorded in the VTC events design note (Verifiable Trust Infrastructure, `docs/05-design-notes/vtc-events.md`), phase 9, decisions 22 – 23.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** (the VTA) **MUST**:

1. Refuse a caller without standing in `contextId` with `permissionDenied`, a context the VTA does not hold (`contextUnknown`), and a session not on the agenda (`notFound`).
2. Where a seat is `held` and `keepSeat` is not true, release it with vtc/events/sessions/seats/release signed as the identifier the registration was made by; on a community's refusal remove nothing and answer `communityRefused`. On an `anonymous` event, make the release with the attestation operation `seatRelease` and return it as `document`.
3. Delete the item, and audit a seat it releases by the session's reference (VTI-CAL-084).

## Authorization

**A party with authority in the context.**

## Definitions

`VtaCalendarContextId`, `VtaCalendarDid` — see [`calendar.schema.json`](../../../_shared/0.4/calendar.schema.json).

## Request

The Client acting for the principal (`issuer`) sends the VTA (`recipient`) a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### Example

```json
{
  "id": "urn:uuid:7a3e9c20-4b1d-4e6f-8a2c-375025000001",
  "type": "https://trusttasks.org/spec/vta/calendar/agenda/remove/0.1#request",
  "issuer": "did:example:carol-client",
  "recipient": "did:example:vta",
  "issuedAt": "2026-12-08T18:00:00Z",
  "payload": {
    "contextId": "ctx-riverside",
    "community": "did:example:community",
    "eventId": "evt_SummitDecember2026Day1",
    "sessionId": "ses_RustWorkshopRoomB001"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:example:carol-client#key-1",
    "created": "2026-12-08T18:00:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z3ExampleProofValueNotReal"
  }
}
```

## Response

The VTA answers with a document of type `https://trusttasks.org/spec/vta/calendar/agenda/remove/0.1#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)), never a `#response` document.

### Example — answered

```json
{
  "id": "urn:uuid:7a3e9c20-4b1d-4e6f-8a2c-375025900001",
  "type": "https://trusttasks.org/spec/vta/calendar/agenda/remove/0.1#response",
  "issuer": "did:example:vta",
  "recipient": "did:example:carol-client",
  "issuedAt": "2026-12-08T18:00:00Z",
  "threadId": "urn:uuid:7a3e9c20-4b1d-4e6f-8a2c-375025000001",
  "payload": {
    "removed": true,
    "seatReleased": true
  }
}
```

## Security & Privacy

### Data carried

A session; that it was removed.

### Correlation

A seat release is signed as the identifier the registration was made by, or on an `anonymous` event by a key made for it alone.

### Retention

**Transient**: the item is deleted.

### Consent/purpose

Letting go of a plan, and of a seat someone else could use.
