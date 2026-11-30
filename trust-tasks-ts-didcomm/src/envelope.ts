import type { RejectReason, TransportContext, TransportHandler, TrustTaskDocument } from "@openvtc/trust-tasks/runtime";
import { issuedAtNow } from "@openvtc/trust-tasks/runtime";
import { pack } from "@openvtc/vti-didcomm-js/pack";
import { packAnoncrypt } from "@openvtc/vti-didcomm-js/anoncrypt";
import { unpack, identityOfKid, didOfKid, SenderMismatchError } from "@openvtc/vti-didcomm-js/unpack";
import { buildForward } from "@openvtc/vti-didcomm-js/forward";
import { publicJwk, privateJwk, type Jwk } from "@openvtc/vti-didcomm-js/jwk";
import { publicKeyFrom } from "@openvtc/vti-didcomm-js/key-agreement";
import { decode as base64urlDecode } from "@openvtc/vti-didcomm-js/base64url";

/** The binding's stable identifier (`bindings/didcomm/0.2` §1). Never on the
 * wire. The identifier moved with the minor; the {@link ENVELOPE_TYPE}
 * deliberately did not, so a 0.1 and a 0.2 implementation stay mutually
 * intelligible (§7.1). */
export const BINDING_URI = "https://trusttasks.org/binding/didcomm/0.2";

/** The DIDComm message `type` a Trust Task envelope carries (§1, §2). A
 * consumer refuses any other `type`. */
export const ENVELOPE_TYPE = "https://trusttasks.org/binding/didcomm/0.1/envelope";

/** The longest `delivery_id` the binding allows, in characters (§2.1: a string
 * of 1 to 256 characters). */
export const MAX_DELIVERY_ID_LENGTH = 256;

/** The Type URI of the `messaging/receipt` 0.1 Trust Task: the delivery
 * receipt a `delivery_id` requests (§2.1). */
export const RECEIPT_TYPE = "https://trusttasks.org/spec/messaging/receipt/0.1";

/** The only JWE key-management algorithm this binding opens: authcrypt (§2). */
const AUTHCRYPT_ALG = "ECDH-1PU+A256KW";

/** The key-agreement curves `@openvtc/vti-didcomm-js` seals over. */
export type KeyAgreementCurve = "X25519" | "P-256";

/** A local key-agreement identity: the DID, the DID URL (`kid`) naming its
 * key-agreement key, and that key's private JWK. Seals outbound messages as the
 * sender and opens inbound ones as the recipient. */
export interface DidcommIdentity {
  /** The bare DID, e.g. `did:example:alice`. */
  did: string;
  /** The key-agreement DID URL, e.g. `did:example:alice#key-x25519-1`. */
  kid: string;
  /** The private key, as a JWK (OKP/X25519 or EC/P-256). */
  privateJwk: Jwk;
}

/** A remote party's key-agreement public key and the DID URL that names it. */
export interface PeerKey {
  kid: string;
  publicJwk: Jwk;
}

/** Build a {@link DidcommIdentity} from a raw private key-agreement key (32
 * bytes for both curves). */
export function identityFromRawKey(
  did: string,
  kid: string,
  privateKey: Uint8Array,
  curve: KeyAgreementCurve = "X25519",
): DidcommIdentity {
  if (!kid.includes("#") || identityOfKid(kid) !== identityOfKid(did)) {
    throw new TypeError(`didcomm: ${kid} is not a key id (DID URL with a #fragment) of ${did}`);
  }
  return { did, kid, privateJwk: privateJwk(curve, privateKey, publicKeyFrom(curve, privateKey)) };
}

/** Build a {@link PeerKey} from a raw public key-agreement key (32 bytes for
 * X25519; 33 or 65 bytes for P-256). */
export function peerKeyFromRawKey(kid: string, publicKey: Uint8Array, curve: KeyAgreementCurve = "X25519"): PeerKey {
  return { kid, publicJwk: publicJwk(curve, publicKey) };
}

/** The {@link TransportHandler} for one DIDComm exchange: `peer` is the DID
 * authcrypt authenticated as the sender, `local` the DID that opened the
 * message (§3). */
export class DidcommTransport implements TransportHandler {
  constructor(
    readonly local: string | undefined,
    readonly peer: string | undefined,
  ) {}

  bindingUri(): string {
    return BINDING_URI;
  }

  deriveParties(): TransportContext {
    return { issuer: this.peer, recipient: this.local };
  }
}

/** Why a DIDComm message was refused before its document could reach the
 * §7.2 pipeline. Binding §4 keeps every one of these out of the pipeline: none
 * is answered with a `trust-task-error`.
 *
 * - `notAuthcrypt` — plaintext, anoncrypt, a bare JWS, or not a JWE at all.
 *   Nothing authenticated a sender (§2, §4).
 * - `unqualifiedSenderKid` — the authcrypt `skid` names no verification method
 *   (no `#fragment`), so it cannot be reduced to an authenticated DID.
 * - `senderNotAllowed` — the sender the envelope names is not on the
 *   consumer's `allowedSenders`; refused before resolution and decryption.
 * - `notForThisRecipient` — no recipient entry for this identity's key, or a
 *   plaintext `to` that does not name this identity's DID.
 * - `senderUnresolved` — `resolveSender` failed or returned another key.
 * - `decrypt` — the key unwrap or content decryption failed: a forged `skid`,
 *   another recipient's key, tampering, or a pre-0.14 (unprefixed tag) KEK.
 * - `senderMismatch` — the plaintext `from` is missing or is not the DID the
 *   envelope authenticated.
 * - `invalidMessage` — the decrypted plaintext is not a DIDComm message
 *   (`type`, `to`, `thid`, `pthid` of the wrong shape).
 * - `wrongEnvelopeType` — the DIDComm `type` is not {@link ENVELOPE_TYPE}.
 */
export type DidcommFailureKind =
  | "notAuthcrypt"
  | "unqualifiedSenderKid"
  | "senderNotAllowed"
  | "notForThisRecipient"
  | "senderUnresolved"
  | "decrypt"
  | "senderMismatch"
  | "invalidMessage"
  | "wrongEnvelopeType";

/** A DIDComm message refused by {@link unpackTrustTask}. */
export class DidcommEnvelopeError extends Error {
  constructor(
    readonly failure: DidcommFailureKind,
    detail: string,
    /** The authenticated sender DID, where authentication got that far. */
    readonly sender?: string,
    options?: { cause?: unknown },
  ) {
    super(`didcomm: ${failure}: ${detail}`, options);
    this.name = "DidcommEnvelopeError";
  }
}

const encoder = new TextEncoder();
const decoder = new TextDecoder();

/** A fresh `urn:uuid:` identifier (UUID v4): DIDComm message ids, and response
 * and error document ids. */
export function newUrnUuid(): string {
  return `urn:uuid:${crypto.randomUUID()}`;
}

function validDeliveryId(id: unknown): id is string {
  if (typeof id !== "string") return false;
  const length = [...id].length;
  return length >= 1 && length <= MAX_DELIVERY_ID_LENGTH;
}

export interface PackParams {
  /** Who seals the message. Its `did` is the DIDComm `from`; its `kid` the
   * `skid` the recipient authenticates. */
  sender: DidcommIdentity;
  /** The recipient's key-agreement key. Its DID (the `kid` without its
   * fragment) is the DIDComm `to`. */
  recipient: PeerKey;
  /** Request a delivery receipt (§2.1): the `delivery_id` header, 1 to
   * {@link MAX_DELIVERY_ID_LENGTH} characters. `messaging/receipt` says how to
   * choose it — unique per delivery, never derived from the content, never
   * reused for another recipient, and kept on a bit-for-bit retry. Never set it
   * on a message carrying a receipt. */
  deliveryId?: string;
  /** How the message reaches a recipient behind one or more mediators: the
   * authcrypt envelope is wrapped in a `routing/2.0/forward` per hop, so each
   * mediator relays a layer it cannot read the inside of. Absent: no forward.
   * {@link routeVia} builds one from a DIDComm service's `routingKeys`. */
  route?: Route;
}

/** One mediator on a {@link Route}: the key-agreement keys its forward layer is
 * anoncrypted to, and the name the hop before it gives it as `next`. */
export interface RouteHop {
  /** The keys the hop's forward layer is sealed to. Exactly one today:
   * `@openvtc/vti-didcomm-js` seals anoncrypt to a single recipient, so a hop
   * with several keys is refused (the Go binding seals to all of them). */
  keys: readonly PeerKey[];
  /** What the previous hop's forward names this hop by (its `next`). Unused on
   * the first hop. Absent means: the `kid` of the hop's only key, or, for a hop
   * with several keys, the DID they all belong to. Set it when neither is what
   * the previous mediator knows the hop by. */
  name?: string;
}

/** A recipient's mediators, in the order of its DIDComm service's
 * `routingKeys`: `hops[0]` is the mediator the sender delivers to, whose layer
 * is outermost; the last hop forwards to the recipient itself. The same shape
 * and naming rules as the Go binding's `Route`. */
export interface Route {
  hops: readonly RouteHop[];
}

/** The {@link Route} for a DIDComm service's `routingKeys`, in the order the
 * service lists them: one hop per key, each named by its `kid`. Resolving the
 * keys (a routing key is a DID URL) is the caller's. Mirrors Go's `RouteVia`. */
export function routeVia(...routingKeys: PeerKey[]): Route {
  return { hops: routingKeys.map((k) => ({ keys: [k] })) };
}

/** What the previous hop's forward names `hop` by — Go's `Hop.name`. */
function hopName(hop: RouteHop, index: number): string {
  if (hop.name) return hop.name;
  if (hop.keys.length === 1) return hop.keys[0]!.kid;
  const did = didOfKid(hop.keys[0]!.kid);
  if (!hop.keys.every((k) => didOfKid(k.kid) === did)) {
    throw new TypeError(
      `didcomm: route hop ${index}: keys of different DIDs and no name — set the hop's name to what the previous mediator knows it by`,
    );
  }
  return did;
}

/**
 * The `next` each hop's forward names, outermost hop first: the following
 * hop's name, and the recipient's DID on the last. Validates the route as the
 * Go binding's `WrapForward` does. Not exported from the package.
 */
export function forwardNextChain(route: Route, recipientDid: string): string[] {
  if (route.hops.length === 0) throw new TypeError("didcomm: a route needs at least one hop");
  route.hops.forEach((hop, i) => {
    if (hop.keys.length === 0) throw new TypeError(`didcomm: route hop ${i} has no keys`);
  });
  const names = route.hops.map((hop, i) => (i > 0 ? hopName(hop, i) : ""));
  return route.hops.map((_, i) => (i < route.hops.length - 1 ? names[i + 1]! : recipientDid));
}

/** Wrap `wire` (a JWE) in a forward per hop of `route`, innermost last hop. */
async function wrapForward(wire: string, recipientDid: string, route: Route): Promise<string> {
  const nexts = forwardNextChain(route, recipientDid);
  route.hops.forEach((hop, i) => {
    if (hop.keys.length > 1) {
      throw new RangeError(
        `didcomm: route hop ${i} has ${hop.keys.length} keys, and @openvtc/vti-didcomm-js seals anoncrypt to one recipient only; route through one of the hop's keys`,
      );
    }
  });
  let layer = wire;
  for (let i = route.hops.length - 1; i >= 0; i--) {
    const key = route.hops[i]!.keys[0]!;
    const forward = buildForward({ next: nexts[i]!, innerJwe: layer } as Parameters<typeof buildForward>[0]);
    layer = await packAnoncrypt({ message: forward, recipient: { kid: key.kid, publicJwk: key.publicJwk } });
  }
  return layer;
}

/**
 * Seal `document` into a DIDComm v2.1 authcrypt envelope from `sender` to
 * `recipient` (§2), and, where a `route` is given, wrap it in a forward for
 * each mediator hop, the innermost naming the recipient's DID as `next`. Returns the JWE JSON text to put on the wire.
 *
 * The DIDComm `thid` is the document's `threadId`, falling back to its `id`,
 * and `pthid` its `parentThreadId` where it has one (§3.1). The DIDComm `id`
 * is a fresh identifier, independent of the document's.
 */
export async function packTrustTask(document: Record<string, unknown>, params: PackParams): Promise<string> {
  const { sender, recipient, deliveryId, route } = params;
  if (typeof document !== "object" || document === null || Array.isArray(document)) {
    throw new TypeError("didcomm: the document is not a JSON object");
  }
  if (typeof document.id !== "string") {
    throw new TypeError("didcomm: the document has no string id");
  }
  if (!sender.kid.includes("#") || identityOfKid(sender.kid) !== identityOfKid(sender.did)) {
    throw new TypeError(`didcomm: sender kid ${sender.kid} is not a key id of ${sender.did}`);
  }
  if (deliveryId !== undefined && !validDeliveryId(deliveryId)) {
    throw new RangeError(`didcomm: a delivery id is 1 to ${MAX_DELIVERY_ID_LENGTH} characters`);
  }
  // Refuse a route that cannot be wrapped before anything is sealed.
  if (route !== undefined) forwardNextChain(route, didOfKid(recipient.kid));
  const recipientDid = identityOfKid(recipient.kid);
  const message: Record<string, unknown> = {
    id: newUrnUuid(),
    typ: "application/didcomm-plain+json",
    type: ENVELOPE_TYPE,
    from: sender.did,
    to: [recipientDid],
    // §3.1: the headers are populated *from* the members, never the reverse.
    thid: typeof document.threadId === "string" ? document.threadId : document.id,
  };
  if (typeof document.parentThreadId === "string") message.pthid = document.parentThreadId;
  if (deliveryId !== undefined) message.delivery_id = deliveryId;
  message.body = document;

  const wire = await pack({
    message,
    sender: { kid: sender.kid, privateJwk: sender.privateJwk },
    recipient: { kid: recipient.kid, publicJwk: recipient.publicJwk },
  });
  // The forward's `next` is the recipient's DID as Go names it: the kid with
  // its fragment removed.
  return route === undefined ? wire : wrapForward(wire, didOfKid(recipient.kid), route);
}

/** The parts of a JWE read before any key is used. */
interface Header {
  jwe: Record<string, unknown>;
  alg: unknown;
  skid?: string;
  recipientKids: string[];
}

function asText(wire: string | Uint8Array): string {
  return typeof wire === "string" ? wire : decoder.decode(wire);
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** Parse the JWE and its protected header; undefined for anything that is not
 * a general-JSON JWE. */
function readHeader(text: string): Header | undefined {
  let jwe: unknown;
  try {
    jwe = JSON.parse(text);
  } catch {
    return undefined;
  }
  if (!isPlainObject(jwe) || typeof jwe.protected !== "string" || !Array.isArray(jwe.recipients)) return undefined;
  let header: unknown;
  try {
    header = JSON.parse(decoder.decode(base64urlDecode(jwe.protected)));
  } catch {
    return undefined;
  }
  if (!isPlainObject(header)) return undefined;
  const recipientKids = jwe.recipients
    .map((r) => (isPlainObject(r) && isPlainObject(r.header) ? r.header.kid : undefined))
    .filter((k): k is string => typeof k === "string");
  return {
    jwe,
    alg: header.alg,
    skid: typeof header.skid === "string" ? header.skid : undefined,
    recipientKids,
  };
}

/**
 * The sender DID an authcrypt envelope names — its protected header's `skid`
 * without the fragment — read without decrypting anything.
 *
 * **Unauthenticated until {@link unpackTrustTask} opens the envelope.** The
 * `skid` is written by whoever made the envelope; use it only to decide whether
 * to open it, or to resolve the sender's key. Undefined for bytes that are not
 * an authcrypt JWE, and for a `skid` with no `#fragment`.
 */
export function advertisedSender(wire: string | Uint8Array): string | undefined {
  const header = readHeader(asText(wire));
  if (header === undefined || header.alg !== AUTHCRYPT_ALG || header.skid === undefined) return undefined;
  if (!header.skid.includes("#")) return undefined;
  return identityOfKid(header.skid);
}

/** Resolves the sender an envelope names to the key-agreement key its `skid`
 * names. Called with the DID and the `skid` as claimed, not yet authenticated —
 * the key returned is what authenticates them: a forged `skid` derives a
 * key-encryption key that fails to unwrap. The binding does no DID resolution
 * itself; resolve from your own store, or with `@openvtc/vti-didcomm-js`'s
 * resolver. The returned key's `kid` must be the `skid`. Throw for a DID you
 * do not know. */
export type ResolveSender = (senderDid: string, senderKid: string) => PeerKey | Promise<PeerKey>;

export interface UnpackParams {
  /** The identity the message is addressed to. */
  recipient: DidcommIdentity;
  resolveSender: ResolveSender;
  /** When set, only these sender DIDs are opened: checked on the envelope's
   * advertised sender before resolution and before anything is decrypted. An
   * empty set permits nothing. */
  allowedSenders?: ReadonlySet<string>;
}

/** An authcrypt envelope of this binding's type, opened. */
export interface Unpacked {
  /** The DIDComm `body` exactly as the sender serialised it — **not yet
   * validated** as a Trust Task document. The consumer's `consume` answers a
   * body that is not one `malformedRequest` (§4); a proof is verified over
   * it as received. */
  document: unknown;
  /** The authenticated sender and the opening recipient. */
  transport: DidcommTransport;
  /** The key that authenticated the sender — what a reply is sealed to. */
  senderKey: PeerKey;
  /** The DIDComm message `id` (transport-level; never the duplicate-execution
   * key, §6.1). */
  messageId?: string;
  /** The DIDComm thread headers, for §3.1's cross-check. */
  thid?: string;
  pthid?: string;
  /** The `delivery_id` header (§2.1): the producer asks for a
   * `messaging/receipt` echoing it, sent to {@link DidcommTransport.peer}. A
   * header that is not a string of 1 to {@link MAX_DELIVERY_ID_LENGTH}
   * characters is dropped, never refused. It has no effect on the pipeline. */
  deliveryId?: string;
}

/**
 * Open a DIDComm v2.1 authcrypt envelope addressed to `recipient` (§2). The
 * sender's key is resolved from the envelope's `skid` through `resolveSender`.
 *
 * Throws {@link DidcommEnvelopeError} for a message that never reaches the
 * pipeline (§4): not authcrypt (plaintext, anoncrypt, bare JWS), a `skid`
 * without a fragment, a sender off the allowlist or unresolvable, a decryption
 * failure, a plaintext `from` that is not the authenticated sender or a `to`
 * that does not name the recipient, and a foreign `type`. The body itself is
 * not validated here: see {@link Unpacked.document}.
 */
export async function unpackTrustTask(wire: string | Uint8Array, params: UnpackParams): Promise<Unpacked> {
  const { recipient, resolveSender, allowedSenders } = params;
  const text = asText(wire);
  const header = readHeader(text);
  if (header === undefined) {
    throw new DidcommEnvelopeError("notAuthcrypt", "not a DIDComm encrypted message (plaintext, a bare JWS, or not a JWE)");
  }
  if (header.alg !== AUTHCRYPT_ALG) {
    throw new DidcommEnvelopeError("notAuthcrypt", `JWE alg ${JSON.stringify(header.alg)} authenticates no sender; this binding requires authcrypt (${AUTHCRYPT_ALG})`);
  }
  const skid = header.skid;
  if (skid === undefined) {
    throw new DidcommEnvelopeError("notAuthcrypt", "authcrypt JWE carries no skid");
  }
  if (!skid.includes("#")) {
    throw new DidcommEnvelopeError("unqualifiedSenderKid", `sender kid ${JSON.stringify(skid)} carries no verification-method fragment`);
  }
  const named = identityOfKid(skid);
  if (allowedSenders !== undefined && !allowedSenders.has(named)) {
    throw new DidcommEnvelopeError("senderNotAllowed", `sender ${named} is not on this consumer's allowlist`);
  }
  if (!header.recipientKids.includes(recipient.kid)) {
    throw new DidcommEnvelopeError("notForThisRecipient", `no recipient entry for ${recipient.kid}`);
  }

  let senderKey: PeerKey;
  try {
    senderKey = await resolveSender(named, skid);
  } catch (cause) {
    throw new DidcommEnvelopeError("senderUnresolved", `cannot resolve sender ${skid}: ${String(cause)}`, undefined, { cause });
  }
  if (!senderKey || senderKey.kid !== skid || !senderKey.publicJwk) {
    throw new DidcommEnvelopeError("senderUnresolved", `the resolver returned no key for ${skid}`);
  }

  let opened;
  try {
    opened = await unpack(text, { kid: recipient.kid, privateJwk: recipient.privateJwk }, { publicJwk: senderKey.publicJwk });
  } catch (cause) {
    if (cause instanceof SenderMismatchError) {
      throw new DidcommEnvelopeError("senderMismatch", "the message's from is not the authenticated sender", named, { cause });
    }
    throw new DidcommEnvelopeError("decrypt", String(cause instanceof Error ? cause.message : cause), undefined, { cause });
  }
  if (!opened.authenticated || opened.senderDid === null) {
    throw new DidcommEnvelopeError("notAuthcrypt", "the envelope authenticated no sender");
  }
  if (opened.legacyKekUsed) {
    // affinidi-messaging-didcomm stopped accepting the pre-0.14 key derivation
    // in 0.15.9; accepting it here would open what the Rust binding refuses.
    throw new DidcommEnvelopeError("decrypt", "the envelope opens only under the pre-0.14 ECDH-1PU key derivation");
  }
  const sender = opened.senderDid;
  // vti-didcomm-js has checked the plaintext `from` equals the DID of `skid`.
  if (sender !== named) {
    throw new DidcommEnvelopeError("senderMismatch", `authenticated as ${sender}, not ${named}`, sender);
  }

  const message = opened.message as Record<string, unknown>;
  if (typeof message.type !== "string") {
    throw new DidcommEnvelopeError("invalidMessage", "the message has no type", sender);
  }
  if (message.type !== ENVELOPE_TYPE) {
    throw new DidcommEnvelopeError("wrongEnvelopeType", `DIDComm type ${message.type}`, sender);
  }
  for (const h of ["thid", "pthid", "id"] as const) {
    if (message[h] !== undefined && typeof message[h] !== "string") {
      throw new DidcommEnvelopeError("invalidMessage", `the message's ${h} is not a string`, sender);
    }
  }
  // §2: `to` names the recipient's DID. It is inside the AEAD, so a `to` naming
  // someone else is the sender's own statement that the message is not for this
  // identity, which would otherwise become its issuer of every answer.
  const local = identityOfKid(recipient.did);
  const to = message.to;
  if (!Array.isArray(to) || !to.every((d) => typeof d === "string")) {
    throw new DidcommEnvelopeError("invalidMessage", "the message's to is not an array of DIDs", sender);
  }
  if (!to.some((d: string) => identityOfKid(d) === local)) {
    throw new DidcommEnvelopeError("notForThisRecipient", `the message's to does not name ${local}`, sender);
  }

  const unpacked: Unpacked = {
    document: message.body,
    transport: new DidcommTransport(local, sender),
    senderKey,
  };
  if (typeof message.id === "string") unpacked.messageId = message.id;
  if (typeof message.thid === "string") unpacked.thid = message.thid;
  if (typeof message.pthid === "string") unpacked.pthid = message.pthid;
  if (validDeliveryId(message.delivery_id)) unpacked.deliveryId = message.delivery_id;
  return unpacked;
}

/**
 * Binding §3.1: where both a DIDComm thread header and its framework member are
 * present they MUST be equal. Returns the `malformedRequest` refusal for a
 * disagreement — never `identityMismatch`: no party's identity is contested —
 * else undefined. Where either side is absent nothing is compared, and a
 * missing member is never filled from the header.
 *
 * The wire message names the header and the member, not their values.
 */
export function threadRefusal(unpacked: Pick<Unpacked, "document" | "thid" | "pthid">): RejectReason | undefined {
  const doc = unpacked.document;
  if (!isPlainObject(doc)) return undefined;
  for (const [header, member, value] of [
    ["thid", "threadId", unpacked.thid],
    ["pthid", "parentThreadId", unpacked.pthid],
  ] as const) {
    const inBand = doc[member];
    if (value !== undefined && inBand !== undefined && inBand !== value) {
      return {
        code: "malformedRequest",
        message: `DIDComm ${header} disagrees with the document's ${member} (binding §3.1)`,
        retryable: false,
      };
    }
  }
  return undefined;
}

/** The document's compact JSON text, UTF-8 encoded. */
export function encodeJson(value: unknown): Uint8Array {
  return encoder.encode(JSON.stringify(value));
}

/**
 * The `messaging/receipt` for a message that carried a `delivery_id` (§2.1),
 * or undefined when it requested none: `confirms` is the id exactly as
 * received, `issuer` this consumer, `recipient` the authenticated sender. Send
 * it once the message is durably held, whatever the pipeline made of the
 * document — a receipt says the message is held, not that it was accepted —
 * with `packTrustTask` and no `deliveryId` (a receipt never requests one).
 */
export function deliveryReceipt(
  received: { deliveryId?: string; transport: DidcommTransport },
  id: string = newUrnUuid(),
  now: () => string = issuedAtNow,
): TrustTaskDocument<{ confirms: string }> | undefined {
  const { deliveryId, transport } = received;
  if (deliveryId === undefined || transport.peer === undefined) return undefined;
  const receipt: TrustTaskDocument<{ confirms: string }> = {
    id,
    type: RECEIPT_TYPE,
    issuedAt: now(),
    payload: { confirms: deliveryId },
    recipient: transport.peer,
  };
  if (transport.local !== undefined) receipt.issuer = transport.local;
  return receipt;
}
