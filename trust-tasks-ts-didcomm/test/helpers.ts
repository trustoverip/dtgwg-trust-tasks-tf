import type { SpecPolicy } from "@openvtc/trust-tasks/runtime";
import { publicKeyFrom } from "@openvtc/vti-didcomm-js/key-agreement";
import { pack } from "@openvtc/vti-didcomm-js/pack";
import {
  identityFromRawKey,
  peerKeyFromRawKey,
  ENVELOPE_TYPE,
  type DidcommIdentity,
  type KeyAgreementCurve,
  type PeerKey,
  type ResolveSender,
} from "../src/index.js";

export interface Party {
  did: string;
  identity: DidcommIdentity;
  key: PeerKey;
}

export function party(name: string, seed: number, curve: KeyAgreementCurve = "X25519"): Party {
  const did = `did:example:${name}`;
  const kid = `${did}#key-agreement-1`;
  const priv = new Uint8Array(32).fill(seed);
  const identity = identityFromRawKey(did, kid, priv, curve);
  return { did, identity, key: peerKeyFromRawKey(kid, publicKeyFrom(curve, priv), curve) };
}

export function fromHex(hex: string): Uint8Array {
  return Uint8Array.from(hex.match(/../g)!.map((b) => parseInt(b, 16)));
}

/** A resolver that knows exactly `parties`, and counts its calls. */
export function resolverOf(...parties: Party[]): ResolveSender & { calls: number } {
  const fn = ((did: string, kid: string) => {
    fn.calls++;
    const p = parties.find((q) => q.did === did && q.key.kid === kid);
    if (!p) throw new Error(`unknown sender ${kid}`);
    return p.key;
  }) as ResolveSender & { calls: number };
  fn.calls = 0;
  return fn;
}

export const echoType = "https://trusttasks.org/spec/example/echo/0.1";
export const echoSpec = { typeUri: echoType } as unknown as SpecPolicy;
export const fixedIssuedAt = "2026-06-01T12:00:00Z";
export const now = () => Date.parse(fixedIssuedAt);

export interface Echo {
  text: string;
}

export function echoDoc(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: "urn:uuid:00000000-0000-4000-8000-000000000001",
    type: echoType,
    issuedAt: fixedIssuedAt,
    payload: { text: "hello" },
    ...overrides,
  };
}

/** Authcrypt an arbitrary plaintext DIDComm message, bypassing packTrustTask —
 * for envelopes a conforming producer would not make. */
export function rawAuthcrypt(
  sender: { kid: string; privateJwk: DidcommIdentity["privateJwk"] },
  recipient: PeerKey,
  message: Record<string, unknown>,
): Promise<string> {
  return pack({ message, sender, recipient });
}

export function envelope(from: Party, to: Party, body: unknown, extra: Record<string, unknown> = {}): Record<string, unknown> {
  return { id: "urn:uuid:msg-1", type: ENVELOPE_TYPE, from: from.did, to: [to.did], body, ...extra };
}
