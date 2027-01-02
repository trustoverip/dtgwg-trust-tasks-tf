# Changelog — `@openvtc/trust-tasks-tsp`

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). The
package versions over its own API. Below 1.0 a breaking change bumps the leading
non-zero component. Publishing is triggered by the `trust-tasks-ts-tsp-v<version>`
tag; see `RELEASING.md`.

## 0.3.6 — 2027-01-02

## 0.3.5 — 2026-12-31

## 0.3.4 — 2026-12-25


### Fixed

- **ts-proof,ts-tsp,ts-didcomm,ts-capability-client**: Require @openvtc/trust-tasks 0.33 (#1682)

## 0.3.3 — 2026-12-17

## 0.3.2 — 2026-12-17

## 0.3.1 — 2026-12-11

## 0.3.0 — 2026-12-01


### Added

- **ts-tsp**: Envelope API, deliveryId, nested/routed packing, consumer extends/ext options (#1456)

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

## 0.2.1 — 2026-11-27

## 0.2.0 — 2026-11-27


### Added

- **tsp**: The TSP libraries implement binding tsp/0.3, and Rust refuses a TSP draft as UnsupportedTspVersion (#1393)

* fix(ts-tsp)!: speak TSP 1.0 on @openvtc/vti-tsp-js 0.4

  @openvtc/trust-tasks-tsp now seals and opens TSP 1.0 (YTSP-BAA, HPKE-Base)
  messages, the version the Rust trust-tasks-tsp crate (affinidi-tsp 0.5), the
  VTA and Keyring speak. It moves @openvtc/vti-tsp-js from ^0.2.0, which spoke
  only the Rev 2 draft, to ^0.4.0.

  For consumers:
  - A peer on a TSP draft (Rev 2 or Rev 3) can no longer exchange messages with
    this package. Its message is refused from the version marker, before sender
    resolution, as a TspEnvelopeError with the new failure kind
    unsupportedTspVersion. TSP has no version negotiation.
  - PackKeys and UnpackKeys (re-exported from vti-tsp-js) no longer take
    senderEncryptionKey: HPKE-Base does not use the sender's X25519 key.
    SenderPublicKeys.encryptionKey stays; it is what a reply is sealed to.
  - New export TSP_VERSION ("1.0").

  Tests open a TSP 1.0 message packed by the Rust affinidi-tsp 0.5.0 and refuse
  a Rev 2 message packed by vti-tsp-js 0.2.0; test/fixtures.ts records how each
  was produced.



### Fixed

- **ts-tsp**: Speak TSP 1.0 on @openvtc/vti-tsp-js 0.4 (#1387)

* fix(ts-tsp)!: speak TSP 1.0 on @openvtc/vti-tsp-js 0.4

  @openvtc/trust-tasks-tsp now seals and opens TSP 1.0 (YTSP-BAA, HPKE-Base)
  messages, the version the Rust trust-tasks-tsp crate (affinidi-tsp 0.5), the
  VTA and Keyring speak. It moves @openvtc/vti-tsp-js from ^0.2.0, which spoke
  only the Rev 2 draft, to ^0.4.0.

  For consumers:
  - A peer on a TSP draft (Rev 2 or Rev 3) can no longer exchange messages with
    this package. Its message is refused from the version marker, before sender
    resolution, as a TspEnvelopeError with the new failure kind
    unsupportedTspVersion. TSP has no version negotiation.
  - PackKeys and UnpackKeys (re-exported from vti-tsp-js) no longer take
    senderEncryptionKey: HPKE-Base does not use the sender's X25519 key.
    SenderPublicKeys.encryptionKey stays; it is what a reply is sealed to.
  - New export TSP_VERSION ("1.0").

  Tests open a TSP 1.0 message packed by the Rust affinidi-tsp 0.5.0 and refuse
  a Rev 2 message packed by vti-tsp-js 0.2.0; test/fixtures.ts records how each
  was produced.

## 0.1.7 — 2026-11-25

## 0.1.6 — 2026-11-14

## 0.1.5 — 2026-11-14

## 0.1.4 — 2026-11-13


### Fixed

- **rs,ts,ts-tsp,proof,didcomm,didcomm-v1,tsp,dart-didcomm,dart-tsp,go-didcomm,go-tsp**: Message bindings enforce document size bounds; shared extends routing vector (#1263)

Size bounds (#1121). GuardedConsumer::consume_body and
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

  Extends (#1117). trust-tasks-go/didcomm and trust-tasks-go/tsp now require
  the published core v0.11.0, use ReadForSpecWith, and take an optional
  Consumer.Extends lookup that is passed through to ConsumeOptions.Extends.
  They already pass the received bytes as ConsumeOptions.Received, so size
  bounds take effect there once they require a core that carries #1251's
  check, which v0.11.0 predates.
  A new shared vector, fixtures/consume/extends-routing.json, is run by all
  four runtimes. It found that TypeScript's readForSpec refused the
  implemented version's own #request Type URI as unsupportedType; that is now
  fixed.

  Proof (#1092). verify_raw no longer clones the whole document (or the
  proof) to drop `proof`. It serialises a borrowed view without that member.
  The byte-for-byte fixtures still pass.

- **rs,ts,go,dart,go-didcomm,go-tsp,ts-tsp**: Settle the open runtime parity rows (#1251)

* fix(rs,ts,go,dart): settle the open runtime parity rows

  Replay guard: a capacity below one takes the default capacity in all four
  libraries. Rust's InMemoryReplayGuard::new(0) no longer panics and the
  TypeScript constructor no longer throws RangeError; Go and Dart already
  defaulted. Moving the two to the default only relaxes them.

- **tsp,ts-tsp,go-tsp**: Open a TSP message only when it names this consumer's VID (#1247)

The receiver VID in a TSP envelope is written by the sender; the HPKE seal only shows the message was encrypted to the recipient's key. The Rust and TypeScript bindings took that VID as the transport recipient, so a message sealed to our key but naming another VID passed the recipient check and was answered as that VID. Both now refuse a message whose receiver VID is set and differs from the configured one, and take the configured VID as the transport recipient. The Go binding's upstream library already refuses it; Go now takes the configured VID as the transport recipient too and keeps its own check. Dart's upstream library already refuses it.

- **ts-proof,ts-tsp,ts-capability-client**: Require @openvtc/trust-tasks 0.29 (#1237)

## 0.1.3 — 2026-11-12


### Fixed

- **ts,go,dart,rs**: Whole-second capability-client issuedAt, tested Dart core floors, TS default export condition, Go schema caching (#1214)

* fix(dart-capability-client,go-capabilityclient,go-didcomm): stamp issuedAt in whole seconds and fail on entropy failure

  The Dart capability client stamped issuedAt with toIso8601String (full
  precision); it now uses the core's systemClock. The Go port now stamps
  through trusttasks.SystemClock. The TS port already stamped whole seconds.

  The Go capabilityclient and didcomm UUIDv4 generators ignored crypto/rand
  errors and would mint an all-zero id; they now panic, as tsp's does.

## 0.1.2 — 2026-10-28


### Fixed

- **ts-proof, ts-tsp, ts-capability-client**: Admit @openvtc/trust-tasks 0.28 (#965)

The core reached 0.28.0 in #963. The published siblings declare
  @openvtc/trust-tasks ^0.27.8 as a peer dependency, which npm reads as
  <0.28.0, so an application on the current core cannot install them.

  Raise the peer and dev ranges to ^0.28.0 and refresh the lockfiles
  against the published core. All three build, typecheck and pass their
  tests against it. Releasing this releases the three siblings.

## 0.1.1 — 2026-10-27


### Fixed

- The TypeScript sibling packages share the application's core and load only its runtime (#947)

@openvtc/trust-tasks-proof, -tsp and -capability-client declared
  "@openvtc/trust-tasks": "^0.19.0" as a regular dependency. npm reads that as
  >=0.19.0 <0.20.0, so an application on core 0.27 that added any of them got a
  second core, 0.19.x, installed beside its own, with every prebuilt module in
  it; their own lockfiles still built and tested against 0.19.8. They also
  imported from the package root, which loads every prebuilt module, where only
  runtime types and functions were used.

  Each now takes the core as a peer dependency at ^0.27.8 (and a dev
  dependency at the same range, to build and test against) and imports from
  @openvtc/trust-tasks/runtime. All three build and pass their tests against
  0.27.8.

  scripts/check-sibling-core-ranges.mjs (npm run check-sibling-core-ranges, in
  ts.yml's `bindings match specs`) fails when a TypeScript sibling lists the
  core anywhere but peerDependencies, or when a TypeScript or Dart sibling's
  caret range does not admit the core version in the checkout. Both ecosystems
  had drifted that way (Dart until #895); on a Release PR that moves the core
  across a 0.x minor it fails until the siblings' floors are raised.

  This is milestone 4 for TypeScript: no hand-written package uses a generated
  specification module outside its tests, so depending on the runtime alone is
  the whole change. The Rust crates did it in #939; the Go and Dart siblings
  already import only the runtime (docs/design/consumer-side-generation.md).

## 0.1.0

### Added

- Initial release: `packTrustTask` / `unpackTrustTask` for HPKE-sealed Direct TSP
  messages (`bindings/tsp/0.1`) on `@openvtc/vti-tsp-js`, and `TspConsumer`, the
  guarded inbound path running SPEC §7.2 with the item-11 duplicate-execution
  record on by default. The sealed `{type, document}` envelope matches the Rust
  crate, the Dart package and the Go module.
