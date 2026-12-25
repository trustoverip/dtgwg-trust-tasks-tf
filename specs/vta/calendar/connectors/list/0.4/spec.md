---
slug: vta/calendar/connectors/list
version: "0.4"
extends: "0.3"
title: "VTA Calendar — Connectors — List"
summary: "A client lists the principal's calendar connectors it has standing to see, with their state, write modes, free/busy choice and last activity — never a credential."
status: draft
targetFrameworkVersion: "0.8.0"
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
  requirement: RECOMMENDED
  rationale: >-
    A read that changes nothing, normally carried by an authenticated transport between a client
    and its own VTA.
sideEffects:
  level: none
  rationale: >-
    Reads the connectors; persists nothing.
retryClass: none
exposure:
  discloses: metadata
  ingests: none
  actsAsSubject: false
  rationale: >-
    Out: the connectors' labels, providers, write modes, free/busy choices, states and last
    activity. In: an optional context.
retention:
  class: exchange
  rationale: >-
    A listing.
errorCodes: []
knownImplementations:
  - https://github.com/OpenVTC/verifiable-trust-infrastructure
related:
  - vta/calendar/connectors/create
  - vta/calendar/connectors/authorize/complete
  - vta/calendar/connectors/show
  - vta/calendar/connectors/update
  - vta/calendar/connectors/remove
  - vta/calendar/feeds/create
---

## Abstract

The **VTA Calendar — Connectors — List** Trust Task: a client lists the principal's calendar connectors. It is part of calendar connectors: the member's VTA writes the principal's calendar into a calendar they hold at a provider — Google Calendar, Microsoft 365 / Outlook, or a CalDAV server such as Apple iCloud, Fastmail or Nextcloud — and reads free/busy back ([The Member's Calendar](https://trustoverip.github.io/dtgwg-vti-spec/), *Calendar connectors*, VTI-CAL-100 – 126).

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.8.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

The design it implements is recorded in the VTC events design note (Verifiable Trust Infrastructure, `docs/05-design-notes/vtc-events.md`, calendar connectors).

## Changes from 0.3

Filtering by a context is now stated (VTI-CAL-100; Conformance item 5). With `contextId`, a VTA answers every connector that **serves** the context — one it is the owning context of, or one whose `coverage` or `busy.contextIds` names it — not only the connectors the context owns, and each still only where the caller has standing in every context the connector covers (item 2). A connector is held in the one context it was created in and may serve others; a reader asking what writes into a context, or counts busy time from it, needs the second kind as much as the first. `0.3` said only what the list holds without `contextId`, which left an implementation free to read the filter as ownership.

The request, the response and the error codes are unchanged, so this version declares `extends: "0.3"`. `0.3` remains published.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** (the VTA) **MUST**:

1. Validate the document per [SPEC §7.2](/SPEC.md#72-consumer-requirements).
2. Answer only connectors whose every covered context the caller has standing in, and nothing about others (VTI-CAL-100).
3. Never answer a credential, an authorization request or the provider account's name or address (VTI-CAL-106), a device authorization's user code (VTI-CAL-121), or an `icsBusy` connector's address (VTI-CAL-124).

Version 0.2 answers each connector as `vta/calendar/connectors/_shared/0.2` shapes it, so it can carry the `icsBusy` provider, the `awaitingUser` state, the new fault classes and the `flow` a grant was taken by.

Version 0.3 answers each connector as `vta/calendar/connectors/_shared/0.3` shapes it, with `calendars` (VTI-CAL-127). Without `contextId` it answers every connector the caller has standing in every context of — one connector serving several contexts is listed once (VTI-CAL-100, 130).
4. Without `contextId`, answer each connector the caller has standing in every context of once, however many contexts it serves (VTI-CAL-130).
5. With `contextId`, answer every connector that serves that context — one whose owning context it is, or whose `coverage` or `busy.contextIds` names it — and not only those it owns, each once and each only as item 2 admits (VTI-CAL-100).

**Retry class** (VTI-OPS-060): the first — safe to repeat: it changes nothing.

## Authorization

**Standing in the trust context**: an access control entry whose act scope covers the connector's context, and — for every context a connector's `coverage` or `busy.contextIds` names — standing there too ([VTI-ACL](https://trustoverip.github.io/dtgwg-vti-spec/), VTI-CAL-100). A party without that standing learns nothing of the connector: it is answered as one that does not exist.

## Definitions

- `VtaCalendarConnector`, `VtaCalendarConnectorCoverage`, `VtaCalendarConnectorBusy`, `VtaCalendarConnectorAuthorization` and the other shapes — see [`connectors.schema.json`](../../_shared/0.3/connectors.schema.json).
- `VtaCalendarContextId`, `VtaCalendarDid`, `VtaCalendarInstant` — see the vta/calendar family's shared definitions.

## Request

The client sends its VTA a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

```json
{
  "id": "urn:uuid:7c1e9a40-5d2b-4f3c-8a61-00000003001",
  "type": "https://trusttasks.org/spec/vta/calendar/connectors/list/0.4",
  "issuer": "did:key:z6MkWalletClient",
  "recipient": "did:web:vta.example",
  "issuedAt": "2026-11-30T09:00:00Z",
  "payload": {
    "contextId": "personal"
  }
}
```

## Response

The VTA answers with a document of type `https://trusttasks.org/spec/vta/calendar/connectors/list/0.4#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)), never a `#response` document.

```json
{
  "id": "urn:uuid:7c1e9a40-5d2b-4f3c-8a61-00000003002",
  "type": "https://trusttasks.org/spec/vta/calendar/connectors/list/0.4#response",
  "issuer": "did:web:vta.example",
  "recipient": "did:key:z6MkWalletClient",
  "issuedAt": "2026-11-30T09:00:01Z",
  "threadId": "urn:uuid:7c1e9a40-5d2b-4f3c-8a61-00000003001",
  "payload": {
    "connectors": [
      {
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
        "updatedAt": "2026-11-30T09:01:00Z",
        "lastWriteAt": "2026-11-30T09:05:00Z",
        "lastReadAt": "2026-11-30T09:05:00Z"
      }
    ]
  }
}
```

## Security & Privacy

### Data carried

Out: the connectors' labels, providers, write modes, free/busy choices, states and last activity. In: an optional context.

### Correlation

A connector sends the principal's calendar, as far as its write modes allow, to a provider the principal chose, and links that provider account with the VTA's calendar; the provider can correlate what it is sent with everything else it holds for that account. That is the trade the principal makes when connecting, and it is why the mode is per community and `off` is always available (VTI-CAL-103). Free/busy read back is held only as intervals (VTI-CAL-110) and counts only in the contexts the principal names (VTI-CAL-113).

### Retention

A listing.

### Consent/purpose

The principal's own calendar, connected by their own agent to an account they hold, at their request. Nothing is written or read until they grant access at the provider (VTI-CAL-101), and removing the connector removes what was written (VTI-CAL-116).
