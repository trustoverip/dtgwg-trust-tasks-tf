---
slug: vtc/rooms/community/list
version: "0.5"
title: "VTC Rooms — Community — List"
summary: "An administrator lists the data rooms the community itself owns, with each room's state in its owner's lifecycle, label, description, tags, tier and how many members it has admitted, offered or suspended; removed rooms only when asked for."
status: draft
targetFrameworkVersion: "0.7.0"
category: governance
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
    A read that discloses no member; a bounded `issuedAt` still keeps a captured request from being replayed indefinitely.
sideEffects:
  level: none
  rationale: >-
    Reads the community's own rooms. Persists nothing.
exposure:
  discloses: metadata
  ingests: none
  actsAsSubject: false
  rationale: >-
    Each room's host record, label, description, tags, the administrators who created it and last changed its details, and counts. No member DIDs: those are vtc/rooms/community/members/list's.
retention:
  class: transient
  rationale: >-
    A read; the community keeps nothing.
errorCodes: []
related:
  - vtc/rooms/community/get
  - vtc/rooms/community/create
  - vtc/rooms/community/update
  - vtc/rooms/list
  - vtc/rooms/community/archive
  - vtc/rooms/community/remove
  - vtc/rooms/community/removal/cancel
  - vtc/rooms/community/removal/settings/show
---

## Abstract

**VTC Rooms — Community — List** returns the rooms the community owns ([`vtc/rooms/community/create`](../../../../../vtc/rooms/community/create/0.6/spec.md)), a page at a time: each room's state in its owner's lifecycle, its host record, the label, description and tags its administrators gave it, its storage config, and how many members are admitted and how many offers are open. It is the owner's view, and is distinct from [`vtc/rooms/list`](../../../../../vtc/rooms/list/0.2/spec.md), the host's view of every room the community stores, most of which it does not own.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.7.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

## Changes from 0.4

Each entry of `items` is a [`CommunityRoomV4`](../../../../../vtc/_shared/0.9/community-room.schema.json), whose `status` gains two optional members that [`vtc/rooms/community/remove/0.2`](../../../../../vtc/rooms/community/remove/0.2/spec.md) records: `removal` — when the removal was requested and by whom, the community's minimum as it stood then, `minimumPurgeAt`, whether it was expedited, any request to expedite it that awaits a decision, and the notice the other administrators were sent — and `retirement`, how the retirement of the room's identity through [`rooms/owner/retire`](../../../../../rooms/owner/retire/0.1/spec.md) stands. `states` reads the same `RoomState`, now from [`vtc/_shared/0.9`](../../../../../vtc/_shared/0.9/community-room.schema.json), unchanged. Nothing else changes; each item gains only optional members, but is a new generated type, so `0.5` does not declare `extends`. Released as a `MINOR` increment under [§5.2](/SPEC.md#52-compatibility-rules)'s `draft` allowance. `0.4` remains published.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **community** (`recipient`):

1. **MUST** refuse a caller without `vtc.rooms.manage` with `permissionDenied`.
2. **MUST** list only rooms whose owner is the community itself.
3. **MUST NOT** return member DIDs, keys or credentials.
4. **MUST**, when `tag` is present, list only the rooms whose `tags` contain it, compared as exact strings, with `nextCursor` paging within that filter.
5. **MUST**, when `states` is present, list only the rooms whose `status.state` is one of them, and when it is absent, every room whose `status.state` is not `removed`; with `tag`, both filters apply, and `nextCursor` pages within them.
6. **MUST** report each room's `status` as it stands at the moment of the read, `removal` and `retirement` included where [`vtc/rooms/community/remove/0.2`](../../../../../vtc/rooms/community/remove/0.2/spec.md) recorded them, and for a room `purging` or `removed`, `room` as the host record last stood before the purge began.

## Authorization

The authority this task presupposes is the **`vtc.rooms.manage` capability at the community**: the standing to run the rooms the community owns — create them, describe them, admit and remove their members, archive and remove them. It is distinct from `vtc.rooms.admin`, the community's authority as a **host** (storage, limits, usage, over every room it stores), because a community may let someone run its board room without letting them reassign every room's storage, and the reverse; [`vtc/roles/define`](../../../../../vtc/roles/define/0.1/spec.md) can place either in a role's ceiling. It is read from the signer's access-control entry — or, for a delegated signing key ([`auth/signing-key/enroll`](../../../../../auth/signing-key/enroll/0.2/spec.md)), the entry of the identity it acts for — at execution time. Verifying the proof establishes who asked, never that they may ([SPEC §7.2](/SPEC.md#72-consumer-requirements) item 10). The decision is the community's.

**This is the owner's authority, exercised through the owner's key holder.** The community is the room's owner, and its own VTA holds the room's signing key and, on a sealed tier, the community's place in the room's group. The community acts on the room by sending its VTA the same `rooms/owner/*` and `rooms/keys/*` tasks any owner's key holder serves, as itself; the VTA applies its own gates to each. The community holds no room key and no group secret.

## Request

```json
{
  "id": "urn:uuid:00000000-0000-4000-8000-000000000001",
  "type": "https://trusttasks.org/spec/vtc/rooms/community/list/0.5#request",
  "issuer": "did:example:administrator",
  "recipient": "did:example:community",
  "issuedAt": "2026-10-14T10:00:00Z",
  "threadId": "urn:uuid:00000000-0000-4000-8000-0000000001ff",
  "payload": {
    "limit": 50,
    "tag": "board",
    "states": ["active", "archived"]
  }
}
```

## Response

The sub-schema reachable via `$anchor: "response"`: one page, and `nextCursor` while more remain.

```json
{
  "id": "urn:uuid:00000000-0000-4000-8000-000000000002",
  "type": "https://trusttasks.org/spec/vtc/rooms/community/list/0.5#response",
  "issuer": "did:example:community",
  "recipient": "did:example:administrator",
  "issuedAt": "2026-10-14T10:00:01Z",
  "threadId": "urn:uuid:00000000-0000-4000-8000-0000000001ff",
  "payload": {
    "items": [
      {
        "room": {
          "roomId": "did:webvh:example.com:rooms:board",
          "ownerDid": "did:example:community",
          "visibility": "private",
          "retentionPolicy": "chained",
          "epoch": 1,
          "lifecycle": "live",
          "epochExpiresAt": "2026-10-19T00:00:00Z",
          "retentionDays": 90,
          "createdAt": "2025-10-14T10:00:00Z",
          "updatedAt": "2025-10-14T10:00:00Z"
        },
        "label": "Board pack",
        "status": {
          "state": "active"
        },
        "storageConfig": "local",
        "admitted": 0,
        "offered": 0,
        "ownerAuthorityValidUntil": "2027-10-14T10:00:00Z",
        "createdBy": "did:example:administrator"
      }
    ]
  }
}
```

## Security & Privacy

### Data carried

Host records, labels, descriptions, tags and counts for rooms the community owns, and the DIDs of the administrators who created them and last changed their details — administrators of the same community, shown to holders of the same capability. No member DID, key or credential.

### Correlation

The community maintainer's identifier scope is public: the community is addressed by its public DID because it is the party administrators, members and the rooms it owns already know it by: it is the room's owner of record and the issuer members' admissions trace back to, and a pairwise identifier per caller would make a room's owner differ by who asks. The answer links nothing a member did to any room.

### Retention

None; a read.

### Consent/purpose

Shown so the owner can run its rooms.
