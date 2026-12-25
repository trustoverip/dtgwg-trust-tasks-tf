# Changelog

All notable changes to `trust-tasks-go/capabilityclient` are documented here.
Entries are generated from conventional commits by the release automation (see
RELEASING.md).

## 0.3.6 — 2026-12-25

## 0.3.5 — 2026-12-17


### Added

- **rs, ts, go, dart**: A proof may be a proof set, in all four libraries (SPEC §4.7.4) (#1587)

Lands on main the change reviewed and merged as #1586, which merged into
  framework-spec/bump after #1584 had already been squashed into main, so it
  never reached main. Cherry-picked unchanged from 67fcefe20.

## 0.3.4 — 2026-12-11

## 0.3.3 — 2026-12-03

## 0.3.2 — 2026-12-01

## 0.3.1 — 2026-11-27

## 0.3.0 — 2026-11-27


### Build & CI

- **go,go-specs,go-proof,go-didcomm,go-capabilityclient**: Require Go 1.24 (#1374)

Raise the `go` directive from 1.22 to 1.24 in the core, specs, proof,
  didcomm and capabilityclient modules and in the two Go examples
  (consumer-app-go, getting-started-go). tsp stays at 1.27, the floor it
  inherits from affinidi-tsp-go. The go.yml matrices that prove the floor
  move from ["1.22", "stable"] to ["1.24", "stable"], and the comments, the
  dependabot note, go.md and the go.mod the generator and smoke tests write
  for their throwaway modules say 1.24.

  1.24 is the first release whose encoding/json honours `omitzero`, which an
  optional member that admits null needs in order to be a comparable struct
  that is still left out when absent.

  A consumer whose toolchain is older than 1.24 and that runs with
  GOTOOLCHAIN=local (a distribution's Go, a pinned CI image) can no longer
  build these modules; with the default GOTOOLCHAIN=auto the go command
  fetches 1.24 itself. Go supports only its two newest releases, and 1.22
  and 1.23 are long out of support.

## 0.2.4 — 2026-11-25

## 0.2.3 — 2026-11-24

## 0.2.2 — 2026-11-14


### Changed

- **go-tsp,go-didcomm,go-capabilityclient**: Share the core's ConsumeReceived and NewURNUUID (#1311)

The TSP and DIDComm consumers' Consume is now trusttasks.ConsumeReceived with the consumer's configuration; DIDComm's binding §3.1 thread cross-check is its BindingCheck. tsp, didcomm and capabilityclient mint ids with trusttasks.NewURNUUID; tsp.NewURNUUID and didcomm.NewMessageID remain as forwarders. Every module (and proof, and the getting-started example) requires core v0.12.0.

## 0.2.1 — 2026-11-14


### Fixed

- **go-didcomm,go-tsp**: Require core v0.11.1 so the message bindings enforce document size bounds (#1303)

The DIDComm and TSP nested modules already hand ConsumeInbound the exact received document bytes (#1263), but core v0.11.0 predates the per-type maxDocumentBytes check (#1251). Requiring v0.11.1 puts it in force. proof and capabilityclient move to v0.11.1 too.

  New tests in both modules: a document over its type's bound from an authenticated sender is answered malformedRequest to that sender, the handler does not run, and the replay record stays empty, so the same id within the bound is then handled.

## 0.2.0 — 2026-11-13


### Fixed

- **capability-client,ts-capability-client,go-capabilityclient,dart-capability-client**: Bind a capability reply to the request it answers (#1248)

* fix(capability-client,ts-capability-client,go-capabilityclient,dart-capability-client): bind a capability reply to the request it answers

  The capability clients matched a reply to a request by thread id and slug alone. All four ports gain request-bound classifiers (classify_git_trust_reply_to / parse_capability_reply_to and their TS, Go and Dart counterparts) that also require the reply's issuer to be the request's recipient, its recipient to be the request's issuer, and its type to be the request's own #response or the framework error type, as the HTTPS clients do. The thread-only classifiers now read trust-task-error and family responses only under the registry's authority, and a toggle or listing reply missing a required member is no longer read as reporting defaults. TypeScript parses a body as a document only when its payload is an object. Rust adds try_build_document for a caller-supplied Type URI.

## 0.1.1 — 2026-11-12


### Documentation

- Fix drifted counts, release runbook, licences and stale examples across the four libraries (#1224)

* docs(getting-started): move the worked example to acl/grant/0.3 and stamp issuedAt with issued_at_now()

  The example pinned acl/grant/0.2, superseded by 0.3, and stamped issuedAt
  with chrono::Utc::now(), the full-precision form #970 removed from the
  libraries. The TS consumer example wrote toISOString() milliseconds into
  document fields the same way. The dependency snippet now uses cargo add,
  so it cannot name a stale version, and §4.4 describes the shared version
  group instead of versions from 0.14.



### Fixed

- **ts,go,dart,rs**: Whole-second capability-client issuedAt, tested Dart core floors, TS default export condition, Go schema caching (#1214)

* fix(dart-capability-client,go-capabilityclient,go-didcomm): stamp issuedAt in whole seconds and fail on entropy failure

  The Dart capability client stamped issuedAt with toIso8601String (full
  precision); it now uses the core's systemClock. The Go port now stamps
  through trusttasks.SystemClock. The TS port already stamped whole seconds.

  The Go capabilityclient and didcomm UUIDv4 generators ignored crypto/rand
  errors and would mint an all-zero id; they now panic, as tsp's does.

