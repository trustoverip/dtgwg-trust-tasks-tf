---
slug: persona/profile/compose
version: "1.3"
extends: "1.2"
title: Persona Profile — Compose
summary: A holder composes a face for one context at the moment it is asked for, from values typed there and attributes already held, local by default, and may wear it in the same act.
status: draft
targetFrameworkVersion: "0.7.0"
category: identity
keywords:
  - persona
  - profile
  - composition
  - context
authors:
  - Glenn Gore (https://github.com/stormer78)
parties:
  - role: Holder
    requirement: REQUIRED
    member: issuer
  - role: Agent
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: REQUIRED
  rationale: A composed face determines what a persona discloses, and may be worn by the same act. Attribution must survive the transport so an audit record names the key that composed it.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: Compose can bind, and a binding replaced out of order leaves the older face worn — which may disclose more than the newer one was composed to.
sideEffects:
  level: mutating
  rationale: "Creates one face, may create pool attributes for claims the holder chose to share, and may replace the persona's binding in the context. Nothing existing is edited: a pool attribute that already held the value is referenced, not changed."
exposure:
  discloses: metadata
  ingests: personal
  actsAsSubject: false
  rationale: New claims carry personal values in the request. The response returns identifiers, versions and an advisory count; no value, and no other face.
errorCodes:
  - code: persona/profile/compose:unresolvedReference
    meaning: A held claim names an attribute the pool does not hold. The details name the offending `attributeId`s. Nothing is written.
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      required: ["attributeIds"]
      properties:
        attributeIds:
          type: array
          maxItems: 64
          items:
            type: string
  - code: persona/profile/compose:duplicateSlot
    meaning: Two claims carry the same `slot`. The details name the slot. Nothing is written.
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      required: ["slot"]
      properties:
        slot:
          type: string
  - code: persona/profile/compose:noPersonaHere
    meaning: "`wear` was set and the holder has no persona in `contextId`. Nothing is written — a persona is minted first, through the DID-template path."
    retryable: false
  - code: persona/profile/compose:personaAmbiguous
    meaning: "`wear` was set and the holder has several personas in `contextId`. The details name them. Nothing is written."
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      required: ["personaDids"]
      properties:
        personaDids:
          type: array
          maxItems: 256
          items:
            type: string
  - code: persona/profile/compose:wearAndPersona
    meaning: "Both `wear` and `personaDid` were given. They are two ways to say who wears the face; one is needed. Nothing is written."
    retryable: false
  - code: persona/profile/compose:untilNotFuture
    meaning: "`until` is not in the future, or was given without `personaDid`. Nothing is written."
    retryable: false
  - code: persona/profile/compose:labelWithoutPersona
    meaning: A `label` was given without a `personaDid`. A label names the face to the context it is worn in, and a face composed without being worn has no context to name it to. Nothing is written.
    retryable: false
---

## Abstract

**Persona Profile — Compose** makes a face for one context, at the moment the
context asks for one.

That moment matters. An invitation, a join manifest's requested attributes, a
form: arrival in a context is the only time the holder's agent knows what is
actually being asked. Everywhere else a holder composing faces is guessing at
contexts they may one day need. This task is the step a producer offers there —
"here is what they ask; answer with a face you have, or make one now".

**Local by default.** A value typed at this step stays in this face and this
context. It enters no pool, so no other face can come to present it, and no
link between contexts is created by an act the holder took for one context.
Making a value reusable is a choice the holder makes per claim (`share: pool`),
or later, for a value already here, through persona/attribute/promote.

**Where the face lives follows from what it carries.** Every claim local: the
face is context-local, exactly as persona/local/profile/put would have made it.
Any claim pooled or drawn from the pool: the face lives above contexts, because
a face that references the pool cannot live in context-addressable space — and
it is bound into this context when `personaDid` is given. There is no scope
parameter, because a scope a producer can set independently of the claims is a
scope a producer can set wrongly.

## Status of this Document

This is a **draft** *Trust Task specification* per [SPEC.md §5.3](/SPEC.md#53-maturity-levels); the schema **MAY** change without notice. Feedback via the [issue tracker](https://github.com/trustoverip/dtgwg-trust-tasks-tf/issues).

## Changes from 1.2

- `personaDid` admits up to 8,192 characters (was 4,096), so a party identified by a post-quantum `did:peer:2` (Ed25519, X25519, ML-DSA-87, ML-KEM-1024 and X-Wing keys with DIDComm and TSP services, about 7,740 characters) fits: the bound the registry sets for every DID member.
- `targetFrameworkVersion` is 0.7.0 (was 0.6.0).
- Nothing else changes. A larger maximum only loosens a bound, so every 1.2 document is a 1.3 document and this version declares `extends: "1.2"`.

## Changes from 1.1 to 1.2

- `personaDid` admits up to 4,096 characters (was 2,048), so a persona identified by an ML-DSA-65 or ML-DSA-87 `did:key` (up to 3,552 characters) fits: the bound the registry sets for every DID member.
- Request and `#response` examples.
- Nothing else changes. A larger maximum only loosens a bound, so every 1.1 document is a 1.2 document and this version declares `extends: "1.1"`.

## Changes from 1.0 to 1.1

In each item of the response's `pooled` array, **`pooled[].created`**
(boolean, required) is renamed **`pooled[].wasCreated`** — same type, still
required, same meaning: whether this compose created the pool attribute
(`false` when the holder already kept exactly this value).

The registry reserves `created` for a timestamp, so a flag saying whether a
write created the record rather than replacing one is named `wasCreated` on
every create-or-replace task. Nothing else in the payload moves.

Breaking on the wire, released as a `MINOR` increment under
[§5.2](/SPEC.md#52-compatibility-rules)'s `draft` allowance. `1.0` remains
published.

## Conformance

[[RFC2119]](https://www.rfc-editor.org/rfc/rfc2119) and [[RFC8174]](https://www.rfc-editor.org/rfc/rfc8174) key-word conventions apply.

A conforming **producer** **MUST** emit a *Trust Task document* whose `type` is
`https://trusttasks.org/spec/persona/profile/compose/1.3`, populate
`payload.contextId`, `payload.name` and `payload.claims`, and include a `proof`
per [SPEC.md §4.7](/SPEC.md#47-proof).

A conforming producer **SHOULD** run persona/correlation/analyze with each new
value as `candidate` while the holder is still typing, and show what it
reports before sending. That is the warning at the point it can still change the
holder's mind; the `correlation` count on the response arrives after the write.

A conforming producer **SHOULD**, before sending a `share: pool` claim, tell the
holder that the value becomes reusable across their faces.

A conforming **maintainer** **MUST**:

1. Reject the document unless the caller is **holder-authorized and unscoped**.
2. Refuse the whole compose, writing nothing, when any held claim does not resolve (`unresolvedReference`), two claims carry one `slot` (`duplicateSlot`), `label` is given without the face being worn (`labelWithoutPersona`), `until` is in the past or given without the face being worn (`untilNotFuture`), both `wear` and `personaDid` are given (`wearAndPersona`), or `wear` finds no persona or several (`noPersonaHere`, `personaAmbiguous`).
3. Record every new claim as self-asserted.
4. For a `local` claim, carry the value in the face itself and create no pool attribute.
5. For a `pool` claim, reference a **self-asserted** pool attribute whose type and value equal the claim's, creating one only when none exists, and report which in `pooled`. It **MUST NOT** edit an attribute it reuses, and **MUST NOT** reuse one of any other provenance: a credential-backed attribute presents an issuer's attestation and goes stale when the credential does, and a value typed now is neither.
6. Store the face in `contextId`'s local address space when every claim is `local`, and above contexts otherwise, and say which in `scope`.
7. When `wear` is set, find the persona as persona/binding/set does when its `personaDid` is omitted, before writing anything.
8. When a persona is given or found, bind the face to that persona in `contextId` as persona/binding/set (or persona/local/binding/set, for a local face) would, replacing any face the persona wore there, and with its `until` when one is given.
9. Leave no pool attribute it created referenced by nothing when a later step of the same compose fails.

## Authorization

**Holder-authorized and unscoped.** A context-scoped caller **MUST** be refused
whatever its role — even for a compose whose every claim is local, which
persona/local/profile/put already offers to a context-scoped caller. This task
can reach the pool; that one cannot, and the difference is its authorization.

## Request

`claims` is ordered, and the order is display order. A held claim presents the
attribute live; pinning and overriding are persona/profile/put's, on a face that
already exists.

### Example

The holder composes a climbing face from a new display name and wears it in the `ctx-climbing` context.

```json
{
  "id": "urn:uuid:7b2e4c1a-3f5d-4e6a-9b8c-579448092330",
  "type": "https://trusttasks.org/spec/persona/profile/compose/1.3",
  "issuer": "did:key:z6MkrJVnaZkeFzdQyMZu1cgjg7k1pZZ6pvBQ7XJPt4swbTQ2",
  "recipient": "did:web:agent.alice.example",
  "issuedAt": "2026-10-18T09:00:00Z",
  "payload": {
    "contextId": "ctx-climbing",
    "name": "Climbing",
    "claims": [
      {
        "type": "name.display",
        "valueType": "string",
        "value": "Alex"
      }
    ],
    "personaDid": "did:peer:2.Ez6LSghwSE437wnDE1pt3X6hVDUQzSjsHzinpX3XFvMjRAm7y",
    "wear": true,
    "label": "Climbing"
  }
}
```

## Response

`profileId` and `scope` say what was made and where it lives. `pooled` says,
for each shared value, whether an attribute was created or an existing one
reused — the second means this face now shares a value with whatever else
presents it, and a holder is owed that fact. `binding` is present when the face
was worn.

### Example

The face is created in the holder's local store at version 1. No claim was pooled, so `pooled` is absent.

```json
{
  "id": "urn:uuid:7b2e4c1a-3f5d-4e6a-9b8c-579448092331",
  "type": "https://trusttasks.org/spec/persona/profile/compose/1.3#response",
  "threadId": "urn:uuid:7b2e4c1a-3f5d-4e6a-9b8c-579448092330",
  "issuer": "did:web:agent.alice.example",
  "recipient": "did:key:z6MkrJVnaZkeFzdQyMZu1cgjg7k1pZZ6pvBQ7XJPt4swbTQ2",
  "issuedAt": "2026-10-18T09:00:01Z",
  "payload": {
    "profileId": "01JA8Z3Q4R5S6T7V8W9X0Y1Z2A",
    "scope": "local",
    "version": 1
  }
}
```

## Security & Privacy

### Data carried

The request carries personal values in new claims, and identifiers for held
ones. `name` and every `label` are the holder's own words. The response carries
no value.

### Correlation

Local by default is the correlation control. A holder who types the same email
into two contexts' faces is linked by that email whether or not either value
entered the pool — which is why the correlation index covers local values too,
and why a producer checks each value as a candidate before sending. What local
by default prevents is the *silent* link: a value made reusable for one context
turning up in another face the holder composed later.

`share: pool` finding an existing attribute with the same value does not create
the linkage — the holder already typed that value somewhere — but it does make
the two faces draw one fact, so an edit to it changes both. `pooled[].wasCreated:
false` is how the holder learns that.

### Retention

As persona/profile/put. A local face is removed with its context's other
persona data; a pool face is retained until deleted.

### Consent/purpose

Wearing a face is what carries its values into a context. Composing and wearing
in one act is offered because the moment of composition is the moment of need;
a producer **MUST** show the holder what the face will present before sending a
compose that carries `personaDid`.
