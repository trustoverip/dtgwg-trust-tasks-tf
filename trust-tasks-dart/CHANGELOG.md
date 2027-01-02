# Changelog — `trust_tasks`

All notable changes to the Dart bindings package.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
The package versions over **its own API** — what a consumer compiles against —
not over `SPEC.md`. Below 1.0 a breaking change bumps the leading non-zero
component.

Publishing is triggered by the `trust-tasks-dart-v<version>` tag, because
pub.dev only accepts an automated publish from a tag-triggered workflow. See
`RELEASING.md`.

Entries before 0.15.0 are in [`CHANGELOG-archive.md`](https://github.com/trustoverip/dtgwg-trust-tasks-tf/blob/main/trust-tasks-dart/CHANGELOG-archive.md),
kept out of the package: pub.dev refuses a `CHANGELOG.md` over 256 KiB.

## 0.16.16 — 2027-01-02


### Specifications

- **vta/dids, persona**: Declare capabilityStranded in retire 1.7 and rotate 1.8, and say what three texts left open (#1751)

* spec(persona, vta/dids, vta/contexts/secrets): say what an absent profileId, a replacement and an earlier bundle mean

- **acl**: Move an access entry to another context in one step (#1745)

* spec(acl): move an access entry to another context in one step

  `acl/update` takes no context away and `acl/revoke` adds none, so a move took
  two tasks, with both sets of contexts in between, and an entry that lets a
  service fetch its keys could not be moved at all.

  `acl/change-act/0.1` does it in one write, or not at all. The administrator
  must administer the old and the new contexts, and nobody moves their own
  entry. The audit trail shows access taken away and access given, and the
  approval rules for both hold the move. Additive capabilities are named in the
  request.

  The conventions and `acl/update/0.6` point to it. Bindings regenerated.

## 0.16.15 — 2027-01-01


### Specifications

- **vta/contexts/secrets**: A replaced signing key does not make a bundle incomplete (#1738)

* spec(vta/contexts/secrets): a replaced signing key does not make a bundle incomplete

  After a switch the agent no longer releases the old signing key, while the DID document lists it until the holder has answered. Read literally, every bundle was then incomplete, the holder could not answer, and the change never ended. A verified switch or retire notice that replaces the key, with an active key of the same type in the bundle and the document, now settles it. Draft 2.0, prose only.

- **vtc**: A removed room may wait for its identifier's witnesses (#1744)

* spec(vta): agent names, passkeys and room retirement with witnesses

  A did:webvh log may name witnesses, and its next entry then waits for
  them. New versions say so in the answer: vta/webvh/agent-name/{set,
  enable,disable,remove}/1.1, vta/passkey-vms/enroll-submit/0.3,
  vta/passkey-vms/revoke/0.2 and rooms/owner/retire/0.4.

- **vta**: Agent names, passkeys and room retirement with witnesses (#1739)

* spec(vta): agent names, passkeys and room retirement with witnesses

  A did:webvh log may name witnesses, and its next entry then waits for
  them. New versions say so in the answer: vta/webvh/agent-name/{set,
  enable,disable,remove}/1.1, vta/passkey-vms/enroll-submit/0.3,
  vta/passkey-vms/revoke/0.2 and rooms/owner/retire/0.4.

- **vta/contexts/secrets**: A service can say beforehand that it cannot follow a key change (#1740)

A planned change can be ended only until its new keys are published. A service
  learned which keys go at the last step, and could only stay silent when it
  could not work without them.

  `changed/0.4` names the keys that are replaced, each with the key that takes
  its place, from the first notice on. `adopted/0.4` adds the answer `declined`,
  with a reason. It moves nothing: the change waits, and the administrator
  decides. `vta/dids/changes/list/0.4` shows it. All three extend 0.3.

## 0.16.14 — 2026-12-31


### Added

- **vta/webvh/witnesses**: The list of witnesses a VTA may use (#1734)


### Specifications

- **vta/webvh/dids**: Entries that wait for witnesses (#1732)

update/1.6 and rotate-keys/1.2 say whether the new entry is in force or waits
  for the log's witnesses. get/1.1 shows a waiting entry and the witness proofs.
  rotate-keys/1.2 takes `compromised`: the keys are stopped at once, also while
  the witnesses have not signed. The shared rules are in
  vta/webvh/_shared/0.1/CONVENTIONS.md.

## 0.16.13 — 2026-12-31


### Specifications

- **vtc/members/personhood/assert**: Prove control of a relationship DID (#1730)

* spec(vtc/members/personhood/assert): prove control of a relationship DID

  A witness credential is about one DID. Where a member uses a separate DID with
  the counterparty, nothing in the credential names the member.

  `assert/0.3` adds the optional `relationshipProofs`: a statement signed by the
  relationship DID, for this member, this community, this challenge and one
  credential. The text says what the community learns from it, and that it keeps
  neither the statement nor the link. It extends 0.2.

  The Go and Dart libraries are not regenerated in this commit.

## 0.16.12 — 2026-12-31


### Specifications

- **vta/dids**: Let an error to an unknown sender be unsigned (#1728)

* spec(vta/dids): let an error to an unknown sender be unsigned

  Conventions 0.7, section 21.5 item 7, asks a service with both kinds of
  keys to sign every reply with both, errors included. An error repeats
  values of the request, so signing one for anybody signs text a stranger
  chose, and a proof set makes it much larger than the request.

  An error may now be unsigned where no proof of the request verified, or
  where the service does not know its sender. Its recipient does not take
  it for an acknowledgement or for a refusal that changes state.

- **vtc/elections, vta/pcs**: Say what a small group vote without a result shows; receipts list with registration details (#1727)

* spec(vta): read answers name a DID of up to 8,192 characters

  Seven answers of the `vta/*` families name the client that wrote or changed
  something, with a bound of 2,048 characters. A post-quantum `did:peer:2` is up
  to about 7,740 characters, so an answer that names such a client fits no
  published version.

  New versions, each extending the one before, with 8,192 characters for the DIDs
  in the answer and nothing else changed:

  - `vta/memory/get/0.4` and `vta/memory/list/0.5` (`writer`), with
    `vta/_shared/0.14/memory-record`;
  - `vta/calendar/settings/show/0.2` and `update/0.2` (`updatedBy`), with
    `vta/calendar/_shared/0.5`;
  - `vta/collection/settings/show/0.2` and `set/0.2` (`changedBy`), with
    `vta/collection/_shared/0.2`;
  - `vta/restore/status/0.2` (`stagedBy`, `sourceDid`, `hostedDidsDetached`).

  `memory/list/0.5` keeps the unbounded request `cursor` of 0.4, because an
  extension may only add; its entry in the bounds baseline moves with it.

## 0.16.11 — 2026-12-31


### Specifications

- **vta**: Read answers name a DID of up to 8,192 characters (#1724)

* spec(vta): read answers name a DID of up to 8,192 characters

  Seven answers of the `vta/*` families name the client that wrote or changed
  something, with a bound of 2,048 characters. A post-quantum `did:peer:2` is up
  to about 7,740 characters, so an answer that names such a client fits no
  published version.

  New versions, each extending the one before, with 8,192 characters for the DIDs
  in the answer and nothing else changed:

  - `vta/memory/get/0.4` and `vta/memory/list/0.5` (`writer`), with
    `vta/_shared/0.14/memory-record`;
  - `vta/calendar/settings/show/0.2` and `update/0.2` (`updatedBy`), with
    `vta/calendar/_shared/0.5`;
  - `vta/collection/settings/show/0.2` and `set/0.2` (`changedBy`), with
    `vta/collection/_shared/0.2`;
  - `vta/restore/status/0.2` (`stagedBy`, `sourceDid`, `hostedDidsDetached`).

  `memory/list/0.5` keeps the unbounded request `cursor` of 0.4, because an
  extension may only add; its entry in the bounds baseline moves with it.

- **vta/dids/changes**: Show and close a removal that did not wait for its holder (#1723)

* spec(vta/contexts/secrets): tell a holder that its key was removed without its switch

  A planned change can remove a key its holder still uses, where an
  administrator acknowledges that the holder will lose it. The holder had no
  notice of it: `retire` follows the holder's own switch, and `revoke` says that
  the key was compromised.

  `changed/0.3` adds the phase `removed`. It names the key ids that left the
  document and, for a key id that now names another key, the public key it had.
  `adopted/0.3` adds the answer. Both extend 0.2.

- **vta/pcs/voter/read**: 0.10 signs elections/list/0.7, which marks a small group vote (#1721)

* spec(vtc/elections, vta/pcs, vtc/boards, vtc/events/meeting): mark small group votes, and take the manifest with its texts

  `elections/list/0.7`, `boards/show/0.3`, `boards/ideas/decide/0.3`,
  `boards/ideas/select/0.2`, `events/meeting/motions/open/0.3` and
  `events/meeting/show/0.2` say that an election is a small group vote, as
  `ballotSecrecy: false` (VTI-VOT-067). Each extends the version before it.

  An idea's and a motion's election is created under the rules of
  `elections/create/0.6`: registered with `voting/election/register/0.5`, held to
  the crowd floor by the tickets issued. A board shows the floor, and why an
  election will have no result.

  `vta/pcs/voter/register`, `vote` and `vote-encrypted` 0.7 take the manifest with
  its texts and refuse its projection (VTI-VOT-014).

  Links to the earlier `vta/pcs` versions are moved by the registry's own script.

- **vta/dids/changes**: Let a started request for new keys wait again (#1720)

* spec(vta/dids/changes): let a started request for new keys wait again

  A rotation started for a holder's request can be ended before it is
  published. changes/request/status 0.2 and changes/request 0.2 say that the
  request then waits again, and what a client of 0.1 sees. The published
  versions and definitions stay as they are.

- **vtc/elections**: The small-group mark and the question texts, everywhere a vote appears (#1717)

* spec(vtc/elections, vta/pcs, vtc/boards, vtc/events/meeting): mark small group votes, and take the manifest with its texts

  `elections/list/0.7`, `boards/show/0.3`, `boards/ideas/decide/0.3`,
  `boards/ideas/select/0.2`, `events/meeting/motions/open/0.3` and
  `events/meeting/show/0.2` say that an election is a small group vote, as
  `ballotSecrecy: false` (VTI-VOT-067). Each extends the version before it.

  An idea's and a motion's election is created under the rules of
  `elections/create/0.6`: registered with `voting/election/register/0.5`, held to
  the crowd floor by the tickets issued. A board shows the floor, and why an
  election will have no result.

  `vta/pcs/voter/register`, `vote` and `vote-encrypted` 0.7 take the manifest with
  its texts and refuse its projection (VTI-VOT-014).

  Links to the earlier `vta/pcs` versions are moved by the registry's own script.

- **vta/contexts/secrets/changed**: Tell the holder of a key that it was removed (#1716)

* spec(vta/contexts/secrets): tell a holder that its key was removed without its switch

  A planned change can remove a key its holder still uses, where an
  administrator acknowledges that the holder will lose it. The holder had no
  notice of it: `retire` follows the holder's own switch, and `revoke` says that
  the key was compromised.

  `changed/0.3` adds the phase `removed`. It names the key ids that left the
  document and, for a key id that now names another key, the public key it had.
  `adopted/0.3` adds the answer. Both extend 0.2.

- **vta/contexts/secrets**: 2.0 never reads an incomplete bundle as a withdrawal (#1719)

* spec(vta/contexts/secrets): 2.0 never reads an incomplete bundle as a withdrawal

  Producer item 7 told a holder to destroy every active key a newer bundle
  does not carry, an empty bundle included. A recipient part-way through a
  change of the DID's keys can give such a bundle, and the holder then
  destroyed the keys it ran on while its DID document still listed them.

  A bundle after which the holder would have no key for a use its document
  lists is now incomplete: it installs and withdraws nothing, and the holder
  asks again. A recipient must not answer with one because a change is
  unfinished; it releases the keys the current document lists, or refuses
  with `unavailable`. Withdrawal by the DID's log, by a `revoke` notice and
  by `failedPrecondition` stands.

  Wording only; no member, type or constraint changes, so 2.0 is amended in
  place, as in #1686.

- **rooms/tier**: A room's tier in a statement signed by the room (#1718)

* spec(rooms/tier): a room's tier in a statement signed by the room

  `RoomTierStatement` (`rooms/_shared/0.1/tier.schema.json`) states a room's tier
  under the room's own signature, so that a member's agent can check the tier
  against the room's DID document.

  - `rooms/owner/state-tier/0.1`: the owner's key holder signs the statement,
    keeps it, and hands it to the room's hosts.
  - `rooms/tier/put/0.1`: an administrator gives it to a host, which checks it
    and keeps it.
  - `rooms/info/0.6` (extends 0.5): the host passes it on, and the text says how
    a member reads the tier, with and without a statement.

## 0.16.10 — 2026-12-29


### Added

- **vta/dids**: Raise an identity whose keys a service holds, new keys first (#1703)

* feat(vta/dids): raise an identity whose keys a service holds, new keys first

  An identity minted for a service before key roles has one signing key, and
  the service holds every key it has. It could not be raised to level 2, or
  to a post-quantum posture, without cutting the service off.

  - posture/set 1.2 and upgrade 1.7 can answer `waitingForHolder`, with the
    change, as keys/rotate 1.6 does. The new keys reach the service and are
    proved before one entry is published.
  - Conventions §22.10 has the rules. A raise adds keys and removes none. The
    keys the identity had stay in use, are named in `carried`, and are replaced
    by two rotations afterwards. It lists each point where a raise can stop, and
    the way back from it.
  - A change may be of kind `raise`, and a preview may warn
    `carriedKeysInUse`.
  - secrets/changed 0.2: for a raise, `switch` is sent once the entry is
    published. Nothing is replaced, and verifiers may require the new
    signature from then on.

- **vault/sign-trust-task**: Sign with a proof set where the recipient needs one (#1702)

* spec(vault): sign-trust-task 0.5 can sign with a proof set

  `vault/sign-trust-task` 0.1 to 0.4 fix the proof of the signed envelope to one `eddsa-jcs-2022` proof. A recipient whose DID document is `hybrid` or `pq` refuses that from a principal that publishes an ML-DSA key for the same purpose, and every recipient that applies the posture rules refuses it from a `pq` principal. So a `hybrid` or `pq` identity whose keys stay with its vault maintainer could not sign for such a recipient.

  0.5 lets the maintainer sign with the principal's classical and ML-DSA keys:

  - `signedEnvelope.proof` is a proof set when the recipient is `hybrid` or `pq`, or the principal is `pq`, and one proof otherwise. The caller does not choose the form. It learns which it got from the JSON type, an array or an object, and must accept both and forward the proof unchanged.
  - A principal whose document lists no ML-DSA key is signed for with one proof and no error, as under 0.4.
  - When a set is called for and the maintainer cannot sign with the ML-DSA key the document publishes, it refuses with `notSignable` and the new reason `postQuantumKeyUnavailable`, never answering with the classical proof alone.
  - A recipient whose document cannot be read gets one proof, and the maintainer records its DID.

  Requests are those of 0.4. A maintainer that also serves 0.4 and earlier keeps signing those with one proof. References to 0.4 in the approval specifications now name 0.5.



### Specifications

- **keys, rooms, vta/dids**: Correct what is signed, which proofs a reader needs and who may create (#1708)
- **vta, vtc**: Say what a creation, a rotation and an offline import did (#1709)

- vta/dids/create 1.6: the response gains the optional `primary`, which tells a
    service that created an identity under `context-did-create` whether the new
    DID became its context's primary DID.
  - vta/dids/keys/rotate 1.7: the preview warns `roleLosesAlgorithm` where a
    `keyType` leaves the role without an algorithm it has now, and names it in
    `droppedAlgorithms`.
  - vtc/operator/offline-write 0.3: `command` gains `importBackup`, for
    `vtc admin import-backup`. Its `dids` holds the community's own DID.
  - vta/pcs/vote-encrypted 0.6, in place: the error code `parametersInvalid`, with
    the meaning vta/pcs/vote gives it.
  - vta/dids/changes list, advance and abort 0.2, in place and not yet in a
    library release: the change kind `lowering`, for the notice a holder gets
    after a move back to `classical`.

  The references to vta/dids/keys/rotate move to 1.7. The four libraries are
  regenerated.

- **vta/dids**: Say which published ML-DSA key makes the ML-DSA proof required (#1700)

`vta/dids/_shared` §21.5 says a `hybrid` or `pq` party requires the ML-DSA proof "wherever the signer publishes an ML-DSA key". It does not say under which verification relationship, so a verifier could refuse a request signed under `authentication` because the signer lists an ML-DSA key under `assertionMethod` only.

  A new item 6 names the relationship, as the framework's published-algorithm rule does (SPEC.md §4.7.4): the one the proof's `proofPurpose` names. A key listed only under another relationship does not require the proof.

  The clarification is made in place in 0.5, 0.6 and 0.7, which all carry §21.5. All three are drafts, and SPEC.md §5.2 has a rewording of a draft made within its version. No schema, generated library or bundle changes.

## 0.16.9 — 2026-12-27


### Added

- **vta/dids/changes**: See, advance, stop and ask for a key change that waits for a service (#1698)

## 0.16.8 — 2026-12-27


### Added

- **registry/did/rotate**: 0.3 answers that a rotation has started, with a reference to follow (#1695)


### Specifications

- **vta/dids/create**: A service's grant makes the new DID its context's primary DID (#1696)
- **vta/dids**: Hold a removed messaging key until messages queued for it have expired (#1694)

## 0.16.7 — 2026-12-27


### Specifications

- **rooms**: A record body, a profile and a revocation list may carry a proof set (#1692)

Adds rooms/_shared 0.6, where SealedRecordBody.proof and RevocationList.proof
  are one proof or a proof set, with the ML-DSA suites. An author signs with
  every algorithm its DID document publishes for assertionMethod, and readers
  check that it did.

  A room says its readers accept such proofs by listing proofSet in its
  profile's recordMembers. Until it does, an author who publishes an ML-DSA key
  does not write there, and is told why.

  New versions: rooms/keys/seal 0.4, rooms/keys/profile/write 0.4,
  rooms/owner/revoke 0.4, rooms/owner/retire 0.3, rooms/revocations/put 0.2 and
  rooms/revocations/get 0.2. Earlier versions are unchanged apart from links.

- **vta/pcs/voter/receipt**: Hold a receipt and its reveal to the cast it answers, in place (#1691)

receipt 0.2 accepted any cast the engine had built for the election. A
  ballot box that dropped a revote could answer it with the earlier cast's
  place on the board, and the voter was told `included`, then `revealed`.

  - receipt 0.2 items 4, 7.4 and 8.3: the receipt answers the cast sent as
    its `recipient`; another cast of the same ballot also passes, since the
    ballot box counts those once. An unknown recipient is `receiptInvalid`,
    unless the engine holds casts recorded without their key.
  - vote 0.6 item 11, vote-encrypted 0.6 item 8: record the one-time did:key
    and a MAC of the ballot under a secret that goes with the ticket, never a
    plain hash.

  A behaviour change with no schema, status or error code change. All three
  are `draft`, so it is made in place (SPEC 5.3).

- **vtc/elections/show**: 0.9 can show a small group vote and says it is not secret (#1689)

* spec(vtc/elections/show): 0.9 can show a small group vote and says it is not secret

## 0.16.6 — 2026-12-26


### Specifications

- **vta/pcs/vote**: 0.6 sends a voting/ballot/cast/0.2 document, whose receipt shows a committed cast (#1688)
- **vta/contexts/secrets**: 2.0 producer item 7 destroys only keys a newer bundle shows withdrawn (#1686)

A 2.0 response does not say whether its caller is the DID's holder of
  record, and a caller that is not, or is no longer, one is given the
  `active` keys alone. Item 7 told a holder to destroy every key a newer
  bundle does not carry, so a former holder of record loading an all-active
  bundle would destroy a `retiring` key before its `holdUntil`, ending the
  decryption hold VTI-KEY-236 and DID key-role conventions section 8 give it.

  Item 7 now reads a missing key by what the bundle shows. A bundle carrying
  a `staged` or `retiring` key was released to the holder of record, and any
  key it omits is withdrawn and destroyed, as before. Any other bundle shows
  only which keys are `active`: the holder destroys an `active` key it omits,
  keeps a `staged` or `retiring` key under the rules of its state, and never
  ends a hold before `holdUntil` on its strength. Nothing else (an earlier
  bundle, a `changed` notice) makes a bundle one to the holder of record,
  since the record can be removed (VTI-KEY-227) without the holder knowing.

  `bundleVersion` is defined over the DID's whole key set, not one caller's
  view, so every caller is told the same version. Wording and descriptions
  only; no member, type or constraint changes, so 2.0 is amended in place.

## 0.16.5 — 2026-12-25


### Added

- **hcp/grants/vta-answer**: The VTA's signed answer to a site's "which VTA?" code (0.1, draft) (#1655)

* feat(hcp/grants/vta-answer): the VTA's signed answer to a site's which-VTA code (0.1)

  A person's VTA, answering a site's which-VTA code, names itself to the
  site as the signed issuer of the answer, so the site can send its grant
  request there knowing which DID answered. Replaces the unsigned
  keyring/hcp/vta-answer/1.0 message.

  The flow that shows the code is a stopgap in the VTI links
  specification until wallets implement hcp-fetch; the task is retired
  with it. TS, Go and Dart bindings are regenerated.



### Specifications

- **vta/dids**: A VTA holds a mlkem1024p384 key in a DID's messaging role (#1658)

* spec(vta/dids): a VTA holds a mlkem1024p384 key in a DID's messaging role

  keys/create 0.6 and keys/export-secret 0.6 let a custodian create and
  release a mlkem1024p384 key (JOSE HPKE-10-KE, MLKEM1024-P384). A VTA could
  not yet publish it in a DID.

  - vta/dids/_shared 0.7: key-roles re-pinned to keys/_shared 0.6; the
    `messaging` role admits mlkem1024p384, in keyAgreement only, as a
    JsonWebKey (AKP) method per keys/_shared 0.6 section 11. No posture
    mints or counts it; it is added on request.
  - New versions: keys/add 1.6, keys/rotate 1.5, keys/revoke 1.6,
    keys/retire 1.6, keys/list 1.4, recover 1.6, upgrade 1.6 (each extends
    its predecessor). A rotation or revocation never switches a key between
    key-agreement types.
  - Tasks still pinned to the 0.5 key types (create 1.5, update 1.4,
    posture/set 1.1) refuse with vta/dids:unsupportedKeyType when the result
    would have to carry the key (conventions section 14 item 9); a key is
    never left out silently.
  - Link-only edits to six released specs, by fix-stale-references.
  - Bindings (TS, Go, Dart) regenerated.

  Not included: releasing the key in vta/contexts/secrets, which needs its
  own version after 2.0; keys/show, keys/list 0.x, keys/import and
  keys/set-exportability still pin keys/_shared 0.5.

- **acl**: A suspension cause for a removal that is not a revocation (AclEntry 0.6) (#1685)

* spec(acl): a suspension cause for a removal that is not a revocation (AclEntry 0.6)

  A maintainer removes entries other than by revocation, lapse or withdrawal:
  an entry goes when the context it was scoped to, or the identity it was held
  for, is deleted. Its dependants are suspended, but AclEntry 0.5's closed
  `Suspension.cause` list had no value for that departure, so a maintainer had
  to state `revoked`, which tells the reviewing administrator that a revocation
  was made, and a revocation record written, when neither was.

  - acl/_shared/0.6: appends `removed` to `Suspension.cause`; CONVENTIONS §15
    names the removal as a departure that suspends every dependant, tabulates
    each cause (item 8), and §17 says how to render a `removed` suspension to a
    0.5 reader (never with another cause).
  - New versions that pin it, each extending its predecessor: acl/show/0.6,
    acl/list/0.7, acl/suspended/list/0.2, acl/swap-key/0.4 (a rotation moves a
    suspension), acl/revoke/0.5 (a narrowing returns a suspended entry; the
    task itself never suspends with `removed`).
  - acl/grant/0.5, acl/update/0.6 and acl/suspended/re-establish/0.1 stay on
    AclEntry 0.5: none returns a suspended entry.
  - Lowers the acl/revoke member-description ratchet to hold the gain.

- **voting, vta, vtc**: Small group votes, for groups below the crowd floor (VTI-VOT-067) (#1683)

* spec(voting, vta, vtc): close gaps in the voting privacy rules: ticket count before decryption, no live board size, committed entry in the receipt, rules stated at trustee enrolment

- **voting, vta, vtc**: Close gaps in the voting privacy rules (#1681)

* spec(voting, vta, vtc): close gaps in the voting privacy rules: ticket count before decryption, no live board size, committed entry in the receipt, rules stated at trustee enrolment

## 0.16.4 — 2026-12-24


### Added

- **acl, auth**: AclEntry 0.5 (claimBy, delegator, redelegate, writer departure), swap-key 0.3, revoke 0.4, step-up show 0.2, challenge 0.2 (#1663)

* spec(acl): AclEntry 0.5 — ordinary entries and delegations, claimBy, writer and suspension (acl/grant 0.5, acl/update 0.6, acl/show 0.5, acl/list 0.6)

  Tracks VTI-ACL-002/004/053/071/073 and the bootstrap claim deadline of
  VTI-CLT-014, and the writer-departure draft (VTI-ACL-074 – 079,
  trustoverip/dtgwg-vti-spec#221).

  - acl/_shared 0.5: `delegator` (present only on a delegation) replaces
    `delegatedBy`; adds `redelegate`, maintainer-recorded `writer`,
    `claimBy` and `suspension`; new AclEntryIntent, Suspension, Dependant and
    SuspendedDependant definitions. CONVENTIONS §9 (ordinary entries and
    delegations), §14 (claim deadline), §15 (when a writer departs), §16
    (mapping 0.4 onto 0.5).
  - acl/grant 0.5 takes an AclEntryIntent: the writer can name only itself
    as delegator, an unclaimed writer writes for nobody else
    (writerUnclaimed), redelegate bounded per VTI-ACL-053.
  - acl/update 0.6 amends `redelegate`; never changes delegator, writer or
    claimBy; refuses amending a suspended entry.
  - acl/show 0.5 and acl/list 0.6 return AclEntry 0.5 and never redact a
    member that narrows the entry.
  - Sample documents in other specs move to the new versions; the example
    applications and library READMEs keep their acl/grant/0.3 pins
    (allowlisted) until they move with their code.

- **voting, vtc, vta**: VTI voting privacy (projection digest, commit-reveal, crowd floor, hourly batches) and community/booking task versions (#1664)

* spec(voting): text-free manifest projection, commit-then-reveal, crowd floor and hourly board batches

  Follows VTI-VOT-010 – 014, 054, 061 and 066 and VTI-CRD-053.

  voting/_shared/0.5 adds ManifestProjection (title, description, question
  text and option labels replaced by their SHA-256 multihash under the
  `…Digest` member names), TextDigest (base58btc SHA-256 multihash only),
  three board entries (committedCast, revealedCast, ticketCount) and
  crowdFloor and ticketsIssued on ElectionSummary. The manifest digest is the
  SHA-256 multihash of the JCS canonicalization of the manifest's projection,
  so it is identical whether computed from the manifest or the projection
  (CONVENTIONS §10.1).

  voting/election/register/0.5 takes the manifest or its projection, the new
  digest rule and a required crowdFloor (>= 10); refuses a credential roll
  that allows a result before close; states the commit-then-reveal and
  batched-publication lifecycle.

  voting/election/ticket-count/0.1 (new): after close, under a credential
  roll, the community's signed count of tickets issued, appended to the
  board; below the crowd floor nothing of the election is ever disclosed.

  voting/ballot/cast/0.2 (extends 0.1) commits an open cast until close;
  voting/election/close/0.2 (extends 0.1) reveals then tallies, after the
  ticket count under a credential roll; voting/trustees/decrypt/0.2 (extends
  0.1) refuses partials until the count reaches the floor
  (belowCrowdFloor); voting/board/read/0.3 (extends 0.2) and
  voting/board/head/0.2 (extends 0.1) publish only in hourly UTC batches
  and at close.

  vtc/elections/create/0.6 registers through register/0.5 (projection
  SHOULD for private boards), refuses a roll below the floor
  (belowCrowdFloor), cancels before voting opens below it, sends the ticket
  count after close; vtc/elections/certify/0.2 (extends 0.1) refuses while a
  committed cast is unrevealed or the ticket count is missing or below the
  floor.

- **ts, go**: Trust-task-error/0.7 and the two idempotencyKey standard codes (#1667)

Publishes trust-task-error/0.7, which extends 0.6 with idempotencyKeyReused
  and idempotencyOutcomeUnknown (SPEC §7.2 item 14, §8.3), and adds both codes to
  all four libraries. The HTTPS binding maps them to 409.

- **spec**: Add the framework 0.8.0 envelope and make it current (#1665)

Pins SPEC.md at canonical f80ffa86bcc9. The envelope adds the optional
  idempotencyKey. Specs may declare delivery and retryClass, and the build
  refuses retryClass none on a task with side effects. acl/change-role/0.1 gains
  the declarations Appendix A shows. New spec versions now target 0.8.0.



### Specifications

- **vta/dids**: Define a retiring key's hold and holdUntil, and release a removed messaging key to its holder of record alone, for decryption only (#1666)

vta/contexts/secrets/2.0 requires a holdUntil on every retiring key, but
  nothing defined its value, and DID key-role conventions 0.6 §8 called a key
  removed by a planned retirement `retired`, which 2.0 treats as withdrawn.
  That contradicted 2.0's own definition of `retiring` ("removed, or about to
  be removed") and §22.3 item 4's decryption hold, so a holder of record that
  restarted during the hold could not get back the key it is meant to keep.

  Conventions 0.6 (clarified in place, draft):
  - §8 defines the hold. A messaging key a holder of record holds stays
    `retiring` after the change that removes it, until that change's cache
    horizon. Every other key's hold ends at removal.
  - The key owner MUST record holdUntil when it publishes the removal
    (publication time + that change's horizon). Before then the planned hold is
    overlapUntil + horizon (overlapUntil for a key with no hold after removal).
    A key whose removal is unpublished is never past its hold. A later removal
    moves holdUntil, and the holder is told by the `retire` notice and keeps the
    latest value.
  - During the hold the key goes only to the holder of record, only through
    vta/contexts/secrets, for decryption only. Every other interface treats it
    as retired, and a revoked key is never released, with no exception.
  - §5.5 item 4, §10.2 phase 4, §10.3 and §22.3 item 4 follow.

## 0.16.3 — 2026-12-23


### Added

- **keys/unwrap-cek**: A custodian performs the private-key step of opening a JWE and returns the CEK (#1654)


### Specifications

- **vta/contexts/secrets/changed**: 0.2 adds a revoke phase with no decryption hold; adopted 0.2 answers it (#1660)

* spec(vta/contexts/secrets/changed): 0.2 adds a revoke phase with no decryption hold; adopted 0.2 answers it

  changed/0.1 sent a revocation for compromise as an `urgent` `retire`,
  so the holder kept the revoked keys to decrypt until `holdUntil`. A
  revoked or retired key must be refused for every use, decryption
  included.

  changed 0.2:
  - appends a `revoke` phase with a `revoke` member: the holder destroys
    the named keys at once, with no decryption hold, and fetches
    immediately; replacements published in the same change are in `add`;
  - `holdUntil` belongs to a planned `retire` only, `retire` never names
    a revoked key, and `urgent` is removed;
  - the holder fetches with
    https://trusttasks.org/spec/vta/contexts/secrets/2.0 and, after every
    fetch, destroys keys a higher `bundleVersion` no longer carries
    (2.0 producer item 7); it never fetches with 1.x;
  - a `revoke` the holder cannot verify against its key owner is
    advisory: it prompts a fetch and destroys nothing by itself;
  - possession challenges use the info string
    vta/contexts/secrets/changed/0.2;
  - a producer notifying a 0.1-only holder sends `retire` with
    `holdUntil` equal to the notice's `issuedAt`.
  No `extends`: `retire` changes meaning and a member is removed.

  adopted 0.2 (`extends: "0.1"`) appends `revoked` to `phase`: the
  holder destroyed every revoked key and loaded a bundle fetched after
  the notice that carries none of them.

  Bindings regenerated.

- **vta/contexts/secrets**: 2.0 seals the released keys to a single-use ML-KEM-1024 key (#1659)

* spec(vta/contexts/secrets): 1.2 seals the released keys to a single-use ML-KEM-1024 key

  1.1 returned a context's private keys as plaintext JSON in a signed
  response that is also the recipient's record of the release, so the keys
  reached response stores, duplicate-execution records and recorders, and
  a recorded response was only as safe as the channel's key establishment.

  1.2 follows external/credentials/issue/0.5:

  - the request carries `sealingKey`, a fresh raw ML-KEM-1024
    encapsulation key covered by the request's proof (ML-DSA proof
    required when the producer's DID lists one);
  - the response carries the keys only in `sealedSecrets`, a sealed
    transfer v3 bundle (ML-KEM-1024, HKDF-SHA384, AES-256-GCM) to that
    key with the PinnedOnly assertion; its cleartext is
    `ContextSecretsPayload` (`did`, `bundleVersion`, `secrets`), while
    `did`, `bundleVersion` and `bundleDigest` stay in the clear;
  - v3 is the only suite, so a producer floor never lowers or refuses it;
  - a retired or revoked key is never released, and a DID with no other
    key is refused with `failedPrecondition`, as keys/export-secret/0.6
    does for one key;
  - new codes `sealingKeyInvalid`, `failedPrecondition` and
    `responseTooLarge`; the response declares maxDocumentBytes 147456.

  1.1's key states, holder-of-record rule, refusal codes and
  entitlement-before-existence order are kept. No `extends`: the request
  gains a required member and the response drops `secrets`.

  The companion specs (changed/0.1, adopted/0.1) now say "1.1 or later",
  and keys/unwrap-cek/0.1 links 1.2. Bindings regenerated.

- **keys/export-secret**: 0.6 releases an mlkem1024p384 key; keys/create 0.6 creates one (#1657)

* spec(keys/export-secret): 0.6 releases an mlkem1024p384 key; keys/create 0.6 creates one

  keys/_shared/0.6 added the `mlkem1024p384` key type (JOSE HPKE-10-KE:
  ML-KEM-1024 + P-384, SHAKE256, AES-256-GCM) but no task could create or
  release one.

  - keys/create 0.6 extends 0.5 on _shared/0.6: accepts the key type.
  - keys/export-secret 0.6 extends 0.5 on _shared/0.6: returns the public
    key and the bare 32-byte seed as `u` + unpadded base64url (_shared/0.6
    §11.4), read by keyType. Release only over an end-to-end channel with
    post-quantum key establishment whose reply is sealed to a key the
    producer holds; otherwise `keys/export-secret:channelNotAccepted`.
    A 0.5 request naming the key is refused with keys:invalidArgument.
  - _shared/0.6 §1, §11.4: the version-cannot-carry-the-type case, and the
    multibase form of both halves (unreleased, edited in place).
  - keys/unwrap-cek 0.1 (unreleased): links follow export-secret 0.6; the
    sentence on keys/create updated.
  - Example key pair is draft-ietf-jose-hpke-pq-pqt-02 Appendix A.6.
  - Bindings regenerated (Rust, TS, Go, Dart).

  Not in this change: vta/dids and vta/contexts/secrets versions that admit
  the key in a DID role or a bundle; keys/show, list, import and
  set-exportability still pin _shared/0.5.

- **auth/oob/redeem**: 0.7 lets a declined login say, after approval, that the approver is not an administrator (#1656)

* spec(auth/oob/redeem): 0.7 lets a declined login say the approver is not an administrator

  A service that offers a login session to its administrators only (an
  operator console) declines an approver who is not one. With 0.6 the person
  at the browser, who has just approved on their phone, learns only that the
  request was declined, as though they had refused it themselves.

  0.7 adds an optional `reason` beside `{ "state": "declined" }`, a closed
  list with one value, `notAnAdmin` (service item 3b). It is given only for
  login, only after the approving identity has proved its DID and matched the
  number, and only for a refusal about that identity: never for a number
  mismatch, a failed carried document, an unknown DID, the person declining,
  a cancellation or any deviceEnrol request. The generic
  auth/oob:notAuthorized at prove and respond (CONVENTIONS rule 7) is
  unchanged. A failed membership re-check at redeem is answered
  `{ "state": "declined" }`, as deviceEnrol already is.

  Where `reason` may appear is stated in prose: a schema constraint on the
  other response shapes would keep 0.7 from declaring extends: "0.6".
  CONVENTIONS §6's sentence on declined reasons now names the one exception.

- **keys/_shared**: Add 0.6 with the mlkem1024p384 key type and its JWK form (#1653)

Adds keys/_shared 0.6: key type mlkem1024p384 (JOSE HPKE-10-KE, KEM
  MLKEM1024-P384, 0x0051; 32-byte seed, 1,665-byte public key) and CONVENTIONS
  section 11, which publishes it in a DID document as an AKP JWK in a JsonWebKey
  method under keyAgreement only. No multicodec exists and none is proposed. The
  identifier follows draft-ietf-jose-hpke-pq-pqt and is versioned by alg.
  Additive; consumers still pin 0.5. Bindings regenerated in all four libraries.

- Approvers sign for authentication (auth/oob/grant 0.5, respond 0.5, approve-response 0.8, task-consent/decision 0.3, vault/sign-trust-task 0.4) (#1652)

* spec: approval documents are signed for authentication (auth/oob/grant 0.5, respond 0.5, approve-response 0.8, task-consent/decision 0.3, vault/sign-trust-task 0.4)

  An approver whose identity separates its keys by role (a VTI service DID
  at key assurance level 2 or 3) lists only its attestation keys under
  assertionMethod. Those keys sign only attestation artefacts, and Trust
  Task documents are signed with the operational key, under authentication
  alone (VTI-KEY-081, VTI-KEY-087, VTI-VTA-009). The sign-in grant, the
  step-up approve-response and the task-consent decision all required an
  assertionMethod proof, so such an approver could not sign in to a
  community, enrol a device, answer a step-up or approve a parked task.

  This follows the change claim 0.4 and prove 0.6 made for the service's
  step 1 and step 2 (#1595), on the approver's side:

  - auth/oob/grant 0.5: the member's decision is signed for
    authentication by a key the issuer lists under authentication, and the
    service verifies it against that relationship. The payload is 0.4's.
    Consumer item 6.1 now excludes the approval tasks from delegated
    signing by name, in every version, because the proof purpose no longer
    separates a member's own decision from a document a starter key signs.
  - auth/oob/respond 0.5: carries grant 0.5 only, verified under
    authentication. Payloads and error codes are 0.4's.
  - auth/step-up/approve-response 0.8: the approver's proof (didSigned,
    approverSigned, every denial) is made for authentication. A delegated
    key is still never the approver's; that was never decided by purpose.
  - task-consent/decision 0.3: the decision's proof is made for
    authentication; notAnApprover still refuses a delegated key.
  - vault/sign-trust-task 0.4: the closed list of types signed for
    assertionMethod names versions (grant 0.1-0.4, approve-response
    0.1-0.7, decision 0.1-0.2, confirm/response 0.1); later versions are
    signed for authentication. 0.3 signed every version of those tasks
    for assertionMethod, which the new versions' consumers refuse, and
    omitted auth/oob/grant, whose 0.1-0.4 require assertionMethod.

  None declares extends: the relationship a proof is checked against is
  part of what a consumer checks. Every predecessor remains published, and
  a consumer may accept both. All five target framework 0.7.0.
  confirm/response is retired and gets no new version.

  The auth/oob CONVENTIONS section 5 rule 4 records the change. Text
  references were moved with fix-stale-references, except where the
  referencing text is about assertionMethod or names a value a conforming
  implementation emits: the inline step-up next steps that name
  approve-response/0.7 in expects, and the delegated-key exclusions of
  auth/authenticate 0.5 and auth/signing-key/enroll 0.4. Those are in the
  stale-references allowlist with the reason; they move with each spec's
  next version.

  Bindings regenerated in all four languages.

- **vtc/members/role/set**: 0.2 lands a demotion while the credential signer is unavailable, its role credential pending (#1650)

Under 0.1 the response carries `roleVac` whenever the subject has a member
  record and the role changed, so a community that signs through a separate
  signer (a level-2 VTC and its VTA) cannot complete any role change while that
  signer is down, demotions included: the administrator being removed keeps
  their authority for the length of the outage.

  0.2 adds `roleVacState` (`issued` | `pending`) to the response. A demotion
  (defined: confers nothing, and withdraws administrative authority or moves to
  `member`) is written at once; if the credential cannot be issued the
  community records that it is owed, answers `pending`, and issues it at the
  role the subject then holds when the signer returns, delivering it over
  credential-exchange/issue. Every other move obtains its credential before
  anything is written and is refused with the standard `unavailable` code,
  writing nothing and leaving a bound step-up unspent. A community never signs
  with another key to avoid either answer.

  The request and the error codes are 0.1's. References to role/set 0.1 items
  10 and 14 in admit, admin-remove and self-remove move to 0.2, whose items
  keep those numbers. Bindings regenerated (TS, Go, Dart, Rust).

- **vtc/elections**: Show/0.7 and list/0.6 tell administrators whether the ballot box is answering (#1649)

A community that could not reach an election's ballot box, or whose ballot box
  had lost the election, could say so only in its own logs and action list: the
  election read as registered or voting throughout, and an administrator opening
  it had no sign that its board was not being kept (VTI-VOT-051).

  vtc/elections/show/0.7 adds `ballotBox` to the response, for a caller holding
  vtc.elections.manage only: when the ballot box last answered a request about
  the election, the current outage (since, how many requests, the last error),
  when it first answered that it holds no such election, when the community last
  asked before voting opened, and under `attention` whether and why the community
  holds that it needs an administrator (registrationUnanswered,
  registrationRefused, unreachable, electionUnknown). Conformance items 9 and 10
  say what it carries and when; item 10 also says that a community never
  re-registers a lost election once voting has opened or a board head was kept
  (VTI-VOT-050).

  vtc/elections/list/0.6 adds `ballotBoxAttention` to each item, for the same
  callers, with the same reason show carries.

  Requests, error codes and every other member are unchanged; both declare
  `extends` on the previous version and target framework 0.7.0.

## 0.16.2 — 2026-12-20


### Added

- **vta/contexts/secrets**: Change notice and adoption for keys held outside the VTA (#1647)

An agent custodies the keys of DIDs that other parties operate: a mediator,
  a community node, a witness each holds working copies of its DID's
  operational and messaging keys, fetched with vta/contexts/secrets. When the
  agent changed those keys nothing told the holder, and a raise of a
  mediator's DID removed the keys it decrypted with in the same entry that
  published the new ones.

  These tasks carry the holder's side of a make-before-break change, in the
  order deliver, acknowledge, publish beside the old, switch, remove after the
  cache horizon (VTI-KEY-226 to VTI-KEY-229, VTI-VTA-063; trustoverip/
  dtgwg-vti-spec#202):

  - vta/contexts/secrets/1.1: the pull, with each key's state (staged,
    active, retiring + holdUntil), bundleVersion and bundleDigest; staged and
    retiring keys go to the DID's holder of record only. 1.0 is unchanged.
  - vta/contexts/secrets/changed/0.1: one-way notice from the key owner to
    the holder's own agent credential (never the DID being changed): phase
    deliver | switch | retire, key-id lists, holdUntil, adoptBefore, urgent,
    and one possession challenge per new key (a nonce to sign, or a value
    sealed with HPKE to a key-agreement key). No key material; confers no
    authority.
  - vta/contexts/secrets/adopted/0.1: the holder's signed acknowledgement
    (loaded | switched | retired) with the digest of the bundle loaded and a
    proof per challenge; it gates the change's next step. Error codes
    unknownChange, notHolderOfRecord, proofFailed, phaseOutOfOrder,
    bundleMismatch.

  The sealed-challenge proof for key-agreement keys is marked as the current
  proposal; the design leaves it open.

  Bindings regenerated in all four languages.



### Specifications

- DID members admit 8,192 characters and DID URLs 16,384, for post-quantum did:peer clients (#1648)

Raises the registry's DID bound (#1541) from 4,096 to 8,192 characters, and
  the DID URL bound from 8,192 to 16,384. A post-quantum client did:peer:2
  carrying Ed25519, X25519, ML-DSA-65 and ML-KEM-1024 keys and a DIDComm
  service (didcomm/v2;env=pq-hybrid) is about 5,100 characters at the
  longest; with ML-DSA-87, an X-Wing (MLKEM768-X25519) TSP key and a TSP
  service it is about 7,740. 4,096 refuses both; 8,192 admits the longest with
  about 450 to spare. A DID URL is a DID and a fragment, so its bound doubles
  too.

  CONTRIBUTING-SPECS.md "DID and DID URL members" states the new bounds, the
  did:peer:2 arithmetic behind them, and why a did:key-only member (a session
  key) may keep a smaller bound.

  Published versions are not edited. As #1541 and its family PRs did, each
  family adopts the bound in a new version that extends its predecessor (a
  loosened bound is an extension), and a family whose DID is a _shared
  definition raises it in a new _shared version that its tasks re-pin.
  Every new version is the latest of its slug and targets framework 0.7.0.

  New _shared versions: auth/_shared 0.5, auth/step-up/approver/_shared 0.3,
  git-ns/_shared 0.8, hcp/_shared 0.4, messaging/mux/_shared 0.3 (MuxDid
  8,192, proof verificationMethod 16,384), rooms/_shared 0.5.

  New task versions carrying the bound directly: acl/lift-revocation 0.2;
  auth/authenticate 0.5 (principal; sessionKey stays 4,096, a did:key),
  auth/oob/prove 0.7, auth/oob/redeem 0.6, auth/revoke-session 0.4,
  auth/signing-key/authorize 0.3 and enroll 0.4,
  auth/step-up/approver attest 0.3, invite 0.4, list 0.3, redeem/start 0.3,
  revoke 0.3; did-management/account/register 0.3; hcp/grants/fetch-request
  0.3; keys/sign-document 0.6; persona binding/get 1.2, binding/set 1.2,
  contact/put 1.4, disclosure/history 1.2, disclosure/preview 1.2,
  local/binding/set 1.2, profile/compose 1.3; rooms/keys act 0.14, changed
  0.3, label 0.3, list 0.5, profile/read 0.3, profile/write 0.3, read 0.5,
  read-marker/moved 0.3, read-marker/set 0.3, watch 0.4; rooms/owner
  group/add 0.5, group/create 0.3, group/remove 0.6, group/renew 0.4, retire
  0.2, revoke 0.3; vta/dids attest 0.2, get 0.3, resolve 0.3.

  New task versions that only re-pin a raised _shared: auth/signing-key/list
  0.3, auth/step-up/approver enroll 0.3 and redeem/finish 0.3; every latest
  git-ns task (account/list 0.4, activity/list 0.5, bridge/job 0.9,
  bridge/job/list 0.6, drift/resolve 0.6, namespace/list 0.4,
  namespace/reseat 0.6, projection/show 0.5, repo adopt 0.5, archive 0.5,
  create 0.6, list 0.4, transfer 0.5, right break-glass 0.4,
  break-glass-notice 0.4, grant 0.6, issued-by-departed 0.5, list 0.5, ratify
  0.4, revoke 0.6, view 0.8); hcp/management-client get, removal-notice and
  set 0.3; every messaging/mux task 0.3; rooms/keys/browse 0.8.

  maxDocumentBytes rises where the longest DIDs no longer fit: mux
  admin-list and connections responses and attach, event and grant requests
  8 MiB -> 16 MiB; did-management/account/register request 96 KiB -> 128 KiB;
  vta/dids/resolve request 32 KiB -> 64 KiB. keys/sign-document 0.6 restates
  its "Signer DID length" section and its 8,193-character invalid example.

  Bindings regenerated in all four languages.

- **vta/dids**: Keys held outside the VTA — key owner, holder of record, deliver first, overlap, offline last-key revoke (#1646)

A VTA mints and custodies the keys of identities it does not operate (a
  mediator, a community node, a witness, a registry), each of which signs and
  decrypts with its own copy. The conventions assumed the VTA was that party.
  On a staging deployment a raise of the VTA's own mediator removed, in the
  entry publishing the new keys, the key-agreement keys the mediator decrypted
  with, and the VTA, reaching the world through it, could not deliver the fix.

  vta/dids/_shared/0.6 (CONVENTIONS.md, extending 0.5; schemas stay at 0.5):

  - §22 (new): one key owner per identity, the only party that publishes key
    changes (vta/dids:notOwner); holders of record, evidenced by any delivery or
    export of the identity's keys; deliver, publish beside the old, switch,
    remove; online revocation must leave the holder another key per role and
    relationship, the last key only offline (VTI-KEY-182 carve-out); no online
    change strands the VTA's own transport; the interim refusal with an audited
    acknowledgeHolderBreak; advertisements stay servable.
  - §3.5 item 2: a raise retires replaced keys with overlap and carries
    post-quantum key-agreement keys, resolving the contradiction with
    VTI-KEY-147 in favour of overlap.
  - §10.2 gains phase 0 (deliver); §10.3 messaging names the holder; §21.7 item
    1 admits two changes where a held key is retired.
  - §17: heldElsewhere, wouldStrandTransport, lastKeyOfRole, notOwner,
    holderNotConfirmed, capabilityStranded (and a YAML line-join fixed).

  New versions, none declaring extends (a consumer of the earlier version would
  act without the holder gate): vta/dids/upgrade/1.5, keys/retire/1.5,
  keys/revoke/1.5, posture/set/1.1, and vta/webvh/dids/rotate-keys/1.1,
  update/1.5 (with vta/webvh:heldElsewhere and vta/webvh:wouldStrandTransport).
  All but revoke add acknowledgeHolderBreak; revoke adds no override.

  Requirements cited are proposed in trustoverip/dtgwg-vti-spec#202
  (VTI-KEY-226 – VTI-KEY-233, VTI-VTA-063, VTI-VTA-064). Stale prose
  references moved by fix-stale-references; methods/list 0.1's sample
  allowlisted. Bindings regenerated in all four languages.

- **vta/dids/attest**: Admit a DID-qualified sign-attestation grant on an initiator entry (VTI-ACL-111) (#1642)

* spec(vta/dids/attest): admit a DID-qualified sign-attestation grant on an initiator entry (VTI-ACL-111)

  The Authorization section limited the explicit, DID-qualified
  `sign-attestation` grant to an `application` entry and placed the
  capability in no role's ceiling but `application`'s and
  `administrator`'s. dtgwg-vti-spec#200 adds VTI-ACL-111 and VTI-ACL-112
  and revises Appendix C.2 so the grant may sit on an `initiator` entry as
  well: a node's service process often needs both its seal and powers only
  `initiator` carries (minting its rooms' keys, writing their credentials
  and secrets to the vault) on its one entry at its agent.

  The section now names `initiator` and `application`, cites VTI-ACL-111
  for the qualified grant and VTI-ACL-112 for the writer rule, and the
  "outside §7" note and the own-identity rationale say the same. A grant
  to a `reader` or `monitor` entry, or an unqualified grant, is still
  refused when written (VTI-ACL-031).

  Prose only, made in place: the version is `draft`, and SPEC §5.2 and
  CONTRIBUTING-SPECS.md require an editorial change to a draft's prose to
  be made within the existing version. No schema, front matter or error
  code changes; the bundle carries no prose, so its digest is unchanged.

  Depends on dtgwg-vti-spec#200.

## 0.16.1 — 2026-12-18


### Specifications

- **vtc/rooms/community/remove**: Single-administrator mode brings a removal forward on the requester's step-up (VTI-APV-025) (#1640)

* spec(vtc/rooms/community/remove): single-administrator mode brings a removal forward on the requester's step-up (VTI-APV-025)

  VTI-APV-025 is amended (trustoverip/dtgwg-vti-spec#198) so that, in
  single-administrator mode (VTI-APV-022), the requester's re-authentication
  bound to the operation (VTI-APV-015) stands in for the second party's consent
  to bring a community room's purge forward, and to lower the community's
  stated minimum. The waived consent is audited at the highest severity, and
  notices to (and cancellation by) the other eligible parties still apply.
  Communities with several administrators keep second-party consent.

  Edited in place: these versions merged in #1639 after the last release
  (trust-tasks-rs-v0.48.0) and are draft, so they have reached no library
  (CONTRIBUTING-SPECS, check-published-schemas).

  - remove/0.2: an expedited removal in single-administrator mode is brought
    forward on the requester's bound step-up (refused with the community's
    step-up refusal without one), recorded `expeditedUnder`
    `singleAdministratorMode`, audited at the highest severity, and announced as
    every expedited removal is. `graceBelowMinimum` remains for a community
    whose policy offers no expedited removal, or, outside the mode, with no
    other eligible party.
  - removal/settings/update/0.1: in single-administrator mode a lowering is put
    in force at once on the requester's bound step-up, audited at the highest
    severity; `pendingMinimum` remains for an unagreed lowering outside the mode.
  - removal/settings/show/0.1: `singleAdministratorMode` and the examples
    describe the new behaviour.
  - vtc/_shared/0.9: RemovalSchedule gains optional `expeditedUnder`
    (`agreement` | `singleAdministratorMode`); PendingMinimum's description.

- **vtc/rooms/community/remove**: 0.2 states a minimum delay and retires the room through its VTA (#1639)

* spec(vtc/rooms/community/remove): 0.2 states a minimum delay and retires the room through its VTA

  vtc/rooms/community/remove/0.1 purged at the requester's grace period,
  0 included, told no other administrator, stopped serving the room's
  identifier log and asked the VTA to delete the identity. That conflicts
  with VTI-APV-025 (a stated minimum delay, announced to and cancellable by
  every other eligible administrator), VTI-KEY-064 (deactivate, never
  retire by ceasing to publish) and VTI-VTA-021 (retire through the owner's
  VTA with rooms/owner/retire).

  - vtc/rooms/community/remove/0.2: the community states a minimum grace
    period (0 allowed, 7+ recommended) and a default. At or above the
    minimum a removal is scheduled on the requester's authority and may be
    rescheduled later freely, earlier down to the minimum counted from its
    first request. Below it, down to at once, is an expedited removal: the
    room is scheduled at the minimum and bringing it forward is parked as an
    approval action for another eligible administrator; single-administrator
    mode never shortens the minimum and is refused with the new code
    graceBelowMinimum. Every other eligible administrator is told on every
    schedule, reschedule and expedited removal. The purge retires the room
    through rooms/owner/retire first, records the outcome without holding
    the purge on it, keeps serving the log (appending a serverless
    logEntry), then deletes content; the community keeps renewing its own
    authority until the retirement is recorded.
  - vtc/rooms/community/removal/settings/{show,update}/0.1: read and change
    the minimum and default. Raising takes effect at once; a lowering
    nobody else agreed to takes effect only once the old minimum has run.
  - vtc/rooms/community/removal/cancel/0.2: any eligible administrator
    cancels; closes the notice and any open expedited request.
  - vtc/_shared/0.9 community-room: RemovalSettings, PendingMinimum,
    RemovalSchedule, RoomRetirement, RoomStatusV2, CommunityRoomV4.
  - vtc/rooms/community/get/0.7, list/0.5: response moves to CommunityRoomV4.
  - Prose links in five released drafts moved to the new versions by
    npm run fix-stale-references.

- **rooms**: Rooms/owner/retire/0.1 — the room's owner retires the room (#1638)

Ending a room is a room operation, not an identifier operation. Until now
  the only way to end a room's identifier was for the key holder's
  administrator to delete the DID, which ends nothing at the room's hosts,
  leaves the published log resolving as live or not at all, and leaves every
  agent that held the room retrying it.

  rooms/owner/retire/0.1 (new): the room's owner asks their key holder, under
  the room's own `admin` chain and its signing key as for rooms/owner/revoke,
  to end the room for good, in an order that leaves nothing half-ended:

  - record the retirement first, and act for the room in no other way from
    then on, so no credential postdates the final list;
  - sign and keep the room's final revocation list (one `room` withdrawal)
    and deliver it to every host before the identifier stops listing the key
    that verifies it;
  - deactivate the identifier as its method defines (for did:webvh a final
    log entry with `deactivated: true`), publishing it through a hosting
    service or returning it for a serverless log, whose server keeps serving
    the log as a tombstone rather than removing it;
  - end collection, watches and group state, treating the deactivated
    identifier as an answer rather than a failure to retry;
  - destroy every key held for the room, only after everything that needs
    one is kept.

  Repeats answer from the retirement record and sign nothing. Bulk
  retirement by one caller is a security signal the recipient surfaces.
  Error codes: noSigningKey, noAuthority, notDeactivatable.

- **vtc/community/requested-attributes**: 0.2 states required on every requested attribute (#1637)

vtc/_shared 0.1 defaulted RequestedAttribute.required to true. Which
  attributes a community requires is an admission rule it chooses, a
  governance value (SPEC §6.6 rule 5, decided on dtgwg-trust-tasks-spec#39).
  vtc/_shared 0.8 requires it with no default; update and show 0.2 use it.
  The 0.1 default is frozen as superseded; no default is pending any more.

  Refs trustoverip/dtgwg-trust-tasks-spec#39

- **vta/contexts/update**: 1.1 requires a context policy to state exportAllowed (#1635)

vta/_shared 0.1 defaulted ContextPolicy.exportAllowed to true, so a policy
  silent on export permitted it. Whether a context's contents may leave it is
  a governance value (SPEC §6.6 rule 5, decided on dtgwg-trust-tasks-spec#39).
  vta/_shared 0.13 requires it with no default and bounds the policy's arrays;
  update 1.1 takes its policy from 0.13.

  The governance-defaults lint gains a reviewed `governance: true` entry for a
  governance value whose name is too common for governanceMembers; 0.1's
  default is frozen. PolicyModule.enabled is recorded as not governance.

  Refs trustoverip/dtgwg-trust-tasks-spec#39

- **auth/oob**: Sign the step 1 and step 2 responses for authentication (claim 0.4, prove 0.6) (#1595)

The service's claim and prove responses were signed for assertionMethod.
  A service whose identity separates its keys by role (VTI key assurance
  level 2 or 3) holds no assertionMethod key in the process that answers
  sign-in: its attestation key is held by its agent, which signs with it
  only an artefact third parties rely on in their own right. Such a
  service could not answer sign-in at all.

  auth/oob/claim 0.4 and auth/oob/prove 0.6:
  - the service signs step 1 and step 2 with a key its DID document lists
    under authentication, for authentication, addressed to the lock key;
  - the approver verifies them against authentication, and checks that
    the response is addressed to its lock key and answers its own claim
    or prove (recipient and threadId);
  - prove 0.6 states that step 2 is evidence to the approver alone:
    identifiedAs is no attestation that the identity is a member, and a
    party relying on the grant relies on the grant's proof and on
    contextDigest, which covers step 2 as signed, proof included.

  Payloads and every response member are unchanged. Neither version
  declares extends: the relationship the response's proof is checked
  against is part of what a consumer checks. claim 0.3 and prove 0.5
  remain published; a service that can still sign for assertionMethod
  may serve them beside the new versions.

  CONVENTIONS.md section 5 rule 4 records the change and why, and its
  task table links the new versions. grant 0.4, identify 0.2 and
  provision/vta/claim 0.1 keep naming the versions they were written
  against; their entries in the stale-references allowlist say why
  (grant 0.4's contextDigest is over whichever step 2 was sent, and
  respond checks it against the stored digest, so nothing it computes
  or checks moves). Both new versions target framework 0.7.0.

  Bindings regenerated in all four languages.

## 0.16.0 — 2026-12-17


### Added

- **terms**: Add the terms/* agreement family, understanding/exchange and the proof-of-understanding ceremony (#904)

* feat(understanding): add the proof-of-understanding trust task family

  Three draft tasks and a shared schema under `understanding/*`, category
  `consent`, by which a joining party and a host reach a bilateral,
  MyTerms-style agreement whose shape is IEEE Std 7012-2025 clause 5:

  - `understanding/offer` — the joining party asks to begin an engagement;
    the host answers with a resolvable, versioned, hash-pinned `termsRef`
    (`uri`, `version`, `digestMultibase`). Where the host's DID document
    carries a `GovernanceFramework` service (VTI-KEY-052), the offer MUST
    name the same document.
  - `understanding/exchange` — the joining party answers comprehension
    questions drawn from the offered terms and the host records whether
    the answers show understanding. This gate is this framework's own; it
    is not required or addressed by 7012, whose own approach is a small
    roster (4.1).
  - `understanding/seal` — the joining party proposes an agreement
    grounded in a passed exchange; the host accepts, counters with a
    single alternative from the same roster, or refuses (7012 5.3.1 a–c),
    with no negotiation beyond that single choice (5.2.2). Acceptance is
    bound to the accepted request by id and task digest (SPEC 4.9.3) so a
    relationship credential or VAC can cite it; the accepted request's id
    serves as 5.2.3's contract identifier.

  Both `exchange` and `seal` bind the request's `issuer` to the party the
  cited offer or exchange response was addressed to (`issuerMismatch`):
  thread and document ids are correlation handles, not secrets, so without
  the binding a third party could answer or seal against someone else's
  offer and the host's record would name that party.

  Departures from 7012 are stated in `seal`'s Relationship section rather
  than left implicit: the handshake is extended to any two parties (7012
  fixes an individual as first party and an entity as second, 5.4.3); a
  host may point at a roster it authored itself rather than the neutral
  registrar 4.2 assumes; recording is a SHOULD rather than 7012's shall
  (5.2.4, 5.3.1, 5.4.4); and no location member is carried (5.4.4).



### Fixed

- **rs,build,go,go-specs,dart**: Refuse a payload that leaves out a required member whose schema admits null (#1609)

* fix(rs,build,go,go-specs,dart)!: refuse a payload that leaves out a required member whose schema admits null

  Rust, Go and Dart read a missing required nullable member as null, the same
  as an explicit null, so a payload with no did on vta/contexts/update-did 1.2
  decoded as a request to clear the DID, and re-encoded as a valid one. Each
  generator now refuses the missing key at decode: Rust reads the field
  through a required helper (deserialize_with, no default), Go gives the struct
  an UnmarshalJSON that checks the key, Dart's fromJson throws a
  FormatException. A member that admits null through a null-only oneOf/anyOf
  branch (acl/show's entry) is covered too. Field types do not change.
  TypeScript has no decode step; its docs say to validate first.



### Specifications

- **provision/vta/redeem**: 0.2 answers not-yet with a next step and 'Not mine' with a response (#1626)

0.1 answered a poll before the hand-over with the error pending, and the
  person's refusal with the error rejected. 0.2 answers a held poll with a
  trust-task-next-step naming this task (continuation resubmit, hint a
  PendingHint carrying state and holdExpiresAt as an RFC 3339 instant) and a
  refusal with a second, signed response shape { handle, state: rejected }.
  provision/vta/claim 0.1 keeps naming redeem 0.1, with an allowlist reason.

  Refs trustoverip/dtgwg-trust-tasks-spec#36
  Refs trustoverip/dtgwg-trust-tasks-spec#37

- **vtc/directory/card/publish**: 0.2 answers missing registry consent with a next step (#1632)

0.1 answered a member who had not yet consented to registry publication
  with the error consentRequired. The member can give that consent through
  vtc/members/registry-consent, so 0.2 answers with a trust-task-next-step
  naming that task (continuation resubmit) and drops the code.

  Refs trustoverip/dtgwg-trust-tasks-spec#36

- **credential-exchange/query**: 0.2 answers a consent hold with a next step (#1631)

* spec(credential-exchange/query): 0.2 answers a consent hold with a next step

  0.1 answered a query held for the holder's consent with consentRequired,
  an error whose own meaning said it was not a failure. 0.2 answers with a
  trust-task-next-step, continuation proceed, naming credential-exchange/
  present/0.2 as the continuation the holder will send on the thread, and
  adds a complete request example.

  Refs trustoverip/dtgwg-trust-tasks-spec#36

- **persona/disclosure/present**: 1.1 answers a step-up hold with a next step (#1630)

1.0 refused a presentation needing an approval it did not hold with the
  error stepUpRequired. 1.1 answers with a trust-task-next-step carrying an
  inline auth/step-up/approve-request/0.7 bound to the previewId, still
  without consuming the preview, drops the code, and adds complete examples.

  Refs trustoverip/dtgwg-trust-tasks-spec#36

- **did-management/agent-name**: Remove and update 0.2 answer a step-up hold with a next step (#1629)

0.1 answered a request that lacked operator step-up with the error
  stepUpRequired. 0.2 of each answers with a trust-task-next-step carrying an
  inline auth/step-up/approve-request/0.7 bound to the request, as vta/dids
  does, drops the code, and gives Security & Privacy the four sub-headings.

  Refs trustoverip/dtgwg-trust-tasks-spec#36

- **vta/credentials/issue**: 0.3 answers a step-up hold with a next step (#1628)

0.2 refused a request that lacked operator step-up with the error
  stepUpRequired. 0.3 answers with a trust-task-next-step carrying an inline
  auth/step-up/approve-request/0.7 bound to the request, as vta/dids does,
  checks scopeEmpty and validityTooLong first, fixes the 0.1 Type URIs its
  examples and producer item carried, and gives Security & Privacy its four
  sub-headings.

  Refs trustoverip/dtgwg-trust-tasks-spec#36

- **vault**: Proxy-login, release and sign-trust-task 0.3 answer a step-up hold with a next step (#1627)

* spec(vault): proxy-login, release and sign-trust-task 0.3 answer a step-up hold with a next step

  0.2 answered a request its policy held for a step-up with the error
  stepUpRequired, carrying a StepUpChallenge in details. 0.3 answers with a
  trust-task-next-step naming the task itself (continuation resubmit) whose
  hint is the same StepUpChallenge; the producer resubmits with stepUpProof.
  Adds the missing request and response examples, fixes sign-trust-task's
  response example type, and gives sign-trust-task the four Security &
  Privacy sub-headings.

  Refs trustoverip/dtgwg-trust-tasks-spec#36

- **auth/oob/redeem**: 0.5 answers not-yet with a next step and a decline with a response (#1625)

0.4 answered a poll before approval with the error pending, and a declined
  or cancelled request with the error declined. The first is a hold, the
  second the exchange's decision. 0.5 answers a held poll with a
  trust-task-next-step naming this task (continuation resubmit, hint a
  PendingHint carrying state and matchNumber) and a declined or cancelled
  request with a third response shape, { state }. Both codes are dropped.

  Refs trustoverip/dtgwg-trust-tasks-spec#36
  Refs trustoverip/dtgwg-trust-tasks-spec#37

- **vrc/relationships/propose**: 0.2 answers a decline as accept false, not an error (#1624)

* spec(vrc/relationships/propose): 0.2 answers a decline as accept false, not an error

  0.1 reported the counterparty's decline as the error declined. Whether to
  enter the relationship is the decision the task exists to produce, so 0.2
  drops the code; accept is true or false, relationshipDid is required only on
  acceptance, and a decline may carry a short reason. Adds examples and the
  four Security & Privacy sub-headings.

  Refs trustoverip/dtgwg-trust-tasks-spec#37

- **vtc/relationships/request**: 0.3 answers a decline as decision declined, not an error (#1623)

* spec(vtc/relationships/request): 0.3 answers a decline as decision declined, not an error

  0.2 reported the issuing member's decline as the error declined. Whether to
  vouch for the requester is the decision the task exists to produce, so 0.3
  drops the code; the response gains a required decision, vrc is required
  only when issued, and a decline may carry a short reason. Adds request and
  response examples.

  Refs trustoverip/dtgwg-trust-tasks-spec#37

- **vetting/request**: 0.2 answers a vetter's decline as decision declined, not an error (#1622)

* spec(vetting/request): 0.2 answers a vetter's decline as decision declined, not an error

  0.1 reported the vetter's choice not to take a request as the error
  declined. The choice is the decision the task exists to produce, so 0.2
  drops the code; the response gains a required decision, and requestId is
  required only when the request is accepted. The errors that say a request
  could not be considered stay.

  Refs trustoverip/dtgwg-trust-tasks-spec#37

- **vtc/groups/join**: 0.2 answers a policy refusal as outcome refused, not an error (#1621)

* spec(vtc/groups/join): 0.2 answers a policy refusal as outcome refused, not an error

  0.1 reported the groups policy's refusal of an open-group join as the error
  policyRefused. The refusal is the decision the task exists to produce, so
  0.2 drops the code and adds refused to outcome, with an example.

  Refs trustoverip/dtgwg-trust-tasks-spec#37

- **vtc/groups/leave**: 0.2 succeeds on a repeat opt-out and reports changed (#1620)

0.1 refused a repeat opt-out of a dynamic group with alreadyOptedOut. 0.2
  drops the code, answers optedOut with changed: false, adds a required changed
  to the response, and fixes the request examples' type. Leaving a static group
  one is not in stays notInGroup.

  Refs trustoverip/dtgwg-trust-tasks-spec#38

- **vault/credentials/delete**: 0.2 succeeds on a repeat of the default path and reports changed (#1619)

0.1 refused a repeat default-path delete with alreadyDeleted while force was
  already idempotent. 0.2 drops the code, adds a required changed, keeps the
  original graceUntil on a repeat, and fixes the request example's type.

  Refs trustoverip/dtgwg-trust-tasks-spec#38

- **did-management/did/delete**: 0.2 succeeds on an already-deleted slot and reports changed (#1618)

* spec(did-management/did/delete): 0.2 succeeds on an already-deleted slot and reports changed

  0.1 refused a repeat delete with alreadyDeleted. 0.2 drops the code, adds a
  required changed to the response, and forbids moving deletedAt on a repeat,
  which would extend the recovery window.

  Refs trustoverip/dtgwg-trust-tasks-spec#38

- **device/disable**: 0.2 answers a repeat with success and changed, never alreadyDisabled (#1617)

* spec(device/disable): 0.2 answers a repeat with success and changed, never alreadyDisabled

  0.1 said a retry returns the original disabledAt and also declared
  alreadyDisabled for it. 0.2 drops the code, adds a required changed to the
  response, forbids a second sync event, and gives complete examples.

  Refs trustoverip/dtgwg-trust-tasks-spec#38

- **governance/capability/enable**: 0.2 succeeds on a repeat of what is enabled and reports changed (#1616)

* spec(governance/capability/enable): 0.2 succeeds on a repeat of what is enabled and reports changed

  0.1 refused any request for an enabled capability with alreadyEnabled. 0.2
  succeeds with changed: false when the request names exactly what is
  enabled, keeps alreadyEnabled for a capability enabled differently (this
  task does not reconfigure), states consumer conformance, and gives complete
  example documents.

  Refs trustoverip/dtgwg-trust-tasks-spec#38

- **vtc/endorsements/revoke**: 0.2 succeeds on an already-revoked endorsement and reports changed (#1615)

* spec(vtc/endorsements/revoke): 0.2 succeeds on an already-revoked endorsement and reports changed

  0.1 refused a repeat with alreadyRevoked. 0.2 drops the code, returns the
  receipt of the revocation that took effect with a required changed, and adds
  request and response examples. RevocationReceipt's description in
  credentials/_shared 0.1 and 0.2, which required alreadyRevoked registry-wide,
  now defers to each family's specification and the idempotency rule.

  Refs trustoverip/dtgwg-trust-tasks-spec#38

- **vta/credentials/revoke**: 0.2 succeeds on an already-revoked credential and reports changed (#1614)

* spec(vta/credentials/revoke): 0.2 succeeds on an already-revoked credential and reports changed

  0.1 refused a repeat revocation with alreadyRevoked. Under the framework's
  idempotency rule a setting operation whose target already holds the state
  succeeds; 0.2 drops the code, adds a required changed to the response, and
  reports the original revokedAt when nothing changed.

  Refs trustoverip/dtgwg-trust-tasks-spec#38

- **auth/step-up/approve-request**: 0.7 reports a user's decline as a refusal, not an error (#1613)

* spec(auth/step-up/approve-request): 0.7 reports a user's decline as a refusal, not an error

  0.6 declared userDeclined, an error response for a request the user reviewed
  and refused. SPEC §8 puts a decision in the success response, so 0.7 drops
  the code: an immediate decline is the acknowledgement's status: refused, a
  later one an approve-response with decision: denied. 0.7 declares maxItems
  on accepts (implied by its three unique values) and no extends, since it
  removes a code. Neutral references move to 0.7; four that describe 0.5's
  inline error form keep 0.5 with an allowlist reason.

  Refs trustoverip/dtgwg-trust-tasks-spec#37

- **acl**: Make acl/update conditional on the entry's version (#1596)

An amendment is usually computed from a read, and where one member carries
  several independent things (a capabilities list holding both a narrowing and
  resource-qualified grants) the producer restates what it is not changing.
  Nothing tied the write to the state that was read, so a change made in
  between was silently undone and re-written under the amending party's name:
  a grant removed as a compromise response could come back under another
  administrator's name. The same race exists for act and approve scopes.

  - acl/_shared 0.4: AclEntry gains `version`, REQUIRED, assigned by the
    maintainer on every write by any task and never reused for a subject
    (CONVENTIONS §13). It also bounds the four request-side lists 0.3 left
    unbounded, as the bounds rule asks of a new version.
  - acl/update 0.5 (framework 0.7.0): optional `expectedVersion`; on mismatch
    `acl/update:versionConflict`, nothing written, details carrying the
    current version and entry (the vta/app-state/put pattern). Producers
    computing an amendment from a read SHOULD send it. No `extends`: a 0.4
    consumer would ignore the precondition and write unconditionally.
  - acl/show 0.4 and acl/list 0.5 (framework 0.7.0): return AclEntry 0.4, so a
    reader can name the version it read.
  - Stale references moved to the new versions; auth/oob/redeem/0.4 keeps
    acl/show/0.3 on purpose (its aclEntry pins AclEntry 0.3) and is allowlisted.
  - Regenerated the Rust, TypeScript, Go and Dart bindings.

  acl/grant is not bumped: without `extends` it would move about a hundred
  references, the example applications' pins among them, and with `extends` it
  cannot take the new list bounds. A party that wants to amend an entry it has
  just granted reads it with acl/show/0.4 first.

- **vtc/badges/claims**: Create 0.2 registers a holder-minted code by its digest, and names the digest (#1606)

claims/create 0.2 takes an optional codeDigest: the community records it in
  place of generating a code and answers no code, so the response's code is
  optional. Every code's digest is a SHA-256 multihash over its ASCII bytes,
  DigestMultibase-encoded, and redeem 0.1 names it. A digest the community
  already holds is refused with digestInUse. The 128-bit floor stays a
  requirement on whoever mints the code.

- **did-management/did**: Rollback 0.2 names the head it was decided against, and register checks an owner update extends the log (#1605)

rollback 0.2 requires expectedHeadDigestMultibase, the digest of the head entry
  the requester saw; the host refuses with headMismatch when its head differs,
  atomically with the trim, so a rollback discards exactly what its requester
  saw. Rewriting a published version is kept for key-compromise recovery and
  stated as a hazard. register 0.1 restores the retired publish task's check
  that an owner update extends the log it replaces.

- **vtc/join-requests,vtc/vetting**: Vetting checks hold of the counted set, and a repeated withdrawal matches on id, digest and sender (#1604)

manifest 0.4 says the vetting requirement is met when some set of eligible
  statements satisfies count, method floors, independence caps and commitment
  consistency together, so one more statement never fails a met requirement.
  vetting/show 0.1 reads counted, commitmentsConsistent and independenceOk of
  that set. revoke-statement 0.1 item 7 treats a notice as a repeat only when
  statementId, digest and sender all match.

- **vtc/join-requests**: A community can reject a deferred request, and the stale submit and ceremony text is corrected (#1603)

decide 0.1 may reject, never approve, a deferred request, so a maintainer has
  an exit for one as withdraw 0.1 already says. submit 0.3 no longer says every
  submission creates a pending request and cites decide for review, not the
  retired approve. The member-onboarding ceremony's supplement note no longer
  says deferred has no exit, and records that a submit/0.3 version waits on
  trustoverip/dtgwg-trust-tasks-spec#52.

- **acl**: Bound an amendment by its delegatedBy granter, and suspend an entry queued for review (#1602)

acl/update 0.4 item 5 also bounds the amended entry by the entry's delegatedBy
  granter; an amendment beyond it is refused with delegationExceedsGranter or
  re-delegates the entry to the amending party. acl/grant 0.4 item 9 and
  CONVENTIONS section 9 agree that an entry queued for review authorizes nothing
  until reviewed.

- **vtc/members**: Removal ends the access-control entry and keeps the last role assigner (#1601)

admin-remove and self-remove now end the removed member's access-control
  entry and apply role/set item 10 first, refusing with lastRoleAssigner when the
  removal would leave no live holder of vtc.roles.assign, or fewer than the
  consent threshold. make-membership's removed-member example no longer says an
  entry survives removal.

- **task-consent/request**: Refuse a pending task whose approval threshold cannot be met (#1600)

An executor counts the currently enrolled members of approverSet, leaving out
  the requester under excludeRequester, before raising any request. If that is
  below minApprovals it raises none and refuses the pending task as it would a
  policy deny. While a request is pending it ends the task if enrolment shrinks
  below the threshold. Prose only; no schema change.

## 0.15.0 — 2026-12-17


### Added

- **rs, ts, go, dart**: A proof may be a proof set, in all four libraries (SPEC §4.7.4) (#1587)

Lands on main the change reviewed and merged as #1586, which merged into
  framework-spec/bump after #1584 had already been squashed into main, so it
  never reached main. Cherry-picked unchanged from 67fcefe20.

- **vta/dids/posture/set**: One cryptographic posture per identity: classical, hybrid or pq (#1581)

An identity declares one cryptographic posture, and the VTA derives from it
  the post-quantum keys it publishes, the document entries that advertise them
  and what it refuses. This replaces per-key choices (update 1.3/1.4 members,
  keys/add per algorithm, per-service accept edits) that clients, templates and
  VTAs each made, and that other parties each read differently.



### Documentation

- **spec**: Regenerate SPEC.md from the canonical spec at d824927a7456 (#1584)

* docs(spec): regenerate SPEC.md from the canonical spec at d824927a7456

  Moves the canonical framework specification pin in `scripts/framework-spec-source.json` from
  `26597aabe140` to `d824927a7456` (canonical `main`) and regenerates SPEC.md from it.

  Canonical changes in this range: https://github.com/trustoverip/dtgwg-trust-tasks-spec/compare/26597aabe1406b9ed8035ff264cc6eadef6149f8...d824927a74569674a4489208279ff2600bc1fc50

  Review the SPEC.md diff as the text trusttasks.org will serve once this merges. If the
  registry build fails on a `/SPEC.md#…` link, update the link or add the old anchor to
  `scripts/framework-spec-legacy-anchors.json` on this branch, then run
  `npm run generate-framework-spec` and commit the result.

  Opened by .github/workflows/framework-spec-bump.yml.



### Specifications

- **vta/contexts/secrets**: Carry the post-quantum key types, and the mlkem768x25519 seed's exported form (#1597)

* spec(vta/contexts/secrets): carry the post-quantum key types, and the mlkem768x25519 seed's exported form

  vta/contexts/secrets/1.0's keyType listed ed25519, x25519 and p256 only, so a
  service operating an identity with ML-DSA, ML-KEM-1024 or the TSP
  MLKEM768-X25519 key could not be handed them. The enum gains mldsa44/65/87,
  mlkem1024 and mlkem768x25519 (appended values, in place).

  keys/_shared/0.5 §10.4 defined no exported form for the MLKEM768-X25519 seed,
  since no multicodec names it. It is released as the bare 32-byte seed under
  base64url (multibase u) with keyType beside it, selected by keyType and never
  by prefix. A later version moves to a registered seed codec, as §10.1's
  public key does.

- **keys**: Keys/_shared 0.5 history notes 0.4 §9's withdrawal by #1578 (#1583)
- **messaging/account**: Per-account requirePq opt-in for post-quantum protection (#1580)

Adds requirePq (boolean, default false) to messaging/account add, update,
  get and list 0.3 through messaging/_shared/0.5. While it is on, the
  mediator refuses messages for the account that it classifies as classical
  or unencrypted (monitor/event 0.4 rule 11) and sends the sender a DIDComm
  problem report e.p.trust.crypto.pq-required. An unclassifiable message
  (HPKE TSP to a VID with several encryption keys) is not refused. The
  account's own controller may always set or clear it. update and add 0.3
  declare no extends, so a mediator that ignores requirePq refuses the
  request rather than silently leaving the account unprotected. list 0.3
  bounds cursor at 1024.

- **external/credentials/issue**: Seal to a key the request carries, never a published one (#1578)

* spec(external/credentials/issue): seal to a key the request carries, never a published one

  issue 0.5 (draft, unreleased) took its version 3 sealing key from an
  MlKem1024SealedTransferKey2026 method the caller's DID document published.
  A published key of that type tells everyone who resolves the DID that it
  receives sealed transfers, is one long-lived key every answer is sealed to,
  and must be delivered to whatever opens the answers. None of that is needed:
  the caller is always the party asking.

  - issue 0.5: a required `sealingKey` payload member, the raw ML-KEM-1024
    encapsulation key, fresh per request and covered by the request's proof.
    The custodian checks it first (length, FIPS 203 encapsulation key check,
    `sealingKeyInvalid`), seals version 3 to it alone, never to a DID-published
    key and never version 2 or 1. When the caller's DID lists an ML-DSA
    authentication key, the request's proof is made by one. The consumer keeps
    the decapsulation key in memory for one request (forward secrecy) and the
    same key across a retry of the same document.
  - vta/webvh/dids/update 1.4 (draft, unreleased): drop `mlKem1024SealingKey`
    and its response members; an agent may list no X-Wing keys.
  - keys/_shared/0.4: remove CONVENTIONS §9 (unreleased); §7.4 stays.

  Drafts not yet in a released library, so edited in place.

- **vta/webvh/dids/update**: Let an agent offer the version 3 sealing key alone (#1577)

Version 2's post-quantum half is ML-KEM-768, which is not a CNSA 2.0
  parameter set; version 3's ML-KEM-1024 is, and a sender that seals to
  DID-published keys already prefers a version 3 key. An agent may
  therefore decline to list X-Wing keys at all: it refuses
  xwingKeyAgreement: true with the new xwingKeyNotOffered code and still
  serves false, which removes any X-Wing method, a derived one included.

- **keys**: Post-quantum sealing keys no classical secret determines (#1575)

The X-Wing key of keys/_shared CONVENTIONS §7, as vta/webvh/dids/update
  1.2 and 1.3 derive it, is computed from the DID's X25519 key-agreement
  secret. That secret's public key is published beside it, and a quantum
  adversary recovers the secret from it - and with it the X-Wing key - so a
  v2 bundle sealed to such a key is no safer than a v1 one.

  - keys/_shared CONVENTIONS §7.4 (0.2 and 0.4, in place): a sealing key
    MUST NOT be computable from a secret whose public key is classical.
  - keys/_shared/0.4 CONVENTIONS §9: MlKem1024SealedTransferKey2026, an
    ML-KEM-1024 key for sealed transfer v3, apart from the §8 DIDComm key
    (raw key, no multicodec prefix, listed after every X25519 and §8 method).
  - vta/webvh/dids/update/1.4: every post-quantum key is minted by the agent,
    never derived; xwingKeyAgreement replaces a derived X-Wing key;
    mlKem1024SealingKey lists the v3 key; derivedXWingKey and
    sealingKeyNotHeld. It does not extend 1.3, whose xwingKeyAgreement
    derives the key this version withdraws.
  - external/credentials/issue/0.5: seal v3 to a published ML-KEM-1024
    sealed-transfer key ahead of X-Wing and X25519; a caller that publishes
    one refuses anything else.

  Libraries regenerated.
