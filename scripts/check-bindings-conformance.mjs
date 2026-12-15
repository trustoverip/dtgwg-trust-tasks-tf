// Assert that the generated bindings say what the specs they came from say.
//
// The drift checks in rust.yml and ts.yml prove the generators were *re-run*.
// They compare each generator's output to itself, so an output that is
// consistently wrong is consistently clean. Both defects that shipped through
// them lived in exactly that gap:
//
//   * the TypeScript bindings dropped the response payload type for 265 of 273
//     request/response specs (fixed in #174), and
//   * `export type Payload` aliased a hoisted shared definition rather than the
//     schema's root type for 14 specs (fixed in #215).
//
// Neither is detectable by regenerating and diffing. Both are trivially
// detectable by reading the spec and asking whether the binding agrees with it,
// which is what this does.
//
// ── Why the checks are three-way ─────────────────────────────────────────────
//
// For the §7.2 policy constants the check compares *front matter, Rust and
// TypeScript* against each other, not just each binding against a rule
// re-implemented here. That matters: a rule re-implemented here could be
// re-implemented wrongly, and a check that shares a misreading with the thing it
// checks is decoration. The two generators share no code — different languages,
// different codebases — so a slip in either is caught by disagreement with the
// other regardless of whether the derivation below is right.
//
// ── What this adds over the drift checks, precisely ─────────────────────────
//
// Not staleness. If a spec's front matter changes and nobody regenerates, the
// drift checks already fail — regenerating produces a different file. That case
// is covered and this adds nothing to it.
//
// What it adds is the case where the *generator* is wrong: regenerating
// faithfully reproduces the wrong output, every diff is empty, and every check
// is green. That is how both defects above shipped, and it is the only failure
// mode a self-comparison can never see. The SPEC citations on each rule are what
// a reviewer checks the derivation itself against.
//
// ── Deliberately NOT factored out ────────────────────────────────────────────
//
// `expectedPolicy()` duplicates logic that also exists in
// scripts/build-ts-bindings.mjs and trust-tasks-codegen. Do not DRY it up.
// Importing the generator's helper would make this file assert that the
// generator agrees with itself, which is the property that already holds and the
// one that let both defects ship.
//
// Run from the repo root:
//   npm run check-bindings

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import YAML from "yaml";
import Ajv from "ajv/dist/2020.js";
import { discoverSpecs as discoverSpecsShared } from "./lib/specs.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SPECS_DIR = path.join(ROOT, "specs");
const TS_DIR = path.join(ROOT, "trust-tasks-ts", "src");
const RS_DIR = path.join(ROOT, "trust-tasks-rs", "src", "specs");
const GO_DIR = path.join(ROOT, "trust-tasks-go", "specs");
const DART_DIR = path.join(ROOT, "trust-tasks-dart", "lib", "specs");

const problems = [];
const fail = (where, msg) => problems.push(`${where}: ${msg}`);
let lifecycleSummary = { withdrawn: 0, deprecated: 0 };

/**
 * Slugs whose Rust support is hand-written in the crate's runtime rather than
 * generated under `src/specs/`.
 *
 * `trust-task-error` is the framework's own error response: the crate models its
 * payload as a first-class type in `src/error.rs` and its Type URIs in
 * `src/type_uri.rs`, because the §7.2 pipeline constructs and returns them
 * directly. A generated module would be a second, divergent representation of
 * something the runtime already owns.
 *
 * Adding a slug here is a claim that the crate implements it another way, and is
 * checked as such below — not a way to silence a missing module.
 */
const RUST_HAND_WRITTEN = new Set(["trust-task-error"]);

/**
 * The specification versions that keep a prebuilt Rust module
 * (`trust-tasks-rs/prebuilt-modules.txt`, milestone 5 of
 * docs/design/consumer-side-generation.md). A non-framework version not listed
 * there is **consumer-side only** in Rust: an application generates it with
 * `trust-tasks-build`, so its absence from `src/specs` is by design — and a
 * module for it is a failure, since the list is the whole decision.
 *
 * Read here independently of trust-tasks-codegen (see the header note): the
 * list is data both read, never code both share. TypeScript, Go and Dart still
 * generate every version.
 */
const RUST_PREBUILT = new Set(
  fs
    .readFileSync(path.join(ROOT, "trust-tasks-rs", "prebuilt-modules.txt"), "utf8")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#")),
);
/** SPEC §6.1's reserved families, always prebuilt and never listed. */
const isFrameworkFamily = (slug) => /^trust-(task|ceremony)($|-|\/)/.test(slug);
const rustIsPrebuilt = (slug, version) => isFrameworkFamily(slug) || RUST_PREBUILT.has(`${slug}/${version}`);
let rustConsumerSideOnly = 0;

/* ── Discovery ──────────────────────────────────────────────────────────── */

/**
 * Every published spec version, via the shared rule in `scripts/lib/specs.mjs`.
 *
 * This one *is* safe to share, unlike `expectedPolicy()` below. Which
 * directories are specs has a single right answer and no independent-derivation
 * property to preserve; re-walking the tree here only bought a second chance to
 * disagree with the build about what the registry contains. The policy
 * derivation stays duplicated on purpose — see the header note.
 *
 * Structural problems are surfaced here too rather than swallowed: a version
 * folder missing half its pair fails this check the same way it fails the
 * build, because a spec the generators can see and the registry cannot is
 * exactly the drift this script exists to catch.
 */
function discoverSpecs() {
  return discoverSpecsShared({
    specsDir: SPECS_DIR,
    onIncomplete: ({ rel, message }) => fail(`specs/${rel}`, message),
    onNestedSlug: ({ rel, message }) => console.warn(`  warn: specs/${rel}: ${message}`),
  });
}

/**
 * Index generated modules by the Type URI they declare, rather than by deriving
 * a file path from the slug.
 *
 * Path derivation would have to reproduce each generator's own naming rules —
 * hyphen-to-underscore, version-to-module, keyword escapes — and would then be a
 * fourth place those rules live. Reading the URI each module declares asks the
 * module who it is instead, which is also what makes orphan detection fall out
 * for free.
 */
function indexGenerated(dir, filename, uriPattern) {
  const byUri = new Map();
  if (!fs.existsSync(dir)) return byUri;
  (function walk(d) {
    for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
      const full = path.join(d, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (filename.test(entry.name)) {
        const src = fs.readFileSync(full, "utf8");
        const m = uriPattern.exec(src);
        if (m) byUri.set(m[1], { file: full, src });
      }
    }
  })(dir);
  return byUri;
}

/* ── Independent derivation of the §7.2 policy ──────────────────────────── */

/**
 * Derive the per-variant policy from a spec's front matter, per SPEC §7.3.
 *
 * * `bearer` — item 12. Absent is false.
 * * `proofRequirement` — item 8. Either a single `requirement` covering both
 *   variants, or a per-variant `{request, response}` pair. Where the per-variant
 *   form omits `response`, the request's value applies: the only reading that
 *   cannot weaken a variant by omission.
 * * `issuedAtRequirement` — item 17. Same two forms as `proofRequirement`,
 *   normalised the same way. Absent leaves the §4.2 SHOULD in place, which is
 *   `false` here: only `REQUIRED` obliges a consumer to reject.
 * * `parties[].requirement` — item 5, including the party swap. A *response*
 *   addresses the original producer, so the requirement governing its
 *   `recipient` member is the one declared for the request's **issuer**.
 */
function expectedPolicy(meta) {
  const partyRequired = (member) =>
    (meta.parties || []).find((p) => p && p.member === member)?.requirement === "REQUIRED";

  const pr = meta.proofRequirement || {};
  const proof =
    typeof pr.requirement === "string"
      ? { request: pr.requirement === "REQUIRED", response: pr.requirement === "REQUIRED" }
      : {
          request: pr.request === "REQUIRED",
          response: (pr.response ?? pr.request) === "REQUIRED",
        };

  const ir = meta.issuedAtRequirement || {};
  const issuedAt =
    typeof ir.requirement === "string"
      ? { request: ir.requirement === "REQUIRED", response: ir.requirement === "REQUIRED" }
      : {
          request: ir.request === "REQUIRED",
          response: (ir.response ?? ir.request) === "REQUIRED",
        };

  const isBearer = meta.bearer === true;
  return {
    request: {
      isBearer,
      isProofRequired: proof.request,
      isRecipientRequired: partyRequired("recipient"),
      isIssuedAtRequired: issuedAt.request,
    },
    response: {
      isBearer,
      isProofRequired: proof.response,
      isRecipientRequired: partyRequired("issuer"),
      isIssuedAtRequired: issuedAt.response,
    },
  };
}

/* ── Extraction from generated output ───────────────────────────────────── */

function tsPolicy(src, constName) {
  const block = new RegExp(`export const ${constName} = \\{([^}]*)\\}`, "m").exec(src);
  if (!block) return null;
  const read = (key) => {
    const m = new RegExp(`${key}:\\s*(true|false)`).exec(block[1]);
    return m ? m[1] === "true" : null;
  };
  const readDefault = (key, dflt) => {
    const v = read(key);
    return v === null ? dflt : v;
  };
  return {
    isBearer: read("isBearer"),
    isProofRequired: read("isProofRequired"),
    isRecipientRequired: read("isRecipientRequired"),
    // Absent means the module predates the field; `SpecPolicy` declares it
    // optional and `enforceSpecPolicy` reads absence as false, so the
    // comparison must too.
    isIssuedAtRequired: readDefault("isIssuedAtRequired", false),
  };
}

/** The consts inside `impl crate::Payload for <Ident> { … }`. */
function rustPolicy(src, ident) {
  const block = new RegExp(`impl crate::Payload for ${ident} \\{([\\s\\S]*?)\\n\\}`, "m").exec(src);
  if (!block) return null;
  const read = (name, dflt) => {
    const m = new RegExp(`const ${name}: bool = (true|false);`).exec(block[1]);
    return m ? m[1] === "true" : dflt;
  };
  // rustfmt wraps a long Type URI onto its own line, so the string is not
  // necessarily on the same line as the `=`.
  const uri = /const TYPE_URI: &'static str =\s*"([^"]+)"/.exec(block[1]);
  return {
    typeUri: uri ? uri[1] : null,
    // Absent means the generator relied on the trait default, which is false.
    isBearer: read("IS_BEARER", false),
    isProofRequired: read("IS_PROOF_REQUIRED", false),
    isRecipientRequired: read("IS_RECIPIENT_REQUIRED", false),
    isIssuedAtRequired: read("IS_ISSUED_AT_REQUIRED", false),
  };
}

/**
 * The declared error codes a generated Rust module ships, in `ERROR_CODES`
 * order, as `{ code, retryable, detailsSchema }` (`detailsSchema` parsed, or
 * `null` for `None`). `null` when the module has no `ERROR_CODES` at all.
 *
 * Read off the slice and resolved through the `error_codes` submodule's
 * constants, so a constant that exists but is left out of the slice — or a
 * slice naming one twice — is a disagreement rather than a pass.
 */
function rustErrorCodes(src) {
  const slice = /pub const ERROR_CODES: &\[crate::DeclaredErrorCode\] =\s*&\[([^\]]*)\];/.exec(src);
  if (!slice) return null;
  const consts = new Map();
  const constRe =
    /pub const ([A-Z][A-Z0-9_]*): crate::DeclaredErrorCode = crate::DeclaredErrorCode \{([\s\S]*?)\n\s*\};/g;
  for (const m of src.matchAll(constRe)) {
    const body = m[2];
    const code = /\bcode:\s*"([^"]+)"/.exec(body);
    const retryable = /\bretryable:\s*(true|false)/.exec(body);
    const details = /\bdetails_schema:\s*::core::option::Option::(?:None|Some\(\s*("(?:[^"\\]|\\.)*")\s*,?\s*\))/.exec(body);
    let detailsSchema;
    try {
      detailsSchema = details && details[1] ? JSON.parse(rustStringLiteral(details[1])) : details ? null : undefined;
    } catch (e) {
      detailsSchema = `<unparseable details_schema: ${e.message}>`;
    }
    consts.set(m[1], {
      code: code ? code[1] : null,
      retryable: retryable ? retryable[1] === "true" : null,
      detailsSchema,
    });
  }
  return [...slice[1].matchAll(/error_codes::([A-Z][A-Z0-9_]*)/g)].map(
    (m) => consts.get(m[1]) ?? { code: `<unresolved error_codes::${m[1]}>`, retryable: null },
  );
}

/** The value of a Rust string literal, `"…"` with its escapes. */
function rustStringLiteral(lit) {
  return lit.slice(1, -1).replace(/\\(u\{([0-9a-fA-F]+)\}|x([0-9a-fA-F]{2})|.)/g, (_, esc, uni, hex) => {
    if (uni) return String.fromCodePoint(parseInt(uni, 16));
    if (hex) return String.fromCharCode(parseInt(hex, 16));
    const simple = { n: "\n", r: "\r", t: "\t", "0": "\0", "\\": "\\", '"': '"', "'": "'" }[esc];
    if (simple === undefined) throw new Error(`unknown escape \\${esc}`);
    return simple;
  });
}

/**
 * A front-matter `detailsSchema` with every `$ref` into a shared schema file
 * replaced by the fragment it names, resolved against the file it appears in —
 * the inlining scripts/build-registry.mjs publishes. Re-derived here rather
 * than imported, for the reason in the header note.
 */
function inlineFileRefs(node, baseDir, depth = 0) {
  if (Array.isArray(node)) return node.map((n) => inlineFileRefs(n, baseDir, depth));
  if (!node || typeof node !== "object") return node;
  if (typeof node.$ref === "string" && !node.$ref.startsWith("#")) {
    if (depth > 8) throw new Error(`$ref nesting too deep at ${node.$ref}`);
    const [file, frag = ""] = node.$ref.split("#");
    const target = path.resolve(baseDir, file);
    const doc = JSON.parse(fs.readFileSync(target, "utf8"));
    const fragment = pointer(doc, frag);
    if (fragment === undefined) throw new Error(`${node.$ref} names no fragment`);
    const { $ref, ...siblings } = node;
    return { ...inlineFileRefs(fragment, path.dirname(target), depth + 1), ...siblings };
  }
  return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, inlineFileRefs(v, baseDir, depth)]));
}

/**
 * A self-contained schema with its local `#/$defs/<name>` refs replaced by the
 * definitions they name and the root `$defs` dropped — the shape the generator
 * splices into, flattened back so it compares with `inlineFileRefs`'s output.
 */
function inlineLocalDefs(schema) {
  const defs = schema?.$defs ?? {};
  const walk = (node, depth) => {
    if (Array.isArray(node)) return node.map((n) => walk(n, depth));
    if (!node || typeof node !== "object") return node;
    const local = typeof node.$ref === "string" && /^#\/\$defs\/([^/]+)$/.exec(node.$ref);
    if (local && local[1] in defs && depth <= 8) {
      const { $ref, ...siblings } = node;
      return { ...walk(defs[local[1]], depth + 1), ...walk(siblings, depth) };
    }
    return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, walk(v, depth)]));
  };
  const { $defs, ...rest } = schema;
  return walk(rest, 0);
}

function pointer(doc, frag) {
  if (!frag) return doc;
  let cur = doc;
  for (const raw of frag.replace(/^\//, "").split("/")) {
    const key = decodeURIComponent(raw).replace(/~1/g, "/").replace(/~0/g, "~");
    if (cur == null || !(key in cur)) return undefined;
    cur = cur[key];
  }
  return cur;
}

// Formats are not checked: this compiles each schema, it validates no instance.
const detailsAjv = new Ajv({ strict: false, allErrors: true, validateFormats: false });

/**
 * The `MAX_DOCUMENT_BYTES` a generated Rust `impl crate::Payload for <ident>`
 * declares: a number, `null` when the impl relies on the trait default `None`,
 * or `undefined` when there is no such impl.
 */
function rustMaxDocumentBytes(src, ident) {
  const block = new RegExp(`impl crate::Payload for ${ident} \\{([\\s\\S]*?)\\n\\}`, "m").exec(src);
  if (!block) return undefined;
  const m = /const MAX_DOCUMENT_BYTES: Option<usize> = Some\(\s*([0-9_]+)usize\s*\);/.exec(block[1]);
  return m ? Number(m[1].replace(/_/g, "")) : null;
}

/**
 * The `maxDocumentBytes` argument of a generated Dart
 * `const SpecPolicy <name> = SpecPolicy( … );`: a number, `null` when the
 * policy omits it (the constructor's default), or `undefined` when there is
 * no such policy.
 */
function dartMaxDocumentBytes(src, name) {
  const block = new RegExp(`const SpecPolicy ${name} = SpecPolicy\\(([\\s\\S]*?)\\n\\);`, "m").exec(src);
  if (!block) return undefined;
  const m = /maxDocumentBytes:\s*([0-9_]+),/.exec(block[1]);
  return m ? Number(m[1].replace(/_/g, "")) : null;
}

/**
 * The `maxDocumentBytes` member of a generated TypeScript
 * `export const <name> = { … } as const;`: a number, `null` when the policy
 * omits it, or `undefined` when there is no such policy.
 */
function tsMaxDocumentBytes(src, name) {
  const block = new RegExp(`export const ${name} = \\{([\\s\\S]*?)\\n\\} as const;`, "m").exec(src);
  if (!block) return undefined;
  const m = /^\s*maxDocumentBytes:\s*([0-9_]+),/m.exec(block[1]);
  return m ? Number(m[1].replace(/_/g, "")) : null;
}

/**
 * The `MaxDocumentBytes` field of a generated Go
 * `var <name> = trusttasks.SpecPolicy{ … }`: a number, `null` when the policy
 * omits it (the zero value, no bound), or `undefined` when there is no such
 * policy.
 */
function goMaxDocumentBytes(src, name) {
  const block = new RegExp(`var ${name} = trusttasks\\.SpecPolicy\\{([\\s\\S]*?)\\n\\}`, "m").exec(src);
  if (!block) return undefined;
  const m = /MaxDocumentBytes:\s*([0-9_]+),/.exec(block[1]);
  return m ? Number(m[1].replace(/_/g, "")) : null;
}

/**
 * Compare one library's generated per-variant `maxDocumentBytes` with the front
 * matter, re-derived here: an absent `response` bound is absent, never the
 * request's. Returns how many declared bounds matched.
 */
function compareSizeBounds(where, meta, hasResponse, lang, read, [reqName, respName]) {
  const declared = meta.maxDocumentBytes || {};
  let matched = 0;
  for (const [variant, name, want] of [
    ["request", reqName, declared.request ?? null],
    ["response", respName, declared.response ?? null],
  ]) {
    if (variant === "response" && !hasResponse) continue;
    const got = read(name);
    if (got === undefined) continue; // a missing policy is reported elsewhere
    if (got !== want) {
      fail(
        where,
        `${lang} ${name}.maxDocumentBytes is ${got === null ? "absent" : got}, but the front matter ` +
          `declares ${want === null ? "no bound" : want} for the ${variant} (maxDocumentBytes). ` +
          `A consumer enforcing the bound per type would enforce the wrong one.`,
      );
    } else if (want !== null) {
      matched += 1;
    }
  }
  return matched;
}

/** The fields inside `var <name> = trusttasks.SpecPolicy{ … }`. */
function goPolicy(src, name) {
  const block = new RegExp(`var ${name} = trusttasks\\.SpecPolicy\\{([\\s\\S]*?)\\n\\}`, "m").exec(src);
  if (!block) return null;
  const read = (field, dflt) => {
    const m = new RegExp(`${field}:\\s*(true|false),`).exec(block[1]);
    return m ? m[1] === "true" : dflt;
  };
  const uri = /TypeURI:\s*(\w+),/.exec(block[1]);
  // The policy references the package's own TypeURI / ResponseTypeURI const
  // rather than repeating the literal, so resolve one level to compare it.
  let typeUri = null;
  if (uri) {
    const decl = new RegExp(`const ${uri[1]} = "([^"]+)"`).exec(src);
    typeUri = decl ? decl[1] : null;
  }
  return {
    typeUri,
    // Go's zero value for a bool is false and the generator emits every field
    // explicitly, so an absent one would be a generator bug, not a default.
    isBearer: read("IsBearer", false),
    isProofRequired: read("IsProofRequired", false),
    isRecipientRequired: read("IsRecipientRequired", false),
    isIssuedAtRequired: read("IsIssuedAtRequired", false),
  };
}

/** Parse `const <name> = "…"` — a Go interpreted string literal — out of a module. */
function goSchemaConst(src, name) {
  const m = new RegExp(`const ${name} = ("(?:[^"\\\\]|\\\\.)*")`).exec(src);
  if (!m) return null;
  try {
    // Go and JSON agree on every escape this generator emits (it escapes only
    // \", \\, \n, \r, \t and \xNN, and writes everything else as raw UTF-8),
    // except \xNN, which JSON spells \u00NN.
    const goLiteral = m[1].replace(/\\x([0-9a-fA-F]{2})/g, (_, hex) => `\\u00${hex}`);
    return JSON.parse(JSON.parse(goLiteral));
  } catch {
    return null;
  }
}

/** The named arguments inside `const SpecPolicy <name> = SpecPolicy( … );`. */
function dartPolicy(src, name) {
  const block = new RegExp(
    `const SpecPolicy ${name} = SpecPolicy\\(([\\s\\S]*?)\\n\\);`,
    "m",
  ).exec(src);
  if (!block) return null;
  const read = (field, dflt) => {
    const m = new RegExp(`${field}:\\s*(true|false),`).exec(block[1]);
    return m ? m[1] === "true" : dflt;
  };
  // The policy references the library's own `typeUri` / `responseTypeUri`
  // constant rather than repeating the literal, so resolve one level.
  const ref = /typeUri:\s*(\w+),/.exec(block[1]);
  let typeUri = null;
  if (ref) {
    // `dart format` wraps a long Type URI onto its own line, so the literal is
    // not necessarily on the same line as the `=` — the same allowance
    // rustPolicy makes for rustfmt.
    const decl = new RegExp(
      // `\\s` not `\s`: inside a template literal an unrecognised escape
      // collapses to the bare character before the RegExp sees it.
      `const String ${ref[1]}\\s*=\\s*\x27([^\x27]+)\x27;`,
    ).exec(src);
    typeUri = decl ? decl[1] : null;
  }
  return {
    typeUri,
    // The generator emits every field explicitly, so an absent one would be a
    // generator bug rather than a default.
    isBearer: read("isBearer", false),
    isProofRequired: read("isProofRequired", false),
    isRecipientRequired: read("isRecipientRequired", false),
    isIssuedAtRequired: read("isIssuedAtRequired", false),
  };
}

/**
 * Parse `const String <name> = '…';` — a Dart single-quoted literal, possibly
 * several adjacent ones after `dart format` wraps a long line.
 */
function dartSchemaConst(src, name) {
  const m = new RegExp(`const String ${name} =([\\s\\S]*?);\\n`).exec(src);
  if (!m) return null;
  const parts = m[1].match(/\x27(?:[^\x27\\]|\\.)*\x27/g);
  if (!parts || parts.length === 0) return null;
  let text = "";
  for (const part of parts) {
    const body = part.slice(1, -1);
    for (let i = 0; i < body.length; i++) {
      if (body[i] !== "\\") {
        text += body[i];
        continue;
      }
      const next = body[++i];
      if (next === "n") text += "\n";
      else if (next === "r") text += "\r";
      else if (next === "t") text += "\t";
      else if (next === "x") {
        text += String.fromCharCode(parseInt(body.slice(i + 1, i + 3), 16));
        i += 2;
      } else text += next; // \\ , \x27 and \$ all stand for themselves
    }
  }
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function comparePolicy(where, variant, expected, actual, lang) {
  if (!actual) {
    fail(where, `${lang} declares no ${variant} policy block`);
    return;
  }
  for (const key of [
    "isBearer",
    "isProofRequired",
    "isRecipientRequired",
    "isIssuedAtRequired",
  ]) {
    if (actual[key] !== expected[key]) {
      fail(
        where,
        `${lang} ${variant} ${key} is ${actual[key]}, but spec.md front matter says ${expected[key]} ` +
          `(SPEC §7.3 items 5, 8, 12, 17). Either the front matter changed without regenerating, or the generator is wrong.`,
      );
    }
  }
}

/* ── Main ───────────────────────────────────────────────────────────────── */

/** Key-sorted JSON, so two documents compare on content rather than key order. */
function stableJson(value) {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${stableJson(value[k])}`)
      .join(",")}}`;
  }
  return JSON.stringify(value);
}

/** Every `$ref` in `node` that points outside the document. */
function collectExternalRefs(node, out = []) {
  if (Array.isArray(node)) {
    node.forEach((v) => collectExternalRefs(v, out));
  } else if (node && typeof node === "object") {
    if (typeof node.$ref === "string" && !node.$ref.startsWith("#")) out.push(node.$ref);
    for (const v of Object.values(node)) collectExternalRefs(v, out);
  }
  return out;
}

/**
 * Every local `#/$defs/<name>` `$ref` in `doc` whose definition `doc.$defs`
 * does not hold. The generators prune each shipped schema to the `$defs` its
 * root reaches (#1098); a pruning that dropped one it needed leaves a dangling
 * reference, and since all four prune alike, comparing them with each other
 * cannot see it.
 */
function danglingLocalRefs(doc) {
  const defs = doc?.$defs ?? {};
  const out = [];
  const visit = (node) => {
    if (Array.isArray(node)) return node.forEach(visit);
    if (!node || typeof node !== "object") return;
    const m = typeof node.$ref === "string" ? /^#\/\$defs\/([^/]*)/.exec(node.$ref) : null;
    if (m && !Object.hasOwn(defs, m[1].split("~1").join("/").split("~0").join("~"))) out.push(node.$ref);
    Object.values(node).forEach(visit);
  };
  visit(doc);
  return out;
}

/**
 * Parse `export const <name>: <type> = { … };` (or the older
 * `export const <name> = { … } as const;`) out of a generated TS module.
 *
 * Brace-counting rather than a regex: the schema is a large nested literal and
 * a lazy match stops at the first `}`. String literals are skipped so a brace
 * inside a `pattern` or a description does not throw the count off.
 */
function tsSchemaConst(src, name) {
  const m = new RegExp(`^export const ${name}(?::[^=\\n]+)? = \\{`, "m").exec(src);
  const start = m ? m.index : -1;
  if (start < 0) return null;
  const open = start + m[0].length - 1;
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = open; i < src.length; i++) {
    const ch = src[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === "{") depth++;
    else if (ch === "}" && --depth === 0) {
      try {
        return JSON.parse(src.slice(open, i + 1));
      } catch {
        return null;
      }
    }
  }
  return null;
}

/** Undo a Rust string literal's escapes, and rustfmt's `\` line continuations. */
function rustUnescape(body) {
  const simple = { n: "\n", r: "\r", t: "\t", 0: "\0", "\\": "\\", '"': '"', "'": "'" };
  return body.replace(
    /\\(?:\r?\n\s*|u\{([0-9a-fA-F]+)\}|x([0-9a-fA-F]{2})|(.))/g,
    (_, u, x, c) =>
      u ? String.fromCodePoint(parseInt(u, 16))
      : x ? String.fromCharCode(parseInt(x, 16))
      : c === undefined ? ""
      : simple[c] ?? c,
  );
}

const RUST_STR = String.raw`"((?:[^"\\]|\\[\s\S])*)"`;

/**
 * The `$defs` entries the prebuilt tree spells once, in
 * `src/specs/shared_defs.rs` (trust-tasks-codegen/src/shared_defs.rs): macro
 * name → the string literal it expands to. Empty when the file is absent.
 */
const rustSharedDefs = (() => {
  const file = path.join(RS_DIR, "shared_defs.rs");
  const out = new Map();
  if (!fs.existsSync(file)) return out;
  const src = fs.readFileSync(file, "utf8");
  const re = new RegExp(String.raw`macro_rules!\s+(\w+)\s*\{\s*\(\)\s*=>\s*\{\s*${RUST_STR}\s*\};?\s*\}`, "g");
  for (const m of src.matchAll(re)) out.set(m[1], rustUnescape(m[2]));
  return out;
})();

/**
 * Parse `const PAYLOAD_SCHEMA: Option<&'static str> = Some(…)` out of the
 * `impl crate::Payload for <ident>` block of a generated Rust module.
 *
 * The value is a string literal, or a `concat!` of string literals and
 * `crate::specs::shared_defs::NAME!()` calls — a `$defs` entry several modules
 * carry, spelled once — which is resolved here as rustc expands it.
 */
function rustSchemaConst(src, ident) {
  const implStart = src.indexOf(`impl crate::Payload for ${ident} {`);
  if (implStart < 0) return null;
  const implEnd = src.indexOf("\n}", implStart);
  const block = src.slice(implStart, implEnd < 0 ? undefined : implEnd);
  const head = /const PAYLOAD_SCHEMA: Option<&'static str> = Some\(\s*/.exec(block);
  if (!head) return null;
  let rest = block.slice(head.index + head[0].length);
  let text;
  const lit = new RegExp(String.raw`^${RUST_STR}`).exec(rest);
  if (lit) {
    text = rustUnescape(lit[1]);
  } else if (rest.startsWith("concat!(")) {
    rest = rest.slice("concat!(".length);
    const arg = new RegExp(String.raw`^\s*(?:${RUST_STR}|crate::specs::shared_defs::(\w+)!\(\))\s*,?`);
    text = "";
    for (let m; (m = arg.exec(rest)); rest = rest.slice(m[0].length)) {
      if (m[2] === undefined) text += rustUnescape(m[1]);
      else if (rustSharedDefs.has(m[2])) text += rustSharedDefs.get(m[2]);
      else return null;
    }
    if (!/^\s*\)/.test(rest)) return null;
  } else {
    return null;
  }
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

const specs = discoverSpecs();
const tsByUri = indexGenerated(TS_DIR, /^payload\.ts$/, /export const TYPE_URI = "([^"]+)"/);
const rsByUri = indexGenerated(RS_DIR, /^v\d+_\d+\.rs$/, /const TYPE_URI: &'static str =\s*"([^"]+)"/);
const goByUri = indexGenerated(GO_DIR, /^payload\.go$/, /const TypeURI = "([^"]+)"/);
// `\s*` around the `=`: `dart format` wraps a long Type URI onto its own line,
// so the literal is not necessarily on the same line as the constant's name.
const dartByUri = indexGenerated(
  DART_DIR,
  /^payload\.dart$/,
  /const String typeUri\s*=\s*'([^']+)';/,
);

const seenTs = new Set();
const seenRs = new Set();
const seenGo = new Set();
const seenDart = new Set();
let rustErrorCodesChecked = 0;
let rustDetailsSchemasChecked = 0;
let rustSizeBoundsChecked = 0;
let dartSizeBoundsChecked = 0;
let tsSizeBoundsChecked = 0;
let goSizeBoundsChecked = 0;

/** Every hand-written Rust source, concatenated, for the RUST_HAND_WRITTEN check. */
const rustHandWrittenSrc = (function read(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) read(full, acc);
    else if (entry.name.endsWith(".rs")) acc.push(fs.readFileSync(full, "utf8"));
  }
  return acc;
})(path.join(ROOT, "trust-tasks-rs", "src")).join("\n");

for (const spec of specs) {
  const where = `${spec.slug}/${spec.version}`;
  const typeUri = `https://trusttasks.org/spec/${spec.slug}/${spec.version}`;

  const raw = fs.readFileSync(path.join(spec.dir, "spec.md"), "utf8");
  const end = raw.indexOf("\n---", 3);
  const meta = raw.startsWith("---") && end > 0 ? YAML.parse(raw.slice(3, end)) : null;
  if (!meta) {
    fail(where, "spec.md has no parseable front matter");
    continue;
  }
  // A withdrawn version is generated nowhere; the lifecycle pass below checks that.
  if (meta.status === "withdrawn") continue;
  const schema = JSON.parse(fs.readFileSync(path.join(spec.dir, "payload.schema.json"), "utf8"));
  const hasResponse = Boolean(schema?.$defs?.Response);
  const expected = expectedPolicy(meta);

  /* — TypeScript — */
  const ts = tsByUri.get(typeUri);
  if (!ts) {
    fail(where, `no generated TypeScript module declares TYPE_URI ${typeUri}`);
  } else {
    seenTs.add(typeUri);

    // SPEC §4.4.1: a specification with no success response MUST NOT emit a
    // #response document, so a RESPONSE_TYPE_URI constant for one is an
    // invitation to violate it. Checked in both directions.
    const hasResponseUri = ts.src.includes("export const RESPONSE_TYPE_URI");
    const hasResponseType = /export type Response = /.test(ts.src);
    if (hasResponse && !(hasResponseUri && hasResponseType)) {
      fail(
        where,
        `payload.schema.json declares $defs.Response, but the TypeScript module exports ` +
          `${hasResponseUri ? "" : "no RESPONSE_TYPE_URI"}${!hasResponseUri && !hasResponseType ? " and " : ""}` +
          `${hasResponseType ? "" : "no Response type"} — the response half of the specification is unreachable.`,
      );
    }
    if (!hasResponse && (hasResponseUri || hasResponseType)) {
      fail(
        where,
        `this specification declares no success response, but the TypeScript module exports a response ` +
          `constant or type. SPEC §4.4.1 says its consumers MUST NOT emit a #response document.`,
      );
    }

    // #215: an object-rooted schema whose `Payload` alias resolves to a hoisted
    // shared definition rather than the root type.
    //
    // The test is what the alias *resolves to*, not what it is called. A name
    // heuristic would be wrong in both directions: the root type is named from
    // the schema's title, so plenty of correct roots do not end in "Payload"
    // (`AuthPasskeyLoginStart`), and a hoisted definition could be named
    // anything. So resolve one level and look at the declaration: an interface
    // or an object type literal is a root, a bare scalar alias is a hoisted
    // `$ref` that displaced it.
    const alias = /^export type Payload = ([A-Za-z0-9_$]+);\s*$/m.exec(ts.src);
    if (schema?.type === "object" && alias) {
      const target = alias[1];
      const decl = new RegExp(`^export (interface|type) ${target}\\b\\s*(=\\s*)?(.)`, "m").exec(ts.src);
      const resolvesToObject = decl && (decl[1] === "interface" || decl[3] === "{");
      if (!resolvesToObject) {
        fail(
          where,
          `TypeScript exports \`Payload = ${target}\`, but this schema's root is an object and ` +
            `${target} is ${decl ? "a bare alias" : "not declared in the module"} — the alias resolves to a ` +
            `hoisted definition rather than the request payload interface.`,
        );
      }
    }

    comparePolicy(where, "request", expected.request, tsPolicy(ts.src, "SPEC"), "TypeScript");
    if (hasResponse) {
      comparePolicy(where, "response", expected.response, tsPolicy(ts.src, "RESPONSE_SPEC"), "TypeScript");
    }
    tsSizeBoundsChecked += compareSizeBounds(where, meta, hasResponse, "TypeScript", (n) => tsMaxDocumentBytes(ts.src, n), [
      "SPEC",
      "RESPONSE_SPEC",
    ]);
  }

  /* — Go — */
  const go = goByUri.get(typeUri);
  if (!go) {
    fail(where, `no generated Go package declares TypeURI ${typeUri}`);
  } else {
    seenGo.add(typeUri);

    // SPEC §4.4.1, as for the other two: a specification with no success
    // response MUST NOT emit a #response document, so a ResponseTypeURI for one
    // is an invitation to violate it. Checked in both directions.
    const hasResponseUri = /^const ResponseTypeURI = /m.test(go.src);
    const hasResponseType = /^type Response\b/m.test(go.src);
    if (hasResponse && !(hasResponseUri && hasResponseType)) {
      fail(
        where,
        `payload.schema.json declares $defs.Response, but the Go package exports ` +
          `${hasResponseUri ? "" : "no ResponseTypeURI"}${!hasResponseUri && !hasResponseType ? " and " : ""}` +
          `${hasResponseType ? "" : "no Response type"} — the response half of the specification is unreachable.`,
      );
    }
    if (!hasResponse && (hasResponseUri || hasResponseType)) {
      fail(
        where,
        `this specification declares no success response, but the Go package exports a response ` +
          `constant or type. SPEC §4.4.1 says its consumers MUST NOT emit a #response document.`,
      );
    }

    // Every payload root in the registry is `type: object`, so `Payload` must be
    // a struct. A scalar alias there would mean the emitter fell through to its
    // json.RawMessage fallback and the specification's members are unreachable.
    if (schema?.type === "object" && !/^type Payload struct \{/m.test(go.src)) {
      fail(
        where,
        `this schema's root is an object, but the Go package does not declare \`type Payload struct\` — ` +
          `the emitter fell back to an untyped representation and the payload's members are unreachable.`,
      );
    }

    const goReq = goPolicy(go.src, "Spec");
    if (goReq && goReq.typeUri !== typeUri) {
      fail(where, `Go Spec.TypeURI is ${goReq.typeUri}, expected ${typeUri}.`);
    }
    comparePolicy(where, "request", expected.request, goReq, "Go");
    if (hasResponse) {
      const goResp = goPolicy(go.src, "ResponseSpec");
      if (goResp && goResp.typeUri !== `${typeUri}#response`) {
        fail(where, `Go ResponseSpec.TypeURI is ${goResp.typeUri}, expected ${typeUri}#response.`);
      }
      comparePolicy(where, "response", expected.response, goResp, "Go");
    }
    goSizeBoundsChecked += compareSizeBounds(where, meta, hasResponse, "Go", (n) => goMaxDocumentBytes(go.src, n), [
      "Spec",
      "ResponseSpec",
    ]);
  }

  /* — Dart — */
  const dart = dartByUri.get(typeUri);
  if (!dart) {
    fail(where, `no generated Dart library declares typeUri ${typeUri}`);
  } else {
    seenDart.add(typeUri);

    // SPEC §4.4.1, as for the other three.
    const hasResponseUri = /^const String responseTypeUri\s*=/m.test(dart.src);
    const hasResponseType = /^(class Response\b|typedef Response =|extension type const Response\()/m.test(dart.src);
    if (hasResponse && !(hasResponseUri && hasResponseType)) {
      fail(
        where,
        `payload.schema.json declares $defs.Response, but the Dart library exports ` +
          `${hasResponseUri ? "" : "no responseTypeUri"}${!hasResponseUri && !hasResponseType ? " and " : ""}` +
          `${hasResponseType ? "" : "no Response type"} — the response half of the specification is unreachable.`,
      );
    }
    if (!hasResponse && (hasResponseUri || hasResponseType)) {
      fail(
        where,
        `this specification declares no success response, but the Dart library exports a response ` +
          `constant or type. SPEC §4.4.1 says its consumers MUST NOT emit a #response document.`,
      );
    }

    // Every payload root in the registry is `type: object`, so `Payload` must be
    // a class. A typedef to a scalar there would mean the emitter fell through
    // to its `Object?` fallback and the specification's members are unreachable.
    if (schema?.type === "object" && !/^class Payload \{/m.test(dart.src)) {
      fail(
        where,
        `this schema's root is an object, but the Dart library does not declare \`class Payload\` — ` +
          `the emitter fell back to an untyped representation and the payload's members are unreachable.`,
      );
    }

    const dartReq = dartPolicy(dart.src, "spec");
    if (dartReq && dartReq.typeUri !== typeUri) {
      fail(where, `Dart spec.typeUri is ${dartReq.typeUri}, expected ${typeUri}.`);
    }
    comparePolicy(where, "request", expected.request, dartReq, "Dart");
    if (hasResponse) {
      const dartResp = dartPolicy(dart.src, "responseSpec");
      if (dartResp && dartResp.typeUri !== `${typeUri}#response`) {
        fail(where, `Dart responseSpec.typeUri is ${dartResp.typeUri}, expected ${typeUri}#response.`);
      }
      comparePolicy(where, "response", expected.response, dartResp, "Dart");
    }

    // Front matter `maxDocumentBytes`, as for Rust below and re-derived the
    // same way: an absent `response` bound is absent, never the request's.
    // The Dart HTTPS server enforces this per type, so a wrong value is a
    // document wrongly refused (or wrongly admitted) for its size.
    const declaredDartSize = meta.maxDocumentBytes || {};
    for (const [variant, name, want] of [
      ["request", "spec", declaredDartSize.request ?? null],
      ["response", "responseSpec", declaredDartSize.response ?? null],
    ]) {
      if (variant === "response" && !hasResponse) continue;
      const got = dartMaxDocumentBytes(dart.src, name);
      if (got === undefined) continue; // a missing policy is reported above
      if (got !== want) {
        fail(
          where,
          `Dart ${name}.maxDocumentBytes is ${got === null ? "absent" : got}, but the front matter ` +
            `declares ${want === null ? "no bound" : want} for the ${variant} (maxDocumentBytes). ` +
            `The Dart HTTPS server enforcing the bound per type would enforce the wrong one.`,
        );
      } else if (want !== null) {
        dartSizeBoundsChecked += 1;
      }
    }
  }

  /* — Rust — */
  const rs = rsByUri.get(typeUri);
  if (!rs && RUST_HAND_WRITTEN.has(spec.slug)) {
    // Not an exemption from being implemented — an exemption from being
    // *generated*. Assert the hand-written implementation still exists, so
    // deleting it fails rather than silently passing.
    //
    // The test is for the slug, not the versioned Type URI: the crate recognises
    // this slug in `type_uri.rs` and parses whatever version follows, so there is
    // no per-version literal to match and asserting one would be theatre.
    if (!rustHandWrittenSrc.includes(spec.slug)) {
      fail(
        where,
        `${spec.slug} is implemented by hand in trust-tasks-rs rather than generated, but no source ` +
          `file under trust-tasks-rs/src/ mentions the slug. Either the hand-written implementation ` +
          `was removed, or this slug should no longer be listed in RUST_HAND_WRITTEN.`,
      );
    }
  } else if (!rs && !rustIsPrebuilt(spec.slug, spec.version)) {
    rustConsumerSideOnly += 1;
  } else if (!rs) {
    fail(where, `no generated Rust module declares TYPE_URI ${typeUri}`);
  } else if (!rustIsPrebuilt(spec.slug, spec.version)) {
    seenRs.add(typeUri);
    fail(
      where,
      `trust-tasks-rs prebuilds a module for this version, but trust-tasks-rs/prebuilt-modules.txt ` +
        `does not list it. New versions are consumer-side only in Rust (milestone 5): regenerate ` +
        `with trust-tasks-codegen rather than adding the line, which only shrinks.`,
    );
  }
  if (rs && rustIsPrebuilt(spec.slug, spec.version)) {
    seenRs.add(typeUri);
    const reqPolicy = rustPolicy(rs.src, "Payload");
    const respPolicy = rustPolicy(rs.src, "Response");

    if (hasResponse && !respPolicy) {
      fail(where, `payload.schema.json declares $defs.Response, but the Rust module has no \`impl crate::Payload for Response\`.`);
    }
    if (!hasResponse && respPolicy) {
      fail(where, `this specification declares no success response, but the Rust module implements one (SPEC §4.4.1).`);
    }
    if (respPolicy && respPolicy.typeUri !== `${typeUri}#response`) {
      fail(where, `Rust Response TYPE_URI is ${respPolicy.typeUri}, expected ${typeUri}#response.`);
    }

    comparePolicy(where, "request", expected.request, reqPolicy, "Rust");
    if (hasResponse && respPolicy) {
      comparePolicy(where, "response", expected.response, respPolicy, "Rust");
    }

    // SPEC §7.3 item 9: the extended error codes the specification declares.
    // Only the Rust generator emits them so far, so this compares Rust against
    // the front matter directly — re-derived here, not imported from the
    // generator, for the reason in the header note.
    const expectedCodes = (meta.errorCodes || []).map((c) => ({ code: c.code, retryable: c.retryable }));
    const rustCodes = rustErrorCodes(rs.src);
    const rustCodesOnly = rustCodes && rustCodes.map(({ code, retryable }) => ({ code, retryable }));
    if (!rustCodes) {
      fail(where, `the Rust module exports no ERROR_CODES — the specification's declared error codes are unreachable.`);
    } else if (stableJson(rustCodesOnly) !== stableJson(expectedCodes)) {
      fail(
        where,
        `Rust ERROR_CODES is ${JSON.stringify(rustCodes)}, but the front matter declares ` +
          `${JSON.stringify(expectedCodes)} (SPEC §7.3 item 9). A consumer checking the codes it emits ` +
          `against ERROR_CODES would be checking them against the wrong list.`,
      );
    } else {
      rustErrorCodesChecked += rustCodes.length;

      // Each code's `detailsSchema`: the Rust constant must carry the schema
      // the front matter declares — its shared-file refs inlined — and none
      // where it declares none, and what it carries must compile with no base
      // URI, which is the property a consumer validating `details` relies on.
      for (const [i, declared] of (meta.errorCodes || []).entries()) {
        const got = rustCodes[i].detailsSchema;
        const label = `${declared.code} details_schema`;
        if (got === undefined) {
          fail(where, `${label}: the Rust constant has no details_schema member the check can read.`);
          continue;
        }
        if (!declared.detailsSchema) {
          if (got !== null) fail(where, `${label} is Some, but the front matter declares no detailsSchema.`);
          continue;
        }
        if (got === null) {
          fail(where, `${label} is None, but the front matter declares a detailsSchema (SPEC §7.3 item 9).`);
          continue;
        }
        if (typeof got === "string") {
          fail(where, `${label}: ${got}`);
          continue;
        }
        let want;
        try {
          want = inlineFileRefs(declared.detailsSchema, spec.dir);
        } catch (e) {
          fail(where, `${label}: the front matter's detailsSchema does not resolve: ${e.message}`);
          continue;
        }
        if (stableJson(inlineLocalDefs(got)) !== stableJson(want)) {
          fail(where, `${label} differs from the detailsSchema the front matter declares.`);
          continue;
        }
        try {
          detailsAjv.compile(got);
        } catch (e) {
          fail(where, `${label} does not compile on its own: ${e.message}`);
          continue;
        }
        rustDetailsSchemasChecked += 1;
      }
    }

    // Front matter `maxDocumentBytes`: the per-type document size bound a
    // dispatcher enforces. Rust and Dart (checked above) so far, and
    // re-derived here rather than imported from the generator. An absent
    // `response` bound is absent — it does not inherit the request's.
    const declaredSize = meta.maxDocumentBytes || {};
    for (const [variant, ident, want] of [
      ["request", "Payload", declaredSize.request ?? null],
      ["response", "Response", declaredSize.response ?? null],
    ]) {
      if (variant === "response" && !hasResponse) continue;
      const got = rustMaxDocumentBytes(rs.src, ident);
      if (got === undefined) continue; // missing impl is reported above
      if (got !== want) {
        fail(
          where,
          `Rust ${ident}::MAX_DOCUMENT_BYTES is ${got === null ? "None" : `Some(${got})`}, but the ` +
            `front matter declares ${want === null ? "no bound" : want} for the ${variant} ` +
            `(maxDocumentBytes). A dispatcher enforcing the bound per type would enforce the wrong one.`,
        );
      } else if (want !== null) {
        rustSizeBoundsChecked += 1;
      }
    }

  }

  {
    /* — The four shipped schemas must be the same document — */
    //
    // Each generator inlines cross-file `$ref`s itself: `resolve_cross_file_refs`
    // in Rust, `inlineCrossFileRefs` in the TS script, and a third copy of the
    // same walk in the Go script. Three independent implementations of the same
    // splice, and SPEC §7.2 item 2 is only well-defined if they agree — a
    // consumer validating in Rust, one in TypeScript and one in Go must accept
    // and reject the same payloads.
    //
    // Compared as parsed JSON, so formatting differences between
    // `serde_json::to_string_pretty`, `JSON.stringify` and the Go string literal
    // are not failures. Nothing here re-derives the expected schema: this asserts
    // the generators agree with *each other*, which is the property none can
    // establish alone. That is also why the Go generator was written with its own
    // resolver rather than importing the TypeScript one — see its file header.
    if (ts) {
      for (const [variant, tsConst, rsConst, goConst, dartConst] of [
        ["request", "PAYLOAD_SCHEMA", "Payload", "PayloadSchemaJSON", "payloadSchemaJson"],
        [
          "response",
          "RESPONSE_PAYLOAD_SCHEMA",
          "Response",
          "ResponsePayloadSchemaJSON",
          "responsePayloadSchemaJson",
        ],
      ]) {
        if (variant === "response" && !hasResponse) continue;

        const shipped = [
          ["TypeScript", tsConst, tsSchemaConst(ts.src, tsConst)],
        ];
        if (rs) shipped.push(["Rust", rsConst, rustSchemaConst(rs.src, rsConst)]);
        if (go) shipped.push(["Go", goConst, goSchemaConst(go.src, goConst)]);
        if (dart) shipped.push(["Dart", dartConst, dartSchemaConst(dart.src, dartConst)]);

        const missing = shipped.filter(([, , doc]) => !doc);
        for (const [lang, constName] of missing) {
          fail(
            where,
            `the ${lang} binding exports no ${constName} — §7.2 item 2 has no artifact to run against.`,
          );
        }
        if (missing.length > 0) continue;

        // Compare every binding against the first, so a disagreement names both
        // sides rather than only reporting that "something" differs.
        const [refLang, , refSchema] = shipped[0];
        const refJson = stableJson(refSchema);
        for (const [lang, , doc] of shipped.slice(1)) {
          if (stableJson(doc) !== refJson) {
            fail(
              where,
              `the ${variant} schema shipped by the ${lang} binding and the one shipped by the ${refLang} ` +
                `binding are not the same document. The $ref inliners have diverged, so the two libraries ` +
                `would disagree about which payloads conform.`,
            );
          }
        }

        // An un-inlined cross-file $ref is unresolvable at runtime: the
        // consumer has no filesystem to walk and no base URI to resolve against.
        for (const [lang, , doc] of shipped) {
          const dangling = danglingLocalRefs(doc);
          if (dangling.length > 0) {
            fail(
              where,
              `the ${variant} schema shipped by ${lang} references $defs it does not carry ` +
                `(${dangling.slice(0, 3).join(", ")}) — pruning dropped a definition its root reaches.`,
            );
          }
          const external = collectExternalRefs(doc);
          if (external.length > 0) {
            fail(
              where,
              `the ${variant} schema shipped by ${lang} still carries unresolved cross-file $ref(s) ` +
                `(${external.slice(0, 3).join(", ")}) — a runtime validator cannot follow them.`,
            );
          }
        }
      }
    }
  }
}

/* ── Lifecycle: withdrawn versions are gone, deprecated ones say so ───────── */

// SPEC "Superseded and Withdrawn Versions". Derived here independently of the
// four generators, from the front matter, and compared with what each emitted:
//
// * WITHDRAWN (`status: withdrawn`) — no module in any language.
// * DEPRECATED — `status: retired`, or SUPERSEDED: a later version of the slug
//   is live (neither retired nor withdrawn) at an equal or higher maturity.
// * Every other generated module carries its deprecation constant set to "none".
//
// The note is byte-exact across the four languages: `superseded by <succ>`,
// `retired; use <succ>`, or `retired`, where <succ> is the retired version's
// `supersededBy` (a bare slug meaning that slug's latest live version), else
// the latest live version of its own slug.
{
  const RANK = { draft: 0, candidate: 1, standard: 2 };
  const cmpVersion = (a, b) => {
    const [x, y] = a.split(".").map(Number);
    const [u, v] = b.split(".").map(Number);
    return x - u || y - v;
  };
  const lifecycle = new Map(); // slug → [{ version, status, supersededBy }]
  for (const spec of specs) {
    const raw = fs.readFileSync(path.join(spec.dir, "spec.md"), "utf8");
    const end = raw.indexOf("\n---", 3);
    const meta = raw.startsWith("---") && end > 0 ? YAML.parse(raw.slice(3, end)) : {};
    if (!lifecycle.has(spec.slug)) lifecycle.set(spec.slug, []);
    lifecycle.get(spec.slug).push({ version: spec.version, status: meta.status, supersededBy: meta.supersededBy });
  }
  for (const list of lifecycle.values()) list.sort((a, b) => cmpVersion(a.version, b.version));
  const isLive = (v) => v.status !== "retired" && v.status !== "withdrawn";
  const latestLive = (slug) => (lifecycle.get(slug) || []).filter(isLive).at(-1);
  const noteFor = (slug, v, i, list) => {
    let succ;
    if (v.status === "retired" && v.supersededBy) {
      if (/\/\d+\.\d+$/.test(v.supersededBy)) succ = v.supersededBy;
      else if (latestLive(v.supersededBy)) succ = `${v.supersededBy}/${latestLive(v.supersededBy).version}`;
    } else if (latestLive(slug)) {
      succ = `${slug}/${latestLive(slug).version}`;
    }
    if (v.status === "retired") return succ ? `retired; use ${succ}` : "retired";
    const superseded = list.slice(i + 1).some((w) => isLive(w) && (RANK[w.status] ?? 0) >= (RANK[v.status] ?? 0));
    return superseded ? `superseded by ${succ}` : null;
  };
  // Each language's spelling of the constant, and of the marker on a deprecated type.
  const unquote = (lit, q) => (lit === undefined ? null : lit.replace(new RegExp(`\\\\${q}`, "g"), q).replace(/\\\\/g, "\\"));
  const langs = [
    ["Rust", rsByUri, (src) => { const m = /pub const DEPRECATION: Option<&(?:'static )?str> =\s*(?:None|Some\(\s*"((?:[^"\\]|\\.)*)",?\s*\));/.exec(src); return m ? unquote(m[1], '"') : undefined; },
      (src, note) => src.includes(`#[deprecated(note = ${JSON.stringify(note)})]`)],
    ["TypeScript", tsByUri, (src) => { const m = /export const DEPRECATION: string \| null =\s*(?:null|"((?:[^"\\]|\\.)*)");/.exec(src); return m ? unquote(m[1], '"') : undefined; },
      (src, note) => src.includes(`@deprecated ${note}`)],
    ["Go", goByUri, (src) => { const m = /const Deprecation = "((?:[^"\\]|\\.)*)"/.exec(src); return m ? unquote(m[1], '"') || null : undefined; },
      (src, note) => src.includes(`// Deprecated: ${note}`)],
    ["Dart", dartByUri, (src) => { const m = /const String\? deprecation =\s*(?:null|'((?:[^'\\]|\\.)*)');/.exec(src); return m ? unquote(m[1], "'") : undefined; },
      (src, note) => src.includes(`@Deprecated('${note.replace(/'/g, "\\'")}')`)],
  ];
  let withdrawn = 0;
  let deprecated = 0;
  for (const [slug, list] of lifecycle) {
    list.forEach((v, i) => {
      const where = `${slug}/${v.version}`;
      const uri = `https://trusttasks.org/spec/${slug}/${v.version}`;
      if (v.status === "withdrawn") {
        withdrawn++;
        for (const [lang, byUri] of langs) {
          if (byUri.has(uri)) fail(where, `is withdrawn, but ${lang} still generates it (${path.relative(ROOT, byUri.get(uri).file)})`);
        }
        return;
      }
      const note = noteFor(slug, v, i, list);
      if (note) deprecated++;
      for (const [lang, byUri, constant, marked] of langs) {
        const mod = byUri.get(uri);
        if (!mod) continue; // a missing module is reported by the per-spec checks above
        const got = constant(mod.src);
        if (got === undefined) fail(where, `the ${lang} module declares no deprecation constant`);
        else if (got !== note) fail(where, `${lang} deprecation is ${JSON.stringify(got)}, expected ${JSON.stringify(note)}`);
        else if (note && !marked(mod.src, note)) fail(where, `${lang} declares the deprecation constant but marks no type deprecated`);
      }
    });
  }
  lifecycleSummary = { withdrawn, deprecated };
}

/* ── `extends`: every module names the version it declares it extends ───── */

// SPEC §5.2 "Declared extension". The runtimes route a document of an extending
// version to a handler for the version it extends, so the constant each module
// carries has to be the front matter's, in all four languages — a wrong one
// routes documents to a handler that cannot read them.
{
  const langs = [
    ["Rust", rsByUri, (src) => { const m = /pub const EXTENDS: Option<&(?:'static )?str> =\s*(?:None|Some\(\s*"([^"]*)",?\s*\));/.exec(src); return m ? m[1] ?? null : undefined; }],
    ["TypeScript", tsByUri, (src) => { const m = /export const EXTENDS: string \| null =\s*(?:null|"([^"]*)");/.exec(src); return m ? m[1] ?? null : undefined; }],
    ["Go", goByUri, (src) => { const m = /const Extends = "([^"]*)"/.exec(src); return m ? m[1] || null : undefined; }],
    ["Dart", dartByUri, (src) => { const m = /const String\? extendsVersion =\s*(?:null|'([^']*)');/.exec(src); return m ? m[1] ?? null : undefined; }],
  ];
  for (const spec of specs) {
    const raw = fs.readFileSync(path.join(spec.dir, "spec.md"), "utf8");
    const end = raw.indexOf("\n---", 3);
    const meta = raw.startsWith("---") && end > 0 ? YAML.parse(raw.slice(3, end)) : {};
    if (meta.status === "withdrawn") continue;
    const expected = meta.extends ? String(meta.extends) : null;
    const uri = `https://trusttasks.org/spec/${spec.slug}/${spec.version}`;
    for (const [lang, byUri, read] of langs) {
      const mod = byUri.get(uri);
      if (!mod) continue;
      const got = read(mod.src);
      if (got === undefined) fail(`${spec.slug}/${spec.version}`, `the ${lang} module declares no extends constant`);
      else if (got !== expected) fail(`${spec.slug}/${spec.version}`, `${lang} says it extends ${JSON.stringify(got)}, the front matter ${JSON.stringify(expected)}`);
    }
  }
}

/* Orphans: a generated module for a spec that no longer exists is a stale
   artifact a consumer can still import and build against. */
for (const [uri, mod] of tsByUri) {
  if (!seenTs.has(uri)) {
    fail(path.relative(ROOT, mod.file), `declares TYPE_URI ${uri}, which matches no specification under specs/`);
  }
}
for (const [uri, mod] of rsByUri) {
  if (!seenRs.has(uri)) {
    fail(path.relative(ROOT, mod.file), `declares TYPE_URI ${uri}, which matches no specification under specs/`);
  }
}
for (const [uri, mod] of goByUri) {
  if (!seenGo.has(uri)) {
    fail(path.relative(ROOT, mod.file), `declares TypeURI ${uri}, which matches no specification under specs/`);
  }
}
for (const [uri, mod] of dartByUri) {
  if (!seenDart.has(uri)) {
    fail(path.relative(ROOT, mod.file), `declares typeUri ${uri}, which matches no specification under specs/`);
  }
}

/* ── The error Type URI both SDKs emit ──────────────────────────────────── */

// `trust-task-error` is in SKIP_SLUGS: the Rust side is hand-modelled in
// `error.rs` and the TypeScript side in `_runtime/document.ts`, so the version
// each SDK emits is a hand-edited constant in two languages that nothing
// compared. Adding a standard error code means publishing a new
// `trust-task-error` version and pointing BOTH at it; updating one and not the
// other leaves two libraries that disagree about the `type` of every error
// document they emit — which no drift check can see, because regenerating
// reproduces both constants exactly as written.
{
  const versions = fs
    .readdirSync(path.join(SPECS_DIR, "trust-task-error"), { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort((a, b) => {
      const [am, an] = a.split(".").map(Number);
      const [bm, bn] = b.split(".").map(Number);
      return am - bm || an - bn;
    });
  const newest = versions[versions.length - 1];

  const RS_DOC = path.join(ROOT, "trust-tasks-rs", "src", "document.rs");
  const TS_DOC = path.join(ROOT, "trust-tasks-ts", "src", "_runtime", "document.ts");
  const GO_DOC = path.join(ROOT, "trust-tasks-go", "trusttasks", "document.go");
  const DART_DOC = path.join(ROOT, "trust-tasks-dart", "lib", "src", "runtime", "document.dart");

  const rsSrc = fs.readFileSync(RS_DOC, "utf8");
  const tsSrc = fs.readFileSync(TS_DOC, "utf8");
  const goSrc = fs.readFileSync(GO_DOC, "utf8");
  const dartSrc = fs.readFileSync(DART_DOC, "utf8");

  const rsMatch = rsSrc.match(
    /TRUST_TASK_ERROR_TYPE_URI: &str\s*=\s*"https:\/\/trusttasks\.org\/spec\/trust-task-error\/(\d+)\.(\d+)"/,
  );
  const tsMatch = tsSrc.match(
    /TRUST_TASK_ERROR_TYPE_URI\s*=\s*"https:\/\/trusttasks\.org\/spec\/trust-task-error\/(\d+\.\d+)"/,
  );

  const goMatch = goSrc.match(
    /TrustTaskErrorTypeURI\s*=\s*"https:\/\/trusttasks\.org\/spec\/trust-task-error\/(\d+\.\d+)"/,
  );

  const rsVersion = rsMatch ? `${rsMatch[1]}.${rsMatch[2]}` : null;
  const tsVersion = tsMatch ? tsMatch[1] : null;
  const dartMatch = dartSrc.match(
    /trustTaskErrorTypeUri =\s*\x27https:\/\/trusttasks\.org\/spec\/trust-task-error\/(\d+\.\d+)\x27/,
  );

  const goVersion = goMatch ? goMatch[1] : null;
  const dartVersion = dartMatch ? dartMatch[1] : null;

  if (!rsVersion) {
    fail(path.relative(ROOT, RS_DOC), "no TRUST_TASK_ERROR_TYPE_URI found — it is the crate's only statement of which error specification it emits (trust_task_error_type_uri() and ErrorPayload's Payload::TYPE_URI both read it)");
  }
  if (!tsVersion) {
    fail(path.relative(ROOT, TS_DOC), "no TRUST_TASK_ERROR_TYPE_URI found — it is the package's only statement of which error specification it emits");
  }

  if (!goVersion) {
    fail(path.relative(ROOT, GO_DOC), "no TrustTaskErrorTypeURI found — it is the module's only statement of which error specification it emits");
  }
  if (!dartVersion) {
    fail(path.relative(ROOT, DART_DOC), "no trustTaskErrorTypeUri found — it is the package's only statement of which error specification it emits");
  }

  const emitted = [
    ["trust-tasks-rs", rsVersion, "document.rs, TRUST_TASK_ERROR_TYPE_URI"],
    ["@openvtc/trust-tasks", tsVersion, "_runtime/document.ts, TRUST_TASK_ERROR_TYPE_URI"],
    ["trust-tasks-go", goVersion, "trusttasks/document.go, TrustTaskErrorTypeURI"],
    ["trust_tasks", dartVersion, "lib/src/runtime/document.dart, trustTaskErrorTypeUri"],
  ].filter(([, version]) => version !== null);

  const distinct = new Set(emitted.map(([, version]) => version));
  if (distinct.size > 1) {
    fail(
      "trust-tasks-rs / trust-tasks-ts / trust-tasks-go / trust_tasks",
      `the SDKs emit different error documents: ` +
        emitted.map(([name, version, where]) => `${name} sends trust-task-error/${version} (${where})`).join("; ") +
        `. A new error specification version must be adopted in all of them or none.`,
    );
  }

  const agreed = distinct.size === 1 ? [...distinct][0] : null;

  if (agreed && !fs.existsSync(path.join(SPECS_DIR, "trust-task-error", agreed))) {
    fail(
      "trust-tasks-rs / trust-tasks-ts / trust-tasks-go / trust_tasks",
      `every SDK emits trust-task-error/${agreed}, which does not exist under specs/trust-task-error/`,
    );
  } else if (agreed && agreed !== newest) {
    // Lagging is a decision, not necessarily a defect — a published version may
    // be deliberately unadopted — so this is a note, not a failure.
    console.log(
      `  note: every SDK emits trust-task-error/${agreed}; specs/trust-task-error/${newest} is published. ` +
        `Adopt it in trust_task_error_type_uri(), TRUST_TASK_ERROR_TYPE_URI, TrustTaskErrorTypeURI ` +
        `and trustTaskErrorTypeUri together, or leave all four.`,
    );
  }
}

/* ── Runtime default constants (#1130) ──────────────────────────────────── */

// The four runtimes each carry the same acceptance-window and replay-guard
// defaults — clock skew, the consequential maximum age over `issuedAt`, the
// expiry horizon up to which a stated `expiresAt` is honoured, and the
// in-memory replay guard's capacity — and the same two bounds on reading a
// document forward along `extends`: the longest chain walked and the prune
// recursion depth (both private constants; a payload one library prunes the
// others must prune too). Nothing ties them together, so one moving alone
// would make two conforming libraries accept different documents with nobody
// noticing. Each value is read from the source and evaluated here, in a small
// per-language reader, rather than taken from any generator or shared helper —
// the same independence the policy comparison above keeps.
//
// Behaviour that is not a constant — a replay-guard capacity below one taking
// the default — is pinned by a test in each library instead
// (docs/runtime-parity.md).
{
  const RT = {
    rs: {
      name: "trust-tasks-rs",
      files: ["trust-tasks-rs/src/freshness.rs", "trust-tasks-rs/src/replay.rs", "trust-tasks-rs/src/extension.rs"],
    },
    ts: {
      name: "@openvtc/trust-tasks",
      files: ["trust-tasks-ts/src/_runtime/freshness.ts", "trust-tasks-ts/src/_runtime/replay.ts", "trust-tasks-ts/src/_runtime/extends.ts"],
    },
    go: {
      name: "trust-tasks-go",
      files: ["trust-tasks-go/trusttasks/freshness.go", "trust-tasks-go/trusttasks/replay.go", "trust-tasks-go/trusttasks/extends.go"],
    },
    dart: {
      name: "trust_tasks",
      files: [
        "trust-tasks-dart/lib/src/runtime/freshness.dart",
        "trust-tasks-dart/lib/src/runtime/replay.dart",
        "trust-tasks-dart/lib/src/runtime/extension.dart",
      ],
    },
  };
  for (const rt of Object.values(RT)) {
    rt.src = rt.files.map((f) => fs.readFileSync(path.join(ROOT, f), "utf8")).join("\n");
  }
  const int = (lit) => Number(lit.replace(/_/g, ""));
  // A product of integer literals and unit names, e.g. `30 * 24 * time.Hour`.
  const product = (expr, units) => {
    let value = 1;
    for (const factor of expr.split("*").map((f) => f.trim())) {
      if (/^\d[\d_]*$/.test(factor)) value *= int(factor);
      else if (factor in units) value *= units[factor];
      else return null;
    }
    return value;
  };
  const SECONDS = { seconds: 1, minutes: 60, hours: 3600, days: 86400 };
  const readers = {
    // `pub const DEFAULT_SKEW: Duration = Duration::from_secs(60);` (a
    // product of integers, `30 * 86_400`, is read too), or a private
    // `const MAX_CHAIN: usize = 64;`
    rs: (src, name, kind) => {
      if (kind === "count") {
        const m = new RegExp(`^(?:pub )?const ${name}: usize = ([\\d_]+);`, "m").exec(src);
        return m ? int(m[1]) : null;
      }
      const m = new RegExp(`pub const ${name}: Duration = Duration::from_secs\\(([^)]+)\\);`).exec(src);
      return m ? product(m[1], {}) : null;
    },
    // `export const DEFAULT_SKEW_MS = 60_000;` — milliseconds — or a private
    // `const MAX_DEPTH = 128;`
    ts: (src, name, kind) => {
      const m = new RegExp(`^(?:export )?const ${name} = ([^;]+);`, "m").exec(src);
      if (!m) return null;
      const v = product(m[1], {});
      return v === null ? null : kind === "count" ? v : v / 1000;
    },
    // `const DefaultSkew = 60 * time.Second`
    go: (src, name, kind) => {
      const m = new RegExp(`^const ${name} = (.+)$`, "m").exec(src);
      if (!m) return null;
      const units = { "time.Second": 1, "time.Minute": 60, "time.Hour": 3600 };
      const v = product(m[1].trim(), kind === "count" ? {} : units);
      return v;
    },
    // `const Duration defaultSkew = Duration(seconds: 60);`, or a private
    // `static const int _maxDepth = 128;`
    dart: (src, name, kind) => {
      if (kind === "count") {
        const m = new RegExp(`const int ${name} = ([\\d_]+);`).exec(src);
        return m ? int(m[1]) : null;
      }
      const m = new RegExp(`const Duration ${name} = Duration\\((seconds|minutes|hours|days): ([\\d_]+)\\);`).exec(src);
      return m ? SECONDS[m[1]] * int(m[2]) : null;
    },
  };
  const DEFAULTS = [
    { what: "clock skew (seconds)", kind: "duration", rs: "DEFAULT_SKEW", ts: "DEFAULT_SKEW_MS", go: "DefaultSkew", dart: "defaultSkew" },
    { what: "consequential max age (seconds)", kind: "duration", rs: "DEFAULT_MAX_AGE", ts: "DEFAULT_MAX_AGE_MS", go: "DefaultMaxAge", dart: "defaultMaxAge" },
    {
      what: "expiry horizon (seconds)",
      kind: "duration",
      rs: "DEFAULT_EXPIRY_HORIZON",
      ts: "DEFAULT_EXPIRY_HORIZON_MS",
      go: "DefaultExpiryHorizon",
      dart: "defaultExpiryHorizon",
    },
    {
      what: "in-memory replay guard capacity",
      kind: "count",
      rs: "DEFAULT_REPLAY_CAPACITY",
      ts: "DEFAULT_REPLAY_CAPACITY",
      go: "DefaultReplayCapacity",
      dart: "defaultReplayCapacity",
    },
    {
      what: "extends chain bound (links)",
      kind: "count",
      rs: "MAX_CHAIN",
      ts: "MAX_EXTENDS_CHAIN",
      go: "maxExtendsChain",
      dart: "_maxExtendsChain",
    },
    { what: "prune recursion depth", kind: "count", rs: "MAX_DEPTH", ts: "MAX_DEPTH", go: "maxPruneDepth", dart: "_maxDepth" },
  ];
  const agreed = [];
  for (const d of DEFAULTS) {
    const values = [];
    for (const [lang, rt] of Object.entries(RT)) {
      const v = readers[lang](rt.src, d[lang], d.kind);
      if (v === null || !Number.isFinite(v)) {
        fail(
          rt.files.join(" / "),
          `no readable ${d[lang]} (${d.what}) — the runtime-defaults comparison reads it; if it moved or was renamed, ` +
            `update scripts/check-bindings-conformance.mjs and docs/runtime-parity.md together`,
        );
        continue;
      }
      values.push([rt.name, d[lang], v]);
    }
    if (new Set(values.map(([, , v]) => v)).size > 1) {
      fail(
        "trust-tasks-rs / trust-tasks-ts / trust-tasks-go / trust_tasks",
        `the runtimes disagree on the default ${d.what}: ` +
          values.map(([name, ident, v]) => `${name} ${ident} = ${v}`).join("; ") +
          `. Move all four together, or record the difference as deliberate in docs/runtime-parity.md and drop it from this check.`,
      );
    } else if (values.length === 4) {
      agreed.push(`${d.what} ${values[0][2]}`);
    }
  }
  if (agreed.length) console.log(`  runtime defaults agree across the four libraries: ${agreed.join(", ")}`);
}

/* ── The TSP binding the four TSP libraries report ──────────────────────── */

// Each TSP library hand-writes the binding URI it reports, the envelope `type`
// it seals and the TSP version it speaks. Nothing generated them and nothing
// compared them: the libraries moved to TSP 1.0 and kept reporting
// `binding/tsp/0.1`, a binding that cites the Rev 2 draft. The URI is never on
// the wire, so no interop test sees it either. The four must agree, name a
// binding under bindings/tsp/, and seal that binding's front-matter
// `envelopeType`; trailing the newest binding is a note, as for the error URI.
// Each constant is read with its own per-language pattern.
{
  const TSP_BINDINGS = path.join(ROOT, "bindings", "tsp");
  const versions = fs
    .readdirSync(TSP_BINDINGS, { withFileTypes: true })
    .filter((d) => d.isDirectory() && /^\d+\.\d+$/.test(d.name))
    .map((d) => d.name)
    .sort((a, b) => {
      const [am, an] = a.split(".").map(Number);
      const [bm, bn] = b.split(".").map(Number);
      return am - bm || an - bn;
    });
  const newest = versions[versions.length - 1];
  const WHAT = { uri: "binding URI", envelope: "envelope type", tsp: "TSP version" };
  const ALL = "trust-tasks-tsp / trust-tasks-ts-tsp / trust-tasks-go/tsp / trust-tasks-dart-tsp";
  const libs = [
    {
      name: "trust-tasks-tsp",
      files: ["trust-tasks-tsp/src/handler.rs", "trust-tasks-tsp/src/envelope.rs", "trust-tasks-tsp/src/pack.rs"],
      uri: /pub const BINDING_URI: &str = "([^"]+)";/,
      envelope: /pub const ENVELOPE_TYPE: &str = "([^"]+)";/,
      tsp: /pub const TSP_VERSION: &str = "([^"]+)";/,
    },
    {
      name: "@openvtc/trust-tasks-tsp",
      files: ["trust-tasks-ts-tsp/src/envelope.ts", "trust-tasks-ts-tsp/src/binding-envelope.ts"],
      uri: /export const BINDING_URI = "([^"]+)";/,
      envelope: /export const ENVELOPE_TYPE = "([^"]+)";/,
      tsp: /export const TSP_VERSION = "([^"]+)";/,
    },
    {
      name: "trust-tasks-go/tsp",
      files: ["trust-tasks-go/tsp/envelope.go"],
      uri: /^const BindingURI = "([^"]+)"$/m,
      envelope: /^const EnvelopeType = "([^"]+)"$/m,
      tsp: /^const TSPVersion = "([^"]+)"$/m,
    },
    {
      name: "trust_tasks_tsp",
      files: ["trust-tasks-dart-tsp/lib/src/envelope.dart"],
      uri: /const String _bindingUri = '([^']+)';/,
      envelope: /const String envelopeType = '([^']+)';/,
      tsp: /const String tspVersion = '([^']+)';/,
    },
  ];
  const read = libs.map((lib) => {
    const src = lib.files.map((f) => fs.readFileSync(path.join(ROOT, f), "utf8")).join("\n");
    const got = {};
    for (const key of Object.keys(WHAT)) {
      const m = lib[key].exec(src);
      if (m) got[key] = m[1];
      else
        fail(
          lib.files.join(" / "),
          `no readable ${WHAT[key]} constant — the TSP-binding comparison reads it; if it moved or was renamed, ` +
            `update scripts/check-bindings-conformance.mjs too`,
        );
    }
    return [lib, got];
  });
  for (const key of Object.keys(WHAT)) {
    const values = read.filter(([, got]) => got[key] !== undefined);
    if (new Set(values.map(([, got]) => got[key])).size > 1) {
      fail(
        ALL,
        `the TSP libraries disagree on the ${WHAT[key]}: ` +
          values.map(([lib, got]) => `${lib.name} ${got[key]}`).join("; ") +
          `. Move all four together.`,
      );
    }
  }
  const uris = new Set(read.map(([, got]) => got.uri).filter(Boolean));
  if (uris.size === 1) {
    const uri = [...uris][0];
    const version = /^https:\/\/trusttasks\.org\/binding\/tsp\/(\d+\.\d+)$/.exec(uri)?.[1];
    const specPath = version && path.join(TSP_BINDINGS, version, "spec.md");
    if (!specPath || !fs.existsSync(specPath)) {
      fail(ALL, `every TSP library reports ${uri}, which is not a binding under bindings/tsp/`);
    } else {
      const raw = fs.readFileSync(specPath, "utf8");
      const end = raw.indexOf("\n---", 3);
      const meta = (raw.startsWith("---") && end > 0 ? YAML.parse(raw.slice(3, end)) : null) || {};
      if (meta.bindingURI !== uri) {
        fail(path.relative(ROOT, specPath), `front matter bindingURI ${meta.bindingURI} is not ${uri}, which the TSP libraries report for it`);
      }
      for (const [lib, got] of read) {
        if (got.envelope !== undefined && got.envelope !== meta.envelopeType) {
          fail(
            lib.files.join(" / "),
            `${lib.name} seals envelope type ${got.envelope}, but binding tsp/${version}, which it reports, declares ${meta.envelopeType}`,
          );
        }
      }
      if (version !== newest) {
        console.log(
          `  note: the TSP libraries report binding tsp/${version}; bindings/tsp/${newest} is published. ` +
            `Adopt it in all four together, or leave all four.`,
        );
      } else {
        const tsp = [...new Set(read.map(([, got]) => got.tsp).filter(Boolean))].join(" / ");
        console.log(`  TSP libraries agree: binding tsp/${version}, TSP ${tsp}`);
      }
    }
  }
}

/* ── The DIDComm v2 binding the four DIDComm libraries report ──────────── */

// The same comparison for DIDComm v2.1: each library hand-writes the binding
// URI it reports and the envelope `type` it seals and accepts. The URI is never
// on the wire, so no interop test sees it; the envelope type is, but an interop
// test only compares the two libraries it runs. The four must agree, name a
// binding under bindings/didcomm/, and seal that binding's front-matter
// `envelopeType`; trailing the newest binding is a note.
{
  const DIDCOMM_BINDINGS = path.join(ROOT, "bindings", "didcomm");
  const versions = fs
    .readdirSync(DIDCOMM_BINDINGS, { withFileTypes: true })
    .filter((d) => d.isDirectory() && /^\d+\.\d+$/.test(d.name))
    .map((d) => d.name)
    .sort((a, b) => {
      const [am, an] = a.split(".").map(Number);
      const [bm, bn] = b.split(".").map(Number);
      return am - bm || an - bn;
    });
  const newest = versions[versions.length - 1];
  const WHAT = { uri: "binding URI", envelope: "envelope type" };
  const ALL = "trust-tasks-didcomm / trust-tasks-ts-didcomm / trust-tasks-go/didcomm / trust-tasks-dart-didcomm";
  const libs = [
    {
      name: "trust-tasks-didcomm",
      files: ["trust-tasks-didcomm/src/handler.rs", "trust-tasks-didcomm/src/pack.rs"],
      uri: /pub const BINDING_URI: &str = "([^"]+)";/,
      envelope: /pub const ENVELOPE_TYPE: &str = "([^"]+)";/,
    },
    {
      name: "@openvtc/trust-tasks-didcomm",
      files: ["trust-tasks-ts-didcomm/src/envelope.ts"],
      uri: /export const BINDING_URI = "([^"]+)";/,
      envelope: /export const ENVELOPE_TYPE = "([^"]+)";/,
    },
    {
      name: "trust-tasks-go/didcomm",
      files: ["trust-tasks-go/didcomm/envelope.go"],
      uri: /^const BindingURI = "([^"]+)"$/m,
      envelope: /^const EnvelopeType = "([^"]+)"$/m,
    },
    {
      name: "trust_tasks_didcomm",
      files: ["trust-tasks-dart-didcomm/lib/src/envelope.dart"],
      uri: /const String _bindingUri\s*=\s*'([^']+)';/,
      envelope: /const String envelopeType\s*=\s*'([^']+)';/,
    },
  ];
  const read = libs.map((lib) => {
    const src = lib.files.map((f) => fs.readFileSync(path.join(ROOT, f), "utf8")).join("\n");
    const got = {};
    for (const key of Object.keys(WHAT)) {
      const m = lib[key].exec(src);
      if (m) got[key] = m[1];
      else
        fail(
          lib.files.join(" / "),
          `no readable ${WHAT[key]} constant — the DIDComm-binding comparison reads it; if it moved or was renamed, ` +
            `update scripts/check-bindings-conformance.mjs too`,
        );
    }
    return [lib, got];
  });
  for (const key of Object.keys(WHAT)) {
    const values = read.filter(([, got]) => got[key] !== undefined);
    if (new Set(values.map(([, got]) => got[key])).size > 1) {
      fail(
        ALL,
        `the DIDComm libraries disagree on the ${WHAT[key]}: ` +
          values.map(([lib, got]) => `${lib.name} ${got[key]}`).join("; ") +
          `. Move all four together.`,
      );
    }
  }
  const uris = new Set(read.map(([, got]) => got.uri).filter(Boolean));
  if (uris.size === 1) {
    const uri = [...uris][0];
    const version = /^https:\/\/trusttasks\.org\/binding\/didcomm\/(\d+\.\d+)$/.exec(uri)?.[1];
    const specPath = version && path.join(DIDCOMM_BINDINGS, version, "spec.md");
    if (!specPath || !fs.existsSync(specPath)) {
      fail(ALL, `every DIDComm library reports ${uri}, which is not a binding under bindings/didcomm/`);
    } else {
      const raw = fs.readFileSync(specPath, "utf8");
      const end = raw.indexOf("\n---", 3);
      const meta = (raw.startsWith("---") && end > 0 ? YAML.parse(raw.slice(3, end)) : null) || {};
      if (meta.bindingURI !== uri) {
        fail(path.relative(ROOT, specPath), `front matter bindingURI ${meta.bindingURI} is not ${uri}, which the DIDComm libraries report for it`);
      }
      for (const [lib, got] of read) {
        if (got.envelope !== undefined && got.envelope !== meta.envelopeType) {
          fail(
            lib.files.join(" / "),
            `${lib.name} seals envelope type ${got.envelope}, but binding didcomm/${version}, which it reports, declares ${meta.envelopeType}`,
          );
        }
      }
      if (version !== newest) {
        console.log(
          `  note: the DIDComm libraries report binding didcomm/${version}; bindings/didcomm/${newest} is published. ` +
            `Adopt it in all four together, or leave all four.`,
        );
      } else {
        console.log(`  DIDComm libraries agree: binding didcomm/${version}`);
      }
    }
  }
}

/* ── The Dart package's two version declarations ────────────────────────── */

// `version:` in pubspec.yaml is what pub.dev publishes under; `packageVersion`
// in lib/src/runtime/version.dart is what a consumer can log. Nothing at
// runtime reads both, so a release that moved one and not the other would ship
// a package whose own constant misreports its version — and the first attempt at
// the rewrite in scripts/release-bump-dart.sh did exactly that, because its regex
// could not match a version containing dots.
{
  const PUBSPEC = path.join(ROOT, "trust-tasks-dart", "pubspec.yaml");
  const VERSION_DART = path.join(ROOT, "trust-tasks-dart", "lib", "src", "runtime", "version.dart");

  const pubspecVersion = /^version:\s*(\S+)\s*$/m.exec(fs.readFileSync(PUBSPEC, "utf8"));
  const constVersion = /^const String packageVersion = \x27([^\x27]+)\x27;$/m.exec(
    fs.readFileSync(VERSION_DART, "utf8"),
  );

  if (!pubspecVersion) {
    fail(path.relative(ROOT, PUBSPEC), "no top-level `version:` found");
  }
  if (!constVersion) {
    fail(path.relative(ROOT, VERSION_DART), "no `const String packageVersion` found");
  }
  if (pubspecVersion && constVersion && pubspecVersion[1] !== constVersion[1]) {
    fail(
      "trust-tasks-dart",
      `pubspec.yaml declares version ${pubspecVersion[1]} but ` +
        `lib/src/runtime/version.dart declares ${constVersion[1]}. The Release PR moves both; ` +
        `one moving without the other means the published package misreports its own version.`,
    );
  }
}

/* ── Report ─────────────────────────────────────────────────────────────── */


if (problems.length > 0) {
  console.error(`\nBindings do not agree with their specifications:\n`);
  for (const p of problems) console.error(`  - ${p}`);
  console.error(
    `\n${problems.length} problem(s). These are not drift: regenerating will not fix them ` +
      `unless the generator itself is corrected.\n`,
  );
  process.exit(1);
}

console.log(
  `Bindings conformance: ${specs.length} specifications checked against ` +
    `${tsByUri.size} TypeScript, ${rsByUri.size} Rust (${rustConsumerSideOnly} consumer-side only, by design), ${goByUri.size} Go and ` +
    `${dartByUri.size} Dart modules — all agree. ${rustErrorCodesChecked} declared error codes (${rustDetailsSchemasChecked} with a detailsSchema) ` +
    `match Rust ERROR_CODES; ${rustSizeBoundsChecked} declared document size bounds match Rust ` +
    `MAX_DOCUMENT_BYTES, ${dartSizeBoundsChecked} match Dart, ${tsSizeBoundsChecked} TypeScript and ${goSizeBoundsChecked} Go maxDocumentBytes. ${lifecycleSummary.deprecated} superseded or retired version(s) carry the same ` +
    `deprecation note in all four; ${lifecycleSummary.withdrawn} withdrawn version(s) are generated in none.`,
);
