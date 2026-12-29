# Changelog — `trust_tasks`

All notable changes to the Dart bindings package.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
The package versions over **its own API** — what a consumer compiles against —
not over `SPEC.md`. Below 1.0 a breaking change bumps the leading non-zero
component.

Publishing is triggered by the `trust-tasks-dart-v<version>` tag, because
pub.dev only accepts an automated publish from a tag-triggered workflow. See
`RELEASING.md`.

Entries before 0.9.0 are in [`CHANGELOG-archive.md`](https://github.com/trustoverip/dtgwg-trust-tasks-tf/blob/main/trust-tasks-dart/CHANGELOG-archive.md),
kept out of the package: pub.dev refuses a `CHANGELOG.md` over 256 KiB.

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

## 0.14.22 — 2026-12-16


### Added

- **keys/sign-http-message**: RFC 9421 HTTP message signatures from a custodian-held key (#1574)

Adds keys/sign-http-message/0.1. A producer sends the covered components
  of an HTTP message, each one's identifier and its canonicalised value, and
  the few signature parameters it may choose (label, keyid, nonce, tag,
  lifetime). The custodian checks every component, writes created, expires,
  alg and by default keyid itself, builds the RFC 9421 signature base, signs
  it and returns the Signature-Input and Signature members. The custodian
  signs nothing but a base it built, so the task is not a general oracle,
  and it sees the origin a signature is for.

  - The algorithm comes from the key type: ed25519 -> ed25519,
    p256 -> ecdsa-p256-sha256 (r || s). ML-DSA keys are refused because the
    HTTP Signature Algorithms registry names no ML-DSA algorithm, and x25519
    keys are always refused.
  - Every signature must cover @authority or @target-uri, so it names its
    origin. A custodian may restrict keys to origins, tags and message types.
  - The content is covered by Content-Digest (RFC 9530): sha-256 or sha-512
    only, checked for shape. The content never travels.
  - The worked example is real. It is Ed25519 with RFC 9421's
    test-key-ed25519 over the RFC's test request, so an implementation
    reproduces it byte for byte.

  device/_shared/0.2 Capability gains signHttpMessage, appended.

## 0.14.21 — 2026-12-15


### Added

- **vta/dids/attest**: Sign an attestation artefact as a key-role identity, with every attestation key as a proof set (#1568)

* feat(vta/dids/attest): sign an attestation artefact as a key-role identity, with every attestation key as a proof set

  A new task, vta/dids/attest/0.1: a caller entitled to a key-role
  identity's seal sends an unsigned credential or status list and the kind
  it says it is; the VTA parses it as an attestation artefact of that kind
  issued by that identity (VTI-KEY-080, VTI-KEY-082), refuses anything
  else, signs it with every active attestation key under the cryptosuite
  each key's algorithm decides, attaches the proofs as a proof set
  (VTI-KEY-103), and records what it signed, for whom and under which
  authority (VTI-VTA-006) before returning it.

  This is the constrained operation VTI-VTA-009 and VTI-KEY-111 require:
  a VTC or VTN whose attestation keys its VTA holds obtains its
  credentials and status lists through it, and a VTA's own issuance at
  level 2 and 3 follows the same rules. It is gated by the
  sign-attestation capability, registered in the VTI specification's
  Appendix C.2 by a companion change.

  The caller names no key and no cryptosuite, so it can neither obtain an
  artefact missing the post-quantum proof VTI-KEY-222 verifiers require
  nor a lone proof to strip from a set. A level-1 identity is refused
  (vta/dids:notKeyRoleIdentity). Five task-specific codes are added:
  notAttestationArtefact, issuerMismatch, proofPresent, noAttestationKey
  and keyUnavailable.

  ecdsa-jcs-2019 (W3C Data Integrity ECDSA Cryptosuites, for a p256
  attestation key) joins the casing allowlist's external values.

  TS, Go and Dart bindings regenerated; the Rust codegen emits no module
  for a spec outside the prebuilt list.



### Specifications

- **device**: Register signAttestation in Capability, appended (#1571)

device/_shared/0.2's Capability gains signAttestation, appended after
  credentialPresent so no existing value moves. It is the capability
  vta/dids/attest/0.1 is gated by (VTI Appendix C.2 sign-attestation):
  signing an attestation artefact as a key-role identity the agent holds,
  with every active attestation key, through that task only. Without it a
  device listing carries the capability under ext.

  A released shared schema may gain an appended enum value in place, as
  pcsVoter (#835) and credentialPresent (#871) did, so the component keeps
  its version. All four libraries regenerated.

- **vta/webvh/dids/update**: 1.3 lists an ML-KEM-1024 key-agreement key and the hybrid post-quantum DIDComm profile (#1570)

An existing did:webvh identity gains post-quantum DIDComm in a new entry of
  the same log: mlKem1024KeyAgreement asks the agent to mint and hold an
  ML-KEM-1024 key-agreement key (keys/_shared/0.4 §8), listed after every
  X25519 method; pqHybridDidcomm adds didcomm/v2;env=pq-hybrid to every
  DIDCommMessaging accept list. Removing the last ML-KEM key also removes
  the profile in the same entry (vta/dids/_shared/0.4 §14 item 8). New
  errors mlKemKeyNotHeld and pqHybridKeyUnavailable.

- **vta/webvh/dids/update**: 1.2 lists or removes a derived X-Wing key-agreement key (#1569)

`external/credentials/issue/0.4` seals post-quantum sealed transfer v2 to an
  `XWingKeyAgreementKey2026` method in the recipient's DID document
  (keys/_shared/0.2 CONVENTIONS §7), but a did:webvh created without one has no
  way to gain it except a whole replacement document carrying a key the caller
  computed — a key a sender then seals to, chosen by someone other than its
  holder.

  1.2 adds `xwingKeyAgreement` (boolean). `true` lists the key the agent derives
  from the DID's X25519 key-agreement secret, so every holder of that secret
  opens what is sealed to it and no new secret is stored or delivered; `false`
  removes every X-Wing method. The derivation is fixed here, with a test vector:
  DeriveKeyPair of the HPKE X-Wing KEM (0x647a) over
  SHA-256("vta-sealed-transfer/v2/kem-from-x25519-ka" || 0x00 || sk_x25519).

  The method goes under `keyAgreement` after every X25519 method: it has no
  multicodec prefix, so a DIDComm or TSP stack that takes the first entry
  decoding as X25519 could otherwise read it as one. The term is defined in
  `@context`. A supplied document's X-Wing method must be the derived key. An
  agent that replaces the X25519 key re-derives the X-Wing one in the same
  entry. New code `xwingKeyUnavailable`; the response reports
  `xwingKeyAgreement`. Only adds, so 1.2 extends 1.1. TS, Go and Dart
  regenerated; vta/webvh/* is consumer-side only in Rust.

- **messaging**: Classify HPKE-sealed TSP by the receiver's key; count only transit in stats/show 0.2 (#1567)

monitor/event 0.4 rule 11 called every sealed TSP message classical, but
  TSP Rev 3 has a post-quantum HPKE KEM (MLKEM768-X25519). Its ciphertext
  code is shared with X25519 and only the encapsulated key's length
  differs, which a receiver splits by its own key type; so the mediator
  classifies an HPKE-sealed TSP message by the KEM of the key that opens
  it (its own, or the receiver VID's published encryption key), and omits
  the class when it cannot resolve it. Sealed-box TSP stays classical,
  plaintext-payload TSP unencrypted.

  stats/show 0.2 totals.receivedByEnvelope now counts only the messages
  the mediator accepted for another party (stored or relayed onwards). A
  console's own polling and other traffic to the mediator diluted the
  share; a mediator MAY report its own traffic under ext. The sum is no
  longer said to be bounded by receivedCount, which counts stored
  messages only.

  Prose and descriptions only; no schema shape changes. Bindings
  regenerated.

- **messaging**: Monitor/subscribe 0.3 opts in to monitor/event 0.4 batches (#1566)

Consumers dispatch monitor batches on their exact Type URI (the TDK's
  decode_monitor_event and the JS plugin return nothing for an unknown
  one), and the mediator binds the event version to the subscribe version:
  subscribe 0.1 -> event 0.2, subscribe 0.2 -> event 0.3. Event 0.4 (#1564)
  therefore needs a subscribe version that asks for it, or every shipped
  console would silently drop every batch.

  messaging/monitor/subscribe 0.3 (extends 0.2): same request and response
  as 0.2. Consumer rule 6 binds subscribe 0.3 -> event 0.4 and requires a
  mediator to keep sending 0.3 batches to 0.2 subscriptions and 0.2 batches
  to 0.1 subscriptions. Producer rule 6: a 0.3 subscriber also reads 0.3
  batches, since a 0.2-only mediator serves its request as 0.2.

  Adds `filter.envelopes` (EnvelopeProtection[]): `_shared/0.4` (unreleased)
  gains MonitorFilter = the 0.3 filter plus `envelopes`. ["classical",
  "unencrypted"] watches for downgrades; unclassified events never match.
  The four carried arrays keep no maxItems, since extends cannot narrow a
  bound; their schema-bounds baseline entries move from _shared/0.3 to 0.4.

  monitor/event 0.4 prose: sent only to subscriptions opened or last
  renewed with subscribe 0.3; drops the claim that older subscribers read
  0.4 batches.

  Regenerates the Rust, TypeScript, Go and Dart bindings.

- **messaging**: Report post-quantum envelope protection (monitor/event 0.4, stats/show 0.2) (#1564)

A mediator can classify every DIDComm v2 envelope it handles without
  decrypting it, from the JWE protected-header `alg`: hybrid ML-KEM + ECDH
  algorithms (ECDH-ES/1PU+MLKEM768/1024+A256KW) or classical ECDH. These
  versions let it report that, so a console can show per-message PQC status
  and a running PQC share.

  messaging/_shared/0.4/mediator-ops (new): EnvelopeProtection
  (pqHybrid | classical | unencrypted; absence = unknown), PqKem
  (mlkem768 | mlkem1024), EnvelopeCounts, PqKemCounts, and MonitorEvent
  = the 0.3 MonitorEvent plus optional `envelope` and `pqKem`. Every other
  shape stays in _shared/0.3 and is referenced, not copied.

  messaging/monitor/event 0.4 (extends 0.3): `events` items gain `envelope`
  and `pqKem`, set on `received` and, where known, on the message's later
  events; always the message as it arrived. Weakest layer wins across the
  envelope addressed to the mediator and any JWE it relays. No opt-in, so
  monitor/subscribe is unchanged; 0.2/0.3 subscribers route 0.4 batches.

  messaging/stats/show 0.2 (extends 0.1): `totals.receivedByEnvelope`
  (EnvelopeCounts), `totals.receivedByPqKem` (PqKemCounts), and
  `postQuantum` {supported, kems, advertised, acceptProfile}.

  Regenerates the Rust, TypeScript, Go and Dart bindings.

## 0.14.20 — 2026-12-15


### Specifications

- **sealed-transfer**: V3 recipients over ML-KEM-1024 (mlKem1024Key) (#1558)

New versions let a recipient ask for sealed transfer v3: ML-KEM-1024 / HKDF-SHA384 / AES-256-GCM (CNSA 2.0 parameter sets), info `vta-sealed-transfer/v3`, carried as a 1568-byte `mlKem1024Key`:

  - provision/integration 0.5
  - vta/attestation/mnemonic-export 1.3
  - keys/import-wrapping-key 0.3
  - vtc/storage/credentials/recipient 0.4

  A key that fails to decode is an error, never a fallback; a request with both `kemKey` and `mlKem1024Key` is refused (enforced by the provision/integration 0.5 schema; prose-only in mnemonic-export 1.3, which extends 1.2). Published versions are untouched. All four bindings regenerated; `npm run check` passes.

- **vta/dids**: Keys/retire 1.3 and keys/revoke 1.3 name ML-KEM keys (#1562)

#1553 moved the key-role tasks to vta/dids/_shared/0.4 but left
  keys/retire and keys/revoke at 1.2 on 0.3, whose KeyType has no
  mlkem768 or mlkem1024. This adds the versions that close that gap.

  - keys/retire 1.3 and keys/revoke 1.3 reference vta/dids/_shared/0.4
    and keys/_shared/0.4, extend 1.2, and can name and report ML-KEM keys.
  - A revoked ML-KEM key's replacement is an ML-KEM key of the same or a
    higher parameter set (mlkem1024 for mlkem1024; mlkem768 or mlkem1024
    for mlkem768); x25519 and ML-KEM never replace each other
    (unsupportedKeyType). CONVENTIONS 0.4 §14 item 7, §9.3.
  - A change that leaves no ML-KEM key under keyAgreement removes any
    post-quantum key-agreement advertisement (for example an accept entry
    on the messaging service) in the same version (§14 item 8).
  - keys/rotate 1.3 (draft, unreleased): drop the autoRetire: false
    refusal for ML-KEM rotations and the rotate-instead-of-revoke rule;
    completion and abort go to retire 1.3, compromise to revoke 1.3.
  - retire 1.2 / revoke 1.2 keep refusing ML-KEM keys with
    vta/dids:unsupportedKeyType (§14 item 6).
  - CONVENTIONS 0.4 intro and task list name retire 1.3 and revoke 1.3.

  Bindings regenerated in TypeScript, Go and Dart (the Rust prebuilt list
  does not carry these modules).

- **keys**: ML-KEM-768 and ML-KEM-1024 key types, messaging role and Multikey publication rule (#1553)

* spec(keys): ML-KEM-768 and ML-KEM-1024 key types, messaging role and Multikey publication rule

  `KeyType` gains `mlkem768` and `mlkem1024`, appended at the end of the
  enumeration. Public keys are multicodec `mlkem-768-pub` (0x120c) and
  `mlkem-1024-pub` (0x120d); private keys `mlkem-768-priv` (0x1314) and
  `mlkem-1024-priv` (0x1315), all still draft. ML-KEM-1024 is the parameter
  set CNSA 2.0 requires; ML-KEM-768 is published beside it for transition.

  New shared versions (published ones are not edited):

  - `keys/_shared/0.4`: `key-record` with the two key types. CONVENTIONS.md
    §8 publishes an ML-KEM key as a `Multikey` under `keyAgreement` only, and
    makes a decode or length failure an error: a sender never falls back to
    X25519 or to the other parameter set.
  - `vta/dids/_shared/0.4`: `key-roles` re-pinned; CONVENTIONS.md §2.2 admits
    `mlkem1024` and `mlkem768` for the messaging role beside `x25519`.
  - `vta/_shared/0.12`: `did-template` with both appended to the `algorithms`
    lists.

  New task versions, only those whose wire carries a key type, each extending
  its predecessor:

  - keys: create 0.4, import 0.5, list 0.5, show 0.4, set-exportability 0.4,
    export-secret 0.4. sign, sign-jws and sign-document name no KEM key.
  - vta/dids: create 1.4, keys/add 1.4, keys/list 1.2, keys/rotate 1.3,
    recover 1.4, update 1.3, upgrade 1.3. keys/retire and keys/revoke stay at
    1.2 until a VTA handles a version that names a KEM key.
  - vta/did-templates: create, get, list, update 3.4.

  keys/create 0.4 and vta/dids/keys/add 1.4 carry ML-KEM examples and
  invalid-example fixtures rejecting `mlkem512` and a mis-cased name.

  Bindings regenerated in all four languages.

## 0.14.19 — 2026-12-13


### Added

- **acl**: Add acl/lift-revocation, and subjectRevoked in acl/grant 0.4, acl/update 0.4 and acl/swap-key 0.2 (#1554)

* feat(acl): add acl/lift-revocation, and subjectRevoked in acl/grant 0.4, acl/update 0.4 and acl/swap-key 0.2

  A maintainer that revoked a subject kept no record of it, so a revoked key
  could be granted again, rotated onto, or written as a hand-off's successor.
  This has happened at a VTA. The VTI specification now has maintainers keep a
  revocation record (VTI-ACL-083 - 089, trustoverip/dtgwg-vti-spec#186). These
  versions carry the refusal and the lift on the wire.

  - acl/grant 0.4, acl/update 0.4 and acl/swap-key 0.2 each add one error
    code, subjectRevoked. A maintainer that keeps revocation records returns
    it for a write that would give a revoked subject authority within its
    revoked scope. Each version extends its predecessor (no member changes,
    every error code kept). The older versions stay.
  - acl/lift-revocation 0.1 is new. It is the only way to remove a record: an
    administrator whose act scope covers the whole record, never the subject,
    audited before the commit. It writes no entry. noRevocationRecord does
    not reveal records outside the caller's scope.

  All four libraries regenerated.

## 0.14.18 — 2026-12-12


### Specifications

- Admit 4,096-character DIDs in vta/dids, persona, did-management, auth, vtc recipient and rooms (#1552)

* spec(vta/dids): get and resolve take a DID of up to 4,096 characters

  Applies the registry's DID bound (#1541) to vta/dids/get and
  vta/dids/resolve, so an ML-DSA-65 or ML-DSA-87 did:key (up to 3,552
  characters) can be summarised or resolved.

  - vta/dids/get 0.2: request `did` maxLength 2,048 -> 4,096.
  - vta/dids/resolve 0.2: request `did` maxLength 2,048 -> 4,096 (still a
    DID, not a DID URL); maxDocumentBytes.request 8,192 -> 32,768, since a
    request from an ML-DSA-87 did:key issuer carries that DID, its proof's
    DID URL and an ML-DSA-87 signature beside the DID to resolve.

  Both declare extends 0.1: each change only loosens a bound.

  Bindings regenerated in all four languages.

- **git-ns**: Signing DIDs admit 4,096 characters (git-ns/_shared 0.7) (#1544)

git-ns/_shared/0.7 raises Did from 2,048 to 4,096 characters, so an
  ML-DSA-65 or ML-DSA-87 did:key fits. 21 git-ns tasks whose wire reaches Did
  get a new version re-pinned to it. Fourteen declare extends on their
  predecessor. Seven do not, because as the latest versions they now declare
  the cursor or array bounds the schema-bounds baseline excused in their
  predecessors, and that narrows the schema. The response examples that
  carried an older version's Type URI now name their own version, which
  clears 14 spec-examples baseline entries.

  Bindings regenerated in all four languages.

- **hcp**: Management Client keys and a site peer DID admit 4,096-character DIDs (#1543)

A DID member admits 4,096 characters (CONTRIBUTING-SPECS.md "DID and DID
  URL members", #1541), so an ML-DSA-65 or ML-DSA-87 did:key (up to 3,552)
  fits. Published versions are not edited; new ones:

  - hcp/_shared/0.3 management-client-key: `Did` 2,048 -> 4,096; every
    other definition unchanged from 0.2.
  - hcp/management-client/get, set and removal-notice 0.2: re-pin
    hcp/_shared/0.3; set's primaryOnly and fixedByProvider
    `details.current` admit 4,096 too.
  - hcp/grants/fetch-request 0.2: `sitePeerDid` 2,048 -> 4,096.

  Each declares `extends` its 0.1: a larger maximum only loosens a bound.
  HCP defines neither a Management Client object nor this operation, so
  no hcp-drift mapping or allowlist entry is involved.

  Bindings regenerated in all four languages.

- **messaging/mux**: A mux DID admits 4,096 characters and a proof's verificationMethod 8,192 (#1542)

Applies the registry's DID bound (#1541) to the mux family.

  messaging/mux/_shared/0.2 raises MuxDid from 2,048 to 4,096 characters
  and MuxDataIntegrityProof.verificationMethod, a DID URL, from 2,048 to
  8,192, so an ML-DSA-65 or ML-DSA-87 did:key (up to 3,552 characters; its
  DID URL repeats the key, about 7,100) fits. Every other definition is
  0.1's.

  New task versions, each re-pinned to _shared/0.2 and declaring
  extends 0.1: admin-list, admin-revoke, admin-revoke-all, attach,
  connections, detach, event, grant, list, notice, revoke, revoke-all and
  update 0.2. ack names no DID and is not bumped.

  maxDocumentBytes rises to 8 MiB where the longest DIDs no longer fit the
  0.1 bound: admin-list and connections responses, and event, attach and
  grant requests. Their rationales say how.

  Bindings regenerated in all four languages.

- **keys**: Keys/sign-document 0.5 admits ML-DSA-65 and ML-DSA-87 did:key signers (#1539)

keys/sign-document 0.5 extends 0.4 and raises the signer DID bound
  (`$defs/Did`, used only by the response's `signerDid`) from 2,048 to 4,096
  characters, so a document can be signed as the did:key of every key type
  the keys family defines. 0.4 refused an ML-DSA-65 or ML-DSA-87 did:key
  signer with failedPrecondition; 0.5 drops that refusal and keeps the one
  for a signer DID longer than the new bound.

  Greatest did:key length per keys family key type (did:key:z + base58btc of
  a two-byte multicodec varint and the public key, all 0xff bytes):
  ed25519 56, x25519 56, p256 (compressed) 57, mldsa44 1,804,
  mldsa65 2,678, mldsa87 3,552. 4,096 admits ML-DSA-87 with 544 characters
  to spare and keeps the member bounded.

  A larger maxLength only loosens a bound, so 0.5 declares extends: "0.4".
  Everything else (request, cryptosuites, proof, error codes, document
  size bounds) is 0.4's; the maxDocumentBytes rationale notes the extra
  did:key bytes still fit within the response bound. 0.4 is superseded by
  0.5 through the lifecycle rule. A new invalid example refuses a 4,097
  character signerDid.

  Bindings regenerated in all four languages.

## 0.14.17 — 2026-12-12


### Specifications

- **keys**: Declare keys:invalidArgument on the 0.2 tasks that already require it (#1537)

revoke/0.2, show/0.2, show/0.3, export-secret/0.2, export-secret/0.3,
  set-exportability/0.2, set-exportability/0.3 and sign-csr/0.2 all require
  keys:invalidArgument for a DID URL keyId sent with keyOwner (category
  conventions 6.3 item 3, restated in each Changes from 0.1) but none
  declared it, which conventions 1 requires. Declare it, state the consumer
  requirement (marked as added after first publication), and list it among
  the failures. Additive, in place, as in #1528.

- **keys**: Keys/sign-document 0.4 signs with mldsa44-jcs-2024 and mldsa65-jcs-2024; vta/dids/keys/add 1.3 declares the family codes it reaches (#1538)

* spec(keys): keys/sign-document 0.4 signs with mldsa44-jcs-2024 and mldsa65-jcs-2024; vta/dids/keys/add 1.3 declares the family codes it reaches

  keys/sign-document 0.4 succeeds 0.3 and admits the two ML-DSA suites W3C
  Quantum-Resistant Cryptosuites defines, beside 0.3's eddsa-jcs-2022 and
  mldsa87-jcs-2024:

  - mldsa44-jcs-2024 for an mldsa44 key: ML-DSA-44 over the JCS hash data with
    SHA-256 (64 bytes);
  - mldsa65-jcs-2024 for an mldsa65 key: ML-DSA-65 with SHA-384 (96 bytes).

  Both write proofValue base64url without padding (`u`), as the draft's
  DataIntegrityProof section requires for its suites. eddsa-jcs-2022 and
  mldsa87-jcs-2024 keep base58btc (`z`). The encoding is written per suite: the
  proofValue pattern admits either base, and an if/then/else on Proof ties `u`
  to the two W3C ML-DSA suites and `z` to the other two, so a proof in the wrong
  base fails the response schema. The key still decides the suite, the request
  is 0.3's, and 0.3's refusal of a signer DID longer than 2,048 characters stays
  (an ML-DSA-44 did:key fits; ML-DSA-65 and ML-DSA-87 ones do not). No RDFC
  suite is admitted.

  0.3 declined mldsa44 because it fixed every proofValue as base58btc. VTA
  key-role identities need a proof from each ML-DSA attestation key a DID
  publishes (VTI-KEY-222), and TDK 0.10.2 (affinidi-tdk-rs #1231) emits the W3C `u`
  encoding, so 0.4 admits them as the draft defines them.

  0.4 does not declare extends: "0.3". Widening the proofValue pattern and adding
  the if/then/else are not additions the declared-extension rule admits (the
  build refuses the declaration). References to keys/sign-document 0.2 and 0.3
  in keys/sign-jws 0.3 and six vtc/* specs were moved to 0.4 with
  `npm run fix-stale-references`. The casing allowlist names the two suite
  identifiers as W3C Quantum-Resistant Cryptosuites values.

  vta/dids/keys/add 1.3 extends 1.2 and declares the two family codes 1.2 could
  reach but did not declare (CONVENTIONS.md §17): vta/dids:methodNotEligible,
  for a held identity whose method has no eligible profile, and
  vta/dids:assuranceLevelMismatch, for an addition that would render a level-3
  identity at a lower level. Its conformance items say when each is sent. The
  payload schema is 1.2's. vta/dids/update 1.2 and vta/dids/upgrade 1.2 already
  declare both codes and are unchanged.

  Bindings regenerated in all four languages.

## 0.14.16 — 2026-12-11


### Specifications

- **keys**: ML-DSA-87 key type and JOSE algorithm, and keys/sign-document 0.3 with mldsa87-jcs-2024 (#1531)

* spec(keys): ML-DSA-87 key type and JOSE algorithm, beside ML-DSA-44 and ML-DSA-65

  `KeyType` gains `mldsa87` and `SignAlgorithm` gains `ML-DSA-87`, each appended
  at the end of its enumeration. The basis is RFC 9964, which registers the JOSE
  algorithm `ML-DSA-87` and the JWK key type `AKP`, and the multicodec table's
  `mldsa-87-pub` (0x1212) and `mldsa-87-priv-seed` (0x131c), both still draft.

  W3C Quantum-Resistant Cryptosuites defines no ML-DSA-87 cryptosuite and Trust
  Spanning Protocol defines no ML-DSA-87 binding. This change invents neither:
  the prose that names the ML-DSA-44 suites and the TSP ML-DSA-65 requirement
  says so, and that an `mldsa87` key makes no Data Integrity proof and signs no
  TSP message. It is reached through JOSE.

  New shared versions (published ones are not edited):

  - `keys/_shared/0.3`: `key-record` (`KeyType` + `mldsa87`) and
    `sign-algorithm` (+ `ML-DSA-87`); otherwise 0.2.
  - `vta/dids/_shared/0.3`: `key-roles` re-pinned to `keys/_shared/0.3`;
    CONVENTIONS.md §2.2 admits `mldsa87` for the signing roles; the method
    profiles are carried over unchanged.
  - `vta/_shared/0.11`: `did-template` with `mldsa87` appended to both
    `algorithms` lists and `RoleLayout` from `vta/dids/_shared/0.3`.

  New task versions, only those whose wire carries a key type or algorithm:

  - keys: create 0.3, import 0.4, list 0.4, show 0.3, set-exportability 0.3,
    export-secret 0.3, sign 0.3, sign-jws 0.3 (inline `alg` + `ML-DSA-87`).
    Each declares `extends` its predecessor. rename, revoke, sign-csr,
    sign-document and sign-sshsig name no key type and are not bumped.
  - vta/dids: create 1.3, keys/add 1.2, keys/list 1.1, keys/retire 1.2,
    keys/revoke 1.2, keys/rotate 1.2, recover 1.3, update 1.2, upgrade 1.2.
  - vta/did-templates: create, get, list, update 3.3 (framework 0.6.0).

  The vta/* versions reach request-side arrays that the bounds lint baselined
  against their predecessors, so the new shared versions declare the bounds a
  new version owes (threshold group `participants`/`members` at most 32, role
  layout and template `algorithms` at most 16, `keyRoles` 16, `methods` 32,
  `requiredVars` 64, keys/list's `roles` 16) and the baseline entries are
  removed. A bound added where there was none narrows the schema, so those
  versions do not declare `extends`; vta/dids/update 1.2 does. Prose links to
  the superseded versions were moved with `npm run fix-stale-references`.

  Bindings regenerated in all four languages.

- **keys/rename**: Declare keys:invalidArgument and refuse renaming a DID document's keys (#1528)

keys/rename 0.2 declared only keys:notFound and keys:alreadyExists, though
  its own Changes from 0.1 and keys/_shared/0.2 CONVENTIONS sections 6.1 and
  6.3 item 3 already required keys:invalidArgument, and CONVENTIONS section 1
  requires a task that can reach a family code to declare it.

  Declare keys:invalidArgument and add consumer item 3a: refuse with it a
  rename of a key bound to a DID document the custodian maintains (a
  verification method named by its DID URL, or one of the DID's update keys),
  a newKeyId that is a DID URL, and a DID URL keyId with keyOwner. The
  DID-bound check is decided only for a key resolved within the producer's
  reach, so it never reveals a key; permissionDenied keeps item 2's meaning.

  Made in place on the draft 0.2, as keys/revoke 0.1 gained
  keys/revoke:boundToIdentifier: an added declared error code and consumer
  item are additive for every library.

## 0.14.15 — 2026-12-08


### Specifications

- **external**: An X-Wing key-agreement verification method; credentials/issue 0.4 seals v2 to it (#1519)

keys/_shared/0.2 CONVENTIONS §7 defines XWingKeyAgreementKey2026: a DID
  verification method under keyAgreement whose publicKeyMultibase is the raw
  1216-byte X-Wing (ML-KEM-768 + X25519) encapsulation key, base58btc, with no
  multicodec prefix because the multicodec table has no X-Wing code yet. A sender
  checks the method (keyAgreement only, controller, exactly 1216 bytes) and never
  falls back to X25519 because an X-Wing method failed.

  external/credentials/issue/0.4 seals the credential with sealed transfer v2 to
  the caller's X-Wing key when its DID document publishes one, else v1 to its
  X25519 key as 0.3 did. A caller that publishes one refuses a v1 answer.
  noKeyAgreement widens to neither kind of key. The bounds are 0.3's: v2's
  per-chunk encapsulation counts inside the sealedCredential bound and
  responseTooLarge.

- **sealed-transfer**: Trust Tasks carry the post-quantum v2 recipient key (#1518)

* spec(sealed-transfer): Trust Tasks carry the post-quantum v2 recipient key

  The sealed transfer has a post-quantum v2 (X-Wing, ML-KEM-768 + X25519,
  info `vta-sealed-transfer/v2`), but no Trust Task could name a v2 key, so
  every bundle sent over a Trust Task stayed v1 (X25519), open to
  harvest-now-decrypt-later.

  - provision/integration/0.4 and vta/attestation/mnemonic-export/1.2: the
    request may carry `kemKey`, covered by the request's proof. The answer is
    then sealed with v2, and a requester that sent kemKey refuses a v1 bundle,
    so nothing downgrades it silently.
  - keys/import-wrapping-key/0.2 and vtc/storage/credentials/recipient/0.2: the
    response publishes `kemKey` beside the existing did:key. Everything sealed
    to a wrapping key (keys/import, external account secrets, vault envelopes,
    calendar connector credentials) can move to v2 with no version of its own.
  - keys/import/0.3 drops `privateKeyJwe`, a carrier that could never be
    post-quantum.
  - The v1-only bundle descriptions in external/_shared 0.2, vault/_shared 0.3
    and vtc/storage/credentials/set 0.3 now name v2 too (description only).

- **rooms/keys/present**: 0.3 lets a caller end the leaf earlier and name its grant (#1514)

rooms/keys/present 0.3 is 0.2's request and response plus two optional
  request members, per the data-rooms agent-read-limits design (VTI #3130,
  section 5.3).

  - `validUntil` (RFC 3339): an earlier end for the minted leaf. The oracle
    sets the leaf's validUntil to the earliest of it, any policy end for the
    caller in this room (a per-room end time, a leaf-lifetime cap) and its own
    maximum lifetime. A later value changes nothing; the request can only
    narrow. A value at or before the oracle's current time is refused with the
    framework's malformedRequest and nothing is minted.
  - `grantId`: an opaque string, 1 to 128 printable ASCII characters with no
    whitespace, recorded in the oracle's audit record of the presentation and
    otherwise never interpreted. It MUST NOT affect the authorization decision,
    the action conferred or the leaf's lifetime, and is not placed in the
    presentation.

  A client may carry its own grant description under a namespace it controls
  in `ext`; the oracle ignores it and does not verify it. A later optional
  floor member is reserved in prose, not defined.

  The response is unchanged; the leaf's validUntil, and expiresAt when
  present, reflect the narrowing. Security & Privacy covers narrowing-only,
  grantId as untrusted caller data, and clock skew (the host checks the leaf's
  validUntil at every use). The new version adds an Authorization section and
  Request/Response examples, so 0.2's spec-examples baseline entry is removed.

- **keys**: Free-standing key names are unique per owner, and a key out of reach answers as absent (#1516)

* spec(keys): free-standing key names are unique per owner, and a key out of reach answers as absent

  keys/_shared 0.2 scopes a free-standing key's keyId to its owner's namespace
  (CONVENTIONS.md §6): the authenticated producer that created or imported it,
  or the custodian's own DID for keys it created on its own account. A key
  bound to a DID document keeps its DID URL, which is unique on its own.
  KeyRecord gains `owner`.

  New versions pin it: keys/{show,revoke,rename,set-exportability,
  export-secret,sign,sign-csr,sign-document,sign-jws,sign-sshsig}/0.2 add an
  optional `keyOwner` (a bare keyId resolves in the producer's own namespace
  only; keyOwner names another and grants nothing), keys/{create,import}/0.2
  create in the producer's namespace, and keys/list/0.3 reports `owner` and
  filters by it.

  Under 0.1 any producer able to create a key could take a name from every
  other producer, and keys:alreadyExists, permissionDenied-versus-notFound,
  keys/show's recommended permissionDenied and export-secret's
  neverExportable each told a producer that a key it could not reach exists.
  The new versions answer a key the producer may not act on exactly as one
  that does not exist; permissionDenied remains for a producer that may not
  use the task at all.

## 0.14.14 — 2026-12-07


### Added

- **hcp**: Management-client removal-notice tells the person's keys of each removal event (#1512)

hcp/management-client/set 0.1 says the provider SHOULD tell every listed key,
  and the target, of a pending removal "by whatever channel it has", and that a
  removal held under config and later resumed is announced the same way. The
  family defined no message for it.

  hcp/management-client/removal-notice 0.1 is that message. The provider sends
  it to every key on the list in effect (and the stored list's keys under
  config) and to the target, for each removal event: requested, held, resumed,
  cancelled, applied, lapsed. It carries a noticeId shared by every recipient
  and attempt, the event, occurredAt, the removal in the shared PendingRemoval
  shape, cancelledBy for cancelled and lapseReason for lapsed. Each recipient
  acknowledges with an empty response, as for hcp/grants/revoked and
  hcp/grants/issued; the provider may retry a fresh document per attempt for
  at most 24 hours. Delivery is best effort: it never delays, blocks or undoes
  the change it reports, and a device stops a removal only through
  cancelRemoval.

  set 0.1's Removal delay, cancelRemoval and replacement text now name the
  notice and its event. Question 84 records the assumption for the HCP editors.
  Bindings regenerated (TS, Go, Dart; Rust has no prebuilt module for it).

## 0.14.13 — 2026-12-07


### Specifications

- **hcp**: Management-client holds pending removals under config; notListed where no list (#1511)

hcp/management-client/set 0.1:
  - While the provider's configuration names the Management Client (source
    config), a stored pending removal is held and does not take effect, since
    every set is refused with fixedByProvider and no key could cancel it. Once
    the configuration no longer names one, each held removal's effectiveAt is
    reset to that time plus removalDelaySeconds, so a listed key can cancel it.
    The key history still decides provenance under config.
  - Where the source is none, remove, primary and cancelRemoval are refused
    with notListed rather than alreadySet, whose details.current requires a
    primary that does not exist.

  hcp/management-client/get 0.1:
  - pendingRemovals under config lists the held removals, whose effectiveAt is
    not yet final; formerKeys still decides provenance under config.

  No schema changes; the generated libraries are unchanged.

- **vta/passkey-vms**: Enroll-challenge 0.2 carries the VTA's attestation conveyance preference (#1509)

A VTA verifies and records the attestation statement of a passkey enrolled
  as a DID verification method, but under enroll-challenge 0.1 it could not
  ask for one: the response carries no conveyance, so the wallet building
  PublicKeyCredentialCreationOptions decided alone.

  enroll-challenge 0.2 adds one optional response member, `attestation`,
  WebAuthn L3's AttestationConveyancePreference (`none`, `indirect`,
  `direct`, `enterprise`). The producer passes it as
  PublicKeyCredentialCreationOptions.attestation, and may ask for less (a
  user who declines to disclose the authenticator's make and model) but
  should not ask for more. It is a preference only: the VTA still verifies
  whatever statement enroll-submit carries and does not refuse one weaker
  than asked, or `none`. A VTA should not send `enterprise` outside a
  deployment configured for it. Security & Privacy says what each value
  asks the authenticator to disclose.

## 0.14.12 — 2026-12-05


### Added

- **vta/dids**: Resolve any DID through the holder's VTA under a public-hosts-only egress policy (#1508)

Adds vta/dids/resolve/0.1. A browser-extension wallet cannot vet the
  address a DID host name resolves to, so resolving did:webvh / did:webs /
  did:web itself exposes it to DNS rebinding toward loopback, the LAN and
  cloud metadata endpoints (SSRF). The task moves resolution to the
  holder's VTA and makes the egress policy normative: public addresses
  only, vetted address pinned for the connection, redirects re-vetted and
  never cross-host, HTTPS only, bounded time and size, and one generic
  resolutionFailed for every network/policy/verification failure.

  Regenerates the TypeScript, Go and Dart bindings; the Rust module is
  consumer-side only. Allowlists versionTime as W3C DID Resolution
  vocabulary.

- **hcp**: Draft fetch-request and issued for a one-scan site grant request (#1502)

hcp/grants/fetch-request/0.1 (draft): the person scans a site's code
  and their Management Client asks the provider to fetch the site's
  signed hcp/grants/request from the site, over TSP before DIDComm. The
  site signs it for the provider that asked, hands a request id over
  once, and the provider verifies the site's own proof and that the
  site is the issuer before holding it as a request the site sent.
  Leg A (Management Client to provider) and leg B (provider to site)
  share the task; refusals are notFetched, invalidRequest and
  managementClientNotConfigured.

  hcp/grants/issued/0.1 (draft): the provider pushes the signed
  hcp/grants/request response, whole, to the client's notice VID, with
  a fresh token per attempt for the hour a resubmission is answered;
  the client acknowledges with the grantId. Pull by resubmission still
  works. The grant's client stays the request's issuer.

  Questions 77 and 78 added. Libraries regenerated.

- **hcp**: Context-sources get/set; vta/memory list 0.4 and get 0.3 name the writer (#1503)
- **hcp**: Management-client get/set; request 0.3 refuses when no Management Client; summary 0.2 per-grant notice delivery (#1501)


### Specifications

- **hcp**: Management-client removal of another key waits a delay (#1506)
- **hcp**: Management-client keys for several devices (#1505)
- **hcp**: Context-sources provider exclusions (#1504)

## 0.14.11 — 2026-12-04


### Specifications

- **hcp**: Elect and renew for persistent grants; request 0.2 reports the election (#1497)

* spec(hcp): elect and renew for persistent grants; request 0.2 reports the election

  hcp/grants/elect/0.1 carries the person's separate election of persistence
  (HCP 6.1.4) from their Management Client, naming the held request, before an
  electBy instant the provider states with the request. A late election is
  refused with electionClosed, a repeat with alreadyElected.

  hcp/grants/renew/0.1 issues a new access token under a grant the client
  names, signed by its own key in place of a refresh token (HCP 13.4, 13.6),
  with distinct grantRevoked, grantExpired and renewalLapsed refusals.

  hcp/grants/request/0.2 adds the election outcome (persistent, declined,
  none) to the response and holds a persistent request until it is elected.
  Questions 72 and 73 added; 24 and 25 updated. Libraries regenerated.

## 0.14.10 — 2026-12-03


### Added

- **hcp**: Track HCP 2.0-draft-3 at 324c4ee: a purpose on every write, and the completion-only result (#1492)

HCP moved on since b790561 (loyalagents/hcp-spec PR #49). Create, revise and
  withdraw now name a purpose approved by the covering grant (6.1.5.2), and a
  committed write or non-dry-run import whose ordinary result can no longer be
  released answers the completion-only result (5.6).

  - hcp/entries/create 0.2, revise 0.3, withdraw 0.3: purpose REQUIRED; the
    response gains completion beside the ordinary result, exactly one present.
  - hcp/import 0.2: completion as an alternative to outcomes.
  - hcp/_shared common: CompletionResult, mapped to completion-result.json.
  - Every carried spec's carries.reference moves to 324c4ee; the drift map
    compares our entry with the first alternative of HCP's result unions.
  - Questions 70 (a Management Client's write and its covering grant) and 71
    (no replay of a content-bearing write result after its useUntil).
  - Stale references to the superseded versions fixed; libraries regenerated.

## 0.14.9 — 2026-12-03


### Specifications

- **hcp**: A listed grant names the request it was approved from (#1487)

* spec(hcp): a listed grant names the request it was approved from

  The shared HCP Grant gains an optional requestThreadId: the threadId of the
  hcp/grants/request that produced the grant, which its consent request names
  as parentThreadId. A Management Client can then match an approval to its
  grant exactly where two approvals for one client overlap, from
  hcp/grants/list and hcp/grants/read-own. Absent for a grant issued from no
  held request. Additive (an optional member on a released draft schema). HCP's
  grant has no such member, so the drift allowlist records it, proposed to the
  HCP editors as question 63 (#1485).

- **hcp**: Carry an export or import too large for one document in chunks (#1486)

hcp/export bounds its response at 14 MiB and hcp/import its request at 16 MiB,
  but the transports the hcp/* family uses carry far less in one message: a
  mediator commonly accepts 1 MiB per message, every layer of encoding included,
  and a REST receiver less. A whole-context export or import over that ceiling is
  refused, often by an intermediary that tells neither party why.

  Six tasks move the same export or import in chunks, reusing the backup
  family's chunkedTrustTask algorithm and its shared definitions unchanged
  (manifest, 256 KiB chunk bound, 4096-chunk bound, pull retrieval, resume,
  sliding expiry under a ceiling):

  - hcp/export/initiate stages the HCP export document and answers a signed
    ChunkedDescriptor; context.exported is recorded here, once.
  - hcp/import/initiate commits the upload's digest, size, manifest and the
    import's dryRun and categoryMap before any chunk moves.
  - hcp/transfer/put-chunk and hcp/transfer/get-chunk move the chunks.
  - hcp/import/finalize assembles, verifies, runs the import exactly as
    hcp/import/0.1 does, and stages its result (one outcome per entry) for
    retrieval in turn.
  - hcp/transfer/end discards a transfer at once.

  A transfer is bound to the Management Client VID that opened it; no later
  task carries an access token; a transfer ends when the authority that opened
  it does; staged bytes are never backed up and a hard delete ends every
  transfer holding the erased entry. hcp/export/0.1 and hcp/import/0.1 are
  unchanged and stay the tasks for a context that fits one document; question
  33 records the carriage.

## 0.14.8 — 2026-12-02


### Specifications

- **hcp**: Questions 63 to 69 for the HCP editors (#1485)

Seven readings the VTA's implementation of the V2 governance tasks had to
  take, each recorded as an assumption pending HCP confirmation and cited from
  the specs it affects: the thread that matches an approval to its grant (63),
  erasure prevailing over a redelivered response (64), confirm on a withdrawn
  entry (65), a Context Client listing an ended grant (66), a standing rule's
  requires without recorded claims (67), rules taken together (68), and what an
  import records and whether it rewrites subject (69). Prose only.

- **hcp**: Question 62, a relinquishment is never charged to the budget for unknown senders (#1481)

hcp/grants/relinquish must never be refused as unavailable for throttling
  (HCP 5.2.7, 5.5, 6.2.1), but the agent client that relinquishes usually
  holds no other standing at the provider, so a budget for senders without
  standing could refuse it. Assumption taken: the provider exempts it from
  that budget or budgets it separately (for example per grant); a request
  whose token does not verify gets no exemption. Agreed with the Keyring
  team.

- **rooms**: Bound a floor authority by the held epoch; say why its recipient and age are not checked, and what backdating defeats (#1480)

Follow-ups to #1477 from the Keyring team's review:

  - A key holder raises a floor on an authority only when its beforeEpoch is
    below the epoch it holds as the room's current one: the bound
    rooms/epoch/prune 0.2 gives a host (notAhead). A prune a host refused is
    still a document an admin signed.
  - The verifier checks the embedded prune's proof and issuer, not its
    recipient (the host it was sent to); accepting it only lowers what the
    verifier keeps. A floor only rises, so replaying an older authority is
    harmless and no freshness check applies.
  - Backdating: a withdrawn admin can sign a new prune dated to when its
    credential was valid; withdrawal protects only verifiers holding the
    room's revocation list.

  Prose and schema descriptions only; generated doc comments refreshed.

## 0.14.7 — 2026-12-02


### Specifications

- **rooms**: A relayed epoch floor carries the room's authority for it (#1477)

rooms/epoch/chain 0.3 serves the room's epoch floor with the signed
  rooms/epoch/prune request that set it (EpochFloorAuthority), and
  rooms/keys/chain 0.3 and rooms/keys/backfill 0.3 raise a key holder's floor
  only on a floor whose authority verifies: the prune request proven by its
  issuer, its presentation conferring admin at the room's scope. A floor
  without it — a host's or a member's word — is a bare assertion and raises
  nothing; a key holder still stores no rung at or below the floor it holds.

## 0.14.6 — 2026-12-02


### Added

- **vta/calendar**: One connector for several contexts, a calendar per context, and why a way in is not offered (#1471)

Connectors 0.3 (_shared, create, update, show, list, remove) let a
  connector set up once serve every trust context its coverage names, the
  VTA creating one calendar at the provider per context it writes, in the
  same account (VTI-CAL-127 - 131): coverage gains calendarName; the
  connector gains calendars, each context's calendar with its state
  (creating, active, removing, missing). Adding a context to coverage
  creates its calendar; dropping one deletes its calendar and what was
  written. list without a context answers each connector once.

  providers/list 0.2 answers, for what this VTA does not offer, a
  machine-readable reason - for a provider (reason) and per way in
  (notOffered): noClient, builtinOff, redirectNotRegistered,
  deviceCodeDisabled, deviceCodeUnsupported, disabledByOperator,
  unreachable - so a client can say what the operator must do
  (VTI-CAL-132). unavailableBecause gains builtinOff (append-only).

  New versions only; no prebuilt module.



### Specifications

- **hcp**: The duplicate-execution record outlives the acceptance window (question 61) (#1475)

hcp/entries/{create,revise,withdraw,hard-delete} required the provider to keep
  its duplicate-execution record for at least 24 hours (HCP 9.6). Over a Trust
  Task carriage a document's issuedAt must fall inside the provider's
  acceptance window, and a copy received after it is refused as stale before
  the record is consulted, so a record kept longer is never read; honouring a
  redelivery for 24 hours would mean weakening the freshness check.

  The record now has to outlive the acceptance window. A client whose document
  is refused as stale re-issues it as a new document (a new id and a current
  issuedAt), which is a new act, so a repeated withdrawal or revision appends a
  further event. Recorded as question 61, pending HCP confirmation, agreed with
  the Keyring team. Prose only: no schema or generated output changes.

- **hcp**: A Management Client's get entry names no purpose (hcp/entries/get 0.3) (#1473)

hcp/entries/get 0.3 takes purpose out of the schema's required. A request
  that carries accessToken still must state it, and one that does not is
  refused with malformedRequest; that rule is declared in uncheckedRules and
  stated in prose, as question 6's ref/entryId rule is. A Management Client's
  request, which carries no token (question 56), may omit it: the person reads
  their own entry under no grant and has no grant-approved purpose to name.
  Where present it is recorded on the context.read event, unchecked.

  HCP 5.2.2 lists purpose as required and defines it as one the grant
  approved, which a read under no grant cannot satisfy; question 60 records
  the assumption for the HCP editors. 0.2 left a Management Client only an
  invented purpose code to send. 0.2 is superseded; the HCP drift map follows
  0.3, and the drift allowlist names the required-ness difference (Q60).

## 0.14.5 — 2026-12-01


### Added

- **vta/calendar**: Connectors remove 0.2 on the 0.2 shapes (#1469)

remove/0.1 answers its connector on _shared/0.1, which cannot describe
  an icsBusy connector, the awaitingUser state or the new fault classes
  (VTI-CAL-119 - 126), so such a connector could not be removed
  conformingly. remove/0.2 is 0.1 on _shared/0.2: same payload,
  keepCalendar and error codes (notFound). Its prose adds what removing
  an icsBusy connector means (no calendar to delete, no grant to revoke;
  the address is erased) and that an open device authorization is closed.
  No prebuilt module.

- **vta/calendar**: Connectors by device code, provider discovery, and busy time from an iCal address (#1466)

Three ways in, so a connect wizard reaches each provider by whatever costs the principal
  least and stays secure (VTI-CAL-119 – 126):

  - `vta/calendar/connectors/_shared/0.2`: provider `icsBusy`; state `awaitingUser`
    (the 0.2 enum is `VtaCalendarConnectorStatus`, a name of its own so the 0.1
    `VtaCalendarConnectorState` keeps its bare name); faults `authorizationDenied`,
    `authorizationExpired`, `addressRejected`; `VtaCalendarConnectorFlow`
    (`authorizationCode` | `deviceCode`), `VtaCalendarConnectorDeviceAuthorization`,
    `VtaCalendarConnectorIcsSource`, `VtaCalendarConnectorRedirectKind`,
    `VtaCalendarConnectorFlowOffer`, `VtaCalendarConnectorProviderOffer`; the connector's
    `flow`.
  - `create/0.2`: `flow` (default `authorizationCode`) and `ics` (a sealed iCalendar
    address); `deviceAuthorization` in the response — user code, verification address,
    expiry, `checkAfterSeconds` — answered only to the caller and never recorded for
    redelivery; the VTA polls the provider itself. `coverage` is required except for
    `icsBusy`. New codes `flowUnavailable`, `addressRejected`.
  - `update/0.2`: `reauthorize.flow`, `icsAddress` (sealed); `deviceAuthorization` in the
    response; new codes `flowUnavailable`, `endpointInvalid`, `addressRejected`.
  - `show/0.2`, `list/0.2`: the 0.2 connector shape.
  - `providers/list/0.1` (new): what this VTA offers per provider — available or not and
    why, the ways in with the redirect kinds their clients accept and whether a built-in
    client backs them, whether it writes and reads busy, the allowed CalDAV hosts, and the
    connector count and limit. Never a client id or secret.

  Google's device flow admits no calendar scope
  (developers.google.com/identity/protocols/oauth2/limited-input-device), so `deviceCode` is
  never offered for `google`. Microsoft's device code flow works with work, school and
  personal accounts (`/common`) for delegated Graph scopes, needs "Allow public client
  flows" on the Entra app, gives no `verification_uri_complete`, and can be blocked by an
  organisation's Conditional Access — the spec text says so and tells clients to fall back
  to `authorizationCode`.

  No prebuilt Rust module. TS, Go and Dart bindings regenerated; the 0.1 modules gain only a
  deprecation note.



### Specifications

- **hcp**: Say accessToken is optional in entries 0.2 requests, with a tokenless example (#1470)

The Request sections of hcp/entries/{get,revise,withdraw}/0.2 still listed
  accessToken as REQUIRED, contradicting their schemas and their Authorization
  sections (#1468). They now say it is OPTIONAL: absent, the request is the
  Management Client's, DID-proven by the request proof and naming the entry by
  entryId; present, it is a Context Client's, as before. Each spec gains a
  tokenless Management Client example request, and the front-matter rationales no
  longer say every request carries the token. Editorial: no schema changes.

- **hcp**: A Management Client reads, revises and withdraws an entry without a token (#1468)

hcp/entries/{get,revise,withdraw} 0.2 make accessToken OPTIONAL. A request
  without it is the Management Client's: DID-proven by the REQUIRED request
  proof from the issuer the Authorizing Principal enrolled (HCP 3.2.3), naming
  the entry by entryId (a ref exists only under a grant), refused with
  permissionDenied for any other issuer. With a token, nothing changes.

  No HCP operation issues a Management Client token, so under 0.1 a Management
  Client could not read, correct or withdraw an entry at all. This applies
  question 56's existing assumption, already taken for hcp/entries/create and
  the governance tasks, to these three; QUESTIONS.md records the widening.

  0.1 required accessToken and is released, so the change is a new version;
  0.1 is now superseded. The HCP drift map follows the current versions.

## 0.14.4 — 2026-12-01


### Added

- **vta/calendar**: Calendar connectors — Google, Microsoft and CalDAV, push and free/busy (#1457)

vta/calendar/connectors/{create,list,show,update,remove}/0.1 and
  connectors/authorize/complete/0.1, with shared definitions in
  vta/calendar/connectors/_shared/0.1 (VTI-CAL-100 - 118).

  A connector writes the member's calendar into a calendar the VTA creates
  at the provider - per community off, busy (times only) or titles - and
  optionally reads free/busy back. Access details, registrants, answers,
  receipts and the principal's identifiers are never written; only
  intervals are read.

  OAuth providers: create answers an authorization request (PKCE S256,
  state of >=256 bits, redirect to an address the client controls); the
  client relays the code with authorize/complete, so the VTA keeps no
  inbound route and the code is useless without the verifier only it
  holds. CalDAV: the app-specific password travels only as a sealed-
  transfer bundle addressed to the VTA. No credential, code or provider
  account name is ever answered.

  New versions only; no prebuilt Rust module; bindings regenerated.



### Fixed

- **vta/calendar/connectors**: A connector never answers its CalDAV account (#1464)

VtaCalendarConnector carried an optional `caldav` member (the server's
  address and the account's user name), but VTI-CAL-106 and the show/list
  processing rules say a VTA never answers the provider account's name or
  address. Drop the member and its now-unused VtaCalendarConnectorCaldav
  definition. Connectors 0.1 is in no trust-tasks-rs release, so the
  change is made in place; bindings regenerated.

## 0.14.3 — 2026-11-30


### Added

- **vta/findtime**: A person's request to find a time with their contacts (#1448)

New family vta/findtime 0.1 (VTI-PEV-050 - 063): the host's client
  creates, shows, lists, closes (naming a chosen time makes a draft
  event) and deletes requests; invitees, or their VTA, read and answer
  one at the host as the invited identifier (invitee/show, invitee/answer,
  answeredBy invitee|agent, inviteeAnswered once the invitee answered
  themselves); the invitee's client lists held requests and reads and
  answers through its own VTA (invited/*); and turns the agent's
  answering on per host (settings/set, settings/show). Shared definitions
  in vta/findtime/_shared/0.1. No prebuilt module.

- **vtc/events**: An anonymous form shows its verification key; mine/list answers a persona (#1447)

* feat(vtc/events): an anonymous feedback form shows its verification key (VTI-EVT-313)

  An `anonymous` form's `anonymity` (feedback/_shared/0.1) named the form's
  PCS identity, class and floor but not the community's verification key or
  deployment, so a respondent's agent could enrol for the form's class
  (`vta/pcs/member/enrol-request/0.2`, which takes the form's `anonymity`
  verbatim as its parameters) only by bringing a key from elsewhere: the
  period enrolment's, which a respondent need not hold.

  - `vtc/events/feedback/_shared/0.2`: `FeedbackAnonymity` gains
    `verificationKey` and `deployment`, required, as `vtc/events/classes/show`
    answers them.
  - `vtc/events/feedback/show/0.2`: answers forms under `_shared/0.2`; new
    conformance item 4 (VTI-EVT-313).
  - Bindings regenerated; show 0.1 gains only a deprecation note.

  No other feedback task is versioned: `show` is where a respondent's agent
  reads a form before it enrols, and `create`/`close` answer only hosts.

- **vtc/resources**: A resource's guest link (VTI-RES-013, 014) (#1444)

The resources 0.1 tasks accept a guest's linkCode, but nothing issued,
  showed or rotated a link and the Resource answered carried none, so a
  resource's guests tier could never be reached.

  - vtc/resources/_shared/0.2: Resource gains link, an https trigger
    link answered to managers only, present while guests is offered.
  - create/0.2: issues the link with the guests tier.
  - update/0.2: rotateLink issues a new link and revokes the old; the
    link is issued or revoked as guests is offered or withdrawn;
    bookings made with a revoked link stand.
  - show/0.2 and list/0.2: answer the link to managers only; a code that
    is not the current link's is answered notFound.

  slots/list, bookings/* and retire stay at 0.1: their guest proof
  (linkCode) is unchanged. No prebuilt Rust module.

- **vtc/events/sessions**: Sessions, speakers, seats and the personal agenda (#1442)

Phase 9 multi-session events (VTI-EVT-300 - 312, VTI-CAL-080 - 084,
  VTI-NTF-077).

  - vtc/events/sessions/{create,update,remove,list,show}/0.1 with shared
    definitions vtc/events/sessions/_shared/0.1 (event-session): sessions
    within an event's span as minute offsets, moving with it; tracks,
    own access details, optional seats, the event's resource booking and
    attachments.
  - vtc/events/speakers/{appoint,accept,decline,remove,list}/0.1: a
    speaker is named only after accepting, signed as the identifier the
    hosts named (a persona's if they choose).
  - vtc/events/sessions/seats/{reserve,release}/0.1 and
    seats/anonymous/{reserve,release}/0.1 (by attestation and tag).
  - vta/pcs/member/attest/0.2 (unreleased): seatReserve and seatRelease.
  - vta/calendar/agenda/{add,remove,list}/0.1 and vta/calendar/list/0.4
    with vta/calendar/_shared/0.4: session entries on the personal
    agenda, held only at the VTA.
  - vtc/events/update/0.4: sessionOutsideEvent (additive).

  No prebuilt Rust module. Stacked on #1441 (feedback forms), which also
  edits attest 0.2.

- **vtc/events/feedback**: Feedback forms after an event (#1441)

vtc/events/feedback/* 0.1 (VTI-EVT-290 - 299): create, show, answer,
  close and results; enrol and anonymous/answer for an anonymous form.
  A form's respondents are those with a recorded check-in; its mode is
  fixed when made - identified, hostsOnly, or anonymous through the
  predicate credential system (the default where the community runs
  one). An anonymous form has its own PCS identity: a respondent obtains
  the form's class credential by blind issuance and answers by an
  attestation whose tag is the answer's only identifier, refused below
  the small-audience floor. Results go to the hosts alone, after close
  under hostsOnly and anonymous. Shared definitions in
  vtc/events/feedback/_shared/0.1 reuse the registration question model
  and add a rating kind.

  The member's agent's side: vta/pcs/member/attest 0.2 gains the
  feedbackAnswer operation (on top of #1440's board operations), and
  vta/pcs/member/enrol-request and enrol-accept 0.2 enrol for a form's
  class. No prebuilt Rust module.

- **vta**: Attest anonymous board posts; answer a person's invitation (#1440)

- vta/pcs/member/attest/0.2: the member's agent also builds the
    anonymous board documents (boardPropose, boardNote, boardWithdraw ->
    vtc/boards/anonymous/propose, note, withdraw), attesting to the
    board's event's identity and signing with a one-time key; refuses a
    non-anonymous event with notAnonymous; names the event in
    vtc/events/_shared/0.5 (VTI-EVT-252, 253).
  - vta/events/invited/{list,show,respond}/0.1: the principal's client
    lists the invitations its VTA holds from people hosting events, opens
    one, and registers, changes or withdraws - the VTA sending
    vta/events/invitee/* to the host as the invited identifier over the
    send-as-identifier path, resending a retry with the same document id,
    keeping the host's reply as a receipt and reporting a refusal as
    hostRefused (VTI-PEV-032 - 036, VTI-TRN-023/024).

  No prebuilt Rust module. TS, Go and Dart bindings regenerated; the
  attest 0.1 modules gain only a deprecation note.

- **vtc/resources**: Bookable resources (VTI-RES-001 – 063) (#1438)

A new family, vtc/resources/* 0.1, for a community's rooms, equipment
  and vehicles (VTI Community Resources chapter, design note decision 20):

  - create, update, retire, show, list: a resource is a community-owned
    variant of a booking page, reusing the booking family's availability
    and tier rules (vtc/booking/_shared/0.2), with buffers, notice, a
    horizon, the shortest and longest booking, a step for standalone
    starts, what it may be booked for, and a room's capacity.
  - slots/list: free and booked time as anyone who may book it sees it,
    never who booked it or for what.
  - bookings/book, decide, cancel, list: a booking is for an event (taking
    its span, or one occurrence's, by a host of the event) or standalone
    (a member's standalone booking is an unlisted event of its own);
    conflicts are refused with slotTaken and a pending booking holds its
    slot until a manager decides it; bookings are read only by managers,
    the booker and the event's hosts.

  An event names its resources through the booking, not through
  vtc/events/attachments: a resource booking has a lifecycle of its own
  (approval, conflicts, release) that an attachment does not, and keeping
  it in one task gives one booking path for events and standalone use.

  The events tasks that move, cancel, delete, split or publish an event
  gain, in place, the obligations that keep a booking with its event and a
  room's capacity at publication: resourceTaken on update 0.4,
  occurrences/update 0.1 and series/split 0.1; resourceCapacityExceeded
  on update 0.4 and publish 0.4; release on cancel 0.4, delete 0.1 and a
  cancelled occurrence. Each code is declared additively.

  No prebuilt Rust module. TS, Go and Dart bindings regenerated.

- **vtc/events, vta/calendar**: A member's agent answers scheduling polls (#1437)

Find-a-time over community scheduling polls (VTI-EVT-274 – 276,
  VTI-CAL-062 – 066; VTC events design note, decision 19).

  - vtc/events/polls/answer/0.2: an answer may state answeredBy agent;
    the response answers who gave the answers now held. A new error,
    memberAnswered, refuses an agent's answer once the member answered.
  - vtc/events/polls/show/0.2: myAnswersBy tells the caller alone whether
    they or their agent gave their answers.
  - vta/calendar/polls/settings/set/0.1 and show/0.1: the principal's
    per-community choice to let the VTA answer, and the other contexts it
    counts as busy (alsoCount).

  New versions only; no prebuilt Rust module. TS, Go and Dart bindings
  regenerated (0.1 modules gain their deprecation note).

- **vtc/booking**: Team booking pages; action items in the member's calendar (#1434)

Team booking pages (VTI-BKG-060 – 067). A booking page may belong to a team: its owner names up to seven other active members, who become hosts only by their own signed acceptance, and a mode fixed at creation — `roundRobin` books one accepted host the community chooses among those free for the slot, `collective` books every accepted host at once. Each host's own agent supplies that host's busy time.

  - `vtc/booking/_shared/0.2`: `BookingTeam`, `BookingTeamMode`, `BookingTeamHost`, `BookingTeamHostState`; `BookingPage.team`.
  - New versions `vtc/booking/pages/create`, `update`, `show`, `list` 0.2: create takes `team` (`teamInvalid`); update invites and removes hosts (`notTeam`, `teamInvalid`), owner only; show and list answer the team, the hosts' view to every host, a booker the mode and a collective page's accepted hosts only.
  - New tasks `vtc/booking/pages/hosts/accept/0.1` and `vtc/booking/pages/hosts/leave/0.1` (`ownerCannotLeave`): a host leaving has their round-robin bookings moved to another free host or cancelled, and leaves collective bookings.
  - In place, prose only: slots/list, bookings/book, reschedule, cancel, list, busy/put, pages/delete and pages/show and list 0.1 speak of a page's hosts; pages/show and list 0.1 do not answer a team page, which 0.1's page cannot describe. The events 0.5 `parties` audience names the booking's hosts and booker.

  Action items in the calendar (VTI-CAL-024). `vta/calendar/list/0.3` with `vta/calendar/_shared/0.3`: an entry may be an action item a meeting gave the principal (`actionItem`, `VtaCalendarActionItem`), read from its community with vtc/events/meeting/actions/list as the member and shown at its due date. A 0.2 entry could not carry one.

  No prebuilt Rust module is added.

- **vta**: Declare vta/events notFound; hosted events in the calendar (#1431)

Declare `vta/events/<task>:notFound` in the sixteen vta/events/* 0.1 specs
  whose prose required it, as tt-tf #1429 did for vtc/events/*: none declared
  the code, so a conforming VTA could not send it. The declared lists grow
  additively; the prose names the declared code.

  Add vta/calendar/list/0.2 over vta/calendar/_shared/0.2: a calendar entry
  is held by a community (`community`) or by a person (`host`, Events Hosted
  by a Person), exactly one of them, and an event the principal hosts is a
  `mine` entry marked `hosting` (VTI-CAL-025). A 0.1 entry required
  `community`, so it could carry neither an event the principal hosts nor one
  a person invited them to (VTI-PEV-030). No other calendar task changes.

  No prebuilt Rust module is added.



### Fixed

- **vta/pcs**: Member/enrol-accept 0.2 states its class label as one of two, not any of two (#1446)

The response's classes items were anyOf an event class label and a
  feedback form's class label. typify renders anyOf as a struct of
  optional flattened subtypes, which a bare string cannot deserialize
  into, so a conforming Rust consumer could not produce or read any 0.2
  answer — the period's classes included. The two patterns are disjoint
  (member/, group/, feedback/), so oneOf states the same constraint and
  generates an untagged enum. Unreleased draft: edited in place.

- Invited/respond answers the invitee's view; every bundle generates a Rust module (#1445)

* fix: invited/respond answers the invitee's view; every bundle generates a Rust module

  vta/events/invited/respond/0.1 (unreleased; prose only): Processing item 4
  answers `event` as the invitee's view read with vta/events/invitee/show for
  the request, with the reply's registration laid over it - never from the
  host's reply alone, which states only a receipt's summary of the event
  (VTI-PEV-037, dtgwg-vti-spec #165). Found implementing VTI #2909.

- **vta/pcs**: Member/attest 0.2 states its form-or-event choice in prose, not if/then (#1443)

#1441 made `event` or `form` required by operation with an
  if/then/else in the payload schema. The Rust generator consumers use
  (typify, through trust-tasks-build) refuses if/then/else outright, so
  every Rust project that pins vta/pcs/member/attest/0.2 stopped
  building.

  Both members stay optional in the schema; Processing item 1 now
  requires the consumer to refuse with `operationInvalid` a
  `feedbackAnswer` without `form` and any other operation without
  `event`. The two invalid examples that exercised the conditional
  are removed. 0.2 is unreleased, so the edit is in place.

- **vtc/booking**: Tell a team page's invitee by a bookingHost notification (#1435)

`vtc/booking/pages/create` 0.2 item 7 promised to tell each invitee
  "as the community notifies a member", but no notification kind carried a
  hosting invitation, so the promise named nothing a community could send.
  The VTI specification now registers the kind `bookingHost`
  (trustoverip/dtgwg-vti-spec#154: VTI-NTF-069, VTI-BKG-068 – 069).

  Prose only, in place on these drafts; no schema, error code or binding
  changes. Registering a notification kind needs no new version of any task
  (VTI-NTF-010): the notification schema fixes only the form of a kind's
  name, and nothing enumerates kinds.

  - pages/create 0.2 item 7: the invitee is told by a `bookingHost`
    notification addressed to their membership identifier, naming the
    community, the `pageId` and vtc/booking/pages/show, carrying nothing
    else of the page.
  - pages/update 0.2 item 7 (new): notify each member `invite` names; withdraw
    the notification of each invitee `removeHosts` names before accepting.
  - pages/delete 0.1 item 4 (new): withdraw every unaccepted invitee's
    notification.
  - pages/hosts/accept 0.1 item 5 and pages/hosts/leave 0.1 item 4 (new):
    withdraw nothing; the notification lapses on the member's own request.

- **vtc/booking**: Declare notFound where the specifications require it (#1433)

Twenty-two vtc/booking, vtc/badges, vtc/networks and vta/webvh/servers spec versions require in their prose that a missing or unseeable item be answered `notFound`, but none declared that code in its errorCodes, and the framework has no standard notFound code, so a conforming implementation had no lawful code to send. Each now declares `<task>:notFound` with its meaning, in place (an additive errorCodes change), the prose names the declared code, and the vtc/badges/show and vtc/badges/mine/hide examples use it instead of a bare "notFound". The same fix tt-tf #1429 made for vtc/events and #1431 for vta/events.



### Specifications

- **hcp**: An ended grant-request thread stays ended while the provider keeps its record (#1436)

Rule 6 said an ended thread is never reopened and never put to the person
  again, but it only asks the provider to keep the thread's record for as long
  as it would accept a resubmission. A provider cannot keep every ended thread
  forever: once it drops the record, a document on that thread is a new
  request. Question 39 and its status line say the same.

- **hcp**: Standing.confirmed follows the confirmation record, never person-declared alone (#1422)

* spec(hcp): standing.confirmed follows the confirmation record, not person-declared

  HCP 2.0-draft-3 7.4 sets a disclosure's standing.confirmed to true only
  "where the most recent confirmation record on the version disclosed is
  confirmed" (3.8), and 3.8 says consumers "MUST determine standing from
  assurance and confirmation records, not from declarationType alone". HCP's
  own 9.4.2 example discloses a person-declared, authenticated entry with
  confirmed: false.

  The hcp/entries/query and hcp/entries/get examples showed confirmed: true
  for person-declared entries with no confirmation record. Show them as
  confirmed: false, and say in the Response prose when confirmed is true.
  The Disclosure schema already carried 7.4's rule; no schema changes, so
  the generated libraries do not change.

- **hcp**: Questions 57-59 follow-up: a per-client notice caveat and a 24-hour bound, one relevance method per provider, HCP 14.8 (#1408)

* spec(hcp): questions 57-59 follow-up: a per-client notice caveat and a 24-hour bound, one relevance method per provider, HCP 14.8

  Question 59: the disclosure summary's `notification` is per client and covers
  only the client's most recent notice, and a client holding no entries disclosed
  under a revoked grant is never notified. An app now reads `none` as "nothing to
  tell" where the revoked grant is absent from the client's `grants`, and reads
  `delivered` as this grant's notice only where `usableUntil` is at or after the
  revoke. Retries run for up to 24 hours (question 16); HCP 9.9 sets only a
  minimum. `hcp/disclosures/summary` states the same.

  Question 58: a provider with no HCP discovery document uses one relevance
  method for every query it answers, under every grant, as HCP 7.3's single
  declaration reads, and the question cross-refers questions 36 and 48.
  `hcp/entries/query` states the same.

  Question 57(b) cites HCP 14.8: a revoked or suspended supporting credential
  does not change the entry's status, so the entry stays disclosable; what stays
  open is whether HCP 16.2 applies at ingest only.

  Prose only: no schema or front matter changes, so the generated libraries and
  the registry bundles are unchanged.

## 0.14.2 — 2026-11-29


### Added

- **vtc/events**: A booking's parties as an event audience; a persona accepts its event-room offer (#1430)

Adds vtc/events/_shared/0.5 with the audience scope `parties` appended (VTI-BKG-050): an event a booking made admits its parties alone, the page's host and the booker. Before it, such an event had no truthful audience to answer and read as open to every member. New vtc/events/show/0.5 and vtc/events/list/0.5 answer it; create and update keep 0.4, so no request can name it.

  Clarifies vtc/rooms/offers/accept/0.1 and vtc/rooms/offers/list/0.1 – 0.4: a member acting by a persona whose event-room entry still stands (vtc/events/attachments/enter, VTI-EVT-246) counts as an active member for its own offer, so it is not refused `notAMember` for that reason alone. Prose only.

- **vtc**: Entering an opt-in room and posting to an anonymous event's board (#1428)

Adds five draft tasks for VTI-EVT-246 and VTI-EVT-252:

  - vtc/events/attachments/enter/0.1 and leave/0.1: a registrant who is going on a hidden roster enters an opt-in room by their own signed request, signing as the identifier they registered by (a persona signs as itself), and naming the digest of the disclosure shown. The community offers admission, accepted with the registrant's own key material through vtc/rooms/offers/accept, and owes its removal when the entry no longer stands.
  - vtc/boards/anonymous/propose/0.1, note/0.1 and withdraw/0.1: on a board whose audience is an anonymous event, a post carries a fresh attestation to the event's identity whose tag a going registration holds, signed by a one-time key. The tag is kept only for the board's limits and author-only withdrawal and is never shown; the post is shown with an Author that has no member.

  No prebuilt Rust module. Bindings regenerated for TS, Go and Dart.

- **vtc/events**: The roster names a persona by its identifier (#1426)
- **rs,ts,go,dart**: Let a handler keep its response out of the replay record (#1423)

* feat(rs,ts,go,dart): let a handler keep its response out of the replay record

  A handler can now withhold its response from the SPEC §7.2 item 11
  record. The id stays recorded as executed, so a duplicate is never
  executed twice; only the response body is not stored. A duplicate of
  such a document is handed back to the handler as a re-delivery, with an
  explicit signal, instead of being answered from a stored response. This
  is what hcp/grants/request 0.1 needs: the provider keeps the access
  token in no record and answers a re-delivered request with a newly
  issued token. Opt-in per response; nothing changes for other handlers.

  - Rust: Delivery::current() in the handler (withhold_response,
    is_redelivery); ReplayGuard::record_withheld (default: record no
    response); ReplayVerdict::Withheld.
  - TypeScript: parties.delivery (withholdResponse, redelivery);
    optional ReplayGuard.recordWithheld; duplicate verdict withheld flag.
  - Go: trusttasks.DeliveryFrom(ctx) (WithholdResponse, Redelivery);
    optional WithholdingReplayGuard; ReplayVerdict.Withheld.
  - Dart: Delivery.current, a zone value (withholdResponse,
    isRedelivery); optional WithholdingReplayGuard; Duplicate.withheld.

  A guard without the new method stores no response either and absorbs
  the duplicate in silence. Shared vectors in
  fixtures/consume/withheld-response.json; docs/runtime-parity.md row.

- **vta/events**: Events hosted by a person (phase 8) (#1424)

The vta/events/*/0.1 family for VTI-PEV-001 – 043: events a VTA holds for
  its principal outside any community, under a persona identifier (the host).

  Principal side: create, update, publish, cancel, delete, list, show,
  invitations/send, invitations/revoke, registrations/list,
  registrations/decide. Invitee side, under vta/events/invitee/: show,
  register, withdraw, access/show, mine/list — proof REQUIRED, accepted only
  from an invited identifier, charged to the without-standing budget.

  Reuses vtc/events/_shared/0.4 for When, RegistrationSettings,
  AccessDetails, RegistrationStatus, EventRef; vta/events/_shared/0.1 adds
  VtaEvent* defs (roster is visible|hidden only). Bindings regenerated for
  all four libraries; no prebuilt Rust module.



### Fixed

- **vtc/events**: Declare notFound where the specifications require it (#1429)

Sixty-nine vtc/events/* specification versions told a community to answer
  `notFound` for an event, calendar, registration or poll the caller may not
  see, but none declared it and the framework has no standard notFound code, so a
  conforming community could not send it. Each now declares
  `vtc/events/<task>:notFound` (an additive, in-place change check-published-schemas
  allows: declared errorCodes may grow), its prose names the declared code, and the
  vtc/events/show examples answer it in its declared form.

## 0.14.1 — 2026-11-28


### Added

- **vtc/events**: Event rooms, boards, meetings and polls (phase 6) (#1420)

Twenty new draft tasks (0.1) under vtc/events, for VTI-EVT-240 – 282:

  - attachments/{add,remove,list}: a community room bound to the event's
    roster (visible rosters only; `admits: goingAndMaybe` only there), an
    opt-in room with a disclosure on a hidden roster, a board whose audience
    is the event, a community election, or a material released to each
    registrant who is going, as access details are.
  - meeting/show, meeting/agenda/update, meeting/roles/{appoint,remove}
    (chair, secretary — grants, as hosts are), meeting/quorum/{set,show}
    (count or percentage of the roster or of a role; counted from the
    check-ins), meeting/motions/open (a community election through the
    registrar, roll `listed` = members present at opening, refused unless
    quorum is met; board ElectionTemplate, so never binding),
    meeting/minutes/{record,approve}, meeting/actions/{add,update,list}
    (`assignedToMe` is what a member's VTA reads for its calendar).
  - polls/{create,show,answer,close}: candidate times answered yes / if need
    be / no, a voters setting fixed at creation (visible, hostsOnly, hidden),
    closed optionally into a draft event.
  - publication/set: mark a calendar or an event public for the website's
    schema.org Event data and the public calendar feed (read without a task).

  Shared definitions in new sub-family folders (meeting/_shared/0.1,
  polls/_shared/0.1, attachments/_shared/0.1), so no event shape changes.

  An event as a board's audience arrives with vtc/boards/_shared/0.2
  (BoardAudience gains `{kind: "event", eventId}`; ElectionTemplate's roll
  text says how an event board's elections are enfranchised), carried by
  vtc/boards/{create,update,show,list}/0.2 — the four tasks whose payload or
  response carries BoardAudience - otherwise identical to 0.1. Boards 0.1 is
  untouched, so the released TypeScript union is not widened.
  attachments/add and attachments/_shared name boards 0.2. The 0.2 versions
  declare the bounds the 0.1 baseline exempted (auditors, show's `state`),
  so those two allowlist entries go; facilitators/list 0.1 keeps naming
  show/0.1 under a stale-reference exception.

  All four libraries regenerated; no prebuilt Rust module for the new
  versions.

- **vtc/booking**: Booking pages — book a meeting with me (phase 7) (#1419)

New family vtc/booking/*/0.1 (VTI Community Booking Pages, VTI-BKG-001 – 053):
  pages/{create,update,delete,show,list}, slots/list, bookings/{book,reschedule,cancel,list}
  and busy/put, over _shared/0.1/booking.schema.json.

  A booking is an unlisted meeting event (vtc/events/*): the book/reschedule replies
  carry the event reference and registration as the receipt. Tiers (members, known,
  guests) are proven by membership, a partner presentation or a relationship, never
  asserted — no request carries a tier. busy/put takes merged, quarter-hour intervals
  at most ninety days ahead from the host's own agent (VTI-CAL-060/061) and replaces
  the last supply; no response ever says why a slot is not offered.

  Its own family rather than vtc/events/booking-pages/*: a page is not an event and
  has its own lifecycle, authority (the host alone) and tiers; only bookings become
  events. Consumer-side only — no prebuilt Rust module (#1411). TS, Go and Dart
  bindings regenerated.

- **vtc/events**: Check tickets at the door (#1418)
- **vtc/events**: Recurring series, anonymous and persona registration (phase 5) (#1417)

Implements VTI-EVT-190 – 198 (series), 210 – 218 (anonymous registration on
  the predicate credential system) and 230 – 232 (persona registration).

- **vtc/events**: Check-in, tickets, guests, attendance, event identity (phase 4) (#1413)

VTI-EVT-140 - 186 (trustoverip/dtgwg-vti-spec#130).

  - _shared/0.3: the 0.2 shapes plus EventIdentity, EventGuestAdmission,
    EventSelfCheckIn, EventRegistrantKind, EventCheckInMethod,
    EventDoorChallengeValue, EventCheckIn, EventAttendanceTally; the Event
    gains identity, guests, tickets, countsAttendance, attendanceBadge;
    the Calendar gains selfCheckIn and countsAttendance; an invitation
    link may be forGuests.
  - 0.3 of create (identity, with noKeyHolder / keyHolderUnavailable,
    badgeNotFound), update, show, list, publish, cancel; 0.2 of
    calendars/create, update, list; invitations/links/create 0.2
    (forGuests, guestsNotAdmitted).
  - New 0.1: checkin/challenge, checkin/record, checkin/list,
    tickets/show, attendance/show, guests/register, guests/withdraw.
  - groups/_shared/0.1 RuleCondition: eventsAttended appended to the
    fact enum, with optional calendarId and withinDays (additive).

  New versions are consumer-side only (no prebuilt Rust module, #1411).
  Bindings regenerated for Rust, TypeScript, Go and Dart.

- **vta**: Vta/hosting-account/get/0.1 — a VTA's principal reads its self-registered hosting account (#1410)

A VTA that self-registered its DID with a third-party DID hosting service
  (did-management/account/register) keeps the account alive itself; this task
  carries what it knows about that account — the host's lifecycle state and
  dates as last reported, renewal time, the last expiry notice, the last error
  reaching the host — to the principal that can act on it. refresh reads the
  account from the host with account/status (no activity); it never renews.

  Bindings regenerated (Rust, TS, Go, Dart).

- **vta/calendar**: The member's calendar across communities (#1409)

vta/calendar/*/0.1 (13 tasks) for the VTI The Member's Calendar chapter
  (VTI-CAL-001 - 071, dtgwg-vti-spec #128): list (the agenda across the
  contexts the caller has standing in, mine and notified tiers), sync
  (read each community's vtc/events/mine/list as the member), settings
  show/update (sync per context, default reminders, quiet hours),
  alerts set/clear (per-event reminders), feeds create/list/revoke
  (iCalendar subscriptions; the address returned once), export (ICS and
  receipts), receipts list/deposit (the communities' signed replies kept
  as received), busy/share (coarse busy times to a booking page).

  Shared definitions are prefixed VtaCalendar (the events family already
  has Calendar and CalendarId). Bindings regenerated for Rust, TypeScript,
  Go and Dart.

- **vtc/events**: Publish/cancel 0.2, withdraw by presentation, invitation revoke (#1407)

Closes three gaps OpenVTC VTI's phase-2 implementation reported
  (OpenVTC/verifiable-trust-infrastructure#2846):

  - vtc/events/publish/0.2 and cancel/0.2 answer the _shared/0.2 Event
    (invite mode, membersMayInvite, audience.partners), as create/update
    0.2 do; their requests are 0.1's.
  - registrations/withdraw/0.2 gains an optional presentation, in place
    (an additive optional member): a partner community's member withdraws
    the registration they made as one (VTI-EVT-037, VTI-EVT-135), verified
    as register/0.2 verifies it.
  - vtc/events/invitations/revoke/0.1: a host revokes an invitation
    (VTI-EVT-103); its notification is withdrawn, it no longer puts the
    member in the audience, and a registration the member made stands.
    Codes: invitationNotFound, alreadyRevoked.

  Stale references to cancel/0.1 rewritten. Bindings regenerated for
  Rust, TypeScript, Go and Dart.

- **did-management/account**: Self-registration of hosted DIDs, with invites, liveness and expiry notices (#1405)

* feat(did-management/account): self-registration of hosted DIDs, with invites, liveness and expiry notices

  Adds the did-management/account family, for a party with no account on a
  DID hosting service (an agent that minted its own DID before it had
  anywhere to publish it):

  - account/register/0.1: register a self-certifying did:webvh. Identity
    comes from the log itself (the proof is checked against the document the
    log implies, never a network resolution); entitlement from an operator
    invite or a trust community's signed voucher.
  - account/renew/0.1, account/status/0.1: the holder keeps its account alive
    and reads where it stands in the inactivity lifecycle.
  - account/expiry-notice/0.1: the service warns the holder before its DIDs
    are disabled, at disablement, and before purge.
  - account/invite/{issue,list,revoke}/0.1: operator invites (token + claim
    code, single use, stored hashed).
  - server/info/0.2 (extends 0.1): publishes each domain's self-registration
    terms, which a registrant must read before minting, since the path is
    fixed into the DID.
  - did-management/_shared/0.4: HostingAccount and AccountInvite.

  Bindings regenerated for Rust, TypeScript, Go and Dart.

- **vtc/events**: Invitations, opt-outs, announcements (phase 2) (#1406)

VTI Community Events phase 2 (VTI-EVT-100 - 135, dtgwg-vti-spec #126).

  New 0.1 tasks: invitations/send, invitations/list, invitations/respond,
  invitations/links/create, invitations/links/revoke,
  invitations/links/redeem, optouts/set, optouts/list,
  announcements/send, announcements/list.

  0.2 of create, update (invite: none | notify | expect,
  membersMayInvite, audience.partners, partnerInvalid), show and
  registrations/register (a partner member's MembershipPresentation),
  registrations/list (othersGoing in the roster view), and list,
  mine/list, registrations/withdraw, decide, remove (the 0.2 Event and
  Registration). _shared/0.2: EventInviteMode, EventInvitation(+Id,
  Inviter, Answer), EventInvitationLink(+Id), EventOptOut(+Scope),
  EventAnnouncement(+Id), MembershipPresentation, PartnerDid;
  Registration names a partner's member by registrantDid.

  Bindings regenerated for Rust, TypeScript, Go and Dart.

- **vtc/events**: Community events and calendars, phase 1 (#1402)

* feat(vtc/events): community events and calendars, phase 1 (21 tasks)

  vtc/events/*/0.1, the VTI Community Events chapter (VTI-EVT-001 - 095,
  dtgwg-vti-spec #125): calendars (create, update, list), events (create,
  update, publish, cancel, delete, show, list), the member's own events
  (mine/list), access details released to registrants who are going
  (access/show), registrations (register, withdraw, list, decide, remove),
  hosts by appointment (appoint, remove, list), and reports.

  Time is JSCalendar's: local start, IANA time zone, duration. The roster
  setting (visible | hidden) is fixed at publish and recorded on each
  registration; register and withdraw answer the registrant's receipt.
  Reminder offsets are integer minutes; the community never sends a
  reminder itself (VTI-EVT-040).

  Bindings regenerated for Rust, TypeScript, Go and Dart.



### Specifications

- **process-attestation**: Link the CPoE drafts and the process-proof assertion the profile names (#1414)

* spec(process-attestation): link the CPoE drafts and the process-proof assertion the profile names

- **vtc/events**: EventRef carries suggested reminders and the place summary (#1415)

EventRef (_shared/0.2 and 0.3) gains two optional members, in place as a
  released version may: suggestedReminderMinutes and placeSummary. The
  member's VTA reads its events only through mine/list (VTI-CAL-011/021),
  so without them it cannot fire the hosts' suggested reminders
  (VTI-CAL-041) or put the coarse place in a titlesAndPlaces feed.
  mine/list/0.2 item 4 now says it carries them where the event has them.
  Never an address: placeSummary stays the coarse hint (VTI-EVT-062).

## 0.14.0 — 2026-11-27


### Fixed

- **rs,go,dart**: Validate the payload as received on the typed consume paths (#1398)

* test(rs): show generated payload types losing member presence on a round trip

  An optional array decodes [] as absent and re-encodes it absent; an
  optional nullable member decodes null as absent (acl/update 0.3's
  "label: null clears it" becomes "leave it unchanged"); an optional
  {"type": "null"} member is written back as null when absent. The
  trust-tasks-rs tests round-trip acl/show 0.3 and acl/update 0.3; the
  trust-tasks-build tests pin the field shapes on a fixture module. Both
  fail until the generator keeps presence.



### Specifications

- **hcp**: A re-delivered grant request gets a new token; questions 58 and 59 for the HCP editors (#1401)

* spec(hcp): a re-delivered or resubmitted grant request gets a new token, and the TSP references name binding 0.3

  hcp/grants/request 0.1 told the provider both to answer a re-delivered request with
  what the first delivery was answered with and to keep the access token in no record of
  the exchange; after a response that carried a token it could not do both. SPEC §7.2 item
  11 asks only that the document is not executed twice. A re-delivered copy of an answered
  request is now answered as a resubmission within the hour is: the same grant with a newly
  issued token, and a resubmission no longer MAY repeat the token it sent.

  hcp/grants/request and hcp/grants/revoked cite TSP binding 0.3 §6 (the text is unchanged
  from 0.2). QUESTIONS.md question 39 and its status line are reworded to match.

## 0.13.0 — 2026-11-27


### Added

- **build**: Declare the rules a payload schema does not check (uncheckedRules) and check the declarations (#1381)

* feat(hcp): carry HCP 2.0-draft-3 query, grant revoke and revocation notice as Trust Tasks

  Add the hcp/* protocol family (SPEC §9.4) with three draft 0.1 specs
  targeting framework 0.6.0, each carrying one Human Context Protocol
  2.0-draft-3 operation:

  - hcp/entries/query: Query (HCP 5.2.1). The HCP access token travels
    opaquely in `accessToken`; the result's `timestamp` is renamed
    `respondedAt`; `categories` gets a framework bound of 256.
  - hcp/grants/revoke: Revoke grant (HCP 6.2, 9.2), destructive and acting
    for the Authorizing Principal, with an empty response for HCP's 204.
  - hcp/grants/revoked: the revocation notice (HCP 6.2.3, 9.9). The SET
    claims map to the envelope, and an empty response carries RFC 8935's
    202. The notice is signed with a provider VID key that the provider's
    JWKS must also publish.

  HCP's invalid-token condition maps to the family code hcp:invalidToken.
  Shared shapes (common, context entry, disclosure, directive) live in
  specs/hcp/_shared/0.1. They were written from the CC BY 4.0 HCP text,
  with attribution, not copied from HCP's schema files. HCP's kebab-case
  enum values are allowlisted as external.

- **hcp**: Add the hcp/* specifications, carrying the Human Context Protocol (HCP 2.0-draft-3) as Trust Tasks (#1380)

* feat(hcp): carry HCP 2.0-draft-3 query, grant revoke and revocation notice as Trust Tasks

  Add the hcp/* protocol family (SPEC §9.4) with three draft 0.1 specs
  targeting framework 0.6.0, each carrying one Human Context Protocol
  2.0-draft-3 operation:

  - hcp/entries/query: Query (HCP 5.2.1). The HCP access token travels
    opaquely in `accessToken`; the result's `timestamp` is renamed
    `respondedAt`; `categories` gets a framework bound of 256.
  - hcp/grants/revoke: Revoke grant (HCP 6.2, 9.2), destructive and acting
    for the Authorizing Principal, with an empty response for HCP's 204.
  - hcp/grants/revoked: the revocation notice (HCP 6.2.3, 9.9). The SET
    claims map to the envelope, and an empty response carries RFC 8935's
    202. The notice is signed with a provider VID key that the provider's
    JWKS must also publish.

  HCP's invalid-token condition maps to the family code hcp:invalidToken.
  Shared shapes (common, context entry, disclosure, directive) live in
  specs/hcp/_shared/0.1. They were written from the CC BY 4.0 HCP text,
  with attribution, not copied from HCP's schema files. HCP's kebab-case
  enum values are allowlisted as external.



### Fixed

- **dart**: Write a required nullable member's null, and require it in the constructor (#1379)

* test(dart): show a required nullable member losing its null in toJson

  vta/contexts/update-did 1.2 requires did and reads "did": null as "no DID
  of its own", but both Dart generators treat a required nullable member as
  optional, so toJson drops a null did and the document fails its own
  schema's required. These tests fail until the generators are fixed. The
  optional-nullable cases (a null label writes no key) pass and pin the
  other half of the rule.



### Specifications

- **auth/oob**: DeviceEnrol: a client asks for scoped, long-lived access to a person's VTA, approved from their wallet (#1386)

* spec(auth/oob): copy the versions deviceEnrol changes, unchanged

  _shared 0.1 to 0.2, request 0.2 to 0.3, claim 0.2 to 0.3, identify 0.1
  to 0.2, prove 0.3 to 0.4, grant 0.3 to 0.4, respond 0.3 to 0.4 and
  redeem 0.2 to 0.3, copied byte for byte so the next commit shows only
  what the new versions change. The copies still carry their old version
  numbers and $ids; this commit does not build on its own.

- **vtc/directory/query**: 0.2 answers the member's directory entry (#1383)

* spec(vtc/directory/query): 0.2 answers the member's directory entry

  A caller that meets a member by their DID (the author of a record in a data
  room, the signer of a document) can read their projection with
  vtc/directory/query, but every other directory read is addressed by entry:
  the member's picture (images/get), their entry with shared groups
  (entries/show), and the card a member surface opens. Without the entry
  identifier such a caller can name the member but not show their picture or
  open their card.

  0.2 = 0.1 + a required `entryId` (directory-card `EntryId`) on every answer,
  never on a notFound or in a refusal's details. The notFound rule is now
  stated normatively: an answer is given only where the projection shows the
  caller the member's DID, to the member themselves, or to an administrator,
  so the identifier links the named DID only to an entry that caller could
  already open; Security & Privacy says so. Targets framework 0.6.0.

  All four libraries regenerated.

## 0.12.9 — 2026-11-25


### Specifications

- **vtc/rooms/community**: An administrator sets a community room's record members (#1373)

A community-owned room's profile is written by the community with its label
  and description only, so a room meant as a conversation started with no record
  members, and turning replies and reactions on took a member holding `curate`,
  which most of a community room's members do not hold. The community holds
  `admin` in every room it owns but had no task to set them.

  - create/0.6: optional `recordMembers`, written into the room's profile with
    its label and description; absent is none, as in 0.5. The response carries
    what was recorded.
  - update/0.5: optional `recordMembers` (the whole set) or
    `removeRecordMembers: true`, mutually exclusive; either re-writes the
    profile. Absent, the profile's record members are carried over as before.
  - get/0.6: optional `recordMembers`, as the community last wrote or read back
    the profile.
  - vtc/_shared/0.5: `RoomRecordMembers`, the constraints of
    `RoomProfile.recordMembers`.

  An administrator's surface may offer them as one choice (replies and
  reactions: kind, inReplyTo, writtenAt) and may start it on for a new room;
  the request it sends is still the administrator's explicit choice. Other
  draft specs now point at the new versions. All four libraries regenerated.

## 0.12.8 — 2026-11-25


### Specifications

- **vta/dids**: A step-up hold is a next step, never an error (vta/dids next versions) (#1360)

SPEC §8.6 requires a held task to be answered with trust-task-next-step,
  never an error response. Ruling 1 on trustoverip/dtgwg-trust-tasks-spec#36
  (reading (a)) confirmed that inline step-up delivery in an error response
  was not an intended exception. auth/step-up/approve-request/0.6, which this
  builds on, landed in #1362.

  - vta/dids create 1.2, keys/add 1.1, keys/retire 1.1, keys/revoke 1.1,
    keys/rotate 1.1, recover 1.2, update 1.1, upgrade 1.1: drop
    vta/dids:stepUpRequired. A request with a previewId that is held for a
    step-up is answered with a next step naming approve-response, its hint
    an approve-request/0.6 payload bound to the previewId as before. A
    request with no previewId is answered with a next step naming the task
    itself (continuation: proceed), its hint the dry-run #response carrying
    the stored preview. keys/rotate, recover and upgrade declare the maxItems
    their baselined request arrays lacked.

  Earlier versions stay published and are superseded by the new ones.
  Bindings regenerated for all four languages.

## 0.12.7 — 2026-11-25


### Specifications

- **auth/step-up**: Approve-request 0.6 — a step-up hold is a next step, never an error (#1362)

Implements ruling 1, reading (a), on trustoverip/dtgwg-trust-tasks-spec#36
  for the step-up request itself. Split out of #1360 so it can land while the
  trust-tasks-rs crate is near crates.io's upload limit.

  - `auth/step-up/approve-request/0.6` (`extends: "0.5"`): inline delivery is a
    `trust-task-next-step` whose `expects` entry names
    `auth/step-up/approve-response/0.7` and carries this payload as its `hint`;
    after approval is recorded the producer re-sends the operation
    (`continuation: resubmit`). Delivery in an error response is forbidden. The
    schema is unchanged.
  - The schema-bounds `accepts` baseline moves from 0.5 to 0.6: a version that
    extends 0.5 cannot narrow a bound, and `uniqueItems` over a three-value enum
    already caps it at 3.
  - `auth/oob/redeem/0.1` is `status: retired`, `supersededBy:
    auth/oob/redeem/0.2`.

  The new `vta/dids` versions from #1360 follow once the crate is smaller.
  Libraries regenerated.

## 0.12.6 — 2026-11-25


### Specifications

- **credential-exchange/present**: 0.2 — OID4VP keyed vp_token, either Data Integrity nonce placement (#1359)

`credential-exchange/present/0.2` settles the two readings #1358 found in 0.1.

  - `vp_token` is the OID4VP 1.0 DCQL response (§8.1): an object keyed by
    credential query `id`, each value an array of one or more presentations
    (SD-JWT-VC string or Data Integrity VP object). A bare SD-JWT-VC string is
    still accepted for compatibility; producers send the keyed form.
  - Data Integrity nonce and audience: a consumer MUST accept them as the holder
    proof's `challenge`/`domain` (OID4VP §14.1.2) or as the signed presentation's
    own `nonce`/`domain`; where both are stated they MUST agree, and a
    presentation stating neither is refused. Producers SHOULD use the proof's
    members. "The proof's `nonce`" in 0.1 was a wording slip for `challenge`.
  - Worked SD-JWT-VC and Data Integrity examples (the latter using
    `proof.challenge`/`proof.domain`).

  0.1 stays published and is superseded by 0.2 (the libraries deprecate it).

  `vtc/directory/card/present/0.1` takes the same placement rule in place: it is
  a draft whose wire shape does not change (only the presentation member's
  description), which SPEC §5.2 allows within a draft version, as #831 did for
  the same sentence.

  Prose links to present/0.1 in other specs move to 0.2 (fix-stale-references).
  Libraries regenerated.

## 0.12.5 — 2026-11-24


### Specifications

- **vtc,vetting**: A community's correlation scope is directed or public, and its profile declares it (#1356)

DTG Credentials Working Draft 0.7.0 makes a community's own correlation
  scope `directed` at minimum and `public` where the community is open to
  outsiders; it is no longer always `public`.

  - vtc/_shared/0.1 community: CommunityProfile and CommunityProfileView
    gain an optional `correlationScope` (`directed` | `public`), the
    `issuerScope` the community's credentials carry. Absent, implementations
    issue `public`, as before.
  - vtc/community/profile/update 0.1 accepts it (and refuses `pairwise`);
    profile/show 0.1 returns it through the shared view.
  - vetting/request 0.1, vtc/join-requests/decide 0.1, vtc/endorsements/issue
    0.1, vtc/vetting/vetters/grant 0.1, vtc/members/{credentials,rotate,renew}
    0.1, vtc/members/personhood/{assert 0.2,revoke 0.1} and the shared
    endorsement schema: the community-issued credential's `issuerScope` is
    `directed` or `public`, not `public` only.

  All changes are in place: an optional member and descriptions/prose on
  draft versions, which CONTRIBUTING-SPECS allows for a released version
  (check-published-schemas: additive only).

## 0.12.4 — 2026-11-24


### Fixed

- **build,rs,ts,ts-gen,go,dart**: Keep the free-standing $defs a specification declares in the request schema constant (#1353)

#1243 pruned every root $defs entry the request root does not reach. That also
  dropped definitions a specification declares for clients and references from
  nowhere, such as vtc/storage/credentials/set's SealedCredentialCleartext, which
  travels only inside a seal. VTI reads it, and the OpenAPI components its console
  uses, out of PAYLOAD_SCHEMA, and so stayed on trust-tasks-build 0.1.

  The request constant now also keeps each free-standing definition (one other
  than Response that no #/$defs/<name> reference anywhere in the schema names)
  and what it references. A shared definition spliced in from another document is
  always referenced, so it is still pruned when only the response uses it. The
  response document keeps only what it reaches.

  Applied in all seven generator copies and re-derived in check-bundles from
  defOrigins; regenerated, five specifications change in all four languages.

## 0.12.3 — 2026-11-19


### Specifications

- **vtc/rooms/community**: A community-owned room states and changes its signal delay (create 0.5, update 0.4, get 0.5) (#1336)

A room a member owns states its signal delay at rooms/create 0.3 and its
  administrators change it at the host with rooms/signal-delay/set 0.1. A
  room the community owns could do neither: the community is both the
  holder of `admin` and the host, and vtc/rooms/community/create and
  update carried no such member, so every community room waited a
  randomised few seconds before each rooms/changed signal however its
  members used it.

  - create 0.5 takes an optional `signalDelay` (absent = randomised),
    records it in the room's host record and always echoes it. A `none`
    create is audited with the create.
  - update 0.4 takes an optional `signalDelay`, applied to the host record
    with the other details, together or not at all; a change of the delay
    alone is a change (audited, details timestamps move) that needs no
    profile write. It touches no watch.
  - get 0.5 always serves the room's `signalDelay`.
  - Both writes refuse `signalDelayNotPermitted` when the community's
    governance as host keeps the delay everywhere, applying nothing.
  - A surface offering `none` SHOULD say what it gives up.

  Links to create 0.4, update 0.3 and get 0.4 move to the new versions.

## 0.12.2 — 2026-11-17


### Added

- **vta/dids**: List, get and methods for every identity a VTA holds; method-neutral context deletion (#1332)

A VTA holds identities of several methods, and the only way to ask which
  was once per method: vta/webvh/dids/list, vta/webs/dids/list. Every client
  asked only the methods it knew about, so a VTA whose identities were all
  did:webs reported none, and a new method would add a question to every
  client.

  - vta/dids/_shared/0.2: CONVENTIONS §20 (every identity: which are
    summarised, who sees what, the summary, methods), DidSummary and
    MethodInfo, a did:key profile, and a Summary details heading in each
    profile. §3.1's level-1 refusal is scoped to the key-role tasks.
  - vta/dids/list/0.1, get/0.1, methods/list/0.1.
  - vta/contexts/update-did/1.2: the DID must be one the VTA holds in that
    context (notHeld), and its class may be the context's (didClassConflict).
  - vta/contexts/delete/1.2: every DID in the subtree is deleted as its
    method's delete task deletes it, host work settled first. 1.1 named
    did:webvh only, so a did:webs record was removed while its key event log
    stayed published as a live identity.
  - vta/contexts/preview-delete/2.0: `dids` (every method) replaces
    `webvhDids`, which left did:webs out of the confirmation.
  - vta/webvh/dids/list/1.0 and vta/webs/dids/list/0.1 retired in favour of
    vta/dids/list/0.1.

  Bindings regenerated for all four languages.

- **vtc/storage/credentials/recipient**: Add vtc/storage/credentials/recipient/0.1 (#1329)

A room-hosting administrator's client asks the community for the key a
  vtc/storage/credentials/set sealed block is sealed to: the Ed25519 key it
  opens with, as its did:key, and the verification method in its DID
  document that publishes it.

  A client that cannot resolve and verify the community's DID could not
  seal at all. A browser console reading a did:webs would need KERI
  verification, and a hosted did:webvh would need a log from another
  origin. The VTC console read only the same-origin did.jsonl, which a
  did:webs community never serves. The answer comes over the same
  authenticated channel the credential then goes over, and is the same
  for every DID method. `notPublished` covers a key the community's
  document no longer lists, so nothing is sealed past a rotation.

  credentials/set 0.3's sealed-block definition and `related` now point
  at it (prose only).

## 0.12.1 — 2026-11-17


### Added

- **vtc/community/logo**: Add vtc/community/logo/update/0.1 and vtc/community/logo/show/0.1 (#1324)

* feat(vtc/community/logo): add vtc/community/logo/update/0.1

  An administrator hands the community a new logo, which the community
  re-encodes, strips of metadata and stores in place of the one it holds;
  `image: null` removes it. The answer is the stored re-encoding's digest,
  media type, size and dimensions.

## 0.12.0 — 2026-11-14


### Added

- **messaging**: Wake a device through its own mediator, and end-to-end delivery receipts (#1297)

Two gaps in getting a document to a device that is on another mediator
  or has no agent of its own.

  Waking (messaging/wake/set 0.1, messaging/wake/request 0.1):
  - messaging/wake/set: an account gives its own mediator the opaque
    WakeHandle its push gateway issued, or clears it (absent = clear). The
    mediator never holds a token. Response { wakeCapable }.
  - messaging/wake/request: a sender that has just queued mail for a DID
    asks that DID's mediator to ring, naming the queued messages by their
    stored ids (<= 8). Contentless. The mediator rings (push/wake, as
    itself) only when the account has a handle, every id is queued for it,
    fresh (10 min) and undelivered, the stored sender is the requester
    where the envelope reveals one, the requester is not blocked, the
    account is offline, no id has rung before, and per-(sender, addressee)
    and per-addressee limits hold. Requests may arm for 120 s. The response
    is always {} so it is not a presence oracle. Proof REQUIRED.
  - push/register 0.3: `selfControl` lets a device with no controller VTA
    register as its own controller, with an initial allowlist (normally its
    mediator), under gateway policy (push/register:selfControlRefused).
    Exactly one of controllerVtaDid / selfControl.
  - push binding 0.1 (draft, in place): §3.5 sender-requested,
    mediator-triggered wake; self-controlled handles in §3.3.

  Receipts (messaging/receipt 0.1, TSP binding 0.2):
  - messaging/receipt: a fire-and-forget Trust Task { confirms } the
    recipient's delivery layer sends to the transport-authenticated sender
    once it durably holds a message that asked for a receipt. Requested,
    never automatic; may be declined; settles only from the addressed
    party; never answered. A transition section accepts the earlier
    https://affinidi.com/delivery/1.0/receipt body alongside it.
  - TSP binding 0.2: optional `deliveryId` envelope member requests a
    receipt; envelope type unchanged, so 0.1 and 0.2 interoperate.
  - DIDComm binding 0.2 (draft, in place): §2.1, a `delivery_id` header
    requests a receipt (not `thid`, which §3.1 gives to threadId).

  Regenerates the Rust, TypeScript, Go and Dart bindings.

- **rooms**: Load-older paging by version (records/list 0.8, keys/browse 0.6) and host size limits in rooms/info 0.5 (#1289)

rooms/records/list 0.8 adds `beforeVersion`, an exclusive upper bound on
  `version` that mirrors `sinceVersion`. Under `newestFirst` (0.7) it lets a
  reader showing a conversation from its head ask for the records before the
  oldest one it holds by naming that version, with no cursor to keep: the
  cursor is the host's, short-lived and lost with the client's state. It
  applies under either order, and a cursor now belongs to the bounds as well
  as the order it was issued under. Not `extends: "0.7"`: a 0.7 host that
  pruned the bound would answer "load older" with the room's head.

  rooms/keys/browse 0.6 passes `beforeVersion` through for a member whose
  surface reaches the room only through their key holder, and answers
  `hostRefused` rather than drop the bound against a host without
  records/list 0.8.

  rooms/info 0.5 (`extends: "0.4"`) adds two optional response members so a
  client can refuse before it writes: `maxRecordDocumentBytes`, the largest
  rooms/records/put document the host accepts (its own per-record limit,
  refused with `recordTooLarge`, never above put 0.6's declared 2 MiB), and
  `maxChunkSize`, the largest proxied chunk it admits at its own size. File
  limits and the member's allowance were already in the response (`limits`,
  `usage.member.limits`).

  Requested by a wallet integrator (OpenVTC/verifiable-trust-infrastructure#2294,
  points 3 and 4). `order` itself shipped in records/list 0.7 / keys/browse
  0.5 (#1088) and put's `maxDocumentBytes` in records/put 0.6 (#1252).

- **chat/direct**: A message from one person to another, rewritable by its author (chat/direct/message/0.1) (#1066)

* feat(chat/direct): a message from one person to another, rewritable by its author (chat/direct/message/0.1)



### Build & CI

- **cli**: Build the release binaries for Linux and Windows only, until macOS runners are available (#1293)


### Fixed

- **rs,https,ts,go,dart**: Refuse a document that marks an unrecognized ext namespace critical (#1256)

* fix(rs,https,ts,go,dart)!: refuse a document that marks an unrecognized ext namespace critical

  SPEC §4.5.2 rule 4: a consumer that does not recognize a namespace named in
  extCritical MUST NOT process the document and MUST reject it with
  unsupportedExtension. No runtime read the member, so a document whose payload
  type does not model it was processed as if the namespace were absent.

  Each runtime gains a check (check_critical_extensions, checkCriticalExtensions,
  CheckCriticalExtensions) that walks the payload as received alongside its
  schema, applies rules 1, 2 and 4, and runs in every consume pipeline after
  the proof and per-specification checks and before the item-11 record. The
  recognized namespaces are a new consume-checks option, empty by default.
  Shared vectors in fixtures/consume/ext-critical.json pin the four together.

- **chat/direct**: Describe the oneOf members of message/0.1 and regenerate its bindings (#1295)

* fix(chat/direct): describe the oneOf members of message/0.1 and regenerate its bindings

  #1066 merged with five undescribed payload members, which the description
  ratchet refuses, and with TypeScript, Go and Dart bindings generated before
  the front matter's maxDocumentBytes. Describe the members and regenerate.

## 0.11.0 — 2026-11-13


### Added

- **messaging/queue/purge**: 0.1 gains storedBefore and selectedAt to pin a confirming purge to its dry run (#1288)
- **rooms/records/put**: 0.6 declares a 2 MiB document bound (#1252)

* feat(rooms/records/put): 0.6 declares a 64 KiB document bound

  rooms/records/put/0.6 extends 0.5 and changes no member. Its front matter
  declares maxDocumentBytes.request: 65536, the bound a deployed host already
  enforces, so hosts stop disagreeing on the largest record and a room can move
  between them without stranding records; larger content goes through files.
  Adding the bound to 0.5 in place would have narrowed what a 0.5 host must
  accept. The response declares no bound.

  Rust, TypeScript, Go and Dart regenerated; earlier versions now carry
  "superseded by rooms/records/put/0.6".

- **rs,build,ts,ts-gen,go,dart**: Emit only the $defs each schema constant reaches (#1243)

* feat(rs,build,ts,ts-gen,go,dart): emit only the $defs each schema constant reaches

  Each generated request and response schema constant now keeps only the root $defs its root reaches: the request drops Response and what only the response uses, the response document drops what only the request uses. Registry bundles are unchanged, so no pinned digest moves. Types are still generated from the whole schema.

  trust-tasks-rs packages at 10,037,990 bytes (9.57 MiB) against 10,349,753 (9.87 MiB) before.

- **dart,dart-https,dart-didcomm**: JSON priorResponse, observability hook, forward routing and per-type size bounds (#1242)

* feat(dart,dart-https,dart-didcomm)!: JSON priorResponse, observability hook, forward routing and per-type size bounds

- **messaging/mux**: Admin-list, admin-revoke and admin-revoke-all for operators (#1234)

Adds three administrator tasks (0.1, draft) for DID multiplexing, the
  operator side of the mediator design's §7.8:

  - messaging/mux/admin-list: list stored grants by principal DID, member
    DID or both (one is required), paged, in every state, without the
    signed statements; with `member`, the member's current epoch.
  - messaging/mux/admin-revoke: revoke grants of other accounts by
    principal, member, both, or member + grantIds; a bounded batch per
    request (`limit`), with an exact `remaining` count; synchronous detach,
    replay floors raised, detached events and grantsRevoked notices with
    reason `admin`.
  - messaging/mux/admin-revoke-all: advance a member DID's epoch without
    its signature, naming the current epoch so a replay is inert; same
    state change as revoke-all, reported with reason `admin`.

  admin-list admits the admin, rootAdmin and mediator account types, as
  messaging/mux/connections does. The two destructive tasks admit admin and
  rootAdmin only, and refuse an admin whose target member or principal is a
  rootAdmin account with <slug>:protectedAccount, as messaging/account/remove
  protects root admins. No shared-schema change: DetachReason,
  MemberChangeReason and the grantsRevoked notice already carry `admin`.
  Regenerates the Rust, TypeScript, Go and Dart bindings.



### Build & CI

- Catch superseded versions and drifted counts in the docs (#1268)

The stale-references check now reads every *.md outside specs/ (READMEs,
  guides, docs/, the latest version of each binding) and every
  examples/**/trust-tasks.toml [tasks] pin, as well as the registry. A
  reference may be a link, a mention, a path through a mirroring directory
  (specs/…, src/…), a generated module path (acl::grant::v0_2,
  acl/grant/v0_2) or a Type URI. CHANGELOGs, SPEC.md and ADRs are history;
  other deliberate references are listed with a reason under `documents` in
  stale-references-allowlist.json. `npm run fix-stale-references` rewrites the
  text references in documents too.

  Fixed what it found: README examples in trust-tasks-rs, -https and -proof
  on acl/grant 0.1; the push binding's links to push/* and device/set-wake
  0.1; CONTRIBUTING-SPECS.md's examples; consumer-side-generation.md, which
  said examples/consumer-app pins acl/grant/0.2 and keys/list/0.2 (it pins
  0.3 and `latest`).

  New scripts/check-doc-facts.mjs (`npm run check-doc-facts`, in `npm run
  check` and a `documented facts match the tree` job in checks.yml) checks
  the facts the docs still state in prose: RELEASING.md's package table
  against the manifests and release-pr.sh's lists, the crates DEVELOPMENT.md
  says do not depend on trust-tasks-rs, the layout table, the Node floors,
  and the current framework version.

- **cli**: Attach prebuilt trust-tasks binaries to each CLI release (#1260)

publish.yml calls the new cli-binaries.yml with the tag release-plz reports
  for trust-tasks-cli (a tag pushed by GITHUB_TOKEN starts no workflow). It
  builds Linux x86_64/aarch64, macOS x86_64/aarch64 and Windows x86_64, and
  attaches the archives, .sha256 files and SHA256SUMS to the GitHub Release.
  cargo binstall metadata names the same assets. GETTING-STARTED and the TS,
  Go and Dart READMEs gain an install section and a what-you-bring table.



### Fixed

- **rs,ts,ts-tsp,proof,didcomm,didcomm-v1,tsp,dart-didcomm,dart-tsp,go-didcomm,go-tsp**: Message bindings enforce document size bounds; shared extends routing vector (#1263)

Size bounds (#1121). GuardedConsumer::consume_body and
  consume_body_dispatched, the inbound half of the DIDComm, DIDComm v1 and
  TSP consumers, now hold a body to its specification's declared
  maxDocumentBytes (SPEC §12.4) and refuse a larger one malformedRequest. The
  refusal comes after the envelope has authenticated the sender, goes to that
  sender, and is made before the item-11 record is written. The size is the
  body's compact JSON text, because those stacks hand over a decoded body. A
  specification that declares no bound gets no default bound.
  consume_inbound and consume_dispatched used to hold a document read forward
  along extends to the implemented version's bound. They no longer do, because
  a later version may declare a larger bound. The Dart DIDComm and TSP
  consumers and the TypeScript TSP consumer now apply the same rule. The
  TypeScript consumer reads SPEC.maxDocumentBytes defensively, since core
  0.29.0 does not carry it yet.

  Extends (#1117). trust-tasks-go/didcomm and trust-tasks-go/tsp now require
  the published core v0.11.0, use ReadForSpecWith, and take an optional
  Consumer.Extends lookup that is passed through to ConsumeOptions.Extends.
  They already pass the received bytes as ConsumeOptions.Received, so size
  bounds take effect there once they require a core that carries #1251's
  check, which v0.11.0 predates.
  A new shared vector, fixtures/consume/extends-routing.json, is run by all
  four runtimes. It found that TypeScript's readForSpec refused the
  implemented version's own #request Type URI as unsupportedType; that is now
  fixed.

  Proof (#1092). verify_raw no longer clones the whole document (or the
  proof) to drop `proof`. It serialises a borrowed view without that member.
  The byte-for-byte fixtures still pass.

- **rs,ts,go,dart,go-didcomm,go-tsp,ts-tsp**: Settle the open runtime parity rows (#1251)

* fix(rs,ts,go,dart): settle the open runtime parity rows

  Replay guard: a capacity below one takes the default capacity in all four
  libraries. Rust's InMemoryReplayGuard::new(0) no longer panics and the
  TypeScript constructor no longer throws RangeError; Go and Dart already
  defaulted. Moving the two to the default only relaxes them.

- **rs,ts,go,dart**: Issue an error response as the consumer, not as the rejected document's recipient (#1249)

SPEC §8.1 makes an error response's issuer the consumer that emitted it. All four runtimes copied the rejected document's in-band recipient into it, which is unchecked for a refusal raised before item 5 and, under wrongRecipient, is by definition another party. The transport-level reject now sets the issuer to the transport's own identity where it has one; with none, it keeps the in-band recipient except under wrongRecipient, where it leaves the issuer out.

## 0.10.0 — 2026-11-12


### Added

- **messaging/mux/ack**: Acknowledge frames on the mux connection they were delivered on (0.1) (#1174)

* feat(messaging/mux/ack): acknowledge frames on the mux connection they were delivered on (0.1)

- **vta/dids**: Key assurance levels — create/1.1 and upgrade/1.0, recovery only at level 3, threshold custodians (#993)

* feat(vta/dids): key assurance levels — create/1.1 and upgrade/1.0, recovery only at level 3, threshold custodians

  Key roles were all-or-nothing: every key-role identity needed an external
  recovery key, and an identity without roles was not served at all. The VTI
  specification now gives every service DID a key assurance level its operator
  chooses (VTI-KEY-194): 1 single key, 2 role-separated, 3 recoverable.

  - vta/dids/create/1.1: `assuranceLevel` (2 or 3) is required;
    `recoveryCommitment` is required at level 3 and refused at level 2; a level-3
    identity under a method with witnesses needs one (witnessRequired); a
    template MAY set a level floor (assuranceLevelBelowTemplate). create/1.0 is
    released, so the changed shape is a new version rather than an in-place edit.
  - vta/dids/upgrade/1.0 (new): raise an identity's level in place, from 1 to
    2 or 3 or from 2 to 3, with fresh keys for every tightened role; never lower.
    `previousKeys` is retire (RECOMMENDED), revoke, or, from level 1, keep.
  - _shared/0.1 (additive): KeyAssuranceLevel, RecoveryCustodian and its kind,
    ThresholdRecoveryCommitment (a condition over whole keys, VTI-KEY-210–221),
    the declareAssuranceLevel change, the roleKeysInBackups warning; CONVENTIONS
    §3.4 (levels and the `keyAssurance` member), §3.5 (raising), §5.6–§5.7
    (recovery custodians, threshold custodians), §19, two family error codes
    (assuranceLevelMismatch, witnessRequired), and level-scoped custody, witness
    and approval rules.
  - 1.0 tasks, additively: keys/rotate gains `useRecoveryKey` and
    `recoveryProof`; keys/list reports `assuranceLevel`; keys/revoke
    `scope: boundary` and recover are level 3 only; update refuses
    `keyAssurance` and the removal of a level-3 identity's last witness.
  - Method profiles: did:webvh names the recovery commitment in
    `state.keyAssurance`; did:webs maps the levels onto its next-key threshold,
    every rotation exposes K and commits a fresh K′.
  - vta/webs/dids/create/0.2 now links vta/dids/create/1.1.

  Rebased onto main as one commit (was five, including a merge of main).
  Bindings regenerated (Rust, TS, Go, Dart).

- **vta/webs/dids/create**: DID classes, service DIDs and DID templates (0.2) (#1159)

create 0.2 takes a required didClass (relationship, persona or service,
  VTI-KEY-190 - 193) and records it. A service did:webs - the durable identity
  of the VTA, a VTC, a VTN, a host service or an integration - is allowed at
  level 1 as an optional, alpha method (VTI-KEY-001 / VTI-KEY-003 as being
  amended, dtgwg-vti-spec#120), enabled separately in the VTA's configuration
  (serviceDidNotPermitted when it is off); didClassConflict holds VTI-KEY-193.

  A DID may be shaped by a DID template (template, templateContext,
  templateVars), exclusive of the explicit service and alias members. The VTA
  renders it and maps its document onto the did:webs derivation: one Ed25519
  signing key in authentication and assertionMethod, one designated X25519 key
  agreement key, designated services and aliases; anything else is refused
  with templateNotRepresentable (details.reason, details.members), and
  templateNotFound / templateVarsInvalid as for the other template consumers.

  Family conventions move to vta/webs/_shared/0.2 (CONVENTIONS.md section 1
  rewritten for classes and service DIDs, section 9 the template mapping;
  webs-records adds WebsDidClass and an optional didClass on the record).
  0.1 is unchanged and now superseded.

  Bindings regenerated for Rust, TS, Go and Dart.

- **rooms/watch**: A live watch for an open conversation (0.2), and rooms/keys/watch 0.2 (#1087)

* feat(rooms/signal-delay/set): a room may turn off the watch signal's randomised delay (0.1), served by rooms/info 0.4

  A host waits a randomised few seconds before sending a rooms/changed
  signal (producer item 4), so that a signal's time does not mark one
  write. In a room used as a conversation that is a few seconds between
  one member writing and another seeing it, on every message.

  rooms/signal-delay/set/0.1 lets a holder of `admin` set the room's
  signal delay to `randomised` (the default) or `none`. It is the room's
  setting, not a watcher's: an undelayed signal lets a party who sees both
  the write reach the host and the signal leave it match the two, which
  gives away every writer, so one watcher cannot opt out for itself. The
  request carries a reason and a proof; the host audits each change and
  may refuse a setting its governance will not apply
  (`signalDelayNotPermitted`). A room can choose only whether there is a
  delay, never its interval.

  rooms/info/0.4 serves `signalDelay` to every member, always present.
  rooms/changed/0.1 producer item 4 applies the setting the host serves
  and never a watcher's preference, and its Correlation section says what
  `none` gives up. `SignalDelay` is a new definition in
  rooms/_shared/0.2. Links to rooms/info/0.3 move to 0.4.

- **rooms/signal-delay/set**: A room may turn off the watch signal's randomised delay (0.1), set at rooms/create 0.3 and served by rooms/info 0.4 (#1084)

* feat(rooms/signal-delay/set): a room may turn off the watch signal's randomised delay (0.1), served by rooms/info 0.4

  A host waits a randomised few seconds before sending a rooms/changed
  signal (producer item 4), so that a signal's time does not mark one
  write. In a room used as a conversation that is a few seconds between
  one member writing and another seeing it, on every message.

  rooms/signal-delay/set/0.1 lets a holder of `admin` set the room's
  signal delay to `randomised` (the default) or `none`. It is the room's
  setting, not a watcher's: an undelayed signal lets a party who sees both
  the write reach the host and the signal leave it match the two, which
  gives away every writer, so one watcher cannot opt out for itself. The
  request carries a reason and a proof; the host audits each change and
  may refuse a setting its governance will not apply
  (`signalDelayNotPermitted`). A room can choose only whether there is a
  delay, never its interval.

  rooms/info/0.4 serves `signalDelay` to every member, always present.
  rooms/changed/0.1 producer item 4 applies the setting the host serves
  and never a watcher's preference, and its Correlation section says what
  `none` gives up. `SignalDelay` is a new definition in
  rooms/_shared/0.2. Links to rooms/info/0.3 move to 0.4.

- **rooms/records/list**: Newest-first listing for a conversation's head (0.7), and rooms/keys/browse 0.5 (#1088)

Chat clients open a conversation at its newest messages, but a room
  listing only paged forward from sinceVersion, so a client opening a room
  with tens of thousands of records had to page from the start.

  rooms/records/list 0.7 adds an optional `order` (`oldestFirst`, the
  default, or `newestFirst`), defined once as `ListOrder` in
  rooms/_shared/0.2. Newest first returns rows in descending version;
  sinceVersion still bounds from below; tombstones and lastPrune are
  unchanged; a cursor is valid only under the order it was issued for
  (invalidCursor otherwise). The spec states what makes it correct for chat
  although edits move a record's version: a newest-first listing whose
  lowest version is V holds every record whose current version is above V,
  so every message created since V; a reader orders by createdAt, not by
  row order. A record changed mid-listing moves above the listing's first
  row, so a catching-up reader takes the first page's highest version as
  its watermark, and only after reading to the end.

  rooms/keys/browse 0.5 passes `order` through, and adds `maxPages`,
  `cursor` and response `nextCursor`: a 0.4 recipient always reads the
  host's listing to its end, so order alone would still read the whole
  room before answering. The MemberProfile "Near the room's head" rule
  now says how a newest-first reader finds names (500 rows below the
  earliest record it shows reach at least 500 versions).

- **rooms/keys/read-marker**: A member's read marker kept by their key holder, so every device agrees on unread (0.1), and rooms/keys/list 0.3 (#1086)

rooms/changed 0.1 counts unread messages against a read marker that was each
  client's own, so a member's phone and laptop disagreed about what is unread and
  a notification read on one device stayed on the other.

  - rooms/keys/read-marker/set 0.1: a member's client tells their key holder
    where the member has seen a room up to (room version + host createdAt of the
    newest message seen). The marker only moves forward (greater version; at equal
    version, later createdAt) unless `rewind: true` ("mark as unread"); the answer
    is the marker in force and `moved`, so racing devices converge without a
    precondition. Acting as the member, delegates refused, notHeld as for
    rooms/keys/label. Idempotent; retry class two.
  - rooms/keys/read-marker/moved 0.1: one-way, key holder to the member's other
    clients holding a rooms/keys/watch on the room as that member (never the
    setter), so a device can clear a notification.
  - rooms/keys/list 0.3: each entry may carry `readMarker`, returned under
    includePersonal beside the personal label.
  - ReadMarker in rooms/_shared/0.1/read-marker.schema.json.
  - rooms/changed 0.1 (draft, prose): a reader MAY keep its marker with its key
    holder; it is still never sent to the host, the room or another member.

- **messaging/mux**: Connections, an administrator's view of live mux connections (#1083)

Adds messaging/mux/connections/0.1: an administrator lists a mediator's live mux connections — principal, wire (didcomm | tsp), openedAt, exact memberCount, and members with source, grantId, scope, expiresAt and deliveryActive — paged by cursor/limit with a per-page member budget that splits a large connection across pages, and a required coverage (allInstances | thisInstance) so a horizontally scaled mediator never implies completeness it lacks. Regenerates the Rust, TypeScript, Go and Dart bindings.



### Build & CI

- Guard version edits, release lists, crate size and released spec policy; one-pass registry dates (#1213)

* ci: guard version edits, release lists, crate size and released spec policy; one-pass registry dates

  Pipeline fixes from the 2026-11-11 repository review.

  - Crate size (#1097): the `package` job fails when the trust-tasks-rs .crate
    exceeds 9.9 MiB and warns above 9.5 MiB; CHANGELOG.md is excluded from the
    package. Measured here at 10,308,682 bytes (9.83 MiB) after the exclusion.
  - deploy.yml (#1133): the deploy job joins one `deploy-production`
    concurrency group (never cancelled) and skips a queued deploy whose commit
    main has moved past, so an older run cannot roll the site back.
  - check-published-schemas (#1134): front matter parsed as YAML; the full
    derived per-variant policy (proof and issuedAt request/response,
    parties[].requirement, bearer) is compared; a deleted or renamed released
    file fails. Regression fixtures and tests in scripts/test-checks/.
  - rust.yml (#1135): the path filter covers fixtures/, ceremonies/,
    check-rs-api-compat.sh and release-plz.toml; published-schemas moved to the
    unfiltered checks.yml.
  - build-registry.mjs (#1136): created/updated dates and git authors come from
    one `git log` over specs/, skipped under --validate-only. Build 1m43s -> 6s
    with identical output; validate 2.6s.
  - Release rules (#1137): checks.yml refuses a version-declaration change in
    any PR but the Release PR; commit-lint refuses a BREAKING CHANGE line in the
    commits or description and accepts only an explicit list of `!` scopes.
  - check-release-lists.mjs (#1139): the npm, Go and crate release lists, and
    commit-lint's scopes against the release scripts', held in agreement.
  - timeout-minutes on every job that had none; rust-cache in ts.yml
    gen-equivalence (#1141).
  - `npm run check`, `npm run regen`, .nvmrc, new-spec's closing message, and a
    readable reserved-slug failure (#1142).
  - Drift checks use `git status --porcelain`; release-plz-release has a
    concurrency group; a withdraw re-run updates its existing PR (#1143).



### Documentation

- Fix drifted counts, release runbook, licences and stale examples across the four libraries (#1224)

* docs(getting-started): move the worked example to acl/grant/0.3 and stamp issuedAt with issued_at_now()

  The example pinned acl/grant/0.2, superseded by 0.3, and stamped issuedAt
  with chrono::Utc::now(), the full-precision form #970 removed from the
  libraries. The TS consumer example wrote toISOString() milliseconds into
  document fields the same way. The dependency snippet now uses cargo add,
  so it cannot name a stale version, and §4.4 describes the shared version
  group instead of versions from 0.14.

- **vta/webs**: Every node resolves did:webs; drop the resolvedMethods gate (#1180)

Follows dtgwg-vti-spec#123: did:webs is a method every VTI node resolves
  (VTI-KEY-003) and VTI-KEY-008 is withdrawn. vta/webs/_shared/0.2 CONVENTIONS
  §1 and §9.2, vta/webs/dids/create/0.2 and the vta/dids webs method profile no
  longer tell a node to check a peer's resolvedMethods or to keep a did:webvh
  identity for peers that have not declared did:webs. resolvedMethods in a
  template stays ignored, not refused. Prose only; no schema changes.



### Fixed

- **runtime**: Bound the work of pruning a payload read forward along extends (#1209)

* fix(runtime): bound the work of pruning a payload read forward along extends

  Pruning a later version's payload to the implemented version's schema runs
  before any proof is checked. Its cost could grow exponentially with the
  payload's nesting depth: in TypeScript, choosing a oneOf/anyOf branch pruned
  the whole subtree once per branch, at every level; in all four runtimes, a
  recursive member named from more than one place (properties and an allOf
  branch) was pruned once per place, at every level.

  Each runtime now gives a prune at most 100,000 steps plus 64 per value in
  the payload. readForSpec (TS), ReadForSpec (Go), readForVersion (Dart), and
  read_as, the dispatchers and consume_dispatched (Rust) refuse a payload
  that needs more as malformedRequest, saying why. prunePayload /
  prune_payload on their own return the payload untouched instead.

  TypeScript also remembers, for the rest of a walk, the branch chosen for
  each value and the structural matcher's answers, so a value under nested
  oneOfs is decided once rather than once per enclosing branch, and compiles
  each patternProperties pattern once per walk.

- **ts-gen**: Generate locks that pin acl/grant/0.3, and move the consumer apps to it (#1229)

* fix(ts-gen): accept a bare component's numbered intersection parts

  A component whose schema has a type beside an anyOf (acl's Purpose, from
  acl/_shared/0.3) compiles to Purpose = Purpose1 & Purpose2. A lock that
  reaches one shape of Purpose names it bare, and the counter-suffixed
  duplicate check then refused its own parts, so any lock pinning
  acl/grant/0.3 failed to generate. The package names it Purpose_AclV0_3
  over the whole registry and never hit it; build-ts-bindings.mjs gets the
  same exclusion so the two checks stay diffable.

- **dart,dart-bindings**: Escape names the generated Dart cannot declare (#1230)

A schema $defs named Function, String, Map, MapEntry, List, Object, SpecPolicy or Deprecated, a member named dynamic/int/double/num/bool/toJson/hashCode/toString/runtimeType/noSuchMethod, or an enum value value/values produced a library the analyzer refuses. Both Dart generators now pre-reserve those type names (suffixed like any collision, String2) and give those fields and constants the existing Value suffix. No current spec is affected: regenerating changes no output. The Go and TypeScript generators were checked with the same probe schema and emit valid code.

- **ts,go,dart,rs**: Whole-second capability-client issuedAt, tested Dart core floors, TS default export condition, Go schema caching (#1214)

* fix(dart-capability-client,go-capabilityclient,go-didcomm): stamp issuedAt in whole seconds and fail on entropy failure

  The Dart capability client stamped issuedAt with toIso8601String (full
  precision); it now uses the core's systemClock. The Go port now stamps
  through trusttasks.SystemClock. The TS port already stamped whole seconds.

  The Go capabilityclient and didcomm UUIDv4 generators ignored crypto/rand
  errors and would mint an all-zero id; they now panic, as tsp's does.

- **dart-https**: Advertise the expiry horizon, and pin all four runtimes' freshness to shared vectors (#1212)

* test(runtime): shared freshness vectors run by all four runtimes

  fixtures/consume/freshness.json pins SPEC §7.2's acceptance window (items 4
  and 13, *Bounding the record*): now / policy / issuedAt / expiresAt to a
  verdict and, for an accepted document, the replay record's expiry. It covers
  a stated expiresAt replacing the maximum age, the 30-day expiry horizon and
  its clamp on the record, a zero horizon, the half-open edges to the
  millisecond, skew on both sides, a missing issuedAt with and without
  requireIssuedAt, offsets, fractions and calendar-invalid timestamps, and
  holds each runtime's default and consequential policies to the same values.

  Run by trust-tasks-rs (tests/freshness_vectors.rs), @openvtc/trust-tasks
  (test/freshness-vectors.test.ts), trust-tasks-go
  (trusttasks/freshness_vectors_test.go) and trust_tasks
  (test/freshness_vectors_test.dart). The Rust workflow now runs on a change
  under fixtures/, which its integration tests read.

- **rs,ts,go,dart,proof,ts-proof,go-proof,dart-proof**: Refuse out-of-range timestamp fields instead of rolling them over (#1210)

issuedAt and expiresAt, and a proof's created, are now read with every
  field range-checked after the shared pattern: month 1-12, a day the month
  has, hour 0-23, minute and second 0-59 (no leap second), and an offset of
  at most 23:59 (14:00 for a proof's dateTimeStamp, as for expires).

  Before, the four runtimes disagreed on the same bytes. TypeScript's
  Date.parse read 2026-02-30 as 2 March and 24:00 as the next day; Dart's
  DateTime.tryParse rolled 2026-13-45T25:61:61Z over into 2027 and took any
  offset; Rust's chrono read :60 as a leap second and accepted a space for
  the T; Go's time.Parse accepted +24:00 and +23:60. In the TypeScript proof
  verifier a regex-valid but unparseable created (month 13) gave NaN, which
  never compares later than the clock-skew horizon, so it was accepted.

  New shared vectors: fixtures/consume/timestamps.json, run by all four
  runtimes, and five correctly signed created-* proof vectors.

- **messaging/mux/ack**: NotPermitted only for a member whose mail the connection reads (0.1) (#1179)
- **rs,ts,go,dart**: The in-memory replay guard refuses when full instead of dropping live records (#1163)

* fix(runtime): the in-memory replay guard refuses when full instead of dropping live records

  InMemoryReplayGuard (Rust, TypeScript, Go, Dart) made room for a new id by
  dropping the least-recently-used record, whether or not that record was
  still inside its retention window. A document whose record was dropped that
  way was then accepted again inside its window, with nothing logged.

  - When every slot holds a live record, a claim for a new id now fails
    (Rust ReplayGuardError, TS ReplayGuardFullError, Go ErrReplayGuardFull,
    Dart ReplayGuardFullException), which the pipeline answers `unavailable`
    (retryable). Records whose window has closed are reclaimed first; a
    record is never dropped to make room. Duplicates and conflicts are still
    recognised while full.
  - The default capacity is 100 000 live records (was 10 000), documented as
    a ceiling on distinct documents per retention window, and exported as
    DEFAULT_REPLAY_CAPACITY / DefaultReplayCapacity / defaultReplayCapacity.
  - TypeScript, Go and Dart gain the expiry horizon Rust already had
    (`expiryHorizonMs` / `ExpiryHorizon` / `expiryHorizon`, 30 days in the
    consequential policy): a stated expiresAt bounds the acceptance window in
    place of the maximum age, up to issuedAt + horizon, and the retained
    record's expiry is clamped to the same instant, so a producer can no
    longer pin a record indefinitely with a distant expiresAt.

- **runtime**: Settle or release the item-11 claim on every remaining path (#1177)

- Rust: the claim stays armed across a retryable refusal's awaited
    release and is disarmed on the next statement, so a pipeline dropped
    mid-release still releases it. A response or refusal whose `Serialize`
    panics is recorded with no response before the panic continues.
  - HTTPS server: `release_claim` holds a drop guard across its awaited
    release, on both the refusal and the panic branch.
  - `ReplayGuard::release_abandoned` documents that it must not block,
    require a runtime context or panic, and the default's degradation for a
    `release` that suspends, which a test now pins.
  - Go: a `MarshalJSON` panic in `settle` records the claim with no
    response, then the panic continues.
  - Dart: a final refusal that cannot be encoded releases the claim, so a
    resend is evaluated again, before the error is rethrown.

- **messaging/mux/ack**: An id held for a DID off the connection is notFound (0.1) (#1176)
- **rs,ts,go,dart**: Refuse a document whose type is not the spec it is consumed under (#1162)

* fix(runtime): refuse a document whose type is not the spec it is consumed under

  The typed consume functions took the document's payload type, or a spec
  policy, as given and never compared the document's `type` with it. A
  document of another specification whose payload happened to fit was run
  under the consumed spec's policy and handler, and answered as its own type.
  SPEC §7.2 item 3 assigns that check to the consumer.

  Each runtime's typed path now checks it before any other step, so a refused
  document never reaches the item-11 record:

  - accepted: the spec's own Type URI (`#request` and no fragment alike), or a
    later version of the same specification and variant whose declared
    `extends` chain reaches it (SPEC §5.2);
  - `unsupportedVersion`: the same specification and variant at any other
    version;
  - `unsupportedType`: anything else — another slug, the same slug under
    another authority or form, the `#response` variant, or a `type` that is not
    a Type URI.

- **runtime**: Release the item-11 claim when a handler does not return, and end the acceptance window where the record does (#1175)

* fix(runtime): release the item-11 claim when a handler does not return, and close the window where the record expires

  A handler that panicked (Rust, Go) or whose future was dropped mid-await
  (Rust: a request timeout, a client disconnect) left its item-11 claim in
  flight until the record expired, so every resend of the document was
  absorbed as an in-flight duplicate and never ran. The claim is now
  released on those paths exactly once:

  - Rust: `consume_core` holds the claim in a drop guard across the handler
    await. A panic or cancellation releases it through the new defaulted
    `ReplayGuard::release_abandoned` (synchronous, as it runs from a
    destructor); a returned handler settles it as before. The default polls
    `release` once; `InMemoryReplayGuard` releases directly.
  - Go: a deferred release covers a panicking handler without recovering, so
    the panic continues unchanged. Release and settle run on a context
    detached from the request's cancellation (bounded at five seconds), so a
    store-backed guard is not handed an already-cancelled context.
  - Dart: when the response encoder throws after the handler returned, the
    claim is settled with no cached response before the error is rethrown,
    rather than left in flight. The effect happened, so a resend is absorbed.
  - TypeScript already released the claim on a throwing handler.

  The acceptance window over `issuedAt` (and the expiry horizon in Rust) now
  ends exclusively, at the instant `recordExpiry` returns, in all four
  runtimes. A guard drops a record once `retainUntil <= now`, while a
  document was still accepted at exactly `retainUntil`, so at that instant
  it could be accepted with no record and executed again. The window is now
  half-open, as `expiresAt` already was.

  The shared `fixtures/consume/item11-digest.json` vectors gain an optional
  per-case `secondAt` and two boundary cases, run by all four runtimes.

- **runtime**: Digest item 11 over the received document, and check envelope types and nesting depth (#1171)

* fix(runtime)!: digest item 11 over the received document, and check envelope types and nesting depth

  Item 11's duplicate-execution digest is now taken over the document as
  received wherever a pipeline holds it, so two documents under one id that
  differ only in a member the payload type does not model, or in the spelling
  of a timestamp, are an idConflict rather than a duplicate:

  - Go ConsumeInbound digests ConsumeOptions.Received when set.
  - Dart consumeInbound digests `received` whenever it is passed (it did only
    for a forward read), and the HTTPS server, DIDComm and TSP consumers pass it.
  - Rust consume_inbound / consume_dispatched digest the received JSON under
    ProofPolicy::VerifyReceived, with or without a proof; the HTTPS server
    digests the body. New received_document_digest.

  TypeScript consumeInbound now checks the envelope before anything reads it:
  member types (string id/type and string-valued optional members, object
  payload/proof/ceremony, @context string/array/object) and a nesting bound of
  128 levels, refused malformedRequest and addressed only from string members.
  validateEnvelope and MAX_NESTING_DEPTH are exported.

  Dart consumeInbound refuses a document nested beyond maxNestingDepth (128)
  with malformedRequest instead of overflowing the stack, and the new
  parseTrustTaskDocument decodes a received value without throwing, returning
  a malformedRequest reason for a mistyped member.

  Shared vectors in fixtures/consume/item11-digest.json run in all four
  runtimes.

- **vta/webs/_shared**: A template's resolvedMethods is ignored, not refused (0.2 §9.2) (#1170)

VTI-KEY-008 (dtgwg-vti-spec#121) puts a top-level resolvedMethods member
  in every VTI node's own DID document, and VTI's built-in node templates
  carry it. §9.2 refused it as documentMember, so none of them could be
  used with vta/webs/dids/create/0.2. A did:webs document cannot render
  the member anyway: a did:webs node declares did:webs by using it (the
  open issue under VTI-KEY-009), so refusing the template protected
  nothing. It is now ignored, as @context is.

  Also notes that a post-quantum second signing key (vtc-host's ML-DSA-44
  pq-signing slot) has no did:webs representation at level 1 or under the
  key-role designation.

- **messaging/mux**: Revoke-all ends session attaches; accountBlocked covers ACLs narrowed below scope (#1165)

messaging/mux/revoke-all 0.1 (draft) now ends the member DID's session
  attaches admitted before it, on every connection, before answering, with
  reason epochBumped; a principal that carried the DID only through an
  attach gets the live detached event and no notice. The attach spec lists
  revoke-all and a blocked or removed account among the ways an attach
  ends. DetachReason's description says accountBlocked also covers ACLs
  that no longer cover the member's scope. Bindings regenerated
  (descriptions only).
