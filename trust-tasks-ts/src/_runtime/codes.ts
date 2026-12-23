/**
 * Error codes — SPEC.md §8.3 (standard) and §8.5 (extended).
 *
 * Hand-written. Mirrors `error.rs` in trust-tasks-rs, including its acceptance
 * of both the framework 0.2 lowerCamelCase spellings and the frozen 0.1
 * snake_case ones, so a 0.2 consumer can still read an error response from a
 * 0.1 peer.
 */

import { parseTypeUri } from "./type-uri.js";

/** The framework-defined standard error codes (SPEC.md §8.3). */
export const STANDARD_CODES = [
  "malformedRequest",
  "unsupportedType",
  "unsupportedVersion",
  "expired",
  "proofRequired",
  "proofInvalid",
  "permissionDenied",
  "wrongRecipient",
  "identityMismatch",
  "idConflict",
  "cancelled",
  "taskFailed",
  "unavailable",
  "internalError",
  // New in trust-task-error/0.6 (SPEC.md §4.5.2, §8.3).
  "unsupportedExtension",
  "indeterminate",
  // New in trust-task-error/0.7 (SPEC.md §7.2 item 14, §8.3).
  "idempotencyKeyReused",
  "idempotencyOutcomeUnknown",
] as const;

/**
 * The framework-defined standard error codes, as a **closed** union.
 *
 * ── The asymmetry with Rust, and why it is kept ────────────────────────────
 *
 * `trust-tasks-rs` marks its `StandardCode` `#[non_exhaustive]` (since 0.7.0),
 * so adding a framework standard code there is additive: a downstream `match`
 * already carries a wildcard arm. TypeScript has no `#[non_exhaustive]`, and
 * this union is exhaustive by construction, so the same addition is a
 * **breaking change on this side** — a `switch` that covers every member today
 * stops being exhaustive, and `never`-typed default arms start erroring.
 * `@openvtc/trust-tasks` went to 0.7.0 for exactly that reason.
 *
 * The obvious defence is to widen the type — `StandardCode | (string & {})` —
 * and it was considered and rejected. Widening pays a permanent cost for an
 * occasional event: it makes every `StandardCode`-typed position accept any
 * string, so a misspelled `"proofRequred"` would compile everywhere the union
 * is used, including `RejectReason.code`, which is how this runtime decides
 * what error document to emit. That is a worse failure than a release
 * that tells you where to add an arm, and it would be paid on every line of
 * every consumer, forever, to soften a break that arrives once per framework
 * minor and arrives *as a compile error naming the exact sites*.
 *
 * ── What a consumer should do instead ──────────────────────────────────────
 *
 * Nothing on the receive path forces the closed union on you. Wire values
 * arrive as `string` and narrow through {@link isStandardCode}, which is the
 * supported pattern:
 *
 * ```ts
 * if (isStandardCode(code)) handleStandard(code); // narrowed to StandardCode
 * else handleExtended(code);                      // §8.5 extended code
 * ```
 *
 * Write `switch` statements over a value narrowed that way, and keep a
 * `default` arm rather than relying on exhaustiveness, and a new standard code
 * costs you a recompile rather than a rewrite.
 */
export type StandardCode = (typeof STANDARD_CODES)[number];

/**
 * Framework 0.1 snake_case spellings, mapped to their 0.2 lowerCamelCase form.
 * `expired` and `unavailable` are single words and unchanged.
 */
const LEGACY_STANDARD: Readonly<Record<string, StandardCode>> = {
  malformed_request: "malformedRequest",
  unsupported_type: "unsupportedType",
  unsupported_version: "unsupportedVersion",
  proof_required: "proofRequired",
  proof_invalid: "proofInvalid",
  permission_denied: "permissionDenied",
  wrong_recipient: "wrongRecipient",
  identity_mismatch: "identityMismatch",
  id_conflict: "idConflict",
  canceled: "cancelled",
  task_failed: "taskFailed",
  internal_error: "internalError",
};

const STANDARD_SET: ReadonlySet<string> = new Set(STANDARD_CODES);

/**
 * Normalize a wire `code` to its canonical 0.2 spelling when it is a standard
 * code, or return it unchanged.
 *
 * A consumer comparing a received code against {@link STANDARD_CODES} must
 * normalize first, or a 0.1 peer's `proof_required` reads as an unrecognized
 * extended code and falls through to `taskFailed` (§8.5), losing the meaning.
 */
export function normalizeCode(code: string): string {
  if (STANDARD_SET.has(code)) return code;
  return LEGACY_STANDARD[code] ?? code;
}

/** Whether `code` is a standard §8.3 code, in either casing. */
export function isStandardCode(code: string): code is StandardCode {
  return STANDARD_SET.has(normalizeCode(code));
}

/**
 * The local part of an extended code: a lowercase letter, then letters of
 * either case, digits, or underscores.
 *
 * Both casings are accepted so framework 0.2 lowerCamelCase locals
 * (`documentRevoked`) and frozen 0.1 snake_case locals (`document_revoked`)
 * parse under one rule. SPEC §4.10 item 4 SHOULDs lowerCamelCase for new
 * specifications; only the first character is required to be lowercase.
 */
const LOCAL_RE = /^[a-z][A-Za-z0-9_]*$/;

/**
 * Build an extended error code under a specification's own slug (SPEC §8.5).
 *
 * `typeUri` is normally a generated module's `TYPE_URI`, so the namespace
 * cannot drift from the type's identity — the same guarantee
 * `Payload::extended_code` gives in Rust. The `#response` fragment is stripped:
 * an error raised while handling a response still belongs to the bare slug.
 *
 * Any SPEC §6.1 form is accepted, so a third-party specification (§6.5) —
 * `did:web:acme.example/spec/payments/settle/1.0` or
 * `urn:example:acme:spec:payments:settle:1.0` — gets `payments/settle:<local>`.
 * The code carries the slug and not the authority, as Rust's
 * `TrustTaskCode::Extended` does — so a received code means something only
 * against the Type URI of the request it answers (SPEC §8.5): resolve it with
 * `inResponseTo.typeUri` (or the request you sent), never by the string alone,
 * and keep that Type URI beside it anywhere the code outlives the exchange.
 *
 * @throws if `typeUri` is not a Type URI or `local` is malformed.
 */
export function extendedCode(typeUri: string, local: string): string {
  const slug = slugFromTypeUri(typeUri);
  if (!LOCAL_RE.test(local)) {
    throw new Error(
      `extendedCode: local part ${JSON.stringify(local)} must match ${LOCAL_RE} ` +
        `(a lowercase first character, then letters, digits or underscores)`,
    );
  }
  return `${slug}:${local}`;
}

/**
 * Build an extended error code under a *family namespace* — a proper path
 * prefix of the specification's slug (SPEC §8.5 rule 2).
 *
 * For a condition whose meaning is defined once across a family rather than
 * per specification, such as `did-management:unknownDomain` on every
 * `did-management/*` task. Prefer {@link extendedCode} otherwise: a family
 * namespace claims the condition means the same thing across every sibling.
 *
 * `namespace` is checked against the slug derived from `typeUri` rather than
 * taken on trust, so §8.5's prefix rule holds by construction. A sibling's slug
 * is rejected — it shares a prefix but is not itself one, which is exactly the
 * confusion §8.5 forbids.
 *
 * @throws if `namespace` is neither the slug nor a path prefix of it.
 */
export function familyCode(typeUri: string, namespace: string, local: string): string {
  const slug = slugFromTypeUri(typeUri);
  const segments = slug.split("/");
  const permitted = segments.map((_, i) => segments.slice(0, i + 1).join("/"));
  if (!permitted.includes(namespace)) {
    throw new Error(
      `familyCode: namespace ${JSON.stringify(namespace)} is neither the slug ` +
        `${JSON.stringify(slug)} nor a path prefix of it (SPEC §8.5 rule 2). ` +
        `Permitted: ${permitted.map((p) => JSON.stringify(p)).join(", ")}`,
    );
  }
  if (!LOCAL_RE.test(local)) {
    throw new Error(`familyCode: local part ${JSON.stringify(local)} must match ${LOCAL_RE}`);
  }
  return `${namespace}:${local}`;
}

/**
 * The slug of a Type URI, with any `#request` / `#response` fragment removed.
 *
 * Accepts every SPEC §6.1 form — the public registry's, the path form under
 * any other authority (an `https` URL, a DID URL, …) and the URN form, whose
 * `:`-separated slug segments come back `/`-separated. The authority is not
 * part of the result: a slug names a specification only within its authority,
 * so use {@link parseTypeUri} where the authority matters.
 *
 * @throws {TypeUriError} if `typeUri` is not a Type URI in any §6.1 form.
 */
export function slugFromTypeUri(typeUri: string): string {
  return parseTypeUri(typeUri).slug;
}
