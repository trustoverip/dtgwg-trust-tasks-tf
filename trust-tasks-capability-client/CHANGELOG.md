# Changelog

All notable changes to `trust-tasks-capability-client` are documented in this
file. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [0.49.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.48.0...trust-tasks-capability-client-v0.49.0) — 2026-12-24

### Changed

- Released as a breaking version because it depends on, and exposes, a crate whose release is breaking: `trust-tasks-rs` 0.49.0.


## [0.48.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.47.0...trust-tasks-capability-client-v0.48.0) — 2026-12-17

### Changed

- Released as a breaking version because it depends on, and exposes, a crate whose release is breaking: `trust-tasks-rs` 0.48.0.


## [0.47.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.46.0...trust-tasks-capability-client-v0.47.0) — 2026-12-17


### Added

- **rs, ts, go, dart**: A proof may be a proof set, in all four libraries (SPEC §4.7.4) ([#1587](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1587))

Lands on main the change reviewed and merged as #1586, which merged into
  framework-spec/bump after #1584 had already been squashed into main, so it
  never reached main. Cherry-picked unchanged from 67fcefe20.



## [0.46.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.45.0...trust-tasks-capability-client-v0.46.0) — 2026-12-13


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



## [0.45.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.44.5...trust-tasks-capability-client-v0.45.0) — 2026-12-05

### Changed

- Released as a breaking version because it depends on, and exposes, a crate whose release is breaking: `trust-tasks-rs` 0.45.0.


## [0.44.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.44.4...trust-tasks-capability-client-v0.44.5) — 2026-12-02


### Build & CI

- **release**: A breaking release reaches only the crates that depend on the broken one ([#1476](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1476))

The eight crates built on trust-tasks-rs were one release-plz version_group,
  which takes the highest bump of any member: a break in one binding made every
  crate, the core included, a breaking release. #1474 removed one unused function
  from trust-tasks-didcomm and moved all eight to 0.45.0.

  The group is gone. release-plz sizes each crate from its own commits, and
  scripts/release-propagate-breaks.mjs then releases every crate with a non-dev
  dependency on a breaking crate as breaking too, transitively, via
  release-plz set-version, noting why in its changelog. A trust-tasks-rs break
  still reaches every crate built on it, as the group did.

  check-rs-api-compat.sh now accepts a ! scoped to a crate or to any crate it
  depends on, instead of any core scope; check-release-lists.mjs asserts there
  is no version_group and that release-pr.sh runs the propagation.



## [0.44.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.44.3...trust-tasks-capability-client-v0.44.4) — 2026-12-01


## [0.44.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.44.2...trust-tasks-capability-client-v0.44.3) — 2026-12-01


## [0.44.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.44.1...trust-tasks-capability-client-v0.44.2) — 2026-11-30


## [0.44.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.44.0...trust-tasks-capability-client-v0.44.1) — 2026-11-29


## [0.44.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.43.0...trust-tasks-capability-client-v0.44.0) — 2026-11-28


## [0.43.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.42.0...trust-tasks-capability-client-v0.43.0) — 2026-11-27


## [0.42.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.41.6...trust-tasks-capability-client-v0.42.0) — 2026-11-27


## [0.41.6](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.41.5...trust-tasks-capability-client-v0.41.6) — 2026-11-25


## [0.41.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.41.4...trust-tasks-capability-client-v0.41.5) — 2026-11-25


## [0.41.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.41.3...trust-tasks-capability-client-v0.41.4) — 2026-11-25


## [0.41.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.41.2...trust-tasks-capability-client-v0.41.3) — 2026-11-25


## [0.41.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.41.1...trust-tasks-capability-client-v0.41.2) — 2026-11-24


## [0.41.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.41.0...trust-tasks-capability-client-v0.41.1) — 2026-11-24


## [0.41.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.40.5...trust-tasks-capability-client-v0.41.0) — 2026-11-24


## [0.40.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.40.4...trust-tasks-capability-client-v0.40.5) — 2026-11-19


## [0.40.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.40.3...trust-tasks-capability-client-v0.40.4) — 2026-11-17


## [0.40.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.40.2...trust-tasks-capability-client-v0.40.3) — 2026-11-17


## [0.40.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.40.1...trust-tasks-capability-client-v0.40.2) — 2026-11-16


## [0.40.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.40.0...trust-tasks-capability-client-v0.40.1) — 2026-11-16


## [0.40.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.39.0...trust-tasks-capability-client-v0.40.0) — 2026-11-14


## [0.39.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.38.0...trust-tasks-capability-client-v0.39.0) — 2026-11-13


### Added

- **rs**: No prebuilt specification families by default ([#1240](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1240))

`trust-tasks-rs` and the `trust-tasks` facade now have `default = []`. A
  plain dependency compiles the runtime and the framework's own
  `trust-task-*` modules, not every deprecated prebuilt family (a ~17 GB
  build). A consumer that still uses `specs::<family>` enables
  `features = ["all-specs"]`, or the one family it uses.



### Fixed

- **capability-client,ts-capability-client,go-capabilityclient,dart-capability-client**: Bind a capability reply to the request it answers ([#1248](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1248))

* fix(capability-client,ts-capability-client,go-capabilityclient,dart-capability-client): bind a capability reply to the request it answers

  The capability clients matched a reply to a request by thread id and slug alone. All four ports gain request-bound classifiers (classify_git_trust_reply_to / parse_capability_reply_to and their TS, Go and Dart counterparts) that also require the reply's issuer to be the request's recipient, its recipient to be the request's issuer, and its type to be the request's own #response or the framework error type, as the HTTPS clients do. The thread-only classifiers now read trust-task-error and family responses only under the registry's authority, and a toggle or listing reply missing a required member is no longer read as reporting defaults. TypeScript parses a body as a document only when its payload is an object. Rust adds try_build_document for a caller-supplied Type URI.



## [0.38.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.37.15...trust-tasks-capability-client-v0.38.0) — 2026-11-12


### Documentation

- Fix drifted counts, release runbook, licences and stale examples across the four libraries ([#1224](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1224))

* docs(getting-started): move the worked example to acl/grant/0.3 and stamp issuedAt with issued_at_now()

  The example pinned acl/grant/0.2, superseded by 0.3, and stamped issuedAt
  with chrono::Utc::now(), the full-precision form #970 removed from the
  libraries. The TS consumer example wrote toISOString() milliseconds into
  document fields the same way. The dependency snippet now uses cargo add,
  so it cannot name a stale version, and §4.4 describes the shared version
  group instead of versions from 0.14.



## [0.37.15](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.37.14...trust-tasks-capability-client-v0.37.15) — 2026-11-11


## [0.37.14](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.37.13...trust-tasks-capability-client-v0.37.14) — 2026-11-10


## [0.37.13](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.37.12...trust-tasks-capability-client-v0.37.13) — 2026-11-10


## [0.37.12](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.37.11...trust-tasks-capability-client-v0.37.12) — 2026-11-09


## [0.37.11](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.37.10...trust-tasks-capability-client-v0.37.11) — 2026-11-09


## [0.37.10](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.37.9...trust-tasks-capability-client-v0.37.10) — 2026-11-08


## [0.37.9](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.37.8...trust-tasks-capability-client-v0.37.9) — 2026-11-08


## [0.37.8](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.37.7...trust-tasks-capability-client-v0.37.8) — 2026-11-07


## [0.37.7](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.37.6...trust-tasks-capability-client-v0.37.7) — 2026-11-06


## [0.37.6](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.37.5...trust-tasks-capability-client-v0.37.6) — 2026-11-05


## [0.37.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.37.4...trust-tasks-capability-client-v0.37.5) — 2026-11-05


## [0.37.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.37.3...trust-tasks-capability-client-v0.37.4) — 2026-11-05


## [0.37.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.37.2...trust-tasks-capability-client-v0.37.3) — 2026-11-05


## [0.37.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.37.1...trust-tasks-capability-client-v0.37.2) — 2026-11-04


## [0.37.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.37.0...trust-tasks-capability-client-v0.37.1) — 2026-11-04


## [0.37.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.36.10...trust-tasks-capability-client-v0.37.0) — 2026-11-04


## [0.36.10](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.36.9...trust-tasks-capability-client-v0.36.10) — 2026-11-03


## [0.36.9](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.36.8...trust-tasks-capability-client-v0.36.9) — 2026-11-03


## [0.36.8](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.36.7...trust-tasks-capability-client-v0.36.8) — 2026-11-03


## [0.36.7](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.36.6...trust-tasks-capability-client-v0.36.7) — 2026-11-02


## [0.36.6](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.36.5...trust-tasks-capability-client-v0.36.6) — 2026-11-01


## [0.36.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.36.4...trust-tasks-capability-client-v0.36.5) — 2026-11-01


## [0.36.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.36.3...trust-tasks-capability-client-v0.36.4) — 2026-10-30


## [0.36.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.36.2...trust-tasks-capability-client-v0.36.3) — 2026-10-30


## [0.36.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.36.1...trust-tasks-capability-client-v0.36.2) — 2026-10-29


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



## [0.36.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.36.0...trust-tasks-capability-client-v0.36.1) — 2026-10-28


## [0.36.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.35.4...trust-tasks-capability-client-v0.36.0) — 2026-10-27


## [0.35.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.35.3...trust-tasks-capability-client-v0.35.4) — 2026-10-27


## [0.35.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.35.2...trust-tasks-capability-client-v0.35.3) — 2026-10-26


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



## [0.35.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.35.1...trust-tasks-capability-client-v0.35.2) — 2026-10-26


## [0.35.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.35.0...trust-tasks-capability-client-v0.35.1) — 2026-10-26


## [0.35.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.34.2...trust-tasks-capability-client-v0.35.0) — 2026-10-26


## [0.34.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.34.1...trust-tasks-capability-client-v0.34.2) — 2026-10-24


## [0.34.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.34.0...trust-tasks-capability-client-v0.34.1) — 2026-10-23


## [0.34.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.33.2...trust-tasks-capability-client-v0.34.0) — 2026-10-23


## [0.33.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.33.1...trust-tasks-capability-client-v0.33.2) — 2026-10-22


## [0.33.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.33.0...trust-tasks-capability-client-v0.33.1) — 2026-10-21


## [0.33.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.32.10...trust-tasks-capability-client-v0.33.0) — 2026-10-21


## [0.32.10](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.32.9...trust-tasks-capability-client-v0.32.10) — 2026-10-21


## [0.32.9](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.32.8...trust-tasks-capability-client-v0.32.9) — 2026-10-21


## [0.32.8](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.32.7...trust-tasks-capability-client-v0.32.8) — 2026-10-21


## [0.32.7](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.32.6...trust-tasks-capability-client-v0.32.7) — 2026-10-20


## [0.32.6](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.32.5...trust-tasks-capability-client-v0.32.6) — 2026-10-20


## [0.32.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.32.4...trust-tasks-capability-client-v0.32.5) — 2026-10-20


## [0.32.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.32.3...trust-tasks-capability-client-v0.32.4) — 2026-10-19


## [0.32.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.32.2...trust-tasks-capability-client-v0.32.3) — 2026-10-19


## [0.32.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.32.1...trust-tasks-capability-client-v0.32.2) — 2026-10-19


## [0.32.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.32.0...trust-tasks-capability-client-v0.32.1) — 2026-10-19


## [0.32.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.31.16...trust-tasks-capability-client-v0.32.0) — 2026-10-18


## [0.31.16](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.31.15...trust-tasks-capability-client-v0.31.16) — 2026-10-18


## [0.31.15](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.31.14...trust-tasks-capability-client-v0.31.15) — 2026-10-17


## [0.31.14](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.31.13...trust-tasks-capability-client-v0.31.14) — 2026-10-17


## [0.31.13](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.31.12...trust-tasks-capability-client-v0.31.13) — 2026-10-16


## [0.31.12](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.31.11...trust-tasks-capability-client-v0.31.12) — 2026-10-16


## [0.31.11](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.31.10...trust-tasks-capability-client-v0.31.11) — 2026-10-16


## [0.31.10](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.31.9...trust-tasks-capability-client-v0.31.10) — 2026-10-16


## [0.31.9](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.31.8...trust-tasks-capability-client-v0.31.9) — 2026-10-16


## [0.31.8](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.31.7...trust-tasks-capability-client-v0.31.8) — 2026-10-15


## [0.31.7](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.31.6...trust-tasks-capability-client-v0.31.7) — 2026-10-15


## [0.31.6](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.31.5...trust-tasks-capability-client-v0.31.6) — 2026-10-15


## [0.31.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.31.4...trust-tasks-capability-client-v0.31.5) — 2026-10-15


## [0.31.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.31.3...trust-tasks-capability-client-v0.31.4) — 2026-10-15


## [0.31.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.31.2...trust-tasks-capability-client-v0.31.3) — 2026-10-15


## [0.31.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.31.1...trust-tasks-capability-client-v0.31.2) — 2026-10-14


## [0.31.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.31.0...trust-tasks-capability-client-v0.31.1) — 2026-10-14


## [0.31.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.30.2...trust-tasks-capability-client-v0.31.0) — 2026-10-13


## [0.30.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.30.1...trust-tasks-capability-client-v0.30.2) — 2026-10-13


## [0.30.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.30.0...trust-tasks-capability-client-v0.30.1) — 2026-10-12


## [0.30.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.29.0...trust-tasks-capability-client-v0.30.0) — 2026-10-11


## [0.29.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.28.1...trust-tasks-capability-client-v0.29.0) — 2026-10-11


## [0.28.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.28.0...trust-tasks-capability-client-v0.28.1) — 2026-10-11


## [0.28.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.27.8...trust-tasks-capability-client-v0.28.0) — 2026-10-11


## [0.27.8](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.27.7...trust-tasks-capability-client-v0.27.8) — 2026-10-10


## [0.27.7](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.27.6...trust-tasks-capability-client-v0.27.7) — 2026-10-05


## [0.27.6](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.27.5...trust-tasks-capability-client-v0.27.6) — 2026-10-05


## [0.27.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.27.4...trust-tasks-capability-client-v0.27.5) — 2026-10-05


## [0.27.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.27.3...trust-tasks-capability-client-v0.27.4) — 2026-10-03


## [0.27.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.27.2...trust-tasks-capability-client-v0.27.3) — 2026-10-03


## [0.27.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.27.1...trust-tasks-capability-client-v0.27.2) — 2026-10-03


## [0.27.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.27.0...trust-tasks-capability-client-v0.27.1) — 2026-10-03


## [0.27.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.26.3...trust-tasks-capability-client-v0.27.0) — 2026-10-03


## [0.26.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.26.2...trust-tasks-capability-client-v0.26.3) — 2026-10-02


## [0.26.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.26.1...trust-tasks-capability-client-v0.26.2) — 2026-10-02


## [0.26.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.26.0...trust-tasks-capability-client-v0.26.1) — 2026-10-02


## [0.26.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.25.4...trust-tasks-capability-client-v0.26.0) — 2026-10-01


## [0.25.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.25.3...trust-tasks-capability-client-v0.25.4) — 2026-10-01


## [0.25.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.25.2...trust-tasks-capability-client-v0.25.3) — 2026-10-01


## [0.25.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.25.1...trust-tasks-capability-client-v0.25.2) — 2026-10-01


## [0.25.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.25.0...trust-tasks-capability-client-v0.25.1) — 2026-09-30


## [0.25.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.24.9...trust-tasks-capability-client-v0.25.0) — 2026-09-30


## [0.24.9](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.24.8...trust-tasks-capability-client-v0.24.9) — 2026-09-30


## [0.24.8](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.24.7...trust-tasks-capability-client-v0.24.8) — 2026-09-29


## [0.24.7](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.24.6...trust-tasks-capability-client-v0.24.7) — 2026-09-29


## [0.24.6](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.24.5...trust-tasks-capability-client-v0.24.6) — 2026-09-28


## [0.24.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.24.4...trust-tasks-capability-client-v0.24.5) — 2026-09-28


## [0.24.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.24.3...trust-tasks-capability-client-v0.24.4) — 2026-09-28


## [0.24.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.24.2...trust-tasks-capability-client-v0.24.3) — 2026-09-28


## [0.24.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.24.1...trust-tasks-capability-client-v0.24.2) — 2026-09-27


## [0.24.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.24.0...trust-tasks-capability-client-v0.24.1) — 2026-09-27


## [0.24.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.23.6...trust-tasks-capability-client-v0.24.0) — 2026-09-27


## [0.23.6](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.23.5...trust-tasks-capability-client-v0.23.6) — 2026-09-27


## [0.23.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.23.4...trust-tasks-capability-client-v0.23.5) — 2026-09-27


## [0.23.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.23.3...trust-tasks-capability-client-v0.23.4) — 2026-09-27


## [0.23.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.23.2...trust-tasks-capability-client-v0.23.3) — 2026-09-26


## [0.23.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.23.1...trust-tasks-capability-client-v0.23.2) — 2026-09-26


## [0.23.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.23.0...trust-tasks-capability-client-v0.23.1) — 2026-09-26


## [0.23.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.22.7...trust-tasks-capability-client-v0.23.0) — 2026-09-26


## [0.22.7](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.22.6...trust-tasks-capability-client-v0.22.7) — 2026-09-24


## [0.22.6](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.22.5...trust-tasks-capability-client-v0.22.6) — 2026-09-24


## [0.22.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.22.4...trust-tasks-capability-client-v0.22.5) — 2026-09-24


## [0.22.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.22.3...trust-tasks-capability-client-v0.22.4) — 2026-09-24


## [0.22.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.22.2...trust-tasks-capability-client-v0.22.3) — 2026-09-23


## [0.22.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.22.1...trust-tasks-capability-client-v0.22.2) — 2026-09-23


## [0.22.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.22.0...trust-tasks-capability-client-v0.22.1) — 2026-09-23


## [0.22.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.21.21...trust-tasks-capability-client-v0.22.0) — 2026-09-23


## [0.21.21](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.21.20...trust-tasks-capability-client-v0.21.21) — 2026-09-22


## [0.21.20](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.21.19...trust-tasks-capability-client-v0.21.20) — 2026-09-22


## [0.21.19](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.21.18...trust-tasks-capability-client-v0.21.19) — 2026-09-22


## [0.21.18](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.21.17...trust-tasks-capability-client-v0.21.18) — 2026-09-22


## [0.21.17](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.21.16...trust-tasks-capability-client-v0.21.17) — 2026-09-22


## [0.21.16](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.21.15...trust-tasks-capability-client-v0.21.16) — 2026-09-22


## [0.21.15](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.21.14...trust-tasks-capability-client-v0.21.15) — 2026-09-22


## [0.21.14](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.21.12...trust-tasks-capability-client-v0.21.14) — 2026-09-22


## [0.21.13](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.21.12...trust-tasks-capability-client-v0.21.13) — 2026-09-22


## [0.21.12](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.21.11...trust-tasks-capability-client-v0.21.12) — 2026-09-21


## [0.21.11](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.21.10...trust-tasks-capability-client-v0.21.11) — 2026-09-21


## [0.21.10](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.21.9...trust-tasks-capability-client-v0.21.10) — 2026-09-21


## [0.21.9](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.21.8...trust-tasks-capability-client-v0.21.9) — 2026-09-21


## [0.21.8](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.21.7...trust-tasks-capability-client-v0.21.8) — 2026-09-21


## [0.21.7](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.21.6...trust-tasks-capability-client-v0.21.7) — 2026-09-21


## [0.21.6](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.21.5...trust-tasks-capability-client-v0.21.6) — 2026-09-21


## [0.21.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.21.4...trust-tasks-capability-client-v0.21.5) — 2026-09-20


## [0.21.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.21.3...trust-tasks-capability-client-v0.21.4) — 2026-09-19


## [0.21.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.21.2...trust-tasks-capability-client-v0.21.3) — 2026-09-17


## [0.21.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.21.1...trust-tasks-capability-client-v0.21.2) — 2026-09-16


## [0.21.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.21.0...trust-tasks-capability-client-v0.21.1) — 2026-09-16


## [0.21.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.20.7...trust-tasks-capability-client-v0.21.0) — 2026-09-16


## [0.20.7](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.20.6...trust-tasks-capability-client-v0.20.7) — 2026-09-15


## [0.20.6](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.20.5...trust-tasks-capability-client-v0.20.6) — 2026-09-15


## [0.20.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.20.4...trust-tasks-capability-client-v0.20.5) — 2026-09-14


## [0.20.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.20.3...trust-tasks-capability-client-v0.20.4) — 2026-09-11


## [0.20.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.20.2...trust-tasks-capability-client-v0.20.3) — 2026-09-10


## [0.20.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.20.1...trust-tasks-capability-client-v0.20.2) — 2026-09-10


## [0.20.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.20.0...trust-tasks-capability-client-v0.20.1) — 2026-09-10


## [0.20.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.19.4...trust-tasks-capability-client-v0.20.0) — 2026-09-10


## [0.19.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.19.3...trust-tasks-capability-client-v0.19.4) — 2026-09-10


## [0.19.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.19.2...trust-tasks-capability-client-v0.19.3) — 2026-09-09


## [0.19.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.19.1...trust-tasks-capability-client-v0.19.2) — 2026-09-09


## [0.19.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.19.0...trust-tasks-capability-client-v0.19.1) — 2026-09-09


## [0.19.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.18.11...trust-tasks-capability-client-v0.19.0) — 2026-09-09


## [0.18.11](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.18.10...trust-tasks-capability-client-v0.18.11) — 2026-09-09


## [0.18.10](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.18.9...trust-tasks-capability-client-v0.18.10) — 2026-09-09


## [0.18.9](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.18.8...trust-tasks-capability-client-v0.18.9) — 2026-09-09


## [0.18.8](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.18.7...trust-tasks-capability-client-v0.18.8) — 2026-09-08


## [0.18.7](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.18.6...trust-tasks-capability-client-v0.18.7) — 2026-09-08


## [0.18.6](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.18.5...trust-tasks-capability-client-v0.18.6) — 2026-09-08


## [0.18.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.18.4...trust-tasks-capability-client-v0.18.5) — 2026-09-08


## [0.18.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.18.3...trust-tasks-capability-client-v0.18.4) — 2026-09-07


## [0.18.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.18.2...trust-tasks-capability-client-v0.18.3) — 2026-09-07


## [0.18.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.18.1...trust-tasks-capability-client-v0.18.2) — 2026-09-07


## [0.18.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.18.0...trust-tasks-capability-client-v0.18.1) — 2026-09-06


## [0.18.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.17.10...trust-tasks-capability-client-v0.18.0) — 2026-09-06


## [0.17.10](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.17.9...trust-tasks-capability-client-v0.17.10) — 2026-09-05


## [0.17.9](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.17.8...trust-tasks-capability-client-v0.17.9) — 2026-09-05


## [0.17.8](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.17.7...trust-tasks-capability-client-v0.17.8) — 2026-09-04


## [0.17.7](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.17.5...trust-tasks-capability-client-v0.17.7) — 2026-09-02


## [0.17.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.17.4...trust-tasks-capability-client-v0.17.5) — 2026-09-02


## [0.17.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.17.3...trust-tasks-capability-client-v0.17.4) — 2026-09-01


## [0.17.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.17.2...trust-tasks-capability-client-v0.17.3) — 2026-08-28


## [0.17.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.17.1...trust-tasks-capability-client-v0.17.2) — 2026-08-28


## [0.17.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.17.0...trust-tasks-capability-client-v0.17.1) — 2026-08-27


## [0.17.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-capability-client-v0.14.0...trust-tasks-capability-client-v0.17.0) — 2026-08-27


### Changed

- **versioning**: Release the trust-tasks-rs-exposing crates in lockstep ([#315](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/315))


## [0.14.0] - 2026-08-26

### Changed

- **BREAKING.** Requires `trust-tasks-rs` 0.14, whose generated payload types
  are `#[non_exhaustive]` and carry builders. Code in this crate's reach that
  built a payload with a struct literal now uses `X::builder()`; a `match` on a
  generated enum needs a wildcard arm. See `trust-tasks-rs` 0.14.0 for the
  migration note. No change to this crate's own API.

## [0.13.0] - 2026-08-26

### Changed

- **`trust-tasks-rs` requirement moved to `0.13`.** That release flips
  `IS_PROOF_REQUIRED` on `vta/memory/list/0.1`'s response, so a consumer rejects
  an unproofed response it used to accept. This crate re-exports the generated
  types, so the leading component moves with it. No change to this crate's own
  API.

## [0.12.0] - 2026-08-26

The producer half of SPEC §7.2 item 11. 0.11.0 flagged that this client
"should no longer reuse a document `id` across attempts"; this release makes
the two ways of sending a request again into two named operations, because as
of this same release the consumer enforces the difference.

### Added

- **`new_attempt(&previous)` — a fresh attempt at a request already built.**
  Same addressing, type and payload; **fresh `id`**, fresh `issuedAt`, and no
  carried-over `proof` (the old one committed to the old `id`, so re-sending it
  would ship a signature over a document that no longer exists).

  This is the counterpart of a §8.4 retry, and the two are now genuinely
  different operations:

  * a **retry** is `previous` itself, resent bit-for-bit — the consumer's
    record absorbs it and returns whatever the first execution determined;
  * a **new attempt** is any send whose bytes differ, including a re-stamped
    `issuedAt` or a `proof` re-signed over identical content. It **MUST** carry
    a fresh `id`, and `new_attempt` is how to mint one.

  Anything else — a reused `id` with altered content — is rejected `idConflict`
  by a `trust-tasks-rs` 0.12 consumer, and the DIDComm and TSP bindings in this
  release keep that record **on by default**, so it will be rejected by every
  consumer this client talks to. The module docs carry the table; a test drives
  all three cases through the real `InMemoryReplayGuard` rather than restating
  the rule.

  Note the correlation consequence: where the previous request opened its own
  exchange (no `threadId`), SPEC §4.9 names that exchange by the document `id`,
  so a new attempt opens a *new* exchange — hold `correlation_thread` of the
  returned document, not of the previous one. An explicit `threadId` is
  preserved.

### Changed

- **Audited: the builders were already correct.** `build_document`, and
  therefore `build_list_document`, `build_toggle_document`,
  `build_git_trust_grant` and `build_git_trust_revoke`, mint a fresh
  `urn:uuid:` `id` and stamp `issuedAt` on *every* call, so a caller that
  rebuilds a request has always been making a new attempt rather than reusing
  an `id`. The gap was that the crate offered no way to express the *other*
  intent — re-sending a document already built and signed — and left a caller
  who reached for "re-stamp and re-sign" with a document the consumer now
  refuses. That is what `new_attempt` closes; no builder behaviour changed.

- **The leading component moves** to keep this crate in step with the
  behavioural break its siblings ship in the same release. The API change here
  is additive, but a producer built against 0.11 will start receiving
  `idConflict` from consumers it previously reached, and `issuedAt` is now
  required by the bindings' default freshness policy — both are changes to what
  this client observes in the field.

- `tokio` is a dev-dependency (one test drives the async `ReplayGuard`).

## [0.11.0] - 2026-08-26

### Changed

- **`trust-tasks-rs` requirement moved to `0.12`** (SPEC §7.2 item 11 duplicate
  execution, item 13 freshness). Leading component moves with the re-exported
  types.

  As a *producer*, this client should no longer reuse a document `id` across
  attempts: §8.4 defines a retry as a bit-for-bit identical resend, and as of
  `trust-tasks-rs` 0.12.0 there is a consumer that enforces it — a fresh attempt
  carrying a reused `id` and altered content is rejected with `idConflict`.

## [0.10.0] - 2026-08-26

### Changed

- **BREAKING — idempotent success is decided by the error `code`, not by the
  error `message`.** `classify_git_trust_reply` previously returned
  `WriteOutcome::IdempotentSuccess` for a `taskFailed` whose free-text
  `message` contained `already_granted:` or `not_granted:`. SPEC §8.2 defines
  `message` as non-normative text "intended for logs and operator UI", so that
  made the client's behaviour depend on wording no emitter promised to keep
  stable — and, in the other direction, silently reported a *genuine*
  `taskFailed` whose operator message happened to quote the phrase as a
  successful write.

  The control surface is now the namespaced extended code of SPEC §8.5, which
  the registry entries already declare: `git-trust/grant:already_granted`
  (`GIT_TRUST_ALREADY_GRANTED_CODE`) and `git-trust/revoke:not_granted`
  (`GIT_TRUST_NOT_GRANTED_CODE`). Their §4.10 lowerCamelCase spellings are
  accepted too, so a later registry re-casing is not a flag day.

- **BREAKING — replies must be correlated to their request before they are
  classified.** `classify_git_trust_reply`, `parse_capability_reply` and
  `parse_envelope_reply` now take an `expected_thread_id` and return `None` for
  a document threaded to any other exchange (SPEC §4.9). Previously
  `parse_envelope_document` extracted the `threadId` and nothing ever compared
  it, so any reply arriving on a shared inbound path could resolve a write the
  caller was still waiting on — including the `IdempotentSuccess` shortcut,
  which is the outcome an attacker would most want to forge.

  `correlation_thread(&request)` gives the value to hold; `replies_to` is the
  bare predicate; `parse_envelope_document_for` is the correlating counterpart
  of `parse_envelope_document` (which is unchanged, and now documents that its
  `threadId` is a dispatch key rather than a check).

### Added

- `ReplyPolicy`, `classify_git_trust_reply_with_policy`, `correlation_thread`,
  `replies_to`, `parse_envelope_document_for`, and the four extended-code
  constants.

### Deprecated

- `ReplyPolicy::accept_legacy_free_text_idempotence` (and
  `ReplyPolicy::with_legacy_free_text`) restore the pre-0.10 free-text
  matching, for a peer that still emits only that form. It is **opt-in**, never
  the default.

  **Removal: the next MAJOR (0.11.0).** Delete `ReplyPolicy`,
  `classify_git_trust_reply_with_policy`, and the `// DEPRECATED:` block in
  `classify_git_trust_reply_with_policy` together — they exist only for each
  other. The fix belongs on the emitting side: send the extended code.

### Migration

```rust
// before
let outcome = classify_git_trust_reply(&reply);

// after — hold the thread from the moment you send
let request = build_git_trust_grant(..);
let thread = correlation_thread(&request).to_string();
let outcome = classify_git_trust_reply(&reply, &thread);
```

A peer that still answers with a free-text `taskFailed`, until it is fixed:

```rust
let outcome = classify_git_trust_reply_with_policy(
    &reply, &thread, ReplyPolicy::with_legacy_free_text(),
);
```
