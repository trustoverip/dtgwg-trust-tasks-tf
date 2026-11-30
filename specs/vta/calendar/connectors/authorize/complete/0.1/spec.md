---
slug: vta/calendar/connectors/authorize/complete
version: "0.1"
title: "VTA Calendar — Connectors — Authorize — Complete"
summary: "A client relays to the VTA the authorization code a provider redirected the principal's browser back with; the VTA redeems it with the PKCE verifier only it holds and the connector becomes active."
status: draft
targetFrameworkVersion: "0.6.0"
category: data-exchange
keywords:
  - calendar
  - connectors
  - vta
parties:
  - role: Client acting for the principal
    requirement: REQUIRED
    member: issuer
    identifierScope: pairwise
  - role: VTA
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: REQUIRED
  rationale: >-
    The task completes a grant of access to the principal's account at a third party, so the
    request is attributable after the transport has closed.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: >-
    The task changes a record, so the VTA must be able to place the request in a bounded window
    to absorb a repeat (SPEC §7.2 item 11).
sideEffects:
  level: mutating
  rationale: >-
    The VTA keeps the grant's refresh token, sealed at rest, and the connector becomes active.
exposure:
  discloses: metadata
  ingests: secret
  actsAsSubject: false
  rationale: >-
    In: the connector, the `state` and the provider's authorization code — useless without the
    PKCE verifier the VTA alone holds. Out: the connector, never a token.
retention:
  class: durable
  rationale: >-
    The code is redeemed once and not kept; the refresh token is kept sealed until the connector
    is removed (VTI-CAL-106).
errorCodes:
  - code: vta/calendar/connectors/authorize/complete:notFound
    meaning: "No connector the caller may see has this identifier, or it is not `authorizing` and not awaiting reauthorization."
    retryable: false
  - code: vta/calendar/connectors/authorize/complete:stateMismatch
    meaning: "`state` is not the one the VTA issued for this connector, or was already used (VTI-CAL-101)."
    retryable: false
  - code: vta/calendar/connectors/authorize/complete:authorizationExpired
    meaning: "The authorization request expired before the code arrived. Ask for a new one with `vta/calendar/connectors/update`."
    retryable: false
  - code: vta/calendar/connectors/authorize/complete:authorizationDenied
    meaning: "The provider reported that the principal declined, or `providerError` was relayed."
    retryable: false
  - code: vta/calendar/connectors/authorize/complete:scopeInsufficient
    meaning: "The principal granted less than the connector needs (VTI-CAL-105)."
    retryable: false
  - code: vta/calendar/connectors/authorize/complete:providerRefused
    meaning: "The provider refused to redeem the code."
    retryable: false
  - code: vta/calendar/connectors/authorize/complete:providerUnreachable
    meaning: "The provider did not answer. Try again within the request's lifetime."
    retryable: true
knownImplementations:
  - https://github.com/OpenVTC/verifiable-trust-infrastructure
related:
  - vta/calendar/connectors/create
  - vta/calendar/connectors/list
  - vta/calendar/connectors/show
  - vta/calendar/connectors/update
  - vta/calendar/connectors/remove
  - vta/calendar/feeds/create
---

## Abstract

The **VTA Calendar — Connectors — Authorize — Complete** Trust Task: a client relays the authorization code a provider returned to the principal's browser, and the VTA redeems it for the connector. It is part of calendar connectors: the member's VTA writes the principal's calendar into a calendar they hold at a provider — Google Calendar, Microsoft 365 / Outlook, or a CalDAV server such as Apple iCloud, Fastmail or Nextcloud — and reads free/busy back ([The Member's Calendar](https://trustoverip.github.io/dtgwg-vti-spec/), *Calendar connectors*, VTI-CAL-100 – 118).

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

The design it implements is recorded in the VTC events design note (Verifiable Trust Infrastructure, `docs/05-design-notes/vtc-events.md`, calendar connectors).

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** (the VTA) **MUST**:

1. Validate the document per [SPEC §7.2](/SPEC.md#72-consumer-requirements).
2. Refuse with `permissionDenied` a caller without standing under [Authorization](#authorization).
3. Accept a `state` once, and only the one issued for this connector, before its expiry (VTI-CAL-101).
4. Redeem `code` at the provider's token endpoint with the PKCE verifier it holds, over the foreign-fetch profile (VTI-CAL-107), and refuse with `scopeInsufficient` a grant short of VTI-CAL-105.
5. Keep the refresh token sealed and never answer, log or audit it or the code (VTI-CAL-106); create the connector's own calendar at the provider (VTI-CAL-103) and answer the connector `active`.
6. Where `providerError` is present instead of `code`, discard the connector's pending request and answer `authorizationDenied`.
7. Audit the completion by the connector's identifier (VTI-CAL-118).

**Retry class** (VTI-OPS-060): the second — safe to repeat with the same document: a `state` is used once, so a repeat after success is answered with the stored response, and one after a refusal is refused again.

## Authorization

**Standing in the trust context**: an access control entry whose act scope covers the connector's context, and — for every context a connector's `coverage` or `busy.contextIds` names — standing there too ([VTI-ACL](https://trustoverip.github.io/dtgwg-vti-spec/), VTI-CAL-100). A party without that standing learns nothing of the connector: it is answered as one that does not exist.

## Definitions

- `VtaCalendarConnector`, `VtaCalendarConnectorCoverage`, `VtaCalendarConnectorBusy`, `VtaCalendarConnectorAuthorization` and the other shapes — see [`connectors.schema.json`](../../../_shared/0.1/connectors.schema.json).
- `VtaCalendarContextId`, `VtaCalendarDid`, `VtaCalendarInstant` — see the vta/calendar family's shared definitions.

## Request

The client sends its VTA a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

```json
{
  "id": "urn:uuid:7c1e9a40-5d2b-4f3c-8a61-00000002001",
  "type": "https://trusttasks.org/spec/vta/calendar/connectors/authorize/complete/0.1",
  "issuer": "did:key:z6MkWalletClient",
  "recipient": "did:web:vta.example",
  "issuedAt": "2026-11-30T09:00:00Z",
  "payload": {
    "connectorId": "cconn_G00g1eWorkCa1endar01",
    "state": "Zk8pQ2vR7tY1uI3oP5aS9dF4gH6jK0lZxC2vB8nM1qW",
    "code": "4/0AeaYSHExampleCodeNotReal"
  }
}
```

## Response

The VTA answers with a document of type `https://trusttasks.org/spec/vta/calendar/connectors/authorize/complete/0.1#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)), never a `#response` document.

```json
{
  "id": "urn:uuid:7c1e9a40-5d2b-4f3c-8a61-00000002002",
  "type": "https://trusttasks.org/spec/vta/calendar/connectors/authorize/complete/0.1#response",
  "issuer": "did:web:vta.example",
  "recipient": "did:key:z6MkWalletClient",
  "issuedAt": "2026-11-30T09:00:01Z",
  "threadId": "urn:uuid:7c1e9a40-5d2b-4f3c-8a61-00000002001",
  "payload": {
    "connector": {
      "connectorId": "cconn_G00g1eWorkCa1endar01",
      "contextId": "personal",
      "provider": "google",
      "label": "Work Google calendar",
      "state": "active",
      "coverage": [
        {
          "contextId": "personal",
          "write": "busy",
          "communities": [
            {
              "community": "did:webvh:Qm…:hiking.example",
              "write": "titles"
            }
          ]
        }
      ],
      "busy": {
        "enabled": true
      },
      "pendingWrites": 0,
      "createdAt": "2026-11-30T09:00:00Z",
      "updatedAt": "2026-11-30T09:01:00Z"
    }
  }
}
```

## Security & Privacy

### Data carried

In: the connector, the `state` and the provider's authorization code — useless without the PKCE verifier the VTA alone holds. Out: the connector, never a token.

### Correlation

A connector sends the principal's calendar, as far as its write modes allow, to a provider the principal chose, and links that provider account with the VTA's calendar; the provider can correlate what it is sent with everything else it holds for that account. That is the trade the principal makes when connecting, and it is why the mode is per community and `off` is always available (VTI-CAL-103). Free/busy read back is held only as intervals (VTI-CAL-110) and counts only in the contexts the principal names (VTI-CAL-113).

### Retention

The code is redeemed once and not kept; the refresh token is kept sealed until the connector is removed (VTI-CAL-106).

### Consent/purpose

The principal's own calendar, connected by their own agent to an account they hold, at their request. Nothing is written or read until they grant access at the provider (VTI-CAL-101), and removing the connector removes what was written (VTI-CAL-116).
