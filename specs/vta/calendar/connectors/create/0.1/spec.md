---
slug: vta/calendar/connectors/create
version: "0.1"
title: "VTA Calendar — Connectors — Create"
summary: "A client connects the principal's calendar to a provider calendar — Google, Microsoft or CalDAV — choosing what is written per community and whether free/busy is read back; for an OAuth provider the VTA answers where the principal grants access."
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
    The task leads the VTA to hold a credential at a third party for the principal and to send
    their calendar there, so the request is attributable after the transport has closed.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: >-
    The task changes a record, so the VTA must be able to place the request in a bounded window
    to absorb a repeat (SPEC §7.2 item 11).
sideEffects:
  level: mutating
  rationale: >-
    The connector is kept until removed, with its credential sealed at rest.
exposure:
  discloses: metadata
  ingests: secret
  actsAsSubject: false
  rationale: >-
    In: the provider, the write modes, the free/busy choice, the client's redirect address, and
    — for CalDAV only — the server, user name and an app-specific password sealed to the VTA.
    Out: the connector (never a credential) and, for an OAuth provider, an authorization
    request.
retention:
  class: durable
  rationale: >-
    The connector is kept until removed; its credential only sealed, and never answered, logged
    or audited (VTI-CAL-106).
errorCodes:
  - code: vta/calendar/connectors/create:providerUnavailable
    meaning: "The VTA does not offer this provider: its operator has not registered a client for it, or the VTA cannot reach it (VTI-CAL-107)."
    retryable: false
  - code: vta/calendar/connectors/create:parametersInvalid
    meaning: "`redirectUri` is missing for `google` or `microsoft`, or `caldav` is missing for `caldav`, or present for a provider that does not take it."
    retryable: false
  - code: vta/calendar/connectors/create:redirectInvalid
    meaning: "`redirectUri` is not one the VTA's client is registered with at the provider (VTI-CAL-102)."
    retryable: false
  - code: vta/calendar/connectors/create:coverageInvalid
    meaning: "`coverage` names a context twice, a community twice within a context, or a context the caller lacks standing in."
    retryable: false
  - code: vta/calendar/connectors/create:endpointInvalid
    meaning: "The CalDAV `endpoint` is not an HTTPS address the VTA may reach (VTI-CAL-107)."
    retryable: false
  - code: vta/calendar/connectors/create:secretInvalid
    meaning: "`caldav.sealedPassword` does not open as a sealed-transfer bundle addressed to this VTA."
    retryable: false
  - code: vta/calendar/connectors/create:credentialRejected
    meaning: "The CalDAV server refused the user name and password."
    retryable: false
  - code: vta/calendar/connectors/create:providerUnreachable
    meaning: "The CalDAV server did not answer. Try again later."
    retryable: true
  - code: vta/calendar/connectors/create:limitReached
    meaning: "The principal holds as many connectors as the VTA allows. Remove one first."
    retryable: false
knownImplementations:
  - https://github.com/OpenVTC/verifiable-trust-infrastructure
related:
  - vta/calendar/connectors/authorize/complete
  - vta/calendar/connectors/list
  - vta/calendar/connectors/show
  - vta/calendar/connectors/update
  - vta/calendar/connectors/remove
  - vta/calendar/feeds/create
---

## Abstract

The **VTA Calendar — Connectors — Create** Trust Task: a client connects the principal's calendar to a calendar they hold at a provider, choosing per community what is written and whether free/busy is read back. It is part of calendar connectors: the member's VTA writes the principal's calendar into a calendar they hold at a provider — Google Calendar, Microsoft 365 / Outlook, or a CalDAV server such as Apple iCloud, Fastmail or Nextcloud — and reads free/busy back ([The Member's Calendar](https://trustoverip.github.io/dtgwg-vti-spec/), *Calendar connectors*, VTI-CAL-100 – 118).

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

The design it implements is recorded in the VTC events design note (Verifiable Trust Infrastructure, `docs/05-design-notes/vtc-events.md`, calendar connectors).

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** (the VTA) **MUST**:

1. Validate the document per [SPEC §7.2](/SPEC.md#72-consumer-requirements).
2. Refuse with `permissionDenied` a caller without standing under [Authorization](#authorization).
3. For `google` or `microsoft`: create the connector `authorizing`, mint a `state` of at least 256 bits and a PKCE verifier (RFC 7636, `S256`) kept only by the VTA, and answer `authorization` — an authorization request for the least scopes of VTI-CAL-105, redirecting to `redirectUri`, expiring within ten minutes (VTI-CAL-101, 102). Write and read nothing until the grant completes.
4. For `caldav`: open `sealedPassword` (VTI-CAL-106), confirm the credential with the server, create the connector's own calendar there, and answer the connector `active`.
5. Never answer, log or audit a credential, a code or a verifier, or the provider account's name or address (VTI-CAL-106).
6. Audit the creation by the connector's identifier and provider (VTI-CAL-118).

**Retry class** (VTI-OPS-060): the third — not safe to repeat blindly: a repeat creates a second connector.

## Authorization

**Standing in the trust context**: an access control entry whose act scope covers the connector's context, and — for every context a connector's `coverage` or `busy.contextIds` names — standing there too ([VTI-ACL](https://trustoverip.github.io/dtgwg-vti-spec/), VTI-CAL-100). A party without that standing learns nothing of the connector: it is answered as one that does not exist.

## Definitions

- `VtaCalendarConnector`, `VtaCalendarConnectorCoverage`, `VtaCalendarConnectorBusy`, `VtaCalendarConnectorAuthorization` and the other shapes — see [`connectors.schema.json`](../../_shared/0.1/connectors.schema.json).
- `VtaCalendarContextId`, `VtaCalendarDid`, `VtaCalendarInstant` — see the vta/calendar family's shared definitions.

## Request

The client sends its VTA a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

```json
{
  "id": "urn:uuid:7c1e9a40-5d2b-4f3c-8a61-00000001001",
  "type": "https://trusttasks.org/spec/vta/calendar/connectors/create/0.1",
  "issuer": "did:key:z6MkWalletClient",
  "recipient": "did:web:vta.example",
  "issuedAt": "2026-11-30T09:00:00Z",
  "payload": {
    "contextId": "personal",
    "provider": "google",
    "label": "Work Google calendar",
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
    "redirectUri": "http://127.0.0.1:53682/callback"
  }
}
```

## Response

The VTA answers with a document of type `https://trusttasks.org/spec/vta/calendar/connectors/create/0.1#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)), never a `#response` document.

```json
{
  "id": "urn:uuid:7c1e9a40-5d2b-4f3c-8a61-00000001002",
  "type": "https://trusttasks.org/spec/vta/calendar/connectors/create/0.1#response",
  "issuer": "did:web:vta.example",
  "recipient": "did:key:z6MkWalletClient",
  "issuedAt": "2026-11-30T09:00:01Z",
  "threadId": "urn:uuid:7c1e9a40-5d2b-4f3c-8a61-00000001001",
  "payload": {
    "connector": {
      "connectorId": "cconn_G00g1eWorkCa1endar01",
      "contextId": "personal",
      "provider": "google",
      "label": "Work Google calendar",
      "state": "authorizing",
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
      "updatedAt": "2026-11-30T09:00:00Z"
    },
    "authorization": {
      "url": "https://accounts.google.com/o/oauth2/v2/auth?client_id=1234567890-vta.apps.googleusercontent.com&response_type=code&code_challenge_method=S256&code_challenge=E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM&state=Zk8pQ2vR7tY1uI3oP5aS9dF4gH6jK0lZxC2vB8nM1qW&redirect_uri=http%3A%2F%2F127.0.0.1%3A53682%2Fcallback&scope=https%3A%2F%2Fwww.googleapis.com%2Fauth%2Fcalendar.app.created%20https%3A%2F%2Fwww.googleapis.com%2Fauth%2Fcalendar.freebusy&access_type=offline",
      "state": "Zk8pQ2vR7tY1uI3oP5aS9dF4gH6jK0lZxC2vB8nM1qW",
      "expiresAt": "2026-11-30T09:10:00Z"
    }
  }
}
```

## Security & Privacy

### Data carried

In: the provider, the write modes, the free/busy choice, the client's redirect address, and — for CalDAV only — the server, user name and an app-specific password sealed to the VTA. Out: the connector (never a credential) and, for an OAuth provider, an authorization request.

### Correlation

A connector sends the principal's calendar, as far as its write modes allow, to a provider the principal chose, and links that provider account with the VTA's calendar; the provider can correlate what it is sent with everything else it holds for that account. That is the trade the principal makes when connecting, and it is why the mode is per community and `off` is always available (VTI-CAL-103). Free/busy read back is held only as intervals (VTI-CAL-110) and counts only in the contexts the principal names (VTI-CAL-113).

### Retention

The connector is kept until removed; its credential only sealed, and never answered, logged or audited (VTI-CAL-106).

### Consent/purpose

The principal's own calendar, connected by their own agent to an account they hold, at their request. Nothing is written or read until they grant access at the provider (VTI-CAL-101), and removing the connector removes what was written (VTI-CAL-116).
