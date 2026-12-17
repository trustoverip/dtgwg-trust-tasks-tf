# Changelog

Notable changes to the published packages. Generated from conventional commits
by [git-cliff](https://git-cliff.org) when a release is cut — do not edit by
hand.
## [0.5.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-build-v0.4.2...trust-tasks-build-v0.5.0) — 2026-12-17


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



## [0.4.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-build-v0.4.1...trust-tasks-build-v0.4.2) — 2026-12-17


## [0.4.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-build-v0.4.0...trust-tasks-build-v0.4.1) — 2026-12-15


### Fixed

- **build**: Keep members a multi-member not.required names ([#1572](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1572))

A `not` that is exactly `{"required": [a, b, ...]}` on an object says
  "not all of these at once". typify 0.6 reads each member it names as one
  the object may not carry, so provision/integration 0.4/0.5's
  BootstrapRequest lost both kemKey and mlKem1024Key and the generated type
  refused every request carrying either key.

  A new pre-typify pass, drop_not_of_required_members, removes that `not`
  from the copy handed to typify only (two or more names, all declared in
  properties, nothing else in the `not`, never beneath another `not`).
  SCHEMA_JSON is captured before it runs, so runtime validation still
  enforces the rule. A single-member `not.required` is left alone.



## [0.4.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-build-v0.3.2...trust-tasks-build-v0.4.0) — 2026-12-13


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



## [0.3.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-build-v0.3.1...trust-tasks-build-v0.3.2) — 2026-12-04


### Documentation

- **build**: An Option passed to a nullable member's setter writes null ([#1494](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1494))

Since 0.3 a nullable optional member is Option<Option<T>> and its builder setter takes TryInto<Option<Option<T>>>. impl<T> From<T> for Option<T> lets a plain Option<T> meet that bound, so its None becomes Some(None) and the member is written as an explicit null rather than left out. Code written against 0.2 compiles unchanged and changes what it writes. The README now has an "Absent, empty and null" section with the two spellings (opt.map(Some) to leave the member out, Some(opt) for null), and presence.rs notes it beside the builder rewrite. No code change.



## [0.3.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-build-v0.3.0...trust-tasks-build-v0.3.1) — 2026-11-30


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

- Invited/respond answers the invitee's view; every bundle generates a Rust module ([#1445](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1445))

* fix: invited/respond answers the invitee's view; every bundle generates a Rust module

  vta/events/invited/respond/0.1 (unreleased; prose only): Processing item 4
  answers `event` as the invitee's view read with vta/events/invitee/show for
  the request, with the reply's registration laid over it - never from the
  host's reply alone, which states only a receipt's summary of the event
  (VTI-PEV-037, dtgwg-vti-spec #165). Found implementing VTI #2909.



## [0.3.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-build-v0.2.2...trust-tasks-build-v0.3.0) — 2026-11-27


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



## [0.2.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-build-v0.2.1...trust-tasks-build-v0.2.2) — 2026-11-24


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



## [0.2.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-build-v0.2.0...trust-tasks-build-v0.2.1) — 2026-11-16


## [0.2.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-build-v0.1.4...trust-tasks-build-v0.2.0) — 2026-11-13


### Added

- **rs,build**: A generated file names the runtime contract it needs ([#1253](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1253))

trust-tasks-rs gains a hidden __private::ABI_V1, and every file
  trust-tasks-build generates for an application opens with
  const _: () = ::trust_tasks_rs::__private::ABI_V1; under a comment naming
  the trust-tasks-build version. A runtime too old for the generator, or one
  that has moved to a newer contract, now fails on that line with an error
  naming the contract, instead of on whichever hidden door the generated code
  reaches first ([#1101](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1101)). The in-repo prebuilt tree is unchanged.

- **rs,build,ts,ts-gen,go,dart**: Emit only the $defs each schema constant reaches ([#1243](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1243))

* feat(rs,build,ts,ts-gen,go,dart): emit only the $defs each schema constant reaches

  Each generated request and response schema constant now keeps only the root $defs its root reaches: the request drops Response and what only the response uses, the response document drops what only the request uses. Registry bundles are unchanged, so no pinned digest moves. Types are still generated from the whole schema.

  trust-tasks-rs packages at 10,037,990 bytes (9.57 MiB) against 10,349,753 (9.87 MiB) before.

- **rs**: No prebuilt specification families by default ([#1240](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1240))

`trust-tasks-rs` and the `trust-tasks` facade now have `default = []`. A
  plain dependency compiles the runtime and the framework's own
  `trust-task-*` modules, not every deprecated prebuilt family (a ~17 GB
  build). A consumer that still uses `specs::<family>` enables
  `features = ["all-specs"]`, or the one family it uses.



### Fixed

- **build,cli**: Require a spec slug and version for every locked task, and the canonical path for every index entry ([#1245](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1245))

An official lockfile entry's slug and version were checked only against a Type URI built from the same strings, then used as path segments of the vendored bundle's location. Each entry's slug and version must now have their SPEC form, whichever registry it comes from. The CLI now also requires an index entry's path to be <slug>/<version>/bundle.json, the only form the registry publishes.



## [0.1.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-build-v0.1.3...trust-tasks-build-v0.1.4) — 2026-11-12


### Documentation

- RELEASING describes the Dart downgrade leg as it now behaves; trust-tasks-build README uses cargo add ([#1225](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1225))
- Fix drifted counts, release runbook, licences and stale examples across the four libraries ([#1224](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1224))

* docs(getting-started): move the worked example to acl/grant/0.3 and stamp issuedAt with issued_at_now()

  The example pinned acl/grant/0.2, superseded by 0.3, and stamped issuedAt
  with chrono::Utc::now(), the full-precision form #970 removed from the
  libraries. The TS consumer example wrote toISOString() milliseconds into
  document fields the same way. The dependency snippet now uses cargo add,
  so it cannot name a stale version, and §4.4 describes the shared version
  group instead of versions from 0.14.



### Fixed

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



## [0.1.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-build-v0.1.2...trust-tasks-build-v0.1.3) — 2026-10-29


### Added

- **build**: An opt-in Type URI index for generated tasks ([#974](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/974))


## [0.1.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-build-v0.1.1...trust-tasks-build-v0.1.2) — 2026-10-26


### Added

- **build**: Bundles record the $defs order and each shared definition's origin ([#938](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/938))

* feat(build): bundles record the $defs order and each shared definition's origin

  A bundle's schemas are key-sorted, so the TypeScript, Go and Dart generators
  could not declare a schema's definitions in the order their in-repo
  counterparts do (1,100 of 1,127 Go files and 662 Dart files differed only in
  that order), and the TypeScript generator could not tell one shared component
  copied into many bundles from unrelated definitions that share a name.

  Two members, both additive within bundleVersion 1 (readers ignore them, and
  treat them as {} when absent):

  - defsOrder: /schema and /responseSchema -> the root $defs names in the
    order the TS/Go/Dart inliners leave them: the payload schema's own as
    authored, then each spliced definition in the order a last-in-first-out
    $ref frontier, collected in document order, reaches it. The builder
    replays that walk over the authored documents and refuses a bundle whose
    replay does not name exactly its $defs.
  - defOrigins: each spliced definition -> <its document's $id>#/$defs/<name>,
    or, for a document with no $id, its path under the specifications root
    below the Type URI prefix.

  check-bundles verifies both without the Rust builder: defsOrder against the
  $defs order of the TypeScript module's schemas (all 1,127 agree, as they do
  with Go's embedded schema text), and every origin against the $ids and $defs
  of the shared schemas in specs/.

  Every bundle's digest changes once when this deploys. The by-digest store is
  append-only, so existing locks still build, check and fetch; `trust-tasks
  update` takes the new bytes and says so.



## [0.1.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-build-v0.1.0...trust-tasks-build-v0.1.1) — 2026-10-26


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


