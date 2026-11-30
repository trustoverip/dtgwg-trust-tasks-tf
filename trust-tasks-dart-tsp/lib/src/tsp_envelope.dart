import 'dart:convert';
import 'dart:typed_data';

import 'envelope.dart' show TspEnvelopeException, TspFailure, envelopeType;

/// The longest delivery id the binding allows, in characters — Unicode scalar
/// values (`String.runes`), as JSON Schema's `maxLength` counts them, not UTF-8
/// bytes or UTF-16 code units (binding `tsp/0.3` §2.1: a `deliveryId` is a
/// string of 1 to 256 characters). 256 emoji are 512 UTF-16 code units and
/// still allowed.
const int maxDeliveryIdLength = 256;

/// Whether [id] is a delivery id the binding allows: 1 to
/// [maxDeliveryIdLength] characters.
bool _deliveryIdLengthOk(String id) {
  final length = id.runes.length;
  return length >= 1 && length <= maxDeliveryIdLength;
}

/// A delivery id the binding does not allow: not 1 to [maxDeliveryIdLength]
/// characters. Thrown by [TspEnvelope.withDeliveryId] and
/// `TspTransport.withDeliveryId`.
final class InvalidDeliveryIdException implements Exception {
  InvalidDeliveryIdException._(String refused) : length = refused.runes.length;

  /// The refused id's length, in characters (Unicode scalar values).
  final int length;

  @override
  String toString() =>
      'InvalidDeliveryIdException: a delivery id is 1 to '
      '$maxDeliveryIdLength characters (got $length)';
}

/// Check [deliveryId] for a producer, throwing [InvalidDeliveryIdException]
/// when the binding does not allow it. Internal.
String checkDeliveryId(String deliveryId) {
  if (!_deliveryIdLengthOk(deliveryId)) {
    throw InvalidDeliveryIdException._(deliveryId);
  }
  return deliveryId;
}

/// The binding envelope object (binding `tsp/0.3` §2): the TSP message
/// payload, `{"type": envelopeType, "document": <the Trust Task document>}`,
/// plus — §2.1 — an optional `deliveryId` requesting an end-to-end delivery
/// receipt.
///
/// What [packTrustTask] seals and [unpackTrustTask] opens, without the seal:
/// for an application whose own TSP stack seals and opens the message, and
/// the way to send a `deliveryId` ([withDeliveryId], then `packEnvelope`).
/// Its `type` is always [envelopeType]. Without a delivery id it is the
/// envelope [packTrustTask] seals, byte for byte.
///
/// ```dart
/// final envelope = TspEnvelope(doc).withDeliveryId(deliveryId);
/// final wire = await packEnvelope(envelope, sender: alice, receiver: bob);
/// ```
final class TspEnvelope {
  /// Wrap a Trust Task document, as JSON, unchanged. Nothing about it is
  /// checked.
  TspEnvelope(Map<String, dynamic> document) : this._(document, null);

  const TspEnvelope._(this.document, this.deliveryId);

  /// Parse a TSP message payload — the plaintext the seal protected.
  ///
  /// Throws [TspEnvelopeException]: [TspFailure.invalidBody] when the payload
  /// is not UTF-8 JSON text whose value is an object (a leading byte order mark
  /// included), lacks a string `type` or an object `document`, or names
  /// `type`, `document` or `deliveryId` more than once; and
  /// [TspFailure.wrongEnvelopeType] when its `type` is not [envelopeType],
  /// compared exactly. The `document` is not checked further.
  ///
  /// A `deliveryId` is kept ([deliveryId]) when it is a string of 1 to
  /// [maxDeliveryIdLength] characters, and otherwise dropped, never refused:
  /// §2.1 keeps it out of the framework pipeline, so a bad one costs the
  /// producer its receipt, not the document. Other members are ignored (§2).
  factory TspEnvelope.fromBytes(List<int> payload) {
    // §2: the payload is a JSON *object*. A byte order mark is not JSON
    // whitespace, so it is refused here as Rust refuses it.
    final first = payload.firstWhere(
      (b) => b != 0x20 && b != 0x09 && b != 0x0a && b != 0x0d,
      orElse: () => -1,
    );
    if (first != 0x7b) throw _invalid('payload is not a JSON object');
    final String text;
    final Object? decoded;
    try {
      text = utf8.decode(payload);
      decoded = jsonDecode(text);
    } on FormatException {
      throw _invalid('payload is not JSON');
    }
    if (decoded is! Map<String, dynamic>) {
      throw _invalid('payload is not a JSON object');
    }
    // dart:convert keeps the last of a duplicated member without a word; the
    // binding's three members must each appear once, as serde refuses them.
    final seen = <String>{};
    for (final name in _topLevelNames(text)) {
      if (_members.contains(name) && !seen.add(name)) {
        throw _invalid('payload names `$name` twice');
      }
    }
    final type = decoded['type'];
    if (type is! String) throw _invalid('payload has no string `type`');
    if (!decoded.containsKey('document')) {
      throw _invalid('payload has no `document`');
    }
    if (type != envelopeType) {
      throw TspEnvelopeException(
        TspFailure.wrongEnvelopeType,
        'envelope type $type',
      );
    }
    final document = decoded['document'];
    if (document is! Map<String, dynamic>) {
      throw _invalid('envelope `document` is not a JSON object');
    }
    final deliveryId = decoded['deliveryId'];
    return TspEnvelope._(
      document,
      deliveryId is String && _deliveryIdLengthOk(deliveryId)
          ? deliveryId
          : null,
    );
  }

  static const _members = {'type', 'document', 'deliveryId'};

  static TspEnvelopeException _invalid(String detail) =>
      TspEnvelopeException(TspFailure.invalidBody, detail);

  /// The carried document, as received — what a proof is verified over.
  final Map<String, dynamic> document;

  /// The delivery id the producer requested a receipt with, if any (binding
  /// `tsp/0.3` §2.1).
  ///
  /// It is not the document `id`, not a `threadId`, and must not affect the
  /// framework pipeline or its duplicate-execution record.
  final String? deliveryId;

  /// Request an end-to-end delivery receipt (§2.1): a copy with `deliveryId`
  /// set, replacing any it had.
  ///
  /// The id is the producer's to choose under `messaging/receipt` — unique
  /// among its deliveries to this recipient, never reused for another
  /// recipient, not derived from the content, and kept on a retry of the same
  /// delivery. An envelope carrying a receipt must not have one. Throws
  /// [InvalidDeliveryIdException] when the id is not 1 to
  /// [maxDeliveryIdLength] characters.
  TspEnvelope withDeliveryId(String deliveryId) =>
      TspEnvelope._(document, checkDeliveryId(deliveryId));

  /// The envelope as JSON: `type`, `document`, and `deliveryId` only when one
  /// is set. Member order is not significant on the wire.
  Map<String, dynamic> toJson() => <String, dynamic>{
    'type': envelopeType,
    'document': document,
    'deliveryId': ?deliveryId,
  };

  /// The envelope's UTF-8 JSON text: the plaintext to hand to the TSP seal.
  Uint8List toBytes() => utf8.encode(jsonEncode(toJson()));
}

/// The top-level member names of [text], in order and with any duplicates.
/// [text] must be JSON text whose value is an object — `jsonDecode` has
/// already accepted it — so the scan only has to track nesting and strings.
List<String> _topLevelNames(String text) {
  final names = <String>[];
  var depth = 0;
  var expectName = false;
  var i = 0;
  while (i < text.length) {
    final c = text.codeUnitAt(i);
    if (c == 0x22) {
      final start = i++;
      while (true) {
        final d = text.codeUnitAt(i);
        if (d == 0x5c) {
          i += 2;
        } else if (d == 0x22) {
          break;
        } else {
          i++;
        }
      }
      i++;
      if (depth == 1 && expectName) {
        names.add(jsonDecode(text.substring(start, i)) as String);
        expectName = false;
      }
      continue;
    }
    if (c == 0x7b || c == 0x5b) {
      depth++;
      if (depth == 1) expectName = true;
    } else if (c == 0x7d || c == 0x5d) {
      depth--;
    } else if (c == 0x2c && depth == 1) {
      expectName = true;
    }
    i++;
  }
  return names;
}
