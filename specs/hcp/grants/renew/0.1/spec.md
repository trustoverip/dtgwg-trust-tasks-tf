---
slug: hcp/grants/renew
version: "0.1"
title: "HCP — Renew Access Token"
summary: A Context Client gets a new access token under a grant it holds, naming the grant and signing with its own key in place of a refresh token; the outcome HCP 13.4 gives a refresh token.
status: draft
targetFrameworkVersion: "0.6.0"
category: access-control
keywords: [hcp, human-context-protocol, grant, access-token, refresh, renewal, persistent]
parties:
  - role: Context Client (HCP), the client the grant was issued to
    requirement: REQUIRED
    member: issuer
  - role: HCP Provider, acting through its Authorization Service
    requirement: REQUIRED
    member: recipient
proofRequirement:
  request: REQUIRED
  response: REQUIRED
  rationale: >-
    The request's proof, under the key of the client the grant was issued to, is the renewal credential: it takes
    the place of HCP's refresh token, so nothing secret need be kept to renew. The response carries an access token,
    a bearer secret, so it is signed: a token cannot be injected into the exchange by anyone else.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: >-
    A renewal issues a token, so the request must be fresh: a renewal document replayed later must fall outside the
    provider's acceptance window.
sideEffects:
  level: mutating
  rationale: >-
    The provider issues a new access token under the grant and moves the grant's renewal horizon. The grant itself
    does not change, and earlier tokens stay valid until they end.
exposure:
  discloses: secret
  actsAsSubject: false
  ingests: none
  rationale: >-
    The response carries an access token, a bearer secret. The request carries only the grant's identifier, which
    the provider minted.
retention:
  class: transient
  rationale: >-
    HCP records no audit event for a token issued under an existing grant. The provider keeps what it needs to check
    the token and the time of the renewal, not the document; the response's access token is kept in no record of the
    exchange (see Security & Privacy).
errorCodes:
  - code: hcp/grants/renew:grantRevoked
    meaning: >-
      The grant has been revoked, by the Authorizing Principal or a Management Client acting for them (HCP 6.2.1),
      or relinquished by the client itself (HCP 5.2.7). No token is issued, and none ever will be under this grant:
      the client needs a new grant, given by the person again.
    retryable: false
  - code: hcp/grants/renew:grantExpired
    meaning: >-
      The grant is temporary and its absolute expiry has passed (HCP 6.1.3, 6.1.4). No token is issued; the client
      needs a new grant.
    retryable: false
  - code: hcp/grants/renew:renewalLapsed
    meaning: >-
      The grant is persistent and still active, but the client has not renewed under it within the provider's renewal
      horizon (HCP 13.4's refresh-token lifetime: 30 days by default), so it can no longer renew under it. No token is
      issued. The grant stays active until the person revokes it; the client asks for a new grant, and the person can
      revoke the old one.
    retryable: false
related:
  - hcp/grants/request
  - hcp/grants/elect
  - hcp/grants/read-own
  - hcp/grants/relinquish
---

## Abstract

The **HCP — Renew Access Token** Trust Task lets a *Context Client* get a new access token under a grant it holds, while the grant is active. HCP gives a persistent grant refresh tokens, so that a client can keep using it after its short-lived access token ends (HCP 6.1.4, 13.4). Over a Trust Task carriage every request is already signed by the client's key and the token is bound to that key (question 22): this task makes that signature the renewal credential. The client names its grant; the provider checks the grant was issued to the signing client and is still renewable, and answers with a new token.

The client keeps no refresh token, and nothing secret is needed to renew: a client that keeps only the `grantId` and its own key can renew after a restart. HCP Core defines no token endpoint (HCP 13.3 is the OAuth Interop Profile's), so this task declares no `carries`. It is a member of the HCP family ([SPEC §9.4](/SPEC.md#94-carried-protocols)), beside [`hcp/grants/request`](../../request/0.2/spec.md), which issues the first token.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

HCP 2.0-draft-3 is itself a draft, and its editors have not published or endorsed this task ([SPEC §6.5](/SPEC.md#65-private-and-unpublished-trust-task-specifications)). This family is a proposal to them. HCP's text is © its authors under CC BY 4.0; this specification was written from that text, with attribution, and where it differs from the HCP text, the HCP text governs.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here. A provider that serves this task **MUST** meet the token lifetimes of HCP 13.4 and the grant-status rules of HCP 6.2.2 for every token it issues through it. It advertises the task through [`trust-task-discovery`](../../../../trust-task-discovery/0.5/spec.md), and **MUST NOT** claim it in its HCP `conformsTo`, *pending HCP confirmation* ([question 1](#pending-hcp-confirmation)).

## Authorization

The authority is **the grant**, held by the client it was issued to. The renewal credential is the request's REQUIRED `proof`: the provider verifies it over the document as received ([SPEC §7.2 item 10](/SPEC.md#72-consumer-requirements)) and **MUST** refuse the request with `permissionDenied` unless `grantId` names a grant whose `client.id` is the client the `issuer` VID identifies, *pending HCP confirmation* ([questions 22 and 73](#pending-hcp-confirmation)). An unknown `grantId`, and a grant issued to another client, get the same `permissionDenied`, with the same fixed `message` as every other refusal, so a client cannot learn of another client's grants. Only after that check does the provider tell the client why its own grant cannot be renewed ([Errors](#errors)).

No access token is presented: the client may renew after its last token has ended, and it need keep no token to do so. A Management Client renews nothing: it holds no grant (HCP 3.2.3), and its request is refused with `permissionDenied`.

## Definitions

- **Context Client**, **HCP Provider**, **grant**, **temporary grant**, **persistent grant**, **access token** and **refresh token** have their HCP 2.0-draft-3 meanings.
- **Renewal horizon**: for a persistent grant, how long after its last token was issued the client may still renew under it. It is provider policy, and stands in for HCP 13.4's refresh-token lifetime: 30 days by default, at most 1 year. For a temporary grant there is no horizon beyond the grant's `expiresAt`.
- **Last issued**: the latest instant at which the provider issued a token under the grant, through [`hcp/grants/request`](../../request/0.2/spec.md) or this task.

### HCP field mapping

| HCP / OAuth field | Member | Notes |
|---|---|---|
| refresh token (HCP 6.1.4, 13.4) | the request's `proof` with `grantId` | The client's signature under its own key, over a document naming its grant, in place of a bearer refresh token, *pending HCP confirmation* ([question 73](#pending-hcp-confirmation)). |
| refresh token lifetime (HCP 13.4) | `renewableUntil` | The renewal horizon, counted from this renewal. |
| token response `access_token`, `expires_in` (HCP 13.3, 13.4) | `accessToken`, `tokenExpiresAt` | As in [`hcp/grants/request`](../../request/0.2/spec.md#hcp-field-mapping). |

**Where this payload is stricter than HCP's shapes.** Each payload is closed at its top level (`additionalProperties: false`). Every size bound is a Trust Tasks framework bound on what an `hcp/*` party writes, not an HCP requirement, as the schema descriptions say.

### Parties

| HCP role | Trust Task member |
|---|---|
| Context Client, the client the grant was issued to | `issuer` of the request, `recipient` of the response |
| HCP Provider (its Authorization Service) | `recipient` of the request, `issuer` of the response |

The client relies on a token only from a response whose verified `issuer` is the provider that issued the grant, under the rule of [`hcp/grants/request`](../../request/0.2/spec.md#parties).

## Request

The payload is the top-level schema in [`payload.schema.json`](payload.schema.json): `grantId`, REQUIRED, the grant to renew under.

### The booking agent renews under its persistent grant

```json
{
  "id": "urn:uuid:6d2f9a13-8b4e-4c7a-a5e1-3f0c8d2b7e64",
  "type": "https://trusttasks.org/spec/hcp/grants/renew/0.1#request",
  "issuer": "did:web:agent.booking.example",
  "recipient": "did:web:context.provider.example",
  "issuedAt": "2026-11-27T09:00:00Z",
  "threadId": "urn:uuid:1c8e4b72-3a9d-4f6e-b2c5-7d0a9e3f1b85",
  "payload": {
    "grantId": "urn:uuid:c4d2e1f0-9a8b-4c7d-8e6f-5a4b3c2d1e0f"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-11-27T09:00:00Z",
    "verificationMethod": "did:web:agent.booking.example#key-1",
    "proofPurpose": "authentication",
    "proofValue": "z5Gr9oMs3ZuXd7JcW2fLt1qYb4vNhSa8pOeKj6yR3zUwF9iD5cTx7lQ2kMnH4rA1oV3wZf8YtSb6LvPiEg9CjXp4n"
  }
}
```

## Response

The payload is the sub-schema reachable via `$anchor: "response"` in [`payload.schema.json`](payload.schema.json):

- `accessToken` and `tokenExpiresAt`: a newly issued token under the grant, and when it ends. The token never outlasts the grant's `expiresAt` or HCP 13.4's 24-hour maximum, and under a grant covering `health_context` **SHOULD NOT** last longer than 1 hour (HCP 16.2).
- `renewableUntil`: the latest instant at which the client may renew again if it does not renew sooner. For a persistent grant it is this renewal plus the renewal horizon; for a temporary grant, the grant's `expiresAt`.

Every token issued under the grant ends with it (HCP 6.2.2). A renewal does not end the earlier tokens: each stays valid until its own `tokenExpiresAt`, or until the grant ends, whichever is first. The client uses the newest.

### Renewed

```json
{
  "id": "urn:uuid:4a7c1e95-2d8b-4f3a-9e6c-0b5d8f2a1c73",
  "type": "https://trusttasks.org/spec/hcp/grants/renew/0.1#response",
  "issuer": "did:web:context.provider.example",
  "recipient": "did:web:agent.booking.example",
  "issuedAt": "2026-11-27T09:00:01Z",
  "threadId": "urn:uuid:1c8e4b72-3a9d-4f6e-b2c5-7d0a9e3f1b85",
  "payload": {
    "accessToken": "hcp_at_8e1b5d3f7a2c9046",
    "tokenExpiresAt": "2026-11-28T09:00:01Z",
    "renewableUntil": "2026-12-27T09:00:01Z"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-11-27T09:00:01Z",
    "verificationMethod": "did:web:context.provider.example#key-1",
    "proofPurpose": "authentication",
    "proofValue": "z3Hs8pNt4AvYe9KdX3gMu2rZc5wOiTb7qPfLk8zS4aVxG1jE6dUy9mR3lNoJ5sB2pW4xAg9ZuTc7MwQjFh1DkYq5o"
  }
}
```

## When a grant can be renewed

The provider issues a token only while all of these hold, checked in this order after [Authorization](#authorization):

1. **The grant is not revoked.** A grant the person revoked, or the client relinquished, is refused with `hcp/grants/renew:grantRevoked` (HCP 6.2.2: no request presenting evidence issued under a revoked grant succeeds).
2. **The grant has not expired.** A temporary grant past its `expiresAt` is refused with `hcp/grants/renew:grantExpired` (HCP 6.1.4: a refresh token is not honored after the grant's absolute expiry).
3. **The renewal horizon has not passed.** A persistent grant whose last issued token is older than the renewal horizon is refused with `hcp/grants/renew:renewalLapsed`. The grant is not revoked by it: it stays active, and listed to the person, until they revoke it. HCP 13.4 bounds a persistent grant's refresh token at 30 days by default and 1 year at most; the horizon carries that bound, so a client that stops using a grant cannot come back to it after the horizon, *pending HCP confirmation* ([question 73](#pending-hcp-confirmation)).

The three codes are distinct because the client tells the person something different for each: the person ended the grant; the grant ran its time; or the client left it unused too long and needs the person's approval again. They are told only to the client the grant was issued to.

## Errors

| Condition | Trust Task error |
|---|---|
| The payload fails the schema | `malformedRequest` |
| `grantId` names no grant issued to the client the `issuer` VID identifies; a Management Client | `permissionDenied`, with one fixed `message` whatever the reason ([SPEC §8.2.1](/SPEC.md#821-what-a-message-may-not-say)) |
| The grant was revoked or relinquished | `hcp/grants/renew:grantRevoked`, `retryable: false` |
| The temporary grant has expired | `hcp/grants/renew:grantExpired`, `retryable: false` |
| The persistent grant's renewal horizon has passed | `hcp/grants/renew:renewalLapsed`, `retryable: false` |
| The person's instance is unavailable (HCP 5.5 `subject-unavailable`) | `unavailable` |
| Throttling | `unavailable` with `retryAfter` |

`hcp:invalidToken` does not arise: the request carries no token.

## Repeated requests

Renewal is safe to repeat. A client that sent a renewal and heard nothing renews again, with a fresh `id`, and gets a token under the same grant; nothing else changes, and no answer depends on whether an earlier renewal arrived. A re-delivered document with the same `id` and content is not executed twice ([SPEC §7.2 item 11](/SPEC.md#72-consumer-requirements)), but it cannot be answered from a record of the original response, which carries a token the provider keeps in no record ([The access token](#the-access-token)): it is answered with a newly issued token under the same grant, as a renewal with a fresh `id` would be, while the grant is renewable, and as [When a grant can be renewed](#when-a-grant-can-be-renewed) says otherwise. A provider **MAY** throttle renewals under one grant with `unavailable` and `retryAfter`; it **MUST NOT** refuse a renewal for that reason with any other code.

## Pending HCP confirmation

HCP 2.0-draft-3 leaves the following points open. This specification takes the reading stated for each, and will follow the HCP editors' answer when they give one. The question numbers are those of [the list of questions put to the editors](../../../_shared/0.1/QUESTIONS.md).

- **Question 1 — conformance claims.** A provider **MUST NOT** claim this task in its HCP `conformsTo`.
- **Question 22 — the client's identity.** The `issuer` VID, authenticated by the request's proof, identifies the HCP Client the grant was issued to.
- **Question 73 — renewal without a refresh token.** A Context Client renews its access token with a request naming its grant, signed under its own key, in place of a refresh token. The renewal horizon carries HCP 13.4's refresh-token lifetime, counted from the last token issued under the grant, and a temporary grant renews only until its `expiresAt`.

## What HCP requires that a document cannot express

- The provider-held grant status and the check of it on every renewal (HCP 6.2.2).
- The token lifetimes of HCP 13.4 and the renewal horizon.

## Security & Privacy

### Data carried

The request carries the grant's identifier, which is not a secret. The response carries a bearer access token, which the client **MUST** keep as it keeps any HCP token, present only to the provider that issued it, and never log. A producer **MUST NOT** put a token in `ext`.

### The access token

The response's `accessToken` is handled exactly as the one in the [`hcp/grants/request` response](../../request/0.2/spec.md#the-access-token): it travels only to the client, in the response addressed to it; in an agent runtime it never enters a model's context or a tool's result (HCP 10.5); a kept copy of the response holds `accessTokenDigest` in its place, with a record that the proof was verified at receipt; and the provider never logs it or keeps it in any record of the exchange. Every `hcp/*` task that presents it refuses it from a VID other than this request's `issuer`.

### The renewal credential

The client's signing key is the renewal credential: whoever holds it can renew under the client's grants for as long as they are renewable. That is no more than the key already allows, since every `hcp/*` request the client sends is signed with it and its tokens are bound to it. A client **MUST** protect the key as it protects its identity, and a client whose key is compromised rotates it and asks the person to revoke its grants. Because no refresh token exists, there is no bearer renewal secret to steal from a client's storage: a client that keeps only `grantId` on disk keeps nothing that renews without its key. This meets HCP's requirement that a public client's refresh tokens be sender-constrained (HCP 13.6), by constraining renewal to the sender's key.

### Correlation

The `grantId` joins this document to the client's other requests under the grant, by design. `threadId` **SHOULD** be fresh per renewal. The provider learns when the client renews, which shows when it uses the grant.

### Retention

The provider keeps the time a token was last issued under the grant, for the renewal horizon, and what it needs to check the tokens it issued (HCP 6.2.2); it keeps no token. The client keeps the `grantId` for as long as it holds the grant.

### Consent/purpose

Renewal exercises the person's existing permission and needs no new approval: the person made the grant persistent, or set a temporary grant's expiry, when they approved it (HCP 6.1.4). The person can end the grant at any time, after which every renewal is refused. The data in the document is used only to issue the token ([SPEC §7.3 item 13](/SPEC.md#73-specification-requirements)).
