---
slug: hcp/management-client/removal-notice
version: "0.3"
extends: "0.2"
title: "HCP — Management Client Removal Notice"
summary: An HCP Provider tells each of the person's Management Client keys, and the target, that a removal of a key was requested, held, resumed, cancelled, applied or has lapsed, so that every device the person holds learns of it in time to cancel; each recipient acknowledges.
status: draft
targetFrameworkVersion: "0.7.0"
category: access-control
keywords: [hcp, human-context-protocol, management-client, devices, removal, notice, compromise]
parties:
  - role: HCP Provider
    requirement: REQUIRED
    member: issuer
  - role: One of the person's Management Client keys, or the target of the removal
    requirement: REQUIRED
    member: recipient
proofRequirement:
  request: REQUIRED
  response: RECOMMENDED
  rationale: >-
    The notice is what lets the person stop a stolen device from evicting their other devices, so a forged one is an
    attack on that protection: a false `cancelled` or `lapsed` would tell the person a real removal had ended, and a
    false `requested` would send them to cancel nothing. A recipient acts on a notice only when it verifies under the
    provider's key. The acknowledgement's proof is RECOMMENDED, so the provider can show the device received it.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: >-
    A notice reports a state that later notices change. Every delivery attempt is a fresh document whose `issuedAt`
    is the time of that attempt, so a recipient can refuse a copy replayed long after, and place each attempt in its
    acceptance window.
sideEffects:
  level: none
  rationale: >-
    The notice reports a change the provider has already recorded. Nothing changes at the provider because of it,
    and the removal takes effect, or ends, whether or not any notice is delivered. A device that wants to stop a
    removal sends hcp/management-client/set `cancelRemoval`, a separate request.
exposure:
  discloses: none
  actsAsSubject: false
  ingests: metadata
  rationale: >-
    The notice names the key to be removed, the key that asked, when, when it takes effect and whether it marks the
    key compromised: DIDs of the person's own devices, which the provider already knows as its administrators. The
    acknowledgement carries nothing.
retention:
  class: durable
  rationale: >-
    The provider keeps each attempt and the acknowledgement with its record of the change, as evidence that the
    person's devices were told; a device may keep the notice as the person's record that a removal was announced
    before it took effect.
uncheckedRules:
  - member: "/properties/cancelledBy"
    rule: "`cancelledBy` is present with `event` `cancelled`, and with no other event."
    source: "This specification, Request"
  - member: "/properties/lapseReason"
    rule: "`lapseReason` is present with `event` `lapsed`, and with no other event."
    source: "This specification, Request"
errorCodes: []
related:
  - hcp/management-client/set
  - hcp/management-client/get
  - hcp/grants/revoked
---

## Abstract

The **HCP — Management Client Removal Notice** Trust Task is how an *HCP Provider* tells the person's devices about a removal from their *Management Client* list ([`hcp/management-client/set`](../../set/0.1/spec.md)). A listed key may ask to remove another key, or to mark a former key compromised, and that removal waits out a delay during which any listed key, the target included, may cancel it ([`hcp/management-client/set`, Removal delay](../../set/0.1/spec.md#removal-delay)). The delay protects the person only if their devices hear of the removal, so the provider tells every listed key, and the target, of each thing that happens to it: it was **requested**, **held** while the provider's configuration names the Management Client, **resumed** with a fresh delay, **cancelled**, **applied**, or has **lapsed**. Each recipient acknowledges.

The notice reports; it decides nothing. A recipient that wants to stop the removal sends `hcp/management-client/set` with `action: cancelRemoval`.

HCP Core defines no such operation, so this task declares no `carries`. It is a member of the HCP family ([SPEC §9.4](/SPEC.md#94-carried-protocols)), and follows the family's other provider-sent notices, [`hcp/grants/revoked`](../../../grants/revoked/0.1/spec.md) and [`hcp/grants/issued`](../../../grants/issued/0.1/spec.md): signed, acknowledged with a response, and retried as a fresh document per attempt until acknowledged or a time limit passes.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

HCP 2.0-draft-3 is itself a draft, and its editors have not published or endorsed this task ([SPEC §6.5](/SPEC.md#65-private-and-unpublished-trust-task-specifications)). This family is a proposal to them. HCP's text is © its authors under CC BY 4.0; this specification was written from that text, with attribution, and where it differs from the HCP text, the HCP text governs.

## Changes from 0.2

- The schema pins [`hcp/_shared/0.4`](../../../_shared/0.4/management-client-key.schema.json) (was `0.3`), whose DID members admit up to 8,192 characters (was 4,096).
- `targetFrameworkVersion` is 0.7.0 (was 0.6.0).
- Nothing else changes. A larger maximum only loosens a bound, so every 0.2 document is a 0.3 document and this version declares `extends: "0.2"`.

## Changes from 0.1 to 0.2

- The schema pins [`hcp/_shared/0.3`](../../../_shared/0.3/management-client-key.schema.json) (was `0.2`), whose `Did` admits up to 4,096 characters (was 2,048), so a Management Client key that is an ML-DSA-65 or ML-DSA-87 `did:key` (up to 3,552 characters) fits. That is the bound the registry sets for every DID member; HCP defines no Management Client object, so no HCP bound is involved.
- Nothing else changes. A larger maximum only loosens a bound, so every 0.1 document is a 0.2 document and this version declares `extends: "0.1"`.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here. A provider advertises the task through [`trust-task-discovery`](../../../../trust-task-discovery/0.5/spec.md), and **MUST NOT** claim it in its HCP `conformsTo`, *pending HCP confirmation* ([question 1](#pending-hcp-confirmation)).

## Authorization

The authority is **the provider's position as the keeper of the person's Management Client list**: only the provider that holds the list can say what happened to a removal from it. A recipient accepts a notice only where its `proof` verifies under a key of the `issuer` VID, and that VID is the provider at which the recipient is a Management Client key, or was one. The proof establishes who sent the notice; that the sender keeps the recipient's list is the recipient's own knowledge of where it enrolled. A notice from any other VID is refused with `permissionDenied`.

The recipient needs no authority of its own to acknowledge. A notice confers none: it is not a request to act, and a recipient **MUST NOT** treat it as one. In particular it **MUST NOT** send a `cancelRemoval` because a notice arrived, without the person's own act.

## Definitions

- **Management Client**, **HCP Provider** and **Authorizing Principal** have their HCP 2.0-draft-3 meanings.
- **Management Client list**, **Management Client in effect**, **source**, **pending removal**, **removal delay**, **key history** and **compromised** have the meanings [`hcp/management-client/set`, Definitions](../../set/0.1/spec.md#definitions) gives them.
- A **removal** is one pending removal, named by its target (`did`), its requester (`requestedBy`) and `requestedAt`.
- A **removal event** is one of the six things that happen to a removal, as [Events](#events) lists them.
- A **notice** announces one removal event to its recipients. Its `noticeId` identifies it.
- A **delivery attempt** is one sending of a notice to one recipient. Each attempt is a new Trust Task document, with its own `id`, `issuedAt` and `proof`. Every attempt to one recipient carries the same `threadId`; every attempt to every recipient carries the same payload.

### Parties

| Role | Trust Task member |
|---|---|
| HCP Provider | `issuer` of the notice, `recipient` of the acknowledgement |
| A Management Client key, or the target | `recipient` of the notice, `issuer` of the acknowledgement |

## Events

| `event` | When the provider sends it | `removal.effectiveAt` |
|---|---|---|
| `requested` | A listed key's `remove` of another key, or of a former key with `compromised: true`, is recorded as pending ([Removal delay](../../set/0.1/spec.md#removal-delay), item 1). | When it will take effect unless cancelled. |
| `held` | The provider's configuration names the Management Client while the removal is pending, so it will not take effect ([Removal delay](../../set/0.1/spec.md#removal-delay), item 5). | As stored; not final. |
| `resumed` | The configuration no longer names one, and the held removal is pending again with a fresh delay (item 5). | The new instant. |
| `cancelled` | A listed key's `cancelRemoval` ended it, or a replacement of the list did. `cancelledBy` names that key. | When it would have taken effect. |
| `applied` | It took effect: the target left the list, and any compromise mark applied (item 3). | When it took effect. |
| `lapsed` | It ended with nothing changed (item 4). `lapseReason` says why: `requesterNotListed` (its requester was no longer listed at `effectiveAt`, or removed itself), `lastKey` (applying it would have left the list empty) or `targetLeft` (the target left the list first, and the removal carried no compromise mark). | When it would have taken effect. |

A removal that carries a compromise mark and whose target leaves the list first does not lapse: it stays pending as a mark on the former key ([Removal delay](../../set/0.1/spec.md#removal-delay), item 4), and no notice is sent for that.

## Request

The provider sends the notice to each recipient. The payload is the top-level schema in [`payload.schema.json`](payload.schema.json):

- `noticeId` (REQUIRED): identifies the event. The provider **MUST** mint it fresh for each event, **MUST** send the same value to every recipient of that event, and **MUST** keep it the same on every delivery attempt.
- `event` (REQUIRED): one of the six [events](#events).
- `occurredAt` (REQUIRED): when the provider recorded the event.
- `removal` (REQUIRED): the removal as the provider recorded it at `occurredAt`, in the shared [`PendingRemoval`](../../../_shared/0.3/management-client-key.schema.json) shape that [`hcp/management-client/get`](../../get/0.1/spec.md#response) reports in `pendingRemovals`: `did`, `requestedBy`, `requestedAt`, `effectiveAt`, `compromised` and, where marked, `compromisedSince`.
- `cancelledBy`: with `cancelled`, and only then, **REQUIRED**: the key that ended the removal.
- `lapseReason`: with `lapsed`, and only then, **REQUIRED**: why it ended.

A notice carrying `cancelledBy` or `lapseReason` with another event is malformed, and refused with `malformedRequest`. The schema does not check it (see the front matter's `uncheckedRules`).

The notice does not carry the list. A listed key that wants the list as it now stands reads it with [`hcp/management-client/get`](../../get/0.1/spec.md); a former key is not told it.

### The second phone asks to remove the first

The provider tells the first phone, the target, at once. The second phone, the requester, and any other listed key get the same payload in their own documents.

```json
{
  "id": "urn:uuid:9c3e7a15-2b8d-4f61-a0e4-7d5c1b9f3a28",
  "type": "https://trusttasks.org/spec/hcp/management-client/removal-notice/0.3#request",
  "issuer": "did:web:context.provider.example",
  "recipient": "did:web:wallet.person.example",
  "issuedAt": "2026-12-05T10:00:01Z",
  "threadId": "urn:uuid:2e8b4d71-6c3a-4f95-b1d7-8a0c5e2f9b46",
  "payload": {
    "noticeId": "urn:uuid:4a7c2e19-8b3d-4f6a-9c1e-5d2b8a0f3e71",
    "event": "requested",
    "occurredAt": "2026-12-05T10:00:00Z",
    "removal": {
      "did": "did:web:wallet.person.example",
      "requestedBy": "did:key:z6MkpTHR8VNsBxYAAWHut2Geadd9jSwuBV8xRoAnwWsdvktH",
      "requestedAt": "2026-12-05T10:00:00Z",
      "effectiveAt": "2026-12-06T10:00:00Z",
      "compromised": false
    }
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-12-05T10:00:01Z",
    "verificationMethod": "did:web:context.provider.example#key-1",
    "proofPurpose": "authentication",
    "proofValue": "z3Hq7nLr2YtWc6HbV1eKs9pXa3uMgRz7oNdJi5xQ2yTvE8hC4bSw6kP1jLmG3qZ9nU2vYe7XsRa5KuNhDf8BiWo5k"
  }
}
```

### The first phone cancels it

```json
{
  "id": "urn:uuid:5d1f8b3a-7e2c-4a69-9b0d-3c6e1a8f4d57",
  "type": "https://trusttasks.org/spec/hcp/management-client/removal-notice/0.3#request",
  "issuer": "did:web:context.provider.example",
  "recipient": "did:key:z6MkpTHR8VNsBxYAAWHut2Geadd9jSwuBV8xRoAnwWsdvktH",
  "issuedAt": "2026-12-05T10:05:01Z",
  "threadId": "urn:uuid:8f2a6c4e-1d9b-4e37-a5c0-6b3d9e1f7a82",
  "payload": {
    "noticeId": "urn:uuid:b6e1d3f8-4c2a-4b97-8e5d-1a7f9c3b2e60",
    "event": "cancelled",
    "occurredAt": "2026-12-05T10:05:00Z",
    "removal": {
      "did": "did:web:wallet.person.example",
      "requestedBy": "did:key:z6MkpTHR8VNsBxYAAWHut2Geadd9jSwuBV8xRoAnwWsdvktH",
      "requestedAt": "2026-12-05T10:00:00Z",
      "effectiveAt": "2026-12-06T10:00:00Z",
      "compromised": false
    },
    "cancelledBy": "did:web:wallet.person.example"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-12-05T10:05:01Z",
    "verificationMethod": "did:web:context.provider.example#key-1",
    "proofPurpose": "authentication",
    "proofValue": "z5tW3nQ8kR1vY6pB4cX9mL2sD7hF5jG3aZ8uE1oP6iT4yK2wV9nM7bQ5xS3fC8rH1eA6gJ4dU2zO7lT9kN5wC8"
  }
}
```

### A removal lapses because its requester left

```json
{
  "id": "urn:uuid:0a4c8e2f-6b1d-4d73-9f5a-2e8c4b6d0f19",
  "type": "https://trusttasks.org/spec/hcp/management-client/removal-notice/0.3#request",
  "issuer": "did:web:context.provider.example",
  "recipient": "did:web:wallet.person.example",
  "issuedAt": "2026-12-06T10:00:31Z",
  "threadId": "urn:uuid:6c0e2a4b-8d1f-4b59-a3e7-0f2b4d6a8c13",
  "payload": {
    "noticeId": "urn:uuid:e3a5c7b9-1d0f-4e28-9a6c-4b2d8f0e1a35",
    "event": "lapsed",
    "occurredAt": "2026-12-06T10:00:30Z",
    "removal": {
      "did": "did:web:wallet.person.example",
      "requestedBy": "did:key:z6MkpTHR8VNsBxYAAWHut2Geadd9jSwuBV8xRoAnwWsdvktH",
      "requestedAt": "2026-12-05T10:00:00Z",
      "effectiveAt": "2026-12-06T10:00:00Z",
      "compromised": true,
      "compromisedSince": "2026-12-04T18:00:00Z"
    },
    "lapseReason": "requesterNotListed"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-12-06T10:00:31Z",
    "verificationMethod": "did:web:context.provider.example#key-1",
    "proofPurpose": "authentication",
    "proofValue": "z4kR8sN2pW6tY1vB9cX3mL7qD5hF2jG8aZ4uE6oP1iT3yK9wV7nM5bQ2xS8fC4rH6eA1gJ3dU9zO5lT7kN2wD7"
  }
}
```

## Response

The recipient acknowledges the notice. The payload is the sub-schema reachable via `$anchor: "response"` in [`payload.schema.json`](payload.schema.json): the empty object. It is declared because the provider relies on it: the first acknowledgement from a recipient ends delivery to that recipient ([SPEC §4.4.2](/SPEC.md#442-acknowledging-a-fire-and-forget-task)). A refusal is a `trust-task-error` (see [Errors](#errors)).

### The first phone acknowledges

```json
{
  "id": "urn:uuid:7b3d9f1a-5c8e-4a26-b0d4-9e1f3a7c5b84",
  "type": "https://trusttasks.org/spec/hcp/management-client/removal-notice/0.3#response",
  "issuer": "did:web:wallet.person.example",
  "recipient": "did:web:context.provider.example",
  "issuedAt": "2026-12-05T10:00:02Z",
  "threadId": "urn:uuid:2e8b4d71-6c3a-4f95-b1d7-8a0c5e2f9b46",
  "payload": {}
}
```

## Delivery

1. **Whom.** For each event, the provider **SHOULD** send one notice to every key on the Management Client list in effect, to every key on the stored list where they differ (the source is `config`), and to the target, whether it is still listed or not. Each recipient gets its own documents, with `recipient` that key. The provider **MUST NOT** send the notice to anyone else: not to an administrator that is not, and never was, a Management Client key, and not to a Context Client.
2. **When.** At once, once the event is recorded. The provider **MUST NOT** send a notice for an event it has not recorded, and **MUST NOT** delay recording the event, or the change to the list it belongs to, to send a notice.
3. **Best effort.** The notice is a **SHOULD**. A failure to sign, queue or deliver it **MUST NOT** block, delay, roll back or otherwise change the change it reports: a removal takes effect at its `effectiveAt`, and ends when it is cancelled or lapses, whether or not any notice is delivered. The provider **SHOULD** record each failure where it records the change.
4. **Transport.** Over the transports the recipient's DID document advertises, TSP before DIDComm, as for anything else the provider puts to a Management Client key.
5. **Retries.** Until a recipient acknowledges, or refuses for good, the provider **MAY** make further delivery attempts to it, with backoff. Every attempt **MUST** be a new Trust Task document, with a fresh `id`, a fresh `issuedAt`, the time of that attempt, and a fresh `proof` over it, and **MUST** carry that recipient's `threadId` and the notice's payload unchanged. A provider **MUST NOT** reuse an attempt's `id` for a document that differs from it, and **MUST NOT** make an attempt more than 24 hours after the first attempt to that recipient.
6. **Deduplication.** A recipient deduplicates on `noticeId`: one that receives an attempt whose `noticeId` it has already processed from that provider **MUST** answer it with the empty acknowledgement and **MUST NOT** act on it a second time, such as by alerting the person again. It keeps its record of a processed `noticeId` for at least 25 hours. A bit-for-bit identical copy of one attempt, as a transport may redeliver, is absorbed by its `id` ([SPEC §7.2 item 11](/SPEC.md#72-consumer-requirements)).
7. **Order.** Notices about one removal may arrive out of order. A recipient orders them by `occurredAt`, and treats a notice older than the latest it has processed for the same removal as stale: it acknowledges it and does not show it as the current state. For the current state, it reads [`hcp/management-client/get`](../../get/0.1/spec.md).
8. **Freshness.** The recipient's acceptance window for a Trust Task document applies to each attempt's `issuedAt`. Because every attempt carries a fresh `issuedAt`, a device that was offline for the early attempts can still accept a later one.
9. **On receipt.** The recipient **SHOULD** show the person what happened, which key asked, and, for `requested` and `resumed`, when it takes effect and how to cancel it from any of their devices. It **MUST NOT** cancel a removal, or make any other change, without the person's own act ([Authorization](#authorization)).

Over TSP without a return path, the acknowledgement is delivered best-effort ([TSP binding 0.3 §6](../../../../../bindings/tsp/0.3/spec.md)), so the provider may see no acknowledgement for a notice the recipient accepted. It then retries, within the 24 hours of rule 5.

## Errors

| Condition | Trust Task error |
|---|---|
| The payload fails the schema, or `cancelledBy` or `lapseReason` comes with another event | `malformedRequest` |
| The proof does not verify | `proofInvalid` |
| The `recipient` is not this key | `wrongRecipient` |
| The `issuer` is not the provider at which the recipient is, or was, a Management Client key | `permissionDenied` |
| The recipient cannot process the notice now | `unavailable` |

Every one but `unavailable` is `retryable: false`: it ends delivery to that recipient. After `unavailable` the provider may retry, as rule 5 allows. A later attempt of a notice the recipient already processed is not an error: it answers it with the empty acknowledgement.

## Repeated requests

A re-delivered document with the same `id` and content is absorbed by [SPEC §7.2 item 11](/SPEC.md#72-consumer-requirements) and answered with the original acknowledgement. A later attempt, a new document carrying a `noticeId` already processed, is answered with the empty acknowledgement and not acted on again ([Delivery](#delivery), rule 6).

## Pending HCP confirmation

HCP 2.0-draft-3 leaves the following points open. This specification takes the reading stated for each, and will follow the HCP editors' answer when they give one. The question numbers are those of [the list of questions put to the editors](../../../_shared/0.1/QUESTIONS.md).

- **Question 1 — conformance claims.** A provider **MUST NOT** claim this task in its HCP `conformsTo`.
- **Question 83 — a delayed removal.** The delay this notice announces is the family's, not HCP's.
- **Question 84 — telling the person's devices of a removal.** HCP names no channel by which a provider tells a Management Client of a change to the person's other Management Clients. This task is that channel: a signed notice to every listed key and the target, acknowledged, best effort.

## What HCP requires that a document cannot express

- That the person sees the notice: a device's display of it, and the person noticing, are outside any document.

## Security & Privacy

### Data carried

The notice carries the DIDs of the target and the requester, and of the canceller for `cancelled`; the times of the removal; whether it marks the target compromised and from when; and why it lapsed. Every DID is one of the person's own Management Client keys, current or former, which the provider already knows as its administrators. The notice does not carry the list, the signed `hcp/management-client/set` request, or any context or token. A provider **MUST NOT** put a token, a reason the person gave, or anything about the person beyond these members in `ext`. The acknowledgement carries nothing.

A target marked compromised learns that it is being marked, and from when. That is deliberate: the target may be the person's own device, wrongly accused by a stolen one, and it is told so that it can cancel ([`hcp/management-client/set`, A lost or stolen device](../../set/0.1/spec.md#a-lost-or-stolen-device)).

### Correlation

`noticeId` is the same in every recipient's copy of one event, so the recipients, which are the same person's devices, can tell they were told of the same thing; it **MUST** be random and fresh per event, never derived from the removal or the keys. `threadId` **SHOULD** be fresh per notice and recipient. The removal's `did`, `requestedBy` and `requestedAt` join the notices about one removal, by design. A former key that is the target learns the requester's DID, which it would also learn from the key history had it stayed listed.

### Retention

The provider keeps a record of each attempt and of each acknowledgement with its record of the change, and **SHOULD** keep it as long as it keeps that record: it is the evidence that the person's devices were told before a removal took effect. A recipient keeps each processed `noticeId` for at least 25 hours ([Delivery](#delivery), rule 6), and **MAY** keep the notice as the person's record.

### Consent/purpose

The notice exists so that the person can see, on every device they hold, that a device is being removed, and stop it if they did not mean it. Its data is used only to show the person what happened to the removal. Nothing in this task asks the person anything or acts for them ([SPEC §7.3 item 13](/SPEC.md#73-specification-requirements)).
