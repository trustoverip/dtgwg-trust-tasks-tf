---
slug: vta/webvh/servers/retire-orphan
version: "0.2"
title: WebVH Servers — Retire Orphan
summary: A producer asks an agent to remove a slot from a hosting server after the agent has confirmed for itself that the slot is orphaned — served by the host, with no record in the agent that controls it.
status: draft
targetFrameworkVersion: "0.8.0"
category: did-management
keywords:
  - webvh
  - did-hosting
  - orphan
  - reconcile
  - cleanup
authors:
  - Glenn Gore (https://github.com/stormer78)
parties:
  - role: Producer (operator or tooling)
    requirement: REQUIRED
    member: issuer
  - role: Agent holding the server registration and the DID records
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: REQUIRED
  rationale: The act is destructive, has no undo, and removes an identifier from the public record. The document is the only durable evidence of who asked for it — the slot it names ceases to exist, so the request cannot be reconstructed from the result.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: Retirement destroys an orphaned server record irreversibly, and whether a record is orphaned is a fact about the moment the task runs rather than about the payload. A stale document therefore retires a record that has since been adopted.
sideEffects:
  level: destructive
  rationale: "Irreversible at the hosting server. A retired slot stops being served, and any DID it published stops resolving. Nothing recreates it; a re-created slot is a new allocation with a new history."
consequences:
  - "The DID the slot serves stops resolving, for everybody and for good."
  - "If the DID is in use, whoever uses it loses it. An agent restored from a backup cannot tell for a slot newer than that backup."
delivery: synchronous
retryClass: harmless
exposure:
  discloses: metadata
  ingests: metadata
  actsAsSubject: false
  rationale: "Takes a server, a slot, a DID and a reason, and returns the slot and the DID. No key material."
retention:
  class: durable
  rationale: "The slot is gone afterwards. The request, its approvals and the audit row are all that says what was removed, by whom and why."
errorCodes:
  - code: vta/webvh/servers/retire-orphan:otherOwner
    meaning: The slot's DID is another party's to change (the key owner on record). The agent has no record of it for that reason, and it is in use. `details.owner` names the party.
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      required: [owner]
      properties:
        owner:
          type: object
          description: The owner on record, a KeyOwner (vta/dids/_shared/0.7).
  - code: vta/webvh/servers/retire-orphan:afterRestore
    meaning: The slot may be newer than the backup the agent was restored from, so it may be a DID in use that the agent has forgotten. It is removed only on a request with `afterRestore` true, after somebody has looked.
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      properties:
        backupAt:
          type: string
          format: date-time
          description: When the backup was made. Absent where it does not say, and then every slot counts as newer.
        createdAt:
          type: string
          format: date-time
          description: When the slot was reserved, as its server says. Absent where it does not.
        updatedAt:
          type: string
          format: date-time
          description: When the slot was last taken over, published or otherwise changed, as its server says. This decides. Absent where it does not say.
  - code: vta/webvh/servers/retire-orphan:notAfterRestore
    meaning: "`afterRestore` is true, and the slot is not newer than a backup the agent was restored from. The producer acts on a wrong picture of the slot."
    retryable: false
  - code: vta/webvh/servers/retire-orphan:notOrphaned
    meaning: The agent holds a record for this slot, so it is not an orphan and this task is the wrong instrument. Deleting a DID the agent still controls is an ordinary delete, with its own authorization.
    retryable: false
  - code: vta/webvh/servers/retire-orphan:didMismatch
    meaning: The slot does not serve the DID the producer named, or serves one where the producer named none. The report the producer acted on is stale, and proceeding would retire something it never saw.
    retryable: false
  - code: vta/webvh/servers/retire-orphan:listingUnavailable
    meaning: The agent cannot obtain the server's listing, so it cannot confirm the slot is orphaned — and will not act on the producer's word for it.
    retryable: true
  - code: vta/webvh/servers/retire-orphan:notFound
    meaning: "The agent holds no registration under `serverId`."
    retryable: false
related:
  - vta/dids/owner/set
  - auth/step-up/approve-request
  - auth/step-up/approve-response
  - task-consent/request
  - task-consent/decision
  - trust-task-next-step
  - vta/webvh/servers/reconcile
  - did-management/did/delete
  - did-management/did/list
---

## Abstract

The **WebVH Servers — Retire Orphan** Trust Task removes a slot from a hosting server in the one case where no ordinary delete can reach it: when the agent that controls the server registration has **no record of the slot at all**.

[`vta/webvh/servers/reconcile`](../../reconcile/0.1) names these. It repairs nothing, deliberately, because its two divergences want opposite remedies. This task is the remedy for one of them — and only that one.

An orphan cannot be deleted the ordinary way, and the reason is structural rather than incidental. Every delete addresses a DID the agent holds a record for; it looks the record up to find which server to talk to and which keys to sign with. An orphan is defined by the absence of that record, so the lookup fails before any request reaches the host. The slot is visible, unreachable, and permanent.

It is also undeletable by anyone else. The producer holds no credentials for the hosting server — the agent does. So a slot that both parties can see, and neither can remove, accumulates.

## The precondition is checked, not asserted

The safety of this task rests on one rule: **the agent decides whether the slot is orphaned. The producer does not get to claim it.**

A conforming agent re-derives the orphan status at the moment of the request, exactly as [`reconcile`](../../reconcile/0.1) derives it, and refuses if it holds any record for the slot. A producer therefore cannot use this task to remove a live DID by mislabelling it: a live DID has a record, and the record is what makes the refusal automatic.

That inversion is what makes an undo-less operation safe to expose at all. Without it, this task would be "delete anything on the host, unaudited by the agent's own state" wearing a narrower name.

It follows that a producer cannot rely on a report to stay true. A reconcile response is a comparison at an instant, and a slot may be published to between the report and the request. That is what `expectedDid` is for: naming the DID the producer saw turns a stale report into a refusal rather than a surprise. Naming none says that the slot had none.

## After a restore, no record proves little

An agent restored from a backup has no record of the DIDs it created after that backup was made, nor of older ones that came to it only then, by adoption or a change of owner at the server. Their slots look like orphans, and each may be in use: by a service that holds its keys, or by a party it was handed to. So after a restore the agent protects every slot that may be newer than the backup, and this task refuses it.

Such a slot is removed one at a time. Somebody looks at it, the request says `afterRestore: true`, and a second person agrees to this one slot. Where the DID turns out to be another party's, the remedy is not removal: [`vta/dids/owner/set`](../../../../dids/owner/set/0.1/spec.md) records the owner, and the slot is then refused for good.

**Ending the protection as a whole stays offline.** An agent **MAY** have a command that ends it for every slot on every server at once, run by its operator with the agent's network interfaces stopped. It **MUST NOT** offer that through any interface that can be reached over the network, in this task or another, whatever approval the request carries. After such an act, each newer slot would be an ordinary orphan, and one stolen approval would have opened all of them to removal; the approver could not have been shown which DIDs were at stake. One slot for each approval keeps the loss at one DID. An agent that has no offline command, as in an enclave, loses nothing by it but time: it asks for an approval for each slot.

## It is not automatic, and MUST NOT be made so

A conforming agent **MUST NOT** retire a slot on a schedule, on a sweep, or as a consequence of any other task.

The signal a sweeper would act on is an *absence* — no local record. Absences are produced by bugs as readily as by orphaning: a storage read that fails open, a record written under the wrong server id, a migration half-applied. Every one of those presents to a sweeper as an orphan, and the sweeper's response is to make a published identifier stop resolving. The blast radius of a false positive is unbounded and silent, and the operation has no undo.

The population this addresses is also finite and historical. Agents that hold an idempotency key across retries do not create fresh orphans of the create-retried kind, and an agent whose delete confirms its remote leg before dropping the local record does not create them of the delete-failed kind. Automating the cleanup of a set that stops growing trades a permanent risk for a temporary saving.

## Status of this Document

It targets framework version 0.8.0. This is a **draft** *Trust Task specification* per [SPEC.md §5.3](/SPEC.md#53-maturity-levels); the schema **MAY** change without notice. Feedback via the [issue tracker](https://github.com/trustoverip/dtgwg-trust-tasks-tf/issues).

## Conformance

[[RFC2119]](https://www.rfc-editor.org/rfc/rfc2119) and [[RFC8174]](https://www.rfc-editor.org/rfc/rfc8174) key-word conventions apply.

A conforming **producer** **MUST** emit a *Trust Task document* whose `type` is `https://trusttasks.org/spec/vta/webvh/servers/retire-orphan/0.2`, with itself as `issuer`, the agent as `recipient`, `payload.serverId` naming a server the agent has registered, `payload.slotId` naming a slot on it, and `payload.reason`. A producer **SHOULD** obtain the server and the slot from a [`reconcile`](../../reconcile/0.1) response rather than constructing them, and **MUST** send `expectedDid` whenever that response carried one. It **MUST NOT** set `afterRestore` by itself, for example after a refusal: it says that a person looked at this slot.

A conforming **consumer** (the agent) **MUST**:

1. Validate the document per [SPEC.md §7.2](/SPEC.md#72-consumer-requirements).
2. Refuse with `vta/webvh/servers/retire-orphan:notFound` where it holds no registration under `serverId`.
3. Determine for itself whether the slot is orphaned, by the same comparison [`reconcile`](../../reconcile/0.1) performs — the host's listing **scoped to the agent as owner**, against its own records naming that server. It **MUST NOT** treat the producer's request as evidence of orphanhood.
4. Refuse with `vta/webvh/servers/retire-orphan:notOrphaned` where it holds any record for the slot, whatever that record's state. A record that is disabled, archived, or superseded is still a record; the ordinary delete path exists for those, and it is the path that carries the right authorization.
5. Refuse with `vta/webvh/servers/retire-orphan:listingUnavailable` where it cannot obtain the listing. An agent that cannot confirm orphanhood **MUST NOT** proceed on the producer's word.
6. Refuse with `vta/webvh/servers/retire-orphan:didMismatch` where the slot does not serve `expectedDid`, or serves a DID and `expectedDid` is absent.
7. Refuse with `vta/webvh/servers/retire-orphan:otherOwner` where the DID has another key owner on its record ([conventions §22.1](../../../../dids/_shared/0.7/CONVENTIONS.md#221-the-key-owner)), whatever else the request says. It compares identities, not spellings: a did:webvh DID that moved to another address is the same one, and so is its did:scid form.
8. Refuse with `vta/webvh/servers/retire-orphan:afterRestore` where the slot may be newer than a backup it was restored from, the protection has not been ended, and `afterRestore` is not true. What decides is when the slot was last taken over or published, and not when it was reserved: one reserved long before the backup can have come to the agent after it. The agent finds that out from the hosting server itself, in the listing of item 3, where `updatedAt` of the server's record moves with every reservation, change of owner and publication. A slot may be newer where that time is after the backup, less a margin for two clocks of at least an hour; where the server does not say it, or is known not to move it for one of these; or where the backup does not say when it was made. The request never decides it: `afterRestore` lifts the refusal and is no evidence of the slot's age. Where the agent cannot read its own record of the restore, it **MUST** refuse, whatever `afterRestore` says. Where `afterRestore` is true for any other slot, it refuses with `notAfterRestore`.
9. Hold the request for the approvals of [Approval](#approval), and once they are there, make the checks of items 2 to 8 again, on a listing fetched for that purpose.
10. Write an audit row with the server, the slot, the DID, `afterRestore`, the `reason` and who approved, **before** it asks the host to remove the slot. Where the row cannot be written, it **MUST NOT** remove the slot, and answers `unavailable`. Then record how it ended. The slot will not exist afterwards, so this is the only account of what happened. Refusals are audited too.
11. Report `retired: false` where the host did not confirm removal, rather than reporting success it did not observe.

A conforming consumer **MUST NOT** perform this operation other than on an explicit request, and **MUST NOT** derive one from a `reconcile` result, a schedule, or a sweep.

An agent that serves this version **MUST** refuse a slot that may be newer than its backup in 0.1 too, which cannot ask for one, and **MUST** ask for the step-up of [Approval](#approval) there as well. Otherwise 0.1 would be the way around both.

### Approval

Every request needs the requester's step-up bound to it, and one with `afterRestore` also the consent of a second super administrator, as [conventions §22.11](../../../../dids/_shared/0.7/CONVENTIONS.md#2211-approval-of-a-request-without-a-preview) says. In single-administrator mode the step-up alone is enough for either. What a person is shown **MUST** include the server, the slot, the DID or that there is none, when the slot was reserved and last changed where the server says so, the `reason`, and that the removal cannot be undone. With `afterRestore` it **MUST** also say that the agent was restored from a backup, when that was made, and that the DID may be in use.

## Authorization

The authority this task assumes is an **unrestricted administrator** of the agent (`super-admin` in a VTA). A slot the agent has no record of belongs to none of its contexts, so no narrower authority can be checked against it. A caller that is the DID in the slot, or that the agent knows as a holder of its keys, is refused with `permissionDenied`.

Verifying the producer's VID or `proof` establishes *who is asking*, never *what they may do* ([SPEC §7.2 item 10](/SPEC.md#72-consumer-requirements)). The access check and the approvals follow, and are the authorization. That the slot is an orphan is a condition, not an authority.

## Definitions

* **Producer.** The party asking; identified by `issuer`.
* **Agent.** The party holding both the server registration and the DID records, and performing the removal; identified by `recipient`.
* **Hosting server.** The DID-hosting service holding the slot; not a party to this document.
* **Slot.** A hosting server's unit of allocation for one DID — present from reservation onward, and therefore before any DID exists to name it. See [`reconcile`](../../reconcile/0.1) for why the spec does not call this a mnemonic.
* **Newer slot.** A slot that may have been reserved, taken over or published after the backup the agent was restored from was made, as its hosting server tells (item 8).
* **Orphan.** A slot the hosting server serves for this agent, for which the agent holds no record. Established by the agent's own comparison, never by assertion.

## Request

A *request* document carries `type: https://trusttasks.org/spec/vta/webvh/servers/retire-orphan/0.2` with a payload that validates against the top-level schema in `payload.schema.json`.

```json
{
  "id": "5f2c7a91-8b3d-4e60-9c14-7a2f5d8e3b06",
  "type": "https://trusttasks.org/spec/vta/webvh/servers/retire-orphan/0.2",
  "issuer": "did:web:operator.example",
  "recipient": "did:web:agent.example",
  "issuedAt": "2026-08-20T10:15:00Z",
  "payload": {
    "serverId": "primary-host",
    "slotId": "attract-case",
    "expectedDid": "did:webvh:QmZ4rT9xK2mN8vB5cD1sA7wE3fH6jL0pQ:did.example.com:attract-case",
    "reason": "orphaned by a create whose reply was lost; confirmed by reconcile 2026-08-19"
  }
}
```

### A slot newer than the backup

The agent was restored from a backup of 1 August. This slot was reserved on 9 August, and its service was never installed.

```json
{
  "id": "0d6f1e35-2f71-4ca4-9358-1e6c9b2f7a40",
  "type": "https://trusttasks.org/spec/vta/webvh/servers/retire-orphan/0.2",
  "issuer": "did:web:operator.example",
  "recipient": "did:web:agent.example",
  "issuedAt": "2026-08-20T11:00:00Z",
  "payload": {
    "serverId": "primary-host",
    "slotId": "quiet-harbour",
    "expectedDid": "did:webvh:QmT7nB3xW9kR2vC5dF8sJ1aL4hG6pE0mZ:did.example.com:quiet-harbour",
    "afterRestore": true,
    "reason": "Service planned on 9 August and never installed; asked its team, nobody uses the DID"
  }
}
```

## Response

A request that waits for an approval is answered with a [`trust-task-next-step`](../../../../../trust-task-next-step/0.1/spec.md). A success *response* document carries `type: https://trusttasks.org/spec/vta/webvh/servers/retire-orphan/0.2#response`, with a payload that validates against the `$anchor: "response"` sub-schema in `payload.schema.json`. Failures use `trust-task-error` ([SPEC.md §8](/SPEC.md#8-error-responses)), not the `#response` variant.

### Retired

The DID is echoed because the slot that named it no longer exists.

```json
{
  "id": "6a3d8b02-9c4e-4f71-a025-8b3f6e9c4d17",
  "type": "https://trusttasks.org/spec/vta/webvh/servers/retire-orphan/0.2#response",
  "threadId": "5f2c7a91-8b3d-4e60-9c14-7a2f5d8e3b06",
  "issuer": "did:web:agent.example",
  "recipient": "did:web:operator.example",
  "issuedAt": "2026-08-20T10:15:04Z",
  "payload": {
    "serverId": "primary-host",
    "slotId": "attract-case",
    "retired": true,
    "did": "did:webvh:QmZ4rT9xK2mN8vB5cD1sA7wE3fH6jL0pQ:did.example.com:attract-case"
  }
}
```

### Not an orphan

The agent holds a record, so it refuses and names the instrument that fits.

```json
{
  "id": "7b4e9c13-0d5f-4a82-b136-9c4a7f0d5e28",
  "type": "https://trusttasks.org/spec/trust-task-error/0.7",
  "threadId": "5f2c7a91-8b3d-4e60-9c14-7a2f5d8e3b06",
  "issuer": "did:web:agent.example",
  "recipient": "did:web:operator.example",
  "issuedAt": "2026-08-20T10:16:04Z",
  "payload": {
    "code": "vta/webvh/servers/retire-orphan:notOrphaned",
    "inResponseTo": {
      "typeUri": "https://trusttasks.org/spec/vta/webvh/servers/retire-orphan/0.2",
      "id": "5f2c7a91-8b3d-4e60-9c14-7a2f5d8e3b06"
    },
    "message": "slot `attract-case` on server `primary-host` has a record in this agent; retire-orphan applies only to slots this agent has no record of. Use did-management/did/delete.",
    "retryable": false
  }
}
```

### Stale report

The slot has been published to since the producer read it. The producer named what it saw, so the agent can tell the difference between a stale request and a wrong one.

```json
{
  "id": "8c5f0d24-1e60-4b93-c247-0d5b8a1e6f39",
  "type": "https://trusttasks.org/spec/trust-task-error/0.7",
  "threadId": "5f2c7a91-8b3d-4e60-9c14-7a2f5d8e3b06",
  "issuer": "did:web:agent.example",
  "recipient": "did:web:operator.example",
  "issuedAt": "2026-08-20T10:17:04Z",
  "payload": {
    "code": "vta/webvh/servers/retire-orphan:didMismatch",
    "inResponseTo": {
      "typeUri": "https://trusttasks.org/spec/vta/webvh/servers/retire-orphan/0.2",
      "id": "5f2c7a91-8b3d-4e60-9c14-7a2f5d8e3b06"
    },
    "message": "slot `attract-case` serves a different DID than the one named; re-run reconcile before retiring it",
    "retryable": false
  }
}
```

`inResponseTo` is populated on these deliberately. [SPEC.md §8.2](/SPEC.md#82-error-payload) makes it **MUST** where the error will be relied upon beyond the original producer, and a refusal to destroy something is exactly the kind of record an operator keeps.

## Security & Privacy

**The producer's claim is not evidence.** Every safety property here reduces to the agent checking orphanhood itself. An implementation that trusted `slotId` as a statement of fact would have built an unaudited "delete anything on the host" primitive with a reassuring name — the one failure mode that matters, and the one that is invisible until it is used.

### Data carried

A server, a slot, a DID and a reason in, and the slot and the DID out. No key material. A `reason` **MUST NOT** carry a secret: approvers and the audit trail see it.

**A refusal is the safe default and must stay that way.** A record exists, the listing is unobtainable, the DID does not match, the slot may be newer than the backup. Most of them are *uncertainty* rather than *contradiction* — the agent does not know that the slot is safe to remove. An implementation tempted to proceed under uncertainty should note that the alternative to a false refusal is a retry, and the alternative to a false removal is nothing.

**It is a write against an identifier the agent cannot prove it owns.** By construction the agent holds no key for an orphan; its authority comes from the server registration, not from control of the DID. That is a broader authority than any other task in this family exercises, and it is why only an unrestricted administrator may ask, and why every request needs a person's step-up.

**A stolen administrator's key does nothing alone**, since the step-up needs a passkey or an approver's device. With both, somebody can remove orphans, and slots newer than the backup only if a second person agrees to each. In single-administrator mode nobody else is asked, and such slots can be removed one by one, each with its own approval and its own audit row.

**Retirement is publicly observable and irreversible.** A DID that stops resolving is visible to every relying party that held it, and they cannot distinguish retirement from compromise, revocation, or an outage. Producers **SHOULD** retire only what a reconcile report has shown to be orphaned, and **SHOULD** record `reason` — for a reader who finds the audit entry long after the slot, the rationale is the only thing left that explains it.

### Correlation

The request links an operator, a server and a DID for an agent that can see all three. The host learns from the removal what the public learns: that the DID is gone.

### Retention

The agent keeps the audit row, with the approvals, as long as its audit trail.

### Consent/purpose

The purpose is to remove one slot nobody uses. An approval is good for the one request it was shown for, and never for another slot.

## Changes from 0.1

- A step-up bound to the request is required for every slot. 0.1 left it to the agent's own rules.
- A slot that may be newer than the backup an agent was restored from can be removed, one at a time, with `afterRestore` and the consent of a second person. An agent of 0.1 refuses it, and only its offline command could end the protection.
- Ending the protection as a whole is stated to be offline only.
- `reason` is required, and a missing `expectedDid` now says that the slot has no DID.
- The audit row is written before the removal, and the removal does not happen without it.
- `otherOwner` and `afterRestore` are refusals of their own. 0.1 has `notOrphaned` for both.
- `targetFrameworkVersion` is 0.8.0 (was 0.5.0).

A 0.1 request can be refused under this version, so it does not declare `extends`. `0.1` remains published.
