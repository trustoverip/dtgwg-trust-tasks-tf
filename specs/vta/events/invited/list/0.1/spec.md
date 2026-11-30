---
slug: vta/events/invited/list
version: "0.1"
title: "VTA Events — Invited — List"
summary: "A client lists the invitations its VTA holds for the principal to events hosted by people, in one trust context."
status: draft
targetFrameworkVersion: "0.6.0"
category: data-exchange
keywords:
  - events
  - invitations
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
    An operation of the principal's own client on its own VTA, normally carried by an
    authenticated transport between them.
sideEffects:
  level: none
  rationale: "A read of what the VTA holds; nothing is sent to any host."
exposure:
  discloses: metadata
  ingests: none
  actsAsSubject: false
  rationale: >-
    Out: the held invitations of one context — host, event, invited identifier and state — and the status of any receipt held.
retention:
  class: exchange
  rationale: >-
    Nothing persists; the page is the client's working copy.
errorCodes:
  - code: vta/events/invited/list:notFound
    meaning: "No invitation from this host for this event is held in this trust context, in force, nor a receipt for it; or the caller has no standing in the context (VTI-PEV-032, VTI-PEV-033)."
    retryable: false
knownImplementations:
  - https://github.com/OpenVTC/verifiable-trust-infrastructure
related:
  - vta/events/invited/show
  - vta/events/invited/respond
  - vta/events/invitee/show
---

## Abstract

The **VTA Events — Invited — List** Trust Task: a client lists the invitations its VTA holds for the principal to events hosted by people (VTI-PEV-011), in one trust context — each with its host, its event, the invited identifier, its state, and the status of any registration the VTA holds a receipt for (VTI-PEV-032). Nothing is sent to any host: opening an invitation is vta/events/invited/show, and answering one is vta/events/invited/respond.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

The design it implements is recorded in the VTC events design note (Verifiable Trust Infrastructure, `docs/05-design-notes/vtc-events.md`, decision 24, phase 8) and the Events Hosted by a Person chapter of the VTI specification (VTI-PEV-032 – 036).

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** (the VTA) **MUST**:

1. Refuse with `permissionDenied` a caller without standing under [Authorization](#authorization), and answer `vta/events/invited/list:notFound` for a trust context the caller has no standing in (VTI-PEV-032, VTI-CAL-001).
2. List only invitations received at identifiers the VTA holds keys of in `contextId`, and only `inForce` ones unless `states` asks for others.
3. Send nothing to any host: listing an invitation **MUST NOT** open it (VTI-CAL-021).

**Retry class** (VTI-OPS-060): the first — no durable effect.

## Authorization

**A party with authority in the trust context of the invited identifier** (VTI-PEV-032, VTI-PEV-033). The VTA acts on a held invitation only at such a party's request, never on its own account (VTI-PEV-042).

## Definitions

- `VtaEventDid`, `VtaEventContextId`, `VtaEventInviteeView`, `VtaEventRegistration` — see [`events.schema.json`](../../../_shared/0.1/events.schema.json).
- `EventId`, `EventInstant`, `RegistrationStatus`, `RegistrationAnswers` — the vtc/events family's shared definitions ([`event.schema.json`](../../../../../vtc/events/_shared/0.5/event.schema.json)).
- **Held invitation** — an `event` notification inviting the principal to an event hosted by a person (VTI-PEV-011), received at an identifier the VTA holds keys of in the context.
- **Invited identifier** — the identifier the invitation is addressed to: the only signer the host accepts invitee operations from (VTI-PEV-020).

## Request

The client sends its VTA a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

```json
{
  "id": "urn:uuid:4c3b2a10-1f2e-4d5c-8b7a-0000000f0001",
  "type": "https://trusttasks.org/spec/vta/events/invited/list/0.1",
  "issuer": "did:example:grace-client",
  "recipient": "did:example:grace-vta",
  "issuedAt": "2026-11-28T09:00:00Z",
  "payload": {
    "contextId": "ctx-friends"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:example:grace-client#key-1",
    "created": "2026-11-28T09:00:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z3ExampleProofValueNotReal"
  }
}
```

## Response

The VTA answers with a document of type `https://trusttasks.org/spec/vta/events/invited/list/0.1#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)), never a `#response` document.

```json
{
  "id": "urn:uuid:4c3b2a10-1f2e-4d5c-8b7a-0000000f0002",
  "type": "https://trusttasks.org/spec/vta/events/invited/list/0.1#response",
  "issuer": "did:example:grace-vta",
  "recipient": "did:example:grace-client",
  "issuedAt": "2026-11-28T09:00:01Z",
  "threadId": "urn:uuid:4c3b2a10-1f2e-4d5c-8b7a-0000000f0001",
  "payload": {
    "items": [
      {
        "contextId": "ctx-friends",
        "host": "did:webvh:QmAda:ada.example:dinner",
        "eventId": "evt_FridayDinner2611000",
        "invitee": "did:key:z6MkGraceHopperPairwise",
        "revision": 1,
        "state": "inForce",
        "receivedAt": "2026-11-27T10:00:00Z",
        "opened": false
      }
    ]
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:example:grace-client#key-1",
    "created": "2026-11-28T09:00:01Z",
    "proofPurpose": "authentication",
    "proofValue": "z3ExampleProofValueNotReal"
  }
}
```

## Security & Privacy

### Data carried

Out: which people invited the principal to what, in one context. Never answered across contexts (VTI-CAL-001).

### Correlation

The invited identifiers of one context are shown only to a party with authority in it, so identifiers the principal keeps apart are not linked by this task.

### Retention

Nothing beyond the audit record of the request.

### Consent/purpose

The principal sees what they were invited to without telling any host they looked (VTI-CAL-021).
