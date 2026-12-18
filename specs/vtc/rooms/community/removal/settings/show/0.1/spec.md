---
slug: vtc/rooms/community/removal/settings/show
version: "0.1"
title: "VTC Rooms — Community — Removal — Settings — Show"
summary: "An administrator reads the community's rules for removing a room it owns: the minimum grace period it states before any removal's purge, the default grace period, and any lowering of the minimum not yet in force."
status: draft
targetFrameworkVersion: "0.7.0"
category: governance
keywords: [vtc, rooms, community, removal, settings, minimum delay, grace period]
parties:
  - role: community administrator
    requirement: REQUIRED
    member: issuer
    identifierScope: any
  - role: community maintainer
    requirement: REQUIRED
    member: recipient
    identifierScope: public
proofRequirement:
  requirement: RECOMMENDED
  rationale: >-
    Authority is the signer's `vtc.rooms.manage` capability, which the community can establish from a verified proof or a transport-authenticated sender. A proof is recommended so the read is attributable on every transport.
issuedAtRequirement:
  requirement: RECOMMENDED
  rationale: >-
    A read of one settings record; a bounded `issuedAt` still keeps a captured request from being replayed indefinitely.
sideEffects:
  level: none
  rationale: >-
    Reads the community's removal settings. Persists nothing.
exposure:
  discloses: metadata
  ingests: none
  actsAsSubject: false
  rationale: >-
    Two durations, a pending lowering and the administrators who last changed them — administrators of the same community, shown to holders of the same capability. No room and no member.
retention:
  class: transient
  rationale: >-
    A read; the community keeps nothing.
errorCodes: []
uncheckedRules:
  - member: "/$defs/Response/properties/settings/properties/defaultGraceDays"
    rule: "`defaultGraceDays` is not less than `minimumGraceDays`."
    source: "vtc/rooms/community/removal/settings/update/0.1, Conformance item 3"
related:
  - vtc/rooms/community/removal/settings/update
  - vtc/rooms/community/remove
  - vtc/rooms/community/removal/cancel
---

## Abstract

**VTC Rooms — Community — Removal — Settings — Show** reads the rules a community states for removing the rooms it owns ([`vtc/rooms/community/remove`](../../../../../../../vtc/rooms/community/remove/0.2/spec.md)):

- **`minimumGraceDays`** — the minimum delay between a removal's request and its purge (VTI-APV-025). A removal at or above it is scheduled on its requester's authority; one below it is an expedited removal, which waits for another administrator to agree — or, in single-administrator mode, is brought forward on the requester's own bound step-up. `0` states no minimum.
- **`defaultGraceDays`** — the grace period of a removal that names none.
- **`pendingMinimum`** — a lowering of the minimum, made without another administrator's agreement outside single-administrator mode, that waits for the old minimum to run before it takes effect.

These are what an administrator needs before removing a room — how soon it can go, and whether going sooner needs someone else — and what every administrator needs to know their community's protection against a single administrator's removal. They are changed with [`vtc/rooms/community/removal/settings/update`](../../../../../../../vtc/rooms/community/removal/settings/update/0.1/spec.md).

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.7.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **community** (`recipient`):

1. **MUST** refuse a caller who holds `vtc.rooms.manage` over no room with `permissionDenied`.
2. **MUST** answer the settings in force at the moment of the read — after applying a `pendingMinimum` whose `effectiveAt` has passed — every field, to every caller it answers.
3. **MUST** answer `singleAdministratorMode` `true` while it runs in single-administrator mode (VTI-APV-022).

A conforming **producer** (the administrator's surface) **SHOULD** show these settings wherever it offers to remove a room, and **SHOULD** show a minimum of `0` as a community in which one administrator may purge a room at once.

## Authorization

The authority this task presupposes is the **`vtc.rooms.manage` capability at the community**, over any room: the settings bound every removal an administrator holding it may make, so each of them needs to read them. It is read from the signer's access-control entry — or, for a delegated signing key ([`auth/signing-key/enroll`](../../../../../../../auth/signing-key/enroll/0.2/spec.md)), the entry of the identity it acts for — at execution time. Verifying the proof establishes who asked, never that they may ([SPEC §7.2](/SPEC.md#72-consumer-requirements) item 10). The decision is the community's.

## Definitions

- `RemovalSettings`, `PendingMinimum` — see [`vtc/_shared/0.9/community-room.schema.json`](../../../../../../../vtc/_shared/0.9/community-room.schema.json).

## Request

An administrator (`issuer`) sends the community (`recipient`) a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

```json
{
  "id": "urn:uuid:00000000-0000-4000-8000-000000000001",
  "type": "https://trusttasks.org/spec/vtc/rooms/community/removal/settings/show/0.1#request",
  "issuer": "did:example:secretary",
  "recipient": "did:example:community",
  "issuedAt": "2026-12-01T08:59:00Z",
  "threadId": "urn:uuid:00000000-0000-4000-8000-0000000001ff",
  "payload": {}
}
```

## Response

The community answers with the sub-schema reachable via `$anchor: "response"`. A refusal is a `trust-task-error`.

### A seven-day minimum

```json
{
  "id": "urn:uuid:00000000-0000-4000-8000-000000000002",
  "type": "https://trusttasks.org/spec/vtc/rooms/community/removal/settings/show/0.1#response",
  "issuer": "did:example:community",
  "recipient": "did:example:secretary",
  "issuedAt": "2026-12-01T08:59:01Z",
  "threadId": "urn:uuid:00000000-0000-4000-8000-0000000001ff",
  "payload": {
    "settings": {
      "minimumGraceDays": 7,
      "defaultGraceDays": 30,
      "updatedAt": "2026-11-20T10:00:00Z",
      "updatedBy": "did:example:chair"
    }
  }
}
```

### A lowering pending until the old minimum has run

```json
{
  "id": "urn:uuid:00000000-0000-4000-8000-000000000004",
  "type": "https://trusttasks.org/spec/vtc/rooms/community/removal/settings/show/0.1#response",
  "issuer": "did:example:community",
  "recipient": "did:example:secretary",
  "issuedAt": "2026-12-02T08:00:01Z",
  "threadId": "urn:uuid:00000000-0000-4000-8000-0000000003ff",
  "payload": {
    "settings": {
      "minimumGraceDays": 7,
      "defaultGraceDays": 7,
      "pendingMinimum": {
        "minimumGraceDays": 2,
        "effectiveAt": "2026-12-08T18:00:00Z",
        "requestedBy": "did:example:chair"
      }
    }
  }
}
```

### A single-administrator community

```json
{
  "id": "urn:uuid:00000000-0000-4000-8000-000000000006",
  "type": "https://trusttasks.org/spec/vtc/rooms/community/removal/settings/show/0.1#response",
  "issuer": "did:example:household",
  "recipient": "did:example:alex",
  "issuedAt": "2026-12-02T08:00:01Z",
  "threadId": "urn:uuid:00000000-0000-4000-8000-0000000005ff",
  "payload": {
    "settings": {
      "minimumGraceDays": 0,
      "defaultGraceDays": 7,
      "updatedAt": "2026-12-01T18:00:01Z",
      "updatedBy": "did:example:alex"
    },
    "singleAdministratorMode": true
  }
}
```

## Security & Privacy

### Data carried

Nothing in; the community's removal settings out — two durations, a pending lowering, and the DIDs of the administrators who last changed or asked to change them. No room, member, key or credential.

### Correlation

The community maintainer's identifier scope is public: the community is addressed by the public DID its administrators already know it by, and the settings are one record for the whole community, the same to every caller. Reading them tells the community nothing about the reader it did not know from the signature.

### Retention

None; a read.

### Consent/purpose

Shown so that administrators know how long a removal is protected before its purge, and whether bringing one forward needs another of them.
