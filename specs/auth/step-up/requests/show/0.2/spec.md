---
slug: auth/step-up/requests/show
version: "0.2"
title: "Auth — Step-up Request Show"
summary: "The step-up's subject, through its approver agent, fetches by a single-use handle a pending step-up — the relying party's signed approve-request and the operation it binds — so a step-up a delegated producer was held for can be answered on the subject's own device."
status: draft
targetFrameworkVersion: "0.8.0"
category: authentication
keywords: [step-up, approve-request, hand-off, wallet, delegated-key, trigger-link, out-of-band]
authors:
  - Glenn Gore (https://github.com/stormer78)
parties:
  - role: Step-up subject (through its approver agent)
    requirement: REQUIRED
    member: issuer
    identifierScope: pairwise
  - role: Relying party
    requirement: REQUIRED
    member: recipient
    identifierScope: public
proofRequirement:
  requirement: REQUIRED
  rationale: >-
    The relying party answers a handle only to the step-up's subject, so the request must carry the subject's own proof: it is what tells the relying party whose reading this is, and so whether to answer and spend the handle, or refuse without spending it. Over a document with a unique `id`, it also makes the spend attributable and the answer bound to one requester.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: >-
    The request spends a handle that lives only as long as the pending step-up it names — minutes — so a request that cannot be placed in time cannot be told apart from a replay of one sent earlier.
sideEffects:
  level: mutating
  rationale: >-
    Answering the subject spends the handle: the relying party answers a handle at most once and every later request naming it is `notFound`. A reading by anyone else spends nothing. Nothing else changes — the pending step-up is neither approved nor withdrawn by being read.
retryClass: harmless
exposure:
  discloses: metadata
  actsAsSubject: false
  ingests: none
  rationale: >-
    The response discloses, to the step-up's subject only, the pending step-up — the subject's DID, the relying party's challenge, the accepted evidence kinds and approvers — and the operation it is bound to, whose payload may name other parties. It discloses no secret and exercises no authority of the subject's: approving still takes the subject's own factor and own signature on an approve-response.
retention:
  class: exchange
  rationale: >-
    The relying party keeps the handle, and the operation it names, only while the pending step-up lives; the agent keeps what it fetched only until the person decides.
errorCodes:
  - code: auth/step-up/requests/show:notFound
    meaning: No pending step-up answers to this handle for this reader — unknown, already read, expired, its step-up already approved or withdrawn, or the request not signed by the step-up's subject. One code for all of them, so a handle reveals nothing about which, nor whose it is.
    retryable: false
related:
  - auth/step-up/approve-request
  - auth/step-up/approve-response
  - auth/step-up/approver/attest
  - trust-task-next-step
---

## Abstract

A relying party that holds an operation until the person it acts for steps up can carry the step-up request **inline**, in a next step answering the operation ([`approve-request/0.7`](../../../approve-request/0.7/spec.md), *Inline delivery*). That works when the operation's producer is the person's own agent — the browser holding their passkey, the console beside their wallet — because the producer surfaces the request and gathers the evidence itself. It fails when the producer cannot: a process acting with a key the person **delegated** to it, an automation, an assistant. A delegated key can sign the operation and can redeem a recorded step-up, but it can never make one, and an inline request has no proof of its own, so the producer cannot simply forward it to the person's wallet for display.

This task closes that gap with a **hand-off by reference**. Beside the inline request the relying party gives the producer a single-use **handle**. The producer shows the person a way to open it on the device that holds their factor — a link or a code. The person's approver agent sends this task with the handle, **as the person** — issued and signed by the step-up's subject — and receives the relying party's own **signed** `approve-request` document, addressed to the person, together with the operation it is bound to, exactly as the relying party received it. The agent verifies the relying party's proof, shows the person the operation itself and the relying party's reason, and — if they approve — answers with an approve-response signed by the person's own DID, carrying their own evidence — [`approve-response/0.8`](../../../approve-response/0.8/spec.md), or [0.7](../../../approve-response/0.7/spec.md) for a principal at level 1 where the relying party accepts it (producer item 5). The relying party records the approval; the producer sends the identical operation again and the recorded step-up is redeemed.

Only the subject can read the step-up. A party that sees the link — over a shoulder, in a screenshot, on a shared screen — and sends the handle under any other identity is refused exactly as an unknown handle is, and the handle stays live for the subject (VTI-LNK-126, VTI-LNK-129).

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.8.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)). It supersedes [`auth/step-up/requests/show/0.1`](../0.1/spec.md); it does not extend it, because a 0.1 relying party answers whoever presents the handle first.

## Changes from 0.1

- **The reading is the subject's.** The request **MUST** be issued and signed by the step-up's subject, with a key its DID document lists under `authentication`. The relying party answers a reading by anyone else with the same `notFound` an unknown handle receives, and **without spending the handle** (consumer items 1 – 2; VTI-LNK-126, VTI-LNK-129). Under 0.1 the issuer was typically a fresh key, and the first party to present the handle — whoever had seen the link — spent it and received the step-up.
- **The hand-off travels in a next step.** [`approve-request/0.7`](../../../approve-request/0.7/spec.md) carries an inline request as the `hint` of a [`trust-task-next-step/0.1`](../../../../../trust-task-next-step/0.1/spec.md) `expects` entry, and forbids carrying it in an error's `details`. The hand-off therefore moves out of `details.stepUpHandoff` to the `hint` of a second `expects` entry, naming this task, in the same next step. `$defs.Handoff.show` names 0.2.
- **Current versions.** The returned `request` is an [`approve-request/0.7`](../../../approve-request/0.7/spec.md) document, and the agent answers with [`approve-response/0.8`](../../../approve-response/0.8/spec.md) — the version whose approver signs for `authentication` and in which a delegated key's proof never counts — or, for a principal at level 1 whose key signs only for `assertionMethod`, with [`approve-response/0.7`](../../../approve-response/0.7/spec.md) where the relying party still accepts it (VTI-KEY-089). Targets framework 0.8.0.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

### The relying party offering a hand-off

A relying party that holds an operation with an inline step-up request — a `trust-task-next-step` whose `expects` carries the request as the `hint` of an entry naming `approve-response` ([`approve-request/0.7`](../../../approve-request/0.7/spec.md), *Inline delivery*):

1. **MAY** add to the same `expects` a further entry whose `typeUri` is `https://trusttasks.org/spec/auth/step-up/requests/show/0.2` and whose `hint` is an object valid against this specification's `$defs.Handoff`. It **MUST NOT** offer a hand-off without an inline request, for a step-up that elevates a session, or in an error response.
2. **MUST** mint the handle with at least 128 bits of entropy, bind it to that one pending step-up, to its subject and to the operation it is bound to, and set `expiresAt` no later than the pending step-up's own expiry. It **SHOULD** use 16 bytes (22 characters).
3. **MUST** keep the operation — its Type URI and its payload, member for member as received — for as long as the handle can be answered.
4. **MAY** answer a later sending of the same operation with a new inline request and a new handle. An approval of any open step-up for that operation authorizes it; a producer that sends the operation again before the person has decided is not thereby refused.

### The consumer (the relying party answering this task)

A conforming **consumer**:

1. **MUST** answer a handle only to a request whose `issuer` is the step-up's `subject` and whose proof verifies against a key the subject's DID document lists under `authentication`, made for `authentication`. It **MUST** answer any other request naming the handle — another issuer, a proof by a delegated key, a proof that does not verify — with `notFound`, exactly as it answers an unknown handle, and **MUST NOT** spend the handle in doing so (VTI-LNK-126).
2. **MUST** answer a handle at most once, atomically: the first request by the subject that names a live handle receives the response and spends it, and every later one `notFound`.
3. **MUST** answer with `notFound` — and nothing more specific — for a handle it never minted, one already answered, one past its `expiresAt`, one whose step-up was approved, withdrawn or expired in the meantime, and one read under item 1 by anyone but the subject. The refusal **MUST NOT** differ, in content or in timing it controls, between these cases.
4. **MUST** return as `request` a complete [`approve-request/0.7`](../../../approve-request/0.7/spec.md) document it issues and signs, whose `recipient` is the step-up's `subject` and whose payload equals the inline request it gave the producer — the same `subject`, `challenge`, `boundTo`, `accepts`, `approvers` and `reason`.
5. **MUST** return as `operation` the operation the step-up is bound to, exactly as it received it.
6. **MUST NOT** treat the request, or the reading of the handle, as any part of an approval. A step-up is recorded only from an approve-response meeting its specification, as for any other delivery: [`approve-response/0.8`](../../../approve-response/0.8/spec.md), verified under `authentication`, or — from an approver at level 1, where the relying party still accepts it — [`approve-response/0.7`](../../../approve-response/0.7/spec.md), verified under `assertionMethod` (VTI-KEY-089). A relying party that accepts both names both in the `expects` of the next step carrying the inline request, as [`approve-response/0.8`](../../../approve-response/0.8/spec.md) consumer item 6a requires.

The retry class ([SPEC §7.3](/SPEC.md#73-specification-requirements) item 25) is `harmless`: the only effect is that the handle is spent, and a repeat finds it spent and is answered `notFound` (item 2). A reading whose answer was lost is not recovered by a repeat: the producer of the held operation sends the operation again and obtains a new handle.

### The producer (the subject's approver agent)

A conforming **producer** of this task — the agent that holds, or can reach, the subject's evidence:

1. **MUST** obtain the handle from the person, through a channel the deployment defines (a trigger link, a scanned code), and **MUST** send this task only to a relying party already in its own records, verified as that deployment requires (VTI-LNK-128).
2. **MUST** issue and sign the request as the identity its records hold for that relying party, with a key that identity's DID document lists under `authentication`. Where its records hold more than one, the person **MUST** choose which, and the agent **MUST NOT** try another after a refusal (VTI-LNK-129).
3. On a response, **MUST** verify `request` as a Trust Task document in its own right ([SPEC §7.2](/SPEC.md#72-consumer-requirements)) — its proof by the relying party it sent this task to, its schema, its `recipient` — and then act as the consumer of [`approve-request/0.7`](../../../approve-request/0.7/spec.md), refusing as that specification states when it does not speak for `subject`.
4. **MUST** show the person the `operation` — what will be done — and not only the relying party's `reason`. Where it knows how the relying party derives `boundTo` from an operation, it **MUST** recompute it from `operation` and `challenge`, and refuse to proceed on a mismatch.
5. **MUST** send an [`approve-response/0.8`](../../../approve-response/0.8/spec.md), signed under `authentication`, to the relying party itself, as the subject, on its own transport. An agent answering for a principal at level 1, whose key signs only for `assertionMethod`, **MAY** send [`approve-response/0.7`](../../../approve-response/0.7/spec.md) instead, signed under `assertionMethod`, where the relying party accepts it (consumer item 6; VTI-KEY-089). It **MUST NOT** pass the evidence to the producer of the held operation.

### The producer of the held operation

A producer that receives a hand-off and cannot obtain the evidence itself:

1. **SHOULD** present the handle to the person as the deployment's channel defines, and **MUST NOT** present it to anyone else.
2. **MUST NOT** surface the inline step-up request as something the person approves: it carries no proof. What the person approves is what their agent fetched.
3. **MAY** send the identical operation again once the person has approved; a step-up the relying party recorded is redeemed as for any other delivery.

## Authorization

**Being the step-up's subject, and holding a live handle,** is the whole authority for this task, and it authorizes nothing but the read. The relying party gives the handle only to the producer of the held operation, in its own reply, and that producer gives it only to the person; the handle names one pending step-up and is spent by the subject's first request that uses it (consumer item 2).

The proof on the request is part of the authority: it shows the reading is the subject's own (consumer item 1). A party that obtains a handle — by watching a screen — and presents it under any other identity learns nothing, not even that the handle is live, and cannot deny the person their read by spending it first. Neither the proof nor the handle confers any part of the step-up: an approval still takes an approve-response (producer item 5) signed by the subject with the subject's own factor, verified by the relying party against the challenge it issued.

## Definitions

- **Hand-off** — a relying party's offer, carried as the `hint` of an `expects` entry naming this task in the next step that carries an inline step-up request, of a handle by which the subject's approver agent fetches the pending step-up.
- **Handle** — the single-use reference `$defs.Handle` describes.
- **Approver agent** — the wallet, or other agent, that holds or can reach the subject's evidence for a step-up — their passkey, or one of their bound step-up approvers — and the subject's signing key at the relying party.

## Request

The approver agent sends the handle to the relying party as the step-up's subject. The payload is the top-level schema of `payload.schema.json`.

### Alice's wallet fetches the step-up her assistant's grant is held for

```json
{
  "id": "urn:uuid:3c8d2a1f-5b4e-4d2c-8f7a-1e9b6c3d8f52",
  "type": "https://trusttasks.org/spec/auth/step-up/requests/show/0.2",
  "issuer": "did:webvh:QmAlice:people.example:alice",
  "recipient": "did:webvh:QmCommunity:community.example",
  "issuedAt": "2026-11-08T09:14:05Z",
  "parentThreadId": "Hk2pQ9xV4mT7rW1sZ8yN3A",
  "payload": {
    "handle": "Hk2pQ9xV4mT7rW1sZ8yN3A"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-11-08T09:14:05Z",
    "verificationMethod": "did:webvh:QmAlice:people.example:alice#key-1",
    "proofPurpose": "authentication",
    "proofValue": "z4GYRkfdXzgV57zh6bceWAtYrMiyivfvTpAOThTSBjLl0d0iTfQUGgi9d4d4QHhl7iKLvH6Uiul2qMkohzBNGNwII"
  }
}
```

## Response

The relying party answers with the pending step-up and the operation it is bound to. The payload is the sub-schema reachable via `$anchor: "response"` in `payload.schema.json`. A handle that answers nothing for this reader is refused with `trust-task-error` and the code `auth/step-up/requests/show:notFound`.

### The pending grant, signed by the community and addressed to Alice

```json
{
  "id": "urn:uuid:4d9e3b2a-6c5f-4e3d-9a8b-2f0c7d4e9a63",
  "type": "https://trusttasks.org/spec/auth/step-up/requests/show/0.2#response",
  "threadId": "urn:uuid:3c8d2a1f-5b4e-4d2c-8f7a-1e9b6c3d8f52",
  "issuer": "did:webvh:QmCommunity:community.example",
  "recipient": "did:webvh:QmAlice:people.example:alice",
  "issuedAt": "2026-11-08T09:14:06Z",
  "payload": {
    "request": {
      "id": "urn:uuid:9c4e2a71-0b8d-4f36-a5e2-1d7c3b9f8e20",
      "type": "https://trusttasks.org/spec/auth/step-up/approve-request/0.7",
      "issuer": "did:webvh:QmCommunity:community.example",
      "recipient": "did:webvh:QmAlice:people.example:alice",
      "issuedAt": "2026-11-08T09:14:06Z",
      "expiresAt": "2026-11-08T09:18:51Z",
      "payload": {
        "subject": "did:webvh:QmAlice:people.example:alice",
        "boundTo": "zQmTQ8NqgyH4hZxEb4cR5vX9fP2kW7yL3mJ6nB1sD8tG0aV",
        "challenge": "q3XKtZJ0p8m4Ud2vWcH7Rs1aLyN6bEf9",
        "reason": "Grant moderator to did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK",
        "accepts": ["approverSigned"],
        "approvers": ["did:key:z6MkrJVnaZkeFzdQyMZu1cgjg7k1pZZ6pvBQ7XJPt4swbTQ2"]
      },
      "proof": {
        "type": "DataIntegrityProof",
        "cryptosuite": "eddsa-jcs-2022",
        "created": "2026-11-08T09:14:06Z",
        "verificationMethod": "did:webvh:QmCommunity:community.example#key-0",
        "proofPurpose": "authentication",
        "proofValue": "z4oey5q2M3XKaDup3tmzN1DZyPNqtHmvPwJcXFbQGbVmE6Bn6x1o8PdnGVxXw5mX7tUUpLu7f2gvDQ2HNg2UZn1Ah"
      }
    },
    "operation": {
      "type": "https://trusttasks.org/spec/acl/grant/0.5",
      "payload": {
        "entry": {
          "subject": "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK",
          "role": "moderator",
          "act": { "scope": "all" },
          "capabilities": { "scope": "ceiling" },
          "keys": { "scope": "none" },
          "purposes": { "scope": "any" }
        },
        "reason": "Moderation help for the autumn intake"
      }
    }
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-11-08T09:14:06Z",
    "verificationMethod": "did:webvh:QmCommunity:community.example#key-0",
    "proofPurpose": "authentication",
    "proofValue": "z5Vb4MRxQrmyQUnqF7zNx8vH3a2s1CkpWdYtLe9jG6oBu8iN4rT2cXhKfDqP7wS1mE3vA9bZ6nUyJ5gL0tR8kH4xQ"
  }
}
```

### Refused: the same handle, read by anyone else

A reading not signed by Alice receives exactly what an unknown or spent handle receives, and the handle stays live for Alice.

```json
{
  "id": "urn:uuid:7a1f3e9b-2c5d-4e60-b8a4-0f9d6c3b1e73",
  "type": "https://trusttasks.org/spec/trust-task-error/0.6",
  "threadId": "urn:uuid:5eaf4c3b-7d60-4f4e-ab9c-3a1d8e5fab74",
  "issuer": "did:webvh:QmCommunity:community.example",
  "recipient": "did:key:z6MkpTHR8VNsBxYAAWHut2Geadd9jSwuBV8xRoAnwWsdvktH",
  "issuedAt": "2026-11-08T09:14:06Z",
  "payload": {
    "code": "auth/step-up/requests/show:notFound",
    "message": "no pending step-up answers to this handle",
    "retryable": false
  }
}
```

### The hand-off a next step carries

Not a document of this task: the next step the relying party sent the producer of the held operation — here an assistant whose key Alice delegated. The first `expects` entry carries the inline request, naming `approve-response/0.7` as [`approve-request/0.7`](../../../approve-request/0.7/spec.md) states; the second names `approve-response/0.8` with the same `hint`, as [`approve-response/0.8`](../../../approve-response/0.8/spec.md) consumer item 6a requires of a relying party that accepts both; the third carries the hand-off, whose `hint` is `$defs.Handoff`.

```json
{
  "id": "urn:uuid:8b2f4a0c-3d6e-4f71-c9b5-1a0e7d4c2f84",
  "type": "https://trusttasks.org/spec/trust-task-next-step/0.1",
  "threadId": "urn:uuid:1a6b0e9d-3c2b-4b0a-8d5e-9c7a4b1d6e30",
  "issuer": "did:webvh:QmCommunity:community.example",
  "recipient": "did:key:z6MkpTHR8VNsBxYAAWHut2Geadd9jSwuBV8xRoAnwWsdvktH",
  "issuedAt": "2026-11-08T09:13:51Z",
  "payload": {
    "expects": [
      {
        "typeUri": "https://trusttasks.org/spec/auth/step-up/approve-response/0.7",
        "reason": "a step-up by did:webvh:QmAlice:people.example:alice bound to this grant is required",
        "hint": {
          "subject": "did:webvh:QmAlice:people.example:alice",
          "boundTo": "zQmTQ8NqgyH4hZxEb4cR5vX9fP2kW7yL3mJ6nB1sD8tG0aV",
          "challenge": "q3XKtZJ0p8m4Ud2vWcH7Rs1aLyN6bEf9",
          "reason": "Grant moderator to did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK",
          "accepts": ["approverSigned"],
          "approvers": ["did:key:z6MkrJVnaZkeFzdQyMZu1cgjg7k1pZZ6pvBQ7XJPt4swbTQ2"]
        }
      },
      {
        "typeUri": "https://trusttasks.org/spec/auth/step-up/approve-response/0.8",
        "reason": "a step-up by did:webvh:QmAlice:people.example:alice bound to this grant is required",
        "hint": {
          "subject": "did:webvh:QmAlice:people.example:alice",
          "boundTo": "zQmTQ8NqgyH4hZxEb4cR5vX9fP2kW7yL3mJ6nB1sD8tG0aV",
          "challenge": "q3XKtZJ0p8m4Ud2vWcH7Rs1aLyN6bEf9",
          "reason": "Grant moderator to did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK",
          "accepts": ["approverSigned"],
          "approvers": ["did:key:z6MkrJVnaZkeFzdQyMZu1cgjg7k1pZZ6pvBQ7XJPt4swbTQ2"]
        }
      },
      {
        "typeUri": "https://trusttasks.org/spec/auth/step-up/requests/show/0.2",
        "reason": "or hand this step-up to Alice's wallet",
        "hint": {
          "handle": "Hk2pQ9xV4mT7rW1sZ8yN3A",
          "expiresAt": "2026-11-08T09:18:51Z",
          "show": "https://trusttasks.org/spec/auth/step-up/requests/show/0.2"
        }
      }
    ],
    "continuation": "resubmit",
    "inResponseTo": {
      "typeUri": "https://trusttasks.org/spec/acl/grant/0.5",
      "id": "urn:uuid:1a6b0e9d-3c2b-4b0a-8d5e-9c7a4b1d6e30"
    },
    "message": "held for a step-up bound to this grant"
  }
}
```

## Security & Privacy

### Data carried

The request carries a handle and nothing else; the subject is its issuer. The response carries the subject's DID, the relying party's challenge and binding, the evidence kinds and approvers it accepts, its reason, and the operation — whose payload can name other people, such as the subject of a grant. That is the least an agent can show a person and still let them decide what they are approving; the reason alone is the relying party's description of the act, and the operation is the act. A relying party **MUST NOT** add to the response anything the inline request did not carry other than the operation.

**A seen link is not a read.** Under 0.1 anyone who saw the link could read the operation and spend the handle, denying the person their read. Binding the read to the subject's signature, and refusing every other reading as an unknown handle without spending it, takes both away: a shoulder-surfer learns nothing — not even whether the handle is live — and the person's own wallet still gets its read.

### Correlation

The request is signed by the identity the person already uses at the relying party, which already knows it as the step-up's subject, so the task adds no correlation the step-up did not carry. The handle links the held operation's producer to the person's agent for the length of one step-up, and to nothing after it.

The relying party's identifier scope is public because the agent must check two things against it: that the deployment's channel named this relying party, and that the `approve-request` it receives is signed by the same party it sent the handle to. A pairwise identifier would leave the agent nothing to compare the request's issuer with, and the person nothing recognisable to see as the party asking. The relying party already uses this identifier for the operation and for the approve-response, so the task adds no correlation through it.

### Retention

The relying party keeps the handle and the operation only while the pending step-up lives (`retention: exchange`), and deletes them when it is answered, approved, withdrawn or expires. A refused reading by anyone else **SHOULD** be logged as a security event, without the handle. The agent keeps what it fetched until the person decides and **SHOULD** discard it then. The approval itself is recorded and audited as the approve-response version the agent sent states.

### Consent/purpose

The person consents to one operation, shown to them by their own agent from the relying party's signed request and the operation itself — not from anything the producer of the operation said. Reading the request is not consent: nothing is approved until the person gives their own evidence and the relying party verifies it.
