// Binding tsp/0.3 §2.1: a producer's `deliveryId`, surfaced to the consumer
// beside the document and never handed to the pipeline; the receipt it asks
// for is built here and sent by the caller. Mirrors trust-tasks-tsp's
// tests/delivery_id.rs.
import 'dart:convert';
import 'dart:typed_data';

import 'package:affinidi_tsp/affinidi_tsp.dart';
import 'package:ssi/ssi.dart';
import 'package:test/test.dart';
import 'package:trust_tasks/trust_tasks.dart';
import 'package:trust_tasks_tsp/trust_tasks_tsp.dart';

import 'support/fixtures.dart';

const deliveryId = 'dlv-7c1d9e2a-4b6f-4f0e-8a35-0d2b9c6e1f47';

void main() {
  late PrivateVid alice;
  late PrivateVid bob;
  late PublicVid alicePub;
  late PublicVid bobPub;
  late MapResolver resolver;
  late TspConsumer consumer;
  late List<String> calls;

  setUp(() async {
    alice = await identity(KeyType.ed25519);
    bob = await identity(KeyType.ed25519);
    resolver = await resolverFor([alice, bob]);
    alicePub = await resolver.resolve(alice.id);
    bobPub = await resolver.resolve(bob.id);
    calls = [];
    consumer = TspConsumer(
      recipient: bob,
      resolver: resolver,
      clock: () => fixedNow.add(const Duration(milliseconds: 1500)),
    );
  });

  Future<Received<Echo>> consume(UnpackedTrustTask unpacked) =>
      consumer.consume<Echo, Echo>(
        unpacked,
        spec: echoSpec,
        decode: Echo.fromJson,
        encode: (p) => p.toJson(),
        encodeResponse: (r) => r.toJson(),
        handler: (doc, parties) async {
          calls.add(doc.payload.text);
          return respondWith<Echo, Echo>(doc, newUrnUuid(), const Echo('ok'));
        },
      );

  test(
    'packEnvelope sends the delivery id; packTrustTask sends none',
    () async {
      final doc = echoDoc();
      final wire = await packEnvelope(
        TspEnvelope(doc).withDeliveryId(deliveryId),
        sender: alice,
        receiver: bobPub,
      );
      final unpacked = await unpackTrustTask(
        wire,
        recipient: bob,
        sender: alicePub,
      );
      expect(unpacked.document, doc, reason: 'not part of the document');
      expect(unpacked.deliveryId, deliveryId);
      expect(unpacked.transport.deliveryId, deliveryId);
      // It is not a party either: the pipeline sees the two VIDs only.
      final parties = unpacked.transport.deriveParties();
      expect(parties.issuer, alice.id);
      expect(parties.recipient, bob.id);

      for (final plain in [
        await packEnvelope(TspEnvelope(doc), sender: alice, receiver: bobPub),
        await packTrustTask(doc, sender: alice, receiver: bobPub),
      ]) {
        final opened = await unpackTrustTask(
          plain,
          recipient: bob,
          sender: alicePub,
        );
        expect(opened.deliveryId, isNull);
        expect(opened.transport.deliveryReceipt('urn:uuid:r'), isNull);
      }
    },
  );

  test('an invalid delivery id is dropped, not refused', () async {
    for (final bad in <Object?>['', 'x' * 257, 7, null, <String, dynamic>{}]) {
      final packed = await Tsp.pack(
        sender: alice,
        receiver: bobPub,
        payload: ScsPayload(
          utf8.encode(
            jsonEncode({
              'type': envelopeType,
              'document': echoDoc(),
              'deliveryId': bad,
            }),
          ),
        ),
      );
      final unpacked = await unpackTrustTask(
        packed.bytes,
        recipient: bob,
        sender: alicePub,
      );
      expect(unpacked.document, echoDoc());
      expect(unpacked.deliveryId, isNull, reason: '$bad');
      final r = await consume(unpacked);
      expect(r.outcome, isA<Handled<Echo>>(), reason: '$bad');
      consumer = TspConsumer(
        recipient: bob,
        resolver: resolver,
        clock: () => fixedNow,
      );
    }
  });

  test('the receipt: confirms the id as received, from the local VID to the '
      'authenticated sender, in whole seconds', () {
    const transport = TspTransport(local: 'did:example:bob', peer: 'did:a');
    final withId = transport.withDeliveryId(deliveryId);
    final receipt = withId.deliveryReceipt('urn:uuid:receipt-1')!;
    expect(receipt['id'], 'urn:uuid:receipt-1');
    expect(receipt['type'], receiptType);
    expect(receipt['issuer'], 'did:example:bob');
    expect(receipt['recipient'], 'did:a');
    expect(receipt['payload'], {'confirms': deliveryId});
    expect(
      receipt['issuedAt'],
      matches(RegExp(r'^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$')),
    );
    expect(receipt.containsKey('threadId'), isFalse);
    // The receipt is itself a well-formed Trust Task document.
    TrustTaskDocument<Object?>.fromJson(receipt, (p) => p);

    // No authenticated peer: nobody to address it to.
    expect(
      const TspTransport(
        local: 'did:example:bob',
      ).withDeliveryId(deliveryId).deliveryReceipt('urn:uuid:r'),
      isNull,
    );
  });

  test(
    'the delivery id does not reach the pipeline: the same document under '
    'another delivery id is still a duplicate, and both are receipted',
    () async {
      final outcomes = <ConsumeOutcome<Echo>>[];
      for (final id in ['dlv-first', 'dlv-second']) {
        final wire = await packEnvelope(
          TspEnvelope(echoDoc()).withDeliveryId(id),
          sender: alice,
          receiver: bobPub,
        );
        final opened = await consumer.open(wire);
        expect(opened.deliveryId, id);
        final received = await consume(opened);
        expect(received.deliveryId, id);
        outcomes.add(received.outcome);

        // Held, and checked against the record: the receipt goes back to the
        // authenticated sender, sealed with no delivery id of its own.
        final sealed = await consumer.packDeliveryReceipt(received.transport);
        final back = await unpackTrustTask(
          sealed!,
          recipient: alice,
          sender: bobPub,
        );
        expect(back.document['type'], receiptType);
        expect(back.document['payload'], {'confirms': id});
        expect(back.document['issuer'], bob.id);
        expect(back.document['recipient'], alice.id);
        expect(back.document['issuedAt'], '2026-06-01T12:00:01Z');
        expect(
          back.deliveryId,
          isNull,
          reason: 'a receipt requests no receipt',
        );
      }
      expect(outcomes[0], isA<Handled<Echo>>());
      expect(
        outcomes[1],
        isA<DuplicateOutcome<Echo>>(),
        reason: 'keyed on the document id, not the delivery id',
      );
      expect(calls, ['hello']);
    },
  );

  test('receive surfaces the delivery id on Received', () async {
    final r = await consumer.receive<Echo, Echo>(
      await packEnvelope(
        TspEnvelope(echoDoc()).withDeliveryId(deliveryId),
        sender: alice,
        receiver: bobPub,
      ),
      spec: echoSpec,
      decode: Echo.fromJson,
      encode: (p) => p.toJson(),
      encodeResponse: (r) => r.toJson(),
      handler: (doc, parties) async =>
          respondWith<Echo, Echo>(doc, newUrnUuid(), const Echo('ok')),
    );
    expect(r.deliveryId, deliveryId);
    expect(r.reply!.containsKey('deliveryId'), isFalse);
  });

  test('no receipt is packed for a message that requested none', () async {
    final opened = await consumer.open(
      await packTrustTask(echoDoc(), sender: alice, receiver: bobPub),
    );
    expect(await consumer.packDeliveryReceipt(opened.transport), isNull);
  });

  test(
    'a delivery id of 256 emoji is 512 UTF-16 units and still sent',
    () async {
      final id = '😀' * 256;
      expect(id.length, 512);
      final wire = await packEnvelope(
        TspEnvelope(echoDoc()).withDeliveryId(id),
        sender: alice,
        receiver: bobPub,
      );
      final unpacked = await unpackTrustTask(
        Uint8List.fromList(wire),
        recipient: bob,
        sender: alicePub,
      );
      expect(unpacked.deliveryId, id);
    },
  );
}
