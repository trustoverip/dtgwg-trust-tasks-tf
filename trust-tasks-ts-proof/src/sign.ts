import type { TrustTaskDocument } from "@openvtc/trust-tasks/runtime";
import { ed25519 } from "@noble/curves/ed25519.js";
import { p256, p384 } from "@noble/curves/nist.js";
import { sha256, sha384 } from "@noble/hashes/sha2.js";
import { canonicalBytes } from "./jcs.js";
import { didKeyFromPublicKey, toMultibase, type Cryptosuite, type Curve, type PublicKey } from "./keys.js";
import { proofPurposeError } from "./verifier.js";

/** A signer: a private key of a known curve, with the `did:key` it publishes. */
export interface Signer {
  curve: Curve;
  /** The `did:key:...#...` verification method the proof names. */
  verificationMethod: string;
  /** The document's `issuer` — the `did:key` (no fragment). */
  did: string;
  sign(hashData: Uint8Array): Uint8Array;
}

/** Build a {@link Signer} from a raw private key. */
export function signerFromPrivateKey(curve: Curve, privateKey: Uint8Array): Signer {
  const publicKey: PublicKey =
    curve === "ed25519"
      ? { curve, bytes: ed25519.getPublicKey(privateKey) }
      : { curve, bytes: (curve === "p384" ? p384 : p256).getPublicKey(privateKey, true) };
  const verificationMethod = didKeyFromPublicKey(publicKey);
  const did = verificationMethod.split("#", 1)[0];
  const sign =
    curve === "ed25519"
      ? (h: Uint8Array) => ed25519.sign(h, privateKey)
      : (h: Uint8Array) => {
          const curveApi = curve === "p384" ? p384 : p256;
          const digest = curve === "p384" ? sha384 : sha256;
          // ecdsa-jcs-2019 is ECDSA with the suite hash over hashData. We hash
          // here, so noble must not hash again: its `prehash` defaults to true,
          // which signed SHA(SHA(hashData)) and verified nowhere but here.
          return curveApi.sign(digest(h), privateKey, { prehash: false });
        };
  return { curve, verificationMethod, did, sign };
}

export interface SignOptions {
  /** Defaults to `authentication`: a Trust Task proof shows the issuer controls
   * its identifier (SPEC §4.7.3). `assertionMethod` is for a proof a
   * specification defines as an attestation. One of `SIGNING_PURPOSES`. */
  proofPurpose?: string;
  /** ISO-8601; defaults to now. Written in UTC without a zero fraction (as the
   * Rust crate writes it), so the same key over the same document and `created`
   * reproduces the Rust `proofValue`. */
  created?: Date;
}

const CURVE_SUITE: Record<Curve, Cryptosuite> = {
  ed25519: "eddsa-jcs-2022",
  p256: "ecdsa-jcs-2019",
  p384: "ecdsa-jcs-2019",
};

/**
 * Return a copy of `doc` with a `proof` over everything else in it, from
 * `signer`. Refuses — throwing — to sign a document whose `issuer` is absent or
 * is not the signer's `did:key`: such a document could never verify (SPEC
 * §4.7). An existing `proof` is replaced. A document carrying `@context` gets
 * a proof carrying the same `@context`, as the cryptosuites' Create Proof
 * algorithm requires.
 */
export function signTrustTask<P>(
  doc: TrustTaskDocument<P>,
  signer: Signer,
  options: SignOptions = {},
): TrustTaskDocument<P> {
  const { proof: _drop, ...body } = doc as Record<string, unknown>;
  if (typeof body.issuer !== "string") {
    throw new Error("document carries no in-band issuer to bind the proof to");
  }
  if (body.issuer !== signer.did) {
    throw new Error(`document issuer ${body.issuer} is not the signer ${signer.did}`);
  }

  const proofPurpose = options.proofPurpose ?? "authentication";
  const purposeError = proofPurposeError(proofPurpose);
  if (purposeError !== undefined) {
    throw new Error(purposeError);
  }

  const config: Record<string, unknown> = {
    type: "DataIntegrityProof",
    cryptosuite: CURVE_SUITE[signer.curve],
    created: timestamp(options.created ?? new Date()),
    verificationMethod: signer.verificationMethod,
    proofPurpose,
  };
  // eddsa-jcs-2022 / ecdsa-jcs-2019 §3.3.1 step 2: "If
  // unsecuredDocument.@context is present, set proof.@context to
  // unsecuredDocument.@context." The proof configuration is hashed with it, and
  // the emitted proof carries it. A document without `@context` (the usual
  // Trust Task) gets exactly the proof it got before.
  if (Object.prototype.hasOwnProperty.call(body, "@context")) {
    config["@context"] = structuredClone(body["@context"]);
  }

  const digest = signer.curve === "p384" ? sha384 : sha256;
  const hashData = new Uint8Array([...digest(canonicalBytes(config)), ...digest(canonicalBytes(body))]);
  const proofValue = toMultibase(signer.sign(hashData));

  return { ...(body as TrustTaskDocument<P>), proof: { ...config, proofValue } as TrustTaskDocument<P>["proof"] };
}

/**
 * Return a copy of `doc` with a **proof set** — one proof per signer, written
 * as an array (SPEC §4.7.4). Each member is made exactly as
 * {@link signTrustTask} makes a single proof: over the document with the whole
 * `proof` removed, with its own proof options, so no member signs another.
 * Every signer must be the document's `issuer`, and every member carries the
 * same `proofPurpose`. Throws on no signers.
 *
 * A set is for a recipient known to accept one (§4.7.4, "Producing and
 * accepting proof sets"); sign a single proof otherwise. This package signs
 * with `did:key` keys only, and a `did:key` has one key, so a set from here
 * repeats that key — the form a classical-and-quantum-resistant set takes
 * needs an issuer with two keys, which another backend signs.
 */
export function signTrustTaskSet<P>(
  doc: TrustTaskDocument<P>,
  signers: readonly Signer[],
  options: SignOptions = {},
): TrustTaskDocument<P> {
  if (signers.length === 0) throw new Error("a proof set needs at least one signer");
  const created = options.created ?? new Date();
  const members = signers.map((signer) => signTrustTask(doc, signer, { ...options, created }).proof);
  const { proof: _drop, ...body } = doc as Record<string, unknown>;
  return { ...(body as TrustTaskDocument<P>), proof: members as unknown as TrustTaskDocument<P>["proof"] };
}

/** UTC, `Z`-terminated, no fraction when it would be all zeros — chrono's form,
 * so a proof signed here and one signed by the Rust crate carry the same bytes. */
function timestamp(d: Date): string {
  return d.toISOString().replace(/\.000Z$/, "Z");
}
