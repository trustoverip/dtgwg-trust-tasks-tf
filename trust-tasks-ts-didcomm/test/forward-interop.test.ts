import { test } from "node:test";
import assert from "node:assert/strict";
import { unpack } from "@openvtc/vti-didcomm-js/unpack";
import { publicKeyFrom } from "@openvtc/vti-didcomm-js/key-agreement";
import { privateJwk } from "@openvtc/vti-didcomm-js/jwk";
import { forwardNextChain } from "../src/envelope.js";
import {
  packTrustTask,
  unpackTrustTask,
  identityFromRawKey,
  peerKeyFromRawKey,
  routeVia,
  type PeerKey,
  type Route,
} from "../src/index.js";
import { fromHex } from "./helpers.js";
import { GO_FORWARD } from "./fixtures.js";

type ForwardMessage = { type: string; body: { next: string }; attachments: { data: { json: unknown } }[] };

const keyOf = (k: { kid: string; privX25519: string }): PeerKey =>
  peerKeyFromRawKey(k.kid, publicKeyFrom("X25519", fromHex(k.privX25519)));

/** Peel every forward layer of `wire`, opening hop i with its first key;
 * return the `next` chain and the innermost JWE. */
async function peel(wire: string, hopKeys: { kid: string; privX25519: string }[]): Promise<{ nexts: string[]; inner: string }> {
  const nexts: string[] = [];
  let layer = wire;
  for (const k of hopKeys) {
    const priv = fromHex(k.privX25519);
    const opened = await unpack(layer, { kid: k.kid, privateJwk: privateJwk("X25519", priv, publicKeyFrom("X25519", priv)) });
    assert.equal(opened.authenticated, false, "a forward layer is anoncrypt");
    const msg = opened.message as ForwardMessage;
    assert.equal(msg.type, "https://didcomm.org/routing/2.0/forward");
    nexts.push(msg.body.next);
    layer = JSON.stringify(msg.attachments[0]!.data.json);
  }
  return { nexts, inner: layer };
}

const recipient = identityFromRawKey(GO_FORWARD.recipientDid, GO_FORWARD.recipientKid, fromHex(GO_FORWARD.recipientPrivX25519));
const senderKey = peerKeyFromRawKey(GO_FORWARD.senderKid, fromHex(GO_FORWARD.senderPubX25519));
const resolveSender = () => senderKey;

test("peels a Go-wrapped route, its first hop sealed to two keys", async () => {
  // Each of the first hop's two keys opens its layer.
  for (const first of GO_FORWARD.hops[0]!.keys) {
    const { nexts, inner } = await peel(GO_FORWARD.jwe, [first, GO_FORWARD.hops[1]!.keys[0]!]);
    assert.deepEqual(nexts, GO_FORWARD.hops.map((h) => h.next));
    const unpacked = await unpackTrustTask(inner, { recipient, resolveSender });
    assert.equal(unpacked.transport.peer, "did:example:alice");
  }
});

test("the TypeScript next chain is Go's for the same keys", async () => {
  // The route Go wrapped: hop 0 with both of mediator1's keys, hop 1 mediator2's.
  const goRoute: Route = { hops: GO_FORWARD.hops.map((h) => ({ keys: h.keys.map(keyOf) })) };
  const goChain = GO_FORWARD.hops.map((h) => h.next);
  assert.deepEqual(forwardNextChain(goRoute, GO_FORWARD.recipientDid), goChain);

  // A hop with several keys and no name is named by their shared DID, as Go's
  // Hop.name does — the second hop here, so the first hop's next shows it.
  const m1 = GO_FORWARD.hops[0]!.keys.map(keyOf);
  const m2 = keyOf(GO_FORWARD.hops[1]!.keys[0]!);
  assert.deepEqual(forwardNextChain({ hops: [{ keys: [m2] }, { keys: m1 }] }, GO_FORWARD.recipientDid), [
    "did:example:mediator1",
    GO_FORWARD.recipientDid,
  ]);

  // On the wire: the same route through one key per hop (all vti-didcomm-js can
  // seal to) produces the chain Go's wire carries.
  const wire = await packTrustTask(
    { id: "urn:uuid:ts-forward", type: "https://trusttasks.org/spec/example/echo/0.1", issuedAt: "2026-06-01T12:00:00Z", payload: { text: "hi" } },
    {
      sender: identityFromRawKey("did:example:alice", "did:example:alice#key-x25519-1", new Uint8Array(32).fill(0x11)),
      recipient: peerKeyFromRawKey(GO_FORWARD.recipientKid, publicKeyFrom("X25519", fromHex(GO_FORWARD.recipientPrivX25519))),
      route: routeVia(m1[0]!, m2),
    },
  );
  const { nexts, inner } = await peel(wire, [GO_FORWARD.hops[0]!.keys[0]!, GO_FORWARD.hops[1]!.keys[0]!]);
  assert.deepEqual(nexts, goChain);
  const unpacked = await unpackTrustTask(inner, { recipient, resolveSender });
  assert.equal((unpacked.document as { id: string }).id, "urn:uuid:ts-forward");
});
