---
slug: vtc/rooms/community/removal/settings/update
version: "0.1"
title: "VTC Rooms — Community — Removal — Settings — Update"
summary: "An administrator changes the community's minimum grace period before a room removal's purge, and its default. A raise takes effect at once; an unagreed lowering only once the old minimum has run, unless single-administrator mode puts it in force on the requester's step-up."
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
  requirement: REQUIRED
  rationale: >-
    Changes how long every room the community owns is protected between a removal's request and its purge. It must be attributable to its requester after the transport has closed, and it is the payload another administrator agrees to when a lowering is held.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: >-
    Consequential, so SPEC §7.3 item 17 sets REQUIRED as the floor. A replayed earlier update would silently restore a minimum administrators have since changed.
sideEffects:
  level: mutating
  rationale: >-
    Replaces the community's removal settings, or records a lowering of the minimum that takes effect later. Moves no removal already scheduled, and a later update restores what an earlier one changed.
exposure:
  discloses: metadata
  ingests: metadata
  actsAsSubject: false
  rationale: >-
    Two durations and a reason in; the settings out. No room and no member.
retention:
  class: durable
  rationale: >-
    The settings bound every removal requested while they are in force, until the next update; each change, with its reason, is kept in the community's audit trail.
errorCodes:
  - code: vtc/rooms/community/removal/settings/update:defaultBelowMinimum
    meaning: "`defaultGraceDays` is less than the request's `minimumGraceDays`: a removal naming no grace period would be an expedited removal. Nothing was stored. `details.minimumGraceDays` is the request's minimum."
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      required:
        - minimumGraceDays
      properties:
        minimumGraceDays:
          type: integer
          minimum: 0
          maximum: 365
uncheckedRules:
  - member: "/properties/defaultGraceDays"
    rule: "`defaultGraceDays` is not less than `minimumGraceDays`; otherwise `defaultBelowMinimum`."
    source: "Conformance item 3"
  - member: "/$defs/Response/properties/settings/properties/defaultGraceDays"
    rule: "`defaultGraceDays` is not less than `minimumGraceDays`."
    source: "Conformance item 3"
related:
  - vtc/rooms/community/removal/settings/show
  - vtc/rooms/community/remove
  - vtc/rooms/community/removal/cancel
  - vtc/admin/actions/list
  - vtc/admin/actions/show
---

## Abstract

**VTC Rooms — Community — Removal — Settings — Update** replaces the rules a community states for removing the rooms it owns ([`vtc/rooms/community/remove`](../../../../../../../vtc/rooms/community/remove/0.2/spec.md)): the **minimum** grace period between a removal's request and its purge (VTI-APV-025), and the **default** grace period of a removal that names none. The request carries both, and a reason.

The minimum is what keeps one administrator from destroying a room alone and at once, so the two directions are not alike:

- **Raising** the minimum, or keeping it, adds protection and takes effect at once.
- **Lowering** it removes protection. The community may hold a lowering for another administrator's agreement, as it holds other changes that remove a protection (VTI-APV-020); once agreed, it takes effect at once. In single-administrator mode (VTI-APV-022), where there is nobody else to agree, the requester's own step-up bound to the request stands in for that agreement: the lowering takes effect at once and is audited at the community's highest severity (VTI-APV-025). Otherwise a lowering made **without** another administrator's agreement takes effect only once the minimum it replaces has run from the request, and is shown meanwhile as `pendingMinimum`, so that it never brings a removal forward sooner than the old minimum would have.

A change never moves a removal already scheduled: each removal keeps the minimum that stood when it was first requested.

A community that needs to remove rooms at once on one administrator's word — and has decided so in advance — states a minimum of `0`.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.7.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **community** (`recipient`):

1. **MUST** refuse with `permissionDenied` a caller whose `vtc.rooms.manage` is not over every room the community owns: the settings bound the removal of every one of them.
2. **MUST**, before storing anything, apply a `pendingMinimum` whose `effectiveAt` has passed, and judge the request against the settings that result.
3. **MUST** refuse with `defaultBelowMinimum` when `defaultGraceDays` is less than the request's `minimumGraceDays`. While a lowering is pending, the default it applies is the larger of `defaultGraceDays` and the minimum in force.
4. **MUST**, when the request's `minimumGraceDays` is not less than the minimum in force, store both values at once and clear any `pendingMinimum`.
5. **MUST NOT**, when the request's `minimumGraceDays` is less than the minimum in force — a **lowering** — put it in force on its requester's request alone before the minimum in force has run from the request. It **MUST** do one of these:
   - put it in force at once on the agreement of an administrator other than the requester whose `vtc.rooms.manage` is over every room the community owns. A community holding it for that agreement **SHOULD** park it as an administrative action of category `approval`, kind `rooms.community.removal.settings` and threshold one, answering with `trust-task-next-step` naming [`vtc/admin/actions/show/0.3`](../../../../../../../vtc/admin/actions/show/0.3/spec.md) and the action — the pattern of [`vtc/admin/actions/list`](../../../../../../../vtc/admin/actions/list/0.3/spec.md) — and **MUST** re-check, when the action completes, that the minimum in force is the one the lowering was judged against (VTI-APV-017);
   - in single-administrator mode (VTI-APV-022), put it in force at once on the requester's re-authentication bound to this one document (VTI-APV-015), which there stands in for that agreement (VTI-APV-025). Without one, it **MUST** answer with the refusal its own step-up mechanism defines, changing nothing; the same document is sent again once the step is done. This is what it **MUST** do in single-administrator mode; or
   - record it as `pendingMinimum`, with `effectiveAt` the request's time plus the minimum in force, store `defaultGraceDays`, and answer with the settings. This is what it **MUST** do outside single-administrator mode where it does not hold the lowering for agreement, or where no other such administrator exists.

   A later update replaces a `pendingMinimum`: a raise or an equal minimum clears it, and a new lowering is judged afresh against the minimum in force.
6. **MUST NOT** change the `minimumGraceDays` or `minimumPurgeAt` of any removal already requested, or its `purgeAt`.
7. **MUST** tell every other administrator whose `vtc.rooms.manage` is over any room the community owns of a change to `minimumGraceDays` — one in force and one pending alike — with the old and new values, when the new one takes effect, and whether it was put in force in single-administrator mode. It **SHOULD** do so with an administrative action of category `acknowledge` and kind `rooms.community.removal.settings`.
8. **MUST** record `updatedAt` and `updatedBy` when a change takes effect, and write one audit record for each request, carrying the requester, the old and new values, whether the new minimum is in force or pending and from when, and `reason` — at the community's highest severity for a lowering put in force in single-administrator mode (VTI-APV-022 item 4); and one when a pending minimum takes effect.

A conforming **producer** (the administrator's surface):

1. **MUST**, when the request lowers the minimum, say before it is signed that it removes a protection against one administrator's removal, and whether it takes effect at once or only after the old minimum.
2. **SHOULD**, when the request's minimum is below 7 days, say that VTI-APV-025 recommends at least 7.

## Authorization

The authority this task presupposes is the **`vtc.rooms.manage` capability at the community, over every room it owns** — the standing to remove any of them, whose protection the settings decide. It is read from the signer's access-control entry — or, for a delegated signing key ([`auth/signing-key/enroll`](../../../../../../../auth/signing-key/enroll/0.2/spec.md)), the entry of the identity it acts for — at execution time. Verifying the proof establishes who asked, never that they may ([SPEC §7.2](/SPEC.md#72-consumer-requirements) item 10). The decision is the community's.

**The model this task is designed for.** A raise executes on the requester's authority alone, with a step-up of the requester's bound to this document where the community uses one: adding protection is never harder than removing it. A lowering is a change that removes a protection, which VTI-APV-020 recommends be agreed by someone other than its requester; whether the community asks for that agreement, and whose, is its policy, which this specification does not declare ([SPEC §7.3](/SPEC.md#73-specification-requirements) item 13). What it fixes is that a lowering nobody else agreed to cannot shorten what the old minimum promised, except in single-administrator mode on the requester's bound re-authentication, audited at the highest severity (item 5).

## Definitions

- `RemovalSettings`, `PendingMinimum` — see [`vtc/_shared/0.9/community-room.schema.json`](../../../../../../../vtc/_shared/0.9/community-room.schema.json); `Reason` — see [`vtc/_shared/0.1/community-room.schema.json`](../../../../../../../vtc/_shared/0.1/community-room.schema.json).
- **Minimum in force** — `minimumGraceDays` as [`vtc/rooms/community/removal/settings/show`](../../../../../../../vtc/rooms/community/removal/settings/show/0.1/spec.md) would answer it at the moment of the request.
- **Lowering** — an update whose `minimumGraceDays` is less than the minimum in force.

## Request

An administrator (`issuer`) sends the community (`recipient`) a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### Raise the minimum

```json
{
  "id": "urn:uuid:00000000-0000-4000-8000-000000000001",
  "type": "https://trusttasks.org/spec/vtc/rooms/community/removal/settings/update/0.1#request",
  "issuer": "did:example:chair",
  "recipient": "did:example:community",
  "issuedAt": "2026-11-20T10:00:00Z",
  "threadId": "urn:uuid:00000000-0000-4000-8000-0000000001ff",
  "payload": {
    "minimumGraceDays": 7,
    "defaultGraceDays": 30,
    "reason": "Board resolution 2026-14: a week's notice before any room is destroyed."
  }
}
```

### Lower the minimum in a single-administrator community

```json
{
  "id": "urn:uuid:00000000-0000-4000-8000-000000000003",
  "type": "https://trusttasks.org/spec/vtc/rooms/community/removal/settings/update/0.1#request",
  "issuer": "did:example:alex",
  "recipient": "did:example:household",
  "issuedAt": "2026-12-01T18:00:00Z",
  "threadId": "urn:uuid:00000000-0000-4000-8000-0000000003ff",
  "payload": {
    "minimumGraceDays": 0,
    "defaultGraceDays": 7,
    "reason": "Household rooms are mine alone; I want to be able to remove one at once."
  }
}
```

## Response

The community answers with the sub-schema reachable via `$anchor: "response"`, or — for a lowering it holds for another administrator's agreement — with `trust-task-next-step`. A refusal is a `trust-task-error`; a single-administrator community asked to lower its minimum without a step-up bound to the request answers with the refusal its step-up mechanism defines.

### Raised, in force at once

```json
{
  "id": "urn:uuid:00000000-0000-4000-8000-000000000002",
  "type": "https://trusttasks.org/spec/vtc/rooms/community/removal/settings/update/0.1#response",
  "issuer": "did:example:community",
  "recipient": "did:example:chair",
  "issuedAt": "2026-11-20T10:00:01Z",
  "threadId": "urn:uuid:00000000-0000-4000-8000-0000000001ff",
  "payload": {
    "settings": {
      "minimumGraceDays": 7,
      "defaultGraceDays": 30,
      "updatedAt": "2026-11-20T10:00:01Z",
      "updatedBy": "did:example:chair"
    }
  }
}
```

### Lowered in a single-administrator community, in force at once

The request above, sent again with Alex's step-up bound to it.

```json
{
  "id": "urn:uuid:00000000-0000-4000-8000-000000000004",
  "type": "https://trusttasks.org/spec/vtc/rooms/community/removal/settings/update/0.1#response",
  "issuer": "did:example:household",
  "recipient": "did:example:alex",
  "issuedAt": "2026-12-01T18:00:01Z",
  "threadId": "urn:uuid:00000000-0000-4000-8000-0000000003ff",
  "payload": {
    "settings": {
      "minimumGraceDays": 0,
      "defaultGraceDays": 7,
      "updatedAt": "2026-12-01T18:00:01Z",
      "updatedBy": "did:example:alex"
    }
  }
}
```

### Lowered without agreement, pending until the old minimum has run

A community with several administrators that does not hold the lowering for another's agreement.

```json
{
  "id": "urn:uuid:00000000-0000-4000-8000-000000000006",
  "type": "https://trusttasks.org/spec/vtc/rooms/community/removal/settings/update/0.1#response",
  "issuer": "did:example:community",
  "recipient": "did:example:chair",
  "issuedAt": "2026-12-01T18:00:01Z",
  "threadId": "urn:uuid:00000000-0000-4000-8000-0000000005ff",
  "payload": {
    "settings": {
      "minimumGraceDays": 7,
      "defaultGraceDays": 7,
      "pendingMinimum": {
        "minimumGraceDays": 2,
        "effectiveAt": "2026-12-08T18:00:00Z",
        "requestedBy": "did:example:chair"
      },
      "updatedAt": "2026-12-01T18:00:01Z",
      "updatedBy": "did:example:chair"
    }
  }
}
```

## Security & Privacy

**Lowering the minimum is how one administrator of several would otherwise defeat it.** If a lowering took effect at once on one administrator's word, the minimum would protect nothing: lower it to `0`, remove, raise it again. So a lowering nobody else agreed to waits out the minimum it replaces, and every other administrator is told of it, so that the window in which they can object is the one the old minimum promised.

**In single-administrator mode there is nobody else to protect against.** The one administrator already holds every authority the community has, so the requester's re-authentication bound to the request puts a lowering in force at once, as it stands in for every consent the mode waives (VTI-APV-022, VTI-APV-025). It shows that the holder of the additional factor meant the change, not merely that someone holds a signing key (VTI-APV-015); the change is audited at the highest severity and reported to every administrator.

### Data carried

Two durations and a reason in; the settings out. The other administrators are told of a change to the minimum, its reason included, so `reason` **MUST NOT** carry personal data a community would not show them.

### Correlation

The community maintainer's identifier scope is public: the community is addressed by the public DID its administrators already know it by. The settings are one record for the whole community, and name no room or member.

### Retention

The settings persist until replaced; each change, with its reason, is in the community's audit trail.

### Consent/purpose

The settings decide how long the community's administrators have to see and stop a removal before a room's content is destroyed. They are read in no other decision.
