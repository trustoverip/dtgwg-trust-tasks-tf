---
slug: persona/binding/get
version: "1.2"
extends: "1.1"
title: Persona Binding — Get
summary: An application in a context learns whether a persona has a profile bound and what the holder calls it, and never what it contains.
status: draft
targetFrameworkVersion: "0.7.0"
category: identity
keywords: [persona, binding, context, least-disclosure]
authors:
  - Glenn Gore (https://github.com/stormer78)
parties:
  - role: Application
    requirement: REQUIRED
    member: issuer
  - role: Agent
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: REQUIRED
  rationale: The response names the holder's composition, so the agent must attribute the request to a key rather than to the session it arrived on, and an audit record must be able to say which application asked.
issuedAtRequirement:
  requirement: OPTIONAL
  rationale: A read has no durable effect and no ordering hazard.
sideEffects:
  level: none
  rationale: Reads only.
exposure:
  discloses: metadata
  ingests: none
  actsAsSubject: false
errorCodes: []
---

## Abstract

**Persona Binding — Get** is the first of the two things an application inside a
context is permitted to do with the holder's identity, and its shape is the whole
point.

An application legitimately needs to know **which identity is in use** — to show
"signed in as Work", to decide whether to prompt. It does not need the contents to
do that. So the response carries whether a profile is bound, the holder's label
for it, an identifier the caller cannot resolve, and a **count** of available
claims. It carries no values.

The other permitted verb is to request a disclosure, where the holder sees a
preview and decides. Between them those two exhaust what a context-scoped caller
can obtain, and the consequence is worth stating plainly: **being inside a context
confers no privilege over identity data. An application in a context is a
verifier, and takes the same path as a stranger's web page.** There is no trusted
insider tier, which is fortunate, because that tier is where this class of defect
lives in every system that has one.

## Status of this Document

This is a **draft** *Trust Task specification* per [SPEC.md §5.3](/SPEC.md#53-maturity-levels); the schema **MAY** change without notice. Feedback via the [issue tracker](https://github.com/trustoverip/dtgwg-trust-tasks-tf/issues).

## Changes from 1.1

- `personaDid` admits up to 8,192 characters (was 4,096), so a party identified by a post-quantum `did:peer:2` (Ed25519, X25519, ML-DSA-87, ML-KEM-1024 and X-Wing keys with DIDComm and TSP services, about 7,740 characters) fits: the bound the registry sets for every DID member.
- `targetFrameworkVersion` is 0.7.0 (was 0.6.0).
- Nothing else changes. A larger maximum only loosens a bound, so every 1.1 document is a 1.2 document and this version declares `extends: "1.1"`.

## Changes from 1.0 to 1.1

- `personaDid` admits up to 4,096 characters (was 2,048), so a persona identified by an ML-DSA-65 or ML-DSA-87 `did:key` (up to 3,552 characters) fits: the bound the registry sets for every DID member.
- Request and `#response` examples.
- Nothing else changes. A larger maximum only loosens a bound, so every 1.0 document is a 1.1 document and this version declares `extends: "1.0"`.

## Conformance

[[RFC2119]](https://www.rfc-editor.org/rfc/rfc2119) and [[RFC8174]](https://www.rfc-editor.org/rfc/rfc8174) key-word conventions apply.

A conforming **producer** **MUST** emit a *Trust Task document* whose `type` is
`https://trusttasks.org/spec/persona/binding/get/1.2`, populate
`payload.contextId` and `payload.personaDid`, and include a `proof` per
[SPEC.md §4.7](/SPEC.md#47-proof).

A conforming **maintainer** **MUST**:

1. Confine the caller to its own context: a caller scoped to context A **MUST NOT** learn about a binding in context B.
2. Return `bound: false` as an ordinary success for a persona with no profile — it is a normal state, not an error.
3. **MUST NOT** return any claim value, any attribute identifier, or any indication of what the profile contains beyond `claimCount`.
4. **MUST NOT** allow `profileId` to be used by a context-scoped caller to read the profile: profile reads are holder-authorized, and the identifier is returned for correlation with a later disclosure, not for dereferencing.

## Authorization

**Context-scoped**, and confined to the caller's own context. This is one of the
two context-callable tasks in the family.

It is safe to expose precisely because of what it withholds. The identifier it
returns is inert to the caller — `persona/profile/get` refuses a context-scoped
session — so the response is a statement about *arrangement*, not about content.

## Request

The context and the persona.

### Example

An application in the `ctx-climbing` context asks whether a face is worn there.

```json
{
  "id": "urn:uuid:7b2e4c1a-3f5d-4e6a-9b8c-598993341380",
  "type": "https://trusttasks.org/spec/persona/binding/get/1.2",
  "issuer": "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK",
  "recipient": "did:web:agent.alice.example",
  "issuedAt": "2026-10-18T09:00:00Z",
  "payload": {
    "contextId": "ctx-climbing",
    "personaDid": "did:peer:2.Ez6LSghwSE437wnDE1pt3X6hVDUQzSjsHzinpX3XFvMjRAm7y"
  }
}
```

## Response

Whether bound; the label, identifier, claim count and time when it is.

### Example

The agent answers that a face is bound, with the label the holder chose for this context and nothing it contains.

```json
{
  "id": "urn:uuid:7b2e4c1a-3f5d-4e6a-9b8c-598993341381",
  "type": "https://trusttasks.org/spec/persona/binding/get/1.2#response",
  "threadId": "urn:uuid:7b2e4c1a-3f5d-4e6a-9b8c-598993341380",
  "issuer": "did:web:agent.alice.example",
  "recipient": "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK",
  "issuedAt": "2026-10-18T09:00:01Z",
  "payload": {
    "contextId": "ctx-climbing",
    "personaDid": "did:peer:2.Ez6LSghwSE437wnDE1pt3X6hVDUQzSjsHzinpX3XFvMjRAm7y",
    "bound": true,
    "profileId": "01JA8Z3Q4R5S6T7V8W9X0Y1Z2A",
    "label": "Climbing",
    "claimCount": 3,
    "boundAt": "2026-10-12T18:30:00Z"
  }
}
```

## Security & Privacy

### Data carried

The request carries identifiers. The response carries the holder's **label** for
a composition — their own words, which may themselves be revealing ("Job hunting")
— and a count. It carries no values.

The smallest response that answers the task is `bound`. `label` and
`claimCount` are affordances for rendering; a producer **MUST NOT** treat the
absence of either as an error.

`profileName` is the holder's **own** name for the face, and a maintainer **MUST**
omit it unless the caller is holder-authorized. It used to be returned to any
caller in the context, on the reasoning that a name "reveals none of" the
composition. The name is the revealing part: it is the holder's filing, and
binding a face to a persona is not consent to tell a context what they call it.
The holder chooses what a context may call the face with `label` on
[persona/binding/set](../../set/1.0/spec.md).

### Correlation

The response tells an application which of the holder's identities is in use in
its context. Across two contexts, two cooperating applications comparing
`profileId` would learn that the same composition backs both personas — which is
a real correlation channel and the reason `profileId` is an opaque identifier
rather than anything derivable, and the reason the holder is warned at bind time
when a profile is bound twice.

Nothing here reveals the holder's other contexts, other personas, or the pool.

### Retention

A point-in-time view with no evidentiary value. An application **MAY** cache
`bound` and `label` for a session's UI and **SHOULD** discard them after,
since a binding can be cleared at any time and a stale cache would show an
identity that is no longer in use.

### Consent/purpose

The purpose is orientation: an application shows the holder which identity it is
operating as. It is deliberately not a data-access path — the disclosure tasks
are that, and they run through a preview the holder sees.

What gate a producer places in front of the disclosure this read precedes is the
consumer's policy and is deliberately not specified here.
