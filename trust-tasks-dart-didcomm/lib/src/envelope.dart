import 'dart:convert';

import 'package:didcomm/didcomm.dart';
import 'package:ssi/ssi.dart';
import 'package:trust_tasks/trust_tasks.dart';

import 'forward.dart';

// One `urn:uuid:` generator for the whole Dart family, in the core (#1118).
// Re-exported so this package keeps naming it; the element is the core's, so
// importing both packages is not an ambiguity.
export 'package:trust_tasks/trust_tasks.dart' show newUrnUuid;

/// The binding's stable identifier (`bindings/didcomm/0.2` §1).
const String bindingUri = _bindingUri;

// Named privately as well, because [DidcommTransport.bindingUri] shadows the
// public constant inside that class.
const String _bindingUri = 'https://trusttasks.org/binding/didcomm/0.2';

/// The DIDComm message `type` that carries a Trust Task document (§1). It did
/// not change with the binding's `0.1` → `0.2` minor; only the binding
/// identifier did.
const String envelopeType =
    'https://trusttasks.org/binding/didcomm/0.1/envelope';

/// The wrappings that authenticate a sender: authcrypt, optionally signed
/// inside, optionally anoncrypted outside for a mediator. Anoncrypt alone,
/// signed-only and plaintext are refused (§2, §4).
const List<MessageWrappingType> authenticatedWrappings = [
  MessageWrappingType.authcryptPlaintext,
  MessageWrappingType.authcryptSignPlaintext,
  MessageWrappingType.anoncryptAuthcryptPlaintext,
];

/// The [TransportHandler] for one DIDComm exchange: [peer] is the DID the
/// authcrypt authenticated, [local] the DID that unpacked it (§3).
///
/// On the receiving side it also carries the message's [deliveryId] (§2.1),
/// beside the parties: never in the document, and never handed to the §7.2
/// pipeline — [deriveParties] does not read it, and the duplicate-execution
/// record is keyed on the document alone.
final class DidcommTransport implements TransportHandler {
  const DidcommTransport({this.local, this.peer, this.deliveryId});

  final String? local;
  final String? peer;

  /// The `delivery_id` header the message carried: the producer's request
  /// for an end-to-end delivery receipt (§2.1). Null when it requested none,
  /// or sent a header that is not a string of 1 to [maxDeliveryIdLength]
  /// characters — such a header is dropped, not refused, so the document is
  /// still processed and only the receipt is lost.
  final String? deliveryId;

  @override
  String get bindingUri => _bindingUri;

  @override
  TransportContext deriveParties() =>
      TransportContext(issuer: peer, recipient: local);

  /// The [`messaging/receipt`](https://trusttasks.org/spec/messaging/receipt/0.1)
  /// 0.1 document answering this message's [deliveryId], as JSON, or null
  /// when the message requested no receipt (or the parties are not known).
  ///
  /// `payload.confirms` is the delivery id exactly as received, `issuer` the
  /// local DID, `recipient` the authenticated sender, and `issuedAt` [clock]'s
  /// whole-second UTC instant. [id] is the receipt's own document id (for
  /// example [newUrnUuid]).
  ///
  /// Building it is all this does: send it with [packTrustTask] to [peer], and
  /// **without** a `deliveryId` — a receipt must not request a receipt
  /// (§2.1 item 3). When to send it is `messaging/receipt`'s: once the
  /// delivery layer durably holds the message, whatever the pipeline answers.
  Map<String, dynamic>? deliveryReceipt(
    String id, {
    Clock clock = systemClock,
  }) {
    final confirms = deliveryId;
    final issuer = local;
    final recipient = peer;
    if (confirms == null || issuer == null || recipient == null) return null;
    return <String, dynamic>{
      'id': id,
      'type': receiptType,
      'issuer': issuer,
      'recipient': recipient,
      'issuedAt': clock(),
      'payload': <String, dynamic>{'confirms': confirms},
    };
  }
}

/// The DIDComm header carrying a delivery id (§2.1).
const String deliveryIdHeader = 'delivery_id';

/// The longest delivery id the binding allows, in characters — Unicode scalar
/// values (Dart's `runes`), as JSON Schema's `maxLength` counts them, not
/// UTF-16 code units (§2.1: a string of 1 to 256 characters).
const int maxDeliveryIdLength = 256;

/// The Type URI of the `messaging/receipt` 0.1 Trust Task: the delivery
/// receipt a `delivery_id` header requests (§2.1).
const String receiptType = 'https://trusttasks.org/spec/messaging/receipt/0.1';

/// Whether [id] is a delivery id the binding allows: a string of 1 to
/// [maxDeliveryIdLength] characters, counted as Unicode scalar values.
bool isValidDeliveryId(Object? id) {
  if (id is! String) return false;
  final length = id.runes.length;
  return length >= 1 && length <= maxDeliveryIdLength;
}

/// The delivery id a received header carries, if the binding allows it;
/// anything else is dropped (§2.1).
String? _receivedDeliveryId(Object? header) =>
    isValidDeliveryId(header) ? header! as String : null;

/// Why an envelope was refused before a document could be produced.
///
/// Except for [invalidBody], none of these reach the framework pipeline, and
/// none can be answered with a `trust-task-error`: there is no authenticated
/// sender to address one to (§4, `errored`).
enum EnvelopeFailure {
  /// Not a DIDComm message this agent can open: not JSON, not a JWE, or
  /// decryption failed.
  undecryptable,

  /// Anoncrypt, signed-only or plaintext: no authenticated sender (§4).
  unauthenticatedSender,

  /// The authcrypt `skid` carries no `#fragment`, so it names no key.
  unqualifiedSenderKid,

  /// The sender is not on the allowlist. Refused before decryption, so an
  /// unlisted sender's DID is never resolved.
  senderNotAllowed,

  /// The DIDComm `type` is not [envelopeType] (§2 item 2).
  wrongEnvelopeType,

  /// The body is not a Trust Task document. The sender *is* authenticated here,
  /// so [EnvelopeException.sender] is set and a caller may answer with
  /// `malformedRequest` (§4).
  invalidBody,
}

/// An envelope refused by [unpackTrustTask].
final class EnvelopeException implements Exception {
  const EnvelopeException(this.failure, this.detail, {this.sender});

  final EnvelopeFailure failure;

  /// For logs. It can name DIDs; do not send it to the peer.
  final String detail;

  /// The authenticated sender, where authentication got that far.
  final String? sender;

  @override
  String toString() => 'EnvelopeException($failure): $detail';
}

/// A Trust Task document taken out of an authcrypt envelope.
final class UnpackedTrustTask {
  const UnpackedTrustTask({
    required this.document,
    required this.transport,
    required this.message,
  });

  /// The Trust Task document, as JSON — exactly as the sender serialised it,
  /// which is what a proof over it was computed on.
  final Map<String, dynamic> document;

  /// The authenticated sender and the unpacking recipient.
  final DidcommTransport transport;

  /// The DIDComm message that carried it, for its headers.
  final PlainTextMessage message;

  /// The message's `delivery_id` header, when the producer requested a
  /// delivery receipt (§2.1): [DidcommTransport.deliveryId]. Build the
  /// receipt with [DidcommTransport.deliveryReceipt].
  String? get deliveryId => transport.deliveryId;
}

/// Pack [document] into an authcrypt envelope from [sender] to [recipient]
/// (§2), returning the JWE as JSON.
///
/// `thid` is set from the document's `threadId`, falling back to its `id`, and
/// `pthid` from `parentThreadId` — the headers follow the members, never the
/// reverse (§3.1). The sender's key-agreement key is the first one whose curve
/// the recipient also has.
///
/// [deliveryId] adds a `delivery_id` header, which requests an end-to-end
/// delivery receipt from the consumer (§2.1): a `messaging/receipt` document
/// whose `confirms` is this id. It must be 1 to [maxDeliveryIdLength]
/// characters ([ArgumentError] otherwise), unique among the producer's
/// deliveries to this recipient, not derived from the content, and kept on a
/// retry of the same delivery. It never goes into `thid`.
///
/// [route] wraps the envelope in a Routing Protocol 2.0 `forward` for each
/// mediator in front of the recipient ([wrapForward]), the innermost naming
/// [recipient]'s DID as `next`. The result is then what is sent to the first
/// hop. Without one the envelope goes to the recipient as is.
Future<Map<String, dynamic>> packTrustTask(
  Map<String, dynamic> document, {
  required DidManager sender,
  required DidDocument recipient,
  String? deliveryId,
  Route? route,
}) async {
  if (deliveryId != null && !isValidDeliveryId(deliveryId)) {
    throw ArgumentError.value(
      deliveryId,
      'deliveryId',
      'a delivery id is 1 to $maxDeliveryIdLength characters '
          '(got ${deliveryId.runes.length})',
    );
  }
  final senderDoc = await sender.getDidDocument();
  final keyIds =
      senderDoc.matchKeysInKeyAgreement(otherDidDocuments: [recipient]);
  if (keyIds.isEmpty) {
    throw ArgumentError.value(
      recipient.id,
      'recipient',
      'shares no key-agreement curve with ${senderDoc.id}',
    );
  }
  final id = document['id'];
  final threadId = document['threadId'] ?? id;
  final parentThreadId = document['parentThreadId'];

  final message = PlainTextMessage(
    id: _uuid(),
    type: Uri.parse(envelopeType),
    from: senderDoc.id,
    to: [recipient.id],
    threadId: threadId is String ? threadId : null,
    parentThreadId: parentThreadId is String ? parentThreadId : null,
    createdTime: DateTime.now().toUtc(),
    body: document,
  );
  if (deliveryId != null) message[deliveryIdHeader] = deliveryId;

  final encrypted = await EncryptedMessage.packWithAuthentication(
    message,
    keyPair: await sender.getKeyPairByDidKeyId(keyIds.first),
    didKeyId: keyIds.first,
    recipientDidDocuments: [recipient],
  );
  final packed = jsonDecode(jsonEncode(encrypted)) as Map<String, dynamic>;
  if (route == null) return packed;
  return wrapForward(packed, next: recipient.id, route: route);
}

/// The sender DID an authcrypt envelope *claims*, read from its protected
/// header without decrypting anything. Unauthenticated until the envelope is
/// opened — use it only to decide whether to open it.
String? advertisedSender(Map<String, dynamic> envelope) {
  try {
    final header = jsonDecode(
      utf8.decode(
        base64Url.decode(base64Url.normalize(envelope['protected'] as String)),
      ),
    ) as Map<String, dynamic>;
    final skid = header['skid'];
    if (skid is! String || !skid.contains('#')) return null;
    return skid.substring(0, skid.indexOf('#'));
  } on Object {
    return null;
  }
}

/// Open an authcrypt envelope addressed to [recipient] and take out the Trust
/// Task document (§2 consumer items 1–3, and §3.1's thread check is left to
/// the pipeline, which can answer it).
///
/// With [allowedSenders], an envelope whose `skid` names anyone else is refused
/// **before** decryption: opening it means resolving the sender's DID, which
/// for `did:web` is a fetch from a host the sender picked.
///
/// Throws [EnvelopeException].
Future<UnpackedTrustTask> unpackTrustTask(
  Map<String, dynamic> envelope, {
  required DidManager recipient,
  Set<String>? allowedSenders,
}) async {
  if (allowedSenders != null) {
    final claimed = advertisedSender(envelope);
    if (claimed == null) {
      throw const EnvelopeException(
        EnvelopeFailure.unauthenticatedSender,
        'no authcrypt skid to check against the allowlist',
      );
    }
    if (!allowedSenders.contains(claimed)) {
      throw EnvelopeException(
        EnvelopeFailure.senderNotAllowed,
        'sender $claimed is not on this consumer\'s allowlist',
      );
    }
  }

  // didcomm resolves the authcrypt `skid` before it decrypts anything, and
  // ssi's base58 decoding of a did:key costs the square of its length, so an
  // over-long sender key id is refused before didcomm sees it.
  final skidError = _senderKidBound(envelope);
  if (skidError != null) {
    throw EnvelopeException(EnvelopeFailure.undecryptable, skidError);
  }

  List<DidcommMessage> layers = const [];
  final PlainTextMessage message;
  try {
    // Every wrapping is let through here and judged below from the layers
    // actually found, rather than by reading didcomm's error text.
    message = await DidcommMessage.unpackToPlainTextMessage(
      message: envelope,
      recipientDidManager: recipient,
      expectedMessageWrappingTypes: MessageWrappingType.values,
      onUnpacked: ({required foundMessages, required foundSigners}) {
        layers = foundMessages;
      },
    );
  } on Object catch (e) {
    // Not a DIDComm message, not for this recipient, a failed key unwrap or
    // AEAD tag, or a `from` / `to` that disagrees with the JWE's own headers.
    throw EnvelopeException(EnvelopeFailure.undecryptable, '$e');
  }

  final wrapping = MessageWrappingType.findFromMessages(layers);
  if (wrapping == null || !authenticatedWrappings.contains(wrapping)) {
    throw EnvelopeException(
      EnvelopeFailure.unauthenticatedSender,
      'wrapping ${wrapping?.name ?? 'unrecognised'} authenticates no sender',
    );
  }

  // The sender is the skid of the ECDH-1PU layer: the key whose public half
  // opened the key wrap. didcomm has already checked the message's `from`
  // against it.
  String? skid;
  for (final layer in layers) {
    if (layer is! EncryptedMessage) continue;
    final header = _protectedHeader(layer.protected);
    if (header?['alg'] is String &&
        (header!['alg'] as String).startsWith('ECDH-1PU')) {
      skid = header['skid'] as String?;
    }
  }
  if (skid == null) {
    throw const EnvelopeException(
      EnvelopeFailure.unauthenticatedSender,
      'no ECDH-1PU layer',
    );
  }
  final hash = skid.indexOf('#');
  if (hash <= 0) {
    // Never downgrade to "no sender": the pipeline would then trust the
    // in-band issuer with the transport cross-check skipped.
    throw EnvelopeException(
      EnvelopeFailure.unqualifiedSenderKid,
      'sender kid $skid carries no verification-method fragment',
    );
  }
  final sender = skid.substring(0, hash);
  if (allowedSenders != null && !allowedSenders.contains(sender)) {
    throw EnvelopeException(
      EnvelopeFailure.senderNotAllowed,
      'authenticated sender $sender is not on this consumer\'s allowlist',
    );
  }

  final local = (await recipient.getDidDocument()).id;
  return openTrustTaskMessage(message, sender: sender, local: local);
}

/// The Trust Task in a DIDComm message the caller has already decrypted: the
/// steps of [unpackTrustTask] after the envelope is open — the DIDComm `type`
/// (§2 item 2), a body with a Trust Task `id` and `type`, and the
/// `delivery_id` header (§2.1, dropped when the binding does not allow it).
///
/// For a caller that opens envelopes itself, such as a `MediatorClient`
/// delivery loop. [sender] must be the DID that **authcrypt authenticated**
/// (the `skid` of the ECDH-1PU layer, after decryption checked it), never a
/// `from` header or anything else the message merely claims: the pipeline
/// treats it as the transport-authenticated sender (§3). [local] is the DID
/// the message was decrypted for.
///
/// Throws [EnvelopeException] ([EnvelopeFailure.wrongEnvelopeType] or
/// [EnvelopeFailure.invalidBody], naming [sender]).
UnpackedTrustTask openTrustTaskMessage(
  PlainTextMessage message, {
  required String sender,
  required String local,
}) {
  if (message.type.toString() != envelopeType) {
    throw EnvelopeException(
      EnvelopeFailure.wrongEnvelopeType,
      'DIDComm type ${message.type}',
      sender: sender,
    );
  }
  final body = message.body;
  if (body == null || body['id'] is! String || body['type'] is! String) {
    throw EnvelopeException(
      EnvelopeFailure.invalidBody,
      'body is not a Trust Task document',
      sender: sender,
    );
  }

  return UnpackedTrustTask(
    document: body,
    transport: DidcommTransport(
      local: local,
      peer: sender,
      // §2.1: beside the parties, never in the document or the pipeline.
      deliveryId: _receivedDeliveryId(message[deliveryIdHeader]),
    ),
    message: message,
  );
}

/// §3.1: where a DIDComm thread header and its framework member are *both*
/// present they must agree. Returns the refusal, or null.
///
/// Scoped to both-present because DIDComm's `thid` defaults to the message `id`
/// and the framework's `threadId` to the document `id` — different identifier
/// spaces, so an unconditional comparison would refuse conforming exchanges.
RejectReason? checkThreadHeaders(
  PlainTextMessage message,
  Map<String, dynamic> document,
) {
  for (final (header, member, transport) in [
    ('thid', 'threadId', message.threadId),
    ('pthid', 'parentThreadId', message.parentThreadId),
  ]) {
    final inBand = document[member];
    if (transport != null && inBand is String && transport != inBand) {
      return RejectReason(
        code: StandardCode.malformedRequest,
        message: 'DIDComm $header disagrees with the document\'s $member '
            '(bindings/didcomm/0.2 §3.1)',
      );
    }
  }
  return null;
}

/// The longest sender key id (`skid`) [unpackTrustTask] passes on to be
/// resolved. Far longer than any `did:key`, `did:web`, `did:webvh` or
/// `did:peer` key id, while keeping what resolving one costs bounded.
const int _maxSenderKidChars = 4096;

/// The longest base58btc `did:key` multikey: 175 characters encode 128 bytes,
/// the bound the proof verifiers in every runtime apply too.
const int _maxDidKeyChars = 175;

/// Why the claimed sender key id in [envelope]'s protected header is too long
/// to resolve, or `null` when it is within bounds or absent.
String? _senderKidBound(Map<String, dynamic> envelope) {
  final protected = envelope['protected'];
  if (protected is! String) return null;
  final skid = _protectedHeader(protected)?['skid'];
  if (skid is! String) return null;
  if (skid.length > _maxSenderKidChars) {
    return 'sender kid is ${skid.length} characters, longer than the '
        '$_maxSenderKidChars accepted';
  }
  final hash = skid.indexOf('#');
  final did = hash < 0 ? skid : skid.substring(0, hash);
  if (did.startsWith('did:key:') &&
      did.length - 'did:key:'.length > _maxDidKeyChars + 1) {
    return 'sender did:key is longer than the $_maxDidKeyChars base58 '
        'characters a key needs';
  }
  return null;
}

Map<String, dynamic>? _protectedHeader(String protected) {
  try {
    return jsonDecode(
            utf8.decode(base64Url.decode(base64Url.normalize(protected))))
        as Map<String, dynamic>;
  } on Object {
    return null;
  }
}

/// A fresh UUID v4 for a DIDComm message `id`: the core's [newUrnUuid]
/// without its `urn:uuid:` prefix, so the family has one generator (#1118).
String _uuid() => newUrnUuid().substring('urn:uuid:'.length);
