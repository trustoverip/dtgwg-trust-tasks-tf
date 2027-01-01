---
slug: rooms/owner/retire
version: "0.4"
title: "Rooms Owner — Retire"
summary: "A room's owner asks their own agent to end the room for good: withdraw every credential the room issued at every host, deactivate the room's identifier, stop acting for it, and destroy its keys."
status: draft
targetFrameworkVersion: "0.8.0"
category: access-control
keywords: [rooms, owner, retire, retirement, deactivate, end, purge, tombstone]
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
  rationale: "The recipient signs as the room for the last time, deactivates the room's identifier and destroys its keys. None of it can be undone, and none of it may rest on the transport."
issuedAtRequirement:
  requirement: REQUIRED
  rationale: "A retirement is irreversible. A replay must be placeable in time, so that a recipient can tell a resend of the request it acted on from a new one."
sideEffects:
  level: destructive
  rationale: "Signs the room's final revocation list, appends the entry that deactivates the room's identifier, and destroys every key the recipient holds for the room. The identifier can never speak again, and nothing the room issued can be honoured again."
subjectPath: /roomId
exposure:
  discloses: metadata
  ingests: metadata
  actsAsSubject: true
  rationale: "The recipient speaks to each host as its principal, presenting the owner's `admin` authority, and discloses to it a list whose only new entry is a `room` withdrawal — that everything was withdrawn, and when. The deactivation is public: anyone resolving the room's identifier learns that it ended, and when."
retention:
  class: durable
  rationale: "The recipient keeps a retirement record — the room, when it was retired, the final list and the entries the retirement added to the identifier's log, and no key — so that it answers a repeat identically and never again acts for the room."
errorCodes:
  - code: rooms/owner/retire:noSigningKey
    meaning: "The recipient holds no key by that identifier, or the key is not one its caller may name. Nothing was signed."
    retryable: false
  - code: rooms/owner/retire:noAuthority
    meaning: "The recipient holds no authority credential conferring `admin` on this room for its caller, so the caller is not the room's owner here and the recipient cannot present one to a host. Nothing was signed."
    retryable: false
  - code: rooms/owner/retire:notDeactivatable
    meaning: "The room's identifier is not one the recipient can deactivate: its DID method defines no deactivation, the recipient does not hold a key that may update it, or its log names witnesses of which the recipient can't ask enough. Nothing was signed."
    retryable: false
related:
  - rooms/owner/revoke
  - rooms/revocations/put
  - rooms/owner/register
  - rooms/owner/transfer
  - rooms/owner/claim
  - rooms/watch
---

## Abstract

A room's owner asks their **key holder** to **retire** the room: to end it, for good, at every party that can still act for it.

Ending a room is a room operation, not an identifier operation. The room's identifier is a DID its key holder minted and holds, and deleting that DID — an act of whoever administers the key holder — would leave behind exactly what ends badly: hosts still honouring credentials the room issued until they expire, a published log that resolves the identifier as live or not at all, and agents that keep trying to reach it. This task does instead what only the room's key holder can do, in an order that leaves nothing half-ended:

1. it signs the room's **final revocation list** — the list it holds plus one `room` withdrawal, which withdraws every credential the room ever issued — keeps it, and delivers it to every host serving the room, as [`rooms/owner/revoke`](../../revoke/0.4/spec.md) does;
2. it **deactivates** the room's identifier, in the way the identifier's DID method defines — for `did:webvh`, a final log entry with `deactivated: true` — so that every resolver learns the room ended, and every credential rooted in it fails to verify;
3. it **stops acting for the room**: it ends whatever it collects, watches or keeps in the room's group for its principal;
4. it **destroys** every key it holds for the room.

Who decides that a room ends is the owner's business, upstream of this task: a community through its own governance, a person under their own agent's approval rules. This task is how that decision is carried out.

**Every step is outbound.** As for `rooms/owner/revoke`, the owner's agent needs no inbound address.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.8.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

## Changes from 0.3

- A `did:webvh` log may name **witnesses**, who must sign the deactivating entry before it counts. `deactivation` gains `outcome`, always present, `witnessing` and `witnessProofs` (*When the log has witnesses*).
- `deactivation.logEntry` is replaced by **`logEntries`**, and the request gains `servedVersionId`. Retiring can add more than one entry to the log, and another may have waited before it. A party that serves the log and appends only the last one breaks the log for good (*When the caller serves the log*).
- Recipient items 6, 8 and 9 say what holds while the witnesses have not signed.

This version does not declare `extends`: a caller of `0.3` takes an answer as a finished deactivation. A recipient asked with `0.3` or earlier to retire a room whose log has witnesses in force **MUST** refuse with `unsupportedVersion`, before anything is signed.

## Changes from 0.2 to 0.3

- The final list's `proof` is one proof or a **proof set** ([`RoomProof`](../../../_shared/0.6/room.schema.json)), signed and delivered as [`rooms/owner/revoke/0.4`](../../revoke/0.4/spec.md) signs and delivers a list (Recipient items 4 and 5).
- The schema pins [`rooms/_shared/0.6`](../../../_shared/0.6/room.schema.json) (was `0.5`), and `targetFrameworkVersion` is 0.8.0 (was 0.7.0).

A consumer of a `0.2` response refuses an array, so this version does not declare `extends`.

## Changes from 0.1 to 0.2

- `hosts` and `host` admit up to 8,192 characters (was 4,096), so a party identified by a post-quantum `did:peer:2` (Ed25519, X25519, ML-DSA-87, ML-KEM-1024 and X-Wing keys with DIDComm and TSP services, about 7,740 characters) fits: the bound the registry sets for every DID member.
- The schema pins [`rooms/_shared/0.5`](../../../_shared/0.5/room.schema.json) (was `0.4`), whose DID members admit up to 8,192 characters (was 4,096).
- Nothing else changes. A larger maximum only loosens a bound, so every 0.1 document is a 0.2 document and this version declares `extends: "0.1"`.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming recipient:

1. **MUST**, when it already holds a retirement record for `roomId`, answer from it (*Repeats*) and do nothing else.
2. **MUST** refuse with `noSigningKey` when it holds no key by `signingKeyId` that its caller may name, with `noAuthority` when it holds no `admin` authority on the room for its caller, and with `notDeactivatable` when it cannot deactivate `roomId` — all before signing anything.
3. **MUST** durably record that the room is retiring **before** signing anything, and from that moment **MUST** refuse every other request to act for the room — issuing, revoking, registering, advancing its group, signing as it — as it would refuse a request naming a key it does not hold. A room being retired issues nothing more: a credential signed after the final list would be honoured by a host that holds the list, since it postdates the withdrawal.
4. **MUST** build the final list as `rooms/owner/revoke` builds its next list — every live entry of the list it holds, at the next sequence, signed as `roomId` with `signingKeyId` and with every other algorithm the room publishes where it publishes an ML-DSA key, serialized with every other list of the room — whose only new entry is a `room` withdrawal with `revokedAt` set to the time it signs, and **MUST** keep it durably with the retirement record before delivering it anywhere. A `room` withdrawal applies on every tier, so no tier need be established.
5. **MUST** deliver the final list to **each** of `hosts` with [`rooms/revocations/put`](../../../revocations/put/0.2/spec.md), exactly as [`rooms/owner/revoke/0.4`](../../revoke/0.4/spec.md) item 5 states, and report each host's outcome in `deliveries`. It **MUST** do so **before** publishing the deactivation: a host verifies the list against the room's DID document, which after deactivation lists no key.
6. **MUST** then sign the entry that deactivates `roomId` as its DID method defines it — for `did:webvh`, a log entry whose parameters set `deactivated: true`, signed with a key the log authorizes, ending pre-rotation where the log uses it — and **MUST** keep it with the retirement record before publishing it. Where a hosting service publishes the identifier's log for the recipient, the recipient **MUST** publish the entry there and **MUST** retry publication itself until it is accepted, without being asked again; where none does (`serverless`), it **MUST** return every entry that party has still to append (*When the caller serves the log*). Where the log has witnesses, neither happens before the entry is in force (*When the log has witnesses*).
7. **MUST** stop acting for the room: end every collection, watch and subscription it holds for its principal under `roomId`, and discard the room's group state. It **MUST NOT** treat the deactivated identifier as a delivery failure to retry: a deactivated identifier is an answer.
8. **MUST** destroy every key it holds for the room — the key named by `signingKeyId`, the keys that may update the identifier, and the room's other keys — only **after** items 4 and 6 are kept, so that neither the list nor the deactivation ever needs a key again; and **MUST NOT** answer successfully before they are destroyed. Destroying a key a seed derives means the recipient refuses ever to derive it again, as for any retired key.
9. **MUST** answer successfully once items 3 – 8 hold, or what *When the log has witnesses* puts in their place, whatever the deliveries' outcomes. A host that missed the final list refuses the room's credentials as soon as it resolves the room's identifier and finds it deactivated; repeating the request delivers the kept list again (*Repeats*).

A recipient **SHOULD** treat several retirements requested by one caller within a short time as a security signal and surface it to its principal — ending many rooms at once is what a stolen authority does first — and **MAY** hold such a request for its principal's approval where it holds approval rules for that caller.

### When the log has witnesses

A `did:webvh` log may name witnesses, and a resolver then ignores a new entry until enough of them have signed it. The recipient follows [`vta/webvh` CONVENTIONS](../../../../vta/webvh/_shared/0.1/CONVENTIONS.md) for how an entry waits, and:

1. **The withdrawal does not wait.** Items 3, 4, 5 and 7 are carried out at once. The final list needs no witness, and it is what makes the hosts refuse the room's credentials.
2. **The deactivation may wait.** It answers `outcome: awaitingWitnesses` with `witnessing` when too few have signed in time, goes on asking by itself, across restarts too, and publishes the entry only once it is in force. Until then the room's identifier **still resolves as live**, and a host that missed the final list goes on honouring the room's credentials. A consumer that shows the answer to a person **MUST** say so.
3. **Another entry may have to come first:** one that was waiting already when the request came, which can't be dropped, or the one that ends pre-rotation. The recipient then signs the deactivating entry as soon as that one is in force, and signs no other entry for the log. Where the caller serves the log, it gets both entries.
4. **The party serving the log must ask again.** Where the answer is `serverless` and `awaitingWitnesses`, nobody will tell that party when the witnesses have signed. It asks again as the next section says, and goes on serving the log as it has it.
5. **Keys.** The keys that may update the identifier are destroyed as soon as the deactivating entry is signed and kept, which may be after the answer; until then they **MUST NOT** sign anything but the entries this section names. Every other key of the room is destroyed before the answer, as item 8 says. The witnesses are asked as the recipient, so no key of the room is needed for that.

The room is retired at the recipient all the same: a request to act for it is refused from item 3 on, and nothing cancels the retirement.

### When the caller serves the log

Where no hosting service publishes the identifier's log for the recipient (`serverless`), the caller serves it, and the recipient's answers are all it learns of new entries. A `did:webvh` log is checked entry by entry, each against the one before it. With one entry missing, no resolver accepts the log any more: the identifier is then neither live nor deactivated but broken, and the keys that could repair it are destroyed.

1. **The caller says what it has.** It **MUST** name the last entry of the log it serves in `servedVersionId`, in every request, a repeat included.
2. **The recipient returns all that is missing.** `logEntries` **MUST** hold every entry in force after `servedVersionId`, in the log's order, whoever asked for it: the deactivating entry, one that ended pre-rotation before it, one that was waiting for witnesses when the request came, and one that came into force earlier and never reached the caller. **The recipient may be the only party that has such an entry**, so it **MUST NOT** leave one out because this task did not make it, or assume that the caller has it. `witnessProofs` goes with them. An entry that is not in force **MUST NOT** be returned; `witnessing` names it.
3. **Where the recipient can't tell what is missing** — `servedVersionId` is absent, or names no entry of its log — it **MUST** return every entry that came into force after its retirement record was made, and the one directly before them if that one waited for witnesses. It **MUST NOT** refuse the retirement for it: the final list does not depend on the log.
4. **The caller appends only what follows.** It **MUST** publish `witnessProofs`, where present, before the entries, then append the entries in order, and skip one its log already holds. It **MUST NOT** append an entry that does not follow the last one of its log, and **MUST** then ask again, naming that last one. If the answer still does not follow it, the two logs differ: the caller **MUST** leave the one it serves as it is, and say so to whoever operates it.
5. **The caller asks until the log has ended.** It **MUST** repeat the request (*Repeats*), with backoff, until the log it serves ends in the entry that deactivates the identifier. Each repeat **MUST** be a new document that does not carry the `idempotencyKey` of an earlier one: a repeat under the same key is answered with what was true then.

An answer that was lost costs nothing: the caller's log has not moved, so the repeat names the same `servedVersionId` and gets the same entries again, with any that came into force since.

### Repeats

A new document naming a room the recipient has retired is answered from the retirement record: the same `retiredAt`, list and head, and the deactivation as it stands now: this is how a caller learns that the witnesses have signed. The recipient signs nothing new because of it. It delivers the kept list again to each of the request's `hosts`, reporting each outcome afresh — a host that verifies the list against the room's current DID document may refuse it, and a host holding a deactivated room needs no list to refuse it. The entries of a `serverless` identifier's log are given again as *When the caller serves the log* says, however often they were given before. The recipient keeps them for as long as it keeps the record.

A recipient keeps the retirement record for as long as it may be asked about the room. It **MUST NOT** mint, import or adopt the room's identifier again.

## Authorization

**The entitlement is the room's ownership, exercised through the room's key.** As for [`rooms/owner/revoke`](../../revoke/0.4/spec.md), the recipient acts only for a caller who may name the room's signing key and who holds `admin` authority on the room — the authority the room's own chain confers on its owner ([`rooms/owner/issue-authority`](../../issue-authority/0.3/spec.md)). A room whose ownership moved ([`rooms/owner/transfer`](../../transfer/0.1/spec.md), [`rooms/owner/claim`](../../claim/0.1/spec.md)) is retired by its current owner's key holder; a recipient that no longer holds the room's key refuses with `noSigningKey`.

**Why not the identifier's administrator.** Deleting the room's DID at the key holder is an act of whoever administers the key holder, who may not be the room's owner, and it ends none of what the room left at its hosts. Retiring is the owner's, carried out by the one party holding the keys it takes; the key holder's administrators keep their own powers over what it holds, and this task neither widens nor needs them.

Per [SPEC §7.2 item 10](/SPEC.md#72-consumer-requirements), verifying the VID, `issuer`, `recipient` or `proof` establishes *who sent this* and *that it is unaltered* — never that they were entitled to the outcome.

## Definitions

**`roomId`** — the room, and the identifier deactivated. **`signingKeyId`** — the held key that signs the final list as the room.

**`hosts`** — every host serving the room: its primary and any mirror.

**`servedVersionId`** — the last entry of the log the caller serves, which tells the recipient what that log lacks.

**`retiredAt`** (response) — when the recipient recorded the retirement (item 3). **`list`**, **`head`**, **`deliveries`** — the final list, its head, and what each host did with it. **`deactivation`** — the identifier's method, the entries a caller that serves the log has still to append, whether a hosting service publishes it for the recipient, whether it has accepted it, and whether the entry is in force or waits for witnesses.

### The log is a tombstone

A deactivated identifier still resolves: to a document marked deactivated. That answer is what tells a resolver, a host and any agent still holding the room that it ended, rather than that its server is down. A party serving a room's log **MUST** keep serving it, deactivating entry included, for as long as it serves anything at the log's location, and **MUST NOT** remove it in place of deactivating: an identifier that resolves to nothing is indistinguishable from an outage, and every party that held it retries it indefinitely.

### What is not retired here

The room's records at its hosts are not this task's: each host keeps or deletes them under its own lifecycle and its owner's instructions. After the final list, no credential the room issued reaches them.

## Request

An **Owner** sends this to their **KeyHolder**. The payload is the top-level schema in [`payload.schema.json`](payload.schema.json).

### Retiring a community's room

```json
{
  "id": "urn:uuid:00000000-0000-4000-8000-000000000001",
  "type": "https://trusttasks.org/spec/rooms/owner/retire/0.4#request",
  "issuer": "did:example:owner",
  "recipient": "did:example:keyholder",
  "issuedAt": "2026-12-18T09:59:57Z",
  "threadId": "urn:uuid:00000000-0000-4000-8000-0000000000ff",
  "payload": {
    "roomId": "did:webvh:QmSCID:example.com:rooms:northwind",
    "signingKeyId": "room-northwind-signing",
    "hosts": [
      "did:webvh:QmSCID2:example.com:northwind-community"
    ],
    "servedVersionId": "2-QmServed",
    "reason": "Deal closed; grace period ended"
  }
}
```

## Response

The **KeyHolder** returns the room's final list, each host's outcome and the deactivation, using the sub-schema reachable via `$anchor: "response"`. Failures use a `trust-task-error` document rather than a `#response`, per [SPEC §8.1](/SPEC.md#81-the-trust-task-error-specification).

### Retired; the community serves the room's log itself

The community's log ends at version 2. The room's log used pre-rotation, so two entries were added: version 3 ends it, and version 4 deactivates the identifier.

```json
{
  "id": "urn:uuid:00000000-0000-4000-8000-000000000002",
  "type": "https://trusttasks.org/spec/rooms/owner/retire/0.4#response",
  "issuer": "did:example:keyholder",
  "recipient": "did:example:owner",
  "issuedAt": "2026-12-18T10:00:04Z",
  "threadId": "urn:uuid:00000000-0000-4000-8000-0000000000ff",
  "payload": {
    "roomId": "did:webvh:QmSCID:example.com:rooms:northwind",
    "retiredAt": "2026-12-18T09:59:58Z",
    "list": {
      "roomId": "did:webvh:QmSCID:example.com:rooms:northwind",
      "sequence": 3,
      "issuedAt": "2026-12-18T09:59:59Z",
      "entries": [
        {
          "kind": "room",
          "revokedAt": "2026-12-18T09:59:59Z"
        }
      ],
      "proof": {
        "type": "DataIntegrityProof",
        "cryptosuite": "eddsa-jcs-2022",
        "verificationMethod": "did:webvh:QmSCID:example.com:rooms:northwind#key-0",
        "proofPurpose": "assertionMethod",
        "created": "2026-12-18T09:59:59Z",
        "proofValue": "z3FXQjecWufY46yg5abdVZsXqLhxhueuSoZgNSARiKBk9czhSePTFehP8c3PGfb6a22gkfUKcuiBNPvFaEb5PNoq9"
      }
    },
    "head": {
      "sequence": 3,
      "digest": "zQmbWqxBEKC3P8tqsKc98xmWNzrzDtRLMiMPL8wBuTGsMnR"
    },
    "deliveries": [
      {
        "host": "did:webvh:QmSCID2:example.com:northwind-community",
        "outcome": "accepted",
        "head": {
          "sequence": 3,
          "digest": "zQmbWqxBEKC3P8tqsKc98xmWNzrzDtRLMiMPL8wBuTGsMnR"
        },
        "inForceAt": "2026-12-18T10:00:01Z"
      }
    ],
    "deactivation": {
      "method": "webvh",
      "logEntries": [
        "{\"versionId\":\"3-QmEndPreRotation\",\"versionTime\":\"2026-12-18T10:00:01Z\",\"parameters\":{\"nextKeyHashes\":[]},\"state\":{\"id\":\"did:webvh:QmSCID:example.com:rooms:northwind\"},\"proof\":[]}",
        "{\"versionId\":\"4-QmRetire\",\"versionTime\":\"2026-12-18T10:00:02Z\",\"parameters\":{\"deactivated\":true,\"updateKeys\":[]},\"state\":{\"id\":\"did:webvh:QmSCID:example.com:rooms:northwind\"},\"proof\":[]}"
      ],
      "serverless": true,
      "published": false,
      "outcome": "applied"
    }
  }
}
```

### Retired; the identifier still waits for its witnesses

The `deactivation` member alone. The hosts hold the final list, and the recipient publishes the entry itself when the witnesses have signed.

```json
{
  "method": "webvh",
  "serverless": false,
  "published": false,
  "outcome": "awaitingWitnesses",
  "witnessing": {
    "versionId": "5-QmNewEntryHash",
    "since": "2026-12-31T10:12:03Z",
    "changes": [
      "updateKeys",
      "deactivation"
    ],
    "threshold": 1,
    "witnesses": [
      {
        "witness": "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK",
        "name": "north",
        "state": "asked",
        "lastAskedAt": "2026-12-31T10:12:03Z"
      }
    ],
    "nextAttemptAt": "2026-12-31T10:13:03Z"
  }
}
```

## Security & Privacy

**Irreversible by design.** A retired room cannot be revived: its identifier is deactivated and its keys are gone. An owner that wants a room back must not retire it; the reversible steps — archiving it, resetting it with a `room` withdrawal under [`rooms/owner/revoke`](../../revoke/0.4/spec.md) — come before. A surface **SHOULD** say so before sending this task, and **SHOULD** require its own confirmation.

**The order is the guarantee.** Nothing is signed before the retirement is recorded, so no credential postdates the final list; the list reaches hosts before the identifier stops listing the key that verifies it; and the keys are destroyed only after everything that needs them is kept. A recipient that stops at any point resumes from the record without signing anything twice.

**A host that missed the list.** Deactivation withdraws the room's credentials at any host that resolves the room's identifier afresh. A host that caches DID documents honours them until its cache expires, which is why the list is delivered first and an `unreachable` delivery **SHOULD** be shown to the owner.

**Witnesses can delay the end.** A witness that does not answer keeps the identifier live, and nothing the owner or the recipient does can shorten that: it is what an identifier with witnesses costs. The final list is therefore what ends the room in the meantime, and a delivery that is not `accepted` matters more.

**Bulk retirement.** Ending rooms is what a party holding stolen authority does first, and it cannot be undone. The recipient's security signal on several retirements by one caller is the only check this task can make on its own; the owner's own governance is the real one.

### Data carried

A room, a key, a set of hosts; out, a signed list and the entries missing in the identifier's log, all of which are public once they are served. The `reason` stays with the owner and never enters the list or the log.

### Correlation

Each host learns that every credential was withdrawn, and when. Anyone resolving the room's identifier learns that it was deactivated, and when — which is the point.

### Retention

The recipient keeps the retirement record, without any key, for as long as it may be asked about the room.

### Consent/purpose

Retiring is the owner's act. Members of the room are not asked, and lose access to it.

This specification describes purpose only. Per [SPEC §7.3 item 13](/SPEC.md#73-specification-requirements) it does **not** declare that consent, approval or a step-up is required.
