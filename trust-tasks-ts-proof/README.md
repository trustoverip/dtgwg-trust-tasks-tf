# @openvtc/trust-tasks-proof

W3C [Data Integrity](https://www.w3.org/TR/vc-data-integrity/) proofs for
[Trust Tasks](https://trusttasks.org): a `ProofVerifier` for
[`@openvtc/trust-tasks`](https://www.npmjs.com/package/@openvtc/trust-tasks), and
the signer that produces what it verifies.

Verifies **`eddsa-jcs-2022`** and **`ecdsa-jcs-2019`** on
[`@noble`](https://paulmillr.com/noble/) — no JSON-LD, no WASM, runs in browsers,
Node and React Native. Byte-compatible with the Rust `trust-tasks-proof` crate
and the Dart `trust_tasks_proof` package: for the same Ed25519 key, document and
`created` it reproduces the Rust `proofValue` exactly.

```console
npm install @openvtc/trust-tasks @openvtc/trust-tasks-proof
```

Requires **Node.js 20.19 or later** (`engines`; the floor `@noble/curves` and
`@noble/hashes` 2 set), or a browser or React Native runtime. The package is
ESM; its `exports` carry a `default` condition, so `require()` also works on a
Node.js that can load ESM synchronously (20.19+, 22.12+).

## Verifying

```ts
import { consumeInbound } from "@openvtc/trust-tasks/runtime";
import { DataIntegrityProofVerifier } from "@openvtc/trust-tasks-proof";

const outcome = await consumeInbound({
  proofPolicy: { kind: "verify", verify: new DataIntegrityProofVerifier() },
  // transport, spec, doc, handler, ... as usual
});
```

A document whose proof fails is rejected with `proofInvalid`, and nothing about
*why* reaches the peer (SPEC §12.4). To log the reason, call `verifyDetailed`,
which returns a `ProofVerification` whose `failure` is one of `malformedProof`,
`issuerMismatch`, `unsupportedCryptosuite` or `signatureInvalid` — the same
taxonomy as the Rust and Dart libraries.

## What is checked

1. The proof is a `DataIntegrityProof` with a non-empty `cryptosuite`,
   `verificationMethod`, `proofPurpose` and `proofValue`.
2. `proofPurpose` names a signing relationship (`SIGNING_PURPOSES`:
   `authentication`, `assertionMethod`, `capabilityInvocation`,
   `capabilityDelegation`), all of which a `did:key` authorises. `keyAgreement`
   and any other value are refused (SPEC §4.7.3).
3. The cryptosuite is one this verifier accepts.
4. `created`, when present, is a `dateTimeStamp` (ending in `Z` or an explicit
   offset) and no more than `clockSkewMs` (60s default) in the future. An
   offset-less timestamp is refused rather than read as local time. `expires`,
   when present, is a `dateTimeStamp` that has not passed, with every field in
   range (no February 30, hour 24, leap second, or offset beyond ±14:00).
5. **The proof is bound to the document's `issuer`.** The DID part of
   `verificationMethod` must equal `issuer` exactly, with no normalization (SPEC
   §4.8), or the document is `issuerMismatch`. A valid signature proves only
   that *some* key signed.
6. A proof that carries `@context` carries the document's `@context`, exactly,
   or it is `malformedProof`. eddsa-jcs-2022 / ecdsa-jcs-2019 §3.3.2 step 4
   checks only that the document's starts with the proof's; this verifier
   returns no document, so it does not accept `@context` entries the signature
   does not cover.
7. The signature verifies over the proof configuration (the proof minus
   `proofValue`, as received) and the document minus its `proof`. Ed25519 is
   checked as the Go, Rust and Dart libraries check it: RFC 8032 point
   decoding (not ZIP-215's wider rules), a small-order public key refused, and
   the cofactorless equation, so an `R` with a small-order component fails.

Keys travel in the `did:key` verification method — no resolver, no network.

## Signing

```ts
import { signerFromPrivateKey, signTrustTask } from "@openvtc/trust-tasks-proof";

const signer = signerFromPrivateKey("ed25519", privateKey); // or "p256" / "p384"
const signed = signTrustTask(doc, signer);
```

`signTrustTask` refuses to sign a document with no `issuer`, or one whose
`issuer` is not the signer's `did:key` — such a document could never verify —
or a `proofPurpose` outside `SIGNING_PURPOSES`. It replaces any existing `proof`,
and copies a document's `@context` into the proof, as the cryptosuites' Create
Proof algorithm requires.
`proofPurpose` defaults to `authentication`, the purpose SPEC §4.7.3 recommends
for a Trust Task document; pass `assertionMethod` only where a specification
defines the proof as an attestation.

## `created` is required

VC Data Integrity makes a proof's `created` optional, and the framework schema
leaves `proof` unconstrained. The four Trust Tasks libraries deliberately
treat it as present: every signer, this one included, writes it, and the core
`Proof` types require it — Rust's `created: Rfc3339Timestamp`, TypeScript's
`created: string` and Dart's `Proof.created` (Go's `Created` is a plain
`string`, which reads an absent one as `""`). No known producer omits it, and making it optional would cost a
breaking release in three of the four libraries to accept documents nobody
sends (#1119). The verifier still reads it as "when present", so this is a
statement about the document types, not an extra verification step. Revisit
if a generic Data Integrity signer that omits it appears.

## Cryptosuites

| Cryptosuite | |
|---|---|
| `eddsa-jcs-2022` | ✓ Ed25519 |
| `ecdsa-jcs-2019` | ✓ P-256, P-384 |
| `eddsa-rdfc-2022`, `ecdsa-rdfc-2019` | — a Trust Task document is JSON whether or not it carries `@context` (SPEC §4.7.1), so it is never expanded for RDF canonicalization |

ML-DSA (post-quantum) suites will follow; the `@noble` foundation is chosen so
they can be added without a JSON-LD toolchain.

## License

Apache-2.0.
