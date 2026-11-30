import {
  type ConsumeOutcome,
  type ErrorResponse,
  type ExtendsLookup,
  type FreshnessPolicy,
  type PayloadValidator,
  type ProofVerifier,
  type RejectReason,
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
  threadRefusal,
  encodeJson,
  newUrnUuid,
  DidcommTransport,
  type DidcommIdentity,
  type PeerKey,
  type ResolveSender,
  type Unpacked,
} from "./envelope.js";

export interface DidcommConsumerConfig {
  /** The identity messages are addressed to, and replies are sealed from. */
  recipient: DidcommIdentity;
  /** Resolve a sender to the key-agreement key its `skid` names. Called after
   * the allowlist check and before the message is opened. */
  resolveSender: ResolveSender;
  /** When set, only these sender DIDs are opened; checked on the envelope's
   * advertised sender before resolution and decryption. */
  allowedSenders?: ReadonlySet<string>;
  /** The §7.2 item 11 record. Defaults to an in-process guard; wrong for a
   * replicated consumer, which needs a store every replica shares (§6.1). */
  guard?: ReplayGuard;
  /** Keep the record. Defaults to true. */
  replayProtection?: boolean;
  /** Acceptance window, and so the record's retention. Defaults to
   * `CONSEQUENTIAL_FRESHNESS`; a deployment whose mediator queues for longer
   * widens it. */
  freshness?: FreshnessPolicy;
  /** Verifies in-band proofs. Absent refuses a proof-bearing document with
   * `malformedRequest`. Authcrypt authenticates the sender end-to-end, so a
   * proof may be omitted (§5) unless the spec requires one. */
  proofVerifier?: ProofVerifier;
  /** Validates payloads against their schema (§7.2 item 2). */
  payloadValidator?: PayloadValidator;
  /** The lookup forward reading follows (SPEC §5.2 "Declared extension"): a
   * later version whose `extends` chain reaches the implemented one is read as
   * it. Defaults to the registry's index plus what `declareExtends` registered;
   * pass one that knows a third-party (§6.5) specification's declarations to
   * follow its chain. */
  extendsIndex?: ExtendsLookup;
  /** The `ext` namespaces this consumer implements (SPEC §4.5.2). A document
   * marking any other namespace critical is refused `unsupportedExtension`. */
  recognizedExtensions?: readonly string[];
  now?: () => number;
  newErrorId?: () => string;
}

/** What {@link DidcommConsumer.receive} made of one DIDComm message. */
export interface Received<R> {
  outcome: ConsumeOutcome<R>;
  transport: DidcommTransport;
  /** The key that authenticated the sender — what {@link DidcommConsumer.packReply}
   * seals the reply to. */
  senderKey: PeerKey;
  /** The document to seal back, as JSON bytes, or undefined when nothing is to
   * be sent: a fire-and-forget success, a suppressed identityMismatch (§8.1), or
   * a duplicate with no retained response (§6.1 item 4). Seal it with
   * {@link DidcommConsumer.packReply}. */
  reply?: Uint8Array;
  /** The message's `delivery_id` (§2.1), surfaced for the delivery layer: the
   * producer asks for a `messaging/receipt` echoing it, sent to
   * `transport.peer` once the message is durably held. Whatever the outcome —
   * a receipt says the message is held, not that it was accepted. It took no
   * part in the pipeline. */
  deliveryId?: string;
}

/** The wire message for a document larger than its specification's declared
 * `maxDocumentBytes` — the same text the Go and Dart runtimes and the TSP
 * package send. */
export const DOCUMENT_TOO_LARGE_WIRE_MESSAGE = "document exceeds the size bound for its type (SPEC §12.4)";

/**
 * The refusal for `document` when it is larger than `spec`'s declared
 * `maxDocumentBytes`, else undefined. A specification that declares no bound
 * leaves the document unbounded.
 *
 * The size is that of the document's compact JSON re-encoding, in UTF-8: the
 * DIDComm body arrives inside the decrypted message's JSON, so its own text is
 * not kept apart. Whitespace and escapes on the wire only make the received
 * text longer, so a document within its bound is never refused for it. Rust's
 * message bindings measure the same way.
 */
function sizeRefusal(spec: SpecPolicy, document: unknown): RejectReason | undefined {
  const bound = spec.maxDocumentBytes;
  if (typeof bound !== "number" || !(bound > 0)) return undefined;
  if (encodeJson(document).length <= bound) return undefined;
  return { code: "malformedRequest", message: DOCUMENT_TOO_LARGE_WIRE_MESSAGE, retryable: false };
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** The members of a received body an error response is addressed from, taken
 * only where they have the right shape — the body may not be a document at
 * all — with `issuer` the authenticated sender: §3 routes every error to the
 * DID authcrypt authenticated, never to an in-band value. */
function routingView(body: unknown, peer: string | undefined): TrustTaskDocument<unknown> {
  const view: Record<string, unknown> = {};
  if (isPlainObject(body)) {
    for (const m of ["id", "type", "threadId", "parentThreadId"]) {
      if (typeof body[m] === "string") view[m] = body[m];
    }
    const ceremony = body.ceremony;
    if (isPlainObject(ceremony) && (ceremony.prev === undefined || Array.isArray(ceremony.prev))) {
      view.ceremony = ceremony;
    }
  }
  if (peer !== undefined) view.issuer = peer;
  return view as unknown as TrustTaskDocument<unknown>;
}

type Handler<P, R> = (
  doc: TrustTaskDocument<P>,
  parties: ResolvedParties,
) => Promise<TrustTaskDocument<R> | ErrorResponse | void> | TrustTaskDocument<R> | ErrorResponse | void;

/**
 * The guarded inbound path for the DIDComm v2.1 binding: open the authcrypt
 * envelope, cross-check the thread headers (§3.1), then run SPEC §7.2 with the
 * item-11 duplicate-execution record and its freshness bound on by default.
 *
 * DIDComm is store-and-forward and guarantees no freshness; a mediator may
 * re-deliver (§6). An ordinary re-delivery — no attacker — executes a
 * consequential task twice unless the consumer keeps the record, which is keyed
 * on the document `id` and never on the DIDComm `id`, `thid` or `pthid` (§6.1):
 * a re-delivery is a new DIDComm message carrying the same document.
 *
 * One consumer per process — the guard is the record. Refusals are made by
 * returning an `ErrorResponse` from the handler; a handler that throws is a
 * programming error and propagates.
 */
export class DidcommConsumer {
  private readonly guard: ReplayGuard;
  private readonly replayProtection: boolean;
  private readonly freshness: FreshnessPolicy;
  private readonly now: () => number;
  private readonly newErrorId: () => string;

  constructor(private readonly config: DidcommConsumerConfig) {
    this.guard = config.guard ?? new InMemoryReplayGuard();
    this.replayProtection = config.replayProtection ?? true;
    this.freshness = config.freshness ?? CONSEQUENTIAL_FRESHNESS;
    this.now = config.now ?? Date.now;
    this.newErrorId = config.newErrorId ?? newUrnUuid;
  }

  /** Open `wire` and run its document through §7.2 for `spec`. Throws
   * {@link DidcommEnvelopeError} for a message that never reached the pipeline
   * (§4) — nothing can be answered for those. A body that is not a Trust Task
   * document, or whose thread members disagree with the envelope's, is
   * answered `malformedRequest` to the authenticated sender. */
  async receive<P, R>(wire: string | Uint8Array, spec: SpecPolicy, handler: Handler<P, R>): Promise<Received<R>> {
    const unpacked = await unpackTrustTask(wire, {
      recipient: this.config.recipient,
      resolveSender: this.config.resolveSender,
      allowedSenders: this.config.allowedSenders,
    });
    return this.consume<P, R>(unpacked, spec, handler);
  }

  /** {@link receive} for a message already opened with `unpackTrustTask` — for
   * a caller that reads the body's `type` to choose `spec`. */
  async consume<P, R>(unpacked: Unpacked, spec: SpecPolicy, handler: Handler<P, R>): Promise<Received<R>> {
    const { transport, senderKey, deliveryId } = unpacked;
    const done = (outcome: ConsumeOutcome<R>, reply: Uint8Array | undefined): Received<R> => {
      const received: Received<R> = { outcome, transport, senderKey, reply };
      if (deliveryId !== undefined) received.deliveryId = deliveryId;
      return received;
    };
    const refuse = (reason: RejectReason): Received<R> => {
      const error = reject(transport, routingView(unpacked.document, transport.peer), this.newErrorId(), reason);
      return error === undefined
        ? done({ kind: "suppressed", reason }, undefined)
        : done({ kind: "rejected", error }, encodeJson(error));
    };

    // §3.1 then §4: a thread disagreement, and a body that is not a Trust
    // Task document, are malformedRequest to the authenticated sender.
    const thread = threadRefusal(unpacked);
    if (thread !== undefined) return refuse(thread);

    // SPEC §5.2 "Declared extension": a later version whose extends chain
    // reaches spec's is read as spec's version, its payload pruned; another
    // specification is unsupportedType, an unreached version unsupportedVersion.
    // consumeInbound verifies the proof and digests item 11 over the document
    // as received, which readForSpec pairs with the pruned copy.
    const read = readForSpec<P>(unpacked.document, spec, this.config.extendsIndex ? { index: this.config.extendsIndex } : {});
    if (read.kind === "refused") return refuse(read.reason);

    // SPEC §12.4: after authcrypt authenticated the sender, before the record or
    // the handler. A document read forward along `extends` is not held to spec's
    // bound: its own later version may declare a larger one.
    if (!read.extended) {
      const tooLarge = sizeRefusal(spec, unpacked.document);
      if (tooLarge !== undefined) return refuse(tooLarge);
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
        replay: this.replayProtection ? { kind: "guard", guard: this.guard } : { kind: "notConsequential" },
        ...(this.config.recognizedExtensions ? { recognizedExtensions: this.config.recognizedExtensions } : {}),
      },
      doc: read.doc,
      myVid: transport.local ?? "",
      now: this.now(),
      newErrorId: this.newErrorId,
      handler,
    });

    switch (outcome.kind) {
      case "handled":
        return done(outcome, encodeJson(outcome.response));
      case "rejected":
        return done(outcome, encodeJson(outcome.error));
      case "duplicate":
        return done(outcome, outcome.priorResponse === undefined ? undefined : encodeJson(outcome.priorResponse));
      default:
        return done(outcome, undefined); // accepted, suppressed
    }
  }

  /** Seal a reply back to the authenticated sender, in a fresh authcrypt
   * envelope from this consumer's identity (§4, §4.1 `responded`/`errored`).
   * Never carries a `delivery_id` (§2.1 item 3). `routingKeys` are the
   * sender's mediator keys, as for `packTrustTask`. */
  async packReply(received: Received<unknown>, options: { routingKeys?: readonly PeerKey[] } = {}): Promise<string> {
    if (received.reply === undefined || received.transport.peer === undefined) {
      throw new Error("nothing to reply with, or nobody to reply to");
    }
    const document = JSON.parse(new TextDecoder().decode(received.reply)) as Record<string, unknown>;
    return packTrustTask(document, {
      sender: this.config.recipient,
      recipient: received.senderKey,
      routingKeys: options.routingKeys,
    });
  }
}
