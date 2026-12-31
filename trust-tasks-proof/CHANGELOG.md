# Changelog

All notable changes to `trust-tasks-proof` are documented in this file.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/);
this crate versions independently of `trust-tasks-rs` — it takes its own
leading bump when a `trust-tasks-rs` break reaches it, rather than aligning
to that crate's number (see the `0.6.5` → `0.7.0` release for the shape).

## [0.51.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.51.1...trust-tasks-proof-v0.51.2) — 2026-12-31


## [0.51.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.51.0...trust-tasks-proof-v0.51.1) — 2026-12-29


### Added

- **trust-tasks-proof**: Resolve again before refusing a key the cached DID document does not list ([#1704](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1704))

* feat(trust-tasks-proof): resolve again before refusing a key the cached DID document does not have

  An issuer that adds a signing key is refused by every consumer whose cached
  copy of its DID document is older than the key. With
  `CachedDidResolver::with_refresh(interval)`, `Verifier` resolves the document
  once more, past the cache, before it refuses such a proof. It does so once for
  a document, a proof set included, and once an interval for a DID, whether or
  not the resolution succeeds, since anyone can name a method that does not
  exist.

  A bad signature, and a key the document has but does not list for the proof's
  purpose, are refused as before. When the new resolution fails, the cached copy
  stays and the proof is refused for the reason it had.

  It is off unless `with_refresh` is called. A resolver of your own takes part
  through the new `ProofPurposeResolver::refresh`, whose default changes nothing.
  Needs affinidi-did-resolver-cache-sdk 0.11.8 for `DIDCacheClient::refresh`.



## [0.51.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.50.0...trust-tasks-proof-v0.51.0) — 2026-12-24

### Changed

- Released as a breaking version because it depends on, and exposes, a crate whose release is breaking: `trust-tasks-rs` 0.49.0.


## [0.50.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.49.0...trust-tasks-proof-v0.50.0) — 2026-12-17

### Changed

- Released as a breaking version because it depends on, and exposes, a crate whose release is breaking: `trust-tasks-rs` 0.48.0.


## [0.49.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.48.1...trust-tasks-proof-v0.49.0) — 2026-12-17


### Added

- **rs, ts, go, dart**: A proof may be a proof set, in all four libraries (SPEC §4.7.4) ([#1587](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1587))

Lands on main the change reviewed and merged as #1586, which merged into
  framework-spec/bump after #1584 had already been squashed into main, so it
  never reached main. Cherry-picked unchanged from 67fcefe20.



## [0.48.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.48.0...trust-tasks-proof-v0.48.1) — 2026-12-15


### Fixed

- **proof**: Accept the did:key #vm verification method for ML-DSA (did-key-spec#78) ([#1563](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1563))

did-key-spec#78 pins an ML-DSA / SLH-DSA did:key to the base64url
  header and the fixed #vm fragment. The did:key purpose rule required
  the fragment to repeat the key id, and the bounds check required a
  base58btc did:key for every suite, so a spec-form ML-DSA did:key proof
  was refused. The did:key purpose rule now takes the fragment did:key
  fixes for the key type (the legacy #<key id> stays accepted), and the
  bounds check reads an ML-DSA / SLH-DSA did:key as base64url.

  Raises the affinidi-encoding (0.2.4), affinidi-did-common (0.6.5) and
  affinidi-data-integrity (0.11.1) floors to the releases that implement
  the spec.



## [0.48.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.47.0...trust-tasks-proof-v0.48.0) — 2026-12-13


### Fixed

- **rs**: Require the TDK 0.55 generation in trust-tasks-proof and trust-tasks-tsp; drop chrono ([#1559](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1559))

trust-tasks-proof 0.47 accepted affinidi-data-integrity and
  affinidi-did-resolver-cache-sdk across the 0.10 and 0.11 generations. Their
  types cross its API (`SignOptions` is re-exported, `CachedDidResolver` takes
  the caller's `DIDCacheClient`), so a lock that kept the proof crate on 0.10
  beside a caller on 0.11 (affinidi-messaging-sdk 0.55) failed to type-check.
  Both crates now require the 0.11 generation, and trust-tasks-tsp requires
  affinidi-tsp 0.7 (its `PrivateVid`/`ResolvedVid` cross the API the same way).

  With affinidi-data-integrity 0.11, `SignOptions::with_created` takes a
  `SystemTime`: the proof tests and the HCP demo use it, the chrono
  dev-dependency goes, and so does the RUSTSEC-2026-0543 (chrono unmaintained)
  ignore in deny.toml. chrono is no longer in the lock.



## [0.47.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.46.1...trust-tasks-proof-v0.47.0) — 2026-12-13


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



## [0.46.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.46.0...trust-tasks-proof-v0.46.1) — 2026-12-12


### Added

- **proof**: Verify ML-DSA proofs from did:web and did:webvh keys ([#1535](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1535))

CachedDidResolver mapped only the Ed25519, X25519, P-256, P-384 and
  secp256k1 multicodecs, so every ML-DSA verification method in a resolved
  DID document was refused as "unsupported multicodec 0x1210", and an
  ML-DSA Trust Task proof verified only from a did:key signer.

  With the `ml-dsa` feature the resolver now maps the mldsa-44-pub,
  mldsa-65-pub and mldsa-87-pub Multikeys (0x1210, 0x1211, 0x1212), and
  the RFC 9964 AKP publicKeyJwk whose alg names the parameter set, to
  KeyType::MlDsa44 / MlDsa65 / MlDsa87. The feature now also turns on the
  ML-DSA support of affinidi-crypto and affinidi-did-common, and with
  affinidi-data-integrity 0.10.1 verifies mldsa44-jcs-2024,
  mldsa44-rdfc-2024, mldsa65-jcs-2024, mldsa65-rdfc-2024 and
  mldsa87-jcs-2024. Each suite takes only its own parameter set's key: a
  proof whose verificationMethod resolves to another parameter set, or to
  a classical key, is refused as an issuer mismatch before any signature
  is checked.

  The proofValue bound reads mldsa65-* proofs as base64url (`u`), the
  encoding the W3C draft and affinidi-data-integrity use for them; the
  other ML-DSA suites stay base58btc.

  The TDK floors move to affinidi-data-integrity 0.10.1, affinidi-crypto
  0.5.2 and affinidi-did-common 0.6.2 (dev: affinidi-secrets-resolver
  0.7.2). CI now runs the crate's tests with `ml-dsa`, which no workspace
  crate enables.



### Fixed

- **proof**: Accept the W3C base64url proofValue for mldsa44 suites ([#1536](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1536))

The W3C Quantum-Resistant Cryptosuites draft encodes every suite's
  proofValue "using the base-64-url-nopad header and alphabet" (section
  DataIntegrityProof), its signed-mldsa44-jcs-2024.json vector carries a `u`
  proofValue, and the framework SPEC.md table of pinned suites says base64url
  for mldsa44-jcs-2024. The proofValue bounds check accepted only base58btc
  (`z`) for mldsa44-*, so it refused W3C-conformant proofs.

  mldsa44-jcs-2024 and mldsa44-rdfc-2024 now accept `u`, and keep accepting
  `z`, which affinidi-data-integrity 0.10.1 and earlier sign. Each base is held
  to its own length bound before anything is decoded. mldsa65-* (`u`) and the
  TDK-defined mldsa87-jcs-2024 (`z`) keep one base each.



## [0.46.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.45.1...trust-tasks-proof-v0.46.0) — 2026-12-05

### Changed

- Released as a breaking version because it depends on, and exposes, a crate whose release is breaking: `trust-tasks-rs` 0.45.0.


## [0.45.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.45.0...trust-tasks-proof-v0.45.1) — 2026-12-04


### Fixed

- **proof**: Require the affinidi TDK 0.53 generation ([#1495](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1495))

Raise the floors of affinidi-data-integrity (0.10), affinidi-crypto (0.5), affinidi-encoding (0.2), affinidi-did-resolver-cache-sdk (0.10) and affinidi-did-common (0.6); upper bounds unchanged. With the floors still on the previous generation, a lock that already held it kept it for this crate after the rest of the graph moved on, building two copies of each TDK crate (Secret: AffinidiSigner and similar compile errors). Every downstream TDK 0.53 migration had to work around this with targeted cargo update. No source change; the workspace lock already resolves to these versions.



## [0.45.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.44.5...trust-tasks-proof-v0.45.0) — 2026-12-02


### Build & CI

- **didcomm,didcomm-v1,tsp**: Build on the affinidi TDK 0.53 generation ([#1482](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1482))

* build(didcomm,didcomm-v1,tsp)!: build on the affinidi TDK 0.53 generation

  affinidi-messaging-didcomm 0.16 -> 0.17, affinidi-messaging-didcomm-v1
  0.3 -> 0.4 and affinidi-tsp 0.5 -> 0.6, from the TDK's coordinated
  breaking release (affinidi-tdk-rs #1204). Each binding exposes those
  crates' types (envelopes, secrets, VIDs) in its public API, so each is a
  breaking release; release-propagate-breaks carries it to the trust-tasks
  facade. No binding source changed: none used the removed API.

  trust-tasks-didcomm's dev-dependencies move with it
  (secrets-resolver 0.7, crypto 0.5).



## [0.44.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.44.4...trust-tasks-proof-v0.44.5) — 2026-12-02


### Fixed

- **proof**: Accept the next affinidi TDK generation alongside the current one ([#1478](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1478))

Widen affinidi-crypto to <0.6, affinidi-data-integrity to <0.11,
  affinidi-did-common to <0.7 and affinidi-did-resolver-cache-sdk to <0.11. The
  TDK's messaging SDK depends on this crate, and its coordinated breaking release
  (affinidi-tdk-rs#1204) cannot resolve while this crate caps those crates below
  the new versions. Nothing used here changes in that release. No source change;
  resolution against today's published versions is unchanged.



## [0.44.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.44.3...trust-tasks-proof-v0.44.4) — 2026-12-01


## [0.44.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.44.2...trust-tasks-proof-v0.44.3) — 2026-12-01


## [0.44.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.44.1...trust-tasks-proof-v0.44.2) — 2026-11-30


## [0.44.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.44.0...trust-tasks-proof-v0.44.1) — 2026-11-29


## [0.44.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.43.0...trust-tasks-proof-v0.44.0) — 2026-11-28


## [0.43.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.42.0...trust-tasks-proof-v0.43.0) — 2026-11-27


## [0.42.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.41.6...trust-tasks-proof-v0.42.0) — 2026-11-27


## [0.41.6](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.41.5...trust-tasks-proof-v0.41.6) — 2026-11-25


## [0.41.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.41.4...trust-tasks-proof-v0.41.5) — 2026-11-25


## [0.41.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.41.3...trust-tasks-proof-v0.41.4) — 2026-11-25


## [0.41.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.41.2...trust-tasks-proof-v0.41.3) — 2026-11-25


## [0.41.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.41.1...trust-tasks-proof-v0.41.2) — 2026-11-24


## [0.41.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.41.0...trust-tasks-proof-v0.41.1) — 2026-11-24


## [0.41.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.40.5...trust-tasks-proof-v0.41.0) — 2026-11-24


### Build & CI

- **rs**: Move to the affinidi-tdk 0.49 generation and jsonwebtoken 12 ([#1352](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1352))

* test(https): unwrap the fallible HMAC key constructors of jsonwebtoken 12

  jsonwebtoken 12 returns a Result from EncodingKey::from_secret and DecodingKey::from_secret, because it rejects empty HMAC keys. Test code only.



## [0.40.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.40.4...trust-tasks-proof-v0.40.5) — 2026-11-19


## [0.40.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.40.3...trust-tasks-proof-v0.40.4) — 2026-11-17


## [0.40.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.40.2...trust-tasks-proof-v0.40.3) — 2026-11-17


## [0.40.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.40.1...trust-tasks-proof-v0.40.2) — 2026-11-16


### Fixed

- **proof**: Accept the next affinidi TDK generation alongside the current one ([#1325](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1325))

trust-tasks-proof's `affinidi` backend now accepts version ranges for the
  affinidi crates instead of a single minor each: affinidi-crypto >=0.3,<0.5,
  affinidi-encoding >=0.1,<0.3, affinidi-did-common >=0.4.7,<0.6,
  affinidi-did-resolver-cache-sdk >=0.8.53,<0.10 and affinidi-data-integrity
  >=0.8.7,<0.10.

  The affinidi TDK is about to take a coordinated breaking release of those
  crates, and its messaging SDK depends on this crate. With single-minor pins the
  TDK workspace cannot move: it would build two copies of each crate and the
  `DIDCacheClient` this crate takes would no longer match the SDK's. None of the
  APIs used here change in that release, so the crate builds against either
  generation. Resolution against today's published versions is unchanged
  (Cargo.lock does not move), and the existing tests pass.



## [0.40.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.40.0...trust-tasks-proof-v0.40.1) — 2026-11-16


## [0.40.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.39.0...trust-tasks-proof-v0.40.0) — 2026-11-14


## [0.39.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.38.0...trust-tasks-proof-v0.39.0) — 2026-11-13


### Build & CI

- **proof, didcomm**: Affinidi-crypto 0.3 and the matching Affinidi releases ([#1265](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1265))

* build(proof,didcomm): affinidi-crypto 0.3 and the matching Affinidi releases

  trust-tasks-proof requires affinidi-crypto 0.3, affinidi-data-integrity
  0.8.7, affinidi-did-common 0.4.7 and affinidi-did-resolver-cache-sdk
  0.8.53, the releases built on affinidi-crypto 0.3, so its KeyType is the
  one those crates use. The trust-tasks-didcomm dev dependencies move to
  affinidi-crypto 0.3 and affinidi-messaging-didcomm 0.15.14, and the
  affinidi-secrets-resolver dev dependencies to 0.5.18.

  The mediator integration test leaves the tree for now: the published
  test-mediator 0.16 / messaging-sdk 0.32 build on affinidi-crypto 0.2 and
  no longer compile beside affinidi-messaging-didcomm 0.15.14.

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



## [0.38.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.37.15...trust-tasks-proof-v0.38.0) — 2026-11-12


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

- **proof,ts-proof,go-proof,dart-proof**: Follow the JCS cryptosuites' @context rule in all four proof backends ([#1233](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1233))

Signers copy a document's @context into the proof (eddsa-jcs-2022 /
  ecdsa-jcs-2019 section 3.3.1 step 2). Verifiers hash the proof
  configuration as received, and refuse a proof whose @context is not
  exactly the document's (section 3.3.2 step 4, held to equality because a
  ProofVerifier returns no verified document). The Dart verifier no longer
  lets ssi copy the document's @context into the configuration, which made
  it refuse what the other three signers emit. Documents without @context
  get byte-identical proofs. Six shared vectors in fixtures/proof pin the
  behaviour in every library.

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

- **https,proof**: Verify client response proofs as received, hold error responses to them, and bound DID resolution by default ([#1204](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1204))

* fix(https,proof)!: verify client response proofs as received, hold error responses to them, and bound DID resolution by default

  HttpsClient verified a response's proof over the parsed and re-serialised
  document, so a valid signature over, for example, an issuedAt written with
  +00:00 was refused. It now verifies over the body exactly as received, as
  the server already does.

  With a response verifier configured, a trust-task-error response is now
  returned as TrustTaskError only when its proof verifies and its issuer and
  recipient match the configured VIDs. Otherwise it is returned as the new
  ClientError::UnverifiedErrorResponse, which keeps the document for
  diagnostics but marks it as unattested. ClientError is now non_exhaustive.

  HttpsServer with a verifier and no explicit DID-method choice now accepts
  did:key only (DEFAULT_ALLOWED_DID_METHODS). allowed_did_methods widens it;
  the new allow_any_did_method lifts it. A server without a verifier is
  unchanged.

  CachedDidResolver now gives every resolution a deadline
  (DEFAULT_RESOLUTION_TIMEOUT, 10 s, with_timeout) and refuses a DID naming
  localhost or a loopback, private-network or link-local address before the
  client is called (allow_private_hosts opts out). with_host_filter adds a
  caller-supplied host allow-list.

- **go-proof, ts-proof, dart-proof**: Check proofPurpose and expires, and sign with authentication by default ([#1168](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1168))

* fix(go-proof, ts-proof, dart-proof)!: check proofPurpose and expires, and sign with authentication by default

  The Go, TypeScript and Dart proof verifiers accepted any non-empty
  proofPurpose, including keyAgreement, and none of the four read a proof's
  expires. They now apply the rule trust-tasks-proof (Rust) already applies
  (SPEC §4.7.3):

  - proofPurpose must be authentication, assertionMethod,
    capabilityInvocation or capabilityDelegation; keyAgreement and any other
    value are malformedProof.
  - Dart's withResolver path checks that the issuer's DID document lists the
    exact verificationMethod under the relationship proofPurpose names (by
    absolute reference, relative fragment, or embedded), defines it under
    verificationMethod, and names the issuer as its controller. The document
    is resolved once per verification and shared with ssi.
  - expires, when present, must be a dateTimeStamp (Z or an explicit offset)
    that has not passed; no clock-skew allowance. All four runtimes.
  - The Go, TypeScript and Dart signers default proofPurpose to
    authentication, as the Rust signer does, and refuse a purpose naming no
    signing relationship.
  - TypeScript verifies Ed25519 with RFC 8032 decoding ({ zip215: false }),
    as Go, Rust and Dart do.

  Three shared vectors (fixtures/proof) are correctly signed and must fail in
  every runtime: proofPurpose keyAgreement, an unrecognised proofPurpose, and
  a passed expires.

- **proof, ts-proof, dart-proof, dart-didcomm, ceremony**: Bound multibase decoding of unauthenticated values ([#1167](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1167))

* fix(proof, ts-proof, dart-proof): bound base58 decoding of proofValue and did:key

  The Rust, TypeScript and Dart proof verifiers decode a proof's proofValue
  and its did:key multikey with base58btc decoders whose cost grows with
  the square of the input length, and they do so before any signature is
  checked. A 1 MiB value took about 50 s per field in trust-tasks-proof
  (release build), and would take minutes in the Dart package and in the
  TypeScript package on @scure/base 2.0-2.3 (2.4 refuses over 4096
  characters itself).

  Each verifier now refuses a base58btc value longer than 175 characters
  before decoding it, or one that decodes to more than 128 bytes - the
  bounds the Go module adopts in #1166. The largest value any of them reads
  is a 96-byte P-384 signature; a did:key multikey is at most 51 bytes;
  175 = ceil(128 * log 256 / log 58).

  Nothing that could verify before is refused: a value over the bounds
  always decoded to more bytes than any supported key or signature.



## [0.37.15](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.37.14...trust-tasks-proof-v0.37.15) — 2026-11-11


## [0.37.14](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.37.13...trust-tasks-proof-v0.37.14) — 2026-11-10


## [0.37.13](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.37.12...trust-tasks-proof-v0.37.13) — 2026-11-10


## [0.37.12](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.37.11...trust-tasks-proof-v0.37.12) — 2026-11-09


## [0.37.11](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.37.10...trust-tasks-proof-v0.37.11) — 2026-11-09


## [0.37.10](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.37.9...trust-tasks-proof-v0.37.10) — 2026-11-08


## [0.37.9](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.37.8...trust-tasks-proof-v0.37.9) — 2026-11-08


## [0.37.8](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.37.7...trust-tasks-proof-v0.37.8) — 2026-11-07


## [0.37.7](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.37.6...trust-tasks-proof-v0.37.7) — 2026-11-06


## [0.37.6](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.37.5...trust-tasks-proof-v0.37.6) — 2026-11-05


## [0.37.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.37.4...trust-tasks-proof-v0.37.5) — 2026-11-05


## [0.37.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.37.3...trust-tasks-proof-v0.37.4) — 2026-11-05


## [0.37.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.37.2...trust-tasks-proof-v0.37.3) — 2026-11-05


## [0.37.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.37.1...trust-tasks-proof-v0.37.2) — 2026-11-04


## [0.37.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.37.0...trust-tasks-proof-v0.37.1) — 2026-11-04


## [0.37.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.36.10...trust-tasks-proof-v0.37.0) — 2026-11-04


## [0.36.10](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.36.9...trust-tasks-proof-v0.36.10) — 2026-11-03


## [0.36.9](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.36.8...trust-tasks-proof-v0.36.9) — 2026-11-03


## [0.36.8](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.36.7...trust-tasks-proof-v0.36.8) — 2026-11-03


## [0.36.7](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.36.6...trust-tasks-proof-v0.36.7) — 2026-11-02


## [0.36.6](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.36.5...trust-tasks-proof-v0.36.6) — 2026-11-01


## [0.36.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.36.4...trust-tasks-proof-v0.36.5) — 2026-11-01


## [0.36.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.36.3...trust-tasks-proof-v0.36.4) — 2026-10-30


## [0.36.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.36.2...trust-tasks-proof-v0.36.3) — 2026-10-30


## [0.36.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.36.1...trust-tasks-proof-v0.36.2) — 2026-10-29


## [0.36.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.36.0...trust-tasks-proof-v0.36.1) — 2026-10-28


## [0.36.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.35.4...trust-tasks-proof-v0.36.0) — 2026-10-27


## [0.35.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.35.3...trust-tasks-proof-v0.35.4) — 2026-10-27


## [0.35.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.35.2...trust-tasks-proof-v0.35.3) — 2026-10-26


### Fixed

- **rs**: The transport crates depend on trust-tasks-rs's runtime only ([#939](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/939))

trust-tasks-didcomm, -didcomm-v1, -tsp, -https, -proof and
  -capability-client depended on trust-tasks-rs with its default features,
  which are every specification family. Cargo unifies features across the
  graph, so an application that generates only the tasks it pins
  (trust-tasks-build) still compiled every prebuilt module as soon as it
  depended on any transport, and the facade route in GETTING-STARTED
  (`trust-tasks` with default-features = false and runtime_path) got every
  family anyway.

  None of these crates uses a specification module outside its tests,
  examples and doc examples, so each now depends on the runtime alone
  (default-features = false) and enables `acl` (and `task-consent` for
  trust-tasks-https) as a dev-dependency feature for those.

  Verified per crate in isolation, so no other workspace member can switch
  the families back on: `cargo tree -e features` shows trust-tasks-rs with
  no features for each, and each crate's tests, examples and doctests pass
  with --all-features.

  An application that reached a family's types only because a transport
  switched every family on must now enable that family (or the `all-specs`
  default) on trust-tasks-rs itself.



## [0.35.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.35.1...trust-tasks-proof-v0.35.2) — 2026-10-26


## [0.35.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.35.0...trust-tasks-proof-v0.35.1) — 2026-10-26


## [0.35.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.34.2...trust-tasks-proof-v0.35.0) — 2026-10-26


## [0.34.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.34.1...trust-tasks-proof-v0.34.2) — 2026-10-24


## [0.34.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.34.0...trust-tasks-proof-v0.34.1) — 2026-10-23


## [0.34.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.33.2...trust-tasks-proof-v0.34.0) — 2026-10-23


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



## [0.33.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.33.1...trust-tasks-proof-v0.33.2) — 2026-10-22


### Fixed

- **trust-tasks-proof**: A did:scid key named with its src locator verifies ([#863](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/863))

* fix(trust-tasks-proof): a did:scid key named with its src locator verifies

  A did:scid identity is the bare DID `did:scid:vh:1:<scid>`; its resolved
  document lists its keys under it. A signer may name its key with the `?src=`
  locator a verifier needs to fetch the log (`did:scid:vh:1:<scid>?src=host#key-1`),
  and `CachedDidResolver` compared that reference, and the DID it carries, to the
  document's ids by exact string, so the proof never verified.

  The resolver now strips a did:scid `src` (affinidi_did_common::scid, which
  touches nothing else) before checking the document id, the relationship
  listing and the controller. The issuer binding is unchanged and stays exact
  (SPEC §4.8): a signer writes `issuer` and its verificationMethod in the same
  form, and a test pins that a mixed pair is still refused.

  Needs affinidi-did-common 0.4.4 (the `scid` module) once it is released.



## [0.33.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.33.0...trust-tasks-proof-v0.33.1) — 2026-10-21


## [0.33.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.32.10...trust-tasks-proof-v0.33.0) — 2026-10-21


## [0.32.10](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.32.9...trust-tasks-proof-v0.32.10) — 2026-10-21


## [0.32.9](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.32.8...trust-tasks-proof-v0.32.9) — 2026-10-21


## [0.32.8](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.32.7...trust-tasks-proof-v0.32.8) — 2026-10-21


## [0.32.7](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.32.6...trust-tasks-proof-v0.32.7) — 2026-10-20


## [0.32.6](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.32.5...trust-tasks-proof-v0.32.6) — 2026-10-20


## [0.32.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.32.4...trust-tasks-proof-v0.32.5) — 2026-10-20


## [0.32.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.32.3...trust-tasks-proof-v0.32.4) — 2026-10-19


## [0.32.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.32.2...trust-tasks-proof-v0.32.3) — 2026-10-19


## [0.32.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.32.1...trust-tasks-proof-v0.32.2) — 2026-10-19


## [0.32.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.32.0...trust-tasks-proof-v0.32.1) — 2026-10-19


## [0.32.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.31.16...trust-tasks-proof-v0.32.0) — 2026-10-18


## [0.31.16](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.31.15...trust-tasks-proof-v0.31.16) — 2026-10-18


## [0.31.15](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.31.14...trust-tasks-proof-v0.31.15) — 2026-10-17


## [0.31.14](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.31.13...trust-tasks-proof-v0.31.14) — 2026-10-17


## [0.31.13](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.31.12...trust-tasks-proof-v0.31.13) — 2026-10-16


## [0.31.12](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.31.11...trust-tasks-proof-v0.31.12) — 2026-10-16


## [0.31.11](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.31.10...trust-tasks-proof-v0.31.11) — 2026-10-16


## [0.31.10](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.31.9...trust-tasks-proof-v0.31.10) — 2026-10-16


## [0.31.9](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.31.8...trust-tasks-proof-v0.31.9) — 2026-10-16


## [0.31.8](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.31.7...trust-tasks-proof-v0.31.8) — 2026-10-15


## [0.31.7](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.31.6...trust-tasks-proof-v0.31.7) — 2026-10-15


## [0.31.6](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.31.5...trust-tasks-proof-v0.31.6) — 2026-10-15


## [0.31.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.31.4...trust-tasks-proof-v0.31.5) — 2026-10-15


## [0.31.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.31.3...trust-tasks-proof-v0.31.4) — 2026-10-15


## [0.31.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.31.2...trust-tasks-proof-v0.31.3) — 2026-10-15


## [0.31.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.31.1...trust-tasks-proof-v0.31.2) — 2026-10-14


## [0.31.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.31.0...trust-tasks-proof-v0.31.1) — 2026-10-14


## [0.31.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.30.2...trust-tasks-proof-v0.31.0) — 2026-10-13


## [0.30.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.30.1...trust-tasks-proof-v0.30.2) — 2026-10-13


## [0.30.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.30.0...trust-tasks-proof-v0.30.1) — 2026-10-12


## [0.30.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.29.0...trust-tasks-proof-v0.30.0) — 2026-10-11


## [0.29.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.28.1...trust-tasks-proof-v0.29.0) — 2026-10-11


## [0.28.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.28.0...trust-tasks-proof-v0.28.1) — 2026-10-11


## [0.28.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.27.8...trust-tasks-proof-v0.28.0) — 2026-10-11


## [0.27.8](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.27.7...trust-tasks-proof-v0.27.8) — 2026-10-10


## [0.27.7](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.27.6...trust-tasks-proof-v0.27.7) — 2026-10-05


## [0.27.6](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.27.5...trust-tasks-proof-v0.27.6) — 2026-10-05


## [0.27.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.27.4...trust-tasks-proof-v0.27.5) — 2026-10-05


## [0.27.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.27.3...trust-tasks-proof-v0.27.4) — 2026-10-03


## [0.27.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.27.2...trust-tasks-proof-v0.27.3) — 2026-10-03


## [0.27.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.27.1...trust-tasks-proof-v0.27.2) — 2026-10-03


## [0.27.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.27.0...trust-tasks-proof-v0.27.1) — 2026-10-03


## [0.27.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.26.3...trust-tasks-proof-v0.27.0) — 2026-10-03


## [0.26.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.26.2...trust-tasks-proof-v0.26.3) — 2026-10-02


## [0.26.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.26.1...trust-tasks-proof-v0.26.2) — 2026-10-02


## [0.26.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.26.0...trust-tasks-proof-v0.26.1) — 2026-10-02


## [0.26.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.25.4...trust-tasks-proof-v0.26.0) — 2026-10-01


### Chore

- **proof**: Affinidi-data-integrity 0.8 in trust-tasks-proof ([#705](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/705))

* chore(proof)!: affinidi-data-integrity 0.8 in trust-tasks-proof

  affinidi-data-integrity 0.7.14 moved its public affinidi-bbs dependency
  from 0.3 to 0.4 as a patch release; 0.8.0 re-releases the same code under
  the version that change needed. trust-tasks-proof now depends on
  affinidi-data-integrity 0.8 (the `affinidi` feature, on by default).

  This is breaking for trust-tasks-proof's dependents: the crate re-exports
  data-integrity types in its public API (`AffinidiSigner` is
  `affinidi_data_integrity::signer::Signer`, `AffinidiDidKeyResolver` is
  `affinidi_data_integrity::DidKeyResolver`, plus `SignOptions` and
  `CryptoSuite`, and `Verifier::with_options` takes data-integrity's
  `VerifyOptions`). Code that implements or passes those types must be
  built against affinidi-data-integrity 0.8 as well. No source change was
  needed here; the 0.8 API is identical to 0.7.14.

  Part of the cascade onto affinidi-data-integrity 0.8: the
  affinidi-tdk-rs crates (messaging-sdk, mediator) move onto this release
  next. Until affinidi-did-resolver-cache-sdk 0.8.41 (didwebvh-rs 0.8)
  publishes, the lockfile still carries affinidi-data-integrity 0.7.14
  through didwebvh-rs 0.7 and the affinidi-tdk 0.17 dev graph of
  trust-tasks-didcomm.



## [0.25.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.25.3...trust-tasks-proof-v0.25.4) — 2026-10-01


## [0.25.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.25.2...trust-tasks-proof-v0.25.3) — 2026-10-01


## [0.25.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.25.1...trust-tasks-proof-v0.25.2) — 2026-10-01


## [0.25.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.25.0...trust-tasks-proof-v0.25.1) — 2026-09-30


## [0.25.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.24.9...trust-tasks-proof-v0.25.0) — 2026-09-30


## [0.24.9](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.24.8...trust-tasks-proof-v0.24.9) — 2026-09-30


## [0.24.8](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.24.7...trust-tasks-proof-v0.24.8) — 2026-09-29


## [0.24.7](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.24.6...trust-tasks-proof-v0.24.7) — 2026-09-29


## [0.24.6](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.24.5...trust-tasks-proof-v0.24.6) — 2026-09-28


## [0.24.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.24.4...trust-tasks-proof-v0.24.5) — 2026-09-28


## [0.24.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.24.3...trust-tasks-proof-v0.24.4) — 2026-09-28


## [0.24.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.24.2...trust-tasks-proof-v0.24.3) — 2026-09-28


## [0.24.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.24.1...trust-tasks-proof-v0.24.2) — 2026-09-27


## [0.24.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.24.0...trust-tasks-proof-v0.24.1) — 2026-09-27


## [0.24.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.23.6...trust-tasks-proof-v0.24.0) — 2026-09-27


## [0.23.6](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.23.5...trust-tasks-proof-v0.23.6) — 2026-09-27


## [0.23.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.23.4...trust-tasks-proof-v0.23.5) — 2026-09-27


## [0.23.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.23.3...trust-tasks-proof-v0.23.4) — 2026-09-27


## [0.23.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.23.2...trust-tasks-proof-v0.23.3) — 2026-09-26


## [0.23.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.23.1...trust-tasks-proof-v0.23.2) — 2026-09-26


## [0.23.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.23.0...trust-tasks-proof-v0.23.1) — 2026-09-26


## [0.23.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.22.7...trust-tasks-proof-v0.23.0) — 2026-09-26


### Security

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



## [0.22.7](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.22.6...trust-tasks-proof-v0.22.7) — 2026-09-24


## [0.22.6](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.22.5...trust-tasks-proof-v0.22.6) — 2026-09-24


## [0.22.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.22.4...trust-tasks-proof-v0.22.5) — 2026-09-24


## [0.22.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.22.3...trust-tasks-proof-v0.22.4) — 2026-09-24


## [0.22.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.22.2...trust-tasks-proof-v0.22.3) — 2026-09-23


## [0.22.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.22.1...trust-tasks-proof-v0.22.2) — 2026-09-23


## [0.22.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.22.0...trust-tasks-proof-v0.22.1) — 2026-09-23


## [0.22.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.21.21...trust-tasks-proof-v0.22.0) — 2026-09-23


## [0.21.21](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.21.20...trust-tasks-proof-v0.21.21) — 2026-09-22


## [0.21.20](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.21.19...trust-tasks-proof-v0.21.20) — 2026-09-22


## [0.21.19](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.21.18...trust-tasks-proof-v0.21.19) — 2026-09-22


## [0.21.18](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.21.17...trust-tasks-proof-v0.21.18) — 2026-09-22


## [0.21.17](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.21.16...trust-tasks-proof-v0.21.17) — 2026-09-22


## [0.21.16](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.21.15...trust-tasks-proof-v0.21.16) — 2026-09-22


### Fixed

- **proof**: Verify the document as received, and only keys the DID authorises for signing ([#587](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/587))


## [0.21.15](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.21.14...trust-tasks-proof-v0.21.15) — 2026-09-22


## [0.21.14](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.21.12...trust-tasks-proof-v0.21.14) — 2026-09-22


## [0.21.13](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.21.12...trust-tasks-proof-v0.21.13) — 2026-09-22


## [0.21.12](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.21.11...trust-tasks-proof-v0.21.12) — 2026-09-21


## [0.21.11](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.21.10...trust-tasks-proof-v0.21.11) — 2026-09-21


## [0.21.10](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.21.9...trust-tasks-proof-v0.21.10) — 2026-09-21


## [0.21.9](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.21.8...trust-tasks-proof-v0.21.9) — 2026-09-21


## [0.21.8](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.21.7...trust-tasks-proof-v0.21.8) — 2026-09-21


## [0.21.7](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.21.6...trust-tasks-proof-v0.21.7) — 2026-09-21


## [0.21.6](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.21.5...trust-tasks-proof-v0.21.6) — 2026-09-21


## [0.21.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.21.4...trust-tasks-proof-v0.21.5) — 2026-09-20


## [0.21.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.21.3...trust-tasks-proof-v0.21.4) — 2026-09-19


## [0.21.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.21.2...trust-tasks-proof-v0.21.3) — 2026-09-17


## [0.21.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.21.1...trust-tasks-proof-v0.21.2) — 2026-09-16


## [0.21.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.21.0...trust-tasks-proof-v0.21.1) — 2026-09-16


## [0.21.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.20.7...trust-tasks-proof-v0.21.0) — 2026-09-16


### Added

- **tsp**: The Trust Tasks TSP binding speaks spec Rev 3 ([#466](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/466))

`affinidi-tsp` 0.1 -> 0.2. Rev 3 and Rev 2 do not interoperate in either
  direction, so a consumer of this binding moves with its peers or goes silent —
  hence the `!`.

  ## The API change is one idea, applied four times

  HPKE-**Base** replaces HPKE-Auth, and Base does not use the sender's KEM key.
  So `pack`, `pack_nested`, `pack_routed` and `unpack` each lost their
  sender-encryption-key argument: packing now needs only the sender's *signing*
  secret. Nothing else in `pack.rs` moved.

  `next_hop` also now takes the whole `UnpackedMessage` rather than a payload
  slice, because Rev 3 carries the route in the payload frame.

  ## Two tests asserted a leak that Rev 3 closes

  `nested_roundtrip_through_intermediary` and `routed_roundtrips_through_a_relay`
  checked that a keys-free `MetaEnvelope::parse` reports `Nested` / `Routed`.
  That was true in Rev 2, which carried the message type in the *cleartext*
  envelope — so any relay could tell a nested message from a direct one without
  holding a key.

  Rev 3 encrypts it. `MetaEnvelope::message_type` is documented as a keys-free
  placeholder that always reads `Direct`, and a relay needing the real kind must
  open the message. Both tests now assert exactly that, and say why: the old
  assertion was asserting the leak, and the nested test's own comment — "bob's
  identity stays hidden from anyone but the intermediary" — is better served by
  the new behaviour than by the one it was checking.

  ## The dependency refresh this needed, and why it is in the same commit

  Bumping `affinidi-tsp` alone does not build. It pulls `affinidi-did-common`
  0.4, and this workspace's lockfile held a stale patch of nearly every
  `affinidi-*` crate, several of which were pinned down by dev-dependencies that
  had not moved in a long time:

    trust-tasks-didcomm  affinidi-tdk 0.7 -> 0.15, messaging-sdk 0.18 -> 0.25,
                         messaging-test-mediator 0.2 -> 0.8
    trust-tasks-proof    affinidi-did-common 0.3 -> 0.4

  Those three dev-pins were holding `affinidi-did-resolver-cache-sdk` at 0.8.13
  when 0.8.37 was current, which in turn kept the `affinidi-did-common` 0.3 line
  alive beside the 0.4 one. With them moved, the whole family floats to its
  current patches and **no `affinidi-*` crate is duplicated in the graph any
  more** — which is the property that matters here, since two `affinidi-tsp`
  nodes would mean two TSP revisions in one binary.

  Worth recording because the diagnosis was wrong twice before it was right. The
  compile error is `JWK::new` / `OctectParams::new` not found *in
  affinidi-did-common*, which reads as "did-common is broken" and is not: it was
  an `affinidi-crypto` patch old enough to predate those constructors. A `cargo
  check` that fails inside a dependency is not evidence about that dependency.

  Unblocks `verifiable-trust-infrastructure`, which cannot cut over to Rev 3
  while this binding still resolves `affinidi-tsp` 0.1 beside the 0.2 its own
  dependencies now pull.

  44 test suites green under `--no-fail-fast`; clippy clean under `-D warnings`;
  `cargo fmt --all --check` clean.



## [0.20.7](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.20.6...trust-tasks-proof-v0.20.7) — 2026-09-15


## [0.20.6](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.20.5...trust-tasks-proof-v0.20.6) — 2026-09-15


## [0.20.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.20.4...trust-tasks-proof-v0.20.5) — 2026-09-14


## [0.20.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.20.3...trust-tasks-proof-v0.20.4) — 2026-09-11


## [0.20.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.20.2...trust-tasks-proof-v0.20.3) — 2026-09-10


## [0.20.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.20.1...trust-tasks-proof-v0.20.2) — 2026-09-10


## [0.20.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.20.0...trust-tasks-proof-v0.20.1) — 2026-09-10


## [0.20.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.19.4...trust-tasks-proof-v0.20.0) — 2026-09-10


## [0.19.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.19.3...trust-tasks-proof-v0.19.4) — 2026-09-10


## [0.19.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.19.2...trust-tasks-proof-v0.19.3) — 2026-09-09


## [0.19.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.19.1...trust-tasks-proof-v0.19.2) — 2026-09-09


## [0.19.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.19.0...trust-tasks-proof-v0.19.1) — 2026-09-09


## [0.19.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.18.11...trust-tasks-proof-v0.19.0) — 2026-09-09


## [0.18.11](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.18.10...trust-tasks-proof-v0.18.11) — 2026-09-09


## [0.18.10](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.18.9...trust-tasks-proof-v0.18.10) — 2026-09-09


## [0.18.9](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.18.8...trust-tasks-proof-v0.18.9) — 2026-09-09


## [0.18.8](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.18.7...trust-tasks-proof-v0.18.8) — 2026-09-08


## [0.18.7](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.18.6...trust-tasks-proof-v0.18.7) — 2026-09-08


## [0.18.6](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.18.5...trust-tasks-proof-v0.18.6) — 2026-09-08


## [0.18.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.18.4...trust-tasks-proof-v0.18.5) — 2026-09-08


## [0.18.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.18.3...trust-tasks-proof-v0.18.4) — 2026-09-07


## [0.18.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.18.2...trust-tasks-proof-v0.18.3) — 2026-09-07


## [0.18.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.18.1...trust-tasks-proof-v0.18.2) — 2026-09-07


## [0.18.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.18.0...trust-tasks-proof-v0.18.1) — 2026-09-06


## [0.18.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.17.10...trust-tasks-proof-v0.18.0) — 2026-09-06


## [0.17.10](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.17.9...trust-tasks-proof-v0.17.10) — 2026-09-05


## [0.17.9](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.17.8...trust-tasks-proof-v0.17.9) — 2026-09-05


## [0.17.8](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.17.7...trust-tasks-proof-v0.17.8) — 2026-09-04


## [0.17.7](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.17.5...trust-tasks-proof-v0.17.7) — 2026-09-02


## [0.17.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.17.4...trust-tasks-proof-v0.17.5) — 2026-09-02


## [0.17.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.17.3...trust-tasks-proof-v0.17.4) — 2026-09-01


## [0.17.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.17.2...trust-tasks-proof-v0.17.3) — 2026-08-28


## [0.17.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.17.1...trust-tasks-proof-v0.17.2) — 2026-08-28


## [0.17.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.17.0...trust-tasks-proof-v0.17.1) — 2026-08-27


## [0.17.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-proof-v0.13.0...trust-tasks-proof-v0.17.0) — 2026-08-27


### Changed

- **versioning**: Release the trust-tasks-rs-exposing crates in lockstep ([#315](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/315))


## [0.13.0] - 2026-08-26

### Changed

- **BREAKING.** Requires `trust-tasks-rs` 0.14, whose generated payload types
  are `#[non_exhaustive]` and carry builders. Signing and verification are
  generic over `Payload` and are unchanged; a caller that constructs a payload
  to sign now goes through `X::builder()`. See `trust-tasks-rs` 0.14.0 for the
  migration note. No change to this crate's own API.

## [0.12.1] - 2026-08-26

### Added

- **`ProofExt` — `.sign()` and `.verify()` on a typed `TrustTask<P>`.** Signing
  was a five-step ritual: serialise the typed document to `serde_json::Value`,
  call `affinidi::sign_trust_task`, check the result, deserialise back, and get
  the ordering right. The new extension trait does that round-trip internally,
  so a producer writes `doc.sign(&secret, SignOptions::new()).await?` and a
  consumer writes `doc.verify(&verifier).await?`.

  It is a wrapper, not a reimplementation — `sign_trust_task` is called verbatim,
  so the canonicalisation contract, the deterministic `eddsa-jcs-2022` default,
  the replace-don't-nest rule and the SPEC §4.7/§4.8 issuer pre-flight are
  unchanged, and a document signed either way is byte-identical (asserted by a
  test). The free functions stay public and unchanged.

- `SignError::ProofRoundTrip`, raised only by `ProofExt::sign` when the emitted
  proof cannot be read back into the framework's typed `Proof`. `SignError` is
  `#[non_exhaustive]`, so this is additive.

## [0.12.0] - 2026-08-26

### Changed

- **`trust-tasks-rs` requirement moved to `0.13`.** That release flips
  `IS_PROOF_REQUIRED` on `vta/memory/list/0.1`'s response, so a consumer rejects
  an unproofed response it used to accept. This crate re-exports the generated
  types, so the leading component moves with it. No change to this crate's own
  API.

## [0.11.0] - 2026-08-26

### Changed

- **`trust-tasks-rs` requirement moved to `0.12`** (SPEC §7.2 item 11 duplicate
  execution, item 13 freshness). Leading component moves with the re-exported
  types. No change to signing or verification behaviour.

## [0.8.0] - 2026-08-16

### Changed

- Requires `trust-tasks-rs` 0.8, which adds the `cancelled` standard error code
  (framework 0.4, SPEC §8.3) and the `trust-task-control/0.1` payload types.
  Additive on the Rust side — `StandardCode` has been `#[non_exhaustive]` since
  0.7.0 — so this crate needed no source change.

## [0.7.0] - 2026-08-15

### Changed

- **BREAKING.** Requires `trust-tasks-rs` 0.7, whose `StandardCode` is now
  `#[non_exhaustive]` and carries the new `idConflict` code (framework 0.4,
  SPEC §8.3). Any `match` over `StandardCode` that this crate's types reach
  needs a wildcard arm.

## [0.6.0] - 2026-08-10

### Changed

- **BREAKING.** Requires `trust-tasks-rs` 0.6, which narrows `DigestMultibase`
  to the multibase headers CID 1.0 requires. The core types cross this crate's
  public API, so a graph mixing 0.5 with this crate will not type-check. No API
  of this crate changed on its own account.

## [0.5.0] - 2026-08-09

### Changed

- **BREAKING.** Requires `trust-tasks-rs` 0.5. That release adds a field to
  `TrustTask<P>` for the framework 0.4 `ceremony` member, and the core types
  cross this crate's public API, so a dependency graph mixing 0.4 with this
  crate will not type-check. No API of this crate changed on its own account.

## [0.4.0] - 2026-08-09

### Changed

- **BREAKING.** Requires `trust-tasks-rs` 0.4. That release changes digest
  payload members from `String` to the validating `DigestMultibase` newtype, and
  the core types cross this crate's public API, so a dependency graph mixing
  `trust-tasks-rs` 0.3 with this crate will not type-check. No API of this crate
  changed on its own account.

## [0.2.2] — 2026-07-29

### Added

- `affinidi::sign_trust_task` — the sign-side counterpart to the stock
  `affinidi::Verifier`. Takes a `serde_json::Value` Trust Task document,
  any upstream `Signer` (an `affinidi-secrets-resolver` `Secret` works
  directly), and an upstream `SignOptions`; signs the document with the
  `proof` member removed (the same canonicalisation contract the verify
  side applies) and returns the document with the proof embedded.
  Defaults to the reference ecosystem's signing profile —
  `proofPurpose: assertionMethod` and the `eddsa-jcs-2022` cryptosuite
  (applied whenever `SignOptions::cryptosuite` is unset, overriding any
  signer-declared default so the wire suite is deterministic).
  - An existing `proof` member is **replaced**, never nested or appended.
  - The document must carry an in-band `issuer` equal to the DID of the
    signer's `verificationMethod`; the SPEC §4.7/§4.8 issuer binding the
    verifier enforces is pre-flighted at sign time (`SignError::MissingIssuer`
    / `SignError::IssuerMismatch`), so emitted documents verify with the
    stock `Verifier` by construction.
- `affinidi::SignError` — error taxonomy for the above.
- Re-exports so producers need no direct upstream dep:
  `affinidi::AffinidiSigner` (the upstream `Signer` trait),
  `affinidi::SignOptions`, `affinidi::CryptoSuite`.
- `tests/sign_round_trip.rs` — sign with a `did:key` secret and verify
  with the crate's own stock `Verifier`; option pass-through
  (proofPurpose, explicit cryptosuite incl. RDFC with `@context`);
  deterministic JCS default against a signer declaring RDFC; replace
  semantics for already-signed documents; sign-time issuer-binding
  rejections.

## [0.1.2] — 2026-05-27

### Changed

- Track `trust-tasks-rs` 0.1.2. No public API changes in this crate;
  bump-only release so downstream proof-verifier consumers can `cargo
  update -p trust-tasks-proof` in lockstep with the trust-tasks
  workspace.

## [0.1.0] — initial pre-release, tracks `SPEC.md` 0.1

Renamed from `trust-tasks-proof-affinidi` and restructured as an
umbrella crate with feature-gated backends. The Affinidi-backed
verifier now lives under `trust_tasks_proof::affinidi::Verifier`,
gated by the (default-enabled) `affinidi` Cargo feature.

### Added — crate scaffold

- `default = ["affinidi"]` Cargo feature; disable default features
  for a no-deps umbrella ready to receive other backends.
- `trust_tasks_proof::affinidi` module — gated by the `affinidi`
  feature; rehomes everything that was at the crate root in
  `trust-tasks-proof-affinidi` 0.1.0.

### Added — `affinidi` backend (renamed from `trust-tasks-proof-affinidi`)

- `affinidi::Verifier` (was `AffinidiProofVerifier`) —
  `trust_tasks_rs::ProofVerifier` implementation backed by
  `affinidi-data-integrity` 0.6. Supports `eddsa-rdfc-2022` and
  `eddsa-jcs-2022` cryptosuites out of the box; tracks whatever
  cryptosuites the upstream crate adds via its feature flags.
- `affinidi::Verifier::for_did_key()` — purely-local resolver wrapper
  around `DidKeyResolver`, suitable for self-issued documents and tests.
- `affinidi::Verifier::with_resolver(Arc<dyn VerificationMethodResolver>)`
  — plug in a custom resolver (e.g. for `did:web` or `did:webvh`).
- `affinidi::CachedDidResolver` — wraps
  `affinidi_did_resolver_cache_sdk::DIDCacheClient`, resolves the DID,
  walks the resulting `Document` for a matching `verificationMethod`,
  decodes its `publicKeyMultibase` via `decode_multikey_with_codec`,
  and maps the multicodec to `KeyType` (Ed25519, X25519, P-256, P-384,
  secp256k1). JWK-bearing verification methods surface a typed
  `Resolver` error so callers can stack a custom resolver in front.
- Error mapping from `DataIntegrityError` into the framework's
  `VerificationError` taxonomy — every failure mode lines up with the
  SPEC §8.3 `proof_invalid` standard code path.
- `tests/round_trip.rs` — happy path sign/verify, tampered payload,
  missing proof, unresolvable verification method.
- `tests/cached_resolver.rs` — local-mode `DIDCacheClient` resolves a
  `did:key`, the wrapper verifies the proof end-to-end; unresolvable
  DID does not return `SignatureInvalid` (which would mis-signal
  forgery for a resolver failure).

### Migration from `trust-tasks-proof-affinidi`

```toml
# before
trust-tasks-proof-affinidi = { ... }

# after
trust-tasks-proof = { ... }   # `affinidi` feature is on by default
```

```rust
// before
use trust_tasks_proof_affinidi::{AffinidiProofVerifier, CachedDidResolver};
let verifier = AffinidiProofVerifier::for_did_key();

// after
use trust_tasks_proof::affinidi::{CachedDidResolver, Verifier};
let verifier = Verifier::for_did_key();
```

[0.1.0]: https://github.com/trustoverip/dtgwg-trust-tasks-tf/releases/tag/v0.1.0
