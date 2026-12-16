/**
 * Forward-MINOR acceptance along a declared `extends` chain (SPEC §5.2
 * "Declared extension").
 *
 * No published specification declares `extends` yet, so the generated
 * `EXTENDS_BY_TYPE_URI` is empty and these tests pass their own index — the
 * `index` option of `readForSpec` exists for this and for routing on knowledge
 * a library release does not carry. The 0.3 module is the real generated
 * `auth/authenticate/0.3`; the 0.1 one is a hand-written specimen of the
 * superseded `auth/authenticate/0.1` (`./specimens/authenticate-0.1.ts`), so
 * these tests survive that version's withdrawal. The two are genuinely
 * additive (0.2 adds `sessionKey`, 0.3 adds `principal` +
 * `delegationEvidence`), so the stub chain 0.3 → 0.2 → 0.1 is one the registry
 * build would accept.
 */

import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  EXTENDS_BY_TYPE_URI,
  InMemoryReplayGuard,
  StaticTransport,
  canonicalJson,
  consequentialChecks,
  consumeInbound,
  declareExtends,
  extendsChain,
  extendsOf,
  prunePayload,
  readForSpec,
  receivedDocumentOf,
  respondWith,
  sha256Hex,
  type PayloadValidator,
  type ProofVerifier,
  type SpecPolicy,
  type TrustTaskDocument,
} from "../src/_runtime/index.js";
import * as V01 from "./specimens/authenticate-0.1.js";
import * as V03 from "../src/auth/authenticate/0.3/payload.js";

const ME = "did:web:auth.example";
const PEER = "did:web:subject.example";
const BASE = "https://trusttasks.org/spec/auth/authenticate";

/** 0.3 extends 0.2 extends 0.1 — what the front matter would declare. */
const INDEX = { [`${BASE}/0.3`]: "0.2", [`${BASE}/0.2`]: "0.1" };

const ISSUED = "2026-01-01T00:00:00Z";
const NOW = Date.parse(ISSUED) + 1000;

/**
 * A stand-in for a Data Integrity verifier that is sensitive to every member:
 * `proofValue` is the SHA-256 of the canonical document without its proof. A
 * proof made over the 0.3 document as sent verifies only over those bytes.
 */
const hashVerifier: ProofVerifier = {
  verify(doc) {
    const { proof, ...rest } = doc;
    return !Array.isArray(proof) && proof?.proofValue === sha256Hex(canonicalJson(rest));
  },
};

function sign<P>(doc: TrustTaskDocument<P>): TrustTaskDocument<P> {
  return {
    ...doc,
    proof: {
      type: "DataIntegrityProof",
      cryptosuite: "test-sha256",
      verificationMethod: `${PEER}#key-1`,
      created: ISSUED,
      proofPurpose: "authentication",
      proofValue: sha256Hex(canonicalJson(doc)),
    },
  };
}

/**
 * Stands in for ajv on the cases these tests need: REQUIRED members present,
 * and no member a closed root does not name — the check a 0.1 validator
 * fails an unpruned 0.3 payload on.
 */
const closedRootValidator: PayloadValidator = {
  validate(schema, payload) {
    const s = schema as { required?: string[]; properties?: object; additionalProperties?: boolean };
    const obj = payload as Record<string, unknown>;
    const errors = [
      ...(s.required ?? []).filter((k) => !(k in obj)).map((k) => `missing ${k}`),
      ...(s.additionalProperties === false
        ? Object.keys(obj).filter((k) => !(k in (s.properties ?? {}))).map((k) => `unknown ${k}`)
        : []),
    ];
    return errors.length === 0 ? true : { ok: false, errors };
  },
};

function doc03(over: Partial<TrustTaskDocument<V03.Payload>> = {}): TrustTaskDocument<V03.Payload> {
  return {
    id: "req-1",
    type: V03.TYPE_URI,
    issuer: PEER,
    recipient: ME,
    issuedAt: ISSUED,
    payload: {
      challenge: "c".repeat(32),
      sessionId: "s-1",
      principal: "did:web:principal.example",
      delegationEvidence: { kind: "vta" },
      sessionKey: "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK",
    },
    ...over,
  };
}

async function consume01(
  doc: TrustTaskDocument<V01.Payload>,
  guard = new InMemoryReplayGuard(),
  spec: SpecPolicy = V01.SPEC,
) {
  let seen: TrustTaskDocument<V01.Payload> | undefined;
  const outcome = await consumeInbound<V01.Payload, V01.Response>({
    transport: new StaticTransport({ issuer: PEER }),
    spec,
    proofPolicy: { kind: "verify", verify: hashVerifier },
    payloadPolicy: { kind: "validate", validate: closedRootValidator },
    checks: consequentialChecks(guard),
    doc,
    myVid: ME,
    now: NOW,
    newErrorId: () => "err-1",
    handler: (accepted) => {
      seen = accepted;
      return respondWith<V01.Payload, V01.Response>(
        accepted,
        "resp-1",
        { session: {} as V01.Response["session"], tokens: {} as V01.Response["tokens"] },
        () => ISSUED,
      );
    },
  });
  return { outcome, seen };
}

describe("extends chain lookup", () => {
  it("reads direct declarations and follows them transitively", () => {
    assert.equal(extendsOf(`${BASE}/0.3`, INDEX), "0.2");
    assert.equal(extendsOf(`${BASE}/0.3#response`, INDEX), "0.2");
    assert.equal(extendsOf(`${BASE}/0.1`, INDEX), null);
    assert.deepEqual(extendsChain(`${BASE}/0.3`, INDEX), ["0.2", "0.1"]);
    assert.deepEqual(extendsChain(`${BASE}/0.3`, (uri) => INDEX[uri as keyof typeof INDEX]), ["0.2", "0.1"]);
  });

  it("follows at most 64 links, as the other three libraries do", () => {
    // 0.70 → 0.69 → … → 0.0: every link strictly earlier, 70 of them.
    const index: Record<string, string> = {};
    for (let m = 70; m > 0; m--) index[`${BASE}/0.${m}`] = `0.${m - 1}`;
    const chain = extendsChain(`${BASE}/0.70`, index);
    assert.equal(chain.length, 64);
    assert.equal(chain[63], "0.6");
  });

  it("stops at a declaration that is not strictly earlier within the MAJOR, or a cycle", () => {
    assert.deepEqual(extendsChain(`${BASE}/0.3`, { [`${BASE}/0.3`]: "0.3" }), []);
    assert.deepEqual(extendsChain(`${BASE}/0.3`, { [`${BASE}/0.3`]: "0.4" }), []);
    assert.deepEqual(extendsChain(`${BASE}/1.1`, { [`${BASE}/1.1`]: "0.9" }), []);
  });

  it("agrees with the generated modules' EXTENDS, and is the default index", async () => {
    // Holds whether or not the front matter declares anything, for every
    // generated module rather than one pinned version.
    const modules = Object.values(await import("../src/index.js")).filter(
      (m): m is { TYPE_URI: string; EXTENDS: string | null } =>
        typeof m === "object" && m !== null && "TYPE_URI" in m && "EXTENDS" in m,
    );
    assert.ok(modules.length > 100, "the root export lists the generated modules");
    // trust-task-error is the one exception: like trust-tasks-codegen, the
    // generator keeps it out of the index (it has no registry bundle, and an
    // error document is never routed by extends), while its module still
    // states EXTENDS.
    for (const m of modules) {
      const indexed = m.TYPE_URI.includes("/spec/trust-task-error/") ? m.EXTENDS : (EXTENDS_BY_TYPE_URI[m.TYPE_URI] ?? null);
      assert.equal(indexed, m.EXTENDS, m.TYPE_URI);
      if (m.TYPE_URI.includes("/spec/trust-task-error/")) assert.equal(EXTENDS_BY_TYPE_URI[m.TYPE_URI], undefined, m.TYPE_URI);
    }
    assert.equal(EXTENDS_BY_TYPE_URI[V03.TYPE_URI] ?? null, V03.EXTENDS);
    const expected = extendsChain(V03.TYPE_URI).includes("0.1") ? "accepted" : "refused";
    assert.equal(readForSpec(doc03(), V01.SPEC).kind, expected);
    // A slug the registry does not have declares nothing.
    const x = "https://trusttasks.org/spec/example/thing";
    const read = readForSpec({ ...doc03(), type: `${x}/0.2` }, { ...V01.SPEC, typeUri: `${x}/0.1` });
    assert.equal(read.kind === "refused" && read.reason.code, "unsupportedVersion");
  });

  it("walks tables an application declared, after the generated one", () => {
    // What `declareExtends()` in a trust-tasks-gen-ts output passes: versions
    // this package's own table knows nothing about.
    const app = "https://trusttasks.org/spec/example/app-declared";
    assert.deepEqual(extendsChain(`${app}/0.3`), []);
    const table = { [`${app}/0.3`]: "0.2", [`${app}/0.2`]: "0.1" };
    declareExtends(table);
    declareExtends(table); // harmless twice
    assert.equal(extendsOf(`${app}/0.3#response`), "0.2");
    assert.deepEqual(extendsChain(`${app}/0.3`), ["0.2", "0.1"]);
    const read = readForSpec({ ...doc03(), type: `${app}/0.3` }, { ...V01.SPEC, typeUri: `${app}/0.1` });
    assert.equal(read.kind, "accepted");
  });
});

describe("extends under a third-party authority (SPEC §6.5)", () => {
  // Same slug as the registry's BASE, under two other authorities and both
  // non-registry forms. Each declares its own chain; none may borrow the
  // registry's, and the registry's may not borrow theirs.
  const PATH = "did:web:acme.example/spec/auth/authenticate";
  const urn = (v: string) => `urn:example:acme:spec:auth:authenticate:${v}`;
  const THIRD_PARTY = {
    [`${PATH}/0.3`]: "0.2",
    [`${PATH}/0.2`]: "0.1",
    [urn("0.3")]: "0.2",
    [urn("0.2")]: "0.1",
  };

  it("walks the chain under the same authority and form, path and URN", () => {
    assert.equal(extendsOf(`${PATH}/0.3#response`, THIRD_PARTY), "0.2");
    assert.deepEqual(extendsChain(`${PATH}/0.3`, THIRD_PARTY), ["0.2", "0.1"]);
    assert.equal(extendsOf(`${urn("0.3")}#response`, THIRD_PARTY), "0.2");
    assert.deepEqual(extendsChain(urn("0.3"), THIRD_PARTY), ["0.2", "0.1"]);
    // Each lookup is under the received authority: the walk asks for exactly these keys.
    const asked: string[] = [];
    extendsChain(urn("0.3"), (k) => (asked.push(k), (THIRD_PARTY as Record<string, string>)[k]));
    assert.deepEqual(asked, [urn("0.3"), urn("0.2"), urn("0.1")]);
  });

  it("never crosses to the registry's declarations for the same slug, or back", () => {
    // Only the registry declares; the third-party chain stays empty.
    assert.deepEqual(extendsChain(`${PATH}/0.3`, INDEX), []);
    assert.deepEqual(extendsChain(urn("0.3"), INDEX), []);
    // Only the third party declares; the registry chain stays empty.
    assert.deepEqual(extendsChain(`${BASE}/0.3`, THIRD_PARTY), []);
    // A chain whose second link exists only under another authority stops there.
    const mixed = { [`${PATH}/0.3`]: "0.2", [`${BASE}/0.2`]: "0.1" };
    assert.deepEqual(extendsChain(`${PATH}/0.3`, mixed), ["0.2"]);
  });

  it("readForSpec routes a later third-party version to the one implemented under that authority", () => {
    const both = { ...INDEX, ...THIRD_PARTY };
    for (const [received, implemented] of [
      [`${PATH}/0.3`, `${PATH}/0.1`],
      [urn("0.3"), urn("0.1")],
    ] as const) {
      const read = readForSpec<V01.Payload>({ ...doc03(), type: received }, { ...V01.SPEC, typeUri: implemented }, { index: both });
      assert.equal(read.kind, "accepted", received);
      if (read.kind !== "accepted") continue;
      assert.equal(read.extended, true);
      assert.equal(read.doc.type, received);
      assert.deepEqual(read.doc.payload, { challenge: "c".repeat(32), sessionId: "s-1" });
    }
  });

  it("readForSpec refuses a same-slug document under another authority or form as unsupportedType", () => {
    const both = { ...INDEX, ...THIRD_PARTY };
    for (const [received, implemented] of [
      [`${PATH}/0.3`, V01.TYPE_URI], // third party → registry
      [V03.TYPE_URI, `${PATH}/0.1`], // registry → third party
      [urn("0.3"), `${PATH}/0.1`], // URN → path form of a look-alike
      [`did:web:other.example/spec/auth/authenticate/0.3`, `${PATH}/0.1`], // another DID
    ] as const) {
      const read = readForSpec({ ...doc03(), type: received }, { ...V01.SPEC, typeUri: implemented }, { index: both });
      assert.equal(read.kind === "refused" && read.reason.code, "unsupportedType", `${received} → ${implemented}`);
    }
  });

  it("readForSpec refuses an http or malformed type as unsupportedType", () => {
    for (const type of ["http://acme.example/spec/auth/authenticate/0.3", `${PATH}/0.3#cancel`, `${PATH}/three`]) {
      const read = readForSpec({ ...doc03(), type }, { ...V01.SPEC, typeUri: `${PATH}/0.1` }, { index: THIRD_PARTY });
      assert.equal(read.kind === "refused" && read.reason.code, "unsupportedType", type);
    }
  });
});

describe("readForSpec", () => {
  it("passes the implemented version through untouched", () => {
    const received = { ...doc03(), type: V01.TYPE_URI, payload: { challenge: "c".repeat(32), sessionId: "s-1" } };
    const read = readForSpec<V01.Payload>(received, V01.SPEC, { index: INDEX });
    assert.equal(read.kind, "accepted");
    if (read.kind !== "accepted") return;
    assert.equal(read.extended, false);
    assert.equal(read.doc, received);
    assert.equal(receivedDocumentOf(read.doc), undefined);
  });

  it("re-reads a later version reached along extends, pruning what the target does not know", () => {
    const received = doc03();
    const before = structuredClone(received);
    const read = readForSpec<V01.Payload>(received, V01.SPEC, { index: INDEX });
    assert.equal(read.kind, "accepted");
    if (read.kind !== "accepted") return;
    assert.equal(read.extended, true);
    assert.equal(read.doc.type, V03.TYPE_URI, "the received type is kept, so the response is typed as received");
    assert.deepEqual(read.doc.payload, { challenge: "c".repeat(32), sessionId: "s-1" });
    assert.deepEqual(received, before, "the received document is not mutated");
    assert.equal(read.received, received);
    assert.equal(receivedDocumentOf(read.doc), received);
    assert.equal(receivedDocumentOf({ ...read.doc }), undefined, "a caller's copy is not recognised");
  });

  it("refuses unsupportedVersion when the chain does not reach the implemented version", () => {
    const indexes: Record<string, string>[] = [{}, { [`${BASE}/0.3`]: "0.2" }];
    for (const index of indexes) {
      const read = readForSpec(doc03(), V01.SPEC, { index });
      assert.equal(read.kind, "refused");
      if (read.kind === "refused") assert.equal(read.reason.code, "unsupportedVersion");
    }
    // Backwards is never reached: a 0.3 consumer does not read 0.1 this way.
    const old = readForSpec({ ...doc03(), type: V01.TYPE_URI }, V03.SPEC, { index: INDEX });
    assert.equal(old.kind === "refused" && old.reason.code, "unsupportedVersion");
  });

  it("refuses another specification, another variant, or a non-document", () => {
    const other = readForSpec({ ...doc03(), type: "https://trusttasks.org/spec/acl/grant/0.3" }, V01.SPEC, { index: INDEX });
    assert.equal(other.kind === "refused" && other.reason.code, "unsupportedType");
    const variant = readForSpec({ ...doc03(), type: `${V03.TYPE_URI}#response` }, V01.SPEC, { index: INDEX });
    assert.equal(variant.kind === "refused" && variant.reason.code, "unsupportedType");
    const junk = readForSpec("not a document", V01.SPEC, { index: INDEX });
    assert.equal(junk.kind === "refused" && junk.reason.code, "malformedRequest");
  });

  it("re-reads a response variant against RESPONSE_SPEC", () => {
    const received = {
      id: "resp-9",
      type: `${V03.TYPE_URI}#response`,
      issuer: ME,
      recipient: PEER,
      payload: { session: { extra03: true }, tokens: {}, futureMember: 1 },
    };
    const read = readForSpec(received, V01.RESPONSE_SPEC, { index: INDEX });
    assert.equal(read.kind, "accepted");
    if (read.kind === "accepted") assert.ok(!("futureMember" in (read.doc.payload as object)));
  });
});

describe("consumeInbound on a re-read document", () => {
  it("still handles the implemented version exactly as before", async () => {
    const received = sign({ ...doc03(), type: V01.TYPE_URI, payload: { challenge: "c".repeat(32), sessionId: "s-1" } });
    const read = readForSpec<V01.Payload>(received, V01.SPEC, { index: INDEX });
    assert.equal(read.kind, "accepted");
    if (read.kind !== "accepted") return;
    const { outcome } = await consume01(read.doc);
    assert.equal(outcome.kind, "handled");
    if (outcome.kind === "handled") assert.equal(outcome.response.type, `${V01.TYPE_URI}#response`);
  });

  it("handles a signed 0.3 document as 0.1: proof over the received bytes, response typed 0.3", async () => {
    const received = sign(doc03());
    const read = readForSpec<V01.Payload>(received, V01.SPEC, { index: INDEX });
    assert.equal(read.kind, "accepted");
    if (read.kind !== "accepted") return;

    // The proof does not hold over the pruned copy — which is why the pipeline
    // must not verify that.
    assert.equal(hashVerifier.verify(read.doc), false);
    assert.equal(hashVerifier.verify(received), true);

    const { outcome, seen } = await consume01(read.doc);
    assert.equal(outcome.kind, "handled", JSON.stringify(outcome));
    if (outcome.kind !== "handled") return;
    assert.equal(outcome.response.type, `${V03.TYPE_URI}#response`);
    assert.deepEqual(seen?.payload, { challenge: "c".repeat(32), sessionId: "s-1" }, "the handler sees only 0.1 members");
  });

  it("refuses a tampered extension member, which pruning would otherwise have hidden", async () => {
    const received = sign(doc03());
    (received.payload as { principal: string }).principal = "did:web:someone-else.example";
    const read = readForSpec<V01.Payload>(received, V01.SPEC, { index: INDEX });
    assert.equal(read.kind, "accepted");
    if (read.kind !== "accepted") return;
    const { outcome } = await consume01(read.doc);
    assert.equal(outcome.kind === "rejected" && outcome.error.payload.code, "proofInvalid");
  });

  it("a re-reading made for one spec is checked when consumed under another", async () => {
    const read = readForSpec<V01.Payload>(sign(doc03()), V01.SPEC, { index: INDEX });
    assert.equal(read.kind, "accepted");
    if (read.kind !== "accepted") return;
    const other: SpecPolicy = { ...V01.SPEC, typeUri: "https://trusttasks.org/spec/chat/message/1.0" };
    const { outcome, seen } = await consume01(read.doc, new InMemoryReplayGuard(), other);
    assert.equal(outcome.kind === "rejected" && outcome.error.payload.code, "unsupportedType");
    assert.equal(seen, undefined, "the other spec's handler must not run");
  });

  it("without readForSpec, a 0.3 document is not consumed as 0.1", async () => {
    // This test's chain is declared only in INDEX, which consumeInbound does
    // not see: handed the 0.3 document directly, item 3 refuses it before the
    // 0.1 schema is consulted.
    const { outcome } = await consume01(sign(doc03()) as unknown as TrustTaskDocument<V01.Payload>);
    assert.equal(outcome.kind === "rejected" && outcome.error.payload.code, "unsupportedVersion");
  });

  it("records the received document for item 11, so an extension-only difference is an idConflict", async () => {
    const guard = new InMemoryReplayGuard();
    const first = readForSpec<V01.Payload>(sign(doc03()), V01.SPEC, { index: INDEX });
    const second = readForSpec<V01.Payload>(
      sign(doc03({ payload: { ...doc03().payload, principal: "did:web:other.example" } })),
      V01.SPEC,
      { index: INDEX },
    );
    assert.ok(first.kind === "accepted" && second.kind === "accepted");
    assert.equal((await consume01(first.doc, guard)).outcome.kind, "handled");
    const again = (await consume01(second.doc, guard)).outcome;
    assert.equal(again.kind === "rejected" && again.error.payload.code, "idConflict");
  });
});

describe("prunePayload", () => {
  const schema = {
    type: "object",
    additionalProperties: false,
    properties: {
      a: { $ref: "#/$defs/Inner" },
      list: { type: "array", items: { $ref: "#/$defs/Inner" } },
      open: { type: "object", properties: { x: { type: "string" } } },
      choice: { $ref: "#/$defs/Choice" },
    },
    $defs: {
      Inner: { type: "object", additionalProperties: false, properties: { k: { type: "string" } } },
      Choice: {
        oneOf: [
          { type: "object", additionalProperties: false, required: ["kind"], properties: { kind: { const: "a" }, p: { type: "string" } } },
          { type: "object", additionalProperties: false, required: ["kind"], properties: { kind: { const: "b" }, q: { type: "string" } } },
        ],
      },
    },
  };

  it("follows $ref, items and closed objects; leaves open objects alone", () => {
    const pruned = prunePayload(
      {
        a: { k: "1", drop: 1 },
        list: [{ k: "2", drop: 2 }, { k: "3" }],
        open: { x: "y", kept: true },
        choice: { kind: "b", q: "z", drop: 3 },
        drop: 4,
      },
      schema,
    );
    assert.deepEqual(pruned, {
      a: { k: "1" },
      list: [{ k: "2" }, { k: "3" }],
      open: { x: "y", kept: true },
      choice: { kind: "b", q: "z" },
    });
  });

  it("leaves a value of a branch the schema does not have untouched", () => {
    const value = { choice: { kind: "c", r: 1 } };
    assert.deepEqual(prunePayload(value, schema), value);
  });

  it("honours unevaluatedProperties across allOf", () => {
    const s = {
      allOf: [{ properties: { a: {} } }, { properties: { b: {} } }],
      unevaluatedProperties: false,
    };
    assert.deepEqual(prunePayload({ a: 1, b: 2, c: 3 }, s), { a: 1, b: 2 });
  });
});

describe("prunePayload work limit", () => {
  // A three-branch recursive expression: each branch is closed and names its
  // operator with a `const`.
  const exprSchema = {
    $ref: "#/$defs/Expr",
    $defs: {
      Expr: {
        oneOf: [
          {
            type: "object",
            additionalProperties: false,
            required: ["op", "arg"],
            properties: { arg: { $ref: "#/$defs/Expr" }, op: { const: "not" } },
          },
          {
            type: "object",
            additionalProperties: false,
            required: ["op", "arg"],
            properties: { arg: { $ref: "#/$defs/Expr" }, op: { const: "neg" } },
          },
          { type: "object", additionalProperties: false, required: ["leaf"], properties: { leaf: { type: "string" } } },
        ],
      },
    },
  };
  const nested = (depth: number, extra: boolean): unknown => {
    let v: Record<string, unknown> = { leaf: "x", ...(extra ? { added: 0 } : {}) };
    for (let i = 0; i < depth; i++) v = { arg: v, op: i % 2 === 0 ? "not" : "neg", ...(extra ? { added: i } : {}) };
    return v;
  };

  // 25 levels is inside the walk's 128-deep limit (each level is two steps
  // deep), and 4^25 prunes without the memo.
  it("decides each nested oneOf once, so a deep recursive payload prunes in linear-ish time", () => {
    const started = Date.now();
    const pruned = prunePayload(nested(25, true), exprSchema);
    assert.deepEqual(pruned, nested(25, false));
    assert.ok(Date.now() - started < 5_000, "pruning a 25-level expression should not take seconds");
  });

  // 50 levels is 100 steps deep: beyond the 64 this library once stopped at,
  // within the 128 all four libraries share, so it is pruned to the bottom as
  // Rust, Go and Dart prune it.
  it("prunes as deep as the other three libraries do", () => {
    assert.deepEqual(prunePayload(nested(50, true), exprSchema), nested(50, false));
  });

  // Two applicators naming the same recursive member make every level prune
  // its subtree twice: 2^depth steps however the branches are chosen.
  const fanOutSchema = {
    $ref: "#/$defs/Node",
    $defs: {
      Node: {
        type: "object",
        additionalProperties: false,
        properties: { next: { $ref: "#/$defs/Node" }, v: { type: "integer" } },
        allOf: [{ properties: { next: { $ref: "#/$defs/Node" } } }],
      },
    },
  };
  const chain = (depth: number): unknown => {
    let v: Record<string, unknown> = { v: 0, added: true };
    for (let i = 1; i <= depth; i++) v = { next: v, v: i, added: true };
    return v;
  };

  it("still prunes a shallow payload under a schema whose work doubles per level", () => {
    assert.deepEqual(prunePayload(chain(3), fanOutSchema), {
      next: { next: { next: { v: 0 }, v: 1 }, v: 2 },
      v: 3,
    });
  });

  it("returns the payload untouched once the step limit is reached", () => {
    const payload = chain(40);
    const started = Date.now();
    assert.equal(prunePayload(payload, fanOutSchema), payload);
    assert.ok(Date.now() - started < 5_000, "the limit should stop the walk quickly");
  });

  it("readForSpec refuses such a document as malformedRequest, saying why", () => {
    const spec: SpecPolicy = { ...V01.SPEC, payloadSchema: fanOutSchema };
    const read = readForSpec({ ...doc03(), payload: chain(40) }, spec, { index: INDEX });
    assert.equal(read.kind, "refused");
    if (read.kind !== "refused") return;
    assert.equal(read.reason.code, "malformedRequest");
    assert.match(read.reason.message, /too complex to re-read/);
  });
});
