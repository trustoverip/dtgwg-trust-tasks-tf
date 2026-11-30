// Nested and routed carriage, the delivery id, the low-level sender check and
// the consumer's extends / ext options — the counterparts of the Rust crate's
// tests/end_to_end.rs and tests/delivery_id.rs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { respondWith, type ErrorResponse, type TrustTaskDocument } from "@openvtc/trust-tasks/runtime";
import { ed25519, x25519 } from "@noble/curves/ed25519.js";
import { nextHop, unpack } from "@openvtc/vti-tsp-js";
import {
  Envelope,
  RECEIPT_TYPE,
  TspConsumer,
  TspEnvelopeError,
  TspTransport,
  advertisedSender,
  packEnvelope,
  packEnvelopeNested,
  packEnvelopeRouted,
  packTrustTask,
  packTrustTaskNested,
  packTrustTaskRouted,
  unpackTrustTask,
} from "../src/index.js";

interface Party {
  vid: string;
  sigPriv: Uint8Array;
  sigPub: Uint8Array;
  encPriv: Uint8Array;
  encPub: Uint8Array;
}

function party(vid: string, seed: number): Party {
  const sigPriv = new Uint8Array(32).fill(seed);
  const encPriv = new Uint8Array(32).fill(seed + 100);
  return { vid, sigPriv, sigPub: ed25519.getPublicKey(sigPriv), encPriv, encPub: x25519.getPublicKey(encPriv) };
}

const alice = party("did:example:alice", 1);
const bob = party("did:example:bob", 2);
const mediator = party("did:example:mediator", 4);
const relay = party("did:example:relay", 5);

const echoType = "https://trusttasks.org/spec/example/echo/0.1";
const fixedIssuedAt = "2026-06-01T12:00:00Z";
const now = () => Date.parse(fixedIssuedAt);
type Spec = Parameters<TspConsumer["consume"]>[1];
const echoSpec = { typeUri: echoType } as unknown as Spec;

const doc = (overrides: Record<string, unknown> = {}) => ({
  id: "urn:uuid:00000000-0000-4000-8000-0000000000c1",
  type: echoType,
  issuedAt: fixedIssuedAt,
  payload: { text: "hello" },
  ...overrides,
});
const direct = { senderVid: alice.vid, receiverVid: bob.vid, keys: { senderSigningKey: alice.sigPriv, receiverEncryptionKey: bob.encPub } };
const bobOpens = { recipientVid: bob.vid, senderVid: alice.vid, keys: { receiverDecryptionKey: bob.encPriv, senderSigningKey: alice.sigPub } };

function consumer(extra: Partial<ConstructorParameters<typeof TspConsumer>[0]> = {}) {
  return new TspConsumer({
    recipientVid: bob.vid,
    decryptionKey: bob.encPriv,
    signingKey: bob.sigPriv,
    resolveSender: () => ({ encryptionKey: alice.encPub, signingKey: alice.sigPub }),
    now,
    ...extra,
  });
}

// ── Nested and routed ───────────────────────────────────────────────────────

test("nested: the mediator unwraps its layer, bob opens the inner Direct", async () => {
  const wire = await packTrustTaskNested(doc(), { ...direct, intermediary: { vid: mediator.vid, encryptionKey: mediator.encPub } });
  // The cleartext names only the sender and the intermediary.
  assert.equal(advertisedSender(wire), alice.vid);
  await assert.rejects(unpackTrustTask(wire, bobOpens), (e: unknown) => e instanceof TspEnvelopeError);

  const layer = await unpack(wire, { receiverDecryptionKey: mediator.encPriv, senderSigningKey: alice.sigPub });
  assert.equal(layer.messageType, "nested");
  assert.equal(layer.receiver, mediator.vid);
  const opened = await unpackTrustTask(layer.payload, bobOpens);
  assert.deepEqual(opened.document, doc());
  assert.equal(opened.transport.peer, alice.vid);
  assert.equal(opened.transport.local, bob.vid);
});

test("nested, opened by the intermediary as a Trust Task, is notFinalRecipient", async () => {
  const wire = await packTrustTaskNested(doc(), { ...direct, intermediary: { vid: mediator.vid, encryptionKey: mediator.encPub } });
  await assert.rejects(
    unpackTrustTask(wire, { recipientVid: mediator.vid, keys: { receiverDecryptionKey: mediator.encPriv, senderSigningKey: alice.sigPub } }),
    (e: unknown) => e instanceof TspEnvelopeError && e.failure === "notFinalRecipient",
  );
});

test("routed: the relay forwards to bob, who opens the inner Direct", async () => {
  const wire = await packTrustTaskRouted(doc(), {
    ...direct,
    firstHop: { vid: relay.vid, encryptionKey: relay.encPub },
    onwardRoute: [bob.vid],
  });
  const layer = await unpack(wire, { receiverDecryptionKey: relay.encPriv, senderSigningKey: alice.sigPub });
  assert.equal(layer.messageType, "routed");
  assert.equal(layer.receiver, relay.vid);
  const step = nextHop(layer.hops, layer.payload);
  assert.equal(step.kind, "forward");
  if (step.kind !== "forward") return;
  assert.equal(step.next, bob.vid);
  assert.deepEqual(step.remaining, []);
  const opened = await unpackTrustTask(step.inner, bobOpens);
  assert.deepEqual(opened.document, doc());
  assert.equal(opened.transport.peer, alice.vid);
});

test("the delivery id is sealed in the inner message of nested and routed carriage", async () => {
  const envelope = new Envelope(doc()).withDeliveryId("dlv-inner");
  const nested = await packEnvelopeNested(envelope, { ...direct, intermediary: { vid: mediator.vid, encryptionKey: mediator.encPub } });
  const n = await unpack(nested, { receiverDecryptionKey: mediator.encPriv, senderSigningKey: alice.sigPub });
  assert.equal(new TextDecoder().decode(n.payload).includes("dlv-inner"), false);
  assert.equal((await unpackTrustTask(n.payload, bobOpens)).deliveryId, "dlv-inner");

  const routed = await packEnvelopeRouted(envelope, { ...direct, firstHop: { vid: relay.vid, encryptionKey: relay.encPub }, onwardRoute: [bob.vid] });
  const r = await unpack(routed, { receiverDecryptionKey: relay.encPriv, senderSigningKey: alice.sigPub });
  const step = nextHop(r.hops, r.payload);
  assert.equal((await unpackTrustTask(step.inner, bobOpens)).deliveryId, "dlv-inner");
});

// ── Delivery id ─────────────────────────────────────────────────────────────

test("delivery id: sent, surfaced beside the document, never in it", async () => {
  const wire = await packEnvelope(new Envelope(doc()).withDeliveryId("dlv-1"), direct);
  const opened = await unpackTrustTask(wire, bobOpens);
  assert.equal(opened.deliveryId, "dlv-1");
  assert.equal(opened.transport.deliveryId, "dlv-1");
  assert.deepEqual(opened.document, doc());
  assert.deepEqual(opened.transport.deriveParties(), { issuer: alice.vid, recipient: bob.vid });
});

test("delivery id: packTrustTask sends none, and no receipt is built", async () => {
  const opened = await unpackTrustTask(await packTrustTask(doc(), direct), bobOpens);
  assert.equal(opened.deliveryId, undefined);
  assert.equal(opened.transport.deliveryReceipt("urn:uuid:r"), undefined);
});

test("delivery id: the same document under another delivery id is still a duplicate", async () => {
  const c = consumer();
  const calls: string[] = [];
  const handler = (d: TrustTaskDocument<{ text: string }>) => {
    calls.push(d.payload.text);
    return respondWith<{ text: string }, { text: string }>(d, "urn:uuid:resp", { text: "ok" });
  };
  const first = await c.receive(await packEnvelope(new Envelope(doc()).withDeliveryId("dlv-a"), direct), echoSpec, handler);
  const again = await c.receive(await packEnvelope(new Envelope(doc()).withDeliveryId("dlv-b"), direct), echoSpec, handler);
  assert.equal(first.outcome.kind, "handled");
  assert.equal(again.outcome.kind, "duplicate");
  assert.equal(first.deliveryId, "dlv-a");
  assert.equal(again.deliveryId, "dlv-b");
  assert.deepEqual(calls, ["hello"]);
  // A receipt is still owed for the duplicate, confirming its own id.
  assert.equal(c.deliveryReceipt(again, "urn:uuid:r2")?.payload.confirms, "dlv-b");
});

test("delivery id: the consumer's receipt goes from bob to alice, sealed with no delivery id", async () => {
  const c = consumer({ now: () => Date.parse("2026-06-01T12:00:07.900Z") });
  const opened = await c.open(await packEnvelope(new Envelope(doc()).withDeliveryId("dlv-r"), direct));
  assert.equal(opened.deliveryId, "dlv-r");
  const received = await c.consume(opened, echoSpec, () => undefined);
  const receipt = c.deliveryReceipt(received, "urn:uuid:receipt");
  assert.deepEqual(receipt, {
    id: "urn:uuid:receipt",
    type: RECEIPT_TYPE,
    issuer: bob.vid,
    recipient: alice.vid,
    issuedAt: "2026-06-01T12:00:07Z",
    payload: { confirms: "dlv-r" },
  });
  const back = await unpackTrustTask(await c.packDocument(receipt!, alice.vid), {
    recipientVid: alice.vid,
    senderVid: bob.vid,
    keys: { receiverDecryptionKey: alice.encPriv, senderSigningKey: bob.sigPub },
  });
  assert.equal(back.document.type, RECEIPT_TYPE);
  assert.equal(back.deliveryId, undefined);
});

test("delivery id: an invalid one is refused on send, dropped on receipt", async () => {
  assert.throws(() => new Envelope(doc()).withDeliveryId(""));
  assert.throws(() => new TspTransport(bob.vid, alice.vid, "x".repeat(257)));
  assert.equal(new TspTransport(bob.vid, alice.vid).withDeliveryId("😀".repeat(256)).deliveryId, "😀".repeat(256));
});

// ── The envelope, sealed ────────────────────────────────────────────────────

async function sealPayload(text: string): Promise<Uint8Array> {
  const { pack } = await import("@openvtc/vti-tsp-js");
  return (await pack(new TextEncoder().encode(text), alice.vid, bob.vid, direct.keys)).bytes;
}

for (const [payload, failure] of [
  ["null", "invalidBody"],
  ["7", "invalidBody"],
  ['"x"', "invalidBody"],
  [`["https://trusttasks.org/binding/tsp/0.1/envelope", {}]`, "invalidBody"],
  [`{"type":"https://trusttasks.org/binding/tsp/0.1/envelope","document":{},"document":{"id":"a","type":"b"}}`, "invalidBody"],
  [`{"type":"https://trusttasks.org/binding/tsp/0.1/envelope/","document":{"id":"a","type":"b"}}`, "wrongEnvelopeType"],
] as const) {
  test(`a sealed payload ${payload.slice(0, 40)} is ${failure}, not a crash`, async () => {
    await assert.rejects(
      unpackTrustTask(await sealPayload(payload), bobOpens),
      (e: unknown) => e instanceof TspEnvelopeError && e.failure === failure && e.sender === alice.vid,
    );
  });
}

// ── The low-level sender check ──────────────────────────────────────────────

test("unpack: a message naming a sender other than the one whose key verified it is senderMismatch", async () => {
  // Alice's key signs a message claiming to be from mallory.
  const wire = await packTrustTask(doc(), { ...direct, senderVid: "did:example:mallory" });
  await assert.rejects(unpackTrustTask(wire, bobOpens), (e: unknown) => e instanceof TspEnvelopeError && e.failure === "senderMismatch");
  // Without senderVid the caller has not said whose key it is (unchanged).
  const { senderVid: _omitted, ...withoutSender } = bobOpens;
  assert.equal((await unpackTrustTask(wire, withoutSender)).transport.peer, "did:example:mallory");
});

// ── Consumer options ────────────────────────────────────────────────────────

test("consumer: extendsIndex follows a third-party extends chain", async () => {
  const base = "https://example.com/spec/widgets/put/";
  const spec = {
    typeUri: `${base}0.1`,
    isBearer: false,
    isProofRequired: false,
    isRecipientRequired: false,
    payloadSchema: { type: "object", properties: { text: { type: "string" } } },
  } as unknown as Spec;
  const run = async (c: TspConsumer) =>
    c.receive(await packTrustTask(doc({ type: `${base}0.2` }), direct), spec, (d: TrustTaskDocument<unknown>) =>
      respondWith<unknown, unknown>(d, "urn:uuid:resp", {}),
    );
  const code = (r: { reply?: Uint8Array }) =>
    r.reply && (JSON.parse(new TextDecoder().decode(r.reply)) as ErrorResponse).payload.code;

  assert.equal(code(await run(consumer())), "unsupportedVersion");
  const forward = await run(consumer({ extendsIndex: { [`${base}0.2`]: "0.1" } }));
  assert.equal(forward.outcome.kind, "handled");
  const fn = await run(consumer({ extendsIndex: (bare) => (bare === `${base}0.2` ? "0.1" : null) }));
  assert.equal(fn.outcome.kind, "handled");
});

test("consumer: recognizedExtensions reaches the core's extCritical check", async () => {
  const payload = { text: "hi", ext: { "org.example.a": 1 }, extCritical: ["org.example.a"] };
  const run = async (c: TspConsumer) =>
    c.receive(await packTrustTask(doc({ payload }), direct), echoSpec, (d: TrustTaskDocument<unknown>) =>
      respondWith<unknown, unknown>(d, "urn:uuid:resp", {}),
    );
  const refused = await run(consumer());
  assert.equal(refused.outcome.kind, "rejected");
  assert.equal((JSON.parse(new TextDecoder().decode(refused.reply!)) as ErrorResponse).payload.code, "unsupportedExtension");
  const accepted = await run(consumer({ recognizedExtensions: ["org.example.a"] }));
  assert.equal(accepted.outcome.kind, "handled");
});
