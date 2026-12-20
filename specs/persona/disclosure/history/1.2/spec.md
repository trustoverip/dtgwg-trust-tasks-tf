---
slug: persona/disclosure/history
version: "1.2"
extends: "1.1"
title: Persona Disclosure — History
summary: What the holder has shared, with whom and when — and which contexts a given attribute has reached, which is the account the agent-scoped pool owes them.
status: draft
targetFrameworkVersion: "0.7.0"
category: identity
keywords: [persona, privacy, correlation]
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
  rationale: The response is the complete record of the holder's disclosures across every context, which is the single most revealing document the agent holds about them.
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
errorCodes:
  - code: persona/disclosure/history:cursorInvalid
    meaning: The supplied cursor is unrecognised or expired. A producer restarts the enumeration.
    retryable: false
---

## Abstract

**Persona Disclosure — History** answers *what have I shared, and with whom*.

It also answers a question the design owes the holder. Putting the attribute pool
**above** the context boundary bought a correlation check that can see across
contexts; the debt it incurred is that a holder can no longer tell, by looking at
one context, where a fact has gone. Filtering by `attributeType` settles that —
*where has my home address reached* — and it is the reason this task exists rather
than being folded into an audit log.

Records name claim **types** and never values. The history says what kind of thing
went where; re-storing the values would double the exposure it exists to describe.

`rungs` is positionally aligned with `claimTypes` because the same claim type at
two proof strengths is two very different disclosures, and a holder reviewing what
they have done needs to see which they did.

## Status of this Document

This is a **draft** *Trust Task specification* per [SPEC.md §5.3](/SPEC.md#53-maturity-levels); the schema **MAY** change without notice. Feedback via the [issue tracker](https://github.com/trustoverip/dtgwg-trust-tasks-tf/issues).

## Changes from 1.1

- `verifierDid` admits up to 8,192 characters (was 4,096), so a party identified by a post-quantum `did:peer:2` (Ed25519, X25519, ML-DSA-87, ML-KEM-1024 and X-Wing keys with DIDComm and TSP services, about 7,740 characters) fits: the bound the registry sets for every DID member.
- `targetFrameworkVersion` is 0.7.0 (was 0.6.0).
- Nothing else changes. A larger maximum only loosens a bound, so every 1.1 document is a 1.2 document and this version declares `extends: "1.1"`.

## Changes from 1.0 to 1.1

- `verifierDid` admits up to 4,096 characters (was 2,048), so a verifier identified by an ML-DSA-65 or ML-DSA-87 `did:key` (up to 3,552 characters) fits: the bound the registry sets for every DID member.
- Request and `#response` examples.
- Nothing else changes. A larger maximum only loosens a bound, so every 1.0 document is a 1.1 document and this version declares `extends: "1.0"`.

## Conformance

[[RFC2119]](https://www.rfc-editor.org/rfc/rfc2119) and [[RFC8174]](https://www.rfc-editor.org/rfc/rfc8174) key-word conventions apply.

A conforming **producer** **MUST** emit a *Trust Task document* whose `type` is
`https://trusttasks.org/spec/persona/disclosure/history/1.2` with a `proof` per
[SPEC.md §4.7](/SPEC.md#47-proof), and **MUST NOT** construct or parse a cursor.

A conforming **maintainer** **MUST** reject the document unless the caller is
**holder-authorized and unscoped**; **MUST** return records in a stable order;
**MUST NOT** include claim values; and **MUST NOT** omit or alter a record once
written — the history is append-only, and a disclosure a holder cannot find is a
disclosure they cannot act on.

A conforming maintainer **SHOULD** return `claimCurrency`. It answers the question
a holder has after changing a value — *who still has the old one* — which the
claim types alone cannot: a type says what kind of thing went, not whether what
went is still true. To compute it without storing a value, a maintainer records a
keyed hash of each disclosed value at the moment of disclosure and, at read time,
compares it with the same persona's current projection **in the same context**.
Nothing above the context boundary is read to answer it, and no pool identifier
or version is recorded below it — a store-wide version would tell anyone who can
read the context how much the holder writes. A record made before a maintainer
kept that hash reports `unknown`, never `current`.

## Authorization

**Holder-authorized and unscoped.** A context-scoped caller **MUST** be refused
whatever its role.

Omitting `contextId` queries across every context, which only the holder can do
and which is the whole reason the task sits on this side of the boundary. An
application that could read this would learn every other context the holder
operates in.

## Request

See the payload schema; every member carries its own rationale there.

### Example

The holder asks what has been disclosed to the ticketing verifier.

```json
{
  "id": "urn:uuid:7b2e4c1a-3f5d-4e6a-9b8c-736927511470",
  "type": "https://trusttasks.org/spec/persona/disclosure/history/1.2",
  "issuer": "did:key:z6MkrJVnaZkeFzdQyMZu1cgjg7k1pZZ6pvBQ7XJPt4swbTQ2",
  "recipient": "did:web:agent.alice.example",
  "issuedAt": "2026-10-18T09:00:00Z",
  "payload": {
    "verifierDid": "did:web:tickets.example",
    "since": "2026-10-01T00:00:00Z",
    "limit": 20
  }
}
```

## Response

See the payload schema.

### Example

One disclosure is on record, on the last page.

```json
{
  "id": "urn:uuid:7b2e4c1a-3f5d-4e6a-9b8c-736927511471",
  "type": "https://trusttasks.org/spec/persona/disclosure/history/1.2#response",
  "threadId": "urn:uuid:7b2e4c1a-3f5d-4e6a-9b8c-736927511470",
  "issuer": "did:web:agent.alice.example",
  "recipient": "did:key:z6MkrJVnaZkeFzdQyMZu1cgjg7k1pZZ6pvBQ7XJPt4swbTQ2",
  "issuedAt": "2026-10-18T09:00:01Z",
  "payload": {
    "disclosures": [
      {
        "disclosureId": "01JA9C5D6E7F8G9H0J1K2M3N4P",
        "contextId": "ctx-climbing",
        "verifierDid": "did:web:tickets.example",
        "personaDid": "did:peer:2.Ez6LSghwSE437wnDE1pt3X6hVDUQzSjsHzinpX3XFvMjRAm7y",
        "claimTypes": [
          "name.display",
          "age.over18"
        ],
        "rungs": [
          "whole",
          "predicate"
        ],
        "purpose": "Entry to the bouldering competition",
        "disclosedAt": "2026-10-18T09:12:00Z"
      }
    ]
  }
}
```

## Security & Privacy

### Data carried

The request carries filters. The response carries **the map of the holder's
disclosures**: which personas presented what kinds of claim to which verifiers,
when, and at what proof strength. No values.

This is the most revealing document the agent will produce about the holder —
more so than any single disclosure, because it is the pattern rather than an
instance.

### Correlation

The response correlates the holder's personas to each other by construction: it
is a list of their identities side by side. That is exactly what makes it useful
to the holder and unacceptable to anyone else, and it is why the authorization is
on the scope axis rather than the role axis.

A producer **MUST NOT** transmit a history response anywhere, and **MUST NOT**
retain one.

### Retention

Disclosure records are **permanent and append-only**. A holder asked six months
later to account for what a verifier holds can only answer if the record survived,
and a record that could be edited would be no answer at all.

A maintainer **MUST** retain them for at least as long as any durable credential
minted by a disclosure remains live, since that is the disclosure still capable of
being re-verified.

### Consent/purpose

The purpose is accountability, in the direction that is usually missing: not the
verifier's record of what it received, but the holder's record of what they gave.

The data is the holder's own history returned to them. What gate a producer places
in front of it is the consumer's policy and is deliberately not specified here.
