---
slug: vrc/relationships/propose
version: "0.2"
title: VRC Relationships — Propose
summary: One person proposes a peer-to-peer relationship to another, naming the pairwise DID they will use for it; the counterparty accepts or declines, and says whether the exchange will be witnessed. Opens the relationship exchange every later document of the exchange threads to.
status: draft
targetFrameworkVersion: "0.7.0"
category: credentials
keywords:
  - vrc
  - relationship
  - peer-to-peer
  - handshake
authors:
  - Alberto L (https://github.com/albertoleon7794)
parties:
  - role: proposing party
    requirement: REQUIRED
    member: issuer
  - role: counterparty
    requirement: REQUIRED
    member: recipient
proofRequirement:
  request: OPTIONAL
  response: OPTIONAL
  rationale: >-
    Both documents are consumed inside the exchange by the connected peer and
    retained by nobody else; the transport's authcrypt supplies sender
    authentication per SPEC.md §4.7.1, and no third party ever evaluates
    these documents — the exchange's durable artifacts are the credentials
    delivered by vrc/relationships/issue, which carry their own proofs.
sideEffects:
  level: none
  rationale: "Nothing is persisted by proposing or accepting; state changes only when vrc/relationships/issue delivers credentials."
exposure:
  discloses: metadata
  actsAsSubject: false
related:
  - vrc/relationships/issue
  - witness/session
---

## Abstract

Two people establish a **peer-to-peer relationship**: each will issue the other
a Verifiable Relationship Credential under pairwise relationship DIDs. This
specification opens that exchange — the proposing party names the relationship
DID it will use and whether it requests a witnessed exchange; the counterparty
accepts (naming its own relationship DID) or declines.

This is the peer-to-peer sibling of the community-mediated
[`vtc/relationships/request`](../../../../vtc/relationships/request/0.2/spec.md):
that specification obtains one credential from a community member; this
exchange is **mutual** (both parties issue, via
[`vrc/relationships/issue`](../../issue/0.1/spec.md)) and optionally
**witnessed** (via [`witness/session`](../../../../witness/session/0.2/spec.md)).

## The exchange this document opens

The `id` of a `propose` document names the relationship exchange: every later
document of the exchange — the acceptance, both `issue` legs — carries it as
`threadId` per [SPEC.md §4.9](/SPEC.md#49-the-threadid-member).
Where the exchange is witnessed, each party's witness session is a **separate,
nested exchange**: its documents carry their own `threadId` and name this
exchange via `parentThreadId`
([§4.9.2](/SPEC.md#492-the-parentthreadid-member)). No document
of *this* specification references a session — witnessing is additive, never a
precondition, and a party that never opens one still completes the exchange.

## Conformance

A conforming **proposing party** (`issuer`):

1. Emits a document whose `type` is `https://trusttasks.org/spec/vrc/relationships/propose/0.2`, addressed to the counterparty.
2. Sets `relationshipDid` to the pairwise DID it will use for this relationship — a DID minted for this relationship, not a long-term identifier.
3. **MAY** set `witnessed: true` to ask that the exchange be witnessed. Which witness, and on what terms, is settled under the `witness/*` specifications; this member settles only whether the parties are proceeding on that basis.

A conforming **counterparty** (`recipient`):

1. Applies the [SPEC.md §7.2](/SPEC.md#72-consumer-requirements) pipeline.
2. On accepting, returns a `#response` with `accept: true` and its own `relationshipDid`.
3. Sets `witnessed: true` on that response where it agrees the exchange will be witnessed. An acceptance **silent** on `witnessed` accepts an **unwitnessed** exchange, whatever the proposal asked for; a counterparty unwilling to proceed unwitnessed **MUST** decline rather than accept, since this specification defines no renegotiation.
4. On declining, returns a `#response` with `accept: false`, no `relationshipDid` and no `witnessed`, and **MAY** include a short `reason`. Whether to enter the relationship is the decision this task exists to produce, so a decline is the success response, not an error ([SPEC.md §8](/SPEC.md#8-error-responses), *A decision is not a failure*).

## Changes from 0.1

- **A decline is `accept: false`.** 0.1 answered a decline with the error `declined`, citing the grounds `vtc/relationships/request` 0.2 gave. Both are now answered in the response (trustoverip/dtgwg-trust-tasks-spec#37, and `vtc/relationships/request` 0.3). 0.2 drops the code. `accept` is `true` or `false`, `relationshipDid` is required only when `accept` is `true`, and a decline may carry a short `reason`.
- The Security & Privacy section has the four sub-headings, and the request and responses are given as complete examples.

`0.1` remains published. A proposing party **SHOULD** read a 0.1 counterparty's `declined` error as the decline it now is.

## Request

```json
{
  "id": "urn:uuid:8e1f2a3b-4c5d-4e6f-9a0b-1c2d3e4f5a01",
  "type": "https://trusttasks.org/spec/vrc/relationships/propose/0.2",
  "issuer": "did:peer:2.Ez6LSalice",
  "recipient": "did:peer:2.Ez6LSbob",
  "issuedAt": "2026-12-17T09:00:00Z",
  "payload": {
    "relationshipDid": "did:peer:2.Ez6LSaliceForBob",
    "witnessed": true
  }
}
```

## Response

### Accepted, witnessed

```json
{
  "id": "urn:uuid:8e1f2a3b-4c5d-4e6f-9a0b-1c2d3e4f5a02",
  "type": "https://trusttasks.org/spec/vrc/relationships/propose/0.2#response",
  "threadId": "urn:uuid:8e1f2a3b-4c5d-4e6f-9a0b-1c2d3e4f5a01",
  "issuer": "did:peer:2.Ez6LSbob",
  "recipient": "did:peer:2.Ez6LSalice",
  "issuedAt": "2026-12-17T09:01:00Z",
  "payload": {
    "accept": true,
    "relationshipDid": "did:peer:2.Ez6LSbobForAlice",
    "witnessed": true
  }
}
```

### Declined

```json
{
  "id": "urn:uuid:8e1f2a3b-4c5d-4e6f-9a0b-1c2d3e4f5a03",
  "type": "https://trusttasks.org/spec/vrc/relationships/propose/0.2#response",
  "threadId": "urn:uuid:8e1f2a3b-4c5d-4e6f-9a0b-1c2d3e4f5a01",
  "issuer": "did:peer:2.Ez6LSbob",
  "recipient": "did:peer:2.Ez6LSalice",
  "issuedAt": "2026-12-17T09:01:00Z",
  "payload": {
    "accept": false
  }
}
```

## Security & Privacy

### Data carried

The proposal carries the proposing party's pairwise `relationshipDid`, whether it asks for a witnessed exchange, and an optional `reason`. An acceptance carries the counterparty's pairwise `relationshipDid` and its answer on witnessing. A decline carries `accept: false` and, optionally, a short `reason`: free text reaching the proposing party, which a counterparty **SHOULD** keep to what it is willing to have quoted back, and **MAY** leave out, since a decline owes no reason.

**Relationship DIDs are pairwise by design.** The values exchanged here are
minted for this relationship; carrying a long-term DID in `relationshipDid`
would make every later presentation of the resulting credentials linkable.
`exposure.discloses` is `metadata` because even the pairwise DIDs are
correlation handles between these two parties.

### Correlation

Each relationship DID correlates only this relationship, between these two parties. A decline sends no relationship DID, so a declined proposal leaves the proposing party nothing it can link to the counterparty beyond the DID it addressed. The exchange's `id` threads every later document, including any witness session nested under it.

### Retention

Nothing is persisted by proposing, accepting or declining (`sideEffects: none`). The durable artifacts are the credentials `vrc/relationships/issue` delivers. A party **SHOULD NOT** keep a declined proposal's `reason` beyond the exchange.

### Consent/purpose

**Acceptance is not issuance.** An `accept: true` response commits nobody: no
credential exists until `vrc/relationships/issue` delivers one, and either
party may still walk away. Consumers **MUST NOT** treat an accepted proposal
as evidence a relationship was established — that is what the credentials,
and where applicable the witness sessions' evidence, are for.

**Witnessing is agreed, not assumed.** `witnessed` on the request is a request;
`witnessed` on the response is the answer. Treating the request as settling it
lets one party believe an exchange was observed when the other never opened a
session — and the resulting credentials carry no witness evidence to contradict
the belief. This is why silence resolves to *unwitnessed*: the failure mode of
under-claiming is a party who asks again, and of over-claiming is a relationship
recorded as witnessed that nobody witnessed.
