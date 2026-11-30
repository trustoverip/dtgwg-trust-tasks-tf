// The shared vectors' parties are did:example identities holding raw X25519
// keys, which ssi can neither generate from a seed nor resolve. These helpers
// give package:didcomm what it asks of a party — a DID document, and a key
// pair per key id — and, for the opening side, an authcrypt decryption that
// takes the sender's key from the vector rather than from ssi's resolver.
//
// ignore_for_file: implementation_imports

import 'dart:convert';
import 'dart:typed_data';

import 'package:crypto_keys_plus/crypto_keys.dart' as ck;
import 'package:didcomm/didcomm.dart';
import 'package:didcomm/src/common/crypto.dart' show createSymmetricEncrypter;
import 'package:didcomm/src/ecdh/ecdh.dart';
import 'package:ssi/ssi.dart' hide Jwk;
import 'package:x25519/x25519.dart' as x25519;

Uint8List unhex(String hex) => Uint8List.fromList([
      for (var i = 0; i < hex.length; i += 2)
        int.parse(hex.substring(i, i + 2), radix: 16),
    ]);

String hexOf(List<int> bytes) =>
    bytes.map((b) => b.toRadixString(16).padLeft(2, '0')).join();

String _b64(List<int> bytes) => base64Url.encode(bytes).replaceAll('=', '');

/// The X25519 public key of [private].
Uint8List x25519Public(Uint8List private) =>
    Uint8List.fromList(x25519.X25519(private, x25519.basePoint));

/// A JsonWebKey2020 X25519 verification method.
VerificationMethod x25519Method(String kid, Uint8List public) {
  final did = kid.substring(0, kid.indexOf('#'));
  return DidDocument.fromJson(_document(did, {kid: public}))
      .keyAgreement
      .single;
}

Map<String, dynamic> _document(String did, Map<String, Uint8List> keys) =>
    <String, dynamic>{
      '@context': ['https://www.w3.org/ns/did/v1'],
      'id': did,
      'verificationMethod': [
        for (final MapEntry(key: kid, value: public) in keys.entries)
          <String, dynamic>{
            'id': kid,
            'type': 'JsonWebKey2020',
            'controller': did,
            'publicKeyJwk': {'kty': 'OKP', 'crv': 'X25519', 'x': _b64(public)},
          },
      ],
      'keyAgreement': keys.keys.toList(),
    };

/// A DID holding fixed X25519 private keys, one per key id.
final class FixedX25519Party implements DidManager {
  FixedX25519Party(this.did, Map<String, Uint8List> privateKeys)
      : _keys = privateKeys;

  /// [did] with the single key [kid].
  factory FixedX25519Party.single(String kid, Uint8List private) =>
      FixedX25519Party(kid.substring(0, kid.indexOf('#')), {kid: private});

  final String did;
  final Map<String, Uint8List> _keys;

  DidDocument get document => DidDocument.fromJson(_document(did, {
        for (final MapEntry(key: kid, value: private) in _keys.entries)
          kid: x25519Public(private),
      }));

  @override
  Future<DidDocument> getDidDocument() async => document;

  @override
  Future<String?> getWalletKeyId(String verificationMethodId) async =>
      _keys.containsKey(verificationMethodId) ? verificationMethodId : null;

  @override
  String getKeyIdFromId(String id) => id;

  @override
  Future<KeyPair> getKeyPair(String walletKeyId) async =>
      _X25519KeyPair(walletKeyId, _keys[walletKeyId]!);

  @override
  dynamic noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}

/// An X25519 key pair for ECDH only. Its public key is typed `ed25519`, which
/// is how package:didcomm selects the X25519 curve.
final class _X25519KeyPair implements KeyPair {
  _X25519KeyPair(this.id, this._private);

  @override
  final String id;
  final Uint8List _private;

  @override
  PublicKey get publicKey =>
      PublicKey(id, x25519Public(_private), KeyType.ed25519);

  @override
  Future<Uint8List> computeEcdhSecret(Uint8List publicKey) async =>
      Uint8List.fromList(x25519.X25519(_private, publicKey));

  @override
  dynamic noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}

/// Decrypt the authcrypt [jwe] as [recipientKid] of [recipient], with the
/// sender's X25519 key [senderPublic] given rather than resolved, and return
/// the plaintext DIDComm message as JSON. Checks that the `skid` is
/// [senderKid]: the ECDH-1PU unwrap with [senderPublic] is what authenticates
/// it.
Future<Map<String, dynamic>> openAuthcryptFromKnownSender(
  Map<String, dynamic> jwe, {
  required FixedX25519Party recipient,
  required String recipientKid,
  required String senderKid,
  required Uint8List senderPublic,
}) async {
  final message = EncryptedMessage.fromJson(jwe);
  final header = const JweHeaderConverter().fromJson(message.protected);
  if (header.keyWrappingAlgorithm != KeyWrappingAlgorithm.ecdh1Pu) {
    throw StateError('not authcrypt: ${header.keyWrappingAlgorithm}');
  }
  if (header.subjectKeyId != senderKid) {
    throw StateError('skid ${header.subjectKeyId}, expected $senderKid');
  }
  final self =
      message.recipients.firstWhere((r) => r.header.keyId == recipientKid);
  final cek = await Ecdh.decrypt(
    self.encryptedKey,
    self: self,
    jweHeader: header,
    recipientDidManager: recipient,
    authenticationTag: message.authenticationTag,
    senderJwk: Jwk.fromJson(
      {'kty': 'OKP', 'crv': 'X25519', 'x': _b64(senderPublic)},
    ),
  );
  final plaintext = createSymmetricEncrypter(
    header.encryptionAlgorithm,
    ck.SymmetricKey(keyValue: cek),
  ).decrypt(ck.EncryptionResult(
    message.cipherText,
    initializationVector: message.initializationVector,
    authenticationTag: message.authenticationTag,
    additionalAuthenticatedData: ascii.encode(message.protected),
  ));
  return jsonDecode(utf8.decode(plaintext)) as Map<String, dynamic>;
}
