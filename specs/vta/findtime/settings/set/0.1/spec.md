---
slug: vta/findtime/settings/set
version: "0.1"
title: "VTA Find Time — Settings — Set"
summary: "A client turns on or off, for one host, the VTA answering that host's requests to find a time for the principal from their calendar — one answer per candidate time and nothing else."
status: draft
targetFrameworkVersion: "0.6.0"
category: data-exchange
keywords:
  - calendar
  - events
  - vta
parties:
  - role: Client acting for the principal
    requirement: REQUIRED
    member: issuer
    identifierScope: pairwise
  - role: VTA (the invitee's own)
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: RECOMMENDED
  rationale: >-
    A change to the principal's own settings, normally carried by an authenticated transport between a client and its own VTA.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: >-
    Consequential, so SPEC §7.3 item 17 sets REQUIRED as the floor: a replay could only be absorbed inside a bounded window.
sideEffects:
  level: mutating
  rationale: >-
    The choice is kept until changed.
subjectPath: /contextId
exposure:
  discloses: none
  ingests: metadata
  actsAsSubject: false
  rationale: >-
    In: a context, a host, a choice and the contexts it counts. Out: the choice. To the host, while enabled: one answer per candidate time of each request the principal is invited to.
retention:
  class: durable
  rationale: >-
    The choice is kept until changed.
errorCodes:
  - code: vta/findtime/settings/set:syncOff
    meaning: "The context's `sync` is off, so the VTA holds no events to answer from (VTI-CAL-010)."
    retryable: false
  - code: vta/findtime/settings/set:contextUnknown
    meaning: "`alsoCount` names a context the VTA does not hold, or one the caller has no standing in."
    retryable: false
knownImplementations:
  - https://github.com/OpenVTC/verifiable-trust-infrastructure
related:
  - vta/findtime/settings/show
  - vta/findtime/invitee/answer
  - vta/calendar/polls/settings/set
---

## Abstract

The **VTA Find Time — Settings — Set** Trust Task: a client turns on or off, for one host, the VTA answering that host's requests to find a time for the principal from their calendar — one answer per candidate time and nothing else. It is part of finding a time with a person's contacts ([Events Hosted by a Person](https://trustoverip.github.io/dtgwg-vti-spec/), VTI-PEV-050 – VTI-PEV-063).

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

The design it implements is recorded in the VTC events design note (Verifiable Trust Infrastructure, `docs/05-design-notes/vtc-events.md`, decision 19).

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** **MUST**:

1. Validate the document per [SPEC §7.2](/SPEC.md#72-consumer-requirements).
2. Refuse with `permissionDenied` a caller without standing in `contextId`, and with `contextUnknown` an `alsoCount` naming a context the VTA does not hold or the caller lacks standing in.
3. Refuse with `syncOff` turning answering on in a context whose `sync` is off.
4. Keep the choice for the context and the host, and audit the change.
5. While enabled, answer the host's requests only as VTI-PEV-060 – VTI-PEV-062 state: learn of one only from a `findTime` notification, read and answer it as the invited identifier, compute each answer as VTI-CAL-064 states, state it as the agent's, send nothing but the answers, and stop once the principal answers themselves or the request closes.
6. When disabled, stop at once, leaving answers already given as they stand.

## Authorization

**Standing in the trust context** named, and in each context `alsoCount` names (VTI-PEV-060).

## Definitions

- `VtaFindTime*` — see [`findtime.schema.json`](../../../_shared/0.1/findtime.schema.json).

## Request

The sender sends a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

```json
{
  "id": "urn:uuid:7d1c9a2e-3f4b-4c5d-8e6f-0000000f0001",
  "type": "https://trusttasks.org/spec/vta/findtime/settings/set/0.1",
  "issuer": "did:key:z6MkWalletClient",
  "recipient": "did:web:vta.example",
  "issuedAt": "2026-11-30T09:00:00Z",
  "payload": {
    "contextId": "personal",
    "host": "did:webvh:QmHost:alice.example:persona",
    "enabled": true
  }
}
```

## Response

The recipient answers with a document of type `https://trusttasks.org/spec/vta/findtime/settings/set/0.1#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)), never a `#response` document.

```json
{
  "id": "urn:uuid:7d1c9a2e-3f4b-4c5d-8e6f-0000000f0002",
  "type": "https://trusttasks.org/spec/vta/findtime/settings/set/0.1#response",
  "issuer": "did:web:vta.example",
  "recipient": "did:key:z6MkWalletClient",
  "issuedAt": "2026-11-30T09:00:01Z",
  "threadId": "urn:uuid:7d1c9a2e-3f4b-4c5d-8e6f-0000000f0001",
  "payload": {
    "choice": {
      "contextId": "personal",
      "host": "did:webvh:QmHost:alice.example:persona",
      "enabled": true,
      "updatedAt": "2026-11-30T09:00:01Z"
    }
  }
}
```

## Security & Privacy

### Data carried

In: a context, a host, a choice and the contexts it counts. Out: the choice. To the host, while enabled: one answer per candidate time of each request the principal is invited to.

### Correlation

The host answers only the identifier its request names, and the invitee's agent reads and answers only as that identifier (VTI-PEV-052, VTI-PEV-061), so no other identifier of the invitee is linked to the request. What leaves an invitee's agent is one answer per candidate time, never an interval or the entry that made a time busy (VTI-PEV-062, VTI-CAL-066).

### Retention

The choice is kept until changed.

### Consent/purpose

Invitees are only the contacts the principal names (VTI-PEV-051); an invitee's agent answers only where its principal chose so for that host, and the principal's own answer always wins (VTI-PEV-054, VTI-PEV-060).
