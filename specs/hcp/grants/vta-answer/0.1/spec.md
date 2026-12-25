---
slug: hcp/grants/vta-answer
version: "0.1"
title: "HCP — VTA Answer"
summary: The person's VTA, answering a site's "which VTA?" code, names itself to the site as the signed issuer of the answer, so the site can send its grant request there knowing which DID answered.
status: draft
targetFrameworkVersion: "0.8.0"
category: access-control
keywords: [hcp, human-context-protocol, grant, connect, qr-code, scan, vta, answer]
parties:
  - role: The person's VTA (an HCP Provider), answering for the person who scanned the code
    requirement: REQUIRED
    member: issuer
  - role: The site, the Context Client that showed the code, at the `did:peer` the code names
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: REQUIRED
  rationale: >-
    The site contacts the DID that answers and sends it a grant request, so it must know which DID answered and that the
    answer was not altered. Without a proof anyone who sees the code's id could name a VTA of their own.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: >-
    The answer starts a grant request, which is consequential; a re-delivered answer must be placeable in the
    duplicate-execution window and must not start the request twice.
sideEffects:
  level: mutating
  rationale: >-
    The site takes the answering DID as the VTA it asks for a grant and sends it an hcp/grants/request. Nothing changes at
    the VTA; the person still decides on the request there.
delivery: synchronous
retryClass: harmless
exposure:
  discloses: metadata
  actsAsSubject: false
  ingests: metadata
retention:
  class: exchange
  rationale: >-
    The site needs the answer only until the person decides on the request it starts, and for the code's lifetime to
    refuse a second answer.
errorCodes: []
related:
  - hcp/grants/request
  - hcp/grants/fetch-request
  - hcp/grants/issued
---

## Abstract

The **HCP — VTA Answer** Trust Task is how a person's VTA tells a site, which does not yet know any VTA, which VTA the person uses. The site shows a "which VTA?" code (a trigger link naming a one-time request id and a `did:peer` on the site's own mediator). The person's wallet asks the person, and on yes the VTA, as issuer, sends this task to that `did:peer`. The site then sends [`hcp/grants/request`](../../request/0.3/spec.md) to the VTA that answered and waits for the person to decide there.

It replaces a private, unauthenticated message that wallets sent for the same purpose (`keyring/hcp/vta-answer/1.0`, carrying `{ id, vtaDid, decision }`). The change that matters is the signature: the answer is a signed document whose `issuer` is the VTA, so a site learns which DID answered, and that the answer was not altered, instead of trusting whoever sent a message to the code's address. A signature does not show that the answerer is the person at the site's screen (see [An answer by someone else](#an-answer-by-someone-else)).

This task serves a stopgap. The VTI links specification registers the flow that shows the code (`vta-ask`) only until wallets implement the one-scan `hcp-fetch` flow, which needs no "which VTA?" step. When wallets do, that flow is removed and this task is retired with it.

HCP Core defines no such operation, so this task declares no `carries`. It is a member of the HCP family ([SPEC §9.4](/SPEC.md#94-carried-protocols)). **This version is a draft for review.**

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.8.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

HCP 2.0-draft-3 is itself a draft, and its editors have not published or endorsed this task ([SPEC §6.5](/SPEC.md#65-private-and-unpublished-trust-task-specifications)). This family is a proposal to them.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

## The exchange

1. **The site makes a code.** It makes a `did:key` for the grant client, a request id (a lower-case version 4 UUID) and a `did:peer` on its own mediator, and shows a trigger link whose sender is that `did:peer`, whose `_id` is the request id and whose `_exp` is at most 10 minutes ahead (a reader refuses a code whose `_exp` is more than 660 seconds ahead, as the links specification states for `hcp-fetch`). The link may also name the grant client (in VTI, `_agent`, VTI-LNK-143). The link's format and the flow's registration are the links specification's (in VTI, flow `https://link.trustoverip.org/vti/flow/vta-ask/0.1`).
2. **The wallet asks the person**, and on yes the person's VTA sends this task to the `did:peer`, with the request id as `requestId`.
3. **The site checks the answer** (below) and sends `hcp/grants/request` to the VTA, on the thread `urn:uuid:` followed by the request id. The request's `issuer` is the grant client of step 1, and **MUST** be the one the code named where it named one: the wallet finds the request by that client and that thread.
4. The person decides on that request, through their Management Client, as for any `hcp/grants/request`. The match number some wallets ask for is a convention of those wallets and is not part of this task.

## Authorization

The authority is the code. The site made a request id, showed it only to the person at its screen, and accepts one answer to it; an answer that names that id, from a VTA that proves itself, is what the site was waiting for. That is the whole entitlement: the answer carries no access, and starts only a request the person still decides on. The consumer enforces it by the rules below (single answer, unexpired, proof verified). The proof establishes which DID answered and that the document is unaltered, never that the person approved or that the answerer is the person at the screen ([SPEC §7.2 item 10](/SPEC.md#72-consumer-requirements)).

## Definitions

- **VTA**: the HCP Provider that serves the person and answers, the `issuer`.
- **Site**: the Context Client that showed the code, the `recipient`, at the `did:peer` the code names.
- **Code**: the trigger link the site shows. Its `_id` is the request id; its `_exp` is its end.
- `requestId`: the code's `_id`.

`requestId` is a lower-case hyphenated version 4 UUID, not a base64url handle as `hcp/grants/fetch-request` takes (22 to 256 characters). Its written form (36 characters of the base64url alphabet) meets the links specification's rule for `_id` (VTI-LNK-033), which is why the schema needs no looser or stricter pattern for it; the 122 random bits of a version 4 UUID are fewer than that rule's 128, a departure the links specification states for the two connect-scan flows. The schema stays strict (one spelling, never a 22-character handle) so that the same string is the code's `_id`, this `requestId` and the thread `urn:uuid:<requestId>`.

### Parties

| Role | Trust Task member |
|---|---|
| The person's VTA | `issuer` |
| The site | `recipient` (the `did:peer` of the code) |

## Request

The producer is the person's VTA, the recipient the site's `did:peer`. The payload is the top-level schema in [`payload.schema.json`](payload.schema.json): `requestId`, the code's `_id`, and nothing else. The VTA's DID is the `issuer`; the payload does not repeat it.

```json
{
  "id": "urn:uuid:5d1a8c3e-7b24-4f69-a0e2-3c9b6d8f1a47",
  "type": "https://trusttasks.org/spec/hcp/grants/vta-answer/0.1",
  "issuer": "did:webvh:QmPEQVM1JPTyrvEgBcDXwjK4TeyLGSX1PxZ4rVyNd8HcUa:vta.person.example",
  "recipient": "did:peer:2.Vz6Mkf8TtQJcu4yRGkPeMGACtwMBPN2dbKgK48adQ2jWAE13B.Ez6LSjXk7cZuKujKSHp3KraSJCeUZAeyTKK6BfLK2ab5MnNCt.SeyJ0IjoidHNwIiwicyI6ImRpZDp3ZWI6bWVkaWF0b3IuZXhhbXBsZS5vcmcifQ",
  "issuedAt": "2026-12-19T12:00:00Z",
  "expiresAt": "2026-12-19T12:10:00Z",
  "payload": {
    "requestId": "9f1c2b7e-4a3d-4e8b-a6c5-0d7e1f2a3b4c"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-12-19T12:00:00Z",
    "verificationMethod": "did:webvh:QmPEQVM1JPTyrvEgBcDXwjK4TeyLGSX1PxZ4rVyNd8HcUa:vta.person.example#key-1",
    "proofPurpose": "authentication",
    "proofValue": "z2Kp8nLr2YtWc6HbV1eKs9pXa3uMgRz7oNdJi5xQ2yTvE8hC4bSw6kP1jLmG3qZ9nU2vYe7XsRa5KuNhDf8BiWo3m"
  }
}
```

The task has no response: the site's next message, the grant request, is its reply. A site that cannot use an answer sends nothing, and the code expires ([What the site checks](#what-the-site-checks)).

The producer **MUST** set `expiresAt`, no later than the code's `_exp`: an answer is of no use after its code. The site holds an answer to the code's own end as well, whatever `expiresAt` says. A repeat of the task costs nothing, because the site takes one answer for a code; hence `retryClass: harmless`.

## What the site checks

A site **MUST** act on an answer only if all of these hold, and **MUST** otherwise ignore it without acting and without a reply that says why:

1. the document is addressed to the `did:peer` of an unexpired code the site made, has not itself expired, and carries a `proof` that verifies against a key of the `issuer`'s resolved DID document, authorised for `authentication` (SPEC §7.2); a document with no proof, or one that does not verify, is ignored;
2. `payload.requestId` is the `_id` of that code;
3. **no answer has been accepted for that code.** The site takes the first answer that passes these checks and ignores every later one, whoever sent it; a second answer changes nothing the site holds;
4. the site applies its own host rules to the `issuer` DID and to every endpoint host and mediator in its resolved document before it contacts either (in VTI, VTI-LNK-060). An answer that breaks them is ignored and the site contacts nothing.

The site then contacts the `issuer` and sends it the grant request. It **MUST NOT** send it to any other DID, and **MUST NOT** take the VTA's address from anywhere but the `issuer`.

## Carriage

The answer is delivered to the `did:peer` over a transport that does not authenticate the transport sender as a DID other than the `issuer`: the VTA sending it itself, or an anonymous (unauthenticated-sender) delivery, such as DIDComm anoncrypt, by a wallet that obtained the signed document from the VTA. A producer **MUST NOT** deliver it from a sender identity that differs from the `issuer` where the transport authenticates the sender, since [SPEC §4.8.1](/SPEC.md#481-precedence-of-in-band-over-transport-derived-identity) requires the two to match. The transport sender, when absent, is not a cross-check.

## An answer by someone else

Anyone who sees the code can answer it first with a VTA of their own, and a signature is valid for that VTA too. The site then sends its grant request to that VTA, and the person at the site's screen sees data from a person they do not know. This task cannot prevent it: it shows which DID answered, not that the answerer is the visitor. The site **MUST** therefore have the visitor confirm what arrived before it uses or stores it, and **SHOULD** show the code only on the visitor's own screen and keep its lifetime short.

## A decline

A wallet whose person says no sends nothing. A decline that arrived with no issuer and no proof would be unauthenticated, and a site **MUST NOT** treat anything unsigned as an answer. The site's wait ends at the code's expiry.

## Security & Privacy

### Data carried

The task carries the request id, which the site made, and, as the `issuer`, the DID of the person's VTA, which tells the site who serves the person. It carries nothing about the person or their identities. A producer **MUST NOT** add members to say more.

### Correlation

The site learns the VTA's DID and, from the hosts it names, which mediator and DID host serve it; those persist across sites and let sites that share information tell that one person's VTA was the same. The person's wallet therefore asks before it sends. A producer **SHOULD** deliver from no stable address of its own, and `id` and the document **SHOULD** be fresh per code.

### Retention

A site **SHOULD** keep the answer until the request it starts is decided, and the request id until the code expires, so it can ignore a second answer; then discard both.

### Consent/purpose

The answer discloses the VTA's DID to the site, for the purpose of sending the grant request. It is not consent to any grant: the person decides on the request at their VTA. Whoever sends it **MUST** have the person's yes first.
