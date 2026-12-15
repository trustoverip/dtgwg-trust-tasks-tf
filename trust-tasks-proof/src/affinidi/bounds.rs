//! Size bounds on the encoded values of a proof, checked before
//! `affinidi-data-integrity` decodes them.
//!
//! The upstream crate decodes `proofValue` and a `did:key` id with
//! `multibase::decode`, which accepts every multibase base. Its base58 and
//! base36 decoders cost the square of the input length, and both values arrive
//! before any signature is checked, so a long value is refused here first.

use affinidi_data_integrity::DataIntegrityProof;
use trust_tasks_rs::VerificationError;

/// The largest values a cryptosuite reads, in decoded bytes.
struct SuiteBounds {
    /// The bases `proofValue` may be written in: `'z'` (base58btc) or `'u'`
    /// (base64url, no padding). More than one only where producers in use
    /// write the suite in different bases.
    proof_bases: &'static [char],
    /// The most bytes `proofValue` may decode to.
    proof_bytes: usize,
    /// The most bytes a `did:key` multikey (multicodec header included) may
    /// decode to.
    key_bytes: usize,
    /// The base a `did:key` multikey is written in. did:key fixes it per key
    /// type (w3c-ccg/did-key-spec#78): base64url (`u`) for ML-DSA and
    /// SLH-DSA, base58btc (`z`) for every other key.
    key_base: char,
}

/// The Ed25519 and NIST suites. The largest signature is P-384's 96 bytes, the
/// largest multikey a 2-byte header and a 49-byte compressed P-384 point. 128
/// leaves headroom, and is the bound the Go, TypeScript and Dart verifiers use.
const CLASSIC: SuiteBounds = SuiteBounds {
    proof_bases: &['z'],
    proof_bytes: 128,
    key_bytes: 128,
    key_base: 'z',
};

/// The largest ML-DSA public key: ML-DSA-87's 2592 bytes and a 2-byte
/// multicodec header. Shared by the post-quantum suites, whatever their
/// parameter set.
const PQ_KEY_BYTES: usize = 2594;

/// The largest ML-DSA signature: ML-DSA-87's 4627 bytes. Shared by the ML-DSA
/// suites, whatever their parameter set.
const ML_DSA_SIG_BYTES: usize = 4627;

/// `mldsa44-*-2024`. The W3C Quantum-Resistant Cryptosuites draft writes its
/// `proofValue` in base64url (`u`): the "DataIntegrityProof" section encodes
/// every suite's "using the base-64-url-nopad header and alphabet", the
/// `signed-mldsa44-jcs-2024.json` vector does, and so does `SPEC.md`'s table of
/// pinned suites. `affinidi-data-integrity` 0.10.1 and earlier write it in
/// base58btc (`z`), and their proofs are in circulation, so both are accepted.
/// Each is still held to its own length bound below.
const ML_DSA_44: SuiteBounds = SuiteBounds {
    proof_bases: &['u', 'z'],
    proof_bytes: ML_DSA_SIG_BYTES,
    key_bytes: PQ_KEY_BYTES,
    key_base: 'u',
};

/// `mldsa87-jcs-2024`, which the W3C draft does not define:
/// `affinidi-data-integrity` defines it, and writes its `proofValue` in
/// base58btc.
const ML_DSA: SuiteBounds = SuiteBounds {
    proof_bases: &['z'],
    proof_bytes: ML_DSA_SIG_BYTES,
    key_bytes: PQ_KEY_BYTES,
    key_base: 'u',
};

/// `mldsa65-*-2024`, whose `proofValue` is base64url (`u`), as the W3C
/// Quantum-Resistant Cryptosuites draft and `affinidi-data-integrity` write
/// it.
const ML_DSA_65: SuiteBounds = SuiteBounds {
    proof_bases: &['u'],
    proof_bytes: ML_DSA_SIG_BYTES,
    key_bytes: PQ_KEY_BYTES,
    key_base: 'u',
};

/// `slhdsa128-*-2024`: SLH-DSA-SHA2-128s signatures are 7856 bytes.
const SLH_DSA: SuiteBounds = SuiteBounds {
    proof_bases: &['z'],
    proof_bytes: 7856,
    key_bytes: PQ_KEY_BYTES,
    key_base: 'u',
};

/// `bbs-2023`: a base64url CBOR proof, which grows with the number of
/// statements, decoded in linear time. The bound only caps memory.
const BBS: SuiteBounds = SuiteBounds {
    proof_bases: &['u'],
    proof_bytes: 48 * 1024,
    key_bytes: 128,
    key_base: 'z',
};

fn bounds_for(cryptosuite: &str) -> &'static SuiteBounds {
    if cryptosuite.starts_with("mldsa44") {
        &ML_DSA_44
    } else if cryptosuite.starts_with("mldsa65") {
        &ML_DSA_65
    } else if cryptosuite.starts_with("mldsa") {
        &ML_DSA
    } else if cryptosuite.starts_with("slhdsa") {
        &SLH_DSA
    } else if cryptosuite.starts_with("bbs") {
        &BBS
    } else {
        &CLASSIC
    }
}

/// The longest base58 string that can encode `bytes` bytes:
/// `ceil(bytes * log(256) / log(58))` — 175 characters for 128 bytes.
fn max_base58_chars(bytes: usize) -> usize {
    // bytes * 8 / log2(58), rounded up; exact enough for the sizes above.
    (bytes as f64 * 256f64.ln() / 58f64.ln()).ceil() as usize
}

/// The longest unpadded base64url string encoding `bytes` bytes.
fn max_base64url_chars(bytes: usize) -> usize {
    (bytes * 4).div_ceil(3)
}

/// Refuse a `proofValue`, or a `did:key` verificationMethod's multikey, that
/// is in a base its cryptosuite does not use or is larger than any value that
/// cryptosuite reads.
///
/// Call this before [`DataIntegrityProof::verify`]:
/// [`Verifier::verify_raw`](super::Verifier::verify_raw) does, and a caller
/// verifying through [`PurposeBound`](super::PurposeBound) directly should
/// too. Every length is checked before anything is decoded. The bounds are
/// per cryptosuite: 128 bytes for the Ed25519 and NIST suites (the bound the
/// Go, TypeScript and Dart verifiers apply), and the largest signature and
/// public key for the post-quantum ones.
///
/// Returns [`VerificationError::MalformedProof`] naming the member.
pub fn check_proof_bounds(proof: &DataIntegrityProof) -> Result<(), VerificationError> {
    let suite = bounds_for(&proof.cryptosuite.to_string());
    if let Some(value) = &proof.proof_value {
        check_value_in(value, suite.proof_bases, suite.proof_bytes)
            .map_err(|e| VerificationError::MalformedProof(format!("proofValue: {e}")))?;
    }
    let vm = &proof.verification_method;
    let did = vm.split('#').next().unwrap_or(vm);
    if let Some(multikey) = did.strip_prefix("did:key:") {
        check_value(multikey, suite.key_base, suite.key_bytes)
            .map_err(|e| VerificationError::MalformedProof(format!("verificationMethod: {e}")))?;
    }
    Ok(())
}

fn base_name(base: char) -> &'static str {
    if base == 'z' {
        "base58btc"
    } else {
        "base64url"
    }
}

/// [`check_value`] in whichever of `bases` the value's prefix names.
fn check_value_in(value: &str, bases: &[char], max_bytes: usize) -> Result<(), String> {
    match bases.iter().find(|base| value.starts_with(**base)) {
        Some(base) => check_value(value, *base, max_bytes),
        // One base: refused with the message a single-base suite always gave.
        None if bases.len() == 1 => check_value(value, bases[0], max_bytes),
        None => {
            let names: Vec<String> = bases
                .iter()
                .map(|base| format!("{} ('{base}')", base_name(*base)))
                .collect();
            Err(format!(
                "not multibase {} (expected that prefix)",
                names.join(" or ")
            ))
        }
    }
}

fn check_value(value: &str, base: char, max_bytes: usize) -> Result<(), String> {
    let Some(encoded) = value.strip_prefix(base) else {
        return Err(format!(
            "not multibase {} (expected the '{base}' prefix)",
            base_name(base)
        ));
    };
    let max_chars = if base == 'z' {
        max_base58_chars(max_bytes)
    } else {
        max_base64url_chars(max_bytes)
    };
    if encoded.len() > max_chars {
        return Err(format!(
            "encoded value is {} characters, longer than the {max_chars} this cryptosuite allows",
            encoded.len()
        ));
    }
    if base == 'z' {
        // Within the length bound a value can still name one byte too many.
        if let Ok(bytes) = affinidi_encoding::decode_base58btc(value) {
            if bytes.len() > max_bytes {
                return Err(format!(
                    "encoded value decodes to more than the {max_bytes} bytes this cryptosuite allows"
                ));
            }
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn base58_length_bounds() {
        assert_eq!(max_base58_chars(128), 175);
        // The longest encodings of each bound fit it.
        for n in [128, 2594, 4627, 7856] {
            let all_ff = vec![0xffu8; n];
            let enc = affinidi_encoding::encode_base58btc(&all_ff);
            assert!(enc.len() - 1 <= max_base58_chars(n), "{n} bytes");
            check_value(&enc, 'z', n).expect("largest value within the bound");
            let zeros = affinidi_encoding::encode_base58btc(&vec![0u8; n]);
            check_value(&zeros, 'z', n).expect("leading zeros within the bound");
        }
    }

    #[test]
    fn suites_map_to_their_bounds() {
        assert_eq!(bounds_for("eddsa-jcs-2022").proof_bytes, 128);
        assert_eq!(bounds_for("ecdsa-jcs-2019").proof_bytes, 128);
        assert_eq!(bounds_for("mldsa44-jcs-2024").proof_bytes, 4627);
        assert_eq!(bounds_for("mldsa44-jcs-2024").proof_bases, &['u', 'z']);
        assert_eq!(bounds_for("mldsa44-rdfc-2024").proof_bases, &['u', 'z']);
        assert_eq!(bounds_for("mldsa65-jcs-2024").proof_bases, &['u']);
        assert_eq!(bounds_for("mldsa65-rdfc-2024").proof_bases, &['u']);
        assert_eq!(bounds_for("mldsa87-jcs-2024").proof_bases, &['z']);
        assert_eq!(bounds_for("mldsa87-jcs-2024").proof_bytes, 4627);
        assert_eq!(bounds_for("slhdsa128-jcs-2024").proof_bytes, 7856);
        assert_eq!(bounds_for("eddsa-jcs-2022").proof_bases, &['z']);
        assert_eq!(bounds_for("bbs-2023").proof_bases, &['u']);
    }

    /// `mldsa44-*` takes either base, each within its own length bound, and
    /// nothing else; `mldsa87-jcs-2024` and `mldsa65-*` keep one base each.
    #[test]
    fn mldsa44_takes_base64url_and_base58btc() {
        let bounds = bounds_for("mldsa44-jcs-2024");
        let u = format!("u{}", "A".repeat(max_base64url_chars(4627)));
        let z = affinidi_encoding::encode_base58btc(&[0xffu8; 4627]);
        check_value_in(&u, bounds.proof_bases, bounds.proof_bytes).expect("u at the bound");
        check_value_in(&z, bounds.proof_bases, bounds.proof_bytes).expect("z at the bound");
        let long_u = format!("{u}A");
        let err = check_value_in(&long_u, bounds.proof_bases, bounds.proof_bytes).unwrap_err();
        assert!(err.starts_with("encoded value"), "{err}");
        for other in ["k2", "m////", "f00", "Uabc"] {
            let err = check_value_in(other, bounds.proof_bases, bounds.proof_bytes).unwrap_err();
            assert_eq!(
                err,
                "not multibase base64url ('u') or base58btc ('z') (expected that prefix)"
            );
        }

        let ml87 = bounds_for("mldsa87-jcs-2024");
        assert!(check_value_in(&u, ml87.proof_bases, ml87.proof_bytes).is_err());
        let ml65 = bounds_for("mldsa65-jcs-2024");
        assert!(check_value_in(&z, ml65.proof_bases, ml65.proof_bytes).is_err());
    }
}
