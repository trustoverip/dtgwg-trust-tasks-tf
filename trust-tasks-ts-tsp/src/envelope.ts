import type { TransportContext, TransportHandler } from "@openvtc/trust-tasks/runtime";
import {
  pack,
  packNested,
  packRouted,
  unpack,
  decodeEnvelope,
  isRevisionError,
  peekRevision,
  SUPPORTED_MAJOR,
  type PackKeys,
  type UnpackKeys,
} from "@openvtc/vti-tsp-js";
import { Envelope, ENVELOPE_TYPE, InvalidDeliveryIdError, isValidDeliveryId } from "./binding-envelope.js";
import { TspEnvelopeError } from "./errors.js";

export { ENVELOPE_TYPE };
export { TspEnvelopeError, type TspFailureKind } from "./errors.js";

/** The TSP version this binding speaks: TSP 1.0 (`YTSP-BAA`), the released
 * specification, as `@openvtc/vti-tsp-js` 0.4 and `affinidi-tsp` 0.5 do. A
 * message from a peer still on a draft (Rev 2 `YTSP-AAB`, Rev 3 `YTSP-AAC`) is
 * refused as `unsupportedTspVersion`: TSP has no version negotiation, so that
 * peer has to upgrade. */
export const TSP_VERSION = "1.0";

/** The binding's stable identifier (`bindings/tsp/0.3` §1), which requires TSP
 * 1.0. Never on the wire. The envelope `type` is still the `tsp/0.1` one. */
export const BINDING_URI = "https://trusttasks.org/binding/tsp/0.3";

/** The keys needed to seal and open a message (from `@openvtc/vti-tsp-js`). TSP
 * 1.0 seals with HPKE-Base, so neither carries the sender's X25519 key: the
 * sender is authenticated by the outer Ed25519 signature and the ESSR sender
 * field. */
export type { PackKeys, UnpackKeys };

/** Type URI of the `messaging/receipt` 0.1 Trust Task: the delivery receipt a
 * `deliveryId` requests (binding `tsp/0.3` §2.1). */
export const RECEIPT_TYPE = "https://trusttasks.org/spec/messaging/receipt/0.1";

/** The `messaging/receipt` 0.1 document {@link TspTransport.deliveryReceipt}
 * builds. */
export interface DeliveryReceipt {
  id: string;
  type: typeof RECEIPT_TYPE;
  issuer: string;
  recipient: string;
  issuedAt: string;
  payload: { confirms: string };
}

/** The {@link TransportHandler} for one TSP exchange: `peer` is the VID TSP
 * authenticated as the sender, `local` the VID that opened the message (§3).
 *
 * It also carries the envelope's `deliveryId` (§2.1), when the producer
 * requested a delivery receipt. That is never handed to the framework pipeline:
 * {@link deriveParties} reports the two VIDs and nothing else. */
export class TspTransport implements TransportHandler {
  constructor(
    readonly local: string | undefined,
    readonly peer: string | undefined,
    /** The `deliveryId` the envelope carried, if any: the producer's request
     * for an end-to-end delivery receipt. One that is not a string of 1 to 256
     * characters was dropped when the envelope was read. Not the document `id`,
     * not a `threadId`, and not an input to the item-11 record. */
    readonly deliveryId?: string,
  ) {
    if (deliveryId !== undefined && !isValidDeliveryId(deliveryId)) throw new InvalidDeliveryIdError(deliveryId);
  }

  bindingUri(): string {
    return BINDING_URI;
  }

  deriveParties(): TransportContext {
    return { issuer: this.peer, recipient: this.local };
  }

  /** A copy carrying `deliveryId`, for an application whose own TSP stack
   * opened the message and read it with {@link Envelope.fromBytes}. Throws
   * {@link InvalidDeliveryIdError} for an id that is not 1 to 256 characters. */
  withDeliveryId(deliveryId: string): TspTransport {
    return new TspTransport(this.local, this.peer, deliveryId);
  }

  /**
   * The `messaging/receipt` 0.1 document answering this message's delivery id,
   * or undefined when it requested no receipt (or either VID is unset).
   *
   * `confirms` is the delivery id exactly as received, `issuer` the local VID,
   * `recipient` the TSP-authenticated sender — never an in-band `issuer` — and
   * `issuedAt` is `now` (milliseconds since the epoch, default `Date.now()`) in
   * whole seconds. `id` is the new document's identifier.
   *
   * Sending it is the caller's: §2.1 makes the receipt a SHOULD, sent once the
   * consumer durably holds the message (after the item-11 record has been
   * consulted, and again for a duplicate), and MAY be declined in silence. Seal
   * it back with {@link packTrustTask}, which sets no `deliveryId`: a receipt
   * must not request a receipt.
   */
  deliveryReceipt(id: string, now: number = Date.now()): DeliveryReceipt | undefined {
    if (this.deliveryId === undefined || this.local === undefined || this.peer === undefined) return undefined;
    return {
      id,
      type: RECEIPT_TYPE,
      issuer: this.local,
      recipient: this.peer,
      issuedAt: new Date(Math.floor(now / 1000) * 1000).toISOString().replace(".000Z", "Z"),
      payload: { confirms: this.deliveryId },
    };
  }
}

/** A Trust Task document taken out of a TSP message. */
export interface Unpacked<P> {
  /** The document, exactly as the sender serialised it — what a proof over it
   * was computed on. */
  document: TrustTaskLike<P>;
  /** The authenticated sender and the opening recipient, and the envelope's
   * delivery id. */
  transport: TspTransport;
  /** The envelope's `deliveryId` (§2.1), if the producer requested a delivery
   * receipt — the same as `transport.deliveryId`. Never part of the document,
   * and never handed to the pipeline. */
  deliveryId?: string;
}

/** A parsed Trust Task document. Structural: the core's `TrustTaskDocument<P>`
 * with `P` chosen by the caller. */
export type TrustTaskLike<P> = { id: string; type: string; payload: P } & Record<string, unknown>;

export interface PackParams {
  senderVid: string;
  receiverVid: string;
  /** The sender's signing key and the final receiver's encryption key. */
  keys: PackKeys;
}

/** A relay a nested or routed message is sealed to: its VID and its X25519
 * public key. */
export interface Hop {
  vid: string;
  encryptionKey: Uint8Array;
}

export interface NestedPackParams extends PackParams {
  /** The intermediary the outer Nested layer is sealed to — typically the
   * receiver's mediator. */
  intermediary: Hop;
}

export interface RoutedPackParams extends PackParams {
  /** The first relay, which the Routed layer is sealed to. */
  firstHop: Hop;
  /** The VIDs the message is forwarded through after `firstHop`, in order,
   * ending at `receiverVid`. */
  onwardRoute: string[];
}

/** Seal `document` into a TSP 1.0 Direct message from `senderVid` to
 * `receiverVid` (§2, §5.1). The payload is the envelope object `{type:
 * ENVELOPE_TYPE, document}`, HPKE-Base sealed and signed. */
export async function packTrustTask(document: Record<string, unknown>, params: PackParams): Promise<Uint8Array> {
  return packEnvelope(new Envelope(document), params);
}

/** {@link packTrustTask} for an {@link Envelope} the caller built — the way to
 * send a `deliveryId`, which requests an end-to-end delivery receipt (§2.1):
 *
 * ```ts
 * const wire = await packEnvelope(new Envelope(doc).withDeliveryId(id), params);
 * ```
 */
export async function packEnvelope(envelope: Envelope, params: PackParams): Promise<Uint8Array> {
  return (await sealDirect(envelope, params)).bytes;
}

/** Seal `document` Direct to the final receiver, then wrap that in an outer
 * **Nested** message sealed to `intermediary` (metadata-privacy carriage, TSP
 * §5.5; binding §5). The intermediary sees only the outer layer addressed to
 * itself, unwraps it and forwards the inner message, which the receiver opens
 * with {@link unpackTrustTask} as it would a Direct one. */
export async function packTrustTaskNested(document: Record<string, unknown>, params: NestedPackParams): Promise<Uint8Array> {
  return packEnvelopeNested(new Envelope(document), params);
}

/** {@link packTrustTaskNested} for an {@link Envelope} the caller built. The
 * delivery id is sealed in the inner message, so only the receiver sees it. */
export async function packEnvelopeNested(envelope: Envelope, params: NestedPackParams): Promise<Uint8Array> {
  const inner = await sealDirect(envelope, params);
  const outer = await packNested(inner.bytes, params.senderVid, params.intermediary.vid, {
    senderSigningKey: params.keys.senderSigningKey,
    receiverEncryptionKey: params.intermediary.encryptionKey,
  });
  return outer.bytes;
}

/** Seal `document` Direct to the final receiver, then wrap that in a **Routed**
 * message relayed through `[firstHop, ...onwardRoute]` (binding §5). Each hop
 * unwraps its layer and forwards onward; only the receiver can open the inner
 * Trust Task, with {@link unpackTrustTask} as for a Direct message. */
export async function packTrustTaskRouted(document: Record<string, unknown>, params: RoutedPackParams): Promise<Uint8Array> {
  return packEnvelopeRouted(new Envelope(document), params);
}

/** {@link packTrustTaskRouted} for an {@link Envelope} the caller built. A hop
 * that accepts or forwards the message is not the consumer (§2.1): only the
 * consumer's receipt is evidence of delivery. */
export async function packEnvelopeRouted(envelope: Envelope, params: RoutedPackParams): Promise<Uint8Array> {
  const inner = await sealDirect(envelope, params);
  const routed = await packRouted(inner.bytes, params.onwardRoute, params.senderVid, params.firstHop.vid, {
    senderSigningKey: params.keys.senderSigningKey,
    receiverEncryptionKey: params.firstHop.encryptionKey,
  });
  return routed.bytes;
}

function sealDirect(envelope: Envelope, { senderVid, receiverVid, keys }: PackParams) {
  return pack(envelope.toBytes(), senderVid, receiverVid, keys);
}

/** The sender VID a TSP message names, read from the cleartext envelope without
 * verifying anything. Unauthenticated until {@link unpackTrustTask} opens it —
 * use it only to decide whether to open it, or to resolve the sender's keys.
 * Undefined for bytes that are not a TSP 1.0 message, including a draft one. */
export function advertisedSender(wire: Uint8Array): string | undefined {
  try {
    return decodeEnvelope(wire).envelope.sender;
  } catch {
    return undefined;
  }
}

export interface UnpackParams {
  recipientVid: string;
  keys: UnpackKeys;
  /** The VID whose signing key `keys.senderSigningKey` is. When set, a message
   * whose signed cleartext names another sender is refused `senderMismatch`
   * rather than attributed to the VID it names. Set it whenever the keys were
   * not resolved from {@link advertisedSender} of this same message. */
  senderVid?: string;
}

/** The refusal for a message that declares a TSP version this binding does not
 * speak, read from the version marker without keys; else undefined (the
 * message is TSP 1.0, or not readable as TSP at all). */
export function unsupportedVersion(wire: Uint8Array): TspEnvelopeError | undefined {
  try {
    peekRevision(wire);
    return undefined;
  } catch (cause) {
    return versionRefusal(cause);
  }
}

function versionRefusal(cause: unknown): TspEnvelopeError | undefined {
  // A revision error with no MAJOR is bytes that are not a TSP frame at all,
  // which is not a version question. One at MAJOR 1 is vti-tsp-js reporting a
  // 1.x frame with a MINOR it does not know that also failed to open: MINOR
  // never gates a message (TSP 1.0 §3.1), so that is an unreadable message, not a
  // peer on another version.
  if (!isRevisionError(cause) || cause.major === undefined || cause.major === SUPPORTED_MAJOR) return undefined;
  return new TspEnvelopeError(
    "unsupportedTspVersion",
    `${cause.message.replace(/^tsp: /, "")} (the sender must move to TSP ${TSP_VERSION}; there is no version negotiation)`,
    undefined,
    { cause },
  );
}

/** Open a TSP 1.0 Direct message addressed to `recipientVid` and take out the
 * Trust Task document. `keys` carries the recipient's decryption key and the
 * resolved sender's Ed25519 public key, against which the signature is
 * checked. Throws {@link TspEnvelopeError}: `unsupportedTspVersion` for a
 * message from a peer on a TSP draft, `senderMismatch` when `senderVid` is
 * given and the message names another sender.
 *
 * `@openvtc/vti-tsp-js` 0.4 opens only HPKE-sealed messages (a message without
 * the sealed ciphertext field fails to unpack), so a signed-but-unsealed message
 * never reaches the envelope: it is `notForThisReceiver`. */
export async function unpackTrustTask<P = unknown>(
  wire: Uint8Array,
  { recipientVid, keys, senderVid }: UnpackParams,
): Promise<Unpacked<P>> {
  let message;
  try {
    message = await unpack(wire, keys);
  } catch (cause) {
    throw versionRefusal(cause) ?? new TspEnvelopeError("notForThisReceiver", String(cause), undefined, { cause });
  }

  // The signature verified against the key the caller resolved; the cleartext
  // must also name the VID that key belongs to, or the message claims an
  // identity it cannot prove.
  if (senderVid !== undefined && message.sender !== senderVid) {
    throw new TspEnvelopeError(
      "senderMismatch",
      `the message names sender ${message.sender}, but was verified against ${senderVid}'s key`,
    );
  }

  // The receiver VID on the wire is the one the sender wrote: the seal proves
  // only that the message was encrypted to this recipient's key. A message
  // naming another VID is not for this consumer, whose identity it would
  // otherwise become (and so the issuer of every answer). An empty receiver is
  // the NULL-VID form, opened as `recipientVid`.
  if (message.receiver && message.receiver !== recipientVid) {
    throw new TspEnvelopeError(
      "notForThisReceiver",
      "the message is not addressed to this receiver",
      message.sender,
    );
  }

  if (message.messageType !== "direct") {
    // A routed/nested layer this VID only relays, or an inner not addressed here.
    throw new TspEnvelopeError(
      "notFinalRecipient",
      `message is ${message.messageType}, not a Direct Trust Task envelope`,
      message.sender,
    );
  }

  const envelope = Envelope.fromBytes(message.payload, message.sender);
  const document = envelope.document as Record<string, unknown> | null;
  if (typeof document !== "object" || document === null || Array.isArray(document) || typeof document.id !== "string" || typeof document.type !== "string") {
    throw new TspEnvelopeError("invalidBody", "envelope carries no Trust Task document", message.sender);
  }

  // The delivery id rides beside the parties and never reaches the pipeline
  // (§2.1 item 2).
  const transport = new TspTransport(recipientVid, message.sender, envelope.deliveryId);
  return {
    document: document as TrustTaskLike<P>,
    transport,
    ...(envelope.deliveryId === undefined ? {} : { deliveryId: envelope.deliveryId }),
  };
}

/** A fresh `urn:uuid:` identifier (UUID v4), for response and error documents. */
export function newUrnUuid(): string {
  return `urn:uuid:${crypto.randomUUID()}`;
}
