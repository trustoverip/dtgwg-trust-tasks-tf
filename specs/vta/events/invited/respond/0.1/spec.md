---
slug: vta/events/invited/respond
version: "0.1"
title: "VTA Events — Invited — Respond"
summary: "A client asks its VTA to answer a held invitation: the VTA registers the principal, changes the registration or withdraws it, sending to the host as the invited identifier, and keeps the host's signed reply as a receipt."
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
  level: mutating
  rationale: "Registers, changes or withdraws the principal's registration at the host, and keeps the host's reply as a receipt."
exposure:
  discloses: metadata
  ingests: metadata
  actsAsSubject: true
  rationale: >-
    Out to the host: the answer, and any plus-ones, answers to questions, acknowledgement and display name the client gave. In: the host's signed reply.
retention:
  class: durable
  rationale: >-
    The host's signed reply is kept as a receipt (VTI-CAL-030); the answer itself is the host's to hold.
errorCodes:
  - code: vta/events/invited/respond:notFound
    meaning: "No invitation from this host for this event is held in this trust context, in force, nor a receipt for it; or the caller has no standing in the context (VTI-PEV-032, VTI-PEV-033)."
    retryable: false
  - code: vta/events/invited/respond:invitationWithdrawn
    meaning: "The host withdrew the invitation and the VTA holds no receipt for the event: there is nothing to open or answer (VTI-PEV-012, VTI-PEV-033)."
    retryable: false
  - code: vta/events/invited/respond:noMatchingProtocol
    meaning: "The invited identifier's DID document and the host's share no transport, so nothing was sent (VTI-TRN-023)."
    retryable: false
  - code: vta/events/invited/respond:hostUnreachable
    meaning: "The request was sent but no reply came from the host within the VTA's wait. A retry resends the same document (VTI-PEV-034)."
    retryable: true
  - code: vta/events/invited/respond:hostRefused
    meaning: "The host answered with an error, carried unchanged in `details` (VTI-PEV-035)."
    retryable: false
    detailsSchema: {"type": "object", "additionalProperties": false, "required": ["code"], "properties": {"code": {"type": "string", "maxLength": 256}, "message": {"type": "string", "maxLength": 1000}}}
knownImplementations:
  - https://github.com/OpenVTC/verifiable-trust-infrastructure
related:
  - vta/events/invited/list
  - vta/events/invited/show
  - vta/events/invitee/register
  - vta/events/invitee/withdraw
  - vta/calendar/receipts/list
---

## Abstract

The **VTA Events — Invited — Respond** Trust Task: a client asks its VTA to answer a held invitation (VTI-PEV-033). For `going` or `maybe` the VTA sends `vta/events/invitee/register`, and for `withdraw` it sends `vta/events/invitee/withdraw`, to the host the invitation names, as the invited identifier (VTI-PEV-034). It keeps the host's signed reply as a receipt and answers with it (VTI-PEV-035).

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

The design it implements is recorded in the VTC events design note (Verifiable Trust Infrastructure, `docs/05-design-notes/vtc-events.md`, decision 24, phase 8) and the Events Hosted by a Person chapter of the VTI specification (VTI-PEV-032 – 036).

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** (the VTA) **MUST**:

1. Refuse with `permissionDenied` a caller without standing under [Authorization](#authorization), and answer `vta/events/invited/respond:notFound` for a trust context the caller has no standing in, or where no invitation from `host` for `eventId` is held there in force and no receipt for it is held (VTI-PEV-032, VTI-PEV-033). Answer `invitationWithdrawn` where the invitation was withdrawn and no receipt is held; a registration already held may still be withdrawn (VTI-PEV-023).
2. Send `vta/events/invitee/register` (for `going` or `maybe`, with `guests`, `answers`, `codeOfConductAcknowledged` and `displayName` unchanged) or `vta/events/invitee/withdraw` (for `withdraw`) for `eventId` to `host`, signed as the invited identifier and over the highest-preference transport both its DID document and the host's advertise (VTI-TRN-023, VTI-TRN-024), and **MUST NOT** send it as the VTA's own durable identity or any other identifier it holds (VTI-PEV-034). Answer `noMatchingProtocol` where the two share no transport, sending nothing.
3. Give a request resent for the same client request the same document identifier as the first, so that a host that took it answers it as already done (VTI-PEV-034); answer no reply within the VTA's wait with `hostUnreachable`.
4. Verify the host's reply's proof as the host's, keep it exactly as received as a receipt (VTI-PEV-022, VTI-CAL-030), and answer it with the registration it states. Answer `event` as the invitee's view the host shows, read with `vta/events/invitee/show` (sent as in item 2) for this request, with the reply's registration laid over it — never from the reply alone, which states only a receipt's summary of the event — and read that view only for a request that asks for it (VTI-PEV-037). Answer a host's error with `hostRefused`, carrying the host's code, and **MUST NOT** retry it on its own account (VTI-PEV-035).
5. Audit the request by invitation and event, never the answers, the display name or access details (VTI-PEV-036).

**Retry class** (VTI-OPS-060): the second — durable effect; a repeat resends the same document, which the host answers as already done.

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
  "id": "urn:uuid:4c3b2a10-1f2e-4d5c-8b7a-0000000f0005",
  "type": "https://trusttasks.org/spec/vta/events/invited/respond/0.1",
  "issuer": "did:example:grace-client",
  "recipient": "did:example:grace-vta",
  "issuedAt": "2026-11-28T09:10:00Z",
  "payload": {
    "contextId": "ctx-friends",
    "host": "did:webvh:QmAda:ada.example:dinner",
    "eventId": "evt_FridayDinner2611000",
    "answer": "going",
    "guests": 1,
    "displayName": "Grace"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:example:grace-client#key-1",
    "created": "2026-11-28T09:10:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z3ExampleProofValueNotReal"
  }
}
```

## Response

The VTA answers with a document of type `https://trusttasks.org/spec/vta/events/invited/respond/0.1#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)), never a `#response` document.

```json
{
  "id": "urn:uuid:4c3b2a10-1f2e-4d5c-8b7a-0000000f0006",
  "type": "https://trusttasks.org/spec/vta/events/invited/respond/0.1#response",
  "issuer": "did:example:grace-vta",
  "recipient": "did:example:grace-client",
  "issuedAt": "2026-11-28T09:10:02Z",
  "threadId": "urn:uuid:4c3b2a10-1f2e-4d5c-8b7a-0000000f0005",
  "payload": {
    "registration": {
      "registrationId": "reg_GraceFriday000000001",
      "eventId": "evt_FridayDinner2611000",
      "registrantDid": "did:key:z6MkGraceHopperPairwise",
      "status": "going",
      "guests": 1,
      "roster": "visible",
      "eventSequence": 1,
      "createdAt": "2026-11-28T09:10:01Z",
      "updatedAt": "2026-11-28T09:10:01Z"
    },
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
    },
    "receipt": {
      "type": "https://trusttasks.org/spec/vta/events/invitee/register/0.1#response"
    }
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:example:grace-client#key-1",
    "created": "2026-11-28T09:10:02Z",
    "proofPurpose": "authentication",
    "proofValue": "z3ExampleProofValueNotReal"
  }
}
```

## Security & Privacy

### Data carried

Out to the host: the answer and what the client gave with it. In: the host's signed reply, kept as a receipt.

### Correlation

Sent as the invited identifier alone (VTI-PEV-034); the display name is the principal's choice and may be none.

### Retention

The receipt, for as long as the VTA keeps receipts (VTI-CAL-030), and the audit record.

### Consent/purpose

Registering commits the principal, so the VTA answers an invitation only when a party with authority in the context asks it to, never on its own account (VTI-PEV-033, VTI-PEV-042).
