// Interop with other TSP implementations, on the shared sealed messages in
// fixtures/tsp/messages.json (see fixtures/tsp/README.md): a TSP 1.0 message
// packed by the Rust affinidi-tsp 0.5.0, one packed by trust-tasks-tsp with a
// `deliveryId`, and two TSP draft messages (Rev 3 from affinidi-tsp-go, Rev 2
// from vti-tsp-js 0.2) that every TSP binding refuses. All carry the binding's
// envelope from did:example:alice to did:example:bob, sealed with the keys the
// fixture's `parties` give. HPKE draws a fresh ephemeral key on every seal, so
// none is reproducible byte for byte.
import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';

import 'package:affinidi_tsp/affinidi_tsp.dart';
import 'package:test/test.dart';
import 'package:trust_tasks/trust_tasks.dart';
import 'package:trust_tasks_tsp/trust_tasks_tsp.dart';

import 'support/fixtures.dart';

final Map<String, dynamic> fixture =
    jsonDecode(File('../fixtures/tsp/messages.json').readAsStringSync())
        as Map<String, dynamic>;

List<Map<String, dynamic>> get messages =>
    (fixture['messages'] as List).cast<Map<String, dynamic>>();

Map<String, dynamic> message(String name) =>
    messages.singleWhere((m) => m['name'] == name);

Uint8List fromHex(String hex) => Uint8List.fromList([
  for (var i = 0; i < hex.length; i += 2)
    int.parse(hex.substring(i, i + 2), radix: 16),
]);

Uint8List wireOf(Map<String, dynamic> m) => fromHex(m['wire'] as String);

/// A party of the fixture, with its keys checked against the public halves the
/// fixture records.
Future<(PrivateVid, PublicVid)> party(String vid) async {
  final keys =
      (fixture['parties'] as Map<String, dynamic>)[vid] as Map<String, dynamic>;
  final signing = Ed25519SigningKey.fromSeed(
    fromHex(keys['ed25519Seed'] as String),
  );
  final decryption = X25519DecryptionKey.fromSecret(
    fromHex(keys['x25519Private'] as String),
  );
  final public = PublicVid(
    id: vid,
    verificationKey: await signing.verificationKey(),
    encryptionKey: X25519EncryptionKey(decryption.publicKey),
  );
  expect(
    (public.verificationKey as Ed25519VerificationKey).bytes,
    fromHex(keys['ed25519Public'] as String),
    reason: '$vid ed25519Public',
  );
  expect(
    (public.encryptionKey! as X25519EncryptionKey).bytes,
    fromHex(keys['x25519Public'] as String),
    reason: '$vid x25519Public',
  );
  return (
    PrivateVid(id: vid, signingKey: signing, decryptionKey: decryption),
    public,
  );
}

void main() {
  late PrivateVid alice;
  late PublicVid alicePub;
  late PrivateVid bob;
  late PublicVid bobPub;
  late TspConsumer consumer;
  late List<String> calls;
  final now = DateTime.parse(fixture['now'] as String);

  setUpAll(() async {
    (alice, alicePub) = await party('did:example:alice');
    (bob, bobPub) = await party('did:example:bob');
  });

  setUp(() {
    calls = [];
    consumer = TspConsumer(
      recipient: bob,
      resolver: MapResolver({alice.id: alicePub, bob.id: bobPub}),
      clock: () => now,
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

  Future<Received<Echo>> receive(Uint8List wire) async =>
      consume(await consumer.open(wire));

  Matcher failsWith(TspFailure failure) => throwsA(
    isA<TspEnvelopeException>().having((e) => e.failure, 'failure', failure),
  );

  test('the fixture covers every expectation', () {
    expect(messages.map((m) => m['expect']).toSet(), {
      'open',
      'unsupportedTspVersion',
    });
    expect(
      messages.where((m) => m['deliveryId'] != null).map((m) => m['name']),
      isNotEmpty,
    );
  });

  test('seals TSP 1.0', () async {
    expect(tspVersion, '1.0');
    final wire = await packTrustTask(
      message('tsp-1.0-affinidi-tsp')['document'] as Map<String, dynamic>,
      sender: alice,
      receiver: bobPub,
    );
    final version = Tsp.peek(wire).version;
    expect('${version.major}.${version.minor}', tspVersion);
  });

  for (final m in messages.where((m) => m['expect'] == 'open')) {
    final name = m['name'] as String;
    group(name, () {
      test('opens with its document, parties and delivery id', () async {
        final wire = wireOf(m);
        expect(advertisedSender(wire), m['sender']);
        expect(Tsp.peek(wire).version.major, 1);
        final unpacked = await unpackTrustTask(
          wire,
          recipient: bob,
          sender: alicePub,
        );
        expect(unpacked.document, m['document']);
        expect(unpacked.transport.peer, m['sender']);
        expect(unpacked.transport.local, m['recipient']);
        expect(unpacked.deliveryId, m['deliveryId']);

        // The decrypted plaintext is the fixture's `payload`.
        final opened = await Tsp.open(wire, receiver: bob, sender: alicePub);
        expect(
          jsonDecode(utf8.decode((opened.payload as ScsPayload).data)),
          jsonDecode(m['payload'] as String),
        );
      });

      test('builds the receipt the vector names, or none', () async {
        final unpacked = await unpackTrustTask(
          wireOf(m),
          recipient: bob,
          sender: alicePub,
        );
        final receipt = unpacked.transport.deliveryReceipt(
          'urn:uuid:00000000-0000-4000-8000-0000000000e1',
          clock: () => '2026-06-01T12:00:30Z',
        );
        final expected = m['receipt'] as Map<String, dynamic>?;
        if (expected == null) {
          expect(receipt, isNull);
          return;
        }
        expect(receipt, isNotNull);
        for (final key in expected.keys) {
          expect(receipt![key], expected[key], reason: key);
        }
        expect(receipt!['issuedAt'], '2026-06-01T12:00:30Z');
        expect(receipt.containsKey('threadId'), isFalse);
      });

      test('runs the pipeline and is answered in TSP 1.0', () async {
        final r = await receive(wireOf(m));
        expect(r.outcome, isA<Handled<Echo>>());
        expect(calls, [
          ((m['document'] as Map)['payload'] as Map)['text'] as String,
        ]);
        expect(r.deliveryId, m['deliveryId']);
        final reply = await consumer.packReply(r);
        expect(Tsp.peek(reply).version.major, 1);
        final back = await unpackTrustTask(
          reply,
          recipient: alice,
          sender: bobPub,
        );
        expect(back.document['type'], '$echoType#response');
        // A reply requests no receipt of its own.
        expect(back.deliveryId, isNull);
      });
    });
  }

  // A peer still on a TSP draft is refused from the version marker, before any
  // key is used or its sender resolved. Its sender cannot be read, so nothing
  // is authenticated and nothing is sent back. TSP has no negotiation.
  for (final m in messages.where(
    (m) => m['expect'] == 'unsupportedTspVersion',
  )) {
    group('a peer on a TSP draft (${m['name']})', () {
      test('is refused unsupportedTspVersion by unpackTrustTask', () async {
        final wire = wireOf(m);
        expect(Tsp.looksLikeTsp(wire), isTrue);
        expect(advertisedSender(wire), isNull);
        await expectLater(
          unpackTrustTask(wire, recipient: bob, sender: alicePub),
          throwsA(
            isA<TspEnvelopeException>()
                .having(
                  (e) => e.failure,
                  'failure',
                  TspFailure.unsupportedTspVersion,
                )
                .having((e) => e.sender, 'sender', isNull)
                .having((e) => e.detail, 'detail', contains('TSP 1.0')),
          ),
        );
      });

      test('is refused whichever sender key it is handed', () async {
        await expectLater(
          unpackTrustTask(wireOf(m), recipient: bob, sender: bobPub),
          failsWith(TspFailure.unsupportedTspVersion),
        );
      });

      test('is refused unsupportedTspVersion by the consumer, before the '
          'handler', () async {
        await expectLater(
          receive(wireOf(m)),
          failsWith(TspFailure.unsupportedTspVersion),
        );
        expect(calls, isEmpty);
      });
    });
  }

  // MINOR never gates a message (TSP 1.0 §3.1): a 1.x message with a MINOR this
  // binding does not know is opened like any other, so one that then fails to
  // open is notForThisReceiver, not a version refusal. Bytes 6..8 are the
  // version code, f8 10 00 for 1.0; the last carries MINOR's low bits. The
  // signature covers the header, so the bumped message no longer verifies.
  test('a TSP 1.x message with an unknown MINOR that does not open is '
      'notForThisReceiver', () async {
    final wire = await packTrustTask(
      message('tsp-1.0-affinidi-tsp')['document'] as Map<String, dynamic>,
      sender: alice,
      receiver: bobPub,
    );
    expect(wire.sublist(6, 9), [0xf8, 0x10, 0x00]);
    final bumped = Uint8List.fromList(wire)..[8] = 0x05;
    final version = Tsp.peek(bumped).version;
    expect('${version.major}.${version.minor}', '1.5');
    expect(advertisedSender(bumped), alice.id);
    await expectLater(
      unpackTrustTask(bumped, recipient: bob, sender: alicePub),
      failsWith(TspFailure.notForThisReceiver),
    );
    await expectLater(
      receive(bumped),
      failsWith(TspFailure.notForThisReceiver),
    );
    expect(calls, isEmpty);
  });
}
