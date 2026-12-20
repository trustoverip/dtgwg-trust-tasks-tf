---
slug: hcp/grants/fetch-request
version: "0.3"
extends: "0.2"
title: "HCP — Fetch Grant Request"
summary: After the person scans a site's code, their Management Client asks the HCP Provider to fetch the site's signed grant request from the site; the provider verifies the site's own proof and holds it as a request whose issuer is the site.
status: draft
targetFrameworkVersion: "0.7.0"
category: access-control
keywords: [hcp, human-context-protocol, grant, authorization-request, consent, qr-code, scan]
parties:
  - role: Management Client (HCP), acting for the Authorizing Principal; or the HCP Provider, fetching from the site
    requirement: REQUIRED
    member: issuer
  - role: HCP Provider; or the site, the Context Client whose request is fetched
    requirement: REQUIRED
    member: recipient
proofRequirement:
  request: REQUIRED
  response: REQUIRED
  rationale: >-
    The Management Client's request is signed so the provider fetches only for a Management Client acting for the
    person. The provider's request to the site is signed so the site signs a grant request addressed only to the
    provider that asked. The site's response carries the grant request, itself signed by the site, whose proof is what
    makes the site its issuer; the response is signed too, so the provider can show which VID answered. The
    provider's response to the Management Client is signed so the Management Client can match the consent request
    that follows.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: >-
    The task starts a grant request, which is consequential; a re-delivered fetch must be placeable in the
    duplicate-execution window, and must never put the request to the person twice.
sideEffects:
  level: mutating
  rationale: >-
    The provider holds the fetched request and puts it to the person, as for an hcp/grants/request it received
    (HCP 6.1.6). The site marks the request it handed over as fetched, and hands it to no other provider.
exposure:
  discloses: metadata
  actsAsSubject: false
  ingests: personal
  rationale: >-
    The fetched request carries the categories and purposes the site asks for. The Management Client's request names
    the site and the request the person scanned, which says that the person is at that site.
retention:
  class: durable
  rationale: >-
    The fetched request is held, and kept with the grant.issued event once approved, exactly as an hcp/grants/request
    the provider received is.
errorCodes:
  - code: hcp/grants/fetch-request:notFetched
    meaning: >-
      The provider could not obtain the request from the site: the site did not answer over any transport within the
      provider's bound, or refused, because it holds no request under `requestId`, the request expired, or another
      provider already fetched it. Nothing is held and the person is not asked. The provider gives one answer for
      every one of these causes.
    retryable: true
  - code: hcp/grants/fetch-request:invalidRequest
    meaning: >-
      The site answered, but what it returned is not a grant request the provider can hold: not an
      hcp/grants/request document of a version the provider serves, its proof does not verify, its `issuer` is not
      `sitePeerDid`, or it is not addressed to this provider. Nothing is held and the person is not asked.
    retryable: false
  - code: hcp/grants/fetch-request:managementClientNotConfigured
    meaning: >-
      The meaning hcp/grants/request 0.3 gives hcp/grants/request:managementClientNotConfigured: the provider serves
      one person and cannot choose the Management Client to put the request to. Here the Management Client asking is a
      candidate, but more than one is, and none is named. Nothing is fetched. `details.reason` is `ambiguous`;
      `details.setWith` names hcp/management-client/set.
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      required: [reason, setWith]
      properties:
        reason:
          type: string
          enum: [none, ambiguous]
        setWith:
          type: string
          const: "https://trusttasks.org/spec/hcp/management-client/set/0.1#request"
related:
  - hcp/grants/request
  - hcp/grants/issued
  - hcp/management-client/set
  - hcp/grants/elect
---

## Abstract

The **HCP — Fetch Grant Request** Trust Task lets a person start a grant with **one scan**. A site — a Context Client, such as a booking page or a clinic's front desk — shows a code naming itself (`sitePeerDid`) and a request it is ready to make (`requestId`). The person scans it with their *Management Client*, which sends this task to their *HCP Provider*. The provider then fetches the site's signed [`hcp/grants/request`](../../request/0.3/spec.md) from the site, over TSP where the site offers it and DIDComm otherwise, verifies the site's own proof, and holds the request as one **whose issuer is the site**, exactly as if the site had sent it. The person approves through the Management Client, as for any request. The grant reaches the site by [`hcp/grants/issued`](../../issued/0.1/spec.md), pushed to it, so the site does not poll.

Without it, the site must learn the person's provider before it can send a request, which takes a second step from the person. The binding that `hcp/grants/request` rests on stays intact: the request is the site's own signed document, its `issuer` is the site, and every next step, response and token goes to the site, never to the Management Client.

HCP Core defines no such operation, so this task declares no `carries`. It is a member of the HCP family ([SPEC §9.4](/SPEC.md#94-carried-protocols)). **This version is a draft for review**: its shape, the two legs in one task, is open ([question 77](#pending-hcp-confirmation)).

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

HCP 2.0-draft-3 is itself a draft, and its editors have not published or endorsed this task ([SPEC §6.5](/SPEC.md#65-private-and-unpublished-trust-task-specifications)). This family is a proposal to them. HCP's text is © its authors under CC BY 4.0; this specification was written from that text, with attribution, and where it differs from the HCP text, the HCP text governs.

## Changes from 0.2

- `sitePeerDid` admits up to 8,192 characters (was 4,096), so a party identified by a post-quantum `did:peer:2` (Ed25519, X25519, ML-DSA-87, ML-KEM-1024 and X-Wing keys with DIDComm and TSP services, about 7,740 characters) fits: the bound the registry sets for every DID member.
- `targetFrameworkVersion` is 0.7.0 (was 0.6.0).
- Nothing else changes. A larger maximum only loosens a bound, so every 0.2 document is a 0.3 document and this version declares `extends: "0.2"`.

## Changes from 0.1 to 0.2

- `sitePeerDid` admits up to 4,096 characters (was 2,048), so a site whose peer DID is an ML-DSA-65 or ML-DSA-87 `did:key` (up to 3,552 characters) can be named. That is the bound the registry sets for every DID member; HCP Core defines no such operation, so no HCP bound is involved.
- Nothing else changes. A larger maximum only loosens a bound, so every 0.1 document is a 0.2 document and this version declares `extends: "0.1"`.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here. A provider that holds a fetched request **MUST** meet every requirement of [`hcp/grants/request`](../../request/0.3/spec.md) for it, as for a request it received. A provider advertises the task through [`trust-task-discovery`](../../../../trust-task-discovery/0.5/spec.md), and **MUST NOT** claim it in its HCP `conformsTo`, *pending HCP confirmation* ([question 1](#pending-hcp-confirmation)).

## The two legs

The task runs over two exchanges, each a request and a response of this specification:

| Leg | `issuer` | `recipient` | Payload |
|---|---|---|---|
| **A. Ask** | the Management Client | the provider | `sitePeerDid` and `requestId` |
| **B. Fetch** | the provider | the site (`sitePeerDid`) | `requestId` only |

The provider answers leg A only after leg B has ended: with the held request's `threadId` once it holds the request, or with an error.

## Authorization

**Leg A.** The authority is the person's own: the Management Client acts for the Authorizing Principal who enrolled it (HCP 3.2.3). The provider authenticates the request's `issuer` VID by its REQUIRED `proof`, and **MUST** refuse it with `permissionDenied`, with one fixed `message`, unless that VID is the Management Client in effect ([`hcp/management-client/set`, Choosing the Management Client](../../../management-client/set/0.1/spec.md#choosing-the-management-client)), or a candidate where none is in effect. A Context Client never fetches a request, its own or another's. Asking the provider to fetch is not approval: the person approves the fetched request afterwards, through the provider's own modality ([`hcp/grants/request`, Authorization](../../request/0.3/spec.md#authorization)).

**Leg B.** The site hands a request to whichever provider asks first under a `requestId` it issued and has not yet handed over; that is the whole of its check. It **MUST** sign the grant request it returns with `recipient` set to the leg B `issuer`, so the request is good only at that provider. A `requestId` is therefore a single-use bearer value for the site's offer, and the site **MUST** generate it with at least 128 bits of entropy, keep it for no more than the code's display lifetime, and hand over a request under it at most once.

## Definitions

- **Management Client**, **Context Client**, **HCP Provider** and **Authorizing Principal** have their HCP 2.0-draft-3 meanings.
- **Site**: the Context Client whose request is fetched, named by `sitePeerDid`.
- **Code**: what the site shows the person, carrying `sitePeerDid` and `requestId`. Its encoding (a QR code, a link) is the site's and not defined here.
- **Fetched request**: the [`hcp/grants/request`](../../request/0.3/spec.md) document the site returns in leg B, signed by the site.

### Parties

| Role | Trust Task member |
|---|---|
| Management Client | `issuer` of leg A's request, `recipient` of its response |
| HCP Provider | `recipient` of leg A's request and `issuer` of its response; `issuer` of leg B's request and `recipient` of its response |
| Site | `recipient` of leg B's request, `issuer` of its response, and `issuer` of the fetched request |

## Request

The payload is the top-level schema in [`payload.schema.json`](payload.schema.json):

- `requestId` (REQUIRED): the value the code carries, naming the site's offer.
- `sitePeerDid` (REQUIRED in leg A, absent in leg B): the site's DID, as the code carries it. The provider resolves it, and fetches over the transports its DID document advertises, TSP before DIDComm. In leg B the site is the `recipient`, so the payload does not name it again.

### Leg A: the Management Client asks

```json
{
  "id": "urn:uuid:0c7e3a9d-4b2f-4e1a-8d6c-5a9f2b7e1c43",
  "type": "https://trusttasks.org/spec/hcp/grants/fetch-request/0.3#request",
  "issuer": "did:web:wallet.person.example",
  "recipient": "did:web:context.provider.example",
  "issuedAt": "2026-12-04T12:00:00Z",
  "threadId": "urn:uuid:9a4c1e7b-2d3f-4a8e-b6c5-1f0d8e2a7b39",
  "payload": {
    "sitePeerDid": "did:web:agent.booking.example",
    "requestId": "u3Zq7Xb1Kc9VmT2pNw4Lr8Hs6Ye0Ja5Fd"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-12-04T12:00:00Z",
    "verificationMethod": "did:web:wallet.person.example#key-1",
    "proofPurpose": "authentication",
    "proofValue": "z2Kp8nLr2YtWc6HbV1eKs9pXa3uMgRz7oNdJi5xQ2yTvE8hC4bSw6kP1jLmG3qZ9nU2vYe7XsRa5KuNhDf8BiWo3m"
  }
}
```

## Response

The payload is the sub-schema reachable via `$anchor: "response"` in [`payload.schema.json`](payload.schema.json). It has exactly one of two members:

- **Leg B, the site's answer**: `request`, the fetched request, the site's whole signed `hcp/grants/request` document as the site produced it, `proof` included. Its `type` names a request version the provider advertises; its `recipient` is the provider; its `issuer` is `sitePeerDid`; its `threadId` is fresh.
- **Leg A, the provider's answer**: `requestThreadId`, the `threadId` of the fetched request, which the provider now holds. It is the `parentThreadId` of the consent request through which the provider puts it to the person, so the Management Client matches the two.

### Leg A: the provider holds the fetched request

```json
{
  "id": "urn:uuid:6f2d8b1a-3c7e-4a9d-b5e1-0c4a7f2d9e58",
  "type": "https://trusttasks.org/spec/hcp/grants/fetch-request/0.3#response",
  "issuer": "did:web:context.provider.example",
  "recipient": "did:web:wallet.person.example",
  "issuedAt": "2026-12-04T12:00:02Z",
  "threadId": "urn:uuid:9a4c1e7b-2d3f-4a8e-b6c5-1f0d8e2a7b39",
  "payload": {
    "requestThreadId": "urn:uuid:4b8e2d6a-1c3f-4e7a-9d5b-2a0f6c8e1d47"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-12-04T12:00:02Z",
    "verificationMethod": "did:web:context.provider.example#key-1",
    "proofPurpose": "authentication",
    "proofValue": "z5Tm8nLr2YtWc6HbV1eKs9pXa3uMgRz7oNdJi5xQ2yTvE8hC4bSw6kP1jLmG3qZ9nU2vYe7XsRa5KuNhDf8BiWo3m"
  }
}
```

## Holding the fetched request

On a leg B response, the provider **MUST**, before it holds anything:

1. verify the leg B response's `proof`, and that its `issuer` is `sitePeerDid`;
2. verify the fetched request as a request it received ([SPEC §7.2](/SPEC.md#72-consumer-requirements)): its `proof`, made by a verification method of its `issuer`; its `type`, a request version of `hcp/grants/request` the provider serves; its `recipient`, this provider; its `issuedAt`, within the provider's acceptance window; its payload, against that version's schema;
3. check that the fetched request's `issuer` is `sitePeerDid`, so the site that answered is the site that asks.

Any failure is `hcp/grants/fetch-request:invalidRequest`. Otherwise the provider treats the fetched request exactly as an `hcp/grants/request` it received from the site: its `issuer` is the site, which the provider registers or refuses as that task says; it is held while the person decides, and put to the person through the Management Client; and every rule of [Holding while the person decides](../../request/0.3/spec.md#holding-while-the-person-decides) applies, rule 8 included. The site may resubmit it on its `threadId`, as for a request it sent, and gets the next step or the response.

Once the person approves, the provider sends the grant to the site with [`hcp/grants/issued`](../../issued/0.1/spec.md). It does not send the site a next step while the person decides: the site did not send the request, and is waiting for the push. A decline, or a hold that expires, sends nothing; a site that resubmits gets `permissionDenied`, as for a request it sent.

The Management Client **MUST NOT** receive the access token or the grant through this task. Leg A's response carries only the thread.

## Errors

| Condition | Trust Task error |
|---|---|
| The payload fails the schema; leg A without `sitePeerDid`; leg B with it | `malformedRequest` |
| Leg A from an `issuer` that is not the Management Client in effect | `permissionDenied`, with one fixed `message` |
| The provider could not obtain the request (see the code's meaning) | `hcp/grants/fetch-request:notFetched`, `retryable: true` |
| The site's answer is not a request the provider can hold | `hcp/grants/fetch-request:invalidRequest`, `retryable: false` |
| No Management Client can be chosen (`hcp/grants/request` 0.3, rule 8) | `hcp/grants/fetch-request:managementClientNotConfigured`, `retryable: false`, with `details.reason` and `details.setWith` |
| Leg B: the site holds no request under `requestId`, or has handed it over | `permissionDenied`, with one fixed `message` |
| Throttling | `unavailable` with `retryAfter` |

`hcp:invalidToken` does not arise: no request carries a token.

## Repeated requests

A re-delivered document with the same `id` and content is absorbed by [SPEC §7.2 item 11](/SPEC.md#72-consumer-requirements) and answered with the original response; the provider fetches once and holds one request. A new leg A document for the same `sitePeerDid` and `requestId` gets `notFetched` if the site has already handed the request over, so a scan does not put the request to the person twice.

## Pending HCP confirmation

HCP 2.0-draft-3 leaves the following points open. This specification takes the reading stated for each, and will follow the HCP editors' answer when they give one. The question numbers are those of [the list of questions put to the editors](../../../_shared/0.1/QUESTIONS.md).

- **Question 1 — conformance claims.** A provider **MUST NOT** claim this task in its HCP `conformsTo`.
- **Question 21 — a Trust Task grant request.** The fetched request is an `hcp/grants/request`, the authenticated channel of HCP 6.1.6.
- **Question 74 — which Management Client is asked.** Only the Management Client in effect may ask for a fetch, and the request is put to it.
- **Question 77 — a request the provider fetches.** HCP's grant request always comes from the client. Here the client signs it, but the provider fetches it, at the person's own scan, and the grant is pushed back. The client is still the request's issuer, and the token still goes only to it.

## What HCP requires that a document cannot express

- The person's affirmative act, distinct from the scan, and everything they must be told before it (HCP 6.1.6).

## Security & Privacy

### Data carried

Leg A names a site and an offer the person scanned: that the person is at that site is personal data, sent only to their own provider. Leg B carries a `requestId`. The fetched request carries what any `hcp/grants/request` carries. No leg carries a token.

### A code seen by someone else

Whoever reads the code can fetch the request first, through their own provider. The site hands it over once, so the person's own fetch then fails with `notFetched`, and the person sees no request to approve: a denial of the scan, not of access, since the other provider's request is put to its own person, who approves or ignores a grant they did not seek. A site **SHOULD** show the code only to the person it is for, and keep its lifetime short.

### Correlation

The provider learns which site the person scanned, which it would learn from the request anyway. The site learns which provider serves the person, as it would on receiving the grant. `threadId` **SHOULD** be fresh per leg.

### Retention

The fetched request is kept as `hcp/grants/request` says. The site **SHOULD** keep which provider fetched each `requestId` until the code's lifetime ends, to refuse a second fetch.

### Consent/purpose

The scan is not consent. It asks the provider to put the site's request to the person, who approves or declines it there.
