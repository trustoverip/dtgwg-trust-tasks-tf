---
slug: understanding/exchange
version: "0.1"
title: "Understanding — Exchange"
summary: "A joining party answers from the terms it was offered, demonstrating comprehension rather than merely acknowledging receipt; the host records whether the answers show it."
status: draft
targetFrameworkVersion: "0.6.0"
category: consent
parties:
  - role: joining-party
    requirement: REQUIRED
    member: issuer
  - role: host
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: REQUIRED
  rationale: >-
    The answers are the evidentiary record `understanding/seal` and any later relationship
    credential rely on: a joining party who could later deny giving a given answer, or a host
    who could alter the recorded outcome after the fact, defeats the reason the ceremony exists.
    Both directions carry a proof so neither side can repudiate its half.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: >-
    This document answers against the terms version named by a specific understanding/offer
    response. Replayed, it would bind an old set of answers to a terms version that may since
    have changed, with the acceptance window the only thing standing between a stale answer
    and one presented as current.
sideEffects:
  level: mutating
  rationale: >-
    The host records the joining party's answers and its own determination as the outcome a
    later understanding/seal cites. Recoverable only by conducting a new exchange; this task
    has no separate "retract" counterpart because an exchange, once recorded, is a fact about
    what happened, not a standing grant to revoke.
exposure:
  discloses: metadata
  ingests: metadata
  actsAsSubject: false
  rationale: >-
    The request carries the joining party's answers to the host's own comprehension questions
    about its terms — ordinarily facts about the terms, not about the joining party, though a
    host that writes questions eliciting personal information changes that; a host SHOULD write
    questions that test comprehension of the terms rather than solicit personal data. The
    response discloses only a pass/fail determination and an optional opaque score.
outcomeEvidence:
  response: https://trusttasks.org/spec/understanding/exchange/0.1#response
  binding:
    id: /payload/taskContext
    taskDigest: /payload/taskDigestMultibase
  rationale: >-
    The host's determination is the evidence `understanding/seal` is grounded in, and a
    relationship credential or VAC formed after a seal may cite the comprehension check that
    preceded it. The host is this exchange's *responder*, not the request's producer, so the
    freshness-challenge binding form (SPEC §7.3 item 20.5's second form) is unavailable; this
    declaration uses the first form, the id-plus-task-digest binding of SPEC §4.9.3, computed
    over the request in full so it also binds `offerId` and any `offerDigestMultibase`. The
    response reports both outcomes, `understood` and `insufficient`, so a party citing it as
    evidence that understanding was shown checks `/payload/outcome` is `understood`.
retention:
  class: durable
  rationale: >-
    A passed exchange is cited as the grounding of a seal, and through the seal by later
    relationship credentials, VACs and disputes, none of which this task's own documents retain
    a copy for on the citing party's behalf.
errorCodes:
  - code: understanding/exchange:offerNotFound
    meaning: The `offerId` does not name a live understanding/offer response this host issued.
    retryable: false
  - code: understanding/exchange:issuerMismatch
    meaning: >-
      The request's `issuer` is not the party the understanding/offer response named by `offerId`
      was addressed to — that response's `recipient`, the identifier the opening request was issued
      under. A `proposedIdentifier` carried by the opening request does not satisfy this rule.
    retryable: false
  - code: understanding/exchange:offerDigestMismatch
    meaning: >-
      The request carried `offerDigestMultibase`, and it does not equal the task digest of the
      understanding/offer response named by `offerId`, as the host recomputes it from its own
      record, or names a hash algorithm the host does not implement (`details` says so; the digest
      is then unverified and is never replaced by an `offerId` comparison). Never returned for a
      request that omits the member.
    retryable: false
  - code: understanding/exchange:unknownQuestion
    meaning: >-
      The offer response named by `offerId` carried `questionsRef`, and at least one `questionId`
      in the request is not in the pinned question set (`details` names it). Never returned where
      the offer response carries no `questionsRef`.
    retryable: false
  - code: understanding/exchange:termsStale
    meaning: The terms version named by `offerId` is no longer current; the joining party must open a new understanding/offer.
    retryable: false
related:
  - understanding/offer
  - understanding/seal
---

## Abstract

The **Understanding — Exchange** Trust Task is where a joining party demonstrates comprehension
of the terms named in an `understanding/offer` response, rather than merely acknowledging that
it received them. The joining party answers a set of host-defined questions drawn from the
terms document; the host records both the answers and its own determination of whether they
show understanding. This has to be a Trust Task, and not a plain form submission, because the
resulting determination is what `understanding/seal` — and anything that later relies on the
seal, such as a relationship credential — is entitled to cite as evidence that understanding
was actually tested, not assumed.

This task tests comprehension, not agreement. A joining party can demonstrate that it
understood the terms and still decline to be bound by them; `understanding/seal` is the
separate, later step where agreement is recorded.

This comprehension check is this framework's own addition, not a requirement of IEEE
7012-2025 — see [`understanding/seal`](../../seal/0.1/spec.md#relationship-to-ieee-7012-2025)
for the family's full account of what comes from that standard and what does not. 7012's own
approach to making a choice safe to make without testing it is to keep the roster of possible
agreements small, not to examine whether a given party understood the one it picked; this task
gates entry to `understanding/seal`'s 7012-style handshake with an explicit check instead.

This specification declares `outcomeEvidence` ([SPEC §7.3 item 20](/SPEC.md#73-specification-requirements)):
its `#response`, bound to the decided request by `taskContext` and `taskDigestMultibase`, so a
party outside the exchange — a relationship credential, a VAC, a dispute — can cite the
comprehension check as evidence that understanding was tested. The chain can be digest-bound end to
end: this exchange's request MAY carry the task digest of the offer response it answers
(`offerDigestMultibase`), the response carries the digest of this request, and
`understanding/seal` SHOULD carry the digest of this response (`exchangeDigestMultibase`), because
a seal is cited by parties outside the exchange (SPEC §4.9.3). Both request-side digests are
optional in the schema, so a chain is digest-bound only where both are present; a recipient that
is handed one **MUST** verify it.

The digests name *responses*: `offerId` and `exchangeId` already name the previous response, and
a digest covers the whole document its id names, so the seal request commits to the host's actual
determination (`outcome: understood`) rather than to the request that elicited it. `offerId` and
`exchangeId` are in-ceremony references between the same two parties, not references from outside
the framework, so SPEC §4.9.1 does not apply to them; it governs the external citation of the
exchange, which names the initiating document as it always does.

A matching digest identifies the exchange response; it does not prove the host signed it. A third
party walking from a seal to this exchange therefore runs SPEC §4.9.4 checks 2 to 4 on the
exchange response: its `threadId` against the exchange request reached through its
`taskDigestMultibase` (check 2), its `type` against the outcome evidence declared above (check 3),
and its `proof` under that request's `recipient` (check 4). Check 1 is then met transitively: the
response's own `taskContext` and `taskDigestMultibase` are the id and task digest the request must
reproduce, so the request the walk reaches is the one the host decided, and that holds only because
checks 2 to 4 establish that the host produced the response that carries them.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets
framework version 0.6.0 and may change without a version bump while it remains a draft
([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**,
**RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described
in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all
capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements)
in addition to the requirements stated here.

## Authorization

The entitlement to open an exchange is being the joining party that a live
`understanding/offer` response this host issued was addressed to. Two checks establish it, and a
recipient **MUST** make both before evaluating the answers:

1. `offerId` **MUST** resolve to a live `understanding/offer` response this host issued, per
   `understanding/exchange:offerNotFound`.
2. The request's `issuer` **MUST** be the party that response was addressed to — its
   `recipient`, which is the `issuer` the opening `understanding/offer` request was issued under.
   A recipient **MUST** refuse any other issuer with `understanding/exchange:issuerMismatch`.
   A `proposedIdentifier` the opening request carried does **not** satisfy this rule: control of
   that identifier was never proven in the offer step — the offer's proof was made under
   `issuer`, not under it — so letting it sign the exchange would let an unproven key take over
   the thread. `proposedIdentifier` governs only the identity recorded at `understanding/seal`,
   not who may continue the engagement.

A request that carries `offerDigestMultibase` adds a third check: the host **MUST** recompute the
task digest of the offer response it holds under `offerId` and refuse a request whose value does
not match, decoded multihash bytes against decoded multihash bytes (SPEC §4.9.3), with
`understanding/exchange:offerDigestMismatch`. The check is made after the issuer binding and
before the answers are evaluated. A host that does not
implement the hash algorithm named by the digest's multihash prefix cannot verify it: it **MUST
NOT** recompute under another algorithm or fall back to comparing `offerId` alone (SPEC §4.9.3),
and so **MUST** refuse the request with `understanding/exchange:offerDigestMismatch`, stating in
`details` that the algorithm is unsupported. A request that omits the member is not refused for
that. The host can make this check only because it retains the offer response it issued, unchanged
and with every member, while that response can still be cited (see Retention, below, and
`understanding/offer`).

The second check is what makes the first worth anything. `threadId` and a document's `id` are
correlation handles, not secrets: the offer response's `id` passes through whatever transport
carried it, and any party that learns it can cite it as `offerId`. Without the issuer binding, a
third party could answer against someone else's offer, and the host's record would then name that
party as the one that demonstrated understanding of the terms — a record `understanding/seal`
inherits through `exchangeId`. With it, the entitlement is complete: this task is open to the
joining party the host already answered with an `understanding/offer` response, and to no one
else, with no further precondition of membership, payment, or prior relationship.

Verifying the request's proof establishes that the named joining party gave these answers and
that they are unaltered; it does not establish that the answers are correct. Correctness is
the host's own determination, stated in the response's `outcome`, and this specification does
not constrain how a host reaches it.

## The question set

Where the `understanding/offer` response named by `offerId` carried `questionsRef`, the answers
are answers against that pinned set, and:

1. The host **MUST** check each `questionId` in the request against the question set, resolved
   at `questionsRef.uri` and verified against `questionsRef.digestMultibase`, and **MUST** refuse
   a request carrying a `questionId` not in the set with `understanding/exchange:unknownQuestion`.
   A host that holds the set locally **MAY** use its own copy, provided it matches the digest. A
   host **MUST NOT** evaluate answers against a document whose bytes do not match the digest.
2. The host **SHOULD** treat a set question left unanswered as a determination for its own
   `outcome` (typically `insufficient`), not as an error; this specification does not require
   every question to be answered.
3. A joining party **SHOULD** resolve the question set, and verify it against `digestMultibase`,
   before answering, and **MUST NOT** use a `questionId` the set does not define.

The request does not echo `questionsRef` or its digest. The binding is the one already used for
`termsRef`: `offerId` names the offer response, which carries `questionsRef`, and
`offerDigestMultibase`, where present, pins that whole response, so the answers are bound to the
exact set by the offer's own task digest. The response's `taskDigestMultibase` covers the full
request, including `offerId` and `offerDigestMultibase`. A joining party that wants the set pinned
end to end **SHOULD** send `offerDigestMultibase`.

Where the offer response carries no `questionsRef`, behaviour is unchanged: the questions are
defined out of band, `questionId` and the answers are opaque to this specification, and
interoperability on questions between implementations is not guaranteed.

## Definitions

* **Joining party** (`joining-party`). The party answering, continuing the thread it opened with
  `understanding/offer`; identified by `issuer`, which is the party the referenced offer response
  was addressed to — the same identifier it opened the offer under, never a `proposedIdentifier`
  (Authorization, above).
* **Host** (`host`). The party that named the terms in its `understanding/offer` response and now
  evaluates the answers; identified by `recipient`.
* **Offer reference.** `offerId` — the `id` of the `understanding/offer` response this exchange
  answers against, naming which terms version the answers are about. `offerDigestMultibase`,
  where present, is the task digest ([SPEC §4.9.3](/SPEC.md#493-binding-a-citation-to-the-document-it-names))
  of that response, pairing the id with the exact document answered against.
* **Answer.** One `{ questionId, answer }` pair. Where the offer response carries `questionsRef`,
  `questionId` and the valid answers are defined by that pinned question set; otherwise they are
  defined by the host's terms document, out of band. Both are opaque strings to this
  specification.
* **Question set.** The document the offer response's `questionsRef` names, when present.
  Its format is opaque to this specification.
* **Outcome.** The host's determination of whether the answers demonstrate understanding of
  the named terms: `understood` or `insufficient`.
* **Outcome evidence binding.** `taskContext` and `taskDigestMultibase` in the response — the
  decided request's `id` and its task digest per SPEC §4.9.3, computed over the full request
  document. Together they let a party outside this exchange cite the response, per this
  specification's `outcomeEvidence` declaration; a party citing it as evidence that understanding
  was shown also checks `outcome` is `understood`.

## Request

A *request* document carries `type: https://trusttasks.org/spec/understanding/exchange/0.1`
with a payload that validates against the top-level schema in
[`payload.schema.json`](payload.schema.json). Issued by the joining party, addressed to the
host, with `parentThreadId` set to the `understanding/offer` request's `threadId` per
[SPEC §4.9.2](/SPEC.md#492-the-parentthreadid-member).

### The joining party answers

```json
{
  "id": "urn:uuid:1a2b3c4d-0003-4000-8000-000000000001",
  "type": "https://trusttasks.org/spec/understanding/exchange/0.1",
  "issuer": "did:example:alice",
  "recipient": "did:example:host",
  "issuedAt": "2026-09-24T10:05:00Z",
  "threadId": "urn:uuid:1a2b3c4d-0003-4000-8000-000000000001",
  "parentThreadId": "urn:uuid:1a2b3c4d-0001-4000-8000-000000000001",
  "payload": {
    "offerId": "urn:uuid:1a2b3c4d-0001-4000-8000-000000000002",
    "offerDigestMultibase": "zQmZCvu1dvEMXUZntSPAsU2hL7K1cR8CSWukJRJuCAXrvrR",
    "answers": [
      { "questionId": "retention-period", "answer": "12-months" },
      { "questionId": "third-party-sharing", "answer": "none" }
    ]
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:example:alice#key-1",
    "created": "2026-09-24T10:05:00Z",
    "proofPurpose": "assertionMethod",
    "proofValue": "z3kg..."
  }
}
```

## Response

A success *response* document carries `type:
https://trusttasks.org/spec/understanding/exchange/0.1#response`, with a payload that validates
against the `$anchor: "response"` sub-schema in `payload.schema.json`. Issued by the host.

The response payload is `{ outcome, taskContext, taskDigestMultibase, score? }`. `taskContext`
**MUST** be the `id` of the request this response determines, and the host **MUST** compute
`taskDigestMultibase` over that request in full, exactly as received, with only its top-level
`proof` removed (SPEC §4.9.3). A joining party proceeding to `understanding/seal` **MUST** carry
this document's `id` forward as `exchangeId`, and **SHOULD** carry its task digest as
`exchangeDigestMultibase`.

Failures use `trust-task-error` ([SPEC.md §8](/SPEC.md#8-error-responses)), not the `#response`
variant. `outcome: insufficient` is not a failure — it is the host's normal, evidentiary
determination that the answers did not demonstrate understanding, and it is carried in a
`#response` document like any other outcome.

### The host confirms understanding

```json
{
  "id": "urn:uuid:1a2b3c4d-0003-4000-8000-000000000002",
  "type": "https://trusttasks.org/spec/understanding/exchange/0.1#response",
  "threadId": "urn:uuid:1a2b3c4d-0003-4000-8000-000000000001",
  "parentThreadId": "urn:uuid:1a2b3c4d-0001-4000-8000-000000000001",
  "issuer": "did:example:host",
  "recipient": "did:example:alice",
  "issuedAt": "2026-09-24T10:05:01Z",
  "payload": {
    "outcome": "understood",
    "taskContext": "urn:uuid:1a2b3c4d-0003-4000-8000-000000000001",
    "taskDigestMultibase": "zQmWXHxmPagncUzvJvmnMTiLKhe7SUPVXzmKa8Ht39msn5g"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:example:host#key-1",
    "created": "2026-09-24T10:05:01Z",
    "proofPurpose": "assertionMethod",
    "proofValue": "z6ab..."
  }
}
```

## Security & Privacy

### Data carried

The request carries `offerId`, optionally `offerDigestMultibase`, and the joining party's `answers`. A host **MUST NOT** write
comprehension questions that solicit personal data the terms do not themselves require — the
task's payload is intended to carry facts about the terms, echoed back, not facts about the
joining party. The response carries only `outcome`, the `taskContext` and `taskDigestMultibase` binding, and an
optional opaque `score`; it never carries the answers back or the host's grading rationale.

### Correlation

`parentThreadId` links this exchange to the `understanding/offer` it answers, by design — the
same correlation the family depends on throughout. `answers` **MAY** be correlatable across
exchanges with the same host if `questionId` values are reused verbatim across joining
parties, but the answers themselves are about the terms, not about the joining party, so this
does not by itself identify anyone.

### Retention

A host retains the request and response, each as issued and unchanged, for at least as long as it may need to answer a
dispute over whether an `understanding/seal` was properly grounded in a passed exchange —
this is the record `understanding/seal:exchangeNotFound` and similar checks are answered
against. It has no obligation to retain the record indefinitely once the engagement it
supported has concluded or lapsed.

### Consent/purpose

The joining party's answers are collected to test comprehension of the named terms and for no
other purpose. This specification does not require the host to obtain consent, approval, or a
step-up before evaluating them — it only requires the response to say what it determined.
