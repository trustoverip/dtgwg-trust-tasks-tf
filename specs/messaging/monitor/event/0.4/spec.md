---
slug: messaging/monitor/event
version: "0.4"
extends: "0.3"
title: "Messaging — Traffic Monitor Event"
summary: "One-way batch of traffic-metadata events — each tagged, where the mediator classified it, with whether its envelope was post-quantum hybrid, classical or unencrypted — and opted-in mux membership events, pushed to a live monitor subscriber, sequence-numbered and heartbeated."
status: draft
targetFrameworkVersion: "0.6.0"
category: messaging
keywords: [messaging, monitor, event, traffic, push, observability, mux, membership, post-quantum, ml-kem, pqc]
parties:
  - role: Mediator
    requirement: REQUIRED
    member: issuer
  - role: Subscriber
    requirement: REQUIRED
    member: recipient
proofRequirement:
  request: RECOMMENDED
  rationale: >-
    Batches are produced by the mediator at high frequency and delivered over a channel that already authenticates the mediator as sender; a display-only consumer gains little from a per-batch signature, but a consumer that persists events or acts on them SHOULD require one.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: >-
    A batch has no response, so a subscriber cannot detect a replayed or re-delivered batch by correlating a reply; issuedAt, alongside seq, places each batch in time so a stale one is recognisable and a stalled stream is distinguishable from a quiet one.
sideEffects:
  level: none
  rationale: >-
    The subscriber displays or records the events; receiving a batch changes nothing at the mediator and nothing about any message or connection.
exposure:
  discloses: none
  actsAsSubject: false
  ingests: metadata
  rationale: >-
    The batch carries traffic metadata into the subscriber — counterparties, timing, sizes, protocols, envelope protection classes, refusal codes — and, where the subscription opted in, mux membership metadata — which member DID attached to or detached from which principal's connection, over which wire, through a grant or an attach, and why. Never a message body.
retention:
  class: transient
  rationale: >-
    Events are live display data for a troubleshooting session; a subscriber that keeps them has chosen to build a traffic log.
uncheckedRules:
  - member: "/properties/events/items/properties/pqKem"
    rule: "`pqKem` is present only when the event's `envelope` is `pqHybrid`."
    source: "messaging/monitor/event 0.4, Producer rule 11"
errorCodes: []
related:
  - messaging/monitor/subscribe
  - messaging/monitor/unsubscribe
  - messaging/mux/event
  - messaging/mux/connections
---

## Abstract

The **Messaging — Traffic Monitor Event** Trust Task is the push half of the traffic monitor opened by [`messaging/monitor/subscribe`](../../subscribe/0.3/spec.md). This version is sent only to subscriptions opened, or last renewed, with `messaging/monitor/subscribe` 0.3. The mediator sends batches of [`MonitorEvent`](../../../_shared/0.4/mediator-ops.schema.json#/$defs/MonitorEvent)s: arrivals, deliveries, forwards, refusals with their codes, expiries and deletions, each tagged with channel and protocol and, where the mediator classified it, with how the message's envelope was protected: post-quantum hybrid, classical, or not encrypted at all. A subscription that opted in also receives [`MonitorMembershipEvent`](../../../_shared/0.3/mediator-ops.schema.json#/$defs/MonitorMembershipEvent)s: a member DID attached to or detached from a principal's mux connection, with the reason. They travel over the subscriber's live connection. There is no response.

The batch envelope is designed so that the subscriber never has to infer the tap's health:

- `seq` makes lost batches visible.
- `dropped` and `membershipDropped` make discarded events visible.
- `envelope` makes the post-quantum protection of each message visible, and its absence makes an unclassified message visible as unknown rather than as a class.
- A heartbeat makes a dead stream visible.
- `expiresAt` makes the approaching lease end visible.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

## Changes from 0.3

- `events` now carries [`MonitorEvent`](../../../_shared/0.4/mediator-ops.schema.json#/$defs/MonitorEvent) from `messaging/_shared/0.4/mediator-ops`: the `_shared/0.3` `MonitorEvent` with two optional members added.
  - **`envelope`** — an [`EnvelopeProtection`](../../../_shared/0.4/mediator-ops.schema.json#/$defs/EnvelopeProtection): `pqHybrid`, `classical` or `unencrypted`. Absent means the mediator did not classify the message, and reads as unknown.
  - **`pqKem`** — a [`PqKem`](../../../_shared/0.4/mediator-ops.schema.json#/$defs/PqKem), `mlkem768` or `mlkem1024`, present only beside `envelope: "pqHybrid"`.
- Producer rules 11 to 13 say how the mediator classifies an envelope and on which events it reports the class.
- Nothing else changes. `membership`, `membershipDropped` and every other member are as in 0.3.
- **0.4 batches go only to a `messaging/monitor/subscribe` 0.3 subscription** (Producer rule 1). Consumers dispatch batches on their exact Type URI, so the subscribe version is how a subscriber says which event version it reads: a 0.2 subscription keeps receiving 0.3 batches and a 0.1 subscription 0.2 batches, as [`messaging/monitor/subscribe`](../../subscribe/0.3/spec.md) 0.3 Consumer rule 6 requires.
- `extends: "0.3"` holds at the schema level: every 0.4 batch with `envelope` and `pqKem` removed is a valid 0.3 batch. It does not license sending 0.4 batches to a subscription that did not ask for them.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **producer** (the mediator) **MUST**:

1. Emit documents whose `type` is `https://trusttasks.org/spec/messaging/monitor/event/0.4` only to a subscription opened, or last renewed, with `messaging/monitor/subscribe` 0.3, and never to one opened or renewed with an earlier version, with itself as `issuer`, the subscriber as `recipient`, and an `issuedAt`. It **SHOULD** include a `proof`.
2. Number batches per subscription starting at `seq: 1`, increasing by exactly 1 per batch sent, heartbeats included.
3. Include in `events` only traffic events that match the subscription's effective filter, in the order the mediator observed them, at most 500 per batch, and none at all when the subscription turned traffic events off.
4. Report in `dropped` the matching traffic events discarded since the previous batch, whether because of the rate ceiling, a backlog bound, or the subscriber not being live.
5. Carry the subscription's current expiry in `expiresAt`.
6. Obey the delivery rules of `messaging/monitor/subscribe`: send over the subscriber's live connection only, never store a batch in the subscriber's receive queue, never emit events about the delivery of monitor batches, never include a message body, and never delay message delivery to produce a batch.
7. On a subscription whose effective settings include a membership filter, and on no other, carry `membership` and `membershipDropped` on every batch, heartbeats included. Never send them to a subscription that did not opt in.
8. Include in `membership` one event per member change the mediator reports in an `attached` or `detached` [`messaging/mux/event`](../../../mux/event/0.1/spec.md), matching the effective membership filter, in the order the mediator observed them, at most 500 per batch. Each carries the change, the connection's principal and the member, the connection's wire, how the member rides it (`grant` or `attach`), and the reason that `messaging/mux/event` entry carries — an `AttachReason` value for `attached`, a `DetachReason` value for `detached`. A stored grant that did not attach on connect, which `messaging/mux/event` reports `detached`, is reported `detached` here too.
9. Report in `membershipDropped` the matching membership events discarded since the previous batch, for the same reasons as rule 4. The subscription's rate ceiling covers traffic and membership events together.
10. Never carry in a membership event a message, a signed grant or attach statement, a connection's `muxNonce`, a scope, or any key material.
11. Classify an envelope only from what it can read without a key it does not hold — the frame's structure, for a JWE its protected header, and for an HPKE-sealed TSP message the receiver's encryption key (below) — and set `envelope` to:
    - `pqHybrid` when every encryption layer it saw used a hybrid post-quantum key agreement. For DIDComm v2 that is a JWE whose protected-header `alg` combines an ML-KEM encapsulation with ECDH (`ECDH-ES+MLKEM768+A256KW`, `ECDH-1PU+MLKEM768+A256KW`, `ECDH-ES+MLKEM1024+A256KW`, `ECDH-1PU+MLKEM1024+A256KW`). For TSP it is a message whose payload is HPKE-Base ciphertext sealed to a receiver whose encryption key is the `MLKEM768-X25519` hybrid KEM, whose parameter set is `mlkem768`. It then also sets `pqKem` to the layer's parameter set, the weakest where layers differ, and sets `pqKem` on no other class.
    - `classical` when the frame is encrypted and at least one layer it saw used key agreement without a post-quantum KEM: a DIDComm v2 JWE with any other `alg` (`ECDH-ES+A256KW`, `ECDH-1PU+A256KW`), an encrypted DIDComm v1 envelope, a TSP message sealed with the anonymous sealed box, or one HPKE-sealed to an X25519 key. DIDComm v1 and the TSP sealed box define no post-quantum mode, so those frames are always `classical`.
    - `unencrypted` when the frame has no encryption layer at all: a signed-only (JWS, or a TSP message whose payload is plaintext) or plaintext message.
    - nothing — the member is omitted — when it cannot classify the frame. It **MUST NOT** guess a class.

    A TSP message's payload code says whether it is plaintext, sealed-box ciphertext or HPKE-Base ciphertext. For HPKE-Base the KEM is not on the wire: both KEMs share one ciphertext code and differ only in the length of the encapsulated key (32 bytes for X25519, 1120 for `MLKEM768-X25519`), which a receiver splits by its own key's type. The mediator therefore classifies it by the KEM of the key that opens it: its own, when it is the receiver, or else the encryption key the receiver VID publishes when the message arrives. A message sealed to a key of any other type could not be opened by that receiver. When it cannot resolve the receiver's key, it omits the class.

    The layers it saw are the envelope addressed to the mediator and, when that envelope is a routing forward it opens, the encrypted message it relays; a weaker inner layer lowers the class, because the mediator's own layer protects only the hop to it. A relayed end-to-end message is classified from its protected header alone, which the mediator reads without decrypting it.
12. Set `envelope`, and `pqKem` with it, on every `received` event for which it has a classification, and **SHOULD** set it on every later event of the same message (`stored`, `delivered`, `forwarded`, `refused`, `deleted`, `expired`, `purged`) where it still holds the classification. A refused frame is classified like any other where the mediator read that far.
13. Report the class of the message **as it arrived**, on every event. Where the mediator wraps the message in an envelope of its own to deliver or forward it, that envelope's protection is not reported here.

A conforming producer **SHOULD** flush pending events at least once per second, and **SHOULD** send an empty heartbeat batch (`events: []`, and `membership: []` where it applies) at least every 30 seconds while there is nothing to report.

A conforming **consumer** (the subscriber) **MUST**:

1. Ignore any batch whose `subscriptionId` it does not hold or has ended.
2. Treat a `seq` greater than the last seen plus 1 as lost batches, and surface that gap to its user. It **MUST NOT** present the stream as complete across a gap.
3. Surface a non-zero `dropped` or `membershipDropped` rather than hide it.
4. Treat the absence of any batch, events or heartbeat, for longer than the heartbeat interval as a stalled tap, and show it as such. It **MUST NOT** display silence as "no traffic".
5. Not respond. There is no `#response` form for this task.

A consumer **SHOULD** renew the subscription before `expiresAt` if it wants the tap to continue. A consumer that shows envelope protection **MUST** show an event without `envelope` as unknown, never as `classical` or `unencrypted`, and **SHOULD** compute any share of post-quantum-protected traffic over classified messages only, showing the unknown count beside it. A running share drawn from events reflects only what the tap saw while it was live and unfiltered; [`messaging/stats/show`](../../../stats/show/0.2/spec.md) `totals.receivedByEnvelope` is the mediator's lifetime count.

A consumer that shows membership events **MUST NOT** present them as a connection's member set: they are changes observed while the tap was live, and [`messaging/mux/connections`](../../../mux/connections/0.1/spec.md) is the administrator's view of who rides a connection now.

`events` and `membership` are each in observation order; the two are not interleaved, and a consumer that needs one timeline merges them by `occurredAt`.

## Authorization

The mediator sends a batch only because the recipient holds a live subscription. That subscription, authorized under the rules of `messaging/monitor/subscribe`, is the whole of the entitlement. The effective filters chosen there — for traffic and for membership — already bound what the subscriber may see. The batch asserts nothing the subscriber must act on, so it needs no authority of its own from the subscriber's side. On the consumer side, authenticity comes from the channel, which authenticates the mediator as sender, and optionally from the `proof`. Consumer rule 1 ensures that a batch the subscriber did not ask for is discarded.

## Definitions

- **`subscriptionId`** — the subscription this batch belongs to.
- **`seq`** — batch sequence number: 1, 2, 3, … with no gaps.
- **`events`** — up to 500 [`MonitorEvent`](../../../_shared/0.4/mediator-ops.schema.json#/$defs/MonitorEvent)s in observation order. Empty on a heartbeat. Events for one message share its `msgId` once it has one, so a client can follow a message from `received` through `stored` to `delivered` and then `deleted`.
- **`envelope`** (on a traffic event) — how the message's envelope was protected when it arrived, as the mediator classified it ([`EnvelopeProtection`](../../../_shared/0.4/mediator-ops.schema.json#/$defs/EnvelopeProtection)). `pqHybrid`: ML-KEM combined with classical ECDH on every encryption layer the mediator saw. `classical`: encrypted with no post-quantum KEM on at least one layer. `unencrypted`: signed-only or plaintext. Absent: unknown.
- **`pqKem`** (on a traffic event) — the ML-KEM parameter set of a `pqHybrid` envelope ([`PqKem`](../../../_shared/0.4/mediator-ops.schema.json#/$defs/PqKem)): `mlkem768` (ML-KEM-768) or `mlkem1024` (ML-KEM-1024, the one CNSA 2.0 requires).
- **`dropped`** — matching traffic events discarded since the previous batch.
- **`membership`** — on an opted-in subscription only: up to 500 [`MonitorMembershipEvent`](../../../_shared/0.3/mediator-ops.schema.json#/$defs/MonitorMembershipEvent)s in observation order, each with `occurredAt`, `change` (`attached` or `detached`), `principal`, `member`, `wire` (`didcomm` for a `didcomm-mux` socket, `tsp` for a `tsp-mux` socket), `source` (`grant` or `attach`), `reason`, and optionally the connection's `sessionId`.
- **`membershipDropped`** — present exactly when `membership` is: matching membership events discarded since the previous batch.
- **`expiresAt`** — the subscription's current lease expiry.

## Request

The mediator pushes a batch to the subscriber over the subscriber's live connection. The payload validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### A refused TSP frame and a delayed DIDComm delivery

```json
{
  "id": "urn:uuid:5c6d7e8f-9a0b-4c1d-8e2f-3a4b5c6d7e01",
  "type": "https://trusttasks.org/spec/messaging/monitor/event/0.4",
  "issuer": "did:web:mediator.example",
  "recipient": "did:web:admin.example",
  "issuedAt": "2026-09-21T11:02:14Z",
  "payload": {
    "subscriptionId": "mon_8f3a2c1e9b7d4a60",
    "seq": 42,
    "events": [
      {
        "occurredAt": "2026-09-21T11:02:13.418Z",
        "direction": "inbound",
        "stage": "refused",
        "channel": "websocket",
        "protocol": "tsp",
        "from": "did:web:bob.example",
        "to": "did:web:alice.example",
        "size": 912,
        "envelope": "classical",
        "outcome": {
          "code": "authorization.acl.denied",
          "detail": "alice's access list does not admit bob"
        }
      },
      {
        "occurredAt": "2026-09-21T11:02:13.902Z",
        "direction": "outbound",
        "stage": "delivered",
        "channel": "websocket",
        "protocol": "didcomm",
        "msgId": "1726916533000-0",
        "to": "did:web:alice.example",
        "size": 1843,
        "envelope": "pqHybrid",
        "pqKem": "mlkem768",
        "latencyMs": 4210
      }
    ],
    "dropped": 0,
    "expiresAt": "2026-09-21T11:10:00Z"
  }
}
```

### A post-quantum message and an unclassified one arriving

The first message arrived in a DIDComm v2 JWE whose protected header names `ECDH-1PU+MLKEM1024+A256KW`; the mediator relays it without decrypting it. The second it could not classify, so it carries no `envelope`.

```json
{
  "id": "urn:uuid:5c6d7e8f-9a0b-4c1d-8e2f-3a4b5c6d7e04",
  "type": "https://trusttasks.org/spec/messaging/monitor/event/0.4",
  "issuer": "did:web:mediator.example",
  "recipient": "did:web:admin.example",
  "issuedAt": "2026-12-15T09:00:01Z",
  "payload": {
    "subscriptionId": "mon_8f3a2c1e9b7d4a60",
    "seq": 118,
    "events": [
      {
        "occurredAt": "2026-12-15T09:00:00.120Z",
        "direction": "inbound",
        "stage": "received",
        "channel": "websocket",
        "protocol": "didcomm",
        "to": "did:web:alice.example",
        "size": 6120,
        "envelope": "pqHybrid",
        "pqKem": "mlkem1024"
      },
      {
        "occurredAt": "2026-12-15T09:00:00.121Z",
        "direction": "inbound",
        "stage": "stored",
        "channel": "websocket",
        "protocol": "didcomm",
        "msgId": "1734253200120-0",
        "to": "did:web:alice.example",
        "size": 6120,
        "envelope": "pqHybrid",
        "pqKem": "mlkem1024"
      },
      {
        "occurredAt": "2026-12-15T09:00:00.488Z",
        "direction": "inbound",
        "stage": "refused",
        "channel": "rest",
        "protocol": "other",
        "size": 311,
        "outcome": {
          "code": "malformedRequest",
          "detail": "frame is not a recognised envelope"
        }
      }
    ],
    "dropped": 0,
    "expiresAt": "2026-12-15T09:10:00Z"
  }
}
```

### A member taken over by a newer connection

The subscription opted in to membership events and turned traffic events off.

```json
{
  "id": "urn:uuid:5c6d7e8f-9a0b-4c1d-8e2f-3a4b5c6d7e03",
  "type": "https://trusttasks.org/spec/messaging/monitor/event/0.4",
  "issuer": "did:web:mediator.example",
  "recipient": "did:web:admin.example",
  "issuedAt": "2026-11-13T09:12:41Z",
  "payload": {
    "subscriptionId": "mon_2b7c9d0e1f3a4b5c",
    "seq": 7,
    "events": [],
    "dropped": 0,
    "membership": [
      {
        "occurredAt": "2026-11-13T09:12:40.611Z",
        "change": "attached",
        "principal": "did:webvh:QmTab1et:tablet.example",
        "member": "did:webvh:QmA1ice:alice.example:work",
        "wire": "tsp",
        "source": "attach",
        "reason": "attach",
        "sessionId": "ses_Q4nB8rT1wZ6y"
      },
      {
        "occurredAt": "2026-11-13T09:12:40.614Z",
        "change": "detached",
        "principal": "did:webvh:QmPrinc1pal:phone.example",
        "member": "did:webvh:QmA1ice:alice.example:work",
        "wire": "didcomm",
        "source": "grant",
        "reason": "superseded",
        "sessionId": "ses_7Hq2xV9mK3pL"
      }
    ],
    "membershipDropped": 0,
    "expiresAt": "2026-11-13T09:20:00Z"
  }
}
```

The tablet's session attach took the DID's live traffic, so the phone's connection, which carries it through a stored grant, reports it `superseded`; it stays there inactive.

### A heartbeat

```json
{
  "id": "urn:uuid:5c6d7e8f-9a0b-4c1d-8e2f-3a4b5c6d7e02",
  "type": "https://trusttasks.org/spec/messaging/monitor/event/0.4",
  "issuer": "did:web:mediator.example",
  "recipient": "did:web:admin.example",
  "issuedAt": "2026-09-21T11:02:44Z",
  "payload": {
    "subscriptionId": "mon_8f3a2c1e9b7d4a60",
    "seq": 43,
    "events": [],
    "dropped": 0,
    "expiresAt": "2026-09-21T11:10:00Z"
  }
}
```

## Security & Privacy

### Data carried

A batch carries traffic metadata only: counterparties where the mediator knows them, timestamps, sizes, channels, protocols, envelope protection classes and ML-KEM parameter sets, refusal codes and short details, and message types only for traffic addressed to the mediator itself. On an opted-in subscription it also carries membership metadata: the principal and member DIDs of a mux connection, its wire and session identifier, how the member rides it and why it joined or left. The envelope class is derived from a header the mediator reads in the clear; a producer **MUST NOT** carry the header itself, any encapsulated key, or any other part of it. A producer **MUST NOT** include any message body, any part of a ciphertext, any signed grant or attach statement, any connection nonce, or any key material. `outcome.detail` is free text, and a producer **MUST NOT** put message content or secrets in it.

### Correlation

Events are meant to be joined. `msgId` links the steps of one message, and the counterparties link accounts in time. For an administrator's unfiltered tap, a stream of batches is a live communication graph of the mediator. Membership events add the association mux exists to carry — which DIDs one principal holds, and when each joined or left — which is why they are sent only to a subscription that asked for them, under the narrowing rules of `messaging/monitor/subscribe`. The envelope class adds little to join on: it is a property of the sender's software and of the recipient's published keys, and it is already visible in the clear to every hop that carries the message. Across many events it does show which counterparties have, and have not, adopted post-quantum encryption — a fingerprint of their software, and of which traffic a "harvest now, decrypt later" adversary would target. An observer of the subscriber's connection learns batch timing and size, which roughly tracks traffic volume. Heartbeats at a fixed interval reveal nothing beyond the subscription's existence.

### Retention

Batches are transient display data. A subscriber **SHOULD NOT** persist them beyond the troubleshooting session. One that does has built a traffic log — and, with membership events, a log of whose DIDs travel together — and takes on the retention and access obligations that come with it. The mediator retains nothing per batch.

### Consent/purpose

The purpose is live diagnosis of message flow, and of mux membership, for whoever holds the subscription. Using the stream for surveillance, analytics, or any purpose beyond troubleshooting is outside this task. Whether such uses are permissible is the mediator operator's policy, not this specification's.
