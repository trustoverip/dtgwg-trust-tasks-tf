import 'dart:convert';
import 'dart:typed_data';

import 'package:crypto/crypto.dart';
import 'package:ssi/ssi.dart' as ssi;

import 'data_integrity_verifier.dart' show proofPurposeError, signingPurposes;

/// Why [signTrustTask] refused to sign.
enum SignFailureKind {
  /// The document has no in-band `issuer`. The verifier binds every proof to
  /// it, so a proof minted without one could never verify.
  missingIssuer,

  /// The document's `issuer` is not the DID of the signer's verification
  /// method. The signature would be valid and the document still rejected by
  /// every conforming verifier, as an issuer-spoofing attempt.
  issuerMismatch,

  /// The signer's key cannot produce the requested cryptosuite, or no JCS
  /// cryptosuite exists for its key type.
  unsupportedKey,
}

/// Thrown by [signTrustTask] for a document that could never verify.
final class SignException implements Exception {
  const SignException(this.kind, this.message);

  final SignFailureKind kind;
  final String message;

  @override
  String toString() => 'SignException($kind): $message';
}

/// Signs a Trust Task document and returns a copy with an embedded `proof`.
///
/// The counterpart of `DataIntegrityProofVerifier`, and of `sign_trust_task`
/// in the Rust `trust-tasks-proof` crate: what this emits, both verify.
///
/// - The proof covers the document minus its `proof` member. **An existing
///   `proof` is replaced**, never nested or signed over.
/// - A document carrying `@context` gets a proof carrying the same
///   `@context`, as the cryptosuites' Create Proof algorithm requires
///   (eddsa-jcs-2022 / ecdsa-jcs-2019 §3.3.1 step 2).
/// - The document's `issuer` must equal the DID of [signer]'s verification
///   method, exactly. That is the binding the verifier enforces, so a document
///   that could not verify is refused here with a [SignException] rather than
///   at the consumer.
/// - [proofPurpose] defaults to `authentication`: a Trust Task proof shows the
///   issuer controls its identifier (SPEC §4.7.3). `assertionMethod` is for a
///   proof a specification defines as an attestation. A purpose outside
///   [signingPurposes] is an [ArgumentError].
/// - [cryptosuite] defaults from the key: `eddsa-jcs-2022` for Ed25519,
///   `ecdsa-jcs-2019` for P-256 and P-384.
/// - `created` is emitted in UTC with a trailing `Z`, as VC Data Integrity
///   §2.1 requires, and without a fraction when that would be all zeros, as the
///   Rust crate writes it. Pass [created] to fix it; it defaults to now.
///
/// This builds the proof itself rather than calling `ssi`'s generators, whose
/// `created` lacked a zone designator before ssi 4.3.0 — and this package
/// supports ssi 3.9 too.
Future<Map<String, dynamic>> signTrustTask(
  Map<String, dynamic> doc,
  ssi.DidSigner signer, {
  String? cryptosuite,
  String proofPurpose = 'authentication',
  DateTime? created,
}) async {
  final purposeError = proofPurposeError(proofPurpose);
  if (purposeError != null) {
    throw ArgumentError.value(proofPurpose, 'proofPurpose', purposeError);
  }

  final unsigned = Map<String, dynamic>.of(doc)..remove('proof');

  final issuer = unsigned['issuer'];
  if (issuer is! String) {
    throw const SignException(
      SignFailureKind.missingIssuer,
      'document carries no in-band issuer to bind the proof to',
    );
  }
  final verificationMethod = signer.didKeyId;
  final vmDid = verificationMethod.split('#').first;
  if (vmDid != issuer) {
    throw SignException(
      SignFailureKind.issuerMismatch,
      "signer's verificationMethod is controlled by $vmDid, "
      'not the document issuer $issuer',
    );
  }

  final (suite, digest) = _suiteFor(signer.signatureScheme, cryptosuite);

  final config = <String, dynamic>{
    'type': 'DataIntegrityProof',
    'cryptosuite': suite,
    'created': _timestamp(created ?? DateTime.now()),
    'verificationMethod': verificationMethod,
    'proofPurpose': proofPurpose,
  };
  // eddsa-jcs-2022 / ecdsa-jcs-2019 §3.3.1 step 2: "If
  // unsecuredDocument.@context is present, set proof.@context to
  // unsecuredDocument.@context." The proof configuration is hashed with it and
  // the emitted proof carries it. A document without `@context` (the usual
  // Trust Task) gets exactly the proof it got before.
  if (unsigned.containsKey('@context')) {
    config['@context'] = jsonDecode(jsonEncode(unsigned['@context']));
  }

  // eddsa-jcs-2022 §3.3.4 and ecdsa-jcs-2019 §3.3.4: hash the canonical proof
  // configuration and the canonical document separately, and sign the two
  // digests concatenated, configuration first.
  final hashData = Uint8List.fromList([
    ...digest.convert(utf8.encode(ssi.JcsUtil.canonicalize(config))).bytes,
    ...digest.convert(utf8.encode(ssi.JcsUtil.canonicalize(unsigned))).bytes,
  ]);
  final signature = await signer.sign(hashData);

  return {
    ...unsigned,
    'proof': {...config, 'proofValue': ssi.toMultiBase(signature)},
  };
}

/// Returns a copy of [doc] with a **proof set** — one proof per signer,
/// written as a list (SPEC §4.7.4). Each member is made exactly as
/// [signTrustTask] makes a single proof: over the document with the whole
/// `proof` removed, with its own proof options, so no member signs another.
/// Every signer must be the document's `issuer`, every member carries the same
/// [proofPurpose], and all share one [created]. Each member's suite is chosen
/// from its signer's key. Throws an [ArgumentError] for no signers.
///
/// A set is for a recipient known to accept one (§4.7.4, "Producing and
/// accepting proof sets"); sign a single proof otherwise.
Future<Map<String, dynamic>> signTrustTaskSet(
  Map<String, dynamic> doc,
  List<ssi.DidSigner> signers, {
  String proofPurpose = 'authentication',
  DateTime? created,
}) async {
  if (signers.isEmpty) {
    throw ArgumentError.value(
        signers, 'signers', 'a proof set needs at least one signer');
  }
  final at = created ?? DateTime.now();
  final members = <Object?>[];
  Map<String, dynamic>? signed;
  for (final signer in signers) {
    signed = await signTrustTask(doc, signer,
        proofPurpose: proofPurpose, created: at);
    members.add(signed['proof']);
  }
  return {...signed!, 'proof': members};
}

/// UTC, `Z`-terminated, and without a fraction when it would be all zeros —
/// the form chrono's `AutoSi` produces, so a proof signed here and one signed
/// by the Rust crate at the same instant carry the same bytes.
String _timestamp(DateTime t) =>
    t.toUtc().toIso8601String().replaceFirst(RegExp(r'\.0+Z$'), 'Z');

(String, Hash) _suiteFor(ssi.SignatureScheme scheme, String? requested) {
  final (String suite, Hash digest) = switch (scheme) {
    ssi.SignatureScheme.ed25519 => ('eddsa-jcs-2022', sha256),
    ssi.SignatureScheme.ecdsa_p256_sha256 => ('ecdsa-jcs-2019', sha256),
    ssi.SignatureScheme.ecdsa_p384_sha384 => ('ecdsa-jcs-2019', sha384),
    _ => throw SignException(
        SignFailureKind.unsupportedKey,
        'no supported JCS cryptosuite for signature scheme ${scheme.name}',
      ),
  };
  if (requested != null && requested != suite) {
    throw SignException(
      SignFailureKind.unsupportedKey,
      'a ${scheme.name} key cannot produce $requested; it produces $suite',
    );
  }
  return (suite, digest);
}
