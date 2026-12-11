---
slug: hcp/entries/get
version: "0.3"
title: "HCP — Get Entry"
summary: An HCP Client asks a Human Context Protocol provider for one named entry, under a grant for a stated purpose or as the person's Management Client; carries the HCP 2.0-draft-3 Get entry operation.
status: draft
targetFrameworkVersion: "0.6.0"
carries:
  protocol: HCP
  version: "2.0-draft-3"
  reference: https://github.com/loyalagents/hcp-spec/blob/324c4ee/spec/2.0-draft-3/specification.md
  operation: Get entry
category: data-exchange
keywords: [hcp, human-context-protocol, personal-context, memory, entry, disclosure]
parties:
  - role: HCP Client (a Context Client, or a Management Client)
    requirement: REQUIRED
    member: issuer
  - role: HCP Provider
    requirement: REQUIRED
    member: recipient
proofRequirement:
  request: REQUIRED
  response: REQUIRED
  rationale: >-
    The response discloses a person's context, so it carries the provider's signature: the client can show which
    provider released which entry, when, and with which use limit. The request proof is REQUIRED too. The grant is
    evidenced by the access token, not the proof, but the proof is what lets the provider refuse a token sent from a
    VID other than the client's, so that a lifted token cannot be replayed in an unsigned request (a carriage rule pending HCP confirmation, question 53).
    A Management Client's request carries no token, and its proof is what authenticates it (question 56).
issuedAtRequirement:
  requirement: REQUIRED
  rationale: >-
    The task discloses secret material and so is consequential; a re-delivered request must be placeable in the
    consumer's duplicate-execution window, so that it is absorbed instead of disclosing and auditing twice.
sideEffects:
  level: none
  rationale: >-
    A read. The provider appends a `context.read` audit event (HCP 5.2.2, 8.1), which is recordkeeping HCP requires
    of every read, not a change the client asked for.
exposure:
  discloses: secret
  actsAsSubject: false
  ingests: secret
  rationale: >-
    The response discloses one entry of a person's context, which may be in a High-sensitivity category. The request
    carries the HCP access token, a bearer secret, unless it is a Management Client's.
retention:
  class: durable
  rationale: >-
    The provider keeps the `context.read` audit event HCP requires for every read, with the stated purpose where
    the request states one (HCP 5.2.2, 8.1). The client stops using the disclosed copy at its `useUntil` (HCP 7.6).
    The access token is not retained: a kept request holds its digest instead (see Security & Privacy, The access token).
maxDocumentBytes:
  response: 524288
  rationale: >-
    One disclosure, which may carry a verifiable credential as evidence, plus directives, envelope and proof. This is
    a framework bound, not an HCP requirement; HCP sets no size limit.
errorCodes:
  - code: hcp:invalidToken
    meaning: >-
      HCP `invalid-token` (HCP 5.5): "Missing, malformed, or expired authorization evidence", here the access token
      the request presents. A token issued under a revoked grant, a relinquished one included (HCP 5.2.7), fails here
      too: HCP requires that no request presenting evidence issued under a revoked grant succeeds, but names no error
      (HCP 6.2.2), and this family reads that evidence as invalid, pending HCP confirmation (question 2). Such a
      failure is itself a notice of revocation to the client (HCP 6.2.2). Defined once for the family in
      [the hcp family conventions](/specs/hcp/_shared/0.1/CONVENTIONS.md#1-family-error-codes).
    retryable: false
uncheckedRules:
  - member: "/properties/ref"
    rule: "Exactly one of `ref` and `entryId` is present. A request with both or neither is refused with `malformedRequest` (pending HCP confirmation, question 6)."
    source: "HCP 5.2.2"
  - member: "/properties/purpose"
    rule: "`purpose` is present when `accessToken` is. A request that carries a token and no purpose is refused with `malformedRequest`; a Management Client's request, which carries no token, may omit it (pending HCP confirmation, question 60)."
    source: "HCP 5.2.2, 6.1.5.2"
  - member: "/$defs/Response/properties/entry/anyOf/0/properties/content"
    rule: "Under the General Context Profile, `content` carries `value`."
    source: "HCP 4.2, 11.2"
  - member: "/$defs/Response/properties/entry/anyOf/0/properties/content"
    rule: "Under the VC Evidence Profile, `content` carries `evidence` and no `value`."
    source: "HCP 4.2.2, 14"
  - member: "/$defs/Response/properties/entry/anyOf/0/properties/evidence"
    rule: "At most one disclosed evidence item has `role` `content`."
    source: "HCP 4.2.2, 7.4"
  - member: "/$defs/Response/properties/entry/anyOf/0/properties/evidence/items/allOf/0/properties/credential"
    rule: "An evidence item whose `type` is `verifiable-credential` carries `credential`, an object with `@context`, `type`, `issuer` and `credentialSubject`."
    source: "HCP 4.2.2"
  - member: "/$defs/Response/properties/entry/anyOf/0/properties/assertion/properties/confidence"
    rule: "`confidence` is non-null when `declarationType` is `model-inferred`, and null or absent otherwise."
    source: "HCP 4.2, 4.4"
  - member: "/$defs/Response/properties/entry/anyOf/1/properties/type"
    rule: "An entry's `type` array includes `ContextEntry`."
    source: "HCP 4.2"
  - member: "/$defs/Response/properties/entry/anyOf/1/properties/content"
    rule: "Under the General Context Profile, `content` carries `value`."
    source: "HCP 4.2, 11.2"
  - member: "/$defs/Response/properties/entry/anyOf/1/properties/content"
    rule: "Under the VC Evidence Profile, `content` carries `evidence` and no `value`."
    source: "HCP 4.2.2, 14"
  - member: "/$defs/Response/properties/entry/anyOf/1/properties/assertion/properties/confidence"
    rule: "`confidence` is non-null when `declarationType` is `model-inferred`, and null or absent otherwise."
    source: "HCP 4.2, 4.4"
  - member: "/$defs/Response/properties/entry/anyOf/1/properties/evidence"
    rule: "At most one evidence item has `role` `content`."
    source: "HCP 4.2.2"
  - member: "/$defs/Response/properties/entry/anyOf/1/properties/evidence/items/properties/credential"
    rule: "An evidence item whose `type` is `verifiable-credential` carries `credential`, an object with `@context`, `type`, `issuer` and `credentialSubject`."
    source: "HCP 4.2.2"
  - member: "/$defs/Response/properties/entry/anyOf/1/properties/record/properties/relationships/items/properties/proposal"
    rule: "Only a `contradicts` relationship carries a `proposal`."
    source: "HCP 4.7.4"
related:
  - hcp/entries/query
  - hcp/entries/revise
  - hcp/entries/withdraw
---

## Abstract

The **HCP — Get Entry** Trust Task carries the Get entry operation of the [Human Context Protocol (HCP) 2.0-draft-3](https://github.com/loyalagents/hcp-spec/blob/324c4ee/spec/2.0-draft-3/specification.md) (HCP 5.2.2; `GET /v2/entries/{entryId}` in HCP 9.2). An *HCP Client* asks an *HCP Provider* for one entry it names, for a stated purpose, under the grant its access token evidences. A *Context Client* names the entry by the grant-scoped `ref` it was disclosed with and receives a disclosure with a use limit; a *Management Client* names it by its `id` and receives the whole entry.

It is a member of the HCP *protocol family* ([SPEC §9.4](/SPEC.md#94-carried-protocols)): it carries one HCP operation, unchanged, so that a client can use it over any transport binding.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

HCP 2.0-draft-3 is itself a draft, and its editors have not published or endorsed this carriage ([SPEC §9.4](/SPEC.md#94-carried-protocols), [SPEC §6.5](/SPEC.md#65-private-and-unpublished-trust-task-specifications)). This family is a proposal to them. HCP's text is © its authors under CC BY 4.0; this specification was written from that text, with attribution, and does not copy HCP's own schema files. Where it differs from the HCP text, the HCP text governs. When HCP changes the operation, this specification moves to a new version.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here. A provider that serves this task **MUST** also meet every requirement HCP 2.0-draft-3 places on the Get entry operation; this specification restates the ones that bear on the document and does not relax any. A provider **MUST NOT** claim this carriage in its HCP `conformsTo`, and advertises the task through [`trust-task-discovery`](../../../../trust-task-discovery/0.5/spec.md) instead, *pending HCP confirmation* ([question 1](#pending-hcp-confirmation)).

This specification adds one check HCP does not make: the token binding of [The access token](#the-access-token), a carriage rule of the `hcp/*` family, not HCP's. [SPEC §9.4](/SPEC.md#94-carried-protocols) item 6 places a check the carried protocol does not make in a separate specification that does not declare `carries`. This family keeps this one in the carriage, *pending HCP confirmation* ([question 22](#pending-hcp-confirmation)), because it protects the token that the carriage itself moves from the HTTP `Authorization` header into the document, where it can be stored or forwarded with the document; a separate task could not protect the document this one carries.

## Authorization

The authority is **the grant** the person gave the client (HCP 6.1), evidenced by the access token in `accessToken`. The provider **MUST** check the grant on every request (HCP 6.2.2), exactly as over HCP's HTTP Binding. At least one of the entry's categories **MUST** be within the grant with `purpose` among the purposes approved for it; no standing rule may deny the client's Client Operator any of the entry's categories (HCP 6.3); and the entry's permitted purposes, where present, **MUST** include `purpose` (HCP 4.2.6, 5.2.2). A narrowed grant reaches only the entries its narrowing allows (HCP 6.1.5.1, rule 4).

A Context Client names only entries disclosed to it under the same grant, since it knows no other `ref` (HCP 5.2.2). A Context Client that names an entry by `entryId` is refused with `permissionDenied`, *pending HCP confirmation* ([question 6](#pending-hcp-confirmation)).

As for [`hcp/entries/query`](../../query/0.1/spec.md#authorization), neither the document's `proof` nor the `issuer` VID is the authorization; the token is. The request always carries a proof, *pending HCP confirmation* ([question 53](#pending-hcp-confirmation)), so a token issued to a client other than the one the `issuer` VID identifies is always refused with `permissionDenied` (see [The access token](#the-access-token)).

Where the request carries no `accessToken`, it is not made under a grant: the provider authenticates the request's `issuer` VID, by the request's REQUIRED `proof`, as a Management Client the Authorizing Principal enrolled by authenticating for that purpose (HCP 3.2.3), acting for the Authorizing Principal who enrolled it, and refuses any other issuer with `permissionDenied`, with the same fixed `message` as every other not-authorized refusal. Such a request **MUST** name the entry by `entryId`; one that names it by `ref` is refused with `permissionDenied`, since a `ref` exists only under a grant (HCP 7.4). The grant, purpose and standing-rule checks above do not apply to it: the Management Client reads an entry of the Authorizing Principal in any status, and the result's `entry` is the whole Entry, not a Disclosure, with `directives` null (HCP 5.2.2, 6.4). Its request **MAY** omit `purpose`, which the provider does not check against any grant; where present, `purpose` is recorded on the `context.read` event, and where absent the event carries no purpose, *pending HCP confirmation* ([question 60](#pending-hcp-confirmation)). The provider still records the `context.read` event, with no client and no grant (HCP 8.1). Where the request carries a token, the rules above apply unchanged, including the token binding of [The access token](#the-access-token). Both are *pending HCP confirmation* ([question 56](#pending-hcp-confirmation)).

## Definitions

- **Context Client**, **Management Client**, **HCP Provider**, **grant**, **entry**, **disclosure**, **directive** and **category** have their HCP 2.0-draft-3 meanings.
- The shared shapes are in [`hcp/_shared/0.1`](../../../_shared/0.1/common.schema.json): [`Disclosure`](../../../_shared/0.1/disclosure.schema.json), [`Entry`](../../../_shared/0.1/context-entry.schema.json) and [`Directive`](../../../_shared/0.1/directive.schema.json). They are open, as HCP's own schemas are.

### HCP field mapping

| HCP Get entry field | Member | Notes |
|---|---|---|
| request `ref` or `entryId` (the `{entryId}` path segment, HCP 9.4.2) | `ref` or `entryId` | Moved from the path into the payload. Exactly one is present. |
| request `purpose` | `purpose` | Unchanged. |
| request `purposeDescription` | `purposeDescription` | Unchanged. |
| request `version` | `version` | Unchanged. |
| `Authorization: Bearer` header (HCP 9.3) | `accessToken` | Moved from the transport into the payload, unchanged. |
| `HCP-Version` header | the Type URI and `carries.version` | Version 0.3 of this task carries HCP 2.0-draft-3 only. |
| result `entry` | `entry` | Unchanged. |
| result `retrievalId` | `retrievalId` | Unchanged. |
| result `minimization` | `minimization` | Unchanged. |
| result `directives` | `directives` | Unchanged. |
| result `timestamp` | `respondedAt` | **Renamed**, as in `hcp/entries/query`. Same type and meaning. |

**Where this payload is stricter than HCP's shapes.** Each payload is closed at its top level (`additionalProperties: false`): a top-level member outside this mapping is refused, where HCP's own request and result shapes leave the top level open, so an extension member HCP would allow there is not carried. The HCP shapes nested within stay open, as HCP's are. Every size bound, and every non-empty requirement (a `minLength` or `minItems` of 1) on a member that HCP's own schema allows to be empty, is a Trust Tasks framework bound on what an `hcp/*` party writes, not an HCP requirement, as the schema descriptions say.

### Parties

| HCP role | Trust Task member |
|---|---|
| Context Client or Management Client | `issuer` of the request, `recipient` of the response |
| HCP Provider | `recipient` of the request, `issuer` of the response |

As for [`hcp/entries/query`](../../query/0.1/spec.md#parties), a client **MUST** send a token only to the provider VID it obtained when the person connected it, and where the provider publishes an HCP discovery document (HCP 19.1), the provider **MUST** make its VID verifiably bound to it and the client **MUST** check that binding before it sends a token to the VID.

## Request

The client names the entry and, under a grant, the purpose. The payload is the top-level schema in [`payload.schema.json`](payload.schema.json).

- `ref` (a Context Client) or `entryId` (a Management Client) names the entry. Exactly one is present; a request with both or neither is refused with `malformedRequest`, *pending HCP confirmation* ([question 6](#pending-hcp-confirmation)). The schema does not check this.
- `purpose` is the purpose code, and `purposeDescription` (OPTIONAL) says it in words. `purpose` is **REQUIRED** in a request that carries `accessToken`: the provider refuses a token-carrying request without it with `malformedRequest`, and checks it against the grant as before (see [Authorization](#authorization)). It is **OPTIONAL** in a Management Client's request, which carries no token: not checked, recorded on the `context.read` event where present, *pending HCP confirmation* ([question 60](#pending-hcp-confirmation)). The schema does not check this rule.
- `version` (OPTIONAL) asks for that version instead of the current one. A version the entry does not have is refused as not authorized (see [Errors](#errors)).
- `accessToken` (OPTIONAL) is the HCP access token for the grant, sent by a Context Client. A request without it is the Management Client's: DID-proven by the request `proof` and naming the entry by `entryId`, never `ref` (see [Authorization](#authorization), *pending HCP confirmation*, [question 56](#pending-hcp-confirmation)). A request with it is a Context Client's, as before.

### A Context Client reads an entry it was disclosed

```json
{
  "id": "urn:uuid:2b6e9c41-7d3a-4f8e-a1c5-9e0d4b3a2f61",
  "type": "https://trusttasks.org/spec/hcp/entries/get/0.3#request",
  "issuer": "did:web:booking-agent.example",
  "recipient": "did:web:context.provider.example",
  "issuedAt": "2026-11-25T09:00:00Z",
  "threadId": "urn:uuid:8d3f1a72-4c6e-4b9a-b2d1-5e7f0a9c8b62",
  "payload": {
    "ref": "hcp-ref-5e02bd",
    "purpose": "https://hcp.example/purposes/reservation",
    "purposeDescription": "Confirm the allergy before ordering.",
    "accessToken": "hcp_at_2b7f0c6e9d1a4e8b"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-11-25T09:00:00Z",
    "verificationMethod": "did:web:booking-agent.example#key-1",
    "proofPurpose": "authentication",
    "proofValue": "zRzm3kEoDTJvw7KrjEPVBwhBfQ4QZai8J6Nm2SunoYV9uJKrjsBtibJdArCN692e1j4j6B1QNxmoLqTdTwxDg3f"
  }
}
```

### The person's wallet reads an entry, without a token

The Management Client, here the person's wallet, names the entry by `entryId` and carries no `accessToken`; the request proof authenticates it (see [Authorization](#authorization)). The person reads their own entry under no grant, so the request states no `purpose`.

```json
{
  "id": "urn:uuid:9a2c4e61-3b7d-4f8a-b1c9-6e0d5a2f3b74",
  "type": "https://trusttasks.org/spec/hcp/entries/get/0.3#request",
  "issuer": "did:web:wallet.person.example",
  "recipient": "did:web:context.provider.example",
  "issuedAt": "2026-11-25T09:30:00Z",
  "threadId": "urn:uuid:4e8b1d37-6a2c-4f9e-a5d0-1c7b3e9f2a86",
  "payload": {
    "entryId": "urn:uuid:7d4e2a91-5b3c-4f6a-8e1d-9c0b2a3f4e65",
    "purposeDescription": "Show the person the entry so they can edit it."
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-11-25T09:30:00Z",
    "verificationMethod": "did:web:wallet.person.example#key-1",
    "proofPurpose": "authentication",
    "proofValue": "z2NqT8vXs4WpL6kRd1JcF9mHb3eAg7uYz5oSiM2xV8tD4kU1nC6yQ3hE9jG7lP5aW2bF4mR8sZ6eY1vT3cN7wJ9k"
  }
}
```

## Response

The provider answers with the entry. The payload is the sub-schema reachable via `$anchor: "response"` in [`payload.schema.json`](payload.schema.json).

- `entry` is a `Disclosure` for a Context Client (HCP 7.4), with its `useUntil` (HCP 7.6), and the whole `Entry` for a Management Client. A disclosure's `standing.confirmed` is true only where the most recent confirmation record on the version disclosed is `confirmed` (HCP 7.4, 3.8); an unconfirmed `person-declared` entry, as in the example below, carries `confirmed: false`.
- `retrievalId` identifies this retrieval in the provider's audit log.
- `minimization` is the minimization report (HCP 7.5). Its `method` is `none`: entry-selection minimization is inapplicable when the caller names a single entry, and its absence is not non-conformance (HCP 5.2.2).
- `directives` are the directives that apply, where the requester is a Context Client (HCP 6.4). Every result to a Context Client carries it, empty when none applies; a result to a Management Client carries it as null. HCP's own shape leaves the member optional; the carriage requires it, a list or null, so that "none applies" is never confused with "not a Context Client", *pending HCP confirmation* ([question 42](#pending-hcp-confirmation)).
- `respondedAt` is HCP's `timestamp`, renamed.

Failures use `trust-task-error`, not a `#response` document (see [Errors](#errors)).

### The entry, disclosed

```json
{
  "id": "urn:uuid:5c1a8e93-2f4b-4d7c-9e6a-0b3d2c1f4e72",
  "type": "https://trusttasks.org/spec/hcp/entries/get/0.3#response",
  "issuer": "did:web:context.provider.example",
  "recipient": "did:web:booking-agent.example",
  "issuedAt": "2026-11-25T09:00:01Z",
  "threadId": "urn:uuid:8d3f1a72-4c6e-4b9a-b2d1-5e7f0a9c8b62",
  "payload": {
    "entry": {
      "ref": "hcp-ref-5e02bd",
      "version": 1,
      "content": {
        "profile": "https://hcp.example/spec/profiles/general-context/2.0",
        "value": "Severe peanut allergy.",
        "language": "en"
      },
      "assertion": { "declarationType": "person-declared" },
      "classification": { "categories": ["health_context"] },
      "standing": { "assurance": "authenticated", "confirmed": false },
      "useUntil": "2026-11-25T21:00:01Z"
    },
    "retrievalId": "urn:uuid:0e7d4c2b-9a1f-4e3d-8b6c-2a5f1e0d9c83",
    "minimization": { "method": "none" },
    "directives": [
      {
        "directiveId": "urn:uuid:5b8c2e17-4a9d-4f3b-8e6a-1c0d9f7e2b44",
        "action": "share",
        "effect": "deny",
        "text": "Never pass my health information to another agent.",
        "categories": ["health_context"],
        "setBy": "context-subject",
        "createdAt": "2026-10-02T08:30:00Z"
      }
    ],
    "respondedAt": "2026-11-25T09:00:01Z"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-11-25T09:00:01Z",
    "verificationMethod": "did:web:context.provider.example#key-1",
    "proofPurpose": "authentication",
    "proofValue": "z4Gk2pXwVqN7sLmT3dRcB9yHf6jZa1eU8oKnQ5vC2xWb7MtE4rP9gS3iJ6hA1yD8uF5lO2wX9zC7nB4mV6kT3qR"
  }
}
```

## Errors

HCP defines nine Core errors (HCP 5.5). They map to Trust Task errors as follows. The provider never sends HCP's Core error object or the HTTP Binding's problem details (HCP 9.7).

| HCP error (5.5) | Code | Trust Task error |
|---|---|---|
| invalid request | `malformed-request` | `malformedRequest`, including a request that carries `accessToken` and no `purpose` |
| unauthenticated | `invalid-token` | `hcp:invalidToken`, `retryable: false` |
| not authorized | `scope-denied`: an entry that does not exist, is outside the caller's scopes, whose `ref` belongs to another grant, that is not `active`, or for which `purpose` is not approved (HCP 5.2.2) | `permissionDenied`, with one fixed `message` whatever the reason, so that entry existence is not disclosed (HCP 5.2.2, 5.5, [SPEC §8.2.1](/SPEC.md#821-what-a-message-may-not-say)) |
| conflict | `idempotency-conflict` | Does not arise: a read carries no idempotency key (HCP 9.6). |
| version conflict | `version-conflict` | Does not arise. HCP's version conflict is for a write that names a version other than the current one (HCP 5.2.4, 5.4, 5.5), and Get may name any version the entry has. A `version` the entry does not have is refused as not authorized, with the same fixed `message`: this specification reads HCP's existence hiding, under which a request for an entry that does not exist fails as not authorized and the response does not disclose which condition applied (HCP 5.2.2, 5.5), as covering a version that does not exist, so that neither the entry's existence nor its version history is disclosed. |
| credential invalid | `credential-invalid` | Does not arise: a read verifies no newly written credential (HCP 14.6). |
| subject unavailable | `subject-unavailable` | `unavailable`. The client may retry later (HCP 5.5). |
| rate limited | `rate-limited` | `unavailable`, with `retryAfter` |
| unsupported version | `unsupported-version` | `unsupportedVersion` |

A client that does not know `hcp:invalidToken` reads it as `taskFailed` ([SPEC §8.5](/SPEC.md#85-extension-by-individual-trust-task-specifications)) and still honours `retryable: false`.

## Repeated requests

HCP requires a `context.read` event for every get entry (HCP 5.2.2, 8.1). As for [`hcp/entries/query`](../../query/0.1/spec.md#repeated-requests), a re-delivered document with the same `id` and content is absorbed by [SPEC §7.2 item 11](/SPEC.md#72-consumer-requirements) and causes no second disclosure and no second event, *pending HCP confirmation* ([question 4](#pending-hcp-confirmation)).

## Changes from 0.2

`purpose` is no longer in the schema's `required`. A request that carries `accessToken` still **MUST** state it, and one that does not is refused with `malformedRequest`; the schema does not check that rule. A Management Client's request, which carries no token, **MAY** omit it: the person reads their own entry under no grant, and has no grant-approved purpose to name. Where present it is recorded on the `context.read` event, unchecked (*pending HCP confirmation*, [question 60](#pending-hcp-confirmation)). Version 0.2 left a Management Client only an invented purpose code to send.

## Changes from 0.1 to 0.2

`accessToken` is OPTIONAL instead of REQUIRED. A request without it is the Management Client's, DID-proven by the request `proof` and naming the entry by `entryId`: the Management Client reads an entry of the Authorizing Principal in any status, as the whole Entry (see [Authorization](#authorization)). A request with a token is unchanged. This brings the task in line with `hcp/entries/create` and the governance tasks, which already accept a Management Client without a token (question 56): no HCP operation issues a Management Client token, so without this a Management Client could not read, correct or withdraw an entry at all.

## Pending HCP confirmation

HCP 2.0-draft-3 leaves the following points open. This specification takes the reading stated for each, and will follow the HCP editors' answer when they give one. The question numbers are those of [the list of questions put to the editors](../../../_shared/0.1/QUESTIONS.md).

- **Question 1 — conformance claims.** A provider **MUST NOT** claim this carriage in its HCP `conformsTo` (see [Conformance](#conformance)).
- **Question 2 — a request under a revoked grant.** Refused with `hcp:invalidToken` (see [Errors](#errors)).
- **Question 4 — a re-delivered read.** It causes no second `context.read` audit event (see [Repeated requests](#repeated-requests)).
- **Question 6 — naming the entry.** Exactly one of `ref` and `entryId`; both or neither is `malformedRequest`, and a Context Client that sends `entryId` gets `permissionDenied` (see [Request](#request), [Authorization](#authorization)).
- **Question 22 — the client's identity.** The `issuer` VID, authenticated by the request's `proof`, identifies the HCP Client the token was issued to; a token issued to any other client **MUST** be refused with `permissionDenied`. This token binding is a carriage rule of this family, a check HCP does not itself make (see [The access token](#the-access-token) and [Conformance](#conformance)).
- **Question 42 — presence signals the carriage adds.** The result's `directives` is required: a list, empty when none applies, for a Context Client, and null for a Management Client. HCP's own shape leaves it optional (HCP 5.2.2, 6.4).
- **Question 53 — a request proof on every request that carries a token.** A request `proof` is **REQUIRED** on every `hcp/*` request that carries `accessToken`, so that the token binding of question 22 always applies and a token lifted from a stored or forwarded document cannot be replayed in an unsigned request. This is a carriage rule of this family, not HCP's, and is stricter than HCP's bearer model, under which presenting a valid token is enough (HCP 9.3); see [The access token](#the-access-token).
- **Question 56 — a Management Client without a token.** `accessToken` is OPTIONAL. Where it is absent, the provider authenticates the `issuer` VID, by the REQUIRED request `proof`, as a Management Client the Authorizing Principal enrolled (HCP 3.2.3), requires `entryId`, and refuses any other issuer with `permissionDenied`; where it is present, the token rules apply unchanged (see [Authorization](#authorization)).
- **Question 60 — a Management Client's read names no purpose.** HCP 5.2.2 lists `purpose` as required and defines it as "one the grant approved", but a Management Client reads under no grant. `purpose` is OPTIONAL where the request carries no token; where present it is recorded on the `context.read` event, unchecked, and where absent the event carries no purpose. A request with a token still requires it (see [Authorization](#authorization), [Request](#request)).

## What HCP requires that a document cannot express

- **The grant, scope, standing-rule and purpose checks** (HCP 5.2.2, 6.2.2, 6.3, 4.2.6), and the narrowing of HCP 6.1.5.1: they are made against provider-held state.
- **Existence hiding** (HCP 5.2.2, 5.5): every refusal looks the same.
- **Use limits** (HCP 7.6) and **directives** (HCP 6.4): carried, but honouring them is on the client.
- **Health context** (HCP 16.2). A copy disclosed from `health_context`, a High-sensitivity category, is usable for at most 24 hours (HCP 7.6). A provider conforming to the Health Context Profile (HCP 16.1, 18.1) does not disclose a `model-inferred` entry in `health_context` to a Context Client unless the most recent confirmation record on its current version is `confirmed`: until then a get of it is refused with `permissionDenied`, as for an entry that does not exist.

## Security & Privacy

### Data carried

The request carries the access token, a bearer secret, and names one entry and a purpose. The response carries one entry of the person's context, possibly in a High-sensitivity category, possibly with a credential as evidence. A producer **MUST NOT** put context or the token in `ext` or in any `message`. Because the response proof is REQUIRED ([SPEC §7.3 item 8](/SPEC.md#73-specification-requirements)), the disclosure reaches the client as a statement signed by the provider; a client **MUST NOT** pass the signed response, or any part of it, to anyone the grant does not cover (HCP 3.12).

### The access token

`accessToken` is a bearer secret: whoever presents it exercises the authority it evidences. It **MUST** travel only to the provider. A recipient **MUST NOT** log `accessToken` or retain it beyond the exchange.

**In an agent runtime**, the token is held as [`hcp/entries/query`](../../query/0.1/spec.md#the-access-token) requires: by the component that builds and sends the document, never in a model's context or a tool's result (HCP 10.5).

**Token binding, a carriage rule of this family.** Every request that carries `accessToken` carries a `proof`, *pending HCP confirmation* ([question 53](#pending-hcp-confirmation)), and the provider **MUST** refuse with `permissionDenied` a token issued to a client other than the one the `issuer` VID identifies, so that a token lifted from a stored or forwarded document is of no use from another VID. HCP validates the token alone and does not bind it to a VID (HCP 9.3): this rule is the `hcp/*` family's, not HCP's, and rests on the `issuer` VID identifying the HCP Client, *pending HCP confirmation* ([question 22](#pending-hcp-confirmation)). It is a check HCP does not make (see [Conformance](#conformance)).

**Retained copies.** The provider verifies the request's `proof` over the document as received, at receipt, before it removes anything ([SPEC §7.2 item 10](/SPEC.md#72-consumer-requirements)). A provider that retains the request document, as a duplicate-execution record ([SPEC §7.2 item 11](/SPEC.md#72-consumer-requirements)) or as evidence of the request, **MUST** remove `accessToken` from the copy it keeps and record in its place `accessTokenDigest`: the SHA-256 multihash of the token's UTF-8 bytes, multibase-encoded as base64url without padding (prefix `u`), the framework's `DigestMultibase` form ([SPEC §4.9.3](/SPEC.md#493-binding-a-citation-to-the-document-it-names)). The kept copy's `proof` no longer verifies over it, so the provider records with the copy that the proof was verified at receipt: when, under which verification method, and with what result. It relies on that record, and **MUST NOT** verify the proof again over the kept copy. A record that keeps only a digest of the document, such as its task digest ([SPEC §4.9.3](/SPEC.md#493-binding-a-citation-to-the-document-it-names)), keeps no token either.

### Correlation

The provider sees which client read which entry, when, and for which purpose; that is what the audit log records. A Context Client sees the entry only by its grant-scoped `ref`, which differs under every other grant (HCP 7.4), so two clients cannot join their copies on it. The token joins every request made under the grant. `threadId` **SHOULD** be fresh per request.

### Retention

The provider keeps the `context.read` audit event (HCP 8.1), readable by the Context Subject (HCP 8.3). The client stops using the copy at its `useUntil` (HCP 7.6), and at once when the grant is revoked (HCP 6.2.2), except a copy kept under a declared legal obligation (HCP 6.2.5).

### Consent/purpose

Under a grant, the entry is disclosed for the `purpose` named, which must be one the grant approved for a category of the entry, and for no other. A Management Client reads the person's own entry for the person, under no grant, and need name no purpose (question 60). Whether a given read needs any further approval is the provider's policy under HCP, not a requirement of this specification ([SPEC §7.3 item 13](/SPEC.md#73-specification-requirements)).

The acceptance window for `issuedAt` is consumer policy; a provider **SHOULD** apply a short one, minutes rather than hours.
