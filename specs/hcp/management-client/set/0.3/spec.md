---
slug: hcp/management-client/set
version: "0.3"
extends: "0.2"
title: "HCP — Set Management Client"
summary: An HCP Provider administrator names the person's Management Client, an ordered list of device keys with one primary. Only a listed key changes it, removing another key waits a delay any listed key can cancel, and removed keys' writes stay the person's unless marked compromised.
status: draft
targetFrameworkVersion: "0.7.0"
category: access-control
keywords: [hcp, human-context-protocol, management-client, consent, grant, administration, devices]
parties:
  - role: Administrator of the HCP Provider, unrestricted in scope
    requirement: REQUIRED
    member: issuer
  - role: HCP Provider
    requirement: REQUIRED
    member: recipient
proofRequirement:
  request: REQUIRED
  response: RECOMMENDED
  rationale: >-
    The Management Client named here is the one to which the provider puts every grant request and from which it
    accepts the person's approval and election, so naming it decides who answers for the person. The request is
    signed so the provider authenticates the administrator by the proof, and can show who named the Management Client
    and when. The response proof is RECOMMENDED so the administrator can show what the provider recorded.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: >-
    The task changes where the person's consent is asked, so it is consequential; a re-delivered request must be
    placeable in the provider's duplicate-execution window.
sideEffects:
  level: mutating
  rationale: >-
    The provider records the Management Client list, puts later grant requests to its primary, and accepts the
    person's acts from any key on it. It keeps a record of every key that was on the list, with when, so that a
    key's earlier writes keep their provenance after it leaves. A refusal changes nothing.
exposure:
  discloses: metadata
  actsAsSubject: false
  ingests: metadata
  rationale: >-
    The request carries a DID the provider already knows as one of its administrators. The response names the
    Management Client keys in effect and where they come from; a refusal names the primary, which only an
    unrestricted administrator receives.
retention:
  class: durable
  rationale: >-
    The list is kept until it changes, since every later grant request is put to its primary. The provider keeps the
    signed request behind each change, and the record of keys that were on the list, for as long as it keeps writes
    whose provenance depends on them.
errorCodes:
  - code: hcp/management-client/set:alreadySet
    meaning: >-
      A Management Client list is already in effect, and the request would change it without the act of a key on it:
      a `set` naming a different key with no `replace`, or any change whose `issuer` is not a key on the list.
      Nothing changes. `details.current` is the DID of the primary, so the administrator can ask a key on the list
      to make the change.
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      required: [current]
      properties:
        current:
          type: string
          minLength: 8
          maxLength: 8192
          pattern: "^did:[a-z0-9]+:\\S+$"
  - code: hcp/management-client/set:fixedByProvider
    meaning: >-
      The provider's own configuration names the Management Client, and that configuration wins over any value set
      through this task. Nothing is recorded. `details.current` is the DID the configuration names. The value can be
      changed only where the provider is configured, outside the protocol. A stored pending removal is held meanwhile,
      and waits a full removal delay again once the configuration no longer names one.
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      required: [current]
      properties:
        current:
          type: string
          minLength: 8
          maxLength: 8192
          pattern: "^did:[a-z0-9]+:\\S+$"
  - code: hcp/management-client/set:notEligible
    meaning: >-
      `did` is not one of the provider's administrators unrestricted in scope, so the provider cannot put grant
      requests to it. Nothing changes.
    retryable: false
  - code: hcp/management-client/set:tooManyKeys
    meaning: >-
      An `add` would put more keys on the list than the provider accepts. Nothing changes. `details.maxKeys` is the
      most it accepts, at most 8.
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      required: [maxKeys]
      properties:
        maxKeys:
          type: integer
          minimum: 1
          maximum: 8
  - code: hcp/management-client/set:notListed
    meaning: >-
      A `remove` or `primary` names a key that is not on the list; a `remove` marking a key compromised names one
      that was never on it; or a `remove`, `primary` or `cancelRemoval` comes where the source is `none`, so no key
      is on a list to act. Nothing changes.
    retryable: false
  - code: hcp/management-client/set:lastKey
    meaning: >-
      A `remove` would leave the list empty once it, and every removal already pending, took effect. The list is
      never left empty through this task: add another key first, or cancel a pending removal. Nothing changes.
    retryable: false
  - code: hcp/management-client/set:removalPending
    meaning: >-
      A `remove` names a key for which a removal is already pending. Nothing changes. `details.effectiveAt` is when
      the pending one takes effect; to change it, cancel it and request again.
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      required: [effectiveAt]
      properties:
        effectiveAt:
          type: string
          format: date-time
  - code: hcp/management-client/set:tooManyPendingRemovals
    meaning: >-
      A `remove` would make more removals pending at once than the provider accepts. Nothing changes.
      `details.maxPendingRemovals` is the most it accepts, at most 8.
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      required: [maxPendingRemovals]
      properties:
        maxPendingRemovals:
          type: integer
          minimum: 1
          maximum: 8
  - code: hcp/management-client/set:noPendingRemoval
    meaning: >-
      A `cancelRemoval` names a key for which no removal is pending, because none was requested, it was cancelled,
      it lapsed, or it has taken effect. Nothing changes.
    retryable: false
  - code: hcp/management-client/set:otherKeysListed
    meaning: >-
      A `set` with `replace` comes from a key on the list while other keys are listed too. Replacing the list would
      take them off at once, so it is refused: remove them first, each removal waiting out the delay, then replace.
      Nothing changes.
    retryable: false
related:
  - hcp/management-client/get
  - hcp/management-client/removal-notice
  - hcp/grants/request
  - hcp/grants/elect
---

## Abstract

The **HCP — Set Management Client** Trust Task lets an administrator of an *HCP Provider* name the *Management Client* to which the provider puts the grant requests it receives for the person it serves, and from which it accepts the person's approval and their election of persistence ([`hcp/grants/request`](../../../grants/request/0.3/spec.md), [`hcp/grants/elect`](../../../grants/elect/0.1/spec.md)).

A person may hold their Management Client on more than one device: a second phone, or a tablet beside a phone. Each device has its own key. The Management Client is therefore an **ordered list of the person's keys** with one **primary**: the provider puts grant requests to the primary, and accepts the person's acts from any key on the list. A key on the list adds another, removes one, or makes another primary, so a new device joins only with an existing device's approval. Removing **another** key is not immediate: it waits out a delay the provider sets, during which any listed key, the target included, can cancel it, so a stolen device cannot evict the person's own devices at once.

HCP lets a person enroll a Management Client (HCP 3.2.3) but does not say which of several the provider asks when a Context Client requests a grant, nor how a person's several devices relate. A provider that has more than one candidate, or none, cannot put the request to anyone, and [`hcp/grants/request` 0.3](../../../grants/request/0.3/spec.md) refuses it with `hcp/grants/request:managementClientNotConfigured`. This task is how the choice is made. HCP Core defines no such operation, so this task declares no `carries`. It is a member of the HCP family ([SPEC §9.4](/SPEC.md#94-carried-protocols)). [`hcp/management-client/get`](../../get/0.1/spec.md) reads the choice back.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

HCP 2.0-draft-3 is itself a draft, and its editors have not published or endorsed this task ([SPEC §6.5](/SPEC.md#65-private-and-unpublished-trust-task-specifications)). This family is a proposal to them. HCP's text is © its authors under CC BY 4.0; this specification was written from that text, with attribution, and where it differs from the HCP text, the HCP text governs.

## Changes from 0.2

- The error details that echo a DID admit up to 8,192 characters too (was 4,096).
- The schema pins [`hcp/_shared/0.4`](../../../_shared/0.4/management-client-key.schema.json) (was `0.3`), whose DID members admit up to 8,192 characters (was 4,096).
- `targetFrameworkVersion` is 0.7.0 (was 0.6.0).
- Nothing else changes. A larger maximum only loosens a bound, so every 0.2 document is a 0.3 document and this version declares `extends: "0.2"`.

## Changes from 0.1 to 0.2

- The schema pins [`hcp/_shared/0.3`](../../../_shared/0.3/management-client-key.schema.json) (was `0.2`), whose `Did` admits up to 4,096 characters (was 2,048), so a Management Client key that is an ML-DSA-65 or ML-DSA-87 `did:key` (up to 3,552 characters) fits. That is the bound the registry sets for every DID member; HCP defines no Management Client object, so no HCP bound is involved.
- The `details.current` DID of `hcp/management-client/set:primaryOnly` and `hcp/management-client/set:fixedByProvider` admits up to 4,096 characters too (was 2,048).
- Nothing else changes. A larger maximum only loosens a bound, so every 0.1 document is a 0.2 document and this version declares `extends: "0.1"`.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here. A provider advertises the task through [`trust-task-discovery`](../../../../trust-task-discovery/0.5/spec.md), and **MUST NOT** claim it in its HCP `conformsTo`, *pending HCP confirmation* ([question 1](#pending-hcp-confirmation)).

## Authorization

The authority is **administration of the provider**. The provider authenticates the request's `issuer` VID by the request's REQUIRED `proof`, and **MUST** refuse it with `permissionDenied` unless that VID is one of its administrators **unrestricted in scope**: an administrator its own access policy does not confine to part of what it serves. An administrator confined to some contexts, a Context Client, and a Management Client key that is not an administrator are all refused, with the same fixed `message` ([SPEC §8.2.1](/SPEC.md#821-what-a-message-may-not-say)).

Beyond that, every change to a list in effect is the act of a key on it: `add`, `remove` and `primary` **MUST** come from a key on the list, and a `set` that replaces the list from one, as [Changing the list](#changing-the-list) says. A different administrator is refused with `hcp/management-client/set:alreadySet`.

A provider that serves one person reads its unrestricted administrators as acting for that person. A provider that hosts many people **MUST NOT** serve this task for a person through any administrator but one that acts for that person, and **MUST NOT** let one person's administrator set another's Management Client. This version names no person in the request, so it is for a provider that serves one, *pending HCP confirmation* ([question 74](#pending-hcp-confirmation)).

## Definitions

- **Management Client**, **Context Client**, **HCP Provider** and **Authorizing Principal** have their HCP 2.0-draft-3 meanings.
- **Administrator**: a VID that the provider's own access policy lets administer it. The policy is the provider's and is not defined here. An administrator is **unrestricted in scope** where that policy confines it to no part of what the provider serves.
- **Candidate**: an administrator unrestricted in scope. Only a candidate can be a Management Client key.
- **Management Client list**: an ordered list of one to `maxKeys` candidates' DIDs, the person's **Management Client keys**, one per device, with one of them the **primary**. `maxKeys` is the provider's, at most 8.
- **Management Client in effect**: the list the provider uses, chosen as [Choosing the Management Client](#choosing-the-management-client) says. Its **source** is where it comes from: `config`, `store`, `soleAdmin` or `none`. A list from `config` or `soleAdmin` has one key, which is its primary.
- **Removal delay**: the time a removal of another key waits before it takes effect, `removalDelaySeconds`, set by the provider: at least 3600 (one hour), at most 604800 (seven days), and 86400 (24 hours) unless the provider is configured otherwise. [`hcp/management-client/get`](../../get/0.1/spec.md#response) reports it.
- **Pending removal**: a requested removal that has not taken effect: its target, its requester (`requestedBy`), `requestedAt`, `effectiveAt` (`requestedAt` plus the removal delay), and any compromise mark it carries. At most one is pending per target, and at most `maxPendingRemovals` (the provider's, at most 8) at once.
- **Key history**: the provider's record of every key that has been on a list from `store`, one record per period on it, each with `from`, `until` (absent while it is on the list), who added and who removed it, and whether it was marked **compromised**, from an instant **`compromisedSince`**.

Where another task of this family says that an `issuer` **MUST** be "the Management Client in effect", any key on the list in effect qualifies. Where it says the provider **puts** something to the Management Client in effect, it puts it to the primary, unless that task names the key, such as the key that asked. The provider **MAY** also tell the other keys.

### Parties

| Role | Trust Task member |
|---|---|
| Administrator, unrestricted in scope | `issuer` of the request, `recipient` of the response |
| HCP Provider | `recipient` of the request, `issuer` of the response |

## Request

The payload is the top-level schema in [`payload.schema.json`](payload.schema.json):

- `action` (OPTIONAL): what to do with `did`. Absent means `set`.
  - `set`: make `did` the whole list, and its primary. Only a first set, or a replacement with `replace`.
  - `add`: append `did` to the list.
  - `remove`: take `did` off the list.
  - `primary`: make `did`, already on the list, the primary.
  - `cancelRemoval`: cancel the pending removal of `did`.
- `did` (REQUIRED): the key the action is about. For `set` and `add`, it **MUST** be a candidate.
- `replace` (OPTIONAL, `set` only): `true` asks to replace a different list in effect. Absent means `false`.
- `compromised` (OPTIONAL, `remove` only): `true` marks the key compromised, so that its writes from `compromisedSince` stop counting as the person's ([Provenance](#provenance)). On another key, the mark waits with the removal ([Removal delay](#removal-delay)). Absent means `false`.
- `compromisedSince` (OPTIONAL, with `compromised` only): the instant from which the key is compromised. Absent means from when it joined the list, so none of its writes count.

A member given with an action it does not belong to (`replace` with an action other than `set`; `compromised` with an action other than `remove`; `compromisedSince` without `compromised: true`; a `compromisedSince` later than the request's `issuedAt`) is refused with `malformedRequest`.

### An administrator names a Management Client

```json
{
  "id": "urn:uuid:6b2f8d14-3a7c-4e9b-b1d5-8c0e4f7a2d63",
  "type": "https://trusttasks.org/spec/hcp/management-client/set/0.3#request",
  "issuer": "did:web:wallet.person.example",
  "recipient": "did:web:context.provider.example",
  "issuedAt": "2026-12-04T09:00:00Z",
  "threadId": "urn:uuid:1d7a4c2e-8b3f-4e6a-9c5d-2f0b8e1a7c94",
  "payload": {
    "did": "did:web:wallet.person.example"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-12-04T09:00:00Z",
    "verificationMethod": "did:web:wallet.person.example#key-1",
    "proofPurpose": "authentication",
    "proofValue": "z5Gr8nLr2YtWc6HbV1eKs9pXa3uMgRz7oNdJi5xQ2yTvE8hC4bSw6kP1jLmG3qZ9nU2vYe7XsRa5KuNhDf8BiWo3m"
  }
}
```

### The first phone adds a second

```json
{
  "id": "urn:uuid:0c7e3b91-4a2d-4f6b-8e15-9d3a6c2f1b47",
  "type": "https://trusttasks.org/spec/hcp/management-client/set/0.3#request",
  "issuer": "did:web:wallet.person.example",
  "recipient": "did:web:context.provider.example",
  "issuedAt": "2026-12-05T08:30:00Z",
  "threadId": "urn:uuid:7a1f5c3e-2b9d-4e8a-b6c4-3d0e9f2a8b51",
  "payload": {
    "action": "add",
    "did": "did:key:z6MkpTHR8VNsBxYAAWHut2Geadd9jSwuBV8xRoAnwWsdvktH"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-12-05T08:30:00Z",
    "verificationMethod": "did:web:wallet.person.example#key-1",
    "proofPurpose": "authentication",
    "proofValue": "z2Nq6fWm8YtLc3HbR5eKs1pXa7uMgTz4oVdJi9xQ3yUvE2hC6bSw1kP8jLnG5qZ3nU7vYe4XsRa2KuMhDf9BiWo6p"
  }
}
```

## Response

The payload is the sub-schema reachable via `$anchor: "response"` in [`payload.schema.json`](payload.schema.json):

- `managementClient`: the DID of the primary after the request;
- `keys`: the list after the request, in order, each key with `addedAt` and `addedBy` ([`ManagementClientKey`](../../../_shared/0.3/management-client-key.schema.json));
- `source`: where the list comes from, which after a successful request is `store`;
- `changed`: `false` where the request changed nothing;
- `previous`: present only where a `set` replaced a list, the DID of the primary it replaced;
- `removed`: present only where keys left the list by this request, their DIDs: a key removing itself, or a replacement;
- `pendingRemovals`: present only where removals are pending after the request, each with `did`, `requestedBy`, `requestedAt`, `effectiveAt`, `compromised` and, where marked, `compromisedSince` ([`PendingRemoval`](../../../_shared/0.3/management-client-key.schema.json)). A `remove` of another key answers with the list unchanged and the new pending removal here.

Failures use `trust-task-error` (see [Errors](#errors)).

### Added

```json
{
  "id": "urn:uuid:5f2a8c64-1d3e-4b7a-9c0f-6e4b2d8a1c93",
  "type": "https://trusttasks.org/spec/hcp/management-client/set/0.3#response",
  "issuer": "did:web:context.provider.example",
  "recipient": "did:web:wallet.person.example",
  "issuedAt": "2026-12-05T08:30:01Z",
  "threadId": "urn:uuid:7a1f5c3e-2b9d-4e8a-b6c4-3d0e9f2a8b51",
  "payload": {
    "managementClient": "did:web:wallet.person.example",
    "keys": [
      {
        "did": "did:web:wallet.person.example",
        "addedAt": "2026-12-04T09:00:01Z",
        "addedBy": "did:web:wallet.person.example"
      },
      {
        "did": "did:key:z6MkpTHR8VNsBxYAAWHut2Geadd9jSwuBV8xRoAnwWsdvktH",
        "addedAt": "2026-12-05T08:30:01Z",
        "addedBy": "did:web:wallet.person.example"
      }
    ],
    "source": "store",
    "changed": true
  }
}
```

### The second phone asks to remove the first

The list is unchanged; the removal is pending until `effectiveAt`, and the first phone, told of it, can cancel it.

```json
{
  "id": "urn:uuid:3b8d1f6a-7c2e-4a95-b0d4-1e6f9a3c5d28",
  "type": "https://trusttasks.org/spec/hcp/management-client/set/0.3#response",
  "issuer": "did:web:context.provider.example",
  "recipient": "did:key:z6MkpTHR8VNsBxYAAWHut2Geadd9jSwuBV8xRoAnwWsdvktH",
  "issuedAt": "2026-12-05T10:00:01Z",
  "threadId": "urn:uuid:9e4c2a7b-5d1f-4b83-a6e0-2c7d8f1b4a96",
  "payload": {
    "managementClient": "did:web:wallet.person.example",
    "keys": [
      {
        "did": "did:web:wallet.person.example",
        "addedAt": "2026-12-04T09:00:01Z",
        "addedBy": "did:web:wallet.person.example"
      },
      {
        "did": "did:key:z6MkpTHR8VNsBxYAAWHut2Geadd9jSwuBV8xRoAnwWsdvktH",
        "addedAt": "2026-12-05T08:30:01Z",
        "addedBy": "did:web:wallet.person.example"
      }
    ],
    "source": "store",
    "changed": true,
    "pendingRemovals": [
      {
        "did": "did:web:wallet.person.example",
        "requestedBy": "did:key:z6MkpTHR8VNsBxYAAWHut2Geadd9jSwuBV8xRoAnwWsdvktH",
        "requestedAt": "2026-12-05T10:00:00Z",
        "effectiveAt": "2026-12-06T10:00:00Z",
        "compromised": false
      }
    ]
  }
}
```

## Choosing the Management Client

The provider chooses the Management Client in effect, each time it needs one, in this order:

1. **`config`.** Where the provider's own configuration names a Management Client, that one key, whatever this task has set. The configuration is the provider's and is not defined here.
2. **`store`.** Otherwise, the list last set through this task, less any key no longer a candidate, while one remains.
3. **`soleAdmin`.** Otherwise, where the provider has exactly one candidate, that one.
4. **`none`.** Otherwise there is none, because the provider has no candidate, or more than one and none set.

A key on a stored list that is no longer a candidate, because its administration was removed or confined, is not used: the provider **SHOULD** drop it from the list, closing its key-history record with no `removedBy`. Where it was the primary, the first remaining key becomes the primary. Where none remains, the provider falls through to rule 3. A provider **MUST NOT** choose among several candidates by any other means, such as the oldest or the last seen, since that would put the person's consent to a device the person did not pick.

While the source is `config`, the provider keeps any stored list, its pending removals and the key history, but this task changes none of them ([Changing the list](#changing-the-list)), and every pending removal is **held**: it does not take effect ([Removal delay](#removal-delay)). The key history still decides [Provenance](#provenance) under `config`: a write a key made while it was on the stored list keeps its standing, and a compromise mark already applied stays. Once the configuration no longer names a Management Client, the provider chooses again by rules 2 to 4.

## Changing the list

The provider checks in this order and refuses the first failure, changing nothing:

1. **Configured.** Where the source is `config`, every action is refused with `hcp/management-client/set:fixedByProvider`, with `details.current` the configured DID. Since no key can then cancel a stored pending removal, the provider holds it ([Removal delay](#removal-delay)).
2. **Not a candidate.** For `set` and `add`, a `did` that is not a candidate is refused with `hcp/management-client/set:notEligible`.
3. **The action**, as follows.

**`set`.**

- **First set.** Where no list is in effect from `store`, the provider records the list `[did]`, with `did` the primary, and answers with it. This includes a provider whose Management Client in effect comes from `soleAdmin`: setting makes the choice explicit, so it survives a second administrator being added.
- **Same value.** Where the list in effect from `store` is exactly `[did]`, the provider changes nothing and answers with `changed: false`. `replace` is ignored.
- **Replacement.** Otherwise the provider **MUST** refuse with `hcp/management-client/set:alreadySet`, with `details.current` the primary, unless `replace` is `true` **and** the request's `issuer` is a key on the list. Where other keys than the issuer are listed, it refuses with `hcp/management-client/set:otherKeysListed`: a replacement would take them off at once, past the removal delay. Otherwise it cancels any pending removal, telling the keys and the target of each as [Removal delay](#removal-delay) item 1 says (`event` `cancelled`), records `[did]`, answers with it, names the old primary in `previous` and the keys that left in `removed`. A replacement **MUST NOT** be made silently: a second administrator cannot move the person's consent to itself, or to a third, without a listed key's own act.

**`add`.**

- Where no list is in effect from `store`, an `add` is a first `set`.
- Otherwise the `issuer` **MUST** be a key on the list, or the request is refused with `alreadySet`. A `did` already on the list changes nothing (`changed: false`). A list already holding `maxKeys` keys is refused with `hcp/management-client/set:tooManyKeys`. Otherwise `did` is appended, not as primary, with `addedBy` the issuer.
- **The new key proves control by being a candidate.** The provider makes a VID an administrator only under its own access policy, which authenticates that VID's key; this task adds nothing to that, and asks nothing further of the new device. The existing key's signed `add` is the person's approval of the new device. A provider whose access policy admits administrators without authenticating their key **MUST NOT** serve `add`.

**`remove`.**

- Where the source is `none`, the request is refused with `hcp/management-client/set:notListed`, since no key is on a list to act. Otherwise the `issuer` **MUST** be a key on the list, or the request is refused with `alreadySet`. A key may remove itself.
- A `did` that is not on the list is refused with `hcp/management-client/set:notListed`, unless `compromised` is `true` and `did` has a key-history record: then the mark on its most recent record is a pending removal of that former key, waiting out the delay and cancellable like any other, and the provider applies it (below) when it takes effect. A key removed earlier can thus be marked later, but not at once, since a mark can never be lifted.
- A removal that would leave the list empty, counting every removal already pending as if it had taken effect, is refused with `hcp/management-client/set:lastKey`.
- A `did` for which a removal is already pending is refused with `hcp/management-client/set:removalPending`, and one that would exceed `maxPendingRemovals` with `hcp/management-client/set:tooManyPendingRemovals`.
- **Removing itself.** Where `did` is the `issuer`, the key leaves the list at once; its key-history record closes with `until` the time of the request and `removedBy` the issuer. Where it was the primary, the first remaining key in list order becomes the primary; the response names it in `managementClient`. `removed` names the key. Pending removals it requested lapse.
- **Removing another key** is a pending removal ([Removal delay](#removal-delay)): the list is unchanged, and the response carries it in `pendingRemovals`. When it takes effect, the key leaves the list as above, with `until` its `effectiveAt` and `removedBy` its requester.
- With `compromised: true`, the record is marked compromised when the removal takes effect (at once for a key removing itself) from `compromisedSince`, or from its `from` where absent. A later instant than `from` is kept as given; an earlier one is raised to `from`. A mark is never removed, and a later mark with an earlier `compromisedSince` moves it earlier, never later.

**`primary`.**

- Where the source is `none`, the request is refused with `notListed`, since no key is on a list to act. Otherwise the `issuer` **MUST** be a key on the list, or the request is refused with `alreadySet`. A `did` not on the list is refused with `notListed`. A `did` that is already the primary changes nothing. Otherwise it becomes the primary at once; the order of the other keys is unchanged. The provider **SHOULD** tell the former primary. A change of primary is not delayed: the primary decides only where a grant request is put first, and every listed key may answer it, so it moves no authority away from the person's other devices.

**`cancelRemoval`.**

- Where the source is `none`, the request is refused with `notListed`, since no key is on a list to act. Otherwise the `issuer` **MUST** be a key on the list, or the request is refused with `alreadySet`. Any listed key may cancel: the target, the requester, or another.
- A `did` with no pending removal is refused with `hcp/management-client/set:noPendingRemoval`. Otherwise the pending removal ends, with its compromise mark, and nothing else changes. The provider **SHOULD** tell the keys and the target as [Removal delay](#removal-delay) item 1 says, with `event` `cancelled`.

### Removal delay

A removal of another key, or a compromise mark on a key no longer listed, does not take effect when it is requested. The provider records it as pending, with `effectiveAt` the request's time plus `removalDelaySeconds`, and:

1. **SHOULD** tell every listed key, and the target, at once, naming the target, the requester and `effectiveAt`, with an [`hcp/management-client/removal-notice`](../../removal-notice/0.1/spec.md) whose `event` is `requested`, or by another channel it has to them.
2. Until `effectiveAt`, the target **stays listed and acts fully for the person**: its requests are honoured, its writes are the person's, and the mark it may carry has no effect.
3. At `effectiveAt`, the provider applies it: the key leaves the list as **Removing itself** describes (with `until` the `effectiveAt` and `removedBy` the requester), and a compromise mark applies from its `compromisedSince`, which can be earlier than the request, so writes the key made while the removal was pending fall under it. The provider **SHOULD** tell the keys and the target as item 1 says, with `event` `applied`.
4. It **lapses**, with nothing changed, where at `effectiveAt` its requester is no longer listed, or applying it would leave the list empty. A key evicted through the provider's access policy thus takes its pending removals with it. Where the target leaves the list before `effectiveAt`, by removing itself or being dropped, a pending removal that carries a compromise mark stays pending as a mark on the former key, so a key cannot escape a mark by leaving; one that carries none ends. The provider **SHOULD** tell the keys and the target of a removal that lapses or ends so, as item 1 says, with `event` `lapsed`.
5. While the source is `config`, it is **held**: the provider **SHOULD** tell the keys and the target as item 1 says, with `event` `held`, and it does not take effect, at its `effectiveAt` or after, since no key can cancel it while the configuration names the Management Client ([Changing the list](#changing-the-list)). This holds for a compromise mark on a former key too, which would otherwise change the standing of the person's writes with no chance to cancel it. Once the configuration no longer names a Management Client, the provider sets the `effectiveAt` of each held removal to that time plus `removalDelaySeconds`, tells the keys and the target as item 1 says, with `event` `resumed` and the new `effectiveAt`, and treats it from then on as any other pending removal, so a listed key can cancel it. While a removal is held, [`hcp/management-client/get`](../../get/0.1/spec.md#response) still reports it in `pendingRemovals`, and its `effectiveAt` is not yet final.

Telling the keys is best effort: a notice that cannot be sent or delivered **MUST NOT** delay, block or undo the change it reports ([`hcp/management-client/removal-notice`, Delivery](../../removal-notice/0.1/spec.md#delivery)). A provider **MUST NOT** apply a pending removal early or while it is held, and **MUST NOT** make a removal of another key take effect by any other route, a replacement included. The delay protects the person's devices from one another: a device that is stolen or misused can ask to remove the others, but the person sees the request on every device and cancels it from any of them, the target included. The mark waits with the removal for the same reason: applied at once, it would let such a device withhold everything the person wrote from the others, and a mark is never lifted.

Cancellation is symmetric, so neither of two contesting devices can evict the other through this task alone. That is deliberate: the task cannot tell which device the person holds. The person settles it through the provider's access policy, outside this task, by withdrawing the other device's administration: that key stops being a candidate, leaves the list at once, and its pending removals lapse ([A lost or stolen device](#a-lost-or-stolen-device)).

A grant request already put to the person stays with the key it was put to, and any key on the list may answer it; a new primary receives the next request. A key that leaves the list loses nothing else through this task.

## Provenance

Where the family treats a write as **the person's own** (an entry written by the Management Client is `person-declared`, HCP 3.7), a write by **any key on the list** counts, not only the primary's.

A write keeps that standing after its key leaves the list. The provider decides it by the key history, as at the time of the write: a write by key *K* at instant *t* is the person's where *K* had a record with `from` ≤ *t* and either no `until` or *t* < `until`, and that record is not marked compromised with `compromisedSince` ≤ *t*. Moving to a new phone therefore never demotes what the person wrote from the old one. A write under `config` or `soleAdmin` is the person's where its key was the one in effect when it was written. The key history keeps deciding the standing of writes made by keys on the stored list while the source is `config`: the configuration neither restores nor demotes them.

Where a key is marked compromised, its writes from `compromisedSince` on **stop counting as the person's**, including those already recorded. The provider **MUST NOT** disclose such an entry as `person-declared` from then on. Until the person settles each one from a key on the list, confirming it ([`hcp/entries/confirm`](../../../entries/confirm/0.1/spec.md)), which makes it the person's again as a write of that key, or withdrawing it, the provider **MUST** withhold it from every Context Client, as it withholds an entry no grant covers. It **MUST NOT** delete it because of the mark. Disclosures already made keep their audit records. This is *pending HCP confirmation* ([question 82](#pending-hcp-confirmation)).

The provider keeps the key history for as long as it keeps any write whose standing depends on it. It **MUST NOT** rewrite a record except to close it or mark it compromised.

## Errors

| Condition | Trust Task error |
|---|---|
| The payload fails the schema, or a member is given with an action it does not belong to | `malformedRequest` |
| The `issuer` is not an administrator unrestricted in scope | `permissionDenied`, with one fixed `message` whatever the reason ([SPEC §8.2.1](/SPEC.md#821-what-a-message-may-not-say)) |
| The provider's configuration names the Management Client | `hcp/management-client/set:fixedByProvider`, `retryable: false`, with `details.current` |
| `did` is not a candidate (`set`, `add`) | `hcp/management-client/set:notEligible`, `retryable: false` |
| A list is in effect, and the request would change it without a listed key's act | `hcp/management-client/set:alreadySet`, `retryable: false`, with `details.current`, the primary |
| An `add` would exceed `maxKeys` | `hcp/management-client/set:tooManyKeys`, `retryable: false`, with `details.maxKeys` |
| A `remove` or `primary` of a key not on the list, or a `remove`, `primary` or `cancelRemoval` where the source is `none` | `hcp/management-client/set:notListed`, `retryable: false` |
| A `remove` that would leave the list empty, counting pending removals | `hcp/management-client/set:lastKey`, `retryable: false` |
| A `remove` of a key whose removal is already pending | `hcp/management-client/set:removalPending`, `retryable: false`, with `details.effectiveAt` |
| A `remove` beyond `maxPendingRemovals` | `hcp/management-client/set:tooManyPendingRemovals`, `retryable: false`, with `details.maxPendingRemovals` |
| A `cancelRemoval` with nothing pending for `did` | `hcp/management-client/set:noPendingRemoval`, `retryable: false` |
| A `set` with `replace` from a listed key while other keys are listed | `hcp/management-client/set:otherKeysListed`, `retryable: false` |
| Throttling | `unavailable` with `retryAfter` |

The codes name the primary because only an unrestricted administrator reaches them, and that administrator can read the same value with [`hcp/management-client/get`](../../get/0.1/spec.md). `hcp:invalidToken` does not arise: the request carries no token.

## Repeated requests

A re-delivered document with the same `id` and content is absorbed by [SPEC §7.2 item 11](/SPEC.md#72-consumer-requirements) and answered with the original response. A new document that would leave the list as it is changes nothing and answers with `changed: false`: a same-value `set`, an `add` of a listed key, or a `primary` of the primary. A new `remove` of a key already removed is refused with `notListed`, unless it marks the key compromised; one of a key whose removal is pending is refused with `removalPending`. A new `cancelRemoval` after the first is refused with `noPendingRemoval`.

## Pending HCP confirmation

HCP 2.0-draft-3 leaves the following points open. This specification takes the reading stated for each, and will follow the HCP editors' answer when they give one. The question numbers are those of [the list of questions put to the editors](../../../_shared/0.1/QUESTIONS.md).

- **Question 1 — conformance claims.** A provider **MUST NOT** claim this task in its HCP `conformsTo`.
- **Question 74 — which Management Client is asked.** HCP lets a person enroll Management Clients but does not say which the provider asks for a grant. The provider asks the primary of one list, chosen by its configuration, by this task, or as the only candidate, and refuses a grant request when it cannot choose.
- **Question 82 — one person, several Management Client keys.** The person's devices are one Management Client list; any key on it acts for the person, a key joins only by a listed key's act, and a write keeps its standing after its key leaves unless the key is marked compromised.
- **Question 83 — a delayed removal.** Removing another of the person's keys, or marking a former key compromised, waits out a delay any listed key can cancel; a key removing itself does so at once.

## What HCP requires that a document cannot express

- That the Management Client acts for the Authorizing Principal who enrolled it (HCP 3.2.3).
- That the person's approval reaches the provider through an authenticated channel of the provider's choosing (HCP 6.1.6).
- That every key on the list belongs to the same person: the provider's access policy, not this task, admits each device.

## Security & Privacy

### Data carried

The request carries a DID the provider already knows; the response names the keys in effect, when each was added and by whom. Neither carries context or a token. A producer **MUST NOT** put a token in `ext`.

### Who may move consent

The task decides where the person's consent is asked, so it is open only to unrestricted administrators, and every change to a list in effect needs a listed key's own act. A provider **SHOULD** tell every key on the list, and every key that left it, of each change, by whatever channel it has to them, so that a device the person still holds learns at once that another device added or removed a key.

### A lost or stolen device

Any key on the list can ask to remove any other, so a person who loses a phone removes it from another device, and marks it compromised where it may have been used. The same power is a stolen device's, so a removal of another key waits out the removal delay, during which every listed key is told and any of them can cancel it ([Removal delay](#removal-delay)). A provider **SHOULD** choose a delay long enough for the person to notice on another device: 24 hours unless configured otherwise. The delay is no help where the person does not see the notice; the person's recourse there, and where two devices contest each other, is the provider's access policy, outside this task: a key whose administration is withdrawn stops being a candidate and leaves the list ([Choosing the Management Client](#choosing-the-management-client)), and a remaining key can then mark it compromised. A provider **SHOULD** let the person withdraw a device's administration through a channel that does not depend on that device.

### Correlation

The DIDs are the provider's administrators, which the administrator already knows. `threadId` **SHOULD** be fresh per request.

### Retention

The provider keeps the list, the key history, and the signed request behind each change. It **SHOULD** keep a record of each change, with the request, as the person's record of who could approve grants for them, and when.

### Consent/purpose

The task names where consent is asked; it is not itself consent to any grant. The data in the document is used only to choose the Management Client keys and decide a write's provenance ([SPEC §7.3 item 13](/SPEC.md#73-specification-requirements)).
