# Changelog — `@openvtc/trust-tasks-gen`

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). The
package versions over its own API. Below 1.0 a breaking change bumps the leading
non-zero component. Publishing is triggered by the
`trust-tasks-ts-gen-v<version>` tag; see `RELEASING.md`.

## 0.2.8 — 2027-01-02

## 0.2.7 — 2026-12-25

## 0.2.6 — 2026-12-17

## 0.2.5 — 2026-12-11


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

## 0.2.4 — 2026-12-01

## 0.2.3 — 2026-11-24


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

## 0.2.2 — 2026-11-19

## 0.2.1 — 2026-11-16

## 0.2.0 — 2026-11-13


### Added

- **rs,build,ts,ts-gen,go,dart**: Emit only the $defs each schema constant reaches (#1243)

* feat(rs,build,ts,ts-gen,go,dart): emit only the $defs each schema constant reaches

  Each generated request and response schema constant now keeps only the root $defs its root reaches: the request drops Response and what only the response uses, the response document drops what only the request uses. Registry bundles are unchanged, so no pinned digest moves. Types are still generated from the whole schema.

  trust-tasks-rs packages at 10,037,990 bytes (9.57 MiB) against 10,349,753 (9.87 MiB) before.

- **ts, ts-gen**: Type generated schema constants as JSON Schema instead of literal types (#1236)

* feat(ts, ts-gen)!: type generated schema constants as JSON Schema instead of literal types

  Both TypeScript generators (scripts/build-ts-bindings.mjs and trust-tasks-ts-gen) now emit PAYLOAD_SCHEMA and RESPONSE_PAYLOAD_SCHEMA as `{ readonly [key: string]: unknown }` instead of `as const`. The literal type repeated every schema in full in each declaration file, and nothing reads it at the type level: the runtime takes schemas as `unknown`. SPEC.payloadSchema and RESPONSE_SPEC.payloadSchema follow. An index signature is used rather than Readonly<Record<...>> because some schemas define their own type named Record.

  The declaration files of @openvtc/trust-tasks shrink from 69.1 MB to 9.8 MB, and the package unpacks to 42.6 MB instead of 101.4 MB.



### Fixed

- **rs,ts,go,dart,go-didcomm,go-tsp,ts-tsp**: Settle the open runtime parity rows (#1251)

* fix(rs,ts,go,dart): settle the open runtime parity rows

  Replay guard: a capacity below one takes the default capacity in all four
  libraries. Rust's InMemoryReplayGuard::new(0) no longer panics and the
  TypeScript constructor no longer throws RangeError; Go and Dart already
  defaulted. Moving the two to the default only relaxes them.

- **ts-gen,go**: Write bundle text into generated code only as data (#1255)

trust-tasks-gen-ts refuses a bundle whose Type URI is not a SPEC 6.1 Type
  URI, whose deprecation is not one of the registry's lifecycle notes, whose
  schemas carry json-schema-to-typescript's tsType or tsEnumNames keywords, or
  that has a member named __proto__; a shared definition must be named by a
  TypeScript identifier. The Go trust-tasks-gen holds deprecation to the same
  notes. The registry build refuses a spec schema carrying tsType or
  tsEnumNames.

## 0.1.4 — 2026-11-12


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

- **ts-gen**: Generate locks that pin acl/grant/0.3, and move the consumer apps to it (#1229)

* fix(ts-gen): accept a bare component's numbered intersection parts

  A component whose schema has a type beside an anyOf (acl's Purpose, from
  acl/_shared/0.3) compiles to Purpose = Purpose1 & Purpose2. A lock that
  reaches one shape of Purpose names it bare, and the counter-suffixed
  duplicate check then refused its own parts, so any lock pinning
  acl/grant/0.3 failed to generate. The package names it Purpose_AclV0_3
  over the whole registry and never hit it; build-ts-bindings.mjs gets the
  same exclusion so the two checks stay diffable.

- **ts,go,dart,rs**: Whole-second capability-client issuedAt, tested Dart core floors, TS default export condition, Go schema caching (#1214)

* fix(dart-capability-client,go-capabilityclient,go-didcomm): stamp issuedAt in whole seconds and fail on entropy failure

  The Dart capability client stamped issuedAt with toIso8601String (full
  precision); it now uses the core's systemClock. The Go port now stamps
  through trusttasks.SystemClock. The TS port already stamped whole seconds.

  The Go capabilityclient and didcomm UUIDv4 generators ignored crypto/rand
  errors and would mint an all-zero id; they now panic, as tsp's does.

## 0.1.3 — 2026-11-05

## 0.1.2 — 2026-10-28


### Fixed

- **ts-gen**: Qualify a bare component's nested branch types when their titles collide (#971)

A lock that reaches one shape of `ConsumerKind` (device/list 0.3,
  device/register 0.2) leaves it bare, so its `oneOf` branches keep their
  titles, `Companion` and `Service`. A lock that also pins auth/oob/claim 0.2
  or prove 0.3 has a shared `Service` of its own. json-schema-to-typescript
  then numbers the second `Service1`, and generation refuses the lock
  ("the components module declares counter-suffixed duplicates: Service1").

  The prebuilt package never meets this: over the whole registry
  `ConsumerKind` has two shapes and is qualified, so its branches are tagged
  `_DeviceV0_2`. Tag a bare component's nested titles the same way when any of
  them collides with a component name or with another bare component's
  nested title. Modules still bind the plain names (`Service_DeviceV0_2 as
  Service`), and `npm run equivalence` is unchanged.

## 0.1.1 — 2026-10-27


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



### Build & CI

- **release**: Give @openvtc/trust-tasks-gen the CHANGELOG.md its release bump writes into (#956)

release-bump-ts.sh prepends each release's section to <pkg>/CHANGELOG.md.
  trust-tasks-ts-gen was published by hand at 0.1.0 without one, so the first
  merge to touch it since (#954) made the Release PR job fail with ENOENT and
  left the Release PR (#949) stale.

## 0.1.0

- Initial release: `trust-tasks-gen-ts` generates TypeScript modules for the
  versions pinned in `trust-tasks.lock`, importing the runtime from
  `@openvtc/trust-tasks/runtime` (0.27.8 or later). Published by hand.
