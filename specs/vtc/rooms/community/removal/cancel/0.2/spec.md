---
slug: vtc/rooms/community/removal/cancel
version: "0.2"
title: "VTC Rooms — Community — Removal — Cancel"
summary: "Any administrator who may remove a data room the community owns cancels its scheduled removal before the purge begins: the room returns to archived with noAccess, its content intact, and the other administrators are told."
status: draft
targetFrameworkVersion: "0.7.0"
category: governance
keywords: [vtc, rooms, community, removal, cancel, grace period]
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
  requirement: REQUIRED
  rationale: >-
    Keeps a room's content that an administrator scheduled for destruction. It must be attributable to its requester after the transport has closed.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: >-
    Consequential, so SPEC §7.3 item 17 sets REQUIRED as the floor. A replayed cancellation could keep a room administrators have since scheduled for removal again.
sideEffects:
  level: mutating
  rationale: >-
    Records the room `archived` with `noAccess`, clears its `purgeAt` and removal schedule, and closes the removal's notice and any open request to expedite it. Changes nothing at the room's host or its VTA.
subjectPath: /roomId
exposure:
  discloses: metadata
  ingests: metadata
  actsAsSubject: false
  rationale: >-
    The request names a room; the response is the room as administrators see it. No member DID.
retention:
  class: durable
  rationale: >-
    The room's state persists until changed; each change is kept in the community's audit trail with its reason.
errorCodes:
  - code: vtc/rooms/community/removal/cancel:notFound
    meaning: "The community owns no room with this identifier. A room it only hosts is `notFound` here too: its owner is someone else."
    retryable: false
  - code: vtc/rooms/community/removal/cancel:wrongState
    meaning: "The room is not scheduled for removal: there is nothing to cancel in `active` or `archived`, and a purge cannot be cancelled once it has begun. `details.state` is the room's state."
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      required:
        - state
      properties:
        state:
          type: string
          enum:
            - active
            - archived
            - purging
            - removed
related:
  - vtc/rooms/community/remove
  - vtc/rooms/community/archive
  - vtc/rooms/community/unarchive
  - vtc/rooms/community/get
  - vtc/admin/actions/list
---

## Abstract

A removal ([`vtc/rooms/community/remove`](../../../../../../vtc/rooms/community/remove/0.2/spec.md)) leaves the room `removalScheduled` until `purgeAt`, its content intact and nobody but the community able to reach it. **VTC Rooms — Community — Removal — Cancel** is the window's other end: it keeps the room. **Any** administrator who may remove the room may cancel its removal — not only the one who asked for it (VTI-APV-025 item 2). The room returns to **`archived`** with **`noAccess`** — the state a scheduled removal holds it in — and its suspended members stay suspended. To reopen the room to them, an administrator then archives it `readOnly` or unarchives it ([`vtc/rooms/community/archive`](../../../../../../vtc/rooms/community/archive/0.1/spec.md), [`vtc/rooms/community/unarchive`](../../../../../../vtc/rooms/community/unarchive/0.1/spec.md)), each a separate, deliberate act.

Cancelling is possible only until the purge begins. Once the room is `purging`, its content is being destroyed and its identity retired, and nothing undoes that.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.7.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

## Changes from 0.1

- The response's `room` is a [`CommunityRoomV4`](../../../../../../vtc/_shared/0.9/community-room.schema.json), whose `status` carries the removal's schedule and the retirement's outcome, as [`vtc/rooms/community/remove/0.2`](../../../../../../vtc/rooms/community/remove/0.2/spec.md) records them.
- A cancellation ends the removal's schedule (`status.removal`), closes the removal's notice and any open request to expedite it, and tells the other administrators who may remove the room (items 3, 5). That any of them may cancel, which `0.1` left to its capability check, is stated (item 1).

Released as a `MINOR` increment under [§5.2](/SPEC.md#52-compatibility-rules)'s `draft` allowance. `0.1` remains published.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **community** (`recipient`):

1. **MUST** refuse a caller without `vtc.rooms.manage` over the room with `permissionDenied`, and **MUST** answer `notFound` for a room it does not own. It **MUST** accept a cancellation from every holder of that capability over the room, whoever requested the removal (VTI-APV-025 item 2).
2. **MUST** answer `wrongState` for a room that is not `removalScheduled` — including one whose `purgeAt` has passed and whose purge has begun. The decision whether the purge has begun and the cancellation are one atomic step: a room is never both cancelled and purged.
3. **MUST** record the room `archived` with `access` `noAccess`, clear `purgeAt` and `removal`, and **MUST NOT** begin its purge. It **MUST** close any open action holding a request to expedite the removal, and the removal's notice, with `invalidated`.
4. **MUST NOT** restore any suspended member, lift the room's write freeze, or ask the room's host or its VTA for anything: a cancellation returns the room to the state the removal held it in, and nothing more.
5. **MUST** tell every other administrator holding `vtc.rooms.manage` over the room that the removal was cancelled, and by whom, as [`vtc/rooms/community/remove/0.2`](../../../../../../vtc/rooms/community/remove/0.2/spec.md) item 8 tells them of a removal.
6. **MUST** set `status.changedAt` and `status.changedBy`, and write one audit record carrying the requester, the room, the `purgeAt` it cancelled, the removal's `requestedAt` and requester, and `reason`.

A conforming **producer** (the administrator's surface):

1. **SHOULD** show the requester, before the request is signed, that the room returns to `archived` with `noAccess`, and that reopening it to its members is a separate act.
2. **SHOULD** offer a cancel control to every administrator it shows a scheduled removal to who may remove the room, not only to its requester.

## Authorization

The authority this task presupposes is the **`vtc.rooms.manage` capability at the community, over the room**: the standing to run the rooms the community owns — create them, describe them, admit and remove their members, archive and remove them. It is read from the signer's access-control entry — or, for a delegated signing key ([`auth/signing-key/enroll`](../../../../../../auth/signing-key/enroll/0.2/spec.md)), the entry of the identity it acts for — at execution time. Verifying the proof establishes who asked, never that they may ([SPEC §7.2](/SPEC.md#72-consumer-requirements) item 10). The decision is the community's.

**The model this task is designed for.** A cancellation destroys nothing and grants nothing — it keeps what a removal would have destroyed, in a state no member can reach. A community records it in its audit trail with its `reason` and executes it on the requester's authority alone, **without** an operation-bound step-up and without a second administrator's consent, so that stopping a removal is never harder than making it. A community whose policy asks for more applies it as it does to any act; whether either is required is the community's policy, which this specification does not declare ([SPEC §7.3](/SPEC.md#73-specification-requirements) item 13).

## Definitions

- `CommunityRoomV4`, `RoomStatusV2`, `RemovalSchedule` — see [`vtc/_shared/0.9/community-room.schema.json`](../../../../../../vtc/_shared/0.9/community-room.schema.json); `Reason` — see [`vtc/_shared/0.1/community-room.schema.json`](../../../../../../vtc/_shared/0.1/community-room.schema.json).

## Request

An administrator (`issuer`) sends the community (`recipient`) a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### Another administrator cancels a removal

```json
{
  "id": "urn:uuid:00000000-0000-4000-8000-000000000001",
  "type": "https://trusttasks.org/spec/vtc/rooms/community/removal/cancel/0.2#request",
  "issuer": "did:example:treasurer",
  "recipient": "did:example:community",
  "issuedAt": "2026-12-03T09:00:00Z",
  "threadId": "urn:uuid:00000000-0000-4000-8000-0000000001ff",
  "payload": {
    "roomId": "did:webvh:example.com:rooms:board",
    "reason": "The auditors asked for the 2026 papers to be kept until the audit closes."
  }
}
```

## Response

The community answers with the sub-schema reachable via `$anchor: "response"`. A refusal is a `trust-task-error`.

```json
{
  "id": "urn:uuid:00000000-0000-4000-8000-000000000002",
  "type": "https://trusttasks.org/spec/vtc/rooms/community/removal/cancel/0.2#response",
  "issuer": "did:example:community",
  "recipient": "did:example:treasurer",
  "issuedAt": "2026-12-03T09:00:01Z",
  "threadId": "urn:uuid:00000000-0000-4000-8000-0000000001ff",
  "payload": {
    "room": {
      "room": {
        "roomId": "did:webvh:example.com:rooms:board",
        "ownerDid": "did:example:community",
        "visibility": "attributed",
        "retentionPolicy": "chained",
        "epoch": 4,
        "lifecycle": "live",
        "epochExpiresAt": "2027-10-14T10:00:00Z",
        "retentionDays": 90,
        "createdAt": "2025-10-14T10:00:00Z",
        "updatedAt": "2026-10-30T16:00:00Z"
      },
      "label": "Board pack — 2026",
      "status": {
        "state": "archived",
        "access": "noAccess",
        "changedAt": "2026-12-03T09:00:01Z",
        "changedBy": "did:example:treasurer"
      },
      "tags": ["board"],
      "storageConfig": "local",
      "admitted": 0,
      "offered": 0,
      "suspended": 6,
      "ownerAuthorityValidUntil": "2027-12-01T09:00:01Z",
      "createdBy": "did:example:administrator"
    }
  }
}
```

## Security & Privacy

### Data carried

A room identifier and a reason in; the room as administrators see it out. No member DID. The other administrators who may remove the room are told of the cancellation, its reason included, so `reason` **MUST NOT** carry personal data a community would not show them.

### Correlation

The community maintainer's identifier scope is public: the community is addressed by its public DID because it is the party administrators, members and the rooms it owns already know it by: it is the room's owner of record and the issuer members' admissions trace back to, and a pairwise identifier per caller would make a room's owner differ by who asks. A cancellation sends nothing to the room's host or its VTA.

### Retention

The room's state persists until changed; each change, with its reason, is in the community's audit trail.

### Consent/purpose

Keeping a room is the owner's, and needs no consent from its members, who cannot reach it until it is reopened.
