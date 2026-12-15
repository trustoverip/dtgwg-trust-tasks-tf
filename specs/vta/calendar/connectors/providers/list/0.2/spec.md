---
slug: vta/calendar/connectors/providers/list
version: "0.2"
title: "VTA Calendar — Connectors — Providers — List"
summary: "A client asks its VTA which calendar providers it can connect, and by which ways in, so it offers the principal only what will work."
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
    The answer describes the VTA's operator configuration, which only a party with standing in a
    trust context may read.
issuedAtRequirement:
  requirement: OPTIONAL
  rationale: >-
    The task changes nothing.
sideEffects:
  level: none
  rationale: >-
    A read of the VTA's configuration and of how many connectors the principal holds.
exposure:
  discloses: metadata
  ingests: none
  actsAsSubject: false
  rationale: >-
    Out: which providers and ways in the VTA offers, whether a built-in client stands behind each,
    the CalDAV hosts the operator allows, and how many connectors the principal holds and may hold.
    Never a client identifier, a client secret or anything of any connector.
retention:
  class: exchange
  rationale: >-
    A read; nothing is kept.
errorCodes:
  - code: vta/calendar/connectors/providers/list:notFound
    meaning: "The caller has no standing in `contextId`, or the context does not exist; both are answered alike (VTI-CAL-100)."
    retryable: false
knownImplementations:
  - https://github.com/OpenVTC/verifiable-trust-infrastructure
related:
  - vta/calendar/connectors/create
  - vta/calendar/connectors/list
---

## Abstract

The **VTA Calendar — Connectors — Providers — List** Trust Task: a client asks its VTA which calendar providers it can connect, and by which ways in, so that a connect wizard offers the principal only what will work ([The Member's Calendar](https://trustoverip.github.io/dtgwg-vti-spec/), *Calendar connectors*, VTI-CAL-119 – 126).

Each provider is reached by whatever costs the principal least while staying secure (VTI-CAL-119), and what a VTA can offer depends on its operator: which OAuth clients are registered, whether a built-in client stands behind one, which CalDAV hosts may be reached, and whether a provider is turned off. A wizard reads this first and then, for instance:

- **Apple iCloud** — `caldav`, with an app-specific password the principal makes at account.apple.com.
- **Google** — `authorizationCode` with a `loopback` redirect where a built-in desktop client stands behind it; otherwise `extension` if the operator registered one; and `icsBusy` for busy time only with no grant at all. Google's device flow admits no calendar scope, so `deviceCode` is never offered for `google`.
- **Microsoft** — `deviceCode` where offered (a code entered at microsoft.com/devicelogin, from any device), else `authorizationCode`.

Version 0.2 answers the offers as `vta/calendar/connectors/_shared/0.3` shapes them: for what this VTA does not offer, a machine-readable `reason` — for a provider, and in `notOffered` for each way in to it — so a client can tell the principal, or their operator, exactly what would make it work (VTI-CAL-132).

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

The design it implements is recorded in the VTC events design note (Verifiable Trust Infrastructure, `docs/05-design-notes/vtc-events.md`, calendar connectors).

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** (the VTA) **MUST**:

1. Validate the document per [SPEC §7.2](/SPEC.md#72-consumer-requirements).
2. Answer `notFound` to a caller without standing in `contextId`, or — when it is absent — in any context (VTI-CAL-100).
3. Answer one entry for every provider its software knows, `available: false` with `unavailableBecause` for one it does not offer now (VTI-CAL-125).
4. For each OAuth provider, list in `flows` only the ways in `vta/calendar/connectors/create/0.3` would accept now, most recommended first: `authorizationCode` with each `redirectKinds` a registered client admits, and `deviceCode` only where the provider's device flow admits the scopes of VTI-CAL-105 and a client registered for it allows public-client flows — never for `google` (VTI-CAL-119, 120). Mark `builtIn` where the client is one the VTA's software ships with.
5. For `caldav`, answer `caldavHosts` where the operator restricts the hosts the VTA reaches (VTI-CAL-107). For `icsBusy`, answer `readsBusy: true` and `writes: false`.
6. Never answer a client identifier, a client secret, a redirect address, or anything of any connector beyond `connectorsHeld` (VTI-CAL-106, 125).
7. Answer `reason` beside `unavailableBecause` for a provider with `available: false`: `noClient` where no client is configured and the VTA's software ships none, `builtinOff` where it ships one but the operator turned built-in clients off and configured none, `disabledByOperator` or `unreachable` as for `unavailableBecause` (VTI-CAL-132).
8. For an OAuth provider, list in `notOffered` each way in that the VTA does not offer and why: `authorizationCode` with a `redirectKind` no client admits (`redirectNotRegistered`); `deviceCode` where no client is enabled for it (`deviceCodeDisabled`) or the provider's device flow does not admit calendar access (`deviceCodeUnsupported`, always for `google`) (VTI-CAL-119, 132).

A conforming **producer** (the client) **SHOULD** offer the principal only what this task answers, **SHOULD** show for each `reason` what the operator would have to do, in the order answered, and **SHOULD** read it again before each connection: the operator may change it at any time.

**Retry class** (VTI-OPS-060): the first — safe to repeat: it changes nothing.

## Authorization

**Standing in the trust context**: an access control entry whose act scope covers `contextId`, or — when it is absent — any context ([VTI-ACL](https://trustoverip.github.io/dtgwg-vti-spec/), VTI-CAL-100).

## Definitions

- `VtaCalendarConnectorProviderOffer`, `VtaCalendarConnectorFlowOffer`, `VtaCalendarConnectorFlow`, `VtaCalendarConnectorRedirectKind`, `VtaCalendarConnectorProvider` — see [`connectors.schema.json`](../../../_shared/0.3/connectors.schema.json).
- `VtaCalendarContextId` — see the vta/calendar family's shared definitions.

## Request

The client sends its VTA a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

```json
{
  "id": "urn:uuid:7c1e9a40-5d2b-4f3c-8a61-00000031001",
  "type": "https://trusttasks.org/spec/vta/calendar/connectors/providers/list/0.2",
  "issuer": "did:key:z6MkWalletClient",
  "recipient": "did:web:vta.example",
  "issuedAt": "2026-12-01T09:00:00Z",
  "payload": {
    "contextId": "personal"
  }
}
```

## Response

The VTA answers with a document of type `https://trusttasks.org/spec/vta/calendar/connectors/providers/list/0.2#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)), never a `#response` document.

```json
{
  "id": "urn:uuid:7c1e9a40-5d2b-4f3c-8a61-00000031002",
  "type": "https://trusttasks.org/spec/vta/calendar/connectors/providers/list/0.2#response",
  "issuer": "did:web:vta.example",
  "recipient": "did:key:z6MkWalletClient",
  "issuedAt": "2026-12-01T09:00:01Z",
  "threadId": "urn:uuid:7c1e9a40-5d2b-4f3c-8a61-00000031001",
  "payload": {
    "providers": [
      {
        "provider": "caldav",
        "available": true,
        "flows": [],
        "writes": true,
        "readsBusy": true
      },
      {
        "provider": "google",
        "available": true,
        "flows": [
          {
            "flow": "authorizationCode",
            "redirectKinds": [
              "loopback"
            ],
            "builtIn": true
          }
        ],
        "writes": true,
        "readsBusy": true
      },
      {
        "provider": "microsoft",
        "available": true,
        "flows": [
          {
            "flow": "deviceCode",
            "builtIn": true
          },
          {
            "flow": "authorizationCode",
            "redirectKinds": [
              "loopback",
              "extension"
            ],
            "builtIn": true
          }
        ],
        "writes": true,
        "readsBusy": true
      },
      {
        "provider": "icsBusy",
        "available": true,
        "flows": [],
        "writes": false,
        "readsBusy": true
      }
    ],
    "connectorsHeld": 1,
    "connectorLimit": 8
  }
}
```

## Security & Privacy

### Data carried

Out: which providers and ways in the VTA offers, whether a built-in client stands behind each, the CalDAV hosts the operator allows, and how many connectors the principal holds and may hold. Never a client identifier, a client secret or anything of any connector.

### Correlation

The answer describes the VTA's configuration, the same for every caller with standing, and how many connectors the principal holds. It is answered only to a party with standing, so it tells no stranger which providers the principal uses.

### Retention

Nothing is kept.

### Consent/purpose

Read by the principal's own client to offer them what their own agent can do.
