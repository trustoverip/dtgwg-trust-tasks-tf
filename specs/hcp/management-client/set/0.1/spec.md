---
slug: hcp/management-client/set
version: "0.1"
title: "HCP — Set Management Client"
summary: An administrator of an HCP Provider names the Management Client to which the provider puts grant requests for the person it serves; first set and same-value set succeed, and replacing a different value needs the current Management Client's explicit act.
status: draft
targetFrameworkVersion: "0.6.0"
category: access-control
keywords: [hcp, human-context-protocol, management-client, consent, grant, administration]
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
    The provider records the Management Client, and puts later grant requests to it. A first set, a set of the
    current value, and a refusal change nothing else; a replacement changes where the next request goes.
exposure:
  discloses: metadata
  actsAsSubject: false
  ingests: metadata
  rationale: >-
    The request carries a DID the provider already knows as one of its administrators. The response names the
    Management Client in effect and where that value comes from; a refusal names the current one, which only an
    unrestricted administrator receives.
retention:
  class: durable
  rationale: >-
    The Management Client in effect is kept until it is replaced, since every later grant request is put to it. The
    provider keeps the signed request that set it, as the record of who named it.
errorCodes:
  - code: hcp/management-client/set:alreadySet
    meaning: >-
      A different Management Client is already in effect, and the request does not replace it: it carries no
      `replace`, or its `issuer` is not the current Management Client. Nothing changes. `details.current` is the DID
      of the Management Client in effect, so the administrator can ask that Management Client to replace itself.
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      required: [current]
      properties:
        current:
          type: string
          minLength: 8
          maxLength: 2048
          pattern: "^did:[a-z0-9]+:\\S+$"
  - code: hcp/management-client/set:fixedByProvider
    meaning: >-
      The provider's own configuration names the Management Client, and that configuration wins over any value set
      through this task. Nothing is recorded. `details.current` is the DID the configuration names. The value can be
      changed only where the provider is configured, outside the protocol.
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      required: [current]
      properties:
        current:
          type: string
          minLength: 8
          maxLength: 2048
          pattern: "^did:[a-z0-9]+:\\S+$"
  - code: hcp/management-client/set:notEligible
    meaning: >-
      `did` is not one of the provider's administrators unrestricted in scope, so the provider cannot put grant
      requests to it. Nothing changes.
    retryable: false
related:
  - hcp/management-client/get
  - hcp/grants/request
  - hcp/grants/elect
---

## Abstract

The **HCP — Set Management Client** Trust Task lets an administrator of an *HCP Provider* name the *Management Client* to which the provider puts the grant requests it receives for the person it serves, and from which it accepts the person's approval and their election of persistence ([`hcp/grants/request`](../../../grants/request/0.3/spec.md), [`hcp/grants/elect`](../../../grants/elect/0.1/spec.md)).

HCP lets a person enroll a Management Client (HCP 3.2.3) but does not say which of several the provider asks when a Context Client requests a grant. A provider that has more than one candidate, or none, cannot put the request to anyone, and [`hcp/grants/request` 0.3](../../../grants/request/0.3/spec.md) refuses it with `hcp/grants/request:managementClientNotConfigured`. This task is how the choice is made. HCP Core defines no such operation, so this task declares no `carries`. It is a member of the HCP family ([SPEC §9.4](/SPEC.md#94-carried-protocols)). [`hcp/management-client/get`](../../get/0.1/spec.md) reads the choice back.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

HCP 2.0-draft-3 is itself a draft, and its editors have not published or endorsed this task ([SPEC §6.5](/SPEC.md#65-private-and-unpublished-trust-task-specifications)). This family is a proposal to them. HCP's text is © its authors under CC BY 4.0; this specification was written from that text, with attribution, and where it differs from the HCP text, the HCP text governs.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here. A provider advertises the task through [`trust-task-discovery`](../../../../trust-task-discovery/0.4/spec.md), and **MUST NOT** claim it in its HCP `conformsTo`, *pending HCP confirmation* ([question 1](#pending-hcp-confirmation)).

## Authorization

The authority is **administration of the provider**. The provider authenticates the request's `issuer` VID by the request's REQUIRED `proof`, and **MUST** refuse it with `permissionDenied` unless that VID is one of its administrators **unrestricted in scope**: an administrator its own access policy does not confine to part of what it serves. An administrator confined to some contexts, a Context Client, and a Management Client that is not an administrator are all refused, with the same fixed `message` ([SPEC §8.2.1](/SPEC.md#821-what-a-message-may-not-say)).

A provider that serves one person reads its unrestricted administrators as acting for that person. A provider that hosts many people **MUST NOT** serve this task for a person through any administrator but one that acts for that person, and **MUST NOT** let one person's administrator set another's Management Client. This version names no person in the request, so it is for a provider that serves one, *pending HCP confirmation* ([question 74](#pending-hcp-confirmation)).

## Definitions

- **Management Client**, **Context Client**, **HCP Provider** and **Authorizing Principal** have their HCP 2.0-draft-3 meanings.
- **Administrator**: a VID that the provider's own access policy lets administer it. The policy is the provider's and is not defined here. An administrator is **unrestricted in scope** where that policy confines it to no part of what the provider serves.
- **Management Client in effect**: the Management Client to which the provider puts grant requests, chosen as [Choosing the Management Client](#choosing-the-management-client) says. Its **source** is where the choice comes from: `config`, `store`, `soleAdmin` or `none`.
- **Candidate**: an administrator unrestricted in scope. Only a candidate can be the Management Client in effect.

### Parties

| Role | Trust Task member |
|---|---|
| Administrator, unrestricted in scope | `issuer` of the request, `recipient` of the response |
| HCP Provider | `recipient` of the request, `issuer` of the response |

## Request

The payload is the top-level schema in [`payload.schema.json`](payload.schema.json):

- `did` (REQUIRED): the DID of the Management Client to put in effect. It **MUST** be a candidate.
- `replace` (OPTIONAL): `true` asks to replace a different Management Client in effect. Only the current Management Client can replace itself (see [Setting and replacing](#setting-and-replacing)). Absent means `false`.

### An administrator names a Management Client

```json
{
  "id": "urn:uuid:6b2f8d14-3a7c-4e9b-b1d5-8c0e4f7a2d63",
  "type": "https://trusttasks.org/spec/hcp/management-client/set/0.1#request",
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

## Response

The payload is the sub-schema reachable via `$anchor: "response"` in [`payload.schema.json`](payload.schema.json): `managementClient`, the DID of the Management Client in effect after the request, and `source`, where that value comes from, which after a successful set is `store`. Where the request replaced a different Management Client, `previous` names it. Failures use `trust-task-error` (see [Errors](#errors)).

### Set

```json
{
  "id": "urn:uuid:4e9c2a71-5d3b-4f8e-a6c1-7b0d2e9f3a58",
  "type": "https://trusttasks.org/spec/hcp/management-client/set/0.1#response",
  "issuer": "did:web:context.provider.example",
  "recipient": "did:web:wallet.person.example",
  "issuedAt": "2026-12-04T09:00:01Z",
  "threadId": "urn:uuid:1d7a4c2e-8b3f-4e6a-9c5d-2f0b8e1a7c94",
  "payload": {
    "managementClient": "did:web:wallet.person.example",
    "source": "store"
  }
}
```

## Choosing the Management Client

The provider chooses the Management Client in effect, each time it needs one, in this order:

1. **`config`.** Where the provider's own configuration names a Management Client, that one, whatever this task has set. The configuration is the provider's and is not defined here.
2. **`store`.** Otherwise, the one last set through this task, while it is still a candidate.
3. **`soleAdmin`.** Otherwise, where the provider has exactly one candidate, that one.
4. **`none`.** Otherwise there is none, because the provider has no candidate, or more than one and none set.

A stored value that is no longer a candidate, because its administration was removed or confined, is not used: the provider falls through to rule 3 and **SHOULD** drop the stored value. A provider **MUST NOT** choose among several candidates by any other means, such as the oldest or the last seen, since that would put the person's consent to a device the person did not pick.

## Setting and replacing

1. **First set.** Where no Management Client is in effect from `store`, the provider records `did` and answers with it. This includes a provider whose Management Client in effect comes from `soleAdmin`: setting makes the choice explicit, so it survives a second administrator being added.
2. **Same value.** Where `did` is already the Management Client in effect from `store`, the provider changes nothing and answers with the current value. `replace` is ignored.
3. **Different value.** Where a different Management Client is in effect from `store`, the provider **MUST** refuse with `hcp/management-client/set:alreadySet`, with `details.current` its DID, unless `replace` is `true` **and** the request's `issuer` is the Management Client in effect. Then it records `did`, answers with it, and names the one it replaced in `previous`. A replacement **MUST NOT** be made silently: a second administrator cannot move the person's consent to itself, or to a third, without the current Management Client's own act.
4. **Configured.** Where the source is `config`, the provider **MUST** refuse with `hcp/management-client/set:fixedByProvider`, with `details.current` the configured DID, and records nothing.
5. **Not a candidate.** A `did` that is not a candidate is refused with `hcp/management-client/set:notEligible`, before rules 1 to 3.

A grant request already put to the person stays with the Management Client it was put to; the new one receives the next request. A replaced Management Client that loses its administration loses nothing else through this task.

## Errors

| Condition | Trust Task error |
|---|---|
| The payload fails the schema | `malformedRequest` |
| The `issuer` is not an administrator unrestricted in scope | `permissionDenied`, with one fixed `message` whatever the reason ([SPEC §8.2.1](/SPEC.md#821-what-a-message-may-not-say)) |
| `did` is not a candidate | `hcp/management-client/set:notEligible`, `retryable: false` |
| A different Management Client is in effect, and the request does not replace it | `hcp/management-client/set:alreadySet`, `retryable: false`, with `details.current` |
| The provider's configuration names the Management Client | `hcp/management-client/set:fixedByProvider`, `retryable: false`, with `details.current` |
| Throttling | `unavailable` with `retryAfter` |

The codes name the current Management Client because only an unrestricted administrator reaches them, and that administrator can read the same value with [`hcp/management-client/get`](../../get/0.1/spec.md). `hcp:invalidToken` does not arise: the request carries no token.

## Repeated requests

A re-delivered document with the same `id` and content is absorbed by [SPEC §7.2 item 11](/SPEC.md#72-consumer-requirements) and answered with the original response. A new document with the same `did` is a same-value set (rule 2) and changes nothing.

## Pending HCP confirmation

HCP 2.0-draft-3 leaves the following points open. This specification takes the reading stated for each, and will follow the HCP editors' answer when they give one. The question numbers are those of [the list of questions put to the editors](../../../_shared/0.1/QUESTIONS.md).

- **Question 1 — conformance claims.** A provider **MUST NOT** claim this task in its HCP `conformsTo`.
- **Question 74 — which Management Client is asked.** HCP lets a person enroll Management Clients but does not say which the provider asks for a grant. The provider asks one, chosen by its configuration, by this task, or as the only candidate, and refuses a grant request when it cannot choose.

## What HCP requires that a document cannot express

- That the Management Client acts for the Authorizing Principal who enrolled it (HCP 3.2.3).
- That the person's approval reaches the provider through an authenticated channel of the provider's choosing (HCP 6.1.6).

## Security & Privacy

### Data carried

The request carries a DID the provider already knows; the response names the Management Client in effect. Neither carries context or a token. A producer **MUST NOT** put a token in `ext`.

### Who may move consent

The task decides where the person's consent is asked, so it is open only to unrestricted administrators, and a replacement needs the current Management Client's own act (rule 3). A provider **SHOULD** tell the replaced Management Client that it was replaced, by whatever channel it has to it.

### Correlation

The DID is one of the provider's administrators, which the administrator already knows. `threadId` **SHOULD** be fresh per request.

### Retention

The provider keeps the Management Client in effect, and the signed request that set it, until it is replaced or no longer a candidate. It **SHOULD** keep a record of each set and replacement, with the request, as the person's record of who could approve grants for them, and when.

### Consent/purpose

The task names where consent is asked; it is not itself consent to any grant. The data in the document is used only to choose the Management Client ([SPEC §7.3 item 13](/SPEC.md#73-specification-requirements)).
