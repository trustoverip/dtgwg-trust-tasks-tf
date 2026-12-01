import {
  type ConsumeOutcome,
  type ExtendsLookup,
  type ErrorResponse,
  type FreshnessPolicy,
  type PayloadValidator,
  type ProofVerifier,
  type ReplayGuard,
  type ResolvedParties,
  type SpecPolicy,
  type TrustTaskDocument,
  CONSEQUENTIAL_FRESHNESS,
  InMemoryReplayGuard,
  consumeInbound,
  readForSpec,
  reject,
} from "@openvtc/trust-tasks/runtime";
import {
  packTrustTask,
  unpackTrustTask,
  advertisedSender,
  unsupportedVersion,
  newUrnUuid,
  TspEnvelopeError,
  TspTransport,
  type PackKeys,
  type UnpackKeys,
  type Unpacked,
  type DeliveryReceipt,
} from "./envelope.js";

/** The public keys of a sender VID, resolved out of band — the Go/TS TSP
 * libraries do no DID resolution, so the caller supplies these. */
export interface SenderPublicKeys {
  /** X25519 public key — what {@link TspConsumer.packReply} seals a reply to. */
  encryptionKey: Uint8Array;
  /** Ed25519 public key (message signature verification, which is what
   * authenticates the sender under TSP 1.0's HPKE-Base). */
  signingKey: Uint8Array;
}

export interface TspConsumerConfig {
  /** The identity messages are addressed to, and replies are sealed from. */
  recipientVid: string;
  /** The recipient's X25519 private key — decrypts inbound messages. */
  decryptionKey: Uint8Array;
  /** The recipient's Ed25519 private key — signs sealed replies. */
  signingKey: Uint8Array;
  /** Resolve a sender VID to its public keys. Called after the allowlist check
   * and before the message is opened. */
  resolveSender: (vid: string) => SenderPublicKeys | Promise<SenderPublicKeys>;
  /** When set, only these sender VIDs are opened; checked before resolution. */
  allowedSenders?: ReadonlySet<string>;
  /** The §7.2 item 11 record. Defaults to an in-process guard; wrong for a
   * replicated consumer, which needs a shared store. */
  guard?: ReplayGuard;
  /** Keep the record. Defaults to true. */
  replayProtection?: boolean;
  /** Acceptance window, and so the record's retention. Defaults to
   * `CONSEQUENTIAL_FRESHNESS`. */
  freshness?: FreshnessPolicy;
  /** Verifies in-band proofs. Absent refuses a proof-bearing document with
   * `malformedRequest`. TSP authenticates the sender end-to-end, so a proof may
   * be omitted (§5.3) unless the spec requires one. */
  proofVerifier?: ProofVerifier;
  /** Validates payloads against their schema (§7.2 item 2). */
  payloadValidator?: PayloadValidator;
  /** The `ext` namespaces this consumer implements (SPEC §4.5.2), passed to the
   * core's `ConsumeChecks.recognizedExtensions`. A document marking any other
   * namespace critical in `extCritical` is refused `unsupportedExtension`. None
   * when absent. */
  recognizedExtensions?: readonly string[];
  /** Where a later version's `extends` declaration is looked up when it is read
   * forward to the implemented version (SPEC §5.2): a third-party (§6.5) chain
   * the registry does not know. Passed to `readForSpec` as its `index`; absent,
   * the registry's own declarations (and any `declareExtends`) are used. */
  extendsIndex?: ExtendsLookup;
  now?: () => number;
  newErrorId?: () => string;
}

/** What {@link TspConsumer.receive} made of one TSP message. */
export interface Received<R> {
  outcome: ConsumeOutcome<R>;
  transport: TspTransport;
  /** The envelope's `deliveryId` (§2.1), if the producer requested a delivery
   * receipt — the same as `transport.deliveryId`. The pipeline never saw it:
   * the same document under another delivery id is still a duplicate. Build the
   * receipt with {@link TspConsumer.deliveryReceipt}. */
  deliveryId?: string;
  /** The document to seal back, as JSON bytes, or undefined when nothing is to
   * be sent: a fire-and-forget success, a suppressed identityMismatch (§8.1), or
   * a duplicate with no retained response (§7.1). Seal it with
   * {@link TspConsumer.packReply}. */
  reply?: Uint8Array;
}

const encoder = new TextEncoder();

/** The wire message for a document larger than its specification's declared
 * `maxDocumentBytes` — the same text the Go and Dart runtimes send. */
export const DOCUMENT_TOO_LARGE_WIRE_MESSAGE = "document exceeds the size bound for its type (SPEC §12.4)";

/**
 * The refusal for `document` when it is larger than `spec`'s declared
 * `maxDocumentBytes`, else undefined. A specification that declares no bound
 * leaves the document unbounded: this binding has no transport body limit of
 * its own to fall back on.
 *
 * The size is that of the document's compact JSON re-encoding, in UTF-8: the
 * sealed `{type, document}` envelope is parsed whole, so the document's own
 * received text is not kept. It is what a conforming producer serialises, and
 * whitespace and escapes on the wire only ever make the received text longer,
 * so a document within its bound is never refused for it. Rust's message
 * bindings measure the same way.
 */
function sizeRefusal(spec: SpecPolicy, document: unknown): { code: "malformedRequest"; message: string; retryable: false } | undefined {
  const bound = spec.maxDocumentBytes;
  if (typeof bound !== "number" || !(bound > 0)) return undefined;
  if (encoder.encode(JSON.stringify(document)).length <= bound) return undefined;
  return { code: "malformedRequest", message: DOCUMENT_TOO_LARGE_WIRE_MESSAGE, retryable: false };
}

/**
 * The guarded inbound path for the TSP binding: resolve the sender, open the
 * sealed message, then run SPEC §7.2 with the item-11 duplicate-execution record
 * and freshness bound on by default.
 *
 * §7 records that TSP data messages "do not inherently prevent replay", and
 * under §5's routed and nested carriage an intermediary may re-send the sealed
 * inner message — so an ordinary re-forward executes a consequential task twice
 * unless the consumer keeps the record, which is keyed on the document `id`,
 * never the TSP envelope (resealed with fresh material on every send).
 *
 * One consumer per process — the guard is the record. Refusals are made by
 * returning an `ErrorResponse` from the handler; a handler that throws is a
 * programming error and propagates.
 */
export class TspConsumer {
  private readonly guard: ReplayGuard;
  private readonly replayProtection: boolean;
  private readonly freshness: FreshnessPolicy;
  private readonly now: () => number;
  private readonly newErrorId: () => string;

  constructor(private readonly config: TspConsumerConfig) {
    this.guard = config.guard ?? new InMemoryReplayGuard();
    this.replayProtection = config.replayProtection ?? true;
    this.freshness = config.freshness ?? CONSEQUENTIAL_FRESHNESS;
    this.now = config.now ?? Date.now;
    this.newErrorId = config.newErrorId ?? newUrnUuid;
  }

  /** Resolve the sender, open `wire`, and run it through §7.2 for `spec`. Throws
   * {@link TspEnvelopeError} for a message that never reached the pipeline (§4),
   * `unsupportedTspVersion` for one from a peer on a TSP draft. {@link open}
   * then {@link consume}. */
  async receive<P, R>(
    wire: Uint8Array,
    spec: SpecPolicy,
    handler: (doc: TrustTaskDocument<P>, parties: ResolvedParties) => Promise<TrustTaskDocument<R> | ErrorResponse | void> | TrustTaskDocument<R> | ErrorResponse | void,
  ): Promise<Received<R>> {
    return this.consume<P, R>(await this.open<P>(wire), spec, handler);
  }

  /** Every transport-level step of {@link receive} — the version check, the
   * allowlist, sender resolution and the open — stopping before the pipeline.
   * For a caller that reads what the pipeline does not see, such as the
   * `deliveryId` a delivery receipt answers, before handing the result to
   * {@link consume}. Throws as {@link receive} does before the pipeline. */
  async open<P = unknown>(wire: Uint8Array): Promise<Unpacked<P>> {
    const named = advertisedSender(wire);
    if (named === undefined) {
      const draft = unsupportedVersion(wire);
      if (draft !== undefined) throw draft;
      throw new TspEnvelopeError("notForThisReceiver", "not a TSP message this consumer can read");
    }
    if (this.config.allowedSenders && !this.config.allowedSenders.has(named)) {
      throw new TspEnvelopeError("notForThisReceiver", `sender ${named} is not on this consumer's allowlist`);
    }
    let senderKeys: SenderPublicKeys;
    try {
      senderKeys = await this.config.resolveSender(named);
    } catch (cause) {
      throw new TspEnvelopeError("notForThisReceiver", `cannot resolve sender ${named}: ${String(cause)}`, undefined, { cause });
    }
    const keys: UnpackKeys = {
      receiverDecryptionKey: this.config.decryptionKey,
      senderSigningKey: senderKeys.signingKey,
    };
    return unpackTrustTask<P>(wire, { recipientVid: this.config.recipientVid, keys, senderVid: named });
  }

  /** The `messaging/receipt` document answering `received`'s delivery id, from
   * this consumer to the authenticated sender and stamped with this consumer's
   * clock, or undefined when none was requested. Seal it back with
   * {@link packDocument}. See `TspTransport.deliveryReceipt`. */
  deliveryReceipt(received: { transport: TspTransport }, id: string = this.newErrorId()): DeliveryReceipt | undefined {
    return received.transport.deliveryReceipt(id, this.now());
  }

  /** {@link receive} for a document already unpacked. */
  async consume<P, R>(
    unpacked: Unpacked<P>,
    spec: SpecPolicy,
    handler: (doc: TrustTaskDocument<P>, parties: ResolvedParties) => Promise<TrustTaskDocument<R> | ErrorResponse | void> | TrustTaskDocument<R> | ErrorResponse | void,
  ): Promise<Received<R>> {
    const transport = unpacked.transport;
    const delivery = transport.deliveryId === undefined ? {} : { deliveryId: transport.deliveryId };

    // SPEC §5.2 "Declared extension": a later version whose registry extends
    // chain reaches spec's is read as spec's version, its payload pruned to the
    // members spec's schema knows, as the Rust dispatcher and the Dart and Go
    // bindings read it (#1117). Another specification is unsupportedType, an
    // unreached version of this one unsupportedVersion, and a payload too complex
    // to prune malformedRequest — each routed to the authenticated sender.
    // consumeInbound verifies the proof and digests item 11 over the document as
    // received, which readForSpec pairs with the pruned copy.
    const read = readForSpec<P>(
      unpacked.document,
      spec,
      this.config.extendsIndex === undefined ? undefined : { index: this.config.extendsIndex },
    );
    if (read.kind === "refused") {
      const error = reject(transport, unpacked.document as unknown as TrustTaskDocument<unknown>, this.newErrorId(), read.reason);
      return error === undefined
        ? { outcome: { kind: "suppressed", reason: read.reason }, transport, ...delivery, reply: undefined }
        : { outcome: { kind: "rejected", error }, transport, ...delivery, reply: encoder.encode(JSON.stringify(error)) };
    }
    const doc = read.doc;

    // SPEC §12.4, two-sided: a document within its specification's declared
    // maxDocumentBytes MUST NOT be refused for its size, and a larger one SHOULD
    // be refused malformedRequest — here, after TSP has authenticated the sender
    // (the refusal goes to that sender), and before consumeInbound writes the
    // item-11 record or the handler runs. A document read forward along
    // `extends` is not held to spec's bound: its own (later) version may declare
    // a larger one.
    if (!read.extended) {
      const tooLarge = sizeRefusal(spec, unpacked.document);
      if (tooLarge !== undefined) {
        const error = reject(transport, unpacked.document as unknown as TrustTaskDocument<unknown>, this.newErrorId(), tooLarge);
        return error === undefined
          ? { outcome: { kind: "suppressed", reason: tooLarge }, transport, ...delivery, reply: undefined }
          : { outcome: { kind: "rejected", error }, transport, ...delivery, reply: encoder.encode(JSON.stringify(error)) };
      }
    }

    const outcome = await consumeInbound<P, R>({
      transport,
      spec,
      proofPolicy: this.config.proofVerifier
        ? { kind: "verify", verify: this.config.proofVerifier }
        : { kind: "rejectIfPresent" },
      payloadPolicy: this.config.payloadValidator
        ? { kind: "validate", validate: this.config.payloadValidator }
        : { kind: "acceptUnvalidated" },
      checks: {
        freshness: this.freshness,
        replay: this.replayProtection
          ? { kind: "guard", guard: this.guard }
          : { kind: "notConsequential" },
        ...(this.config.recognizedExtensions === undefined ? {} : { recognizedExtensions: this.config.recognizedExtensions }),
      },
      doc,
      myVid: transport.local ?? "",
      now: this.now(),
      newErrorId: this.newErrorId,
      handler,
    });

    let reply: Uint8Array | undefined;
    switch (outcome.kind) {
      case "handled":
        reply = encoder.encode(JSON.stringify(outcome.response));
        break;
      case "rejected":
        reply = encoder.encode(JSON.stringify(outcome.error));
        break;
      case "duplicate":
        reply = outcome.priorResponse === undefined ? undefined : encoder.encode(JSON.stringify(outcome.priorResponse));
        break;
      default:
        reply = undefined; // accepted, suppressed
    }
    return { outcome, transport, ...delivery, reply };
  }

  /** Seal a reply back to the authenticated sender (§6). `reply` is the bytes
   * from {@link Received.reply}. */
  async packReply(received: Received<unknown>): Promise<Uint8Array> {
    const peer = received.transport.peer;
    if (received.reply === undefined || peer === undefined) {
      throw new Error("nothing to reply with, or nobody to reply to");
    }
    const document = JSON.parse(new TextDecoder().decode(received.reply)) as Record<string, unknown>;
    return this.packDocument(document, peer);
  }

  /** Seal any document — a delivery receipt, say — from this consumer's VID to
   * `peer`, resolving `peer`'s encryption key with `resolveSender`. Sets no
   * `deliveryId`. */
  async packDocument(document: object, peer: string): Promise<Uint8Array> {
    const senderKeys = await this.config.resolveSender(peer);
    const keys: PackKeys = {
      senderSigningKey: this.config.signingKey,
      receiverEncryptionKey: senderKeys.encryptionKey,
    };
    return packTrustTask(document as Record<string, unknown>, { senderVid: this.config.recipientVid, receiverVid: peer, keys });
  }
}
