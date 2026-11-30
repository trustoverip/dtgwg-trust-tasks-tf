import 'dart:typed_data';

import 'package:affinidi_tsp/affinidi_tsp.dart';
import 'package:trust_tasks/trust_tasks.dart';

import 'tsp_envelope.dart';

// One `urn:uuid:` generator for the whole Dart family, in the core (#1118).
// Re-exported so this package keeps naming it; the element is the core's, so
// importing both packages is not an ambiguity.
export 'package:trust_tasks/trust_tasks.dart' show newUrnUuid;

/// The binding's stable identifier (`bindings/tsp/0.3` §1), which requires TSP
/// 1.0. The envelope `type` is still the `tsp/0.1` one.
const String bindingUri = _bindingUri;

// Named privately as well, because [TspTransport.bindingUri] shadows the public
// constant inside that class.
const String _bindingUri = 'https://trusttasks.org/binding/tsp/0.3';

/// The one TSP version this binding seals and opens: TSP 1.0 (`YTSP-BAA`),
/// through `affinidi_tsp` 0.2. A message in a MAJOR other than 1 — the drafts
/// Rev 3 (`YTSP-AAC`) and Rev 2 (`YTSP-AAB`) — is refused
/// [TspFailure.unsupportedTspVersion]; an unknown 1.x MINOR is not a version
/// refusal (TSP 1.0 §3.1).
const String tspVersion = '1.0';

/// The `type` member of the envelope object a TSP message carries (§1, §2). A
/// TSP VID is a framework VID, so — unlike DIDComm — no identifier is
/// transformed on the way in or out.
const String envelopeType = 'https://trusttasks.org/binding/tsp/0.1/envelope';

/// Type URI of the `messaging/receipt` 0.1 Trust Task: the delivery receipt a
/// `deliveryId` requests (binding `tsp/0.3` §2.1).
const String receiptType = 'https://trusttasks.org/spec/messaging/receipt/0.1';

/// The [TransportHandler] for one TSP exchange: [peer] is the VID TSP
/// authenticated as the sender, [local] the VID that opened the message (§3).
///
/// It also carries the envelope's [deliveryId] (§2.1), when the producer
/// requested a delivery receipt, and builds the receipt ([deliveryReceipt]).
/// The delivery id is never handed to the framework pipeline: [deriveParties]
/// reports the two VIDs and nothing else.
final class TspTransport implements TransportHandler {
  const TspTransport({this.local, this.peer}) : deliveryId = null;

  const TspTransport._(this.local, this.peer, this.deliveryId);

  final String? local;
  final String? peer;

  /// The `deliveryId` the envelope carried, if any: the producer's request for
  /// an end-to-end delivery receipt (§2.1).
  ///
  /// An envelope whose `deliveryId` is not a string of 1 to
  /// [maxDeliveryIdLength] characters is opened as one that requested no
  /// receipt: the id is dropped, the document is not refused. It is not the
  /// document `id`, not a `threadId`, and not an input to the SPEC §7.2 item 11
  /// duplicate-execution record; nothing in this package passes it to the
  /// pipeline.
  final String? deliveryId;

  /// A copy carrying [deliveryId] — for an application whose own TSP stack
  /// opened the message and read it with [TspEnvelope.fromBytes].
  /// [unpackTrustTask] sets it itself. Throws [InvalidDeliveryIdException]
  /// when it is not 1 to [maxDeliveryIdLength] characters.
  TspTransport withDeliveryId(String deliveryId) =>
      TspTransport._(local, peer, checkDeliveryId(deliveryId));

  /// The `messaging/receipt` 0.1 document, as JSON, that answers this
  /// message's delivery id, or null when the message requested no receipt (or
  /// either VID is unset).
  ///
  /// `confirms` is the delivery id exactly as received, `issuer` the local
  /// VID, `recipient` the TSP-authenticated sender — never an in-band
  /// `issuer` — and `issuedAt` [clock]'s instant (default [systemClock], whole
  /// seconds). [id] is the new document's identifier, typically
  /// `newUrnUuid()`.
  ///
  /// Sending it is the caller's: §2.1 makes the receipt a SHOULD, sent once
  /// the consumer durably holds the message (after the item-11 record has
  /// been consulted, and again for a duplicate), and MAY be declined in
  /// silence. Seal it back to the sender with [packTrustTask], which sets no
  /// `deliveryId`: a receipt must not request a receipt.
  Map<String, dynamic>? deliveryReceipt(String id, {Clock? clock}) {
    final confirms = deliveryId;
    final issuer = local;
    final recipient = peer;
    if (confirms == null || issuer == null || recipient == null) return null;
    return <String, dynamic>{
      'id': id,
      'type': receiptType,
      'issuer': issuer,
      'recipient': recipient,
      'issuedAt': (clock ?? systemClock)(),
      'payload': <String, dynamic>{'confirms': confirms},
    };
  }

  @override
  String get bindingUri => _bindingUri;

  @override
  TransportContext deriveParties() =>
      TransportContext(issuer: peer, recipient: local);
}

/// Why a TSP message was refused before a document could be produced.
///
/// TSP has no anonymous sender mode, so a message that opens at all carries a
/// verified sender (§2). None of these can be answered with a
/// `trust-task-error`: [notForThisReceiver], [unauthenticated],
/// [unsupportedTspVersion] and
/// [notSealed] leave no opened, authenticated document to reply about, and
/// [wrongEnvelopeType] / [invalidBody] are refused at the binding layer (§4).
enum TspFailure {
  /// Not a TSP message, or one this VID cannot open (bad framing, wrong
  /// receiver, a failed signature, a payload that does not decrypt, or an ESSR
  /// sender field that does not match the envelope).
  notForThisReceiver,

  /// The sender is not on the allowlist. Refused before the message is opened,
  /// so an unlisted sender's VID is never resolved.
  senderNotAllowed,

  /// The message opened but is not HPKE-sealed (a signed-only message). §2
  /// requires the payload to be sealed as well as signed.
  notSealed,

  /// The message is routed or nested and this VID is an intermediary, not the
  /// final recipient — the document is not opened here (§5.2). Forward it at
  /// the TSP layer.
  notFinalRecipient,

  /// TSP surfaced no authenticated sender VID.
  unauthenticated,

  /// The envelope object's `type` is not [envelopeType] (§2 item 2).
  wrongEnvelopeType,

  /// The payload is not a Trust Task envelope object, or its `document` is not
  /// a Trust Task document.
  invalidBody,

  /// The message is framed in a TSP MAJOR other than 1 ([tspVersion]) — a peer
  /// still on a draft (Rev 3 `YTSP-AAC`, Rev 2 `YTSP-AAB`). Told apart from the
  /// version marker before any key is used or the sender is resolved. TSP has
  /// no version negotiation, so the peer has to upgrade. MINOR never gates a
  /// message (TSP 1.0 §3.1): a 1.x message that fails to open is
  /// [notForThisReceiver].
  unsupportedTspVersion,
}

/// A [TspFailure.unsupportedTspVersion] refusal when [wire] is framed in a TSP
/// MAJOR other than 1, else null. Reads only the framing. Internal: the
/// consumer calls it before resolving the sender, which a draft message does
/// not let it read.
TspEnvelopeException? tspVersionRefusal(Uint8List wire) {
  try {
    Tsp.peek(wire);
  } on TspVersionException catch (e) {
    return TspEnvelopeException(
      TspFailure.unsupportedTspVersion,
      '${e.message} (the sender must move to TSP $tspVersion; there is no '
      'version negotiation)',
    );
  } on Object {
    // Not a framing this function judges; open() reports it.
  }
  return null;
}

/// A TSP message refused by [unpackTrustTask].
final class TspEnvelopeException implements Exception {
  const TspEnvelopeException(this.failure, this.detail, {this.sender});

  final TspFailure failure;

  /// For logs. It can name VIDs; do not send it to the peer.
  final String detail;

  /// The authenticated sender, where authentication got that far.
  final String? sender;

  @override
  String toString() => 'TspEnvelopeException($failure): $detail';
}

/// A Trust Task document taken out of a TSP message.
final class UnpackedTrustTask {
  const UnpackedTrustTask({required this.document, required this.transport});

  /// The Trust Task document, as JSON — exactly as the sender serialised it,
  /// which is what a proof over it was computed on.
  final Map<String, dynamic> document;

  /// The authenticated sender and the opening recipient, and the envelope's
  /// delivery id.
  final TspTransport transport;

  /// The envelope's `deliveryId`, if the producer requested a delivery
  /// receipt — [TspTransport.deliveryId]. Not part of [document].
  String? get deliveryId => transport.deliveryId;
}

/// Seal [document] into a Direct TSP message from [sender] to [receiver] (§2,
/// §5.1), returning the wire bytes.
///
/// The message payload is the envelope object with `type` [envelopeType] and
/// `document` set to [document], sealed to [receiver] (TSP 1.0, HPKE-Base)
/// and signed from [sender]'s VID. [receiver] must carry an encryption key; a
/// signed-only receiver cannot be sealed to.
Future<Uint8List> packTrustTask(
  Map<String, dynamic> document, {
  required PrivateVid sender,
  required PublicVid receiver,
}) => packEnvelope(TspEnvelope(document), sender: sender, receiver: receiver);

/// [packTrustTask] for a [TspEnvelope] the caller built — the way to send a
/// `deliveryId`, which requests an end-to-end delivery receipt (§2.1):
///
/// ```dart
/// final envelope = TspEnvelope(doc).withDeliveryId(deliveryId);
/// final wire = await packEnvelope(envelope, sender: alice, receiver: bob);
/// ```
Future<Uint8List> packEnvelope(
  TspEnvelope envelope, {
  required PrivateVid sender,
  required PublicVid receiver,
}) async => (await _sealDirect(envelope, sender, receiver)).bytes;

/// Seal [document] Direct from [sender] to the final [receiver], then wrap
/// that in an outer **nested** message sealed to [intermediary] (§5.2; TSP
/// 1.0 §4.2) — a metadata-privacy carriage.
///
/// The intermediary (typically the receiver's mediator) sees only the outer
/// message addressed to itself; it opens that layer and forwards the inner
/// Direct message, sealed end to end to [receiver]. The receiver opens the
/// inner message with [unpackTrustTask] or [TspConsumer], unchanged.
Future<Uint8List> packTrustTaskNested(
  Map<String, dynamic> document, {
  required PrivateVid sender,
  required PublicVid receiver,
  required PublicVid intermediary,
}) => packEnvelopeNested(
  TspEnvelope(document),
  sender: sender,
  receiver: receiver,
  intermediary: intermediary,
);

/// [packTrustTaskNested] for a [TspEnvelope] the caller built — one carrying a
/// `deliveryId`, say. The delivery id is sealed in the inner message, so only
/// [receiver] sees it.
Future<Uint8List> packEnvelopeNested(
  TspEnvelope envelope, {
  required PrivateVid sender,
  required PublicVid receiver,
  required PublicVid intermediary,
}) async {
  _requireEncryptionKey(intermediary, 'intermediary');
  final inner = await _sealDirect(envelope, sender, receiver);
  final outer = await Tsp.pack(
    sender: sender,
    receiver: intermediary,
    payload: HopPayload(inner: inner.bytes),
    scheme: TspScheme.hpkeBase,
  );
  return outer.bytes;
}

/// Seal [document] Direct from [sender] to the final [receiver], then wrap
/// that in a **routed** message relayed through one or more hops (§5.2; TSP
/// 1.0 §4.3).
///
/// The relay path is `[firstHop, ...onwardRoute]`: the routing layer is sealed
/// to [firstHop], and [onwardRoute] — not empty — lists the VIDs it is
/// forwarded through, ending at [receiver]'s. Each hop opens its layer and
/// forwards the inner message; only [receiver] can open the Trust Task, with
/// [unpackTrustTask] or [TspConsumer], unchanged.
Future<Uint8List> packTrustTaskRouted(
  Map<String, dynamic> document, {
  required PrivateVid sender,
  required PublicVid receiver,
  required PublicVid firstHop,
  required List<String> onwardRoute,
}) => packEnvelopeRouted(
  TspEnvelope(document),
  sender: sender,
  receiver: receiver,
  firstHop: firstHop,
  onwardRoute: onwardRoute,
);

/// [packTrustTaskRouted] for a [TspEnvelope] the caller built — one carrying
/// a `deliveryId`, say. A hop that accepts or forwards the message is not the
/// consumer (§2.1): only the consumer's receipt is evidence of delivery.
Future<Uint8List> packEnvelopeRouted(
  TspEnvelope envelope, {
  required PrivateVid sender,
  required PublicVid receiver,
  required PublicVid firstHop,
  required List<String> onwardRoute,
}) async {
  if (onwardRoute.isEmpty) {
    throw ArgumentError.value(
      onwardRoute,
      'onwardRoute',
      'is empty; a routed message names at least the final receiver '
          '(use packEnvelopeNested for no route)',
    );
  }
  _requireEncryptionKey(firstHop, 'firstHop');
  final inner = await _sealDirect(envelope, sender, receiver);
  final outer = await Tsp.pack(
    sender: sender,
    receiver: firstHop,
    payload: HopPayload(hops: onwardRoute, inner: inner.bytes),
    scheme: TspScheme.hpkeBase,
  );
  return outer.bytes;
}

void _requireEncryptionKey(PublicVid vid, String name) {
  if (vid.encryptionKey == null) {
    throw ArgumentError.value(
      vid.id,
      name,
      'has no encryption key; this binding seals every message (§2)',
    );
  }
}

/// Seal [envelope] Direct from [sender] to [receiver] (TSP 1.0, HPKE-Base).
Future<PackedTspMessage> _sealDirect(
  TspEnvelope envelope,
  PrivateVid sender,
  PublicVid receiver,
) {
  _requireEncryptionKey(receiver, 'receiver');
  return Tsp.pack(
    sender: sender,
    receiver: receiver,
    payload: ScsPayload(envelope.toBytes()),
    scheme: TspScheme.hpkeBase,
  );
}

/// The sender VID a TSP message *names*, read from the envelope without
/// verifying anything. Unauthenticated until [unpackTrustTask] opens the
/// message — use it only to decide whether to open it (for an allowlist, or to
/// resolve the sender's VID first). Null for a message in a TSP draft version
/// (see [tspVersion]).
String? advertisedSender(Uint8List wire) {
  if (!Tsp.looksLikeTsp(wire)) return null;
  try {
    return Tsp.peek(wire).sender;
  } on Object {
    return null;
  }
}

/// Open a Direct TSP message addressed to [recipient] and take out the Trust
/// Task document. [sender] is the resolved public VID whose signature and ESSR
/// sender field are checked; it must be the VID the message names.
///
/// Throws [TspEnvelopeException]: [TspFailure.unsupportedTspVersion] for a
/// message from a peer on a TSP draft.
///
/// The envelope's `deliveryId`, when the producer requested a delivery
/// receipt (§2.1), is [UnpackedTrustTask.deliveryId], and
/// [TspTransport.deliveryReceipt] builds the receipt. It is not part of the
/// document.
Future<UnpackedTrustTask> unpackTrustTask(
  Uint8List wire, {
  required PrivateVid recipient,
  required PublicVid sender,
}) async {
  final draft = tspVersionRefusal(wire);
  if (draft != null) throw draft;
  final TspMessage message;
  try {
    message = await Tsp.open(wire, receiver: recipient, sender: sender);
  } on TspReceiverException catch (e) {
    throw TspEnvelopeException(TspFailure.notForThisReceiver, '$e');
  } on TspSenderException catch (e) {
    // The message names a different sender than the one resolved.
    throw TspEnvelopeException(TspFailure.notForThisReceiver, '$e');
  } on TspSignatureException catch (e) {
    throw TspEnvelopeException(TspFailure.notForThisReceiver, '$e');
  } on TspDecryptionException catch (e) {
    throw TspEnvelopeException(TspFailure.notForThisReceiver, '$e');
  } on Object catch (e) {
    throw TspEnvelopeException(TspFailure.notForThisReceiver, '$e');
  }

  // §2: the payload MUST be sealed, not merely signed. A signed-only message
  // authenticates the sender but leaves the document in the clear, which is not
  // the carriage this binding defines.
  if (!message.scheme.confidential) {
    throw TspEnvelopeException(
      TspFailure.notSealed,
      'message is ${message.scheme.wireName}, not HPKE-sealed',
    );
  }

  final payload = message.payload;
  if (payload is! ScsPayload) {
    // A routed or nested envelope whose inner message this VID is not meant to
    // open, or a TSP control message — not a Trust Task the consumer runs.
    throw TspEnvelopeException(
      payload is HopPayload
          ? TspFailure.notFinalRecipient
          : TspFailure.invalidBody,
      'payload is ${payload.typeCode}, not a Trust Task envelope',
      sender: message.sender,
    );
  }

  final TspEnvelope envelope;
  try {
    envelope = TspEnvelope.fromBytes(payload.data);
  } on TspEnvelopeException catch (e) {
    throw TspEnvelopeException(e.failure, e.detail, sender: message.sender);
  }
  final document = envelope.document;
  if (document['id'] is! String || document['type'] is! String) {
    throw TspEnvelopeException(
      TspFailure.invalidBody,
      'envelope carries no Trust Task document',
      sender: message.sender,
    );
  }

  // The authenticated sender is surfaced verbatim: a TSP VID is a framework
  // VID (§3). `message.receiver` is null only for the NULL-VID form, which
  // this binding does not send; fall back to the opening VID. The delivery id
  // rides on the transport, beside the parties, and never reaches the
  // pipeline (§2.1).
  final transport = TspTransport(
    local: message.receiver ?? recipient.id,
    peer: message.sender,
  );
  final deliveryId = envelope.deliveryId;
  return UnpackedTrustTask(
    document: document,
    transport: deliveryId == null
        ? transport
        : transport.withDeliveryId(deliveryId),
  );
}
