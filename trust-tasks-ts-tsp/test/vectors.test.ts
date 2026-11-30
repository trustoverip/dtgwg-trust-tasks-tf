// The shared TSP vectors (fixtures/tsp/README.md): every sealed message in
// messages.json, and every envelope case in envelopes.json.
import { test } from "node:test";
import assert from "node:assert/strict";
import { respondWith, type TrustTaskDocument } from "@openvtc/trust-tasks/runtime";
import {
  Envelope,
  InvalidDeliveryIdError,
  TspConsumer,
  TspEnvelopeError,
  advertisedSender,
  unpackTrustTask,
  isValidDeliveryId,
} from "../src/index.js";
import { ENVELOPES, MESSAGES } from "./fixtures.js";

const fromHex = (hex: string) => Uint8Array.from(Buffer.from(hex, "hex"));
const keys = (vid: string) => {
  const p = MESSAGES.parties[vid];
  if (p === undefined) throw new Error(`no party ${vid}`);
  return {
    sigPriv: fromHex(p.ed25519Seed),
    sigPub: fromHex(p.ed25519Public),
    encPriv: fromHex(p.x25519Private),
    encPub: fromHex(p.x25519Public),
  };
};

for (const m of MESSAGES.messages) {
  test(`messages.json: ${m.name} (${m.expect})`, async () => {
    const sender = keys(m.sender);
    const recipient = keys(m.recipient);
    const wire = fromHex(m.wire);
    const params = {
      recipientVid: m.recipient,
      senderVid: m.sender,
      keys: { receiverDecryptionKey: recipient.encPriv, senderSigningKey: sender.sigPub },
    };
    if (m.expect === "unsupportedTspVersion") {
      // Refused from the version marker, whichever sender key is handed over.
      assert.equal(advertisedSender(wire), undefined);
      for (const signingKey of [sender.sigPub, recipient.sigPub]) {
        await assert.rejects(
          unpackTrustTask(wire, { ...params, keys: { ...params.keys, senderSigningKey: signingKey } }),
          (e: unknown) => e instanceof TspEnvelopeError && e.failure === "unsupportedTspVersion",
        );
      }
      return;
    }

    assert.equal(advertisedSender(wire), m.sender);
    const unpacked = await unpackTrustTask(wire, params);
    assert.deepEqual(unpacked.document, m.document);
    assert.equal(unpacked.transport.peer, m.sender);
    assert.equal(unpacked.transport.local, m.recipient);
    assert.equal(unpacked.deliveryId ?? null, m.deliveryId ?? null);
    assert.equal(unpacked.transport.deliveryId ?? null, m.deliveryId ?? null);

    // The consumer: the delivery id is beside the outcome, and the receipt is
    // the vector's (its id and issuedAt are the consumer's own).
    const now = Date.parse(MESSAGES.now);
    const consumer = new TspConsumer({
      recipientVid: m.recipient,
      decryptionKey: recipient.encPriv,
      signingKey: recipient.sigPriv,
      resolveSender: () => ({ encryptionKey: sender.encPub, signingKey: sender.sigPub }),
      now: () => now,
    });
    const spec = { typeUri: String(m.document!.type) } as unknown as Parameters<TspConsumer["consume"]>[1];
    const opened = await consumer.open(wire);
    const received = await consumer.consume(opened, spec, (d: TrustTaskDocument<unknown>) =>
      respondWith<unknown, unknown>(d, "urn:uuid:resp", {}),
    );
    assert.equal(received.outcome.kind, "handled");
    assert.equal(received.deliveryId ?? null, m.deliveryId ?? null);
    const receipt = consumer.deliveryReceipt(received, "urn:uuid:receipt");
    if (m.receipt == null) {
      assert.equal(receipt, undefined);
    } else {
      assert.ok(receipt);
      const { id, issuedAt, ...rest } = receipt;
      assert.equal(id, "urn:uuid:receipt");
      assert.equal(issuedAt, "2026-06-01T12:00:30Z");
      assert.deepEqual(rest, m.receipt);
    }
  });
}

for (const v of ENVELOPES.encode) {
  test(`envelopes.json encode: ${v.name}`, () => {
    let envelope = new Envelope(v.document);
    if (v.deliveryId !== null) envelope = envelope.withDeliveryId(v.deliveryId);
    const produced = JSON.parse(new TextDecoder().decode(envelope.toBytes())) as unknown;
    assert.deepEqual(produced, JSON.parse(v.envelope));
  });
}

for (const v of ENVELOPES.deliveryIds) {
  test(`envelopes.json deliveryIds: ${[...v.deliveryId].length} characters (${v.expect})`, () => {
    const envelope = new Envelope({});
    assert.equal(isValidDeliveryId(v.deliveryId), v.expect === "ok");
    if (v.expect === "ok") {
      assert.equal(envelope.withDeliveryId(v.deliveryId).deliveryId, v.deliveryId);
    } else {
      assert.throws(
        () => envelope.withDeliveryId(v.deliveryId),
        (e: unknown) => e instanceof InvalidDeliveryIdError && e.length === [...v.deliveryId].length,
      );
    }
  });
}

for (const v of ENVELOPES.decode) {
  test(`envelopes.json decode: ${v.name} (${v.expect})`, () => {
    const payload = new TextEncoder().encode(v.payload);
    if (v.expect === "ok") {
      const envelope = Envelope.fromBytes(payload);
      assert.deepEqual(envelope.document, v.document);
      assert.equal(envelope.deliveryId ?? null, v.deliveryId ?? null);
    } else {
      assert.throws(
        () => Envelope.fromBytes(payload),
        (e: unknown) => e instanceof TspEnvelopeError && e.failure === v.expect,
      );
    }
  });
}

test("a payload that is not UTF-8 is invalidBody", () => {
  assert.throws(
    () => Envelope.fromBytes(Uint8Array.from([0x7b, 0xff, 0x7d])),
    (e: unknown) => e instanceof TspEnvelopeError && e.failure === "invalidBody",
  );
});

test("a duplicated member the envelope does not define is ignored; a nested duplicate is the document's", () => {
  const type = "https://trusttasks.org/binding/tsp/0.1/envelope";
  const e = Envelope.fromBytes(
    new TextEncoder().encode(`{"x":1,"x":2,"type":"${type}","document":{"id":"a","id":"b","s":"\\"type\\""}}`),
  );
  assert.deepEqual(e.document, { id: "b", s: '"type"' });
  // An escaped member name is the same member.
  assert.throws(
    () => Envelope.fromBytes(new TextEncoder().encode(`{"type":"${type}","typ\\u0065":"${type}","document":{}}`)),
    (err: unknown) => err instanceof TspEnvelopeError && err.failure === "invalidBody",
  );
});
