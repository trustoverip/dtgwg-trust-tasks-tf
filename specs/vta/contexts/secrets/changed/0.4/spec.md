---
slug: vta/contexts/secrets/changed
version: "0.4"
extends: "0.3"
title: "VTA Context Secrets — Changed"
summary: "The key owner of a DID's keys tells their holder of record that a planned change has reached deliver, switch or retire, that keys were revoked for compromise, or that keys it holds were removed without waiting for it — key ids and challenges, never key material, no response."
status: draft
targetFrameworkVersion: "0.8.0"
category: key-management
keywords:
  - vta
  - contexts
  - secrets
  - rotation
  - revocation
  - compromise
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
    and a holder that acted on an unproven `switch`, `retire` or `revoke` could be talked into
    signing with a key nobody has published yet, or into destroying one it still needs.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: >-
    Notices of one change arrive in order deliver, switch, retire; issuedAt is what lets a holder
    refuse a replayed earlier phase after a later one.
sideEffects:
  level: none
  rationale: >-
    A notice. The holder acts on what vta/contexts/secrets/2.0 then
    returns — the keys and their states — and answers with vta/contexts/secrets/adopted. A
    verified `revoke` notice also makes the holder destroy the keys it names, which is the holder
    giving up what it may no longer hold; nothing changes at the agent because a notice arrived.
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
    rule: "`holdUntil` is present when `phase` is `retire`, may be present when it is `removed`, and is absent otherwise."
    source: "Conformance"
  - member: "/properties/revoke"
    rule: "`revoke` is present exactly when `phase` is `revoke`."
    source: "Revocation for compromise"
  - member: "/properties/remove"
    rule: "`remove` is present only when `phase` is `removed`, and a notice in that phase has `remove`, `replaced` or both."
    source: "Removal without the holder's switch"
  - member: "/properties/replaced"
    rule: "`replaced` is present only when `phase` is `removed`, and holds at most one entry per `keyId`."
    source: "Removal without the holder's switch"
  - member: "/properties/add"
    rule: "In the `removed` phase, no key id is in both `add` and `replaced`."
    source: "Removal without the holder's switch"
  - member: "/properties/bundleVersion"
    rule: "`bundleVersion` is present exactly when `phase` is `removed`."
    source: "Removal without the holder's switch"
  - member: "/properties/challenges"
    rule: "In the `deliver` phase, `challenges` holds exactly one challenge per key in `add`, a `SignChallenge` for a signing key and a `SealedChallenge` for a key-agreement key; or, where the notice has `carried` and nothing in `add`, exactly one `SignChallenge` for the carried signing key."
    source: "Proof of possession"
  - member: "/properties/predecessors"
    rule: "`predecessors` is present in every `deliver`, `switch` and `retire` notice of a change that replaces keys of this holder, and in no other notice. It has one entry per replaced key; no `keyId` and no `successor` is in two entries; each `successor` is in `add`; and in `retire` its `keyId`s are the keys in `retire`."
    source: "The keys a change replaces"
  - member: "/properties/carried"
    rule: "`carried` is present in every notice of a raise, and in no other notice."
    source: "Conformance"
errorCodes: []
related:
  - vta/contexts/secrets
  - vta/contexts/secrets/adopted
  - rooms/keys/changed
---

## Abstract

An agent mints and custodies the keys of DIDs it does not operate itself: a mediator, a
community node, a witness or a registry each holds working copies of its DID's `operational`
and `messaging` keys, fetched with `vta/contexts/secrets`. That holder, not the agent, signs
and decrypts with them. When the agent changes those keys, the holder has to act — load the
new keys, switch to them, keep the old ones long enough, or, after a compromise, drop them at
once — and this notice is what tells it.

**VTA Context Secrets — Changed** is that message. The agent that owns the DID's keys (its
*key owner*, VTI-KEY-226 in the VTI specification) sends it to the DID's *holder of record*
(VTI-KEY-227). A planned change has three phases:

1. **`deliver`** — new keys are minted and staged, and **not yet published**. The notice names them,
   and the keys they replace. The holder fetches the new ones with
   [`vta/contexts/secrets/2.0`](../../2.0/spec.md), loads them beside the old ones, and proves
   possession with [`vta/contexts/secrets/adopted`](../../adopted/0.4/spec.md). Only then does the
   agent publish them, beside the old ones (VTI-KEY-228). A holder that could not work with what the
   change leaves it answers `declined` instead, while the change can still be ended without harm.
2. **`switch`** — the cache horizon of the entry that published them has passed: the holder signs,
   authcrypts and seals with the new keys, and keeps decrypting with both.
3. **`retire`** — the old keys are removed from the document. The holder keeps them to decrypt only
   until `holdUntil`, then destroys them (VTI-KEY-229).

A revocation for compromise is not a change of that kind and has one notice of its own:

- **`revoke`** — the keys in `revoke` were revoked for compromise, and the revocation is already
  published with no overlap (VTI-KEY-123). The holder destroys them **at once**, keeps no
  decryption hold, fetches immediately, and loads any replacement the agent published in the
  same change.

A planned change can also remove a key the holder still uses, where an administrator
acknowledged that the holder will lose it (VTI-KEY-233). It has one notice of its own:

- **`removed`** — the keys in `remove` are no longer in the document, or the key ids in
  `replaced` now name another key, and the change is already published. The holder fetches and
  uses what the bundle carries. The keys were not compromised.

The order of a planned change is deliver → acknowledge → publish beside the old → switch →
remove after the cache horizon. A sender that resolves the new document can then only reach a
holder that already holds the new key, and a sender holding the old document is still served.
A revocation gives that up on purpose: a compromised key is one an adversary may hold, and
keeping it to decrypt only keeps open what the adversary can also read.

It is one-way, like [`rooms/keys/changed`](../../../../../rooms/keys/changed/0.1/spec.md): the
answer is a separate task, `vta/contexts/secrets/adopted`, because the answer is consequential —
it is what lets the change move on — and has to be signed by the holder.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.8.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

The form of the proof of possession for a key-agreement key — a value sealed to the key, which
the holder opens (*Proof of possession*) — is the **current proposal**. The alternative under
discussion is to accept an authcrypt message from the new key, which proves an X25519 key but
not an ML-KEM one. It may change while this specification is a draft.

## Changes from 0.3

Until `loaded` is answered, an administrator can end a change. Once the new keys are published, nobody can
([conventions §22.8](../../../../dids/_shared/0.7/CONVENTIONS.md#228-seeing-advancing-and-ending-a-change)).
A holder that noticed only at `switch` that it cannot sign without the old key was stuck: to go on it
had to lose its signature. In 0.3 it could not know earlier, because no notice before `retire` names the
keys that are replaced, and it had no way to say so.

- **`predecessors`**: the keys a planned change replaces, each with the key that takes its place, from
  `deliver` on (*The keys a change replaces*).
- **A holder checks before it answers `deliver`** whether it can work with what the change leaves it.
  If not, it answers `declined` in
  [`vta/contexts/secrets/adopted/0.4`](../../adopted/0.4/spec.md) (consumer item 3). 0.3 had such a
  rule only for a raise, and only silence as the answer.
- **In `switch`, each new key takes the place of the one `predecessors` says**, also where its type is
  another (consumer item 4).

Nothing else changes: every member and constraint of 0.3 is kept, so this version declares
`extends: "0.3"`. The info string of a sealed challenge stays `vta/contexts/secrets/changed/0.2`. What a
holder or an agent of an earlier version does is under
[Holders that do not implement 0.4](#holders-that-do-not-implement-04) and
[Agents that do not implement 0.4](#agents-that-do-not-implement-04).

## Changes from 0.2 to 0.3

0.2 had no notice for a planned change that removes a key its holder still uses. `retire` follows
the holder's own `switched`, which such a change did not wait for, and `revoke` says that the key
was compromised.

- **A `removed` phase**, appended to `phase`, sent once such a removal is published
  (*Removal without the holder's switch*).
- **`remove`**: the key ids that left the document. **`replaced`**: the key ids that stayed and
  now name another key, each with the public key it named before.
  [`vta/webvh/dids/rotate-keys`](../../../../webvh/dids/rotate-keys/1.1/spec.md) keeps the key id
  while it changes the key, so there the key id alone does not say which key to drop.
- **`bundleVersion`**: the version the bundle was raised to for the removal.
- `holdUntil` may also be in a `removed` notice, for a key the agent recorded a hold for.
- The holder answers with `removed` in
  [`vta/contexts/secrets/adopted/0.3`](../../adopted/0.3/spec.md).
- **A notice of a key that is gone already ends after 90 days without an answer**
  (*A notice that nobody answers*). 0.2 stated no end.
- `did` admits up to 8,192 characters and a key id up to 16,384 (both were 2,048), the bounds the
  registry sets for DIDs and DID URLs.
- `targetFrameworkVersion` is 0.8.0 (was 0.7.0).

Nothing else changes: every member and constraint of 0.2 is kept, and so is what its four phases ask
of a holder, so 0.3 declares `extends: "0.2"`. The info string of a sealed challenge stays
`vta/contexts/secrets/changed/0.2`, so a challenge is opened the same way under both versions.

## Changes from 0.1 to 0.2

0.1 sent a revocation for compromise as a `retire` notice marked `urgent`, so the holder kept
the revoked keys to decrypt until `holdUntil`. A revoked key is one an adversary may hold, and
a key kept to decrypt keeps readable to the holder exactly what the adversary can read; the
rule 0.2 follows is that a revoked or retired key is refused for every use,
decryption included, from the moment the holder learns of it.

- **A `revoke` phase**, appended to `phase`, with a new `revoke` member naming the revoked
  keys. The holder destroys them at once, with no decryption hold, and fetches immediately
  (Conformance, consumer item 6).
- **`holdUntil` is for a planned retirement only.** It is present in `retire` and in no other
  phase, and `retire` never names a key revoked for compromise.
- **`urgent` is removed.** It meant "this `retire` is a compromise", which is now the `revoke`
  phase.
- **The fetch is [`vta/contexts/secrets/2.0`](../../2.0/spec.md)**, whose answer is
  sealed, and the holder applies its rule that a newer bundle's keys shown to be withdrawn
  are destroyed (2.0 producer item 7) after every fetch this notice prompts.
- **A `revoke` the holder cannot attribute is only advisory** (consumer item 7): it prompts a
  fetch, and destroys nothing by itself.
- **Possession challenges** are sealed under the info string
  `vta/contexts/secrets/changed/0.2`.
- The holder answers a `revoke` with `revoked` in
  `vta/contexts/secrets/adopted/0.2`.

0.2 does not declare `extends`, because `retire` changes meaning (it no longer
covers a compromise) and `urgent` is removed. A 0.1 holder cannot be led to keep a revoked key
by a 0.2 notice: `phase: "revoke"` fails 0.1's enum, so such a holder refuses the notice
rather than misread it. `0.1` remains published; see [Holders that implement only 0.1](#holders-that-implement-only-01).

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
3. Send `switch` only after the cache horizon of the entry that published the keys has passed —
   or, for a raise, which replaces no key, once that entry is published
   ([DID key-role conventions §22.10](../../../../dids/_shared/0.7/CONVENTIONS.md#2210-raising-an-identity-a-service-holds)) — and
   `retire` only after the holder has acknowledged `switch` and the cache horizon of the last entry
   listing the old keys as preferred has passed (VTI-KEY-229). A `retire` notice's `holdUntil`
   **MUST** be the hold the agent recorded for the removed keys when it published the change
   that removed them: that change's cache horizon plus the longest time a message can then
   wait at the DID's mediators, its *delivery wait* ([DID key-role conventions §8](../../../../dids/_shared/0.7/CONVENTIONS.md#8-key-states)).
   Until that instant, the agent releases those keys through
   [`vta/contexts/secrets/2.0`](../../2.0/spec.md) to the holder alone, as `retiring`, for
   decryption only, and to no one else. It never does so for a revoked key.
   Name in every notice of a raise, and of no other change, the keys that stay in use, in
   `carried`. A raise that adds no key the holder needs sends `deliver` all the same, with one
   challenge for the carried signing key.
4. Carry no private key material — not in any member and not in `ext`.
5. For a revocation for compromise, which has no overlap, send a `revoke` notice immediately
   after publishing the revocation, with a `changeId` of its own, the revoked keys in `revoke`
   and any replacement published in the same change in `add`. It **MUST NOT** put a revoked
   key in `retire`, **MUST NOT** give a `revoke` notice a `holdUntil` or `challenges`, and
   **MUST** abort any open planned change that adds or switches to a revoked key. Before
   sending, it **MUST** have raised the `bundleVersion` of the DID's bundle, so that the fetch
   the notice prompts returns a bundle without the revoked keys.
6. Treat delivery as the delivery layer's, and keep the change waiting rather than proceeding
   when no `adopted` arrives: a lost notice costs time, never the holder's keys. It **MAY** send the
   same phase again with the same `changeId`. A revocation does not wait: the keys are revoked
   whether or not the holder answers, and the agent's own refusals of them
   (`vta/contexts/secrets/2.0` Conformance item 8) do not depend on the notice.
7. In a planned change that replaces keys, name them in `predecessors`, as *The keys a change
   replaces* says.
8. Take a `declined` as [`vta/contexts/secrets/adopted/0.4`](../../adopted/0.4/spec.md) says: the change
   waits where it is, and the administrator is told.
9. For a planned change that removes or replaces a key a holder holds and was published without
   that holder's `switched`, send that holder a `removed` notice as *Removal without the holder's
   switch* says.

A conforming **consumer** (the holder) **MUST**:

1. Act on a notice only when it comes from the agent it fetches `contextId`'s secrets from, about
   the DID it operates, and drop any other, subject to item 7 for `revoke`.
2. Fetch with [`vta/contexts/secrets/2.0`](../../2.0/spec.md) and act on the key states
   that returns, never on the notice's lists alone, except that it destroys the keys of a
   verified `revoke` before fetching (item 6). After every such fetch it applies 2.0's producer
   item 7: on loading a bundle with a higher `bundleVersion`, it destroys every key of `did`
   it holds that the bundle does not carry, unless the bundle is **incomplete**, as 2.0 defines it
   under *An incomplete bundle*. That holds for every fetch, whatever caused it. An incomplete bundle
   withdraws no key and does not count as loaded, but it never keeps a revoked key.
   **One exception**: a signing key that a verified notice names in `predecessors` is not destroyed
   because a bundle lacks it, whatever caused the fetch. The holder first decides whether it can follow
   (item 4). It destroys the key once it has answered `switched`, or a verified notice names the key in
   `retire` or `revoke`, or the DID's document, resolved afresh, no longer lists it.
   The holder **MUST NOT** fetch with a 1.x version of `vta/contexts/secrets`, whose answers carry keys in the clear.
3. In `deliver`: load the `staged` keys beside the keys it holds, decrypt with any of them, and
   keep signing with the old ones. **Before it answers, check that it can work once the change is
   done**: with every key in `add`, for what its DID's document will list it for, and without the keys in
   `predecessors`. That includes what its document promises others, such as a cryptographic posture.
   1. If it can, answer `loaded`, with a proof for every challenge.
   2. If it cannot, answer `declined` with the reason, go on with the keys it has, and report it to its
      operator. It **MUST NOT** answer `loaded` in the hope that the change will not go on.

   A notice with `carried` is for a raise: answer `loaded` only if this release can sign
   with the added signing keys beside the carried one, picks its keys by role and signs operational
   messages for `authentication`, and say so with `raiseReady: true`. The carried key can no longer
   be used for `assertionMethod` once the raise is published.
4. In `switch`: sign, authcrypt and seal with the keys in `switch`, keep decrypting with every key
   it holds, and answer. A key in `predecessors` signs no more, whatever the type of its `successor`.
   In a raise, which has no `predecessors`, a signing key of an algorithm it did not sign with before
   replaces nothing: it signs with that key beside the one it has, as a proof set: always in a reply, and
   in a request where the recipient accepts one. A holder that only now finds that it cannot work without
   a key in `predecessors` keeps that key and signs with it, answers `declined`, and reports it to its
   operator.
5. In `retire`: stop using the keys in `retire` for anything but decryption, keep them —
   persisted, so a restart does not drop them — until `holdUntil`, destroy them afterwards, and
   answer. A key in `retire` that a later bundle no longer carries, or that a `revoke` names,
   is destroyed then, whatever `holdUntil` said. A key in `retire` that cannot decrypt — a
   signing key — has nothing to keep, and is destroyed at once. Where the holder was given a
   different `holdUntil` for a key, by a bundle or an earlier notice, it keeps the key until
   the latest of them.
6. In `revoke`, once the notice is verified as item 7 says: destroy every key in `revoke` at
   once — signing, encryption and decryption keys alike, with no decryption hold, and every
   copy, persisted ones included — then fetch immediately as item 2 says, load any replacement,
   and answer `vta/contexts/secrets/adopted` with `revoked`. A message that arrives encrypted
   to a revoked key after this is not decrypted: the sender has a stale document and re-resolves.
   Where the bundle is incomplete (item 2), the revoked keys are destroyed all the same: install the
   `active` keys it carries, as 2.0 says, destroy nothing more, do not answer `revoked`, and fetch again.
7. Destroy keys on a `revoke` only when the notice's proof verifies against the DID of the
   agent it fetches `contextId`'s secrets from, about the DID it operates. Any other `revoke`
   — one whose proof it could not verify against that agent, or that it cannot attribute to
   it — is **advisory**: the holder **MAY** fetch at once because of it, and acts only on what
   that fetch returns (item 2). A forged revocation must not be able to make a holder destroy
   keys, and a fetch costs nothing: a real revocation is reflected in the bundle, and the
   holder drops the revoked keys when it loads it. A holder **MAY** rate-limit the fetches it
   makes because of notices it could not verify, so that a stream of forged notices cannot
   turn it into a source of load on its key owner; a verified notice is never rate-limited.
8. Refuse a notice for a phase earlier than one it has already acknowledged for the same
   `changeId`.
9. In `removed`: fetch at once as item 2 says. What follows depends on the bundle, never on the
   notice alone.
   1. **A bundle older than the notice** — its `bundleVersion` is lower than the notice's — predates
      the removal. Load nothing from it, destroy nothing because of it or of the notice, go on as
      before, and do not answer. Fetch again, waiting longer between attempts each time, and stop at
      `adoptBefore`. A fetch that fails is treated in the same way. After an incomplete bundle (item 2),
      whatever its `bundleVersion`, do as 2.0 says and do not answer. Go on asking as 2.0 says, also
      after `adoptBefore`; from then on 3 applies too.
   2. **A bundle with the notice's `bundleVersion` or a higher one**, and not incomplete, decides. Load the
      keys it carries, and use each as its state there says, even where the notice names it in `remove` or as
      a former key: the bundle is then newer than the change the notice tells of. The bundle carries a
      key only where it has the same key id **and** the same public key. Of the keys the notice names,
      stop using each one this bundle does not carry, comparing a former key by its public key and not
      by its key id, and destroy it; but a key already held as `retiring` is kept or destroyed as 2.0's
      producer item 7 says. Keep a key the bundle carries as `retiring` for decryption only, persisted,
      until the latest `holdUntil` given for it. Then answer `vta/contexts/secrets/adopted` with
      `removed`.
   3. **No such bundle by `adoptBefore`**, or after one attempt where that has passed already: resolve
      the DID's document afresh, not from a cache. Stop using, for every purpose, each key the notice
      names that the document does not list with that public key, and keep it, unused, until a bundle
      decides under 2. Go on using a key the document lists. Where the document cannot be resolved, go
      on as before. In each case report it to the operator, and do not answer. The next ordinary fetch
      finds the change.

   **MUST NOT** destroy a key because of the notice alone, and **MUST NOT** treat a key named in it as
   compromised: what the key signed before the removal stands as it did. *When no bundle arrives*, in
   Security & Privacy, gives the reasons for 3.

### The keys a change replaces

A planned change that replaces keys mints one new key for each key it takes out of use. The producer
**MUST** name each such pair of this holder's keys in `predecessors`, in every notice of the change:

1. `keyId` is the key that goes, and `successor` the key in `add` that takes its place. No key is in two
   entries.
2. The list is the same in every notice of one change. A change that is to replace other keys is another
   change. In `retire`, the keys in `retire` are the same ones.
3. To a holder that is given `messaging` keys only, name pairs of `messaging` keys only.
4. Leave the member out where the change replaces nothing: in a raise, and where keys are only added.

The holder uses a key in `predecessors` until `switch`. From then on the producer may leave a signing key
in `predecessors` out of the bundle while the DID's document still lists it. That alone does not make the
bundle incomplete, as [`vta/contexts/secrets/2.0`](../../2.0/spec.md) uses the word, as long as the bundle
carries the key's `successor` as `active` and the document lists it. The notice says which key was
replaced, so the holder does not have to work it out. A key-agreement key that is missing stays
missing: messages are still sealed to it.

The holder destroys such a key only as consumer item 2 says, and so not before it has decided whether it can
follow. To a holder whose last answer to `switch` is `declined`, the producer **MUST** release the signing
keys in `predecessors` again, as `active`, for as long as the DID's document lists them and the holder has
not answered `switched`. It raises `bundleVersion` for that. Without it, a holder that keeps its keys only in memory would
lose the key with its next restart. A key revoked for compromise is never released again.
A later `switched` names the newer bundle, which then holds the old and the new signing keys as `active`.

### Removal without the holder's switch

A key owner **MAY** publish a planned change that removes, or replaces under the same key id, a key
a holder of record holds without that holder's `switched`, only where an administrator acknowledged
that the holder will lose the key (VTI-KEY-233). For such a change the producer **MUST**:

1. Raise the `bundleVersion` of the DID's bundle, and then send each holder of a key the change
   removed or replaced a `removed` notice, immediately after publishing the change. The notice has a
   `changeId` of its own; `remove`, `replaced` or both; the raised `bundleVersion`; and in `add` any
   replacement published in the same change. A key id in `replaced` is not repeated in `add`. Its
   `adoptBefore` leaves the holder time for several attempts to fetch. To a holder that is given `messaging` keys only, name
   `messaging` keys only; a holder none of whose keys changed is sent nothing.
2. Give the notice a `holdUntil` where it recorded a hold for a key in `remove`
   ([DID key-role conventions §8](../../../../dids/_shared/0.7/CONVENTIONS.md#8-key-states)), and
   release that key to the holder as `retiring` until then. A former key in `replaced` has no hold:
   the bundle cannot carry two keys under one key id.
3. Give the notice no `challenges`, `switch`, `retire`, `revoke` or `carried`, and **MUST NOT** use it
   for a key revoked for compromise, which takes `revoke`; for a removal the holder answered
   `switched` for, which takes `retire`; or for a move back to `classical`, which has its own notice
   ([conventions §22.10](../../../../dids/_shared/0.7/CONVENTIONS.md#2210-raising-an-identity-a-service-holds)).
4. Abort any open planned change that adds or switches to a key the removal took out.

The removal does not wait for the notice or for its answer: it is published already. The producer
**MAY** send the notice again with the same `changeId`. It counts a holder as not told yet where
no `removed` answer arrives by `adoptBefore`, and **MUST** audit a holder it could not tell. An answer
that arrives later is recorded all the same, until the change ends after 90 days
(*A notice that nobody answers*).

### A notice that nobody answers

Some notices only tell the holder of keys that are gone already, and nothing in the change waits for
the answer:

- a `revoke` notice;
- a `removed` notice; and
- the `retire` notice of a move back to `classical`
  ([conventions §22.10](../../../../dids/_shared/0.7/CONVENTIONS.md#2210-raising-an-identity-a-service-holds)).

For these the producer **MUST**:

1. Count **90 days** from the time it opened the change for the notice, which it does once the
   revocation or removal is published. For a revocation it is the `startedAt`
   that [`vta/dids/changes/list`](../../../../dids/changes/list/0.3/spec.md) shows. Sending the notice again does
   not start the count again.
2. Keep the change open until every holder has answered, an administrator has closed it by an audited
   confirmation, or the 90 days have passed. Within the 90 days record an answer whenever it arrives,
   also long after `adoptBefore`, and beside the confirmation where an administrator has given one.
   A revocation has no administrator's confirmation: only the holders' answers or the 90 days end it.
3. When the 90 days have passed and a holder has neither answered nor been confirmed, end the change
   and stop sending the notice. An answer that arrives after that is refused with
   `vta/contexts/secrets/adopted:unknownChange`, which tells the holder to fetch.
4. Audit the end, with the `changeId`, the DID, the keys and each holder that did not answer. The entry
   says that the holder never confirmed. It **MUST NOT** say that the holder stopped using the keys or
   destroyed them, nor that it still has them: the producer knows neither.

The end changes nothing for the keys, which were revoked or removed when the change was published. Nor
does it change anything for the holder: `bundleVersion` rose, so its next ordinary fetch, whenever that
is, still brings it up to date.

The 90 days are neither of the notice's own times. `adoptBefore` is much earlier: a holder that has not
answered by then counts as not told yet, and the notice goes on. `holdUntil` is about decryption, and
no answer or missing answer moves it.

No other notice ends in this way. A rotation or a raise does not time out, whichever answer it
waits for. One that waits for `loaded` after `deliver`, or for `switched` after `switch`, waits as
long as it takes, because a key would otherwise be published or removed that the holder is not
ready for. The `retire` notice of a rotation, which follows the holder's own `switched`, stays open
too, until the holder answers or an administrator confirms it.

### Holders that do not implement 0.4

A holder that implements only an earlier version does not know this one's type, and drops the notice. The
change would then wait for no reason. So a producer **MUST** send 0.4 only to a holder it knows to
implement it: from the holder's advertisement of the task versions it serves, or because the holder's
last answer was in `vta/contexts/secrets/adopted/0.4`. The later of the two counts, since a service can go
back to an older release. To any other holder it sends the same notice in 0.3, without `predecessors`, and
**SHOULD**, in the preview of a change that gives a role a key of another type, warn the administrator that
this holder cannot say beforehand whether it can work with it.

A `revoke` or `removed` notice it **SHOULD** send in 0.3 also to a holder that implements 0.4: it is the same
in both versions, and a holder that has gone back to an older release and dropped a `revoke` would go on
using a compromised key. What follows for holders of 0.2 and 0.1 still applies.

The producer **MUST NOT** put `predecessors` into a 0.3 notice: that version's schema refuses it.

A holder that only knows 0.3 behaves as it always did. If it finds at `deliver` that it cannot follow, it
stays silent, and an administrator can end the change. If it finds it at `switch`, the change is published.
It can then only be confirmed for the holder
([`vta/dids/changes/advance`](../../../../dids/changes/advance/0.3/spec.md)), after which the service
may be unable to sign until its DID has a key it can use.

### Agents that do not implement 0.4

A holder that implements 0.4 **MUST** accept 0.3 notices too. It gets them from an agent that implements no later version or
does not know what the holder implements. They name no `predecessors`. For such a `deliver` notice the
holder knows that at most as many keys go as new ones come, and not which. None go where the change only
adds keys, and the notice does not say that either:

1. If it could not work with the new keys, or could not work **whichever** keys go, leaving aside that none
   might go, it does not answer `loaded`.
2. If it could not work only for **some** choices, it answers `loaded`, because most changes are not one
   of these, and warns its operator of what would stop it.

It answers in `vta/contexts/secrets/adopted/0.4` where the agent serves that version, also to a 0.3
notice, and then says `declined` in case 1. That also tells the agent what the holder implements. Before it
publishes a key that takes the place of one of another type, the agent **SHOULD** then send `deliver` once
more, in 0.4, and wait for the answer to that notice, because only then does the holder know which key goes. An
agent that does not serve it answers that it does not support the type. The holder then answers in 0.3,
and in case 1 not at all, and reports it to its operator.

### Holders that implement only 0.2

A holder that implements 0.2 and not 0.3 refuses `phase: "removed"`, a value its schema does not
have. It is served as before for every other phase, whose notices are the same in both versions. Its
bundle is right all the same: `bundleVersion` rose, so at its next fetch it loads the keys that are
left and destroys the ones the bundle does not carry. Until then it goes on using a key the document
no longer lists, and what it signs or receives with that key fails.

An answer in `vta/contexts/secrets/adopted/0.2` does not show that a holder implements only 0.2: a
holder answers a phase that 0.2 also has in whichever version the key owner serves. Unless the holder
advertises otherwise, the producer sends it the `removed` notice. A 0.2 holder refuses it and loses
nothing.

A producer that must tell such a holder of a removal **MUST NOT** send it a `retire` or a `revoke`
instead: the first claims a switch that did not happen, and the second a compromise. It **MUST** audit
that the holder was not told, and **SHOULD** say so to the administrator who made the change, so that
the holder can be restarted or made to fetch by its operator.

### Holders that implement only 0.1

A producer learns that a holder implements only 0.1 from what the holder has used: the
version of `vta/contexts/secrets/adopted` it last acknowledged with (0.1 rather than a later one), or
the holder's own advertisement of the task versions it serves, where it publishes one. A
producer that knows nothing of the holder sends 0.3, never 0.4. A producer that implements this version
and must tell a holder that implements only 0.1 of a revocation **MUST NOT** send it a `retire` that keeps the revoked keys: it sends the 0.1
notice with the revoked keys in `retire`, `urgent: true`, and `holdUntil` equal to the
notice's own `issuedAt`, so that the 0.1 holder's "destroy them afterwards" takes effect at
once. That `holdUntil` is deliberately already past when the notice arrives, unlike 0.1's
description of it as the removal time plus the cache horizon: it is the only value that lets a
0.1 holder keep no decryption hold. A 0.1 holder still fetches with whichever `vta/contexts/secrets` version it speaks; a
holder that fetches only with 1.x is one the agent is releasing plaintext keys to, which its
policy for those versions decides.

## Proof of possession

For each key in `add`, or for the carried signing key in a raise that adds none, the `deliver` notice carries one challenge (a `revoke` or `removed` notice carries none: its replacements are already published, and the holder's answer names the bundle it loaded instead):

- a **signing key** (`ed25519`, `p256`, `mldsa44`, `mldsa65`, `mldsa87`) gets a `nonce`. The
  holder signs the RFC 8785 (JCS) canonical form of
  `{"changeId": …, "did": …, "keyId": …, "nonce": …}` with the key the challenge names;
- a **key-agreement key** (`x25519`, `mlkem768x25519`, `mlkem1024`) gets a fresh 32-byte value
  sealed to it with HPKE (RFC 9180) in base mode under the suite its type fixes — X25519,
  X-Wing or ML-KEM-1024 — with info `vta/contexts/secrets/changed/0.2` and the UTF-8 bytes of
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
  "type": "https://trusttasks.org/spec/vta/contexts/secrets/changed/0.4",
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
    "predecessors": [
      {
        "keyId": "did:webvh:QmMediator:mediator.example#key-0",
        "successor": "did:webvh:QmMediator:mediator.example#z6MkOperationalExample"
      },
      {
        "keyId": "did:webvh:QmMediator:mediator.example#key-1",
        "successor": "did:webvh:QmMediator:mediator.example#z6LSMessagingExample"
      }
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
  "type": "https://trusttasks.org/spec/vta/contexts/secrets/changed/0.4",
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
    "predecessors": [
      {
        "keyId": "did:webvh:QmMediator:mediator.example#key-0",
        "successor": "did:webvh:QmMediator:mediator.example#z6MkOperationalExample"
      },
      {
        "keyId": "did:webvh:QmMediator:mediator.example#key-1",
        "successor": "did:webvh:QmMediator:mediator.example#z6LSMessagingExample"
      }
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

### Keys revoked for compromise

The messaging key was revoked for compromise and a replacement published `active` in the same
change. The holder destroys `#key-1` at once and fetches. The payload is the same in 0.3.

```json
{
  "id": "urn:uuid:7b0d3c4e-1a2b-4c5d-8e9f-0a1b2c3d4e09",
  "type": "https://trusttasks.org/spec/vta/contexts/secrets/changed/0.4",
  "issuer": "did:webvh:QmVta:vta.example",
  "recipient": "did:key:z6MkMediatorCredentialExample",
  "issuedAt": "2027-02-02T14:10:00Z",
  "payload": {
    "changeId": "urn:uuid:a1d2c3b4-5e6f-4a7b-8c9d-0e1f2a3b4c5d",
    "did": "did:webvh:QmMediator:mediator.example",
    "contextId": "mediator",
    "phase": "revoke",
    "revoke": [
      "did:webvh:QmMediator:mediator.example#key-1"
    ],
    "add": [
      "did:webvh:QmMediator:mediator.example#z6LSReplacementExample"
    ],
    "adoptBefore": "2027-02-02T14:15:00Z"
  }
}
```

### Keys removed without waiting for the holder

An administrator removed the old messaging key while the mediator was still using it, and gave the
signing key's id a new key in the same change. The messaging key has a hold, so the bundle carries it
as `retiring`.

```json
{
  "id": "urn:uuid:7b0d3c4e-1a2b-4c5d-8e9f-0a1b2c3d4e0a",
  "type": "https://trusttasks.org/spec/vta/contexts/secrets/changed/0.4",
  "issuer": "did:webvh:QmVta:vta.example",
  "recipient": "did:key:z6MkMediatorCredentialExample",
  "issuedAt": "2027-03-04T10:00:00Z",
  "payload": {
    "changeId": "urn:uuid:c7e8f9a0-1b2c-4d3e-8f4a-5b6c7d8e9f01",
    "did": "did:webvh:QmMediator:mediator.example",
    "contextId": "mediator",
    "phase": "removed",
    "remove": [
      "did:webvh:QmMediator:mediator.example#key-1"
    ],
    "replaced": [
      {
        "keyId": "did:webvh:QmMediator:mediator.example#key-0",
        "formerPublicKeyMultibase": "z6MkpTHR8VNsBxYAAWHut2Geadd9jSwuBV8xRoAnwWsdvktH"
      }
    ],
    "add": [
      "did:webvh:QmMediator:mediator.example#z6LSReplacementExample"
    ],
    "bundleVersion": 7,
    "holdUntil": "2027-03-05T10:00:00Z",
    "adoptBefore": "2027-03-04T10:05:00Z"
  }
}
```

## Response

None. The task is one-way, and its schema declares no `#response` form. The holder answers with
[`vta/contexts/secrets/adopted`](../../adopted/0.4/spec.md).

## Security & Privacy

### Data carried

Key ids, which key takes the place of which, times, challenges, a bundle version and, for a key id that changed its key, the public key
it had, which the DID's history publishes. No private key material: the holder fetches the keys over
`vta/contexts/secrets`, whose authorization and sealing requirements govern their release. A
challenge is useless to anyone without the new private key.

The notice confers no authority. It does not grant the holder anything, change its access, or
make a key usable; only the key states [`vta/contexts/secrets/2.0`](../../2.0/spec.md)
returns do that, and only for the party already entitled to the context. A verified `revoke`
can make a holder give up keys, never gain one, which is why it is the one phase a holder acts
on before fetching, and why one it cannot attribute to its key owner only prompts a fetch. A
`removed` notice only prompts a fetch and, where no bundle arrives, a look at the DID's own document.

### Knowing beforehand which keys go

`deliver` tells the holder which of its published keys will go, before the document shows it. That is
custody information (conventions §11), and it goes only to the party that holds those keys and uses them
every day. Somebody who reads the notice learns that a key is about to be replaced, which the document
publishes as soon as the change goes on.

A forged `predecessors` gains nothing: consumer item 1 drops a notice that is not the agent's, and the
list takes no key away by itself. It only explains what a bundle from the agent lacks.

### When no bundle arrives

A `removed` notice can be replayed, and it can be true while the agent cannot be reached. A holder that
stopped using the keys on the notice alone would let whoever replays one take the service down. A holder
that went on using them would keep a key in use that was removed for a good reason, perhaps because
somebody suspected a leak. So the holder asks the DID's document, which the holder can check without the
agent and which a notice cannot change:

- **The document still lists the key.** The notice is old, or the document the holder was given is.
  The service goes on.
- **The document does not list the key.** Others already refuse what the key signs, so to stop signing
  costs nothing. To stop decrypting costs the messages of senders with a cached document, until a bundle
  arrives. That is accepted, because somebody who has a leaked key-agreement key can also write messages
  to its holder that appear to come from others.

Nothing is destroyed: a key that is needed after all is there when the bundle arrives. A key known to be
compromised is not removed in this way but revoked, and a `revoke` notice waits for no bundle.

### Destroying a revoked key at once

Destroying a revoked key immediately costs the holder the messages senders encrypt to it from a
cached document: they fail to decrypt until the sender re-resolves and finds the replacement.
That is the intended trade. A key revoked for compromise may be in an adversary's hands, and
everything encrypted to it is readable by the adversary whether or not the holder keeps it; the
holder keeping it only extends how long the DID behaves as though the key were still trusted.
A planned retirement has no adversary, which is why it keeps its decryption hold.

### Correlation

The notice travels end to end, encrypted to the holder's credential, over the Trust Spanning
Protocol or DIDComm. Its mediator learns that the agent sent the credential something, and when;
a sequence of three over a few days says that the DID's keys changed, which the DID's own
history publishes anyway. A single notice followed at once by a fetch looks like a revocation,
which the DID's history also publishes, with its compromise time. A `removed` notice looks the same
from outside, and the history publishes that change too.

### Retention

The holder keeps the change id and its challenges until it has answered; the agent keeps the
change record and the holder's acknowledgements for the life of the change, and the audit of
each for as long as it keeps its audit trail. A revoked key is kept by neither the holder nor,
beyond its own revocation record, anyone else.

### Consent/purpose

The purpose is keeping the holder able to operate its DID through a change to its keys, and
stopping it from using keys that were compromised or are no longer in the document. A holder uses a notice for nothing else.
