# Go: `trust-tasks-go` and its nested modules

Notes specific to the Go module. The repository-wide guide is
[`docs/DEVELOPMENT.md`](../DEVELOPMENT.md).

## The Go module — four things that bite

`trust-tasks-go` follows Rust's shape, not TypeScript's: one package per
specification version, cross-file `$ref`s inlined per package, **no component
hoisting**. Go is nominally typed, so hoisting `Ext` into one shared package
would merge type identities the way it would in Rust (#283 declined it there for
the same reason). TypeScript hoists because structural typing makes it free.

1. **A directory starting with `_` is invisible to the go command.** `_shared`
   and `_framework` are therefore emitted as `shared` and `framework`. A package
   under an underscored directory would be generated, committed, and silently
   excluded from `go build ./...` — green board, unreachable code.

2. **One Go package is one *directory*, not one file.** TypeScript gives
   `auth/_shared/0.1/session.ts` and `tokens.ts` separate namespaces, and both
   declare `Ext`. Side by side in Go that is a redeclaration error, so every
   schema gets its own directory: `specs/auth/shared/tokens/v0_1`.

3. **Optional members are pointers, *including slices and maps*** (or a
   `trusttasks.Nullable` when the schema admits `null`, below). `omitempty` on
   a plain slice drops an empty one from the wire, collapsing "present and empty"
   into "absent" — which `acl`'s `allowedKeys` documents at length as a
   privilege-escalation defect ("PRESENT-BUT-EMPTY means authorized on NO keys —
   the opposite of absent"). `*[]string` is ugly and it is the only spelling that
   can say it. `trust-tasks-go/specs/smoke` pins this, on `vta/contexts/update/1.0`'s
   `signableKeys` ("absent: every key; present-but-empty: no keys").

   A *required* member whose schema admits `null` is a pointer too, and
   **`omitempty` goes on optional members only**. A required nullable member
   (`vta/contexts/update-did` 1.2's `did`, where `null` means "no DID of its
   own") is `*string` with a plain `json:"did"` tag, so a nil writes
   `"did": null`; with `omitempty` it dropped the key and the document failed
   its own schema's `required`. `specs/smoke/required_nullable_test.go` pins
   the prebuilt package, `TestRequiredNullableMembersKeepTheirKey` in
   `cmd/trust-tasks-gen` the per-module generator.

   On the way in, encoding/json reads a **missing** key and an explicit
   `null` alike as nil, and only the `null` is valid. Decoded that way, a
   payload with no `did` became a request to clear the DID, and re-encoded
   as a valid one (#1377). So a struct with a required member that admits
   `null`, through its `type` or a null-only `oneOf` / `anyOf` branch
   (`acl/show`'s `entry`), has a generated `UnmarshalJSON` that refuses a
   payload leaving one out ("missing required member \"did\""), then decodes
   as before. The field types do not change.
   `TestRequiredNullableMemberMissingIsRefused` (smoke) and
   `TestMissingRequiredNullableMemberIsRefused` (`cmd/trust-tasks-gen`) pin
   the two generators. So a nil on a required
   nullable member is a deliberate `null`, not a default: `update-did`'s
   `DID` left unset sends `"did": null`, which clears the context's DID (it
   used to drop the key, and the document was rejected). Set such a field
   explicitly.

   An *optional* nullable member has three states, and a pointer has two, so
   it is a **`trusttasks.Nullable[T]`** tagged `omitzero`. `acl/update` 0.3 reads
   an absent `label` as "leave it unchanged", `"label": null` as "clear it" and
   a string as the new label:

   ```go
   aclupdatev0_3.Payload{Subject: s}                                   // leave it
   aclupdatev0_3.Payload{Subject: s, Label: trusttasks.Null[string]()} // clear it
   aclupdatev0_3.Payload{Subject: s, Label: trusttasks.Value("ops")}   // set it

   if label, ok := p.Label.Get(); ok { ... } else if p.Label.IsNull() { ... }
   ```

   `IsSet` is true for null and a value. The zero value is absent, an absent
   one refuses to marshal (it has nothing it may write, and `null` would mean
   "clear"), and `UnmarshalJSON` reads `null` as null and refuses what `T`
   refuses. It is a struct with unexported fields, so it compares with `==`
   whenever `T` does (`p.Label == trusttasks.Null[string]()`). `omitzero`
   (Go 1.24, the modules' floor) asks its `IsZero` and leaves an absent one
   out; `omitempty` never omits a struct, so a hand-written field tagged only
   `omitempty` reaches `MarshalJSON` and fails. With a plain slice or map `T`,
   only `Null()` writes `null`: `Value(nil)` writes `[]` or `{}`, so on `acl`'s
   `allowedKeys` (absent or `null`: every key; `[]`: none) a filtered-to-nothing
   nil slice grants no key rather than every key. A `T` that encodes itself
   (`json.RawMessage`, `[]byte`, a type with `MarshalJSON` or `MarshalText`)
   writes a nil value as `T` does. `CheckMemberNames` enters a `Nullable`, so a
   case-variant member inside one is refused as it is behind a pointer. Use it
   only as a struct field tagged `omitzero`: behind a pointer, nested, or as a
   map value it loses a state or fails the encode. Non-nullable optional
   members are still pointers, and the generated types still do not refuse a
   `null` the schema forbids (it reads as nil): that is the caller's
   validator's job, over `PayloadSchemaJSON`. A member the generator renders as `json.RawMessage` (a
   `oneOf` with `null`, for example) is not affected: an explicit `null`
   survives in it. `specs/smoke/optional_nullable_test.go` round-trips
   `acl/update` 0.3 and `vtc/registry/records/list` 0.2,
   `specs/smoke/nullable_members_test.go` round-trips `acl/grant` 0.1's
   `allowedKeys` (absent, `null`, `[]`) and refuses a case-variant member in
   `vtc/join-requests/list` 0.2's `decision`, and
   `TestOptionalNullableMembersAreNullable` in `cmd/trust-tasks-gen` pins the
   per-module generator.

   **The specs module needs a core with `Nullable` (v0.14.0 or later).**
   `specs/go.mod` requires the published core, so the generated tree that uses
   it builds only after a core release carrying the type, and a move of that
   requirement. Before that release, build it against this checkout's core with
   a `go.work` kept outside the repository (`GOWORK=<file>`, `use`-ing
   `trust-tasks-go` and `trust-tasks-go/specs`); never commit a `replace`.

4. **Go from v2 onward needs the major in the module path.** `trust-tasks-go/v2`
   in `go.mod`, in every import, and in `MODULE_PATH` in the generator.
   `scripts/release-bump-go.sh` refuses to propose such a bump and tells you what to
   do instead — it is a human migration, not a version number.

And the one that has no undo: **a Go release cannot be retracted.**
`proxy.golang.org` caches a tag permanently and by design. `verify-go` builds,
vets and tests *before* `publish-go` tags for that reason. crates.io and npm both have a
retraction window; Go does not.

### The generated packages are their own module (`trust-tasks-go/specs`)

`trust-tasks-go/specs/go.mod` makes the prebuilt packages a **separate module**,
`github.com/trustoverip/dtgwg-trust-tasks-tf/trust-tasks-go/specs` (#1112), so
the core module is the runtime and the generator and no longer ships ~34 MB of
generated code. Import paths do not change. The runtime has not imported the
tree since #1307 (the extends index is generated into
`trusttasks/extends_index.go`).

- **It requires the published core, v0.13.0 or later** — the first without
  `specs/`. Against an older core every package is found in two modules and the
  go command refuses the import as ambiguous. No `replace`: like every released
  module it builds against what an importer gets, so a generator change that
  needs a new runtime API waits for that core's release and a move of
  `specs/go.mod`.
- **Released on its own `trust-tasks-go/specs/vX.Y.Z` tag**, like `proof`: a
  `version.go` (`package specs`, beside the generated `extends.go`), a
  `publish-go`/`verify-go` matrix leg, a `GO_MODULES` entry and a
  `release-bump-go.sh` arm watching `trust-tasks-go/specs`, `specs/` and
  `scripts/build-go-bindings.mjs` (scopes `go-specs`, `go-bindings`). The
  core's watch excludes the module but still watches `specs/` and the
  generator, which write its extends index, so a spec change can release both.
- **`build-go-bindings` keeps the module's source files** —
  `OUT_DIR_SOURCE_FILES`: `go.mod`, `go.sum`, `version.go`, `CHANGELOG.md` and
  `smoke/` — and wipes everything else under `specs/`. It refuses to generate a
  package onto one of them.
- **The smoke test is `specs/smoke/smoke_test.go` and runs twice.** The `specs`
  job in `go.yml` runs it in the module, against the core it requires. The
  core's `smoke/smoke_test.go` copies it, with the packages it imports, into a
  throwaway copy of the module whose `go.mod` replaces the core with the
  checkout, so a runtime change is driven through real generated code before it
  is released. That driver skips when `specs/` is not beside the core (a
  module-cache copy).
- **Importers of prebuilt packages** `go get …/trust-tasks-go/specs` beside the
  core. A package `cmd/trust-tasks-gen` generated needs only the core.

### `ConsumeReceived` — the inbound body every message binding shares

A binding that opens an envelope and authenticates its sender ends up holding
the document's bytes and who sent them; from there the work is the same for
every envelope. `trusttasks.ConsumeReceived(ctx, received, transport, spec,
decode, handler, opts)` is that work, once (#1110): it answers a body that does
not parse with `malformedRequest` addressed from the routing members that did,
runs the binding's own check (`ReceiveOptions.BindingCheck` — DIDComm's §3.1
thread cross-check), refuses members differing only by case, reads a later
version forward with `ReadForSpecWith`, decodes, and runs `ConsumeInbound` with
the bytes as `Received` (payload schema, proof, item-11 digest and
`maxDocumentBytes` over what arrived). Every refusal precedes the replay record. It refuses a transport that
authenticated no sender (`ErrNoAuthenticatedSender`), because those answers are
only safe when they go to the authenticated party. `trusttasks.NewURNUUID()`
mints document ids and panics when `crypto/rand` fails. A binding needing a
check of its own adds it through `BindingCheck` rather than copying the body.
The `tsp` and `didcomm` consumers are built on it (core v0.12.0), and `tsp`,
`didcomm` and `capabilityclient` mint ids with `NewURNUUID` — `tsp.NewURNUUID`
and `didcomm.NewMessageID` remain, as forwarders to it.

### `ConsumeInbound` validates the payload as received

With `PayloadValidate`, `ConsumeInbound[P]` checks the payload in
`ConsumeOptions.Received` when it is set and `Doc` is a reading of it, not
`json.Marshal(doc.Payload)`. A generated optional member is `*T` with
`omitempty`, so a `null` the schema forbids (acl/update 0.3 `"purposes": null`)
decodes as absent and the re-encoding omits it: only the received payload still
shows it. A document of `Spec`'s own version is checked as received; a later
version read forward along `extends` is checked as `ReadForSpecWith` reads it,
pruned to the members `Spec`'s schema knows, since its added members are ones
that schema refuses. Without `Received` the re-encoding is all there is, so set
it whenever the bytes are at hand (`ConsumeReceived` does). Shared vectors:
`fixtures/consume/received-payload.json` (`trusttasks/received_payload_vectors_test.go`).

**Behavioural change.** A document that passed only because its re-encoding
dropped a member the schema refuses is now refused `malformedRequest` when
`Received` is set. Until a core release carrying this, a consumer that must
refuse it validates the payload in the received bytes itself before decoding.

### The `trust-tasks-go/tsp` nested module

The TSP transport binding (`tsp/0.3`) is a **separate Go module** under `trust-tasks-go/tsp`,
not a package of the core. The core module has zero dependencies (its selling
point, and what the website claims), and this one pulls in `affinidi-tsp-go` and
its crypto. Keeping them apart is the whole point.

- **The core CI jobs do not touch it.** `go build/vet/test ./...` in
  `trust-tasks-go` excludes a nested module, so none of them pulls the TSP
  dependency. A dedicated `tsp` job in `go.yml` builds and tests it on its own
  floor (`go 1.27`, inherited from `affinidi-tsp-go`). `gofmt -l .` in the core
  job does recurse into the subdir, so keep the tsp files gofmt-clean.
- **It speaks TSP 1.0 only.** It requires the tagged `affinidi-tsp-go` v0.2.0
  (`YTSP-BAA`), as the Rust and TypeScript TSP bindings speak 1.0. A peer on a TSP
  draft (MAJOR other than 1) is refused `FailUnsupportedTSPVersion` from the
  version marker, before `Open`; an unknown 1.x MINOR is not a version refusal
  (TSP 1.0 §3.1). TSP has no version negotiation, so moving `affinidi-tsp-go` across
  a TSP version is a wire break for every peer: do it deliberately, and
  regenerate the fixtures in `interop_test.go` (each records how it was
  produced) when the TSP version moves, not when the library does.
- **It is not released yet.** Its dependency is tagged now, so nothing upstream
  blocks a release, but there is no `trust-tasks-go/tsp/v*` release wiring in
  `publish.yml` yet. `go get` of the module resolves a pseudo-version of this
  repository. Wiring it is a follow-up: a `publish-go`-style leg and a
  `GO_MODULES` entry, a `version.go`, and its scope in the bump script and
  commit-lint's package list, like `didcomm`.
- **The Go TSP library signs Ed25519 only** and does no DID resolution — the
  caller supplies the sender `*tsp.Identity` (read `AdvertisedSender`, look it up
  in your own store), or sets `Consumer.Resolver` (an `affinidi-tsp-go`
  `VidResolver`) and passes nil. `Consumer.AllowedSenders` is checked against
  the advertised sender before either is used (`FailSenderNotAllowed`).
- **It requires core v0.15.3**, the release carrying `RecognizedExtensions`
  (wired as `Consumer.RecognizedExtensions`) and `DeliveryFrom` (the withheld
  response). Like every sibling it builds against the published core, no
  `replace`: a feature it needs from an unreleased core waits for that release.
- **The envelope is read by exact member name.** `encoding/json` matches
  `type` / `document` case-insensitively and lets a duplicate win last, so
  `ParseEnvelope` walks the object's members itself and refuses a duplicated
  or case-variant binding member `FailInvalidBody`, as every other runtime
  reads `fixtures/tsp/envelopes.json`. `Envelope`, `PackEnvelope*` and the
  `deliveryId` (`Unpacked.DeliveryID`, `Received.DeliveryID`,
  `DeliveryReceipt`; runes, not bytes) mirror the Rust crate; nested and routed
  packing wrap the Direct message in an `XHOP` payload. The tests read
  `fixtures/tsp/messages.json` and `envelopes.json`, not inline hex.

### The `trust-tasks-go/proof` nested module

The Data Integrity proof backend is a **separate Go module** under
`trust-tasks-go/proof`, like `tsp`, so the core stays dependency-free. Unlike
`tsp` it pulls in **no third-party code**: it rolls `eddsa-jcs-2022` (Ed25519)
and `ecdsa-jcs-2019` (P-256/P-384) on the standard library — `crypto/ed25519`,
`crypto/ecdsa`, the SHA-2 family — with a JCS canonicaliser and a base58btc codec
written in the module. Its only requirement is the core module whose
`trusttasks.ProofVerifier` interface it satisfies (required at the published
`v0.1.2`, no `replace`, exactly as `tsp` requires the core).

- **Do NOT use the core's `CanonicalJSON` here.** It documents itself as only
  *equality-equivalent* to RFC 8785 (byte-wise member ordering, `encoding/json`
  number formatting) and explicitly warns it must not be used for the
  eddsa-jcs-2022 proof input. `proof/jcs.go` is a real JCS — UTF-16 code-unit
  member ordering and the ECMAScript Number-to-String number form — because for
  a proof the *bytes* are the interoperable artifact, not just the equality they
  induce.
- **A test reproduces the shared `eddsa-jcs-2022` fixture's `proofValue` byte for
  byte** (Ed25519 is deterministic; the fixture is signed with seed `[7; 32]`),
  so a document signed by any of the Rust/TS/Dart/Go backends verifies with the
  others. The fixture is a copy of `trust-tasks-ts-proof`'s in `proof/testdata/`.
  Keep that test when touching either the canonicaliser or the signer. `created`
  is written the way chrono does (UTC, `Z`, no `.000`).
- **The verifier binds the proof to the in-band `issuer`** and returns a typed
  `*proof.Error` whose `Kind` is for logs only — every failure reaches the wire
  as `proofInvalid` (§10.4). `did:key` only, no network.
- **The core CI jobs do not reach it** (`./...` in `trust-tasks-go` excludes a
  nested module); a dedicated `proof` job in `go.yml` builds/vets/tests it on its
  `go 1.24` floor. `gofmt -l .` in the core job **does** recurse into the subdir,
  so keep these files gofmt-clean.
- **Released on its own `trust-tasks-go/proof/vX.Y.Z` tag**, independently of the
  core. It carries a `version.go` with a `const Version` (the manifest surrogate,
  as the core's does), a matrix leg in `publish-go`, and a `GO_MODULES` entry in
  `scripts/release-pr.sh` (`release-bump-go.sh trust-tasks-go/proof`). The core's release WATCH **excludes**
  the nested modules, so a change under `trust-tasks-go/proof` releases proof, not
  the core. Like every Go tag it is irreversible, so `verify-go` builds/vets/tests
  the module before `publish-go` tags it.

### The `trust-tasks-go/didcomm` nested module

The DIDComm v2.1 transport binding (`bindings/didcomm/0.2`) is a **separate Go
module** under `trust-tasks-go/didcomm`, like `tsp` and `proof`. Like `proof`,
and unlike `tsp`, it pulls in **no third-party code**: it rolls DIDComm v2.1
authcrypt on the standard library.

- **`aries-framework-go` was evaluated and rejected.** Its DIDComm packer is a
  low-level JWE primitive (`Pack(contentType, payload, senderID, recipientsPubKeys)`
  on raw key bytes, needing a full KMS/Crypto/Storage/VDR provider) that does not
  build or parse the v2 message envelope or surface a verified `sender_kid`→DID,
  and the framework is archived (last release 2023). Rolling our own — the same
  call the maintainers made for `proof` and TSP — keeps the four bindings structurally
  aligned and PQC-extensible.
- **The one authcrypt profile it implements** is the DIDComm v2 default:
  ECDH-1PU key agreement + `A256KW` key wrapping + `A256CBC-HS512`, over X25519.
  `crypto/ecdh` does the key agreement; `kdf.go` (Concat KDF), `keywrap.go`
  (RFC 3394, **pinned to the RFC's own test vector**) and the RFC 7518
  content-encryption in `jwe.go` are hand-rolled. anoncrypt and any other
  alg/enc are rejected on unpack — no authenticated sender (binding §2/§4).
- **Anoncrypt exists on the send side only, for mediator `forward` layers.**
  `anoncrypt.go` seals `ECDH-ES+A256KW` (no `skid`, no `apu`, plain Concat KDF
  over the ephemeral–static secret — no tag-in-KDF) and `forward.go` wraps the
  authcrypt envelope in Routing Protocol 2.0 `forward` messages for a `Route`
  (`PackTrustTaskWith` / `PackReplyWith` with `PackOptions.Route`,
  `WrapForward`). Nothing in the module opens anoncrypt; the test-only opener in
  `forward_test.go` is the mediator's side. `trust-tasks-didcomm/tests/
  interop.rs` (`affinidi_peels_a_go_produced_forward`) opens a Go-wrapped
  two-mediator route with affinidi, as the Affinidi mediator does.
- **It matches the DIDComm ecosystem's ECDH-1PU exactly, which is subtle.** DIDComm
  authcrypt is *tag-in-KDF*: encrypt the content **first**, then derive the KEK
  with the content-encryption tag fed to the Concat KDF as a length-prefixed
  `SuppPrivInfo` (draft-madden §2.3), and `apv = base64url(SHA-256(sorted recipient
  kids joined by "."))`, `apu = base64url(skid)`. `aries-askar`, `didcomm-python`,
  `didcomm-rust` and `affinidi` all do this; a plain Concat KDF with `apv = rawKid`
  (what this binding did through `v0.1.0`) is spec-shaped but does **not**
  interoperate. Do not "simplify" the KEK derivation back — it is load-bearing.
  The rework to fix it was the `v0.1.0` → `v0.2.0` breaking change.
- **`skid` is authenticated by the ECDH-1PU static secret, not trusted on its
  face.** The recipient resolves the sender's key *from* `skid` and derives the
  KEK with it; a forged `skid` yields a KEK that fails the key unwrap. So there
  is no separate skid-mismatch check like the Rust binding's (that existed only
  because the affinidi API separated the lookup key from `skid`).
- **Key-based like `tsp`** — the consumer holds the recipient's X25519 private
  key and takes a `ResolveSender(did) → *PeerKey` callback; no DID resolution.
  The §3.1 thread cross-check lives in the consumer (it needs both the envelope
  header and the parsed document), and a disagreement is `malformedRequest`
  routed to the sender, never `identityMismatch`.
- **Core CI does not reach it**; a `didcomm` job in `go.yml` builds/vets/tests on
  the `go 1.24` floor. Keep the files gofmt-clean (the core job's `gofmt -l .`
  recurses in). **Released on its own `trust-tasks-go/didcomm/vX.Y.Z` tag** the
  same way `proof` is — a `version.go`, a `publish-go` matrix leg, and a
  `GO_MODULES` entry in `release-pr.sh` — independent of the core. **Cross-library interop is now
  asserted both directions**: `interop_test.go` here unpacks a JWE packed by
  `affinidi-messaging-didcomm` (affinidi → Go), and `trust-tasks-didcomm/tests/
  interop.rs` unpacks a Go-packed JWE with affinidi (Go → affinidi). The fixtures
  and their regeneration harnesses are in `testdata/` (see its README); the
  Go-packed one now lives in the shared `fixtures/didcomm/messages.json`, whose
  every entry — the `trust-tasks-didcomm`-packed one carrying `delivery_id`,
  `thid` and `pthid` included — `parity_test.go` opens.
- **`delivery_id` (binding §2.1)** rides in `PackOptions.DeliveryID` on send and
  on `Unpacked` / `Received` on receive, held raw in the plaintext struct so a
  non-string header is dropped rather than failing the decode; it never reaches
  `ConsumeReceived`. A fragment-less `skid` is `FailUnqualifiedSenderKid`, and
  `Consumer.AllowedSenders` refuses before `ResolveSender` runs. The decrypted
  DIDComm message is held to the case rule outside its `body`
  (`plaintextFoldedDuplicate`, then `trusttasks.CheckMemberNames`); the body is
  left to the core, which answers it `malformedRequest`.
- **Core floor: v0.15.3** (withheld response, `ConsumeChecks.RecognizedExtensions`).

### The `trust-tasks-go/capabilityclient` nested module

The capability wire client is a **separate Go module** under
`trust-tasks-go/capabilityclient`, like `tsp`/`proof`/`didcomm`, but it is
**pure wire logic** — no crypto, no transport — the Go port of the Rust
`trust-tasks-capability-client` crate. Document builders for the
`governance/capability/*` and `git-trust/*` families, envelope parsing, and reply
classification. No third-party dependency (only the core, for `Document` and
`SlugFromTypeURI`).

- **It reuses the core's `SlugFromTypeURI`** for a Type URI's slug (the core
  strips the `#request`/`#response` fragment and validates the namespace); the
  response-variant check is a `#response` suffix test.
- **Idempotent success is keyed on the SPEC §8.5 extended error code**
  (`git-trust/grant:already_granted` etc., both snake_case and lowerCamelCase),
  never the non-normative free-text `message` — the free-text path is opt-in via
  `ReplyPolicy`, matching the Rust and TypeScript ports.
- **`NewAttempt` clears `proof` and re-stamps `id`/`issuedAt`** — a SPEC §8.4 new
  attempt, distinct from a bit-for-bit retry the consumer's item-11 record
  absorbs. Sign built documents with `trust-tasks-go/proof`.
- **Core CI does not reach it**; a `capabilityclient` job in `go.yml` builds/vets/
  tests it on the `go 1.24` floor. Keep the files gofmt-clean. **Released on
  its own `trust-tasks-go/capabilityclient/vX.Y.Z` tag** the same way `proof`
  is — a `version.go`, a `publish-go` matrix leg, a `GO_MODULES` entry in
  `release-pr.sh` and a `release-bump-go.sh` case — and the core's release
  watch excludes it, so a change here releases this module, not the core.
