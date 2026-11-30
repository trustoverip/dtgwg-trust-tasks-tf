// Cross-library DIDComm interop over committed vectors.
//
// - Every entry of the shared `fixtures/didcomm/messages.json` — packed by the
//   Rust binding, by affinidi-messaging-didcomm directly, by the Go binding,
//   and by this package — is opened here, and the document, the
//   `delivery_id`, the thread headers and the receipt a consumer would build
//   are checked against the entry. The Rust binding opens the same entries
//   (`trust-tasks-didcomm/tests/interop.rs`), so this package's entry is the
//   Dart → Rust direction.
// - The Go-wrapped two-mediator forward
//   (`trust-tasks-didcomm/tests/fixtures/go-forward-interop.json`) is peeled
//   layer by layer as each mediator would, then opened as the recipient. The
//   Dart-wrapped forward beside it is the one Rust peels
//   (`affinidi_peels_a_dart_produced_forward`).
//
// The vectors' parties are did:example identities, which ssi cannot resolve,
// so the authcrypt layer is opened with the sender's key from the vector
// (support/fixed_keys.dart) and the message handed to `openTrustTaskMessage`,
// the step of `unpackTrustTask` after decryption.
//
// Writing this package's vectors: TRUST_TASKS_WRITE_DIDCOMM_FIXTURES=1
// dart test test/interop_test.dart. It adds the entries that are missing and
// never rewrites one in place (authcrypt is not reproducible byte for byte).

import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';

import 'package:didcomm/didcomm.dart';
import 'package:test/test.dart';
import 'package:trust_tasks_didcomm/trust_tasks_didcomm.dart';

import 'support/fixed_keys.dart';
import 'support/fixtures.dart';

const _sharedVectors = '../fixtures/didcomm/messages.json';
const _goForward =
    '../trust-tasks-didcomm/tests/fixtures/go-forward-interop.json';
const _dartForward =
    '../trust-tasks-didcomm/tests/fixtures/dart-forward-interop.json';
const _dartVectorName = 'authcrypt-trust-tasks-dart-didcomm-delivery-id';

Map<String, dynamic> _read(String path) =>
    jsonDecode(File(path).readAsStringSync()) as Map<String, dynamic>;

Future<PlainTextMessage> _openVector(Map<String, dynamic> m) async {
  final sender = m['sender'] as Map<String, dynamic>;
  final recipient = m['recipient'] as Map<String, dynamic>;
  final json = await openAuthcryptFromKnownSender(
    jsonDecode(m['jwe'] as String) as Map<String, dynamic>,
    recipient: FixedX25519Party.single(
      recipient['kid'] as String,
      unhex(recipient['x25519Private'] as String),
    ),
    recipientKid: recipient['kid'] as String,
    senderKid: sender['kid'] as String,
    senderPublic: unhex(sender['x25519Public'] as String),
  );
  expect(json, jsonDecode(m['plaintext'] as String), reason: '${m['name']}');
  return PlainTextMessage.fromJson(json);
}

/// Peel every forward layer of [fixture] as each hop's keys, checking each
/// names the next hop, and return what the last mediator delivers.
Future<Map<String, dynamic>> _peel(Map<String, dynamic> fixture) async {
  var layer = jsonDecode(fixture['jwe'] as String) as Map<String, dynamic>;
  for (final (i, hop) in (fixture['hops'] as List).indexed) {
    final opened = <Map<String, dynamic>>[];
    for (final key in (hop as Map<String, dynamic>)['keys'] as List) {
      final kid = (key as Map<String, dynamic>)['kid'] as String;
      final mediator =
          FixedX25519Party.single(kid, unhex(key['privX25519'] as String));
      final header = jsonDecode(utf8.decode(base64Url
              .decode(base64Url.normalize(layer['protected'] as String))))
          as Map<String, dynamic>;
      expect(header['alg'], 'ECDH-ES+A256KW', reason: 'hop $i');
      expect(header['enc'], 'A256CBC-HS512', reason: 'hop $i');
      expect(header.containsKey('skid'), isFalse, reason: 'hop $i');
      expect(header.containsKey('apu'), isFalse, reason: 'hop $i');
      final forward = await EncryptedMessage.fromJson(layer)
          .unpack(recipientDidManager: mediator);
      expect(forward['type'], forwardType, reason: 'hop $i');
      expect(forward.keys.toSet(), {'id', 'type', 'body', 'attachments'},
          reason: 'hop $i: no from, no to');
      expect((forward['body'] as Map)['next'], hop['next'], reason: 'hop $i');
      final attachments = forward['attachments'] as List;
      expect(attachments, hasLength(1));
      final inner = ((attachments.single as Map)['data'] as Map)['json'];
      expect(inner, isA<Map<String, dynamic>>(),
          reason: 'hop $i: the next layer is embedded as an object');
      opened.add(inner as Map<String, dynamic>);
    }
    for (final other in opened.skip(1)) {
      expect(other, opened.first, reason: 'hop $i: every key opens the same');
    }
    layer = opened.first;
  }
  expect((fixture['hops'] as List).last['next'], fixture['recipientDid']);
  return layer;
}

Future<UnpackedTrustTask> _openForwarded(Map<String, dynamic> fixture) async {
  final delivered = await _peel(fixture);
  final recipientKid = fixture['recipientKid'] as String;
  final json = await openAuthcryptFromKnownSender(
    delivered,
    recipient: FixedX25519Party.single(
        recipientKid, unhex(fixture['recipientPrivX25519'] as String)),
    recipientKid: recipientKid,
    senderKid: fixture['senderKid'] as String,
    senderPublic: unhex(fixture['senderPubX25519'] as String),
  );
  final sender = (fixture['senderKid'] as String).split('#').first;
  return openTrustTaskMessage(
    PlainTextMessage.fromJson(json),
    sender: sender,
    local: fixture['recipientDid'] as String,
  );
}

void main() {
  group('the shared vectors (fixtures/didcomm/messages.json)', () {
    final fixture = _read(_sharedVectors);
    final messages = (fixture['messages'] as List).cast<Map<String, dynamic>>();

    test('include one this package packed', () {
      expect(messages.map((m) => m['name']), contains(_dartVectorName));
    });

    for (final m in messages) {
      test('${m['name']} opens with the document, delivery id and threads',
          () async {
        expect(m['expect'], 'open');
        final sender = m['sender'] as Map<String, dynamic>;
        final recipient = m['recipient'] as Map<String, dynamic>;
        expect(hexOf(x25519Public(unhex(sender['x25519Private'] as String))),
            sender['x25519Public']);

        final opened = openTrustTaskMessage(
          await _openVector(m),
          sender: sender['did'] as String,
          local: recipient['did'] as String,
        );
        expect(opened.document, m['document']);
        expect(opened.deliveryId, m['deliveryId']);
        expect(opened.message.threadId, m['thid']);
        expect(opened.message.parentThreadId, m['pthid']);
        expect(opened.transport.peer, sender['did']);
        expect(opened.transport.local, recipient['did']);
        // The delivery id is beside the document, never in it.
        expect(opened.document.containsKey(deliveryIdHeader), isFalse);

        final receipt = opened.transport
            .deliveryReceipt('urn:uuid:receipt-1', clock: () => fixedIssuedAt);
        final expected = m['receipt'];
        if (expected == null) {
          expect(receipt, isNull);
        } else {
          expected as Map<String, dynamic>;
          expect(receipt!['type'], expected['type']);
          expect(receipt['issuer'], expected['issuer']);
          expect(receipt['recipient'], expected['recipient']);
          expect(receipt['payload'], expected['payload']);
          expect(receipt['id'], 'urn:uuid:receipt-1');
          expect(receipt['issuedAt'], fixedIssuedAt);
        }
      });
    }
  });

  group('mediator forwards', () {
    test('a Go-wrapped two-mediator route peels, and the envelope opens',
        () async {
      final opened = await _openForwarded(_read(_goForward));
      expect((opened.document['payload'] as Map)['text'],
          'hello from go, via two mediators');
    });

    test('the Dart-wrapped route Rust peels peels here too', () async {
      final opened = await _openForwarded(_read(_dartForward));
      expect((opened.document['payload'] as Map)['text'],
          'hello from dart, via two mediators');
      expect(opened.deliveryId, isNull);
    });
  });

  test(
    'write this package\'s vectors',
    () async {
      await _writeSharedVector();
      await _writeForwardFixture();
    },
    skip: Platform.environment['TRUST_TASKS_WRITE_DIDCOMM_FIXTURES'] == null
        ? 'set TRUST_TASKS_WRITE_DIDCOMM_FIXTURES=1 to add missing vectors'
        : false,
  );
}

// The shared parties: alice 0x07 × 32, bob 0x09 × 32, as the Rust entry.
const _aliceKid = 'did:example:alice#key-x25519-1';
const _bobKid = 'did:example:bob#key-x25519-1';
final _alicePrivate = Uint8List.fromList(List.filled(32, 0x07));
final _bobPrivate = Uint8List.fromList(List.filled(32, 0x09));

Future<void> _writeSharedVector() async {
  final file = File(_sharedVectors);
  final fixture = _read(_sharedVectors);
  final messages = fixture['messages'] as List;
  if (messages.any((m) => (m as Map)['name'] == _dartVectorName)) return;

  final alice = FixedX25519Party.single(_aliceKid, _alicePrivate);
  final bob = FixedX25519Party.single(_bobKid, _bobPrivate);
  const deliveryId = 'dlv-dart-5e7f1c2a-8b3d-4c6e-9f10-2a4b6c8d0e1f';
  final document = <String, dynamic>{
    'id': 'urn:uuid:00000000-0000-4000-8000-0000000000e2',
    'type': echoType,
    'threadId': 'urn:uuid:00000000-0000-4000-8000-0000000000e1',
    'parentThreadId': 'urn:uuid:00000000-0000-4000-8000-0000000000e0',
    'issuer': alice.did,
    'recipient': bob.did,
    'issuedAt': fixedIssuedAt,
    'payload': <String, dynamic>{'text': 'receipt requested, from dart'},
  };
  final jwe = await packTrustTask(
    document,
    sender: alice,
    recipient: bob.document,
    deliveryId: deliveryId,
  );
  final plaintext = await openAuthcryptFromKnownSender(
    jwe,
    recipient: bob,
    recipientKid: _bobKid,
    senderKid: _aliceKid,
    senderPublic: x25519Public(_alicePrivate),
  );
  Map<String, dynamic> party(FixedX25519Party p, String kid, Uint8List k) => {
        'did': p.did,
        'kid': kid,
        'x25519Private': hexOf(k),
        'x25519Public': hexOf(x25519Public(k)),
      };
  messages.add(<String, dynamic>{
    'name': _dartVectorName,
    'producedBy': 'trust_tasks_didcomm packTrustTask with deliveryId, on '
        'package:didcomm ${_didcommVersion()}',
    'sender': party(alice, _aliceKid, _alicePrivate),
    'recipient': party(bob, _bobKid, _bobPrivate),
    'jwe': jsonEncode(jwe),
    'expect': 'open',
    'plaintext': jsonEncode(plaintext),
    'document': document,
    'deliveryId': deliveryId,
    'thid': document['threadId'],
    'pthid': document['parentThreadId'],
    'receipt': <String, dynamic>{
      'type': receiptType,
      'issuer': bob.did,
      'recipient': alice.did,
      'payload': <String, dynamic>{'confirms': deliveryId},
    },
  });
  file.writeAsStringSync(
      '${const JsonEncoder.withIndent('  ').convert(fixture)}\n');
}

Future<void> _writeForwardFixture() async {
  final file = File(_dartForward);
  if (file.existsSync()) return;
  final alice = FixedX25519Party.single(_aliceKid, _alicePrivate);
  final bob = FixedX25519Party.single(_bobKid, _bobPrivate);
  // Mediator 1 is sealed to two keys of one DID, mediator 2 to one key: the
  // shape of the Go fixture, on this package's own scalars.
  final mediatorKeys = <List<(String, Uint8List)>>[
    [
      ('did:example:mediator1#key-x25519-1', _filled(0x25)),
      ('did:example:mediator1#key-x25519-2', _filled(0x27)),
    ],
    [('did:example:mediator2#key-x25519-1', _filled(0x29))],
  ];
  final route = Route([
    for (final keys in mediatorKeys)
      Hop([for (final (kid, k) in keys) x25519Method(kid, x25519Public(k))]),
  ]);
  final jwe = await packTrustTask(
    echoDoc(
      id: 'urn:uuid:00000000-0000-4000-8000-0000000000f1',
      text: 'hello from dart, via two mediators',
    ),
    sender: alice,
    recipient: bob.document,
    route: route,
  );
  final fixture = <String, dynamic>{
    'description': 'An authcrypt envelope from alice to bob, wrapped by '
        'trust_tasks_didcomm packTrustTask(route:) in two routing/2.0 '
        'forward layers, each anoncrypted (ECDH-ES+A256KW, A256CBC-HS512) to '
        "a mediator's keys. Peel each hop with any of its keys; `next` is "
        'what its forward names. Written by '
        'TRUST_TASKS_WRITE_DIDCOMM_FIXTURES=1 dart test test/interop_test.dart '
        'in trust-tasks-dart-didcomm.',
    'hops': [
      for (final (i, keys) in mediatorKeys.indexed)
        <String, dynamic>{
          'next':
              i == mediatorKeys.length - 1 ? bob.did : mediatorKeys[1][0].$1,
          'keys': [
            for (final (kid, k) in keys)
              <String, dynamic>{'kid': kid, 'privX25519': hexOf(k)},
          ],
        },
    ],
    'jwe': jsonEncode(jwe),
    'recipientDid': bob.did,
    'recipientKid': _bobKid,
    'recipientPrivX25519': hexOf(_bobPrivate),
    'senderKid': _aliceKid,
    'senderPubX25519': hexOf(x25519Public(_alicePrivate)),
  };
  file.writeAsStringSync(
      '${const JsonEncoder.withIndent('  ').convert(fixture)}\n');
}

Uint8List _filled(int byte) => Uint8List.fromList(List.filled(32, byte));

String _didcommVersion() {
  final config = _read('.dart_tool/package_config.json');
  final entry = (config['packages'] as List)
      .cast<Map<String, dynamic>>()
      .firstWhere((p) => p['name'] == 'didcomm');
  return RegExp(r'didcomm-([^/]+)/?$')
          .firstMatch(entry['rootUri'] as String)
          ?.group(1) ??
      'unknown';
}
