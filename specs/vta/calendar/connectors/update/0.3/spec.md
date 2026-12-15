---
slug: vta/calendar/connectors/update
version: "0.3"
title: "VTA Calendar — Connectors — Update"
summary: "A client changes a calendar connector — its label, write modes or free/busy choice — asks for a new grant at the provider by either way in, or replaces a CalDAV password or an iCalendar address; changing a mode rewrites what the provider holds."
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
    The task changes what the VTA sends to a third party, or the credential it holds there, so
    the request is attributable after the transport has closed.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: >-
    The task changes a record, so the VTA must be able to place the request in a bounded window
    to absorb a repeat (SPEC §7.2 item 11).
sideEffects:
  level: mutating
  rationale: >-
    The connector is changed; what the provider holds is rewritten to the new modes (VTI-
    CAL-109).
exposure:
  discloses: secret
  ingests: secret
  actsAsSubject: false
  rationale: >-
    In: the changes, and optionally a new CalDAV password or iCalendar address sealed to the VTA.
    Out: the connector and, where a new grant was asked for, an authorization request or a device
    authorization, whose user code is answered to this caller only (VTI-CAL-121).
retention:
  class: durable
  rationale: >-
    The connector is kept until removed; a replaced credential is erased (VTI-CAL-106).
errorCodes:
  - code: vta/calendar/connectors/update:notFound
    meaning: "No connector the caller may see has this identifier."
    retryable: false
  - code: vta/calendar/connectors/update:removing
    meaning: "The connector is being removed."
    retryable: false
  - code: vta/calendar/connectors/update:parametersInvalid
    meaning: "`reauthorize` was given for `caldav` or `icsBusy`, `reauthorize.redirectUri` is missing for `authorizationCode` or present for `deviceCode`, `caldavPassword` for anything but `caldav`, `icsAddress` for anything but `icsBusy`, `coverage` for `icsBusy`, or nothing was asked to change."
    retryable: false
  - code: vta/calendar/connectors/update:flowUnavailable
    meaning: "The VTA does not offer `reauthorize.flow` for this provider (VTI-CAL-119)."
    retryable: false
  - code: vta/calendar/connectors/update:endpointInvalid
    meaning: "The new iCalendar address is not an HTTPS address the VTA may reach (VTI-CAL-107)."
    retryable: false
  - code: vta/calendar/connectors/update:addressRejected
    meaning: "The new iCalendar address answered, but not with a calendar (VTI-CAL-124)."
    retryable: false
  - code: vta/calendar/connectors/update:redirectInvalid
    meaning: "`reauthorize.redirectUri` is not one the VTA's client is registered with (VTI-CAL-102)."
    retryable: false
  - code: vta/calendar/connectors/update:coverageInvalid
    meaning: "`coverage` names a context twice, a community twice within a context, or a context the caller lacks standing in."
    retryable: false
  - code: vta/calendar/connectors/update:secretInvalid
    meaning: "`caldavPassword` or `icsAddress` does not open as a sealed-transfer bundle addressed to this VTA, or opens to the wrong kind of payload."
    retryable: false
  - code: vta/calendar/connectors/update:credentialRejected
    meaning: "The CalDAV server refused the new password."
    retryable: false
  - code: vta/calendar/connectors/update:providerUnreachable
    meaning: "The CalDAV server or iCalendar address did not answer. Try again later."
    retryable: true
knownImplementations:
  - https://github.com/OpenVTC/verifiable-trust-infrastructure
related:
  - vta/calendar/connectors/create
  - vta/calendar/connectors/providers/list
  - vta/calendar/connectors/authorize/complete
  - vta/calendar/connectors/list
  - vta/calendar/connectors/show
  - vta/calendar/connectors/remove
  - vta/calendar/feeds/create
---

## Abstract

The **VTA Calendar — Connectors — Update** Trust Task: a client changes a calendar connector's label, write modes or free/busy choice, renews its grant by either way in (VTI-CAL-119), or replaces its CalDAV password or iCalendar address. It is part of calendar connectors: the member's VTA writes the principal's calendar into a calendar they hold at a provider — Google Calendar, Microsoft 365 / Outlook, or a CalDAV server such as Apple iCloud, Fastmail or Nextcloud — and reads free/busy back ([The Member's Calendar](https://trustoverip.github.io/dtgwg-vti-spec/), *Calendar connectors*, VTI-CAL-100 – 126).

Version 0.3 lets a connector's `coverage` gain or lose a trust context at any time: a context added gets a calendar of its own at the provider, and a context dropped has its calendar deleted with everything written into it (VTI-CAL-128, 129). The answer's connector carries `calendars`.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

The design it implements is recorded in the VTC events design note (Verifiable Trust Infrastructure, `docs/05-design-notes/vtc-events.md`, calendar connectors).

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** (the VTA) **MUST**:

1. Validate the document per [SPEC §7.2](/SPEC.md#72-consumer-requirements).
2. Refuse with `permissionDenied` a caller without standing under [Authorization](#authorization), including standing in every context the new `coverage` or `busy.contextIds` names.
3. On a change of write mode, rewrite what the provider holds of the affected entries — removing them for `off`, removing titles for `busy` — and queue it as the single retry owner (VTI-CAL-108, 109).
4. On `busy.enabled: false`, stop reading and discard what was read (VTI-CAL-111).
5. On `reauthorize`, answer a new `authorization` (`authorizationCode`, the default) or a new `deviceAuthorization` (`deviceCode`) as `vta/calendar/connectors/create/0.3` does, refusing with `flowUnavailable` a way in the VTA does not offer for the provider; the old grant serves until the new one completes, and a device authorization that is refused or expires leaves the old grant in place. A response carrying `deviceAuthorization` is answered to this caller only and never recorded for redelivery (VTI-CAL-121).
6. On `caldavPassword`, confirm it with the server before erasing the old one (VTI-CAL-106). On `icsAddress`, fetch it once and refuse with `addressRejected` an answer that is not an iCalendar object before erasing the old one (VTI-CAL-124).
7. Audit the change by the connector's identifier and the members changed, never a value of a credential (VTI-CAL-118).
8. When `coverage` adds a context, refuse with `permissionDenied` one the caller has no standing in, and create that context's calendar at the provider before writing into it (VTI-CAL-127, 128). When `coverage` drops a context, stop writing it at once, delete its calendar at the provider and everything written into it, and answer it `removing` in `calendars` until that is done (VTI-CAL-129). A changed `calendarName` renames that context's calendar.

**Retry class** (VTI-OPS-060): the second — safe to repeat with the same document: the change is idempotent, except `reauthorize`, which answers a fresh request each time, and whose `deviceCode` response is never recorded for redelivery.

## Authorization

**Standing in the trust context**: an access control entry whose act scope covers the connector's context, and — for every context a connector's `coverage` or `busy.contextIds` names — standing there too ([VTI-ACL](https://trustoverip.github.io/dtgwg-vti-spec/), VTI-CAL-100). A party without that standing learns nothing of the connector: it is answered as one that does not exist.

## Definitions

- `VtaCalendarConnector`, `VtaCalendarConnectorCoverage`, `VtaCalendarConnectorBusy`, `VtaCalendarConnectorAuthorization`, `VtaCalendarConnectorDeviceAuthorization` and the other shapes — see [`connectors.schema.json`](../../_shared/0.3/connectors.schema.json).
- `VtaCalendarContextId`, `VtaCalendarDid`, `VtaCalendarInstant` — see the vta/calendar family's shared definitions.

## Request

The client sends its VTA a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

```json
{
  "id": "urn:uuid:7c1e9a40-5d2b-4f3c-8a61-00000005001",
  "type": "https://trusttasks.org/spec/vta/calendar/connectors/update/0.3",
  "issuer": "did:key:z6MkWalletClient",
  "recipient": "did:web:vta.example",
  "issuedAt": "2026-11-30T09:00:00Z",
  "payload": {
    "connectorId": "cconn_G00g1eWorkCa1endar01",
    "coverage": [
      {
        "contextId": "personal",
        "write": "titles"
      }
    ]
  }
}
```

## Response

The VTA answers with a document of type `https://trusttasks.org/spec/vta/calendar/connectors/update/0.3#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)), never a `#response` document.

```json
{
  "id": "urn:uuid:7c1e9a40-5d2b-4f3c-8a61-00000005002",
  "type": "https://trusttasks.org/spec/vta/calendar/connectors/update/0.3#response",
  "issuer": "did:web:vta.example",
  "recipient": "did:key:z6MkWalletClient",
  "issuedAt": "2026-11-30T09:00:01Z",
  "threadId": "urn:uuid:7c1e9a40-5d2b-4f3c-8a61-00000005001",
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
          "write": "titles"
        }
      ],
      "busy": {
        "enabled": true
      },
      "pendingWrites": 12,
      "createdAt": "2026-11-30T09:00:00Z",
      "updatedAt": "2026-11-30T09:00:00Z",
      "lastWriteAt": "2026-11-30T09:05:00Z",
      "lastReadAt": "2026-11-30T09:05:00Z"
    }
  }
}
```

## Security & Privacy

### Data carried

In: the changes, and optionally a new CalDAV password or iCalendar address sealed to the VTA. Out: the connector and, where a new grant was asked for, an authorization request or a device authorization, whose user code admits whoever enters it to the grant and is therefore answered to this caller only.

### Correlation

A connector sends the principal's calendar, as far as its write modes allow, to a provider the principal chose, and links that provider account with the VTA's calendar; the provider can correlate what it is sent with everything else it holds for that account. That is the trade the principal makes when connecting, and it is why the mode is per community and `off` is always available (VTI-CAL-103). Free/busy read back is held only as intervals (VTI-CAL-110) and counts only in the contexts the principal names (VTI-CAL-113).

### Retention

The connector is kept until removed; a replaced credential is erased (VTI-CAL-106).

### Consent/purpose

The principal's own calendar, connected by their own agent to an account they hold, at their request. Nothing is written or read until they grant access at the provider (VTI-CAL-101), and removing the connector removes what was written (VTI-CAL-116).
