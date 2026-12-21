---
slug: vtc/rooms/community/remove
version: "0.2"
title: "VTC Rooms — Community — Remove"
summary: "An administrator removes an archived room the community owns. Other administrators are told; after the community's minimum grace period, or sooner on another administrator's agreement or a single administrator's step-up, its identity is retired and its content purged."
status: draft
targetFrameworkVersion: "0.7.0"
category: governance
keywords: [vtc, rooms, community, remove, removal, purge, retire, grace period, minimum delay, expedited]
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
    Schedules the destruction of a room's content, and asks for it at once when `graceDays` is `0`. It must be attributable to its requester after the transport has closed, and it is the payload another administrator agrees to when a removal is expedited.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: >-
    Consequential, so SPEC §7.3 item 17 sets REQUIRED as the floor. A replayed removal could destroy a room whose scheduled removal administrators have since cancelled.
sideEffects:
  level: destructive
  rationale: >-
    Withdraws every credential at the room's host if that is not already done; records the room `removalScheduled` and, when the grace period ends, has the community's VTA retire the room's identity — its final revocation list, the deactivation of its identifier and the destruction of its keys — then purges every record, epoch, commit, revocation list and file of the room from its host and storage and drops every credential the community keeps for its members. Cancellable until the purge begins; never after.
subjectPath: /roomId
exposure:
  discloses: metadata
  ingests: metadata
  actsAsSubject: false
  rationale: >-
    The request names a room, a grace period and a reason; the response is the room as administrators see it and the revocation list's head. The other administrators who may stop the removal are shown the request. No member DID.
retention:
  class: durable
  rationale: >-
    The room's content is destroyed; the community keeps the owner's record of the room in state `removed`, its removal schedule and the retirement's outcome, its members' records without credentials, and the audit trail, as its history.
errorCodes:
  - code: vtc/rooms/community/remove:notFound
    meaning: "The community owns no room with this identifier. A room it only hosts is `notFound` here too: its owner is someone else."
    retryable: false
  - code: vtc/rooms/community/remove:wrongState
    meaning: "The room cannot be removed in its state. An `active` room is archived first (vtc/rooms/community/archive): removal is the second of two deliberate acts. A room being purged or removed is already going or gone. `details.state` is the room's state."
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
            - purging
            - removed
  - code: vtc/rooms/community/remove:keyHolderUnavailable
    meaning: "The community's VTA, or the room's host behind it, did not answer. If the room's credentials were already reset, the room shows a `pendingChange` and the community finishes it by itself; repeating the request finishes it too. Otherwise nothing changed."
    retryable: true
  - code: vtc/rooms/community/remove:keyHolderRefused
    meaning: "The community's VTA refused a step. Its own code and message are carried in `details`. If the room's credentials were already reset, the room shows a `pendingChange`; otherwise nothing changed."
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      properties:
        code:
          type: string
          maxLength: 128
        message:
          type: string
          maxLength: 500
  - code: vtc/rooms/community/remove:graceBelowMinimum
    meaning: "The request asks for the purge sooner than the community's stated minimum allows — before `details.minimumPurgeAt` — and the community will not bring it forward: its policy offers no expedited removal, or, outside single-administrator mode, no administrator other than the requester may stop the removal, so none can agree. Nothing changed. A `graceDays` of at least `details.minimumGraceDays` — counted from the removal's first request — is accepted."
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      required:
        - minimumGraceDays
        - minimumPurgeAt
      properties:
        minimumGraceDays:
          type: integer
          minimum: 0
          maximum: 365
        minimumPurgeAt:
          type: string
          format: date-time
related:
  - vtc/rooms/community/archive
  - vtc/rooms/community/removal/cancel
  - vtc/rooms/community/removal/settings/show
  - vtc/rooms/community/removal/settings/update
  - vtc/rooms/community/unarchive
  - vtc/rooms/community/get
  - vtc/rooms/memberships/list
  - vtc/admin/actions/list
  - vtc/admin/actions/show
  - rooms/owner/revoke
  - rooms/owner/retire
  - rooms/revocations/put
---

## Abstract

**VTC Rooms — Community — Remove** ends a room the community owns. It is the second of two deliberate acts: a room is removed only once it is archived ([`vtc/rooms/community/archive`](../../../../../vtc/rooms/community/archive/0.1/spec.md)), so that closing a room and destroying it are never one gesture.

Removal runs in three stages, each visible in the room's `status`:

1. **`removalScheduled`** — nobody but the community reaches the room. If it was archived `readOnly`, the community's VTA first resets it exactly as a `noAccess` archival does ([`rooms/owner/revoke`](../../../../../rooms/owner/revoke/0.2/spec.md), one `room` withdrawal), and every admitted member becomes `suspended`. Every other administrator who may stop the removal is told what it destroys and when. The content is kept until `purgeAt`, the end of a **grace period**, during which any of them can return the room to `archived`, intact, with [`vtc/rooms/community/removal/cancel`](../../../../../vtc/rooms/community/removal/cancel/0.2/spec.md).
2. **`purging`** — the grace period ended. The community first has its VTA **retire** the room's identity ([`rooms/owner/retire`](../../../../../rooms/owner/retire/0.1/spec.md)): the room's final revocation list, the deactivation of its identifier, the destruction of its keys. Then it deletes the room's content from its host and from every storage config holding its files, and drops what it kept for the room's members. It keeps serving the room's identifier log, now ending in the entry that deactivates it. **A purge is not reversible**, and cannot be cancelled once begun.
3. **`removed`** — the content is gone. The community keeps a record that the room existed, and nothing in it.

**Who controls the timeframe.** The community states a **minimum** grace period for every removal, which its administrators read and change with [`vtc/rooms/community/removal/settings/show`](../../../../../vtc/rooms/community/removal/settings/show/0.1/spec.md) and [`update`](../../../../../vtc/rooms/community/removal/settings/update/0.1/spec.md). The requester chooses the grace period of their removal, at or above the minimum, and may move it later — any time — or earlier, down to the minimum counted from when the removal was first requested. A removal sooner than that, down to at once, is an **expedited removal**: the room is scheduled at the minimum, and bringing the purge forward waits for another administrator who may stop the removal to agree. In single-administrator mode (VTI-APV-022) there is no other administrator to ask, and the requester's own step-up, bound to the request, stands in for that agreement: the purge is brought forward at once, audited at the community's highest severity, and the notices still go out (VTI-APV-025 item 4). That is the path for a room that must go now — one holding unlawful content, say — and it stays retire first, then delete. A community that wants removals to purge at once on one administrator's word states a minimum of `0`.

**What removal means, and does not.** Removal destroys the room's copy of its content at this host and at the storage it used — and with it, the means for anyone, members and administrators alike, to read it from here again — and ends the room's identity for good. It does not recall anything a member already read or saved, and it cannot reach a copy a member exported or another host mirrors. On a sealed tier a member's key holder may still hold the keys of epochs they joined; with the ciphertext gone from the host, those keys open nothing it serves.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.7.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

## Changes from 0.1

`0.1` let a removal purge at the requester's chosen grace period, `0` included, told no other administrator, stopped serving the room's identifier log and asked the community's VTA to delete the identity. That conflicts with three requirements of the Verifiable Trust Infrastructure specification: VTI-APV-025 (a purge waits a minimum delay the community states, announced to every other administrator who may request it and cancellable by any of them), VTI-KEY-064 (a retired identifier is deactivated, never retired by ceasing to publish it) and VTI-VTA-021 (a room's identity is retired by its current owner through the VTA holding its keys, which must not need authority to delete identifiers). In `0.2`:

- **A stated minimum.** The community states a minimum grace period and a default ([`RemovalSettings`](../../../../../vtc/_shared/0.9/community-room.schema.json)). A removal is never purged before its `minimumPurgeAt` on its requester's request alone; a request below it is an **expedited removal**, held for another administrator's agreement, brought forward on the requester's bound step-up in single-administrator mode, and refused with the new code `graceBelowMinimum` where neither applies (items 5 – 7).
- **Rescheduling.** A second removal of a scheduled room moves `purgeAt` later freely, and earlier only down to `minimumPurgeAt`, counted from the removal's first request (item 5).
- **Notice.** Every other administrator who may stop the removal is told, on every schedule, reschedule and expedited removal, what will be destroyed and when (item 8).
- **Retire, then delete.** The purge begins by retiring the room's identity through [`rooms/owner/retire`](../../../../../rooms/owner/retire/0.1/spec.md) while its log is still served, records the outcome in `status.retirement`, never holds the purge on it, and keeps serving the log — with the deactivating entry appended where the community serves it — in place of removing it. `vta/webvh/dids/delete` is no longer part of a removal (items 10 – 12).
- **Authority kept until retired.** The community keeps renewing its own authority over the room until the retirement is recorded, because retirement needs it (item 14).
- The response's `room` is a [`CommunityRoomV4`](../../../../../vtc/_shared/0.9/community-room.schema.json), whose `status` carries `removal` and `retirement`.

The request is unchanged. Breaking in behaviour, released as a `MINOR` increment under [§5.2](/SPEC.md#52-compatibility-rules)'s `draft` allowance. `0.1` remains published; a community serving `0.2` **SHOULD** stop serving `0.1`, whose behaviour it cannot honour without breaking these rules.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **community** (`recipient`):

1. **MUST** refuse a caller without `vtc.rooms.manage` over the room with `permissionDenied`, and **MUST** answer `notFound` for a room it does not own.
2. **MUST**, when the room has a `pendingChange`, first finish it as [`vtc/rooms/community/archive`](../../../../../vtc/rooms/community/archive/0.1/spec.md) requires, and **MUST** refuse with `keyHolderUnavailable` or `keyHolderRefused` if it cannot. The request is then judged against the state the room reached.
3. **MUST** answer `wrongState` for a room that is `active`, `purging` or `removed`. It **MUST NOT** archive a room as part of removing it.
4. **MUST**, for a room archived `readOnly`, reset it and re-issue its own membership and authority exactly as an archival with `noAccess` does — the host accepting the reset before anything is recorded, and a `pendingChange` recorded if a later step fails — and record each `admitted` member `suspended`. A room archived `noAccess` is already reset and **MUST NOT** be reset again. It **MUST** judge item 6 before resetting anything, so that a refused expedited removal changes nothing.
5. **MUST** schedule the removal as follows, where the requested grace period is `graceDays`, or the community's `defaultGraceDays` when it is absent, and the requested `purgeAt` is now plus that:
   - for a room `archived`, record `status.removal` with `requestedAt` now, `requestedBy` the requester, `minimumGraceDays` the community's minimum in force now, and `minimumPurgeAt` = `requestedAt` + `minimumGraceDays`;
   - for a room already `removalScheduled`, keep its `status.removal` as it stands: a reschedule never restarts the minimum;
   - and then, when the requested `purgeAt` is at or after `minimumPurgeAt`, record the room `removalScheduled` with `purgeAt` set to it, replacing any earlier one — later and earlier alike. When it is at or before now (a minimum of `0` and `graceDays` `0`, or a reschedule whose `minimumPurgeAt` has passed), it **MUST** instead record the room `purging` and begin the purge; it **MAY** answer before the purge finishes, and **SHOULD**.
6. **MUST NOT**, when the requested `purgeAt` is before `minimumPurgeAt` — an **expedited removal** — bring the purge before `minimumPurgeAt` on its requester's request alone (VTI-APV-025). It **MUST**, unless it refuses as the last case below:
   - in single-administrator mode (VTI-APV-022), bring it forward on the requester's re-authentication bound to this one document (VTI-APV-015), which there stands in for another party's agreement (VTI-APV-025 item 4). Without one, it **MUST** answer with the refusal its own step-up mechanism defines, changing nothing; the same document is sent again once the step is done. With one, it schedules the room as item 5 does with `purgeAt` set to the later of now and the requested `purgeAt`, closes any open expedited action `invalidated`, records `expedited` `true` and `expeditedUnder` `singleAdministratorMode` in `status.removal`, and begins the purge when `purgeAt` is now, answering as item 5 does;
   - otherwise, hold it for the agreement of a party eligible to request the removal other than its requester (VTI-APV-025 item 3): schedule the room as item 5 does with `purgeAt` set to `minimumPurgeAt` (for a room already scheduled, `purgeAt` left as it is), park the request as an administrative action of category `approval`, kind `rooms.community.removal.expedite` and threshold one, whose eligible approvers are every other party eligible to request the removal ([`vtc/admin/actions/list`](../../../../../vtc/admin/actions/list/0.3/spec.md)), record its `actionId` and the requested `purgeAt` in `status.removal` (`expediteActionId`, `requestedPurgeAt`), and answer with `trust-task-next-step` (*Holding an expedited removal*); or
   - or refuse with `graceBelowMinimum`, changing nothing, where its policy offers no expedited removal, or where — outside single-administrator mode — no party other than the requester may request the removal, so none can agree.

   An expedited request on a room that already holds an open one **MUST** replace it: the earlier action is closed `invalidated`, and a new one opened.
7. **MUST**, when an expedited removal's action completes, re-check at execution and against the state then (VTI-APV-017) that the room is still `removalScheduled` under the same `status.removal` and that the requester and the approver still hold `vtc.rooms.manage` over it, and then set `purgeAt` to the later of now and the requested `purgeAt`, record `expedited` `true` and `expeditedUnder` `agreement`, and clear `expediteActionId` and `requestedPurgeAt`, beginning the purge when `purgeAt` is now. A failed re-check closes the action `failedRecheck` and changes nothing. A declined or expired action **MUST** leave the removal scheduled at the `purgeAt` it had: declining an expedited removal declines bringing it forward, not the removal, which any eligible party stops with `vtc/rooms/community/removal/cancel`.
8. **MUST** tell every other party eligible to request the removal (VTI-APV-025 item 1) — every administrator, other than the requester, holding `vtc.rooms.manage` over the room — when the room is scheduled, and again on every reschedule and every expedited removal that takes effect, what will be destroyed and when: the room, that its content is purged and its identity retired, `purgeAt`, `minimumPurgeAt`, who asked, whether it was expedited and on whose agreement or in single-administrator mode, and that they may cancel it until the purge begins. It **SHOULD** do so by raising an administrative action of category `acknowledge` and kind `rooms.community.removal` naming this task's Type URI and the request's payload, shown to each of them on `vtc/admin/actions/list` (the set of kinds is open); and **MUST**, on a reschedule or expedited removal, close the notice it raised before with `invalidated` and raise the revised one, recording the latest in `status.removal.noticeActionId`. An open expedited action is itself such a notice to its approvers. Whatever else it uses — a push, a message — it **MUST NOT** treat the action list alone as having told an administrator it cannot show it to.
9. **MUST** begin the purge of a `removalScheduled` room once `purgeAt` has passed, without a further request, and record the room `purging` when it does. When it does, it **MUST** close any open expedited action `invalidated` and any open removal notice as no longer needed.
10. **MUST**, in a purge, first snapshot the room's host record and keep it with the room's record — it is the `room` a `purging` or `removed` room is shown with, its `lifecycle` as computed when the purge began — and then ask its VTA to retire the room's identity with [`rooms/owner/retire`](../../../../../rooms/owner/retire/0.1/spec.md), naming the room, the key that signs as it, and every host serving it (itself, and any mirror), **before** deleting anything of the room, while its host still holds the room and its identifier log is still served. It **MUST** record the outcome in `status.retirement`:
    - **retired** — the VTA answered. Where the answer's `deactivation.serverless` is `true`, the community serves the room's log itself and **MUST** append the answer's `logEntry` to it before recording `published` `true`; otherwise `published` is the answer's.
    - **pending** — the VTA did not answer. The community **MUST** ask again with backoff, without being asked, until it is answered or refused; a repeat is answered from the VTA's retirement record, so asking again never retires twice.
    - **refused** — the VTA refused with a code that asking again will not change (`noSigningKey`, `noAuthority`, `notDeactivatable`). The community **MUST** record the refusal and **MUST** raise an administrative action of category `acknowledge` naming it, so that an operator retires the identity at the VTA.
11. **MUST NOT** hold the purge, or keep the room from `removed`, on the retirement: content is deleted whatever item 10's outcome. Every credential the room issued is withdrawn at this host already (item 4), and a deactivated identifier withdraws them everywhere else.
12. **MUST**, in a purge, after item 10, delete everything the room's host holds for the room — its records, its epoch links and commits, its revocation list, its host record — and every file the room stored, at every storage config holding one, with the index, usage and transfer records that name them and the room's storage assignment; drop every credential it keeps for the room's members (open offers, kept Welcomes, renewals) and every removal of a member it still owed; and remove the room from every group room binding naming it. It **MUST NOT** delete, or stop serving, a log it serves for the room's identifier: it keeps serving it, with the deactivating entry once it holds one, for as long as it serves anything at the log's location ([`rooms/owner/retire`](../../../../../rooms/owner/retire/0.1/spec.md), *The log is a tombstone*; VTI-KEY-064). Before the retirement is recorded, the log it serves is the room's live log, unchanged.
13. **MUST** record the room `removed`, with `removedAt`, only once every step of item 12 has succeeded. A step that fails **MUST** be retried with backoff, recorded in `status.purge` (attempts, the last error, when the next attempt is due), and **MUST NOT** be skipped, or reported done, because it keeps failing. A purge **MUST NOT** be cancelled or reversed once begun.
14. **MUST** keep renewing its own authority over the room while it is `removalScheduled`, so that a cancelled removal leaves a room it can still act on, and **MUST** go on renewing it through `purging` and after `removed` until `status.retirement` is `retired` or `refused`: its VTA refuses a retirement with `noAuthority` once that authority lapses. It **MUST** stop then.
15. **MUST** keep, for a removed room, the owner's record — its label, description, tags, creation, and `status`, `removal` and `retirement` included — and each member's record with its state and dates but **no** credential, and **MUST NOT** restore a `suspended` member of a room being purged or removed. It **MUST NOT** keep anything of the room's content.
16. **MUST** write one audit record for each removal request, carrying the requester, the room, the state and access it left, `requestedAt`, `minimumPurgeAt`, the `purgeAt` it set or asked for, whether it was expedited, the count of suspended members, and `reason`; one when an expedited removal takes effect, naming the approver — or, in single-administrator mode, recording that the requester's bound re-authentication stood in for one, at the community's highest severity (VTI-APV-022 item 4); one when the purge begins; one with the retirement's outcome; and one when the room is `removed` — the last three attributed to the administrator who first requested the removal.

A conforming **producer** (the administrator's surface):

1. **SHOULD** require the requester to type the room's label before the request is signed — and before any step-up gesture bound to it — and **SHOULD** show them `purgeAt`, the community's minimum, that any other administrator who may stop the removal is told and can return the room to `archived` until then, and what removal does and does not do (*What removal means, and does not*, above).
2. **MUST**, when the requested grace period is below the community's minimum, say before the request is signed that the removal is expedited: that it is scheduled at the minimum until another administrator agrees, and that once one does, the content may be purged at once and the removal cannot be undone — or, in single-administrator mode, that the requester's step-up brings it forward at once in place of that agreement, that every administrator is told, and that the removal cannot be undone once the purge begins.
3. **MUST**, when the community's minimum is `0` and `graceDays` is `0`, say before the request is signed that the content is purged at once and the removal cannot be undone.
4. **MUST NOT** report a removal as recalling anything a member already read or saved.

### Holding an expedited removal

The community answers a held expedited removal with the framework-reserved [`trust-task-next-step/0.1`](../../../../../trust-task-next-step/0.1/spec.md), carrying `continuation: proceed` and one `expects` entry naming [`vtc/admin/actions/show/0.3`](../../../../../vtc/admin/actions/show/0.3/spec.md) with `hint: {"actionId": "…"}`, as for every operation it parks. The requester does **not** send the removal again: the room is already scheduled at its minimum, and the community brings the purge forward itself, exactly once, when another administrator approves with [`task-consent/decision`](../../../../../task-consent/decision/0.3/spec.md). The action is an ordinary `approval` action: it lapses at its `expiresAt`, its requester may withdraw it with `vtc/admin/actions/cancel`, and one decline closes it. None of these touches the scheduled removal.

### Who may stop a removal, and when

| Who | What | Until |
|---|---|---|
| Any party eligible to request the removal, the requester included | Cancel it: [`vtc/rooms/community/removal/cancel`](../../../../../vtc/rooms/community/removal/cancel/0.2/spec.md) | The purge begins |
| The requester, or any party eligible to request it | Move `purgeAt` later, with this task | The purge begins |
| The requester, or any party eligible to request it | Move `purgeAt` earlier, down to `minimumPurgeAt`, with this task | The purge begins |
| An eligible party other than the requester | Agree to an expedited removal, or decline it | The action closes |
| The requester, in single-administrator mode | Bring `purgeAt` before `minimumPurgeAt`, with this task and a step-up bound to it | The purge begins |

## Authorization

The authority this task presupposes is the **`vtc.rooms.manage` capability at the community, over the room**: the standing to run the rooms the community owns — create them, describe them, admit and remove their members, archive and remove them. It is distinct from `vtc.rooms.admin`, the community's authority as a **host** (storage, limits, usage, over every room it stores). It is read from the signer's access-control entry — or, for a delegated signing key ([`auth/signing-key/enroll`](../../../../../auth/signing-key/enroll/0.2/spec.md)), the entry of the identity it acts for — at execution time. Verifying the proof establishes who asked, never that they may ([SPEC §7.2](/SPEC.md#72-consumer-requirements) item 10). The decision is the community's.

**The parties eligible to request a removal** are every administrator whose entry holds `vtc.rooms.manage` over the room. They are the parties told of it, any of whom may stop it, and from whom an expedited removal's agreement comes.

**This is the owner's authority, exercised through the owner's key holder and as the room's host.** The community resets the room and retires its identity through its own VTA, which holds the room's keys and applies its own gates to each task — a retirement needs the community's `admin` authority over the room, never authority to delete identifiers at the VTA (VTI-VTA-021). It deletes the content as the room's host, at its owner's request. The community holds no room key and no group secret.

**The model this task is designed for.** A community implementing administrator step-up binds this operation to a step-up of the requester's (a gesture bound to this one document) and records it in its audit trail with its `reason`. A removal at or above the community's minimum then executes on the requester's authority alone: the room is the community's own, it was archived first by a separate act, the other administrators are told, and the grace period is the window in which any of them undoes a mistaken removal. Whether a step-up is required is the community's policy, as is whether it offers an expedited removal at all and who may agree to one; this specification does not declare that a removal needs anyone's consent ([SPEC §7.3](/SPEC.md#73-specification-requirements) item 13). What it fixes is what the community's own stated minimum means: no purge before it on one party's word alone — it takes another party's agreement or, in single-administrator mode, the requester's bound re-authentication, audited at the highest severity (item 6). A community whose policy is that one administrator may purge at once states a minimum of `0`, and says so to every administrator who reads its settings.

## Definitions

- `CommunityRoomV4`, `RoomStatusV2`, `RemovalSchedule`, `RoomRetirement`, `RemovalSettings`, `PurgeProgress`, `PendingChange`, `MemberStateV2` — see [`vtc/_shared/0.9/community-room.schema.json`](../../../../../vtc/_shared/0.9/community-room.schema.json); `Reason` — see [`vtc/_shared/0.1/community-room.schema.json`](../../../../../vtc/_shared/0.1/community-room.schema.json); `RevocationHead` — see [`rooms/_shared/0.1/room.schema.json`](../../../../../rooms/_shared/0.1/room.schema.json).
- **Minimum** — the community's `minimumGraceDays` as it stood when the removal was first requested; **`minimumPurgeAt`** — that request's time plus the minimum.
- **Grace period** — the time between a removal and its purge, in which the removal can be cancelled.
- **Expedited removal** — a removal, or a reschedule, asking for a `purgeAt` before `minimumPurgeAt`.
- **Retirement** — the retirement of the room's identity by the community's VTA ([`rooms/owner/retire`](../../../../../rooms/owner/retire/0.1/spec.md)).
- **Purge** — item 10 then item 12.

## Request

An administrator (`issuer`) sends the community (`recipient`) a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### Remove after a grace period

The community's minimum is 7 days; the secretary asks for 30.

```json
{
  "id": "urn:uuid:00000000-0000-4000-8000-000000000001",
  "type": "https://trusttasks.org/spec/vtc/rooms/community/remove/0.2#request",
  "issuer": "did:example:secretary",
  "recipient": "did:example:community",
  "issuedAt": "2026-12-01T09:00:00Z",
  "threadId": "urn:uuid:00000000-0000-4000-8000-0000000001ff",
  "payload": {
    "roomId": "did:webvh:example.com:rooms:board",
    "graceDays": 30,
    "reason": "Superseded by the 2027 board pack; the retention period for the 2026 papers has ended."
  }
}
```

### Remove at once: an expedited removal

The room holds material the community must not keep. The community's minimum is 7 days, so this asks for an expedited removal.

```json
{
  "id": "urn:uuid:00000000-0000-4000-8000-000000000003",
  "type": "https://trusttasks.org/spec/vtc/rooms/community/remove/0.2#request",
  "issuer": "did:example:secretary",
  "recipient": "did:example:community",
  "issuedAt": "2026-12-01T09:05:00Z",
  "threadId": "urn:uuid:00000000-0000-4000-8000-0000000003ff",
  "payload": {
    "roomId": "did:webvh:example.com:rooms:uploads",
    "graceDays": 0,
    "reason": "Holds material reported as unlawful; counsel advises removal now."
  }
}
```

## Response

The community answers with the sub-schema reachable via `$anchor: "response"`, or — for an expedited removal it holds — with `trust-task-next-step`. A refusal is a `trust-task-error`.

### Scheduled, from `readOnly`

```json
{
  "id": "urn:uuid:00000000-0000-4000-8000-000000000002",
  "type": "https://trusttasks.org/spec/vtc/rooms/community/remove/0.2#response",
  "issuer": "did:example:community",
  "recipient": "did:example:secretary",
  "issuedAt": "2026-12-01T09:00:02Z",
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
        "state": "removalScheduled",
        "access": "noAccess",
        "changedAt": "2026-12-01T09:00:02Z",
        "changedBy": "did:example:secretary",
        "purgeAt": "2026-12-31T09:00:02Z",
        "removal": {
          "requestedAt": "2026-12-01T09:00:02Z",
          "requestedBy": "did:example:secretary",
          "minimumGraceDays": 7,
          "minimumPurgeAt": "2026-12-08T09:00:02Z",
          "noticeActionId": "act_Rm4k8Qz2Lp7xT9vB"
        }
      },
      "tags": ["board"],
      "storageConfig": "local",
      "admitted": 0,
      "offered": 0,
      "suspended": 6,
      "ownerAuthorityValidUntil": "2027-12-01T09:00:01Z",
      "createdBy": "did:example:administrator"
    },
    "revocation": {
      "sequence": 3,
      "digest": "zQmbWqxBEKC3P8tqsKc98xmWNzrzDtRLMiMPL8wBuTGsMnR"
    },
    "revokedAt": "2026-12-01T09:00:01Z"
  }
}
```

### Expedited: held for another administrator

The room is scheduled at the minimum, 8 December, and the other administrators are asked to agree to purging it at once.

```json
{
  "id": "urn:uuid:00000000-0000-4000-8000-000000000004",
  "type": "https://trusttasks.org/spec/trust-task-next-step/0.1",
  "issuer": "did:example:community",
  "recipient": "did:example:secretary",
  "issuedAt": "2026-12-01T09:05:01Z",
  "threadId": "urn:uuid:00000000-0000-4000-8000-0000000003ff",
  "payload": {
    "continuation": "proceed",
    "expects": [
      {
        "typeUri": "https://trusttasks.org/spec/vtc/admin/actions/show/0.3",
        "hint": { "actionId": "act_Xp2n7Kd4Wq9sL3mF" }
      }
    ]
  }
}
```

### Expedited: refused where the community offers none

```json
{
  "id": "urn:uuid:00000000-0000-4000-8000-000000000005",
  "type": "https://trusttasks.org/spec/trust-task-error/0.6",
  "issuer": "did:example:community",
  "recipient": "did:example:secretary",
  "issuedAt": "2026-12-01T09:05:01Z",
  "threadId": "urn:uuid:00000000-0000-4000-8000-0000000003ff",
  "payload": {
    "code": "vtc/rooms/community/remove:graceBelowMinimum",
    "message": "This community's policy offers no expedited removal, and its minimum is 7 days. Remove with graceDays 7 or more.",
    "retryable": false,
    "details": {
      "minimumGraceDays": 7,
      "minimumPurgeAt": "2026-12-08T09:05:01Z"
    }
  }
}
```

## Security & Privacy

**One administrator cannot destroy a room alone and at once** unless the community has said so in advance, to every administrator, by stating a minimum of `0`. The minimum is what turns one person's decision into one the others can see and reverse, and notice is what makes it mean anything: a cancel nobody knows to make protects no one (VTI-APV-025). A compromised or departing administrator's removal is visible to the others for at least the minimum, and an expedited one needs a second person — or, in single-administrator mode, where there is none, the requester's own step-up bound to the request.

**Single-administrator mode brings a removal forward on the requester's step-up.** The mode's one administrator already holds every authority the community has. A minimum that administrator could not shorten would protect the community from no one but the person who runs it, and would keep online, for its whole length, content the community may be liable for holding. So the requester's re-authentication bound to this one document stands in for the second person, as it does for every consent the mode waives (VTI-APV-022, VTI-APV-025 item 4): it shows that the holder of the additional factor meant this purge, not merely that someone holds a signing key (VTI-APV-015). The notice and the cancel still apply, and the highest-severity audit leaves a record every administrator can read. A community that wants no removal brought forward by one person does not run in single-administrator mode, which only its host's operator can enable (VTI-APV-022 item 1).

**Retire first, then delete.** The retirement runs while the room's log is still served and its host still holds it, so the final revocation list is delivered and the deactivating entry published before anything is gone. The identifier then resolves to a document marked deactivated — an answer every host, resolver and agent can act on — rather than to nothing, which is indistinguishable from an outage.

### Data carried

A room identifier, a grace period and a reason in; the room as administrators see it — with its removal schedule and the retirement's outcome — and the revocation list's head out. The other administrators who may stop the removal are shown the request, its reason included, so `reason` **MUST NOT** carry personal data a community would not show them. No member DID. A reset names nobody to the room's host; the final revocation list adds only a `room` withdrawal.

### Correlation

The community maintainer's identifier scope is public: the community is addressed by its public DID because it is the party administrators, members and the rooms it owns already know it by: it is the room's owner of record and the issuer members' admissions trace back to, and a pairwise identifier per caller would make a room's owner differ by who asks. Retiring the room's identity tells anyone resolving it that it ended, and when — which is the point; nothing about its members is published by that.

### Retention

The content is destroyed at the purge. The community keeps the room's record, its removal schedule and the retirement's outcome, its members' records without credentials, the deactivated identifier log it serves, and the audit trail, as its history of the room; how long it keeps them is its own retention policy, except the log, which it serves for as long as it serves anything at that location.

### Consent/purpose

Removal is the owner's, and needs no consent from the room's members — who, from the room's archival with `noAccess` or from the removal itself, could no longer reach it. A community that wants members to be able to keep a copy archives the room `readOnly` and gives notice before it removes it. The notice to other administrators is for them to stop a removal they disagree with, and is not used for anything else.
