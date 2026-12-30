---
slug: rooms/owner/state-tier
version: "0.1"
title: "Rooms Owner — State Tier"
summary: "A room's owner asks their own agent to sign, as the room, a statement of the room's tier, keep it, and hand it to the hosts serving the room, so that every member can check the tier against the room's own key."
status: draft
targetFrameworkVersion: "0.8.0"
category: ai-agents
keywords: [rooms, owner, tier, visibility, statement]
authors:
  - Glenn Gore (https://github.com/stormer78)
parties:
  - role: Owner
    requirement: REQUIRED
    member: issuer
    identifierScope: pairwise
  - role: KeyHolder
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: REQUIRED
  rationale: "The recipient signs as the ROOM, and members decide by what it signs what they may let a host see. Nothing about this may rest on the transport."
issuedAtRequirement:
  requirement: REQUIRED
  rationale: "Consequential, so SPEC §7.3 item 17 sets REQUIRED as the floor."
sideEffects:
  level: mutating
  rationale: "Signs and durably keeps the room's statement, and makes outbound requests that hand it to each host."
retryClass: harmless
subjectPath: /roomId
exposure:
  discloses: metadata
  ingests: metadata
  actsAsSubject: true
  rationale: "The recipient speaks to each host as its principal, presenting the owner's `admin` authority, and hands it a statement of a tier the host already knows."
retention:
  class: durable
  rationale: "The recipient keeps the statement with the room's key, to hand it to a host the room moves to."
uncheckedRules:
  - member: "/$defs/Response/properties/deliveries"
    rule: "`deliveries` holds exactly one entry per host in the request's `hosts`, in its order, and is empty when the request named none."
    source: "Conformance"
  - member: "/$defs/Delivery/properties/code"
    rule: "`code` is present when `outcome` is `refused`, and absent otherwise."
    source: "Conformance"
errorCodes:
  - code: rooms/owner/state-tier:noSigningKey
    meaning: "The recipient holds no key by that identifier, or the key is not one its caller may name. Also answered when the room's DID document lists an ML-DSA key for `assertionMethod` and the recipient cannot sign with every algorithm listed there."
    retryable: false
  - code: rooms/owner/state-tier:noAuthority
    meaning: "`hosts` was given, and the recipient holds no authority credential conferring `admin` on this room for its caller, so it cannot present one to a host. Nothing was signed."
    retryable: false
  - code: rooms/owner/state-tier:tierDiffers
    meaning: "`visibility` is not the tier the recipient registered the room at, or signed for it before, or that a host in the request answers. Nothing was signed."
    retryable: false
  - code: rooms/owner/state-tier:tierUnknown
    meaning: "The recipient did not register the room, has signed no statement for it, and could not read its tier from any host in the request, so it has nothing to compare `visibility` with. Nothing was signed."
    retryable: true
related:
  - rooms/tier/put
  - rooms/info
  - rooms/owner/register
  - rooms/owner/revoke
  - rooms/create
---

## Abstract

A room's owner asks their **key holder** to state the room's **tier** — `open`, `attributed` or `private` — in the room's own name. The key holder signs a [`RoomTierStatement`](../../../_shared/0.1/tier.schema.json) with the room's key, keeps it, returns it, and hands it to the hosts serving the room with [`rooms/tier/put`](../../../tier/put/0.1/spec.md).

The tier decides what a member may let the room's host see. A statement signed by the room can be checked by anyone who can resolve the room's DID.

An owner does this once, after registering the room ([`rooms/owner/register`](../../register/0.3/spec.md)), and again when the room's signing keys change. It works for a room that exists already in the same way.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.8.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming recipient:

1. **MUST** refuse with `noSigningKey` when it holds no key by `signingKeyId` that its caller may name, and with `noAuthority` when `hosts` is given and it holds no `admin` authority for its caller to present, before signing anything.
2. **MUST** compare `visibility`, before signing, with the tier it registered the room at with this key, and with that of the statement it signed before. Where it has neither, it **MUST** ask the hosts in `hosts`, in their order, with [`rooms/info`](../../../info/0.6/spec.md) under its caller's `read` authority, until one answers. It **MUST** refuse with `tierDiffers` where a tier it compared is another one, and with `tierUnknown` where it has nothing to compare with. A statement cannot be taken back, so a mistake has to be found before it is signed.
3. **MUST** sign the statement as `roomId`, as `RoomTierStatement` and [`RoomProof`](../../../_shared/0.6/room.schema.json) state: with `signingKeyId`, and with a key of every other algorithm the room's DID document lists for `assertionMethod` where it lists an ML-DSA key there. Where it cannot make one of those proofs it **MUST** refuse with `noSigningKey` and sign nothing.
4. **MUST NOT** sign a new statement where the one it holds still verifies against the room's DID document: it answers with that one, and delivers it.
5. **MUST** keep the statement durably, with the room's key, before delivering it.
6. **MUST** deliver it to each of `hosts` with [`rooms/tier/put`](../../../tier/put/0.1/spec.md), presenting its caller's `admin` authority, and report each outcome in `deliveries`. It **MUST NOT** report a host as `accepted` unless that host answered with the same `visibility` and an `issuedAt` not earlier than the statement's. A host that does not serve `rooms/tier/put` is `refused`, with the code it answered. `deliveries` has one entry per host, in the order of `hosts`; `code` is present when the outcome is `refused`, and only then.
7. **MUST** answer successfully once the statement is signed and kept, whatever became of the deliveries.

A recipient that holds a statement for a room and registers the room with another host **SHOULD** hand it to that host once the registration is accepted.

An **owner**, or a surface acting for one, **SHOULD** say to the person who asked that members at a host whose outcome is not `accepted` still learn the tier from that host alone. It **MAY** hand `statement` to a member itself, with an invitation for instance: it is as good from any hand.

The retry class ([SPEC §7.3](/SPEC.md#73-specification-requirements) item 25) is `harmless`: a repeat signs nothing new and delivers the statement again.

## Authorization

**The entitlement is control of the room's signing key**, exactly as for [`rooms/owner/issue-authority`](../../issue-authority/0.2/spec.md): this recipient signs as the room, and a caller who may name the room's key may state its tier. Delivery additionally needs `admin` at each host, which the recipient presents for its caller.

Per [SPEC §7.2 item 10](/SPEC.md#72-consumer-requirements), verifying the VID, `issuer`, `recipient` or `proof` establishes *who sent this* and *that it is unaltered* — never that they were entitled to the outcome.

## Definitions

- **`roomId`** — the room. **`signingKeyId`** — the held key that signs as the room.
- **`visibility`** — the tier the room was created with.
- **`hosts`** — the hosts to hand the statement to.
- **`statement`** (response) — the signed statement the recipient holds.
- **`deliveries`** (response) — what each host did with it.

## Request

An **Owner** sends this to their **KeyHolder**. The payload is the top-level schema in [`payload.schema.json`](payload.schema.json).

### Stating the tier of a room at one host

```json
{
  "id": "urn:uuid:6c2a0f45-3b8f-4d9c-8e72-4f1a9b2c3b01",
  "type": "https://trusttasks.org/spec/rooms/owner/state-tier/0.1#request",
  "issuer": "did:example:owner",
  "recipient": "did:example:keyholder",
  "issuedAt": "2027-01-12T09:29:59Z",
  "threadId": "urn:uuid:6c2a0f45-3b8f-4d9c-8e72-4f1a9b2c3bff",
  "payload": {
    "roomId": "did:webvh:QmRoom:rooms.northwind.example:deal",
    "signingKeyId": "room-deal-signing",
    "visibility": "attributed",
    "hosts": [
      "did:web:rooms.northwind.example"
    ]
  }
}
```

## Response

The **KeyHolder** answers with the sub-schema reachable via `$anchor: "response"` in [`payload.schema.json`](payload.schema.json). Failures use a `trust-task-error` document rather than a `#response`, per [SPEC §8.1](/SPEC.md#81-the-trust-task-error-specification).

### Signed, and held by the host

```json
{
  "id": "urn:uuid:6c2a0f45-3b8f-4d9c-8e72-4f1a9b2c3b02",
  "type": "https://trusttasks.org/spec/rooms/owner/state-tier/0.1#response",
  "issuer": "did:example:keyholder",
  "recipient": "did:example:owner",
  "issuedAt": "2027-01-12T09:30:02Z",
  "threadId": "urn:uuid:6c2a0f45-3b8f-4d9c-8e72-4f1a9b2c3bff",
  "payload": {
    "statement": {
      "type": "roomTierStatement",
      "roomId": "did:webvh:QmRoom:rooms.northwind.example:deal",
      "visibility": "attributed",
      "issuedAt": "2027-01-12T09:30:00Z",
      "proof": {
        "type": "DataIntegrityProof",
        "cryptosuite": "eddsa-jcs-2022",
        "verificationMethod": "did:webvh:QmRoom:rooms.northwind.example:deal#key-0",
        "proofPurpose": "assertionMethod",
        "created": "2027-01-12T09:30:00Z",
        "proofValue": "z3FXQjecWufY46yg5abdVZsXqLhxhueuSoZgNSARiKBk9czhSePTFehP8c3PGfb6a22gkfUKcuiBNPvFaEb5PNoq9"
      }
    },
    "deliveries": [
      {
        "host": "did:web:rooms.northwind.example",
        "outcome": "accepted"
      }
    ]
  }
}
```

### Signed; the host does not serve `rooms/tier/put`

```json
{
  "id": "urn:uuid:6c2a0f45-3b8f-4d9c-8e72-4f1a9b2c3b03",
  "type": "https://trusttasks.org/spec/rooms/owner/state-tier/0.1#response",
  "issuer": "did:example:keyholder",
  "recipient": "did:example:owner",
  "issuedAt": "2027-01-12T09:30:02Z",
  "threadId": "urn:uuid:6c2a0f45-3b8f-4d9c-8e72-4f1a9b2c3bff",
  "payload": {
    "statement": {
      "type": "roomTierStatement",
      "roomId": "did:webvh:QmRoom:rooms.northwind.example:deal",
      "visibility": "attributed",
      "issuedAt": "2027-01-12T09:30:00Z",
      "proof": {
        "type": "DataIntegrityProof",
        "cryptosuite": "eddsa-jcs-2022",
        "verificationMethod": "did:webvh:QmRoom:rooms.northwind.example:deal#key-0",
        "proofPurpose": "assertionMethod",
        "created": "2027-01-12T09:30:00Z",
        "proofValue": "z3FXQjecWufY46yg5abdVZsXqLhxhueuSoZgNSARiKBk9czhSePTFehP8c3PGfb6a22gkfUKcuiBNPvFaEb5PNoq9"
      }
    },
    "deliveries": [
      {
        "host": "did:web:rooms.northwind.example",
        "outcome": "refused",
        "code": "unsupportedType"
      }
    ]
  }
}
```

## Security & Privacy

**A statement cannot be withdrawn.** Whoever holds one can show it for as long as the room's DID document lists the key that signed it. That is no loss, because the tier does not change; it is why item 2 checks the tier first.

### Data carried

A room, a key identifier, a tier and hosts in; a signed statement and each host's outcome out. No member of the room is named.

### Correlation

Each host learns that the owner's administrator handed it a statement. It learns nothing about the room that it did not know. The key holder already knows the room, its hosts and its key.

### Retention

The key holder keeps the latest statement with the room's key, and no earlier one.

### Consent/purpose

The purpose is to let the room's members check its tier. Per [SPEC §7.3 item 13](/SPEC.md#73-specification-requirements) this specification does not declare that consent, approval or a step-up is required.
