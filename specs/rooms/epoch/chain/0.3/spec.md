---
slug: rooms/epoch/chain
version: "0.3"
title: "Rooms Epoch Chain"
summary: "A member fetches a room's epoch key chain from its host, so records sealed before they joined can still be opened — and learns the room's epoch floor, with the room's own authority for it, below which nothing may be kept."
status: draft
targetFrameworkVersion: "0.6.0"
category: ai-agents
# keywords and authors are OPTIONAL, and omitted here on purpose: the build derives
# keywords from the slug segments + category, and authors from CODEOWNERS (falling
# back to this folder's git history). Declare them only where the derivation would
# be wrong — a term a searcher would use that appears nowhere in the slug, or an
# editor who is not this slug's CODEOWNER.
#   keywords: [rooms, epoch, chain, a-term-a-searcher-would-use]
#   authors:
#     - Your Name (https://github.com/your-handle)
parties:
  - role: Member
    requirement: REQUIRED
    member: issuer
    identifierScope: pairwise
  - role: Host
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: REQUIRED
  rationale: >-
    The request carries an authority presentation, and a presentation names what may be done rather than who is doing it. Without a proof binding the request to the party that signed it, an observed presentation is a bearer token and whoever captures one inherits the room's history.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: "A read presentation is time-bounded, and accepting a stale one would hand a room's whole history to a party whose grant has since lapsed — the one read where that mistake is not recoverable by revoking anything, because the keys have already travelled."
sideEffects:
  level: none
  rationale: >-
    A read. The chain is written by `rooms/epoch/mint`, one rung at a time, and nothing here changes what a host holds.
exposure:
  discloses: metadata
  ingests: none
  actsAsSubject: false
  rationale: >-
    The response is ciphertext under keys no host holds, so it discloses the number of epochs a room has had and, once pruned, the room's epoch floor — and the room's epoch number already disclosed the first. What the request discloses is the ordinary cost of any room read: that a member acted, and on a disclosing tier which one.
  # ingests: metadata     # framework 0.5.0, OPTIONAL: what the REQUEST carries INTO the recipient
                          # (none | metadata | personal | secret). Note the enum differs from
                          # discloses — `personal` exists here because personal-but-not-secret
                          # data is exactly what changes a recipient's minimisation obligations.
                          # `personal` or `secret` makes exposure.rationale REQUIRED.
retention:
  class: durable
  rationale: >-
    The requester keeps the links: they are what makes the room's history openable, and a member who discards them has to ask again on every restart. The host already holds them — it served them from storage.
errorCodes:
  - code: rooms/epoch/chain:notFound
    meaning: "No room with this identifier is served here."
    retryable: false
  - code: rooms/epoch/chain:forbidden
    meaning: "The presentation does not confer `read` at this room's scope, does not verify, or was not made to the party that signed the request."
    retryable: false
related:
  - rooms/epoch/prune
  - rooms/keys/backfill
  - rooms/epoch/mint
  - rooms/keys/open
  - rooms/keys/welcome
---

## Abstract

A member asks a room's host for the room's **epoch key chain**, so that records sealed before they joined — or before the last membership change — can still be opened.

Records in a sealed room are encrypted under a storage key derived per epoch, and a group key schedule deliberately offers no way to derive an earlier epoch's key from a later one. That property is what makes removing a member mean something. It also means that, left alone, the first membership change makes every record already in the room unopenable by everyone, the writer included. A room is a library rather than a message stream: what was written is supposed to stay readable to whoever is in the room.

The chain is that one-way street run deliberately the other way. Each advance seals the outgoing epoch's key under the incoming one (`rooms/epoch/mint`), and this task hands those rungs to a member so they can walk back. Backwards only — a member holding an earlier key still derives nothing later, so removal remains forward-only.

It is a Trust Task rather than an API call because what authorises it is a credential the **room** issued, verified against the room's own identifier, and never an access list the host maintains. That is what lets a room move hosts without reissuing anything, and it is the same reason every other `rooms/*` task is one.

Version 0.2 adds the room's **epoch floor**. When an owner prunes the chain
([`rooms/epoch/prune`](../../prune/0.2/spec.md)), the host erases its rungs below an epoch —
but every member's key holder keeps a copy of the chain of its own, and until 0.2 nothing told
it to let go. A 0.2 response carries the floor on every read, and a party keeping the room's
rungs or keys discards what it holds below it ([`EpochFloor`](../../../_shared/0.1/room.schema.json)).

Version 0.3 serves the floor with the room's **authority** for it: the signed
[`rooms/epoch/prune`](../../prune/0.2/spec.md) request that set it, exactly as the host received
it ([`EpochFloorAuthority`](../../../_shared/0.1/room.schema.json)). A floor without it was a
bare assertion — a host is whoever answers, since nothing maps a room to its host — and from
0.3 a party keeping the room's keys raises its floor only on the room's own decision.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

### What changed from 0.2

- One optional response member, `epochFloorAuthority`: the `rooms/epoch/prune` request that set
  `epochFloor`, exactly as the host received it.
- A host keeps that request for every prune it performs, and serves it with the floor.
- A requester raises the floor it holds only on a floor whose authority verifies; a bare floor
  raises nothing. It still never stores a rung at or below the floor it already holds.

A new member on a closed payload and new obligations: a `MINOR` increment per
[SPEC §5.2](/SPEC.md#52-compatibility-rules). A host implementing 0.3 **SHOULD** continue to
answer 0.2 and 0.1 — serving no rung at or below the floor there either — and a requester
implementing 0.3 **MUST NOT** raise its floor on a 0.2 response's `epochFloor`, which carries no
authority.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

## Definitions

**Epoch key chain.** The set of [`EpochLink`](../../../_shared/0.1/room.schema.json) rungs for a room. Rung `n` holds epoch `n − 1`'s storage key sealed under epoch `n`'s, so a holder of epoch `n`'s key can recover every retained key below it by walking down. A room's first epoch has no rung, because it has no predecessor.

**`roomId`** — the room whose chain is wanted. Chosen by the requester; a host serves only rooms it holds.

**`presentation`** — the requester's authority, which **MUST** confer `read` at this room's scope. Reading the room and reading the parts written earlier are the same act, so they take the same grant.

**`fromEpoch`** — optional. Return only rungs at or below this epoch. A member who already holds the top of the chain uses it to ask for the rest; absent, a host serves from the room's current epoch downwards.

**`limit`** — optional. The most rungs to return, highest epoch first. A host **MAY** return fewer.

**`links`** (response) — the rungs, highest epoch first, contiguous within the range returned.

**`epochFloor`** (response) — the earliest epoch whose key the room still lets anybody derive, once its chain has been pruned ([`EpochFloor`](../../../_shared/0.1/room.schema.json)). Absent when it never has.

### The epoch floor

A host that holds a floor for the room **MUST** return `epochFloor` on every response to this
task — whatever `fromEpoch` and `limit` name, and with an empty `links` too, so that a request
for one rung is also a cheap way to ask for the floor — and **MUST NOT** return a rung numbered
at or below it. A host whose chain for the room was never pruned omits it.

A host **MUST** keep, for every prune it performs under any version of
[`rooms/epoch/prune`](../../prune/0.2/spec.md) from this version on, the request document exactly
as it received it — proof included — and **MUST** serve the one that set its current floor as
`epochFloorAuthority` with every `epochFloor` it serves. A floor raised before the host kept the
request is served without it; it still bounds what the host serves, and it raises no requester's.

A requester that keeps rungs or keys for the room — a member's key holder, or a member's client
that keeps them itself — **MUST** verify `epochFloorAuthority` as
[`EpochFloorAuthority`](../../../_shared/0.1/room.schema.json) requires before raising its floor,
and **MUST NOT** raise it on an `epochFloor` served without one, or with one that does not
verify. On a floor whose authority verifies and that is higher than the one it holds, it
**MUST** apply `beforeEpoch − 1` of that document as [`EpochFloor`](../../../_shared/0.1/room.schema.json)
requires: discard every rung numbered at or below it and every key below it, never store either
again from any source, and refuse to derive below it. Whatever arrives, it **MUST NOT** store a
rung numbered at or below the floor it already holds. A member's client that only relays rungs to its key holder
([`rooms/keys/chain`](../../../keys/chain/0.3/spec.md) 0.3) **MUST** relay the floor with them, and the authority for it.

The floor tells a requester why the chain stops where it does, which 0.1 could not: a response
whose lowest rung is `F + 1` over a floor of `F` is a room that decided to forget, not a host
withholding a rung. A response that stops **above** `F + 1` is still either a gap or a host not
serving — the floor does not change what a requester can tell about those.

### Walking, and knowing when to stop

A requester continues by re-asking with `fromEpoch` one below the lowest rung it received. It has the whole retained chain when a response returns a rung for epoch 2, or returns fewer rungs than it asked for.

A response that stops higher than epoch 2 means the chain does not go further — either because the room's history below that point was deliberately severed, or because the host is not serving it. **A requester cannot tell those apart, and a specification should not pretend otherwise.** What it can do is establish what it can actually open, which is done by walking the rungs it holds and not by trusting a claim about them. A host that withholds a rung it holds is an availability failure, which is the one thing a host is trusted for and the one failure no cryptography here defends against.

## Request

A **Member** sends this to the room's **Host**. The payload is the top-level schema in [`payload.schema.json`](payload.schema.json).

### A member who has just joined asks for everything below their epoch

A Welcome carries the current epoch's key and nothing under it, so a member who joined at epoch 5 can read the room from epoch 5 forward and sees nothing older. This is the request that fixes that.

```json
{
  "id": "urn:uuid:00000000-0000-4000-8000-000000000001",
  "type": "https://trusttasks.org/spec/rooms/epoch/chain/0.3#request",
  "issuer": "did:example:member",
  "recipient": "did:example:host",
  "issuedAt": "2026-01-01T00:00:00Z",
  "threadId": "urn:uuid:00000000-0000-4000-8000-0000000000ff",
  "payload": {
    "roomId": "did:webvh:example.com:rooms:northwind",
    "presentation": {
      "membership": "eyJhbGciOiJFZERTQSJ9.member-vmc",
      "authority": ["eyJhbGciOiJFZERTQSJ9.read-vac"]
    },
    "fromEpoch": 5
  }
}
```

## Response

The **Host** responds, using the sub-schema reachable via `$anchor: "response"`. `links` carries the rungs, highest `epoch` first and contiguous within the range returned: a host **MUST NOT** omit a rung it holds while returning a lower one, because a member cannot walk past a gap and would read the omission as history that had been severed.

Failures use a `trust-task-error` document rather than a `#response`, per [SPEC §8.1](/SPEC.md#81-the-trust-task-error-specification).

### The rungs that take a member from epoch 5 back to the room's beginning

Four rungs: 5 unwraps 4, and so on down to 2, which unwraps the room's first epoch. Every one is ciphertext the host cannot read.

```json
{
  "id": "urn:uuid:00000000-0000-4000-8000-000000000002",
  "type": "https://trusttasks.org/spec/rooms/epoch/chain/0.3#response",
  "issuer": "did:example:host",
  "recipient": "did:example:member",
  "issuedAt": "2026-01-01T00:00:01Z",
  "threadId": "urn:uuid:00000000-0000-4000-8000-0000000000ff",
  "payload": {
    "roomId": "did:webvh:example.com:rooms:northwind",
    "links": [
      { "epoch": 5, "wrapped": "9jK2_QhV1sVvR0m5xAqZ7A", "nonce": "b0Zt8Qm2Yq1sVvR0" },
      { "epoch": 4, "wrapped": "Lp3wXc9TgYw2mQnR4vBk8Q", "nonce": "c1Au9Rn3Zr2tWwS1" },
      { "epoch": 3, "wrapped": "Tf6yNb2VhZx5pRoS7wCl9Q", "nonce": "d2Bv0So4As3uXxT2" },
      { "epoch": 2, "wrapped": "Wq8zMd4XjBy7rTqU9yEn1Q", "nonce": "e3Cw1Tp5Bt4vYyU3" }
    ]
  }
}
```

### A room whose history before epoch 3 was pruned

The owner pruned with `beforeEpoch: 4`, so rungs 2 and 3 are gone and rung 4 still yields
epoch 3's key. The floor is 3, served with the owner's prune request as received: a key holder
that verifies it — the request proven by its issuer, the presentation conferring `admin` at the
room's scope on that issuer — and held rung 3, or epoch 1's or 2's key, discards them.

```json
{
  "id": "urn:uuid:00000000-0000-4000-8000-000000000003",
  "type": "https://trusttasks.org/spec/rooms/epoch/chain/0.3#response",
  "issuer": "did:example:host",
  "recipient": "did:example:member",
  "issuedAt": "2026-01-02T00:00:01Z",
  "threadId": "urn:uuid:00000000-0000-4000-8000-0000000000fe",
  "payload": {
    "roomId": "did:webvh:example.com:rooms:northwind",
    "links": [
      { "epoch": 5, "wrapped": "9jK2_QhV1sVvR0m5xAqZ7A", "nonce": "b0Zt8Qm2Yq1sVvR0" },
      { "epoch": 4, "wrapped": "Lp3wXc9TgYw2mQnR4vBk8Q", "nonce": "c1Au9Rn3Zr2tWwS1" }
    ],
    "epochFloor": 3,
    "epochFloorAuthority": {
      "id": "urn:uuid:00000000-0000-4000-8000-0000000000a1",
      "type": "https://trusttasks.org/spec/rooms/epoch/prune/0.2#request",
      "issuer": "did:example:owner",
      "recipient": "did:example:host",
      "issuedAt": "2026-01-01T12:00:00Z",
      "payload": {
        "roomId": "did:webvh:example.com:rooms:northwind",
        "beforeEpoch": 4,
        "presentation": {
          "membership": "eyJhbGciOiJFZERTQSJ9.owner-vmc",
          "authority": ["eyJhbGciOiJFZERTQSJ9.admin-vac"]
        }
      },
      "proof": {
        "type": "DataIntegrityProof",
        "cryptosuite": "eddsa-jcs-2022",
        "created": "2026-01-01T12:00:00Z",
        "verificationMethod": "did:example:owner#key-1",
        "proofPurpose": "authentication",
        "proofValue": "z3FXQjecWufY46yg5abdVZsXqLhxhueuSoZgNSARiKBk"
      }
    }
  }
}
```

## Security & Privacy

### Data carried

The request carries a room identifier, an authority presentation, and two integers. The response carries wrapped key material.

**The response is the sensitive part, and it is sensitive only to someone who already holds a key.** Each rung is one epoch's storage key sealed under the next epoch's. A party holding no epoch key learns nothing from the whole chain but how many epochs the room has had — which the room's epoch number told them already. This is why a host may hold the chain at all, and it is the property that makes this task a host-served read rather than something the room's owner must be online to answer.

A producer **MUST NOT** put room content, member identifiers, or anything descriptive into `ext`. The room's material is sealed precisely so that this exchange does not disclose it, and a free-form member is the obvious place to undo that by accident.

**What the chain gives up, and where that is chosen.** A chain means a member's current key reaches every retained epoch, so compromising one member's current key exposes the room's retained history rather than only what came after. That is the cost of a library, and it is a real cost. It is not chosen here: it is chosen when the room is created, and this task only moves rungs that a room already decided to produce. A room that made the other choice has no chain, and this task returns an empty `links` array for it.

### Who decides the floor

A floor erases a span of every member's history at their own key holder, so it is worth being
exact about whose decision it is. It is the room's, made by an `admin` of the room through
[`rooms/epoch/prune`](../../../epoch/prune/0.2/spec.md) — and from this version that decision
travels with the floor, as the signed prune request itself
([`EpochFloorAuthority`](../../../_shared/0.1/room.schema.json)).

Before it, a floor was a **bare assertion** wherever it arrived. A host is whoever answers —
nothing maps a room to its host, so any party can answer as one — and a member relaying a
floor to their key holder is asserting it. Neither could be checked, and a key holder that
applied one discarded keys on nobody's authority but the sender's.

What the authority does not close: an `admin` of the room can still prune, which is the point,
and a party holding an `admin` credential the room has not withdrawn can still sign a prune
request. The remedy for an `admin` who should no longer have that power is the one the room
already has — withdrawing the credential (`rooms/revocations/put`) — and a key holder that holds
the room's revocation list checks the authority against it. That remedy reaches **only** a key
holder that holds the list. `issuedAt` is chosen by the signer, so a party whose `admin`
credential was later withdrawn can sign a new prune request dated to when it was valid, and a
key holder without the list cannot tell it from one signed at the time: backdating defeats
withdrawal wherever the list is not held. A receipt-time freshness rule would not close this —
it would refuse legitimate older authorities, which a floor that only rises must accept.

What the authority discloses: it is shown to every member's key holder that reads the floor.
On a `private` room the presentation in it is unlinkable, so it says that an `admin` of the room
pruned, and not which; on `open` and `attributed` rooms it names them, as everything else on
those tiers does.

### Correlation

On `open` and `attributed` rooms the presentation discloses the acting member, so a host can join these requests with that member's reads and writes. That is the tier's stated bargain and this task adds nothing to it.

On a `private` room the presentation is unlinkable, and this request **MUST NOT** become the exception. Note the shape of the risk: a member fetches the chain roughly once — on joining, or after restoring their state — so a chain request is a strong signal that *someone just joined or came back*, correlatable with a membership change the host also witnessed. A host learns that a member acted, which it already learns from every read; what it must not learn is which one. Requesters **SHOULD** avoid making the request adjacent to anything that identifies them, and **SHOULD** fetch the chain over the same transport as their ordinary reads rather than a distinguishable one.

`fromEpoch` discloses roughly how much of the room the requester already holds, which is a weak proxy for how long they have been a member. A requester that would rather not say **MAY** omit it and discard the rungs it already had.

### Retention

A requester keeps the rungs — down to the room's epoch floor and no further: they are what make the room's history openable, and discarding them means re-fetching on every restart. They are exactly as sensitive as the keys they wrap and belong wherever that member's other room key material lives — which, for an agent-facing deployment, is not the agent.

A host keeps the chain for the life of the room, and once it has been pruned, the floor. Dropping a rung is not housekeeping: it is **cryptographic deletion** of everything sealed below it, irreversible for anyone who has not already walked past that point, and it is only correct as a deliberate act by a party authorised to make it.

### Consent/purpose

The chain is fetched so that a member can read the room they are a member of. Reusing it for anything else means reusing the room's content, which the room's own credentials already govern — this task confers no authority that `read` did not already confer, and a host that serves it to a party without `read` has not leaked a key, but has disclosed how many epochs a room it cannot read has had.

This specification describes purpose only. Per [SPEC §7.3 item 13](/SPEC.md#73-specification-requirements) it does **not** declare that consent, approval or a step-up is required.
