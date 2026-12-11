---
slug: hcp/context-sources/set
version: "0.1"
title: "HCP — Set Context Sources"
summary: The person's Management Client names which contexts of the provider's own store are the person's HCP context, and how their keys map to HCP categories; moving the setting stops the old context's items being entries without deleting anything, and moving back restores them.
status: draft
targetFrameworkVersion: "0.6.0"
category: access-control
keywords: [hcp, human-context-protocol, management-client, categories, memory, administration]
parties:
  - role: Management Client of the person
    requirement: REQUIRED
    member: issuer
  - role: HCP Provider
    requirement: REQUIRED
    member: recipient
proofRequirement:
  request: REQUIRED
  response: RECOMMENDED
  rationale: >-
    The setting decides which of the person's stored items HCP clients can be granted and in which category, so it
    is the person's act. The request is signed so the provider authenticates the Management Client by the proof, and
    can show who set the sources and when. The response proof is RECOMMENDED so the Management Client can show what
    the provider recorded.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: >-
    The task changes which items are HCP entries, so it is consequential; a re-delivered request must be placeable in
    the provider's duplicate-execution window.
sideEffects:
  level: mutating
  rationale: >-
    The provider records the setting, and from then on treats the named contexts' items as HCP entries, classified by
    the prefix map. Items of a context that leaves the setting stop being entries. Nothing is deleted.
exposure:
  discloses: metadata
  actsAsSubject: false
  ingests: metadata
  rationale: >-
    The request names contexts of the person's own store, key prefixes and categories. Key prefixes are chosen by the
    person's apps and can be descriptive (`health/`). The response repeats the setting and names the contexts that
    left it. No item, key or value is carried.
retention:
  class: durable
  rationale: >-
    The setting is kept until it is replaced, since every later HCP read and write depends on it. The provider keeps
    the signed request that set it, as the record of who chose what HCP can see.
errorCodes:
  - code: hcp/context-sources/set:unknownContext
    meaning: >-
      A source names a context the provider does not hold for the person. Nothing changes. `details.contextId` is the
      first such context, as the request named it.
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      required: [contextId]
      properties:
        contextId:
          type: string
          minLength: 1
          maxLength: 256
  - code: hcp/context-sources/set:invalidMap
    meaning: >-
      A source's prefix map cannot be applied as written: a prefix is mapped twice (`duplicatePrefix`), a mapped
      prefix begins with an excluded one, the source's own or one of the provider's exclusions, and so could never
      apply (`prefixExcluded`), or the fallback key prefix `hcp/` begins with an excluded prefix of the source, so an
      entry created through HCP in a category with no mapped prefix would not be an entry (`fallbackExcluded`).
      Nothing changes. `details.prefix` is the prefix at fault. For `prefixExcluded` and `fallbackExcluded`,
      `details.excludedPrefix` is the excluded prefix it begins with and `details.excludedBy` says whose exclusion
      that is: `source` for the request's `excludedPrefixes`, `provider` for the provider's exclusions, which
      `hcp/context-sources/get` reports. Where both exclude it, `provider`.
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      required: [contextId, reason, prefix]
      properties:
        contextId:
          type: string
          minLength: 1
          maxLength: 256
        reason:
          type: string
          enum: [duplicatePrefix, prefixExcluded, fallbackExcluded]
        prefix:
          type: string
          minLength: 1
          maxLength: 512
        excludedPrefix:
          type: string
          minLength: 1
          maxLength: 512
        excludedBy:
          type: string
          enum: [source, provider]
  - code: hcp/context-sources/set:categoryNotAccepted
    meaning: >-
      A source maps a prefix to, or defaults to, a category the provider does not accept: neither a category of HCP's
      registry it serves, nor a custom category it has been configured with. Nothing changes. `details.category` is
      the first such category.
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      required: [category]
      properties:
        category:
          type: string
          minLength: 1
          maxLength: 2048
  - code: hcp/context-sources/set:tooManySources
    meaning: >-
      The request names more sources than the provider accepts. Every provider of this version accepts one. Nothing
      changes. `details.maxSources` is the most it accepts.
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      required: [maxSources]
      properties:
        maxSources:
          type: integer
          minimum: 1
          maximum: 16
related:
  - hcp/context-sources/get
  - hcp/management-client/set
  - hcp/entries/create
  - hcp/entries/query
  - vta/memory/put
---

## Abstract

The **HCP — Set Context Sources** Trust Task lets the person's *Management Client* name which parts of the *HCP Provider*'s own store are the person's HCP context, and how the items there are classified in HCP categories.

Some providers keep the person's context in a store that is not HCP's alone: a VTA's agent memory, say, which the person's agents write under keys such as `user/timezone` and `project/house-move`, in contexts of their own. Such a provider needs to know which context is the one the person shares through HCP, and what category each item belongs to, since an item written by an agent carries a key but no category. This task sets both: a list of **sources**, each a context of the store with a **prefix map** from key prefixes to categories, prefixes to exclude, and a default category.

HCP Core defines no such operation, so this task declares no `carries`. It is a member of the HCP family ([SPEC §9.4](/SPEC.md#94-carried-protocols)). [`hcp/context-sources/get`](../../get/0.1/spec.md) reads the setting back.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

HCP 2.0-draft-3 is itself a draft, and its editors have not published or endorsed this task ([SPEC §6.5](/SPEC.md#65-private-and-unpublished-trust-task-specifications)). This family is a proposal to them. HCP's text is © its authors under CC BY 4.0; this specification was written from that text, with attribution, and where it differs from the HCP text, the HCP text governs.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here. A provider advertises the task through [`trust-task-discovery`](../../../../trust-task-discovery/0.5/spec.md), and **MUST NOT** claim it in its HCP `conformsTo`, *pending HCP confirmation* ([question 1](#pending-hcp-confirmation)).

A provider serves this task only where its store is organised in contexts and keys, as the definitions below describe. A provider whose store holds HCP entries alone has nothing to set, and does not serve it.

## Authorization

The authority is **the person's own act, through their Management Client**. The provider authenticates the request's `issuer` VID by the request's REQUIRED `proof`, and **MUST** refuse it with `permissionDenied`, with one fixed `message` ([SPEC §8.2.1](/SPEC.md#821-what-a-message-may-not-say)), unless that VID is the **Management Client in effect**, as [`hcp/management-client/set`](../../../management-client/set/0.1/spec.md#choosing-the-management-client) chooses it. Where none is in effect, every request is refused so. An administrator that is not the Management Client in effect, a Context Client and an agent writing the store are all refused.

The setting decides what HCP clients can be granted, so it is the person's to make, as a grant's approval is (HCP 6.1.6), *pending HCP confirmation* ([question 79](#pending-hcp-confirmation)). This version names no person in the request, so it is for a provider that serves one, as `hcp/management-client/set` is ([question 74](#pending-hcp-confirmation)).

## Definitions

- **Management Client**, **Context Client**, **HCP Provider**, **entry** and **category** have their HCP 2.0-draft-3 meanings. **Management Client in effect** is as [`hcp/management-client/set`](../../../management-client/set/0.1/spec.md#definitions) defines it.
- **Store**: the provider's own store of the person's items, organised in **contexts**, each holding **items** addressed by a **key**, a string. A VTA's agent memory (`vta/memory/*`) is one such store.
- **Source**: a context of the store that is part of the person's HCP context, with its **prefix map**: an ordered list of `{prefix, category}` rows, a list of **excluded prefixes**, and a **default category**.
- **Setting**: the list of sources in effect. Empty when none is set.
- **Provider exclusions**: key prefixes the provider always keeps out of the person's HCP context, in every source, whatever the setting says; for example, the prefix under which the provider's own software stores items that are not the person's context to share. They are the provider's configuration, not part of the setting, and [`hcp/context-sources/get`](../../get/0.1/spec.md#response) reports them as `providerExcludedPrefixes`. A provider with none has an empty list.
- An item **is an entry** while its context is a source and its key begins with none of that source's excluded prefixes and none of the provider exclusions.

### Parties

| Role | Trust Task member |
|---|---|
| Management Client in effect | `issuer` of the request, `recipient` of the response |
| HCP Provider | `recipient` of the request, `issuer` of the response |

## Request

The payload is the top-level schema in [`payload.schema.json`](payload.schema.json):

- `sources` (REQUIRED): the setting in full, replacing the one in effect. Each source, [`ContextSource`](../../../_shared/0.2/context-source.schema.json), has:
  - `contextId` (REQUIRED): the context;
  - `prefixes` (REQUIRED): the prefix map, in order, possibly empty;
  - `excludedPrefixes` (OPTIONAL): prefixes whose items are never entries. The provider exclusions apply whether or not they are listed here, so a source need not repeat them; one that does is accepted, and is recorded and returned as sent;
  - `defaultCategory` (REQUIRED): the category of an item no mapped or excluded prefix covers.

  This version admits **at most one source**. The member is a list so that a later version can admit a second, a work context beside a personal one, without a wire change. An empty list clears the setting.

### The person shares their "General" memories

```json
{
  "id": "urn:uuid:3c8e1f27-9a4d-4b6e-8f13-5d2a7c9e0b41",
  "type": "https://trusttasks.org/spec/hcp/context-sources/set/0.1#request",
  "issuer": "did:web:wallet.person.example",
  "recipient": "did:web:context.provider.example",
  "issuedAt": "2026-12-05T10:00:00Z",
  "threadId": "urn:uuid:8f2b6d14-1c7e-4a39-b5d0-6e9a3f2c7b58",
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
    ]
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-12-05T10:00:00Z",
    "verificationMethod": "did:web:wallet.person.example#key-1",
    "proofPurpose": "authentication",
    "proofValue": "z3Kq7fWm2YtNc8HbR1eLs4pXa9uMgTz6oVdJi2xQ5yUvE7hC3bSw8kP4jLnG1qZ6nU9vYe2XsRa7KuMhDf5BiWo1n"
  }
}
```

## Response

The payload is the sub-schema reachable via `$anchor: "response"` in [`payload.schema.json`](payload.schema.json): `sources`, the setting in effect after the request, as recorded; `changed`, false where the request named the setting already in effect; and `previous`, the contexts that left the setting, where any did. Failures use `trust-task-error` (see [Errors](#errors)).

### Set

```json
{
  "id": "urn:uuid:9d4a2e71-6b3c-4f8e-a1c5-7e0b2d9f4a63",
  "type": "https://trusttasks.org/spec/hcp/context-sources/set/0.1#response",
  "issuer": "did:web:context.provider.example",
  "recipient": "did:web:wallet.person.example",
  "issuedAt": "2026-12-05T10:00:01Z",
  "threadId": "urn:uuid:8f2b6d14-1c7e-4a39-b5d0-6e9a3f2c7b58",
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
    "changed": true
  }
}
```

## Checks

Before changing anything, the provider checks the request in this order, and refuses the first failure, changing nothing:

1. More sources than it accepts: `hcp/context-sources/set:tooManySources`, with `details.maxSources` (1 in this version).
2. A `contextId` it does not hold for the person: `hcp/context-sources/set:unknownContext`.
3. A source whose map cannot be applied: `hcp/context-sources/set:invalidMap`, with the reason:
   - `duplicatePrefix`: a prefix appears twice in `prefixes`;
   - `prefixExcluded`: a mapped prefix begins with an excluded prefix of the source, or with a provider exclusion, so it could never apply; `details.excludedBy` says which (`provider` where both);
   - `fallbackExcluded`: the fallback key prefix `hcp/` (see [Classifying items](#classifying-items)) begins with an excluded prefix of the source.
4. A mapped or default category it does not accept: `hcp/context-sources/set:categoryNotAccepted`. The provider accepts the categories it serves under its own policy, of HCP's registry or custom (HCP 4.5).

A prefix that is a proper prefix of another mapped one is valid: the longer one wins for the keys it covers. So is a mapped prefix that an excluded prefix, of the source or the provider, begins with (a map of `user/` beside an exclusion of `user/secrets/`): the exclusion takes out the keys it covers, and the mapping applies to the rest.

### The provider exclusions and the fallback prefix

`fallbackExcluded` is the person's mistake to correct, so it is refused. A provider exclusion that `hcp/` began with would make every setting fail, for a fault the person cannot correct, so a provider **MUST NOT** hold one: no provider exclusion is `hcp/` or a prefix of it. `fallbackExcluded` therefore always names an exclusion of the source, and its `details.excludedBy` is `source`. A provider exclusion that begins with `hcp/` and is longer than it (`hcp/internal/`) is allowed. The provider **MUST NOT** give an entry created through HCP a key that begins with a provider exclusion.

## Classifying items

The provider classifies an item of a source when it **becomes an entry**: when it is written there while the context is a source, or, for an item already there, when its context joins the setting or its key leaves an excluded prefix.

1. An item whose key begins with an excluded prefix of its source, or with a provider exclusion, is not an entry.
2. Otherwise its category is that of the **longest** mapped prefix its key begins with, compared byte for byte over the UTF-8 encoding; or the default category where none matches. The order of `prefixes` does not decide this.
3. The category is recorded with the entry. A later change to the map **MUST NOT** reclassify an entry the provider has already classified: the person changes an entry's categories through `hcp/entries/set-categories`, and a map change classifies only items that become entries after it.

An entry **created through HCP** (`hcp/entries/create`) carries its categories and needs a key. The provider gives it the key `<prefix><entryId>`, where `<prefix>` is the **first** row of `prefixes`, in order, mapped to the entry's first category, so that it lists beside items like it; or `hcp/` where no row maps that category. Where several sources are in effect, a later version says which one a created entry goes to; in this version there is one.

An item written outside HCP is classified by the person's map and is otherwise as its writer left it. Whether it is disclosed, and with which declaration type, is the provider's to decide from who wrote it, as HCP requires (HCP 3.7, 15.1); this task changes neither.

## Changing the setting

1. **Same setting.** Where `sources` equals the setting in effect, the provider changes nothing and answers with `changed: false`.
2. **A context leaves.** Every item of a context that was a source and is not one now stops being an entry: queries, reads and exports no longer return it, and a grant no longer reaches it. The provider **MUST NOT** delete anything because of it: the items, their versions, and whatever the provider keeps for each entry (its categories, provenance, confirmation and narrowing) all stay. Disclosures already made of such an entry keep their audit records. The response names the context in `previous`.
3. **A context joins.** Every item of the context not under an excluded prefix, the source's or the provider's, becomes an entry. An item that was an entry before, under an earlier setting, is restored with what the provider kept for it, its categories included; the rest are classified as [Classifying items](#classifying-items) says. **Moving back restores**: setting A, then B, then A again leaves A's entries as they were.
4. **The map changes within a source.** A newly excluded prefix takes its items out of HCP as a context leaving does, and removing it brings them back as a context joining does. A changed mapping classifies only items that become entries after the change (rule 3 of [Classifying items](#classifying-items)).
5. **The provider exclusions change.** They are the provider's configuration, and a provider changes them outside this task. A prefix the provider adds takes its items out of HCP as a context leaving does, nothing deleted, and one it removes brings them back as a context joining does, unless the source excludes them. A setting in effect stays recorded as it was set even where a mapped prefix now begins with a provider exclusion: that mapping no longer applies, `hcp/context-sources/get` shows both, and a later request that names that mapping is refused with `prefixExcluded`. The provider **SHOULD** tell the person's Management Client when its exclusions change, by whatever means it has.
6. **Cleared.** An empty `sources` takes every context out, as rule 2. The provider then holds no entries: a query returns none, and `hcp/entries/create` has nowhere to put one, so the provider refuses it with `permissionDenied`, as it refuses a write it cannot carry out for the person.

A provider **MUST** apply a change atomically: no HCP request it answers sees part of the old setting and part of the new one.

## Errors

| Condition | Trust Task error |
|---|---|
| The payload fails the schema | `malformedRequest` |
| The `issuer` is not the Management Client in effect, or none is in effect | `permissionDenied`, with one fixed `message` whatever the reason ([SPEC §8.2.1](/SPEC.md#821-what-a-message-may-not-say)) |
| More sources than the provider accepts | `hcp/context-sources/set:tooManySources`, `retryable: false`, with `details.maxSources` |
| A context the provider does not hold for the person | `hcp/context-sources/set:unknownContext`, `retryable: false`, with `details.contextId` |
| A prefix map that cannot be applied | `hcp/context-sources/set:invalidMap`, `retryable: false`, with `details.contextId`, `reason` and `prefix`, and for an excluded prefix `excludedPrefix` and `excludedBy` |
| A category the provider does not accept | `hcp/context-sources/set:categoryNotAccepted`, `retryable: false`, with `details.category` |
| Throttling | `unavailable` with `retryAfter` |

`unknownContext` is sent only to the Management Client in effect, which acts for the person whose contexts they are, so it discloses nothing the person does not know. `hcp:invalidToken` does not arise: the request carries no token.

## Repeated requests

A re-delivered document with the same `id` and content is absorbed by [SPEC §7.2 item 11](/SPEC.md#72-consumer-requirements) and answered with the original response. A new document naming the setting in effect changes nothing (rule 1 of [Changing the setting](#changing-the-setting)).

## Pending HCP confirmation

HCP 2.0-draft-3 leaves the following points open. This specification takes the reading stated for each, and will follow the HCP editors' answer when they give one. The question numbers are those of [the list of questions put to the editors](../../../_shared/0.1/QUESTIONS.md).

- **Question 1 — conformance claims.** A provider **MUST NOT** claim this task in its HCP `conformsTo`.
- **Question 74 — which Management Client is asked.** The Management Client in effect is the one `hcp/management-client/set` chooses, and only it may set the sources.
- **Question 79 — the person's HCP context over a wider store.** A provider whose store holds more than the person shares may expose part of it as HCP entries, chosen by the person; items leave and rejoin HCP with that choice, without being withdrawn or deleted.
- **Question 80 — classifying items written outside HCP.** An item written to a source outside HCP takes its category from the person's prefix map when it becomes an entry, and keeps it until the person changes it.
- **Question 81 — prefixes the provider always excludes.** A provider may keep key prefixes out of the person's HCP context whatever the setting says; the person's setting can narrow what HCP sees further, never widen it past them.

## What HCP requires that a document cannot express

- That the Management Client acts for the Authorizing Principal who enrolled it (HCP 3.2.3).
- That an entry's provenance records who stated it, whatever the map says (HCP 3.7).

## Security & Privacy

### Data carried

The request carries context identifiers of the person's own store, key prefixes and categories; the response repeats them. Key prefixes are chosen by the person's apps and can be descriptive, so they are as private as the categories they map to. Neither carries an item, a key, a value or a token. A producer **MUST NOT** put a token in `ext`.

### Who decides what HCP can see

The setting decides which items HCP clients can be granted, so only the Management Client in effect may change it. An agent that writes the store, an administrator, and a Context Client cannot: an agent could otherwise move its own writings into what clients are granted, or the person's items out of it. The provider exclusions are a floor the person's setting cannot lower: a mistaken setting, a default category that would cover everything, or an empty `excludedPrefixes` still leaves the items under them out of HCP. A provider that stores, in the same contexts, items that are not the person's context to share (credentials an app handed over, or the provider's own records) **SHOULD** keep them under a prefix it excludes, so that no setting can make them entries. A source changes which items a grant reaches, never what a grant allows: a grant's categories, actions and purposes, standing rules and the person's narrowing apply to every entry as before.

### Correlation

The context identifiers and prefixes are the person's own; nothing joins them to another provider. `threadId` **SHOULD** be fresh per request.

### Retention

The provider keeps the setting, and the signed request that set it, until it is replaced. It **SHOULD** keep a record of each change, with the request and the contexts that left, as the person's record of what HCP could see, and when. Nothing is deleted because a context leaves the setting.

### Consent/purpose

Setting a source is not consent to any disclosure: an entry is disclosed only under a grant the person approved. The data in the document is used only to choose and classify the person's HCP entries ([SPEC §7.3 item 13](/SPEC.md#73-specification-requirements)).
