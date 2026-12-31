---
slug: vta/memory/get
version: "0.4"
extends: "0.3"
title: VTA Memory — Get
summary: An agent recalls up to 256 named memory items from a VTA context in one round trip, each with its version and the DID that wrote it, and learns which keys hold nothing.
status: draft
targetFrameworkVersion: "0.8.0"
category: ai-agents
keywords:
  - memory
  - agent
  - recall
  - batch-read
  - provenance
authors:
  - Glenn Gore (https://github.com/stormer78)
parties:
  - role: Agent
    requirement: REQUIRED
    member: issuer
    identifierScope: pairwise
  - role: VTA
    requirement: REQUIRED
    member: recipient
proofRequirement:
  request: OPTIONAL
  response: REQUIRED
  rationale: >-
    The request changes no durable state, so the transport's authenticated sender
    is sufficient for it. The response hands the caller stored memory, and the
    SPEC §7.3 item 8 floor for a `discloses: secret` response applies.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: The response returns stored memories, which are secret to their owner; the acceptance window bounds how long a captured request keeps returning them.
sideEffects:
  level: none
  rationale: "Read-only recall of named memory items."
subjectPath: /contextId
exposure:
  discloses: secret
  ingests: metadata
  actsAsSubject: false
  rationale: >-
    The response returns the values of the named items — free text the agent
    wrote — and the DID that wrote each. The request carries only the context and the keys the agent already
    knows.
retention:
  class: exchange
  rationale: The VTA remains the record of the memory; the response is a working copy for the session that asked for it.
errorCodes:
  - code: vta/memory/get:contextForbidden
    meaning: The caller is not permitted to read memory in the named context.
    retryable: false
  - code: vta/memory/get:duplicateKey
    meaning: The `keys` array contains the same key more than once. Refused rather than deduplicated, because a caller that sent a duplicate did not mean to.
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      properties:
        keys:
          type: array
          items:
            type: string
  - code: vta/memory/get:purposeNotGranted
    meaning: The request names a purpose the caller's ACL entry does not grant, or names none under an entry listing more than one. The refusal discloses no memory content and is distinct from `contextForbidden`, which refuses access itself (VTI-ACL-104).
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      required: [purposeNamed]
      properties:
        purposeNamed:
          type: boolean
          description: Whether the request named a purpose. False when it named none under an entry listing more than one.
        purpose:
          type: string
          description: The purpose the request named, when it named one.
related:
  - vta/memory/list
  - vta/memory/put
  - vta/memory/delete
  - vta/app-state/get-many
---

## Abstract

The **VTA Memory — Get** Trust Task recalls named memory items from one VTA
context: the read an agent makes when it knows what it needs. It takes up to
256 keys and answers each one exactly once — found (`items`, with its value and
version), absent (`missing`), or not evaluated because the response reached its
size budget (`deferred`) — so the agent can account for every key it asked
about.

Each returned item names the DID that wrote its current version (`writer`), so
the person's own app can show who saved what. Each also carries its `version`, which the agent passes as
`expectedVersion` to [`vta/memory/put`](../../put/0.3/spec.md) or
[`vta/memory/delete`](../../delete/0.3/spec.md) to make a read-modify-write safe.

Because the request names its keys and the response says which it returned,
this is also the read whose audit record can say exactly which items an agent
saw — the question a principal asks of their agents' memory.

## Status of this Document

This is a **draft** *Trust Task specification* per [SPEC.md §5.3](/SPEC.md#53-maturity-levels); the schema **MAY** change without notice. Feedback via the [issue tracker](https://github.com/trustoverip/dtgwg-trust-tasks-tf/issues).

## Changes from 0.3

- `writer` in the response admits **8,192 characters**, up from 2,048: the longest DID in use, a post-quantum `did:peer:2`, is about 7,740 characters. The items are the `MemoryRecord` of [`vta/_shared/0.14/memory-record`](../../../_shared/0.14/memory-record.schema.json).
- **At 0.3**, a VTA leaves `writer` out of an item whose writer has a longer DID, and answers the rest of the item, and every other item, as before. This is the one exception to item 5 of its [Conformance](../0.3/spec.md#conformance), which asks for the `writer` of each found item. The VTA **MUST NOT** answer null: null says that it holds no record of the writer. A 0.3 reader takes the item's writer as unknown and attributes the item to nobody; a producer that can read 0.4 asks at 0.4 and learns it.
- `extends: "0.3"`: nothing else changes, and the request is the one 0.3 defines.

## Changes from 0.2 to 0.3

- Each item carries **`writer`**, read-only: the DID that made the write that produced its current version (for a tombstone, the delete), as the VTA authenticated it, or null where the VTA holds no record of it. It is defined once, in [`vta/memory/list` 0.4](../../list/0.4/spec.md#the-writer), and the items are the `MemoryRecord` of [`vta/_shared/0.10/memory-record`](../../../_shared/0.10/memory-record.schema.json), the 0.1 record with `writer` added.
- `extends: "0.2"`: a 0.2 consumer reads a 0.3 get as a 0.2 get, ignoring `writer`. The request is unchanged.

## Changes from 0.1 to 0.2

- **`purpose`** (optional) is added to the request: the purpose the caller will use the items it recalls for (VTI-ACL-100 – 110, `MemoryPurpose`).
- **`vta/memory/get:purposeNotGranted`** is new, for a recall made for a purpose the caller's entry does not grant.
- The audit record of every recall carries its purpose.
- `extends: "0.1"`: a 0.1 consumer reads a 0.2 get as a 0.1 get, ignoring `purpose`.

## Conformance

[[RFC2119]](https://www.rfc-editor.org/rfc/rfc2119) and [[RFC8174]](https://www.rfc-editor.org/rfc/rfc8174) key-word conventions apply.

A conforming **producer** (the agent) **MUST**:

1. Emit a *Trust Task document* of type `https://trusttasks.org/spec/vta/memory/get/0.4` with itself as `issuer` and the VTA as `recipient`.
2. Populate `payload.contextId` and `payload.keys`, with no key twice.
3. Re-request the keys in `deferred` if it still needs them.
4. Read an item without `writer` as one whose writer is unknown (null), and never attribute an item to a writer the VTA did not name.

A producer **SHOULD** name the `purpose` it will use what it reads for, and **MUST** name one where its ACL entry lists more than one; it **MUST NOT** expect `any` to grant `modelTraining`.

A conforming **consumer** (the VTA) **MUST**:

1. Validate the document per [SPEC.md §7.2](/SPEC.md#72-consumer-requirements), and sign the response.
2. Refuse with `vta/memory/get:contextForbidden` when the caller lacks read access to memory in `payload.contextId`.
3. Refuse a request naming one key twice with `vta/memory/get:duplicateKey`, listing the duplicates.
4. Place every requested key in exactly one of `items`, `missing` or `deferred`. A key holding a tombstone goes to `missing`, or to `items` as a `deleted: true` record when `includeDeleted` is true. `items` follow the order of `keys`.
5. Return each found item's `value` and `version`, and its `writer` as [`vta/memory/list` 0.5](../../list/0.5/spec.md#the-writer) defines it: the DID it authenticated as the caller of the write that produced that version, never one taken from a request, or null where it holds no record of that writer.
6. When the response would exceed its size budget, stop evaluating and put the remaining keys in `deferred`, rather than refuse the request. At least one key **MUST** be evaluated, since a single item never exceeds the per-item cap of `vta/memory/put`.
7. Treat every recall as **purpose-bound** (VTI-ACL-102): refuse it with `vta/memory/get:purposeNotGranted` where the request names a purpose the caller's ACL entry does not grant, or names none under an entry listing more than one. `any` grants every purpose but `modelTraining` (VTI-ACL-105). Where the entry lists exactly one purpose, a request naming none is read as naming it.
8. Record in the audit record of every recall, served or refused, the purpose it named, or that it named none (VTI-ACL-106).

## Authorization

Authority is **read access to memory in the named context**, the same grant
[`vta/memory/list`](../../list/0.5/spec.md) requires. Naming a key confers
nothing: a caller without read access to the context is refused whichever keys
it names, and is not told which of them exist.

Every recall is **purpose-bound** (VTI-ACL-102): the caller's ACL entry
states what it may use what it reads for (`purposes`), and items are returned
only for a purpose the entry grants. The purpose is the caller's declaration —
the VTA cannot see what the caller does with what it read — and its value is
that it is recorded, at the moment of the read, in an audit record the caller
cannot alter.

## Request

```json
{
  "id": "a06c7b3f-5d99-4e76-a165-8f2d7a1c9e45",
  "type": "https://trusttasks.org/spec/vta/memory/get/0.4",
  "issuer": "did:key:z6MkFinanceAgent",
  "recipient": "did:web:vta.example",
  "issuedAt": "2026-11-09T15:00:00Z",
  "payload": {
    "contextId": "finance",
    "keys": ["preference/invoice-format", "contact/billing", "contact/escalation"]
  }
}
```

## Response

```json
{
  "id": "d5fc7b4b-0a6e-4b5d-8e8f-4a1b9c3d6ea5",
  "type": "https://trusttasks.org/spec/vta/memory/get/0.4#response",
  "issuer": "did:web:vta.example",
  "recipient": "did:key:z6MkFinanceAgent",
  "issuedAt": "2026-11-09T15:00:01Z",
  "threadId": "a06c7b3f-5d99-4e76-a165-8f2d7a1c9e45",
  "payload": {
    "items": [
      {
        "contextId": "finance",
        "key": "preference/invoice-format",
        "version": 55,
        "value": "PDF, one file per invoice",
        "valueBytes": 25,
        "deleted": false,
        "createdAt": "2026-11-09T13:30:00Z",
        "updatedAt": "2026-11-09T13:30:00Z",
        "writer": "did:key:z6MkFinanceAgent"
      }
    ],
    "missing": ["contact/billing", "contact/escalation"]
  }
}
```

`contact/billing` holds a tombstone and is reported missing because
`includeDeleted` was not set.

## Security & Privacy

**`missing` answers a question about existence.** It tells a caller with read
access which keys hold nothing — which that caller could learn from
`vta/memory/list` anyway. It is never sent to a caller without read access,
which is refused before any key is looked up.

### Data carried

The request carries the context and up to 256 keys the agent already knows. The
response carries the values of the items found and the DID that wrote each, and
the keys of those absent or deferred. A writer's DID tells the caller which other
identities write the context, as `vta/memory/list` 0.5 says.

### Correlation

A get names exactly what the agent was interested in, which a list does not, so
a VTA's record of gets is a sharper account of an agent's attention than its
record of lists. That is intended — it is what makes the audit below useful —
and is a reason to keep that record on the principal's side.

### Retention

The VTA keeps nothing new because of a get. **Audit.** A VTA **SHOULD** record
each get with the requesting DID, the context, and the keys in `items` — the
keys actually returned, not those requested, and never a `deferred` key, which
was not read — so that "which agent saw what" can be answered per item. It
**SHOULD NOT** copy values into the audit trail.

### Consent/purpose

The purpose is recall inside one context. A VTA **MUST NOT** return an item
written in one context to a caller scoped to another.
