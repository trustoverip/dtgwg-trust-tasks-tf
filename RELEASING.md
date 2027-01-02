# Releasing

**Merging is not releasing.** Anything merged to `main` sits unpublished until a
release is cut. A release is cut by merging **the Release PR** — one PR, kept up
to date by `scripts/release-pr.sh`, carrying the next version of every package
in every language: [release-plz](https://release-plz.dev) computes the crates',
and `scripts/release-bump-{ts,go,dart}.sh` the npm, Go and Dart ones.

Contributing rather than releasing? You only need
[What this means for contributors](#what-this-means-for-contributors).

---

## What this means for contributors

**Two rules.**

1. **Never edit a package version.** That is `version = ` in a `Cargo.toml`,
   `"version"` in any `package.json`, `const Version` in a Go module's
   `version.go`, and `version:` in a `pubspec.yaml` (with its mirror
   `packageVersion` in `trust-tasks-dart/lib/src/runtime/version.dart`).
   Versions are assigned by the Release PR, not by you. A version in a feature
   PR collides with every other PR touching that package.
2. **Write a conventional-commit PR title.** PRs squash-merge, so the title
   becomes the commit subject — and that subject is both the changelog entry
   published to crates.io and npm, and the signal that decides how far the
   version moves. CI lints it (`.github/workflows/commit-lint.yml`).

```
feat(rs): add a trust-tasks facade crate
fix(https): send the response payload the spec pairs with the request
spec(vault): tighten the secretKind enum
feat(rs)!: generated types are #[non_exhaustive]   <- ! marks a breaking change
```

Types: `feat` `fix` `docs` `test` `ci` `build` `perf` `refactor` `chore`
`security` `spec` `site` `revert`. (`site` is a change to the registry website
under `website/`; it reaches no published package.)

**`!` is for a package's API, not for wire behaviour — and CI enforces it.**
A `!` makes a breaking release of the crate it touches and of every crate that
depends on it — a `!` scoped to `rs` reaches every crate built on
`trust-tasks-rs` — and the npm, Go and Dart bump scripts read the same `!`.
Write it only when a library's public API breaks — a removed or renamed type,
member or function, a changed signature — and scope it to the package
(`feat(rs)!:`, `fix(codegen)!:`, `feat(go-didcomm)!:`). The commit-lint job
refuses a `!` whose scope is not a package. A specification change never needs
one: before this was enforced, 22 titles carried a `!` for a spec change, and
#858's cost every package a MINOR although no library API changed at all.

**A released specification changes only additively.** A released version is
compiled into every library, so an in-place edit that changes its generated
types breaks all of them. In place it may only gain an optional member, an
appended enum value (never one inserted mid-list — that renumbers every
generated Rust variant after it), an appended `oneOf`/`anyOf` branch, a loosened
bound, a new `$defs` entry, or a description; `proofRequirement` may not change
and declared `errorCodes` may only grow. Anything else goes in a new version
folder, which is a new module — an additive patch for every library. CI compares
each changed spec against the last release (`npm run check-published-schemas`);
a version merged since the last release can still be fixed in place.

**Withdrawals are the one scheduled breaking release.** A spec version
superseded or retired for 90 days is withdrawn — dropped from all four libraries
— in a quarterly batch: `.github/workflows/withdraw.yml` opens a pull request on
the first day of each quarter titled `feat(rs, ts, go-specs, dart)!: withdraw N
specification versions …`. Merging it, then the Release PR, ships the quarter's
removals as one MINOR of every library (for Go, of the module
`trust-tasks-go/specs`, which holds the generated packages), announced by the deprecation notes the
libraries have carried since each version was superseded. The batch's CI runs
every test, so a hand-written use of a withdrawn version (a smoke test, an
example) fails there and is moved to the successor in the same PR. The workflow
needs `RELEASE_PLZ_TOKEN`, as the Release PR does, for its PR to trigger CI.
Hand-written support kept on purpose for a version until its batch — the HTTPS
servers answering superseded `trust-task-discovery` versions for older peers —
sits in blocks opened by a `… (superseded)` comment and closed by `--- end`; the
batch PR's body lists the files. **Delete only what serves the versions this batch
withdraws.** A marked block may also hold versions that are superseded but not yet
due, which deployed peers still use: keep those, and correct the version numbers
in the block's comments. Delete the whole block only when every version in it is
withdrawn. A family whose every version is
withdrawn also loses its `trust-tasks-rs` Cargo feature (in the 2027-01-01 batch,
`confirm`), which is a break for any consumer that enabled it — say so in the
batch PR. `Withdrawal readiness` (`scripts/check-withdrawal-readiness.mjs`) warns
about any other hand-written import of a due version from the moment it is due,
and fails CI from 30 days before the batch.

**`spec` is ours, not the standard's**, and release-plz does not know it — an
unrecognised type is scored as a **patch**. That is right for an in-place schema
edit and wrong for a **new spec family**, which is additive API surface in both
generated libraries. Use `feat(<slug>): add the … specification` when you add a
family; keep `spec(<slug>):` for edits inside one.

**Write a real commit body.** It is included in the changelog verbatim, so the
explanation you write for reviewers is the same text an external consumer reads
on crates.io. There is nothing else to do for the changelog — no fragment files,
no hand-written entries.

> **Changed from the old flow.** You no longer bump a version or write a
> `CHANGELOG.md` entry in your PR, and CI no longer requires you to. The two
> jobs that did require it — `rust.yml`'s *"Require a version bump for every
> changed publishable crate"* and `ts.yml`'s *"version bumped with the
> bindings"* — are gone. They were correct only while merging *was* publishing;
> under this model `main` is legitimately ahead of both registries between
> releases, so they would fail every ordinary PR.

---

## What gets published

Every package in the table below. `trust-tasks-codegen` sets `publish = false`
in its own `Cargo.toml` — it is the internal generator. The authoritative lists
are the manifests (for crates) and the package arrays at the top of
`scripts/release-pr.sh` (for everything else); this table describes them.

| Package | Registry |
|---|---|
| `trust-tasks` | crates.io — the facade; re-exports `trust-tasks-rs` and the transport, proof, ceremony and capability-client crates behind features |
| `trust-tasks-rs` | crates.io — the generated types and the §7.2 consumer pipeline |
| `trust-tasks-https`, `trust-tasks-didcomm`, `trust-tasks-didcomm-v1`, `trust-tasks-tsp` | crates.io — transport bindings |
| `trust-tasks-proof` | crates.io — proof verification backend |
| `trust-tasks-ceremony` | crates.io — Trust Ceremony helpers |
| `trust-tasks-capability-client` | crates.io |
| `trust-tasks-build` | crates.io — build-time generator: an application's `build.rs` turns the versions pinned in `trust-tasks.lock` into Rust types; its `publish` feature builds registry bundles. It does not depend on `trust-tasks-rs`, so a break there never reaches it; it versions on its own. |
| `trust-tasks-cli` | crates.io — the `trust-tasks` command (pins tasks, vendors bundles by digest). A binary with no library API, so `rs API compatibility` does not check it. Versions on its own. Its release also gets prebuilt binaries (Linux, macOS, Windows) and `SHA256SUMS` on its GitHub Release, from `cli-binaries.yml`, which `publish.yml` calls with the tag release-plz reports — not triggered by the tag, which `GITHUB_TOKEN` pushed. Dispatch `cli-binaries.yml` by hand with a tag to attach them to an earlier release or redo a failed upload; the asset names are also in the crate's `[package.metadata.binstall]`. |
| `@openvtc/trust-tasks` | npm — the TypeScript bindings |
| `@openvtc/trust-tasks-proof` | npm — Data Integrity proof verification/signing for `@openvtc/trust-tasks`, on @noble |
| `@openvtc/trust-tasks-tsp` | npm — the TSP transport binding, on `@openvtc/vti-tsp-js` |
| `@openvtc/trust-tasks-didcomm` | npm — the DIDComm v2.1 transport binding, on `@openvtc/vti-didcomm-js`. **Not released yet**: its first npm publish is manual (below), and until it happens the package is in neither `TS_PACKAGES` nor the `publish-npm` matrix; `release-bump-ts.sh` already has its arm |
| `@openvtc/trust-tasks-capability-client` | npm — capability/`git-trust` document builders + reply parsing, no crypto |
| `@openvtc/trust-tasks-gen` | npm — `trust-tasks-gen-ts`: generates TypeScript modules for the versions pinned in `trust-tasks.lock`, importing the runtime from `@openvtc/trust-tasks/runtime` (0.27.8 or later). First published by hand at 0.1.0 (anchor tag `trust-tasks-ts-gen-v0.1.0`); released like the other npm packages since |
| `trust-tasks-go` | none — a Go module is published by pushing a `trust-tasks-go/vX.Y.Z` tag, after which `proxy.golang.org` serves it |
| `trust-tasks-go/proof` | none — a **separate** nested Go module (Data Integrity proofs), released on its own `trust-tasks-go/proof/vX.Y.Z` tag, independently of the core. It has a `version.go`, a `publish-go` matrix leg and a `GO_MODULES` entry in `scripts/release-pr.sh` like the core. No manual first publish — a Go tag is self-bootstrapping. |
| `trust-tasks-go/didcomm` | none — a **separate** nested Go module (DIDComm v2 binding), released on its own `trust-tasks-go/didcomm/vX.Y.Z` tag, the same way as `proof`. |
| `trust-tasks-go/capabilityclient` | none — a **separate** nested Go module (capability wire client), released on its own `trust-tasks-go/capabilityclient/vX.Y.Z` tag, the same way as `proof`. |
| `trust-tasks-go/tsp` | none — a **separate** nested Go module for the TSP binding, published by pushing a `trust-tasks-go/tsp/vX.Y.Z` tag. **Not released yet**: its dependency `affinidi-tsp-go` is tagged (v0.2.0), so nothing upstream blocks a release, but it has no release wiring yet (docs/packages/go.md). `go get` of the module resolves a pseudo-version of this repository. It is a separate module so the core stays dependency-free. |
| `trust-tasks-go/specs` | none — a **separate** nested Go module holding the generated (prebuilt) specification packages, so the core no longer carries the tree (#1112). Released on its own `trust-tasks-go/specs/vX.Y.Z` tag, the same way as `proof`; its first, `v0.1.0`, is tagged by `publish-go` from the seeded `version.go`. It requires the published core (v0.13.0 or later — an older core still contains `specs/`, so its imports would be ambiguous), so a generator change that needs a new runtime API waits for that core's release and a move of `trust-tasks-go/specs/go.mod`. |
| `trust_tasks` | pub.dev — the Dart bindings, published by pushing a `trust-tasks-dart-vX.Y.Z` tag, which triggers the publishing workflow |
| `trust_tasks_proof` | pub.dev — Data Integrity proof verification for `trust_tasks`, published the same way from a `trust-tasks-dart-proof-vX.Y.Z` tag |
| `trust_tasks_https` | pub.dev — the HTTPS transport binding, from a `trust-tasks-dart-https-vX.Y.Z` tag |
| `trust_tasks_didcomm` | pub.dev — the DIDComm v2.1 transport binding, from a `trust-tasks-dart-didcomm-vX.Y.Z` tag |
| `trust_tasks_capability_client` | pub.dev — capability/`git-trust` document builders + reply parsing, no crypto, from a `trust-tasks-dart-capability-client-vX.Y.Z` tag |

> ⚠️ **First publish of each new npm package is manual**, the same chicken-and-egg
> as pub.dev: npm trusted publishing cannot create a package that does not exist.
> Once per new package (`@openvtc/trust-tasks-proof`, `@openvtc/trust-tasks-tsp`,
> `@openvtc/trust-tasks-capability-client`, `@openvtc/trust-tasks-gen`, and next
> `@openvtc/trust-tasks-didcomm`, which also flips to `published: true` in
> `advisories.yml` and drops `unreleased` from `website/assets/libraries.js`):
> 1. `cd <dir> && npm ci && npm run build && npm publish --access public` (scoped
>    packages default to private; `--access public` is required).
> 2. On npmjs.com, the package → **Settings → Trusted Publisher → GitHub Actions**,
>    repo `trustoverip/dtgwg-trust-tasks-tf`, workflow filename `publish.yml`,
>    and tick **Allow `npm publish`** under *Allowed actions*. npm leaves it
>    unticked by default, and a trusted publisher without it *stages* every CI
>    upload instead of publishing it — see the staged-publishing note below.
> 3. Seed the release anchor tag once, at the published version:
>    `git tag -a <prefix>-v<version> -m "<name> <version>" && git push origin <prefix>-v<version>`
>    (e.g. `trust-tasks-ts-proof-v0.1.0`). `release-bump-ts.sh` measures the next
>    bump from it.
> 4. Add the package to `TS_PACKAGES` in `scripts/release-pr.sh` and to the
>    npm matrix in `publish.yml` (the `build-npm` job's; `publish-npm` reuses it).
>
> After that the package rides along: `release-pr` bumps it and `publish-npm`
> publishes it, once per package (keyed on its directory and `<prefix>-v` tag), and the first
> *automated* release is the version after the manual one.

> ⚠️ **A green `npm publish` can still leave the version unpublished.** npm
> *stages* a CI upload, holding it out of public view until a maintainer
> approves it with 2FA, when the trusted publisher lacks **Allow `npm publish`**.
> `@openvtc/trust-tasks@0.27.4` sat staged for 85 minutes that way while every
> job reported success. `publish-npm` therefore ends with **Confirm the version
> is public on npm**, which waits up to 25 minutes and then fails the job. npm
> can also just be slow: `@openvtc/trust-tasks@0.32.1` was unstaged and still
> took 11 minutes to become public. So when the job fails, first see whether the
> version is on npm by now (`npm view <package>@<version> version`) and, if it
> is, re-run the job. If it is not and stays not: `npm login` (a 2FA session —
> a bypass-2FA token cannot run `npm stage`), then `npm stage list <package>` and `npm stage approve <stage-id>` (or
> `npm stage reject <stage-id>`), tick **Allow `npm publish`** so it does not
> recur, and re-run the failed job. The re-run finds the version on npm and
> skips every step; the release tag was already pushed before the check.

Adding a crate to the published set means setting `publish` back to the default
*and* checking everything it depends on is published; crates.io requires a
published crate's whole dependency closure to be published too.

> ⚠️ **A new crate's first crates.io publish is manual**, for the same reason as
> npm's: trusted publishing cannot create a crate that does not exist. Left to
> release-plz, the new crate would fail mid-release with the crates before it
> already uploaded. So a new crate lands with `release = false` in its
> `release-plz.toml` `[[package]]` entry (as `trust-tasks-cli` and
> `trust-tasks-build` did), and then:
> 1. `cargo publish -p <crate>` from `main`, with a crates.io token of your own.
> 2. On crates.io, the crate → **Settings → Trusted Publishing → GitHub**, repo
>    `trustoverip/dtgwg-trust-tasks-tf`, workflow filename `publish.yml`.
> 3. Seed its changelog anchor at the commit you published from:
>    `git tag -a <crate>-v0.1.0 -m "<crate> 0.1.0" <commit> && git push origin <crate>-v0.1.0`.
>    release-plz writes the changelog from the commits since that tag, and
>    `rs API compatibility` compares against it.
> 4. Delete the `release = false` line, and add the crate to `CRATES` in
>    `scripts/check-rs-api-compat.sh` if it has a library API. The next Release
>    PR bumps it from the published version like any other crate.

---

## Cutting a release

### 1. Review the Release PR

There is **one**: `chore: release …` on the `release` branch, labelled
`release`. It updates on every merge to `main`, and its body is a table of every
package it would release — crate, npm package, Go module or Dart package — with
the version move and the bump level. Packages keep their own versions, tags and
changelogs; only the PR is shared. A package with nothing new is simply absent
from the table.

> **Changed.** This used to be up to thirteen PRs — release-plz's for the
> crates plus one per npm package, Go module and Dart package. Merging any of
> them was a push to `main`, which regenerated every other one and restarted its
> CI, so a release meant merge, wait, merge, wait. Now a release is one merge.

How each part of it is computed:

**The crates** — `release-plz update`, reading `release-plz.toml` exactly as
the old release-plz PR did (`cliff.toml`). The bump levels come from the
conventional commits, as for every other package: a `!` on a commit touching a
crate (or a `BREAKING CHANGE:` trailer) moves its compatibility field, anything
else is a patch. Then `scripts/release-propagate-breaks.mjs` releases every
crate that depends on a breaking one as breaking too, and says so in its
changelog: those crates expose their dependencies' types. A break in
`trust-tasks-rs` therefore reaches every crate built on it; a break in one
binding reaches that binding and the `trust-tasks` facade, and leaves the core
and the other bindings alone. (The crates used to be one release-plz
`version_group`, which made a break in any of them a breaking release of all
eight: #1474, which removed one unused function from `trust-tasks-didcomm`,
would have moved the core to `0.45.0`.) `semver_check` is off; what keeps the subjects
honest is `rs API compatibility` on every pull request (below). Every crate here
is `0.x`, where cargo treats the **minor** field as the compatibility boundary:
`0.14.0` → `0.14.1` is compatible, `0.14.0` → `0.15.0` is not.

**The npm packages** — `scripts/release-bump-ts.sh <package>`, from the
conventional commits since the package's `<prefix>-v*` tag. The core
(`@openvtc/trust-tasks`) watches `specs/`, `trust-tasks-ts/` and
`scripts/build-ts-bindings.mjs`; each sibling watches only its own directory.

**The Go modules** — `scripts/release-bump-go.sh <module>`, the same way, from
the `trust-tasks-go/v*` tag (watching `specs/`, `trust-tasks-go/` and
`scripts/build-go-bindings.mjs`). Go has no manifest to bump, so it moves
`const Version` in `trust-tasks-go/trusttasks/version.go`, which stands in for
one; the tag is what actually publishes. The nested modules
(`trust-tasks-go/proof`, `trust-tasks-go/didcomm`,
`trust-tasks-go/capabilityclient`, `trust-tasks-go/specs`) version on their own
`trust-tasks-go/<name>/vX.Y.Z` tags, and the **core's** watch set excludes them,
so a change under a nested module releases that module, not the core. `tsp`
is the exception — still unreleased, see the table above. `trust-tasks-go/specs`
watches itself, `specs/` and `scripts/build-go-bindings.mjs`; the core still
watches the last two as well, because the generator writes its extends index
(`trusttasks/extends_index.go`), so a spec change can release both.

**The Dart packages** — `scripts/release-bump-dart.sh <package>`, from the
`trust-tasks-dart[-<name>]-v*` tag. For `trust_tasks` (watching `specs/`,
`trust-tasks-dart/` and `scripts/build-dart-bindings.mjs`) it moves two
declarations that must stay equal: `version:` in `pubspec.yaml` and
`packageVersion` in `lib/src/runtime/version.dart`. The others watch only their
own directory and move `version:` alone.

The Release PR job used to run `cargo-semver-checks` through release-plz, after
every merge, over every generated module: ~12.6 GB for `trust-tasks-rs` alone,
8 to 40 minutes (the checks had to be serialised to stop the kernel killing the
job), and a break found only after it had merged. It now runs no API check and
takes about a minute.

**Every library's API is checked on the pull request.** The crates have
`rs API compatibility` (`scripts/check-rs-api-compat.sh`, cargo-semver-checks
against each crate's last release tag); the core npm, Go and Dart packages
each have an API compatibility job that compares the PR with the last published
release and refuses an undeclared break. All four apply one rule: a break passes
when the PR title carries a `!` whose scope list names the package (`feat(rs)!:`,
`feat(ts)!:`, `feat(go)!:`, `feat(dart)!:`; the withdrawal batch's
`feat(rs, ts, go-specs, dart)!:` names every one that loses a version), or when a change merged since that release already makes the
next one breaking. Each reads the PR title live, so after retitling a PR, re-run
the job. The bump scripts (`release-bump-{ts,go,dart}.sh`) count a `!` the same
scoped way, so a spec-scoped `!` from before commit-lint enforced package scopes
no longer makes them breaking.

- **Rust** — `rs API compatibility` (`rust.yml`, `scripts/check-rs-api-compat.sh`)
  runs `cargo-semver-checks --baseline-rev <crate>-v<x.y.z>` for each published
  crate. `trust-tasks-rs` is compared with only the runtime, `validate` and the
  `acl` family: the other families are the same generator's output, and a schema
  change is judged by `check-published-schemas`. That keeps it near a minute and
  ~200 MB, against ~12.6 GB for every family. The facade,
  `trust-tasks-ceremony` and `trust-tasks-build` are always checked; a binding crate (which compiles every
  family through its dependency, ~13 GB, ~5 minutes) only when the PR changes
  it. A break reaches a crate from the crates it depends on, so a crate's
  break is declared by a `!` scoped to it or to any of its dependencies — `rs`
  (or `codegen`) for every crate built on `trust-tasks-rs`, every scope for the
  facade — and a `!` scoped to a sibling binding declares nothing. `trust-tasks-cli` is a binary with no library API and is not checked.
  Crates with no release tag yet are skipped. Locally:
  `PR_TITLE='fix: x' BASE_REF=origin/main scripts/check-rs-api-compat.sh`.
- **TypeScript** — `ts API compatibility` (`ts.yml`, `trust-tasks-ts/scripts/api-compat.mjs`)
  compares every `.d.ts` of `@openvtc/trust-tasks` (the package exports `./*`)
  with the last npm release, using `@microsoft/api-extractor` (pinned in
  `trust-tasks-ts`). A removed or renamed export, namespace or member, a changed
  signature, or a required member added to an existing interface is breaking. A
  new spec version, export or optional member passes, and so does a value
  appended to a string-literal union or to `STANDARD_CODES` — deliberate policy,
  the counterpart of Rust's `#[non_exhaustive]`, so a spec enum gaining a value
  stays a patch (the unions stay closed so that a misspelled value is still a
  compile error). Embedded JSON Schema constants are not compared;
  `check-published-schemas` judges those. Locally:
  `cd trust-tasks-ts && PR_TITLE='…' npm run api-compat` (about a minute, ~5 GB).
- **Go** — `go API compatibility` (`go.yml`, `scripts/check-go-api-compat.sh`)
  compares every package of the core module with the last `trust-tasks-go/v*`
  tag using `golang.org/x/exp/cmd/apidiff`. A removed package or export, or a
  changed signature or field type, is breaking. Value changes to the generated
  `PayloadSchemaJSON`, `ResponsePayloadSchemaJSON`, `Deprecation` and `Extends`
  constants and to `trusttasks.Version` move by design and are not counted. It
  cannot see a behavioural break that changes no API (a spec that starts
  requiring a proof) — declare those yourself. A Go tag can never be retracted,
  which is why this runs before merge rather than at release.
- **Dart** — `Dart API compatibility` (`dart.yml`, `scripts/check-dart-api.mjs`)
  compares `trust_tasks` — the runtime and every generated library under
  `lib/specs` — with the latest version on pub.dev, using `dart_apitool` (pinned
  in the workflow with the SDK it runs on; move them together). A removed
  library, class, member or value constant, a changed type, or a new required
  parameter is breaking; a new spec version, optional member or closed value
  passes. Locally: `dart pub global activate dart_apitool <pinned version>` and
  `PR_TITLE='…' node scripts/check-dart-api.mjs`.

The hand-written sibling packages (`-proof`, `-tsp`, `-https`, `-didcomm`,
`-capability-client`) are not yet checked; each check's header says what
extending it would take.

> ⚠️ **A Go release cannot be unpublished.** `proxy.golang.org` caches a tag
> permanently and by design, so a tag pushed over a tree that does not build is
> served to every consumer forever and can only be superseded, never retracted.
> `verify-go` runs `go build`, `go vet` and `go test` *before* tagging for
> exactly this reason. npm and crates.io both allow a short retraction window;
> Go does not.

The `release` branch is **regenerated from `main` on every push**. Do not commit
to it — a force-push will take your work. To hold one package back, merge
nothing and fix its cause on `main` (a revert, or a follow-up), and the PR
recomputes.

### 2. Merge it

That's the release.

Merging it runs, on the push to `main`, one publish path per language; each
does nothing for a package whose version is already on its registry.

**Crates.** `release-plz-release` tags each crate
(`<crate>-v<version>`), publishes to crates.io in dependency order, and creates
a GitHub Release per crate carrying its changelog section.

**npm.** `build-npm` builds and packs each package, then `publish-npm`
publishes that tarball with OIDC provenance and pushes the `<prefix>-v<version>`
tag (`trust-tasks-ts-v<version>` for the core) that the *next* Release PR
measures the package from.

**Dart.** `verify-dart` checks each package analyses, tests and
dry-run-publishes, then `tag-dart` pushes `trust-tasks-dart[-<name>]-v<version>`. That tag
triggers `publish-dart.yml`, which publishes to pub.dev over OIDC. **pub.dev only
accepts a publish from a tag-triggered workflow** — it checks that in the OIDC
token's claims — which is why Dart needs two workflows where the others need one.

`verify-dart` and `tag-dart` share a matrix with one entry per Dart package;
`tag-dart` runs one at a time with `trust_tasks` first. Each package is verified with its `pubspec_overrides.yaml`
**deleted** — in CI that file points a package at the in-tree `trust_tasks`, but
a consumer gets the published one. So a `trust_tasks_proof` release that relies
on core API nobody has released yet fails verification and is not tagged,
while the core is; re-run the failed jobs once the core is on pub.dev.

When the Release PR takes `trust_tasks` across a `0.x` minor, it also raises
every sibling's `trust_tasks` floor to the new core and releases each sibling
for it (at least a patch, with a "Dependencies" changelog line), because a
caret below 1.0 admits one minor and `check-sibling-core-ranges` refuses a
sibling that excludes the core. Those siblings' verify legs then fail on the
merge until the new core is on pub.dev — the same re-run.

That raise is the *upper* end. The *lower* end — a floor old enough that the
sibling no longer compiles against it — is a feature PR's to keep: when a
sibling starts using core API newer than its floor, raise the floor in the same
PR. The `downgrade` legs of the `packages` job in `dart.yml` check it (the
override dropped, `dart pub downgrade`, `dart analyze lib example`):

- A floor naming a core not yet on pub.dev — the Release PR crossing a minor,
  above — is skipped with a warning until that core is published.
- When `lib/` fails at the floor but compiles against the newest core on
  pub.dev, the leg fails: raise the floor.
- When it fails against every published core, `lib/` uses core API that has
  not been released yet. That is normal between a core change and its release,
  so the leg only warns — except on the Release PR, where it fails.

The last case bites a Release PR that releases the core **without** crossing a
minor: nothing raises the sibling floors (that only happens on a minor), so a
sibling already using the new core API fails its `downgrade` leg. Raise that
sibling's `trust_tasks` floor to the version the Release PR assigns the core,
by hand, in the Release PR:
`node scripts/raise-dart-core-floor.mjs <sibling>/pubspec.yaml <core version>`.

`publish-dart.yml` looks up the tag's version on
pub.dev before publishing and does nothing when it is already there, which is
what keeps the tag written after a hand-published first version from turning
into a failed run.

> ⚠️ A tag pushed by the default `GITHUB_TOKEN` does **not** trigger a workflow.
> Without `RELEASE_PLZ_TOKEN` set, `trust-tasks-dart-v<version>` lands and
> nothing publishes. `tag-dart` prints a warning saying exactly that; the fix is
> to delete and re-push the tag from a workstation, which is an ordinary
> authenticated push and does trigger the workflow.

**Go.** `verify-go` checks each module builds and its tests pass, then
`publish-go` pushes the `trust-tasks-go[/<name>]/v<version>` tag and asks
`proxy.golang.org` to index it. That tag is both the publication and the anchor
the *next* Release PR measures the Go module from — unlike the other two, there is no
separate release tag, because the go tooling requires this exact spelling for a
module in a subdirectory.

Nothing else publishes. An ordinary feature merge runs the same jobs and they do
nothing, because every version is already on its registry.

**Who holds which token.** Each publish is two jobs. The first (`build-npm`,
`verify-go`, `verify-dart`, and `release-pr` for the Release PR itself) runs
the package managers, tests and release tooling — third-party code — with
`contents: read`, no OIDC token and no credentials left in the checkout. The
second (`publish-npm`, `publish-go`, `tag-dart`, `release-pr-open`) runs none
of that: it publishes the tarball or pushes the tag or branch, and only it gets
`contents: write`, `id-token: write` or `RELEASE_PLZ_TOKEN`. No checkout persists
credentials; `scripts/git-push-with-token.sh` gives the token to the one
`git push` that needs it. A leg of the second job runs only if the same leg of
the first passed, so one package's failure holds back only that package.
The jobs that apply a patch made by the first job (`release-pr-open`, and
`open-pr` in `withdraw.yml`, which is split the same way) first check it with
`scripts/check-patch-paths.sh`: only the files a release, or a withdrawal batch,
changes; never `.github/`, `scripts/`, `.gitattributes`, `.gitmodules`, a
symlink, a submodule, a rename or a copy. After applying it they run nothing
from the working tree, so their push is inline rather than the helper script.
`publish-npm` checks that the tarball's `package.json` names the package and
version it decided to publish, and has no `publishConfig`. The exception is `release-plz-release`,
where the release-plz action itself holds the crates.io token and
`contents: write`. It compiles nothing (`publish_no_verify = true` in
release-plz.toml), so no dependency's build script runs there.

### 3. If it fails partway

Re-run the failed jobs. All four sides are idempotent: `cargo publish` skips a crate
already at that version, `publish-npm` skips a version already on npm,
`publish-go` skips a version already tagged, `tag-dart` skips a version whose
tag exists, and `publish-dart.yml` skips a version already on pub.dev. A re-run resumes rather than duplicating.

If the crates release dies mid-way with

```
failed to select a version for the requirement `trust-tasks-proof = "^0.13"`
```

that is a **publication-order** failure, and it is the exact failure the
`publication order is satisfiable` job in `rust.yml` exists to warn about — read
its log, which prints the order the dependency graph implies (including
versioned dev-dependencies, which `cargo publish` *does* resolve). Re-running
usually fixes it, because the missing crate is on crates.io by then.

---

## Setup this depends on

- **Trusted Publishing on both registries** — already configured. crates.io and
  npm each mint a short-lived token per run from the workflow's OIDC identity;
  no registry token is stored in this repo.
  ⚠️ **Every crate's Trusted Publisher is registered against the workflow
  filename `publish.yml`.** Renaming that file breaks the OIDC exchange before
  any release logic runs. See the comment at the top of it.
- **`RELEASE_PLZ_TOKEN`** — a personal access token, preferably fine-grained and
  limited to this repository with Contents and Pull requests read/write. Not a
  GitHub App token: the Release PR and withdrawal commits are authored as the
  token's owner (EasyCLA authorises the commit author), and an App token has
  no user, so `release-pr.sh` and `withdraw.yml` refuse one. A fine-grained
  PAT on a repository owned by the `trustoverip` organization works only if the
  organization allows fine-grained PATs and an organization owner approves this
  one. **Set**, as of the `trust-tasks-dart-v0.1.0` tag on 2026-09-16: that tag
  was pushed by `tag-dart` and *did* trigger `publish-dart.yml`, which the
  default token cannot do. (This entry previously said "Not currently set"; that
  was stale.)

  Why it matters: GitHub suppresses workflow runs for events authored by the
  default `GITHUB_TOKEN`. Without this token the Release PR opens with no CI on it
  — meaning the one commit that publishes would be the one commit CI never built
  — and, on the Dart side, the release tag would not trigger the publish workflow
  at all. If it is ever unset, **close and reopen the Release PR** to trigger CI
  before merging, and re-push the Dart tag from a workstation to publish.
- **The website deploy role** (`deploy.yml`). The deploy job takes AWS
  credentials from GitHub OIDC once the repository variable
  `AWS_DEPLOY_ROLE_ARN` is set, and from the `AWS_ACCESS_KEY_ID` /
  `AWS_SECRET_ACCESS_KEY` secrets until then. To set it up, in this order:
  1. In GitHub, create the `website` environment (Settings → Environments) and
     restrict its deployment branches to `main`, **before** the role exists.
     The role trusts the environment, not the branch, so this rule is what
     keeps it to `main`.
  2. Check that the repository uses GitHub's default OIDC subject:
     `gh api repos/trustoverip/dtgwg-trust-tasks-tf/actions/oidc/customization/sub`
     should report `"use_default": true`. A custom template changes the `sub`
     below.
  3. In AWS, add the IAM OIDC provider `token.actions.githubusercontent.com`
     (audience `sts.amazonaws.com`) if the account has none.
  4. Create the role. Its trust policy allows `sts:AssumeRoleWithWebIdentity`
     from that provider when (`StringEquals`)
     `token.actions.githubusercontent.com:aud` is `sts.amazonaws.com` and
     `token.actions.githubusercontent.com:sub` is
     `repo:trustoverip/dtgwg-trust-tasks-tf:environment:website`. Its
     permissions:
     - `s3:ListBucket` on `arn:aws:s3:::<bucket>`, with the condition
       `StringLike` `s3:prefix` = `website/*`;
     - `s3:PutObject` and `s3:DeleteObject` on `arn:aws:s3:::<bucket>/website/*`;
     - an explicit **Deny** of `s3:DeleteObject` on
       `arn:aws:s3:::<bucket>/website/specs/by-digest/*` (the by-digest store
       is append-only; see the comments in `deploy.yml`);
     - `cloudfront:CreateInvalidation` on the distribution.

     `aws s3 sync` compares by listing, so no `s3:GetObject`.
  5. Set the repository variable `AWS_DEPLOY_ROLE_ARN` to the role's ARN and
     let a deploy run.
  6. Once a deploy has succeeded through the role, delete the two access-key
     secrets and the IAM user's key, and remove the access-key step from
     `deploy.yml`.
- **pub.dev automated publishing** — a one-time setup on the package's Admin
  tab: "Enable publishing from GitHub Actions", repository
  `trustoverip/dtgwg-trust-tasks-tf`, tag pattern
  `trust-tasks-dart-v{{version}}`.

  ⚠️ **The first version must be published by hand**, and this is not a guess:
  merging #470 tagged `trust-tasks-dart-v0.1.0`, `publish-dart.yml` triggered and
  ran the whole pipeline correctly — dry run clean, 853 KB archive validated,
  upload attempted — and pub.dev refused with

  ```
  Message from server: Only users are allowed to upload new packages.
  ```

  So run `dart pub publish` from `trust-tasks-dart/` signed in as a user, then
  configure the Admin tab. A package that does not exist has no Admin tab to
  configure, which is the chicken-and-egg the message is describing.

  Note that the first *automated* publish will therefore be the version after the
  one published by hand: `trust-tasks-dart-v0.1.0` already exists and pub.dev
  will not accept a second upload of a version it already has, so re-pushing that
  tag proves nothing. `0.1.1` is the first release the automation actually
  performs end to end.

  **The same applies to every new Dart package.** (`trust_tasks_proof`,
  `trust_tasks_https`, `trust_tasks_didcomm` and `trust_tasks_capability_client`
  have all had theirs.) Once its PR has merged, run
  `dart pub publish` from the package's directory
  signed in as a user. Leave `pubspec_overrides.yaml` where it is — pub never
  uploads it, and says so with a hint rather than a warning. Then enable
  publishing from GitHub Actions on its Admin tab with its tag pattern
  (`trust-tasks-dart-<name>-v{{version}}`, e.g.
  `trust-tasks-dart-didcomm-v{{version}}`).
  Merging also writes the package's `-v0.1.0` tag; if that runs after your manual upload,
  `publish-dart.yml` finds the version already on pub.dev and does nothing, and
  if it runs before, it fails with the message above and your upload follows.

  Adding another Dart package means: an entry in the Dart matrix in `publish.yml`
  (`verify-dart`'s; `tag-dart` reuses it)
  and in `DART_PACKAGES` in `scripts/release-pr.sh`, a tag pattern and a `case`
  arm in `publish-dart.yml`, a `case` arm in `scripts/release-bump-dart.sh`, a matrix
  entry in the `packages` job in `dart.yml`, and the manual first publish above.
  `npm run check-dart-packages` (a required-able job in `dart.yml`) fails until
  the five agree.

  **A package whose dependency is not yet on pub.dev cannot be released**: a
  release deletes `pubspec_overrides.yaml`, so a dependency supplied there from
  git fails `dart pub get`. `trust_tasks_tsp` was held back for that reason until
  `affinidi_tsp` reached pub.dev; it now resolves the hosted `affinidi_tsp` and
  its override holds only the in-tree `trust_tasks`, like the other siblings. It
  is still tested in `dart.yml` but left out of the four release entries above.
  Releasing it: add the four release entries and do the manual first publish.

- **Nothing at all for Go.** A Go module is published by pushing a tag to a
  public repository; `proxy.golang.org` does the rest. There is no account to
  own, no token to rotate and no Trusted Publisher to misconfigure. The one
  thing it does require is that the repository stay **public** — the proxy
  cannot fetch a private one, and `go get` would fall back to a direct clone
  that most consumers cannot authenticate.

### Release anchor tags

release-plz decides *whether* a crate changed by comparing its packaged files
against the tarball on crates.io, but *what the changelog says* from the
commits since that crate's `<crate>-v<version>` tag; the npm and Dart bump
scripts use their package's tag for both. Every released package has its tag —
they were seeded once when this flow was adopted, and each release writes the
next. A **new** package gets its first tag from its manual first publish (the
steps above). If a tag is ever missing, the first Release PR after it produces
an empty changelog section for a crate, and `release-pr` fails loudly for an npm
or Dart package rather than propose a bump from nothing.

### The Go module seeds itself — do not tag it by hand

`trust-tasks-go` needs no seeding step, and adding one is actively dangerous.

`publish-go` does not measure from a prior tag the way `release-bump-go.sh` does. It
reads `const Version` from `trust-tasks-go/trusttasks/version.go`, asks whether
`trust-tasks-go/v<Version>` exists, and tags when it does not — so the very
first push to `main` that carries the module publishes it and writes the anchor
in one step. `release-pr` runs `needs: publish-go`, so by the time it looks
there is always a tag to measure from. This is exactly what happened on #468:
`publish-go` verified the tree, pushed `trust-tasks-go/v0.1.0`, and
the Go Release PR job then correctly reported nothing to release.

⚠️ **A Go tag is itself a publication, and it cannot be retracted.** Pushing
`trust-tasks-go/v0.1.0` is what makes `go get …/trust-tasks-go@v0.1.0` resolve,
and `proxy.golang.org` caches it permanently by design. The crate and npm tags
are inert anchors by comparison — a wrong one can simply be moved. A Go one can
only be superseded by a higher version.

That asymmetry is why `publish-go` runs `go build`, `go vet` and `go test`
*before* tagging, and why tagging by hand is the wrong instinct here: doing it
from a local checkout skips those checks and can publish a tree that was never
verified. If a release is genuinely stuck, fix `Version` and let the workflow
tag it.

---

## Why release-plz does not open the PR any more

release-plz manages Rust and only Rust. It has **no pre- or post-release hook**
and will not write a non-Rust manifest, so there is no supported way to make its
`release-pr` command put `trust-tasks-ts/package.json` in the same PR.

For a while that meant giving each non-Rust package its own Release PR, built
the same way — up to thirteen PRs, each regenerated (and its CI restarted) by
every merge of another. What made that unnecessary is that release-plz's
version-and-changelog step is available on its own: `release-plz update` does
everything `release-pr` did *except* the git and GitHub part. So
`scripts/release-pr.sh` runs it for the crates, runs the per-language bump
scripts for everything else, and commits the lot as one PR. Nothing about how a
bump is *computed* changed; only how many PRs it lands in.

The bump scripts mirror release-plz deliberately: previous release is a tag,
bump comes from conventional commits since it, changelog comes from the same
`cliff.toml`. A TypeScript-only change (a fix in the hand-written
`src/_runtime` pipeline, which touches no crate) still gets a release, because
each package is judged on its own watch set.

Go has no manifest at all — a Go module's version *is* its git tag — so
`scripts/release-bump-go.sh` moves a `const Version` that exists precisely to
give the Release PR something to carry. See the comment on that constant. Dart
publishes in two steps — tag, then publish on the tag — because pub.dev will not
publish from a push-to-`main` workflow at all.

`release-pr` runs `needs: [release-plz-release, build-npm, publish-npm,
verify-go, publish-go, verify-dart, tag-dart]` — **not** beside them. They fire on the same push, and the tag (or
registry version) each bump measures from is written by those jobs. In
parallel, the run that merges a release would compute its next bump against the
*previous* release and immediately reopen a Release PR for what had just gone
out. It also does not run after a failed publish job: re-run that job, and the
Release PR catches up.

---

## Reference

| | |
|---|---|
| `release-plz.toml` | what release-plz does; the published set lives in the manifests |
| `cliff.toml` | how commits become changelog entries, for every package |
| `scripts/release-pr.sh` | builds the one Release PR, and lists the non-Rust packages |
| `scripts/release-bump-{ts,go,dart}.sh` | one package's bump + changelog, in the working tree |
| `.github/workflows/publish.yml` | the publish jobs and `release-pr`. **Do not rename this file** |
| `.github/workflows/commit-lint.yml` | PR title must be a conventional commit |
| `rust.yml` → `publication order is satisfiable` | tripwire for a dev-dependency edge that makes publication order impossible |
