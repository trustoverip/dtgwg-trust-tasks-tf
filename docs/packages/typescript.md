# TypeScript: `@openvtc/trust-tasks` and its sibling packages

Notes specific to the npm packages. The repository-wide guide is
[`docs/DEVELOPMENT.md`](../DEVELOPMENT.md).

## The hand-written TypeScript packages

`@openvtc/trust-tasks-proof` (dir `trust-tasks-ts-proof`) is the first sibling
package to the core `@openvtc/trust-tasks`. Notes:

- **Proof crypto is rolled on `@noble`**, not digitalbazaar — its
  jsonld-signatures/jsonld stack fits our bare JCS documents poorly and is
  heavy, and the ecosystem (vti-tsp-js, vti-didcomm-js, pnm-core) is @noble-based
  and browser-first. The verifier is byte-compatible with the Rust and Dart proof
  libraries (a test reproduces the Rust `proofValue`), and @noble is the place
  ML-DSA (PQC) lands later. eddsa-jcs-2022 + ecdsa-jcs-2019; did:key only.
- **Tests compile to `.test-build/` and import from `../src`** (the core's
  convention), run with `node --test`. The npm package ships `dist/` only.
- **The core is a peer dependency, imported as `@openvtc/trust-tasks/runtime`.**
  A regular dependency installs a second core — every prebuilt module in it —
  beside the application's, and the package root loads all of them. Until this
  changed every sibling declared `^0.19.0`, which npm reads as `<0.20.0`, while
  the core reached 0.27. When the core crosses a `0.x` minor, raise the
  siblings' `peerDependencies` (and `devDependencies`) floor in the PR right
  **after** that release publishes — not before: the siblings install the core
  from npm, so a floor naming an unpublished core breaks `npm ci` in every
  sibling job. `check-sibling-core-ranges` therefore only warns on the Release
  PR (it holds the siblings to the newest core on npm while the checkout's is
  unpublished), and fails every PR once the new core is on npm until the floors
  move. Releasing that PR releases the siblings.
- **Release wiring is per package.** Each npm package has a `publish-npm`
  matrix leg and a `TS_PACKAGES` entry in `scripts/release-pr.sh`; its first
  npm publish is manual (RELEASING.md).

`@openvtc/trust-tasks-tsp` (dir `trust-tasks-ts-tsp`) is the TSP binding (`tsp/0.3`) on
`@openvtc/vti-tsp-js`, which is **key-based and does no DID resolution** — the
consumer takes the recipient's raw Ed25519/X25519 private keys and a
`resolveSender(vid)` callback for the sender's public keys (the Go-style model).
Its sealed `{type, document}` envelope matches the Rust/Dart/Go bindings; refusals
are `ErrorResponse` returns, not throws (the TS core's convention).
It speaks **TSP 1.0** (`YTSP-BAA`, HPKE-Base), as the Rust crate's `affinidi-tsp`
does, and refuses a message from a peer on a TSP draft (Rev 2 or Rev 3) as
`unsupportedTspVersion`; TSP has no version negotiation. Moving
`@openvtc/vti-tsp-js` across a TSP version is a wire break for every peer and an
API break for this package (its re-exported `PackKeys`/`UnpackKeys` change), so
it goes in a `!` PR scoped `ts-tsp`. Its interop and envelope tests read the shared
`fixtures/tsp/messages.json` and `fixtures/tsp/envelopes.json` (`test/fixtures.ts`
loads them); add a message there when the TSP version moves, not when a crate does.
The envelope parse refuses a duplicated `type` / `document` / `deliveryId` by
scanning the top-level members itself, since `JSON.parse` keeps the last one.

`@openvtc/trust-tasks-didcomm` (dir `trust-tasks-ts-didcomm`) is the DIDComm v2.1
binding (`didcomm/0.2`) on `@openvtc/vti-didcomm-js` (authcrypt ECDH-1PU +
A256KW + A256CBC-HS512 over X25519 or P-256, byte-compatible with
`affinidi-messaging-didcomm`). It follows the TSP package's model: key-based,
with a `resolveSender(did, skid)` callback for the sender's key-agreement key
and no DID resolution of its own (use the library's resolver inside that
callback if you want one); envelope refusals throw `DidcommEnvelopeError`, and
everything after authcrypt authenticated the sender — a body that is not a
document, a §3.1 thread disagreement, a size bound — is an `ErrorResponse`
addressed to that sender. It opens **authcrypt only**: anoncrypt, plaintext and
a bare JWS are refused before any key is used, as is a `skid` without a
fragment, and a message that opens only under the pre-0.14 ECDH-1PU derivation
(which `vti-didcomm-js` still accepts and `affinidi-messaging-didcomm` 0.15.9
no longer does). Mediator forwarding is explicit — a `route` of hops with
the Go binding's shape and `next` naming (`routeVia(...keys)` for a service's
`routingKeys`) — not inferred from a DID document; a hop sealed to several keys
is refused, since `@openvtc/vti-didcomm-js` seals anoncrypt to one recipient.
Interop: its tests open the Go-packed and affinidi-packed vectors, and
`npm run rust-interop-fixture` writes the TypeScript-packed vector
`trust-tasks-didcomm/tests/interop.rs` opens. **Not on npm yet**: its first
publish is manual, so it has a `release-bump-ts.sh` arm and a `ts.yml` matrix
leg but no `TS_PACKAGES` entry or `publish-npm` leg until then (RELEASING.md).

`@openvtc/trust-tasks-capability-client` (dir `trust-tasks-ts-capability-client`)
is the TypeScript port of the Rust `trust-tasks-capability-client` crate: **pure
wire logic, no crypto and no transport** — document builders for the
`governance/capability/*` and `git-trust/*` families, envelope parsing, and reply
classification. It computes a Type URI's slug/response-variant from the string
(the version is always the final path segment), rather than importing a parser.
Idempotent success is keyed on the SPEC §8.5 extended error **code**, never the
non-normative free-text `message` — the deprecated free-text path is opt-in via
`ReplyPolicy`. Sign built documents with `@openvtc/trust-tasks-proof`. Like the
other siblings, its first npm publish is manual and its publish wiring + website
"shipped" flip follow that (RELEASING.md).

## A payload's types are not a decode step

The generated payload types are plain JSON types: nothing reads a document
into them, so nothing checks it. A required member whose schema admits
`null` (`vta/contexts/update-did` 1.2: `did: string | null`) shows the
gap. `payload.did` is `undefined` when the key is missing, and a check
written as `payload.did == null` treats that as "clear the DID". The other
three runtimes refuse a missing key at decode (#1377,
[runtime-parity.md](../runtime-parity.md)). In TypeScript, validate the
payload against its schema before acting on it, as SPEC §7.2 item 2 requires
(`consumeInbound` does when it is given the schema), or test for the key with
`"did" in payload`.
