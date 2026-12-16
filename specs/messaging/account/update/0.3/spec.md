---
slug: messaging/account/update
version: "0.3"
title: Messaging — Update Account
summary: An administrator, or an account's own controller, applies a partial update to a served account — role, access-control capabilities, queue limits and post-quantum requirement in one task; a member omitted leaves that facet of the account unchanged.
status: draft
targetFrameworkVersion: "0.6.0"
category: messaging
keywords:
  - messaging
  - mediator
  - account
  - admin
  - update
  - post-quantum
authors:
  - Glenn Gore (https://github.com/stormer78)
parties:
  - role: Administrator
    requirement: REQUIRED
    member: issuer
  - role: Mediator
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: REQUIRED
  rationale: Updating an account is an administrative mutation — and, when it assigns a role, a privilege grant — whose record may be replayed by an auditor or relied on after the original transport has closed; transport-independent integrity and non-repudiation of the change are required.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: An account update overwrites credentials and endpoints wholesale, so a stale copy points the mailbox back at a host or credential the owner has already rotated away from.
sideEffects:
  level: mutating
  rationale: "Partial update of a served account's role, capabilities, and queue limits; reversible."
subjectPath: /did
exposure:
  discloses: none
  actsAsSubject: false
errorCodes:
  - code: messaging/account/update:unknownAccount
    meaning: The target DID has no account at this mediator. This task updates; use messaging/account/add to create.
    retryable: false
  - code: messaging/account/update:rootAdminRequired
    meaning: Assigning the rootAdmin role, or updating an account that currently holds it, requires the requester to be a rootAdmin.
    retryable: false
  - code: messaging/account/update:selfChangeDenied
    meaning: The requester is the account's own controller and attempted to change a member it is not permitted to self-manage.
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      properties:
        deniedMembers:
          type: array
          items: { type: string }
related:
  - messaging/account/add
  - messaging/account/get
  - messaging/account/list
  - messaging/access-list/update
---

## Abstract

The **Messaging — Update Account** Trust Task applies a **partial update** to a served account. The *administrator* names the target [`Vid`](../../../_shared/0.5/messaging.schema.json#/$defs/Vid) and any combination of the account's mutable facets — its [`AccountType`](../../../_shared/0.5/messaging.schema.json#/$defs/AccountType) role, its [`MediatorAcl`](../../../_shared/0.5/messaging.schema.json#/$defs/MediatorAcl) capabilities, and its [`QueueLimits`](../../../_shared/0.5/messaging.schema.json#/$defs/QueueLimits). The mediator applies the present members and returns the realized [`Account`](../../../_shared/0.5/messaging.schema.json#/$defs/Account) view. The payload mirrors [`messaging/account/add`](../../add/0.3/spec.md) exactly: what `add` accepts at creation, `update` amends afterwards.

The update is **partial at every level**: a top-level member omitted leaves that facet unchanged, and within `acl` and `queueLimits` a member omitted leaves that capability or limit unchanged (`-1` sets a limit to unlimited). The authorization guards of the tasks this one replaces apply **per member**:

- `accountType` — changing a role is a privilege grant. Assigning `rootAdmin`, or updating any facet of an account that currently holds `rootAdmin`, is reserved to a `rootAdmin` requester (`rootAdminRequired`). Assigning any non-standard role requires administrative standing.
- `acl` — an `admin`/`rootAdmin` requester may set any account's capabilities; a `standard` account may change only the capabilities it is permitted to self-manage (`selfChangeDenied`).
- `queueLimits` — an `admin`/`rootAdmin` requester may set any account's limits; a `standard` account may change only the limits it self-manages (`selfManageSendQueueLimit` / `selfManageReceiveQueueLimit`).
- `requirePq` — the account's [post-quantum requirement](#the-post-quantum-requirement). The account's own controller may always set or clear it on its own account, whatever its self-manage capabilities, because it protects only that account; an `admin`/`rootAdmin` requester may set or clear it on any account it may update.

This task supersedes `messaging/account/change-type`, `messaging/account/change-queue-limits`, and `messaging/acl/set`, which were three single-facet partial updaters of the same Account object.

## Status of this Document

This is a **draft** *Trust Task specification* per [SPEC.md §5.3](/SPEC.md#53-maturity-levels); the schema **MAY** change without notice. Feedback via the [issue tracker](https://github.com/trustoverip/dtgwg-trust-tasks-tf/issues).

## Changes from 0.2

- **`requirePq`** (optional, boolean) is added to the request, and to the returned [`Account`](../../../_shared/0.5/messaging.schema.json#/$defs/Account) through `messaging/_shared/0.5`: the account's post-quantum requirement, off unless set. While it is on, the mediator refuses messages for the account that are not protected by a hybrid post-quantum key agreement and tells the sender ([The post-quantum requirement](#the-post-quantum-requirement)).
- The account's own controller may set or clear `requirePq` without any self-manage capability, and is never refused with `selfChangeDenied` for it.
- This version pins `messaging/_shared/0.5` and targets framework `0.6.0`.
- It declares no `extends`: a `0.2` mediator that ignored `requirePq` would leave an owner believing its account protected when it is not, so a mediator that does not implement this version refuses it with `unsupportedVersion` instead.

## Changes from 0.1 to 0.2

The two activity instants on [`Account`](../../../_shared/0.5/messaging.schema.json#/$defs/Account) — the `account` returned in the response — change type; their names do not:

- **`lastReceivedAt`**: integer Unix seconds → RFC 3339 string (`type: "string"`, `format: "date-time"`), e.g. `"2026-10-23T09:30:00Z"`.
- **`lastAuthenticatedAt`**: integer Unix seconds → RFC 3339 string (`type: "string"`, `format: "date-time"`).

Both remain optional, and present only under the same conditions as in `0.1`. The registry-wide convention is that an instant is an RFC 3339 string whose member name ends in `At`; these names already did, so only the type moves.

The change arrives through the shared component: this version re-pins its `$ref`s from `messaging/_shared/0.1` to `messaging/_shared/0.2`, which is why it is a new version at all ([SPEC.md §5.4](/SPEC.md#54-migrating-between-versions) couples the two). Nothing else in the payload moves.

Breaking on the wire, released as a `MINOR` increment under [§5.2](/SPEC.md#52-compatibility-rules)'s `draft` allowance. `0.1` remains published and pinned to `messaging/_shared/0.1`.

## Conformance

[[RFC2119]](https://www.rfc-editor.org/rfc/rfc2119) and [[RFC8174]](https://www.rfc-editor.org/rfc/rfc8174) key-word conventions apply.

A conforming **producer** (the administrator) **MUST**:

1. Emit a *Trust Task document* whose `type` is `https://trusttasks.org/spec/messaging/account/update/0.3`, with itself as `issuer` and the mediator as `recipient`.
2. Populate `payload.did` with the target account's DID and at least one of `payload.accountType`, `payload.acl`, `payload.queueLimits`, `payload.requirePq` with the members to apply; omit every member that should stay as it is.
3. Include a `proof` member per [SPEC.md §4.7](/SPEC.md#47-proof).

A conforming **consumer** (the mediator) **MUST**:

1. Validate the document per [SPEC.md §7.2](/SPEC.md#72-consumer-requirements) and verify the `proof`.
2. Where the target DID has no account, respond with `messaging/account/update:unknownAccount` — this task does not create.
3. Where the request would assign the `rootAdmin` role, or would change an account that currently holds it, and the requester is not a `rootAdmin`, respond with `messaging/account/update:rootAdminRequired`. Where `accountType` assigns any non-standard role and the requester lacks administrative standing, respond with the framework's `permissionDenied`.
4. Where the requester is the account's own `standard` controller and a present `acl` or `queueLimits` member is one it is not permitted to self-manage, respond with `messaging/account/update:selfChangeDenied` listing the denied members, or with the framework's `permissionDenied` where the requester has no standing at all. A `requirePq` member sent by the account's own controller for its own account is never denied.
5. Apply the present members as a partial update — leaving every omitted member unchanged, treating `-1` as unlimited in `queueLimits` — atomically: either every present member is applied or none is. Return the full realized [`Account`](../../../_shared/0.5/messaging.schema.json#/$defs/Account) in the response, including `requirePq`.
6. Enforce `requirePq` as [The post-quantum requirement](#the-post-quantum-requirement) sets out, from the moment the update is applied.
7. Answer a request of an earlier version of this task with that version's account view, which has no `requirePq` member.

## The post-quantum requirement

`requirePq` lets an account's owner refuse messages that an adversary recording traffic today could decrypt once a quantum computer can break classical key agreement. It is off unless the owner, or an administrator, turns it on. With it off the mediator behaves as it did before this member existed, and the account's own agent decides what it accepts.

While an account's `requirePq` is `true`, a conforming mediator **MUST**:

1. Classify each message it would store for the account, or deliver to it live, by rule 11 of [`messaging/monitor/event`](../../../monitor/event/0.4/spec.md), as the message arrived and from what it can read without a key it does not hold. The layer that counts is the message addressed to the account: for a routing forward, the relayed message inside it, classified from its protected header without decrypting it. The envelope addressed to the mediator itself is not governed by this member; the mediator's own DID document governs that hop.
2. Refuse a message it classifies as `classical` or `unencrypted`: not store it, not deliver it, and not count it against the account's queue limits. A DIDComm v2 message passes only when its JWE `alg` combines an ML-KEM encapsulation with ECDH (`ECDH-ES+MLKEM768+A256KW`, `ECDH-1PU+MLKEM768+A256KW`, `ECDH-ES+MLKEM1024+A256KW`, `ECDH-1PU+MLKEM1024+A256KW`). A DIDComm v1 envelope, a TSP sealed-box message, and a signed-only or plaintext message are always refused.
3. Not refuse on this member a message it cannot classify. In particular, an HPKE-sealed TSP message cannot be classified when the receiver VID publishes more than one TSP encryption key, because both KEMs share one ciphertext code; the mediator stores it, and the account's own agent is the final check.
4. Tell the sender of a refused DIDComm message with a [DIDComm problem report](https://identity.foundation/didcomm-messaging/spec/v2.1/#problem-reports) whose `code` is `e.p.trust.crypto.pq-required` and whose `pthid` names the refused message, or the forward that carried it. It sends the report over the authenticated session the message arrived on, or to the sender the forward envelope authenticates. Where it knows no sender, as for an anonymous forward with no session to answer on, it sends nothing. TSP defines no error message, so a refused TSP message is not reported to its sender.
5. Report each refusal as a `refused` event, with its `envelope` class, to any [`messaging/monitor/subscribe`](../../../monitor/subscribe/0.3/spec.md) subscription that covers the account.

A mediator **MUST NOT** remove or rewrite messages already queued for the account when `requirePq` is turned on. The member has no effect on the messages the account sends.

## Request

A *request* document carries `type: https://trusttasks.org/spec/messaging/account/update/0.3` with a payload that validates against the top-level schema in `payload.schema.json`.

```json
{
  "id": "4f3c9e2a-1b81-4d3e-9b51-7a3c89e3d1f2",
  "type": "https://trusttasks.org/spec/messaging/account/update/0.3",
  "issuer": "did:web:admin.example",
  "recipient": "did:web:mediator.example",
  "issuedAt": "2026-06-22T10:00:00Z",
  "payload": {
    "did": "did:web:alice.example",
    "accountType": "admin",
    "queueLimits": {
      "sendQueueLimit": 5000
    },
    "requirePq": true
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:web:admin.example#key-1",
    "created": "2026-06-22T10:00:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z3kg..."
  }
}
```

This example promotes Alice to the `admin` role, raises her send-queue limit to 5000 and turns on her post-quantum requirement in one update; her receive-queue limit and every capability flag are left unchanged.

## Response

A success *response* document carries `type: https://trusttasks.org/spec/messaging/account/update/0.3#response`, with a payload that validates against the `$anchor: "response"` sub-schema in `payload.schema.json`. The response payload is `{ account }`, the full realized mediator view after the update.

```json
{
  "id": "5e3c9e2a-1b81-4d3e-9b51-7a3c89e3d1f3",
  "type": "https://trusttasks.org/spec/messaging/account/update/0.3#response",
  "threadId": "4f3c9e2a-1b81-4d3e-9b51-7a3c89e3d1f2",
  "issuer": "did:web:mediator.example",
  "recipient": "did:web:admin.example",
  "issuedAt": "2026-06-22T10:00:01Z",
  "payload": {
    "account": {
      "did": "did:web:alice.example",
      "accountType": "admin",
      "acl": {
        "blocked": false,
        "sendMessages": true,
        "receiveMessages": true,
        "didcommEnabled": true,
        "tspEnabled": true
      },
      "queueLimits": {
        "sendQueueLimit": 5000,
        "receiveQueueLimit": 1000
      },
      "requirePq": true
    }
  }
}
```

Failures use `trust-task-error` ([SPEC.md §8](/SPEC.md#8-error-responses)), not the `#response` variant.

## Security & Privacy

Updating an account is an administrative mutation, and when `accountType` is present it is a privilege grant: the **REQUIRED** `proof` makes the change non-repudiable and tamper-evident. A mediator **MUST** enforce its own authorization independent of the document — `proof` establishes who asked, not that the requester may apply the requested members.

The proof requirement is uniform across the payload's members deliberately. This task's predecessors disagreed — the role grant via `admin/add`/`admin/strip` was proof-**RECOMMENDED** while the identical grant via `account/change-type` was proof-**REQUIRED** — leaving the evidentiary standard of a privilege change dependent on which task the caller happened to pick. Here every path to the same mutation carries the same requirement.

The `rootAdmin` role is the mediator's highest privilege; a mediator **MUST** restrict both assigning it and updating an account that already holds it to a `rootAdmin` requester, so an `admin` can neither escalate to `rootAdmin` nor alter the standing root. An unlimited (`-1`) queue limit removes a back-pressure control; a mediator **SHOULD** treat granting it as a privileged action.

`requirePq` protects only the account that sets it, so its owner may always turn it on. An administrator who clears it weakens that owner's protection; a mediator **SHOULD** record who changed it, and an owner can see the current value in every account view. A refusal's problem report tells a sender only that the account requires post-quantum protection, and goes only to a sender who already addressed the account.

### Data carried

The request carries the target account's DID and a partial update of its role, capabilities, queue limits and post-quantum requirement. The response carries the realized [`Account`](../../../_shared/0.5/messaging.schema.json#/$defs/Account) view after the update, including its current queue and access-list counts. The mediator **SHOULD** return the full realized [`Account`](../../../_shared/0.5/messaging.schema.json#/$defs/Account) so the administrator can confirm exactly what was applied.

The optional `ext` extension (see [SPEC.md §4.5.1](/SPEC.md#451-the-ext-extension-member)) is signed alongside the rest of the payload. This specification imposes no further data-minimisation rule.

### Correlation

The account DID (`subjectPath: /did`) is the identifier every other `messaging/account/*` task accepts, so it joins this change to the account's registration and to every other read or change of it; `threadId` joins the request to its response. This specification imposes no further rule on correlation.

### Retention

The signed request is the evidence of who changed the account and how; the proof rationale anticipates an auditor relying on it after the transport has closed. This specification sets no retention period for it.

### Consent/purpose

The data is supplied to change a served account's standing at the mediator. This specification places no further limit on its reuse.
