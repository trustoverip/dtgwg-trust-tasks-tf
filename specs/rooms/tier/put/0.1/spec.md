---
slug: rooms/tier/put
version: "0.1"
title: "Rooms Tier — Put"
summary: "An administrator of a data room hands its host the room's own signed statement of the room's tier, which the host keeps and passes on to members with rooms/info, so that a member can check the tier itself."
status: draft
targetFrameworkVersion: "0.8.0"
category: access-control
keywords:
  - room
  - tier
  - visibility
  - statement
authors:
  - Glenn Gore (https://github.com/stormer78)
parties:
  - role: Administrator
    requirement: REQUIRED
    member: issuer
    identifierScope: pairwise
  - role: Host
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: REQUIRED
  rationale: "Authority is the room-issued chain in the payload, whose leaf must be the party the host authenticated. Without a proof there is nobody to bind the chain to. The same rule as every other rooms/* task."
issuedAtRequirement:
  requirement: REQUIRED
  rationale: "Consequential, so SPEC §7.3 item 17 sets REQUIRED as the floor. A replay changes nothing, since a host keeps the later of two statements."
sideEffects:
  level: mutating
  rationale: "Replaces the statement the host holds for the room. The room's tier does not change."
retryClass: harmless
subjectPath: /roomId
exposure:
  discloses: none
  ingests: metadata
  actsAsSubject: false
  rationale: "The statement says what the host was told when the room was created. The presentation discloses the delivering administrator on `open` and `attributed` rooms."
retention:
  class: durable
  rationale: "The host keeps the statement for as long as it serves the room, to pass it on to members."
uncheckedRules:
  - member: "/properties/roomId"
    rule: "`roomId` equals `statement.roomId`."
    source: "Conformance"
errorCodes:
  - code: rooms/tier/put:statementInvalid
    meaning: "The statement is not one the room signed for this room: its `roomId` differs from the request's, or its proof does not verify as `RoomProof` states. Nothing changed."
    retryable: false
  - code: rooms/tier/put:tierDiffers
    meaning: "The statement names another tier than the one the host holds the room at. Nothing changed. A room's tier is fixed at creation, so one of the two is wrong."
    retryable: false
related:
  - rooms/owner/state-tier
  - rooms/info
  - rooms/create
  - rooms/revocations/put
---

## Abstract

The **Rooms Tier — Put** Trust Task gives a room's host the room's own statement of its **tier**: whether the room is `open`, `attributed` or `private`. The statement is signed with the room's key ([`RoomTierStatement`](../../../_shared/0.1/tier.schema.json)). The host passes it on, unaltered, to every member that asks about the room with [`rooms/info/0.6`](../../../info/0.6/spec.md).

The tier decides what a member may let the host see: on an `open` room the host reads every record. With the statement, a member's agent checks the tier itself, against the room's DID document.

The room's key holder makes the statement with [`rooms/owner/state-tier`](../../../owner/state-tier/0.1/spec.md), and normally sends this task itself.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.8.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **producer** (an administrator of the room — normally the owner's key holder):

1. **MUST** present a chain conferring `admin` at the room's scope.
2. **MUST** deliver the statement unaltered, as the room signed it, every member of a proof set included and in its order.

A conforming **consumer** (the host):

1. **MUST** verify the presentation under the chain rules of [`rooms/records/put`](../../../records/put/0.3/spec.md), and **MUST** refuse one that does not confer `admin` with the framework's standard `permissionDenied`.
2. **MUST** refuse with `statementInvalid` a statement whose `roomId` is not the request's, or whose `proof` does not verify as [`RoomProof`](../../../_shared/0.6/room.schema.json) states with the room as the signer.
3. **MUST** refuse with `tierDiffers` a statement whose `visibility` is not the tier it holds the room at. It **MUST NOT** change the room's tier because of a statement.
4. **MUST** keep the later of the delivered statement and the one it holds, by `issuedAt`, store it durably before answering, and answer with the one it then holds. A repeat of the statement it holds is answered in the same way.
5. **MUST** serve the held statement in [`rooms/info/0.6`](../../../info/0.6/spec.md), exactly as delivered.

The retry class ([SPEC §7.3](/SPEC.md#73-specification-requirements) item 25) is `harmless`: a repeat leaves the same statement in place.

## Authorization

The authority this task presupposes is **`admin` at the room's scope**, conferred by the room and presented as an authority chain verified link by link to a credential the room issued. The host consults no access-control list of its own.

The presentation authorizes the **delivery** only. What the statement says is the room's, by the room's signature: an administrator who does not hold the room's key can deliver a statement and cannot write one.

Per [SPEC §7.2 item 10](/SPEC.md#72-consumer-requirements), verifying the VID, `issuer`, `recipient` or `proof` establishes *who sent this* and *that it is unaltered* — never that they were entitled to the outcome.

## Definitions

- **Tier** — the room's `Visibility` ([`rooms/_shared/0.6`](../../../_shared/0.6/room.schema.json)): how much of the room its host can see. Fixed when the room is created.
- **`statement`** — a `RoomTierStatement` ([`tier.schema.json`](../../../_shared/0.1/tier.schema.json)).
- **`visibility`**, **`issuedAt`** (response) — those of the statement the host now holds.

## Request

An **Administrator** (`issuer`) sends this to the room's **Host** (`recipient`). The payload is the top-level schema in [`payload.schema.json`](payload.schema.json).

### The statement of an `attributed` room

```json
{
  "id": "urn:uuid:6c2a0f45-3b8f-4d9c-8e72-4f1a9b2c3a01",
  "type": "https://trusttasks.org/spec/rooms/tier/put/0.1#request",
  "issuer": "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK",
  "recipient": "did:web:rooms.northwind.example",
  "issuedAt": "2027-01-12T09:30:01Z",
  "threadId": "urn:uuid:6c2a0f45-3b8f-4d9c-8e72-4f1a9b2c3aff",
  "payload": {
    "roomId": "did:webvh:QmRoom:rooms.northwind.example:deal",
    "presentation": {
      "membership": "eyJhbGciOiJFZERTQSJ9.membership.sig",
      "authority": [
        "eyJhbGciOiJFZERTQSJ9.authority-admin.sig"
      ]
    },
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
    }
  }
}
```

## Response

The **Host** answers with the sub-schema reachable via `$anchor: "response"` in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error`.

### Kept

```json
{
  "id": "urn:uuid:6c2a0f45-3b8f-4d9c-8e72-4f1a9b2c3a02",
  "type": "https://trusttasks.org/spec/rooms/tier/put/0.1#response",
  "issuer": "did:web:rooms.northwind.example",
  "recipient": "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK",
  "issuedAt": "2027-01-12T09:30:01Z",
  "threadId": "urn:uuid:6c2a0f45-3b8f-4d9c-8e72-4f1a9b2c3aff",
  "payload": {
    "roomId": "did:webvh:QmRoom:rooms.northwind.example:deal",
    "visibility": "attributed",
    "issuedAt": "2027-01-12T09:30:00Z"
  }
}
```

## Security & Privacy

**Whose word it is.** The statement is the room's, whoever hands it over. A member **MAY** get it from the owner and not from the host. [`rooms/info/0.6`](../../../info/0.6/spec.md), *Reading the tier*, says what a member does with it, and what it does without one.

### Data carried

A presentation and the statement: a room, its tier, a time and a signature. The host knew the first two.

### Correlation

The presentation names the administrator on `open` and `attributed` rooms, as every presentation there does, and on a `private` room it proves an administrator without naming one. The statement names nobody.

### Retention

The host keeps the latest statement for as long as it serves the room, and discards it with the room.

### Consent/purpose

The statement is held to be passed on to the room's members. A host **MUST NOT** publish it: that a room exists, and how closed it is, is for its members.
