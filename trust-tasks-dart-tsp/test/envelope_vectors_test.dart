// The shared TSP envelope vectors, fixtures/tsp/envelopes.json: the plaintext a
// TSP message seals, without the seal (see fixtures/tsp/README.md).
import 'dart:convert';
import 'dart:io';

import 'package:test/test.dart';
import 'package:trust_tasks_tsp/trust_tasks_tsp.dart';

final Map<String, dynamic> vectors =
    jsonDecode(File('../fixtures/tsp/envelopes.json').readAsStringSync())
        as Map<String, dynamic>;

List<Map<String, dynamic>> cases(String section) =>
    (vectors[section] as List).cast<Map<String, dynamic>>();

/// The failure names the fixture uses, as this package's [TspFailure].
const failures = {
  'invalidBody': TspFailure.invalidBody,
  'wrongEnvelopeType': TspFailure.wrongEnvelopeType,
};

void main() {
  group('encode', () {
    for (final c in cases('encode')) {
      test(c['name'], () {
        var envelope = TspEnvelope(c['document'] as Map<String, dynamic>);
        final deliveryId = c['deliveryId'] as String?;
        if (deliveryId != null) envelope = envelope.withDeliveryId(deliveryId);
        // Member order is not significant on the wire: compare parsed JSON.
        expect(
          jsonDecode(utf8.decode(envelope.toBytes())),
          jsonDecode(c['envelope'] as String),
        );
        expect(envelope.deliveryId, deliveryId);
        // And it reads back as itself.
        final back = TspEnvelope.fromBytes(envelope.toBytes());
        expect(back.document, c['document']);
        expect(back.deliveryId, deliveryId);
      });
    }
  });

  group('deliveryIds', () {
    for (final c in cases('deliveryIds')) {
      final id = c['deliveryId'] as String;
      final runes = id.runes.length;
      test('${c['expect']}: $runes characters, ${id.length} UTF-16 units', () {
        final envelope = TspEnvelope({'id': 'urn:uuid:x', 'type': 'urn:t'});
        final transport = const TspTransport(local: 'did:b', peer: 'did:a');
        switch (c['expect']) {
          case 'ok':
            expect(envelope.withDeliveryId(id).deliveryId, id);
            expect(transport.withDeliveryId(id).deliveryId, id);
          case 'invalidDeliveryId':
            final refused = isA<InvalidDeliveryIdException>().having(
              (e) => e.length,
              'length',
              runes,
            );
            expect(() => envelope.withDeliveryId(id), throwsA(refused));
            expect(() => transport.withDeliveryId(id), throwsA(refused));
          default:
            fail('unknown expectation ${c['expect']}');
        }
      });
    }
  });

  group('decode', () {
    for (final c in cases('decode')) {
      test('${c['name']} → ${c['expect']}', () {
        final payload = utf8.encode(c['payload'] as String);
        final expected = c['expect'] as String;
        if (expected == 'ok') {
          final envelope = TspEnvelope.fromBytes(payload);
          expect(envelope.document, c['document']);
          expect(envelope.deliveryId, c['deliveryId']);
          return;
        }
        final failure = failures[expected];
        expect(failure, isNotNull, reason: 'unknown expectation $expected');
        expect(
          () => TspEnvelope.fromBytes(payload),
          throwsA(
            isA<TspEnvelopeException>().having(
              (e) => e.failure,
              'failure',
              failure,
            ),
          ),
        );
      });
    }
  });

  test('a payload that is not UTF-8 is invalidBody', () {
    expect(
      () => TspEnvelope.fromBytes([0x7b, 0xff, 0x7d]),
      throwsA(
        isA<TspEnvelopeException>().having(
          (e) => e.failure,
          'failure',
          TspFailure.invalidBody,
        ),
      ),
    );
  });

  test('a duplicated member other than the three is ignored, as is one '
      'inside the document', () {
    final envelope = TspEnvelope.fromBytes(
      utf8.encode(
        '{"x":1,"type":"$envelopeType","x":2,'
        '"document":{"id":"a","id":"b","type":"t","n":{"type":1,"type":2}},'
        '"note":"\\"type\\",{[","deliveryId":"d"}',
      ),
    );
    expect(envelope.document['id'], 'b');
    expect(envelope.deliveryId, 'd');
  });
}
