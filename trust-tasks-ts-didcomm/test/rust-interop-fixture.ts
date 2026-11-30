// Writes trust-tasks-didcomm/tests/fixtures/ts-authcrypt-interop.json: a JWE
// packed by this package (on @openvtc/vti-didcomm-js) with fixed X25519 keys,
// which trust-tasks-didcomm/tests/interop.rs opens with affinidi-messaging-didcomm
// (the TypeScript -> Rust direction). `npm run rust-interop-fixture`.
//
// Fixed keys: sender scalar 0x15 (did:example:alice#key-x25519-1), recipient
// scalar 0x17 (did:example:bob#key-x25519-1). Not run by `npm test`.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { publicKeyFrom } from "@openvtc/vti-didcomm-js/key-agreement";
import { packTrustTask, identityFromRawKey, peerKeyFromRawKey } from "../src/index.js";

const hex = (b: Uint8Array) => Buffer.from(b).toString("hex");
const senderPriv = new Uint8Array(32).fill(0x15);
const recipientPriv = new Uint8Array(32).fill(0x17);
const senderKid = "did:example:alice#key-x25519-1";
const recipientKid = "did:example:bob#key-x25519-1";

const jwe = await packTrustTask(
  {
    id: "urn:uuid:00000000-0000-4000-8000-000000000003",
    type: "https://trusttasks.org/spec/example/echo/0.1",
    issuedAt: "2026-06-01T12:00:00Z",
    threadId: "urn:uuid:00000000-0000-4000-8000-0000000000aa",
    payload: { text: "hello from typescript" },
  },
  {
    sender: identityFromRawKey("did:example:alice", senderKid, senderPriv),
    recipient: peerKeyFromRawKey(recipientKid, publicKeyFrom("X25519", recipientPriv)),
    deliveryId: "ts-interop-delivery-1",
  },
);

const out = fileURLToPath(new URL("../../../trust-tasks-didcomm/tests/fixtures/ts-authcrypt-interop.json", import.meta.url));
writeFileSync(
  out,
  JSON.stringify(
    {
      jwe,
      recipientKid,
      recipientPrivX25519: hex(recipientPriv),
      senderKid,
      senderPubX25519: hex(publicKeyFrom("X25519", senderPriv)),
    },
    null,
    2,
  ) + "\n",
);
console.log(`wrote ${out}`);
