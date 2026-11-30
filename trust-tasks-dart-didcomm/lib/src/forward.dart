import 'dart:convert';

import 'package:didcomm/didcomm.dart';
import 'package:ssi/ssi.dart';
import 'package:trust_tasks/trust_tasks.dart' show newUrnUuid;

/// The DIDComm v2.1 Routing Protocol 2.0 `forward` message type.
const String forwardType = 'https://didcomm.org/routing/2.0/forward';

/// One mediator on a [Route]: the key-agreement keys its `forward` layer is
/// anoncrypted to, and the name the hop before it gives it as `next`.
final class Hop {
  /// A hop sealed to [keys] — one recipient entry each, at least one, all on
  /// one curve.
  const Hop(this.keys, {this.name});

  /// The keys the hop's layer is anoncrypted to, as resolved verification
  /// methods: a routing key (a DID URL, as a service's `routingKeys` lists
  /// it) resolved to its key, or a mediator DID's key-agreement keys.
  final List<VerificationMethod> keys;

  /// What the forward for the previous hop names as `next` to reach this one.
  /// Unused on the first hop, which the sender delivers to itself. Null means:
  /// the key id of the hop's only key, or, for a hop with several keys, the
  /// DID they all belong to. Set it when neither is what the previous mediator
  /// knows the hop by.
  final String? name;

  /// [name], or what it defaults to. Throws [ArgumentError] for several keys
  /// of different DIDs and no [name].
  String _next() {
    final explicit = name;
    if (explicit != null) return explicit;
    final kids = keys.map((k) => k.didKeyId).toList();
    if (kids.length == 1) return kids.single;
    final did = _bareDid(kids.first);
    if (kids.any((kid) => _bareDid(kid) != did)) {
      throw ArgumentError(
        'keys of different DIDs and no name: set Hop.name to what the '
        'previous mediator knows this hop by',
      );
    }
    return did;
  }
}

/// How a message reaches a recipient whose DIDComm service endpoint is behind
/// one or more mediators (DIDComm v2.1 Routing Protocol 2.0). [hops] are in
/// the order of the service's `routingKeys`: `hops.first` is the mediator the
/// sender delivers to, whose layer is the outermost; the last hop forwards to
/// the recipient itself.
final class Route {
  const Route(this.hops);

  final List<Hop> hops;
}

/// The [Route] for a DIDComm service's `routingKeys`, in the order the service
/// lists them: one hop per key, each named by its key id. Resolving the keys
/// (a routing key is a DID URL) is the caller's.
Route routeVia(List<VerificationMethod> routingKeys) => Route([
      for (final key in routingKeys) Hop([key])
    ]);

/// Wrap an encrypted DIDComm message ([packed], a JWE in JSON serialisation —
/// the output of [packTrustTask], or of a previous [wrapForward]) for
/// [route] (DIDComm v2.1, "Sender Process to Enable Forwarding"). [next] is
/// the final recipient's DID.
///
/// Working from the last hop to the first, each layer is a `forward` message
/// `{id, type, body: {next}, attachments: [{data: {json: <layer>}}]}` — the
/// layer inside embedded as a JSON object, as affinidi's `wrap_in_forward`,
/// didcomm-rust and `trust-tasks-go` write it, with no `from` (the layer is
/// anoncrypted) and no `to` (the mediator is addressed by the key the layer
/// is sealed to) — anoncrypted (`ECDH-ES+A256KW`, `A256CBC-HS512`) to the
/// hop's keys. Its `next` is [next] for the last hop and the following hop's
/// [Hop.name] otherwise.
///
/// Forwarding hides nothing from the recipient and adds nothing the recipient
/// checks: each mediator opens only its own layer, and the authcrypt envelope
/// inside reaches the recipient unchanged.
///
/// Throws [ArgumentError] for an empty route, a hop with no keys, keys of
/// mixed or unsupported curves, a key named twice in one hop, or [packed]
/// that is not a JWE.
Future<Map<String, dynamic>> wrapForward(
  Map<String, dynamic> packed, {
  required String next,
  required Route route,
}) async {
  if (route.hops.isEmpty) {
    throw ArgumentError.value(route, 'route', 'needs at least one hop');
  }
  if (next.isEmpty) {
    throw ArgumentError.value(next, 'next', "needs the recipient's DID");
  }
  if (packed['protected'] is! String ||
      packed['ciphertext'] is! String ||
      packed['recipients'] is! List ||
      (packed['recipients'] as List).isEmpty) {
    throw ArgumentError.value(
      packed,
      'packed',
      'only an encrypted message (JWE JSON) can be forwarded',
    );
  }

  // Check every hop before sealing anything.
  final sealed = <(KeyType, List<DidDocument>)>[];
  final names = <String?>[];
  for (final (i, hop) in route.hops.indexed) {
    sealed.add(_recipients(hop, i));
    names.add(i == 0 ? null : hop._next());
  }

  var layer = packed;
  for (var i = route.hops.length - 1; i >= 0; i--) {
    final forward = _JsonMessage(<String, dynamic>{
      'id': newUrnUuid().substring('urn:uuid:'.length),
      'type': forwardType,
      'body': <String, dynamic>{
        'next': i == route.hops.length - 1 ? next : names[i + 1]!,
      },
      'attachments': [
        <String, dynamic>{
          'data': <String, dynamic>{'json': layer},
        },
      ],
    });
    final (keyType, documents) = sealed[i];
    final encrypted = await EncryptedMessage.pack(
      forward,
      keyType: keyType,
      recipientDidDocuments: documents,
      keyWrappingAlgorithm: KeyWrappingAlgorithm.ecdhEs,
      encryptionAlgorithm: EncryptionAlgorithm.a256cbc,
    );
    layer = jsonDecode(jsonEncode(encrypted)) as Map<String, dynamic>;
  }
  return layer;
}

/// The key type `package:didcomm` seals a hop's layer with, and one
/// single-key DID document per hop key — so each key gets its own recipient
/// entry, whatever DID it belongs to.
(KeyType, List<DidDocument>) _recipients(Hop hop, int index) {
  if (hop.keys.isEmpty) {
    throw ArgumentError('route hop $index has no keys');
  }
  KeyType? keyType;
  final seen = <String>{};
  final documents = <DidDocument>[];
  for (final key in hop.keys) {
    final kid = key.didKeyId;
    if (!kid.contains('#')) {
      throw ArgumentError('route hop $index: key id $kid is not a DID URL');
    }
    if (!seen.add(kid)) {
      throw ArgumentError('route hop $index: key $kid is named twice');
    }
    final jwk = key.asJwk().toJson();
    final type = _keyTypeForCurve[jwk['crv']];
    if (type == null) {
      throw ArgumentError(
        'route hop $index: key $kid is not a key-agreement key '
        '(curve ${jwk['crv']})',
      );
    }
    if (keyType != null && keyType != type) {
      throw ArgumentError('route hop $index: keys on different curves');
    }
    keyType = type;
    final did = _bareDid(kid);
    documents.add(DidDocument.fromJson(<String, dynamic>{
      '@context': ['https://www.w3.org/ns/did/v1'],
      'id': did,
      'verificationMethod': [
        <String, dynamic>{
          'id': kid,
          'type': 'JsonWebKey2020',
          'controller': did,
          'publicKeyJwk': jwk,
        },
      ],
      'keyAgreement': [kid],
    }));
  }
  return (keyType!, documents);
}

/// The `package:didcomm` key type for each key-agreement curve: X25519 rides
/// on `ed25519`, which the package converts for key agreement.
const Map<String, KeyType> _keyTypeForCurve = {
  'X25519': KeyType.ed25519,
  'P-256': KeyType.p256,
  'P-384': KeyType.p384,
  'P-521': KeyType.p521,
  'secp256k1': KeyType.secp256k1,
};

String _bareDid(String kid) {
  final hash = kid.indexOf('#');
  return hash < 0 ? kid : kid.substring(0, hash);
}

/// A plaintext DIDComm message written exactly as [json]: `package:didcomm`'s
/// `ForwardMessage` would add a `to` and write the attachment's `json` as a
/// string, where the forward every other implementation reads embeds it as an
/// object.
final class _JsonMessage extends DidcommMessage {
  _JsonMessage(this.json);

  final Map<String, dynamic> json;

  @override
  Map<String, dynamic> toJson() => json;
}
