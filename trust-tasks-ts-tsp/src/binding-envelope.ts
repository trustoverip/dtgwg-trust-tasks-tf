import { TspEnvelopeError } from "./errors.js";

/** The `type` member of the envelope object a TSP message carries (§1, §2). A
 * TSP VID is a framework VID, so — unlike DIDComm — no identifier is transformed. */
export const ENVELOPE_TYPE = "https://trusttasks.org/binding/tsp/0.1/envelope";

/** The longest delivery id the binding allows, in characters — Unicode code
 * points, as JSON Schema's `maxLength` counts them, not UTF-16 code units (a
 * JavaScript `string.length`) or UTF-8 bytes (binding `tsp/0.3` §2.1: a
 * `deliveryId` is a string of 1 to 256 characters). */
export const MAX_DELIVERY_ID_LEN = 256;

/** A delivery id the binding does not allow: not 1 to
 * {@link MAX_DELIVERY_ID_LEN} characters. Thrown by
 * {@link Envelope.withDeliveryId} and `TspTransport.withDeliveryId`. */
export class InvalidDeliveryIdError extends Error {
  /** The refused id's length, in characters (code points). */
  readonly length: number;

  constructor(refused: string) {
    const length = characters(refused);
    super(`tsp: invalidDeliveryId: a delivery id is 1 to ${MAX_DELIVERY_ID_LEN} characters (got ${length})`);
    this.name = "InvalidDeliveryIdError";
    this.length = length;
  }
}

function characters(s: string): number {
  return [...s].length;
}

/** Whether `id` is a delivery id the binding allows: a string of 1 to
 * {@link MAX_DELIVERY_ID_LEN} characters, counted as code points. */
export function isValidDeliveryId(id: unknown): id is string {
  if (typeof id !== "string" || id.length === 0) return false;
  // At most 2 UTF-16 units per code point: skip the count when it cannot exceed.
  return id.length <= MAX_DELIVERY_ID_LEN || characters(id) <= MAX_DELIVERY_ID_LEN;
}

const encoder = new TextEncoder();
// `fatal`: a payload that is not UTF-8 is not JSON text. `ignoreBOM`: keep a
// leading byte order mark, so the parse refuses it (RFC 8259 §8.1) rather than
// the decoder silently dropping it.
const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });

/** The members of the envelope object that may appear once (binding §2). */
const ENVELOPE_MEMBERS = new Set(["type", "document", "deliveryId"]);

/**
 * The binding envelope object (binding `tsp/0.3` §2): the TSP message payload,
 * `{ "type": ENVELOPE_TYPE, "document": <the Trust Task document> }`, plus —
 * §2.1 — an optional `deliveryId` requesting an end-to-end delivery receipt.
 *
 * {@link packTrustTask} and {@link unpackTrustTask} build and open the envelope
 * *and* seal and unseal it. An application whose own TSP stack seals and opens
 * the message needs only the envelope: {@link toBytes} is the plaintext to seal,
 * {@link fromBytes} reads the plaintext the open returned. It is the same code
 * the pack and unpack functions use. Immutable.
 *
 * ```ts
 * const payload = new Envelope(doc).withDeliveryId("dlv-1").toBytes();
 * const received = Envelope.fromBytes(payload);
 * received.document;   // as received — what a proof is verified over
 * received.deliveryId; // "dlv-1"
 * ```
 */
export class Envelope {
  /** The carried document, as received — what a proof is verified over. Not
   * checked to be a Trust Task document. */
  readonly document: unknown;
  /** The delivery id the producer requested a receipt with, if any (§2.1). A
   * consumer that sends the receipt echoes it exactly, to the TSP-authenticated
   * sender. It is not the document `id`, not a `threadId`, and never an input to
   * the framework pipeline or its duplicate-execution record. */
  readonly deliveryId: string | undefined;

  /** Wrap a document, unchanged. Nothing about it is checked. */
  constructor(document: unknown, deliveryId?: string) {
    if (deliveryId !== undefined && !isValidDeliveryId(deliveryId)) throw new InvalidDeliveryIdError(deliveryId);
    this.document = document;
    this.deliveryId = deliveryId;
  }

  /** Request an end-to-end delivery receipt (§2.1): a copy with `deliveryId`
   * set, replacing any it had. The id is the producer's to choose under
   * `messaging/receipt` — unique among its deliveries to this recipient, never
   * reused for another recipient, not derived from the content, and kept on a
   * retry of the same delivery. An envelope carrying a receipt must not have
   * one. Throws {@link InvalidDeliveryIdError} when the id is not 1 to
   * {@link MAX_DELIVERY_ID_LEN} characters. */
  withDeliveryId(deliveryId: string): Envelope {
    return new Envelope(this.document, deliveryId);
  }

  /** The envelope's JSON serialisation: the plaintext to hand to the TSP seal.
   * `deliveryId` is written only when one is set. (Member order is not
   * significant on the wire.) */
  toBytes(): Uint8Array {
    const envelope: Record<string, unknown> = { type: ENVELOPE_TYPE, document: this.document };
    if (this.deliveryId !== undefined) envelope.deliveryId = this.deliveryId;
    return encoder.encode(JSON.stringify(envelope));
  }

  /**
   * Parse a TSP message payload (the plaintext the seal protected).
   *
   * Throws {@link TspEnvelopeError} `invalidBody` when the payload is not UTF-8
   * JSON text of an *object* (a leading byte order mark included), has no string
   * `type` or no `document`, or names `type`, `document` or `deliveryId` twice;
   * and `wrongEnvelopeType` when its `type` is not {@link ENVELOPE_TYPE},
   * compared exactly. The `document` is not checked.
   *
   * A `deliveryId` is kept when it is a string of 1 to
   * {@link MAX_DELIVERY_ID_LEN} characters and otherwise dropped, never refused:
   * a bad one costs the producer its receipt, not the document (§2.1). Other
   * members are ignored (§2).
   */
  static fromBytes(payload: Uint8Array, sender?: string): Envelope {
    const invalid = (detail: string, cause?: unknown) =>
      new TspEnvelopeError("invalidBody", detail, sender, cause === undefined ? undefined : { cause });
    let text: string;
    let value: unknown;
    try {
      text = decoder.decode(payload);
      value = JSON.parse(text);
    } catch (cause) {
      throw invalid("payload is not JSON text", cause);
    }
    if (typeof value !== "object" || value === null || Array.isArray(value)) {
      throw invalid(`payload is ${value === null ? "null" : Array.isArray(value) ? "an array" : `a ${typeof value}`}, not the binding envelope object`);
    }
    // JSON.parse keeps the last of a duplicated member, which would let the
    // envelope be read two ways. Rust's parse refuses one; so does this.
    const seen = new Set<string>();
    for (const key of topLevelKeys(text)) {
      if (!ENVELOPE_MEMBERS.has(key)) continue;
      if (seen.has(key)) throw invalid(`the envelope names \`${key}\` twice`);
      seen.add(key);
    }
    const obj = value as Record<string, unknown>;
    if (typeof obj.type !== "string") throw invalid("the envelope has no string `type`");
    if (!Object.hasOwn(obj, "document")) throw invalid("the envelope has no `document`");
    if (obj.type !== ENVELOPE_TYPE) {
      throw new TspEnvelopeError("wrongEnvelopeType", `envelope type ${obj.type}`, sender);
    }
    return new Envelope(obj.document, isValidDeliveryId(obj.deliveryId) ? obj.deliveryId : undefined);
  }
}

/**
 * The member names of the top-level object in `text`, in order, duplicates
 * included. `text` must already have parsed as a JSON object.
 */
function topLevelKeys(text: string): string[] {
  const keys: string[] = [];
  let i = text.indexOf("{") + 1;
  let depth = 0; // nesting below the top-level object
  let expectKey = true;
  while (i < text.length) {
    const c = text.charCodeAt(i);
    if (c === 0x22 /* " */) {
      const start = i++;
      while (text.charCodeAt(i) !== 0x22) i += text.charCodeAt(i) === 0x5c /* \ */ ? 2 : 1;
      i++;
      if (depth === 0 && expectKey) {
        keys.push(JSON.parse(text.slice(start, i)) as string);
        expectKey = false;
      }
      continue;
    }
    if (c === 0x7b /* { */ || c === 0x5b /* [ */) depth++;
    else if (c === 0x7d /* } */ || c === 0x5d /* ] */) {
      if (depth === 0) break;
      depth--;
    } else if (c === 0x2c /* , */ && depth === 0) expectKey = true;
    i++;
  }
  return keys;
}
