---
slug: vta/findtime/settings/show
version: "0.1"
title: "VTA Find Time — Settings — Show"
summary: "A client reads, for one trust context, the hosts whose requests to find a time the VTA may answer for the principal."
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
    A read by the principal's own client.
issuedAtRequirement:
  requirement: RECOMMENDED
  rationale: >-
    A read; a repeat changes nothing.
sideEffects:
  level: none
  rationale: >-
    Reads the choices.
subjectPath: /contextId
exposure:
  discloses: none
  ingests: none
  actsAsSubject: false
  rationale: >-
    Out: the choices held for the context.
retention:
  class: transient
  rationale: >-
    Nothing is kept.
errorCodes: []
knownImplementations:
  - https://github.com/OpenVTC/verifiable-trust-infrastructure
related:
  - vta/findtime/settings/set
---

## Abstract

The **VTA Find Time — Settings — Show** Trust Task: a client reads, for one trust context, the hosts whose requests to find a time the VTA may answer for the principal. It is part of finding a time with a person's contacts ([Events Hosted by a Person](https://trustoverip.github.io/dtgwg-vti-spec/), VTI-PEV-050 – VTI-PEV-063).

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

The design it implements is recorded in the VTC events design note (Verifiable Trust Infrastructure, `docs/05-design-notes/vtc-events.md`, decision 19).

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** **MUST**:

1. Validate the document per [SPEC §7.2](/SPEC.md#72-consumer-requirements).
2. Refuse with `permissionDenied` a caller without standing in `contextId`.
3. Answer every choice held for the context, enabled or not.

## Authorization

**Standing in the trust context** (VTI-PEV-060).

## Definitions

- `VtaFindTime*` — see [`findtime.schema.json`](../../../_shared/0.1/findtime.schema.json).

## Request

The sender sends a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

```json
{
  "id": "urn:uuid:7d1c9a2e-3f4b-4c5d-8e6f-0000000f0001",
  "type": "https://trusttasks.org/spec/vta/findtime/settings/show/0.1",
  "issuer": "did:key:z6MkWalletClient",
  "recipient": "did:web:vta.example",
  "issuedAt": "2026-11-30T09:00:00Z",
  "payload": {
    "contextId": "personal"
  }
}
```

## Response

The recipient answers with a document of type `https://trusttasks.org/spec/vta/findtime/settings/show/0.1#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)), never a `#response` document.

```json
{
  "id": "urn:uuid:7d1c9a2e-3f4b-4c5d-8e6f-0000000f0002",
  "type": "https://trusttasks.org/spec/vta/findtime/settings/show/0.1#response",
  "issuer": "did:web:vta.example",
  "recipient": "did:key:z6MkWalletClient",
  "issuedAt": "2026-11-30T09:00:01Z",
  "threadId": "urn:uuid:7d1c9a2e-3f4b-4c5d-8e6f-0000000f0001",
  "payload": {
    "choices": [
      {
        "contextId": "personal",
        "host": "did:webvh:QmHost:alice.example:persona",
        "enabled": true,
        "updatedAt": "2026-11-30T09:00:01Z"
      }
    ]
  }
}
```

## Security & Privacy

### Data carried

Out: the choices held for the context.

### Correlation

The host answers only the identifier its request names, and the invitee's agent reads and answers only as that identifier (VTI-PEV-052, VTI-PEV-061), so no other identifier of the invitee is linked to the request. What leaves an invitee's agent is one answer per candidate time, never an interval or the entry that made a time busy (VTI-PEV-062, VTI-CAL-066).

### Retention

Nothing is kept.

### Consent/purpose

Invitees are only the contacts the principal names (VTI-PEV-051); an invitee's agent answers only where its principal chose so for that host, and the principal's own answer always wins (VTI-PEV-054, VTI-PEV-060).
