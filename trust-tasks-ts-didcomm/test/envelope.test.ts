import { test } from "node:test";
import assert from "node:assert/strict";
import { packAnoncrypt } from "@openvtc/vti-didcomm-js/anoncrypt";
import { unpack } from "@openvtc/vti-didcomm-js/unpack";
import {
  packTrustTask,
  unpackTrustTask,
  advertisedSender,
  threadRefusal,
  routeVia,
  BINDING_URI,
  ENVELOPE_TYPE,
  MAX_DELIVERY_ID_LENGTH,
  DidcommEnvelopeError,
  type DidcommFailureKind,
} from "../src/index.js";
import { party, resolverOf, echoDoc, rawAuthcrypt, envelope } from "./helpers.js";

const alice = party("alice", 1);
const bob = party("bob", 2);
const carol = party("carol", 3);
const mallory = party("mallory", 4);

function refusedWith(failure: DidcommFailureKind, sender?: string) {
  return (e: unknown) => {
    assert.ok(e instanceof DidcommEnvelopeError, `expected DidcommEnvelopeError, got ${String(e)}`);
    assert.equal(e.failure, failure, e.message);
    if (sender !== undefined) assert.equal(e.sender, sender);
    return true;
  };
}

async function openAsBob(wire: string, resolve = resolverOf(alice, mallory)) {
  return unpackTrustTask(wire, { recipient: bob.identity, resolveSender: resolve });
}

test("the binding constants are the ones bindings/didcomm/0.2 declares", () => {
  assert.equal(BINDING_URI, "https://trusttasks.org/binding/didcomm/0.2");
  assert.equal(ENVELOPE_TYPE, "https://trusttasks.org/binding/didcomm/0.1/envelope");
});

test("round trip: the body, the authenticated sender and the recipient", async () => {
  const doc = echoDoc();
  const wire = await packTrustTask(doc, { sender: alice.identity, recipient: bob.key });
  assert.equal(advertisedSender(wire), alice.did);
  assert.equal(advertisedSender(new TextEncoder().encode(wire)), alice.did);
  const unpacked = await openAsBob(wire);
  assert.deepEqual(unpacked.document, doc);
  assert.equal(unpacked.transport.peer, alice.did);
  assert.equal(unpacked.transport.local, bob.did);
  assert.equal(unpacked.transport.bindingUri(), BINDING_URI);
  assert.deepEqual(unpacked.transport.deriveParties(), { issuer: alice.did, recipient: bob.did });
  assert.deepEqual(unpacked.senderKey, alice.key);
  // §2: the DIDComm id is fresh, never the document's.
  assert.ok(unpacked.messageId?.startsWith("urn:uuid:"));
  assert.notEqual(unpacked.messageId, doc.id);
  assert.equal(unpacked.deliveryId, undefined);
});

test("P-256 key agreement round-trips", async () => {
  const a = party("alice-p256", 5, "P-256");
  const b = party("bob-p256", 6, "P-256");
  const wire = await packTrustTask(echoDoc(), { sender: a.identity, recipient: b.key });
  const unpacked = await unpackTrustTask(wire, { recipient: b.identity, resolveSender: resolverOf(a) });
  assert.equal(unpacked.transport.peer, a.did);
});

test("§3.1: thid is the threadId, falling back to the id; pthid the parentThreadId", async () => {
  const plain = await openAsBob(await packTrustTask(echoDoc(), { sender: alice.identity, recipient: bob.key }));
  assert.equal(plain.thid, "urn:uuid:00000000-0000-4000-8000-000000000001");
  assert.equal(plain.pthid, undefined);

  const threaded = await openAsBob(
    await packTrustTask(echoDoc({ threadId: "urn:uuid:thread", parentThreadId: "urn:uuid:parent" }), {
      sender: alice.identity,
      recipient: bob.key,
    }),
  );
  assert.equal(threaded.thid, "urn:uuid:thread");
  assert.equal(threaded.pthid, "urn:uuid:parent");
  assert.equal(threadRefusal(threaded), undefined);
});

test("§3.1: a disagreement only where both sides are present, as malformedRequest", () => {
  const document = { id: "a", threadId: "t", parentThreadId: "p" };
  assert.equal(threadRefusal({ document, thid: undefined, pthid: undefined }), undefined);
  assert.equal(threadRefusal({ document: { id: "a" }, thid: "x", pthid: "y" }), undefined);
  const thid = threadRefusal({ document, thid: "other", pthid: "p" });
  assert.equal(thid?.code, "malformedRequest");
  assert.match(thid!.message, /thid .* threadId/);
  assert.doesNotMatch(thid!.message, /other/); // no values on the wire
  assert.equal(threadRefusal({ document, thid: "t", pthid: "other" })?.code, "malformedRequest");
});

test("the plaintext does not leak into the envelope", async () => {
  const wire = await packTrustTask(echoDoc({ payload: { text: "top-secret" } }), { sender: alice.identity, recipient: bob.key });
  assert.equal(wire.includes("top-secret"), false);
});

test("§2.1: delivery_id is sent and surfaced", async () => {
  const wire = await packTrustTask(echoDoc(), { sender: alice.identity, recipient: bob.key, deliveryId: "dlv-1" });
  assert.equal((await openAsBob(wire)).deliveryId, "dlv-1");
  // The header itself, as the plaintext carries it.
  const raw = await unpack(wire, { kid: bob.identity.kid, privateJwk: bob.identity.privateJwk }, { publicJwk: alice.key.publicJwk });
  assert.equal((raw.message as Record<string, unknown>).delivery_id, "dlv-1");
});

test("§2.1: a delivery id is 1 to 256 characters, counted as characters", async () => {
  const params = { sender: alice.identity, recipient: bob.key };
  await assert.rejects(packTrustTask(echoDoc(), { ...params, deliveryId: "" }), RangeError);
  await assert.rejects(packTrustTask(echoDoc(), { ...params, deliveryId: "x".repeat(MAX_DELIVERY_ID_LENGTH + 1) }), RangeError);
  // 256 astral characters are 512 UTF-16 code units, and allowed.
  const astral = "\u{1F600}".repeat(MAX_DELIVERY_ID_LENGTH);
  const wire = await packTrustTask(echoDoc(), { ...params, deliveryId: astral });
  assert.equal((await openAsBob(wire)).deliveryId, astral);
});

test("§2.1: an inbound delivery_id of the wrong shape is dropped, not refused", async () => {
  for (const bad of ["", 7, "x".repeat(257)]) {
    const wire = await rawAuthcrypt(alice.identity, bob.key, envelope(alice, bob, echoDoc(), { delivery_id: bad }));
    const unpacked = await openAsBob(wire);
    assert.equal(unpacked.deliveryId, undefined);
    assert.deepEqual(unpacked.document, echoDoc());
  }
});

test("refuses an anoncrypt-only envelope: no authenticated sender", async () => {
  const wire = await packAnoncrypt({ message: envelope(alice, bob, echoDoc()), recipient: bob.key });
  assert.equal(advertisedSender(wire), undefined);
  await assert.rejects(openAsBob(wire), refusedWith("notAuthcrypt"));
});

test("refuses a plaintext message and a bare JWS", async () => {
  await assert.rejects(openAsBob(JSON.stringify(envelope(alice, bob, echoDoc()))), refusedWith("notAuthcrypt"));
  const jws = JSON.stringify({ payload: "eyJ9", signatures: [{ protected: "eyJhbGciOiJFZERTQSJ9", signature: "AA" }] });
  await assert.rejects(openAsBob(jws), refusedWith("notAuthcrypt"));
  await assert.rejects(openAsBob("not json"), refusedWith("notAuthcrypt"));
});

test("refuses a sender kid without a fragment, before resolving it", async () => {
  const wire = await rawAuthcrypt({ kid: alice.did, privateJwk: alice.identity.privateJwk }, bob.key, envelope(alice, bob, echoDoc()));
  assert.equal(advertisedSender(wire), undefined);
  const resolve = resolverOf(alice);
  await assert.rejects(openAsBob(wire, resolve), refusedWith("unqualifiedSenderKid"));
  assert.equal(resolve.calls, 0);
});

test("allowedSenders is checked before the sender is resolved", async () => {
  const wire = await packTrustTask(echoDoc(), { sender: alice.identity, recipient: bob.key });
  const resolve = resolverOf(alice);
  await assert.rejects(
    unpackTrustTask(wire, { recipient: bob.identity, resolveSender: resolve, allowedSenders: new Set([carol.did]) }),
    refusedWith("senderNotAllowed"),
  );
  assert.equal(resolve.calls, 0);
  await assert.rejects(
    unpackTrustTask(wire, { recipient: bob.identity, resolveSender: resolve, allowedSenders: new Set() }),
    refusedWith("senderNotAllowed"),
  );
  const ok = await unpackTrustTask(wire, { recipient: bob.identity, resolveSender: resolve, allowedSenders: new Set([alice.did]) });
  assert.equal(ok.transport.peer, alice.did);
});

test("a message sealed to bob does not open for carol", async () => {
  const wire = await packTrustTask(echoDoc(), { sender: alice.identity, recipient: bob.key });
  const resolve = resolverOf(alice);
  await assert.rejects(
    unpackTrustTask(wire, { recipient: carol.identity, resolveSender: resolve }),
    refusedWith("notForThisRecipient"),
  );
  assert.equal(resolve.calls, 0);
});

test("refuses a message whose to does not name the recipient", async () => {
  const wire = await rawAuthcrypt(alice.identity, bob.key, envelope(alice, carol, echoDoc()));
  await assert.rejects(openAsBob(wire), refusedWith("notForThisRecipient", alice.did));
  const noTo = envelope(alice, bob, echoDoc());
  delete noTo.to;
  await assert.rejects(openAsBob(await rawAuthcrypt(alice.identity, bob.key, noTo)), refusedWith("invalidMessage", alice.did));
});

test("refuses an unresolvable sender, and a resolver answering with another key", async () => {
  const wire = await packTrustTask(echoDoc(), { sender: alice.identity, recipient: bob.key });
  await assert.rejects(openAsBob(wire, resolverOf(carol)), refusedWith("senderUnresolved"));
  await assert.rejects(
    unpackTrustTask(wire, { recipient: bob.identity, resolveSender: () => carol.key }),
    refusedWith("senderUnresolved"),
  );
});

test("a forged skid does not open: mallory cannot speak as alice", async () => {
  const wire = await rawAuthcrypt(
    { kid: alice.key.kid, privateJwk: mallory.identity.privateJwk },
    bob.key,
    envelope(alice, bob, echoDoc()),
  );
  assert.equal(advertisedSender(wire), alice.did); // the claim, unauthenticated
  await assert.rejects(openAsBob(wire), refusedWith("decrypt"));
});

test("the plaintext from must be the authenticated sender", async () => {
  const claimsCarol = await rawAuthcrypt(alice.identity, bob.key, { ...envelope(alice, bob, echoDoc()), from: carol.did });
  await assert.rejects(openAsBob(claimsCarol), refusedWith("senderMismatch"));
  const noFrom = envelope(alice, bob, echoDoc());
  delete noFrom.from;
  await assert.rejects(openAsBob(await rawAuthcrypt(alice.identity, bob.key, noFrom)), refusedWith("senderMismatch"));
});

test("refuses a foreign DIDComm type", async () => {
  const wire = await rawAuthcrypt(alice.identity, bob.key, {
    ...envelope(alice, bob, echoDoc()),
    type: "https://didcomm.org/basicmessage/2.0/message",
  });
  await assert.rejects(openAsBob(wire), refusedWith("wrongEnvelopeType", alice.did));
});

test("refuses a tampered envelope", async () => {
  const wire = JSON.parse(await packTrustTask(echoDoc(), { sender: alice.identity, recipient: bob.key }));
  const c = wire.ciphertext as string;
  wire.ciphertext = (c[0] === "A" ? "B" : "A") + c.slice(1);
  await assert.rejects(openAsBob(JSON.stringify(wire)), refusedWith("decrypt"));
});

test("the body is handed over as received, unvalidated", async () => {
  const wire = await rawAuthcrypt(alice.identity, bob.key, envelope(alice, bob, "not a document"));
  const unpacked = await openAsBob(wire);
  assert.equal(unpacked.document, "not a document");
  assert.equal(unpacked.transport.peer, alice.did);
});

test("a forward per routing key, anoncrypt'd, innermost naming the recipient", async () => {
  const mediator = party("mediator", 7);
  const relay = party("relay", 8);
  const wire = await packTrustTask(echoDoc(), {
    sender: alice.identity,
    recipient: bob.key,
    route: routeVia(relay.key, mediator.key),
  });
  // The first routing key is the outermost hop.
  assert.equal(advertisedSender(wire), undefined);
  const outer = await unpack(wire, { kid: relay.key.kid, privateJwk: relay.identity.privateJwk });
  assert.equal(outer.authenticated, false);
  const outerMsg = outer.message as { type: string; body: { next: string }; attachments: { data: { json: unknown } }[] };
  assert.equal(outerMsg.type, "https://didcomm.org/routing/2.0/forward");
  assert.equal(outerMsg.body.next, mediator.key.kid);

  const inner = await unpack(JSON.stringify(outerMsg.attachments[0].data.json), {
    kid: mediator.key.kid,
    privateJwk: mediator.identity.privateJwk,
  });
  const innerMsg = inner.message as typeof outerMsg;
  assert.equal(innerMsg.body.next, bob.did);

  const delivered = JSON.stringify(innerMsg.attachments[0].data.json);
  assert.equal(advertisedSender(delivered), alice.did);
  const unpacked = await openAsBob(delivered);
  assert.deepEqual(unpacked.document, echoDoc());
  // The forward itself is not a Trust Task envelope: refused as not authcrypt.
  await assert.rejects(
    unpackTrustTask(wire, { recipient: relay.identity, resolveSender: resolverOf(alice) }),
    refusedWith("notAuthcrypt"),
  );
});

test("packTrustTask refuses a sender kid that is not a key of the sender's DID", async () => {
  await assert.rejects(
    packTrustTask(echoDoc(), { sender: { ...alice.identity, kid: alice.did }, recipient: bob.key }),
    TypeError,
  );
  await assert.rejects(
    packTrustTask(echoDoc(), { sender: { ...alice.identity, kid: carol.key.kid }, recipient: bob.key }),
    TypeError,
  );
});

test("route: a hop's name is its next; one key of several DIDs needs a name", async () => {
  const m1 = party("mediator1", 9);
  const m2 = party("mediator2", 10);
  const wire = await packTrustTask(echoDoc(), {
    sender: alice.identity,
    recipient: bob.key,
    route: { hops: [{ keys: [m1.key] }, { keys: [m2.key], name: "did:example:mediator2" }] },
  });
  const outer = await unpack(wire, { kid: m1.key.kid, privateJwk: m1.identity.privateJwk });
  assert.equal((outer.message as { body: { next: string } }).body.next, "did:example:mediator2");

  const params = { sender: alice.identity, recipient: bob.key };
  await assert.rejects(packTrustTask(echoDoc(), { ...params, route: { hops: [] } }), /at least one hop/);
  await assert.rejects(packTrustTask(echoDoc(), { ...params, route: { hops: [{ keys: [] }] } }), /has no keys/);
  await assert.rejects(
    packTrustTask(echoDoc(), { ...params, route: { hops: [{ keys: [m1.key] }, { keys: [m2.key, carol.key] }] } }),
    /keys of different DIDs and no name/,
  );
});

test("route: a hop sealed to several keys is refused — vti-didcomm-js anoncrypts to one recipient", async () => {
  const m1a = party("mediator1", 9);
  const m1b = { ...party("mediator1", 11), key: { ...party("mediator1", 11).key, kid: "did:example:mediator1#key-agreement-2" } };
  await assert.rejects(
    packTrustTask(echoDoc(), { sender: alice.identity, recipient: bob.key, route: { hops: [{ keys: [m1a.key, m1b.key] }] } }),
    (e: unknown) => e instanceof RangeError && /one recipient only/.test(e.message),
  );
});
