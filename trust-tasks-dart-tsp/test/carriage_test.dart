// Nested and routed carriage (binding tsp/0.3 §5.2): the producer seals the
// Direct message to the final receiver and wraps it in a layer sealed to an
// intermediary; the intermediary opens only its layer and forwards the inner
// message; the receiver opens that exactly as a Direct one. Mirrors
// trust-tasks-tsp's tests/end_to_end.rs and the nested/routed case of
// tests/delivery_id.rs.
import 'dart:convert';
import 'dart:typed_data';

import 'package:affinidi_tsp/affinidi_tsp.dart';
import 'package:ssi/ssi.dart';
import 'package:test/test.dart';
import 'package:trust_tasks/trust_tasks.dart';
import 'package:trust_tasks_tsp/trust_tasks_tsp.dart';

import 'support/fixtures.dart';

void main() {
  late PrivateVid alice;
  late PrivateVid bob;
  late PrivateVid mediator;
  late PublicVid alicePub;
  late PublicVid bobPub;
  late PublicVid mediatorPub;
  late MapResolver resolver;

  setUp(() async {
    alice = await identity(KeyType.ed25519);
    bob = await identity(KeyType.ed25519);
    mediator = await identity(KeyType.ed25519);
    resolver = await resolverFor([alice, bob, mediator]);
    alicePub = await resolver.resolve(alice.id);
    bobPub = await resolver.resolve(bob.id);
    mediatorPub = await resolver.resolve(mediator.id);
  });

  /// What the intermediary does on the wire: open its own layer and take out
  /// the inner message, checking the route it names.
  Future<Uint8List> relay(
    Uint8List wire, {
    List<String> hops = const [],
  }) async {
    final layer = await Tsp.open(wire, receiver: mediator, sender: alicePub);
    final payload = layer.payload;
    expect(payload, isA<HopPayload>());
    expect((payload as HopPayload).hops, hops);
    expect(payload.isRouted, hops.isNotEmpty);
    return payload.inner;
  }

  Future<Received<Echo>> receiveAsBob(Uint8List wire) =>
      TspConsumer(
        recipient: bob,
        resolver: resolver,
        clock: () => fixedNow,
      ).receive<Echo, Echo>(
        wire,
        spec: echoSpec,
        decode: Echo.fromJson,
        encode: (p) => p.toJson(),
        encodeResponse: (r) => r.toJson(),
        handler: (doc, parties) async =>
            respondWith<Echo, Echo>(doc, newUrnUuid(), const Echo('ok')),
      );

  for (final routed in [false, true]) {
    final kind = routed ? 'routed' : 'nested';
    group(kind, () {
      Future<Uint8List> pack(Map<String, dynamic> doc) => routed
          ? packTrustTaskRouted(
              doc,
              sender: alice,
              receiver: bobPub,
              firstHop: mediatorPub,
              onwardRoute: [bob.id],
            )
          : packTrustTaskNested(
              doc,
              sender: alice,
              receiver: bobPub,
              intermediary: mediatorPub,
            );

      test('round-trips through the intermediary', () async {
        final doc = echoDoc(issuer: alice.id, recipient: bob.id);
        final wire = await pack(doc);

        // On the wire it is addressed to the intermediary, not bob, and the
        // kind is encrypted: a keys-free read sees only the outer parties.
        final info = Tsp.peek(wire);
        expect(info.receiver, mediator.id);
        expect(info.sender, alice.id);
        expect(info.confidential, isTrue);
        expect(
          utf8.decode(wire, allowMalformed: true),
          isNot(contains(bob.id)),
        );

        final inner = await relay(wire, hops: routed ? [bob.id] : const []);
        expect(Tsp.peek(inner).receiver, bob.id);

        final unpacked = await unpackTrustTask(
          inner,
          recipient: bob,
          sender: alicePub,
        );
        expect(unpacked.document, doc);
        expect(unpacked.transport.peer, alice.id);
        expect(unpacked.transport.local, bob.id);
        expect(unpacked.deliveryId, isNull);

        final r = await receiveAsBob(inner);
        expect(r.outcome, isA<Handled<Echo>>());
      });

      test('the intermediary cannot open the Trust Task', () async {
        final wire = await pack(echoDoc());
        await expectLater(
          unpackTrustTask(wire, recipient: mediator, sender: alicePub),
          throwsA(
            isA<TspEnvelopeException>().having(
              (e) => e.failure,
              'failure',
              TspFailure.notFinalRecipient,
            ),
          ),
        );
        // Nor can bob open the outer layer, which is not sealed to him.
        await expectLater(
          unpackTrustTask(wire, recipient: bob, sender: alicePub),
          throwsA(
            isA<TspEnvelopeException>().having(
              (e) => e.failure,
              'failure',
              TspFailure.notForThisReceiver,
            ),
          ),
        );
      });

      test('carries the delivery id to the consumer only', () async {
        const id = 'dlv-nested-or-routed';
        final envelope = TspEnvelope(echoDoc()).withDeliveryId(id);
        final wire = routed
            ? await packEnvelopeRouted(
                envelope,
                sender: alice,
                receiver: bobPub,
                firstHop: mediatorPub,
                onwardRoute: [bob.id],
              )
            : await packEnvelopeNested(
                envelope,
                sender: alice,
                receiver: bobPub,
                intermediary: mediatorPub,
              );
        final inner = await relay(wire, hops: routed ? [bob.id] : const []);
        final unpacked = await unpackTrustTask(
          inner,
          recipient: bob,
          sender: alicePub,
        );
        expect(unpacked.deliveryId, id);
      });
    });
  }

  test('a routed message needs an onward route', () async {
    await expectLater(
      packTrustTaskRouted(
        echoDoc(),
        sender: alice,
        receiver: bobPub,
        firstHop: mediatorPub,
        onwardRoute: const [],
      ),
      throwsArgumentError,
    );
  });

  test('an intermediary with no encryption key cannot be sealed to', () async {
    final signOnly = PublicVid(
      id: mediatorPub.id,
      verificationKey: mediatorPub.verificationKey,
    );
    await expectLater(
      packTrustTaskNested(
        echoDoc(),
        sender: alice,
        receiver: bobPub,
        intermediary: signOnly,
      ),
      throwsArgumentError,
    );
  });
}
