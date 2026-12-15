---
slug: vta/calendar/connectors/create
version: "0.3"
title: "VTA Calendar — Connectors — Create"
summary: "A client connects the principal's calendar to Google, Microsoft, CalDAV, or — busy time only — a private iCalendar address; for an OAuth provider the VTA answers where to grant access, or a code to enter at the provider."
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
  discloses: secret
  ingests: secret
  actsAsSubject: false
  rationale: >-
    In: the provider, the write modes, the free/busy choice, the way in, the client's redirect
    address, and — for CalDAV — the server, user name and an app-specific password, or — for
    `icsBusy` — an iCalendar address, each sealed to the VTA. Out: the connector (never a
    credential) and, for an OAuth provider, an authorization request or a device authorization
    whose user code admits whoever enters it to the grant, so it is answered to this caller only.
retention:
  class: durable
  rationale: >-
    The connector is kept until removed; its credential only sealed, and never answered, logged
    or audited (VTI-CAL-106, 124). A device authorization's user code is never recorded for
    redelivery (VTI-CAL-121).
errorCodes:
  - code: vta/calendar/connectors/create:providerUnavailable
    meaning: "The VTA does not offer this provider: no client is registered for it, the operator turned it off, or the VTA cannot reach it (VTI-CAL-107, 125)."
    retryable: false
  - code: vta/calendar/connectors/create:flowUnavailable
    meaning: "The VTA does not offer this way in for this provider — for instance `deviceCode` for `google`, whose device flow does not admit calendar access (VTI-CAL-119)."
    retryable: false
  - code: vta/calendar/connectors/create:parametersInvalid
    meaning: "A member is missing or present for a provider or way in that does not take it: `coverage` for an `icsBusy` connector, `redirectUri` for `deviceCode`, `caldav` other than for `caldav`, `ics` other than for `icsBusy`, `flow` for `caldav` or `icsBusy`, or `busy.enabled` false for `icsBusy`."
    retryable: false
  - code: vta/calendar/connectors/create:redirectInvalid
    meaning: "`redirectUri` is not one a client this VTA offers is registered with at the provider (VTI-CAL-102)."
    retryable: false
  - code: vta/calendar/connectors/create:coverageInvalid
    meaning: "`coverage` names a context twice, a community twice within a context, or a context the caller lacks standing in."
    retryable: false
  - code: vta/calendar/connectors/create:endpointInvalid
    meaning: "The CalDAV `endpoint`, or the iCalendar address, is not an HTTPS address the VTA may reach (VTI-CAL-107)."
    retryable: false
  - code: vta/calendar/connectors/create:secretInvalid
    meaning: "`caldav.sealedPassword` or `ics.sealedAddress` does not open as a sealed-transfer bundle addressed to this VTA, or opens to the wrong kind of payload."
    retryable: false
  - code: vta/calendar/connectors/create:credentialRejected
    meaning: "The CalDAV server refused the user name and password."
    retryable: false
  - code: vta/calendar/connectors/create:addressRejected
    meaning: "The iCalendar address answered, but not with a calendar (VTI-CAL-124)."
    retryable: false
  - code: vta/calendar/connectors/create:providerUnreachable
    meaning: "The provider, CalDAV server or iCalendar address did not answer. Try again later."
    retryable: true
  - code: vta/calendar/connectors/create:limitReached
    meaning: "The principal holds as many connectors as the VTA allows. Remove one first."
    retryable: false
knownImplementations:
  - https://github.com/OpenVTC/verifiable-trust-infrastructure
related:
  - vta/calendar/connectors/providers/list
  - vta/calendar/connectors/authorize/complete
  - vta/calendar/connectors/list
  - vta/calendar/connectors/show
  - vta/calendar/connectors/update
  - vta/calendar/connectors/remove
  - vta/calendar/feeds/create
---

## Abstract

The **VTA Calendar — Connectors — Create** Trust Task: a client connects the principal's calendar to a calendar they hold at a provider, choosing per community what is written and whether free/busy is read back. It is part of calendar connectors: the member's VTA writes the principal's calendar into a calendar they hold at a provider — Google Calendar, Microsoft 365 / Outlook, or a CalDAV server such as Apple iCloud, Fastmail or Nextcloud — and reads free/busy back ([The Member's Calendar](https://trustoverip.github.io/dtgwg-vti-spec/), *Calendar connectors*, VTI-CAL-100 – 126).

Version 0.2 adds two ways in, so that each provider is reached by whatever costs the principal least while staying secure (VTI-CAL-119):

- **`deviceCode`** — the OAuth 2.0 Device Authorization Grant (RFC 8628). The VTA answers a short code; the principal enters it at the provider's address on any device; the VTA, wherever it runs, polls the provider and takes the grant itself. Nothing is relayed and no redirect address is needed. Microsoft offers it for calendar access with work, school and personal accounts; Google's device flow does not admit any calendar scope, so a Google connector uses `authorizationCode`.
- **`icsBusy`** — busy time only, from a private iCalendar address the principal already holds (a Google calendar's "Secret address in iCal format", an Outlook calendar published as ICS, an iCloud shared link). No grant, no registered client: the address is the credential, sealed to the VTA. It writes nothing.

Version 0.3 sets a connector up once for several trust contexts: its `coverage` may name every context the principal has standing in, and the VTA creates one calendar at the provider for each context it writes — in the same account, from the one grant — named by the context's `calendarName` (VTI-CAL-127 – 131). The answer's connector carries `calendars`.

A client learns which ways this VTA offers with `vta/calendar/connectors/providers/list`.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

The design it implements is recorded in the VTC events design note (Verifiable Trust Infrastructure, `docs/05-design-notes/vtc-events.md`, calendar connectors).

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** (the VTA) **MUST**:

1. Validate the document per [SPEC §7.2](/SPEC.md#72-consumer-requirements).
2. Refuse with `permissionDenied` a caller without standing under [Authorization](#authorization).
3. Refuse with `parametersInvalid` a member the provider or way in does not take: `coverage` is required for `google`, `microsoft` and `caldav` and absent for `icsBusy`; `redirectUri` is required for `authorizationCode` and absent for `deviceCode`; `flow` is absent for `caldav` and `icsBusy`; `busy.enabled` is true for `icsBusy`.
4. For `google` or `microsoft` by `authorizationCode` (the default): create the connector `authorizing`, mint a `state` of at least 256 bits and a PKCE verifier (RFC 7636, `S256`) kept only by the VTA, and answer `authorization` — an authorization request for the least scopes of VTI-CAL-105, redirecting to `redirectUri`, expiring within ten minutes (VTI-CAL-101, 102).
5. For `google` or `microsoft` by `deviceCode`: refuse with `flowUnavailable` a provider whose device flow does not admit the scopes of VTI-CAL-105 — `google` among them. Otherwise ask the provider for a device authorization for the least scopes of VTI-CAL-105, create the connector `awaitingUser`, and answer `deviceAuthorization` with the user code, the verification address (and the complete one where the provider gives it), the expiry and a `checkAfterSeconds` no shorter than the provider's polling interval (VTI-CAL-120). Then poll the provider itself, at no less than its interval and slower each time it answers `slow_down` (RFC 8628 §3.5), until the grant is issued (`active`), refused (`reauthorizationRequired`, `lastFault` `authorizationDenied`) or the code expires (`reauthorizationRequired`, `lastFault` `authorizationExpired`) (VTI-CAL-122). Never answer the device code, and never accept a code relayed by any party for this connector.
6. Answer `deviceAuthorization` only in this response to this caller, and never record the response for redelivery: a repeated document is answered as `vta/calendar/connectors/create` answers any repeat of a task that disclosed a secret (VTI-CAL-121).
7. For `caldav`: open `sealedPassword` (VTI-CAL-106), confirm the credential with the server, create the connector's own calendar there, and answer the connector `active`.
8. For `icsBusy`: open `ics.sealedAddress` (VTI-CAL-124), fetch the address once on the foreign-fetch profile (VTI-CAL-107), refuse with `addressRejected` an answer that is not an iCalendar object, keep only the intervals VTI-CAL-110 and VTI-CAL-124 allow, and answer the connector `active`. Write nothing.
9. Write and read nothing at the provider before the grant completes (VTI-CAL-101).
10. Never answer, log or audit a credential, a code, a verifier, a device code, an iCalendar address, or the provider account's name or address (VTI-CAL-106, 121, 124).
11. Audit the creation by the connector's identifier, provider and way in (VTI-CAL-118).
12. Treat `coverage` as the contexts the connector serves: refuse with `permissionDenied` a context the caller has no standing in, and, after the grant completes, create one calendar at the provider for each covered context whose write mode is not `off` everywhere — named by its `calendarName`, or `VTI — <context>` — writing each context's entries only into its own calendar (VTI-CAL-127). Answer each in `calendars` with its state.

**Retry class** (VTI-OPS-060): the third — not safe to repeat blindly: a repeat creates a second connector, and the response to a `deviceCode` creation is not recorded for redelivery.

## Authorization

**Standing in the trust context**: an access control entry whose act scope covers the connector's context, and — for every context a connector's `coverage` or `busy.contextIds` names — standing there too ([VTI-ACL](https://trustoverip.github.io/dtgwg-vti-spec/), VTI-CAL-100). A party without that standing learns nothing of the connector: it is answered as one that does not exist.

## Definitions

- `VtaCalendarConnector`, `VtaCalendarConnectorCoverage`, `VtaCalendarConnectorBusy`, `VtaCalendarConnectorFlow`, `VtaCalendarConnectorAuthorization`, `VtaCalendarConnectorDeviceAuthorization`, `VtaCalendarConnectorIcsSource` and the other shapes — see [`connectors.schema.json`](../../_shared/0.3/connectors.schema.json).
- `VtaCalendarContextId`, `VtaCalendarDid`, `VtaCalendarInstant` — see the vta/calendar family's shared definitions.

## Request

The client sends its VTA a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

A Microsoft calendar, by device code — no redirect address:

```json
{
  "id": "urn:uuid:7c1e9a40-5d2b-4f3c-8a61-00000021001",
  "type": "https://trusttasks.org/spec/vta/calendar/connectors/create/0.3",
  "issuer": "did:key:z6MkWalletClient",
  "recipient": "did:web:vta.example",
  "issuedAt": "2026-12-01T09:00:00Z",
  "payload": {
    "contextId": "personal",
    "provider": "microsoft",
    "label": "Work Outlook calendar",
    "coverage": [
      {
        "contextId": "personal",
        "write": "busy"
      }
    ],
    "busy": {
      "enabled": true
    },
    "flow": "deviceCode"
  }
}
```

Busy time only, from a Google calendar's secret iCal address:

```json
{
  "id": "urn:uuid:7c1e9a40-5d2b-4f3c-8a61-00000021003",
  "type": "https://trusttasks.org/spec/vta/calendar/connectors/create/0.3",
  "issuer": "did:key:z6MkWalletClient",
  "recipient": "did:web:vta.example",
  "issuedAt": "2026-12-01T09:00:00Z",
  "payload": {
    "contextId": "personal",
    "provider": "icsBusy",
    "label": "Work calendar (busy only)",
    "busy": {
      "enabled": true
    },
    "ics": {
      "sealedAddress": "-----BEGIN VTA SEALED BUNDLE-----\nVmVyc2lvbjogMQpLaW5kOiBjYWxlbmRhcl9pY3NfYWRkcmVzcwo…\n-----END VTA SEALED BUNDLE-----"
    }
  }
}
```

## Response

The VTA answers with a document of type `https://trusttasks.org/spec/vta/calendar/connectors/create/0.3#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)), never a `#response` document.

The device-code creation above:

```json
{
  "id": "urn:uuid:7c1e9a40-5d2b-4f3c-8a61-00000021002",
  "type": "https://trusttasks.org/spec/vta/calendar/connectors/create/0.3#response",
  "issuer": "did:web:vta.example",
  "recipient": "did:key:z6MkWalletClient",
  "issuedAt": "2026-12-01T09:00:01Z",
  "threadId": "urn:uuid:7c1e9a40-5d2b-4f3c-8a61-00000021001",
  "payload": {
    "connector": {
      "connectorId": "cconn_M1crosoftWorkCa1endar",
      "contextId": "personal",
      "provider": "microsoft",
      "label": "Work Outlook calendar",
      "state": "awaitingUser",
      "flow": "deviceCode",
      "coverage": [
        {
          "contextId": "personal",
          "write": "busy"
        }
      ],
      "busy": {
        "enabled": true
      },
      "pendingWrites": 0,
      "createdAt": "2026-12-01T09:00:00Z",
      "updatedAt": "2026-12-01T09:00:00Z"
    },
    "deviceAuthorization": {
      "userCode": "FQK4-XR7P",
      "verificationUri": "https://microsoft.com/devicelogin",
      "expiresAt": "2026-12-01T09:15:00Z",
      "checkAfterSeconds": 5
    }
  }
}
```

## Security & Privacy

### Data carried

In: the provider, the write modes, the free/busy choice, the way in, the client's redirect address, and — for CalDAV — the server, user name and an app-specific password, or — for `icsBusy` — an iCalendar address, each sealed to the VTA. Out: the connector (never a credential) and, for an OAuth provider, an authorization request or a device authorization whose user code admits whoever enters it to the grant, so it is answered to this caller only.

### The device code is phishable

Whoever enters a user code at the provider grants their account to whoever asked for it. That is the device flow's known weakness, and why Microsoft lets organisations block it by Conditional Access. A VTA asks for a device authorization only at the request of a caller with standing, shows its code only to that caller, lets it expire within the provider's lifetime, and never accepts a code from anyone. A client SHOULD tell the principal to enter only a code their own client is showing them, at the provider's own address. Where an organisation blocks the flow, the provider refuses the grant and the connector shows `authorizationDenied`; the client offers `authorizationCode` instead.

### Correlation

A connector sends the principal's calendar, as far as its write modes allow, to a provider the principal chose, and links that provider account with the VTA's calendar; the provider can correlate what it is sent with everything else it holds for that account. That is the trade the principal makes when connecting, and it is why the mode is per community and `off` is always available (VTI-CAL-103). Free/busy read back is held only as intervals (VTI-CAL-110) and counts only in the contexts the principal names (VTI-CAL-113). An `icsBusy` connector tells the provider nothing beyond the reads of an address it already published: the provider learns that the address is read, and from where.

### Retention

The connector is kept until removed; its credential only sealed, and never answered, logged or audited (VTI-CAL-106, 124). A device authorization's user code is never recorded for redelivery (VTI-CAL-121).

### Consent/purpose

The principal's own calendar, connected by their own agent to an account they hold, at their request. Nothing is written or read until they grant access at the provider (VTI-CAL-101, 120), and removing the connector removes what was written (VTI-CAL-116).
