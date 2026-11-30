import 'dart:convert';
import 'dart:typed_data';

import 'package:didcomm/didcomm.dart';
import 'package:ssi/ssi.dart' hide Jwk;
import 'package:test/test.dart';
import 'package:trust_tasks/trust_tasks.dart';
import 'package:trust_tasks_didcomm/trust_tasks_didcomm.dart';

import 'support/fixed_keys.dart';
import 'support/fixtures.dart';

Uint8List _filled(int byte) => Uint8List.fromList(List.filled(32, byte));

/// Open one forward layer as [mediator], returning the forward message.
Future<Map<String, dynamic>> _open(
  Map<String, dynamic> layer,
  DidManager mediator,
) =>
    EncryptedMessage.fromJson(layer).unpack(recipientDidManager: mediator);

Map<String, dynamic> _inner(Map<String, dynamic> forward) =>
    ((forward['attachments'] as List).single as Map)['data']['json']
        as Map<String, dynamic>;

Map<String, dynamic> _header(Map<String, dynamic> jwe) =>
    jsonDecode(utf8.decode(
            base64Url.decode(base64Url.normalize(jwe['protected'] as String))))
        as Map<String, dynamic>;

void main() {
  late DidKeyManager alice;
  late DidKeyManager bob;
  late String bobDid;
  // Mediator 1 holds two keys of one DID; mediator 2 one routing key.
  const m1a = 'did:example:mediator1#key-x25519-1';
  const m1b = 'did:example:mediator1#key-x25519-2';
  const m2 = 'did:example:mediator2#key-x25519-1';
  final mediator1 = FixedX25519Party('did:example:mediator1', {
    m1a: _filled(0x31),
    m1b: _filled(0x33),
  });
  final mediator2 = FixedX25519Party.single(m2, _filled(0x35));
  final m1Keys = mediator1.document.keyAgreement;
  final m2Key = mediator2.document.keyAgreement.single;

  setUp(() async {
    alice = await party(KeyType.ed25519);
    bob = await party(KeyType.ed25519);
    bobDid = await didOf(bob);
  });

  test(
      'a two-hop route: each mediator opens only its layer, and the '
      'recipient the authcrypt envelope', () async {
    final wire = await packTrustTask(
      echoDoc(),
      sender: alice,
      recipient: await bob.getDidDocument(),
      route: Route([
        Hop(m1Keys),
        Hop([m2Key])
      ]),
      deliveryId: 'dlv-1',
    );

    // Hop 1: sealed to both of mediator 1's keys, anoncrypt.
    expect(
      (wire['recipients'] as List).map((r) => r['header']['kid']).toSet(),
      {m1a, m1b},
    );
    final header = _header(wire);
    expect(header['alg'], 'ECDH-ES+A256KW');
    expect(header['enc'], 'A256CBC-HS512');
    expect(header.containsKey('skid'), isFalse);
    expect(header.containsKey('apu'), isFalse);
    expect(header['apv'], isA<String>());

    final f1 = await _open(wire, mediator1);
    expect(f1.keys.toSet(), {'id', 'type', 'body', 'attachments'});
    expect(f1['type'], forwardType);
    // Hop 2 has one key: named by its key id.
    expect(f1['body'], {'next': m2});

    final f2 = await _open(_inner(f1), mediator2);
    expect(f2['body'], {'next': bobDid});

    final opened = await unpackTrustTask(_inner(f2), recipient: bob);
    expect(opened.document, echoDoc());
    expect(opened.transport.peer, await didOf(alice));
    expect(opened.deliveryId, 'dlv-1');
  });

  test('routeVia names each hop by its routing key', () async {
    final route = routeVia([m1Keys.first, m2Key]);
    expect(route.hops.map((h) => h.keys.map((k) => k.id)), [
      [m1a],
      [m2],
    ]);
    final wire = await wrapForward(
      await packTrustTask(echoDoc(),
          sender: alice, recipient: await bob.getDidDocument()),
      next: bobDid,
      route: Route([
        Hop([m2Key]),
        Hop([m1Keys.first])
      ]),
    );
    final f1 = await _open(wire, mediator2);
    expect(f1['body'], {'next': m1a});
  });

  test('a hop of several keys of one DID is named by the DID, or by its name',
      () async {
    final packed = await packTrustTask(echoDoc(),
        sender: alice, recipient: await bob.getDidDocument());
    var f = await _open(
      await wrapForward(packed,
          next: bobDid,
          route: Route([
            Hop([m2Key]),
            Hop(m1Keys)
          ])),
      mediator2,
    );
    expect(f['body'], {'next': 'did:example:mediator1'});

    f = await _open(
      await wrapForward(packed,
          next: bobDid,
          route: Route([
            Hop([m2Key]),
            Hop(m1Keys, name: 'did:web:mediator1.example'),
          ])),
      mediator2,
    );
    expect(f['body'], {'next': 'did:web:mediator1.example'});
  });

  test('a reply to a sender behind a mediator is routed too', () async {
    final consumer = DidcommConsumer(recipient: bob, clock: () => fixedNow);
    final r = await consumer.receive<Echo, Echo>(
      await packTrustTask(echoDoc(),
          sender: alice, recipient: await bob.getDidDocument()),
      spec: echoSpec,
      decode: Echo.fromJson,
      encode: (p) => p.toJson(),
      encodeResponse: (r) => r.toJson(),
      handler: (doc, parties) async =>
          respondWith<Echo, Echo>(doc, newUrnUuid(), doc.payload),
    );
    final wire = await consumer.packReply(r, route: routeVia([m2Key]));
    final f = await _open(wire, mediator2);
    expect(f['body'], {'next': await didOf(alice)});
    final back = await unpackTrustTask(_inner(f), recipient: alice);
    expect(back.transport.peer, bobDid);
  });

  group('refuses', () {
    late Map<String, dynamic> packed;
    setUp(() async {
      packed = await packTrustTask(echoDoc(),
          sender: alice, recipient: await bob.getDidDocument());
    });

    test('an empty route, a hop with no keys, a key named twice', () {
      expect(wrapForward(packed, next: bobDid, route: const Route([])),
          throwsArgumentError);
      expect(wrapForward(packed, next: bobDid, route: const Route([Hop([])])),
          throwsArgumentError);
      expect(
          wrapForward(packed,
              next: bobDid,
              route: Route([
                Hop([m2Key, m2Key]),
              ])),
          throwsArgumentError);
    });

    test('keys of different DIDs with no name, past the first hop', () {
      expect(
        wrapForward(packed,
            next: bobDid,
            route: Route([
              Hop([m2Key]),
              Hop([m1Keys.first, m2Key]),
            ])),
        throwsArgumentError,
      );
    });

    test('something that is not a JWE, and no next', () {
      expect(wrapForward(echoDoc(), next: bobDid, route: routeVia([m2Key])),
          throwsArgumentError);
      expect(wrapForward(packed, next: '', route: routeVia([m2Key])),
          throwsArgumentError);
    });

    test('a key that is not a key-agreement key', () async {
      final signing = (await alice.getDidDocument()).verificationMethod.first;
      expect(
        wrapForward(packed, next: bobDid, route: routeVia([signing])),
        throwsArgumentError,
      );
    });
  });
}
