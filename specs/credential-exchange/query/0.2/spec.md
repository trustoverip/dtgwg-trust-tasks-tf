---
slug: credential-exchange/query
version: "0.2"
title: Credential Exchange — Query
summary: Verifier to holder — a DCQL query with a freshness nonce and a mandatory stated purpose, which the holder answers, holds for consent, or refuses.
status: draft
targetFrameworkVersion: "0.7.0"
category: credentials
keywords:
  - credential-exchange
  - presentation
  - oid4vp
  - dcql
  - query
  - purpose-binding
authors:
  - Glenn Gore (https://github.com/stormer78)
parties:
  - role: Verifier
    requirement: REQUIRED
    member: issuer
    identifierScope: public
  - role: Holder
    requirement: REQUIRED
    member: recipient
    identifierScope: pairwise
proofRequirement:
  requirement: OPTIONAL
  rationale: An authcrypted transport proves which DID is asking, and the verifier's identity is the input the holder's consent decision turns on. A document proof is permitted where the envelope's authentication does not survive relaying.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: The query mutates exchange state and returns nothing, so the consumer has no reply to correlate a duplicate against and must fall back on the record of SPEC §7.2 item 11, which is bounded by this timestamp and nothing else.
sideEffects:
  level: mutating
  rationale: A query the holder does not auto-consent to is PERSISTED as a deferral awaiting an out-of-band decision. Asking therefore leaves durable state at the holder even when nothing is presented — which is also why an unbounded query rate is a storage concern, not merely a nuisance.
exposure:
  discloses: none
  ingests: metadata
  actsAsSubject: false
retention:
  class: exchange
  rationale: A query the holder does not auto-consent to is persisted as a deferral and lives exactly as long as the decision it is waiting on — until approval, denial, or `expiresAt`, after which the verifier's nonce is stale and the record cannot be acted on at all. Nothing about the query is kept past the decision it was stored to enable.
errorCodes:
  - code: credential-exchange/query:noMatch
    meaning: The holder holds no credential satisfying the query.
    retryable: false
related:
  - trust-task-next-step
  - credential-exchange/present
  - credential-exchange/pending/list
---

## Abstract

The **Credential Exchange — Query** Trust Task is a verifier asking a holder to present something. The body is an [OID4VP](https://openid.net/specs/openid-4-verifiable-presentations-1_0.html) DCQL query, a freshness `nonce`, and a `purpose`.

## `purpose` is mandatory, and that is a design decision

`purpose` is REQUIRED and MUST be non-empty. A verifier cannot ask for a credential without stating why.

This is not decoration. The holder's decision — automatic or human — is a consent decision, and consent to an unstated use is not consent. Making `purpose` optional would make the well-behaved verifier's query indistinguishable from the one that declines to say, exactly when the difference matters. A consumer MUST surface the stated purpose to whoever decides, and MUST bind it to any consent record it keeps, so that a later disclosure can be audited against the reason given for it.

## No wallet enumeration

A holder gathers candidates **only** via the type index named by the query's `meta` discriminator (`vct_values` for SD-JWT-VC, `type_values` for W3C). There is no enumeration primitive, by design.

The consequence is deliberate and worth stating plainly: a query carrying no type discriminator contributes **no** candidates. It does not mean "everything". A holder MUST NOT blind-scan its wallet to answer a query, because a verifier that can phrase an unconstrained query can map a wallet it was never entitled to see.

## Answer, defer, or refuse

A matched query is gated by the holder's consent policy:

- A **pre-trusted** verifier is auto-consented; the holder answers immediately with [`present`](../../present/0.2/) on the same thread.
- Any other verifier is **held**: the query is persisted, the verifier is answered with a *next step*, and the decision moves out of band to [`pending/list`](../../pending/list/0.1/) → [`pending/approve`](../../pending/approve/0.1/) or [`pending/deny`](../../pending/deny/0.1/). If approved, the holder presents on the original thread.

A held query is understood and waits on the holder's decision, so it is answered as [SPEC.md §8.6](/SPEC.md#86-reserved-response-type-slugs) requires: with a [`trust-task-next-step/0.1`](../../../trust-task-next-step/0.1/spec.md) document in the query's thread, never an *error response*. Its `continuation` is `proceed` and its `expects` has one entry, whose `typeUri` is `https://trusttasks.org/spec/credential-exchange/present/0.2`: the continuation is the holder's presentation on this thread, and the verifier sends nothing to bring it about. A verifier **MUST NOT** re-send the query on a next step. Re-querying does not advance a decision that is waiting on a human, and each attempt persists more state at the holder. A query the holder denies ends with no presentation; the verifier learns nothing more, as before.

## Changes from 0.1

TODO

## Changes from 0.1

- **A deferral is a next step.** 0.1 answered a query held for the holder's consent with `consentRequired`, an error whose own meaning said "Not a failure". It is a hold (trustoverip/dtgwg-trust-tasks-spec#36, [SPEC.md §8.6](/SPEC.md#86-reserved-response-type-slugs)), so 0.2 answers with a `trust-task-next-step/0.1`, `continuation: "proceed"`, naming `credential-exchange/present/0.2` as the continuation, and drops the code. Nothing else changes: the presentation still arrives on the original thread, or nothing does.
- The request is given as a complete example.

`0.1` remains published. A verifier **SHOULD** read a 0.1 holder's `consentRequired` as the hold it now is.

## Conformance

Producer: send a DCQL query with a type discriminator, a fresh `nonce`, and a non-empty `purpose` stating the actual reason. Expect three outcomes: a presentation, a next step that holds the query for consent, or `noMatch`.

Consumer: gather candidates only through the type index. Gate every match on consent policy. Never disclose which credentials are held in a refusal — `noMatch` and "held but not consented" MUST be indistinguishable to the verifier, or refusal itself becomes an enumeration primitive.

## Example

```json
{
  "id": "urn:uuid:9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c01",
  "type": "https://trusttasks.org/spec/credential-exchange/query/0.2",
  "issuer": "did:web:verifier.example",
  "recipient": "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK",
  "issuedAt": "2026-12-17T09:00:00Z",
  "expiresAt": "2026-12-17T09:15:00Z",
  "payload": {
    "dcql_query": {
      "credentials": [
        {
          "id": "age",
          "format": "dc+sd-jwt",
          "meta": { "vct_values": ["https://credentials.example/age-over"] },
          "claims": [ { "path": ["age_over_18"] } ]
        }
      ]
    },
    "nonce": "n-0S6_WzA2Mj",
    "purpose": "Confirm you are over 18 before checkout."
  }
}
```

A verifier the holder does not pre-trust is held:

```json
{
  "id": "urn:uuid:9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c02",
  "type": "https://trusttasks.org/spec/trust-task-next-step/0.1",
  "threadId": "urn:uuid:9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c01",
  "issuer": "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK",
  "recipient": "did:web:verifier.example",
  "issuedAt": "2026-12-17T09:00:04Z",
  "payload": {
    "expects": [
      {
        "typeUri": "https://trusttasks.org/spec/credential-exchange/present/0.2",
        "reason": "Waiting for the holder to decide"
      }
    ],
    "continuation": "proceed"
  }
}
```

## Security & Privacy

### Data carried

The request is three members, and all three are the verifier's own words. `dcql_query`
names credential types — through the `meta` discriminator, `vct_values` for SD-JWT-VC
or `type_values` for W3C — and the claim paths the verifier wants. That is descriptive
data about *credentials sought*, not attributes of the person holding them: the query
asks, it does not tell, and there is no response payload carrying claims. Disclosure is
[`present`](../../present/0.2/)'s job, and every rule here exists to keep the two
separate.

The one path by which a verifier can push personal data *into* a holder is DCQL's
claim-value filtering. A query may constrain the values it will accept, and "the
credential whose `family_name` is Schmidt" asserts an attribute rather than requesting
one. A producer **SHOULD NOT** use value constraints to state what it already believes
about the holder: a deferred query is persisted and put in front of a human, so the
assertion outlives the request and is read as though the holder's own agent had
recorded it.

`purpose` is REQUIRED, non-empty and free text, which makes it the member most likely
to carry more than the task needs. It is shown to whoever decides and bound into the
consent record, so it is the verifier's most durable statement in the whole exchange.
A producer **SHOULD** write the reason for this request and not the case file behind
it — a purpose string is read by a person and retained as evidence, and neither of
those is improved by additional detail about why the verifier is interested.

`purpose` is the payload's one free-text member and is bounded at 500
characters — the consent-surface figure, because that is exactly what it is: a
sentence a verifier writes and a holder reads while deciding. It is **REQUIRED**,
which departs from the SHOULD of
[SPEC.md §7.3](/SPEC.md#73-specification-requirements) item 19 and is the whole
point of purpose binding — a verifier that could omit it could ask without
saying why. It is authored by the *verifier*, who is not the party the holder
trusts, so it is **explicitly untrusted**: a consent surface MUST attribute it to
the requesting verifier, MUST NOT let it displace the credential types actually
being asked for, and MUST NOT treat it as a statement of what the verifier will
do with what it receives. Its only reader is the holder, or the approver acting
for them; where the query is deferred it is retained for the life of that
deferral, per *Retention* below, and not beyond it.

### Correlation

The verifier's identifier is the pivot this task turns on. The holder's consent policy
is a decision about *which verifier is asking* — a pre-trusted one is auto-consented,
anyone else is deferred — and a verifier the holder cannot recognise from one exchange
to the next cannot be pre-trusted, cannot be audited across disclosures, and cannot be
matched against an ecosystem trust list. That is why the Verifier party declares
`identifierScope: public`: a pairwise verifier identifier would make every query look
like a first contact and would collapse the consent decision into a coin toss. The
Holder faces no such constraint and declares `identifierScope: pairwise` — nothing in
this task requires the holder to be recognisable to anyone but the verifier in front of
it, and a holder using a distinct identifier per verifier keeps its queries from being
joined across them.

Refusal is the subtler channel. `noMatch` and "held, but not consented" **MUST** be
indistinguishable to the verifier, because a refusal that discriminates between them is
an enumeration primitive wearing an error code: a verifier that can tell the two apart
maps a wallet one query at a time without ever receiving a presentation. The
no-enumeration rule closes the direct route — candidates are gathered only through the
type index named by `meta`, and a query carrying no discriminator contributes **no**
candidates rather than all of them — but the rule is worthless if the failure path
leaks what the success path withheld.

Timing is left. A deferred query tells the verifier that the holder's consent policy
did not pre-trust it, and the interval before a presentation arrives is a measure of
how long a human took. A consumer that wants to narrow that channel varies the time
it takes to send the next step rather than answering as fast as the deferral is
written.

### Retention

Exchange-scoped, and bounded by a value the holder does not control. A deferred query
is persisted with the verifier's `nonce` intact so that an approval can present against
the original request byte-faithfully; once `expiresAt` passes, the verifier has stopped
accepting that nonce and the record is unactionable — [`pending/list`](../../pending/list/0.1/)
**MUST** omit it and [`pending/approve`](../../pending/approve/0.1/) **MUST** refuse it.
Expiry is therefore the deletion trigger as well as the freshness rule, and a consumer
has no reason to keep the record past it.

This is also why `sideEffects` is `mutating` rather than `none`: asking leaves durable
state at the holder even when nothing is presented. A verifier that re-sends on
`consentRequired` does not advance a decision waiting on a human — it accumulates
deferrals. A consumer **SHOULD** bound how much deferral state one verifier can create,
which is a storage limit and a privacy limit at once, since the backlog is a record of
that verifier's interest in this holder.

### Consent/purpose

`purpose` is what makes the rest of the family a consent flow rather than an access
protocol. A verifier cannot ask without saying why, and a consumer **MUST** surface the
stated purpose to whoever decides and bind it into any consent record it keeps, so that
a disclosure can later be audited against the reason given for it. Making the member
optional would render the well-behaved verifier's query indistinguishable from the one
that declines to explain itself, precisely where the difference matters.

What this specification does **not** do is require a human. The holder's policy decides:
a pre-trusted verifier is answered immediately, anyone else is deferred to
[`pending/approve`](../../pending/approve/0.1/) or [`pending/deny`](../../pending/deny/0.1/).
Which verifiers earn pre-trust, and whether a person is asked at all, are consumer
policy questions this task takes no position on — it supplies the stated purpose the
decision is made against, and leaves the gate to the deployment.
