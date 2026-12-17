// Proof sets (SPEC §4.7.4): an issuer with two keys signs one document with
// both, and the verifier checks every member, all or nothing, with the
// published-algorithm rule as an opt-in policy.
import 'dart:convert';
import 'dart:typed_data';

import 'package:ssi/ssi.dart' as ssi;
import 'package:test/test.dart';
import 'package:trust_tasks/trust_tasks.dart' show ProofIndeterminateException;
import 'package:trust_tasks_proof/trust_tasks_proof.dart';

import 'support/sign.dart';

const did = 'did:web:issuer.example';

Map<String, dynamic> grant() => {
      'id': 'urn:uuid:9b2c1e34-0000-4000-8000-000000000003',
      'type': 'https://trusttasks.org/spec/acl/grant/0.1',
      'issuer': did,
      'recipient': 'did:web:maintainer.example',
      'issuedAt': '2026-01-01T00:00:00Z',
      'payload': {
        'entry': {'subject': 'did:web:alice.example', 'role': 'admin'},
      },
    };

String multibaseOf(TestIdentity id) =>
    (ssi.DidKey.resolve(id.did).verificationMethod.first as dynamic)
        .publicKeyMultibase as String;

/// An ML-DSA-65 Multikey (multicodec 0x1211, base64url). The key is never
/// used to verify: the rule reads only its type.
final mldsa65Multibase = 'u${base64Url.encode(Uint8List.fromList([
          0x91,
          0x24,
          ...List.filled(1952, 7),
        ])).replaceAll('=', '')}';

void main() {
  final ed = TestIdentity.ed25519(1);
  final p256 = TestIdentity.p256(2);

  Map<String, dynamic> method(String id, String multibase) => {
        'id': id,
        'type': 'Multikey',
        'controller': did,
        'publicKeyMultibase': multibase,
      };

  Map<String, dynamic> didDocument({List<String> pqUnder = const []}) => {
        '@context': [
          'https://www.w3.org/ns/did/v1',
          'https://w3id.org/security/multikey/v1',
        ],
        'id': did,
        'verificationMethod': [
          method('$did#ed', multibaseOf(ed)),
          method('$did#p256', multibaseOf(p256)),
          method('$did#pq', mldsa65Multibase),
        ],
        'authentication': [
          '$did#ed',
          '$did#p256',
          if (pqUnder.contains('authentication')) '#pq',
        ],
        'assertionMethod': [
          '$did#ed',
          if (pqUnder.contains('assertionMethod')) '#pq',
        ],
      };

  DataIntegrityProofVerifier verifierFor(
    Map<String, dynamic> document, {
    bool rule = false,
  }) =>
      DataIntegrityProofVerifier.withResolver(
        _Fixed(document),
        publishedAlgorithmRule: rule,
      );

  Future<Map<String, dynamic>> member(
    TestIdentity id,
    String fragment, {
    String purpose = 'authentication',
    Map<String, dynamic> extra = const {},
  }) async =>
      (await id.sign(
        grant(),
        proofPurpose: purpose,
        verificationMethod: '$did#$fragment',
        extra: extra,
      ))['proof'] as Map<String, dynamic>;

  Future<Map<String, dynamic>> hybrid() async => {
        ...grant(),
        'proof': [await member(ed, 'ed'), await member(p256, 'p256')],
      };

  test('a set by two of the issuer\'s keys verifies', () async {
    final result = await verifierFor(didDocument()).verifyDetailed(
      await hybrid(),
    );
    expect(result.isValid, isTrue, reason: '$result');
  });

  test('one failing or unsupported member fails the document', () async {
    for (final index in [0, 1]) {
      final tampered = await hybrid();
      (tampered['proof'] as List)[index]['created'] = '2026-01-01T00:00:00Z';
      expect(
        (await verifierFor(didDocument()).verifyDetailed(tampered)).isValid,
        isFalse,
      );
      final unsupported = await hybrid();
      (unsupported['proof'] as List)[index]['cryptosuite'] = 'mldsa65-jcs-2024';
      expect(
        (await verifierFor(didDocument()).verifyDetailed(unsupported)).failure,
        ProofFailureKind.unsupportedCryptosuite,
      );
    }
  });

  test('structural rules', () async {
    final m = await member(ed, 'ed');
    expect(DataIntegrityProofVerifier.proofSetError([]), contains('empty'));
    expect(
        DataIntegrityProofVerifier.proofSetError([m, 'z']), contains('object'));
    expect(
      DataIntegrityProofVerifier.proofSetError([
        m,
        {...m, 'previousProof': 'urn:uuid:p1'},
      ]),
      contains('previousProof'),
    );
    final mixed = {
      ...grant(),
      'proof': [m, await member(p256, 'p256', purpose: 'assertionMethod')],
    };
    final result = await verifierFor(didDocument()).verifyDetailed(mixed);
    expect(result.failure, ProofFailureKind.malformedProof);
    expect(result.detail, contains('proofPurpose'));
  });

  test('a member by another DID is issuerMismatch', () async {
    final doc = await hybrid();
    (doc['proof'] as List)[1]['verificationMethod'] = 'did:web:other.example#k';
    expect(
      (await verifierFor(didDocument()).verifyDetailed(doc)).failure,
      ProofFailureKind.issuerMismatch,
    );
  });

  group('published-algorithm rule', () {
    test('a quantum-resistant key under the proof\'s relationship binds it',
        () async {
      final result = await verifierFor(
        didDocument(pqUnder: ['authentication']),
        rule: true,
      ).verifyDetailed(await hybrid());
      expect(result.isValid, isFalse);
      expect(result.detail, contains('published-algorithm'));
    });

    test('one listed only under another relationship does not', () async {
      final result = await verifierFor(
        didDocument(pqUnder: ['assertionMethod']),
        rule: true,
      ).verifyDetailed(await hybrid());
      expect(result.isValid, isTrue, reason: '$result');
    });

    test('off by default', () async {
      final result = await verifierFor(
        didDocument(pqUnder: ['authentication']),
      ).verifyDetailed(await hybrid());
      expect(result.isValid, isTrue, reason: '$result');
    });

    test('lists only quantum-resistant keys the issuer controls', () {
      final doc = ssi.DidDocument.fromJson(
        didDocument(pqUnder: ['authentication']),
      );
      expect(
        DataIntegrityProofVerifier.quantumResistantMethods(
            doc, did, 'authentication'),
        {'$did#pq'},
      );
      expect(
        DataIntegrityProofVerifier.quantumResistantMethods(
            doc, did, 'assertionMethod'),
        isEmpty,
      );
    });
  });

  test('an unobtainable key is indeterminate', () async {
    final verifier = DataIntegrityProofVerifier.withResolver(_Unreachable());
    final doc = await hybrid();
    final result = await verifier.verifyDetailed(doc);
    expect(result.isIndeterminate, isTrue, reason: '$result');
    expect(
      () => verifier.verify(doc),
      throwsA(isA<ProofIndeterminateException>()),
    );
  });

  test('signTrustTaskSet signs one member per signer', () async {
    final signer = ed.signer;
    final signed = await signTrustTaskSet(
      {...grant(), 'issuer': signer.did},
      [signer, signer],
    );
    expect(signed['proof'], hasLength(2));
    expect(
      await DataIntegrityProofVerifier.forDidKey().verify(signed),
      isTrue,
    );
    expect(() => signTrustTaskSet(grant(), []), throwsArgumentError);
  });
}

final class _Fixed implements ssi.DidResolver {
  _Fixed(this.document);

  final Map<String, dynamic> document;

  @override
  Future<ssi.DidDocument> resolveDid(String did) async =>
      ssi.DidDocument.fromJson(document);
}

final class _Unreachable implements ssi.DidResolver {
  @override
  Future<ssi.DidDocument> resolveDid(String did) async =>
      throw StateError('$did did not resolve');
}
