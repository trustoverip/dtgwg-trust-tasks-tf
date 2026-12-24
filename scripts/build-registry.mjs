#!/usr/bin/env node
/**
 * Trust Tasks registry build.
 *
 *  - Walks specs/<slug>/<version>/spec.md
 *  - Parses YAML front matter, validates it against specs/spec.meta.schema.json
 *  - Loads sibling payload.schema.json, sanity-checks $id / $schema
 *  - Computes 'updated' from the most recent git commit touching the spec folder
 *  - Emits website/assets/tasks.generated.js (window.TT_TASKS = [...]), the
 *    registry index, and website/specs/<slug>/<version>/detail.json, each
 *    version's full record, which the spec page fetches on demand (#1145)
 *  - Copies specs/ tree into website/specs/ so the SPA can fetch prose + schema
 *  - Copies bindings/ tree into website/bindings/ so the SPA's BindingSpecPage
 *    can fetch each binding's spec.md
 *  - Copies SPEC.md to website/SPEC.md so FrameworkSpecPage can fetch it
 *  - Compiles the page code (website/assets/*.jsx) into a hashed bundle and
 *    writes website/index.html from index.template.html (build-website.mjs)
 *
 * Run from the repo root: `npm run build` or `npm run validate` (no website writes).
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { buildWebsite, compileApp } from './build-website.mjs';
import YAML from 'yaml';
import Ajv from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { discoverSpecs as discoverSpecsShared } from './lib/specs.mjs';
import {
  assessSecurityPrivacy,
  checkSecurityPrivacySections,
  writeAllowlist
} from './lib/security-privacy.mjs';
import { checkDisclosureFloor } from './lib/disclosure-floor.mjs';
import { createErrorCodeCasingLint, checkStandardErrorCodeCasing } from './lib/error-code-casing.mjs';
import { checkMemberCasing } from './lib/member-casing.mjs';
import { findGeneratorKeywords } from './lib/generator-keywords.mjs';
import { checkWireConventions } from './lib/wire-conventions.mjs';
import { checkGovernanceDefaults } from './lib/governance-defaults.mjs';
import { checkStaleReferences } from './lib/stale-references.mjs';
import { checkMemberDescriptions } from './lib/member-descriptions.mjs';
import { checkCurrentFramework, CURRENT_FRAMEWORK_VERSION } from './lib/spec-lifecycle.mjs';
import { checkSpecExamples } from './lib/spec-examples.mjs';
import { checkSchemaBounds } from './lib/schema-bounds.mjs';
import { makeUncheckedRulesReporter } from './lib/unchecked-rules.mjs';
import { incompatibilities, frontMatterIncompatibilities } from './lib/schema-compat.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SPECS_DIR = path.join(ROOT, 'specs');
const BINDINGS_DIR = path.join(ROOT, 'bindings');
const CEREMONIES_DIR = path.join(ROOT, 'ceremonies');
const WEBSITE_DIR = path.join(ROOT, 'website');
const META_SCHEMA_PATH = path.join(SPECS_DIR, 'spec.meta.schema.json');
const DATA_JS_PATH = path.join(WEBSITE_DIR, 'assets', 'data.js');
const BINDINGS_JS_PATH = path.join(WEBSITE_DIR, 'assets', 'bindings.js');
const LIBRARIES_JS_PATH = path.join(WEBSITE_DIR, 'assets', 'libraries.js');

const validateOnly = process.argv.includes('--validate-only');
// More detail in informational output: today, one line per declared
// `uncheckedRules` entry (by default only the summary line prints).
const verbose = process.argv.includes('--verbose');
// Maintenance affordance for the Security & Privacy backlog: rewrite the
// allowlist from what is currently non-conforming and exit. Deliberately not a
// documented everyday flag — running it after regressing a spec would launder
// the regression into accepted debt, which is why the list is committed and
// reviewed rather than derived at build time.
const updateSpAllowlist = process.argv.includes('--update-security-privacy-allowlist');

const errors = [];
const warn = (msg) => console.warn(`  warn: ${msg}`);
const fail = (loc, msg) => errors.push(`${loc}: ${msg}`);

function readJson(p) {
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

function splitFrontMatter(src) {
  // Expect exactly: "---\n<yaml>\n---\n<body>"
  if (!src.startsWith('---')) return { data: null, body: src };
  const end = src.indexOf('\n---', 3);
  if (end < 0) return { data: null, body: src };
  const yamlBlock = src.slice(3, end).replace(/^\r?\n/, '');
  const body = src.slice(end + 4).replace(/^\r?\n/, '');
  return { data: YAML.parse(yamlBlock), body };
}

/* Per-folder history — newest and oldest commit date, and authors newest
 * first — for every directory under specs/, from ONE `git log` over specs/.
 * It used to be two or three `git log` processes per spec version (~2,800 on
 * a full build), which was ~97% of the build's time (#1136). Computed on first
 * use, so `--validate-only`, which needs no dates, never runs it.
 *
 * `git log` lists commits newest first, so the first commit seen touching a
 * folder is its last modification and the last one seen is its creation —
 * what `git log -1` and `git log --reverse | head -1` per folder gave. Every
 * ancestor directory of a changed file is credited, so any folder under
 * specs/ can be looked up. Rename-aware tracking would need --follow per
 * file (which does not apply to folders): the per-version folder is the unit,
 * and a rename produces a new "created" date, which matches how versions are
 * independently editable. */
let specHistoryCache = null;
function specHistory() {
  if (specHistoryCache) return specHistoryCache;
  specHistoryCache = new Map(); // dirRel -> { newest, oldest, authors: Set }
  let out = '';
  try {
    // \x1f cannot appear in a date or (in practice) an author name, and a
    // commit header line is told from a path by its leading \x1e.
    out = execSync('git log --format=%x1e%cI%x1f%an --name-only -- specs', {
      cwd: ROOT,
      encoding: 'utf8',
      maxBuffer: 1 << 30,
    });
  } catch {
    return specHistoryCache; // not a git checkout: every lookup falls back
  }
  let date = null;
  let author = null;
  for (const line of out.split('\n')) {
    if (line.startsWith('\x1e')) {
      [date, author] = line.slice(1).split('\x1f');
      date = date.slice(0, 10); // YYYY-MM-DD
      continue;
    }
    if (!line || !date) continue;
    const parts = line.split('/');
    for (let i = 1; i < parts.length; i++) {
      const dir = parts.slice(0, i).join('/');
      let h = specHistoryCache.get(dir);
      if (!h) specHistoryCache.set(dir, (h = { newest: date, oldest: date, authors: new Set() }));
      h.oldest = date;
      if (author) h.authors.add(author);
    }
  }
  // A commit touching several files in one folder credits it once per file;
  // `oldest` is simply overwritten by each older commit, so that is harmless.
  return specHistoryCache;
}

const gitKey = (dirRel) => dirRel.split(path.sep).join('/');
const today = () => new Date().toISOString().slice(0, 10);

function lastModified(dirRel) {
  if (validateOnly) return today(); // discarded: nothing is written
  return specHistory().get(gitKey(dirRel))?.newest ?? today();
}

function firstAdded(dirRel) {
  // Oldest commit that touched the spec folder; treated as the spec's creation date.
  if (validateOnly) return today(); // discarded: nothing is written
  return specHistory().get(gitKey(dirRel))?.oldest ?? today();
}

/* Spec discovery lives in scripts/lib/specs.mjs — one rule, shared with
 * scripts/check-bindings-conformance.mjs. See that module for why: the build
 * used to find specs by `spec.md` while the code generators found them by
 * `payload.schema.json`, which agree only for as long as every version folder
 * carries both. This wiring makes the disagreement a build failure instead of
 * two tools describing two different registries in silence.
 *
 * Memoised because the module walks the tree and several callers want the list
 * (checkExampleDocuments() runs before main()'s own pass), and because the
 * structural problems below must be reported once, not once per caller. */
let specsCache = null;
function discoverSpecs() {
  if (specsCache) return specsCache;
  specsCache = discoverSpecsShared({
    specsDir: SPECS_DIR,
    onIncomplete: ({ rel, message }) => fail(rel, message),
    onNestedSlug: ({ rel, message }) => warn(`specs/${rel}: ${message}`)
  });
  return specsCache;
}

/* ---------- Shared schemas: discovery, slug, ref-walk ----------
 *
 * "Shared schemas" are the reusable JSON Schema documents that individual
 * payload schemas reference via $ref — the framework primitives in
 * specs/_framework/, the per-family shared $defs in specs/<family>/_shared/,
 * and the method-extension schemas under specs/<family>/_shared/.../did-method-extensions/.
 *
 * The discovery rule is simple: any `*.schema.json` file living anywhere
 * under a directory whose name starts with `_` is a shared schema. We index
 * them by absolute filesystem path so we can resolve $refs deterministically
 * (the relative path inside a $ref is what JSON Schema considers canonical).
 */
const SHARED_SCHEMA_ID_PREFIX = 'https://trusttasks.org/spec/';

function discoverSharedSchemas() {
  if (!fs.existsSync(SPECS_DIR)) return [];
  const found = [];
  walk(SPECS_DIR);
  return found;

  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
        continue;
      }
      if (!entry.isFile()) continue;
      if (!entry.name.endsWith('.schema.json')) continue;
      // skip the meta-schema and per-task payload schemas (those are owned by tasks)
      if (entry.name === 'spec.meta.schema.json') continue;
      if (entry.name === 'payload.schema.json') continue;
      // shared schemas live somewhere under an `_`-prefixed directory
      const rel = path.relative(SPECS_DIR, full);
      const segs = rel.split(path.sep);
      const underInternal = segs.slice(0, -1).some((s) => s.startsWith('_'));
      if (!underInternal) continue;
      try {
        const schema = readJson(full);
        checkGeneratorKeywords(schema, rel);
        found.push({ filePath: full, rel, schema });
      } catch (e) {
        fail(rel, `invalid JSON: ${e.message}`);
      }
    }
  }
}

/* Slug used for the website's /schema/<slug> route. Derived from the schema's
 * canonical $id (preferred — that's what cross-references resolve against) and
 * falling back to the on-disk path with `.schema.json` stripped. */
function sharedSchemaSlug({ filePath, schema }) {
  if (typeof schema.$id === 'string' && schema.$id.startsWith(SHARED_SCHEMA_ID_PREFIX)) {
    return schema.$id.slice(SHARED_SCHEMA_ID_PREFIX.length);
  }
  const rel = path.relative(SPECS_DIR, filePath).replace(/\\/g, '/');
  return rel.replace(/\.schema\.json$/, '');
}

function sharedSchemaKind(rel) {
  const segs = rel.split('/');
  if (segs[0] === '_framework') return 'framework';
  // anything sitting in or under a did-method-extensions/ folder is a method extension
  if (segs.includes('did-method-extensions')) return 'method-extension';
  return 'shared';
}

function sharedSchemaFamily(rel) {
  const segs = rel.split('/');
  if (segs[0] === '_framework') return 'framework';
  return segs[0];
}

function buildSharedRecord(entry) {
  const { filePath, rel, schema } = entry;
  const relWeb = rel.replace(/\\/g, '/');
  const slug = sharedSchemaSlug(entry);
  const defs = schema.$defs && typeof schema.$defs === 'object'
    ? Object.keys(schema.$defs)
    : [];
  return {
    slug,
    schemaId: schema.$id || null,
    title: schema.title || slug.split('/').slice(-1)[0],
    description: schema.description || null,
    kind: sharedSchemaKind(relWeb),
    family: sharedSchemaFamily(relWeb),
    sourcePath: `/specs/${relWeb}`,
    defs,
    schema
  };
}

/* Walks a payload schema and yields every external $ref it contains.
 * Internal refs (no file part, e.g. "#/$defs/Response") are skipped — those
 * are the spec's own response sub-schema and don't represent a dependency. */
function* iterRefs(node) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    for (const item of node) yield* iterRefs(item);
    return;
  }
  for (const [k, v] of Object.entries(node)) {
    if (k === '$ref' && typeof v === 'string') {
      yield v;
      continue;
    }
    yield* iterRefs(v);
  }
}

/* Resolve a $ref relative to the payload schema's directory to (filePath, fragment).
 * Returns null when the ref is purely internal (no file part). */
function resolveRef(ref, baseDir) {
  const hashIdx = ref.indexOf('#');
  const filePart = hashIdx === -1 ? ref : ref.slice(0, hashIdx);
  const frag = hashIdx === -1 ? '' : ref.slice(hashIdx + 1);
  if (!filePart) return null; // internal ref — same document
  // Only resolve relative file paths; absolute URLs would need a registry lookup
  // and we don't currently use any in spec schemas.
  if (/^[a-z]+:\/\//i.test(filePart)) return { external: filePart, frag };
  const absPath = path.resolve(baseDir, filePart);
  return { filePath: absPath, frag };
}

/* Build the per-task `uses` list from a payload schema + a map from absolute
 * shared-schema filepath → shared record. Dedupes by (schemaSlug, def) so
 * `Ext` referenced from five places shows as one entry with occurrences: 5. */
function computeUses(schema, schemaPath, sharedByPath) {
  const baseDir = path.dirname(schemaPath);
  const seen = new Map(); // key → { schemaSlug, def, occurrences }
  const unresolved = []; // refs we couldn't match — surfaced for the build log
  for (const ref of iterRefs(schema)) {
    const resolved = resolveRef(ref, baseDir);
    if (!resolved) continue;                  // internal $ref
    if (resolved.external) continue;          // not a tracked dependency
    const target = sharedByPath.get(resolved.filePath);
    if (!target) {
      unresolved.push(ref);
      continue;
    }
    // Pull the def name from a `#/$defs/<Name>` fragment when present.
    const defMatch = resolved.frag.match(/^\/\$defs\/([^/]+)$/);
    const def = defMatch ? decodeURIComponent(defMatch[1]) : null;
    const key = `${target.slug}::${def || ''}`;
    const existing = seen.get(key);
    if (existing) {
      existing.occurrences += 1;
    } else {
      seen.set(key, { schemaSlug: target.slug, def, occurrences: 1, via: 'ref' });
    }
  }
  return { uses: [...seen.values()], unresolved };
}

/* Resolve `$ref`s inside an `errorCodes[].detailsSchema` front-matter fragment.
 *
 * A detailsSchema is a JSON Schema fragment describing an error's `details`
 * object, but it lives in YAML front matter rather than in a schema file, so
 * nothing resolved `$ref`s there — a ref written in one would dangle silently.
 * That left families with no way to share a shape between an error and the
 * rest of the registry, which is how the step-up challenge came to be restated
 * verbatim in three vault specs.
 *
 * Refs are resolved and INLINED into the emitted registry rather than passed
 * through. `detailsSchema` is consumed only by machine readers via
 * registry.json and each version's detail.json, and handing them a relative `$ref` with
 * no base URI would be strictly worse than the duplication it replaces. So the
 * source gets one home for the shape and consumers still get the whole thing.
 */
function resolveDetailsSchemas(meta, dir, rel, sharedByPath) {
  const codes = meta.errorCodes || [];
  if (!codes.some((c) => c && c.detailsSchema)) return { errorCodes: codes, uses: [] };

  const uses = [];
  const out = codes.map((code) => {
    if (!code || !code.detailsSchema) return code;
    return { ...code, detailsSchema: resolve(code.detailsSchema, dir, code.code, 0) };
  });
  return { errorCodes: out, uses };

  function resolve(node, baseDir, codeName, depth) {
    if (Array.isArray(node)) return node.map((n) => resolve(n, baseDir, codeName, depth));
    if (!node || typeof node !== 'object') return node;

    if (typeof node.$ref === 'string') {
      if (depth > 8) {
        fail(rel, `errorCodes['${codeName}'].detailsSchema: $ref nesting too deep (cycle?) at '${node.$ref}'`);
        return node;
      }
      const resolved = resolveRef(node.$ref, baseDir);
      if (!resolved || resolved.external) {
        fail(rel, `errorCodes['${codeName}'].detailsSchema: $ref '${node.$ref}' must point at a shared schema file (a bare local '#/...' ref has nothing to resolve against here)`);
        return node;
      }
      const target = sharedByPath.get(resolved.filePath);
      if (!target) {
        fail(rel, `errorCodes['${codeName}'].detailsSchema: $ref '${node.$ref}' did not resolve to a discovered shared schema`);
        return node;
      }
      const frag = pointerInto(target.schema, resolved.frag);
      if (frag === undefined) {
        fail(rel, `errorCodes['${codeName}'].detailsSchema: $ref '${node.$ref}' resolved to a file but its fragment '${resolved.frag}' does not exist`);
        return node;
      }
      const defMatch = resolved.frag.match(/^\/\$defs\/([^/]+)$/);
      uses.push({
        schemaSlug: target.slug,
        def: defMatch ? decodeURIComponent(defMatch[1]) : null,
        occurrences: 1,
        via: 'ref'
      });
      // Recurse into the resolved fragment so a shared def that itself refs
      // another one still inlines whole. Its refs resolve against ITS file.
      const { $ref, ...siblings } = node;
      return { ...resolve(frag, path.dirname(resolved.filePath), codeName, depth + 1), ...siblings };
    }

    const copy = {};
    for (const [k, v] of Object.entries(node)) copy[k] = resolve(v, baseDir, codeName, depth);
    return copy;
  }
}

/* Walk an RFC 6901 JSON Pointer into a parsed schema. Returns undefined when
 * any segment is missing, which the caller reports as a dangling fragment. */
function pointerInto(root, pointer) {
  if (!pointer) return root;
  let node = root;
  for (const raw of pointer.split('/').slice(1)) {
    const seg = decodeURIComponent(raw).replace(/~1/g, '/').replace(/~0/g, '~');
    if (node === null || typeof node !== 'object' || !(seg in node)) return undefined;
    node = node[seg];
  }
  return node;
}

function loadMetaValidator() {
  const ajv = new Ajv({ allErrors: true, strict: false });
  addFormats(ajv);
  return ajv.compile(readJson(META_SCHEMA_PATH));
}

/* Cross-check the category taxonomy. The category vocabulary lives in TWO
 * hand-maintained places that nothing else forces to agree:
 *   - specs/spec.meta.schema.json #/properties/category/enum (validated per spec)
 *   - website/assets/data.js window.TT_CATEGORIES (the site's id/name/color)
 * An enum value with no TT_CATEGORIES entry renders broken on the site — the
 * spec page can't resolve a name/color and the category is invisible in nav —
 * so it's a hard error. A TT_CATEGORIES entry with no enum value is dead
 * weight, so it's a warning. (This is the drift that shipped chat/message/1.0
 * broken: category added to the enum + a spec, but not to data.js.) */
function checkCategoryTaxonomy() {
  const meta = readJson(META_SCHEMA_PATH);
  const enumIds = meta?.properties?.category?.enum;
  if (!Array.isArray(enumIds)) {
    fail(path.relative(ROOT, META_SCHEMA_PATH), 'could not read #/properties/category/enum for the taxonomy cross-check');
    return;
  }
  if (!fs.existsSync(DATA_JS_PATH)) {
    fail(path.relative(ROOT, DATA_JS_PATH), 'not found — the taxonomy cross-check needs it');
    return;
  }
  let categories;
  try {
    const sandbox = { window: {} };
    vm.createContext(sandbox);
    vm.runInContext(fs.readFileSync(DATA_JS_PATH, 'utf8'), sandbox, { filename: 'data.js' });
    categories = sandbox.window.TT_CATEGORIES;
  } catch (e) {
    fail(path.relative(ROOT, DATA_JS_PATH), `failed to evaluate window.TT_CATEGORIES: ${e.message}`);
    return;
  }
  if (!Array.isArray(categories)) {
    fail(path.relative(ROOT, DATA_JS_PATH), 'window.TT_CATEGORIES is not an array');
    return;
  }
  const dataIds = new Set(categories.map((c) => c && c.id));
  for (const id of enumIds) {
    if (!dataIds.has(id)) {
      fail(
        path.relative(ROOT, DATA_JS_PATH),
        `category '${id}' is in spec.meta.schema.json's enum but missing from window.TT_CATEGORIES — ` +
        `its specs would render without a name/color and crash the spec page. ` +
        `Add an { id: "${id}", name, color, blurb, icon } entry.`
      );
    }
  }
  for (const id of dataIds) {
    if (!enumIds.includes(id)) {
      warn(`${path.relative(ROOT, DATA_JS_PATH)}: category '${id}' has no matching enum value in spec.meta.schema.json — dead weight`);
    }
  }
}

/*
 * Resolve a spec's proof requirement for each document variant.
 *
 * §7.3 item 8 accepts a single `requirement` covering every variant, or a
 * per-variant `request` / `response` pair. The single form is normalised onto
 * both so callers never branch.
 */
function resolveProofRequirement(meta) {
  const pr = meta.proofRequirement || {};
  if (typeof pr.requirement === 'string') {
    return { request: pr.requirement, response: pr.requirement, perVariant: false };
  }
  return {
    request: pr.request,
    // A spec that declares no `response` level takes the request's — the
    // conservative reading, and the only one that cannot silently weaken a
    // variant by omission.
    response: pr.response ?? pr.request,
    perVariant: true,
  };
}

/*
 * SPEC §7.3 item 8 requires a specification's declared `proof` requirement to be
 * "no weaker than the default applicable under §4.7.1". That constraint cannot
 * be checked as written: §4.7.1's default is a function of the *transport*
 * (MAY omit over an authenticated channel, SHOULD otherwise, MUST where the
 * document will be relied on by third parties), and a specification does not
 * know its transport at authoring time. So nothing ever enforced it, and specs
 * that exercise a subject's authority or release secrets shipped with the proof
 * member merely RECOMMENDED.
 *
 * This derives the floor from the declarations the spec *does* make — the
 * side-effect class (item 13) and exposure class (item 14) — and applies each
 * to the variant it actually describes:
 *
 *   sideEffects.level == destructive   the REQUEST causes an irreversible
 *   exposure.actsAsSubject == true     effect, or exercises the subject's
 *                                      authority -> the request must be proven
 *
 *   exposure.discloses == secret       the RESPONSE carries the confidential
 *                                      material -> the response must be proven
 *
 * Splitting them is the point. A task that destroys state but returns only an
 * acknowledgement needs its request attributable and has nothing to protect on
 * the way back; a task that returns a secret in answer to a harmless read is the
 * reverse. Before the per-variant form both were forced to REQUIRED on
 * everything, overstating whichever half did not need it.
 *
 * Note this does not conflict with items 13/14 being "descriptive, not
 * prescriptive": that rule forbids deriving a *consent or approval* requirement
 * from the class. An integrity floor governs how a document is authenticated,
 * not whether a human must approve it.
 */
function checkProofFloor(meta, rel, hasResponse) {
  const declared = resolveProofRequirement(meta);

  const requestTriggers = [];
  if (meta.sideEffects?.level === 'destructive') {
    requestTriggers.push('sideEffects.level: destructive');
  }
  if (meta.exposure?.actsAsSubject === true) {
    requestTriggers.push('exposure.actsAsSubject: true');
  }
  const responseTriggers = [];
  if (meta.exposure?.discloses === 'secret') {
    responseTriggers.push('exposure.discloses: secret');
  }

  const complain = (variant, level, triggers, why) => {
    fail(
      `${rel}/spec.md`,
      `proofRequirement for the ${variant} variant is '${level}' but the spec declares ` +
        `${triggers.join(' and ')}. ${why} MUST declare proof REQUIRED — ` +
        `§7.2 item 7 only rejects proofless documents for specs that declare it. ` +
        `See SPEC §7.3 item 8 and §4.7.1.`
    );
  };

  if (requestTriggers.length && declared.request !== 'REQUIRED') {
    complain(
      'request',
      declared.request,
      requestTriggers,
      'A request that is irreversible or acts with the subject\'s authority'
    );
  }
  // A fire-and-forget spec has no response document to constrain (§4.4.1).
  if (hasResponse && responseTriggers.length && declared.response !== 'REQUIRED') {
    complain(
      'response',
      declared.response,
      responseTriggers,
      'A response that carries secret material back to the caller'
    );
  }
}

/*
 * Resolve a spec's `issuedAt` requirement for each document variant.
 *
 * §7.3 item 17 is declared with the same shape as item 8's `proofRequirement`
 * — a single `requirement` covering every variant, or a per-variant
 * `request` / `response` pair — so it is normalised the same way, including
 * the "an omitted `response` takes the request's value" rule that cannot
 * weaken a variant by omission.
 *
 * Absent means the framework baseline of §4.2 applies, which is a SHOULD.
 * That is reported as `undefined` rather than `RECOMMENDED` so a caller can
 * tell "the author said nothing" from "the author considered it and chose the
 * baseline" — the distinction the freshness floor below is entirely about.
 */
function resolveIssuedAtRequirement(meta) {
  const ir = meta.issuedAtRequirement || {};
  if (typeof ir.requirement === 'string') {
    return { request: ir.requirement, response: ir.requirement, declared: true };
  }
  if (typeof ir.request === 'string') {
    return { request: ir.request, response: ir.response ?? ir.request, declared: true };
  }
  return { request: undefined, response: undefined, declared: false };
}

/*
 * Is this a *consequential Trust Task* (SPEC §3)?
 *
 * The predicate is spelled out once in §2 and is a pure function of
 * declarations items 13 and 14 already require of every spec:
 *
 *   sideEffects.level ∈ {mutating, destructive}
 *   ∨ exposure.discloses == secret
 *   ∨ exposure.actsAsSubject == true
 *
 * §2 also fixes the fail-safe reading: an absent or unrecognized declaration
 * is consequential. That matters here, because the specs most likely to be
 * missing a declaration are the ones least likely to have thought about
 * freshness.
 */
function isConsequential(meta) {
  const level = meta.sideEffects?.level;
  if (level === undefined || !['none', 'mutating', 'destructive'].includes(level)) return true;
  if (level === 'mutating' || level === 'destructive') return true;
  const discloses = meta.exposure?.discloses;
  if (discloses === undefined || !['none', 'metadata', 'secret'].includes(discloses)) return true;
  if (discloses === 'secret') return true;
  return meta.exposure?.actsAsSubject !== false;
}

/*
 * SPEC §7.3 item 17: a specification defining a *consequential Trust Task*
 * MUST require the `issuedAt` member, raising §4.2's SHOULD to a MUST for its
 * own documents. Until `issuedAtRequirement` existed there was no way to say
 * so, so the requirement was unexpressible and no spec could comply.
 *
 * The floor is derived here rather than *substituted* for the declaration.
 * Deriving the value outright would remove the hand-edits, but it would also
 * mean that editing `sideEffects.level` from `none` to `mutating` — a purely
 * DESCRIPTIVE correction, which items 13 and 14 insist those declarations are
 * — silently changed which documents every consumer of the spec must reject.
 * §2 further makes the *handler* authoritative for consequentiality, not this
 * front matter, so a value computed from the front matter would be enforcing
 * something the front matter does not authoritatively state. So the author
 * declares it, the build derives the floor, and the two are compared:
 *
 *   declared weaker than the floor -> hard error, immediately.
 *   floor unmet because nothing is declared -> hard error, as of the commit
 *     that took the registry to 100%. It was reported as a count while the
 *     177 live consequential drafts predating `issuedAtRequirement` caught up,
 *     because failing the build for all of them at once would only have taught
 *     contributors to ignore the message. That backlog is gone, so the report
 *     is now a ratchet: a new consequential spec that says nothing about
 *     freshness fails, the same way `checkProofFloor` fails one that declares
 *     proof too weakly. There is no opt-out env var — a floor with an escape
 *     hatch is a warning wearing a different hat.
 *
 * `retired` specs are exempt from the *undeclared* case. §5.3 freezes a retired
 * specification's schema and prose at the moment of retirement, and declaring
 * REQUIRED on one would change which documents every consumer must reject for
 * a spec that is terminal and cannot take the MAJOR increment §5.2 would
 * demand for that change. They are counted and reported separately, the way the
 * error-code lints report their frozen populations: exempt, not debt. A retired
 * spec that *does* carry a declaration is still held to it — the check below
 * runs on every consequential spec — because that can only arrive by an edit.
 *
 * A non-consequential spec MAY still declare REQUIRED. The floor is a floor.
 */
function checkIssuedAtFloor(meta, rel, hasResponse) {
  const declared = resolveIssuedAtRequirement(meta);
  const consequential = isConsequential(meta);
  if (!consequential) return { consequential, unmet: false, frozen: false };

  const frozen = meta.status === 'retired' || meta.status === 'withdrawn';
  if (!declared.declared) return { consequential, unmet: !frozen, frozen };

  const variants = hasResponse ? ['request', 'response'] : ['request'];
  let unmet = false;
  for (const variant of variants) {
    if (declared[variant] !== 'REQUIRED') {
      unmet = true;
      fail(
        `${rel}/spec.md`,
        `issuedAtRequirement for the ${variant} variant is '${declared[variant]}' but this is a ` +
          `consequential Trust Task (sideEffects.level: ${meta.sideEffects?.level}, ` +
          `exposure.discloses: ${meta.exposure?.discloses}, ` +
          `exposure.actsAsSubject: ${meta.exposure?.actsAsSubject}). SPEC §7.3 item 17 makes ` +
          `issuedAt REQUIRED for such a specification — the duplicate-execution protection of ` +
          `§7.2 item 11 is implementable only over a window, and a document with no issuedAt ` +
          `cannot be placed in one. Declare REQUIRED, or correct the item 13/14 declarations if ` +
          `this task is not in fact consequential.`
      );
    }
  }
  return { consequential, unmet, frozen };
}

/*
 * SPEC §7.3 item 25: a specification MUST NOT declare `retryClass: none` unless
 * its side-effect class (item 13) is `none`. A repeat of a task that changes
 * something cannot be free, and a consumer reading `none` drops the
 * `idempotencyKey` that would have stopped the second execution. The enums
 * themselves are the meta-schema's.
 */
function checkRetryClass(meta, rel) {
  if (meta.retryClass === 'none' && meta.sideEffects?.level !== 'none') {
    fail(
      `${rel}/spec.md`,
      `retryClass is 'none' but sideEffects.level is '${meta.sideEffects?.level}'. SPEC §7.3 item 25 allows ` +
        `'none' only where sideEffects.level is 'none' — declare 'harmless' if a repeat changes nothing ` +
        `more, or 'duplicating' if it leaves a second artifact.`
    );
  }
}

/*
 * SPEC §7.3 item 20 — outcome evidence. The declaration is made by the spec
 * governing an exchange's *initiating* document and names a success response,
 * which may be another spec's (a session opened under one and completed by a
 * task on its thread under another). The build checks what front matter can
 * show: the declared response exists and meets items 20.1-20.3, retention is
 * `durable` (20.4, a SHOULD, so a warning), the initiating document is
 * addressed by a REQUIRED `recipient` on a non-bearer spec (check 4 of §4.9.4
 * identifies the responder by it), and each binding pointer (20.5) names a
 * member the relevant payload schema declares.
 *
 * The pointer check descends only as far as the schema is transparent: an
 * opaque object or a `$ref` ends it, and the pointer is accepted from there.
 * Whether the challenge form's issuer condition (20.5.2) holds is a property of
 * the spec's prose, not its front matter; the meta-schema requires the
 * rationale to say where it holds.
 */
function pointerDeclared(pointer, schema) {
  const segments = pointer.split('/').slice(2).map((t) => t.replace(/~1/g, '/').replace(/~0/g, '~'));
  let node = schema;
  for (const seg of segments) {
    if (!node || node.$ref || !node.properties) return true;
    if (!(seg in node.properties)) return node.additionalProperties !== false;
    node = node.properties[seg];
  }
  return true;
}

function checkOutcomeEvidence(specIndex) {
  let declared = 0;
  for (const { meta, schema, rel } of specIndex.values()) {
    const oe = meta.outcomeEvidence;
    if (!oe) continue;
    declared++;
    const loc = `${rel}/spec.md`;
    const m = /^https:\/\/trusttasks\.org\/spec\/(.+)\/(\d+\.\d+)#response$/.exec(oe.response);
    const target = m && specIndex.get(`${m[1]}@${m[2]}`);
    if (!target) {
      fail(loc, `outcomeEvidence.response '${oe.response}' names no specification in this registry (SPEC §7.3 item 20)`);
      continue;
    }
    const responseSchema = target.schema.$defs?.Response;
    if (!responseSchema) {
      fail(loc, `outcomeEvidence.response names ${target.rel}, which defines no success response payload (SPEC §7.3 item 20.1)`);
    }
    if (resolveProofRequirement(target.meta).response !== 'REQUIRED') {
      fail(loc, `outcomeEvidence.response names ${target.rel}, whose response proofRequirement is not REQUIRED (SPEC §7.3 item 20.2)`);
    }
    if (resolveIssuedAtRequirement(target.meta).response !== 'REQUIRED') {
      fail(loc, `outcomeEvidence.response names ${target.rel}, whose response issuedAtRequirement is not REQUIRED (SPEC §7.3 item 20.3)`);
    }
    if (target.meta.retention?.class !== 'durable') {
      warn(`${loc}: outcomeEvidence.response names ${target.rel}, whose retention class is not 'durable' — SPEC §7.3 item 20.4 says it SHOULD be`);
    }
    if (meta.bearer) {
      fail(loc, `a bearer specification cannot declare outcomeEvidence: its initiating document need not name a recipient, and §4.9.4 check 4 identifies the responder by it (SPEC §7.3 item 20)`);
    }
    const recipient = (meta.parties || []).find((p) => p?.member === 'recipient');
    if (!recipient || recipient.requirement !== 'REQUIRED') {
      fail(loc, `outcomeEvidence requires the initiating document to carry a REQUIRED recipient party (SPEC §7.3 item 20; §4.9.4 check 4)`);
    }
    const b = oe.binding;
    const requestSchema = schema.$defs?.Request ?? schema;
    const pointers = b.challenge
      ? [[b.challenge.initiating, requestSchema, rel], [b.challenge.response, responseSchema, target.rel]]
      : [[b.id, responseSchema, target.rel], [b.taskDigest, responseSchema, target.rel]];
    for (const [pointer, s, owner] of pointers) {
      if (s && !pointerDeclared(pointer, s)) {
        fail(loc, `outcomeEvidence binding pointer '${pointer}' names no member declared by ${owner}'s payload schema (SPEC §7.3 item 20.5)`);
      }
    }
  }
  console.log(`  Outcome evidence (§7.3 item 20): ${declared} spec(s) declare outcomeEvidence`);
}

/*
 * Every fragment a link into SPEC.md can land on: each heading's anchor under
 * the website's slug rule (with its `-2`, `-3` de-duplication), and each
 * explicit `<a id>` — the aliases scripts/generate-framework-spec.mjs emits so
 * that links written against an earlier numbering keep resolving. Headings
 * inside code fences are not headings.
 */
function specMdAnchors() {
  const anchors = new Set();
  const src = fs.readFileSync(path.join(ROOT, 'SPEC.md'), 'utf8');
  const slug = (t) =>
    t.replace(/<[^>]+>/g, '').replace(/&amp;/g, '').toLowerCase()
      .replace(/[^a-z0-9 \-]+/g, '').replace(/\s+/g, '-').replace(/-+/g, '-').replace(/^-+|-+$/g, '');
  let fence = false;
  for (const line of src.split('\n')) {
    if (/^\s*(```|~~~)/.test(line)) { fence = !fence; continue; }
    if (fence) continue;
    const h = /^#{2,6}\s+(.*)$/.exec(line);
    if (h) {
      const base = slug(h[1]);
      let id = base;
      for (let i = 2; anchors.has(id); i++) id = `${base}-${i}`;
      anchors.add(id);
    }
    for (const m of line.matchAll(/<a id="([^"]+)"><\/a>/g)) anchors.add(m[1]);
  }
  return anchors;
}

/*
 * `parties[].identifierScope: public` (framework 0.5.0) narrows the privacy
 * properties available to every producer of the task: it says the counterparty
 * must be able to recognise the same identifier it sees elsewhere, which
 * forecloses the pairwise identifiers that would otherwise stop documents of
 * this task being joined to that party's activity. The framework asks the
 * specification to justify that in prose rather than declare it and move on.
 *
 * The check is deliberately cheap and deliberately a warning: it asks only that
 * the body discuss the declaration at all, on the reasoning that a lint cannot
 * tell a justification from a sentence, but it can tell a justification from
 * silence — and silence is the failure mode the framework text is aimed at.
 */
function checkIdentifierScopeJustification(meta, body, rel) {
  const publicParties = (meta.parties || []).filter((p) => p?.identifierScope === 'public');
  if (!publicParties.length) return;
  if (/identifierScope|identifier scope/i.test(body)) return;
  warn(
    `${rel}/spec.md declares identifierScope: public on ${publicParties
      .map((p) => `'${p.role}'`)
      .join(', ')} but the prose never discusses it. Framework 0.5.0 asks a specification ` +
      `to justify a public identifier scope: say what the task needs a recognisable, ` +
      `reusable identifier for, and what a pairwise one would break. Add a paragraph — ` +
      `Security & Privacy → Correlation is the natural home.`
  );
}

/*
 * The §8.3 standard vocabulary, read off the newest published `trust-task-error`
 * payload schema rather than typed out here.
 *
 * The codes are *defined* by that schema's `code` enum — a document carrying a
 * code the declared version does not list will not validate — so the schema is
 * the only copy that cannot be wrong. A hard-coded list in this file would be a
 * fourth hand-maintained taxonomy of exactly the kind docs/DEVELOPMENT.md
 * ("Hand-maintained lists") exists to warn about: it would go stale the moment a
 * `trust-task-error/0.6` adds a code, and the staleness would present as a lint
 * that quietly stops catching one shadow rather than as a failure.
 *
 * "Newest" is the highest version directory under specs/trust-task-error/, by
 * numeric MAJOR then MINOR. Older versions are ignored on purpose: 0.1's frozen
 * snake_case vocabulary is a superseded spelling (see the exemption reasoning in
 * scripts/lib/error-code-casing.mjs), not part of the current set.
 */
let standardErrorCodesCache = null;
function standardErrorCodes() {
  if (standardErrorCodesCache) return standardErrorCodesCache;
  const dir = path.join(SPECS_DIR, 'trust-task-error');
  const versions = fs.existsSync(dir)
    ? fs
        .readdirSync(dir, { withFileTypes: true })
        .filter((e) => e.isDirectory() && /^\d+\.\d+$/.test(e.name))
        .map((e) => e.name)
        .sort((a, b) => {
          const [aM, am] = a.split('.').map(Number);
          const [bM, bm] = b.split('.').map(Number);
          return aM - bM || am - bm;
        })
    : [];
  const newest = versions[versions.length - 1];
  const codes = new Set();
  if (newest) {
    const schemaPath = path.join(dir, newest, 'payload.schema.json');
    if (fs.existsSync(schemaPath)) {
      try {
        const code = readJson(schemaPath)?.properties?.code;
        for (const branch of [code, ...(code?.anyOf || [])]) {
          for (const v of branch?.enum || []) if (typeof v === 'string') codes.add(v);
        }
      } catch (e) {
        fail(
          `trust-task-error/${newest}/payload.schema.json`,
          `could not be read to derive the §8.3 standard code set: ${e.message}`
        );
      }
    }
  }
  if (codes.size === 0) {
    // Never fail open. A lint that silently checks nothing is worse than one
    // that is loud about being unable to run.
    fail(
      'specs/trust-task-error',
      `no published version yields a §8.3 standard code enum from its ` +
        `payload.schema.json (looked at '${newest || 'nothing'}'). The §8.5 ` +
        `anti-shadowing check derives its vocabulary from that enum and cannot ` +
        `run without it.`
    );
  }
  standardErrorCodesCache = { codes, version: newest };
  return standardErrorCodesCache;
}

// Counters for the §8.5 anti-shadowing summary line, accumulated across specs.
const shadowLint = { declared: 0, conforming: 0, frozen: 0, frozenSpecs: new Set(), offending: 0 };

const freeTextLint = { bounded: 0, frozen: 0, frozenSpecs: new Set(), offending: 0 };

/**
 * SPEC §7.3 item 19 — a free-text member MUST declare a `maxLength`.
 *
 * A free-text member is the one place in a Trust Task document where the schema
 * constrains the shape and nothing constrains the content. It is where personal
 * data arrives in a task declaring it ingests none, where a secret arrives
 * pasted by someone asked for a reason, and where instructions addressed to a
 * downstream reader arrive in a field the specification took for a comment. It
 * is also unbounded wire cost: §10.2 puts the limit at the transport layer,
 * which is the right defence and the wrong place to pick the number, since one
 * figure there covers every task the consumer implements.
 *
 * The corpus was brought to zero violations by #296 and #301, which bounded 112
 * members. Nothing then stopped the next spec from reintroducing one, and the
 * count that gets quoted in a backlog is not a check. This is the ratchet, on
 * the same reasoning as `checkIssuedAtFloor`: a floor with no gate is a warning
 * wearing a different hat.
 *
 * Detection is by member NAME against the free-text vocabulary below, and only
 * for a string with no closed shape — a member carrying `enum`, `const`,
 * `format`, `pattern`, `$ref` or `contentEncoding` is constrained by that, not
 * free text. Naming rather than inferring is deliberate: `did`, `contextId` and
 * `cursor` are unbounded strings too, but bounding an identifier is §10.2's job
 * at the transport, and a lint that demanded `maxLength` on all 863 of them
 * would be ignored, which is how the last backlog got its size.
 *
 * `retired` specs are exempt. §5.3 freezes a retired specification's schema at
 * the moment of retirement, and adding `maxLength` narrows which documents
 * validate — a breaking change §5.2 would require a MAJOR increment for, on a
 * spec that is terminal and can take none. All 17 remaining unbounded members
 * sit in retired specs whose live successors already bound them
 * (`confirm/request/0.1` → `task-consent/request/0.1`, which bounds `note` at
 * 500 and `reason` at 1024). Counted and reported, never failed: exempt, not
 * debt.
 */
const FREE_TEXT_MEMBER =
  /^(note|notes|reason|rationale|description|message|comment|comments|summary|justification|text|body|remark|remarks|explanation|purpose|memo|label|caption|title)$/i;

function checkFreeTextBounds(meta, schema, rel) {
  const frozen = meta.status === 'retired' || meta.status === 'withdrawn';
  const offenders = [];

  const visit = (node, seenNodes) => {
    if (!node || typeof node !== 'object' || seenNodes.has(node)) return;
    seenNodes.add(node);
    for (const [name, prop] of Object.entries(node.properties || {})) {
      if (prop && typeof prop === 'object') {
        const type = prop.type;
        const isString = type === 'string' || (Array.isArray(type) && type.includes('string'));
        const closed = ['enum', 'const', 'format', 'pattern', '$ref', 'contentEncoding'].some(
          (k) => k in prop
        );
        if (isString && !closed && FREE_TEXT_MEMBER.test(name) && !('maxLength' in prop)) {
          offenders.push(name);
        }
        visit(prop, seenNodes);
      }
    }
    for (const key of ['items', 'additionalProperties', 'then', 'else', 'not']) {
      if (node[key] && typeof node[key] === 'object') visit(node[key], seenNodes);
    }
    for (const key of ['allOf', 'anyOf', 'oneOf', 'prefixItems']) {
      for (const sub of node[key] || []) visit(sub, seenNodes);
    }
    for (const sub of Object.values(node.$defs || node.definitions || {})) visit(sub, seenNodes);
  };
  visit(schema, new Set());

  if (!offenders.length) {
    freeTextLint.bounded++;
    return;
  }
  if (frozen) {
    freeTextLint.frozen += offenders.length;
    freeTextLint.frozenSpecs.add(rel);
    return;
  }
  freeTextLint.offending += offenders.length;
  const list = [...new Set(offenders)].map((n) => `'${n}'`).join(', ');
  fail(
    `${rel}/payload.schema.json`,
    `free-text member(s) ${list} declare no 'maxLength'. SPEC §7.3 item 19 ` +
      `requires one on any free-text member, because it is the only place in a ` +
      `document where the schema fixes the shape and nothing fixes the content ` +
      `— so it is where personal data reaches a task declaring it ingests none, ` +
      `where a pasted secret arrives, and where text addressed to a downstream ` +
      `reader arrives in a field this spec took for a comment. It is also ` +
      `unbounded wire cost; §10.2's transport limit is the right defence but ` +
      `the wrong place to pick this number. Add a 'maxLength', and prefer ` +
      `making the member OPTIONAL. 'task-consent/request/0.1' is the pattern: ` +
      `'note' bounded at 500, optional, attributed to its author on every ` +
      `surface, declared explicitly untrusted. Where the value carries meaning ` +
      `an enumeration should carry, prefer a closed 'enum' plus one bounded ` +
      `optional note.`
  );
}

/*
 * A `knownImplementations` entry's `role` (the `{ url, role, name }` form) is
 * shown beside its link on the spec page, so a reader can tell a Holder from a
 * Verifier. The meta-schema can only bound it as a string; whether it names one
 * of this specification's `parties` needs the front matter. A typo would put a
 * party on the page that the specification does not define, so it fails.
 */
function checkKnownImplementationRoles(meta, rel) {
  const roles = new Set((meta.parties || []).map((p) => p?.role).filter(Boolean));
  for (const entry of meta.knownImplementations || []) {
    if (!entry || typeof entry !== 'object' || entry.role === undefined) continue;
    if (entry.role === 'both' || roles.has(entry.role)) continue;
    fail(
      `${rel}/spec.md`,
      `knownImplementations entry ${entry.url} has role '${entry.role}', which names none of ` +
        `this specification's parties (${[...roles].map((r) => `'${r}'`).join(', ') || 'none declared'}) ` +
        `and is not 'both'. Use a party's \`role\` exactly as \`parties\` spells it.`
    );
  }
}

function checkErrorCodeNamespaces(meta, rel) {
  const slug = meta.slug;
  if (typeof slug !== 'string') return;

  // The emitting slug plus each proper path prefix of it.
  const segments = slug.split('/');
  const permitted = new Set(
    segments.map((_, i) => segments.slice(0, i + 1).join('/'))
  );

  const { codes: standard, version: errorSpecVersion } = standardErrorCodes();

  for (const entry of meta.errorCodes || []) {
    const code = entry?.code;
    if (typeof code !== 'string') continue;
    const colon = code.lastIndexOf(':');
    if (colon < 0) continue; // grammar failure — the meta schema reports it
    const namespace = code.slice(0, colon);
    const local = code.slice(colon + 1);
    shadowLint.declared++;

    // ── SPEC §8.5, final sentence of the namespacing paragraph ──────────────
    // "Extended codes MUST NOT shadow any code listed in §8.3."
    //
    // The namespace rule above asks *where* a code may be rooted; this asks
    // whether the local part is a name the framework has already taken. A
    // declaration like `audit/verify:permissionDenied` passes the first test and
    // still breaks interoperability in both directions: a consumer switching on
    // the standard `permissionDenied` never matches it, and §8.5's fallback
    // rule maps the unrecognized extended code to `taskFailed` — a strictly
    // worse signal than the standard code it duplicates. The fix is to delete
    // the declaration and emit the standard code, which every conforming
    // consumer already recognizes (§8.3); it is never to re-case or re-spell it.
    if (standard.has(local)) {
      // Frozen by §5.3 — a retired spec's declarations are kept so already-issued
      // documents stay verifiable, and `retired` is terminal, so there is no
      // conforming version increment in which to correct one. Counted, never
      // failed, on the same reasoning as the two casing lints.
      if (meta.status === 'retired' || meta.status === 'withdrawn') {
        shadowLint.frozen++;
        shadowLint.frozenSpecs.add(rel);
        continue;
      }
      shadowLint.offending++;
      fail(
        `${rel}/spec.md`,
        `errorCodes['${code}'] has a local part '${local}' that shadows the ` +
          `framework standard code '${local}' (SPEC §8.3, as published by ` +
          `trust-task-error/${errorSpecVersion}). SPEC §8.5 states that extended ` +
          `codes MUST NOT shadow any code listed in §8.3. Delete the declaration ` +
          `and emit the bare '${local}' instead — every conforming consumer ` +
          `already recognizes it (§8.3), whereas the namespaced duplicate is an ` +
          `unrecognized extended code that §8.5 tells a consumer to degrade to ` +
          `'taskFailed'. Do not re-case or re-spell the local part: the problem ` +
          `is the duplicate name, not its spelling. Leaving errorCodes empty is ` +
          `fine — 'errorCodes: []' is what a spec with no task-specific codes ` +
          `declares. At draft status §5.2 requires this fix in place, ` +
          `errata-style, with no new version.`
      );
      continue;
    }
    shadowLint.conforming++;

    if (permitted.has(namespace)) continue;

    fail(
      `${rel}/spec.md`,
      `errorCodes['${code}'] is namespaced '${namespace}', which is neither this ` +
        `specification's slug nor a path prefix of it. SPEC §8.5 permits only ` +
        `'${slug}' or a family namespace (${[...permitted]
          .filter((p) => p !== slug)
          .map((p) => `'${p}'`)
          .join(', ') || 'none available for a single-segment slug'}). ` +
        `A code namespaced under an unrelated slug is unreachable from ` +
        `Payload::extended_code, which derives the namespace from TYPE_URI, so ` +
        `the registry and the generated libraries would disagree silently.`
    );
  }
}

/*
 * Validate every example Trust Task document in the repo against the framework
 * envelope schema for its declared target framework version.
 *
 * Two things make this worth doing. The envelope schemas were authored after
 * 285 specs had already been published against framework 0.1 and 0.2, so they
 * describe versions that were previously defined only in §4.2 prose — this is
 * what demonstrates they are faithful to what shipped rather than a retroactive
 * tightening. And an example document is the thing implementers copy: a wrong
 * one is a bug that propagates, and nothing checked them before.
 *
 * Only blocks that parse as JSON *and* look like an envelope (a `type` plus a
 * `payload`) are considered. Specs legitimately include illustrative fragments
 * that are not valid JSON — `bindings/tsp/0.1` shows envelope shape using a
 * `/* … *​/` comment — so unparseable blocks are counted and warned about
 * rather than failed, which would punish a deliberate ellipsis.
 */
function checkExampleDocuments() {
  const ajv = new Ajv({ allErrors: true, strict: false });
  addFormats(ajv);
  const validators = new Map();
  // Derived from disk, never hand-listed: a hard-coded list silently stops
  // covering the newest framework version the moment one lands, and the skip
  // below is indistinguishable from a clean pass. That is exactly how every
  // framework 0.4 example went unvalidated (#254).
  const frameworkDir = path.join(SPECS_DIR, '_framework');
  const frameworkVersions = fs.existsSync(frameworkDir)
    ? fs
        .readdirSync(frameworkDir, { withFileTypes: true })
        .filter((e) => e.isDirectory())
        .map((e) => e.name)
        .sort()
    : [];
  for (const version of frameworkVersions) {
    const p = path.join(frameworkDir, version, 'trust-task.schema.json');
    if (!fs.existsSync(p)) continue;
    // A `.0` release lives under MAJOR.MINOR (see frameworkEnvelopeKey), so a
    // directory named `M.N.0` would be a second copy of it.
    if (!/^\d+\.\d+$/.test(version) && !/^\d+\.\d+\.[1-9]\d*$/.test(version)) {
      fail(`_framework/${version}/`, `framework directory must be MAJOR.MINOR (for a .0 release) or MAJOR.MINOR.PATCH with PATCH > 0`);
    }
    // Its $id is the framework's Type URI: three-part from 0.4.0, the release
    // that adopted the §5.1.1 rule; two-part for 0.1–0.3, published before it.
    // Either way the two-part URI is still served, as an alias of `.0`.
    const threePartVersion = /^\d+\.\d+$/.test(version) ? `${version}.0` : version;
    const [vMaj, vMin] = version.split('.').map(Number);
    const [tMaj, tMin] = FIRST_THREE_PART_TYPE_URI;
    const underRule = vMaj > tMaj || (vMaj === tMaj && vMin >= tMin);
    const expectedId = `https://trusttasks.org/spec/trust-task/${underRule ? threePartVersion : version}`;
    const envelopeId = readJson(p).$id;
    if (envelopeId !== expectedId) {
      fail(`_framework/${version}/trust-task.schema.json`, `$id is '${envelopeId}', expected '${expectedId}' (SPEC §5.1.1)`);
    }
    try {
      validators.set(version, ajv.compile(readJson(p)));
    } catch (e) {
      fail(`_framework/${version}/trust-task.schema.json`, `invalid envelope schema: ${e.message}`);
    }
  }
  if (validators.size === 0) return;

  // A document's envelope version is the *target framework version* of the spec
  // whose slug the document's `type` names (§7.2 item 1) — not the version in
  // the type URI, which identifies the task specification.
  const targetByTypePrefix = new Map();
  for (const { slug, version, specPath } of discoverSpecs()) {
    const { data } = splitFrontMatter(fs.readFileSync(specPath, 'utf8'));
    if (data?.targetFrameworkVersion) {
      targetByTypePrefix.set(
        `https://trusttasks.org/spec/${slug}/${version}`,
        frameworkEnvelopeKey(data.targetFrameworkVersion)
      );
    }
  }

  const sources = [path.join(ROOT, 'SPEC.md')];
  for (const base of [SPECS_DIR, path.join(ROOT, 'bindings')]) {
    if (!fs.existsSync(base)) continue;
    const walkMd = (dir) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walkMd(full);
        else if (entry.name === 'spec.md') sources.push(full);
      }
    };
    walkMd(base);
  }

  let checked = 0;
  let unparseable = 0;
  const unvalidatedTargets = new Map();
  for (const file of sources) {
    const rel = path.relative(ROOT, file);
    const src = fs.readFileSync(file, 'utf8');
    for (const match of src.matchAll(/```json\n([\s\S]*?)```/g)) {
      // Examples inside a blockquote carry a "> " prefix on every line.
      const raw = match[1].split('\n').map((l) => l.replace(/^>\s?/, '')).join('\n');
      let doc;
      try {
        doc = JSON.parse(raw);
      } catch {
        unparseable++;
        continue;
      }
      if (!doc || typeof doc !== 'object' || Array.isArray(doc)) continue;
      if (typeof doc.type !== 'string' || !doc.type.startsWith('https://trusttasks.org/spec/')) continue;
      if (!('payload' in doc)) continue;

      const bare = doc.type.split('#')[0];
      // SPEC.md is the current framework's own text: its examples illustrate
      // the current envelope (a proof set, say) whatever framework version the
      // task they borrow for a type targets. A spec's examples follow its target.
      const target = file === sources[0]
        ? frameworkEnvelopeKey(CURRENT_FRAMEWORK_VERSION)
        : targetByTypePrefix.get(bare) ?? '0.2';
      const validate = validators.get(target);
      if (!validate) {
        // Visible, not silent: a target with no compiled envelope schema means
        // those documents go unchecked, which must not read as "validated fine".
        unvalidatedTargets.set(target, (unvalidatedTargets.get(target) ?? 0) + 1);
        continue;
      }

      checked++;
      if (!validate(doc)) {
        const why = (validate.errors || [])
          .map((e) => `${e.instancePath || '/'} ${e.message}`)
          .join('; ');
        fail(rel, `example document (type ${doc.type}) fails the framework ${target} envelope schema: ${why}`);
      }
    }
  }
  if (unparseable > 0) {
    warn(`${unparseable} fenced JSON block(s) did not parse and were skipped — expected for illustrative fragments, but check none is a malformed example`);
  }
  for (const [target, count] of [...unvalidatedTargets].sort()) {
    warn(
      `${count} example document(s) target framework ${target}, for which no envelope schema ` +
        `compiled — add specs/_framework/${target}/trust-task.schema.json, or correct the ` +
        `targetFrameworkVersion that names it. These documents were NOT validated`
    );
  }
  console.log(`  validated ${checked} example documents against the framework envelope schema`);
}

/*
 * The `specs/_framework/` directory holding the envelope for a declared target
 * framework version (SPEC §5.1.1).
 *
 * The framework is versioned MAJOR.MINOR.PATCH. A two-part `M.N` — what every
 * specification published before that rule declares — resolves as `M.N.0`, and
 * a `.0` release is stored once, under `M.N`, which is also the two-part alias
 * the registry serves it at. A later PATCH is a different envelope stored under
 * its full version, and is never substituted: §5.1.1 forbids validating against
 * a PATCH other than the one targeted, which is what truncating to MAJOR.MINOR
 * used to do. A PATCH with no directory therefore lands in the "no envelope
 * schema compiled" failure below, rather than being validated against its `.0`.
 * CloudFront applies the same mapping to the Type URI
 * (infra/cloudfront/type-uri-negotiation.js).
 */
function frameworkEnvelopeKey(v) {
  const m = /^(\d+)\.(\d+)(?:\.(\d+))?$/.exec(String(v));
  if (!m) return String(v);
  return m[3] === undefined || m[3] === '0' ? `${m[1]}.${m[2]}` : `${m[1]}.${m[2]}.${m[3]}`;
}

/*
 * SPEC §5.1.1, adopted in framework 0.4.0: releases are written
 * MAJOR.MINOR.PATCH, and "a specification published or re-issued from this
 * version onward MUST declare the three-part form". 0.5.0 is the first release
 * made after the rule, so a two-part value naming 0.5 or later cannot be a
 * pre-rule declaration. Two-part values naming 0.1–0.4 may be, and the rule keeps
 * them conformant (they resolve as `M.N.0`). A retired specification is frozen
 * (§5.3) and is not asked to change.
 */
const FIRST_THREE_PART_FRAMEWORK = [0, 5];
// The release that adopted the rule: its Type URI, and every later one's, is
// three-part (0.4.0's changelog: "this document's Type URI becomes …/0.4.0").
const FIRST_THREE_PART_TYPE_URI = [0, 4];
function twoPartAfterRule(v) {
  const m = /^(\d+)\.(\d+)$/.exec(String(v));
  if (!m) return false;
  const [maj, min] = [Number(m[1]), Number(m[2])];
  const [fMaj, fMin] = FIRST_THREE_PART_FRAMEWORK;
  return maj > fMaj || (maj === fMaj && min >= fMin);
}
function checkTargetFrameworkForm(v, rel, status) {
  if (twoPartAfterRule(v) && status !== 'retired' && status !== 'withdrawn') {
    fail(
      rel,
      `targetFrameworkVersion "${v}" is two-part, but framework ${v} postdates the three-part rule of ` +
        `SPEC §5.1.1 — declare "${v}.0"`
    );
    return;
  }
  // The declared release must exist: a consumer selects the envelope schema by
  // it (§7.2 item 1), and a PATCH is never substituted for another, so a target
  // with no envelope here is one no consumer can validate against.
  const key = frameworkEnvelopeKey(v);
  if (v !== undefined && !fs.existsSync(path.join(SPECS_DIR, '_framework', key, 'trust-task.schema.json'))) {
    fail(rel, `targetFrameworkVersion "${v}" names no published framework release — no specs/_framework/${key}/trust-task.schema.json`);
  }
}

/** Whether a schema states how unrecognized members are treated (§7.3 item 7.4). */
function declaresClosure(schema) {
  return 'additionalProperties' in schema || 'unevaluatedProperties' in schema;
}

/** Every subschema of `schema` that is an object closed by
 *  `additionalProperties: false` and carries a `required` list, as
 *  `[jsonPointer, subschema]`. Only `additionalProperties: false` qualifies:
 *  under `unevaluatedProperties` an `allOf` branch may supply the member.
 *  Instance-valued keywords (`const`, `enum`, `default`, `examples`) are data,
 *  not schemas, and are not descended into. */
function closedObjectSubschemas(schema) {
  const out = [];
  const DATA = new Set(['const', 'enum', 'default', 'examples']);
  const walk = (s, ptr) => {
    if (!s || typeof s !== 'object') return;
    if (Array.isArray(s)) {
      s.forEach((x, i) => walk(x, `${ptr}/${i}`));
      return;
    }
    if (Array.isArray(s.required) && s.additionalProperties === false) out.push([ptr, s]);
    for (const [k, v] of Object.entries(s)) {
      if (!DATA.has(k)) walk(v, `${ptr}/${k}`);
    }
  };
  walk(schema, '#');
  return out;
}

/* A code generator's keyword (`tsType`, `tsEnumNames`) is not JSON Schema, and
 * the TypeScript generators would write its value into a module as source. The
 * generators add `tsType` themselves; a schema never carries one. */
function checkGeneratorKeywords(schema, rel) {
  for (const { pointer, keyword } of findGeneratorKeywords(schema)) {
    fail(rel, `${pointer}: \`${keyword}\` is a code-generator keyword, not JSON Schema — remove it`);
  }
}

function checkPayloadSchema(slug, version, dir) {
  const schemaPath = path.join(dir, 'payload.schema.json');
  if (!fs.existsSync(schemaPath)) {
    fail(`${slug}/${version}`, 'missing payload.schema.json');
    return null;
  }
  let schema;
  try {
    schema = readJson(schemaPath);
  } catch (e) {
    fail(`${slug}/${version}/payload.schema.json`, `invalid JSON: ${e.message}`);
    return null;
  }
  const expectedId = `https://trusttasks.org/spec/${slug}/${version}`;
  if (schema.$id !== expectedId) {
    fail(`${slug}/${version}/payload.schema.json`, `$id must be ${expectedId} (got ${schema.$id ?? 'undefined'})`);
  }
  if (schema.$schema !== 'https://json-schema.org/draft/2020-12/schema') {
    fail(`${slug}/${version}/payload.schema.json`, `$schema must be JSON Schema 2020-12`);
  }
  checkGeneratorKeywords(schema, `${slug}/${version}/payload.schema.json`);
  // §7.3 item 7.4 asks a schema to say how unrecognized members are treated.
  // `unevaluatedProperties` satisfies that as squarely as `additionalProperties`
  // and is the only one that composes: a schema built by `allOf` over a shared
  // definition cannot use `additionalProperties`, because it is evaluated
  // per-subschema against the whole instance and rejects the members the outer
  // schema declares.
  if (!declaresClosure(schema)) {
    warn(`${slug}/${version}/payload.schema.json: no additionalProperties or unevaluatedProperties declared (SPEC §7.3 item 7.4 requires explicit handling)`);
  }
  // SPEC §7.3 item 7.6: if a response sub-schema exists, it MUST live in $defs.Response
  // and declare $anchor: "response".
  const respDef = schema.$defs && schema.$defs.Response;
  if (respDef) {
    if (respDef.$anchor !== 'response') {
      fail(`${slug}/${version}/payload.schema.json`, `$defs.Response must declare $anchor: "response" (got ${JSON.stringify(respDef.$anchor)})`);
    }
    if (!declaresClosure(respDef)) {
      warn(`${slug}/${version}/payload.schema.json: $defs.Response declares neither additionalProperties nor unevaluatedProperties`);
    }
  }
  // A closed object whose `required` names a member it does not declare can
  // never validate: the member must be present, and `additionalProperties:
  // false` forbids it. `provision/integration/0.3` shipped exactly that — a
  // rename to `digestMultibase` that left `digest` behind in `required` — and
  // nothing caught it, because every existing check looks at one keyword at a
  // time. The codegen then made it worse, emitting a required, untyped
  // `digest: serde_json::Value` from a `required` entry with no schema to read.
  //
  // Every subschema is walked, not just the root and `$defs.Response`:
  // `git-ns/activity/list/0.1` shipped `$defs.ActivityItem` requiring `source`
  // with no `source` property, which the root-and-Response check could not see
  // even though `Response.items` reaches it — every conforming response was
  // unsatisfiable, and the codegen again emitted an untyped
  // `source: serde_json::Value`.
  for (const [ptr, sub] of closedObjectSubschemas(schema)) {
    const declared = new Set(Object.keys(sub.properties || {}));
    for (const name of sub.required) {
      if (!declared.has(name)) {
        fail(
          `${slug}/${version}/payload.schema.json`,
          `${ptr}: required names \`${name}\`, which is not in \`properties\`, and ` +
            `additionalProperties is false — no document can satisfy this schema`,
        );
      }
    }
  }
  // Belt-and-braces: nothing other than Response/Request/well-known $defs should declare a `response` anchor.
  for (const [k, v] of Object.entries(schema.$defs || {})) {
    if (k === 'Response') continue;
    if (v && v.$anchor === 'response') {
      fail(`${slug}/${version}/payload.schema.json`, `only $defs.Response may use $anchor: "response" (found on $defs.${k})`);
    }
  }
  return schema;
}

/* Merge frontmatter `methodExtensions` declarations into the task's `uses`
 * list. These are out-of-band — they don't appear as $refs in the payload
 * schema, but they're how producers learn which method-specific shapes belong
 * inside `ext` when the payload's method discriminator matches. */
function applyMethodExtensions(meta, slug, version, uses, sharedBySlug) {
  const decls = meta.methodExtensions || [];
  const out = uses.slice();
  for (const decl of decls) {
    const target = sharedBySlug.get(decl.schema);
    if (!target) {
      fail(`${slug}/${version}/spec.md`, `methodExtensions[].schema '${decl.schema}' does not resolve to a discovered shared schema`);
      continue;
    }
    // Method extensions are tracked with `via: "methodExtension"` so the
    // website can render them in their own group rather than mixed with
    // payload-schema $ref dependencies.
    out.push({
      schemaSlug: target.slug,
      def: null,
      occurrences: 1,
      via: 'methodExtension',
      method: decl.method,
      requirement: decl.requirement || 'OPTIONAL'
    });
  }
  return out;
}

/* ---------- Derived front matter: authors, keywords ----------
 *
 * Both were `required`, and both had stopped carrying information. `authors`
 * was byte-identical in 345 of 349 specs; 46% of declared keywords were
 * literally a slug segment or the spec's own category. A required field whose
 * value is the same everywhere is not metadata, it is a toll — every author
 * pays it and no reader learns anything.
 *
 * So they became OPTIONAL in the meta-schema and are derived when omitted. The
 * derivation has to be good enough that omitting is the *right* default rather
 * than the lazy one, which means it has to reach the same answer a
 * conscientious author would have typed:
 *
 *   authors  — from the spec folder's git history, which is who actually
 *              wrote it. (This used to come from CODEOWNERS first, but that
 *              file names one maintainer for nearly every family, so most
 *              specs were credited to the reviewer of record rather than to
 *              their authors — #1144.)
 *   keywords — from the slug's own segments plus the category, which is exactly
 *              what 46% of hand-written keyword lists already were.
 *
 * A spec that declares either wins outright: the derivation exists to remove
 * ceremony, not to overrule an author who has something real to say.
 */

function gitAuthorsFor(dirRel) {
  // Newest first, each once — from the same single pass as the dates.
  const authors = specHistory().get(gitKey(dirRel))?.authors;
  // A bot (the withdrawal batch, Dependabot) is not an author.
  return authors ? [...authors].map((s) => s.trim()).filter((s) => s && !/\[bot\]$/.test(s)) : [];
}

function deriveAuthors(meta, entry) {
  if (Array.isArray(meta.authors) && meta.authors.length) {
    return { authors: meta.authors, source: 'declared' };
  }
  const fromGit = gitAuthorsFor(path.relative(ROOT, entry.dir));
  if (fromGit.length) return { authors: fromGit, source: 'git' };
  // Never empty: TT_STATS iterates authors unconditionally, and a spec with no
  // attribution at all should read as the working group's rather than as a gap.
  return { authors: ['Trust Tasks Task Force'], source: 'fallback' };
}

function deriveKeywords(meta) {
  if (Array.isArray(meta.keywords) && meta.keywords.length) {
    return { keywords: meta.keywords, source: 'declared' };
  }
  const fromSlug = String(meta.slug || '').split('/').flatMap((seg) => seg.split('-'));
  const derived = [...new Set([...fromSlug, meta.category].filter(Boolean))];
  return { keywords: derived.length ? derived : [meta.slug], source: 'slug+category' };
}

function buildTask(entry, meta, schema, uses) {
  const hasResponse = !!(schema && schema.$defs && schema.$defs.Response);
  const { authors, source: authorsSource } = deriveAuthors(meta, entry);
  const { keywords, source: keywordsSource } = deriveKeywords(meta);
  return {
    id: meta.slug,
    slug: meta.slug,
    title: meta.title,
    summary: meta.summary,
    category: meta.category,
    keywords,
    // Which way each of these was arrived at, so a reader (and a future audit
    // of this decision) can tell an author's deliberate choice from the
    // build's default without diffing the front matter.
    keywordsSource,
    status: meta.status,
    version: meta.version,
    targetFrameworkVersion: meta.targetFrameworkVersion,
    created: firstAdded(path.relative(ROOT, entry.dir)),
    updated: lastModified(path.relative(ROOT, entry.dir)),
    authors,
    authorsSource,
    parties: meta.parties.map((p) => p.role),
    partiesDetail: meta.parties,
    proofRequirement: meta.proofRequirement,
    // §7.3 item 17. Absent where the spec has not declared one, which is not
    // the same as declaring the §4.2 baseline — see resolveIssuedAtRequirement.
    issuedAtRequirement: meta.issuedAtRequirement,
    sideEffects: meta.sideEffects || null,
    // Framework 0.5.0's third descriptive dimension. Carried even when absent
    // (as null) for the same reason knownImplementations is: a reader needs to
    // tell "not declared" from "declared transient", and a field that only
    // appears when set makes those look alike to a machine consumer.
    retention: meta.retention || null,
    // Framework 0.8.0, §7.3 items 24 and 25. Null when undeclared; a consumer
    // then reads `synchronous` and `duplicating`.
    delivery: meta.delivery || null,
    retryClass: meta.retryClass || null,
    exposure: meta.exposure || null,
    consequences: meta.consequences || [],
    subjectPath: meta.subjectPath || null,
    errorCodes: meta.errorCodes || [],
    // Adoption / lifecycle signals. These live in front matter and were, until
    // now, invisible to every registry reader — which defeated the point of
    // declaring them: `knownImplementations` exists to separate adoption from
    // aspiration, and `wireCompatibleWith` exists to tell an implementer it can
    // dual-accept a predecessor version. Both have to reach the page to work.
    knownImplementations: meta.knownImplementations || [],
    // SPEC §7.3 items 20 and 21: declared (checked above) but, until now, shown
    // to nobody. Null when absent, which the page reports as such.
    outcomeEvidence: meta.outcomeEvidence || null,
    maxDocumentBytes: meta.maxDocumentBytes || null,
    wireCompatibleWith: meta.wireCompatibleWith || null,
    extends: meta.extends || null,
    // SPEC §9.4 Carried Protocols, §7.3 item 23: the external protocol and
    // operation this specification carries, or null.
    carries: meta.carries || null,
    supersededBy: meta.supersededBy || null,
    jsonLdContext: !!meta.jsonLdContext,
    hasResponse,
    schema,
    related: meta.related || [],
    uses: uses || [],
    prosePath: `/specs/${meta.slug}/${meta.version}/spec.md`,
    schemaPath: `/specs/${meta.slug}/${meta.version}/payload.schema.json`
  };
}

function copyDirSync(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dst, entry.name);
    if (entry.isDirectory()) copyDirSync(s, d);
    else fs.copyFileSync(s, d);
  }
}

/* The page's registry index and the per-version detail it fetches (#1145).
 *
 * tasks.generated.js used to carry every version's whole record — schema,
 * error codes, classification rationales — so every visit, including a deep
 * link to one spec, downloaded ~10 MB to draw a list. It now carries only
 * what the list views, nav, filters, search, counts and the spec page's
 * header read (INDEX_FIELDS), and the spec page fetches the rest of one
 * version's record from /specs/<slug>/<M.N>/detail.json, which emitDetails()
 * writes beside that version's spec.md and payload.schema.json. Shared schemas
 * likewise: the index keeps the catalogue (no `schema`) and a reference
 * count, and /schema/<slug> fetches `detailPath` — the schema and the
 * specifications that use it.
 *
 * A field the page reads without fetching must be in INDEX_FIELDS; the
 * website test renders every route against this index to catch one that is
 * not.
 *
 * The generated files are written minified and without a build timestamp:
 * minified to keep them small, and timestamp-free so that an unchanged
 * registry produces byte-identical output and a nightly deploy hands caches
 * nothing new to fetch (#1148). */
const INDEX_FIELDS = [
  'id', 'slug', 'title', 'summary', 'category', 'keywords', 'status', 'version',
  'created', 'updated', 'lifecycle',
];
const SHARED_INDEX_FIELDS = ['slug', 'schemaId', 'title', 'description', 'kind', 'family', 'sourcePath', 'defs'];

function pickFields(obj, fields) {
  const out = {};
  for (const k of fields) if (obj[k] !== undefined) out[k] = obj[k];
  return out;
}

/* Where a version's full record is published. The page derives the same path
 * (specDetailPath in pages.jsx). */
function taskDetailPath(t) {
  return `/specs/${t.slug}/${t.version}/detail.json`;
}
/* A shared schema's: beside the schema file, `<name>.detail.json` — never
 * `*.schema.json`, which deploy.yml serves as application/schema+json. */
function sharedDetailPath(r) {
  return r.sourcePath.replace(/(\.schema)?\.json$/, '') + '.detail.json';
}

/* For each shared schema, which tasks reference it — the same via/method
 * metadata as the forward `uses` entries, so the schema page can show whether
 * each usage is a structural $ref or a front-matter method extension. Tasks
 * in the registry's sort order. */
function sharedUsedBy(tasks) {
  const idx = new Map();
  for (const t of tasks) {
    for (const u of t.uses || []) {
      if (!idx.has(u.schemaSlug)) idx.set(u.schemaSlug, []);
      idx.get(u.schemaSlug).push({
        slug: t.slug, version: t.version, title: t.title, status: t.status,
        def: u.def, via: u.via || 'ref', method: u.method || null, requirement: u.requirement || null
      });
    }
  }
  return idx;
}

/* The home page's counters. Distinct Trust Tasks (one per slug — the latest
 * live version, by routes.js `latestPerSlug`, the page's own rule), not how
 * many versions exist, so coexisting 0.1/0.2 don't inflate. Computed here
 * because `authors` is not in the index; `categories` is counted on the page,
 * from data.js. */
function registryStats(tasks) {
  const latest = loadSiteRoutes().latestPerSlug(tasks);
  const byStatus = {};
  const orgs = new Set();
  for (const t of latest) {
    byStatus[t.status] = (byStatus[t.status] || 0) + 1;
    for (const a of t.authors) orgs.add(a);
  }
  const newest = latest.length ? latest.reduce((a, b) => (a.updated > b.updated ? a : b)) : null;
  return {
    total: latest.length,
    byStatus,
    orgs: orgs.size,
    latest: newest ? newest.updated : null,
    latestTitle: newest ? newest.title : null
  };
}

function emitTasks(tasks, shared) {
  const out = path.join(WEBSITE_DIR, 'assets', 'tasks.generated.js');
  const usedBy = sharedUsedBy(tasks);
  const index = tasks.map((t) => pickFields(t, INDEX_FIELDS));
  const sharedIndex = shared.map((r) => ({
    ...pickFields(r, SHARED_INDEX_FIELDS),
    usedByCount: (usedBy.get(r.slug) || []).length,
    detailPath: sharedDetailPath(r)
  }));
  const body = [
    '/* AUTO-GENERATED by scripts/build-registry.mjs — do not edit by hand.',
    ' * Source of truth: specs/<slug>/<version>/spec.md',
    ' * The registry index only: the spec and schema pages fetch each entry\'s',
    ' * full record (/specs/<slug>/<M.N>/detail.json) on demand (#1145).',
    ' */',
    'window.TT_TASKS = ' + JSON.stringify(index) + ';',
    'window.TT_SHARED = ' + JSON.stringify(sharedIndex) + ';',
    'window.TT_STATS = Object.assign(' + JSON.stringify(registryStats(tasks)) +
      ', { categories: (window.TT_CATEGORIES || []).length });',
    ''
  ].join('\n');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, body);
  console.log(`  wrote ${path.relative(ROOT, out)} (${(Buffer.byteLength(body) / 1e3).toFixed(0)} KB; the registry index)`);
}

/* Each version's full record, and each shared schema's schema and users, as
 * the files the page fetches on demand. Run after syncWebsiteSpecs, which
 * recreates website/specs/. */
function emitDetails(tasks, shared) {
  let bytes = 0;
  const write = (servedPath, value) => {
    const body = JSON.stringify(value);
    bytes += Buffer.byteLength(body);
    fs.writeFileSync(path.join(WEBSITE_DIR, servedPath), body);
  };
  for (const t of tasks) write(taskDetailPath(t), t);
  const usedBy = sharedUsedBy(tasks);
  for (const r of shared) write(sharedDetailPath(r), { slug: r.slug, schema: r.schema, usedBy: usedBy.get(r.slug) || [] });
  console.log(`  wrote ${tasks.length + shared.length} detail.json files under website/specs/ (${(bytes / 1e6).toFixed(1)} MB in all, fetched one at a time)`);
}

// CloudFront compresses on the fly only objects of at most 10,000,000 bytes.
// registry.json is stored uncompressed — machine consumers fetch it, and not
// every client decodes a Content-Encoding it did not ask for — so it relies on
// that on-the-fly compression. Warn well before it outgrows the limit.
const CLOUDFRONT_COMPRESS_LIMIT = 10_000_000;

// Plain-JSON registry for non-browser consumers (the VTA policy engine, the
// browser-extension / mobile consent surfaces). The same records as the
// per-version detail.json files, in one document, each with a stable `typeUri`, so a
// consumer can key on the Type URI and read sideEffects / exposure / subjectPath
// without evaluating a `window.*` assignment. Served at
// https://trusttasks.org/registry.json.
//
// `updated` is the date of the most recent specification change. It replaced a
// build timestamp (`generatedAt`), which made every nightly build a new file.
function emitRegistryJson(tasks) {
  const out = path.join(WEBSITE_DIR, 'registry.json');
  const entries = tasks.map((t) => ({
    typeUri: `https://trusttasks.org/spec/${t.slug}/${t.version}`,
    ...t
  }));
  const updated = tasks.reduce((a, t) => (t.updated && t.updated > a ? t.updated : a), '');
  const doc = {
    metaSchema: 'https://trusttasks.org/internal/spec-meta/2.0',
    updated: updated || null,
    tasks: entries
  };
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const body = JSON.stringify(doc);
  fs.writeFileSync(out, body);
  const bytes = Buffer.byteLength(body);
  console.log(`  wrote ${path.relative(ROOT, out)} (${(bytes / 1e6).toFixed(1)} MB)`);
  if (bytes > CLOUDFRONT_COMPRESS_LIMIT * 0.9) {
    warn(
      `registry.json is ${bytes} bytes, near or over CloudFront's ${CLOUDFRONT_COMPRESS_LIMIT}-byte limit for ` +
        `on-the-fly compression; past it the file is served uncompressed (#1145). Slim it, or pre-compress it in deploy.yml.`
    );
  }
}

/* robots.txt and sitemap.xml (#1150). The sitemap names every page a crawler
 * should index: the static routes, every specification version that is not
 * withdrawn, and every binding, shared schema and ceremony definition. Both are
 * root files, so the CloudFront function's ROOT_FILES must list them — or they
 * are answered with the SPA shell. */
const SITE_ORIGIN = 'https://trusttasks.org';
const STATIC_ROUTES = [
  '/', '/specification', '/registry', '/bindings', '/ceremonies', '/implementations',
  '/implementations/rust', '/implementations/go', '/implementations/dart', '/schema',
  '/categories', '/ecosystem', '/about', '/contributing', '/glossary',
];
function loadSiteGlobals(file) {
  const sandbox = { window: { URL } };
  sandbox.window.window = sandbox.window;
  sandbox.URL = URL;
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(file, 'utf8'), sandbox, { filename: path.basename(file) });
  return sandbox.window;
}
function emitCrawlerFiles(tasks, shared) {
  const xmlEscape = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const urls = STATIC_ROUTES.map((r) => ({ loc: SITE_ORIGIN + r }));
  for (const t of tasks) {
    if (t.status === 'withdrawn') continue;
    urls.push({ loc: `${SITE_ORIGIN}/spec/${t.slug}/${t.version}`, lastmod: t.updated });
  }
  for (const b of loadSiteGlobals(BINDINGS_JS_PATH).TT_BINDINGS || []) {
    urls.push({ loc: `${SITE_ORIGIN}/binding/${b.slug}/${b.version}` });
  }
  for (const r of shared) urls.push({ loc: `${SITE_ORIGIN}/schema/${r.slug}` });
  for (const c of loadSiteGlobals(path.join(WEBSITE_DIR, 'assets', 'ceremonies.js')).TT_CEREMONIES || []) {
    urls.push({ loc: `${SITE_ORIGIN}/ceremony/${c.slug}/${c.version}` });
  }
  const sitemap =
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls
      .map((u) => `  <url><loc>${xmlEscape(u.loc)}</loc>${u.lastmod ? `<lastmod>${xmlEscape(u.lastmod)}</lastmod>` : ''}</url>`)
      .join('\n') +
    '\n</urlset>\n';
  fs.writeFileSync(path.join(WEBSITE_DIR, 'sitemap.xml'), sitemap);
  fs.writeFileSync(path.join(WEBSITE_DIR, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE_ORIGIN}/sitemap.xml\n`);
  console.log(`  wrote website/sitemap.xml (${urls.length} URLs) and website/robots.txt`);
}

function syncWebsiteSpecs() {
  const dst = path.join(WEBSITE_DIR, 'specs');
  if (fs.existsSync(dst)) fs.rmSync(dst, { recursive: true, force: true });
  copyDirSync(SPECS_DIR, dst);
  // strip the internal meta-schema from the published tree
  const metaInPublished = path.join(dst, 'spec.meta.schema.json');
  if (fs.existsSync(metaInPublished)) fs.unlinkSync(metaInPublished);
  console.log(`  synced specs/ → ${path.relative(ROOT, dst)}/`);
}

function syncWebsiteBindings() {
  if (!fs.existsSync(BINDINGS_DIR)) return;
  const dst = path.join(WEBSITE_DIR, 'bindings');
  if (fs.existsSync(dst)) fs.rmSync(dst, { recursive: true, force: true });
  copyDirSync(BINDINGS_DIR, dst);
  console.log(`  synced bindings/ → ${path.relative(ROOT, dst)}/`);
}

function syncWebsiteCeremonies() {
  if (!fs.existsSync(CEREMONIES_DIR)) return;
  const dst = path.join(WEBSITE_DIR, 'ceremonies');
  if (fs.existsSync(dst)) fs.rmSync(dst, { recursive: true, force: true });
  copyDirSync(CEREMONIES_DIR, dst);
  // The definition meta-schema and its fixtures are authoring tools, not
  // published artifacts — SPEC §6.7 leaves the *content* of a ceremony
  // definition out of scope for framework 0.4, so publishing the format it must
  // satisfy would advertise something not yet normative.
  for (const internal of ['ceremony.meta.schema.json', 'ceremony.invalid-examples.json']) {
    const p = path.join(dst, internal);
    if (fs.existsSync(p)) fs.unlinkSync(p);
  }
  console.log(`  synced ceremonies/ → ${path.relative(ROOT, dst)}/`);
}

function syncWebsiteFrameworkSpec() {
  const src = path.join(ROOT, 'SPEC.md');
  if (!fs.existsSync(src)) return;
  const dst = path.join(WEBSITE_DIR, 'SPEC.md');
  fs.copyFileSync(src, dst);
  console.log(`  synced SPEC.md → ${path.relative(ROOT, dst)}`);
}

/* Cross-check the record-commitment mirror. The leaf preimage of a room's
 * record tree is defined once, as rooms/_shared CommittedRecord, and is stated
 * to be rooms/records/get's response payload minus dataCommitment, trace and
 * ext. Nothing forces those two member lists to agree, and a divergence is the
 * worst shape a defect can take here: both files validate, both look right, and
 * a reader assembling the preimage from the response reaches a leaf the host
 * never hashed. Every trace then fails to verify with nothing to point at.
 *
 * So the two are compared by member NAME. Requiredness deliberately is not
 * compared: CommittedRecord requires what a leaf must contain, while the
 * response leaves status and updatedAt optional so that adding them to a
 * published 0.1 stays non-breaking — dependentRequired on `trace` is what
 * makes them mandatory where they matter. */
const COMMITTED_RECORD_PATH = path.join(SPECS_DIR, 'rooms', '_shared', '0.1', 'room.schema.json');
const RECORDS_GET_PATH = path.join(SPECS_DIR, 'rooms', 'records', 'get', '0.1', 'payload.schema.json');
/* The response's own verification members — everything a reader strips before
 * hashing. Kept beside the check because this list IS the rule the prose states.
 * It has already earned its keep once: adding recordCount and headVersion to the
 * response failed this check on the first build, which is the correct answer and
 * the one nobody would have got from reading two files. */
const NON_COMMITTED_RESPONSE_MEMBERS = ['dataCommitment', 'recordCount', 'headVersion', 'trace', 'ext'];

function checkCommittedRecordMirror() {
  const shared = readJson(COMMITTED_RECORD_PATH);
  const get = readJson(RECORDS_GET_PATH);
  const committed = shared?.$defs?.CommittedRecord?.properties;
  const response = get?.$defs?.Response?.properties;
  if (!committed || !response) {
    warn('rooms CommittedRecord / records-get Response not readable — skipping commitment mirror check');
    return;
  }
  const rel = (p) => path.relative(ROOT, p);
  const expected = new Set(Object.keys(committed));
  const actual = new Set(Object.keys(response).filter((k) => !NON_COMMITTED_RESPONSE_MEMBERS.includes(k)));

  for (const member of expected) {
    if (!actual.has(member)) {
      fail(
        rel(RECORDS_GET_PATH),
        `CommittedRecord defines '${member}' but the rooms/records/get response does not carry it — ` +
        `a reader cannot assemble the leaf preimage from this response, so every trace it serves fails to verify. ` +
        `Add '${member}' to $defs.Response.properties, or remove it from CommittedRecord.`
      );
    }
  }
  for (const member of actual) {
    if (!expected.has(member)) {
      fail(
        rel(COMMITTED_RECORD_PATH),
        `the rooms/records/get response carries '${member}' but CommittedRecord does not define it — ` +
        `the preimage is stated to be that response minus ${NON_COMMITTED_RESPONSE_MEMBERS.join(', ')}, so this member is ` +
        `either part of the leaf (add it to CommittedRecord) or a verification member ` +
        `(add it to NON_COMMITTED_RESPONSE_MEMBERS in this script, and say so in the prose).`
      );
    }
  }
}

/**
 * Cross-check `bindings/<slug>/<version>/spec.md` against `window.TT_BINDINGS`.
 *
 * `bindings.js` is hand-edited — the build only *copies* the bindings tree to
 * the website, it never enumerates it — so a binding can ship complete and
 * still be invisible on the registry site. Both `didcomm/0.2` and
 * `didcomm-v1/0.1` did exactly that: merged, published, and absent from the
 * list for as long as nobody looked.
 *
 * This is the same hand-maintained-list failure the category taxonomy has, and
 * it gets the same treatment: an on-disk binding with no entry fails the build,
 * an entry with no binding on disk warns (a stale row renders a dead page, but
 * does not hide anything).
 */
/**
 * Cross-check `website/assets/libraries.js` against the source tree.
 *
 * The fifth hand-maintained list on the site, and the one making the strongest
 * claim: the capability matrix tells a reader choosing a language what each
 * library can do. A wrong tick there is worse than a missing page, because it is
 * believed.
 *
 * Three things are checked, each corresponding to a way the list could lie:
 *
 *   1. Every library's `dir`, and every package it names under `transports`,
 *      exists in the tree. A library claiming a transport it does not ship is
 *      the headline defect.
 *   2. Every `binding:<slug>` capability a library claims is backed by a
 *      `transports` entry naming the package that provides it — a bare tick with
 *      nothing behind it is unverifiable, so it is not allowed.
 *   3. Every binding published under `bindings/<slug>/` has a capability row.
 *      Without this, a new binding would be invisible in the matrix — which is
 *      exactly how `didcomm/0.2` and `didcomm-v1/0.1` stayed invisible on this
 *      site until `checkBindingRegistry()` was written.
 *
 * Deliberately NOT checked: version numbers. `libraries.js` carries none — every
 * install line uses its registry's "latest" idiom — because the entry this
 * replaced claimed "Tracking framework 0.2 (0.2.x crate line)" while the
 * workspace was at 0.21. A list that cannot state a version cannot state a stale
 * one.
 */
function checkLibraryRegistry() {
  if (!fs.existsSync(LIBRARIES_JS_PATH)) {
    warn(`${path.relative(ROOT, LIBRARIES_JS_PATH)} not found — skipping library registry cross-check`);
    return;
  }

  let libraries;
  let capabilities;
  try {
    const sandbox = { window: {} };
    vm.createContext(sandbox);
    vm.runInContext(fs.readFileSync(LIBRARIES_JS_PATH, 'utf8'), sandbox, { filename: 'libraries.js' });
    libraries = sandbox.window.TT_LIBRARIES;
    capabilities = sandbox.window.TT_LIBRARY_CAPABILITIES;
  } catch (e) {
    fail(path.relative(ROOT, LIBRARIES_JS_PATH), `failed to evaluate: ${e.message}`);
    return;
  }
  const rel = path.relative(ROOT, LIBRARIES_JS_PATH);
  if (!Array.isArray(libraries)) {
    fail(rel, 'window.TT_LIBRARIES is not an array');
    return;
  }
  if (!Array.isArray(capabilities)) {
    fail(rel, 'window.TT_LIBRARY_CAPABILITIES is not an array');
    return;
  }

  const capById = new Map(capabilities.filter(Boolean).map((c) => [c.id, c]));

  for (const lib of libraries.filter(Boolean)) {
    const where = `${rel} (${lib.id})`;

    if (!lib.dir || !fs.existsSync(path.join(ROOT, lib.dir))) {
      fail(where, `declares dir '${lib.dir}', which does not exist in the source tree`);
    }

    for (const capId of lib.capabilities || []) {
      if (!capById.has(capId)) {
        fail(where, `claims capability '${capId}', which is not declared in window.TT_LIBRARY_CAPABILITIES`);
        continue;
      }
      // Rule 2: a transport tick must name the package behind it.
      if (capId.startsWith('binding:')) {
        const impl = (lib.transports || {})[capId];
        if (!impl || !impl.package || !impl.dir) {
          fail(
            where,
            `claims transport '${capId}' but names no package for it under \`transports\`. ` +
            `A tick the build cannot trace to a directory is a claim nobody verified — ` +
            `add { package, dir } or drop the capability.`
          );
        }
      }
    }

    // Rule 4: `foundations` — the "could be built on" state — is evidence, not
    // aspiration. Each entry must name a real capability, must NOT also be a
    // shipped one (a cell cannot be both), and must name the package and a URL
    // a reader can follow to check the claim. The build cannot resolve npm or
    // pub.dev offline, so the URL is what keeps the claim honest in review.
    for (const [capId, found] of Object.entries(lib.foundations || {})) {
      if (!capById.has(capId)) {
        fail(where, `lists a foundation for '${capId}', which is not declared in window.TT_LIBRARY_CAPABILITIES`);
        continue;
      }
      if ((lib.capabilities || []).includes(capId)) {
        fail(
          where,
          `lists '${capId}' as both shipped (capabilities) and merely reachable (foundations). ` +
          `A cell is one or the other — once the library ships it, remove the foundation.`
        );
      }
      if (!found || !found.package || !found.url) {
        fail(
          where,
          `lists a foundation for '${capId}' without both a package and a url. ` +
          `A "could be built on" claim with nothing named behind it is exactly the unverifiable ` +
          `tick this guard exists to refuse.`
        );
      }
    }

    // Rule 1, second half: every named package exists.
    for (const [capId, impl] of Object.entries(lib.transports || {})) {
      if (!(lib.capabilities || []).includes(capId)) {
        fail(where, `names a package for '${capId}' but does not list that capability — the matrix would not render it`);
      }
      if (impl && impl.dir && !fs.existsSync(path.join(ROOT, impl.dir))) {
        fail(where, `names package '${impl.package}' at '${impl.dir}', which does not exist in the source tree`);
      }
    }
  }

  // Rule 3: every published binding has a row.
  if (fs.existsSync(BINDINGS_DIR)) {
    const rowFor = new Set(
      capabilities.filter((c) => c && c.binding).map((c) => c.binding)
    );
    for (const slug of fs.readdirSync(BINDINGS_DIR, { withFileTypes: true })) {
      if (!slug.isDirectory() || slug.name.startsWith('_') || slug.name.startsWith('.')) continue;
      if (!rowFor.has(slug.name)) {
        fail(
          rel,
          `binding '${slug.name}' is published under bindings/${slug.name}/ but has no row in ` +
          `window.TT_LIBRARY_CAPABILITIES — it would be missing from the capability matrix entirely. ` +
          `Add { id: "binding:${slug.name}", group: "Transports", binding: "${slug.name}", label, note }.`
        );
      }
    }
  }
}

function checkBindingRegistry() {
  if (!fs.existsSync(BINDINGS_DIR)) return;
  if (!fs.existsSync(BINDINGS_JS_PATH)) {
    fail(path.relative(ROOT, BINDINGS_JS_PATH), 'not found — the binding registry cross-check needs it');
    return;
  }

  const onDisk = new Set();
  for (const slug of fs.readdirSync(BINDINGS_DIR, { withFileTypes: true })) {
    if (!slug.isDirectory() || slug.name.startsWith('_') || slug.name.startsWith('.')) continue;
    const slugDir = path.join(BINDINGS_DIR, slug.name);
    for (const version of fs.readdirSync(slugDir, { withFileTypes: true })) {
      if (!version.isDirectory()) continue;
      if (fs.existsSync(path.join(slugDir, version.name, 'spec.md'))) {
        onDisk.add(`${slug.name}/${version.name}`);
      }
    }
  }

  let bindings;
  try {
    const sandbox = { window: {} };
    vm.createContext(sandbox);
    vm.runInContext(fs.readFileSync(BINDINGS_JS_PATH, 'utf8'), sandbox, { filename: 'bindings.js' });
    bindings = sandbox.window.TT_BINDINGS;
  } catch (e) {
    fail(path.relative(ROOT, BINDINGS_JS_PATH), `failed to evaluate window.TT_BINDINGS: ${e.message}`);
    return;
  }
  if (!Array.isArray(bindings)) {
    fail(path.relative(ROOT, BINDINGS_JS_PATH), 'window.TT_BINDINGS is not an array');
    return;
  }

  const listed = new Map(bindings.filter(Boolean).map((b) => [b.id, b]));
  for (const id of onDisk) {
    if (!listed.has(id)) {
      fail(
        path.relative(ROOT, BINDINGS_JS_PATH),
        `binding '${id}' exists at bindings/${id}/spec.md but has no window.TT_BINDINGS entry — ` +
        `it would be published and unreachable from the registry site. ` +
        `Add an { id: "${id}", slug, version, title, summary, bindingURI, envelopeType, status, accent, prosePath, implementations } entry.`
      );
      continue;
    }
    // A wrong prosePath renders an empty page rather than an error, so check it.
    const expected = `/bindings/${id}/spec.md`;
    if (listed.get(id).prosePath !== expected) {
      fail(
        path.relative(ROOT, BINDINGS_JS_PATH),
        `binding '${id}' declares prosePath '${listed.get(id).prosePath}', expected '${expected}'`
      );
    }
  }
  for (const id of listed.keys()) {
    if (!onDisk.has(id)) {
      warn(`${path.relative(ROOT, BINDINGS_JS_PATH)}: binding '${id}' is listed but has no bindings/${id}/spec.md — its detail page will render empty`);
    }
  }
}

// A binding states its target framework version twice: `targetFrameworkVersion`
// in front matter, which the registry site reads, and a "Targets **framework
// `X`**" line in prose, which is what an implementer actually reads. #308 moved
// the front matter of five bindings and left every prose line behind, so all
// five advertised one target and described another for a month — the same
// shape as the category and binding-registry traps above, and invisible for the
// same reason: nothing compared the two. This compares them.
function checkBindingFrameworkTarget() {
  if (!fs.existsSync(BINDINGS_DIR)) return;

  // Deliberately only the **bold** form. Prose comparing versions in passing
  // ("targets framework `0.5` rather than `0.3`") is history, not a claim about
  // this binding's current target, and must not be swept into the check.
  const CLAIM = /[Tt]argets \*\*framework `([0-9]+\.[0-9]+(?:\.[0-9]+)?)`\*\*/g;

  for (const slug of fs.readdirSync(BINDINGS_DIR, { withFileTypes: true })) {
    if (!slug.isDirectory() || slug.name.startsWith('_') || slug.name.startsWith('.')) continue;
    const slugDir = path.join(BINDINGS_DIR, slug.name);
    for (const version of fs.readdirSync(slugDir, { withFileTypes: true })) {
      if (!version.isDirectory()) continue;
      const specPath = path.join(slugDir, version.name, 'spec.md');
      if (!fs.existsSync(specPath)) continue;

      const rel = path.relative(ROOT, specPath);
      const { data, body } = splitFrontMatter(fs.readFileSync(specPath, 'utf8'));
      const declared = data && data.targetFrameworkVersion;
      if (!declared) {
        fail(rel, 'no targetFrameworkVersion in front matter — SPEC §9.1 requires a binding to state the framework version it targets');
        continue;
      }
      checkTargetFrameworkForm(declared, rel, data.status);

      const claims = [...body.matchAll(CLAIM)].map((m) => m[1]);
      if (claims.length === 0) {
        warn(`${rel}: front matter targets framework ${declared} but the prose never states it — an implementer reading the specification cannot see which framework version it was written against`);
        continue;
      }
      for (const claimed of claims) {
        if (claimed !== String(declared)) {
          fail(
            rel,
            `prose says "Targets **framework \`${claimed}\`**" but front matter declares targetFrameworkVersion: "${declared}". ` +
            `The registry publishes the front-matter value and implementers read the prose one, so the two must agree — ` +
            `update the prose, or the front matter if ${claimed} is the intended target.`
          );
        }
      }
    }
  }
}

// A binding naming a specific `trust-task-error/<MAJOR.MINOR>` pins a version it
// does not own. SPEC §8.1 routes an error response to the current error
// specification, so the pin is never what a consumer emits — it only rots, and
// it rots invisibly because nothing dereferences prose. It had: three current
// bindings still said `trust-task-error/0.2` after the error spec reached 0.5,
// and one of them told an implementer to emit a 0.2 document "which names the
// reported-on document by `inResponseTo`" — a member 0.2's payload schema does
// not define, so following the sentence produces a document that fails
// validation. The house style, set by didcomm-v1/0.2, is to name the
// specification without a version.
//
// A superseded binding (one with a higher MINOR of the same slug on disk) is
// exempt: its pin described the era it was written in and is frozen history,
// exactly as §5.3 exempts retired specifications elsewhere in this build.
function checkBindingErrorSpecPin() {
  if (!fs.existsSync(BINDINGS_DIR)) return;

  const PIN = /`trust-task-error\/([0-9]+\.[0-9]+)`/g;
  let exempt = 0;

  for (const slug of fs.readdirSync(BINDINGS_DIR, { withFileTypes: true })) {
    if (!slug.isDirectory() || slug.name.startsWith('_') || slug.name.startsWith('.')) continue;
    const slugDir = path.join(BINDINGS_DIR, slug.name);
    const versions = fs.readdirSync(slugDir, { withFileTypes: true })
      .filter((v) => v.isDirectory() && fs.existsSync(path.join(slugDir, v.name, 'spec.md')))
      .map((v) => v.name);
    // Numeric, not lexical: "0.10" sorts before "0.9" as a string.
    const rank = (v) => v.split('.').map(Number);
    const newest = versions.slice().sort((a, b) => {
      const [am, an] = rank(a), [bm, bn] = rank(b);
      return am - bm || an - bn;
    }).pop();

    for (const version of versions) {
      const specPath = path.join(slugDir, version, 'spec.md');
      const rel = path.relative(ROOT, specPath);
      const pins = [...fs.readFileSync(specPath, 'utf8').matchAll(PIN)].map((m) => m[1]);
      if (pins.length === 0) continue;
      if (version !== newest) {
        exempt += pins.length;
        continue;
      }
      const distinct = [...new Set(pins)].join(', ');
      fail(
        rel,
        `names trust-task-error/${distinct} (${pins.length} reference(s)). A binding does not pin the error ` +
        `specification's version: SPEC §8.1 routes an error response to the current one, so a pinned version ` +
        `only goes stale — and a consumer following prose that pins a version older than the members it also ` +
        `describes emits a document that fails payload validation. Name it \`trust-task-error\` unversioned, as ` +
        `bindings/didcomm-v1/0.2 does.`
      );
    }
  }
  if (exempt) {
    console.log(`  Error spec pins: ${exempt} frozen in superseded binding(s) (exempt, not debt); 0 in current bindings`);
  }
}

/* ---------- Version lifecycle, for the spec page's banner (#1155) ----------
 *
 * The rule the four generators apply (SPEC "Superseded and Withdrawn Versions";
 * see the lifecycle block in scripts/build-ts-bindings.mjs), implemented again
 * here rather than imported, as docs/DEVELOPMENT.md asks of every implementation of it:
 *
 *   withdrawn  — `status: withdrawn`.
 *   retired    — `status: retired`; successor is the `supersededBy` pin, the
 *                latest live version of the slug it names, or the latest live
 *                version of its own slug.
 *   superseded — a later version of the same slug is live (neither retired nor
 *                withdrawn) at an equal or higher maturity
 *                (draft < candidate < standard); successor is the latest live
 *                version of the slug.
 *   current    — none of the above.
 *
 * Each task gains `lifecycle: { state, successor }`, successor being
 * `<slug>/<M.N>` or null. */
const LIFECYCLE_MATURITY = { draft: 0, candidate: 1, standard: 2 };
function annotateLifecycle(tasks) {
  const cmp = (a, b) => {
    const pa = a.split('.').map(Number), pb = b.split('.').map(Number);
    return (pa[0] - pb[0]) || (pa[1] - pb[1]);
  };
  const bySlug = new Map();
  for (const t of tasks) {
    if (!bySlug.has(t.slug)) bySlug.set(t.slug, []);
    bySlug.get(t.slug).push(t);
  }
  const isLive = (t) => t.status !== 'retired' && t.status !== 'withdrawn';
  const latestLive = (slug) => {
    const live = (bySlug.get(slug) || []).filter(isLive).sort((a, b) => cmp(a.version, b.version));
    return live.length ? `${slug}/${live[live.length - 1].version}` : null;
  };
  const counts = { current: 0, superseded: 0, retired: 0, withdrawn: 0 };
  for (const t of tasks) {
    let state = 'current';
    let successor = null;
    if (t.status === 'withdrawn') {
      state = 'withdrawn';
      successor = latestLive(t.slug);
    } else if (t.status === 'retired') {
      state = 'retired';
      if (typeof t.supersededBy === 'string') {
        successor = /\/\d+\.\d+$/.test(t.supersededBy) ? t.supersededBy : latestLive(t.supersededBy);
      } else {
        successor = latestLive(t.slug);
      }
    } else {
      const rank = LIFECYCLE_MATURITY[t.status] ?? 0;
      const superseded = bySlug.get(t.slug).some(
        (w) => isLive(w) && cmp(w.version, t.version) > 0 && (LIFECYCLE_MATURITY[w.status] ?? 0) >= rank
      );
      if (superseded) {
        state = 'superseded';
        successor = latestLive(t.slug);
      }
    }
    t.lifecycle = { state, successor };
    counts[state]++;
  }
  console.log(
    `  Lifecycle: ${counts.current} current, ${counts.superseded} superseded, ${counts.retired} retired, ${counts.withdrawn} withdrawn`
  );
}

/* ---------- Website links, checked where they are rendered ---------- */

/* assets/routes.js, the same file the page loads, evaluated here so the build
 * maps prose links exactly as the browser will. */
function loadSiteRoutes() {
  return loadSiteGlobals(path.join(WEBSITE_DIR, 'assets', 'routes.js')).ttRoutes;
}

/* Every markdown link target in a prose file, outside fenced code. */
function proseLinkTargets(src) {
  const out = [];
  let fence = false;
  for (const line of src.split('\n')) {
    if (/^\s*(```|~~~)/.test(line)) { fence = !fence; continue; }
    if (fence) continue;
    const noCode = line.replace(/`[^`]*`/g, '');
    for (const m of noCode.matchAll(/\]\(<?([^)\s>]+)>?(?:\s+"[^"]*")?\)/g)) out.push(m[1]);
    const ref = /^\s{0,3}\[[^\]]+\]:\s*<?(\S+?)>?(?:\s|$)/.exec(noCode);
    if (ref) out.push(ref[1]);
  }
  return out;
}

/* #1146. A relative link in spec or binding prose is resolved by the page
 * against the prose file's served path and mapped onto a site route
 * (routes.js `resolveProseHref`). This runs the same function over every link
 * in every spec and binding and checks that the result lands somewhere real:
 * a registered specification, a binding, a shared schema, a published file, or
 * a file in the repository (for a link that leaves the published trees, which
 * the page sends to GitHub). Checking on disk alone is what let ≈5,700 links
 * pass while every one of them rendered as "No Trust Task registered". */
function checkProseLinksAsRendered(entries, tasks, sharedRecords) {
  const routes = loadSiteRoutes();
  const sharedSlugByPath = new Map(sharedRecords.map((r) => [r.sourcePath, r.slug]));
  const taskKeys = new Set(tasks.map((t) => `${t.slug}/${t.version}`));
  const sources = entries.map(({ slug, version, specPath }) => ({
    loc: `${slug}/${version}/spec.md`,
    file: specPath,
    prosePath: `/specs/${slug}/${version}/spec.md`,
  }));
  if (fs.existsSync(BINDINGS_DIR)) {
    const walk = (d) => {
      for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        const full = path.join(d, e.name);
        if (e.isDirectory()) walk(full);
        else if (e.name === 'spec.md') {
          const rel = path.relative(ROOT, full).split(path.sep).join('/');
          sources.push({ loc: rel, file: full, prosePath: `/${rel}` });
        }
      }
    };
    walk(BINDINGS_DIR);
  }
  const counts = {};
  for (const { loc, file, prosePath } of sources) {
    for (const target of proseLinkTargets(fs.readFileSync(file, 'utf8'))) {
      const { href, kind } = routes.resolveProseHref(target, prosePath, sharedSlugByPath);
      counts[kind] = (counts[kind] || 0) + 1;
      const pathOnly = href.replace(/[?#].*$/, '');
      let ok = true;
      if (kind === 'spec') ok = taskKeys.has(pathOnly.slice('/spec/'.length));
      else if (kind === 'binding') ok = fs.existsSync(path.join(BINDINGS_DIR, pathOnly.slice('/binding/'.length), 'spec.md'));
      else if (kind === 'asset') {
        const rel = decodeURIComponent(pathOnly).replace(/^\/assets\//, 'website/assets/').replace(/^\//, '');
        ok = fs.existsSync(path.join(ROOT, rel));
      } else if (kind === 'github') {
        ok = fs.existsSync(path.join(ROOT, decodeURIComponent(pathOnly.slice(routes.REPO_BLOB.length))));
      }
      if (!ok) {
        fail(loc, `link '${target}' renders on the site as '${href}', which names nothing that exists (resolved from ${prosePath})`);
      }
    }
  }
  const summary = Object.entries(counts).filter(([k]) => k !== 'unchanged').map(([k, n]) => `${n} ${k}`).join(', ');
  console.log(`  Prose links as rendered: ${summary || 'none'}`);
}

/* Section number → heading anchor for every numbered heading of SPEC.md, under
 * the website's slug rule (`injectHeadingIds` in pages.jsx). */
function specMdHeadingAnchors() {
  const out = new Map();
  const seen = new Set();
  const src = fs.readFileSync(path.join(ROOT, 'SPEC.md'), 'utf8');
  const slug = (t) =>
    t.replace(/<[^>]+>/g, '').replace(/&amp;/g, '').toLowerCase()
      .replace(/[^a-z0-9 \-]+/g, '').replace(/\s+/g, '-').replace(/-+/g, '-').replace(/^-+|-+$/g, '');
  let fence = false;
  for (const line of src.split('\n')) {
    if (/^\s*(```|~~~)/.test(line)) { fence = !fence; continue; }
    if (fence) continue;
    const h = /^#{2,6}\s+(.*)$/.exec(line);
    if (!h) continue;
    const base = slug(h[1]);
    let id = base;
    for (let i = 2; seen.has(id); i++) id = `${base}-${i}`;
    seen.add(id);
    const num = /^(\d+(?:\.\d+)*)\.?\s/.exec(h[1]);
    if (num && !out.has(num[1])) out.set(num[1], id);
  }
  return out;
}

/* #1158. The site's own code links into the framework specification too —
 * `SPEC_ANCHORS` in components.jsx (what `§N` in site copy links to), raw
 * `/SPEC.md#…` and `/specification#…` hrefs, and `setRoute` calls carrying a
 * `hash` onto the specification page. None of them was checked: the anchor
 * check above reads only spec and binding prose. */
function checkSiteFrameworkLinks(frameworkAnchors) {
  const assetsDir = path.join(WEBSITE_DIR, 'assets');
  const files = fs.readdirSync(assetsDir)
    .filter((f) => /\.(jsx|js)$/.test(f) && f !== 'tasks.generated.js')
    .map((f) => path.join(assetsDir, f));
  files.push(path.join(WEBSITE_DIR, 'index.template.html'));
  let checked = 0;
  for (const file of files) {
    const rel = path.relative(ROOT, file);
    const src = fs.readFileSync(file, 'utf8');
    const patterns = [
      /href=\{?["'`](?:\/SPEC\.md|\/specification)#([A-Za-z0-9_.-]+)/g,
      /name:\s*"specification",\s*hash:\s*"([^"]+)"/g,
    ];
    for (const re of patterns) {
      for (const m of src.matchAll(re)) {
        checked++;
        if (!frameworkAnchors.has(m[1])) fail(rel, `links to the framework specification at #${m[1]}, which names no section of SPEC.md`);
      }
    }
  }

  // SPEC_ANCHORS: every entry must name the heading that section number has
  // now. An alias anchor would still resolve, but to a section whose number no
  // longer matches the `§N` the reader clicked.
  const componentsPath = path.join(assetsDir, 'components.jsx');
  const block = /const SPEC_ANCHORS = \{([\s\S]*?)\};/.exec(fs.readFileSync(componentsPath, 'utf8'));
  if (!block) {
    fail(path.relative(ROOT, componentsPath), 'SPEC_ANCHORS not found — the build validates it against SPEC.md');
    return;
  }
  const headings = specMdHeadingAnchors();
  let entries = 0;
  for (const m of block[1].matchAll(/"([\d.]+)":\s*"([^"]+)"/g)) {
    entries++;
    const [, section, anchor] = m;
    const want = headings.get(section);
    if (!want) {
      fail(path.relative(ROOT, componentsPath), `SPEC_ANCHORS maps §${section}, which SPEC.md no longer has`);
    } else if (want !== anchor) {
      fail(
        path.relative(ROOT, componentsPath),
        `SPEC_ANCHORS maps §${section} to '${anchor}', but that section's heading anchor is now '${want}'`
      );
    }
  }
  console.log(`  Site links into SPEC.md: ${checked} checked, ${entries} SPEC_ANCHORS entr${entries === 1 ? 'y' : 'ies'} validated against its headings`);
}

/* #1158. bindings.js lists who implements each binding; libraries.js says which
 * library ships which binding, naming the package. Both are hand-kept, and they
 * disagreed (tsp/0.1 listed only the Rust crate while the matrix showed
 * TypeScript and Go shipping it). Every transport a library claims must appear
 * under some version of that binding as an implementation in the same language
 * with the same package name; and an in-repo implementation listed under a
 * binding must be claimed by its library. */
function checkBindingImplementations() {
  if (!fs.existsSync(BINDINGS_JS_PATH) || !fs.existsSync(LIBRARIES_JS_PATH)) return;
  const bindings = (loadSiteGlobals(BINDINGS_JS_PATH).TT_BINDINGS || []).filter(Boolean);
  const libraries = (loadSiteGlobals(LIBRARIES_JS_PATH).TT_LIBRARIES || []).filter(Boolean);
  const relB = path.relative(ROOT, BINDINGS_JS_PATH);
  const relL = path.relative(ROOT, LIBRARIES_JS_PATH);
  for (const lib of libraries) {
    for (const [capId, impl] of Object.entries(lib.transports || {})) {
      if (!capId.startsWith('binding:') || !impl) continue;
      const slug = capId.slice('binding:'.length);
      const listed = bindings.some(
        (b) => b.slug === slug && (b.implementations || []).some((i) => i.language === lib.language && i.name === impl.package)
      );
      if (!listed) {
        fail(
          relB,
          `${relL} says ${lib.language} ships the '${slug}' binding as ${impl.package}, but no ${slug} entry ` +
            `lists it under \`implementations\` — add { name: "${impl.package}", href, language: "${lib.language}" } to the version it implements`
        );
      }
    }
  }
  const repoTree = 'https://github.com/trustoverip/dtgwg-trust-tasks-tf/tree/main/';
  for (const b of bindings) {
    for (const i of b.implementations || []) {
      if (typeof i.href !== 'string' || !i.href.startsWith(repoTree)) continue;
      const lib = libraries.find((l) => l.language === i.language);
      const impl = lib && (lib.transports || {})[`binding:${b.slug}`];
      if (!impl || impl.package !== i.name) {
        fail(
          relL,
          `${relB} lists ${i.name} (${i.language}) as an implementation of ${b.id}, but the ${i.language} library ` +
            `does not claim binding:${b.slug} with that package under \`transports\``
        );
      }
    }
  }
}

function main() {
  console.log(`Trust Tasks build${validateOnly ? ' (validate-only)' : ''}`);

  if (updateSpAllowlist) {
    const failing = discoverSpecs()
      .filter((e) => !assessSecurityPrivacy(fs.readFileSync(e.specPath, 'utf8')).conforms)
      .map((e) => e.rel);
    console.log(`  wrote scripts/lib/security-privacy-allowlist.json (${writeAllowlist(failing)} spec(s))`);
    return;
  }

  const validate = loadMetaValidator();
  checkCategoryTaxonomy();
  checkBindingRegistry();
  checkLibraryRegistry();
  checkCommittedRecordMirror();
  checkBindingFrameworkTarget();
  checkBindingErrorSpecPin();
  checkExampleDocuments();
  const entries = discoverSpecs();
  if (entries.length === 0) {
    console.warn('No specs found under specs/<slug>/<version>/.');
  }
  checkSecurityPrivacySections(entries, { warn, fail, log: console.log });
  const errorCodeCasing = createErrorCodeCasingLint({ fail, log: console.log });

  // Discover shared/framework/method-extension schemas first so we can
  // resolve $refs from payload schemas against them when building tasks.
  const sharedEntries = discoverSharedSchemas();
  const sharedRecords = sharedEntries.map(buildSharedRecord);
  const sharedByPath = new Map(sharedEntries.map((e) => [e.filePath, sharedRecords[sharedEntries.indexOf(e)]]));
  const sharedBySlug = new Map(sharedRecords.map((r) => [r.slug, r]));

  const tasks = [];
  const seen = new Set();
  // Every spec that passed its payload-schema check, for the cross-spec checks run
  // after the loop (checkOutcomeEvidence).
  const specIndex = new Map();
  const uncheckedRules = makeUncheckedRulesReporter({ fail, log: console.log, verbose });
  let disclosureFloorOffenders = 0;
  // SPEC §7.3 item 17 — see checkIssuedAtFloor. The count is still reported as
  // one line rather than one message per spec, but it is now a line that reads
  // N/N: the undeclared case fails the build, so the only way the numerator and
  // denominator part is by adding a consequential spec that declares nothing.
  // `issuedAtFloorFrozen` holds the retired specs §5.3 exempts.
  let consequentialSpecs = 0;
  let issuedAtFloorFrozen = 0;
  const issuedAtFloorUnmet = [];

  for (const entry of entries) {
    const { slug, version, specPath, dir } = entry;
    const rel = `${slug}/${version}`;
    const src = fs.readFileSync(specPath, 'utf8');
    const { data: meta, body } = splitFrontMatter(src);
    if (!meta) {
      fail(`${rel}/spec.md`, 'missing or malformed YAML front matter');
      continue;
    }
    if (meta.slug !== slug) {
      fail(`${rel}/spec.md`, `front matter slug '${meta.slug}' does not match folder '${slug}'`);
    }
    if (meta.version !== version) {
      fail(`${rel}/spec.md`, `front matter version '${meta.version}' does not match folder '${version}'`);
    }
    if (!validate(meta)) {
      // A slug in the reserved namespace that is not on the allowlist fails the
      // `anyOf` as "/slug must NOT be valid" and "must be equal to one of the
      // allowed values" — the schema's least helpful phrasing, pointing at the
      // spec rather than at the list to edit. Say what it means instead
      // (scripts/new-spec.mjs words it the same way).
      const reserved = typeof meta.slug === 'string' && /^trust-(task|ceremony)($|-|\/)/.test(meta.slug);
      const isReservedSlugError = (err) => reserved && err.instancePath === '/slug' && ['not', 'enum', 'anyOf'].includes(err.keyword);
      if (reserved && (validate.errors || []).some(isReservedSlugError)) {
        fail(
          `${rel}/spec.md`,
          `/slug '${meta.slug}' is in the framework-reserved namespace (SPEC §6.1 reserves every slug matching ` +
            `^trust-(task|ceremony)($|-|/)) and is not on the allowlist. A framework slug must be documented in ` +
            `SPEC §6.1 (the canonical framework repository) AND added to specs/spec.meta.schema.json ` +
            `#/properties/slug/anyOf[1]/enum; any other specification needs a different slug.`
        );
      }
      for (const err of validate.errors || []) {
        if (isReservedSlugError(err)) continue;
        fail(`${rel}/spec.md`, `${err.instancePath || '/'} ${err.message}`);
      }
      continue;
    }
    // Friendlier targeted checks the JSON-Schema if/then/else can't phrase well:
    if (meta.supersededBy && meta.status !== 'retired' && meta.status !== 'withdrawn') {
      fail(`${rel}/spec.md`, `supersededBy is only permitted when status is 'retired' or 'withdrawn' (got status: '${meta.status}'). See SPEC §7.3 item 11.`);
      continue;
    }
    if ((meta.status === 'retired' || meta.status === 'withdrawn') && !meta.supersededBy) {
      warn(`${rel}/spec.md: status is '${meta.status}' but no supersededBy declared — SPEC §7.3 item 11 RECOMMENDS one`);
    }
    checkTargetFrameworkForm(meta.targetFrameworkVersion, `${rel}/spec.md`, meta.status);
    checkErrorCodeNamespaces(meta, rel);
    errorCodeCasing.check(meta, rel);
    checkIdentifierScopeJustification(meta, body, rel);
    checkKnownImplementationRoles(meta, rel);
    const idKey = `${meta.slug}@${meta.version}`;
    if (seen.has(idKey)) {
      fail(rel, `duplicate slug+version ${idKey}`);
      continue;
    }
    seen.add(idKey);
    const schema = checkPayloadSchema(slug, version, dir);
    if (!schema) continue;
    specIndex.set(idKey, { meta, schema, rel });
    checkProofFloor(meta, rel, Boolean(schema.$defs?.Response));
    checkRetryClass(meta, rel);
    checkFreeTextBounds(meta, schema, rel);
    const freshness = checkIssuedAtFloor(meta, rel, Boolean(schema.$defs?.Response));
    if (freshness.consequential) {
      // A frozen spec is out of the ratio entirely — including the weaker-than-
      // REQUIRED case, which `checkIssuedAtFloor` has already failed on its own.
      if (freshness.frozen) {
        issuedAtFloorFrozen++;
      } else {
        consequentialSpecs++;
        if (freshness.unmet) issuedAtFloorUnmet.push(rel);
      }
    }
    const payloadSchemaPath = path.join(dir, 'payload.schema.json');
    // The machine-checkable half of the same question checkProofFloor asks:
    // checkProofFloor trusts `exposure.discloses` and derives the proof floor
    // from it; this asks whether the declaration matches the schema it describes.
    if (checkDisclosureFloor(meta, schema, payloadSchemaPath, rel, { warn, fail })) {
      disclosureFloorOffenders++;
    }
    // Rules the schema cannot check, declared so a reader can find them: each
    // `member` must resolve to a schema in the payload schema, and every
    // description the payload schema reaches that says a rule is not checked
    // must be declared. The rules print under --verbose.
    uncheckedRules.check(meta, payloadSchemaPath, rel);
    const { uses: refUses, unresolved } = computeUses(schema, payloadSchemaPath, sharedByPath);
    for (const u of unresolved) {
      warn(`${slug}/${version}/payload.schema.json: $ref '${u}' did not resolve to a discovered shared schema`);
    }
    const uses = applyMethodExtensions(meta, slug, version, refUses, sharedBySlug);
    // A shared shape referenced from an error's detailsSchema is as real a
    // dependency as one referenced from the payload schema — fold it into the
    // same list so the shared schema's "used by" index stays honest.
    const details = resolveDetailsSchemas(meta, dir, `${rel}/spec.md`, sharedByPath);
    for (const u of details.uses) {
      const existing = uses.find((e) => e.schemaSlug === u.schemaSlug && e.def === u.def && (e.via || 'ref') === 'ref');
      if (existing) existing.occurrences += u.occurrences;
      else uses.push(u);
    }
    tasks.push(buildTask(entry, { ...meta, errorCodes: details.errorCodes }, schema, uses));
  }

  checkOutcomeEvidence(specIndex);
  console.log(uncheckedRules.summary());
  console.log(
    `  Exposure floor: ${disclosureFloorOffenders} spec(s) declare exposure.discloses: none ` +
      `while returning released material` +
      `${disclosureFloorOffenders ? ' (warning — set TT_STRICT_DISCLOSURE=1 to fail the build)' : ''}`
  );
  console.log(
    `  Freshness floor (§7.3 item 17): ${consequentialSpecs - issuedAtFloorUnmet.length}/` +
      `${consequentialSpecs} live consequential spec(s) declare issuedAtRequirement: REQUIRED; ` +
      `${issuedAtFloorFrozen} frozen in retired spec(s) (§5.3 — exempt, not debt)` +
      `${
        issuedAtFloorUnmet.length
          ? ` — ${issuedAtFloorUnmet.length} undeclared, e.g. ${issuedAtFloorUnmet
              .slice(0, 3)
              .join(', ')} (error)`
          : ''
      }`
  );
  for (const rel of issuedAtFloorUnmet) {
    fail(
      `${rel}/spec.md`,
      `consequential Trust Task with no issuedAtRequirement declaration. SPEC §7.3 item 17 makes ` +
        `issuedAt REQUIRED for a specification defining a consequential Trust Task — the ` +
        `duplicate-execution protection of §7.2 item 11 is implementable only over a window, and ` +
        `a document with no issuedAt cannot be placed in one. Add an issuedAtRequirement block ` +
        `declaring REQUIRED with a rationale saying why this task needs a bounded acceptance ` +
        `window, or correct the item 13/14 declarations if this task is not in fact consequential.`
    );
  }
  errorCodeCasing.report();
  checkMemberCasing({
    specsDir: SPECS_DIR,
    allowlistPath: path.join(ROOT, 'scripts', 'lib', 'member-casing-allowlist.json'),
    fail,
    warn,
    log: console.log,
  });
  checkWireConventions({
    specsDir: SPECS_DIR,
    allowlistPath: path.join(ROOT, 'scripts', 'lib', 'wire-conventions-allowlist.json'),
    fail,
    warn,
    log: console.log,
  });
  // #1132: the description ratchet, and the current framework version.
  checkMemberDescriptions({ specsDir: SPECS_DIR, fail, warn, log: console.log });
  checkCurrentFramework({ root: ROOT, fail, log: console.log });
  checkStaleReferences({
    specsDir: SPECS_DIR,
    allowlistPath: path.join(ROOT, 'scripts', 'lib', 'stale-references-allowlist.json'),
    fail,
    warn,
    log: console.log,
  });
  checkSpecExamples({
    specsDir: SPECS_DIR,
    allowlistPath: path.join(ROOT, 'scripts', 'lib', 'spec-examples-allowlist.json'),
    fail,
    warn,
    log: console.log,
  });
  // dtgwg-trust-tasks-spec#39: SPEC §6.6 rule 5, no governance defaults.
  checkGovernanceDefaults({
    specsDir: SPECS_DIR,
    allowlistPath: path.join(ROOT, 'scripts', 'lib', 'governance-defaults-allowlist.json'),
    fail,
    warn,
    log: console.log,
  });
  checkSchemaBounds({
    specsDir: SPECS_DIR,
    allowlistPath: path.join(ROOT, 'scripts', 'lib', 'schema-bounds-allowlist.json'),
    fail,
    warn,
    log: console.log,
  });
  console.log(
    `  Error code shadowing: ${shadowLint.conforming}/${shadowLint.declared} extended code(s) ` +
      `avoid the §8.3 standard vocabulary (${standardErrorCodes().codes.size} code(s), derived ` +
      `from trust-task-error/${standardErrorCodes().version}); ${shadowLint.frozen} frozen in ` +
      `${shadowLint.frozenSpecs.size} retired spec(s) (§5.3 — exempt, not debt), ` +
      `${shadowLint.offending} shadowing`
  );
  console.log(
    `  Free-text bounds (§7.3 item 19): ${freeTextLint.bounded} spec(s) carry no unbounded ` +
      `free-text member; ${freeTextLint.frozen} member(s) frozen in ` +
      `${freeTextLint.frozenSpecs.size} retired spec(s) (§5.3 — exempt, not debt), ` +
      `${freeTextLint.offending} unbounded`
  );
  // The rule-4 lint above reads `errorCodes` declarations, which is where an
  // *extended* code is defined. A *standard* code (§8.3) is declared nowhere and
  // only ever referenced, so its rule-2 MUST has to be swept over the text.
  checkStandardErrorCodeCasing(entries, { fs, path, specsDir: SPECS_DIR }, { fail, log: console.log });

  // wireCompatibleWith referential integrity: the named predecessor must be a
  // real, strictly-earlier version of the SAME slug. The field's whole value is
  // that an implementer can act on it without checking — "dual-accept 0.1 by
  // re-casing and retyping" is worthless advice if 0.1 was never published.
  const versionsBySlug = new Map();
  for (const t of tasks) {
    if (!versionsBySlug.has(t.slug)) versionsBySlug.set(t.slug, new Set());
    versionsBySlug.get(t.slug).add(t.version);
  }
  const cmpVersion = (a, b) => {
    const pa = a.split('.').map(Number), pb = b.split('.').map(Number);
    return (pa[0] - pb[0]) || (pa[1] - pb[1]);
  };
  for (const t of tasks) {
    if (!t.wireCompatibleWith) continue;
    const rel = `${t.slug}/${t.version}`;
    if (!versionsBySlug.get(t.slug).has(t.wireCompatibleWith)) {
      fail(rel, `wireCompatibleWith names version '${t.wireCompatibleWith}', which does not exist for slug '${t.slug}'`);
    } else if (cmpVersion(t.wireCompatibleWith, t.version) >= 0) {
      fail(rel, `wireCompatibleWith must name a strictly earlier version of the same slug (got '${t.wireCompatibleWith}' for version '${t.version}')`);
    }
  }

  // `extends` (SPEC §5.2 "Declared extension", §7.3 item 22) is a promise the
  // libraries ROUTE on: a consumer of the named version accepts this version's
  // documents by ignoring the members it does not know, and the stale-references
  // check stops asking specs that name the old version to move. So it is checked,
  // not trusted — with the comparison that guards a released schema in place
  // (scripts/lib/schema-compat.mjs): the named version's payload schema, Response
  // included, must survive into this one intact, and only grow.
  const frontMatterOf = (slug, version) => {
    const raw = fs.readFileSync(path.join(SPECS_DIR, slug, version, 'spec.md'), 'utf8');
    const m = raw.match(/^---\n([\s\S]*?)\n---/);
    return m ? YAML.parse(m[1]) : {};
  };
  let extendsChecked = 0;
  for (const t of tasks) {
    if (!t.extends) continue;
    const rel = `${t.slug}/${t.version}`;
    if (!versionsBySlug.get(t.slug).has(t.extends)) {
      fail(rel, `extends names version '${t.extends}', which does not exist for slug '${t.slug}'`);
      continue;
    }
    if (cmpVersion(t.extends, t.version) >= 0 || t.extends.split('.')[0] !== t.version.split('.')[0]) {
      fail(rel, `extends must name a strictly earlier version with the same MAJOR (got '${t.extends}' for version '${t.version}')`);
      continue;
    }
    extendsChecked++;
    const beforeFile = path.join(SPECS_DIR, t.slug, t.extends, 'payload.schema.json');
    const afterFile = path.join(SPECS_DIR, t.slug, t.version, 'payload.schema.json');
    const load = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
    const found = [
      ...incompatibilities(load(beforeFile), load(afterFile), { beforeFile, afterFile, loadBefore: load, loadAfter: load, acrossVersions: true }),
      ...frontMatterIncompatibilities(frontMatterOf(t.slug, t.extends), frontMatterOf(t.slug, t.version)),
    ];
    for (const f of found) {
      fail(
        rel,
        `declares extends: '${t.extends}', but ${f.pointer ? `${f.pointer}: ` : ''}${f.reason}. An extension may only add — ` +
          `drop the declaration, or make the change additive.`
      );
    }
  }
  if (extendsChecked) console.log(`  Declared extensions: ${extendsChecked} version(s) checked against the version each extends`);

  // `carries` (SPEC §9.4 Carried Protocols, §7.3 item 23). The meta-schema
  // checks the shape; the rule that needs the whole tree is "one specification
  // per operation" (§9.4 rule 1): the versions of one slug carry one operation,
  // and no two slugs carry the same operation of the same protocol version.
  // Withdrawn versions are history and are not compared.
  const carriedBy = new Map();
  let carriesDeclared = 0;
  const bySlugOp = new Map();
  for (const t of tasks) {
    if (!t.carries || t.status === 'withdrawn') continue;
    carriesDeclared++;
    const rel = `${t.slug}/${t.version}`;
    const op = `${t.carries.protocol}#${t.carries.operation}`;
    const prev = bySlugOp.get(t.slug);
    if (prev && prev.op !== op) {
      fail(rel, `carries ${t.carries.protocol} operation '${t.carries.operation}', but ${prev.rel} carries ${prev.op.replace('#', " operation '")}'. A slug carries one operation in every version (SPEC §9.4 rule 1); a different operation is a different specification`);
    } else if (!prev) bySlugOp.set(t.slug, { op, rel });
    const key = `${t.carries.protocol}@${t.carries.version}#${t.carries.operation}`;
    const other = carriedBy.get(key);
    if (other && other.slug !== t.slug) {
      fail(rel, `carries ${t.carries.protocol} ${t.carries.version} operation '${t.carries.operation}', which ${other.slug}/${other.version} already carries. One operation of a protocol version has one specification (SPEC §9.4 rule 1)`);
    } else if (!other) carriedBy.set(key, t);
  }
  if (carriesDeclared) {
    const protocols = [...new Set(tasks.filter((t) => t.carries && t.status !== 'withdrawn').map((t) => `${t.carries.protocol} ${t.carries.version}`))];
    console.log(`  Carried protocols: ${carriesDeclared} version(s) carry an operation of ${protocols.join(', ')}`);
  }

  // related[] referential integrity
  const slugSet = new Set(tasks.map((t) => t.slug));
  for (const t of tasks) {
    for (const r of t.related || []) {
      if (!slugSet.has(r)) {
        fail(`${t.slug}/${t.version}`, `related entry '${r}' does not match any known spec slug`);
      }
    }
  }

  // Relative markdown links in spec prose must resolve on disk.
  //
  // They resolve from the VERSION directory (`specs/<slug>/<version>/`),
  // because that is where spec.md lives — on disk, on GitHub, and on the site,
  // where the page resolves each link against the prose file's served path
  // (`/specs/<slug>/<version>/spec.md`) and maps it onto a route
  // (`resolveProseHref` in website/assets/routes.js). That mapping is checked
  // separately, by checkProseLinksAsRendered; this check gives the better
  // message for the commonest mistake.
  // The recurring mistake is writing them as though they resolved from the
  // SLUG directory, one level shallower: from `auth/passkey/enroll/start/0.1`,
  // `../finish/0.1/spec.md` points at `.../start/finish/0.1/`, not at the
  // sibling leg. 135 links across 65 files had drifted this way before anything
  // checked, and they were broken on the live site, not merely in the repo.
  //
  // Root-relative links (`/SPEC.md#...`) are checked too, and resolve from the
  // REPOSITORY ROOT rather than from the version directory. They exist because
  // the `../` count in a link to the framework spec is a function of slug depth
  // — which is why 731 of them had to be written four different ways, and why
  // the drift above happened at all. `/SPEC.md#anchor` is the same string from
  // every depth, and the website resolves it onto the rendered /specification
  // route. Checking them is what keeps the new form from being an unverified one.
  // A link into SPEC.md must also land on a section: the file always exists, so
  // a fragment naming no heading was the one failure the check above let through.
  // SPEC.md is generated from the canonical framework repository and its section
  // numbers follow the canonical order, so this is what fails when a canonical
  // change moves a section something here links to.
  // Binding specs are included, and so is the absolute GitHub form of the link,
  // which is how the binding specs write it.
  const frameworkAnchors = specMdAnchors();
  let frameworkLinks = 0;
  const frameworkLinkSources = entries.map(({ slug, version, specPath }) => [`${slug}/${version}/spec.md`, specPath]);
  const bindingsDir = path.join(ROOT, 'bindings');
  if (fs.existsSync(bindingsDir)) {
    const walk = (d) => {
      for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        const full = path.join(d, e.name);
        if (e.isDirectory()) walk(full);
        else if (e.name === 'spec.md') frameworkLinkSources.push([path.relative(ROOT, full), full]);
      }
    };
    walk(bindingsDir);
  }
  const frameworkLinkRe =
    /\]\((?:\/|(?:\.\.\/)+|https:\/\/github\.com\/trustoverip\/dtgwg-trust-tasks-tf\/blob\/main\/)SPEC\.md#([^)\s]+)\)/g;
  for (const [loc, file] of frameworkLinkSources) {
    for (const m of fs.readFileSync(file, 'utf8').matchAll(frameworkLinkRe)) {
      frameworkLinks++;
      if (!frameworkAnchors.has(m[1])) {
        fail(loc, `link to SPEC.md#${m[1]} names no section of the framework specification`);
      }
    }
  }
  for (const { dir, slug, version, specPath } of entries) {
    const prose = fs.readFileSync(specPath, 'utf8');
    for (const m of prose.matchAll(/\]\((\.\.[^)#\s]*?)(#[^)\s]*)?\)/g)) {
      const target = path.resolve(dir, m[1]);
      if (!fs.existsSync(target)) {
        const deeper = path.resolve(dir, '../' + m[1]);
        const hint = fs.existsSync(deeper)
          ? ` — one level too shallow; '../${m[1]}' resolves`
          : '';
        fail(`${slug}/${version}/spec.md`, `relative link '${m[1]}' does not resolve${hint}`);
      }
    }
    for (const m of prose.matchAll(/\]\((\/[^)#\s]+?)(#[^)\s]*)?\)/g)) {
      if (!fs.existsSync(path.join(ROOT, m[1]))) {
        fail(
          `${slug}/${version}/spec.md`,
          `root-relative link '${m[1]}' does not resolve — these resolve from the ` +
            `repository root, not from the spec folder`
        );
      }
    }
  }

  console.log(`  Framework links: ${frameworkLinks} link(s) into SPEC.md checked against ${frameworkAnchors.size} anchor(s)`);
  checkProseLinksAsRendered(entries, tasks, sharedRecords);
  checkSiteFrameworkLinks(frameworkAnchors);
  // The page code compiles (#1147) — checked in --validate-only too, so a
  // syntax error in a .jsx file fails `npm run validate`, not just the build.
  try { compileApp(); } catch (e) { fail('website/assets', e.message); }
  checkBindingImplementations();
  annotateLifecycle(tasks);

  if (errors.length) {
    console.error('\nBuild failed with the following problems:');
    for (const e of errors) console.error(`  - ${e}`);
    process.exit(1);
  }

  console.log(
    `Validated ${tasks.length} spec${tasks.length === 1 ? '' : 's'}, ` +
    `indexed ${sharedRecords.length} shared schema${sharedRecords.length === 1 ? '' : 's'}.`
  );

  if (validateOnly) return;

  tasks.sort((a, b) => (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : a.version < b.version ? 1 : -1));
  sharedRecords.sort((a, b) => (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0));
  emitTasks(tasks, sharedRecords);
  emitRegistryJson(tasks);
  emitCrawlerFiles(tasks, sharedRecords);
  syncWebsiteSpecs();
  emitDetails(tasks, sharedRecords);
  syncWebsiteBindings();
  syncWebsiteCeremonies();
  syncWebsiteFrameworkSpec();
  buildWebsite();
  console.log('Done.');
}

main();
