---
slug: hcp/management-client/get
version: "0.3"
extends: "0.2"
title: "HCP — Get Management Client"
summary: An administrator of an HCP Provider reads the person's Management Client keys, the primary, who added each, which keys left or are pending removal, where the choice comes from, and whether a grant request could reach the primary now.
status: draft
targetFrameworkVersion: "0.7.0"
category: access-control
keywords: [hcp, human-context-protocol, management-client, consent, grant, administration, readiness]
parties:
  - role: Administrator of the HCP Provider
    requirement: REQUIRED
    member: issuer
  - role: HCP Provider
    requirement: REQUIRED
    member: recipient
proofRequirement:
  request: REQUIRED
  response: RECOMMENDED
  rationale: >-
    The response says which device answers for the person and when it was last reachable, which only an
    administrator may read, so the request is signed and the provider authenticates the administrator by the proof.
    The response proof is RECOMMENDED so the administrator can show what the provider reported.
issuedAtRequirement:
  requirement: RECOMMENDED
  rationale: >-
    A read that changes nothing; a re-delivered request is answered with the state at the time it is answered.
sideEffects:
  level: none
  rationale: >-
    A read of the provider's own choice and its last sightings of the Management Client. Nothing changes.
exposure:
  discloses: metadata
  actsAsSubject: false
  ingests: none
  rationale: >-
    The response names DIDs the administrator already knows as administrators, who added each, when keys left the
    list, where the choice was set from, and when the primary was last seen on each transport.
retention:
  class: transient
  rationale: >-
    The answer is computed on request; the provider keeps nothing of the request beyond its duplicate-execution
    record.
related:
  - hcp/management-client/set
  - hcp/grants/request
---

## Abstract

The **HCP — Get Management Client** Trust Task lets an administrator of an *HCP Provider* read the person's *Management Client* keys, which of them is the primary the provider puts grant requests to, and which keys left the list ([`hcp/management-client/set`](../../set/0.1/spec.md), [Choosing the Management Client](../../set/0.1/spec.md#choosing-the-management-client)), where that choice comes from, and whether a grant request could reach it now. An administrator's app uses it to show the person why a site's grant request was refused with `hcp/grants/request:managementClientNotConfigured`, and what to do about it.

HCP Core defines no such operation, so this task declares no `carries`. It is a member of the HCP family ([SPEC §9.4](/SPEC.md#94-carried-protocols)).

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

The authority is **administration of the provider**, in any scope. The provider authenticates the request's `issuer` VID by the request's REQUIRED `proof`, and **MUST** refuse it with `permissionDenied`, with one fixed `message` ([SPEC §8.2.1](/SPEC.md#821-what-a-message-may-not-say)), unless that VID is one of its administrators ([Definitions](../../set/0.1/spec.md#definitions)). Unlike [`hcp/management-client/set`](../../set/0.1/spec.md), an administrator confined to part of what the provider serves may read it: it learns only which administrator answers for the person, and why a grant request it is helping with was refused. A provider that hosts many people answers each administrator about the person it acts for, as `hcp/management-client/set` says, *pending HCP confirmation* ([question 74](#pending-hcp-confirmation)).

## Definitions

**Administrator**, **unrestricted in scope**, **candidate**, **Management Client list**, **primary**, **Management Client in effect**, **source** and **key history** are as [`hcp/management-client/set`](../../set/0.1/spec.md#definitions) defines them.

### Parties

| Role | Trust Task member |
|---|---|
| Administrator | `issuer` of the request, `recipient` of the response |
| HCP Provider | `recipient` of the request, `issuer` of the response |

## Request

The payload is the top-level schema in [`payload.schema.json`](payload.schema.json): an empty object, or one carrying only the framework's `ext`. The request names nothing; the provider answers about itself.

```json
{
  "id": "urn:uuid:8f3a1c6d-2b7e-4d9a-a5c4-1e0f9b2d7a36",
  "type": "https://trusttasks.org/spec/hcp/management-client/get/0.3#request",
  "issuer": "did:web:wallet.person.example",
  "recipient": "did:web:context.provider.example",
  "issuedAt": "2026-12-04T09:05:00Z",
  "threadId": "urn:uuid:5c2e7a1d-9b4f-4e3a-8d6c-0f1b7e2a9c45",
  "payload": {},
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-12-04T09:05:00Z",
    "verificationMethod": "did:web:wallet.person.example#key-1",
    "proofPurpose": "authentication",
    "proofValue": "z3Hr8nLr2YtWc6HbV1eKs9pXa3uMgRz7oNdJi5xQ2yTvE8hC4bSw6kP1jLmG3qZ9nU2vYe7XsRa5KuNhDf8BiWo3m"
  }
}
```

## Response

The payload is the sub-schema reachable via `$anchor: "response"` in [`payload.schema.json`](payload.schema.json):

- `managementClient` (REQUIRED): the DID of the primary of the Management Client in effect, to which grant requests are put, or `null` where there is none.
- `keys` (REQUIRED): the Management Client keys in effect, in order, each with `addedAt` and `addedBy`, the key or administrator that added it ([`ManagementClientKey`](../../../_shared/0.3/management-client-key.schema.json)). Any of them acts for the person. Where the source is `config` or `soleAdmin`, the one key, with `addedAt` and `addedBy` `null`; where it is `none`, empty.
- `maxKeys` (REQUIRED): the most keys the provider accepts on the list, at most 8.
- `removalDelaySeconds` (REQUIRED): how long a removal of another key, or a compromise mark on a former key, waits before it takes effect ([Removal delay](../../set/0.1/spec.md#removal-delay)): at least 3600, at most 604800, and 86400 unless the provider is configured otherwise.
- `maxPendingRemovals` (REQUIRED): the most removals the provider holds pending at once, at most 8.
- `pendingRemovals` (REQUIRED): the removals pending now, soonest first, each with its target `did`, `requestedBy`, `requestedAt`, `effectiveAt`, `compromised` and, where marked, `compromisedSince` ([`PendingRemoval`](../../../_shared/0.3/management-client-key.schema.json)). A target stays listed and acts fully for the person until its removal takes effect, and any listed key may cancel it with `hcp/management-client/set` (`cancelRemoval`). Empty where none is pending. Where the source is `config`, the removals stored before the configuration named the Management Client, which the provider holds and does not apply ([Removal delay](../../set/0.1/spec.md#removal-delay)): the `effectiveAt` of a held removal is not yet final, since it is reset to a full removal delay from when the configuration stops naming one. An app **SHOULD** show the person every pending removal prominently, with a way to cancel it.
- `formerKeys` (REQUIRED): the closed records of the key history, most recent `until` first, at most the 64 most recent: each key that left the list, when it was on it (`from`, `until`), who removed it (`removedBy`, `null` where the provider dropped it or a replacement took it off), and whether it is marked `compromised`, from `compromisedSince`. A write a key made while listed is the person's unless it is marked compromised from before the write ([Provenance](../../set/0.1/spec.md#provenance)). The key history still decides provenance where the source is `config`, and is reported here then too. Empty where no key has left.
- `source` (REQUIRED): where the value comes from, as [Choosing the Management Client](../../set/0.1/spec.md#choosing-the-management-client) orders them. `config`: the provider's own configuration names it, and wins over any value set through `hcp/management-client/set`. `store`: it was set through that task. `soleAdmin`: none is set, and it is the provider's only candidate. `none`: there is none.
- `hcpServed` (REQUIRED): whether the provider serves [`hcp/grants/request`](../../../grants/request/0.3/spec.md) at all. `false` means a Context Client's grant request is refused whatever the Management Client.
- `reachable` (REQUIRED): when the provider last received a document from the primary, by transport binding: one member per binding it has seen it on, most recent first, each with `transport` and `lastSeenAt`. Empty where there is no Management Client, or the provider has not seen it. The provider counts a document only where it authenticated the sender, by the binding's own sender authentication or by a verified `proof`.
- `readiness` (REQUIRED): whether a grant request could be put to the person now, with `ready` and a `reason`:

| `reason` | `ready` | Meaning |
|---|---|---|
| `ready` | `true` | The provider serves grant requests, a Management Client is in effect, and the provider has seen its primary on some transport. |
| `notServed` | `false` | `hcpServed` is `false`. |
| `noCandidate` | `false` | The provider has no administrator unrestricted in scope. |
| `ambiguous` | `false` | More than one candidate, and none set: set one with `hcp/management-client/set`. |
| `notSeen` | `true` | A Management Client is in effect, but the provider has never seen its primary, or not since its last restart: a request put to it may not arrive until it next connects. |

`ready` is `true` for `notSeen` because the provider still puts the request to it; a reason other than `ready` and `notSeen` is exactly a case in which `hcp/grants/request` 0.3 refuses with `hcp/grants/request:managementClientNotConfigured` or does not serve the request.

### Two phones, one retired earlier

```json
{
  "id": "urn:uuid:2d9a6c4e-1f7b-4a3e-b8d5-6c0e2f9a1b73",
  "type": "https://trusttasks.org/spec/hcp/management-client/get/0.3#response",
  "issuer": "did:web:context.provider.example",
  "recipient": "did:web:wallet.person.example",
  "issuedAt": "2026-12-04T09:05:01Z",
  "threadId": "urn:uuid:5c2e7a1d-9b4f-4e3a-8d6c-0f1b7e2a9c45",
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
    "maxKeys": 8,
    "removalDelaySeconds": 86400,
    "maxPendingRemovals": 4,
    "pendingRemovals": [],
    "formerKeys": [
      {
        "did": "did:key:z6MkrJVnaZkeFzdQyMZu1cgjg7k1pZZ6pvBQ7XJPt4swbTQ2",
        "from": "2026-11-02T14:10:00Z",
        "until": "2026-12-04T08:55:00Z",
        "removedBy": "did:web:wallet.person.example",
        "compromised": false
      }
    ],
    "source": "store",
    "hcpServed": true,
    "reachable": [
      { "transport": "tsp", "lastSeenAt": "2026-12-04T09:05:00Z" },
      { "transport": "didcomm", "lastSeenAt": "2026-12-03T18:22:41Z" }
    ],
    "readiness": { "ready": true, "reason": "ready" }
  }
}
```

## Errors

| Condition | Trust Task error |
|---|---|
| The payload fails the schema | `malformedRequest` |
| The `issuer` is not an administrator | `permissionDenied`, with one fixed `message` |
| Throttling | `unavailable` with `retryAfter` |

`hcp:invalidToken` does not arise: the request carries no token.

## Repeated requests

The task changes nothing. A re-delivered document is absorbed by [SPEC §7.2 item 11](/SPEC.md#72-consumer-requirements) and answered with the original response; a new document gets the state as it then stands.

## Pending HCP confirmation

HCP 2.0-draft-3 leaves the following points open. This specification takes the reading stated for each, and will follow the HCP editors' answer when they give one. The question numbers are those of [the list of questions put to the editors](../../../_shared/0.1/QUESTIONS.md).

- **Question 1 — conformance claims.** A provider **MUST NOT** claim this task in its HCP `conformsTo`.
- **Question 74 — which Management Client is asked.** The provider asks the primary of one Management Client list, chosen by its configuration, by `hcp/management-client/set`, or as the only candidate; this task reads that choice back.
- **Question 82 — one person, several Management Client keys.** The list and its key history are the person's devices; this task reads both.
- **Question 83 — a delayed removal.** A removal of another key waits out the provider's delay; this task reports the delay and what is pending.

## What HCP requires that a document cannot express

- That the Management Client acts for the Authorizing Principal who enrolled it (HCP 3.2.3).

## Security & Privacy

### Data carried

The response names administrators' DIDs, who added each, when keys left the list and whether they were marked compromised, and when the provider last heard from the primary on each transport. It carries no context and no token.

### Correlation

`formerKeys` tells an administrator when the person changed devices, and `pendingRemovals` which device asked to remove which. `reachable` tells an administrator when another administrator's device last spoke to the provider, at the precision of an instant. A provider **MAY** coarsen `lastSeenAt` (to the minute, say) where its administrators should not learn one another's activity that precisely; it **MUST NOT** report a sighting later than the real one. `threadId` **SHOULD** be fresh per request.

### Retention

Nothing is retained beyond the duplicate-execution record. The sightings `reachable` reports are kept by the provider for its own delivery planning, under its own policy, and are not created by this task.

### Consent/purpose

The data in the document is used only to show an administrator where the person's consent is asked ([SPEC §7.3 item 13](/SPEC.md#73-specification-requirements)).
