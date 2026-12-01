// The shared TSP binding vectors every TSP binding runs (fixtures/tsp/README.md):
// sealed messages from did:example:alice to did:example:bob, and the envelope
// object without the seal. The parties' keys are `party(…, 1)` and
// `party(…, 2)` in tsp.test.ts: alice's Ed25519 seed is 32 0x01 bytes and her
// X25519 key 32 0x65; bob's are 0x02 and 0x66.
import { readFileSync } from "node:fs";

const load = <T>(name: string): T =>
  JSON.parse(readFileSync(new URL(`../../../fixtures/tsp/${name}`, import.meta.url), "utf8")) as T;

export interface PartyKeys {
  ed25519Seed: string;
  ed25519Public: string;
  x25519Private: string;
  x25519Public: string;
}

export interface MessageVector {
  name: string;
  tspVersionCode: string;
  sender: string;
  recipient: string;
  wire: string;
  expect: "open" | "unsupportedTspVersion";
  payload?: string;
  document?: Record<string, unknown>;
  deliveryId?: string | null;
  receipt?: { type: string; issuer: string; recipient: string; payload: { confirms: string } } | null;
  major?: number;
}

export const MESSAGES = load<{ now: string; parties: Record<string, PartyKeys>; messages: MessageVector[] }>("messages.json");

export function message(name: string): MessageVector {
  const found = MESSAGES.messages.find((m) => m.name === name);
  if (found === undefined) throw new Error(`fixtures/tsp/messages.json has no ${name}`);
  return found;
}

export interface EnvelopeVectors {
  encode: { name: string; document: Record<string, unknown>; deliveryId: string | null; envelope: string }[];
  deliveryIds: { deliveryId: string; expect: "ok" | "invalidDeliveryId" }[];
  decode: {
    name: string;
    payload: string;
    expect: "ok" | "invalidBody" | "wrongEnvelopeType";
    document?: unknown;
    deliveryId?: string | null;
  }[];
}

export const ENVELOPES = load<EnvelopeVectors>("envelopes.json");
