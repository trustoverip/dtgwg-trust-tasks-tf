# Changelog

All notable changes to `trust-tasks-didcomm` are documented in this file.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/);
this crate versions independently of `trust-tasks-rs` — it takes its own
leading bump when a `trust-tasks-rs` break reaches it, rather than aligning
to that crate's number (see the `0.6.5` → `0.7.0` release for the shape).

## [0.51.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.50.0...trust-tasks-didcomm-v0.51.0) — 2026-12-24

### Changed

- Released as a breaking version because it depends on, and exposes, a crate whose release is breaking: `trust-tasks-rs` 0.49.0.


## [0.50.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.49.0...trust-tasks-didcomm-v0.50.0) — 2026-12-17

### Changed

- Released as a breaking version because it depends on, and exposes, a crate whose release is breaking: `trust-tasks-rs` 0.48.0.


## [0.49.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.48.0...trust-tasks-didcomm-v0.49.0) — 2026-12-17

### Changed

- Released as a breaking version because it depends on, and exposes, a crate whose release is breaking: `trust-tasks-rs` 0.47.0.


## [0.48.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.47.0...trust-tasks-didcomm-v0.48.0) — 2026-12-13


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



## [0.47.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.46.0...trust-tasks-didcomm-v0.47.0) — 2026-12-05

### Changed

- Released as a breaking version because it depends on, and exposes, a crate whose release is breaking: `trust-tasks-rs` 0.45.0.


## [0.46.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.45.0...trust-tasks-didcomm-v0.46.0) — 2026-12-02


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



## [0.45.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.44.4...trust-tasks-didcomm-v0.45.0) — 2026-12-02


### Changed

- **didcomm,didcomm-v1**: Remove unused public API ([#1474](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1474))

- trust-tasks-didcomm: DidcommConsumer::receive_from. Nothing calls it.
    A typed consumer that accepts from many peers calls
    open_trust_task_from and then receive_opened, which is what it did.
    receive_from_dispatched stays.
  - trust-tasks-didcomm-v1: the THREAD_MAPPING constant, which restated the
    module docs' thread-mapping table as data and was never read. The table,
    which is what SPEC §9.1 asks a binding for, stays.
  - trust-tasks-didcomm-v1: the unused uuid dependency.



## [0.44.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.44.3...trust-tasks-didcomm-v0.44.4) — 2026-12-01


## [0.44.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.44.2...trust-tasks-didcomm-v0.44.3) — 2026-12-01


### Added

- **dart-didcomm**: Delivery ids, mediator forward routes, recognizedExtensions and committed interop vectors ([#1458](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1458))

* feat(tsp,didcomm): send and surface binding delivery ids, build delivery receipts, and share TSP and DIDComm vectors

  trust-tasks-tsp (binding tsp/0.3 §2.1): pack_envelope, pack_envelope_nested
  and pack_envelope_routed seal an Envelope carrying a deliveryId; the received
  id is on TspHandler::delivery_id (so unpack_trust_task surfaces it unchanged)
  and on the Opened message open_trust_task returns, which
  TspConsumer::receive_opened / receive_opened_dispatched consume.
  TspHandler::delivery_receipt builds the messaging/receipt 0.1 document to the
  authenticated sender.

  trust-tasks-didcomm (binding didcomm/0.2 §2.1): pack_trust_task_with_delivery_id
  writes the delivery_id header from a DeliveryId; the received one is on
  DidcommHandler::delivery_id and on Opened from open_trust_task /
  open_trust_task_from, consumed by DidcommConsumer::receive_opened /
  receive_opened_dispatched; DidcommHandler::delivery_receipt builds the receipt.

  In both, the delivery id never reaches the framework pipeline, and one that is
  not a string of 1 to 256 characters is dropped, not refused. All additive.

  fixtures/tsp/ (messages.json, envelopes.json) and fixtures/didcomm/
  (messages.json) hold the cross-language vectors, with the keys that open them;
  the Rust tests read them.

- **ts-didcomm**: DIDComm v2.1 transport binding for TypeScript (@openvtc/trust-tasks-didcomm) ([#1450](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1450))

* feat(ts-didcomm): DIDComm v2.1 transport binding for TypeScript (@openvtc/trust-tasks-didcomm)

  New package @openvtc/trust-tasks-didcomm (trust-tasks-ts-didcomm), the
  bindings/didcomm/0.2 binding on @openvtc/vti-didcomm-js (authcrypt ECDH-1PU +
  A256KW + A256CBC-HS512 over X25519 or P-256, byte-compatible with
  affinidi-messaging-didcomm). Modelled on @openvtc/trust-tasks-tsp: key-based,
  with a resolveSender(did, skid) callback, envelope refusals thrown as
  DidcommEnvelopeError, everything after authentication an ErrorResponse.

  - packTrustTask: authcrypt to one recipient; thid from threadId falling back
    to id, pthid from parentThreadId (§3.1); optional delivery_id (§2.1, 1-256
    characters); optional routingKeys, one anoncrypt routing/2.0/forward per
    mediator hop, first key outermost.
  - unpackTrustTask / advertisedSender: authcrypt only (anoncrypt, plaintext and
    bare JWS refused before any key is used); a skid without a fragment refused;
    allowedSenders checked before resolution; from must be the authenticated
    sender and to must name the recipient; a pre-0.14 ECDH-1PU KEK refused, as
    affinidi-messaging-didcomm 0.15.9 does. delivery_id surfaced, dropped when
    malformed.
  - DidcommConsumer: the §7.2 pipeline through consumeInbound with the item-11
    record on by default (shared guard option) and consequential freshness;
    §3.1 thread disagreement and an undeserialisable body answered
    malformedRequest to the authenticated sender; maxDocumentBytes; extends
    forward reading with an optional extendsIndex; recognizedExtensions; proofs
    verified over the document as received. packReply seals back to the sender,
    never with a delivery_id; deliveryReceipt builds the messaging/receipt.
  - Interop: the tests open the Go-packed and affinidi-packed vectors, and a
    TypeScript-packed vector (npm run rust-interop-fixture) is opened by a new
    case in trust-tasks-didcomm/tests/interop.rs.

  check-bindings-conformance now compares the binding URI and envelope type of
  the four DIDComm v2 libraries, as it does for TSP. Wiring: ts.yml packages
  matrix, advisories (published: false), dependabot, a release-bump-ts.sh arm
  and the ts-didcomm commit-lint scope. Its first npm publish is manual, so it is
  not yet in TS_PACKAGES or the publish-npm matrix, and the website shows it as
  built, not released (RELEASING.md).

- **tsp,didcomm**: Send and surface binding delivery ids, build delivery receipts, and share TSP and DIDComm vectors ([#1451](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1451))

trust-tasks-tsp (binding tsp/0.3 §2.1): pack_envelope, pack_envelope_nested
  and pack_envelope_routed seal an Envelope carrying a deliveryId; the received
  id is on TspHandler::delivery_id (so unpack_trust_task surfaces it unchanged)
  and on the Opened message open_trust_task returns, which
  TspConsumer::receive_opened / receive_opened_dispatched consume.
  TspHandler::delivery_receipt builds the messaging/receipt 0.1 document to the
  authenticated sender.

  trust-tasks-didcomm (binding didcomm/0.2 §2.1): pack_trust_task_with_delivery_id
  writes the delivery_id header from a DeliveryId; the received one is on
  DidcommHandler::delivery_id and on Opened from open_trust_task /
  open_trust_task_from, consumed by DidcommConsumer::receive_opened /
  receive_opened_dispatched; DidcommHandler::delivery_receipt builds the receipt.

  In both, the delivery id never reaches the framework pipeline, and one that is
  not a string of 1 to 256 characters is dropped, not refused. All additive.

  fixtures/tsp/ (messages.json, envelopes.json) and fixtures/didcomm/
  (messages.json) hold the cross-language vectors, with the keys that open them;
  the Rust tests read them.

- **go-didcomm**: Send through a mediator with routing/2.0 forward wrapping ([#1449](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1449))

trust-tasks-go/didcomm could only seal authcrypt straight to the recipient,
  so a Go application could not reach a VTA or VTC whose DIDComm service sits
  behind a mediator. It now wraps the authcrypt envelope in DIDComm v2.1
  Routing Protocol 2.0 forward messages, each anoncrypted (ECDH-ES+A256KW,
  A256CBC-HS512, X25519) to a mediator's keys, still on the standard library
  only.

  New, additive API: PackTrustTaskWith and PackReplyWith take PackOptions
  whose Route (RouteVia(routingKeys...) or explicit Hops, a hop sealed to one
  or several keys) adds the forward layers; WrapForward wraps any DIDComm JWE;
  ForwardType names the message type. PackTrustTask and PackReply are
  unchanged. The receive side stays authcrypt-only (binding §2, §4): nothing
  in the module opens anoncrypt.



## [0.44.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.44.1...trust-tasks-didcomm-v0.44.2) — 2026-11-30


## [0.44.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.44.0...trust-tasks-didcomm-v0.44.1) — 2026-11-29


## [0.44.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.43.0...trust-tasks-didcomm-v0.44.0) — 2026-11-28


## [0.43.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.42.0...trust-tasks-didcomm-v0.43.0) — 2026-11-27


## [0.42.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.41.6...trust-tasks-didcomm-v0.42.0) — 2026-11-27


## [0.41.6](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.41.5...trust-tasks-didcomm-v0.41.6) — 2026-11-25


## [0.41.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.41.4...trust-tasks-didcomm-v0.41.5) — 2026-11-25


## [0.41.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.41.3...trust-tasks-didcomm-v0.41.4) — 2026-11-25


## [0.41.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.41.2...trust-tasks-didcomm-v0.41.3) — 2026-11-25


## [0.41.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.41.1...trust-tasks-didcomm-v0.41.2) — 2026-11-24


## [0.41.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.41.0...trust-tasks-didcomm-v0.41.1) — 2026-11-24


## [0.41.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.40.5...trust-tasks-didcomm-v0.41.0) — 2026-11-24


### Build & CI

- **rs**: Move to the affinidi-tdk 0.49 generation and jsonwebtoken 12 ([#1352](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1352))

* test(https): unwrap the fallible HMAC key constructors of jsonwebtoken 12

  jsonwebtoken 12 returns a Result from EncodingKey::from_secret and DecodingKey::from_secret, because it rejects empty HMAC keys. Test code only.



## [0.40.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.40.4...trust-tasks-didcomm-v0.40.5) — 2026-11-19


## [0.40.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.40.3...trust-tasks-didcomm-v0.40.4) — 2026-11-17


## [0.40.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.40.2...trust-tasks-didcomm-v0.40.3) — 2026-11-17


## [0.40.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.40.1...trust-tasks-didcomm-v0.40.2) — 2026-11-16


## [0.40.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.40.0...trust-tasks-didcomm-v0.40.1) — 2026-11-16


## [0.40.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.39.0...trust-tasks-didcomm-v0.40.0) — 2026-11-14


## [0.39.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.38.0...trust-tasks-didcomm-v0.39.0) — 2026-11-13


### Added

- **rs,tsp,didcomm,didcomm-v1**: One guarded consumer for the binding crates; answer an authenticated unparsable body ([#1241](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1241))

The TSP, DIDComm v2.1 and DIDComm v1 consumers each carried the same wrapper
  (record, freshness policy, consume/consume_dispatched). It now lives once in
  trust-tasks-rs as GuardedConsumer; each binding consumer dereferences to it and
  keeps only its unpack and its envelope check (the DIDComm thread headers).

  receive now answers an authenticated body that fails to deserialise, or fails
  the thread cross-check, with ConsumeOutcome::Rejected(malformedRequest),
  addressed to the transport-authenticated sender and refused before the item-11
  record is written, as binding section 4 requires and the Go and Dart bindings
  already do. It used to return Err with nothing to answer.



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



## [0.38.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.37.15...trust-tasks-didcomm-v0.38.0) — 2026-11-12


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

- **rs,ts,go,dart**: The in-memory replay guard refuses when full instead of dropping live records ([#1163](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1163))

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

- **runtime**: Digest item 11 over the received document, and check envelope types and nesting depth ([#1171](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/1171))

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



## [0.37.15](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.37.14...trust-tasks-didcomm-v0.37.15) — 2026-11-11


## [0.37.14](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.37.13...trust-tasks-didcomm-v0.37.14) — 2026-11-10


## [0.37.13](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.37.12...trust-tasks-didcomm-v0.37.13) — 2026-11-10


## [0.37.12](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.37.11...trust-tasks-didcomm-v0.37.12) — 2026-11-09


## [0.37.11](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.37.10...trust-tasks-didcomm-v0.37.11) — 2026-11-09


## [0.37.10](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.37.9...trust-tasks-didcomm-v0.37.10) — 2026-11-08


## [0.37.9](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.37.8...trust-tasks-didcomm-v0.37.9) — 2026-11-08


## [0.37.8](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.37.7...trust-tasks-didcomm-v0.37.8) — 2026-11-07


## [0.37.7](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.37.6...trust-tasks-didcomm-v0.37.7) — 2026-11-06


## [0.37.6](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.37.5...trust-tasks-didcomm-v0.37.6) — 2026-11-05


## [0.37.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.37.4...trust-tasks-didcomm-v0.37.5) — 2026-11-05


## [0.37.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.37.3...trust-tasks-didcomm-v0.37.4) — 2026-11-05


## [0.37.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.37.2...trust-tasks-didcomm-v0.37.3) — 2026-11-05


## [0.37.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.37.1...trust-tasks-didcomm-v0.37.2) — 2026-11-04


## [0.37.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.37.0...trust-tasks-didcomm-v0.37.1) — 2026-11-04


## [0.37.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.36.10...trust-tasks-didcomm-v0.37.0) — 2026-11-04


## [0.36.10](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.36.9...trust-tasks-didcomm-v0.36.10) — 2026-11-03


## [0.36.9](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.36.8...trust-tasks-didcomm-v0.36.9) — 2026-11-03


## [0.36.8](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.36.7...trust-tasks-didcomm-v0.36.8) — 2026-11-03


## [0.36.7](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.36.6...trust-tasks-didcomm-v0.36.7) — 2026-11-02


## [0.36.6](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.36.5...trust-tasks-didcomm-v0.36.6) — 2026-11-01


## [0.36.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.36.4...trust-tasks-didcomm-v0.36.5) — 2026-11-01


## [0.36.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.36.3...trust-tasks-didcomm-v0.36.4) — 2026-10-30


## [0.36.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.36.2...trust-tasks-didcomm-v0.36.3) — 2026-10-30


## [0.36.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.36.1...trust-tasks-didcomm-v0.36.2) — 2026-10-29


### Added

- **rs**: A guarded consumer for Trust Tasks of any type ([#969](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/969)) ([#980](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/980))

A consumer that opens a document of any type, routes on `type` and answers
  an unknown one `unsupportedType` could not be written: the bindings'
  pack/unpack required `P: Payload`, which `serde_json::Value` and
  `ErrorPayload` are not, and `TspConsumer` (like the DIDComm consumers) had
  no path that kept the duplicate-execution record for such a consumer.

  - The bindings' `pack_trust_task` / `unpack_trust_task` (TSP, DIDComm v2.1,
    DIDComm v1 `build_message`) take any `Serialize` / `DeserializeOwned`
    payload. None of them read a `Payload` constant; the bound only refused
    `TrustTask<Value>` and `ErrorResponse`. Loosening a bound is not a break.
  - `ErrorPayload` implements `Payload`. `TYPE_URI` is the version the library
    emits, now the one constant `TRUST_TASK_ERROR_TYPE_URI` (0.6) that
    `trust_task_error_type_uri()` parses; check-bindings reads it there. The
    policy constants are the 0.6 front matter's (recipient REQUIRED, proof
    RECOMMENDED).
  - `consume_dispatched` runs `consume_inbound`'s pipeline for a
    `TrustTask<Value>` routed by an `AsyncDispatcher`. The spec policy and
    payload schema come from the registration the document routes to (now
    recorded by `on_async`). `unsupportedType`, `unsupportedVersion` and a
    payload the handler's `P` cannot hold are refused before the item-11 record
    is written, so they never burn an `id`. The rest is the same code:
    `consume_inbound` and `consume_dispatched` both call one private
    `consume_core`, so freshness, the §4.8.1 cross-check, proof verification
    over the document as received, the per-spec checks and the record cannot
    diverge. Forward routes along a declared extension are pruned exactly as
    `AsyncDispatcher::dispatch` prunes them, which now shares the routing step.
  - `TspConsumer`, `DidcommConsumer` and `DidcommV1Consumer` gain
    `receive_dispatched` / `consume_dispatched` (and `receive_from_dispatched`
    for DIDComm v2.1), keeping each consumer's record and freshness policy.

  The HTTPS server already routes on `type` with its own record, so it needs
  nothing. TypeScript, Go and Dart have no dispatcher: their consume functions
  take the spec as a value and their unpack is untyped, so the caller routes
  then consumes; CLAUDE.md records the difference.



## [0.36.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.36.0...trust-tasks-didcomm-v0.36.1) — 2026-10-28


## [0.36.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.35.4...trust-tasks-didcomm-v0.36.0) — 2026-10-27


## [0.35.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.35.3...trust-tasks-didcomm-v0.35.4) — 2026-10-27


### Added

- The prebuilt specification modules are deprecated in all four libraries; generate the tasks you use ([#954](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/954))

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



## [0.35.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.35.2...trust-tasks-didcomm-v0.35.3) — 2026-10-26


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



## [0.35.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.35.1...trust-tasks-didcomm-v0.35.2) — 2026-10-26


## [0.35.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.35.0...trust-tasks-didcomm-v0.35.1) — 2026-10-26


## [0.35.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.34.2...trust-tasks-didcomm-v0.35.0) — 2026-10-26


### Added

- **codegen**: Superseded and retired spec versions are deprecated in every library, and withdrawn ones leave them in a quarterly batch ([#921](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/921))

* feat(go): mark superseded and retired spec versions deprecated, and omit withdrawn ones

  Every generated request package now exports `const Deprecation` (empty for a
  current version, otherwise "superseded by <slug>/<M.N>", "retired; use
  <slug>/<M.N>" or "retired"), and a deprecated version's Payload and Response
  types carry a `// Deprecated:` paragraph. A version with `status: withdrawn`
  gets no package at all. The rule is derived independently from front matter,
  per SPEC "Superseded and Withdrawn Versions".



## [0.34.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.34.1...trust-tasks-didcomm-v0.34.2) — 2026-10-24


## [0.34.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.34.0...trust-tasks-didcomm-v0.34.1) — 2026-10-23


## [0.34.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.33.2...trust-tasks-didcomm-v0.34.0) — 2026-10-23


### Fixed

- Binding rejection reasons carry a category, not the error's text ([#877](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/877))

The DIDComm v2.1, DIDComm v1 and TSP bindings built the malformedRequest
  reason in `into_reject_reason` from the error's `Display`. That text holds the
  deserializer's member names and line/column offsets, sender DIDs and VIDs,
  verkeys, and upstream envelope and resolver failures. A caller that answered
  with the reason put all of it on the wire, which SPEC §10.4 forbids. The HTTPS
  binding already avoided this.

  - A body that does not deserialise now maps through
    `RejectReason::malformed_from_serde`, as the HTTPS binding's does.
  - A thread disagreement names the header and member, not their values.
  - Every other malformedRequest carries one constant reason per binding.

  The error's `Display` is unchanged, so logs keep the detail. The codes are
  unchanged; only the reason text differs.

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



## [0.33.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.33.1...trust-tasks-didcomm-v0.33.2) — 2026-10-22


## [0.33.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.33.0...trust-tasks-didcomm-v0.33.1) — 2026-10-21


## [0.33.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.32.10...trust-tasks-didcomm-v0.33.0) — 2026-10-21


## [0.32.10](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.32.9...trust-tasks-didcomm-v0.32.10) — 2026-10-21


## [0.32.9](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.32.8...trust-tasks-didcomm-v0.32.9) — 2026-10-21


## [0.32.8](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.32.7...trust-tasks-didcomm-v0.32.8) — 2026-10-21


## [0.32.7](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.32.6...trust-tasks-didcomm-v0.32.7) — 2026-10-20


## [0.32.6](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.32.5...trust-tasks-didcomm-v0.32.6) — 2026-10-20


## [0.32.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.32.4...trust-tasks-didcomm-v0.32.5) — 2026-10-20


## [0.32.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.32.3...trust-tasks-didcomm-v0.32.4) — 2026-10-19


## [0.32.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.32.2...trust-tasks-didcomm-v0.32.3) — 2026-10-19


## [0.32.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.32.1...trust-tasks-didcomm-v0.32.2) — 2026-10-19


## [0.32.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.32.0...trust-tasks-didcomm-v0.32.1) — 2026-10-19


## [0.32.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.31.16...trust-tasks-didcomm-v0.32.0) — 2026-10-18


## [0.31.16](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.31.15...trust-tasks-didcomm-v0.31.16) — 2026-10-18


## [0.31.15](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.31.14...trust-tasks-didcomm-v0.31.15) — 2026-10-17


## [0.31.14](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.31.13...trust-tasks-didcomm-v0.31.14) — 2026-10-17


## [0.31.13](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.31.12...trust-tasks-didcomm-v0.31.13) — 2026-10-16


## [0.31.12](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.31.11...trust-tasks-didcomm-v0.31.12) — 2026-10-16


## [0.31.11](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.31.10...trust-tasks-didcomm-v0.31.11) — 2026-10-16


## [0.31.10](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.31.9...trust-tasks-didcomm-v0.31.10) — 2026-10-16


## [0.31.9](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.31.8...trust-tasks-didcomm-v0.31.9) — 2026-10-16


## [0.31.8](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.31.7...trust-tasks-didcomm-v0.31.8) — 2026-10-15


## [0.31.7](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.31.6...trust-tasks-didcomm-v0.31.7) — 2026-10-15


## [0.31.6](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.31.5...trust-tasks-didcomm-v0.31.6) — 2026-10-15


## [0.31.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.31.4...trust-tasks-didcomm-v0.31.5) — 2026-10-15


## [0.31.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.31.3...trust-tasks-didcomm-v0.31.4) — 2026-10-15


## [0.31.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.31.2...trust-tasks-didcomm-v0.31.3) — 2026-10-15


## [0.31.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.31.1...trust-tasks-didcomm-v0.31.2) — 2026-10-14


## [0.31.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.31.0...trust-tasks-didcomm-v0.31.1) — 2026-10-14


## [0.31.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.30.2...trust-tasks-didcomm-v0.31.0) — 2026-10-13


## [0.30.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.30.1...trust-tasks-didcomm-v0.30.2) — 2026-10-13


## [0.30.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.30.0...trust-tasks-didcomm-v0.30.1) — 2026-10-12


## [0.30.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.29.0...trust-tasks-didcomm-v0.30.0) — 2026-10-11


## [0.29.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.28.1...trust-tasks-didcomm-v0.29.0) — 2026-10-11


## [0.28.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.28.0...trust-tasks-didcomm-v0.28.1) — 2026-10-11


## [0.28.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.27.8...trust-tasks-didcomm-v0.28.0) — 2026-10-11


## [0.27.8](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.27.7...trust-tasks-didcomm-v0.27.8) — 2026-10-10


## [0.27.7](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.27.6...trust-tasks-didcomm-v0.27.7) — 2026-10-05


## [0.27.6](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.27.5...trust-tasks-didcomm-v0.27.6) — 2026-10-05


## [0.27.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.27.4...trust-tasks-didcomm-v0.27.5) — 2026-10-05


## [0.27.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.27.3...trust-tasks-didcomm-v0.27.4) — 2026-10-03


## [0.27.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.27.2...trust-tasks-didcomm-v0.27.3) — 2026-10-03


## [0.27.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.27.1...trust-tasks-didcomm-v0.27.2) — 2026-10-03


## [0.27.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.27.0...trust-tasks-didcomm-v0.27.1) — 2026-10-03


## [0.27.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.26.3...trust-tasks-didcomm-v0.27.0) — 2026-10-03


## [0.26.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.26.2...trust-tasks-didcomm-v0.26.3) — 2026-10-02


## [0.26.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.26.1...trust-tasks-didcomm-v0.26.2) — 2026-10-02


## [0.26.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.26.0...trust-tasks-didcomm-v0.26.1) — 2026-10-02


## [0.26.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.25.4...trust-tasks-didcomm-v0.26.0) — 2026-10-01


## [0.25.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.25.3...trust-tasks-didcomm-v0.25.4) — 2026-10-01


## [0.25.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.25.2...trust-tasks-didcomm-v0.25.3) — 2026-10-01


## [0.25.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.25.1...trust-tasks-didcomm-v0.25.2) — 2026-10-01


## [0.25.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.25.0...trust-tasks-didcomm-v0.25.1) — 2026-09-30


## [0.25.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.24.9...trust-tasks-didcomm-v0.25.0) — 2026-09-30


## [0.24.9](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.24.8...trust-tasks-didcomm-v0.24.9) — 2026-09-30


## [0.24.8](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.24.7...trust-tasks-didcomm-v0.24.8) — 2026-09-29


## [0.24.7](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.24.6...trust-tasks-didcomm-v0.24.7) — 2026-09-29


## [0.24.6](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.24.5...trust-tasks-didcomm-v0.24.6) — 2026-09-28


## [0.24.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.24.4...trust-tasks-didcomm-v0.24.5) — 2026-09-28


## [0.24.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.24.3...trust-tasks-didcomm-v0.24.4) — 2026-09-28


## [0.24.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.24.2...trust-tasks-didcomm-v0.24.3) — 2026-09-28


## [0.24.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.24.1...trust-tasks-didcomm-v0.24.2) — 2026-09-27


## [0.24.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.24.0...trust-tasks-didcomm-v0.24.1) — 2026-09-27


## [0.24.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.23.6...trust-tasks-didcomm-v0.24.0) — 2026-09-27


## [0.23.6](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.23.5...trust-tasks-didcomm-v0.23.6) — 2026-09-27


## [0.23.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.23.4...trust-tasks-didcomm-v0.23.5) — 2026-09-27


## [0.23.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.23.3...trust-tasks-didcomm-v0.23.4) — 2026-09-27


## [0.23.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.23.2...trust-tasks-didcomm-v0.23.3) — 2026-09-26


## [0.23.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.23.1...trust-tasks-didcomm-v0.23.2) — 2026-09-26


## [0.23.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.23.0...trust-tasks-didcomm-v0.23.1) — 2026-09-26


## [0.23.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.22.7...trust-tasks-didcomm-v0.23.0) — 2026-09-26


### Fixed

- **didcomm**: Require affinidi-messaging-didcomm 0.15.9, which binds the authcrypt sender to its key ([#644](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/644))

affinidi-messaging-didcomm 0.15.9 resolves an authcrypt sender only from
  the `skid` the envelope names and refuses a JWE whose `apu` disagrees
  with it, or whose `skid` names no key. Requiring it means the sender this
  binding hands to §4.8.1 is always the key that opened the ECDH-1PU wrap.

  - `affinidi-messaging-didcomm` 0.15 -> 0.15.9 (floor).
  - `DidcommError::into_reject_reason`: the library's sender/signer key
    binding refusals (`SenderKeyBinding`, `SignerKeyBinding`) map to
    `ProofRequired`, like this binding's own sender checks.
  - tests/fail_closed.rs: a fragment-less `skid` is now refused by the
    library first; either refusal is accepted.
  - tests/interop.rs: the Go-produced JWE decrypts through `decrypt_bound`
    with the fixture's sender key id (the key-only `decrypt` is deprecated
    and refuses authcrypt when given a key).
  - pack.rs: the comment on the ignored `UnpackResult` fields no longer
    describes the removed pre-0.14 KEK fallback.
  - dev-dependencies move to the 0.27 SDK line the crate is built against
    (affinidi-tdk 0.17, affinidi-messaging-sdk 0.27.2,
    affinidi-messaging-test-mediator 0.10.2).



## [0.22.7](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.22.6...trust-tasks-didcomm-v0.22.7) — 2026-09-24


## [0.22.6](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.22.5...trust-tasks-didcomm-v0.22.6) — 2026-09-24


## [0.22.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.22.4...trust-tasks-didcomm-v0.22.5) — 2026-09-24


## [0.22.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.22.3...trust-tasks-didcomm-v0.22.4) — 2026-09-24


## [0.22.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.22.2...trust-tasks-didcomm-v0.22.3) — 2026-09-23


## [0.22.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.22.1...trust-tasks-didcomm-v0.22.2) — 2026-09-23


## [0.22.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.22.0...trust-tasks-didcomm-v0.22.1) — 2026-09-23


## [0.22.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.21.21...trust-tasks-didcomm-v0.22.0) — 2026-09-23


## [0.21.21](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.21.20...trust-tasks-didcomm-v0.21.21) — 2026-09-22


## [0.21.20](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.21.19...trust-tasks-didcomm-v0.21.20) — 2026-09-22


## [0.21.19](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.21.18...trust-tasks-didcomm-v0.21.19) — 2026-09-22


## [0.21.18](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.21.17...trust-tasks-didcomm-v0.21.18) — 2026-09-22


## [0.21.17](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.21.16...trust-tasks-didcomm-v0.21.17) — 2026-09-22


## [0.21.16](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.21.15...trust-tasks-didcomm-v0.21.16) — 2026-09-22


## [0.21.15](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.21.14...trust-tasks-didcomm-v0.21.15) — 2026-09-22


## [0.21.14](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.21.12...trust-tasks-didcomm-v0.21.14) — 2026-09-22


## [0.21.13](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.21.12...trust-tasks-didcomm-v0.21.13) — 2026-09-22


## [0.21.12](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.21.11...trust-tasks-didcomm-v0.21.12) — 2026-09-21


## [0.21.11](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.21.10...trust-tasks-didcomm-v0.21.11) — 2026-09-21


## [0.21.10](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.21.9...trust-tasks-didcomm-v0.21.10) — 2026-09-21


## [0.21.9](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.21.8...trust-tasks-didcomm-v0.21.9) — 2026-09-21


## [0.21.8](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.21.7...trust-tasks-didcomm-v0.21.8) — 2026-09-21


## [0.21.7](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.21.6...trust-tasks-didcomm-v0.21.7) — 2026-09-21


## [0.21.6](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.21.5...trust-tasks-didcomm-v0.21.6) — 2026-09-21


## [0.21.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.21.4...trust-tasks-didcomm-v0.21.5) — 2026-09-20


## [0.21.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.21.3...trust-tasks-didcomm-v0.21.4) — 2026-09-19


## [0.21.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.21.2...trust-tasks-didcomm-v0.21.3) — 2026-09-17


## [0.21.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.21.1...trust-tasks-didcomm-v0.21.2) — 2026-09-16


## [0.21.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.21.0...trust-tasks-didcomm-v0.21.1) — 2026-09-16


## [0.21.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.20.7...trust-tasks-didcomm-v0.21.0) — 2026-09-16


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



## [0.20.7](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.20.6...trust-tasks-didcomm-v0.20.7) — 2026-09-15


## [0.20.6](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.20.5...trust-tasks-didcomm-v0.20.6) — 2026-09-15


## [0.20.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.20.4...trust-tasks-didcomm-v0.20.5) — 2026-09-14


## [0.20.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.20.3...trust-tasks-didcomm-v0.20.4) — 2026-09-11


## [0.20.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.20.2...trust-tasks-didcomm-v0.20.3) — 2026-09-10


## [0.20.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.20.1...trust-tasks-didcomm-v0.20.2) — 2026-09-10


## [0.20.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.20.0...trust-tasks-didcomm-v0.20.1) — 2026-09-10


## [0.20.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.19.4...trust-tasks-didcomm-v0.20.0) — 2026-09-10


## [0.19.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.19.3...trust-tasks-didcomm-v0.19.4) — 2026-09-10


## [0.19.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.19.2...trust-tasks-didcomm-v0.19.3) — 2026-09-09


## [0.19.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.19.1...trust-tasks-didcomm-v0.19.2) — 2026-09-09


## [0.19.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.19.0...trust-tasks-didcomm-v0.19.1) — 2026-09-09


## [0.19.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.18.11...trust-tasks-didcomm-v0.19.0) — 2026-09-09


## [0.18.11](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.18.10...trust-tasks-didcomm-v0.18.11) — 2026-09-09


## [0.18.10](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.18.9...trust-tasks-didcomm-v0.18.10) — 2026-09-09


## [0.18.9](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.18.8...trust-tasks-didcomm-v0.18.9) — 2026-09-09


## [0.18.8](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.18.7...trust-tasks-didcomm-v0.18.8) — 2026-09-08


## [0.18.7](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.18.6...trust-tasks-didcomm-v0.18.7) — 2026-09-08


## [0.18.6](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.18.5...trust-tasks-didcomm-v0.18.6) — 2026-09-08


## [0.18.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.18.4...trust-tasks-didcomm-v0.18.5) — 2026-09-08


## [0.18.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.18.3...trust-tasks-didcomm-v0.18.4) — 2026-09-07


## [0.18.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.18.2...trust-tasks-didcomm-v0.18.3) — 2026-09-07


## [0.18.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.18.1...trust-tasks-didcomm-v0.18.2) — 2026-09-07


## [0.18.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.18.0...trust-tasks-didcomm-v0.18.1) — 2026-09-06


## [0.18.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.17.10...trust-tasks-didcomm-v0.18.0) — 2026-09-06


## [0.17.10](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.17.9...trust-tasks-didcomm-v0.17.10) — 2026-09-05


## [0.17.9](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.17.8...trust-tasks-didcomm-v0.17.9) — 2026-09-05


## [0.17.8](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.17.7...trust-tasks-didcomm-v0.17.8) — 2026-09-04


## [0.17.7](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.17.5...trust-tasks-didcomm-v0.17.7) — 2026-09-02


## [0.17.5](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.17.4...trust-tasks-didcomm-v0.17.5) — 2026-09-02


## [0.17.4](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.17.3...trust-tasks-didcomm-v0.17.4) — 2026-09-01


## [0.17.3](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.17.2...trust-tasks-didcomm-v0.17.3) — 2026-08-28


## [0.17.2](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.17.1...trust-tasks-didcomm-v0.17.2) — 2026-08-28


## [0.17.1](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.17.0...trust-tasks-didcomm-v0.17.1) — 2026-08-27


## [0.17.0](https://github.com/trustoverip/dtgwg-trust-tasks-tf/compare/trust-tasks-didcomm-v0.15.0...trust-tasks-didcomm-v0.17.0) — 2026-08-27


### Changed

- **versioning**: Release the trust-tasks-rs-exposing crates in lockstep ([#315](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/315))


### Specifications

- Bound every free-text payload member with a maxLength (§7.3) ([#296](https://github.com/trustoverip/dtgwg-trust-tasks-tf/pull/296))

* spec: bound every free-text payload member with a maxLength

  SPEC.md §7.3 (framework 0.5.0) requires that any member holding free
  text declare a `maxLength`. 92 free-text string members across 83 draft
  schemas carried none, leaving the wire contract unbounded and every
  consumer to invent its own ceiling — or none, which is what §10.3
  (schema-validation DoS) exists to prevent.

  Bounds are chosen per member from the vocabulary the registry already
  uses rather than applied uniformly:

    256   `label`, `comment` — a display name or an OpenSSH key comment;
          matches the existing 256 on provision/integration `label` and
          the `name` members alongside it.
    500   requester-authored prose that a surface renders to a human who
          is deciding something; matches task-consent/request/0.1 `note`,
          the registry's considered consent-surface bound.
    1024  `reason`, `description`, `message` — operator or service prose
          recorded for audit or returned as a diagnostic; matches the six
          existing `reason: 1024` and the `description: 1024` in policy/
          and vtc/endorsement-type.
    16384 chat/message `text` — the task's actual content rather than
          metadata about it; matches the corpus's long-form bound on
          vault `secureNotes`.

  All amended specifications are `status: draft`, so the change is made in
  place per SPEC §5.2. Deliberately untouched:

    * 17 members in `retired` specifications, frozen by SPEC §6.4.
    * messaging/_shared/0.1 `AuditEntry.detail` and did-management/
      _shared/0.1 `DomainEntry.label` — shared $defs reachable from a
      retired specification, so bounding them would change a frozen
      specification's effective wire contract.
    * vault/_shared/{0.1,0.2,0.3} `TspMessageEnvelope.message` — opaque
      base64url TSP bytes, not free text.

  The `label` description in vault/_shared/*/vault-entry.schema.json said
  the wire spec enforced no maximum length. It now does, so the sentence
  is corrected rather than left contradicting the schema it annotates.

  `npm run validate` re-checks all 533 fenced example documents against
  the amended schemas; none is rejected by a new bound.



## [0.15.0] - 2026-08-26

### Changed

- **BREAKING.** Requires `trust-tasks-rs` 0.14, whose generated payload types
  are `#[non_exhaustive]` and carry builders. Code in this crate's reach that
  built a payload with a struct literal now uses `X::builder()`; a `match` on a
  generated enum needs a wildcard arm. See `trust-tasks-rs` 0.14.0 for the
  migration note. No change to this crate's own API.

## [0.14.0] - 2026-08-26

### Changed

- **`trust-tasks-rs` requirement moved to `0.13`.** That release flips
  `IS_PROOF_REQUIRED` on `vta/memory/list/0.1`'s response, so a consumer rejects
  an unproofed response it used to accept. This crate re-exports the generated
  types, so the leading component moves with it. No change to this crate's own
  API.

## [0.13.0] - 2026-08-26

The duplicate-execution defence of SPEC §7.2 item 11, wired onto this
binding's inbound path and **on by default**. 0.12.0 moved the requirement to
`trust-tasks-rs` 0.12 and told callers to wire a `ReplayGuard` themselves; this
release wires it, because a defence every deployment has to remember to switch
on is not a defence.

### Added

- **`DidcommConsumer` — the guarded inbound path.** `receive` /
  `receive_from` unpack an envelope and run `consume_inbound` over the document
  with a `ReplayGuard` and a `FreshnessPolicy` already in place; `consume`
  applies the same pipeline to a document the caller unpacked itself (a
  mediator SDK's own delivery loop). Every verdict of §7.2's *Disposition of a
  duplicate* is applied: a duplicate returns the prior response and does not
  re-dispatch, an in-flight duplicate reports the existing execution rather
  than starting another, a differing document under a reused `id` is
  `idConflict`, and a guard that cannot answer fails closed as `unavailable`
  with `retryable = true` — never by executing.

  **The record is keyed on the document `id`, never on the DIDComm `@id`,
  `thid` or `pthid`.** SPEC §7.2 forbids the substitution, and the reason is
  this binding's own §6: a mediator "can drop, delay, reorder, and re-deliver",
  and a redelivery is a *fresh* DIDComm message carrying the *same* document.
  A record keyed on `@id` would admit it and grant the ACL entry twice —
  `tests/replay.rs` pins this by asserting the two envelopes' `@id`s differ
  before feeding both through the path and asserting the handler ran once.

### Changed

- **BREAKING — the duplicate-execution record defaults ON.** `DidcommConsumer`
  keeps an in-process `InMemoryReplayGuard` and applies
  `FreshnessPolicy::consequential` (`issuedAt` REQUIRED, five-minute acceptance
  window). A consumer that previously accepted an undated document, or the same
  document twice, no longer does — that is a change to what a consumer
  observes, so the leading component moves.

  `DidcommConsumer::with_replay_guard` takes a store shared across replicas
  (the in-process guard is wrong behind a load balancer);
  `DidcommConsumer::without_replay_record` is the explicit opt-out, documented
  with what it re-opens; `with_freshness` widens the acceptance window — and
  with it the record's retention, because §7.2 makes them one bound. There is
  no second TTL.

- `chrono` is now a direct dependency (the pipeline takes a `now`), and
  `async-trait` a dev-dependency (the tests implement a failing guard).

## [0.12.0] - 2026-08-26

### Changed

- **`trust-tasks-rs` requirement moved to `0.12`** (SPEC §7.2 item 11 duplicate
  execution, item 13 freshness). Leading component moves with the re-exported
  types.

  A mediator redelivering a queued message is the most likely source of an
  accidental duplicate, so wiring a `ReplayGuard` here matters more than
  anywhere else. When it is wired, key it on the *document* `id` — §7.2 forbids
  substituting a transport message identifier such as the DIDComm `@id` or
  `thid`.

## [0.11.0] - 2026-08-26

Four fail-open paths in the inbound gate, closed. All of them change what a
consumer observes — envelopes this crate used to accept are now rejected — so
this is **BREAKING** even though no wire format moved.

### Changed

- **BREAKING — a signed-only (bare JWS) envelope is rejected.**
  `unpack_trust_task` accepted `UnpackResult::Signed` and set the local DID to
  `None`. Binding `didcomm/0.2` §2 makes authcrypt a **MUST** and §4 states
  that an envelope with no authenticated sender "MUST NOT enter the framework
  pipeline". A JWS is signed but sealed to nobody: it has no recipient binding,
  so one message could be delivered to every party in a deployment and each
  would accept it — and because the local DID was `None`, SPEC §4.8.1's
  `recipient` cross-check was not failed but *skipped*. Now
  `DidcommError::SignedNotAuthcrypted`.

- **BREAKING — a `sender_kid` with no `#fragment` is an error.** It previously
  reduced to `None`, which downgraded an authenticated identity to an
  unauthenticated one: the pipeline then fell back to the in-band `issuer` with
  the transport cross-check skipped, so a sender with a malformed `kid` could
  name any issuer it liked. Now `DidcommError::UnqualifiedSenderKid`. A
  fragment-less *recipient* kid is still passed through as-is — unlike the
  sender case that fails closed, since a non-DID value simply fails §4.8.1's
  comparison.

- **BREAKING — `expected_sender_did` is enforced, not just used as a lookup
  key.** The authcrypt `skid`/`apu` is chosen by the sender, so the DID it
  carries is a claim; the DID that actually authenticated is the one whose
  public key opened the ECDH-1PU wrap. A peer could authenticate as itself
  while labelling the envelope with another party's DID and have the label
  handed to §4.8.1 as the transport-authenticated sender. The two must now
  agree — `DidcommError::SenderKidMismatch`.

- `BINDING_URI` is `https://trusttasks.org/binding/didcomm/0.2`, matching the
  current binding specification. `ENVELOPE_TYPE` is deliberately unchanged at
  `…/didcomm/0.1/envelope` — binding §1 and §7.1 keep it pinned so `0.1` and
  `0.2` implementations stay mutually intelligible on the wire.

### Added

- `SenderAllowlist`, `unpack_trust_task_from`, and `advertised_sender_did`.

  The crate previously told a multi-peer server to loop over its known senders
  retrying `unpack_trust_task` on `IdentityNotFound` — O(known peers) ECDH-1PU
  decrypts per inbound message. That loop *was* the sender allowlist, but only
  incidentally: it held because a peer the agent had never been given could not
  be unpacked, a property invisible in the type signature and easy to lose.

  `unpack_trust_task_from` reads the envelope's `skid` from the JWE protected
  header, checks the DID it names against a declared `SenderAllowlist` **before
  any decryption**, and unpacks once. An empty allowlist permits nothing;
  `SenderAllowlist::from_agent_peers` reproduces exactly the set the old loop
  could accept, so the migration is behaviour-preserving.

  The `skid` is unauthenticated at the point it is read — it selects a key, it
  proves nothing — which is why the verified sender is re-checked against it
  afterwards (see `SenderKidMismatch` above).

- `base64` is a new dependency, for reading the JWE protected header.

### Migration

```rust
// before
for peer in known_peers {
    match unpack_trust_task::<P>(&wire, &agent, Some(peer)) { .. }
}

// after
let allow = SenderAllowlist::from_agent_peers(&agent); // or ::new([..])
let (doc, handler) = unpack_trust_task_from::<P>(&wire, &agent, &allow)?;
```

A deployment that relied on signed-only envelopes has no compatibility path
here by design: authcrypt them, or carry an in-band `proof` and use a binding
that admits unauthenticated transport.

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

## [0.1.3] — 2026-06-01

### Changed

- **Upgraded `affinidi-messaging-didcomm` 0.13 → 0.14.** This is a public
  dependency bump — the binding re-exposes didcomm's `Message`,
  `DIDCommAgent`, `UnpackResult`, and `DIDCommError` in its API, so
  consumers that pin their own `affinidi-messaging-didcomm` should move to
  0.14 alongside this release.
- `unpack_trust_task` now handles didcomm 0.14's enlarged
  `UnpackResult::Encrypted`. The new `legacy_kek_used` (pre-0.14 ECDH-1PU
  KEK migration signal), `non_repudiation`, and inner-JWS `signer_kid`
  fields are accepted but not yet acted on: the SPEC §4.8.1
  transport-authenticated sender remains the authcrypt `sender_kid`. The
  enum is now `#[non_exhaustive]`, and any unrecognised variant fails
  closed with `DidcommError::UnauthenticatedSender`.
- Tracks `trust-tasks-rs` 0.1.4.

## [0.1.2] — 2026-05-27

### Changed

- Track `trust-tasks-rs` 0.1.2. No public API changes in this crate;
  the bump exists so DIDComm consumers can `cargo update -p
  trust-tasks-didcomm` and pick up the new spec families
  (`did-management/*`, `webvh/*`, `vault/*`, `device/*`, `policy/*`,
  `provision/integration`, etc.) over DIDComm without further
  dependency surgery.

## [0.1.0] — initial pre-release, tracks `SPEC.md` 0.1

### Added

- DIDComm v2.1 transport binding for the Trust Tasks framework
  (SPEC §9). Binding URI:
  `https://trusttasks.org/binding/didcomm/0.1`. Envelope `type`:
  `https://trusttasks.org/binding/didcomm/0.1/envelope`.
- `DidcommHandler` — `TransportHandler` impl that surfaces the
  authcrypt-verified sender DID as the framework's transport peer
  for SPEC §4.8.1 cross-check.
- `pack_trust_task(doc, agent, sender_did, recipient_did)` — wraps
  a typed `TrustTask<P>` in a DIDComm v2.1 `Message` carrying
  `ENVELOPE_TYPE`, then authcrypts via
  `affinidi-messaging-didcomm`'s `DIDCommAgent::pack_authcrypt`.
- `unpack_trust_task::<P>(wire, agent, expected_sender)` — unpacks
  and verifies the envelope, rejects anoncrypt / plaintext via
  `DidcommError::UnauthenticatedSender`, derives the `DidcommHandler`
  from the verified `sender_kid`.
- `DidcommError::into_reject_reason()` maps envelope-level failures
  into the framework's `RejectReason` taxonomy.
- `ENVELOPE_TYPE` public const so other DIDComm-aware tooling can
  route on the same identifier.
- `examples/local_roundtrip.rs` — full alice ↔ bob loop in-process.
- `tests/end_to_end.rs` — four scenarios over the bare
  `DIDCommAgent` (happy path, forged in-band issuer surfaces as
  `IssuerMismatch`, wire envelope shape, wrong envelope type).
- `tests/mediator_e2e.rs` (`#[ignore]`) — integration test against
  `affinidi-messaging-test-mediator`: spawns the full mediator
  stack, registers two `did:peer` users as LOCAL on the mediator's
  identity store, packs/unpacks via `ATM` (`affinidi-messaging-sdk`
  0.18) carrying the framework `ENVELOPE_TYPE`, asserts the verified
  sender from `UnpackMetadata` slots into `DidcommHandler::peer()`.

[0.1.3]: https://github.com/trustoverip/dtgwg-trust-tasks-tf/releases/tag/trust-tasks-didcomm-v0.1.3
[0.1.0]: https://github.com/trustoverip/dtgwg-trust-tasks-tf/releases/tag/v0.1.0
