/**
 * SPEC.md §7.2 conformance tests for the TypeScript consumer pipeline.
 *
 * These deliberately mirror the test set in `trust-tasks-rs/src/consume.rs`.
 * The two reference implementations must reach the same verdict on the same
 * document; where a case exists there and not here, the languages can drift
 * apart without anything noticing.
 */

import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  consequentialChecks,
  consumeInbound,
  InMemoryReplayGuard,
  notConsequentialChecks,
  refuse,
  reject,
  rejectWithRecipient,
  respondWith,
  StaticTransport,
  UnauthenticatedTransport,
  type ConsumeChecks,
  type ConsumeOutcome,
  type PayloadPolicy,
  type PayloadValidator,
  type ProofPolicy,
  type ProofVerifier,
  type SpecPolicy,
  type TransportContext,
  type TransportHandler,
  type TrustTaskDocument,
  ProofIndeterminateError,
  PROOF_INDETERMINATE_WIRE_MESSAGE,
} from "../src/_runtime/index.js";

const ME = "did:web:maintainer.example";
const PEER = "did:web:org.example";

/** Stands in for a generated module's `SPEC`. */
const REQUIRED_SPEC: SpecPolicy = {
  typeUri: "https://trusttasks.org/spec/acl/grant/0.1",
  isBearer: false,
  isProofRequired: true,
  isRecipientRequired: true,
};

/**
 * A spec declaring `issuedAtRequirement: REQUIRED` (SPEC §7.3 item 17). No
 * published spec declares it yet, so this stands in for what one will
 * generate — the TypeScript counterpart of the hand-rolled impls in
 * `trust-tasks-rs/tests/issued_at_requirement.rs`.
 */
const FRESH_SPEC: SpecPolicy = {
  typeUri: "https://trusttasks.org/spec/acl/grant/0.1",
  isBearer: false,
  isProofRequired: false,
  isRecipientRequired: true,
  isIssuedAtRequired: true,
};

/** A spec that only RECOMMENDS a proof and does not require a recipient. */
const RELAXED_SPEC: SpecPolicy = {
  typeUri: "https://trusttasks.org/spec/acl/list/0.1",
  isBearer: false,
  isProofRequired: false,
  isRecipientRequired: false,
};

interface Payload {
  role: string;
}
interface Response {
  ok: true;
}

function doc(over: Partial<TrustTaskDocument<Payload>> = {}): TrustTaskDocument<Payload> {
  return {
    id: "req-1",
    type: REQUIRED_SPEC.typeUri,
    issuer: PEER,
    recipient: ME,
    payload: { role: "admin" },
    ...over,
  };
}

const PROOF = {
  type: "DataIntegrityProof",
  cryptosuite: "eddsa-rdfc-2022",
  verificationMethod: `${PEER}#key-1`,
  created: "2026-01-01T00:00:00Z",
  proofPurpose: "assertionMethod",
  proofValue: "z3kg",
};

const alwaysValid: ProofVerifier = { verify: () => true };

/** A schema that requires `role`, standing in for a generated PAYLOAD_SCHEMA. */
const ROLE_SCHEMA = {
  $schema: "https://json-schema.org/draft/2020-12/schema",
  type: "object",
  required: ["role"],
  properties: { role: { type: "string" } },
} as const;

const SPEC_WITH_SCHEMA: SpecPolicy = { ...REQUIRED_SPEC, payloadSchema: ROLE_SCHEMA };

/**
 * Stands in for ajv: refuses any payload missing a member the schema's
 * `required` names. Deliberately not a real JSON Schema engine — these tests
 * assert that the pipeline consults the validator and routes its verdict, not
 * that somebody else's validator is correct.
 */
const requiredMembersValidator: PayloadValidator = {
  validate(schema, payload) {
    const required = (schema as { required?: string[] }).required ?? [];
    const obj = (payload ?? {}) as Record<string, unknown>;
    const missing = required.filter((k) => !(k in obj));
    return missing.length === 0 ? true : { ok: false, errors: missing.map((k) => `missing ${k}`) };
  },
};

const throwingValidator: PayloadValidator = {
  validate() {
    throw new Error("validator exploded");
  },
};
const alwaysInvalid: ProofVerifier = { verify: () => false };

const CLOCK = () => "2026-01-01T00:00:00.000Z";

function run(
  over: Partial<TrustTaskDocument<Payload>>,
  opts: {
    spec?: SpecPolicy;
    proofPolicy?: ProofPolicy;
    payloadPolicy?: PayloadPolicy;
    checks?: ConsumeChecks;
    transport?: TransportHandler;
    handlerShouldNotRun?: boolean;
    handlerReturnsNothing?: boolean;
  } = {},
): Promise<ConsumeOutcome<Response>> {
  return consumeInbound<Payload, Response>({
    transport: opts.transport ?? new UnauthenticatedTransport(),
    spec: opts.spec ?? REQUIRED_SPEC,
    proofPolicy: opts.proofPolicy ?? { kind: "verify", verify: alwaysValid },
    payloadPolicy: opts.payloadPolicy ?? { kind: "acceptUnvalidated" },
    checks: opts.checks ?? notConsequentialChecks(),
    // A document of the spec it is consumed under, unless a test says otherwise.
    doc: doc({ type: (opts.spec ?? REQUIRED_SPEC).typeUri, ...over }),
    myVid: ME,
    now: Date.parse("2026-01-01T00:00:00Z"),
    newErrorId: () => "err-1",
    clock: CLOCK,
    handler: (accepted) => {
      if (opts.handlerShouldNotRun) assert.fail("handler must not run");
      if (opts.handlerReturnsNothing) return undefined;
      return respondWith<Payload, Response>(accepted, "resp-1", { ok: true }, CLOCK);
    },
  });
}

function rejectedCode(outcome: ConsumeOutcome<Response>): string {
  assert.equal(outcome.kind, "rejected", `expected rejected, got ${outcome.kind}`);
  assert.ok(outcome.kind === "rejected");
  return outcome.error.payload.code;
}

describe("§7.2 pipeline", () => {
  it("runs the handler when every check passes", async () => {
    const outcome = await run({ proof: PROOF });
    assert.equal(outcome.kind, "handled");
    assert.ok(outcome.kind === "handled");
    assert.equal(outcome.response.id, "resp-1");
    // §4.4.1 — the response carries the #response fragment...
    assert.equal(outcome.response.type, `${REQUIRED_SPEC.typeUri}#response`);
    // ...the parties swap...
    assert.equal(outcome.response.issuer, ME);
    assert.equal(outcome.response.recipient, PEER);
    // ...and §4.9 continues the thread from the request's id.
    assert.equal(outcome.response.threadId, "req-1");
  });

  it("item 4 — rejects an expired document", async () => {
    const outcome = await run({ proof: PROOF, expiresAt: "2025-01-01T00:00:00Z" }, {
      handlerShouldNotRun: true,
    });
    assert.equal(rejectedCode(outcome), "expired");
  });

  it("item 4 — treats the expiry instant itself as expired (inclusive bound)", async () => {
    const outcome = await run({ proof: PROOF, expiresAt: "2026-01-01T00:00:00Z" }, {
      handlerShouldNotRun: true,
    });
    assert.equal(rejectedCode(outcome), "expired");
  });

  it("item 5a — wrong recipient, and the error routes to the original issuer", async () => {
    const outcome = await run({ recipient: "did:web:someone-else.example", proof: PROOF }, {
      handlerShouldNotRun: true,
    });
    assert.equal(rejectedCode(outcome), "wrongRecipient");
    assert.ok(outcome.kind === "rejected");
    assert.equal(outcome.error.recipient, PEER);
  });

  it("item 5b — recipient REQUIRED but absent in-band", async () => {
    // Fires before the proof check, so it wins even though this spec also
    // requires a proof.
    const outcome = await run({ recipient: undefined }, { handlerShouldNotRun: true });
    assert.equal(rejectedCode(outcome), "malformedRequest");
  });

  it("item 7 — proof REQUIRED by the spec but absent", async () => {
    const outcome = await run({}, { handlerShouldNotRun: true });
    assert.equal(rejectedCode(outcome), "proofRequired");
  });

  it("item 7 — a RECOMMENDED spec accepts a proofless document under verify", async () => {
    // Locks in the per-spec discrimination: a regression here would make every
    // spec behave as though proof were REQUIRED.
    const outcome = await run({ proof: undefined }, { spec: RELAXED_SPEC });
    assert.equal(outcome.kind, "handled");
  });

  it("§7.3 item 17 — issuedAt REQUIRED by the spec but absent", async () => {
    // malformedRequest, not expired: §8.3 defines no dedicated code, and
    // `expired` names a document that was once acceptable.
    const outcome = await run({ issuedAt: undefined }, {
      spec: FRESH_SPEC,
      handlerShouldNotRun: true,
    });
    assert.equal(rejectedCode(outcome), "malformedRequest");
  });

  it("§7.3 item 17 — the same document passes once it carries issuedAt", async () => {
    const outcome = await run({ issuedAt: "2026-01-01T00:00:00Z" }, { spec: FRESH_SPEC });
    assert.equal(outcome.kind, "handled");
  });

  it("§7.3 item 17 — a spec that declares nothing still accepts a document without issuedAt", async () => {
    // The additive guarantee: `isIssuedAtRequired` is optional and absence
    // reads as false, so no document accepted before is rejected now.
    const outcome = await run({ issuedAt: undefined }, { spec: RELAXED_SPEC });
    assert.equal(outcome.kind, "handled");
  });

  it("item 7 — a failing verifier maps to proofInvalid", async () => {
    const outcome = await run(
      { proof: PROOF },
      { proofPolicy: { kind: "verify", verify: alwaysInvalid }, handlerShouldNotRun: true },
    );
    assert.equal(rejectedCode(outcome), "proofInvalid");
  });

  it("item 7 — a verifier that throws is a failure, not a crash", async () => {
    const throwing: ProofVerifier = {
      verify: () => {
        throw new Error("resolver unreachable");
      },
    };
    const outcome = await run(
      { proof: PROOF },
      { proofPolicy: { kind: "verify", verify: throwing }, handlerShouldNotRun: true },
    );
    assert.equal(rejectedCode(outcome), "proofInvalid");
  });

  it("item 7 — a verifier that cannot obtain a key maps to indeterminate (SPEC §4.7.4)", async () => {
    const unavailable: ProofVerifier = {
      verify: () => {
        throw new ProofIndeterminateError("did:web:org.example did not resolve");
      },
    };
    const outcome = await run(
      { proof: PROOF },
      { proofPolicy: { kind: "verify", verify: unavailable }, handlerShouldNotRun: true },
    );
    assert.equal(rejectedCode(outcome), "indeterminate");
    assert.ok(outcome.kind === "rejected");
    assert.equal(outcome.error.payload.message, PROOF_INDETERMINATE_WIRE_MESSAGE);
    assert.equal(outcome.error.payload.retryable, true);
  });

  it("item 7 — a proof set reaches the verifier whole (SPEC §4.7.4)", async () => {
    let seen: unknown;
    const recording: ProofVerifier = {
      verify: (d) => {
        seen = d.proof;
        return true;
      },
    };
    const outcome = await run({ proof: [PROOF, PROOF] }, { proofPolicy: { kind: "verify", verify: recording } });
    assert.equal(outcome.kind, "handled");
    assert.deepEqual(seen, [PROOF, PROOF]);
  });

  it("item 7 — rejectIfPresent refuses a proof-bearing document without leaking config", async () => {
    // SECURITY: a producer-supplied proof MUST NOT be silently dropped, and the
    // wire message MUST NOT describe the consumer's configuration — that would
    // let an unauthenticated probe fingerprint which endpoints lack a verifier.
    const outcome = await run(
      { proof: PROOF },
      { proofPolicy: { kind: "rejectIfPresent" }, handlerShouldNotRun: true },
    );
    assert.equal(rejectedCode(outcome), "malformedRequest");
    assert.ok(outcome.kind === "rejected");
    const msg = outcome.error.payload.message ?? "";
    assert.match(msg, /policy/);
    assert.match(msg, /§7\.2/);
    assert.doesNotMatch(msg, /verifier/);
    assert.doesNotMatch(msg, /configured/);
  });

  it("item 7 — acceptUnverified passes a proof-bearing document through", async () => {
    const outcome = await run(
      { proof: PROOF },
      { proofPolicy: { kind: "acceptUnverified" }, spec: RELAXED_SPEC },
    );
    assert.equal(outcome.kind, "handled");
  });

  it("item 8 — proof with no in-band recipient on a non-bearer spec is malformed", async () => {
    // §4.8.2 audience binding. Uses the relaxed spec so the recipient-REQUIRED
    // check of item 5b does not pre-empt the one under test.
    const outcome = await run(
      { recipient: undefined, proof: PROOF },
      {
        spec: RELAXED_SPEC,
        proofPolicy: { kind: "acceptUnverified" },
        handlerShouldNotRun: true,
      },
    );
    assert.equal(rejectedCode(outcome), "malformedRequest");
    assert.ok(outcome.kind === "rejected");
    assert.match(outcome.error.payload.message ?? "", /audience binding/);
  });

  it("item 8 — a bearer spec is exempt from audience binding", async () => {
    const bearer: SpecPolicy = { ...RELAXED_SPEC, isBearer: true };
    const outcome = await run(
      { recipient: undefined, proof: PROOF },
      { spec: bearer, proofPolicy: { kind: "acceptUnverified" } },
    );
    assert.equal(outcome.kind, "handled");
  });
});

describe("§7.2 item 3 — the document's type is the spec's", () => {
  // A payload that satisfies the spec does not make a document of another
  // specification a document of this one.
  const cases: [string, string][] = [
    ["https://trusttasks.org/spec/chat/message/1.0", "unsupportedType"],
    // The same slug under another authority is another specification.
    ["https://other.example/spec/acl/grant/0.1", "unsupportedType"],
    // The response variant is not the request.
    ["https://trusttasks.org/spec/acl/grant/0.1#response", "unsupportedType"],
    ["trust-task-error", "unsupportedType"],
    // The same specification at a version that does not reach 0.1.
    ["https://trusttasks.org/spec/acl/grant/9.9", "unsupportedVersion"],
    ["https://trusttasks.org/spec/acl/grant/0.0", "unsupportedVersion"],
  ];
  for (const [type, code] of cases) {
    it(`refuses ${type} with ${code}`, async () => {
      const outcome = await run({ type, proof: PROOF }, { handlerShouldNotRun: true });
      assert.equal(rejectedCode(outcome), code);
    });
  }

  it("treats #request and no fragment as one type", async () => {
    const outcome = await run({ type: `${REQUIRED_SPEC.typeUri}#request`, proof: PROOF });
    assert.equal(outcome.kind, "handled");
  });

  it("refuses before the item-11 claim, so the id is still served afterwards", async () => {
    const checks = consequentialChecks(new InMemoryReplayGuard());
    const now = "2026-01-01T00:00:00Z";
    const wrong = await run(
      { type: "https://trusttasks.org/spec/chat/message/1.0", proof: PROOF, issuedAt: now },
      { checks, handlerShouldNotRun: true },
    );
    assert.equal(rejectedCode(wrong), "unsupportedType");
    const right = await run({ proof: PROOF, issuedAt: now }, { checks });
    assert.equal(right.kind, "handled");
  });
});

describe("§4.8.1 party resolution", () => {
  it("fills absent in-band members from the transport", async () => {
    const transport = new StaticTransport({ issuer: PEER, recipient: ME });
    let seen: { issuer?: string; recipient?: string } | undefined;
    const outcome = await consumeInbound<Payload, Response>({
      transport,
      spec: RELAXED_SPEC,
      proofPolicy: { kind: "rejectIfPresent" },
      payloadPolicy: { kind: "acceptUnvalidated" },
      checks: notConsequentialChecks(),
      doc: doc({ type: RELAXED_SPEC.typeUri, issuer: undefined, recipient: ME }),
      myVid: ME,
      now: Date.now(),
      newErrorId: () => "err-1",
      clock: CLOCK,
      handler: (accepted, parties) => {
        seen = parties;
        return respondWith<Payload, Response>(accepted, "resp-1", { ok: true }, CLOCK);
      },
    });
    assert.equal(outcome.kind, "handled");
    assert.equal(seen?.issuer, PEER, "issuer should come from the transport");
    assert.equal(seen?.recipient, ME);
  });

  it("item 6 — in-band and transport disagreeing is an identityMismatch", async () => {
    const transport = new StaticTransport({ issuer: PEER });
    const outcome = await run(
      { issuer: "did:web:attacker.example", proof: PROOF },
      { transport, proofPolicy: { kind: "acceptUnverified" }, handlerShouldNotRun: true },
    );
    assert.equal(rejectedCode(outcome), "identityMismatch");
    assert.ok(outcome.kind === "rejected");
    // §8.1 — addressed to the transport-authenticated sender, NEVER the
    // contested in-band issuer.
    assert.equal(outcome.error.recipient, PEER);
    // §8.1/§10.4 — the message must not echo either identity.
    const msg = outcome.error.payload.message ?? "";
    assert.doesNotMatch(msg, /attacker/);
    assert.doesNotMatch(msg, /org\.example/);
  });

  it("§8.1 — identityMismatch with no transport sender is suppressed, not answered", async () => {
    // An addressed error here would be an oracle: the in-band issuer is the
    // contested identity and the transport authenticated nobody to send to.
    //
    // Reaching this needs a mismatch that survives to item 6. The document's
    // in-band recipient must equal `myVid` — otherwise item 5a rejects it as
    // `wrongRecipient` first, which routes normally and never reaches the
    // suppression path. So the disagreement is on the transport's side: it
    // reports the message as addressed elsewhere, and authenticates no sender.
    const mismatchNoSender: TransportHandler = {
      bindingUri: () => "urn:test:mismatching-no-sender",
      deriveParties: (): TransportContext => ({ recipient: "did:web:other-tenant.example" }),
    };
    const outcome = await run({}, { transport: mismatchNoSender, handlerShouldNotRun: true });
    assert.equal(outcome.kind, "suppressed");
    assert.ok(outcome.kind === "suppressed");
    assert.equal(outcome.reason.code, "identityMismatch");
  });
});

describe("handler refusals", () => {
  it("passes a handler-built error response through verbatim", async () => {
    const outcome = await consumeInbound<Payload, Response>({
      transport: new UnauthenticatedTransport(),
      spec: RELAXED_SPEC,
      proofPolicy: { kind: "rejectIfPresent" },
      payloadPolicy: { kind: "acceptUnvalidated" },
      checks: notConsequentialChecks(),
      doc: doc({ type: RELAXED_SPEC.typeUri, proof: undefined }),
      myVid: ME,
      now: Date.now(),
      newErrorId: () => "err-unused",
      clock: CLOCK,
      handler: (req) =>
        refuse(
          req,
          "err-handler",
          { code: "permissionDenied", message: "not in the maintainer vocabulary", retryable: false },
          CLOCK,
        ),
    });
    assert.equal(outcome.kind, "rejected");
    assert.ok(outcome.kind === "rejected");
    assert.equal(outcome.error.id, "err-handler");
    assert.equal(outcome.error.payload.code, "permissionDenied");
    assert.equal(outcome.error.recipient, PEER);
    assert.equal(outcome.error.issuer, ME);
  });
});

describe("§4.9.2 parentThreadId", () => {
  const PARENT = "urn:uuid:9b1d3f60-52a8-4c17-8e44-1d9c7b05f3ae";

  it("carries the parent onto the success response", () => {
    // The whole inner exchange shares one parent, so a response stays inside
    // the same enclosing exchange.
    const req = doc({ threadId: "inner-1", parentThreadId: PARENT });
    const res = respondWith<Payload, Response>(req, "resp-1", { ok: true }, CLOCK);
    assert.equal(res.parentThreadId, PARENT);
    assert.equal(res.threadId, "inner-1");
  });

  it("carries the parent onto an error response", () => {
    const req = doc({ threadId: "inner-1", parentThreadId: PARENT });
    const err = refuse(req, "err-1", { code: "taskFailed", message: "no", retryable: false }, CLOCK);
    assert.equal(err.parentThreadId, PARENT);
  });

  it("carries the parent through the full pipeline", async () => {
    const outcome = await run({ proof: PROOF, threadId: "inner-1", parentThreadId: PARENT });
    assert.ok(outcome.kind === "handled");
    assert.equal(outcome.response.parentThreadId, PARENT);
  });

  it("omits the member entirely when there is no parent", () => {
    // Not `undefined` — absent. An explicit undefined would serialise to
    // `"parentThreadId": null` under some encoders and imply a null parent.
    const res = respondWith<Payload, Response>(doc({}), "resp-1", { ok: true }, CLOCK);
    assert.ok(!("parentThreadId" in res));
    assert.equal(JSON.stringify(res).includes("parentThreadId"), false);
  });

  it("is not rejected by the pipeline on its own (§4.9.2 has no validation semantics)", async () => {
    // Even a self-referential parent — which a producer MUST NOT emit — is not
    // a consumer-side rejection: consumers MUST NOT reject on parentThreadId
    // alone.
    const outcome = await run({ proof: PROOF, threadId: "same", parentThreadId: "same" });
    assert.equal(outcome.kind, "handled");
  });
});

describe("§4.11.3 ceremony", () => {
  const CEREMONY = {
    enactment: "urn:uuid:5c0e8a3a-7b1f-4a52-9d4e-2f6b8c1d0e37",
    step: "request",
    round: 2,
    prev: [{ id: "urn:uuid:prev-1", digestMultibase: "zQmPrev" }],
  };

  it("carries the ceremony onto the success response", () => {
    // The response half of a step belongs to the same enactment as the
    // request, as `respond_with` has it in trust-tasks-rs.
    const req = doc({ ceremony: CEREMONY });
    const res = respondWith<Payload, Response>(req, "resp-1", { ok: true }, CLOCK);
    assert.deepEqual(res.ceremony, CEREMONY);
  });

  it("carries the ceremony onto an error response", () => {
    const req = doc({ ceremony: CEREMONY });
    const err = refuse(req, "err-1", { code: "taskFailed", message: "no", retryable: false }, CLOCK);
    assert.deepEqual(err.ceremony, CEREMONY);
  });

  it("carries the ceremony onto an error response addressed to an explicit recipient", () => {
    const req = doc({ ceremony: CEREMONY });
    const err = rejectWithRecipient(req, "err-1", { code: "taskFailed", retryable: false }, PEER, CLOCK);
    assert.deepEqual(err.ceremony, CEREMONY);
  });

  it("carries the ceremony through the full pipeline", async () => {
    const outcome = await run({ proof: PROOF, ceremony: CEREMONY });
    assert.ok(outcome.kind === "handled");
    assert.deepEqual(outcome.response.ceremony, CEREMONY);
  });

  it("gives the answer its own copy", () => {
    const req = doc({ ceremony: structuredClone(CEREMONY) });
    const res = respondWith<Payload, Response>(req, "resp-1", { ok: true }, CLOCK);
    assert.notEqual(res.ceremony, req.ceremony);
    assert.notEqual(res.ceremony!.prev, req.ceremony!.prev);
    res.ceremony!.prev![0]!.id = "changed";
    assert.equal(req.ceremony!.prev![0]!.id, "urn:uuid:prev-1");
  });

  it("omits the member entirely when the request has none", () => {
    const res = respondWith<Payload, Response>(doc({}), "resp-1", { ok: true }, CLOCK);
    assert.ok(!("ceremony" in res));
    const err = refuse(doc({}), "err-1", { code: "taskFailed", message: "no", retryable: false }, CLOCK);
    assert.ok(!("ceremony" in err));
  });
});

describe("§8.2 inResponseTo", () => {
  it("names the document the error reports on", () => {
    const err = refuse(doc({}), "err-1", { code: "proofRequired", message: "no proof", retryable: false }, CLOCK);
    assert.deepEqual(err.payload.inResponseTo, {
      typeUri: REQUIRED_SPEC.typeUri,
      id: "req-1",
    });
  });

  it("withholds the originating id under identityMismatch", () => {
    // §8.1 — the response goes to the transport-authenticated sender, not the
    // in-band issuer, and that party did not necessarily compose the document.
    // The typeUri stays: it is not identifying.
    const err = refuse(
      doc({}),
      "err-1",
      { code: "identityMismatch", message: "mismatch", retryable: false },
      CLOCK,
    );
    assert.equal(err.payload.inResponseTo?.typeUri, REQUIRED_SPEC.typeUri);
    assert.equal(err.payload.inResponseTo?.id, undefined);
  });

  it("keeps a caller-supplied value", () => {
    // The builder fills a gap; it does not overwrite a deliberate choice.
    const req = doc({});
    const err = rejectWithRecipient(
      req,
      "err-1",
      { code: "taskFailed", retryable: false, inResponseTo: { typeUri: "https://trusttasks.org/spec/acl/revoke/0.1" } },
      req.issuer,
      CLOCK,
    );
    assert.equal(err.payload.inResponseTo?.typeUri, "https://trusttasks.org/spec/acl/revoke/0.1");
    assert.equal(err.payload.inResponseTo?.id, undefined);
  });

  it("emits trust-task-error/0.6, the current version, whose schema has the member", () => {
    // 0.2's payload schema is additionalProperties:false, so a document
    // carrying inResponseTo would not validate as 0.2. 0.6 extends 0.5, which
    // added it, and adds the unsupportedExtension and indeterminate codes.
    const err = refuse(doc({}), "err-1", { code: "taskFailed", message: "failed", retryable: false }, CLOCK);
    assert.equal(err.type, "https://trusttasks.org/spec/trust-task-error/0.6");
  });

  it("carries through the full pipeline on a framework rejection", async () => {
    const outcome = await run({}, { handlerShouldNotRun: true }); // proofRequired
    assert.ok(outcome.kind === "rejected");
    assert.equal(outcome.error.payload.inResponseTo?.typeUri, REQUIRED_SPEC.typeUri);
    assert.equal(outcome.error.payload.inResponseTo?.id, "req-1");
  });
});

describe("§7.2 item 2 — payload schema validation", () => {
  it("rejects a payload missing a REQUIRED member, before the handler runs", async () => {
    // The defect this suite exists for: with no validator this document was
    // `handled`, and every REQUIRED member was optional in practice.
    const outcome = await run(
      { proof: PROOF, payload: {} as never },
      {
        spec: SPEC_WITH_SCHEMA,
        payloadPolicy: { kind: "validate", validate: requiredMembersValidator },
        handlerShouldNotRun: true,
      },
    );
    assert.equal(rejectedCode(outcome), "malformedRequest");
    assert.ok(outcome.kind === "rejected");
    assert.match(outcome.error.payload.message ?? "", /missing role/);
    assert.match(outcome.error.payload.message ?? "", /item 2/);
  });

  it("accepts a conforming payload", async () => {
    const outcome = await run(
      { proof: PROOF },
      {
        spec: SPEC_WITH_SCHEMA,
        payloadPolicy: { kind: "validate", validate: requiredMembersValidator },
      },
    );
    assert.equal(outcome.kind, "handled");
  });

  it("treats a throwing validator as a rejection, not a pass", async () => {
    // A validator that throws has not accepted anything. Letting the exception
    // through — or swallowing it — would make a broken validator behave like a
    // passing one, which is the failure mode this policy removes.
    const outcome = await run(
      { proof: PROOF },
      {
        spec: SPEC_WITH_SCHEMA,
        payloadPolicy: { kind: "validate", validate: throwingValidator },
        handlerShouldNotRun: true,
      },
    );
    assert.equal(rejectedCode(outcome), "malformedRequest");
    assert.ok(outcome.kind === "rejected");
    assert.match(outcome.error.payload.message ?? "", /validator exploded/);
  });

  it("acceptUnvalidated really does skip the check", async () => {
    const outcome = await run(
      { proof: PROOF, payload: {} as never },
      { spec: SPEC_WITH_SCHEMA, payloadPolicy: { kind: "acceptUnvalidated" } },
    );
    assert.equal(outcome.kind, "handled");
  });

  it("is a no-op when the spec carries no schema", async () => {
    // A hand-written SpecPolicy may omit payloadSchema. Validating against
    // `undefined` would reject everything; skipping is the only sane reading.
    const outcome = await run(
      { proof: PROOF },
      {
        spec: REQUIRED_SPEC,
        payloadPolicy: { kind: "validate", validate: requiredMembersValidator },
      },
    );
    assert.equal(outcome.kind, "handled");
  });

  it("generated SPEC objects carry the schema", async () => {
    const { WitnessSessionSubmit_v0_2: S } = await import("../src/index.js");
    assert.ok(S.SPEC.payloadSchema !== undefined, "request SPEC must carry its schema");
    assert.ok(
      S.RESPONSE_SPEC.payloadSchema !== undefined,
      "RESPONSE_SPEC must carry its schema — the reported defect was on a response",
    );
    // Self-contained: no cross-file $ref survives into the shipped value.
    const text = JSON.stringify(S.RESPONSE_SPEC.payloadSchema);
    assert.doesNotMatch(text, /"\$ref":"[^#]/, "cross-file $refs must be inlined");
    assert.match(text, /vwcDigestMultibase/);
  });
});

describe("a handler that returns nothing", () => {
  it("yields `accepted` rather than throwing", async () => {
    // SPEC §4.4.1: a spec with no success response has consumers that MUST NOT
    // emit one. Before this, returning nothing threw a bare TypeError out of
    // isErrorResponse.
    const outcome = await run({ proof: PROOF }, { handlerReturnsNothing: true });
    assert.equal(outcome.kind, "accepted");
  });
});

describe("§8.1 — the error response is issued by the consumer", () => {
  // A document misaddressed to another VID is refused `wrongRecipient`; the
  // refusal must not claim to come from that VID.
  const misaddressed = doc({ recipient: "did:web:someone-else.example" });
  const wrongRecipient = {
    code: "wrongRecipient",
    message: "in-band recipient does not identify this consumer",
    retryable: false,
  } as const;

  it("as the transport's own identity, where it has one", () => {
    const transport = new StaticTransport({ issuer: PEER, recipient: ME });
    const error = reject(transport, misaddressed, "err-1", wrongRecipient);
    assert.equal(error?.issuer, ME);
    assert.equal(error?.recipient, PEER);
    const other = reject(transport, misaddressed, "err-2", { code: "proofRequired", message: "x", retryable: false });
    assert.equal(other?.issuer, ME);
  });

  it("with no issuer under wrongRecipient where the transport has none", () => {
    const transport = new UnauthenticatedTransport();
    const error = reject(transport, misaddressed, "err-1", wrongRecipient);
    assert.ok(error !== undefined);
    assert.equal("issuer" in error, false);
    // Other refusals keep the in-band recipient.
    const other = reject(transport, doc(), "err-2", { code: "proofRequired", message: "x", retryable: false });
    assert.equal(other?.issuer, ME);
  });
});
