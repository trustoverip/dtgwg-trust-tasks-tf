/**
 * The Trust Task document envelope (SPEC.md §4) and the framework-level checks
 * that operate on it.
 *
 * Hand-written. Mirrors `document.rs` in trust-tasks-rs.
 */

import { normalizeCode, type StandardCode } from "./codes.js";

/** A W3C Data Integrity Proof object (SPEC.md §4.7). Opaque to the framework. */
export interface Proof {
  type: string;
  cryptosuite: string;
  verificationMethod: string;
  created: string;
  proofPurpose: string;
  proofValue: string;
  [k: string]: unknown;
}

/**
 * A document's `proof` member: one proof, or a **proof set** — a non-empty
 * array of independent proofs by the issuer's keys, all with the same
 * `proofPurpose` (SPEC.md §4.7, §4.7.4). A consumer verifies every member;
 * read them with {@link proofMembers}.
 */
export type ProofOrSet = Proof | Proof[];

/** Every proof a `proof` member carries, in order: `[proof]` for a single
 * proof, the members of a set, `[]` when there is none. */
export function proofMembers(proof: ProofOrSet | undefined): Proof[] {
  if (proof === undefined) return [];
  return Array.isArray(proof) ? proof : [proof];
}

/** A reference to a predecessor step (SPEC.md §4.11). */
export interface CeremonyPrev {
  /** The `id` of the predecessor document (§4.3), so a verifier can locate what the digest is over. */
  id: string;
  /**
   * Multibase-encoded multihash over the predecessor document, salted per
   * enactment — salted because many steps carry near-zero-entropy payloads, and
   * an unsalted digest over one is a confirmation oracle for any party handed
   * it, which a chain does by design.
   */
  digestMultibase: string;
}

/**
 * Records that a document is a step of a Trust Ceremony — a flow composed of
 * several Trust Tasks (SPEC.md §4.11).
 *
 * Optional in every sense: no specification declares anything about ceremonies,
 * a document without it is fully conforming, and a consumer that does not
 * implement ceremonies processes the document unchanged. Ignoring it is always
 * safe, because §4.11.4 forbids deriving authority from it — there is nothing a
 * ceremony-aware consumer may do that an unaware one omits.
 */
export interface Ceremony {
  /**
   * Identifies one run of a ceremony. Globally unique and never reused, on the
   * same terms as the document `id` and unlike `threadId` — evidence about a
   * flow needs a stable anchor.
   */
  enactment: string;
  /**
   * Names this step within the ceremony. The step name, not the Type URI, is
   * the step's identity: one Type URI may serve several steps whose meaning
   * differs by context.
   */
  step: string;
  /** The ceremony definition this step is enacted under (§6.7). Requires `definitionDigest`. */
  definition?: string;
  /**
   * Multibase-multihash over the JCS canonicalization of the definition. Pins it
   * by content rather than by name: a URI alone would leave the flow's rules
   * mutable by whoever controls it, retroactively and for every enactment
   * already performed.
   */
  definitionDigest?: string;
  /** The enactment containing this one. One level, navigation only — but the pointers chain, so nesting is unbounded. */
  parentEnactment?: string;
  /** Distinguishes repetitions of the same step by the same party. Absent means 1. */
  round?: number;
  /** Marks a step that ends the enactment; a set with none so marked is a prefix, not a completed flow. */
  terminal?: boolean;
  /** The steps this one follows. A set, so concurrent branches are expressible. */
  prev?: CeremonyPrev[];
}

/** A single Trust Task document, per SPEC.md §4.2. */
export interface TrustTaskDocument<P> {
  /** Globally unique to this instance (§4.3). */
  id: string;
  /** Correlates this document with others in the same exchange (§4.9). */
  threadId?: string;
  /**
   * The `threadId` of the exchange containing this one, where this exchange is
   * conducted inside another (§4.9.2).
   *
   * A navigation aid. It records one level of containment and does **not**
   * change which exchange attests an event — §4.9.1 governs that, and holds
   * whether or not this member is present. Like `threadId` it carries no
   * normative validation semantics: a consumer MUST NOT reject a document on
   * the basis of `parentThreadId` alone.
   */
  parentThreadId?: string;
  /**
   * Records that this document is a step of a Trust Ceremony (§4.11).
   *
   * Carries no authority: membership is an assertion by the issuer, not a
   * verified fact, so every authorization decision still rests on `issuer`,
   * `proof` and local policy (§4.11.4).
   */
  ceremony?: Ceremony;
  /** The Type URI identifying specification and version (§4.4). */
  type: string;
  /** VID of the party responsible for the content (§4.8). */
  issuer?: string;
  /** VID of the party expected to act on the document (§4.8). */
  recipient?: string;
  issuedAt?: string;
  expiresAt?: string;
  payload: P;
  "@context"?: unknown;
  /** One Data Integrity proof, or a proof set (§4.7, §4.7.4). */
  proof?: ProofOrSet;
  /**
   * Unrecognized top-level members. §7.2 says a consumer SHOULD preserve but
   * MUST NOT act upon them, and §7.1 asks a forwarding producer to carry them
   * through.
   */
  [k: string]: unknown;
}

/** Names the Trust Task document an {@link ErrorPayload} reports on (§8.2). */
export interface InResponseTo {
  /**
   * The reported-on document's `type`, including any `#request` / `#response`
   * fragment — that fragment is what tells a consumer which variant's semantics
   * apply.
   */
  typeUri: string;
  /**
   * The reported-on document's `id`. Globally unique and never reused (§4.3),
   * so it names one instance where `threadId` names an exchange.
   *
   * Omitted under `identityMismatch`: per §8.1 the response goes to the
   * transport-authenticated sender rather than the in-band `issuer`, and that
   * party did not necessarily compose the document.
   */
  id?: string;
}

/** The `payload` of an error response (SPEC.md §8.2). */
export interface ErrorPayload {
  code: string;
  /**
   * Identifies the document this error reports on (§8.2).
   *
   * `threadId` correlates the exchange for a party that saw the request and
   * identifies nothing to anyone else, so without this a retained error names
   * neither the specification the failure occurred under nor the instance. The
   * builders below populate it.
   */
  inResponseTo?: InResponseTo;
  message?: string;
  retryable: boolean;
  retryAfter?: string;
  details?: Record<string, unknown>;
}

/** A `trust-task-error` document. */
export type ErrorResponse = TrustTaskDocument<ErrorPayload>;

/**
 * The per-specification declarations a consumer needs to apply SPEC §7.2 items
 * 5b, 7 and 8. Generated modules export this as `SPEC` / `RESPONSE_SPEC`.
 *
 * Structurally typed on purpose, so the generated modules — prebuilt or
 * generated by `trust-tasks-gen-ts` — need no import from this one.
 */
export interface SpecPolicy {
  readonly typeUri: string;
  /** §4.8.3 — opts out of the §4.8.2 audience-binding rule. */
  readonly isBearer: boolean;
  /** §7.3 item 8 — `proofRequirement.requirement` is REQUIRED. */
  readonly isProofRequired: boolean;
  /** §7.3 item 5 — the party filling `recipient` is REQUIRED. */
  readonly isRecipientRequired: boolean;
  /**
   * §7.3 item 17 — `issuedAtRequirement` is REQUIRED, raising §4.2's `issuedAt`
   * SHOULD to a MUST for this specification's documents. A specification
   * defining a *consequential Trust Task* (§2) must declare it, so that §7.2
   * item 11's duplicate-execution record always has a window to sit in.
   *
   * Optional, defaulting to `false`, so a hand-written policy predating the
   * declaration still type-checks. This is the *specification's* requirement,
   * published in the registry — distinct from a consumer's own freshness
   * posture, which is chosen at the call site and applied to every document.
   */
  readonly isIssuedAtRequired?: boolean;
  /**
   * §7.2 item 2 — this variant's payload schema, as a value.
   *
   * Carried here because TypeScript types are erased at runtime: a consumer
   * holding a `TrustTaskDocument<P>` has no artifact to validate against
   * unless the schema travels with the policy. `undefined` only for a
   * hand-written policy that omits it.
   */
  readonly payloadSchema?: unknown;
  /**
   * The specification's front-matter `maxDocumentBytes` for this variant, in
   * bytes of the serialized document as received (the JSON text, `proof`
   * included, no transport envelope); absent when it declares none.
   *
   * Two-sided (SPEC §12.4, as `CONTRIBUTING-SPECS.md` states it): a consumer
   * serving the task **MUST NOT** refuse a document within it on grounds of
   * size alone, and **SHOULD** refuse a larger one with `malformedRequest`.
   * `consumeInbound` is handed a parsed document, not its bytes, so the
   * transport that reads the body enforces it. Absent declares nothing — the
   * receiving party's own transport limit applies. The two variants are
   * independent: a response never inherits the request's bound. The
   * counterpart of Rust's `Payload::MAX_DOCUMENT_BYTES`.
   */
  readonly maxDocumentBytes?: number;
}

/** Why a consumer rejected a document, and the §8.3 code it maps to. */
export interface RejectReason {
  code: StandardCode;
  message: string;
  retryable: boolean;
  retryAfter?: string;
  details?: Record<string, unknown>;
}

/**
 * The Type URI a consumer emits error responses under.
 *
 * **The single source of truth for the emitted `trust-task-error` version on
 * this side.** Three different answers were in circulation — this runtime and
 * `trust-tasks-rs` emitted `0.5`, the HTTPS server emitted `0.2`, and the
 * READMEs described `0.1` — so a producer could not tell from the
 * documentation which schema an error response would validate against. Build
 * error responses with `rejectWith` / `rejectWithRecipient`, or read the URI
 * from here; do not spell it out again.
 *
 * The Rust, Go and Dart counterparts are `TRUST_TASK_ERROR_TYPE_URI` in
 * `trust-tasks-rs`, `TrustTaskErrorTypeURI` and `trustTaskErrorTypeUri`;
 * `check-bindings` holds all four equal.
 *
 * The version is the one whose schema covers what this runtime writes: the
 * `inResponseTo` member of §8.2 and every standard code it can emit. Per §5.2
 * forward-minor compatibility a consumer of an earlier `0.x` SHOULD accept it.
 * Moving it is a change to this constant alone — do not restate the number in
 * prose. (This comment once named a version the value had already left: the
 * value moved and the prose did not.)
 */
export const TRUST_TASK_ERROR_TYPE_URI = "https://trusttasks.org/spec/trust-task-error/0.7";

/**
 * Parse an RFC 3339 `date-time` (SPEC §4.2) to epoch milliseconds, or `NaN`.
 *
 * Stricter than `Date.parse`, which reads a timestamp with no zone designator
 * as *local* time and accepts forms RFC 3339 does not (a bare date, `Jan 1
 * 2026`). The Rust and Go runtimes refuse both, and an instant that depends on
 * the consumer's time zone is not one instant at all.
 *
 * Every field must also be in range: month 1-12, a day the month has (leap
 * years included), hour 0-23, minute and second 0-59 (no leap second), and an
 * offset of at most 23:59. `Date.parse` rolls `2026-02-30` over into March and
 * reads `24:00` as the next day, so it is only consulted once the fields are
 * known to name a real instant. The Rust, Go and Dart runtimes apply the same
 * ranges, and `fixtures/consume/timestamps.json` holds the shared cases.
 */
export function parseRfc3339(value: string): number {
  const m = RFC3339.exec(value);
  if (m === null) return NaN;
  const [year, month, day, hour, minute, second] = m.slice(1, 7).map(Number) as [
    number,
    number,
    number,
    number,
    number,
    number,
  ];
  if (
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > daysInMonth(year, month) ||
    hour > 23 ||
    minute > 59 ||
    second > 59
  ) {
    return NaN;
  }
  if (m[8] !== undefined && (Number(m[9]) > 23 || Number(m[10]) > 59)) return NaN;
  return Date.parse(value.toUpperCase());
}

const RFC3339 =
  /^(\d{4})-(\d{2})-(\d{2})[Tt](\d{2}):(\d{2}):(\d{2})(\.\d+)?(?:[Zz]|([+-])(\d{2}):(\d{2}))$/;

/** Days in `month` (1-12) of the proleptic Gregorian `year`. */
function daysInMonth(year: number, month: number): number {
  if (month === 2) return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0 ? 29 : 28;
  return month === 4 || month === 6 || month === 9 || month === 11 ? 30 : 31;
}

/**
 * SPEC §7.2 items 4 and 5a — expiry and wrong-recipient.
 *
 * ⚠ This is *not* the full §7.2 check. Item 1 (framework schema) belongs to the
 * caller's parse; items 5b, 7 and 8 need the specification's policy and live in
 * {@link enforceSpecPolicy}; item 13 is `validateFreshness`. `consumeInbound`
 * bundles items 2–8, 11 and 13.
 *
 * @param now Milliseconds since the epoch, as from `Date.now()`.
 */
export function validateBasic<P>(
  doc: TrustTaskDocument<P>,
  now: number,
  myVid: string,
): RejectReason | null {
  if (doc.expiresAt !== undefined) {
    const expiresAt = parseRfc3339(doc.expiresAt);
    if (Number.isNaN(expiresAt)) {
      return {
        code: "malformedRequest",
        message: "expiresAt is not a valid RFC 3339 timestamp",
        retryable: false,
      };
    }
    // §4.2 / §7.2 item 4: inclusive bound — `now >= expiresAt` is expired.
    if (expiresAt <= now) {
      return {
        code: "expired",
        message: `document expired at ${doc.expiresAt}`,
        retryable: false,
      };
    }
  }

  if (doc.recipient !== undefined && doc.recipient !== myVid) {
    return {
      code: "wrongRecipient",
      message: "in-band recipient does not identify this consumer",
      retryable: false,
    };
  }

  return null;
}

/**
 * SPEC §7.2 item 8 — a proof-bearing document on a non-bearer specification
 * must carry an in-band `recipient`, so the proof binds the audience as well as
 * the content (§4.8.2).
 */
export function enforceAudienceBinding<P>(
  doc: TrustTaskDocument<P>,
  spec: SpecPolicy,
): RejectReason | null {
  if (doc.proof !== undefined && doc.recipient === undefined && !spec.isBearer) {
    return {
      code: "malformedRequest",
      message:
        "proof present with no in-band recipient on a non-bearer specification " +
        "(SPEC §4.8.2 audience binding)",
      retryable: false,
    };
  }
  return null;
}

/**
 * The policy-driven subset of SPEC §7.2 — items 5b, 7 clause A, and 8, plus
 * §7.3 item 17's `issuedAt` requirement.
 *
 * Single source of truth for the flag-driven checks, so a binding-specific
 * pipeline and {@link consumeInbound} cannot diverge on the check set. Ordering
 * matches trust-tasks-rs `enforce_spec_policy`: recipient, then proof, then
 * issuedAt (§7.3 item 17), then audience binding.
 */
export function enforceSpecPolicy<P>(
  doc: TrustTaskDocument<P>,
  spec: SpecPolicy,
): RejectReason | null {
  if (doc.recipient === undefined && spec.isRecipientRequired) {
    return {
      code: "malformedRequest",
      message:
        "specification declares recipient REQUIRED but the document carries no in-band recipient",
      retryable: false,
    };
  }
  if (doc.proof === undefined && spec.isProofRequired) {
    return {
      code: "proofRequired",
      message: "specification declares proof REQUIRED but the document carries none",
      retryable: false,
    };
  }
  if (doc.issuedAt === undefined && spec.isIssuedAtRequired === true) {
    return {
      code: "malformedRequest",
      message: "issuedAt is required by this Trust Task specification (SPEC §7.3 item 17)",
      retryable: false,
    };
  }
  return enforceAudienceBinding(doc, spec);
}

/**
 * The instant a document this library stamps carries in `issuedAt`: now, in
 * **whole seconds** (`2026-10-28T05:14:12Z`).
 *
 * SPEC §13.1 item 3: a full-precision timestamp is a fingerprint — two documents
 * with unrelated identifiers and the same millisecond came from the same
 * process — and a producer MAY round `issuedAt` down. `toISOString()` writes
 * milliseconds, which is that fingerprint, so the builders below default to
 * this instead. Rounding down never dates a document in the future (§7.2 item
 * 13). The Rust, Go and Dart libraries write the same form. Readers still take
 * any RFC 3339 precision.
 */
export function issuedAtNow(): string {
  return new Date(Math.floor(Date.now() / 1000) * 1000).toISOString().replace(".000Z", "Z");
}

/**
 * The request's `ceremony` member for a document that answers it, as a copy:
 * the answer must not share the request's object, which the caller may still
 * hold as the document it received.
 */
function carriedCeremony(ceremony: Ceremony): Ceremony {
  const copy: Ceremony = { ...ceremony };
  if (ceremony.prev !== undefined) copy.prev = ceremony.prev.map((step) => ({ ...step }));
  return copy;
}

/**
 * Build the error response for `request`, addressed to an explicit `recipient`.
 *
 * ⚠ Prefer {@link rejectWith} for ordinary refusals. This form exists for
 * `identityMismatch`, where §8.1 forbids addressing the contested in-band
 * issuer — see `TransportHandler.reject` in ./transport.js, which applies that rule.
 */
export function rejectWithRecipient<P>(
  request: TrustTaskDocument<P>,
  id: string,
  payload: ErrorPayload,
  recipient: string | undefined,
  now: () => string = issuedAtNow,
): ErrorResponse {
  // §8.2 — name the document this error reports on, so it means something to a
  // party that did not see the request. Filled here rather than left to the
  // caller because the builder is the only place that reliably has the
  // originating document in hand; a caller-supplied value is kept.
  const withOrigin: ErrorPayload = { ...payload };
  if (withOrigin.inResponseTo === undefined) {
    const about: InResponseTo = { typeUri: request.type };
    // §8.1/§8.2 — under identityMismatch the response is addressed to the
    // transport-authenticated sender, not the in-band issuer. That party did
    // not necessarily compose the document, so its id is not echoed back.
    if (normalizeCode(payload.code) !== "identityMismatch") {
      about.id = request.id;
    }
    withOrigin.inResponseTo = about;
  }

  const response: ErrorResponse = {
    id,
    // §4.9: continue the thread, falling back to the request's own id.
    threadId: request.threadId ?? request.id,
    type: TRUST_TASK_ERROR_TYPE_URI,
    issuer: request.recipient,
    recipient,
    issuedAt: now(),
    payload: withOrigin,
  };
  // §4.9.2 — the whole exchange shares one parent, so the error response stays
  // inside the same enclosing exchange. Assigned conditionally so an absent
  // parent does not become an explicit `undefined` on the wire.
  if (request.parentThreadId !== undefined) {
    response.parentThreadId = request.parentThreadId;
  }
  // §4.11.3 — the same enactment is carried onto every document of a step,
  // error responses included, so a rejection stays inside the ceremony it
  // belongs to. Absent stays absent, as for the parent.
  if (request.ceremony !== undefined) {
    response.ceremony = carriedCeremony(request.ceremony);
  }
  return response;
}

/**
 * Build the error response for `request`, addressed to its original producer.
 *
 * ⚠ Not safe under a rejection that contests the in-band identity: it copies
 * `request.issuer` into `recipient`, which under `identityMismatch` is the
 * contested value §8.1 says MUST NOT be addressed. Use
 * `TransportHandler.reject` (./transport.js) for those.
 */
export function rejectWith<P>(
  request: TrustTaskDocument<P>,
  id: string,
  payload: ErrorPayload,
  now?: () => string,
): ErrorResponse {
  return rejectWithRecipient(request, id, payload, request.issuer, now);
}

/** Turn a {@link RejectReason} into the §8.2 payload it maps to. */
export function toErrorPayload(reason: RejectReason): ErrorPayload {
  const payload: ErrorPayload = {
    code: reason.code,
    message: reason.message,
    retryable: reason.retryable,
  };
  if (reason.retryAfter !== undefined) payload.retryAfter = reason.retryAfter;
  if (reason.details !== undefined) payload.details = reason.details;
  return payload;
}

/**
 * Build the success-response document for `request`, per SPEC §4.4.1 — the
 * request's Type URI with the `#response` fragment, the parties swapped, and
 * the thread continued.
 */
export function respondWith<P, R>(
  request: TrustTaskDocument<P>,
  id: string,
  payload: R,
  now: () => string = issuedAtNow,
): TrustTaskDocument<R> {
  const bare = request.type.split("#")[0]!;
  const response: TrustTaskDocument<R> = {
    id,
    threadId: request.threadId ?? request.id,
    type: `${bare}#response`,
    issuer: request.recipient,
    recipient: request.issuer,
    issuedAt: now(),
    payload,
  };
  // §4.9.2 — the whole exchange shares one parent.
  if (request.parentThreadId !== undefined) {
    response.parentThreadId = request.parentThreadId;
  }
  // §4.11.3 — the response half of a step belongs to the same enactment as
  // the request.
  if (request.ceremony !== undefined) {
    response.ceremony = carriedCeremony(request.ceremony);
  }
  return response;
}
