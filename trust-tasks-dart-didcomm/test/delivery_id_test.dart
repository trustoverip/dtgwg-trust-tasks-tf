import 'dart:convert';

import 'package:didcomm/didcomm.dart';
import 'package:ssi/ssi.dart';
import 'package:test/test.dart';
import 'package:trust_tasks/trust_tasks.dart';
import 'package:trust_tasks_didcomm/trust_tasks_didcomm.dart';

import 'support/fixtures.dart';

void main() {
  late DidKeyManager alice;
  late DidKeyManager bob;
  late String aliceDid;
  late String bobDid;

  setUp(() async {
    alice = await party(KeyType.ed25519);
    bob = await party(KeyType.ed25519);
    aliceDid = await didOf(alice);
    bobDid = await didOf(bob);
  });

  Future<Map<String, dynamic>> send(
    Map<String, dynamic> doc, {
    String? deliveryId,
  }) async =>
      packTrustTask(
        doc,
        sender: alice,
        recipient: await bob.getDidDocument(),
        deliveryId: deliveryId,
      );

  /// An authcrypt envelope whose message carries [header] as `delivery_id`,
  /// whatever it is — what a non-conforming producer could send.
  Future<Map<String, dynamic>> sendRawHeader(Object? header) async {
    final aliceDoc = await alice.getDidDocument();
    final bobDoc = await bob.getDidDocument();
    final keyId =
        aliceDoc.matchKeysInKeyAgreement(otherDidDocuments: [bobDoc]).first;
    final message = PlainTextMessage(
      id: 'm-1',
      type: Uri.parse(envelopeType),
      from: aliceDoc.id,
      to: [bobDoc.id],
      body: echoDoc(),
    );
    message[deliveryIdHeader] = header;
    final wire = await EncryptedMessage.packWithAuthentication(
      message,
      keyPair: await alice.getKeyPairByDidKeyId(keyId),
      didKeyId: keyId,
      recipientDidDocuments: [bobDoc],
    );
    return jsonDecode(jsonEncode(wire)) as Map<String, dynamic>;
  }

  group('a delivery id', () {
    test('is 1 to 256 characters, counted as Unicode scalar values', () {
      expect(isValidDeliveryId('x'), isTrue);
      expect(isValidDeliveryId('x' * 256), isTrue);
      // 256 emoji are 512 UTF-16 code units, and still 256 characters.
      expect(isValidDeliveryId('😀' * 256), isTrue);
      expect(isValidDeliveryId(''), isFalse);
      expect(isValidDeliveryId('x' * 257), isFalse);
      expect(isValidDeliveryId('😀' * 257), isFalse);
      expect(isValidDeliveryId(7), isFalse);
      expect(isValidDeliveryId(null), isFalse);
    });

    test(
        'travels in its own header, never in thid, and opens beside the '
        'document', () async {
      final wire = await send(echoDoc(threadId: 't-1'), deliveryId: 'dlv-1');
      final opened = await unpackTrustTask(wire, recipient: bob);
      expect(opened.deliveryId, 'dlv-1');
      expect(opened.transport.deliveryId, 'dlv-1');
      expect(opened.message[deliveryIdHeader], 'dlv-1');
      expect(opened.message.threadId, 't-1');
      expect(opened.document, echoDoc(threadId: 't-1'));
    });

    test('is absent when none was sent', () async {
      final opened =
          await unpackTrustTask(await send(echoDoc()), recipient: bob);
      expect(opened.deliveryId, isNull);
      expect(opened.transport.deliveryReceipt('urn:uuid:r'), isNull);
    });

    test('one the binding does not allow is refused on send', () async {
      for (final id in ['', 'x' * 257, '😀' * 257]) {
        await expectLater(send(echoDoc(), deliveryId: id), throwsArgumentError);
      }
      final opened = await unpackTrustTask(
        await send(echoDoc(), deliveryId: '😀' * 256),
        recipient: bob,
      );
      expect(opened.deliveryId, '😀' * 256);
    });

    test('one the binding does not allow is dropped on receipt, not refused',
        () async {
      for (final header in <Object?>[
        '',
        'x' * 257,
        '😀' * 257,
        7,
        ['a']
      ]) {
        final opened =
            await unpackTrustTask(await sendRawHeader(header), recipient: bob);
        expect(opened.deliveryId, isNull, reason: '$header');
        expect(opened.document, echoDoc(), reason: '$header');
      }
    });
  });

  group('through the consumer', () {
    late DidcommConsumer consumer;
    late List<String> calls;
    setUp(() {
      calls = [];
      consumer = DidcommConsumer(recipient: bob, clock: () => fixedNow);
    });

    Future<Received<Echo>> receive(Map<String, dynamic> envelope) =>
        consumer.receive<Echo, Echo>(
          envelope,
          spec: echoSpec,
          decode: Echo.fromJson,
          encode: (p) => p.toJson(),
          encodeResponse: (r) => r.toJson(),
          handler: (doc, parties) async {
            calls.add(doc.payload.text);
            return respondWith<Echo, Echo>(doc, newUrnUuid(), doc.payload);
          },
        );

    test(
        'the received delivery id is surfaced, and the receipt built to the '
        'authenticated sender', () async {
      final r = await receive(await send(echoDoc(), deliveryId: 'dlv-1'));
      expect(r.outcome, isA<Handled<Echo>>());
      expect(r.deliveryId, 'dlv-1');
      final receipt = r.transport
          .deliveryReceipt('urn:uuid:r-1', clock: () => fixedIssuedAt);
      expect(receipt, {
        'id': 'urn:uuid:r-1',
        'type': receiptType,
        'issuer': bobDid,
        'recipient': aliceDid,
        'issuedAt': fixedIssuedAt,
        'payload': {'confirms': 'dlv-1'},
      });

      // The receipt goes back as an ordinary envelope, and requests none.
      final back = await unpackTrustTask(
        await packTrustTask(
          receipt!,
          sender: bob,
          recipient: await alice.getDidDocument(),
        ),
        recipient: alice,
      );
      expect(back.document['type'], receiptType);
      expect(back.deliveryId, isNull);
      expect(back.transport.peer, bobDid);
    });

    test('the receipt is stamped in whole seconds by default', () async {
      final r = await receive(await send(echoDoc(), deliveryId: 'dlv-1'));
      final issuedAt = r.transport.deliveryReceipt('urn:uuid:r')!['issuedAt'];
      expect(issuedAt, matches(RegExp(r'^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$')));
    });

    test(
        'is never part of the pipeline: the same document under another '
        'delivery id is a duplicate', () async {
      final first = await receive(await send(echoDoc(), deliveryId: 'dlv-1'));
      final again = await receive(await send(echoDoc(), deliveryId: 'dlv-2'));
      expect(again.outcome, isA<DuplicateOutcome<Echo>>());
      expect(again.reply, first.reply);
      expect(again.deliveryId, 'dlv-2');
      expect(calls, ['hello']);
    });

    test('a dropped delivery id still processes the document', () async {
      final r = await receive(await sendRawHeader('x' * 257));
      expect(r.outcome, isA<Handled<Echo>>());
      expect(r.deliveryId, isNull);
      expect(r.transport.deliveryReceipt('urn:uuid:r'), isNull);
    });

    test('packReply can request a receipt of the reply', () async {
      final r = await receive(await send(echoDoc()));
      final back = await unpackTrustTask(
        await consumer.packReply(r, deliveryId: 'dlv-reply'),
        recipient: alice,
      );
      expect(back.deliveryId, 'dlv-reply');
    });
  });
}
