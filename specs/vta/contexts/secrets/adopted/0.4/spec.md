---
slug: vta/contexts/secrets/adopted
version: "0.4"
extends: "0.3"
title: "VTA Context Secrets — Adopted"
summary: "The holder of record tells the key owner it has loaded, switched to or retired a change's keys — proving possession of each new key — destroyed keys revoked for compromise, or stopped using keys removed without waiting for it — or that it cannot follow the change, and why."
status: draft
targetFrameworkVersion: "0.8.0"
category: key-management
keywords:
  - vta
  - contexts
  - secrets
  - rotation
  - holder of record
  - proof of possession
  - make before break
  - revocation
authors:
  - Glenn Gore (https://github.com/stormer78)
parties:
  - role: "The holder of record, at its own agent credential"
    requirement: REQUIRED
    member: issuer
  - role: "The agent that owns the DID's keys (its key owner)"
    requirement: REQUIRED
    member: recipient
proofRequirement:
  request: REQUIRED
  response: REQUIRED
  rationale: >-
    The acknowledgement is what lets the agent publish a key, or remove one, from a DID other
    parties rely on. It must be attributable to the holder of record independently of the
    transport — a forged `loaded` would publish keys the holder cannot use, and a forged
    `switched` would remove keys it still needs. The response is the agent's signed record that it
    accepted the acknowledgement, which the holder keeps as evidence of where the change stands.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: >-
    A replayed acknowledgement from an earlier change, or an earlier phase, must not advance this
    one; issuedAt places it in the window the agent checks it against.
sideEffects:
  level: mutating
  rationale: >-
    Records the holder's acknowledgement on the change, which is the gate for the change's next
    step: publishing the new keys after `loaded`, removing the old ones after `switched`, closing
    the change after `retired`, `revoked` or `removed`. `declined` opens no gate and ends nothing: it
    is recorded for the administrator.
exposure:
  discloses: none
  actsAsSubject: false
  ingests: metadata
  rationale: >-
    A change id, the DID, a digest of the bundle loaded, and proofs of possession: signatures over
    values the agent chose, and opened values it sealed. None of them is reusable outside this
    change. With `declined`, what the holder's release cannot do.
retention:
  class: durable
  rationale: >-
    The agent keeps the acknowledgement with the change record and in its audit trail: it is the
    evidence that the holder had the keys before they were published and stopped needing the old
    ones before they were removed.
uncheckedRules:
  - member: "/properties/proofs"
    rule: "With `phase` `loaded`, `proofs` holds one proof per challenge of the `deliver` notice for `changeId`; with any other phase it is absent."
    source: "Recipient"
  - member: "/properties/raiseReady"
    rule: "Present, and true, with `phase` `loaded` where the `deliver` notice for `changeId` has `carried`; absent otherwise."
    source: "Recipient"
  - member: "/properties/declined"
    rule: "Present exactly when `phase` is `declined`. With `reason` `other` it has a `message`."
    source: "Producer"
errorCodes:
  - code: vta/contexts/secrets/adopted:unknownChange
    meaning: No open change with this changeId exists for this DID — it was never started, was aborted, has completed and takes no late answer, or ended after 90 days without an answer. Retrying does not change it; the holder fetches its keys and acts on their states.
    retryable: false
  - code: vta/contexts/secrets/adopted:notHolderOfRecord
    meaning: The issuer is not the holder of record of this DID at the recipient. An acknowledgement counts only from the party the keys were delivered to.
    retryable: false
  - code: vta/contexts/secrets/adopted:proofFailed
    meaning: A proof of possession did not verify, or a challenge of the notice has no proof. The change does not advance; the holder fetches again and answers with every proof.
    retryable: true
  - code: vta/contexts/secrets/adopted:phaseOutOfOrder
    meaning: The phase acknowledged is not the one the change is waiting on — a `switched` before `loaded` was recorded, or an earlier phase than one already recorded.
    retryable: false
  - code: vta/contexts/secrets/adopted:bundleMismatch
    meaning: The bundleDigest names a bundle that does not hold the keys of this phase in the states the phase needs — the holder loaded an older bundle. It fetches again and answers.
    retryable: true
  - code: vta/contexts/secrets/adopted:notReady
    meaning: The change is a raise and `loaded` came without `raiseReady` true. The agent publishes nothing. Upgrade the service to a release that can follow a raise.
    retryable: false
related:
  - vta/contexts/secrets
  - vta/contexts/secrets/changed
---

## Abstract

**VTA Context Secrets — Adopted** is the holder's answer to each phase of
[`vta/contexts/secrets/changed`](../../changed/0.4/spec.md). The holder of record of a DID's
keys — a mediator, a community node, any integration that signs and decrypts as a DID an agent
custodies — tells the agent that owns those keys that it has:

- **`loaded`** the staged keys, proving it holds each one, so the agent may publish them beside the
  old ones (VTI-KEY-228 in the VTI specification);
- **`switched`** to the new keys, so the agent may remove the old ones once the cache horizon has
  passed (VTI-KEY-229);
- **`retired`** the old keys to decrypt-only use until `holdUntil`, which closes the change;
- **`revoked`**: destroyed every key a `revoke` notice named, with no decryption hold, and
  loaded the bundle it fetched after the notice, which closes the revocation;
- **`removed`**: loaded the bundle it fetched after a `removed` notice, and stopped using the keys
  a planned change took out without waiting for it, which closes that notice.

The holder can also say that it cannot follow the change:

- **`declined`**: it cannot work with the keys the change would leave it, says why, and goes on with
  the ones it has.

The first three gate the next step of a planned change. Without one the change waits; nothing is
published or removed on the agent's clock alone. `revoked` and `removed` gate nothing: what they
answer is already published. `declined` moves nothing either. The change waits as if nobody had
answered, and the administrator knows why.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.8.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

The proof for a key-agreement key — the opened value the notice sealed to it — is the **current
proposal**, as in [`vta/contexts/secrets/changed`](../../changed/0.4/spec.md#status-of-this-document).

## Changes from 0.3

- `phase` gains **`declined`**, appended, in the request and in the response: the holder cannot follow the
  change (producer item 7, consumer item 6).
- **`declined`**, a member beside it, says why: a `reason`, the keys it is about, and a `message` for the
  administrator.

Before, a holder that could not follow a change could only stay silent, which looks the same as a holder
that is switched off. Nothing else changes: every member, constraint and error code of 0.3 is kept, so
this version declares `extends: "0.3"`.

**A holder that implements only 0.3** goes on as before: it stays silent where it cannot follow. **An
agent that implements only 0.3** does not know this version's type and says so. The holder then
answers in 0.3, sends nothing in place of `declined`, and reports the reason to its operator. It
**MUST NOT** send `loaded` instead.

## Changes from 0.2 to 0.3

- `phase` gains **`removed`**, appended, in the request and in the response: the answer to the
  `removed` phase of `vta/contexts/secrets/changed/0.3` (producer item 5, consumer items 3 and 4).
- A `revoked` or `removed` answer, or the `retired` that answers a move back to `classical`, is accepted
  for 90 days (consumer item 5). 0.2 stated no end.
- `did` admits up to 8,192 characters and a key id up to 16,384 (both were 2,048), the bounds the
  registry sets for DIDs and DID URLs.
- `targetFrameworkVersion` is 0.8.0 (was 0.7.0).

Nothing else changes: every member, constraint and error code of 0.2 is kept, so 0.3
declares `extends: "0.2"`. A key owner that implements only 0.2 refuses `removed` as an unknown
value; it never sends the notice that `removed` answers. A holder answers a phase that 0.2 also has
with whichever version the key owner serves.

An answer in `0.2` therefore does not show that a holder implements only 0.2. Unless the holder
advertises otherwise, the key owner sends it the `removed` notice; a 0.2 holder refuses it and loses
nothing. The key owner counts the holder as not told yet if no `removed` answer arrives by the notice's
`adoptBefore`.

## Changes from 0.1 to 0.2

- `phase` gains **`revoked`**, appended, the answer to `vta/contexts/secrets/changed/0.2`'s
  `revoke` phase: the holder has destroyed every revoked key at once, with no decryption hold,
  and loaded a bundle fetched after the notice, which carries none of them (producer item 4,
  consumer item 3). The response's `phase` gains it too.
- `bundleDigest` names the bundle of whichever `vta/contexts/secrets` version the holder
  fetched with; a holder following `changed/0.2` fetches with
  [`vta/contexts/secrets/2.0`](../../2.0/spec.md), whose `bundleDigest` is computed
  the same way, over the sealed `secrets` array.

Nothing else changes: every member, constraint and error code of 0.1 is kept, so 0.2
declares `extends: "0.1"`. A key owner that implements only 0.1 refuses `revoked`
as an unknown value; one that sends `changed/0.2` `revoke` notices implements this version.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **producer** (the holder) **MUST**:

1. Send it from its own agent credential — the identity it fetches `vta/contexts/secrets` as —
   never as the DID being changed.
2. Send `loaded` only once every key in the notice's `add` is loaded and usable for decryption,
   with one proof per challenge, and `switched` only once it signs, authcrypts and seals with the
   keys in `switch`. Where the notice has `carried`, the change is a raise: send `loaded` only if,
   from `switched` on, it picks its keys by role, signs operational messages for `authentication`,
   and signs with the added signing keys beside the carried one. Say so with `raiseReady: true`
   ([conventions §22.10](../../../../dids/_shared/0.7/CONVENTIONS.md#2210-raising-an-identity-a-service-holds)).
3. Send `retired` only once it has stopped using the retired keys for anything but decryption,
   and keep them, persisted, until `holdUntil`.
4. Send `revoked` only once it has destroyed every key the `revoke` notice named — every copy,
   persisted ones included — and loaded a bundle fetched after the notice that carries none of
   them, and name that bundle in `bundleDigest`. A revoked key is refused for every use from
   the moment the holder verified the notice; `revoked` reports that, it does not start it.
5. Send `removed` only once it has loaded a bundle fetched after the `removed` notice, with at least
   the notice's `bundleVersion`; uses a key the notice names only as its state in that bundle says; and
   has destroyed those the bundle does not carry, except one it already held as `retiring`, which
   [`vta/contexts/secrets/2.0`](../../2.0/spec.md) producer item 7 decides. Name that bundle in
   `bundleDigest`.
6. Not count an incomplete bundle as loaded, nor send `revoked` or `removed` for one, and fetch again.
   [`vta/contexts/secrets/2.0`](../../2.0/spec.md) defines it under *An incomplete bundle*.
7. Send `declined` as the answer to `deliver` or `switch` where it could not work with the keys the
   change would leave it, as
   [`vta/contexts/secrets/changed/0.4`](../../changed/0.4/spec.md) consumer items 3 and 4 say, with the
   reason in `declined`. From then on:
   1. Go on with the keys it has. It uses no key of the change for anything but decryption, and destroys
      none because it declined.
   2. Answer `loaded` or `switched`, with the proofs of the notice it answers, once it can follow after
      all, as after an upgrade. It needs no new notice for that, and the later answer counts.
   3. Send it once for each notice, and not again and again. It is a statement and not a request.

   It **MUST NOT** send `declined` for a `retire`, `revoke` or `removed` notice. Those keys are out of use
   already, whatever the holder can do without them.

A conforming **consumer** (the key owner) **MUST**:

1. Accept it only from the DID's holder of record (`notHolderOfRecord` otherwise), for an open
   change (`unknownChange`), for the phase the change is waiting on (`phaseOutOfOrder`), except as
   item 5 says.
2. Verify every proof against the challenge it issued for this `changeId` — a signature by the
   key named, over the canonical form `vta/contexts/secrets/changed` defines; an opened value equal
   to the one it sealed — and refuse the acknowledgement whole if any fails or is missing
   (`proofFailed`). A key-agreement key's proof is never accepted as a signature, nor the reverse.
   Refuse a `loaded` for a raise without `raiseReady: true` (`notReady`), and publish nothing for
   it.
3. Check `bundleDigest` against the bundles it released to the holder, and refuse one that does
   not hold this phase's keys in this phase's states (`bundleMismatch`). For `revoked`, that is
   a bundle released after the revocation, holding none of the revoked keys. For `removed`, it is
   a bundle released after the removal, holding a removed key only as `retiring` and only while its
   hold lasts, and no former key of a key id that was given another. Where a later change published
   such a key again, the bundle holds it in the state that change gave it.
4. Record the acknowledgement and audit it, and only then take the change's next step: publish
   after `loaded`, switch-gate after `switched`, close after `retired`, `revoked` or `removed`. A
   revocation does not wait on `revoked`: the agent refuses the revoked keys whether or not it
   arrives, and the acknowledgement is the record that the holder no longer holds them. A removal
   does not wait on `removed` either; the acknowledgement is the record that the holder knows.
5. Accept `revoked`, `removed`, and the `retired` that answers a move back to `classical`, for 90 days
   after it opened the change, also after the notice's `adoptBefore`. Where an administrator's
   confirmation has closed the change within that time, verify a later answer all the same and record it
   beside the confirmation. It keeps such a change until the 90 days have passed
   ([conventions §22.8](../../../../dids/_shared/0.7/CONVENTIONS.md#228-seeing-advancing-and-ending-a-change)).
   A revocation has no such confirmation. After the 90 days a change that is still open ends, as
   [`vta/contexts/secrets/changed/0.4`](../../changed/0.4/spec.md) says under *A notice that nobody
   answers*, and any answer is refused with `unknownChange`.
6. Accept `declined` while the change waits for `loaded` or `switched`, also from a holder that has answered
   that phase already while another has not, and refuse it with `phaseOutOfOrder` otherwise. An
   answer already given stands: the `declined` is recorded and shown, and the change does not wait for
   that holder again. Check `bundleDigest` as item 3 says, and then:
   1. Record it, audit it, and tell an administrator who may end or advance the change, with the reason.
      [`vta/dids/changes/list/0.4`](../../../../dids/changes/list/0.4/spec.md) shows it.
      Show `message` as plain text and as the holder's words: nothing proves them.
   2. Leave the change where it is. It **MUST NOT** publish or remove a key because of it, count it as
      `loaded` or `switched`, or end the change. A holder is a party to the change and does not
      decide on it
      ([conventions §22.8](../../../../dids/_shared/0.7/CONVENTIONS.md#228-seeing-advancing-and-ending-a-change)).
   3. Say so where an administrator is asked to confirm the gate for that holder
      ([`vta/dids/changes/advance`](../../../../dids/changes/advance/0.3/spec.md)), before the step-up:
      once the change goes on, the service may stop working.
   4. Take a later `loaded` or `switched` of the same holder as it would any other. The `declined` stays in
      the audit trail and no longer stands.

   What an administrator can do depends on the gate. Before the new keys are published, end the change
   with [`vta/dids/changes/abort`](../../../../dids/changes/abort/0.2/spec.md), or upgrade the service and
   wait. After that the change can no longer be ended. A service that has not answered `switched` goes on working
   with the old key while the change is open, and can be upgraded meanwhile. That has a cost: no other planned change of that role
   can start, and the old key stays in use, which matters where that key was the reason for the change.

## Request

The holder (`issuer`) sends the key owner (`recipient`) a document whose `payload` validates
against the top-level schema in [`payload.schema.json`](payload.schema.json).

### The mediator has loaded the staged keys

```json
{
  "id": "urn:uuid:9c1e2d3f-4a5b-4c6d-8e7f-1a2b3c4d5e02",
  "type": "https://trusttasks.org/spec/vta/contexts/secrets/adopted/0.4",
  "issuer": "did:key:z6MkMediatorCredentialExample",
  "recipient": "did:webvh:QmVta:vta.example",
  "issuedAt": "2027-01-10T09:00:20Z",
  "payload": {
    "changeId": "urn:uuid:5f0e7d21-6c3b-4a9e-9d10-2b3c4d5e6f70",
    "did": "did:webvh:QmMediator:mediator.example",
    "phase": "loaded",
    "bundleDigest": "3f1c1b0e5a8f2d4c6b7a9e0d1c2b3a4f5e6d7c8b9a0f1e2d3c4b5a6978877665",
    "proofs": [
      {
        "keyId": "did:webvh:QmMediator:mediator.example#z6MkOperationalExample",
        "signature": "z5Kx8mH3pQ7rT2vW9yA4bC6dE1fG3hJ5kL7mN9pQ2rS4tU6vW8xY1zA3bC5dE7fG9hJ2kL4mN6pQ8rS1tU3vW5xY7zA9"
      },
      {
        "keyId": "did:webvh:QmMediator:mediator.example#z6LSMessagingExample",
        "value": "hR3vN8kQ1mT6wY0zA4cE7gJ2lO5qS9uX3bD6fH8iK1n"
      }
    ]
  }
}
```

### The mediator has stopped using keys that were removed

```json
{
  "id": "urn:uuid:9c1e2d3f-4a5b-4c6d-8e7f-1a2b3c4d5e0a",
  "type": "https://trusttasks.org/spec/vta/contexts/secrets/adopted/0.4",
  "issuer": "did:key:z6MkMediatorCredentialExample",
  "recipient": "did:webvh:QmVta:vta.example",
  "issuedAt": "2027-03-04T10:00:12Z",
  "payload": {
    "changeId": "urn:uuid:c7e8f9a0-1b2c-4d3e-8f4a-5b6c7d8e9f01",
    "did": "did:webvh:QmMediator:mediator.example",
    "phase": "removed",
    "bundleDigest": "8a2c4e6f0b1d3f5a7c9e1b3d5f7a9c0e2b4d6f8a1c3e5b7d9f0a2c4e6b8d0f1a"
  }
}
```

### A registry cannot sign without the key that would go

The change replaces the registry's Ed25519 key by an ML-DSA-65 key. Its DID document promises both
algorithms, so it cannot do without the first.

```json
{
  "id": "urn:uuid:9c1e2d3f-4a5b-4c6d-8e7f-1a2b3c4d5e0c",
  "type": "https://trusttasks.org/spec/vta/contexts/secrets/adopted/0.4",
  "issuer": "did:key:z6MkRegistryCredentialExample",
  "recipient": "did:webvh:QmVta:vta.example",
  "issuedAt": "2027-03-10T09:00:20Z",
  "payload": {
    "changeId": "urn:uuid:d8f9a0b1-2c3d-4e5f-8a6b-7c8d9e0f1a23",
    "did": "did:webvh:QmRegistry:registry.example",
    "phase": "declined",
    "bundleDigest": "1b3d5f7a9c0e2b4d6f8a1c3e5b7d9f0a2c4e6b8d0f1a8a2c4e6f0b1d3f5a7c9e",
    "declined": {
      "reason": "neededKeyReplaced",
      "keys": [
        "did:webvh:QmRegistry:registry.example#key-0"
      ],
      "message": "The DID document asks for a classical and a post-quantum signature. Replace the Ed25519 key by another Ed25519 key."
    }
  }
}
```

## Response

The key owner answers with a `#response` whose payload is the sub-schema reachable via
`$anchor: "response"` in [`payload.schema.json`](payload.schema.json): the change, the phase it
recorded, when, and, where it knows one, the earliest time it will send the next phase.
Failures use `trust-task-error`.

### Recorded; the keys will be published and the switch follows the cache horizon

```json
{
  "id": "urn:uuid:9c1e2d3f-4a5b-4c6d-8e7f-1a2b3c4d5e03",
  "type": "https://trusttasks.org/spec/vta/contexts/secrets/adopted/0.4#response",
  "issuer": "did:webvh:QmVta:vta.example",
  "recipient": "did:key:z6MkMediatorCredentialExample",
  "issuedAt": "2027-01-10T09:00:21Z",
  "threadId": "urn:uuid:9c1e2d3f-4a5b-4c6d-8e7f-1a2b3c4d5e02",
  "payload": {
    "changeId": "urn:uuid:5f0e7d21-6c3b-4a9e-9d10-2b3c4d5e6f70",
    "phase": "loaded",
    "recordedAt": "2027-01-10T09:00:21Z",
    "nextNoticeAfter": "2027-01-11T09:05:00Z"
  }
}
```

### Declined; the change waits

```json
{
  "id": "urn:uuid:9c1e2d3f-4a5b-4c6d-8e7f-1a2b3c4d5e0d",
  "type": "https://trusttasks.org/spec/vta/contexts/secrets/adopted/0.4#response",
  "issuer": "did:webvh:QmVta:vta.example",
  "recipient": "did:key:z6MkRegistryCredentialExample",
  "issuedAt": "2027-03-10T09:00:21Z",
  "threadId": "urn:uuid:9c1e2d3f-4a5b-4c6d-8e7f-1a2b3c4d5e0c",
  "payload": {
    "changeId": "urn:uuid:d8f9a0b1-2c3d-4e5f-8a6b-7c8d9e0f1a23",
    "phase": "declined",
    "recordedAt": "2027-03-10T09:00:21Z"
  }
}
```

## Security & Privacy

### Data carried

A change id, the DID, a digest and proofs of possession. A digest of a bundle of private keys
reveals nothing usable about them. A signature is over values the agent chose for this change
only, and an opened value is a random number the agent sealed for this change only; neither can
be replayed into another change or used to sign anything else. The holder **MUST NOT** put key
material in any member or in `ext`.

A `declined` says what the holder's release cannot do, which would help somebody choose an attack on it.
It goes to the agent alone, which shows it only to those who may see the change. The holder keeps `message`
to what the administrator needs, without paths, addresses or other internals.

### What a declined change can be used for

Whoever has stolen a holder's credential can send `declined`. They gain no more than by staying silent,
which has always held a change up: nothing is published, removed or ended because of it, and an
administrator can still end or advance the change. That is why `declined` never ends a change. The
rotation it would end may be the one that takes the stolen keys out of use. For the same reason an
administrator who reads a `declined` checks it with whoever runs the service, and does not act on its
words alone.

### Correlation

The acknowledgement travels end to end from the holder's credential to the agent, over the
Trust Spanning Protocol or DIDComm, as `vta/contexts/secrets` does. It tells the agent when the
holder acted, which the agent needs; an observer of the channel learns that the two exchanged a
message.

### Retention

The agent keeps the acknowledgement as the durable evidence of the change's gates, with its audit
trail. The holder keeps the response as its record of where the change stands, until the change
closes.

### Consent/purpose

The purpose is moving one change to one DID's keys forward. An agent uses an acknowledgement for
no other change and as evidence of nothing else.
