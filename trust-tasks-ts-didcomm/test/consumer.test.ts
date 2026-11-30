import { test } from "node:test";
import assert from "node:assert/strict";
import type { ErrorResponse, SpecPolicy, TrustTaskDocument } from "@openvtc/trust-tasks/runtime";
import { InMemoryReplayGuard, respondWith } from "@openvtc/trust-tasks/runtime";
import {
  packTrustTask,
  unpackTrustTask,
  DidcommConsumer,
  DidcommEnvelopeError,
  DOCUMENT_TOO_LARGE_WIRE_MESSAGE,
  RECEIPT_TYPE,
  deliveryReceipt,
  type DidcommConsumerConfig,
  type Received,
} from "../src/index.js";
import { unpack } from "@openvtc/vti-didcomm-js/unpack";
import { party, resolverOf, echoDoc, echoSpec, echoType, now, rawAuthcrypt, envelope, type Echo } from "./helpers.js";

const alice = party("alice", 1);
const bob = party("bob", 2);
const carol = party("carol", 3);

function consumer(overrides: Partial<DidcommConsumerConfig> = {}): DidcommConsumer {
  let n = 0;
  return new DidcommConsumer({
    recipient: bob.identity,
    resolveSender: resolverOf(alice, carol),
    now,
    newErrorId: () => `urn:uuid:err-${++n}`,
    ...overrides,
  });
}

function echoHandler(calls: { n: number }) {
  return (doc: TrustTaskDocument<Echo>) => {
    calls.n++;
    return respondWith(doc, `urn:uuid:resp-${calls.n}`, { text: doc.payload.text }, () => "2026-06-01T12:00:01Z");
  };
}

function send(doc: Record<string, unknown>, extra: { deliveryId?: string } = {}) {
  return packTrustTask(doc, { sender: alice.identity, recipient: bob.key, ...extra });
}

function errorOf(received: Received<unknown>): ErrorResponse {
  assert.equal(received.outcome.kind, "rejected", JSON.stringify(received.outcome));
  return (received.outcome as { kind: "rejected"; error: ErrorResponse }).error;
}

test("handled: the response is sealed back to the authenticated sender", async () => {
  const c = consumer();
  const calls = { n: 0 };
  const received = await c.receive<Echo, Echo>(await send(echoDoc()), echoSpec, echoHandler(calls));
  assert.equal(received.outcome.kind, "handled");
  assert.equal(calls.n, 1);
  assert.equal(received.transport.peer, alice.did);
  assert.ok(received.reply);

  const replyWire = await c.packReply(received);
  const back = await unpackTrustTask(replyWire, { recipient: alice.identity, resolveSender: resolverOf(bob) });
  assert.equal(back.transport.peer, bob.did);
  const response = back.document as TrustTaskDocument<Echo>;
  assert.equal(response.type, `${echoType}#response`);
  assert.equal(response.payload.text, "hello");
  // §3.1 on the way back: thid is the response's threadId (the request's id).
  assert.equal(back.thid, response.threadId ?? response.id);
});

test("§2.1: the delivery id is surfaced, is not sent on the reply, and is not the replay key", async () => {
  const c = consumer();
  const calls = { n: 0 };
  const first = await c.receive<Echo, Echo>(await send(echoDoc(), { deliveryId: "dlv-a" }), echoSpec, echoHandler(calls));
  assert.equal(first.deliveryId, "dlv-a");
  const raw = await unpack(await c.packReply(first), { kid: alice.identity.kid, privateJwk: alice.identity.privateJwk }, { publicJwk: bob.key.publicJwk });
  assert.equal((raw.message as Record<string, unknown>).delivery_id, undefined);

  // The same document under another delivery id is still the same document.
  const second = await c.receive<Echo, Echo>(await send(echoDoc(), { deliveryId: "dlv-b" }), echoSpec, echoHandler(calls));
  assert.equal(second.outcome.kind, "duplicate");
  assert.equal(second.deliveryId, "dlv-b");
  assert.equal(calls.n, 1);
});

test("§6.1: a re-delivery under a fresh DIDComm id is absorbed, the first response returned", async () => {
  const c = consumer();
  const calls = { n: 0 };
  const wireA = await send(echoDoc());
  const wireB = await send(echoDoc());
  const idA = (await unpackTrustTask(wireA, { recipient: bob.identity, resolveSender: resolverOf(alice) })).messageId;
  const idB = (await unpackTrustTask(wireB, { recipient: bob.identity, resolveSender: resolverOf(alice) })).messageId;
  assert.notEqual(idA, idB);

  const first = await c.receive<Echo, Echo>(wireA, echoSpec, echoHandler(calls));
  const again = await c.receive<Echo, Echo>(wireB, echoSpec, echoHandler(calls));
  assert.equal(calls.n, 1);
  assert.equal(again.outcome.kind, "duplicate");
  assert.deepEqual(again.reply, first.reply);
});

test("§6.1: the record is on by default and shared through the guard option", async () => {
  const guard = new InMemoryReplayGuard();
  const calls = { n: 0 };
  await consumer({ guard }).receive<Echo, Echo>(await send(echoDoc()), echoSpec, echoHandler(calls));
  const replica = await consumer({ guard }).receive<Echo, Echo>(await send(echoDoc()), echoSpec, echoHandler(calls));
  assert.equal(replica.outcome.kind, "duplicate");
  assert.equal(calls.n, 1);

  const off = consumer({ replayProtection: false });
  await off.receive<Echo, Echo>(await send(echoDoc()), echoSpec, echoHandler(calls));
  await off.receive<Echo, Echo>(await send(echoDoc()), echoSpec, echoHandler(calls));
  assert.equal(calls.n, 3);
});

test("§6.1: another document under a reused id is idConflict", async () => {
  const c = consumer();
  const calls = { n: 0 };
  await c.receive<Echo, Echo>(await send(echoDoc()), echoSpec, echoHandler(calls));
  const clash = await c.receive<Echo, Echo>(await send(echoDoc({ payload: { text: "different" } })), echoSpec, echoHandler(calls));
  assert.equal(errorOf(clash).payload.code, "idConflict");
  assert.equal(calls.n, 1);
});

test("§3.1: a thread disagreement is malformedRequest to the authenticated sender, before the record", async () => {
  const c = consumer();
  const calls = { n: 0 };
  const doc = echoDoc({ threadId: "urn:uuid:in-band" });
  const wire = await rawAuthcrypt(alice.identity, bob.key, envelope(alice, bob, doc, { thid: "urn:uuid:transport" }));
  const received = await c.receive<Echo, Echo>(wire, echoSpec, echoHandler(calls));
  const error = errorOf(received);
  assert.equal(error.payload.code, "malformedRequest");
  assert.match(String(error.payload.message), /thid/);
  assert.equal(error.recipient, alice.did);
  assert.equal(error.issuer, bob.did);
  assert.equal(error.threadId, "urn:uuid:in-band");
  assert.equal(calls.n, 0);
  assert.ok(received.reply);

  // pthid likewise.
  const p = await rawAuthcrypt(alice.identity, bob.key, envelope(alice, bob, echoDoc({ parentThreadId: "a" }), { pthid: "b" }));
  assert.equal(errorOf(await c.receive<Echo, Echo>(p, echoSpec, echoHandler(calls))).payload.code, "malformedRequest");

  // Nothing was recorded: the same document, correctly threaded, executes.
  const ok = await c.receive<Echo, Echo>(await send(doc), echoSpec, echoHandler(calls));
  assert.equal(ok.outcome.kind, "handled");
});

test("§3.1: a header and an absent member are not compared", async () => {
  const c = consumer();
  const calls = { n: 0 };
  const wire = await rawAuthcrypt(alice.identity, bob.key, envelope(alice, bob, echoDoc(), { thid: "urn:uuid:didcomm-only" }));
  assert.equal((await c.receive<Echo, Echo>(wire, echoSpec, echoHandler(calls))).outcome.kind, "handled");
});

test("§4: a body that is not a Trust Task document is malformedRequest to the authenticated sender", async () => {
  const calls = { n: 0 };
  for (const body of ["a string", [1, 2], null, { id: "urn:uuid:x", type: echoType }]) {
    const wire = await rawAuthcrypt(alice.identity, bob.key, envelope(alice, bob, body));
    const received = await consumer().receive<Echo, Echo>(wire, echoSpec, echoHandler(calls));
    const error = errorOf(received);
    assert.equal(error.payload.code, "malformedRequest");
    assert.equal(error.recipient, alice.did);
    assert.equal(error.issuer, bob.did);
  }
  const noBody = envelope(alice, bob, undefined);
  delete noBody.body;
  const received = await consumer().receive<Echo, Echo>(await rawAuthcrypt(alice.identity, bob.key, noBody), echoSpec, echoHandler(calls));
  assert.equal(errorOf(received).payload.code, "malformedRequest");
  assert.equal(calls.n, 0);
});

test("an envelope-level refusal throws: there is nobody authenticated to answer", async () => {
  const c = consumer({ allowedSenders: new Set([carol.did]) });
  await assert.rejects(
    c.receive<Echo, Echo>(await send(echoDoc()), echoSpec, echoHandler({ n: 0 })),
    (e: unknown) => e instanceof DidcommEnvelopeError && e.failure === "senderNotAllowed",
  );
});

test("an in-band issuer other than the authenticated sender is identityMismatch, routed to the sender", async () => {
  const received = await consumer().receive<Echo, Echo>(await send(echoDoc({ issuer: carol.did })), echoSpec, echoHandler({ n: 0 }));
  const error = errorOf(received);
  assert.equal(error.payload.code, "identityMismatch");
  assert.equal(error.recipient, alice.did);
});

test("freshness: a stale document is refused", async () => {
  const received = await consumer().receive<Echo, Echo>(await send(echoDoc({ issuedAt: "2026-05-01T12:00:00Z" })), echoSpec, echoHandler({ n: 0 }));
  assert.equal(errorOf(received).payload.code, "expired");
});

test("SPEC §12.4: a document over the spec's maxDocumentBytes is refused before the handler", async () => {
  const bounded = { typeUri: echoType, maxDocumentBytes: 300 } as unknown as SpecPolicy;
  const calls = { n: 0 };
  const big = await consumer().receive<Echo, Echo>(await send(echoDoc({ payload: { text: "x".repeat(400) } })), bounded, echoHandler(calls));
  const error = errorOf(big);
  assert.equal(error.payload.code, "malformedRequest");
  assert.equal(error.payload.message, DOCUMENT_TOO_LARGE_WIRE_MESSAGE);
  const small = await consumer().receive<Echo, Echo>(await send(echoDoc()), bounded, echoHandler(calls));
  assert.equal(small.outcome.kind, "handled");
  assert.equal(calls.n, 1);
});

test("a proof is refused when no verifier is configured", async () => {
  const proof = { type: "DataIntegrityProof", cryptosuite: "eddsa-jcs-2022", proofValue: "z" };
  const received = await consumer().receive<Echo, Echo>(await send(echoDoc({ proof })), echoSpec, echoHandler({ n: 0 }));
  assert.equal(errorOf(received).payload.code, "malformedRequest");
});

test("extends: a later version is read forward, and its proof verified over the document as received", async () => {
  const v02 = "https://trusttasks.org/spec/example/echo/0.2";
  const extendsIndex = { [v02]: "0.1" };
  const proof = { type: "DataIntegrityProof", cryptosuite: "eddsa-jcs-2022", proofValue: "z" };
  const sent = echoDoc({ type: v02, recipient: bob.did, payload: { text: "hi", addedIn02: true }, proof });
  const seen: unknown[] = [];
  const c = consumer({
    extendsIndex,
    proofVerifier: { verify: (doc) => (seen.push(doc), true) },
  });
  const calls = { n: 0 };
  const received = await c.receive<Echo, Echo>(await send(sent), echoSpec, echoHandler(calls));
  assert.equal(received.outcome.kind, "handled", JSON.stringify(received.outcome));
  assert.equal(calls.n, 1);
  assert.deepEqual(seen, [sent]);

  // Without the declaration the later version is unsupportedVersion.
  const plain = await consumer().receive<Echo, Echo>(await send(echoDoc({ type: v02, id: "urn:uuid:other" })), echoSpec, echoHandler(calls));
  assert.equal(errorOf(plain).payload.code, "unsupportedVersion");
});

test("recognizedExtensions: a critical ext namespace is refused unless recognised", async () => {
  const payload = { text: "hi", ext: { "org.example.a": 1 }, extCritical: ["org.example.a"] };
  const refused = await consumer().receive<Echo, Echo>(await send(echoDoc({ payload })), echoSpec, echoHandler({ n: 0 }));
  assert.equal(errorOf(refused).payload.code, "unsupportedExtension");
  const accepted = await consumer({ recognizedExtensions: ["org.example.a"] }).receive<Echo, Echo>(
    await send(echoDoc({ payload })),
    echoSpec,
    echoHandler({ n: 0 }),
  );
  assert.equal(accepted.outcome.kind, "handled");
});

test("a handler refusal is sealed back like any reply", async () => {
  const c = consumer();
  const received = await c.receive<Echo, Echo>(await send(echoDoc()), echoSpec, (doc) => ({
    id: "urn:uuid:refusal",
    type: "https://trusttasks.org/spec/trust-task-error/0.2",
    threadId: doc.id,
    recipient: alice.did,
    issuer: bob.did,
    issuedAt: "2026-06-01T12:00:01Z",
    payload: { code: "permissionDenied", message: "no", retryable: false },
  }) as unknown as ErrorResponse);
  assert.equal(received.outcome.kind, "rejected");
  const back = await unpackTrustTask(await c.packReply(received), { recipient: alice.identity, resolveSender: resolverOf(bob) });
  assert.equal((back.document as { id: string }).id, "urn:uuid:refusal");
});

test("a fire-and-forget success has nothing to reply with", async () => {
  const c = consumer();
  const received = await c.receive<Echo, never>(await send(echoDoc()), echoSpec, () => undefined);
  assert.equal(received.outcome.kind, "accepted");
  assert.equal(received.reply, undefined);
  await assert.rejects(c.packReply(received));
});

test("§2.1: the receipt a delivery id requests, sealed back without one of its own", async () => {
  const c = consumer();
  const received = await c.receive<Echo, Echo>(await send(echoDoc(), { deliveryId: "dlv-r" }), echoSpec, echoHandler({ n: 0 }));
  const receipt = deliveryReceipt(received, "urn:uuid:receipt-1", () => "2026-06-01T12:00:02Z");
  assert.deepEqual(receipt, {
    id: "urn:uuid:receipt-1",
    type: RECEIPT_TYPE,
    issuedAt: "2026-06-01T12:00:02Z",
    payload: { confirms: "dlv-r" },
    recipient: alice.did,
    issuer: bob.did,
  });
  const wire = await packTrustTask(receipt!, { sender: bob.identity, recipient: received.senderKey });
  const back = await unpackTrustTask(wire, { recipient: alice.identity, resolveSender: resolverOf(bob) });
  assert.equal(back.deliveryId, undefined);
  assert.deepEqual(back.document, receipt);

  const none = await c.receive<Echo, Echo>(await send(echoDoc({ id: "urn:uuid:no-dlv" })), echoSpec, echoHandler({ n: 0 }));
  assert.equal(deliveryReceipt(none), undefined);
});
