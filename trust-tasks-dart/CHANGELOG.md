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

## 0.9.37 — 2026-11-11


### Added

- **vta/webs/dids**: Level-1 did:webs identities for personas, relationships and integrations (0.1) (#1082)

create, get, list, update, rotate-keys and delete at 0.1, with the family's
  conventions and shared record under vta/webs/_shared/0.1. KERI v2 with JSON
  bodies; one Ed25519 signing key (kt 1) and one pre-rotated successor (nt 1),
  both derived by the VTA; aliases, key agreement and services as designations
  anchored by interaction events; hosted only, through a did-hosting server with
  method webs; remote first, rotations staged. Never a node's service DID
  (VTI-KEY-001). Draft; the did:webs integration is alpha.

  Bindings regenerated for Rust, TS, Go and Dart.



### Specifications

- **vtc/rooms/community/update**: Item 10 carries every profile member the community does not manage, recordMembers included (#1080)

Item 10 listed the members to carry over on a re-write as `tags`, `emoji`,
  `ext`, a list written before the room profile gained `recordMembers`. A
  community following it to the letter drops `recordMembers` on the next
  label or description edit, and the room's writers lose replies and
  reactions (`kind`, `inReplyTo`, `writtenAt`).

  Item 10 (0.2 and 0.3, identically) now names the rule rather than a list:
  carry over every member but `name` and `description`, naming the four
  there are today and any a later profile version adds. And a community that
  cannot read the current profile SHOULD NOT write one without them; the
  write is then pending under item 11, so it is retried rather than written
  blind.

  Prose only: no schema, bundle or generated type changes.

## 0.9.36 — 2026-11-10


### Added

- **messaging/mux**: ConnectionFull detach reason; didcomm-mux subprotocol binds a DIDComm socket (#1078)

* feat(messaging/mux): connectionFull detach reason; didcomm-mux subprotocol binds a DIDComm socket

## 0.9.35 — 2026-11-10


### Added

- **acl**: Purpose of use on grants and on memory reads (AclEntry 0.3; vta/memory put/delete/list 0.3, get 0.2) (#1074)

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



### Fixed

- **mux/grant**: Unknown-key rule fails closed on direct authentication; no exemption for a grant without recorded keys (#1075)

A grant that recorded no key-agreement keys exempted every grant on its DID from the DIDComm direct-authentication rule. A grant is now refused (didUnresolvable) when its keys cannot be read, an empty set means the DID listed none, and the rule is applied before a direct authentication succeeds, refusing it when it cannot be applied.

- **messaging/mux**: Compare a direct authentication with keys of its own relationship; send grantsExpiring for every unrenewed grant (#1072)


### Specifications

- **rooms**: Purpose of use on room reads and authority credentials (VTI-ACL-102, -110) (#1076)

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

## 0.9.34 — 2026-11-09


### Documentation

- **vta/dids**: Did:webs is eligible with the key-role designation extension (#1070)

* docs(vta/dids): did:webs is eligible with the key-role designation extension

  The did:webs method profile declared the method ineligible as published
  (criteria 4 and 6: no controller-chosen relationships, no room for
  keyRoles or revoked) and recommended an extension A: role keys anchored in
  the KEL, rendered into their roles' relationships with keyRoles and
  revoked, key-state keys in no relationship. affinidi-did-webs 0.9.1
  implements it as a key-role designation (an anchored ACDC), proposed to
  the did:webs specification.

  The profile now states the status as eligible with that extension and
  ineligible without it, and renders §4 as built: the record's schema and
  attributes, one standing record, accumulated revocations, the document's
  members, the fail-closed checks. It states the interop caveat: a resolver
  without the extension refuses the published did.json.

## 0.9.33 — 2026-11-09


### Added

- **messaging/mux**: DID multiplexing at a mediator (messaging/mux/*/0.1) (#1068)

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

- **vta/memory**: Versioned writes, tombstones, a change feed and named reads (put/delete/list 0.2, get 0.1) (#1067)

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

## 0.9.32 — 2026-11-09


### Documentation

- **vtc/badges**: Declare the known implementation of every badges task (#1061)


### Fixed

- **vtc/members/rotate**: A rotation onto did:scid or did:webs can be reported (#1064)

`vtc/members/rotate/0.1`'s response `method` allowed only `did:key` and
  `did:webvh`, but a community verifies a rotation onto a `did:scid:vh:1`
  identifier (VTI-KEY-161) and, in VTI, onto a `did:webs` (VTI-KEY-003,
  VTI-LNK-052): a successful rotation onto either had no conforming response.
  Appends `did:scid` and `did:webs` to the enum, in place (an appended enum
  value is an additive change), and says what `method` is.



### Other

- The community issues the badge credential (#1063)

## 0.9.31 — 2026-11-08


### Added

- **vtc/badges**: Claim codes and the badge rule counts (VTI-BDG-015, VTI-BDG-025 – 027) (#1059)

* feat(vtc/badges): claim codes and the badge rule counts (VTI-BDG-015, VTI-BDG-025 – 027)

## 0.9.30 — 2026-11-08


### Added

- **vtc/badges**: Show answers the caller's own awards (myAwards), so a holder can share one (#1057)

* feat(vtc/badges): show answers the caller's own awards (myAwards), so a holder can share one

  vtc/badges/awards/share and unshare (#1054) name an award, but no read answered a holder their own accepted award identifiers for a community badge: mine/list carries badges, show only myCount. vtc/badges/show/0.1#response gains the optional myAwards - the caller's own accepted awards of the badge, newest first, each with its shared - and conformance item 4 says so. Additive, on a draft.

- **auth/step-up**: Requests/show — the subject's wallet fetches a step-up refused to a delegated producer (auth/step-up/requests/show/0.1) (#1056)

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

## 0.9.29 — 2026-11-07


### Added

- **vtc/badges**: Awards/share and awards/unshare — a holder shows an award outside the community (vtc/badges/awards/{share,unshare}/0.1) (#1054)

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

## 0.9.28 — 2026-11-06


### Added

- **vtc/badges**: Member badges — community badges backed by groups, awards accepted by the member, kudos, Open Badges credentials (vtc/badges/*/0.1) (#1052)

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

## 0.9.27 — 2026-11-05


### Added

- **vtn/registry**: Check a party against the network's trust registry through the network, and the registry status for administrators (#1050)

vtn/registry/check/0.1 lets anyone ask a network to ask its trust registry whether a party is published as its member, returning the registry's own signed answer verbatim, so a verifier with no DIDComm or TSP session (a browser, or a registry that serves no HTTPS) can still check the registry rather than take the network's word for it. Unreachable is indeterminate, never not a member.

  vtn/registry/status/0.1 lets an administrator read the registry, the writer and whether it is connected, the last reconcile, and every record compared with what the entries project (ok, missing, stale, wrong).

- **vta/collection**: Settings/show and settings/set — collection by default per trust context, stored and changed at run time (#1049)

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

## 0.9.26 — 2026-11-05


### Added

- **vtc/networks/preview**: Read a network before joining it — its profile, required roles, and whether it lists the community (#1047)

## 0.9.25 — 2026-11-05


### Added

- **vta/pcs/voter**: Check a receipt after close — receipts/list 0.1, read 0.7 signs a tombstone read (#1045)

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

- **vtc/boards**: Appoint, remove and list a board's facilitators (#1044)

## 0.9.24 — 2026-11-05


### Added

- **rooms/keys**: Rooms/keys/watch and rooms/keys/changed — a key holder watches rooms for its member's wallet; act 0.12 lists rooms/watch (#1040)

A wallet whose member keys are held by its key holder cannot present as
  the member and has no address a host can reach, so it could not use
  rooms/watch (#1036).

- **did-management/stats/set-resolution**: Choose a slot's statistics resolution (#1041)

An owner can keep less statistical detail over time for their own DID (coarse, or totals only), or return it to the service's own choice; an administrator can set any level for any slot, including always keeping the finest series. Bindings regenerated.



### Specifications

- **vtc/elections**: A deleted group's DID is never a member party (VTI-VOT-029) (#1039)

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

## 0.9.23 — 2026-11-04


### Added

- **trust-task-discovery**: Publish 0.4, a responder advertises the horizon up to which it honours a stated expiresAt (#1030)

SPEC §7.2 (Bounding the record) applies a consumer's maximum age only where a
  document states no expiresAt, and since trust-tasks-rs 0.37 (#1021)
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

- **process-attestation**: Label WritersProof as the Holder, and check that an implementation's role names a party (#1029)

Follow-up to #994 and #997.

  - process-attestation/0.1 lists WritersProof in the { url, role, name } form
    #997 added, so the spec page shows which party it plays.
  - The outcome-evidence rule says "a relying party MUST NOT", not "a consumer":
    the rule binds whoever relies on the citing artifact, and "consumer" means a
    document's recipient (SPEC §7.2).
  - build-registry fails a knownImplementations role that names none of the
    specification's parties and is not "both". The meta-schema can only bound it
    as a string, and a typo would put an undefined party on the page.

- **process-attestation**: Declare outcome evidence, bind receipts by digest, add the CPoE profile (#994)

* spec(process-attestation): declare outcome evidence, bind receipts by digest, add the CPoE profile



### Website

- Show a task's outcome evidence and size bound, and which party an implementation plays (#997)

* site: show a task's outcome evidence and size bound, and which party an implementation plays

## 0.9.22 — 2026-11-04


### Added

- **vtc/boards**: Community boards — propose ideas, leave notes, vote on each accepted idea through its own election (vtc/boards/*/0.1) (#1025)

Thirteen tasks implementing the VTI Community Boards chapter (VTI-BRD-001 – VTI-BRD-080): create, update, list and show a board; propose, update, withdraw, decide (accept opens an election from the board's template) and select ideas; add, list, withdraw and hide notes. A board never reports tickets or ballots (VTI-BRD-033); the shared ElectionTemplate is a manifest less the members the community fills in per idea, and is never binding.

## 0.9.21 — 2026-11-04


### Added

- **vta/collection**: Claim, release and list who collects a persona DID's messages at the mediator (#1023)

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



### Specifications

- **vta/collection**: Category notifications, a disabled reason, and the 24-hour lease (#1024)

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

## 0.9.20 — 2026-11-03


### Added

- **vtn**: The Verifiable Trust Network's own Trust Tasks (vtn/*/0.1) (#1020)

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

- **vetting**: Recover or reset a hidden-vetting key (vtc/vetting/vetters/pcs-binding/{show,reset}/0.1, vta/pcs/vetter/recover/0.1) (#1018)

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

- **notifications**: Deposit to the VTA, the community's received notifications, and four fixes (#1017)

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

## 0.9.19 — 2026-11-03


### Added

- **git-ns**: Bridge event 0.6 and job 0.7 — orphaned namespaces, and binding an owner again (#1015)

## 0.9.18 — 2026-11-03


### Added

- **vtc/networks**: A community's side of Verifiable Trust Network membership (#1014)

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

- **notifications**: A generic notification family — notify, relay, and the VTA's list, show and dismiss (#1012)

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

- **voting**: A member-party election's ticket claim says nothing to an unproven claimant, and a presentation outage is indeterminate whatever the election (vtc/elections/tickets/issue/0.3, vtc/elections/show/0.6, vta/pcs/voter/register/0.5, vta/pcs/voter/read/0.6) (#1011)

Follows trustoverip/dtgwg-vti-spec#90 (VTI-VOT-015 - VTI-VOT-018,
  VTI-VOT-025).

- **voting**: An election put to a member party's members is shown only to a reader who proves that membership (vtc/elections/show/0.5, vtc/elections/list/0.5, vta/pcs/voter/read/0.5) (#1010)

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

- **voting**: A credential roll, proven when the ticket is claimed (voting/_shared/0.4, vtc/elections/tickets/issue/0.2) (#1008)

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

## 0.9.17 — 2026-11-02


### Added

- **vtc/rooms/community**: Archive, unarchive, remove and removal/cancel 0.1; get/list 0.4, members/add+list 0.2, memberships/list 0.2 (#1006)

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

## 0.9.16 — 2026-11-01


### Added

- **voting**: TextReleaseThreshold may be as low as 1, disclosed below 10 (voting/_shared/0.3) (#1002)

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

## 0.9.15 — 2026-11-01


### Added

- **vtc/elections/ballot-boxes/list**: 0.1 reads the community's trusted ballot boxes (#998)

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

## 0.9.14 — 2026-10-30


### Added

- **vta/webvh/dids/update**: 1.1 lists or removes an existing log's did:scid alias (#992)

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

- **peer-check**: Peer-check/ask 0.1 — a signed yes or no from a peer's own device (#973)

* feat(peer-check): peer-check/ask 0.1 — a signed yes or no from a peer's own device

  One party asks another a short question, such as "did you just ask me
  for this?", over a channel they already share. The responder's device
  prompts its user and returns a signed answer that echoes the challenge
  and carries the task digest of the request, so the asker can verify it
  against the responder's DID and it cannot be replayed against another
  ask.

  Draft. Specification, schema, negative examples and the regenerated Rust,
  TypeScript, Go and Dart bindings.

- **rooms/keys/act**: 0.9 completes rooms/records/put/0.4 (#990)

rooms/records/put/0.4 (#987) lets a record on an open room carry a file,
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

## 0.9.13 — 2026-10-30


### Added

- **rooms/records/put**: 0.4 lets an open room's record carry a file (#987)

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

- **vtc/admin/invites**: Create and list 0.2 — passkey invitations, with did optional (#989)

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

- **vta/dids**: Method-neutral key-role family, creation and recovery, with per-method profiles (#986)

* feat(vta/dids): method-neutral key-role family, creation and recovery, with per-method profiles



### Specifications

- **vtc/install/claim/finish**: An invitation binds the approver at finish, not at bootstrap (#988)

vtc/install/claim/finish/0.3 item 6 made the founder's approver binding wait
  for vtc/admin/bootstrap. On an invitation of an additional administrator —
  a token naming a DID whose administrator entry the invitation already wrote —
  bootstrap answers alreadyBootstrapped, so the binding never took effect and
  the invited administrator could answer no step-up.

  New item 7: when the community already has an administrator, the binding
  takes effect at finish, with the claim, as vtc/install/claim/passkey/finish
  0.1 item 9 already writes an invited administrator's entry at finish. The
  fresh-community rule (bind at bootstrap, discard if the token lapses) is
  unchanged. Prose only; no schema change.

## 0.9.12 — 2026-10-29


### Added

- **auth/step-up/approve-response**: 0.7 — the approver's own passkey assertion is evidence on its own (#983)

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

- **vtc/members/role/set**: A community role moves with its own task (#982)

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

- **vtc/install/claim/passkey**: Passkey install ceremony under its own slug (#976)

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

- **rooms/owner/group/remove**: 0.4 — remove a private room's member from the group (#975)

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



### Fixed

- Stamp issuedAt in whole seconds in every library (#970) (#979)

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

- **vta/contexts/delete**: 1.1 bounds its acceptance of 1.0 by 1.0's withdrawal (#981)

"A 1.1 consumer MUST still accept 1.0" read as a perpetual obligation. It
  only restated SPEC §5.2, which requires an implementation at M.N to accept
  every earlier MINOR, and §5.3.3 ends that obligation when the earlier version
  is withdrawn. 1.1 now says so: until 1.0 is withdrawn a 1.1 consumer accepts it
  and answers it as 1.0 specifies; afterwards it MAY refuse it with
  unsupportedVersion, and a producer MUST NOT send it.

  An in-place prose edit: 1.1 is a draft, and the change touches neither its
  schema nor its front matter (SPEC §5.2, editorial changes to a draft).

- **vtc/install/claim/passkey**: Prove possession of the passkey before any authority (#978)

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

## 0.9.11 — 2026-10-28


### Added

- **vta/contexts/delete**: 1.1 — settle host copies first; abandonHostCopies (#967)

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

## 0.9.10 — 2026-10-27


### Added

- **ts, go**: Trust-task-error/0.6 and the unsupportedExtension and indeterminate standard codes (#961)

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

- **registry**: Declare carried protocols in front matter (#959)

SPEC §9.4 Carried Protocols and §7.3 item 23 add a carries front-matter
  object naming the external protocol, version, defining reference and
  operation a specification carries.

  - spec.meta.schema.json accepts carries (all four members required).
  - The build records it in registry.json and checks §9.4 rule 1 across
    the tree: a slug carries one operation in every live version, and no
    two slugs carry the same operation of the same protocol version.
  - The spec page shows a Carries row linking the protocol.
  - registry/authorization/0.2 and registry/recognition/0.2 declare that
    they carry TRQP 2.0's authorization and recognition operations; their
    TRQP field-name sections now say so and name the party mapping.
  - CONTRIBUTING-SPECS gains "Carrying another protocol".
  - SPEC.md is regenerated from canonical main (bdf2cdd), which this
    needs for the §9.4 anchor.

  Part of trustoverip/dtgwg-trust-tasks-spec#43.



### Specifications

- **policy**: A consent decision carries its quorum and self-approval rule (#960)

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

## 0.9.9 — 2026-10-27


### Added

- The prebuilt specification modules are deprecated in all four libraries; generate the tasks you use (#954)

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

- **dart**: Parse every SPEC §6.1 Type URI form, so third-party specs get extended codes and extends routing (#952)

The Dart runtime recognised only the public registry's Type URIs. A new
  `TypeUri` (exported from the barrel, with `TypeUriVariant`, `TypeUriError`
  and `TypeUriFormatException`) parses all three §6.1 forms — the registry's,
  the path form under any authority (https URL, DID URL, …) and the URN form —
  and refuses what trust-tasks-rs's `TypeUri` refuses: `http` in every form, a
  `urn:` without `:spec:` or without an NID and prefix, a malformed or reserved
  slug, and a version that is not MAJOR.MINOR.

  - `slugFromTypeUri`, and with it `extendedCode` / `familyCode`, accept every
    form; codes stay authority-free `<slug>:<local>`, as Rust's
    `TrustTaskCode::Extended` renders them. Invalid input still throws
    `ArgumentError`.
  - `extensionChain`, `extendsTo` and `readForVersion` walk a declared-extension
    chain with `TypeUri.withVersion`: same authority, form and slug, only the
    version changed, so a chain never crosses authorities and a third-party
    document never routes to a registry spec of the same slug.
  - Fixes `_splitVersion`, which split the version on the last `/` and so found
    none in a URN-form Type URI: a URN document was never routed forward.



### Documentation

- An extended error code is read against the Type URI it answers, in SPEC.md and all four libraries (#953)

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

## 0.9.8 — 2026-10-26


### Added

- **dart**: Dart run trust_tasks:generate generates only the tasks an application pins (#942)

* feat(dart): generate only the tasks an application pins, with dart run trust_tasks:generate

  `trust-tasks-dart/bin/generate.dart` reads a trust-tasks.lock and the bundles
  vendored beside it, checks each bundle's SHA-256 against the lock, and writes
  one library per pinned version to <out>/<slug>/v<M>_<N>/payload.dart plus an
  extends_index.dart — the same API as the prebuilt lib/specs/ libraries,
  importing the runtime as package:trust_tasks. An independent port of
  scripts/build-dart-bindings.mjs with bundles as input; no new dependencies
  (SHA-256 and the lockfile reader are in-package).

  scripts/check-dart-consumer-generation.mjs runs it over every bundle in the
  registry and compares with the prebuilt tree: 458 libraries identical, 662
  identical declaration for declaration in a different top-level order (the
  bundle does not carry $defs order), every embedded schema JSON-equal.
  examples/consumer-app-dart pins the same three tasks as examples/consumer-app.

## 0.9.7 — 2026-10-26

## 0.9.6 — 2026-10-26


### Added

- **specs**: A version may declare it extends an earlier one, and every library reads the newer version as the older (#922)

* feat(specs): an extends declaration the build checks, and that keeps references along its chain current

- **codegen**: Superseded and retired spec versions are deprecated in every library, and withdrawn ones leave them in a quarterly batch (#921)

* feat(go): mark superseded and retired spec versions deprecated, and omit withdrawn ones

  Every generated request package now exports `const Deprecation` (empty for a
  current version, otherwise "superseded by <slug>/<M.N>", "retired; use
  <slug>/<M.N>" or "retired"), and a deprecated version's Payload and Response
  types carry a `// Deprecated:` paragraph. A version with `status: withdrawn`
  gets no package at all. The rule is derived independently from front matter,
  per SPEC "Superseded and Withdrawn Versions".

- **vault**: Vault/credentials/get 0.2 returns an SD-JWT or an mdoc, not only a JSON object (#919)

get/0.1 answered with `credential`, a JSON object, so a maintainer holding an
  SD-JWT (a compact string) or an mdoc (CBOR) had no conforming answer: it could
  neither return the body nor turn it into an object without destroying the
  proof the body carries.

  0.2 returns the body the way receive/0.1 accepts it: `credential` for a JSON
  object, `credentialBase64` for anything else, exactly one of the two, plus a
  required `format` (an OpenID4VC format identifier: ldp_vc, dc+sd-jwt,
  mso_mdoc, jwt_vc_json) so a consumer never sniffs the body. The request is
  unchanged. 0.1 is retired, superseded by 0.2; references to it now name 0.2.

- **build**: Fail the build on a reference to a superseded spec version, and bring every current spec up to date (#918)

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

- **vtc/storage**: Vtc/storage/configs/retire 0.2 — refuse while a migration targets the config (#912)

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

- **specs**: Re-pin auth/step-up/start to approve-request 0.5, and point stale version references at current versions (#913)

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

## 0.9.5 — 2026-10-24


### Added

- **rooms**: Rooms/keys/act 0.8 — records prune and retention set (#910)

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

- **build**: Lint that every instant is named <event>At, and rename serverTime to respondedAt (#911)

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

- **specs**: Naming consistency — event instants, one spelling per concept, durations name their unit, in 69 new spec versions (#907)

* feat(build): the wire-conventions lint requires an integer duration to name its unit



### Specifications

- **git-ns**: Nested repository paths for forges with subgroups (#760)

* spec(git-ns): copy each affected version to its next version, unchanged

  Mechanical copy so the next commit shows only what the new versions change.

## 0.9.4 — 2026-10-23


### Added

- **specs**: One spelling for instants, pagination, since and created, in 74 new spec versions (#901)

* spec(auth/oob, vtc/auth): instants are RFC 3339 strings named *At

## 0.9.3 — 2026-10-23

## 0.9.2 — 2026-10-22


### Added

- **vault/credentials/present**: Present a held credential to a verifier the client names, bound to its nonce, disclosing only the named claims (#871)

* feat(vault/credentials/present): present a held credential to a verifier the client names, bound to its nonce, disclosing only the named claims

  A client that holds no holder key (a browser wallet, a phone) could not
  carry a presentation to a verifier that takes one inside its own request
  document, such as vtc/directory/card/present: credential-exchange/present
  answers only a verifier that asks the agent. The maintainer now signs as the
  credential's subject for a named audience and nonce, refuses over-disclosure
  of a credential without selective disclosure (wouldOverDisclose), records the
  disclosure before answering, and conflates custody failures as notFound.

- **vta/webvh/dids/create**: 1.2 chooses the did:scid identity and the alsoKnownAs alias (#862)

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

- **rooms/records/prune**: A room states how long it keeps its records, and an administrator prunes what that rule makes eligible (#868)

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

- **vtc/rooms/storage**: Migrate 0.2 and rooms/get 0.2 — reassignment, retry ownership, resume without re-consent, orphans, pause reporting, queueing (#867)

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

- **vtc/storage**: Ambient and sealed storage auth — roleArn, room-scoped credential rules, sealed cleartext schema, host gating (#866)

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

- **vtc/admin/events**: 0.4 adds a communityRooms topic — the owner's view of the rooms the community owns (#864)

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

- A replay record is kept until the skew-extended window closes, so a late replay cannot execute twice (#872)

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

- **rooms/epoch/prune**: 0.2 — the host keeps the room's epoch floor, and members' key holders forget what they hold below it (#869)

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

- **rooms/records**: A record says what kind of claim it is, what it cites, what it may be used for, and when it lapses (#865)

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

## 0.9.1 — 2026-10-21


### Fixed

- **voting**: Trustees and voters act only on signed evidence; the community authorizes decryption; the key needs t dealers; ballots bind their tag (#860)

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

## 0.9.0 — 2026-10-21


### Added

- **persona**: Star a directory member whose DID you have not been shown — persona/contact/put/1.1 linking form (#858)

A community directory shows members' DIDs to other members only where each member chooses to, so most entries a holder reads carry no DID to file a contact under, and persona/contact/put/1.1 required one (subjectDid) to keep a star, a petname or a list on anyone.

  put/1.1 gains a third form, LINKING: directoryRef + knownByPersona, without contactId, subjectDid, document or credentialRefs. The agent finds the contact it keeps for that directory entry and persona, or makes one (rev 1, an empty document, no subjectDid), and appends no revision. A later filing naming the member's DID is a contact of its own and is not merged with the linked one (item 4, extended). Two invalid examples pin the form's edges.

  get/1.1 and list/1.1 responses: subjectDid is no longer required — absent for a linked contact.
