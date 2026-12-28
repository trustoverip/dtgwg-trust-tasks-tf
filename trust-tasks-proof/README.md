# trust-tasks-proof

Pluggable [`ProofVerifier`](../trust-tasks-rs/src/proof.rs) implementations for the [Trust Tasks](https://trusttasks.org/) framework.

The framework's `ProofVerifier` trait is the seam where W3C Data Integrity cryptosuite implementations plug in; this crate is the umbrella that hosts those implementations behind Cargo features so a single dependency line opts you in to a specific backend without dragging in the others.

## Backends

| Cargo feature | Module       | Backed by                                            | Cryptosuites                            |
|---------------|--------------|------------------------------------------------------|-----------------------------------------|
| `affinidi` ✱  | `affinidi`   | [`affinidi-data-integrity`](https://crates.io/crates/affinidi-data-integrity) | `eddsa-rdfc-2022`, `eddsa-jcs-2022`     |
| `ml-dsa`      | `affinidi`   | the same, with its `ml-dsa` feature                  | adds `mldsa44-jcs-2024`, `mldsa44-rdfc-2024`, `mldsa65-jcs-2024`, `mldsa65-rdfc-2024`, `mldsa87-jcs-2024` |

✱ = enabled by default.

`ml-dsa` also lets `CachedDidResolver` read the ML-DSA keys a `did:web` /
`did:webvh` document publishes — the `mldsa-44-pub`, `mldsa-65-pub` and
`mldsa-87-pub` Multikeys (`0x1210`, `0x1211`, `0x1212`) and the RFC 9964 AKP
`publicKeyJwk`. Each suite verifies only with its own parameter set's key.
An ML-DSA `did:key` follows [did-key-spec#78](https://github.com/w3c-ccg/did-key-spec/pull/78):
it is base64url (`did:key:u…`) and its verification method is `did:key:u…#vm`.
The pre-#78 `#<key id>` fragment still verifies. A base58btc ML-DSA `did:key`
is refused.

## Why

The framework's [SPEC §7.2 item 7](../SPEC.md#72-consumer-requirements) requires a conforming consumer to verify `proof` against the in-band `issuer` when present. `trust-tasks-rs` intentionally ships no cryptosuites — this crate hosts the concrete implementations.

## Quickstart (`affinidi` backend)

```rust,ignore
use trust_tasks_proof::affinidi::Verifier;
use trust_tasks_rs::ProofVerifier;

// did:key only — offline, no I/O. Good for tests and self-issued docs.
let verifier = Verifier::for_did_key();
verifier.verify(&inbound_doc).await?;
```

For `did:web` / `did:webvh` / `did:peer` / `did:jwk` and the rest of the methods the Affinidi resolver cache handles, use [`CachedDidResolver`](src/affinidi/resolver.rs):

```rust,ignore
use std::sync::Arc;
use affinidi_did_resolver_cache_sdk::{config::DIDCacheConfigBuilder, DIDCacheClient};
use trust_tasks_proof::affinidi::{CachedDidResolver, Verifier};

let client = DIDCacheClient::new(DIDCacheConfigBuilder::default().build()).await?;
let resolver = Arc::new(CachedDidResolver::new(Arc::new(client)));
let verifier = Verifier::with_resolver(resolver);
```

The default builder runs in local mode (no network) — sufficient for `did:key`, `did:peer`, and `did:jwk`. Add `.with_network_mode(...)` to point at a running resolver cache server for `did:web`, `did:webvh`, and the rest. See [`affinidi-did-resolver-cache-sdk`](https://crates.io/crates/affinidi-did-resolver-cache-sdk) for the full configuration surface.

Every resolution has a deadline (`DEFAULT_RESOLUTION_TIMEOUT`, 10 s; `.with_timeout(..)`) and a host policy: a DID naming `localhost` or a loopback, private-network or link-local address is refused before the client is called (`.allow_private_hosts(true)` lifts it for local development), and `.with_host_filter(|host| ..)` restricts resolution to hosts you list. A public hostname that resolves to a private address is the client's to refuse — `DIDCacheConfigBuilder::with_host_policy` does so by default.

An issuer that adds a signing key, or gives one a new role, is refused for as long as the cached copy of its document is older than the key. `.with_refresh(DEFAULT_REFRESH_INTERVAL)` lets the `Verifier` resolve the document again, past the cache, before it refuses a proof whose method the copy does not list for the proof's purpose: once for a document, and once an interval for a DID, since anyone can name a method that does not exist. A sender that hangs up does not stop it, and for did:scid it goes to the source last verified for the identity, not to the one in the proof. A bad signature, or a key the document marks as revoked or expired, causes no new resolution. The limit belongs to the resolver and its clones, so keep one resolver for all requests. A resolver of your own takes part by implementing `ProofPurposeResolver::refresh` and reporting `verification_method_not_listed`; one that does not works as before.

The adapter currently extracts public keys from `Multikey`-typed verification methods (`publicKeyMultibase`); JWK-bearing methods surface a clean `Resolver` error so callers can stack a custom resolver in front.

## Signing (`affinidi` backend)

Producers sign with `sign_trust_task` — the sign-side counterpart to the stock `Verifier`. It signs the document with the `proof` member removed (the exact canonicalisation contract the verify side applies), replaces any existing `proof`, and pre-flights the SPEC §4.7/§4.8 issuer binding (`issuer` must equal the DID of the signer's `verificationMethod`), so its output verifies with the stock `Verifier` by construction. Defaults: `eddsa-jcs-2022`, `proofPurpose: authentication`. The stock `Verifier` accepts a proof only when the issuer's DID document lists its `verificationMethod` under the relationship its `proofPurpose` names (`keyAgreement` never signs), so the signer's key must be listed under that relationship. The stock `Verifier` refuses a proof carrying `expires`: one that has passed or is malformed for that reason, any other as unsupported, because `affinidi-data-integrity`'s proof type has no `expires` member and the signature check could not cover it. The Go, TypeScript and Dart verifiers accept an unexpired one.

`@context`: `sign_trust_task` copies a document's `@context` into the proof, as the cryptosuites' Create Proof algorithm requires (eddsa-jcs-2022 / ecdsa-jcs-2019 §3.3.1 step 2), when it is an array of strings — the only form `affinidi-data-integrity`'s proof type holds; for any other form the proof carries none, which verifies too. The stock `Verifier` refuses a proof whose `@context` is not exactly the document's, and one whose `@context` is not an array of strings, as unsupported (the Go, TypeScript and Dart verifiers accept that form).

```rust,ignore
use trust_tasks_proof::affinidi::{sign_trust_task, SignOptions};

// `doc` is a serde_json::Value with `issuer` set to the signer's DID;
// `secret` is an affinidi-secrets-resolver Secret (or any upstream Signer).
let signed = sign_trust_task(&doc, &secret, SignOptions::new()).await?;
```

### Signing a typed document — `ProofExt`

`sign_trust_task` works on `serde_json::Value`, which is the right shape for the
primitive and the wrong one for a producer holding a `TrustTask<P>`. `ProofExt`
is the typed wrapper: import the trait and both halves of the round-trip become
methods on the document. It calls `sign_trust_task` internally, so the
canonicalisation, the defaults and the issuer pre-flight are identical — a
document signed either way is byte-for-byte the same.

```rust,ignore
use trust_tasks_proof::{affinidi::{SignOptions, Verifier}, ProofExt};
use trust_tasks_rs::{specs::acl::grant::v0_3 as grant, TrustTask};

let mut req = TrustTask::for_payload(new_id(), grant::Payload { /* … */ });
req.issuer = Some(my_did.clone());          // set every member first …
req.recipient = Some(server_did.clone());
req.sign(&secret, SignOptions::new()).await?;   // … then sign.

// Consumer side, same trait:
req.verify(&Verifier::for_did_key()).await?;
```

⚠ **Sign last.** The proof covers the document as it stands when `sign` is
called; mutating any member afterwards invalidates the signature. Re-signing is
always safe — the existing proof is discarded and a fresh one minted over the
current content.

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

## Opting out of the default backend

```toml
[dependencies]
trust-tasks-proof = { git = "...", default-features = false }
# add other backends here as they're introduced
```

With no features enabled the crate compiles to an empty surface — useful while you wait for a non-Affinidi backend to land, or if you're consuming the trait from `trust-tasks-rs` directly and only want the umbrella as a future home for adapters.

## Error mapping (`affinidi` backend)

| `DataIntegrityError`     | `VerificationError`            | SPEC §8.3 standard code |
|--------------------------|--------------------------------|-------------------------|
| `UnsupportedCryptoSuite` | `UnsupportedCryptosuite`       | `proof_invalid`         |
| `KeyTypeMismatch`        | `IssuerMismatch` (descriptive) | `proof_invalid`         |
| `InvalidSignature`       | `SignatureInvalid`             | `proof_invalid`         |
| `InvalidPublicKey`       | `MalformedProof`               | `proof_invalid`         |
| `MalformedProof`         | `MalformedProof`               | `proof_invalid`         |
| `Canonicalization`       | `Other`                        | `proof_invalid`         |
| _other_                  | `Other`                        | `proof_invalid`         |

A consumer pipeline that catches `VerificationError` converts it to a `trust-task-error/0.1` document with `code = proof_invalid` (or `code = proof_required` if the proof was missing in the first place — that case is raised by the framework, not by this crate).

## MSRV

1.94, matching `affinidi-data-integrity` 0.6.

## Status

`0.1.0`, tracking SPEC.md `0.1`. Round-trip-tested against `affinidi-data-integrity`'s `sign` (see `tests/round_trip.rs`).
