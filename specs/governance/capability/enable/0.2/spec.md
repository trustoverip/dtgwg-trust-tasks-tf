---
slug: governance/capability/enable
version: "0.2"
title: Governance — Enable Capability
summary: A community operator enables a pluggable capability (its Trust Task handlers, registry vocabulary, lifecycle hooks, and management surfaces) for a community.
status: draft
targetFrameworkVersion: "0.7.0"
category: governance
keywords:
  - governance
  - capability
  - plugin
  - enable
  - community
authors:
  - Glenn Gore (https://github.com/stormer78)
parties:
  - role: Community operator
    requirement: REQUIRED
    member: issuer
  - role: Community governance host
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: REQUIRED
  rationale: Enabling a capability changes what the community's registry answers for and which handlers execute on its behalf — an evidentiary, state-changing governance act that may be audited after the transport has closed.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: Enabling a capability, replayed after it was disabled for cause, re-opens exactly what the disable closed. The maintainer needs to be able to refuse the older document, which means being able to date it.
sideEffects:
  level: mutating
  rationale: "Activates handlers, discovery advertisement, and lifecycle hooks for the capability; reversible via governance/capability/disable."
exposure:
  discloses: metadata
  actsAsSubject: false
errorCodes:
  - code: governance/capability/enable:unknownCapability
    meaning: The host does not know the named capability/version (not built in, and no manifest supplied).
    retryable: false
  - code: governance/capability/enable:alreadyEnabled
    meaning: The capability is already enabled for this community at a different version, or with a different config, delegate or manifest. A request naming exactly what is enabled succeeds instead.
    retryable: false
  - code: governance/capability/enable:configInvalid
    meaning: The supplied config does not validate against the capability manifest's configSchema.
    retryable: false
related:
  - governance/capability/disable
  - governance/capability/list
---

## Abstract

The **Governance — Enable Capability** Trust Task turns on a pluggable
*capability module* for a community. A capability is a named bundle —
described by a [`CapabilityManifest`](../../../_shared/0.1/governance.schema.json) —
of Trust Task spec families, trust-registry vocabulary, membership lifecycle
hooks, management surfaces, and external adapters. Communities differ in
which capabilities they need (an open-source community may enable
`git-trust`; another community never will), so **everything is off by
default**: a community with no enable record carries none of a capability's
records, handlers, or attack surface.

Enabling has three effects at the *community governance host* (the
recipient): the capability's Trust Task handlers are activated for this
community, the capability is advertised via `trust-task-discovery`, and its
declared membership lifecycle hooks begin firing.

Capabilities come in two packagings with one contract: **built-in** (the
host compiles the capability and knows its manifest) and **companion** (a
separate service with its own DID serves the capability's namespace). For a
companion, the request carries `delegate` (the companion's DID) and MUST
carry the `manifest`; the host records a namespace delegation and MUST
enforce that the delegate only writes registry tuples whose `action` appears
in the manifest's `vocabulary.actions`.

## Status of this Document

This is a **draft** *Trust Task specification* per [SPEC.md §5.3](/SPEC.md#53-maturity-levels); the schema **MAY** change without notice. Feedback via the [issue tracker](https://github.com/trustoverip/dtgwg-trust-tasks-tf/issues).

## Changes from 0.1

- **Enabling what is already enabled succeeds.** 0.1 refused any request for
  an enabled capability with `alreadyEnabled`, so a retry of a lost
  enablement failed. Under [SPEC.md §7.2](/SPEC.md#72-consumer-requirements)
  *Relationship to idempotency* a setting operation whose target already has
  the requested state succeeds, and may report whether the call changed
  anything (trustoverip/dtgwg-trust-tasks-spec#38). In 0.2 a request naming
  the enabled `version`, `config`, `delegate` and `manifest` succeeds with
  `changed: false` and the original `enabledAt`. `alreadyEnabled` keeps only
  the case that is not a repeat: the capability is enabled differently, and
  this task does not reconfigure it.
- The response gains a required `changed`.
- The examples are complete documents.

`0.1` remains published. An operator **SHOULD** read a 0.1 host's
`alreadyEnabled` as a possible success and check the current state with
[`governance/capability/list`](../../list/0.1/spec.md).

## Conformance

[[RFC2119]](https://www.rfc-editor.org/rfc/rfc2119) and [[RFC8174]](https://www.rfc-editor.org/rfc/rfc8174) key-word conventions apply.

A conforming **consumer** (the community governance host) **MUST**, once the
operator's authority is established:

1. Refuse an unknown capability or version with `unknownCapability`, and a
   `config` that does not validate with `configInvalid`.
2. Where the capability is already enabled at the requested `version`, with
   the same `config` (absent matching absent), `delegate` and `manifest`,
   change nothing and return the `#response` with `enabled: true`,
   `changed: false` and the `enabledAt` of the enablement in force.
3. Where it is enabled at another version or otherwise differently, refuse
   with `alreadyEnabled` and change nothing.
4. Otherwise enable it and return the `#response` with `enabled: true` and
   `changed: true`.

## Definitions

The `manifest` member follows the shared
[`CapabilityManifest`](../../../_shared/0.1/governance.schema.json) definition.
The `config` member is opaque to the framework: the recipient MUST validate
it against the schema named by the manifest's `configSchema` and reject
`configInvalid` on mismatch. Absent `config` means the capability's most
restrictive defaults (never its most permissive).

## Request

The *community operator* (document `issuer`) sends the request to the
*community governance host* (document `recipient`), naming the `capability`
and `version` (both REQUIRED), with optional `config`, and — for companion
capabilities — `delegate` plus the then-REQUIRED `manifest`.

### Example request

```json
{
  "id": "urn:uuid:0b6f6d1e-6a2c-4c0e-9a7e-1f2d3c4b5a69",
  "type": "https://trusttasks.org/spec/governance/capability/enable/0.2",
  "issuer": "did:web:operator.community.example",
  "recipient": "did:web:community.example",
  "issuedAt": "2026-12-17T09:00:00Z",
  "payload": {
  "capability": "git-trust",
  "version": "0.1",
  "config": {
    "grantOnRole": {
      "maintainer": { "resource": "openvtc" }
    },
    "revokeWithMembership": true
  }
  }
}
```

## Response

The *community governance host* (now the `issuer` of the response) replies
with the `#response` document reachable via `$anchor: "response"` in
`payload.schema.json`, echoing `capability` and reporting `enabled` and `changed`
(REQUIRED), with optional `version`, `enabledAt`, and `message`. Failures
use `trust-task-error`, not a `#response` document.

### Example response

```json
{
  "id": "urn:uuid:1c7e7f2f-7b3d-4d1f-8b8f-2e3d4c5b6a7a",
  "type": "https://trusttasks.org/spec/governance/capability/enable/0.2#response",
  "threadId": "urn:uuid:0b6f6d1e-6a2c-4c0e-9a7e-1f2d3c4b5a69",
  "issuer": "did:web:community.example",
  "recipient": "did:web:operator.community.example",
  "issuedAt": "2026-12-17T09:00:01Z",
  "payload": {
    "capability": "git-trust",
    "version": "0.1",
    "enabled": true,
    "changed": true,
    "enabledAt": "2026-12-17T09:00:01Z"
  }
}
```

## Security & Privacy

### Data carried

The request names a capability and version, with an optional `config`, and for a companion capability a `delegate` DID and `manifest`. The response echoes the capability and reports its state. None of these is personal data. `config` is opaque to the framework and validated against the manifest's `configSchema`. A manifest author **SHOULD NOT** define configuration that carries personal data.

**Free text.** `title` on a capability manifest is free text, bounded at 256
characters — a human-readable capability name for a management surface, not
prose. It is authored by whoever published the capability, read by the operator
looking at that surface, and **retained** by the maintainer for as long as the
manifest is installed. It carries no authorization meaning whatever: enablement
is decided from the capability's identifier and the caller's authority, never
from its title, and a surface MUST NOT let two capabilities that share a title
be distinguishable only by it.

### Correlation

Enabling a capability is visible: it is advertised through `trust-task-discovery`, so anyone who can discover the community learns which capabilities it runs. `changed` and `alreadyEnabled` tell the operator what was already enabled, which discovery would tell them anyway.

### Retention

The enablement record, with its `config` and any delegation, is kept for as long as the capability is enabled, and the record that it was enabled is kept for audit after [`governance/capability/disable`](../../disable/0.1/spec.md). A repeat that changes nothing records nothing new.

### Consent/purpose

Enabling a capability is a high-consequence governance act: it changes which
handlers execute under the community's authority and what its registry
answers for. The host **MUST** restrict it to the community's operator role,
and its own delegated-execution policy decides whether an operator's agent may
send it unattended; this specification describes the consequence and requires
no particular consent ([SPEC §7.3](/SPEC.md#73-specification-requirements) item 13).
For companion capabilities, the delegation boundary is the manifest's declared
vocabulary: the host MUST reject registry writes from the delegate outside
`vocabulary.actions`, and SHOULD treat the delegate DID's key rotation or
deactivation as suspending the delegation.
