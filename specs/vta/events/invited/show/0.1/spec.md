---
slug: vta/events/invited/show
version: "0.1"
title: "VTA Events — Invited — Show"
summary: "A client asks its VTA to open a held invitation: the VTA reads the event from its host, as the invited identifier, and answers what the host showed."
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
  requirement: REQUIRED
  rationale: >-
    The VTA sends on the principal's behalf, as the invited identifier, only at the request of
    a party with authority in the context (VTI-PEV-033), so who asked must be attributable after
    the transport has closed.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: >-
    Consequential, so SPEC §7.3 item 17 sets REQUIRED as the floor: a replay could only be
    absorbed inside a bounded window.
sideEffects:
  level: none
  rationale: "Sends a read to the host and persists nothing but that the invitation was opened."
exposure:
  discloses: metadata
  ingests: metadata
  actsAsSubject: true
  rationale: >-
    In: the host's view of the event, without access details. The host learns the invited identifier looked.
retention:
  class: exchange
  rationale: >-
    Nothing persists beyond the invitation's `opened` mark and the audit record.
errorCodes:
  - code: vta/events/invited/show:notFound
    meaning: "No invitation from this host for this event is held in this trust context, in force, nor a receipt for it; or the caller has no standing in the context (VTI-PEV-032, VTI-PEV-033)."
    retryable: false
  - code: vta/events/invited/show:invitationWithdrawn
    meaning: "The host withdrew the invitation and the VTA holds no receipt for the event: there is nothing to open or answer (VTI-PEV-012, VTI-PEV-033)."
    retryable: false
  - code: vta/events/invited/show:noMatchingProtocol
    meaning: "The invited identifier's DID document and the host's share no transport, so nothing was sent (VTI-TRN-023)."
    retryable: false
  - code: vta/events/invited/show:hostUnreachable
    meaning: "The request was sent but no reply came from the host within the VTA's wait. A retry resends the same document (VTI-PEV-034)."
    retryable: true
  - code: vta/events/invited/show:hostRefused
    meaning: "The host answered with an error, carried unchanged in `details` (VTI-PEV-035)."
    retryable: false
    detailsSchema: {"type": "object", "additionalProperties": false, "required": ["code"], "properties": {"code": {"type": "string", "maxLength": 256}, "message": {"type": "string", "maxLength": 1000}}}
knownImplementations:
  - https://github.com/OpenVTC/verifiable-trust-infrastructure
related:
  - vta/events/invited/list
  - vta/events/invited/respond
  - vta/events/invitee/show
---

## Abstract

The **VTA Events — Invited — Show** Trust Task: a client asks its VTA to open a held invitation (VTI-PEV-033). The VTA sends `vta/events/invitee/show` to the host the invitation names, as the invited identifier (VTI-PEV-034), and answers with what the host showed: the event without its access details, and the invitee's registration where the host holds one.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

The design it implements is recorded in the VTC events design note (Verifiable Trust Infrastructure, `docs/05-design-notes/vtc-events.md`, decision 24, phase 8) and the Events Hosted by a Person chapter of the VTI specification (VTI-PEV-032 – 036).

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** (the VTA) **MUST**:

1. Refuse with `permissionDenied` a caller without standing under [Authorization](#authorization), and answer `vta/events/invited/show:notFound` for a trust context the caller has no standing in, or where no invitation from `host` for `eventId` is held there in force and no receipt for it is held (VTI-PEV-032, VTI-PEV-033). Answer `invitationWithdrawn` where the invitation was withdrawn and no receipt is held.
2. Send `vta/events/invitee/show` for `eventId` to `host`, signed as the invited identifier and over the highest-preference transport both its DID document and the host's advertise (VTI-TRN-023, VTI-TRN-024), and **MUST NOT** send it as the VTA's own durable identity or any other identifier it holds (VTI-PEV-034). Answer `noMatchingProtocol` where the two share no transport, sending nothing.
3. Answer the host's response's `event` and `registration` unchanged; answer a host's error with `hostRefused`, carrying the host's code, and no reply within the VTA's wait with `hostUnreachable` (VTI-PEV-035).
4. Mark the invitation opened, and audit the request by invitation and event (VTI-PEV-036).

**Retry class** (VTI-OPS-060): the first — no durable effect at the host.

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
  "id": "urn:uuid:4c3b2a10-1f2e-4d5c-8b7a-0000000f0003",
  "type": "https://trusttasks.org/spec/vta/events/invited/show/0.1",
  "issuer": "did:example:grace-client",
  "recipient": "did:example:grace-vta",
  "issuedAt": "2026-11-28T09:05:00Z",
  "payload": {
    "contextId": "ctx-friends",
    "host": "did:webvh:QmAda:ada.example:dinner",
    "eventId": "evt_FridayDinner2611000"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:example:grace-client#key-1",
    "created": "2026-11-28T09:05:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z3ExampleProofValueNotReal"
  }
}
```

## Response

The VTA answers with a document of type `https://trusttasks.org/spec/vta/events/invited/show/0.1#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)), never a `#response` document.

```json
{
  "id": "urn:uuid:4c3b2a10-1f2e-4d5c-8b7a-0000000f0004",
  "type": "https://trusttasks.org/spec/vta/events/invited/show/0.1#response",
  "issuer": "did:example:grace-vta",
  "recipient": "did:example:grace-client",
  "issuedAt": "2026-11-28T09:05:02Z",
  "threadId": "urn:uuid:4c3b2a10-1f2e-4d5c-8b7a-0000000f0003",
  "payload": {
    "event": {
      "eventId": "evt_FridayDinner2611000",
      "host": "did:webvh:QmAda:ada.example:dinner",
      "kind": "event",
      "status": "published",
      "title": "Friday dinner",
      "when": {
        "start": "2026-12-04T19:00:00",
        "timeZone": "Europe/London",
        "duration": "PT3H"
      },
      "registration": {
        "mode": "open"
      },
      "roster": "visible",
      "sequence": 1
    }
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:example:grace-client#key-1",
    "created": "2026-11-28T09:05:02Z",
    "proofPurpose": "authentication",
    "proofValue": "z3ExampleProofValueNotReal"
  }
}
```

## Security & Privacy

### Data carried

Out to the host: that the invited identifier opened the invitation. In: the event as the host shows it, without access details (VTI-PEV-024).

### Correlation

Sent as the invited identifier alone, so the host learns no other identifier of the principal (VTI-PEV-034).

### Retention

The `opened` mark and the audit record.

### Consent/purpose

Opening tells the host the principal looked, so the VTA opens an invitation only when asked (VTI-CAL-021).
