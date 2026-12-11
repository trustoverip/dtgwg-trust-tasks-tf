---
slug: hcp/context-sources/get
version: "0.1"
title: "HCP — Get Context Sources"
summary: The person's Management Client, or an administrator of the HCP Provider, reads which contexts of the provider's own store are the person's HCP context, and how their keys map to HCP categories.
status: draft
targetFrameworkVersion: "0.6.0"
category: access-control
keywords: [hcp, human-context-protocol, management-client, categories, memory, administration]
parties:
  - role: Management Client of the person, or an administrator of the HCP Provider
    requirement: REQUIRED
    member: issuer
  - role: HCP Provider
    requirement: REQUIRED
    member: recipient
proofRequirement:
  request: REQUIRED
  response: RECOMMENDED
  rationale: >-
    The response says which of the person's contexts HCP clients can be granted and how their items are classified,
    which only the person's Management Client and the provider's administrators may read, so the request is signed
    and the provider authenticates the issuer by the proof. The response proof is RECOMMENDED so the reader can show
    what the provider reported.
issuedAtRequirement:
  requirement: RECOMMENDED
  rationale: >-
    A read that changes nothing; a re-delivered request is answered with the setting at the time it is answered.
sideEffects:
  level: none
  rationale: "A read of the setting in effect. Nothing changes."
exposure:
  discloses: metadata
  actsAsSubject: false
  ingests: none
  rationale: >-
    The response names contexts of the person's own store, key prefixes and categories. No item, key or value is
    carried.
retention:
  class: transient
  rationale: >-
    The answer is read from the setting on request; the provider keeps nothing of the request beyond its
    duplicate-execution record.
related:
  - hcp/context-sources/set
  - hcp/management-client/get
---

## Abstract

The **HCP — Get Context Sources** Trust Task reads the setting [`hcp/context-sources/set`](../../set/0.1/spec.md) makes: which contexts of the *HCP Provider*'s own store are the person's HCP context, and, for each, the prefix map that classifies its items in HCP categories; and the key prefixes the provider itself always keeps out of HCP. The person's app uses it to show which memories are shared through HCP and under which category, and an administrator uses it to see why an item is or is not an HCP entry.

HCP Core defines no such operation, so this task declares no `carries`. It is a member of the HCP family ([SPEC §9.4](/SPEC.md#94-carried-protocols)).

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

HCP 2.0-draft-3 is itself a draft, and its editors have not published or endorsed this task ([SPEC §6.5](/SPEC.md#65-private-and-unpublished-trust-task-specifications)). This family is a proposal to them. HCP's text is © its authors under CC BY 4.0; this specification was written from that text, with attribution, and where it differs from the HCP text, the HCP text governs.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here. A provider advertises the task through [`trust-task-discovery`](../../../../trust-task-discovery/0.5/spec.md) where it serves `hcp/context-sources/set`, and **MUST NOT** claim it in its HCP `conformsTo`, *pending HCP confirmation* ([question 1](#pending-hcp-confirmation)).

## Authorization

The provider authenticates the request's `issuer` VID by the request's REQUIRED `proof`, and **MUST** refuse it with `permissionDenied`, with one fixed `message` ([SPEC §8.2.1](/SPEC.md#821-what-a-message-may-not-say)), unless that VID is the **Management Client in effect** or one of the provider's **administrators**, in any scope, as [`hcp/management-client/set`](../../../management-client/set/0.1/spec.md#definitions) defines them. Only the Management Client in effect may change the setting; an administrator may read it, since it explains what the provider serves. A Context Client is refused: it learns what it may read from its grant, never from the provider's store. A provider that hosts many people answers about the person the issuer acts for, as `hcp/management-client/set` says, *pending HCP confirmation* ([question 74](#pending-hcp-confirmation)).

## Definitions

**Source**, **setting**, **prefix map**, **provider exclusions** and **is an entry** are as [`hcp/context-sources/set`](../../set/0.1/spec.md#definitions) defines them.

### Parties

| Role | Trust Task member |
|---|---|
| Management Client in effect, or an administrator | `issuer` of the request, `recipient` of the response |
| HCP Provider | `recipient` of the request, `issuer` of the response |

## Request

The payload is the top-level schema in [`payload.schema.json`](payload.schema.json). It names nothing but `ext`: the provider answers about the person it serves.

```json
{
  "id": "urn:uuid:5e1b7c39-2d8a-4f64-9c07-3a6f8e2d1b95",
  "type": "https://trusttasks.org/spec/hcp/context-sources/get/0.1#request",
  "issuer": "did:web:wallet.person.example",
  "recipient": "did:web:context.provider.example",
  "issuedAt": "2026-12-05T10:05:00Z",
  "threadId": "urn:uuid:2a9d4f61-7e3b-4c18-8b52-9f0c6e1a3d74",
  "payload": {},
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-12-05T10:05:00Z",
    "verificationMethod": "did:web:wallet.person.example#key-1",
    "proofPurpose": "authentication",
    "proofValue": "z4Lr8gXn3ZuPd9JcS2fMt5qYb1vNhUa7pWeKj3yR6zVwF8iD4cTx9mQ5kMoH2rA7oV1wZf3YtSb8LvNiEg6CjXp2o"
  }
}
```

## Response

The payload is the sub-schema reachable via `$anchor: "response"` in [`payload.schema.json`](payload.schema.json):

- `sources`: the setting in effect, in the order it was set, each source with its prefix map as set. Empty where none is set, in which case the provider holds no HCP entries.
- `maxSources`: the most sources the provider accepts in `hcp/context-sources/set`; 1 for every provider of this version.
- `providerExcludedPrefixes`: the provider exclusions, the key prefixes the provider keeps out of the person's HCP context in every source, whatever the setting says. Empty where the provider has none. An item is an entry only where its key begins with none of its source's `excludedPrefixes` and none of these. They are the provider's configuration, not part of the setting: `hcp/context-sources/set` cannot change them, a source need not repeat them, and a mapped prefix that begins with one is refused ([Checks](../../set/0.1/spec.md#checks)). None is `hcp/` or a prefix of it ([the fallback prefix](../../set/0.1/spec.md#the-provider-exclusions-and-the-fallback-prefix)), *pending HCP confirmation* ([question 81](#pending-hcp-confirmation)).

An app showing the person what is shared **SHOULD** show the provider exclusions beside the setting, so the person can see why an item under one is not an HCP entry whatever they set.

Failures use `trust-task-error` (see [Errors](#errors)).

```json
{
  "id": "urn:uuid:7c3f9a52-4e1d-4b86-a2f9-1d8b5c0e7a36",
  "type": "https://trusttasks.org/spec/hcp/context-sources/get/0.1#response",
  "issuer": "did:web:context.provider.example",
  "recipient": "did:web:wallet.person.example",
  "issuedAt": "2026-12-05T10:05:01Z",
  "threadId": "urn:uuid:2a9d4f61-7e3b-4c18-8b52-9f0c6e1a3d74",
  "payload": {
    "sources": [
      {
        "contextId": "general",
        "prefixes": [
          { "prefix": "user/", "category": "general_preferences" },
          { "prefix": "feedback/", "category": "general_preferences" },
          { "prefix": "project/", "category": "goals_and_constraints" },
          { "prefix": "reference/", "category": "general_preferences" }
        ],
        "excludedPrefixes": ["archive/"],
        "defaultCategory": "general_preferences"
      }
    ],
    "maxSources": 1,
    "providerExcludedPrefixes": ["credential/"]
  }
}
```

## Errors

| Condition | Trust Task error |
|---|---|
| The payload fails the schema | `malformedRequest` |
| The `issuer` is neither the Management Client in effect nor an administrator | `permissionDenied`, with one fixed `message` whatever the reason ([SPEC §8.2.1](/SPEC.md#821-what-a-message-may-not-say)) |
| Throttling | `unavailable` with `retryAfter` |

`hcp:invalidToken` does not arise: the request carries no token.

## Repeated requests

A re-delivered document with the same `id` and content is absorbed by [SPEC §7.2 item 11](/SPEC.md#72-consumer-requirements) and answered with the original response. A new document is answered with the setting in effect when it is answered.

## Pending HCP confirmation

HCP 2.0-draft-3 leaves the following points open. This specification takes the reading stated for each, and will follow the HCP editors' answer when they give one. The question numbers are those of [the list of questions put to the editors](../../../_shared/0.1/QUESTIONS.md).

- **Question 1 — conformance claims.** A provider **MUST NOT** claim this task in its HCP `conformsTo`.
- **Question 74 — which Management Client is asked.** The Management Client in effect is the one `hcp/management-client/set` chooses.
- **Question 79 — the person's HCP context over a wider store.** The setting this task reads is the person's choice of which part of the provider's store is shared through HCP.
- **Question 81 — prefixes the provider always excludes.** The provider may keep key prefixes out of the person's HCP context whatever the setting says, and reports them here.

## What HCP requires that a document cannot express

- That the Management Client acts for the Authorizing Principal who enrolled it (HCP 3.2.3).

## Security & Privacy

### Data carried

The request carries nothing but `ext`; the response carries context identifiers of the person's own store, key prefixes and categories. Key prefixes are chosen by the person's apps and can be descriptive. The provider exclusions are the provider's configuration, the same for every person it serves where it configures them so, and name where it keeps items it never shares, not the items. Neither carries an item, a key, a value or a token. A producer **MUST NOT** put a token in `ext`.

### Who may read it

The Management Client in effect and the provider's administrators. A Context Client is refused, so it cannot learn which of the person's contexts exist or how they are classified beyond what its grant discloses.

### Correlation

The context identifiers and prefixes are the person's own; nothing joins them to another provider. `threadId` **SHOULD** be fresh per request.

### Retention

The provider keeps nothing of a read beyond its duplicate-execution record. The reader keeps what it was sent; the setting can change at any time, so a copy is current only until the next `hcp/context-sources/set`.

### Consent/purpose

The data in the document is used only to show the person, or an administrator, what the provider shares through HCP ([SPEC §7.3 item 13](/SPEC.md#73-specification-requirements)).
