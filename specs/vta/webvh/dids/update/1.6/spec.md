---
slug: vta/webvh/dids/update
version: "1.6"
title: WebVH DID Update
summary: A caller asks a Verifiable Trust Agent to publish a new entry in a did:webvh log whose update key it holds, proposing the document and asking for the did:scid alias, post-quantum keys the agent mints, or the hybrid DIDComm profile. The agent decides and signs.
status: draft
targetFrameworkVersion: "0.8.0"
category: did-management
keywords:
  - did-webvh
  - did-management
  - update
  - key-rotation
  - did-scid
  - post-quantum
  - x-wing
  - ml-kem
  - sealed-transfer
  - didcomm
  - delegated-execution
authors:
  - Glenn Gore (https://github.com/stormer78)
parties:
  - role: Caller
    requirement: REQUIRED
    member: issuer
  - role: Verifiable Trust Agent
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: REQUIRED
  rationale: The agent signs a log entry that is thereafter part of a public, append-only identity history, using a key the caller does not hold and cannot be given. It must be able to attribute the request to a party authorized over the subject, and a bearer token proves only who opened the channel.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: An update appends to the DID's log, and appended entries cannot be withdrawn. An update that cannot be placed in time therefore writes an unretractable entry at a moment nobody chose.
sideEffects:
  level: destructive
  rationale: "Supplying `document` rotates the DID's update key: the key that could authorize changes before this entry cannot afterwards. That is rotation of a sole controlling key, and so authority-shifting. The published log entry is also permanent — a subsequent entry can supersede it, but nothing can unpublish it."
consequences:
  - "Any change to the document rotates this DID's update key. The current update key stops being able to authorize further changes."
  - "Refreshes the pre-rotation commitments that will authorize the next rotation."
  - "Appends to a public, append-only log. The new state resolves immediately, or, where the log has witnesses, once enough of them have signed. The entry cannot be withdrawn, also not while it waits for them."
subjectPath: /did
retryClass: duplicating
exposure:
  discloses: none
  actsAsSubject: false
errorCodes:
  - code: vta/webvh/dids/update:notFound
    meaning: The agent holds no update key for this DID.
    retryable: false
  - code: vta/webvh/dids/update:versionConflict
    meaning: The DID's latest entry no longer matches `expectedVersionId` — someone else updated it since the caller read it. The caller SHOULD re-read and re-apply its edits.
    retryable: false
  - code: vta/webvh/dids/update:invalidDocument
    meaning: The document is not a valid DID document for this subject (for example, its `id` does not match `did`).
    retryable: false
  - code: vta/webvh/dids/update:scidAliasRequired
    meaning: "`scidAlsoKnownAs` is `false`, or `document` omits the alias, for an identity the agent presents in the did:scid form. That form exists only while the did:webvh document lists it (VTI-KEY-166)."
    retryable: false
  - code: vta/webvh/dids/update:noChange
    meaning: "The request would publish an entry identical in document and parameters to the latest one — for example `scidAlsoKnownAs: true` for a log that already lists the alias, `xwingKeyAgreement: true` for a document that already lists an X-Wing key the agent minted for it, or `mlKem1024KeyAgreement: true` for a document that already lists such a key the agent holds. Nothing is published, and the update key is not rotated."
    retryable: false
  - code: vta/webvh/dids/update:derivedXWingKey
    meaning: "The resulting document would list an X-Wing method whose key is derived from an X25519 key-agreement secret of the document — the derivation of versions 1.2 and 1.3. A quantum adversary recovers that secret from its public key and with it the X-Wing key, so this version publishes no entry that lists one. Ask again with `xwingKeyAgreement: false`, which removes it, or — from an agent that offers X-Wing keys — `true`, which replaces it with a minted one. Nothing is published."
    retryable: false
  - code: vta/webvh/dids/update:sealingKeyNotHeld
    meaning: "The resulting document would list an X-Wing method whose decapsulation key the agent does not hold as a key it minted for this DID — supplied in `document`, with `xwingKeyAgreement` absent. A caller never chooses the key a sender seals to. Nothing is published."
    retryable: false
  - code: vta/webvh/dids/update:xwingKeyNotOffered
    meaning: "`xwingKeyAgreement` is `true`, and this agent lists no X-Wing keys. Nothing is published. A party that wants the post-quantum sealed transfer version 3 needs no published key: it names one in each request, as `external/credentials/issue/0.5` does."
    retryable: false
  - code: vta/webvh/dids/update:mlKemKeyNotHeld
    meaning: "The resulting document would list an ML-KEM-1024 key-agreement method whose decapsulation key the agent does not hold — supplied in `document`, or already listed when `mlKem1024KeyAgreement` is `true`. A caller never chooses the key a sender encapsulates to. Nothing is published."
    retryable: false
  - code: vta/webvh/dids/update:pqHybridKeyUnavailable
    meaning: "`pqHybridDidcomm` is `true`, but the resulting document lists no ML-KEM key-agreement method whose decapsulation key the agent holds, or no `DIDCommMessaging` service whose `accept` list names `didcomm/v2`. Advertising the profile would send senders to a key nobody can open. Nothing is published."
    retryable: false
  - code: "vta/webvh:heldElsewhere"
    meaning: "The change would remove or replace a key a holder of record holds before the holder holds its successor (vta/dids CONVENTIONS.md §22.5); `details.holders` names the evidence and `details.safeSequence` the order to follow. Re-send with `acknowledgeHolderBreak` where §22.5 allows."
    retryable: false
  - code: "vta/webvh:wouldStrandTransport"
    meaning: "The DID is one the VTA's own transport depends on, and the change would strand it (vta/dids CONVENTIONS.md §22.4). No member overrides it."
    retryable: false
  - code: "vta/webvh:awaitingWitnesses"
    meaning: "An earlier entry of the DID's log is signed and waits for its witnesses, so no other entry can be added (vta/webvh CONVENTIONS.md §2). `details.witnessing` describes it, for a caller that may read the DID."
    retryable: true
  - code: "vta/webvh:witnessNotListed"
    meaning: "The request names a witness that is not on the VTA's list of witnesses (vta/webvh CONVENTIONS.md §2). `details.witnesses` names it. Nothing is signed."
    retryable: false
related:
  - task-consent/request
  - policy/evaluate
  - external/credentials/issue
  - vta/webvh/dids/get
  - webvh/witness/sign
---

## Abstract

> **Live for identities created before key roles.** This version is how a pre-role did:webvh identity — one key in both `authentication` and `assertionMethod`, also holding the log's update authority — is managed until it is replaced. A key-role identity is managed with [`vta/dids/update/1.0`](../../../../dids/update/1.0/spec.md) and the rest of the method-neutral `vta/dids/*` family, and a VTA **MUST** refuse this version for a key-role identity with the framework's `unsupportedVersion`, because it cannot change one key role without the others (`vta/dids/_shared/0.1/CONVENTIONS.md` §3.1).

The **WebVH DID Update** Trust Task is how a caller who does **not** hold a
`did:webvh` update key asks the agent that does to publish a change.

This is the whole point of it. The caller — a web page, a CLI, another agent —
proposes a document. It cannot sign a log entry, it is never given the key, and
nothing it sends carries authority. The agent validates the request, decides
whether its owner's policy permits it, signs, and publishes.

## The consequence that is not in the payload

Supplying `document` **rotates the DID's update key** and refreshes its
pre-rotation commitments.

That is not stated anywhere in this payload, and it cannot be: it is a property of
the handler's semantics, not of the document's shape. A caller who added one
service endpoint has also, unavoidably, replaced the key that controls the
identity.

Two things follow, and both are normative:

1. A consent surface asking a human to approve this task **MUST** render effects
   the executing agent computed — by dry-running the handler it is about to
   invoke — and **MUST NOT** derive them from this payload. A diff of the document
   shows a one-line endpoint addition and silently hides a key rotation, and every
   signature over the resulting approval still verifies.
2. The task is classified `destructive`. SPEC [§7.3](/SPEC.md#73-specification-requirements)
   item 13 names rotation of a sole controlling key as authority-shifting, and the
   rotation happens whether or not the caller asked for it. The side effect is the
   dangerous one precisely because nobody asked for it.

## When the log has witnesses

An entry of a log with witnesses comes into force only when enough of them have signed it.
A consumer **MUST** follow [`vta/webvh` CONVENTIONS](../../../_shared/0.1/CONVENTIONS.md):

- It signs the entry, keeps it, and asks the witnesses. If too few have signed by the time it
  answers, `outcome` is `awaitingWitnesses` and `witnessing` says which have. Nothing is published,
  and the keys the entry adds are not used, until enough have.
- It goes on asking by itself. The caller reads
  [`vta/webvh/dids/get`](../../get/1.1/spec.md) to see where the entry stands.
- Until then it refuses every other change to the DID with `vta/webvh:awaitingWitnesses`.
- It refuses, with `vta/webvh:witnessNotListed`, a `witnesses` naming one that is not on its list,
  and, before it signs anything, an entry that needs one that is not.

`witnesses` replaces the whole configuration; `{}` removes it. Where witnesses are in force
already, the old ones sign the entry that replaces or removes them.

This task has no member to say that a key was stolen. An entry that leaves a key out is an ordinary
change, and the VTA goes on using the key until the entry is in force. A stolen key is revoked with
[`vta/webvh/dids/rotate-keys`](../../rotate-keys/1.2/spec.md) and `compromised`.

## Listing the `did:scid` alias of an existing log

Every did:webvh log is also a `did:scid:vh:1:<scid>` identity: the same log
verifies it, and `?src=<source>` says where to fetch it (VTI-KEY-160, 161). The
two are distinct identities until the did:webvh document lists the did:scid DID
URL in `alsoKnownAs` (VTI-KEY-164). [`vta/webvh/dids/create/1.2`](../../create/1.2/spec.md)
lists it in the first entry by default; a log created before it, or created
without it, gets it from this task.

`scidAlsoKnownAs` asks for it by name, so a caller never builds the DID URL or
sends a whole document to change one entry. A consumer **MUST**:

1. Derive `<source>` from the did:webvh DID being updated: the part after
   `did:webvh:<scid>:`, with each `:` replaced by `/`, keeping its
   percent-encoding (a port stays `%3A<port>`). The DID URL is
   `did:scid:vh:1:<scid>?src=<source>`.
2. Start from `document` when it is supplied, and from the latest entry's
   document otherwise.
3. For `true`: add the DID URL after the `alsoKnownAs` entries already there,
   unless it is already listed. A did:scid entry naming this SCID with a
   different `src` — the log's location before a move — **MUST** be replaced
   by the current one, not kept beside it.
4. For `false`: remove every `alsoKnownAs` entry that is the did:scid DID of
   this SCID, with or without a `src`, and leave every other entry as it was.
   Refuse with `scidAliasRequired` when the agent presents this identity in the
   did:scid form (it was created with `didMethod` `scid`, or configured so
   since): removing the alias would end the identity it gives out. Apply the
   same refusal to a supplied `document` that drops the alias of such an
   identity, whether or not `scidAlsoKnownAs` is present.
5. Refuse with `noChange` when the resulting document and parameters equal the
   latest entry's, rather than publish an entry that changes nothing and
   rotates the update key.
6. Report `scidAlsoKnownAs` as the published document has it, and
   `scidDidUrl` always.

Listing or removing the alias changes the document, so it publishes an entry
and rotates the update key exactly as supplying `document` does, and the task
stays `destructive`. A consent surface **MUST** say so: "list the did:scid
alias" is a one-line change to `alsoKnownAs` and a rotation of the key that
controls the identity.

The alias links the forms from the version that lists it. A node **MUST NOT**
treat them as one subject for anything authorized against a version that did
not list it, and **MUST** stop treating them as one subject once a version
removes it (VTI-KEY-164).

## The keys the agent mints

This version lists two post-quantum keys, each by name, and the agent mints
every one of them: the caller never generates, derives or sends a key, and a
sender always seals or encrypts to a key the agent chose.

| Member | Method | Used for |
|---|---|---|
| `xwingKeyAgreement` | `XWingKeyAgreementKey2026` ([CONVENTIONS §7](../../../../../keys/_shared/0.4/CONVENTIONS.md#7-x-wing-key-agreement-verification-methods)) | sealed transfer version 2 |
| `mlKem1024KeyAgreement` | ML-KEM-1024 `Multikey` ([CONVENTIONS §8](../../../../../keys/_shared/0.4/CONVENTIONS.md#8-ml-kem-key-agreement-verification-methods)) | hybrid post-quantum DIDComm |

### The minted key

Each is **a key of its own**: never derived from another key of the document,
and never the same key as another method of any document. The agent **MUST**:

1. mint it from its own key material — never from a value the caller sent —
   recording how, so that it can recover the key and carry it into a later
   form of the identity unchanged;
2. **never** mint it so that a secret whose public key is a classical one (an
   X25519 or Ed25519 key, say) determines it (CONVENTIONS §7.4): a quantum
   adversary recovers such a secret from its public key, and would recover
   this key with it;
3. give its method an `id` the document does not use and that stays the
   method's `id` for as long as the key is listed;
4. keep the decapsulation key wherever it keeps the DID's other key-agreement
   secrets, so that every party it delivers them to — a mediator that fetches
   its operating secrets from the agent, a community that received its keys
   at provisioning — receives this one too, **before** it publishes the entry
   that lists it.

**Why minted, and not derived as 1.2 derived the X-Wing key.** Versions 1.2
and 1.3 derived the X-Wing key from the document's X25519 key-agreement
secret, so that whoever held that secret held the X-Wing one too and nothing
new was stored or delivered. But the X25519 public key is published beside it,
and a quantum computer recovers the secret from it — the very adversary a
post-quantum key exists to resist. A key so derived protects nothing a version
1 seal does not. This version withdraws that derivation: it refuses to publish
an entry that still lists such a key (`derivedXWingKey`); `xwingKeyAgreement: false` removes it, and at an agent
that offers X-Wing keys `true` replaces it with a minted one. The cost is the one a minted key always
has: its secret must reach whoever opens what is sealed to it (item 4).

### Who opens

A key that receives sealed transfers is useful only to the party that opens
them, and the agent may hold a DID for a party that opens its own — a
community, an application. A caller **MUST** ask for `xwingKeyAgreement: true`
only for a DID whose sealed transfers are opened
by the agent itself, or by a party the agent delivers the DID's key-agreement
secrets to and which will open them with this key. An agent **MAY** refuse it
with the framework's `forbidden` for a DID it knows to be opened by a party it
cannot deliver the key to, and **SHOULD** record in its audit trail which
opener the caller vouched for.

## Listing an X-Wing key-agreement key

A party receives the post-quantum sealed transfer version 2 by publishing an
`XWingKeyAgreementKey2026` method; a sender such as
[`external/credentials/issue/0.4`](../../../../../external/credentials/issue/0.4/spec.md)
seals to it when it finds one. `xwingKeyAgreement` asks for it by name.

**An agent may list no X-Wing keys.** Version 2's post-quantum half is
ML-KEM-768, which is not an NSA CNSA 2.0 parameter set, and a published key
tells every resolver that the subject receives sealed transfers. Version 3
needs no published key: the party that opens names a fresh ML-KEM-1024 key in
each request ([`external/credentials/issue/0.5`](../../../../../external/credentials/issue/0.5/spec.md)).
An agent **MAY** therefore decline to list X-Wing keys at all. One that does
refuses `xwingKeyAgreement: true` with `xwingKeyNotOffered` before anything
else in this section, and **MUST** still serve `false`, which removes the
X-Wing methods a document lists — a derived one included.

A consumer **MUST**:

1. Start from `document` when it is supplied, and from the latest entry's
   document otherwise.
2. For `true`: when the document lists an X-Wing method whose key the agent
   minted for this DID, keep the first such and remove every other X-Wing
   method, with its references. Otherwise mint a key (*The minted key*),
   remove every X-Wing method the document lists — a derived one included —
   with its references, and add a method of that type with the minted key,
   `controller` the DID, referenced under `keyAgreement` **after every X25519
   method and every ML-KEM-1024 `Multikey` method**. Define the term in
   `@context`, adding
   `{"XWingKeyAgreementKey2026": "https://w3id.org/vti#XWingKeyAgreementKey2026"}`
   unless a context entry already defines it.
3. For `false`: remove every `XWingKeyAgreementKey2026` method, every
   reference to one, and the term from any `@context` object (dropping an
   object left empty), and leave everything else as it was. Stop using a
   removed key for anything but opening bundles already sealed to it.
4. When `xwingKeyAgreement` is absent, refuse with `derivedXWingKey` when the
   resulting document lists an X-Wing method whose key the document's X25519
   key-agreement secret derives (the derivation of 1.2 and 1.3), and with
   `sealingKeyNotHeld` when it lists one whose key the agent did not mint for
   this DID.
5. Refuse with `noChange` when the resulting document and parameters equal the
   latest entry's.
6. Report `xwingKeyAgreement` as the published document has it, and
   `xwingVerificationMethod` when it lists one.

Rotating the X25519 key-agreement key no longer touches the X-Wing method: its
key is its own, and is rotated by listing a new one.

## Listing an ML-KEM-1024 key-agreement key

A party receives a hybrid post-quantum key agreement — such as a DIDComm
envelope whose key agreement combines X25519 with ML-KEM — by publishing an
ML-KEM key-agreement method in its DID document
([`keys/_shared/0.4` CONVENTIONS §8](../../../../../keys/_shared/0.4/CONVENTIONS.md#8-ml-kem-key-agreement-verification-methods)).
A did:webvh created without one gets it from this task, in a new entry of the
same log: the DID does not change, and neither does any key it already lists.

`mlKem1024KeyAgreement` asks for it by name, so a caller never generates or
sends the key.

It is a key the agent mints (*The minted key*).

### What the consumer does

A consumer **MUST**:

1. Start from `document` when it is supplied, and from the latest entry's
   document otherwise.
2. For `mlKem1024KeyAgreement: true`: when the document lists ML-KEM-1024
   key-agreement methods, refuse with `mlKemKeyNotHeld` unless the agent
   holds the decapsulation key of each, and leave them as they are. When it
   lists none, mint a key (*The minted key*) and add a method for it as
   CONVENTIONS §8.1 defines — `type` `Multikey`, `controller` the DID — referenced
   under `keyAgreement` only, **after every X25519 method and before every
   X-Wing method**.
3. For `mlKem1024KeyAgreement: false`: remove every ML-KEM-1024 method and
   every reference to one, and — in the same entry — every
   `didcomm/v2;env=pq-hybrid` entry of a `DIDCommMessaging` service's
   `accept` list when the document is left with no ML-KEM key-agreement
   method (`vta/dids/_shared/0.4` CONVENTIONS §14 item 8). Stop using the
   removed key for anything but opening messages already sealed to it.
4. When `mlKem1024KeyAgreement` is absent and a supplied `document` carries an
   ML-KEM-1024 method, refuse it with `mlKemKeyNotHeld` unless the agent holds
   its decapsulation key.
5. Refuse with `noChange` when the resulting document and parameters equal the
   latest entry's.
6. Report `mlKem1024KeyAgreement` as the published document has it, and
   `mlKem1024VerificationMethod` when it lists one.

**Why after every X25519 method.** A sender that does not implement ML-KEM
takes the first X25519 method under `keyAgreement`; listed after, the ML-KEM
method never stands in its way, and a sender that implements it finds it by
its multicodec prefix (CONVENTIONS §8.3).

Listing or removing the key changes the document, so it publishes an entry and
rotates the update key exactly as supplying `document` does, and the task stays
`destructive`. Listing it does not by itself change what a sender does: the
DIDComm profile below does that.

## Advertising the hybrid post-quantum DIDComm profile

A DIDComm v2 sender uses the hybrid post-quantum envelope only when the
recipient's document both lists an ML-KEM key-agreement method and names
`didcomm/v2;env=pq-hybrid` in the `accept` list of its `DIDCommMessaging`
service. Advertising the profile is a promise that **whoever receives the
DID's DIDComm messages can open that envelope**.

`pqHybridDidcomm` asks for it by name. A consumer **MUST**:

1. Apply it after `mlKem1024KeyAgreement`, to the same document.
2. For `true`: refuse with `pqHybridKeyUnavailable` unless the document lists
   an ML-KEM key-agreement method whose decapsulation key the agent holds and
   a `DIDCommMessaging` service whose `accept` list names `didcomm/v2`. Add
   `didcomm/v2;env=pq-hybrid` after `didcomm/v2` in the `accept` list of every
   such service that lacks it. A service whose endpoint is a list of objects
   carries `accept` on each object, and each is treated as one service.
3. For `false`: remove `didcomm/v2;env=pq-hybrid` from every `accept` list,
   and leave every other entry as it was. Plain `didcomm/v2` always stays, so
   a classical sender still can.
4. Refuse with `noChange` when the resulting document and parameters equal the
   latest entry's.
5. Report `pqHybridDidcomm` as the published document has it.

**Who receives.** The agent holds the key, but the party that receives the
DID's DIDComm messages may be someone else — an application, an agent, a
community — which does not. A caller **MUST** ask for `pqHybridDidcomm: true`
only for a DID whose messages are received by the agent itself, or by a party
the agent delivers the DID's key-agreement secrets to and which opens the
hybrid envelope with them, such as a mediator whose DID the agent manages. An
agent **MAY** refuse it with the framework's `forbidden` for a DID it knows to
be received by a party that does not hold the key, and **SHOULD** record in its
audit trail which receiver the caller vouched for.

**Relays on the way.** A mediator that reads a forwarded envelope's header
before storing it for a local recipient must recognise the hybrid key-agreement
algorithms, or it refuses the forward. A caller **SHOULD** advertise the
profile only once the mediators named in the DID's `DIDCommMessaging` service
recognise them.

Adding or removing the profile changes the document, so it publishes an entry
and rotates the update key exactly as supplying `document` does, and the task
stays `destructive`. It also changes what senders do from that version on: a
consent surface **MUST** say both.

## Status of this Document

This is a **draft** *Trust Task specification* per [SPEC.md §5.3](/SPEC.md#53-maturity-levels); the schema **MAY** change without notice.

## Conformance

[[RFC2119]](https://www.rfc-editor.org/rfc/rfc2119) and [[RFC8174]](https://www.rfc-editor.org/rfc/rfc8174) key-word conventions apply.

A conforming **producer** (the caller) **MUST**:

1. Emit a *Trust Task document* whose `type` is `https://trusttasks.org/spec/vta/webvh/dids/update/1.6`, with the agent as `recipient`, carrying a verifiable `proof`.
2. Populate `payload.did` with the subject.
3. Populate `payload.expectedVersionId` with the versionId it based the edit on, **whenever a human or a concurrent writer could have changed the DID in between** — which is to say, whenever the edit was authored against something the caller read. See below.

A conforming **consumer** (the agent) **MUST**:

1. Verify the `proof` and that the issuer is authorized over `did`.
2. Reject a payload carrying members this schema does not define. The schema is closed, and it is closed for a reason (see *Closed payloads*).
3. Refuse the update when `expectedVersionId` is present and no longer matches the DID's latest entry → `versionConflict`.
4. Derive the task's side-effect class from the handler it is about to invoke — **not** from this specification's declaration, which is advisory. See SPEC §7.3 item 13.


### Keys held outside the VTA

A VTA serving this version **MUST** refuse, with `vta/webvh:heldElsewhere`, an update that leaves out of the document a key of a DID with a holder of record ([`vta/dids` conventions §22.2](../../../../dids/_shared/0.6/CONVENTIONS.md#222-the-holder-of-record)), or replaces one's material under the same identifier, unless the request carries `acknowledgeHolderBreak: true`, which it audits; and **MUST** refuse with `vta/webvh:wouldStrandTransport`, whatever the request carries, such an update to a DID the VTA's own transport depends on (§22.4). The refusal names the keys left out and the safe sequence: add the replacement first, deliver it to the holder, and drop the old key in a later update once the holder holds its successor and the cache horizon has passed (§22.3). An update **MUST NOT** leave a DIDComm `accept` profile its remaining keys cannot serve (§22.6): dropping the last ML-KEM-1024 key drops `didcomm/v2;env=pq-hybrid` in the same update.

## `expectedVersionId`, and why it is not a formality

Without it, a `get → edit → save` cycle silently overwrites a concurrent edit
with a chain that is structurally valid, verifies perfectly, and is based on a
stale read. The lost update leaves no trace, because there is nothing wrong with
the log it produces.

Where the update is gated on human approval the window is minutes wide, so this
is a routine race rather than an exotic one.

It is OPTIONAL in the schema because a scripted caller with no concurrent writers
has nothing to protect against. It is not optional for anything a person looked
at.

## Closed payloads

`additionalProperties` is `false`, and a consumer **MUST** enforce it.

An unrecognised member is not harmless. A member the consumer silently ignores is
a member the caller believes it sent — and if that member was a safety
precondition, the caller's own source reads as though the danger were handled
while nothing is handling it. A silently-ignored precondition is worse than an
absent one, because an absent one is visible.

The framework's `ext` slot ([SPEC §4.5.1](/SPEC.md#451-the-ext-extension-member))
remains the sanctioned place for anything not defined here.

## Payload

`payload.did` (REQUIRED) — the subject.
`payload.document` (OPTIONAL) — the new DID document. **Rotates the update key.**
`payload.preRotationCount` (OPTIONAL) — commitments to publish; `0` disables.
`payload.witnesses` (OPTIONAL) — new witness configuration; `{}` removes it.
`payload.watchers` (OPTIONAL) — new watcher URLs; `[]` removes them.
`payload.ttl` (OPTIONAL) — new TTL, seconds.
`payload.label` (OPTIONAL) — operator-facing audit label.
`payload.expectedVersionId` (OPTIONAL) — optimistic-concurrency precondition.
`payload.scidAlsoKnownAs` (OPTIONAL) — list (`true`) or remove (`false`) the log's did:scid DID URL in `alsoKnownAs`. **Rotates the update key**, like `document`.
`payload.xwingKeyAgreement` (OPTIONAL) — list (`true`) an X-Wing key-agreement key the agent mints and holds, replacing any other, or remove (`false`) every one. **Rotates the update key**, like `document`.
`payload.mlKem1024KeyAgreement` (OPTIONAL) — list (`true`) an ML-KEM-1024 key-agreement key the agent mints and holds, or remove (`false`) every one. **Rotates the update key**, like `document`.
`payload.pqHybridDidcomm` (OPTIONAL) — add (`true`) or remove (`false`) `didcomm/v2;env=pq-hybrid` in every `DIDCommMessaging` service's `accept` list. **Rotates the update key**, like `document`.
`payload.ext` — extension slot per [SPEC.md §4.5.1](/SPEC.md#451-the-ext-extension-member).

## Changes from 1.5

- A log may have witnesses, and an entry may wait for them
  ([`vta/webvh` CONVENTIONS](../../../_shared/0.1/CONVENTIONS.md)). The response gains `outcome`,
  always present, and `witnessing`. `newVersionId` names the entry the request made, which may not be
  in force yet.
- `witnesses` has a defined shape. 1.5 left it open.
- `vta/webvh:awaitingWitnesses` and `vta/webvh:witnessNotListed` are declared.
- `retryClass` is declared.

1.6 does not `extend` 1.5: a caller of 1.5 reads a success as a change that was made.

## Changes from 1.4 to 1.5

- An update that drops or replaces a key of a DID held outside the VTA is refused unless acknowledged, and one on the VTA's own transport DID refused outright ([`vta/dids` conventions §22](../../../../dids/_shared/0.6/CONVENTIONS.md#22-keys-held-outside-the-vta), VTI-KEY-231, VTI-KEY-233); an update keeps its `accept` lists servable (VTI-KEY-232). `acknowledgeHolderBreak` is added; `vta/webvh:heldElsewhere` and `vta/webvh:wouldStrandTransport` are declared.

## Changes from 1.3 to 1.4

- **The X-Wing key is minted, no longer derived** from the document's X25519
  key-agreement secret (*The keys the agent mints*). The derivation of 1.2 and
  1.3 left the key computable by anyone who recovers that secret from its
  published public key, as a quantum adversary can.
- `xwingVerificationMethod` in the response.
- The `derivedXWingKey`, `sealingKeyNotHeld` and `xwingKeyNotOffered` error
  codes; an agent may list no X-Wing keys. `xwingKeyUnavailable` is gone: a
  minted key needs no X25519 key to come from.
- The order under `keyAgreement`: X25519, then the DIDComm ML-KEM key, then
  the X-Wing key.

`xwingKeyAgreement: true` means something different here than at 1.3, so 1.4
does not `extend` 1.3: a consumer that implements only 1.3 must not take a 1.4
request as one, and derive the key this version withdraws.

## Examples

### Opt an existing DID in to hybrid post-quantum DIDComm

```json
{
  "id": "urn:uuid:9b4d2e61-3a7c-4f05-8e12-6c0a5f3d9b27",
  "type": "https://trusttasks.org/spec/vta/webvh/dids/update/1.6",
  "issuer": "did:key:z6MkCallerExample",
  "recipient": "did:key:z6MkAgentExample",
  "issuedAt": "2026-12-15T16:20:00Z",
  "payload": {
    "did": "did:webvh:QmSCIDExample:example.com:mediator",
    "mlKem1024KeyAgreement": true,
    "pqHybridDidcomm": true,
    "expectedVersionId": "7-QmPriorEntryHashExample",
    "label": "hybrid post-quantum DIDComm"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-12-15T16:20:00Z",
    "verificationMethod": "did:key:z6MkCallerExample#z6MkCallerExample",
    "proofPurpose": "authentication",
    "proofValue": "z7PqHyExampleProofValueForMlKemRequest"
  }
}
```

The response reports the entry and the new method:

```json
{
  "did": "did:webvh:QmSCIDExample:example.com:mediator",
  "outcome": "applied",
  "newVersionId": "8-QmNewEntryHashExample",
  "updateKeysCount": 1,
  "preRotationKeyCount": 2,
  "scidAlsoKnownAs": true,
  "scidDidUrl": "did:scid:vh:1:QmSCIDExample?src=example.com/mediator",
  "xwingKeyAgreement": false,
  "mlKem1024KeyAgreement": true,
  "mlKem1024VerificationMethod": "did:webvh:QmSCIDExample:example.com:mediator#mlkem1024-0",
  "pqHybridDidcomm": true
}
```

### List the did:scid alias of an existing DID

```json
{
  "id": "urn:uuid:6a0f3c52-1d84-4b7e-9e21-5b8c7a4d2e19",
  "type": "https://trusttasks.org/spec/vta/webvh/dids/update/1.6",
  "issuer": "did:key:z6MkCallerExample",
  "recipient": "did:key:z6MkAgentExample",
  "issuedAt": "2026-10-30T10:12:00Z",
  "payload": {
    "did": "did:webvh:QmSCIDExample:example.com:acme",
    "scidAlsoKnownAs": true,
    "expectedVersionId": "3-QmPriorEntryHashExample",
    "label": "list the did:scid alias"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-10-30T10:12:00Z",
    "verificationMethod": "did:key:z6MkCallerExample#z6MkCallerExample",
    "proofPurpose": "authentication",
    "proofValue": "z3Hn8QExampleProofValueForScidAliasRequest"
  }
}
```

The response reports the entry and both forms:

```json
{
  "did": "did:webvh:QmSCIDExample:example.com:acme",
  "outcome": "applied",
  "newVersionId": "4-QmNewEntryHashExample",
  "updateKeysCount": 1,
  "preRotationKeyCount": 2,
  "scidAlsoKnownAs": true,
  "scidDidUrl": "did:scid:vh:1:QmSCIDExample?src=example.com/acme",
  "xwingKeyAgreement": false,
  "mlKem1024KeyAgreement": false,
  "pqHybridDidcomm": false
}
```

### Add a service endpoint to a DID the agent holds the key for

## Request

```json
{
  "id": "urn:uuid:2f7c1a90-4b6e-4d21-9a55-1c3e8b7d0f42",
  "type": "https://trusttasks.org/spec/vta/webvh/dids/update/1.6",
  "issuer": "did:key:z6MkCallerExample",
  "recipient": "did:key:z6MkAgentExample",
  "issuedAt": "2026-07-14T10:12:00Z",
  "payload": {
    "did": "did:webvh:QmSCIDExample:example.com:acme",
    "document": {
      "@context": ["https://www.w3.org/ns/did/v1"],
      "id": "did:webvh:QmSCIDExample:example.com:acme",
      "service": [
        {
          "id": "#files",
          "type": "FileStore",
          "serviceEndpoint": "https://files.example.com/acme"
        }
      ]
    },
    "expectedVersionId": "3-QmPriorEntryHashExample",
    "label": "add file store"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-07-14T10:12:00Z",
    "verificationMethod": "did:key:z6MkCallerExample#z6MkCallerExample",
    "proofPurpose": "authentication",
    "proofValue": "z4Xq7WExampleProofValueForWebvhUpdateRequest"
  }
}
```

## Response

```json
{
  "id": "urn:uuid:8d1b6e34-7f92-4c05-b3a1-6e0d29c4f8b7",
  "type": "https://trusttasks.org/spec/vta/webvh/dids/update/1.6#response",
  "issuer": "did:key:z6MkAgentExample",
  "recipient": "did:key:z6MkCallerExample",
  "issuedAt": "2026-07-14T10:12:04Z",
  "payload": {
    "did": "did:webvh:QmSCIDExample:example.com:acme",
    "outcome": "applied",
    "newVersionId": "4-QmNewEntryHashExample",
    "updateKeysCount": 1,
    "preRotationKeyCount": 2,
    "scidAlsoKnownAs": false,
    "scidDidUrl": "did:scid:vh:1:QmSCIDExample?src=example.com/acme",
    "xwingKeyAgreement": false,
    "mlKem1024KeyAgreement": false,
      "pqHybridDidcomm": false
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-07-14T10:12:04Z",
    "verificationMethod": "did:key:z6MkAgentExample#z6MkAgentExample",
    "proofPurpose": "authentication",
    "proofValue": "z9LmTpExampleProofValueForWebvhUpdateResponse"
  }
}
```

The answer when a witness has not signed yet (`payload` only):

```json
{
  "did": "did:webvh:QmSCIDExample:example.com:acme",
  "outcome": "awaitingWitnesses",
  "witnessing": {
    "versionId": "5-QmNewEntryHashExample",
    "since": "2026-12-31T10:12:03Z",
    "changes": [
      "services",
      "updateKeys"
    ],
    "requestedBy": "did:key:z6MkCallerExample",
    "threshold": 2,
    "witnesses": [
      {
        "witness": "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK",
        "name": "north",
        "state": "signed",
        "lastAskedAt": "2026-12-31T10:12:03Z"
      },
      {
        "witness": "did:key:z6MkiTBz1ymuepAQ4HEHYSF1H8quG5GLVVQR3djdX3mDooWp",
        "name": "south",
        "state": "asked",
        "lastAskedAt": "2026-12-31T10:12:03Z"
      },
      {
        "witness": "did:key:z6MkpTHR8VNsBxYAAWHut2Geadd9jSwuBV8xRoAnwWsdvktH",
        "name": "west",
        "state": "refused",
        "lastAskedAt": "2026-12-31T10:12:03Z",
        "refusal": "permissionDenied"
      }
    ],
    "nextAttemptAt": "2026-12-31T10:13:03Z"
  },
  "newVersionId": "5-QmNewEntryHashExample",
  "updateKeysCount": 1,
  "preRotationKeyCount": 2,
  "scidAlsoKnownAs": false,
  "scidDidUrl": "did:scid:vh:1:QmSCIDExample?src=example.com/acme",
  "xwingKeyAgreement": false,
  "mlKem1024KeyAgreement": false,
  "pqHybridDidcomm": false
}
```

## Security & Privacy

### Data carried

The request carries the subject DID, an optional proposed document, method
parameters, an audit label, the concurrency precondition, the alias flag and the
key and DIDComm-profile flags. It carries no key material — the
post-quantum keys are minted by the agent: the agent
holds the update key and every key-agreement secret, and is never given
another. The response carries the new version id, key counts, the published
entry and both forms of the identity. The document and the log are public by
construction. A producer **MUST NOT** put secrets in `label`, which is recorded
for audit.

Every published entry moves the update key to its committed successor. Listing
or removing the alias is no exception, which is why the agent refuses an entry
that would change nothing (`noChange`) rather than rotate the key for it.

A caller that reads `awaitingWitnesses` as done would, for example, stop using an old endpoint others
still see. That is why `outcome` is required, and why a request at an older version is refused where an
entry would have to wait.

### Correlation

Listing the `did:scid` alias tells every resolver of the `did:webvh` form that
the subject also answers to the `did:scid` DID, and the reverse, from the
version that lists it. A subject that wants the two kept apart does not list it,
or removes it; removal ends the link for later versions but cannot withdraw the
versions that stated it, which stay in the public log.

Every key this version lists is a new secret the agent mints, held and
delivered as the DID's X25519 key-agreement secret is: a party given one is
given the others. None is computable from another key of the document, so
none falls with a classical key; each is rotated by listing a new one. Minted
keys are independent, so two documents' keys say nothing about each other.

Listing an X-Wing key tells every resolver that the subject can receive
post-quantum sealed transfers of version 2 — which is why an agent may list
none, and why version 3 takes its key from each request instead; listing the DIDComm
ML-KEM key, and advertising the hybrid profile, that it can receive hybrid
post-quantum messages. Nothing else.

### Retention

The published entry is permanent: it can be superseded, never retracted. The
agent's audit record keeps who asked for the update, against which version, and
with what label.

### Consent/purpose

The request is made for one purpose, changing the named identity's published
state. A consent surface showing it to a person **MUST** say that publishing
rotates the identity's update key, including when the only change asked for is
the alias, and **SHOULD** say which form the identity will be linked to and from
which version.
