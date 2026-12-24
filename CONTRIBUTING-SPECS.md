# Contributing a Trust Task specification

This guide walks through adding or updating a Trust Task specification under the registry.

For framework-level contributions: the framework text is maintained in [trustoverip/dtgwg-trust-tasks-spec](https://github.com/trustoverip/dtgwg-trust-tasks-spec), and `SPEC.md` here is generated from it (`npm run generate-framework-spec`) — do not edit it. For the build pipeline or the website, see [`CONTRIBUTING.md`](CONTRIBUTING.md).

## TL;DR

```
specs/<slug>/<version>/
├── spec.md                        # YAML front matter + prose + examples   (REQUIRED)
├── payload.schema.json            # JSON Schema 2020-12 for the payload    (REQUIRED)
├── payload.invalid-examples.json  # documents that MUST fail validation    (optional)
└── context.jsonld                 # JSON-LD context, if jsonLdContext: true (optional)
```

`spec.md` and `payload.schema.json` are a pair: a version directory carrying one without the other **fails the build**. (It used to fail nothing — the registry build discovered specs by `spec.md` while the code generators discovered them by `payload.schema.json`, so a half-populated folder was a published spec to one half of the toolchain and did not exist to the other. `scripts/lib/specs.mjs` is now the single discovery rule.)

1. Fork the repo and create a branch.
2. Scaffold the folder:

   ```sh
   npm run new-spec -- <your-slug> [--version 0.1] [--no-response]
   ```

   This writes `specs/<your-slug>/<version>/{spec.md,payload.schema.json}` with every required front-matter declaration, an [`## Authorization`](#the--authorization-section) stub when your declared side-effect and exposure classes make the task consequential, the four [`## Security & Privacy`](#the--security--privacy-section) sub-headings the build lints for, and an example document that validates against the framework envelope. **It passes `npm run validate` as generated**, so you can confirm your toolchain works before writing a word. Run `npm run new-spec -- --help` for the flags that set the classes up front (`--side-effects`, `--discloses`, `--acts-as-subject`, `--category`).

   Doing it by hand is fine too — the shape is documented below — but do not copy a neighbouring spec: you inherit its keywords, its error codes, and (until this PR) its depth-specific `../../../../SPEC.md` links.
3. Fill in the prose: Abstract, Definitions, Request/Response, and the Security & Privacy sub-headings. Every `TODO` in the scaffold marks something only you can write.
4. Check `payload.schema.json` describes your `payload` member. Its `$id` **MUST** equal `https://trusttasks.org/spec/<your-slug>/<your-version>` — note that the slug's `/` separators appear literally in the URL.
5. Run `npm install` then `npm run build` from the repo root to validate.
6. Open a PR. `.github/CODEOWNERS` requests review from the maintainers: the DTGWG admins team for the release-critical paths (CI, scripts, release configuration), one maintainer for specs and everything else.

You don't touch `website/` — the build copies your folder into the website tree automatically.

## File layout

The folder structure mirrors the canonical *Type URI* (per [SPEC.md §6.1](SPEC.md#61-type-uri)):

| URL | File on disk |
|---|---|
| `https://trusttasks.org/spec/<slug>/<MAJOR.MINOR>` (HTML) | `specs/<slug>/<MAJOR.MINOR>/spec.md` |
| `https://trusttasks.org/spec/<slug>/<MAJOR.MINOR>` (JSON Schema) | `specs/<slug>/<MAJOR.MINOR>/payload.schema.json` |
| `https://trusttasks.org/spec/<slug>/<MAJOR.MINOR>` (JSON-LD context) | `specs/<slug>/<MAJOR.MINOR>/context.jsonld` (optional) |

### `payload.invalid-examples.json` (optional, and worth writing)

254 of the registry's specs carry one and this guide never mentioned it. It is a JSON array of fixtures your schema **MUST reject**:

```jsonc
[
  {
    "note": "Bare/unnamespaced ext key — SPEC §4.5.1 requires every immediate child of ext to be reverse-DNS namespaced.",
    "payload": { "entry": { "subject": "did:web:alice.example", "role": "admin" },
                 "ext": { "bare-key": { "anything": "here" } } }
  },
  {
    "note": "Unknown top-level payload member — additionalProperties: false catches `frobnicate`.",
    "payload": { "entry": { "subject": "did:web:alice.example", "role": "admin" }, "frobnicate": true }
  }
]
```

`note` is prose describing the bug class the fixture exemplifies; it is rendered into the generated test's failure message, so write it for the reviewer who will one day see the fixture start *passing*. `payload` is the deliberately non-conforming payload — the `payload` member only, not a whole Trust Task document.

A fixture is checked against the **request** payload unless it says otherwise. Add `"variant": "response"` to check it against the response payload instead — the `Response` type and the `$anchor: "response"` sub-schema — so a spec can pin the negative space of its response too. `trust-tasks-codegen` emits those as a separate `rejects_invalid_response_examples` test, and refuses a `"response"` fixture in a spec that defines no response.

`trust-tasks-codegen` emits a `rejects_invalid_examples` test per spec from this file. That is the only thing in the toolchain that tests your schema's **negative** space: the `## Examples` in your prose prove valid documents validate, and nothing else proves invalid ones do not. A missing `additionalProperties: false`, an `enum` that should be a `pattern`, a `required` you forgot — all of them pass every other check. An absent file is not a failure; it is just an untested schema.

Slugs may be single-segment (`trust-task-discovery`) or hierarchical (`acl/grant`, `acl/change-role`). In either case, the on-disk path matches the slug verbatim: a slug of `acl/grant` means `specs/acl/grant/<version>/`. Use hierarchical slugs to group related specifications under a namespace and keep the top of the `specs/` tree readable.

Versions live side-by-side in their own folders (`specs/acl/grant/0.1/`, `specs/acl/grant/1.1/`, …). Each version is independently editable; you never overwrite a published version.

## Slug rules (per SPEC §6.1)

- Each path segment is lowercase, hyphen-separated, and matches the regex `^[a-z][a-z0-9]*(-[a-z0-9]+)*$` (no consecutive hyphens within a segment).
- Path segments are joined with `/`; consecutive slashes and leading/trailing slashes are not permitted.
- Every slug matching `^trust-(task|ceremony)($|-|/)` is **reserved** for framework-defined types — **both** halves. That is `trust-task`, anything beginning `trust-task-` or `trust-task/`, **and** `trust-ceremony`, anything beginning `trust-ceremony-` or `trust-ceremony/`. The `trust-ceremony` half was added by framework 0.4 ([SPEC §6.7](SPEC.md#67-ceremony-namespace)) and is enforced by the meta-schema exactly like the `trust-task` half; this guide previously documented only `trust-task*`, which is how the reservation could read as narrower than it is. See SPEC §6.1 and §8.
- Publishing a slug in the reserved namespace means editing **two** hand-maintained places: the reserved-slug table of SPEC §6.1 — in the [canonical framework repository](https://github.com/trustoverip/dtgwg-trust-tasks-spec), since `SPEC.md` here is generated from it — and the allowlist at `specs/spec.meta.schema.json` → `#/properties/slug/anyOf[1]/enum`. Miss the second and the build reports `/slug must NOT be valid`, which is the schema's way of saying "you hit the reservation and are not on the list". `npm run new-spec` refuses reserved slugs outright rather than emitting something that cannot validate.

## Version rules (per SPEC §5)

- `MAJOR.MINOR` only — no patch level.
- `MINOR` bump = backwards-compatible change.
- `MAJOR` bump = breaking change, reset `MINOR` to 0.
- Editorial/normalization changes to a `status: draft` spec — normalizing casing to the canonical convention below, re-pinning a framework or shared-schema `$ref` with no wire effect, rewording descriptions — are made **in place**. Do **not** create a new version folder for them ([SPEC.md §5.2](SPEC.md#52-compatibility-rules)).
- **Once a version is released, it changes in place only additively.** A released version is compiled into the Rust, TypeScript, Go and Dart libraries, so an in-place change their generated types can see — a member removed, renamed or made required or optional, a type, `title`, pattern or format changed, an enum value inserted before another, a bound narrowed or dropped, `proofRequirement` changed, a declared error code dropped — is a breaking release of every one of them. That holds even where SPEC §5.2's `draft` allowance would let the *spec* change in place. In place, a released version may gain an optional member, an appended enum value or `oneOf`/`anyOf` branch, a loosened bound, a new `$defs` entry, or a description; anything else goes in a **new version folder** — a new module, which every library takes as an additive patch. CI compares each changed spec with the last release (`npm run check-published-schemas`); a version merged since the last release has reached no library yet and can still be fixed in place. Never put a `!` in the PR title for a spec change — see [RELEASING.md](RELEASING.md).
- **When a new MINOR only adds, declare `extends`.** `extends: "0.2"` in the front matter of `0.3` promises that `0.3` keeps every member, type, required member, enum value, constraint and definition of `0.2` and only adds — an optional member, an appended enum value or `oneOf`/`anyOf` branch, a loosened bound, a new `$defs` entry — with the same `proofRequirement`, every declared error code, and no member changing meaning ([SPEC.md §5.2](SPEC.md#52-compatibility-rules), "Declared extension"). It is binding even at `draft`, and the build checks the schemas bear it out. In return: a consumer still implementing `0.2` accepts `0.3` documents (the libraries route them, ignoring members they do not know), and every spec that names `0.2` stays current — an additive change cascades nowhere. `npm run extends-candidates` lists existing version pairs whose schemas already qualify; declare one only after reading both, since the build cannot check meaning.
- **A new version makes every reference to the old one stale, and the build says so.** Other specs name yours by version — a Type URI in a schema `const`, a link in their prose, a description, a sample document. The stale-references check (`scripts/lib/stale-references.mjs`) fails the build on any such reference, in the latest version of any non-retired spec, to a version you have superseded. `npm run fix-stale-references` rewrites the prose links, mentions and descriptions for you, and lists what it will not touch:
  - a **wire pin** (a schema `const`/`enum`/`pattern`/`$ref`) or a **normative value** (a full Type URI in prose, or a version in a MUST/SHOULD sentence — the `expects` entry a deferred operation sends, say): moving it changes what conforms, so the referencing spec takes a new version too, with a `## Changes from` section saying so;
  - an **example** carrying a Type URI: its payload was written for the old version, so check it against the new one before moving it.
  An old version named on purpose — in a `## Changes from` or `### What 0.4 changed` section, in a version run ending at the latest, after `since`/`added in`, before `or later` — is left alone. Anything else deliberate goes in `scripts/lib/stale-references-allowlist.json` with the reason.
- **A new version targets the current framework version** — see [below](#the-current-framework-version).
- See [SPEC.md §5.2](SPEC.md#52-compatibility-rules) for the precise compatibility rules consumers will apply to your version bump. (That is the *spec's* version, which you do own — unlike the library versions, which the Release PR assigns; see [RELEASING.md](RELEASING.md).)

## The current framework version

The **current framework version is `0.8.0`**. It is the framework release a specification is written against today, the one `trust-tasks-rs` reports by default, and the one `npm run new-spec` fills in. (The canonical framework text may already be drafting a later release; "current" names the latest one published under `specs/_framework/`.)

The lag rule:

- **A new version targets the current framework or later.** That includes a new version made by copying the previous one: update its `targetFrameworkVersion`. CI checks every version a pull request adds (`npm run check-spec-lifecycle`).
- **An existing version keeps the target it was published with**, and moves with its next revision — the next version folder of its slug. Nothing is re-targeted in place.

The build reports how many latest versions and bindings still target an earlier release. When a later framework release is brought into the registry and adopted, `CURRENT_FRAMEWORK_VERSION` in `scripts/lib/spec-lifecycle.mjs` and `DEFAULT_FRAMEWORK_VERSION` in `trust-tasks-rs/src/discovery.rs` move together, and the build fails if they disagree.

## `spec.md` front matter

Every `spec.md` begins with a YAML block delimited by `---` lines. The block is validated against [`specs/spec.meta.schema.json`](specs/spec.meta.schema.json) at build time. `npm run new-spec` emits this for you; the template below is what it emits, and — unlike the version this guide carried until now, which omitted the **required** `sideEffects` and `exposure` — copying it produces a spec that validates.

```yaml
---
slug: acl/grant                    # MUST match the folder path under specs/
version: "0.1"                     # MUST match the version-folder name
title: ACL — Grant
summary: One-sentence elevator pitch.
status: draft                      # draft | candidate | standard | retired
targetFrameworkVersion: "0.8.0"    # framework version this spec targets — the current one;
                                   # `npm run new-spec` fills it in. MAJOR.MINOR.PATCH
                                   # (preferred, matches the canonical spec repo) or MAJOR.MINOR
category: access-control           # must be one of the TT_CATEGORIES ids
keywords: [acl, access-control, grant]   # optional — see below
authors:                                 # optional — see below
  - Glenn Gore (https://github.com/stormer78)
parties:
  - role: Granting authority
    requirement: REQUIRED          # REQUIRED | RECOMMENDED | OPTIONAL
    member: issuer                 # issuer | recipient | (omit if the party is neither)
    identifierScope: pairwise      # optional, framework 0.5.0: pairwise | public | any
  - role: ACL maintainer
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: REQUIRED            # OPTIONAL | RECOMMENDED | REQUIRED
  rationale: A one-sentence reason your threat model needs this strength.
issuedAtRequirement:               # SPEC §7.3 item 17 — REQUIRED for a
  requirement: REQUIRED            # consequential Trust Task; see below
  rationale: A one-sentence reason this task's documents must be placeable in time.
sideEffects:                       # REQUIRED — SPEC §7.3 item 13
  level: mutating                  # none | mutating | destructive
  rationale: Why this level. For destructive, name the irreversible effect.
exposure:                          # REQUIRED — SPEC §7.3 item 14
  discloses: metadata              # none | metadata | secret — what goes back OUT
  actsAsSubject: false             # true when execution exercises the subject's own authority
  ingests: metadata                # optional, framework 0.5.0: none | metadata | personal | secret
                                   # — what the REQUEST carries IN. `personal` or `secret` makes
                                   # `rationale` below REQUIRED, as `discloses: secret` does.
  rationale: Names the disclosed or ingested material, or the exercised authority.
retention:                         # optional, framework 0.5.0 — SHOULD, not MUST
  class: durable                   # transient | exchange | durable; absent reads as durable
  rationale: Why this class. For durable, name what makes the record worth keeping.
delivery: synchronous              # optional, framework 0.8.0 — SHOULD: synchronous | asynchronous;
                                   # absent reads as synchronous
retryClass: harmless               # optional, framework 0.8.0 — SHOULD: none | harmless | duplicating;
                                   # absent reads as duplicating
errorCodes: []                     # see "Task-specific error codes" below; [] is fine
related: []                        # slugs of related Trust Tasks (full slugs incl. /)
---
```

Notes:

- **`authors` and `keywords` are optional, and usually better omitted.** `authors` was identical in 345 of 349 specs and 46% of declared keywords were literally a slug segment or the category name — a required field that says the same thing everywhere carries no information, and asking an author to fill it in is friction that buys nothing. When you omit them the build derives them: `authors` from the spec folder's git history, `keywords` from the slug segments plus the category. **Declare them when the derivation would be wrong** — a spec written by someone other than the person who committed it, or a task a searcher would look for under a word that appears nowhere in its slug (`revocation` for `acl/revoke`, `passkey` for `auth/webauthn/*`).

- **The three `rationale` fields are the most-read prose you will write.** `proofRequirement.rationale`, `sideEffects.rationale` and `exposure.rationale` are rendered on the spec detail page under **Why this task is classified as it is**. They are the registry's best security writing; write them as sentences aimed at an implementer deciding whether to accept the task, not as a box to tick.

- **The three framework 0.5.0 declarations — `retention`, `exposure.ingests`, `parties[].identifierScope` — are SHOULD, not MUST.** None is in `required`, and no existing spec was invalidated by adding them. Declare them on new specs: together they say what a recipient ends up holding, for how long, and whether the parties can be correlated across tasks — questions the existing three declarations do not reach. `identifierScope: public` narrows the privacy properties available to every producer of the task, so the build warns unless your prose discusses it.

- **The two framework 0.8.0 declarations — `delivery` and `retryClass` — are SHOULD, not MUST** ([SPEC §7.3](SPEC.md#73-specification-requirements) items 24 and 25). `delivery` says whether a mediator may hold the document on its way; an `asynchronous` task's producer should set `expiresAt`. `retryClass` says what a repeat costs the recipient, which is a different question from `sideEffects.level`: setting a role is `mutating` and `harmless`, issuing a credential is `mutating` and `duplicating`. A consumer of a `duplicating` task honors `idempotencyKey`, and an absent declaration reads as `duplicating`, so declare `harmless` where it is true and say why in prose where it is not evident. The build fails a spec that declares `none` with any `sideEffects.level` but `none`.

- **Do not declare `vidSchemes` on parties.** Which VID schemes (`did:web`, `did:key`, `x509`, OIDC, …) a maintainer accepts is an implementation/trust-framework concern, not a spec one. Leaving it out keeps specs portable across maintainers with different verification preferences.

- **`bearer: true` flips off audience binding — do not set it casually.** The default for any spec is non-bearer ([SPEC §4.8.3](SPEC.md#483-bearer-specifications)). Adding `bearer: true` to your front matter does two coupled things: it declares that documents conforming to your spec are intended for unspecified consumption (any party that can verify the `proof` is a legitimate recipient), and it causes the codegen to emit `Payload::IS_BEARER = true`. That constant in turn suppresses the audience-binding rule of [SPEC §4.8.2](SPEC.md#482-audience-binding) in every conforming consumer pipeline — a `proof`-carrying document with no in-band `recipient` is accepted instead of rejected with `malformedRequest`. **Only set `bearer: true` when the audience-free property is intrinsic to the assertion your spec publishes** (public attestations, heartbeats, schema-publication announcements). A spec that should have been audience-bound but is mistakenly bearer-flagged is silently exposed to cross-recipient replay (SPEC §12.1) — there is no second check downstream. If `bearer: true` is set, the spec's `parties` declaration **MUST** also list `recipient` as `OPTIONAL`, and the prose **MUST** state what assertion the document conveys and why audience binding is inappropriate for it.

- **`wireCompatibleWith` marks a version that never needed to exist.** This optional field declares that this version is wire-identical to the named earlier version of the same slug, modulo the mechanical normalizations of [SPEC §4.10](SPEC.md#410-naming-conventions) (casing) and framework/shared-schema `$ref` re-pins. Implementers read it as "dual-accept the predecessor by re-casing and retyping — no hand-written adapter needed". You should never need it on a new version: a `draft`'s normalization happens in place ([SPEC §5.2](SPEC.md#52-compatibility-rules)); the field exists for wire-identical versions minted before that rule. The build checks that the named version actually exists for your slug and is strictly earlier than yours, and the spec page renders it as a **Wire-compatible with** row linking to that predecessor.

- **`proofRequirement.requirement` is runtime-enforceable, not advisory.** The three values map to consumer behaviour through `Payload::IS_PROOF_REQUIRED` (codegen-emitted): `REQUIRED` sets the const to `true` and causes every conforming consumer pipeline to reject a proofless document with `proofRequired` ([SPEC §7.2 item 7](SPEC.md#72-consumer-requirements)); `RECOMMENDED` and `OPTIONAL` leave the const at its trait default (`false`) and the pipeline accepts proofless documents (subject to the consumer's chosen `ProofPolicy`). Picking `REQUIRED` therefore commits every conforming consumer — including bindings without an in-band verifier — to reject proofless requests, which is the right outcome for evidentiary specs like `acl/grant` but makes the spec unreachable on bindings whose integrity guarantees are out-of-band until those bindings grow a verifier. **Pick `REQUIRED` only when the threat model genuinely needs transport-independent integrity** (audit replay, downstream corroboration, dispute resolution after the original transport has closed). For everyday request/response interactions whose integrity is already guaranteed by the transport, `RECOMMENDED` is the right default.

- **`issuedAtRequirement` is how you say the thing [SPEC §7.3 item 17](SPEC.md#73-specification-requirements) makes you say.** It is shaped exactly like `proofRequirement` — a single `requirement`, or a per-variant `request` / `response` pair, plus a `rationale` — because it does the same job for a different envelope member. The framework's baseline for `issuedAt` is a **SHOULD** ([§4.2](SPEC.md#42-top-level-members)); declaring `REQUIRED` raises it to a **MUST** for documents conforming to your spec, emits `Payload::IS_ISSUED_AT_REQUIRED` / `isIssuedAtRequired` in both generated libraries, and makes every conforming consumer reject a document with no `issuedAt` as `malformedRequest`. (`malformedRequest` and not `expired`: [§8.3](SPEC.md#83-standard-error-codes) defines no dedicated code, and `expired` names a document that was once acceptable, which one that could never be placed in a window never was. It is the same code [§7.2 item 13](SPEC.md#72-consumer-requirements) already uses for the other freshness rejections.)

  **If your task is *consequential*, item 17 says you MUST declare `REQUIRED`.** A task is consequential ([SPEC §3](SPEC.md#3-terminology)) when `sideEffects.level` is `mutating` or `destructive`, or `exposure.discloses` is `secret`, or `exposure.actsAsSubject` is `true` — so you can read the answer off declarations you have already made. The reason is [§7.2 item 11](SPEC.md#72-consumer-requirements): duplicate-execution protection is implementable only over a bounded window, and a document carrying neither `expiresAt` nor `issuedAt` gives its consumer no window to place it in — leaving that consumer to retain its record forever or refuse to execute your task at all.

  **The build derives that floor and reports it; it does not declare it for you.** `npm run validate` prints a `Freshness floor (§7.3 item 17)` line, and **fails** both on a consequential spec that declares nothing and on one that declares something weaker than `REQUIRED`. Deriving the value outright was considered and rejected: `sideEffects` and `exposure` are **descriptive**, and correcting `sideEffects.level` from `none` to `mutating` for accuracy must not silently change which documents every consumer of your spec is obliged to reject. Declaring it keeps the requirement visible in the front matter a reader scans, and keeps a change to it visible in review. The undeclared case was a counted warning only while the 177 live consequential drafts that predate the member caught up; the whole registry now declares it, so there is no opt-out flag. **A `retired` spec is exempt** — [§5.3](SPEC.md#53-maturity-levels) freezes its schema and prose, and adding a declaration would change what consumers reject for a specification that can no longer take the `MAJOR` increment [§5.2](SPEC.md#52-compatibility-rules) requires. Those are reported separately as frozen, alongside the error-code lints' frozen counts.

  Item 17 also **SHOULD**s that you state the acceptance window you expect consumers to apply, and **MAY**s requiring `expiresAt` where your task's outcome is meaningless after a fixed interval. Both stay prose in your `## Security & Privacy` section — a window is consumer policy, and a number in front matter would invite consumers to adopt one specification's guess as their own. A spec that is *not* consequential may still declare `REQUIRED` where freshness matters to it; the derived floor is a floor, not a ceiling.

- **`maxDocumentBytes` states how large a document your task needs.** [SPEC §12.4](/SPEC.md#124-parser-hardening) tells a consumer to bound what it parses at "a body-size limit appropriate to the Trust Task specification's payload", and until this member no specification could say what that was — so a consumer serving many tasks picked one cap for all of them, sized for the small ones, and a task that legitimately carries a JSON Schema, a DID log or a chunk of a file was refused. Raising the blanket cap to fit the largest task is the wrong fix: it opens every other task to bodies it has no use for.

  ```yaml
  maxDocumentBytes:
    request: 360448      # bytes of the serialized document, proof included
    response: 65536      # each variant optional, at least one declared
    rationale: A 256 KiB chunk, base64url-encoded (~342 KiB), plus envelope and proof headroom.
  ```

  The bound is **two-sided**: a consumer serving the task **MUST NOT** refuse a document within it on grounds of size alone, and **SHOULD** refuse a larger one with `malformedRequest`, before parsing where the transport tells it the `type` first. It is measured over the serialized Trust Task document as received (the JSON text, `proof` included, no transport envelope), because that is what a consumer can count before it parses. Either variant may be declared alone; an absent one does **not** inherit the other's bound. Declare it when your payload can carry bulk content; a small fixed-shape payload need not. The meta-schema caps it at 16 MiB — content larger than that belongs in a chunked transfer (`backup/put-chunk` is the model), whose chunk task declares its own bound. The Rust codegen emits it as `Payload::MAX_DOCUMENT_BYTES` and `schema_index::max_document_bytes_for(type_uri)`, the Dart generators as `SpecPolicy.maxDocumentBytes` on `spec` / `responseSpec`, and `check-bindings` holds both to the front matter; the Dart HTTPS server (`trust_tasks_https`) enforces it per type. The TypeScript and Go generators do not emit it yet.

- **`uncheckedRules` lists the rules your schema states but does not check.** Some rules cannot be written in the payload schema in a form every library generator accepts: the Rust generator (typify) rejects `if`/`then`/`else` and `contains`, so a rule such as "`type` includes `ContextEntry`" or "`confidence` only for `model-inferred`" ends up in a member's `description` and in the prose, where a document can break it and still validate. Declare each such rule in the front matter, so it is listed in one place a reader of the source and a tool can find:

  ```yaml
  uncheckedRules:
    - member: "/$defs/Response/properties/entries/items/anyOf/1/properties/type"
      rule: "An entry's `type` array includes `ContextEntry`."
      source: "HCP 4.2"
  ```

  `member` is a JSON Pointer (RFC 6901) into `payload.schema.json`, from its root, naming the schema the rule applies to. It follows `$ref` wherever the next segment is not on the node itself, including into a `_shared/` schema, so `/…/anyOf/1/properties/type` walks through the `$ref` at `anyOf/1`. It must end at a schema: a member (`/properties/x`) or an item of `anyOf`/`allOf`/`oneOf` (`/anyOf/1`), never a map of schemas (`/properties`, `/$defs`), an array (`/anyOf`, `/required`) or another keyword's value (`/properties/x/type`). `rule` states the requirement; `source` cites where it comes from (a section of your spec, of SPEC.md, or of a carried protocol). The field is OPTIONAL. Write one entry per rule, even where two rules share a member (as `hcp/entries/create/0.2` does for the two content profiles).

  The build **fails** on a `member` that does not resolve to a schema, so the list cannot drift from a restructured schema. It also **fails** on a rule the schema itself says is unchecked but the list leaves out: every `description` reachable from `payload.schema.json` (through `$ref`, into `_shared/` schemas too) that contains one of the marker phrases **"not checked by the schema"** or **"a validator does not check it"** (or "them") needs an entry whose `member` is that schema or a schema under it; the failure names the pointer to use. So when a description states a rule the schema does not check, say so with one of those phrases, and declare it. The check sees only what is marked: a rule stated without a marker, or a second rule in a description that already has an entry, passes unnoticed. A rule in a `_shared/` schema is declared again by every spec that reaches it; letting a shared schema declare its own unchecked rules (an `x-uncheckedRules` keyword that consuming specs inherit) would remove the copies, but needs every generator to strip the keyword first, and is future work. `npm run validate` prints one summary line; `npm run validate -- --verbose` lists every declared rule (an informational note, never a failure). `hcp/entries/query/0.1` is the worked example.

  **For now the field is source-only.** `build-registry.mjs` does not emit it into the registry data and the site does not render it, so a reader finds the rules in the spec's front matter, the member's `description` and the prose, not on the spec page. The library validators do not surface these rules either (planned follow-up): a consumer that needs one enforced checks it itself, and you still state the rule in the member's `description` and the prose.

After the closing `---`, write the human-readable specification: Abstract, Status, Conformance, Authorization (see below — required for consequential tasks), Definitions, Examples, and [Security & Privacy](#the--security--privacy-section) (**required**, and linted — see below), plus anything else useful. Use `##` for the top-level sections you want to appear in the on-page sidebar TOC. The website auto-builds the TOC from your `##` headings.

- **Tag the party that fills each framework member** with `member: issuer` or `member: recipient`. A party named only in the `payload` (neither the document issuer nor recipient) omits `member`. This is what makes `requirement: REQUIRED` enforceable: the codegen emits `Payload::IS_RECIPIENT_REQUIRED` from the `member: recipient` party, and every conforming consumer then rejects a document with no in-band `recipient` ([SPEC §7.2 item 5](SPEC.md#72-consumer-requirements)). For a request the `recipient` is the `member: recipient` party; a response swaps parties, so its `recipient` requirement follows the `member: issuer` party.

## Request and Response sections

A specification that defines both a request document and a success-response document **MUST** organize its `spec.md` body around two H2 sections — `## Request` and `## Response` — placed immediately after `## Definitions` and before `## Security & Privacy`. The framework's `#request` / `#response` fragment convention (see [SPEC.md §4.4.1](SPEC.md#441-request-and-response-variants)) maps directly to these anchor names: clicking a Trust Task `type` URL like `https://trusttasks.org/spec/acl/grant/0.3#response` lands the reader on the rendered spec page at the **Response** section.

The shape:

- `## Request` — one-sentence intro that names the producer and recipient and points to the top-level schema in `payload.schema.json`. Follow with one or more `### Sub-heading` example blocks, each a complete *Trust Task document*.
- `## Response` — one-sentence intro that names the producer (the *recipient* of the request, now responding) and points to the sub-schema reachable via `$anchor: "response"` in `payload.schema.json`. Describe each payload member and note that failures use `trust-task-error`, not a `#response` document. Follow with at least one `### Sub-heading` example response — and, where helpful, an example showing the failure path with a paired `trust-task-error` reply.

A specification that defines a fire-and-forget task (no success response document) **MAY** omit the `## Response` section; in that case the `payload.schema.json` MUST NOT contain a `$defs.Response` sub-schema (the build script checks).

Every example block **SHOULD** be a complete JSON object — including framework members like `id`, `type`, `issuer`, `recipient`, `issuedAt`, and (where required) `proof` — so a reader can copy, modify, and use it directly. Pair request and response examples by `threadId` so the round trip is visible. Comment briefly before each example on what it demonstrates.

See the latest version under `specs/acl/grant/` for a worked example — not an
earlier one, which predates requirements a new specification must meet.

## Decisions, holds and repeated requests

Three framework rules decide which reply form a task uses. Settle them when you design the schema, not when an implementer asks.

**A decision is an outcome, not an error** ([SPEC.md §8](SPEC.md#8-error-responses), "A decision is not a failure"). If your task exists to produce a decision (admit or refuse, accept or reject, authorized or not), every decision it can produce, a negative one included, goes in `$defs.Response`, typically as an enumerated `decision` member. Do not declare an `errorCodes` entry for one. `permissionDenied` and your task-specific codes mean the task was not performed: the requester may not ask, or you could not complete it. A signed negative decision is evidence a relying party can keep and cite; a decision hidden in an error code is one a client that does not know the code reads as `taskFailed`. `registry/authorization`'s `authorized: false` is the pattern.

**A hold is a next step, not an error** ([SPEC.md §8.6](SPEC.md#86-reserved-response-type-slugs), "A hold is a next step"). If your task can be held for an approval, a consent decision or a step-up, say in prose that the consumer answers with `trust-task-next-step`, and what its `expects` names. Do not declare a `stepUpRequired`- or `consentRequired`-style error code for the hold. Declining the approval is a refusal, answered `permissionDenied`.

**Say what a repeated request yields** ([SPEC.md §7.2](SPEC.md#72-consumer-requirements), "A target already in the requested state"). For each operation, state which kind it is:

| Kind | Examples | A request for a state that already holds |
|---|---|---|
| Setting a state | revoke, deactivate, disable, enable, set | Succeeds. The response **MAY** say whether anything changed (`newlyRevoked`, `changed`). |
| Creating something | register, grant, create, issue | Refused with a task-specific code (`alreadyRegistered`, `alreadyGranted`). |
| Missing target | any | Refused with a task-specific code, which **MAY** be the same as "exists but you may not see it". |

`keys/revoke/0.1`, `git-trust/grant/0.1` and `vtc/relationships/revoke/0.2` show each kind.

## The `## Authorization` section

[SPEC §7.3 item 15](SPEC.md#73-specification-requirements) requires a **consequential** *Trust Task specification* to describe the class of authorization evidence a consumer needs in order to interpret the task correctly. Write it as an H2 named `## Authorization`, placed immediately after `## Conformance`.

**Does this apply to my spec?** A Trust Task is *consequential* ([SPEC §3](SPEC.md#3-terminology)) when any of these holds of your front matter: `sideEffects.level` is `mutating` or `destructive`, `exposure.discloses` is `secret`, or `exposure.actsAsSubject` is `true`. An absent or unresolvable declaration counts as consequential too, so the only way out is to be an explicit, genuine read. Roughly three specs in five qualify.

Item 15 binds specifications whose `targetFrameworkVersion` is `0.4` or later. A spec targeting an earlier framework version is not obliged to carry the section and **MAY** carry it anyway — say so in one line, as [`auth/refresh/0.1`](specs/auth/refresh/0.1/spec.md) does, so a reader does not mistake it for a conformance claim.

**Nothing checks this.** Unlike `parties`, `proofRequirement`, `bearer` and the side-effect and exposure classes, item 15 is satisfied in prose and has **no front-matter field**. The build will not fail, the codegen emits no constant, and no CI job will notice a missing or empty section. It is caught in review or not at all.

### What to write

- **Name the authority, not the pipeline step.** This is the defect the section exists to prevent, and the one every spec audited had in some form. "The consumer verifies the proof, then executes" describes a *check*; it never says what entitles the producer to the outcome. Write the entitlement in one sentence — *ownership of the slot*, *the audit-read capability*, *membership of the exchange named in `parties`*, *the accepted proposal*, *possession of the token* — and then say which conformance rule enforces it.

- **Distinguish it from identity and proof validation.** Per [SPEC §7.2 item 10](SPEC.md#72-consumer-requirements), verifying a VID, `issuer`, `recipient`, transport identity or `proof` establishes *who* and *unaltered*, never *authorized*. If your task requires a `proof`, say explicitly what the proof does and does not buy: usually it makes some later comparison possible (against an owner, an enrolled subject, an expected author) rather than being the authorization itself. Where two proofs are in play — an envelope proof plus a credential's own proof — say which, if either, carries authority. Neither usually does.

- **Say so when there is none.** A task open to any caller is a legitimate design, and item 15 asks that it be stated rather than inferred from silence. [`push/register/0.3`](specs/push/register/0.3/spec.md) is the worked example: registration presupposes nothing beyond gateway policy, and that is safe only because a fresh handle starts inert. If your task is open *because* something downstream is the real gate, name the downstream gate and the task that enforces it.

- **Keep it descriptive.** The section states what authority the task *assumes*; it never obliges a consumer to authorize anything, and the final decision always rests with the consumer under its own policy and governance framework. The bar from [item 13](SPEC.md#73-specification-requirements) applies here unchanged: a specification **MUST NOT** declare, in any form, that a task does or does not require consent, human approval, or an authentication step-up. That policy is not delegable to a spec or to the registry that serves it.

- **A verified assertion may itself be the authorization** — the `task-consent` design, where the proof on a signed decision *is* the authority. That is legitimate, but only where you declare the role explicitly and the consumer's policy accepts it for that purpose. Name the purpose and do not let it extend past it.

### Worked examples

| Spec | Why it is worth reading |
|---|---|
| [`witness/session/submit/0.2`](specs/witness/session/submit/0.2/spec.md) | Two pieces of evidence, and why a foreign submission is `challengeMismatch` and not `presentationInvalid` — the presentation is well-formed, and the defect is entitlement |
| [`vrc/relationships/issue/0.1`](specs/vrc/relationships/issue/0.1/spec.md) | Authority comes from a prior accepted proposal; two proofs are on the exchange and neither is the authorization |
| [`auth/refresh/0.1`](specs/auth/refresh/0.1/spec.md) | Bearer possession as the entire authority — and how saying so explains why `proof` is optional and why rotation is the only theft signal available |
| [`push/register/0.3`](specs/push/register/0.3/spec.md) | The no-evidence case, and how to write it without leaving a reader guessing |

## The `## Security & Privacy` section

Every specification **MUST** carry a `## Security & Privacy` section with four `###` sub-headings, in this order:

```markdown
## Security & Privacy

### Data carried

What the request and the response actually move. Name the personal or sensitive
members explicitly, and say what a producer **MUST NOT** put in the free-form
ones (`ext`, notes, labels). This is where data minimisation is written down:
state the smallest payload that still answers the task, and why anything larger
is the producer's choice rather than the spec's requirement.

### Correlation

What an observer, an intermediary, or the recipient can join across documents —
subject identifiers, `threadId`, stable handles, request timing, response size.
Say which of those are unavoidable given the task and which a producer can vary.

### Retention

How long a recipient needs to keep what it receives, and what the document's
evidentiary value implies about deleting it. A signed document retained as
evidence and a request retained as a log line have different answers; say which
this is.

### Consent/purpose

The purpose the data is collected for, and the limit on reusing it for anything
else. **Descriptive only** — per [SPEC §7.3 item 13](SPEC.md#73-specification-requirements)
a specification **MUST NOT** declare that consent, human approval, or an
authentication step-up is required; that policy belongs to the consumer. Say
what the data is *for*, and let the consumer decide what gate that warrants.
```

Write prose under each; one substantive paragraph beats four one-liners. Where a heading genuinely has nothing to say for your task, say so and say why — "this task carries no subject identifier, so there is nothing to correlate on beyond transport metadata" is an answer; an empty heading is not.

**The build lints this.** `checkSecurityPrivacySections()` in `scripts/build-registry.mjs` checks for the section and the four sub-headings on every spec and prints a summary count. It is currently a **warning**, because every spec published before the lint landed fails it; those are enumerated in `scripts/lib/security-privacy-allowlist.json`, which may only shrink. A spec that is **not** on that list and fails the lint warns by name on every build, so new specs get the rule immediately. Two follow-on behaviours keep the count honest: an allowlisted spec that starts conforming is reported as a stale entry to delete, and an allowlist entry naming a spec that no longer exists is reported too.

To hold a harder line — on a branch, in a job, or permanently once the backlog is cleared — set:

```sh
TT_STRICT_SECURITY_PRIVACY=1 npm run build
```

which fails the build on every non-conforming spec, allowlist or not. When the allowlist reaches zero, delete it, make strict the default in `scripts/lib/security-privacy.mjs`, and drop the variable.

Rewriting an allowlisted spec's section is a welcome PR on its own: remove the entry in the same commit.

## Linking to `SPEC.md`

Write framework cross-references **root-relative**:

```markdown
[SPEC §4.5.1](/SPEC.md#451-the-ext-extension-member)
```

Not `../../../../SPEC.md#…`. The `../` count is a function of how deep your slug is — four from `auth/passkey/enroll/start/0.2`, three from `acl/grant/0.3` — which makes the link's correctness a property of where the file sits rather than of what it says. It then breaks when a spec moves, when a slug gains a segment, and above all when you copy a paragraph from a neighbouring spec at a different depth, which is how most specs get written. 135 such links across 65 files had drifted before the build started checking them, and they were broken on the live site, not merely wrong in the repo.

`/SPEC.md#anchor` is the same string from every depth. The website's renderer resolves it onto the rendered `/specification` page at the right heading — a better destination than the relative form ever reached, which was a raw markdown download — and `npm run build` validates it from the repository root, so a wrong anchor path still fails the build.

Links to **other files in your own spec folder or family** stay relative (`payload.schema.json`, `../../_shared/0.1/acl-entry.schema.json`): those genuinely are relative to your file, and the build checks them from the version directory.

The existing corpus was converted in one pass:

```sh
npm run codemod:spec-links -- --dry-run   # report
npm run codemod:spec-links                # rewrite
```

It only rewrites a `../` chain that actually resolves to this repository's `SPEC.md`, skips fenced code blocks, and reports anything it declined to touch.

> **One caveat.** GitHub's markdown renderer does not resolve a root-relative link against the repository root, so these links work on the registry site and in the build's link check but not when browsing `spec.md` on github.com. That trade was taken deliberately: the rendered site is where specs are read, and the depth-relative form was silently broken *there* for 135 links.

## Naming conventions (per SPEC §4.10)

The registry has a single canonical casing convention: member names and enumerated values in payload schemas use **lowerCamelCase**, so documents are consistent for both human readers and code generators:

- **Payload member names** — lowerCamelCase (`sessionId`, `wakeHandle`, `redactedFields`). Deviate only where you embed a member whose name is fixed by an external vocabulary (a field copied verbatim from a WebAuthn or JOSE structure), and confine the foreign naming to that sub-object.
- **Enumerated values you define** — statuses, kinds, decisions, event types: lowerCamelCase (`cacheAndKeys`, `stepUp`, `proxyLogin`).
- **Extended error `code` identifiers** — the local part after the slug is lowerCamelCase (`acl/change-role:lastAuthorityProtected`), matching the framework standard codes (`malformedRequest`, `proofInvalid`).
- **Externally-owned values** — carry **verbatim**, never re-cased: WebAuthn (`public-key`, `cross-platform`), JOSE (`EdDSA`, `ES256`), cookie `SameSite` (`Lax`, `Strict`), W3C Data Integrity (`DataIntegrityProof`, `assertionMethod`). The framework compares these by exact string equality.
- **Slugs and `ext` namespace keys** keep their own grammars (lowercase-hyphenated and reverse-DNS) — see [SPEC §6.1](SPEC.md#61-type-uri) and [§4.5.1](SPEC.md#451-the-ext-extension-member).

Casing is part of the wire contract: changing the casing of a member name or a value you define is a breaking change ([SPEC §5](SPEC.md#5-versioning)) — except while your spec is `draft`, where normalizing to the canonical convention is an in-place edit, never a new version folder ([SPEC §5.2](SPEC.md#52-compatibility-rules)).

## Wire conventions for common members

Four shapes recur across families, and the registry spells each one exactly one
way. Specs published before this was written down get new versions that
follow it; a new spec or a new version follows it from the start.

- **Instants are RFC 3339 strings.** `"type": "string", "format":
  "date-time"`, the same encoding the framework uses for `issuedAt`,
  `expiresAt` and `retryAfter` — never Unix seconds. An instant that records
  when something happens is named `<event>At` (`recordedAt`, `sessionEndsAt`,
  `decisionClosesAt`), not a bare `timestamp` or `at`. Range bounds and filters keep
  their prepositions (`since`, `until`, `validFrom`, `validUntil`), and a name
  an external vocabulary defines (`created`, `notBefore`) is carried verbatim.
  The lint reads a name as a bound when it is `since`, `until`, `from`, `to`
  or `asOf`, or ends in `Until`, `Since`, `From`, `After`, `Before` or `To`;
  an external name outside that shape goes in
  `scripts/lib/wire-conventions-allowlist.json` with the vocabulary it comes from.
  A duration is not an instant: it stays an integer and names its unit,
  spelled out (`latencyMs`, `ttlSeconds`, `retentionDays`) — never `…Secs`, and
  never a bare `ttl` or `timeout`.
- **Pagination is `cursor` + `limit` → `nextCursor`.** The request takes an
  optional opaque `cursor`, from a previous response's `nextCursor`, which a
  responder **MUST NOT** accept unless it issued it, and an optional `limit`,
  the most items to return. The response carries `nextCursor`, **absent on the
  last page** — never `null` and never accompanied by a `truncated` flag,
  since its presence already says more remain. No `pageSize`, `offset` or
  `total`. A change feed that always returns its position (`vault/sync`) keeps a
  `truncated` flag, because its position is not a cursor that disappears.
- **`since` is an inclusive time filter.** An RFC 3339 lower bound: "only items
  at or after this instant". A cursor is a `cursor`; a stream resume token is a
  `resumeToken`; an incremental-sync position is a `syncToken`, answered with
  `nextSyncToken`.
- **`created` is a timestamp.** Data Integrity proofs define it that way and
  this registry does not reuse the name for anything else. The response flag
  "this write created the record rather than replacing one" is `wasCreated`.

## Bounds and URL members

A consumer sizes its work from the schema, and an implementer reads which URLs
a member admits from it. So the latest version of every live spec declares:

- **An upper bound on every request-side collection.** Every array in the
  request payload (anything outside `$defs.Response`) declares `maxItems`,
  sized to what the task needs, not to what a transport can carry. An array
  whose length is fixed by `prefixItems` with `"items": false` is already
  bounded.
- **A bounded page.** `limit` and `cursor` are written this way:

  ```json
  "cursor": { "type": "string", "minLength": 1, "maxLength": 512 },
  "limit": { "type": "integer", "minimum": 1, "maximum": 100 }
  ```

  Choose the `maximum` for the collection, and say in prose what the
  responder does when `limit` is absent.
- **The schemes a URL member admits.** A string member named as a URL — its
  name ends in `url`, `uri`, `endpoint`, `href`, `link`, `callback` or
  `webhook`, singular or plural — states its schemes:

  ```json
  "publicUrl": { "type": "string", "format": "uri", "pattern": "^https://", "maxLength": 2048 }
  ```

  A `pattern` anchored on the scheme (`^https://`, `^(https|wss)://`,
  `^did:`) or an `enum`/`const` satisfies the lint; so does `"format": "uri"`
  with a description naming the allowed schemes, where a pattern cannot say
  it. A `typeUri` is a Type URI, an identifier rather than something fetched,
  and is exempt.

`scripts/lib/schema-bounds.mjs` checks all three, following `$ref`s into
shared schemas. The versions that did not declare them when the lint landed are
listed in `scripts/lib/schema-bounds-allowlist.json`, which only shrinks:
adding a bound to a published version narrows it, so the fix is the next
version, and a new spec or a new version declares the bounds from the start.

### DID and DID URL members: 8,192 and 16,384 characters

A member whose value is a DID — a signer, subject, principal, member, host or
other party — declares `"maxLength": 8192`. A member whose value may be a DID
URL — a Data Integrity `verificationMethod`, or a key id that can name a
verification method (`did:…#…`) — declares `"maxLength": 16384`:

```json
"identityDid": { "type": "string", "pattern": "^did:", "maxLength": 8192 }
"verificationMethod": { "type": "string", "pattern": "^did:", "maxLength": 16384 }
```

Why these numbers:

- **A post-quantum `did:peer:2` is the longest DID in use.** `did:peer:2`
  carries its whole DID document inline: each key a base58btc multikey
  (`.V`/`.E` and `z…`) and each service a base64url-encoded JSON
  abbreviation (`.S…`). A post-quantum client that keeps an Ed25519 key and
  an X25519 key beside ML-DSA and ML-KEM ones, and advertises its mediator, is
  long. At most (every key byte `0xff`):

  | Keys and services | Greatest `did:peer:2` length |
  |---|---|
  | Ed25519, X25519, ML-DSA-65, ML-KEM-1024, a DIDComm service (`didcomm/v2;env=pq-hybrid`) | about 5,100 characters |
  | the same with an X-Wing (MLKEM768-X25519, 1,216-byte) TSP key and a TSP service | about 6,870 characters |
  | the same with ML-DSA-87 in place of ML-DSA-65 | about 7,740 characters |

  Each key adds its multikey: 48 characters for Ed25519 or X25519, 2,670 for
  ML-DSA-65, 3,544 for ML-DSA-87, 2,145 for ML-KEM-1024 and 1,665 for X-Wing,
  plus two for its `.V` or `.E` prefix. A service adds its encoded
  abbreviation, about 100 to 200 characters for one with a URI and an
  `accept` list. The 4,096 that schemas used to declare refuses all three.
  8,192 admits the longest with about 450 characters to spare, room for a
  longer service endpoint or a routing key.
- **A `did:key` is shorter.** `did:key` carries one public key, so its
  length follows the key type. At most: 56 characters for `ed25519` and
  `x25519`, 57 for `p256`, 1,804 for `mldsa44`, 2,678 for `mldsa65` and 3,552
  for `mldsa87`, the longest key type `keys/_shared` defines (see
  [`keys/sign-document/0.6`](specs/keys/sign-document/0.6/spec.md)). 8,192
  admits every one.
- **A DID URL is a DID and a fragment.** A `did:peer:2` verification method is
  the DID and a short fragment (`#key-1`); a `did:key` one is
  `did:key:z…#z…`, the multibase key twice, about 7,100 characters for
  ML-DSA-87. 16,384 admits a DID of the full 8,192 characters with any
  fragment either form uses.
- **The bound stays finite.** A DID member still cannot be used to grow a
  document without limit, and a consumer can size what it holds for one. A
  DID that would not fit needs a new version, not an unbounded member.
  ML-DSA-87 is the largest FIPS 204 parameter set, ML-KEM-1024 the largest
  FIPS 203 one, and SLH-DSA public keys are 32 to 64 bytes.

The bounds were 4,096 and 8,192 until 2026-12, sized for an ML-DSA-87
`did:key` (#1541); they were raised when post-quantum `did:peer:2` clients
appeared, which no 4,096-character member admits. A version that still
declares 4,096 refuses those DIDs; the next version of its family raises it.

A member that can only ever hold a DID of a method with short identifiers
(`did:webvh`, `did:web`), or only a `did:key` (a session key, say), may keep a
smaller bound, but say why in its `description`; when in doubt, use the rule.
Raising a bound in place loosens what a published version accepts, so an
existing family adopts the rule in its next version (`extends` its
predecessor — a loosened bound is an extension), and a family whose DID is a
`_shared` definition (`git-ns/_shared` `Did`, say) raises it in a new
`_shared` version that the tasks using it re-pin. There is no cross-family DID
definition: the framework schema is generated from the canonical repository,
and each family keeps its shared shapes in its own `_shared/`.

## Read-one and read-many tasks

The registry's default for a family that enumerates a collection is the **split pair**: a `list` task (paged, filtered enumeration) *and* a sibling `show`/`get` task (single-record fetch by identifier). The rationale is the one [`policy/get/0.1`](specs/policy/get/0.1/spec.md) spells out — the two reads have different failure semantics. A `get` for an unknown id returns `notFound`, a definite determination the caller can act on; a `list` filtered down to one id returns an **empty page**, which is a *successful* response and indistinguishable from "exists but filtered out". Collapsing the pair into list-with-an-id-filter loses that distinction (and, with it, per-record error codes and per-record authorization decisions).

New families **MUST** either ship the split pair or state, in the `list` task's `spec.md`, why a filter suffices for their collection (for example: existence is never load-bearing for callers, or the collection has no stable per-record identifier). Deciding silently — a lone `list` with an `id` filter and no rationale — is what this rule exists to prevent.

## `payload.schema.json`

Must be a JSON Schema 2020-12 document. The build script enforces:

- `$schema` = `https://json-schema.org/draft/2020-12/schema`
- `$id` = `https://trusttasks.org/spec/<slug>/<version>` (the Type URI of your spec, with the slug's `/` separators preserved in the URL, and **without** a fragment)
- `additionalProperties` declared explicitly (recommended: `false`).
- **Every member has a `description`** (or a `$ref` to a definition that has one): what it means, its unit or format, and what its absence means. The spec page and the doc comment on every generated type come from it. This is a ratchet (`scripts/lib/member-descriptions.mjs`): a new slug may leave no member undescribed, and an existing slug's latest version may not leave more than `scripts/lib/member-descriptions-baseline.json` allows it. When you describe members an older slug lacked, run `node scripts/lib/member-descriptions.mjs --lower` and commit the lowered baseline.

The schema describes **only the `payload` member**, not the outer document. The outer structure (`id`, `type`, `issuer`, `recipient`, `issuedAt`, `expiresAt`, `proof`) is owned by the framework — see [SPEC.md §6.3](SPEC.md#63-schema-scope).

### Request and response in one schema file

Where the specification defines a success-response document, both shapes live in the same `payload.schema.json`. The top-level schema (or a sub-schema reachable via `$anchor: "request"`) describes the **request** payload; a sub-schema under `$defs.Response` with `$anchor: "response"` describes the **response** payload. Skeleton:

```jsonc
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://trusttasks.org/spec/acl/grant/0.3",
  "type": "object",
  "additionalProperties": false,
  "required": ["subject", "role", "after"],
  "properties": { /* request fields */ },
  "$defs": {
    "AclEntry": { /* shared shape */ },
    "Response": {
      "$anchor": "response",
      "type": "object",
      "additionalProperties": false,
      "required": ["entry"],
      "properties": { "entry": { "$ref": "#/$defs/AclEntry" } }
    }
  }
}
```

A consumer that receives a document with `type: ".../acl/grant/0.1#response"` resolves `#response` against the fetched schema, lands on `$defs.Response`, and validates the response `payload` against it. The build script verifies that any `$defs.Response` you publish declares `$anchor: "response"` and that no other `$defs` entry uses that anchor.

For a fire-and-forget task with no success response, omit `$defs.Response` entirely — the framework still gives you `trust-task-error` for failures.

### Shared definitions live in `_shared/`, not inline

A definition used by **more than one task in a family** — a record shape returned by both `list` and `show`, an entry granted by one task and revoked by another — **MUST** live in the family's `_shared/` schema as a *shared schema component* ([SPEC §6.6](SPEC.md#66-shared-schema-components)), not be duplicated inline in each payload schema. Reference it with a version-pinned cross-file `$ref` into the component's `$defs`, exactly as the framework `Ext` mechanism does:

```jsonc
"entry": { "$ref": "../../_shared/0.1/acl-entry.schema.json#/$defs/AclEntry" }
```

Inline copies drift: an edit to one task's copy silently forks the wire shape the family's other tasks still validate against, and the divergence is invisible until an implementer round-trips a record between the two. The `_shared/` component versions independently (pin a specific version — [SPEC §6.6](SPEC.md#66-shared-schema-components) forbids "latest" references), and the registry build indexes it and shows which tasks depend on it. A definition used by exactly one task stays a local `$def` in that task's schema.

**No governance defaults** ([SPEC §6.6](SPEC.md#66-shared-schema-components) rule 5). A shared component **MUST NOT** put a `default` on a threshold or quorum, a TTL or validity period, a role, an evaluation order, or any other value a community's policy chooses. Make the member required instead. JSON Schema's `default` is only an annotation, but code generators and form builders apply it, so `"default": 1` on `minApprovals` sends a quorum of one for every producer that left the member out. In your own payload schema the rule is a **SHOULD NOT**, and if you do supply such a default, state the value in prose as your specification's choice.

### Opting into the framework `ext` extension slot

If your spec needs to accommodate ecosystem-defined fields without forking — the typical example is a maintainer that wants to require a custom policy field on every inbound document — opt into the framework's `ext` slot ([SPEC §4.5.1](SPEC.md#451-the-ext-extension-member)) rather than minting your own extension shape. Reference the framework `Ext` `$def` from your payload schema (and from any nested object that should carry per-instance ecosystem data):

```jsonc
{
  "type": "object",
  "additionalProperties": false,
  "properties": {
    /* … your declared members … */
    "ext": {
      "$ref": "../../../_framework/0.1/framework.schema.json#/$defs/Ext",
      "description": "Ecosystem-defined extension members per SPEC §4.5.1."
    }
  }
}
```

The codegen resolves the cross-file `$ref` by splicing the shared `Ext` `$def` into your spec's generated schema and Rust types. The producer/consumer rules around namespacing ("reverse-DNS lowercase keys", "consumers MUST ignore unrecognized namespaces", "MAY require their own namespace") are framework-wide and apply uniformly — your spec inherits them by referencing `Ext`.

Spec authors **MUST NOT** define cross-spec semantics for any `ext.*` key; ecosystem semantics belong to the namespace controller. Spec authors **MAY** include a non-normative example showing the `ext` shape an ecosystem might use, but the example should be clearly marked as illustrative.

## Carrying another protocol (`carries`)

If your task is an operation of a protocol defined outside the framework (ToIP TRQP, IEEE 7012 MyTerms, and so on), it is a member of that protocol's *protocol family* ([SPEC.md §9.4](SPEC.md#94-carried-protocols)). Declare it:

```yaml
carries:
  protocol: TRQP
  version: "2.0"
  reference: https://trustoverip.github.io/tswg-trust-registry-protocol/
  operation: authorization
```

and meet the seven rules of §9.4:

- **One spec per operation.** One request and its answer, and no operations the protocol does not define. The build refuses a slug whose versions carry different operations, and two slugs carrying the same operation of the same protocol version.
- **A field mapping table** in the prose, from each of the protocol's fields to the member that carries it. Renaming to lowerCamelCase is fine; new meaning is not.
- **Every answer is the success response**, negative ones included. `trust-task-error` is only for "not performed".
- **Name the protocol version**, and move to a new spec version when the protocol changes the operation (`extends` when it only adds).
- **Map the parties** in `parties`, and say what supplies any identifier the protocol needs that the envelope does not carry.
- **No departures.** Anything the protocol does not define, such as an extra check or step, is a separate spec without `carries`, which a ceremony can compose with this one.
- **The protocol's conformance is the protocol's.**

`registry/authorization/0.2` and `registry/recognition/0.2` are the worked examples. `hcp/*` shows a family that carries several operations of one protocol: one slug per operation, under one namespace, with the protocol's shared object shapes in its `_shared/` folder. When HCP moves, or after changing an `hcp/*` schema, run `npm run check-hcp-drift -- --hcp <hcp-spec checkout>` ([what it compares](docs/DEVELOPMENT.md#what-the-ci-checks-actually-assert)); it compares members, types and enums, and, in its second mode, bounds, patterns, formats and closed objects, and CI runs it on every PR. A difference the family makes on purpose goes in `scripts/lib/hcp-drift-allowlist.json` (members) or `scripts/lib/hcp-drift-constraints-allowlist.json` (constraints) with its reason and the field-mapping row or editors' question behind it. Where the protocol's owner takes part, prefer that they publish the family under their own authority ([SPEC §6.5](SPEC.md#65-private-and-unpublished-trust-task-specifications)).

Give the operations of one kind in a family one front-matter profile, so that a reader can tell a deliberate difference from drift. `hcp/*` declares one for every Management Client read (List grants, the audit log, the disclosure summary, export, and the delegation, standing-rule and directive lists):

- `actsAsSubject: false`: a read produces no attributable effect in the person's name ([SPEC §7.3](SPEC.md#73-specification-requirements) item 14), even though it is a governance operation.
- A request `proof` **REQUIRED**, so that the provider can refuse an access token sent from a VID other than the client's. This holds beyond the Management Client reads, on every `hcp/*` request that carries `accessToken`, whether the response is `discloses: secret` (export, the audit log, the disclosure summary, the delegation list, and the context reads Query and Get) or `metadata` (grants, read own grant, standing rules, directives). It is a carriage rule, stricter than HCP's bearer model, and pending HCP confirmation like the family's other assumptions.
- `retention.class: transient`, unless HCP requires an audit event for the read, as it does for export (`durable`). Read own grant, the Context Client's counterpart of List grants, is `transient` too.

## Task-specific error codes (optional)

If your task defines extension codes per [SPEC.md §8.5](SPEC.md#85-extension-by-individual-trust-task-specifications), declare them in front matter. The namespace before the colon **MUST** equal the spec's slug — including any `/` separators:

```yaml
errorCodes:
  - code: acl/grant:role_not_recognized    # namespace is the full slug
    meaning: Plain-text description.
    retryable: false
    detailsSchema:                          # optional JSON Schema fragment for `details`
      type: object
      additionalProperties: false
      required: [offendingRole]
      properties:
        offendingRole: { type: string }
        knownRoles:
          type: array
          items: { type: string }
```

A `detailsSchema` **MAY** be a `$ref` into a shared schema component instead of an inline fragment, resolved from the spec's own directory exactly as a payload-schema `$ref` is:

```yaml
    detailsSchema:
      $ref: "../../_shared/0.2/consumer-context.schema.json#/$defs/StepUpChallenge"
```

Reach for this when the same `details` shape appears on more than one task's error — the step-up challenge returned by `vault/release`, `vault/proxy-login` and `vault/sign-trust-task` was restated verbatim in all three before this existed. The build **resolves and inlines** the reference into `registry.json` and `tasks.generated.js`, so machine consumers still receive the whole fragment (they have no base URI against which a relative `$ref` would mean anything), and it records the dependency in the shared schema's "used by" index. A ref that names a missing file or a missing fragment fails the build rather than dangling.

### Extension authority: spec authors vs. consumer maintainers

Two parties may need to mint codes under `<slug>:<local>`:

- **Spec authors** declare canonical codes in `errorCodes` front matter when publishing or revising the spec. These are the codes every conforming consumer can rely on.
- **Consumer maintainers** **MAY** mint additional codes for invariants the spec did not enumerate (for example, a maintainer-specific authorization guard). The slug **MUST** be the slug of the spec **being processed** — never that of a related spec. A consumer handling `acl/change-role` that needs to surface a "last authority protected" rejection emits `acl/change-role:lastAuthorityProtected`, **not** `acl/revoke:lastAuthorityProtected` even though the related rule is canonically declared on `acl/revoke`. A client dispatching on `payload.code` expects the slug to identify the request's own type; cross-slug codes break that contract.

Per [SPEC.md §8.5](SPEC.md#85-extension-by-individual-trust-task-specifications), a consumer that does not recognize an extended `code` treats the error as `taskFailed`, so maintainer-minted codes degrade gracefully for clients that only know the canonical set.

## Build and validate locally

```sh
npm install            # one-time
npm run build          # validate + regenerate website/assets/tasks.generated.js + sync specs/ → website/specs/
npm run validate       # validate only, no website writes
```

If validation fails, the script prints the offending file and a specific reason. Fix and re-run.

## Regenerate the bindings

Adding or changing anything under `specs/` (a new task, a schema edit, a new category a task uses) changes the generated client libraries. You **MUST** regenerate **all four** bindings **in the same PR** — otherwise the drift jobs fail it, and a spec merged without them would reach no library.

```sh
cargo run -p trust-tasks-codegen && cargo fmt --all   # 1. regenerate Rust bindings, commit the diff
npm run build-ts-bindings                             # 2. regenerate TS bindings, commit the diff
npm run build-go-bindings                             # 3. regenerate Go bindings, commit the diff
npm run build-dart-bindings                           # 4. regenerate Dart bindings, commit the diff
```

Then confirm they agree with the registry before you push — this is the check CI runs, and it fails the build:

```sh
npm run check-bindings
```

This guide used to list only the first two, which is how a spec reaches CI with `no generated Dart library declares typeUri …`: `build-go-bindings` has its own drift job (`.github/workflows/go.yml`) and `check-bindings` requires a Dart library for every spec.

**Do not bump either library's version, and do not write a `CHANGELOG.md` entry.** That changed when this repo moved to release-plz: versions and changelogs are assigned by a **Release PR**, and merging your PR no longer publishes anything. A version edited in a feature PR collides with every other open PR touching that package. See [RELEASING.md](RELEASING.md).

What you *do* owe the release is a **conventional-commit PR title**, since PRs squash-merge and that title becomes the published changelog entry and decides the size of the bump. Use `feat(<slug>):` when you add a spec family — `spec(<slug>):` is allowed but is scored as a patch.

Additive changes (new task, backwards-compatible schema edit) are a patch/minor bump; a breaking schema change needs a new spec **version** folder, not an in-place edit (see [Version rules](#version-rules-per-spec-5)).

### Adding a member does not break Rust consumers — by construction

Adding an optional member to an existing payload is additive **on the wire**,
and since `trust-tasks-rs` 0.14.0 it is additive for the generated Rust types
too: every generated struct and enum is `#[non_exhaustive]`, and consumers build
payloads with `X::builder()` or deserialize them, so a new member is one more
builder setter rather than a compile error. Inside `trust-tasks-rs` itself
(including its unit tests) struct literals still compile, so
`cargo build --workspace --all-targets` is the check that sees what a consumer
sees. The TypeScript, Go and Dart types take an added optional member without a
source change.

CI guards all four — `codegen.yml`'s `codegen-drift` job and the `bindings-drift` jobs in `ts.yml`, `go.yml` and `dart.yml` fail the PR if any set of generated files is stale. Publishing is automated but **not triggered by your merge**: `publish.yml` keeps a Release PR up to date with the bumps and changelog entries the merged commits imply, and merging that PR is the release. Never publish by hand. See [RELEASING.md](RELEASING.md).

## Submitting a PR

- Touch only your own spec folder (or namespace) where possible. A change confined to one namespace is easier to review, and if per-namespace owners are added to `.github/CODEOWNERS` later, a change spanning several will need each of their approvals.
- Sign-off your commits (`git commit -s`) — this repository requires the DCO trailer.
- Run `npm run build` once before submitting. CI runs it on every PR; failing the build blocks the merge.
- If the spec is consequential, check the [`## Authorization`](#the--authorization-section) section is present and names an authority rather than a validation step. No build check covers this one, so it is a review obligation on both the author and the reviewer.

## Declaring known implementations

The optional `knownImplementations` front matter field lists URLs (repositories, products, deployment docs) of implementations known to produce or consume the task:

```yaml
knownImplementations:
  - https://github.com/example-org/example-server
```

An entry may instead be an object, so a reader can tell which party an implementation plays. `url` is required; `role` names one of the specification's `parties` by its role name (or `both`), and `name` labels the link in place of the URL:

```yaml
knownImplementations:
  - https://github.com/example-org/example-server
  - url: https://example.com/verifier
    role: Verifier
    name: Example Verifier
```

Its purpose is to let registry readers tell **adoption from aspiration**: a `draft` with implementations behind it is a different proposition from a `draft` that exists only as a proposal, and the registry otherwise gives no way to tell them apart. The list is informative, not exhaustive — omitting it claims nothing either way — but keeping it current is cheap evidence toward the `draft` → `candidate` transition below.

The field is rendered as the **Implementations** row of the spec page's Metadata grid (and carried in `registry.json`), with an object entry's `role` shown beside its link, and `Not declared` when the list is absent.

## Promoting maturity

Status transitions follow [SPEC.md §5.3](SPEC.md#53-maturity-levels):

- `draft` → `candidate`: change `status: candidate` in front matter once two independent, interoperable implementations exist.
- `candidate` → `standard`: change `status: standard` once your candidate has gone 90 days without a breaking change.

**Only the latest live version of a slug is promoted.** A version is superseded by a later live version at an equal or higher maturity, so promoting an older version above a newer `draft` would make it current again: all four libraries would drop its deprecation, and its withdrawal date would move. CI refuses such a promotion (`npm run check-spec-lifecycle`). A newer `draft` published *after* a promotion is fine — it never supersedes the promoted version, so nothing deprecated becomes current.

Maturity bumps are PRs like any other. The build script enforces the values; the editors' team verifies the transition criteria.

## Retiring a spec

`retired` can move only to `withdrawn` (below) — once a spec is retired it never returns to an earlier status. Retirement signals "no longer recommended for new use" while keeping the spec's prose and schema available so already-issued documents remain verifiable.

Three cases trigger retirement in practice:

1. **Abandoning a `draft`** — the proposed task didn't pan out; leave a tombstone rather than deleting the folder. Change `status: retired` in place.
2. **Deprecating a `candidate`** — the schema froze but the working group chose not to standardize. Same change.
3. **Sunsetting a `standard` after a successor lands** — the most common case. The successor is typically a new `MAJOR.MINOR` of the same slug (e.g. `acl/grant/0.1` → `acl/grant/1.0`), but it can be a different slug entirely.

When you retire a spec, **strongly recommend** declaring `supersededBy` in the front matter:

```yaml
status: retired
supersededBy: acl/grant/1.0      # or just `acl/grant` for "latest non-retired version"
```

The bare-URL redirect (`https://trusttasks.org/spec/<slug>`) skips retired versions automatically. Consumer tooling reads `supersededBy` to direct implementers at the recommended replacement.

A retired spec **MUST NOT** transition back to `draft`, `candidate`, or `standard`. If you need to revive functionality, publish a fresh `MAJOR.MINOR` of the slug and let it progress through the lifecycle from `draft`.

## Superseded, deprecated and withdrawn versions

A version is **superseded** as soon as a later version of its slug exists that is neither retired nor withdrawn and is at least as mature (a `draft` is superseded by any later version; a `standard` only by a later `standard`). You do not mark it — publishing the successor is what supersedes it. From then on:

- **The libraries mark it deprecated.** The Rust, TypeScript, Go and Dart generators each give a superseded or retired version a deprecation note — `superseded by acl/grant/0.3`, `retired; use acl/grant/0.3`, or `retired` — as a constant (`DEPRECATION`, `Deprecation`, `deprecation`) and as `#[deprecated]` / `@deprecated` / `// Deprecated:` / `@Deprecated` on its root types. That is a compiler warning for a consumer, not a break, and `npm run check-bindings` holds the four notes equal.
- **After 90 days it is withdrawn, in a quarterly batch.** On the first day of each quarter `.github/workflows/withdraw.yml` runs `npm run withdraw-due` — every version superseded or retired for at least 90 days becomes `status: withdrawn`, with a `supersededBy` naming its successor — regenerates the libraries without them, and opens one pull request. Its schema and prose stay published, so already-issued documents remain verifiable, but it is no longer generated into any library. Removing a module breaks the libraries' users, so this is the one scheduled breaking release a quarter rather than a trickle of them; preview the next batch with `npm run withdraw-due -- --dry --as-of 2027-01-01`.

`withdrawn` is terminal. Never set it by hand outside the batch, and never on a version something still pins on the wire — the stale-references check (above) makes sure nothing current does.
