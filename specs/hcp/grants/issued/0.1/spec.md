---
slug: hcp/grants/issued
version: "0.1"
title: "HCP — Grant Issued"
summary: An HCP Provider pushes a newly issued grant and its access token to the Context Client whose request the person approved, at the client's notice VID, and the client acknowledges, so a site that never sent its request directly need not poll.
status: draft
targetFrameworkVersion: "0.6.0"
category: access-control
keywords: [hcp, human-context-protocol, grant, access-token, push, notification]
parties:
  - role: HCP Provider, acting through its Authorization Service
    requirement: REQUIRED
    member: issuer
  - role: Context Client (HCP) whose request was approved, at its notice VID
    requirement: REQUIRED
    member: recipient
proofRequirement:
  request: REQUIRED
  response: RECOMMENDED
  rationale: >-
    The push carries an access token and the grant the person approved, so it is signed: the client relies on a token
    only from the provider it trusts, and can show which provider issued the grant. The acknowledgement's proof is
    RECOMMENDED, so the provider can show the client received it.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: >-
    The push carries a bearer token, so it is consequential; each attempt is a fresh document whose issuedAt is the
    time of the attempt, placeable in the client's duplicate-execution window.
sideEffects:
  level: mutating
  rationale: >-
    The client takes the token and the grant into use. Nothing changes at the provider: the grant was issued, and its
    grant.issued event appended, before the push.
exposure:
  discloses: metadata
  actsAsSubject: false
  ingests: secret
  rationale: >-
    The push carries the signed hcp/grants/request response, with its access token, a bearer secret, and the grant,
    which names the person's per-client pseudonym, the categories and the purposes approved. The acknowledgement
    names only the grant.
retention:
  class: durable
  rationale: >-
    The client keeps the grant as its evidence of what it was granted, with the token replaced by its digest, as
    hcp/grants/request says of its response.
maxDocumentBytes:
  request: 1114112
  rationale: >-
    One hcp/grants/request response, bounded at 1 MiB, with this document's own envelope and proof around it. A
    framework bound, not an HCP requirement.
errorCodes:
  - code: hcp/grants/issued:unknownRequest
    meaning: >-
      The carried response answers no request the client made, or one it no longer expects an answer on. It does not take
      the token into use. The provider stops pushing and SHOULD revoke the grant, since no client is using it.
    retryable: false
related:
  - hcp/grants/request
  - hcp/grants/fetch-request
  - hcp/grants/revoked
  - hcp/grants/renew
---

## Abstract

The **HCP — Grant Issued** Trust Task lets an *HCP Provider* push a grant the person has just approved, with its access token, to the *Context Client* whose request it was, instead of the client collecting it by resubmitting [`hcp/grants/request`](../../request/0.3/spec.md). The client acknowledges. It is how a site whose request the provider fetched ([`hcp/grants/fetch-request`](../../fetch-request/0.1/spec.md)) learns of its grant: the site did not send the request and is not polling.

The push carries what the `hcp/grants/request` response carries, to the same client. The binding that task rests on is unchanged: the grant's client is the request's `issuer`, the token is refused from any other VID, and the push goes to a VID that client registered. HCP Core defines no such operation, so this task declares no `carries`. It is a member of the HCP family ([SPEC §9.4](/SPEC.md#94-carried-protocols)). **This version is a draft for review** ([question 78](#pending-hcp-confirmation)).

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

HCP 2.0-draft-3 is itself a draft, and its editors have not published or endorsed this task ([SPEC §6.5](/SPEC.md#65-private-and-unpublished-trust-task-specifications)). This family is a proposal to them. HCP's text is © its authors under CC BY 4.0; this specification was written from that text, with attribution, and where it differs from the HCP text, the HCP text governs.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here. A provider advertises the task through [`trust-task-discovery`](../../../../trust-task-discovery/0.4/spec.md), and **MUST NOT** claim it in its HCP `conformsTo`, *pending HCP confirmation* ([question 1](#pending-hcp-confirmation)).

## Authorization

The push is the provider's answer to the client's own request, which the person approved; the authority is that approval (HCP 6.1.6). The client **MUST** accept a push only where:

- its `issuer` is the provider VID the client trusts for this person, under the rule [`hcp/grants/request`, Parties](../../request/0.3/spec.md#parties) states, and its `proof` verifies;
- the carried `response` is a `#response` document of `hcp/grants/request` whose `proof` verifies as the provider's, whose `issuer` is the push's `issuer`, and whose `threadId` is that of a request the client made, signed by it, addressed to that provider, and not yet answered;
- the response's `recipient`, and its `grant.client.id`, are the VID that signed that request.

Otherwise it refuses with `hcp/grants/issued:unknownRequest` and does not use the token.

## Definitions

- **Context Client**, **HCP Provider**, **grant** and **access token** have their HCP 2.0-draft-3 meanings.
- **Notice VID**: the VID the client gave the provider at registration to receive notices at ([`hcp/grants/revoked`, Parties](../../revoked/0.1/spec.md#parties)). Where the client registered none, the request's `issuer` VID.

### Parties

| Role | Trust Task member |
|---|---|
| HCP Provider | `issuer` of the push, `recipient` of the acknowledgement |
| Context Client, at its notice VID | `recipient` of the push, `issuer` of the acknowledgement |

## Request

The payload is the top-level schema in [`payload.schema.json`](payload.schema.json): `response`, the provider's whole signed [`hcp/grants/request` response](../../request/0.3/spec.md#response) for the client's approved request, `proof` included, exactly as the client would receive it by resubmitting. Carrying the signed response, rather than its members, means the client checks one document by one rule whichever way it arrives, and the grant and token are signed for the same `recipient` as the request's `issuer`.

### The provider pushes the grant

```json
{
  "id": "urn:uuid:3a7d1f9c-6e2b-4c8a-9b5d-0e4f7a2c1d86",
  "type": "https://trusttasks.org/spec/hcp/grants/issued/0.1",
  "issuer": "did:web:context.provider.example",
  "recipient": "did:web:agent.booking.example",
  "issuedAt": "2026-12-04T12:01:31Z",
  "threadId": "urn:uuid:8c1e5a3d-7b9f-4d2a-a6c4-3f0b9e7d2a15",
  "payload": {
    "response": {
      "id": "urn:uuid:9e4b2d1a-7c3f-4a8e-b5d6-2c0e9f1a7b48",
      "type": "https://trusttasks.org/spec/hcp/grants/request/0.3#response",
      "issuer": "did:web:context.provider.example",
      "recipient": "did:web:agent.booking.example",
      "issuedAt": "2026-12-04T12:01:30Z",
      "threadId": "urn:uuid:4b8e2d6a-1c3f-4e7a-9d5b-2a0f6c8e1d47",
      "payload": {
        "accessToken": "hcp_at_4d9a2c7e1b8f3a60",
        "tokenExpiresAt": "2026-12-04T16:01:30Z",
        "grant": {
          "grantId": "urn:uuid:c4d2e1f0-9a8b-4c7d-8e6f-5a4b3c2d1e0f",
          "subject": { "id": "hcp-sub-7b2e40d1" },
          "authorizingPrincipal": { "id": "hcp-sub-7b2e40d1" },
          "client": {
            "id": "did:web:agent.booking.example",
            "name": "Wayfare booking agent",
            "operator": { "id": "booking.example", "name": "Wayfare Travel Ltd" }
          },
          "access": [
            {
              "type": "https://hcp.example/spec/authorization/context-access",
              "actions": ["read"],
              "categories": ["travel_preferences"],
              "purposes": [
                {
                  "code": "https://purposes.example/travel-booking",
                  "description": "Book trips that match how you like to travel"
                }
              ]
            }
          ],
          "scopes": ["hcp:travel_preferences:read"],
          "grantType": "temporary",
          "issuedAt": "2026-12-04T12:01:30Z",
          "expiresAt": "2026-12-04T16:01:30Z",
          "status": "active"
        }
      },
      "proof": {
        "type": "DataIntegrityProof",
        "cryptosuite": "eddsa-jcs-2022",
        "created": "2026-12-04T12:01:30Z",
        "verificationMethod": "did:web:context.provider.example#key-1",
        "proofPurpose": "authentication",
        "proofValue": "z2mDfC3vL8nQe7sYxKp4WuTb1RhA9GjZc6VoNiXdE5yUtMqFkS3aPrHw8LJgB2zCn4TvQe6YsDxKu7MhRf9AiWp3o"
      }
    }
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-12-04T12:01:31Z",
    "verificationMethod": "did:web:context.provider.example#key-1",
    "proofPurpose": "authentication",
    "proofValue": "z4Wn8nLr2YtWc6HbV1eKs9pXa3uMgRz7oNdJi5xQ2yTvE8hC4bSw6kP1jLmG3qZ9nU2vYe7XsRa5KuNhDf8BiWo3m"
  }
}
```

## Response

The client's acknowledgement. The payload is the sub-schema reachable via `$anchor: "response"` in [`payload.schema.json`](payload.schema.json): the `grantId` it took into use. Failures use `trust-task-error` (see [Errors](#errors)).

### The site acknowledges

```json
{
  "id": "urn:uuid:5d2b8e4f-1a6c-4f3e-b9d7-6c0a2e8f4b19",
  "type": "https://trusttasks.org/spec/hcp/grants/issued/0.1#response",
  "issuer": "did:web:agent.booking.example",
  "recipient": "did:web:context.provider.example",
  "issuedAt": "2026-12-04T12:01:32Z",
  "threadId": "urn:uuid:8c1e5a3d-7b9f-4d2a-a6c4-3f0b9e7d2a15",
  "payload": {
    "grantId": "urn:uuid:c4d2e1f0-9a8b-4c7d-8e6f-5a4b3c2d1e0f"
  }
}
```

## Delivery

1. **When.** The provider sends the push once the person has approved and the grant is issued, and **MUST** send it for a request it fetched ([`hcp/grants/fetch-request`](../../fetch-request/0.1/spec.md)). For a request the client sent itself, it **MAY** push as well as answer a resubmission.
2. **Where.** Only to the client's notice VID, over the transports its DID document advertises, TSP before DIDComm, and to no other VID.
3. **Retries.** Until the client acknowledges, the provider retries with a fresh, re-signed push per attempt, each carrying a fresh response with a newly issued access token under the same grant, with backoff, for no longer than the hour of [`hcp/grants/request`, After approval](../../request/0.3/spec.md#after-approval). An attempt's token is never repeated: the provider keeps no copy of a token it sent.
4. **Pull still works.** Within that hour, the client may also collect the grant by resubmitting the request on its thread, from the request's `issuer`, as `hcp/grants/request` says. Whichever reaches it first, the client uses the newest token; every token issued under the grant ends with it.
5. **One grant.** Neither a retry nor a resubmission issues a second grant or appends a second `grant.issued` event.
6. **Decline and expiry.** Nothing is pushed for a request that was declined or whose hold expired; a client that resubmits gets `permissionDenied`, as `hcp/grants/request` says.

## Errors

| Condition | Trust Task error |
|---|---|
| The payload fails the schema | `malformedRequest` |
| The `issuer` is not the provider the client trusts, or the proof fails | `permissionDenied` |
| The carried response fails the checks of [Authorization](#authorization): no request of the client on its `threadId` awaits an answer, or it is not addressed to the VID that signed that request | `hcp/grants/issued:unknownRequest`, `retryable: false` |

## Repeated requests

A re-delivered document with the same `id` and content is absorbed by [SPEC §7.2 item 11](/SPEC.md#72-consumer-requirements) and answered with the original acknowledgement. A later attempt for a grant the client already took into use is acknowledged again; the client keeps the newest token.

## Pending HCP confirmation

HCP 2.0-draft-3 leaves the following points open. This specification takes the reading stated for each, and will follow the HCP editors' answer when they give one. The question numbers are those of [the list of questions put to the editors](../../../_shared/0.1/QUESTIONS.md).

- **Question 1 — conformance claims.** A provider **MUST NOT** claim this task in its HCP `conformsTo`.
- **Question 25 — the token in a Trust Task document.** The push carries the `hcp/grants/request` response itself, with its token and grant.
- **Question 78 — pushing the token.** HCP's token reaches the client in the token response to its own request (HCP 13.3). Here the provider pushes it, to a VID the client registered, in answer to the client's own signed request, and retries for an hour.

## What HCP requires that a document cannot express

- The person's affirmative act that issued the grant (HCP 6.1.6).
- That the client keeps the token secret and presents it only to the provider (HCP 3.11).

## Security & Privacy

### Data carried

The push carries the signed response, with a bearer access token and the grant. The token **MUST** travel only to the client's notice VID, and is handled as [`hcp/grants/request`, The access token](../../request/0.3/spec.md#the-access-token) says: never logged, never in a model's context, replaced by `accessTokenDigest` in any record kept. The acknowledgement carries a `grantId`.

### Correlation

The push joins the grant to the request by the carried response's `threadId`, by design. `threadId` **SHOULD** be fresh per push.

### Retention

The provider keeps a record of each attempt and of the acknowledgement with the `grant.issued` event, and keeps no copy of any token it sent. The client keeps the grant as its evidence, without the token.

### Consent/purpose

The push delivers what the person approved; it is not itself consent. The data in the document is used only to deliver the grant ([SPEC §7.3 item 13](/SPEC.md#73-specification-requirements)).
