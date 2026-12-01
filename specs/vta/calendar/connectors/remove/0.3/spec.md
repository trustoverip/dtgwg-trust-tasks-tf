---
slug: vta/calendar/connectors/remove
version: "0.3"
title: "VTA Calendar — Connectors — Remove"
summary: "A client removes a calendar connector: the VTA deletes the calendar it created at the provider (or, if asked, keeps it and only stops writing), revokes the grant where the provider allows, and erases the credential."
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
    The task deletes data at a third party and ends a grant, so the request is attributable
    after the transport has closed.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: >-
    The task changes a record, so the VTA must be able to place the request in a bounded window
    to absorb a repeat (SPEC §7.2 item 11).
sideEffects:
  level: mutating
  rationale: >-
    The VTA removes what it wrote, revokes the grant where the provider allows, erases the
    credential and then forgets the connector.
exposure:
  discloses: none
  ingests: none
  actsAsSubject: false
  rationale: >-
    In: a connector and whether to keep its calendar. Out: the connector as `removing`.
retention:
  class: durable
  rationale: >-
    The connector is forgotten once its cleanup is done; its credential is erased at once (VTI-
    CAL-116).
errorCodes:
  - code: vta/calendar/connectors/remove:notFound
    meaning: "No connector the caller may see has this identifier."
    retryable: false
knownImplementations:
  - https://github.com/OpenVTC/verifiable-trust-infrastructure
related:
  - vta/calendar/connectors/create
  - vta/calendar/connectors/authorize/complete
  - vta/calendar/connectors/list
  - vta/calendar/connectors/show
  - vta/calendar/connectors/update
  - vta/calendar/feeds/create
---

## Abstract

The **VTA Calendar — Connectors — Remove** Trust Task: a client removes a calendar connector, and with it what the VTA wrote at the provider. It is part of calendar connectors: the member's VTA writes the principal's calendar into a calendar they hold at a provider — Google Calendar, Microsoft 365 / Outlook, or a CalDAV server such as Apple iCloud, Fastmail or Nextcloud — and reads free/busy back ([The Member's Calendar](https://trustoverip.github.io/dtgwg-vti-spec/), *Calendar connectors*, VTI-CAL-100 – 126).

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

The design it implements is recorded in the VTC events design note (Verifiable Trust Infrastructure, `docs/05-design-notes/vtc-events.md`, calendar connectors).

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** (the VTA) **MUST**:

1. Validate the document per [SPEC §7.2](/SPEC.md#72-consumer-requirements).
2. Refuse with `permissionDenied` a caller without standing under [Authorization](#authorization).
3. Stop writing and reading at once; mark the connector `removing` and answer it.
4. Unless `keepCalendar` is true, delete the calendar the VTA created at the provider; otherwise leave it as it stands (VTI-CAL-116). Retry as the single retry owner (VTI-CAL-108) and give up only on `grantRevoked` or `credentialRejected`.
5. Revoke the grant at the provider where it offers revocation, erase the credential, discard what was read back, and then forget the connector (VTI-CAL-116).
6. Audit the removal by the connector's identifier (VTI-CAL-118).
7. For an `icsBusy` connector — which writes nothing and holds no grant — skip items 4 and the revocation in item 5: erase the private address, discard what was read back, and forget the connector (VTI-CAL-123, 124). Never answer the address.
8. Close any open device authorization of the connector, so a user code shown for it can no longer complete a grant (VTI-CAL-120, 122).

Version 0.2 answers the connector as `vta/calendar/connectors/_shared/0.2` shapes it, so it can carry the `icsBusy` provider, the `awaitingUser` state, the new fault classes and the `flow` a grant was taken by. A connector 0.1 cannot describe is removed only at 0.2.

Version 0.3 answers the connector as `vta/calendar/connectors/_shared/0.3` shapes it. Removing a connector deletes the calendar it created for every context it served, unless `keepCalendar` is true (VTI-CAL-116, 129).
9. Unless `keepCalendar` is true, delete the calendar the connector created for every context it served, including one still `removing` (VTI-CAL-129).

**Retry class** (VTI-OPS-060): the second — safe to repeat: removing a connector that is already `removing` answers it again; one already forgotten is `notFound`.

## Authorization

**Standing in the trust context**: an access control entry whose act scope covers the connector's context, and — for every context a connector's `coverage` or `busy.contextIds` names — standing there too ([VTI-ACL](https://trustoverip.github.io/dtgwg-vti-spec/), VTI-CAL-100). A party without that standing learns nothing of the connector: it is answered as one that does not exist.

## Definitions

- `VtaCalendarConnector`, `VtaCalendarConnectorCoverage`, `VtaCalendarConnectorBusy`, `VtaCalendarConnectorAuthorization` and the other shapes — see [`connectors.schema.json`](../../_shared/0.3/connectors.schema.json).
- `VtaCalendarContextId`, `VtaCalendarDid`, `VtaCalendarInstant` — see the vta/calendar family's shared definitions.

## Request

The client sends its VTA a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

```json
{
  "id": "urn:uuid:7c1e9a40-5d2b-4f3c-8a61-00000006001",
  "type": "https://trusttasks.org/spec/vta/calendar/connectors/remove/0.3",
  "issuer": "did:key:z6MkWalletClient",
  "recipient": "did:web:vta.example",
  "issuedAt": "2026-11-30T09:00:00Z",
  "payload": {
    "connectorId": "cconn_G00g1eWorkCa1endar01"
  }
}
```

## Response

The VTA answers with a document of type `https://trusttasks.org/spec/vta/calendar/connectors/remove/0.3#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)), never a `#response` document.

```json
{
  "id": "urn:uuid:7c1e9a40-5d2b-4f3c-8a61-00000006002",
  "type": "https://trusttasks.org/spec/vta/calendar/connectors/remove/0.3#response",
  "issuer": "did:web:vta.example",
  "recipient": "did:key:z6MkWalletClient",
  "issuedAt": "2026-11-30T09:00:01Z",
  "threadId": "urn:uuid:7c1e9a40-5d2b-4f3c-8a61-00000006001",
  "payload": {
    "connector": {
      "connectorId": "cconn_G00g1eWorkCa1endar01",
      "contextId": "personal",
      "provider": "google",
      "label": "Work Google calendar",
      "state": "removing",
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
      "updatedAt": "2026-11-30T09:00:00Z",
      "lastWriteAt": "2026-11-30T09:05:00Z",
      "lastReadAt": "2026-11-30T09:05:00Z"
    }
  }
}
```

## Security & Privacy

### Data carried

In: a connector and whether to keep its calendar. Out: the connector as `removing`.

### Correlation

A connector sends the principal's calendar, as far as its write modes allow, to a provider the principal chose, and links that provider account with the VTA's calendar; the provider can correlate what it is sent with everything else it holds for that account. That is the trade the principal makes when connecting, and it is why the mode is per community and `off` is always available (VTI-CAL-103). Free/busy read back is held only as intervals (VTI-CAL-110) and counts only in the contexts the principal names (VTI-CAL-113).

### Retention

The connector is forgotten once its cleanup is done; its credential is erased at once (VTI-CAL-116).

### Consent/purpose

The principal's own calendar, connected by their own agent to an account they hold, at their request. Nothing is written or read until they grant access at the provider (VTI-CAL-101), and removing the connector removes what was written (VTI-CAL-116).
