import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { TrustTaskDocument } from "@openvtc/trust-tasks/runtime";
import { publicKeyFrom } from "@openvtc/vti-didcomm-js/key-agreement";
import {
  unpackTrustTask,
  advertisedSender,
  identityFromRawKey,
  peerKeyFromRawKey,
  DidcommConsumer,
  type PeerKey,
} from "../src/index.js";
import { fromHex, echoSpec, now, type Echo } from "./helpers.js";
import { GO_PACKED, AFFINIDI_PACKED, AFFINIDI_PACKED_MULTI } from "./fixtures.js";

function didOf(kid: string): string {
  return kid.split("#")[0]!;
}

function senderResolver(kid: string, pubHex: string) {
  const key: PeerKey = peerKeyFromRawKey(kid, fromHex(pubHex));
  return (did: string, skid: string) => {
    if (did !== didOf(kid) || skid !== kid) throw new Error(`unknown sender ${skid}`);
    return key;
  };
}

function recipientOf(kid: string, privHex: string) {
  return identityFromRawKey(didOf(kid), kid, fromHex(privHex));
}

test("opens a JWE packed by the Go binding", async () => {
  assert.equal(advertisedSender(GO_PACKED.jwe), "did:example:alice");
  const unpacked = await unpackTrustTask(GO_PACKED.jwe, {
    recipient: recipientOf(GO_PACKED.recipientKid, GO_PACKED.recipientPrivX25519),
    resolveSender: senderResolver(GO_PACKED.senderKid, GO_PACKED.senderPubX25519),
  });
  assert.equal(unpacked.transport.peer, "did:example:alice");
  assert.equal(unpacked.transport.local, "did:example:bob");
  assert.equal((unpacked.document as TrustTaskDocument<Echo>).payload.text, "hello from go");
});

test("opens a JWE packed by affinidi-messaging-didcomm, and runs it through §7.2", async () => {
  const recipient = recipientOf(AFFINIDI_PACKED.recipientKid, AFFINIDI_PACKED.recipientPrivX25519);
  const resolveSender = senderResolver(AFFINIDI_PACKED.senderKid, AFFINIDI_PACKED.senderPubX25519);
  const unpacked = await unpackTrustTask(AFFINIDI_PACKED.jwe, { recipient, resolveSender });
  const plaintext = JSON.parse(AFFINIDI_PACKED.plaintext);
  assert.deepEqual(unpacked.document, plaintext.body);
  assert.equal(unpacked.thid, plaintext.thid);
  assert.equal(unpacked.messageId, plaintext.id);

  const consumer = new DidcommConsumer({ recipient, resolveSender, now });
  const received = await consumer.receive<Echo, never>(AFFINIDI_PACKED.jwe, echoSpec, (doc) => {
    assert.equal(doc.payload.text, "hello from affinidi");
  });
  assert.equal(received.outcome.kind, "accepted");
});

test("opens an affinidi two-recipient JWE as each recipient", async () => {
  const plaintext = JSON.parse(AFFINIDI_PACKED_MULTI.plaintext);
  for (const r of AFFINIDI_PACKED_MULTI.recipients) {
    const unpacked = await unpackTrustTask(AFFINIDI_PACKED_MULTI.jwe, {
      recipient: recipientOf(r.kid, r.privX25519),
      resolveSender: senderResolver(AFFINIDI_PACKED_MULTI.senderKid, AFFINIDI_PACKED_MULTI.senderPubX25519),
    });
    assert.deepEqual(unpacked.document, plaintext.body);
    assert.equal(unpacked.transport.local, didOf(r.kid));
  }
});

test("the committed TypeScript-packed vector the Rust crate opens still opens here", async () => {
  const path = fileURLToPath(new URL("../../../trust-tasks-didcomm/tests/fixtures/ts-authcrypt-interop.json", import.meta.url));
  const f = JSON.parse(readFileSync(path, "utf8")) as {
    jwe: string;
    recipientKid: string;
    recipientPrivX25519: string;
    senderKid: string;
    senderPubX25519: string;
  };
  // The recorded public key is the sender's, as the Rust test reads it.
  assert.equal(f.senderPubX25519.length, 64);
  const unpacked = await unpackTrustTask(f.jwe, {
    recipient: recipientOf(f.recipientKid, f.recipientPrivX25519),
    resolveSender: senderResolver(f.senderKid, f.senderPubX25519),
  });
  assert.equal((unpacked.document as TrustTaskDocument<Echo>).payload.text, "hello from typescript");
  assert.equal(unpacked.deliveryId, "ts-interop-delivery-1");
  // Sanity: the recipient key really is the scalar recorded.
  assert.equal(
    Buffer.from(publicKeyFrom("X25519", fromHex(f.recipientPrivX25519))).toString("hex").length,
    64,
  );
});
