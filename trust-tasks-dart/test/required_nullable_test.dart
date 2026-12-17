// A required member whose schema admits null must keep its key when it is
// null. vta/contexts/update-did 1.2 requires `did` and reads `"did": null` as
// "leave the context with no DID of its own"; a document without `did` fails
// the schema's `required`. The generated field is nullable (null is JSON
// null), and toJson must write it whatever its value, or a null DID drops the
// key. This pins scripts/build-dart-bindings.mjs; test/generator_test.dart's
// 'required nullable' group pins the per-module generator.

import 'dart:convert';
import 'dart:io';
import 'dart:isolate';

import 'package:test/test.dart';
import 'package:trust_tasks/specs/acl/update/v0_3/payload.dart' as acl_update;
import 'package:trust_tasks/specs/vta/contexts/update_did/v1_2/payload.dart'
    as update_did;

void main() {
  test('a null required nullable member is written as null', () {
    const p = update_did.Payload(id: 'ctx/payments', did: null);
    expect(jsonEncode(p.toJson()), '{"id":"ctx/payments","did":null}');
  });

  test('a required nullable member round-trips null and a value', () {
    for (final wire in [
      '{"id":"ctx/payments","did":null}',
      '{"id":"ctx/payments","did":"did:web:payments.example"}',
    ]) {
      final p =
          update_did.Payload.fromJson(jsonDecode(wire) as Map<String, dynamic>);
      expect(jsonEncode(p.toJson()), wire);
    }
  });

  // Issue #1377: a missing key is not an explicit null. Read as null, a
  // payload with no `did` would become a request to clear the DID, and
  // toJson would write it back as a valid one.
  test('a missing required nullable member is refused at decode', () {
    expect(
        () => update_did.Payload.fromJson(
            jsonDecode('{"id":"ctx/payments"}') as Map<String, dynamic>),
        throwsA(isA<FormatException>()
            .having((e) => e.message, 'message', contains('"did"'))));
  });

  // The constructor makes the caller say `did: null`: leaving it out clears
  // the DID on the wire, so it must not be the default. A compile-time rule,
  // so it is checked in the generated source.
  test('a required nullable member is a required constructor parameter',
      () async {
    // Resolved through the package config, so the test does not depend on
    // the directory `dart test` runs from.
    final uri = await Isolate.resolvePackageUri(Uri.parse(
        'package:trust_tasks/specs/vta/contexts/update_did/v1_2/payload.dart'));
    final src = File.fromUri(uri!).readAsStringSync();
    expect(src, contains('    required this.id,\n    required this.did,\n'));
  });

  // The other half of the rule: an optional nullable member is still omitted
  // when null. acl/update 0.3 reads an absent `label` as "leave it unchanged"
  // (and `"label": null` as "clear it", which a Dart client cannot send:
  // docs/runtime-parity.md).
  test('a null optional nullable member writes no key', () {
    const p = acl_update.Payload(subject: 'did:example:alice');
    final json = p.toJson();
    expect(json.containsKey('label'), isFalse);
    expect(json['subject'], 'did:example:alice');
  });
}
