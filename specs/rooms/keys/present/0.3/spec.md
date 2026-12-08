---
slug: rooms/keys/present
version: "0.3"
extends: "0.2"
title: Rooms Keys — Present
summary: "An agent asks the party holding its principal's room credentials to produce a presentation for one room operation, scoped to that action, granted to the agent that asked, and optionally ending earlier than the oracle's policy would let it."
status: draft
targetFrameworkVersion: "0.6.0"
category: ai-agents
keywords:
  - room
  - oracle
  - presentation
  - agent
  - attenuation
  - expiry
authors:
  - Glenn Gore (https://github.com/stormer78)
parties:
  - role: Agent
    requirement: REQUIRED
    member: issuer
    identifierScope: pairwise
  - role: Oracle
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: REQUIRED
  rationale: "The oracle acts on its principal's key material; a request whose integrity depended on the transport would let a compromised channel choose what gets opened, or strip the earlier end a caller asked for. The proof is also what establishes the producer identity the minted presentation is granted to — see Presenter binding."
issuedAtRequirement:
  requirement: REQUIRED
  rationale: "A replayed request would re-run an operation the principal authorized once, at a time they did not choose."
sideEffects:
  level: none
  rationale: "Produces a presentation; stores no presentation, credential or plaintext. The audit record an oracle keeps of the mint is a record of the task, not an effect of it."
subjectPath: /roomId
exposure:
  discloses: metadata
  ingests: metadata
  actsAsSubject: false
  rationale: "Returns a presentation naming a room and an action. On a room that withholds the subject the presentation discloses no member identifier; on one that does not, it discloses the principal's. The request may carry `grantId`, an opaque caller-chosen identifier the oracle records, and a client-owned `ext` grant description the oracle ignores; neither is meant to carry personal data."
retention:
  class: durable
  rationale: "The oracle keeps no presentation and no plaintext. What it keeps is its audit record of the mint — room, action, the leaf's `validUntil` and, where sent, `grantId` — which is what lets the principal answer, at the place that minted it, which agent was given what standing in a room, until when, and under which client grant."
errorCodes:
  - code: rooms/keys/present:actionNotHeld
    meaning: "The principal's own credentials do not confer the requested action."
    retryable: false
related:
  - rooms/keys/open
  - rooms/records/put
---

## Abstract

The **Rooms Keys — Present** Trust Task produces a presentation for one room operation,
on behalf of a caller that does not hold the credentials behind it.

The counterpart to [`rooms/keys/open`](../../open/0.2/spec.md): that one keeps key material
from crossing to an agent, this one keeps *credentials* from crossing.

**A presentation is scoped to the action it was asked for, and granted to the caller that
asked.** An implementation that mints one covering every action has handed the caller its
principal's whole standing in the room — which is precisely the outcome attenuation exists
to prevent, and the reason `action` is a required member rather than an optional hint.

An oracle **MUST NOT** produce a presentation conferring an action the principal's own
credentials do not confer. A caller cannot acquire authority by asking for it, and
`actionNotHeld` says so plainly rather than returning something that will fail at a
verifier for reasons the caller cannot diagnose.

`0.3` lets a caller ask for **less time**, too. `validUntil` names an earlier end for the
minted leaf, and the oracle takes the earliest of it and every end it would otherwise apply;
the request can shorten a leaf's life, never lengthen it. `grantId` names the grant the
caller acts under, so the oracle's record of the mint can be linked back to it.

## Status of this Document

This is a **draft** *Trust Task specification* per [SPEC.md §5.3](/SPEC.md#53-maturity-levels); the schema **MAY** change without notice. Feedback via the [issue tracker](https://github.com/trustoverip/dtgwg-trust-tasks-tf/issues).

## Changes from 0.2

* The request gains an optional **`validUntil`**: an earlier end for the minted leaf. The
  oracle sets the leaf's `validUntil` to the earliest of it, the end its policy for the
  caller sets for the room, and its own maximum presentation lifetime
  ([Leaf lifetime](#leaf-lifetime)). A later value changes nothing; a value at or before the
  oracle's current time is refused with `malformedRequest`.
* The request gains an optional **`grantId`**: an opaque identifier, 1 to 128 printable
  ASCII characters, that the oracle records in its audit record of the presentation and
  otherwise ignores ([Grant identifier](#grant-identifier)).
* The response is unchanged. Its leaf's `validUntil`, and `expiresAt` when present, reflect
  the narrowing.
* The front matter now declares `ingests: metadata` (for `grantId`) and `retention: durable`
  (for the audit record `grantId` exists to land in). `0.2` declared `none` and `transient`,
  describing the presentation alone.
* `extends: "0.2"`: a `0.3` request carries every member a `0.2` request does, with the same
  meaning. An oracle that implements only `0.2` and routes a `0.3` request to it ignores
  both new members: it mints the leaf its policy sets, which may outlive the end the caller
  asked for. A caller that relies on the narrowing therefore checks the leaf it receives — see
  [An oracle that does not narrow](#an-oracle-that-does-not-narrow).

`0.2` is unchanged and remains served; an oracle **MAY** serve both and announces which it
serves through [`trust-task-discovery`](/SPEC.md#10-discovery-and-capability-negotiation).

## Conformance

[[RFC2119]](https://www.rfc-editor.org/rfc/rfc2119) and [[RFC8174]](https://www.rfc-editor.org/rfc/rfc8174) key-word conventions apply.

A caller who is not authorized to present for the room, or not for that action, is refused with the framework's standard `permissionDenied` ([SPEC §8.3](/SPEC.md#83-standard-error-codes)). This specification declares no task-specific code for it.

A request whose `validUntil` is at or before the oracle's current time is refused with the
framework's standard `malformedRequest` ([SPEC §8.3](/SPEC.md#83-standard-error-codes)), and
the oracle **MUST NOT** mint a presentation for it. A leaf that ends before it can be
presented is not a narrower grant but no grant at all, and answering with one would hand the
caller an artefact every host refuses for a reason the caller did not cause. The request is
malformed for the instant it reaches the oracle, which is why the refusal is
`malformedRequest` and not a task-specific code; this specification declares none for it.

## Authorization

This task is not consequential under [SPEC §3](/SPEC.md#3-terminology), and the section is
carried so a reader does not have to infer the authority from silence.

**The authority is the principal's grant to the caller, held at the oracle.** The oracle
mints only for a caller its principal has authorized to present for the room and the action
asked, and only within what the principal's own credentials confer. The `proof` on the
request establishes *who* is asking ([SPEC §7.2 item 10](/SPEC.md#72-consumer-requirements));
it is not the authorization, and nothing in the payload is. In particular:

* `validUntil` **only narrows**. It never enters the authorization decision: an oracle
  applies it after deciding to mint, to a leaf it would have minted anyway.
* `grantId` and any client-owned grant description under `ext` carry **no authority**. An
  oracle **MUST NOT** let either affect whether it mints, for which action, or for how long.

## Definitions

* **Oracle** — the party holding the principal's room credentials, which mints presentations
  for callers the principal has authorized.
* **Leaf** — the first credential in the presentation's authority chain: the one granting
  the action to the caller.
* **Policy end** — any end the oracle's policy for this caller sets for this room: an end
  time for the caller's access to the room, a cap on the lifetime of the leaves minted for
  the caller, or both. An oracle whose policy sets neither has no policy end.
* **Maximum lifetime** — the longest the oracle lets any leaf it mints live, measured from
  the mint.

## Leaf lifetime

An oracle **MUST** set the leaf's `validUntil` to the **earliest** of:

1. the request's `validUntil`, when present;
2. each policy end that applies to the caller for this room;
3. the instant of minting plus the oracle's maximum lifetime.

A request `validUntil` later than the earliest of the others changes nothing, and is not an
error: the caller asked for no more than it may have. A request **cannot extend** a leaf
beyond what the oracle would mint without it, by any value.

An oracle **MUST** refuse a request whose `validUntil` is at or before its current time
(see [Conformance](#conformance)). It **MAY** round the leaf's `validUntil` down to a whole
second; it **MUST NOT** round it up.

Expiry is enforced where the leaf is relied on, not at the oracle. A host refuses a chain
whose leaf has passed its `validUntil`, by its own clock, so the narrowing binds the read
itself and holds while the oracle, the principal and the caller are all out of reach.

### Clock skew

The oracle compares `validUntil` with its own clock once, at the mint; the host compares the
leaf's `validUntil` with its own clock at every use. The two clocks need not agree. A
skewed oracle clock can only make the refusal above fire early or late at the boundary; a
skewed host clock moves the instant at which the leaf stops working by the skew, exactly as
it does for an oracle-chosen end. Neither lets a request lengthen a leaf. A caller that
needs a margin asks for an end comfortably after now, rather than one that lands within
plausible skew of it.

### An oracle that does not narrow

An oracle that implements only `0.2` and accepts a `0.3` request under `extends` drops
`validUntil` unseen. A caller that depends on the narrowing **SHOULD** compare the leaf's
`validUntil` (or `expiresAt`) in the response with the end it asked for, and **SHOULD NOT**
use a presentation that outlives it. Where the presentation's lifetime is a limit the
caller's own principal set, it is the oracle's policy end — not the request — that holds
whether or not the caller cooperates.

## Grant identifier

`grantId` names, for the caller's own bookkeeping, the grant under which it asks —
typically one issued by the client that manages the agent. It is **opaque**: 1 to 128
printable ASCII characters with no whitespace, never parsed or compared for meaning.

An oracle that keeps an audit record of the presentations it mints **MUST** record
`grantId`, when present, in the record of that presentation, as an opaque string and
nothing else. It **MUST NOT** let `grantId` affect the authorization decision, the action
the presentation confers, or the leaf's lifetime, and **MUST NOT** place it in the
presentation. Two requests that differ only in `grantId` are decided identically.

**The grant itself.** A client **MAY** carry its own description of the grant `grantId`
names under a namespace it controls in `ext` ([SPEC §4.5.1](/SPEC.md#451-the-ext-extension-member)),
on this version or on `0.2`. The oracle ignores it, as it ignores every `ext` namespace it
does not recognize, and does not verify it: narrowing needs no proof of anyone's intent,
because asking for less is always allowed, and the members of such a description, and
whatever makes it trustworthy, are the client's to define.

A later version of this task may add an optional floor the request may raise but never
lower; this version defines none.

## Presenter binding

**The presentation is granted to the caller, and only the caller can use it.** The
authority chain the oracle returns has a leaf whose subject is the requesting agent, and a
host **MUST** refuse a chain whose leaf grants to anyone but the party it authenticated for
that request. A verified chain is evidence that authority was conferred on somebody; it is
**not** evidence that the party presenting it is that somebody, and a host that conflates
the two authorizes every captured presentation.

This is why the request has no member naming who may present. An oracle **MUST** grant the
leaf to the producer of the request — the party identified by `issuer`, or by the transport
where [SPEC.md §4.8.1](/SPEC.md#481-precedence-of-in-band-over-transport-derived-identity)
permits it — never to a party named in the payload. A caller that could name the subject
could ask for a presentation usable by somebody else, which is a credential-release call
wearing a different name.

Producers and consumers of the room tasks that *carry* the resulting presentation should
read this alongside `AuthorityPresentation` in
[`rooms/_shared`](../../../_shared/0.1/room.schema.json): binding presenter to leaf is the
host's obligation, and it is the one an implementation is most likely to omit, because a
chain that verifies looks like an answer.

## Where a presentation may be sent

A presentation is bound to a **room**, by the `scope` of every credential in its chain, and
to a **presenter**, by its leaf. It is deliberately not bound to a host.

That is not a gap. A chain rooted in a room confers nothing anywhere else, and any host
serving that room would honour the same chain — a room **MAY** have more than one host, and
moving between them without reissuing credentials is the property the rooms design exists
to keep. There is no cross-host replay to prevent: the only party who can present the chain
is the party it was granted to, and the only place it means anything is the room it names.

Binding a *request* to its destination is a separate question, and the framework answers it.
Every room task that carries a presentation requires `proof`, and
[SPEC.md §4.8.2](/SPEC.md#482-audience-binding) then requires an in-band `recipient` that
the proof covers. That is the audience binding — at the layer that can enforce it, over
bytes a signature protects.

## Freshness

Nothing in the presentation carries a challenge, and nothing needs to.

A presentation is a bundle of credentials, each signed by its *issuer* — the room, or the
principal. None is signed by the party presenting it, so a value placed inside the bundle
is unauthenticated: an attacker replaying a captured presentation copies the challenge along
with everything else. A nonce is only worth anything when the party answering it signs it.

The party presenting *does* sign, one layer up: the room task document carrying the
presentation. That document carries `id` ([§4.3](/SPEC.md#43-the-id-member)), `issuedAt`
(**REQUIRED** of every consequential room task per
[§7.3 item 17](/SPEC.md#73-specification-requirements)), `recipient`, and a `proof` over all
of it. Replay is closed there, by
[§7.2 item 11](/SPEC.md#72-consumer-requirements) — duplicate-execution protection keyed on
the document `id`, bounded by the acceptance window over `issuedAt`. Freshness is a property
of the request, not of the credentials it carries.

Presentations are additionally short-lived: `expiresAt` bounds the window in which one is
accepted at all, and an oracle **SHOULD** mint leaves that live hours rather than days. That
is what makes withdrawing a caller's access at the oracle actually withdraw it, and
`validUntil` lets a caller that knows its task is shorter make the window shorter still.

## Request

The *Agent* (`issuer`) asks the *Oracle* (`recipient`) for a presentation. The payload is
the top-level schema in [`payload.schema.json`](payload.schema.json).

### Present for reading, ending early, under a client grant

The agent asks to read a room until the end of the client grant it acts under, names that
grant, and carries the client's own description of it under the client's namespace, which
the oracle ignores.

```json
{
  "id": "urn:uuid:0b6f3f0e-2a71-4f8e-9d0c-7a4b1c2d3e4f",
  "type": "https://trusttasks.org/spec/rooms/keys/present/0.3",
  "issuer": "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK",
  "recipient": "did:webvh:QmOracleScid:vta.example.com:owner",
  "issuedAt": "2026-12-07T10:00:05Z",
  "threadId": "urn:uuid:5d2c9a1e-7f3b-4c6d-8e0a-1b2c3d4e5f60",
  "payload": {
    "roomId": "did:webvh:QmRoomScid:rooms.example.com:room-b",
    "action": "read",
    "validUntil": "2026-12-07T10:45:00Z",
    "grantId": "6f1c2a9e-4b7d-4c1e-9a53-2f8d0b7e1c44",
    "ext": {
      "com.example.client": {
        "readGrant": {
          "grantId": "6f1c2a9e-4b7d-4c1e-9a53-2f8d0b7e1c44",
          "scope": "recentPosts",
          "endsAt": "2026-12-07T10:45:00Z"
        }
      }
    }
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-12-07T10:00:05Z",
    "verificationMethod": "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK#z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK",
    "proofPurpose": "assertionMethod",
    "proofValue": "z3FXQjecWufY46yg5abdVZsXqLhxhueuSoZgNSARiKBk9czhSePTFehP8c3PGfb6a22gkfUKKiZYNhQS3kvBRw9Nw"
  }
}
```

The `com.example.client` grant is illustrative only: its members are the client's to
define, and the oracle neither reads nor checks them.

## Response

The *Oracle* answers with the sub-schema at `$anchor: "response"` in
[`payload.schema.json`](payload.schema.json) — the same shape as `0.2`. `presentation` is the
`AuthorityPresentation` to send to the host, whose leaf grants `action` to the caller and
whose `validUntil` is the earliest of the request's `validUntil`, the policy end and the
maximum lifetime ([Leaf lifetime](#leaf-lifetime)). `expiresAt`, when present, is that same
instant. Failures — `permissionDenied`, `malformedRequest`, `actionNotHeld` — are answered
with `trust-task-error`, not a `#response` document.

### Presentation ending at the requested time

The oracle's maximum lifetime would have run to 14:00:05 and the caller's policy end is an
hour after the mint; the request asked for 10:45:00, the earliest, so that is the leaf's end.

```json
{
  "id": "urn:uuid:9e8d7c6b-5a49-4382-8170-6f5e4d3c2b1a",
  "type": "https://trusttasks.org/spec/rooms/keys/present/0.3#response",
  "issuer": "did:webvh:QmOracleScid:vta.example.com:owner",
  "recipient": "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK",
  "issuedAt": "2026-12-07T10:00:06Z",
  "threadId": "urn:uuid:5d2c9a1e-7f3b-4c6d-8e0a-1b2c3d4e5f60",
  "payload": {
    "presentation": {
      "membership": "eyJhbGciOiJFZERTQSJ9.membership-credential.signature",
      "authority": [
        "eyJhbGciOiJFZERTQSJ9.leaf-read-to-agent-until-2026-12-07T10-45-00Z.signature",
        "eyJhbGciOiJFZERTQSJ9.room-issued-owner-authority.signature"
      ]
    },
    "expiresAt": "2026-12-07T10:45:00Z"
  }
}
```

### Refused: an end already in the past

A request whose `validUntil` is at or before the oracle's current time — say
`2026-12-07T09:59:00Z`, received at 10:00:05 — is answered with `trust-task-error`
([SPEC.md §8](/SPEC.md#8-error-responses)) carrying the standard code `malformedRequest`,
and no presentation is minted.

## Security & Privacy

**The key never crosses.** That is the whole design. An oracle that returned key material
would be a key-release call wearing a different name, and the caller — typically an AI agent
running on a general-purpose machine — would then hold, indefinitely, material belonging to
every other member of the room.

**Revocation must actually revoke.** Because the caller holds no key, withdrawing its access
is withdrawing its authorization at the oracle. If a caller retains anything that keeps
working afterwards, the oracle has leaked.

**The oracle sees plaintext, and that is the trade.** It is the principal's own agent
infrastructure, which is already in their trusted computing base; a host is not, which is
why the host sees only ciphertext.

**Scope every presentation.** A presentation minted for one action cannot be reused for
another, and one minted for one caller cannot be used by a second. An implementation that
mints one covering every action has handed the caller its principal's whole standing, which
is the outcome attenuation exists to prevent.

**Narrowing only.** No value of `validUntil` can extend a leaf: the oracle takes the
earliest of it and every end it would apply anyway, so the worst a hostile or mistaken
caller can do with the member is shorten its own presentation, or be refused. An
implementation that used `validUntil` as *the* leaf end, rather than as one candidate for
the earliest, would let any caller choose its own lifetime, and is non-conforming. The
bound that holds whether or not the caller cooperates is the oracle's policy end, never the
request.

**`grantId` is untrusted caller data.** It is chosen by the caller, unverified, and carries
no authority. The schema bounds it to 1 to 128 printable ASCII characters with no
whitespace, so it cannot break a line-oriented log or grow a record without limit. An oracle
**MUST** store and display it only as an opaque string — never as a log format, a template,
a query fragment or a path — and **MUST NOT** treat a match between `grantId` and anything
else as evidence of authorization. A linking that `grantId` makes possible (this mint, under
that grant) is the caller's assertion, recorded as such.

**Clock skew** is bounded by the design above: the host checks the leaf's `validUntil`
against its own clock at every use, so the narrowing is enforced where the leaf is relied
on, and no disagreement between clocks lets a request lengthen a leaf.

### Data carried

`present` carries a room, an action and, optionally, an end time and a grant identifier;
the response carries a presentation. Neither carries key material in either direction.
`grantId` **SHOULD** be a random or otherwise meaningless identifier: a producer **MUST
NOT** put personal data in it, since it is written to the oracle's audit record as received.
A client's grant description under `ext` travels to the oracle, which ignores it; a client
**SHOULD** keep it to what its own verification of the grant needs, since the oracle
receives it whether or not it reads it.

### Correlation

An oracle learns which records its principal's agents read and when — a complete picture of
that principal's own activity. It learns nothing about other members. `grantId` lets the
oracle, and anyone who later reads its audit record, join every presentation minted under
one client grant; that is its purpose. A client that issues a fresh `grantId` per grant,
rather than a stable one per agent, keeps the join to the grant. The leaf's `validUntil` is
visible to the host when the presentation is used, and an end that is not a whole number of
the oracle's usual lifetime tells the host the caller narrowed it.

### Retention

The oracle stores no presentation and no plaintext. An oracle that caches opened plaintext
has created a second copy of the room outside the room. What it keeps is its audit record of
the mint — the room, the action, the leaf's `validUntil`, the policy ends that applied and,
where sent, `grantId` — for as long as its principal's audit policy keeps any record of
which agent was given what standing; that record is what makes a presentation traceable to
the grant it was minted under after the leaf itself has expired.

### Consent/purpose

The caller acts for the principal whose keys the oracle holds, within whatever authorization
the principal granted it. That grant is what an implementation checks; this specification
defines the shape of the request, not the policy. `validUntil` and `grantId` are for the
caller's and its client's purposes — a shorter leaf, a traceable mint — and do not express
or substitute for the principal's authorization.

Where that grant is expressed as a device capability, the registered value is
**`roomPresent`** (`room-present` in the `0.1` casing) — see `Capability` in
[`device/_shared`](../../../../device/_shared/0.2/device-binding.schema.json). It is
deliberately separate from `sign`: an agent that may ask for a scoped presentation granted
to itself is not thereby an agent that may sign anything at all with its principal's key,
and gating this on the generic signing oracle would grant strictly more than the task needs.
It is separate from `roomOpen` for the same reason in the other direction — producing a
presentation and decrypting a record are different powers, and an agent that indexes a room
should not thereby be able to read it.
