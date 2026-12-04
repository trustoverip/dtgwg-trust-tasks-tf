---
slug: hcp/grants/elect
version: "0.1"
title: "HCP — Elect Grant Type"
summary: A Management Client carries the person's separate election of whether a grant they have just approved is persistent, before the provider issues it; the outcome HCP 6.1.4 requires of a persistence election.
status: draft
targetFrameworkVersion: "0.6.0"
category: access-control
keywords: [hcp, human-context-protocol, grant, persistent, consent, election]
parties:
  - role: Management Client (HCP), acting for the Authorizing Principal
    requirement: REQUIRED
    member: issuer
  - role: HCP Provider, acting through its Authorization Service
    requirement: REQUIRED
    member: recipient
proofRequirement:
  request: REQUIRED
  response: RECOMMENDED
  rationale: >-
    The election decides whether a grant outlives the interaction, and HCP requires it to be the person's own act,
    recorded with its modality (HCP 6.1.4). The request is signed so the provider can show which Management Client
    carried it, and when. The response proof is RECOMMENDED so the Management Client can show what the provider issued.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: >-
    The task decides the type of a grant, so it is consequential; a re-delivered election must be placeable in the
    provider's duplicate-execution window.
sideEffects:
  level: mutating
  rationale: >-
    The election completes a held grant request: the provider issues the grant with the type elected and appends its
    `grant.issued` audit event (HCP 6.1.4, 6.1.6). A persistent grant stays in effect until revoked, which the person
    can do at any time.
exposure:
  discloses: metadata
  actsAsSubject: true
  ingests: secret
  rationale: >-
    The Management Client exercises the Authorizing Principal's authority over their own grant. The response names
    the grant issued and its expiry. The request may carry the Management Client's access token, a bearer secret.
retention:
  class: durable
  rationale: >-
    The elected type and its modality are recorded in the `grant.issued` audit event (HCP 6.1.4), the person's record
    of what they allowed.
    The access token, where carried, is not retained: a kept request holds its digest instead (see Security & Privacy).
errorCodes:
  - code: hcp/grants/elect:notAwaiting
    meaning: >-
      No grant request of this Management Client's Authorizing Principal is awaiting an election under
      `requestThreadId`: there is no such held request, it was put to another person, the person has not approved it
      or declined it, or it asked for no persistence. The provider gives one answer for every one of these causes.
      Nothing changes.
    retryable: false
  - code: hcp/grants/elect:electionClosed
    meaning: >-
      The person approved the request, but its `electBy` instant passed before the election arrived, so the provider
      issued the grant temporary, HCP's default (HCP 6.1.4). The grant stays temporary; `details.grantId` names it. A
      person who wants persistent access approves a new request.
    retryable: false
  - code: hcp/grants/elect:alreadyElected
    meaning: >-
      An election was already made for this request and the grant issued with it. The grant stays as issued;
      `details.grantId` and `details.grantType` say how. A Management Client that lost the answer to its first
      election learns the outcome from this.
    retryable: false
  - code: hcp:invalidToken
    meaning: >-
      HCP `invalid-token` (HCP 5.5): "Missing, malformed, or expired authorization evidence", here the access token
      the request presents. A token issued under a revoked grant, a relinquished one included (HCP 5.2.7), fails here
      too: HCP requires that no request presenting evidence issued under a revoked grant succeeds, but names no error
      (HCP 6.2.2), and this family reads that evidence as invalid, pending HCP confirmation (question 2). Such a
      failure is itself a notice of revocation to the client (HCP 6.2.2). Defined once for the family in
      [the hcp family conventions](/specs/hcp/_shared/0.1/CONVENTIONS.md#1-family-error-codes).
    retryable: false
related:
  - hcp/grants/request
  - hcp/grants/renew
  - hcp/grants/revoke
  - hcp/grants/list
---

## Abstract

The **HCP — Elect Grant Type** Trust Task carries the Authorizing Principal's election of a grant's type, temporary or persistent, made as a separate affirmative act after they approve a grant request and before the grant is issued (HCP 6.1.4). The election is made through the person's *Management Client* — a management app, a wallet — which sends this task to the provider holding the request.

HCP requires the outcome, not a wire format: the act is distinct from confirming the grant, never pre-selected, preceded by an explanation of what persistence means, and recorded with its modality in `grant.issued` (HCP 6.1.4). [`hcp/grants/request`](../../request/0.2/spec.md) holds a request while the person decides; this task is how the person's second act reaches the provider while it still holds it. HCP Core defines no such operation, so this task declares no `carries`. It is a member of the HCP family ([SPEC §9.4](/SPEC.md#94-carried-protocols)), beside `hcp/grants/request`.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

HCP 2.0-draft-3 is itself a draft, and its editors have not published or endorsed this task ([SPEC §6.5](/SPEC.md#65-private-and-unpublished-trust-task-specifications)). This family is a proposal to them. HCP's text is © its authors under CC BY 4.0; this specification was written from that text, with attribution, and where it differs from the HCP text, the HCP text governs.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here. A provider that serves this task **MUST** also meet every requirement HCP 2.0-draft-3 places on the election of persistence (HCP 6.1.4). A provider advertises the task through [`trust-task-discovery`](../../../../trust-task-discovery/0.4/spec.md), and **MUST NOT** claim it in its HCP `conformsTo`, *pending HCP confirmation* ([question 1](#pending-hcp-confirmation)).

## Authorization

The authority is **the Authorizing Principal's own authority over their grants**, which a Management Client exercises for them (HCP 6.1), applied to the grant request they have just approved. `accessToken` is OPTIONAL, as on the governance tasks. Where the request carries none, the provider authenticates the request's `issuer` VID, by the request's REQUIRED `proof`, as a Management Client the Authorizing Principal enrolled by authenticating for that purpose (HCP 3.2.3), acting for the Authorizing Principal who enrolled it. Where it carries one, the token rules apply unchanged, including the token binding of [`hcp/grants/revoke`](../../revoke/0.1/spec.md#the-access-token). Both are *pending HCP confirmation* ([question 56](#pending-hcp-confirmation)). Any other caller — a Context Client above all, the client whose grant it is — receives `permissionDenied`, with the same fixed `message` as every other not-authorized refusal: a client never elects its own persistence.

The Management Client **MUST** act for the Authorizing Principal to whom the held request was put. An election for a request put to another person is answered as one for a request that does not exist, `hcp/grants/elect:notAwaiting`, so a Management Client learns nothing about another person's requests.

Under the Delegated Authorization Profile, a delegate who authorized the grant elects its type within what HCP 17 allows the delegate (HCP 17.4); the election is the authorizing act's, so it is made by whoever approved the grant.

## Definitions

- **Management Client**, **Context Client**, **HCP Provider**, **Authorizing Principal**, **grant**, **temporary grant** and **persistent grant** have their HCP 2.0-draft-3 meanings.
- **Held request**: an [`hcp/grants/request`](../../request/0.2/spec.md) the provider holds while the person decides ([Holding while the person decides](../../request/0.2/spec.md#holding-while-the-person-decides)), named by its `threadId`.
- **Awaiting election**: a held request whose client asked for `grantType: persistent`, which the person has approved, and for which no grant has yet been issued, before its `electBy` instant. Only such a request can be elected.
- **`electBy`**: the instant until which the provider accepts an election for a request, fixed when it puts the request to the person ([The election](#the-election), rule 2).
- HCP defines no schema for this act. The members come from HCP 6.1.4, 6.1.5 and 8.2 (`grant.issued`).

### HCP field mapping

| HCP field | Member | Notes |
|---|---|---|
| the elected grant type (HCP 6.1.4) | `grantType` | `persistent` or `temporary`. |
| the modality of the election (HCP 6.1.4; `grant.issued` `modality`, HCP 8.2) | `modality` | OPTIONAL; absent, the modality of the approval is recorded. |
| `Authorization: Bearer` header (HCP 9.3) | `accessToken` | OPTIONAL, as on the governance tasks ([question 56](#pending-hcp-confirmation)). |
| grant `grantId`, `grantType`, `expiresAt` (HCP 6.1.5) | the `#response` payload | The grant as issued. |

**Where this payload is stricter than HCP's shapes.** Each payload is closed at its top level (`additionalProperties: false`). Every size bound is a Trust Tasks framework bound on what an `hcp/*` party writes, not an HCP requirement, as the schema descriptions say.

### Parties

| HCP role | Trust Task member |
|---|---|
| Management Client, acting for the Authorizing Principal | `issuer` of the request, `recipient` of the response |
| HCP Provider (its Authorization Service) | `recipient` of the request, `issuer` of the response |

## Request

The payload is the top-level schema in [`payload.schema.json`](payload.schema.json):

- `requestThreadId` (REQUIRED): the `threadId` of the held request. It is the `parentThreadId` of the consent exchange through which the provider put the request to the person, where it used one ([Holding while the person decides](../../request/0.2/spec.md#holding-while-the-person-decides)), and the `requestThreadId` the `grant.issued` event will name, so the Management Client has it from the request it showed the person.
- `grantType` (REQUIRED): `persistent` where the person elected persistence; `temporary` where they declined it.
- `modality` (OPTIONAL): the modality through which the person made the election, such as `graphical`, `voice`, `messaging` or `llm-mediated` (HCP G4).
- `accessToken` (OPTIONAL): see [Authorization](#authorization).

### The person makes the grant persistent

```json
{
  "id": "urn:uuid:5e1d8a42-7c3b-4f9e-a2d6-0b8c4f1e7a93",
  "type": "https://trusttasks.org/spec/hcp/grants/elect/0.1#request",
  "issuer": "did:web:wallet.person.example",
  "recipient": "did:web:context.provider.example",
  "issuedAt": "2026-11-25T10:01:10Z",
  "threadId": "urn:uuid:8a3c6f1d-2e4b-4d7a-9c5e-1f0b7d2a6e84",
  "payload": {
    "requestThreadId": "urn:uuid:3f1a7c2e-9b4d-4e8a-a1c6-5d2e0b9f7a14",
    "grantType": "persistent",
    "modality": "graphical"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-11-25T10:01:10Z",
    "verificationMethod": "did:web:wallet.person.example#key-1",
    "proofPurpose": "authentication",
    "proofValue": "z4Fq8nLr2YtWc6HbV1eKs9pXa3uMgRz7oNdJi5xQ2yTvE8hC4bSw6kP1jLmG3qZ9nU2vYe7XsRa5KuNhDf8BiWo3m"
  }
}
```

## Response

The provider answers once it has issued the grant. The payload is the sub-schema reachable via `$anchor: "response"` in [`payload.schema.json`](payload.schema.json): the grant's `grantId`, its `grantType` as issued, which is the type elected, and its `expiresAt`, an instant for a temporary grant and `null` for a persistent one (HCP 6.1.4, 6.1.5). It carries no token: the token goes only to the Context Client, in the `hcp/grants/request` response. Failures use `trust-task-error` (see [Errors](#errors)).

### Issued persistent

```json
{
  "id": "urn:uuid:2b9e7d14-6a3c-4e8f-b1d5-9c0a4e7f3b62",
  "type": "https://trusttasks.org/spec/hcp/grants/elect/0.1#response",
  "issuer": "did:web:context.provider.example",
  "recipient": "did:web:wallet.person.example",
  "issuedAt": "2026-11-25T10:01:11Z",
  "threadId": "urn:uuid:8a3c6f1d-2e4b-4d7a-9c5e-1f0b7d2a6e84",
  "payload": {
    "grantId": "urn:uuid:c4d2e1f0-9a8b-4c7d-8e6f-5a4b3c2d1e0f",
    "grantType": "persistent",
    "expiresAt": null
  }
}
```

## The election

HCP 6.1.4 requires persistence to be elected by an act distinct from approving the grant. A request that asks for persistence therefore reaches its grant in two acts, and the provider holds it across both:

1. **Approval.** The person approves the grant, through whatever modality the provider uses ([`hcp/grants/request`, Authorization](../../request/0.2/spec.md#authorization)). For a request that did not ask for persistence, the provider issues a temporary grant now, and this task does not apply.
2. **Awaiting election, until `electBy`.** For a request that asked for `grantType: persistent`, the provider **MUST NOT** issue the grant at approval. It holds the request, awaiting election, until `electBy`, and answers a resubmission of the held request in that time with a further next step ([`hcp/grants/request` 0.2, Holding while the person decides](../../request/0.2/spec.md#holding-while-the-person-decides), rule 7). The provider fixes `electBy` when it puts the request to the person, no earlier than the latest time at which the person may still approve, and **SHOULD** allow a few minutes beyond it: long enough for the person to read what persistence means and decide, short enough that the client is not kept waiting long. It **MUST** tell the Management Client `electBy` with the request it puts to the person, so the Management Client offers the election only while it can still be answered. Where it puts the request as a [`task-consent/request`](../../../../task-consent/request/0.1/spec.md), it carries the instant in that request's `ext`, under this family's namespace, as `ext["vnd.trusttasks.hcp-carriage"].electBy`, an RFC 3339 instant in UTC with whole seconds; the namespace is the `hcp/*` Trust Task family's, not HCP's, and a consumer that does not recognize it ignores it ([SPEC §4.5.1](/SPEC.md#451-the-ext-extension-member)). Its presence tells the Management Client that the request asked for persistence. *Pending HCP confirmation* ([question 72](#pending-hcp-confirmation)).
3. **Explanation.** Before the person elects, the Management Client **MUST** tell them what persistent access means: that it survives the current interaction and stays in effect until they revoke it (HCP 6.1.4). It **MUST NOT** pre-select persistence by any means, including a pre-set control, a pre-filled value, or a default the person must act to decline (HCP 6.1.4).
4. **Election.** The Management Client sends this task with the person's choice, after the provider has acknowledged the person's approval and before `electBy`. It **SHOULD NOT** offer the election once `electBy` has passed, and **SHOULD** tell the person instead that the grant was issued temporary. It **SHOULD** send the task when the person declines persistence too, with `grantType: temporary`, so the provider issues the grant without waiting for `electBy`. The provider issues the grant with the type elected, once, and records the elected type and the modality in `grant.issued` (HCP 6.1.4), with the approval's `acr` and modality (HCP 6.1.6).
5. **No election.** When `electBy` passes with no election, the provider issues the grant **temporary**, as HCP's default outcome (HCP 6.1.4), and records in `grant.issued` that no election arrived (`election: none`). An election that arrives after that is refused with `hcp/grants/elect:electionClosed`, never silently ignored, and the grant stays temporary: a person who wants it persistent approves a new request.
6. **One election per request.** A request is elected once. A second election for the same `requestThreadId`, with a fresh `id`, is refused with `hcp/grants/elect:alreadyElected`, whatever its `grantType`, and the grant stays as issued. Changing a grant's type afterwards needs a new grant: HCP 6.1.4 makes the election an act at authorization time.

The next resubmission of the held request after the grant is issued gets the `hcp/grants/request` response. Its `grant.grantType` and `grant.expiresAt` show the outcome to the client, and from [version 0.2](../../request/0.2/spec.md#response) its `election` says how the election ended: `persistent`, `declined` or `none`, so a client whose grant is temporary because no election arrived can tell the person, and ask again if it still needs persistent access. A persistent grant's token still ends within HCP 13.4's 24-hour maximum; the client renews it with [`hcp/grants/renew`](../../renew/0.1/spec.md).

Onward sharing is a separate act of its own, after the grant is confirmed and distinct from electing persistence (HCP 6.1.4). This version carries persistence only.

## Errors

| Condition | Trust Task error |
|---|---|
| The payload fails the schema | `malformedRequest` |
| The `issuer` is not a Management Client the Authorizing Principal enrolled; a Context Client's token; a token issued to a client other than the one the `issuer` VID identifies | `permissionDenied`, with one fixed `message` whatever the reason ([SPEC §8.2.1](/SPEC.md#821-what-a-message-may-not-say)) |
| The access token, where carried, is not valid evidence | `hcp:invalidToken`, `retryable: false` |
| No request of this Authorizing Principal is awaiting an election under `requestThreadId` (see the code's meaning) | `hcp/grants/elect:notAwaiting`, `retryable: false` |
| The request's `electBy` passed before the election arrived; the grant was issued temporary | `hcp/grants/elect:electionClosed`, `retryable: false`, with `details.grantId` |
| An election was already made for the request | `hcp/grants/elect:alreadyElected`, `retryable: false`, with `details.grantId` and `details.grantType` |
| The person's instance is unavailable (HCP 5.5 `subject-unavailable`) | `unavailable` |
| Throttling | `unavailable` with `retryAfter` |

`hcp/grants/elect:notAwaiting` is one answer for every cause it covers, so a Management Client cannot use the task to learn of another person's requests. `electionClosed` and `alreadyElected` are distinct because they arise only for a request the Authorizing Principal approved, and the Management Client tells the person something different for each: that the time ran out and the grant is temporary, or what they already chose. The provider checks the Authorizing Principal before it tells them apart.

## Repeated requests

A re-delivered document with the same `id` and content is absorbed by [SPEC §7.2 item 11](/SPEC.md#72-consumer-requirements) and answered with the original response; the grant is issued once, with one `grant.issued` event. A new document for the same `requestThreadId` is a second election, answered as rule 6 of [The election](#the-election) says.

## Pending HCP confirmation

HCP 2.0-draft-3 leaves the following points open. This specification takes the reading stated for each, and will follow the HCP editors' answer when they give one. The question numbers are those of [the list of questions put to the editors](../../../_shared/0.1/QUESTIONS.md).

- **Question 1 — conformance claims.** A provider **MUST NOT** claim this task in its HCP `conformsTo`.
- **Question 24 — asking for persistence.** `grantType: persistent` on the request lets the provider offer persistence; this task carries the person's separate act, and the outcome is temporary unless they elect it.
- **Question 56 — a Management Client without a token.** `accessToken` is OPTIONAL; without it, the provider authenticates the `issuer` VID by the request's proof as a Management Client the Authorizing Principal enrolled.
- **Question 72 — carrying the election.** HCP requires the election's outcome but names no channel for it. A Management Client carries it as this task, naming the held request, before the `electBy` instant the provider told it with the request; with none by then, the grant is issued temporary, and `grant.issued` and the `hcp/grants/request` 0.2 response say no election arrived. A late election is refused with `electionClosed`.

## What HCP requires that a document cannot express

- That the person was told what persistence means before they elected it, and that nothing pre-selected it (HCP 6.1.4).
- That the election was the person's act, distinct from their approval (HCP 6.1.4).
- The `grant.issued` audit event and what it records (HCP 6.1.4, 8.2).

## Security & Privacy

### Data carried

The request names a held request by its thread and carries a choice; it may carry the Management Client's access token, a bearer secret that **MUST** travel only to the provider. It carries no context. The response names the grant and its expiry. A producer **MUST NOT** put a token in `ext`.

### The access token

Where carried, `accessToken` is handled exactly as on [`hcp/grants/revoke`](../../revoke/0.1/spec.md#the-access-token): it travels only to the provider, is never logged, is refused from any VID other than the one it was issued to, and a retained copy of the request holds `accessTokenDigest` in its place, with a record that the proof was verified at receipt.

### Correlation

The `requestThreadId` joins this document to the held request and to the consent exchange that put it to the person, by design: the provider must match the election to the request the person approved. `threadId` **SHOULD** be fresh per election.

### Retention

The provider keeps the `grant.issued` audit event, which records the elected type and its modality (HCP 6.1.4), readable by the Context Subject (HCP 8.3). It **SHOULD** keep the signed election with that event, as evidence that the person, through their Management Client, made the election.

### Consent/purpose

The election is itself the person's consent to the grant outliving the interaction. The data in the document is used only to issue and record the grant ([SPEC §7.3 item 13](/SPEC.md#73-specification-requirements)). The person can end a persistent grant at any time with [`hcp/grants/revoke`](../../revoke/0.1/spec.md).
