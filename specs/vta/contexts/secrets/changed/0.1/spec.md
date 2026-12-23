---
slug: vta/contexts/secrets/changed
version: "0.1"
title: "VTA Context Secrets — Changed"
summary: "The agent that owns a DID's keys tells the holder of those keys, at its own agent credential, that a phase of a change to them has begun — deliver, switch or retire — with key ids and possession challenges, never key material, and no response."
status: draft
targetFrameworkVersion: "0.7.0"
category: key-management
keywords:
  - vta
  - contexts
  - secrets
  - rotation
  - holder of record
  - notice
  - make before break
authors:
  - Glenn Gore (https://github.com/stormer78)
parties:
  - role: "The agent that owns the DID's keys (its key owner)"
    requirement: REQUIRED
    member: issuer
  - role: "The holder of record, addressed at its own agent credential, not at the DID being changed"
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: REQUIRED
  rationale: >-
    The notice carries the challenges the holder answers to prove it holds new keys, and tells it
    when to start signing with them and when to destroy old ones. A holder acts on it only when it
    comes from the agent it fetches its keys from; a proof says so independently of the transport,
    and a holder that acted on an unproven `switch` or `retire` could be talked into signing with a
    key nobody has published yet, or into dropping one senders still encrypt to.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: >-
    Notices of one change arrive in order deliver, switch, retire; issuedAt is what lets a holder
    refuse a replayed earlier phase after a later one.
sideEffects:
  level: none
  rationale: >-
    A notice. The holder acts only on what vta/contexts/secrets/1.1 or later then returns — the keys and
    their states — and answers with vta/contexts/secrets/adopted; nothing changes because a notice
    arrived.
exposure:
  discloses: none
  actsAsSubject: false
  ingests: metadata
  rationale: >-
    A change id, the DID and context the holder already operates, key ids the DID document lists or
    is about to, times, and challenges that only the new private keys can answer. No key material
    and nothing the holder does not already know about its own DID.
retention:
  class: transient
  rationale: >-
    The holder keeps the change id and challenges until it has answered the phase; what it keeps
    afterwards is the keys it fetched, under vta/contexts/secrets's own retention.
uncheckedRules:
  - member: "/properties/holdUntil"
    rule: "`holdUntil` is present exactly when `phase` is `retire`."
    source: "Request"
  - member: "/properties/challenges"
    rule: "In the `deliver` phase, `challenges` holds exactly one challenge per key in `add`, a `SignChallenge` for a signing key and a `SealedChallenge` for a key-agreement key."
    source: "Proof of possession"
errorCodes: []
related:
  - vta/contexts/secrets
  - vta/contexts/secrets/adopted
  - rooms/keys/changed
---

## Abstract

An agent mints and custodies the keys of DIDs it does not operate itself: a mediator, a
community node, a witness or a registry each holds working copies of its DID's `operational`
and `messaging` keys, fetched with [`vta/contexts/secrets`](../../2.0/spec.md). That holder,
not the agent, signs and decrypts with them. When the agent changes those keys, the holder has
to act — load the new keys, switch to them, keep the old ones long enough — and until now
nothing told it.

**VTA Context Secrets — Changed** is that message. The agent that owns the DID's keys (its
*key owner*, VTI-KEY-226 in the VTI specification) sends it to the DID's *holder of record*
(VTI-KEY-227) at each phase of a change:

1. **`deliver`** — new keys are minted and staged, and **not yet published**. The holder fetches
   them with `vta/contexts/secrets/1.1` or later, loads them beside the old ones, and proves possession
   with [`vta/contexts/secrets/adopted`](../../adopted/0.1/spec.md). Only then does the agent
   publish them, beside the old ones (VTI-KEY-228).
2. **`switch`** — the cache horizon of the entry that published them has passed: the holder signs,
   authcrypts and seals with the new keys, and keeps decrypting with both.
3. **`retire`** — the old keys are removed from the document. The holder keeps them to decrypt only
   until `holdUntil`, then destroys them (VTI-KEY-229).

The order is deliver → acknowledge → publish beside the old → switch → remove after the cache
horizon. A sender that resolves the new document can then only reach a holder that already
holds the new key, and a sender holding the old document is still served.

It is one-way, like [`rooms/keys/changed`](../../../../../rooms/keys/changed/0.1/spec.md): the
answer is a separate task, `vta/contexts/secrets/adopted`, because the answer is consequential —
it is what lets the change move on — and has to be signed by the holder.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.7.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

The form of the proof of possession for a key-agreement key — a value sealed to the key, which
the holder opens (*Proof of possession*) — is the **current proposal**. The alternative under
discussion is to accept an authcrypt message from the new key, which proves an X25519 key but
not an ML-KEM one. It may change while this specification is a draft.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **producer** (the key owner) **MUST**:

1. Send it to the holder of record's own agent credential — the identifier it authenticates as
   when it calls `vta/contexts/secrets` — and **MUST NOT** address it to, or route it through,
   the DID being changed. The channel between the two must not depend on the keys in flux
   (VTI-VTA-063): a holder that has lost its old keys can still be reached, and a mediator whose
   own DID is changing still receives it.
2. Send `deliver` before publishing any key in `add`, and **MUST NOT** publish one until the
   holder has proved possession of it (VTI-KEY-228), unless an administrator confirms, by an
   audited action, that the key was delivered out of band.
3. Send `switch` only after the cache horizon of the entry that published the keys has passed, and
   `retire` only after the holder has acknowledged `switch` and the cache horizon of the last entry
   listing the old keys as preferred has passed (VTI-KEY-229).
4. Carry no private key material — not in any member and not in `ext`.
5. For a revocation for compromise, which has no overlap, send the notice with `urgent: true`
   immediately after publishing, with the revoked keys in `retire` and any replacement in `add`.
6. Treat delivery as the delivery layer's, and keep the change waiting rather than proceeding
   when no `adopted` arrives: a lost notice costs time, never the holder's keys. It **MAY** send the
   same phase again with the same `changeId`.

A conforming **consumer** (the holder) **MUST**:

1. Act on a notice only when it comes from the agent it fetches `contextId`'s secrets from, about
   the DID it operates, and drop any other.
2. Fetch with `vta/contexts/secrets/1.1` or later and act on the key states that returns, never on the
   notice's lists alone.
3. In `deliver`: load the `staged` keys beside the keys it holds, decrypt with any of them, and
   keep signing with the old ones; answer with `vta/contexts/secrets/adopted` carrying a proof for
   every challenge.
4. In `switch`: sign, authcrypt and seal with the keys in `switch`, keep decrypting with every key
   it holds, and answer.
5. In `retire`: stop using the keys in `retire` for anything but decryption, keep them —
   persisted, so a restart does not drop them — until `holdUntil`, destroy them afterwards, and
   answer.
6. Refuse a notice for a phase earlier than one it has already acknowledged for the same
   `changeId`.

## Proof of possession

For each key in `add`, the `deliver` notice carries one challenge:

- a **signing key** (`ed25519`, `p256`, `mldsa44`, `mldsa65`, `mldsa87`) gets a `nonce`. The
  holder signs the RFC 8785 (JCS) canonical form of
  `{"changeId": …, "did": …, "keyId": …, "nonce": …}` with the new key;
- a **key-agreement key** (`x25519`, `mlkem768x25519`, `mlkem1024`) gets a fresh 32-byte value
  sealed to it with HPKE (RFC 9180) in base mode under the suite its type fixes — X25519,
  X-Wing or ML-KEM-1024 — with info `vta/contexts/secrets/changed/0.1` and the UTF-8 bytes of
  `changeId` as associated data. The holder opens it and returns the value.

Either answer can only come from a party holding the new private key. The agent **MUST** draw
each nonce and sealed value fresh for each notice, and **MUST NOT** accept an answer to a
challenge it did not issue for that `changeId`.

## Request

The key owner (`issuer`) sends the holder's credential (`recipient`) a document whose
`payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).
There is no response.

### New keys staged for a mediator

```json
{
  "id": "urn:uuid:7b0d3c4e-1a2b-4c5d-8e9f-0a1b2c3d4e01",
  "type": "https://trusttasks.org/spec/vta/contexts/secrets/changed/0.1",
  "issuer": "did:webvh:QmVta:vta.example",
  "recipient": "did:key:z6MkMediatorCredentialExample",
  "issuedAt": "2027-01-10T09:00:00Z",
  "payload": {
    "changeId": "urn:uuid:5f0e7d21-6c3b-4a9e-9d10-2b3c4d5e6f70",
    "did": "did:webvh:QmMediator:mediator.example",
    "contextId": "mediator",
    "phase": "deliver",
    "add": [
      "did:webvh:QmMediator:mediator.example#z6MkOperationalExample",
      "did:webvh:QmMediator:mediator.example#z6LSMessagingExample"
    ],
    "adoptBefore": "2027-01-11T09:00:00Z",
    "challenges": [
      {
        "keyId": "did:webvh:QmMediator:mediator.example#z6MkOperationalExample",
        "nonce": "q3V7mN1xR8sT2uW5yZ0aBc"
      },
      {
        "keyId": "did:webvh:QmMediator:mediator.example#z6LSMessagingExample",
        "suite": "x25519",
        "enc": "uQm3cXb1n2V8kL0pR4sT6wY9zA1bC3dE5fG7hJ9kL0m",
        "ciphertext": "Zx9Yw8Vu7Ts6Rq5Po4Nm3Lk2Jh1Gf0Ed9Cb8Az7Yx6Wv5Ut4Sr3Qp2On1Ml0Kj"
      }
    ]
  }
}
```

### The old keys are removed

```json
{
  "id": "urn:uuid:7b0d3c4e-1a2b-4c5d-8e9f-0a1b2c3d4e03",
  "type": "https://trusttasks.org/spec/vta/contexts/secrets/changed/0.1",
  "issuer": "did:webvh:QmVta:vta.example",
  "recipient": "did:key:z6MkMediatorCredentialExample",
  "issuedAt": "2027-01-13T09:00:00Z",
  "payload": {
    "changeId": "urn:uuid:5f0e7d21-6c3b-4a9e-9d10-2b3c4d5e6f70",
    "did": "did:webvh:QmMediator:mediator.example",
    "contextId": "mediator",
    "phase": "retire",
    "add": [
      "did:webvh:QmMediator:mediator.example#z6MkOperationalExample",
      "did:webvh:QmMediator:mediator.example#z6LSMessagingExample"
    ],
    "switch": [
      "did:webvh:QmMediator:mediator.example#z6MkOperationalExample",
      "did:webvh:QmMediator:mediator.example#z6LSMessagingExample"
    ],
    "retire": [
      "did:webvh:QmMediator:mediator.example#key-0",
      "did:webvh:QmMediator:mediator.example#key-1"
    ],
    "holdUntil": "2027-01-14T09:00:00Z",
    "adoptBefore": "2027-01-14T09:00:00Z"
  }
}
```

## Response

None. The task is one-way, and its schema declares no `#response` form. The holder answers with
[`vta/contexts/secrets/adopted`](../../adopted/0.1/spec.md).

## Security & Privacy

### Data carried

Key ids, times and challenges. No private key material: the holder fetches the keys over
`vta/contexts/secrets`, whose authorization and channel requirements already govern their
release. A challenge is useless to anyone without the new private key.

The notice confers no authority. It does not grant the holder anything, change its access, or
make a key usable; only the key states returned by `vta/contexts/secrets/1.1` or later do that, and only for
the party already entitled to the context.

### Correlation

The notice travels end to end, encrypted to the holder's credential, over the Trust Spanning
Protocol or DIDComm. Its mediator learns that the agent sent the credential something, and when;
a sequence of three over a few days says that the DID's keys changed, which the DID's own
history publishes anyway.

### Retention

The holder keeps the change id and its challenges until it has answered; the agent keeps the
change record and the holder's acknowledgements for the life of the change, and the audit of
each for as long as it keeps its audit trail.

### Consent/purpose

The purpose is keeping the holder able to operate its DID through a change to its keys. A
holder uses a notice for nothing else.
