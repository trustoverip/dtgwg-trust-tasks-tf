import 'dart:convert';

import 'package:ssi/ssi.dart';
import 'package:trust_tasks/trust_tasks.dart';

import 'envelope.dart';
import 'forward.dart';

/// What [DidcommConsumer.receive] made of one envelope.
final class Received<R> {
  const Received({
    required this.outcome,
    required this.transport,
    required this.reply,
  });

  /// The §7.2 outcome, exactly as `consumeInbound` defines it.
  final ConsumeOutcome<R> outcome;

  /// Who sent it (authenticated) and who received it.
  final DidcommTransport transport;

  /// The document to send back, as JSON, or null when nothing is to be sent:
  /// a fire-and-forget success, a suppressed `identityMismatch` (§8.1), or a
  /// duplicate with no retained response (§6.1 item 4). Pack it with
  /// [DidcommConsumer.packReply].
  final Map<String, dynamic>? reply;

  /// The message's `delivery_id` header, when the producer requested a
  /// delivery receipt (§2.1): [DidcommTransport.deliveryId]. It played no part
  /// in [outcome]. Build the receipt with [DidcommTransport.deliveryReceipt].
  String? get deliveryId => transport.deliveryId;
}

/// The guarded inbound path for the DIDComm binding: unpack, check the thread
/// headers (§3.1), then run SPEC §7.2 with the duplicate-execution record of
/// item 11 and the freshness bound it needs — both **on by default**.
///
/// They matter most on this transport. §6 records that DIDComm guarantees no
/// freshness and that a mediator "can drop, delay, reorder, and re-deliver", so
/// an ordinary queue retry — no attacker involved — executes a consequential
/// task twice unless the consumer keeps the record. The record is keyed on the
/// document `id`, never the DIDComm `id` or `thid`: a redelivery is a fresh
/// DIDComm message carrying the same document (§6.1 item 1).
///
/// **One consumer per process, not one per message.** The guard *is* the
/// record; a consumer built per envelope remembers nothing. Replicas share a
/// store through [replayGuard].
final class DidcommConsumer {
  DidcommConsumer({
    required this.recipient,
    this.allowedSenders,
    ReplayGuard? replayGuard,
    this.replayProtection = true,
    this.freshness = FreshnessPolicy.consequential,
    this.proofVerifier,
    this.payloadValidator,
    DateTime Function() clock = DateTime.now,
    this.onEvent,
    this.extendsIndex,
    this.recognizedExtensions = const [],
  })  : replayGuard = replayGuard ?? InMemoryReplayGuard(),
        _clock = clock;

  /// The identity envelopes are addressed to, and replies are sent from.
  final DidManager recipient;

  /// When set, only these sender DIDs are opened; see [unpackTrustTask].
  final Set<String>? allowedSenders;

  /// The §7.2 item 11 record. The in-process default is wrong for a replicated
  /// consumer: each replica would execute the same document once.
  final ReplayGuard replayGuard;

  /// Keep the record. Turn off only where every task handled declares repeated
  /// execution safe.
  final bool replayProtection;

  /// The acceptance window, and so also the record's retention.
  final FreshnessPolicy freshness;

  /// Verifies in-band proofs. Null refuses a proof-bearing document with
  /// `malformedRequest` rather than ignoring the proof. Authcrypt already
  /// authenticates the sender, so a proof may be omitted over this binding
  /// (§5) — unless the specification requires one.
  final ProofVerifier? proofVerifier;

  /// Validates payloads against their schema (§7.2 item 2).
  final PayloadValidator? payloadValidator;

  /// Told what happened to each document, for logs and metrics; see
  /// [ServerEvent]. Null reports nothing. Never changes an outcome: it is
  /// called after the decision, not awaited, and whatever it throws is
  /// dropped.
  final ServerEventHook? onEvent;

  /// The `extends` index a later version is read forward along; null uses the
  /// generated one, which covers the public registry. A consumer of
  /// third-party (§6.5) specifications passes its own (see [extensionChain]).
  final Map<String, String>? extendsIndex;

  /// The `ext` namespaces this consumer implements (SPEC §4.5.2). A document
  /// that marks any other namespace critical in an `extCritical` member is
  /// refused `unsupportedExtension`. None by default.
  final List<String> recognizedExtensions;

  void _emit(ServerEvent event) => emitServerEvent(onEvent, event);

  final DateTime Function() _clock;

  /// Open [envelope] and run it through §7.2 for the specification [spec].
  ///
  /// [decode] reads the request payload and [encode] writes it back (for the
  /// replay digest). [encodeResponse] writes [handler]'s response payload. The
  /// handler returns the response document — build it with `respondWith` — or
  /// null for a specification that defines no success response, or throws a
  /// `Refusal`.
  ///
  /// Throws [EnvelopeException] for an envelope that never reached the pipeline
  /// (§4): nothing can be sent back for those, except for
  /// [EnvelopeFailure.invalidBody], where [EnvelopeException.sender] is known.
  Future<Received<R>> receive<P, R>(
    Map<String, dynamic> envelope, {
    required SpecPolicy spec,
    required P Function(Map<String, dynamic> json) decode,
    required Object? Function(P payload) encode,
    required Object? Function(R payload) encodeResponse,
    required Handler<P, R> handler,
  }) async {
    final unpacked = await unpackTrustTask(
      envelope,
      recipient: recipient,
      allowedSenders: allowedSenders,
    );
    return consume<P, R>(
      unpacked,
      spec: spec,
      decode: decode,
      encode: encode,
      encodeResponse: encodeResponse,
      handler: handler,
    );
  }

  /// [receive] for a document already unpacked — for a caller that routes on
  /// `unpacked.document['type']` before choosing the specification.
  Future<Received<R>> consume<P, R>(
    UnpackedTrustTask unpacked, {
    required SpecPolicy spec,
    required P Function(Map<String, dynamic> json) decode,
    required Object? Function(P payload) encode,
    required Object? Function(R payload) encodeResponse,
    required Handler<P, R> handler,
  }) async {
    final transport = unpacked.transport;
    final json = unpacked.document;
    final now = _clock();

    Received<R> refused(TrustTaskDocument<Object?> doc, RejectReason reason) {
      final error = reject(transport, doc, newUrnUuid(), reason);
      _report(doc, reason, error, transport);
      return Received<R>(
        outcome: error == null ? Suppressed<R>(reason) : Rejected<R>(error),
        transport: transport,
        reply: error?.toJson((p) => p.toJson()),
      );
    }

    // unpackTrustTask guarantees string `id` and `type`, so even a body whose
    // other members fail to parse can be answered: §4 makes it
    // `malformedRequest`, and the sender is already authenticated.
    TrustTaskDocument<Object?> envelopeDoc;
    try {
      envelopeDoc = TrustTaskDocument<Object?>.fromJson(json, (p) => p);
    } on Object catch (error, stackTrace) {
      _emit(DocumentMalformed(error: error, stackTrace: stackTrace));
      String? str(String key) =>
          json[key] is String ? json[key] as String : null;
      envelopeDoc = TrustTaskDocument<Object?>(
        id: json['id'] as String,
        type: json['type'] as String,
        issuer: str('issuer'),
        recipient: str('recipient'),
        threadId: str('threadId'),
        parentThreadId: str('parentThreadId'),
        payload: null,
      );
      return refused(
        envelopeDoc,
        const RejectReason(
          code: StandardCode.malformedRequest,
          message: 'body is not a well-formed Trust Task document',
        ),
      );
    }

    final thread = checkThreadHeaders(unpacked.message, json);
    if (thread != null) return refused(envelopeDoc, thread);

    // Read as [spec]'s version (SPEC §5.2): unchanged for that version, pruned
    // to what its schema knows for a later one whose declared `extends` chain
    // reaches it, and `unsupportedVersion` / `unsupportedType` otherwise.
    // `json` stays as received; the proof and the item-11 digest are over it.
    final VersionRead<P> read;
    try {
      P payloadFromJson(Object? p) => decode(p! as Map<String, dynamic>);
      final index = extendsIndex;
      read = index == null
          ? readForVersion<P>(json, spec, payloadFromJson)
          : readForVersion<P>(json, spec, payloadFromJson, index: index);
    } on Object catch (error, stackTrace) {
      _emit(PayloadDecodeFailed(
        documentId: envelopeDoc.id,
        type: envelopeDoc.type,
        error: error,
        stackTrace: stackTrace,
      ));
      return refused(
        envelopeDoc,
        const RejectReason(
          code: StandardCode.malformedRequest,
          message: 'payload does not match the specification',
        ),
      );
    }
    final TrustTaskDocument<P> doc;
    switch (read) {
      case VersionRefused(:final document, :final reason):
        return refused(document, reason);
      case VersionAccepted(doc: final accepted, :final forward):
        doc = accepted;
        // SPEC §12.4: above its specification's declared `maxDocumentBytes` a
        // document SHOULD be refused `malformedRequest`; within it, it MUST
        // NOT be refused for its size. Checked once the type is known and the
        // sender authenticated, before the record is written. A document read
        // forward along `extends` is not held to the implemented version's
        // bound: its own (later) version may declare a larger one. A
        // specification that declares no bound sets none here.
        final bound = spec.maxDocumentBytes;
        if (!forward && bound != null && _documentSize(json) > bound) {
          return refused(
            envelopeDoc,
            const RejectReason(
              code: StandardCode.malformedRequest,
              message: _documentTooLargeWireMessage,
            ),
          );
        }
    }

    final verifier = proofVerifier;
    final validator = payloadValidator;
    final outcome = await consumeInbound<P, R>(
      transport: transport,
      spec: spec,
      proofPolicy: verifier == null
          ? const ProofPolicy.rejectIfPresent()
          : ProofPolicy.verify(
              _AsReceived(
                verifier,
                json,
                onRejected: (error, stackTrace) => _emit(ProofRejected(
                  documentId: doc.id,
                  type: doc.type,
                  error: error,
                  stackTrace: stackTrace,
                )),
              ),
            ),
      payloadPolicy: validator == null
          ? const PayloadPolicy.acceptUnvalidated()
          : PayloadPolicy.validate(validator),
      checks: ConsumeChecks(
        freshness: freshness,
        replay: replayProtection
            ? ReplayPolicy.guarded(replayGuard)
            : const ReplayPolicy.notConsequential(),
        recognizedExtensions: recognizedExtensions,
      ),
      doc: doc,
      myVid: transport.local ?? '',
      now: now,
      newErrorId: newUrnUuid,
      payloadToJson: encode,
      responseToJson: encodeResponse,
      // The document as it arrived: the item-11 digest is over it, so a member
      // the payload type does not model still tells two documents apart.
      received: json,
      extendsIndex: extendsIndex,
      handler: (accepted, parties) async {
        try {
          return await handler(accepted, parties);
        } on Refusal {
          rethrow;
        } on Object catch (error, stackTrace) {
          // Still propagates to the caller, as before; the hook is told too,
          // so a consumer that logs through it sees every failure in one place.
          _emit(HandlerFailed(
            documentId: accepted.id,
            type: accepted.type,
            error: error,
            stackTrace: stackTrace,
          ));
          rethrow;
        }
      },
    );

    switch (outcome) {
      case Rejected(:final error):
        _emit(DocumentRejected(
          documentId: doc.id,
          type: doc.type,
          error: error,
        ));
      case Suppressed(:final reason):
        _emit(DocumentSuppressed(
          documentId: doc.id,
          type: doc.type,
          reason: reason,
          consistency: resolveParties(transport, doc).error,
        ));
      case Handled() || Accepted() || DuplicateOutcome():
        break;
    }

    final reply = switch (outcome) {
      Handled(:final response) => response.toJson(encodeResponse),
      Rejected(:final error) => error.toJson((p) => p.toJson()),
      Accepted() || Suppressed() => null,
      // Always the recorded JSON — a success or an error response document.
      DuplicateOutcome(:final priorResponse) => priorResponse,
    };
    return Received<R>(outcome: outcome, transport: transport, reply: reply);
  }

  /// Tell [onEvent] about a refusal built before `consumeInbound` ran: the
  /// routed [error], or a suppression when there is none (§8.1).
  void _report(
    TrustTaskDocument<Object?> doc,
    RejectReason reason,
    ErrorResponse? error,
    TransportHandler transport,
  ) {
    if (error != null) {
      _emit(DocumentRejected(documentId: doc.id, type: doc.type, error: error));
    } else {
      _emit(DocumentSuppressed(
        documentId: doc.id,
        type: doc.type,
        reason: reason,
        consistency: resolveParties(transport, doc).error,
      ));
    }
  }

  /// Pack [reply] into an authcrypt envelope back to the authenticated sender
  /// (§4: "addressed to the verified `sender_kid` of the originating
  /// message").
  ///
  /// [resolver] resolves the sender's DID document; the default handles
  /// `did:key`, `did:peer`, `did:web` and `did:webvh`. [route] and
  /// [deliveryId] are [packTrustTask]'s: a sender behind a mediator is
  /// reached the same way it would be sent a request.
  Future<Map<String, dynamic>> packReply(
    Received<Object?> received, {
    DidResolver? resolver,
    Route? route,
    String? deliveryId,
  }) async {
    final reply = received.reply;
    final peer = received.transport.peer;
    if (reply == null || peer == null) {
      throw StateError('nothing to reply with, or nobody to reply to');
    }
    final recipientDoc =
        await (resolver ?? UniversalDIDResolver.defaultResolver)
            .resolveDid(peer);
    return packTrustTask(
      reply,
      sender: recipient,
      recipient: recipientDoc,
      route: route,
      deliveryId: deliveryId,
    );
  }
}

/// The size, in bytes, of [document]'s JSON text — the measure SPEC §12.4's
/// `maxDocumentBytes` bounds, as the consumer holds a document to it.
///
/// The envelope layer hands the consumer the document already decoded, so the
/// bytes as received are not at hand. The compact encoding stands in for them,
/// as it does in the Rust bindings: it is what a conforming producer emits, and
/// it exceeds the received text only by a reformatted number (`1e2` read back
/// as `100.0`); whitespace and escapes never count for more than they did on
/// the wire.
int _documentSize(Map<String, dynamic> document) =>
    utf8.encode(jsonEncode(document)).length;

/// What a document larger than its specification's bound is refused with —
/// the text `trust_tasks_https` sends. Names no number: the bound is in the
/// registry for anyone entitled to it.
const String _documentTooLargeWireMessage =
    'document exceeds the size bound for its type (SPEC §12.4)';

/// Verifies the document as it arrived rather than as the typed decode would
/// re-encode it, which drops members the generated type does not model and so
/// breaks a valid signature.
///
/// [onRejected] hears of a proof the verifier refused — what it threw, or
/// nulls when it returned false — for [ProofRejected]. A throw still reaches
/// `consumeInbound`, which answers `proofInvalid` as before.
final class _AsReceived implements ProofVerifier {
  const _AsReceived(this.inner, this.json, {required this.onRejected});

  final ProofVerifier inner;
  final Map<String, dynamic> json;
  final void Function(Object? error, StackTrace? stackTrace) onRejected;

  @override
  Future<bool> verify(Map<String, dynamic> doc) async {
    final bool ok;
    try {
      ok = await inner.verify(json);
    } on Object catch (error, stackTrace) {
      onRejected(error, stackTrace);
      rethrow;
    }
    if (!ok) onRejected(null, null);
    return ok;
  }
}
