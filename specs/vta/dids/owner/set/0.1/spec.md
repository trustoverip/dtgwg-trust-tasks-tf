---
slug: vta/dids/owner/set
version: "0.1"
title: "VTA DIDs — Owner Set"
summary: "A super administrator records who changes an identity's keys from now on: another VTA, a service, or this VTA again. The VTA does so only where the identity's published history agrees."
status: draft
targetFrameworkVersion: "0.8.0"
category: key-management
keywords:
  - vta
  - did
  - key owner
  - hand-over
authors:
  - Glenn Gore (https://github.com/stormer78)
parties:
  - role: Administrator
    requirement: REQUIRED
    member: issuer
  - role: VTA
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: REQUIRED
  rationale: "The record decides who may change an identity's keys, and so who may withdraw a stolen one. The VTA must attribute the change to one administrator independently of the transport."
issuedAtRequirement:
  requirement: REQUIRED
  rationale: "A hand-over delivered late, after the identity was taken back, would give its keys away again."
sideEffects:
  level: mutating
  rationale: "Changes the VTA's record and nothing published. It is undone by taking the identity back, which needs the other party's help: the published history must name this VTA's keys alone again. For an identity the VTA holds no history of, it cannot be undone online."
consequences:
  - "After a hand-over, this VTA can no longer change or revoke the identity's keys."
  - "After taking an identity back, this VTA publishes its changes again. Two parties must not both write its history."
subjectPath: /did
delivery: synchronous
retryClass: harmless
exposure:
  discloses: metadata
  actsAsSubject: false
  ingests: metadata
  rationale: "Takes an identity, a party's DID and a reason, and returns the owner before and after. No key material."
retention:
  class: durable
  rationale: "The request and its approvals are the evidence of who gave up, or took, control of the identity's keys."
uncheckedRules:
  - member: "/properties/owner/properties/did"
    rule: "`did` is present exactly when `kind` is not `thisVta`."
    source: "CONVENTIONS.md §22.1"
  - member: "/properties/expectedOwner/properties/did"
    rule: "`did` is present exactly when `kind` is not `thisVta`."
    source: "CONVENTIONS.md §22.1"
  - member: "/$defs/Response/properties/owner/properties/did"
    rule: "`did` is present exactly when `kind` is not `thisVta`."
    source: "CONVENTIONS.md §22.1"
  - member: "/$defs/Response/properties/previousOwner/properties/did"
    rule: "`did` is present exactly when `kind` is not `thisVta`."
    source: "CONVENTIONS.md §22.1"
  - member: "/$defs/Response/properties/checkedVersionId"
    rule: "`checkedVersionId` is present exactly when `changed` is true."
    source: "Conformance item 8"
errorCodes:
  - code: vta/dids:notFound
    meaning: The VTA holds no such identity. For a hand-over, no hosting server it is registered with lists it for this VTA either.
    retryable: false
  - code: vta/dids:partyToChange
    meaning: The caller holds keys of the identity, is the identity, or is the party named as its owner. Somebody who is none of these decides.
    retryable: false
  - code: vta/dids:rotationInProgress
    meaning: A change to the identity's keys is still open, and only this VTA can finish it. The message names it. End it or let it finish, then ask again.
    retryable: false
  - code: vta/dids/owner/set:ownerMismatch
    meaning: The owner on record is not `expectedOwner`. Somebody changed it since the administrator looked; `details.owner` is the one on record.
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      required: [owner]
      properties:
        owner:
          type: object
          description: The owner on record, a KeyOwner.
  - code: vta/dids/owner/set:invalidOwner
    meaning: "`owner` or `expectedOwner` breaks the rule for `did`, is not a DID, or names this VTA under its own DID as another party."
    retryable: false
  - code: vta/dids/owner/set:ownIdentity
    meaning: The identity is the VTA's own, whose keys are always its own to change.
    retryable: false
  - code: vta/dids/owner/set:deactivated
    meaning: The identity was deactivated, here or in its published history. There is nothing to hand over or to take back.
    retryable: false
  - code: vta/dids/owner/set:unsupportedMethod
    meaning: The identity's method has no published history that says who may write the next entry, so there is nothing to check the change against. Of the methods in use, only did:webvh and its did:scid form have one in this version.
    retryable: false
  - code: vta/dids/owner/set:historyDisagrees
    meaning: The published history does not show what the request says. `details.found` says what it shows. The VTA's offline command remains.
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      required: [found]
      properties:
        found:
          type: string
          enum: [onlyThisVtaCanWrite, anotherPartyCanWrite, thisVtaCannotWrite, noLocalHistory, localHistoryDiffers]
          description: "`onlyThisVtaCanWrite`: a hand-over, and no other party's key may write the next entry. The others are for taking back: another party's key may still write it, this VTA's may not, this VTA holds no copy of the history, or its copy contradicts the published one."
        versionId:
          type: string
          description: The latest published version that was checked.
  - code: vta/dids/owner/set:historyUnavailable
    meaning: The published history could not be fetched, or does not verify, so nothing can be said about it. Nothing was recorded.
    retryable: true
  - code: vta/dids:pqRequired
    meaning: The VTA's own identity is `pq`, and the request's proof carries no verifying ML-DSA proof, or the request came over a channel without post-quantum protection (CONVENTIONS.md §21.5).
    retryable: false
related:
  - vta/dids/get
  - vta/dids/changes/list
  - vta/webvh/servers/reconcile
  - vta/webvh/servers/retire-orphan
  - auth/step-up/approve-request
  - auth/step-up/approve-response
  - task-consent/request
  - task-consent/decision
  - trust-task-next-step
---

## Abstract

Every identity has one key owner, the only party that publishes changes to its keys
([conventions §22.1](../../../_shared/0.7/CONVENTIONS.md#221-the-key-owner)). **VTA DIDs —
Owner Set** changes the VTA's record of who that is, in either direction:

- **Hand-over**: another VTA, or the service itself, changes the keys from now on. This VTA then
  refuses to, and never removes the identity's slot from its host as an orphan.
- **Taking back**: this VTA changes them again.

The task moves no key and publishes nothing. The keys move first, by an entry in the identity's
history that lists the new party's; this task makes the VTA's record follow. So the VTA looks at
the published history and refuses a change that it does not show.

A VTA that can be stopped and given a command has the same act offline, where access to the
machine is the safeguard. One that runs in an enclave has no such command, and this task is its
only way.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.8.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here. The [key-role conventions](../../../_shared/0.7/CONVENTIONS.md) are part of this specification, §22.1 and §22.11 above all.

A conforming **consumer** (the VTA) **MUST**:

1. Refuse a caller that is not a super administrator with `permissionDenied`, and one that is a
   party to the identity with `vta/dids:partyToChange`, before it says anything about the
   identity.
2. Answer with `changed: false`, and write nothing, where `owner` is the owner on record already,
   whatever `expectedOwner` says. Otherwise refuse with `ownerMismatch` where `expectedOwner` is
   not the owner on record.
3. Refuse its own identity (`ownIdentity`), a deactivated one (`deactivated`) and one whose method
   has no published history (`unsupportedMethod`).
4. Refuse while a change to the identity's keys is open (`vta/dids:rotationInProgress`). A change
   whose keys are gone already, a `revocation`, a `removal` or a `lowering`, does not count: it
   waits only for a holder's word.
5. Check the change against the published history as [The published
   history](#the-published-history) says.
6. Hold the request for the approvals of [Approval](#approval). Once they are there, it makes the
   checks of items 1 to 5 again, on a history fetched for that purpose.
7. Write the audit row `did.owner.set`, with both owners, the version checked, the `reason` and who
   approved, **before** it changes the record. Where the row cannot be written, it **MUST NOT**
   change the record, and answers `unavailable`. A refusal is audited too.
8. Change the record in one step with the checks of items 2 and 4, so that no key change starts in
   between, and answer with both owners and the version it checked.

It **MUST NOT** change the owner as a consequence of any other task, or because of what it finds
in a published history.

A **producer** **MUST** send as `expectedOwner` the owner its administrator was shown, and not one
it read after they decided.

### The published history

The VTA **MUST** fetch the identity's history from where it is published, for this request, and
verify all of it: its identifier, its chain, its proofs and its witnesses where it has them. Its
own copy and a cached one do not count. A history that it cannot fetch or that does not verify is
`historyUnavailable`, never a reason to go on.

**Who can write the next entry** is what the latest entry says: the keys in `updateKeys`, or, where
the entry commits to the next keys, the keys whose hashes are in `nextKeyHashes`. A key or hash is
one of three: **the VTA's own**, where it holds the private half; **the recovery commitment**, where
its record of the identity says that a custodian holds it ([conventions
§5.4](../../../_shared/0.7/CONVENTIONS.md#54-witnesses-and-the-recovery-commitment)); or **another
party's**, where it is neither.

- **Hand-over** (`owner` is a `vta` or a `service`): at least one must be another party's.
  Otherwise it is refused with `found: onlyThisVtaCanWrite`. The recovery commitment is not another
  party's: a custodian that could restore the identity does not own it.
- **From one other party to another**: the same rule.
- **Taking back** (`owner` is `thisVta`): at least one must be the VTA's own
  (`thisVtaCannotWrite`), and none another party's (`anotherPartyCanWrite`). The VTA must also hold
  a copy of the history (`noLocalHistory`) that is the published one. Where its copy is an earlier
  part of the published history, it **MAY** bring it up to date with the entries it has just
  verified. Where the two disagree, it refuses (`localHistoryDiffers`).

The check says that another party **can** write the history. It cannot say that this party is the
one named in `owner`: a history lists keys, not who has them. That is for the two people who
approve, and an approval therefore names the party.

For a hand-over, the VTA need not hold the identity. After it was restored from an older backup, it
may know neither an identity it made later nor that it handed it over, while its slot is still on
the host. It **MUST** then accept one that a hosting server it is registered with lists for it, and
refuse any other with `vta/dids:notFound`. Every key it does not hold counts as another party's
there, its own lost ones included, so the check says next to nothing, and the host's listing and the
two people are what is left. Such a hand-over cannot be taken back with this task, since the VTA has
no copy of the history (`noLocalHistory`), and a VTA without an offline command cannot take it back at
all. What it does is protect the slot from removal and keep this VTA from changing the keys.

### Approval

The request needs the administrator's step-up bound to it, and the consent of a second super
administrator, as [conventions
§22.11](../../../_shared/0.7/CONVENTIONS.md#2211-approval-of-a-request-without-a-preview) says. In
single-administrator mode the step-up alone is enough. What either person is shown **MUST** include
the identity, the present and the new owner, the `reason`, and in words:

- for a hand-over: this VTA can then no longer change or revoke the identity's keys;
- for a hand-over where this VTA can still write the next entry too: that it can, and that the
  other party's key may be there because somebody stole the means to add it;
- for an identity the VTA has no record of: that it has none, that the history could not show who
  owns it, and that this cannot be taken back online;
- for taking it back: the other party must stop, because two parties must not both write the
  history.

### What stays offline

Two cases cannot be checked against the history, and stay with the VTA's offline command: a
hand-over that the history does not show, as where both parties hold the same update key, and
taking back an identity of whose history the VTA has no copy. A VTA without an offline command
cannot do them. A slot of such an identity stays protected on its host, and its server's operator
can remove it there.

## Authorization

The authority this task assumes is **`super-admin`** in the VTA's access-control list, held by
somebody who is not a party to the identity: not a holder of any of its keys, not the identity, and
not the party that `owner` or the record names as its owner
([conventions §7](../../../_shared/0.7/CONVENTIONS.md#7-authorization)). Verifying the producer's
VID or `proof` establishes *who is asking*, never *what they may do*
([SPEC §7.2 item 10](/SPEC.md#72-consumer-requirements)). The access-control entry and the
approvals follow, and are the authorization. The published history is a condition, not an
authority: nobody may change the record because the history would allow it.

## Request

The *administrator* (`issuer`) sends the *VTA* (`recipient`) a document whose `payload` validates
against the top-level schema in [`payload.schema.json`](payload.schema.json).

### A service takes over its own keys

The registry has published an entry with an update key of its own.

```json
{
  "id": "urn:uuid:0a51c7de-0000-4000-8000-000000000001",
  "type": "https://trusttasks.org/spec/vta/dids/owner/set/0.1",
  "issuer": "did:key:z6MkAdmin",
  "recipient": "did:webvh:QmVtaScid:vta.example",
  "issuedAt": "2027-02-01T09:00:00Z",
  "payload": {
    "did": "did:webvh:QmRegistryScid:registry.example",
    "owner": {
      "kind": "service",
      "did": "did:webvh:QmRegistryScid:registry.example"
    },
    "expectedOwner": { "kind": "thisVta" },
    "reason": "The registry rotates its own keys from now on; change 4711"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2027-02-01T09:00:00Z",
    "verificationMethod": "did:key:z6MkAdmin#z6MkAdmin",
    "proofPurpose": "authentication",
    "proofValue": "z3FXQ..."
  }
}
```

## Response

A `#response` whose payload is the sub-schema at `$anchor: "response"`. A request that waits for an
approval is answered with a [`trust-task-next-step`](../../../../../trust-task-next-step/0.1/spec.md),
and failures use `trust-task-error`.

### Recorded

```json
{
  "id": "urn:uuid:0a51c7de-0000-4000-8000-000000000002",
  "type": "https://trusttasks.org/spec/vta/dids/owner/set/0.1#response",
  "issuer": "did:webvh:QmVtaScid:vta.example",
  "recipient": "did:key:z6MkAdmin",
  "issuedAt": "2027-02-01T09:12:30Z",
  "threadId": "urn:uuid:0a51c7de-0000-4000-8000-000000000001",
  "payload": {
    "did": "did:webvh:QmRegistryScid:registry.example",
    "owner": {
      "kind": "service",
      "did": "did:webvh:QmRegistryScid:registry.example"
    },
    "previousOwner": { "kind": "thisVta" },
    "changed": true,
    "checkedVersionId": "11-QmEntryEleven"
  }
}
```

### The history does not show it

```json
{
  "id": "urn:uuid:0a51c7de-0000-4000-8000-000000000003",
  "type": "https://trusttasks.org/spec/trust-task-error/0.7",
  "issuer": "did:webvh:QmVtaScid:vta.example",
  "recipient": "did:key:z6MkAdmin",
  "issuedAt": "2027-02-01T09:00:02Z",
  "threadId": "urn:uuid:0a51c7de-0000-4000-8000-000000000001",
  "payload": {
    "code": "vta/dids/owner/set:historyDisagrees",
    "message": "Version 10 of the identity's published history can be continued by this VTA alone. The new owner's update key must be published first.",
    "retryable": false,
    "details": {
      "found": "onlyThisVtaCanWrite",
      "versionId": "10-QmEntryTen"
    }
  }
}
```

## Security & Privacy

### Data carried

An identity, the DID of the party that owns its keys, and a reason; back come the owners before and
after. No key material. A `reason` **MUST NOT** carry a secret: approvers and the audit trail see it.

**A false hand-over** is worth something to somebody who holds a stolen key of the identity: this VTA
would then refuse to revoke it. As long as only this VTA can write the history, the check refuses
that, whoever approves. Where another party's key is in the history already, that party can change
the keys with or without this record.

**A false taking back** could split the history in two, or let the other party's identity be taken
for this VTA's own and be removed. The check refuses it while the other party's key is listed.

**A stolen administrator's key** does nothing alone: the step-up needs a person with a passkey or an
approver's device, and a second person agrees as well. In single-administrator mode somebody who has
both the key and the device can do what the history allows, and no more.

### Correlation

The request links an identity to the party that runs it. A service's DID is public, and the history
shows a second key anyway. That the owner changed, when and why is known to the VTA and to those who
approve.

### Retention

The VTA keeps the audit row as long as its audit trail, and the record of the owner as long as it
knows the identity. It keeps the owner of an identity it no longer holds as well, since that protects
the slot on the host.

### Consent/purpose

The purpose is to record who changes an identity's keys. The record is not evidence, for anybody
else, that the named party holds them.
