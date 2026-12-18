/**
 * The governance-defaults lint (trustoverip/dtgwg-trust-tasks-spec#39).
 *
 * SPEC §6.6 rule 5 (*No governance defaults*): a shared schema component MUST
 * NOT supply a `default` for a governance value, meaning a threshold or quorum,
 * a time-to-live or validity period, a role, an evaluation order, or any other
 * value a community's policy chooses. JSON Schema's `default` is an annotation
 * a validator does not apply, but code generators and form builders do, so it
 * reaches the wire as a value. `policy/_shared/0.3` shipped `minApprovals: 1`
 * and `excludeRequester: false` before the rule existed. A producer whose
 * policy engine supplied neither sent a quorum of one that the requester could
 * meet alone.
 *
 * Whether a value is a governance value is a judgment about what it means, and
 * no schema says so. A keyword marking the member would have to be accepted by
 * every consumer's validator, and Ajv in its default strict mode refuses an
 * unknown keyword. So the judgment is recorded here, in the registry, in
 * governance-defaults-allowlist.json:
 *
 * ── What is checked ─────────────────────────────────────────────────────────
 *
 *   1. Every `default` in a shared component (`specs/**\/_shared/**`) is listed
 *      under `reviewed`, keyed by `<family>/<file>#<JSON pointer>` with the
 *      version directory removed (`vault/_shared/session-blob.schema.json#/$defs/
 *      CookieJarEntry/properties/secure`), so a new version that keeps a reviewed
 *      default passes and a new default fails until someone has judged it.
 *      An entry is `{ "governance": false, "reason": … }` (not a governance
 *      value; the reason says why), `{ "governance": true, "reason": … }` (a
 *      governance value its member name is too common to put in
 *      `governanceMembers`: a default there fails, as in 2), or
 *      `{ "pending": … }` (not yet decided; reported as a warning on every run
 *      until it is).
 *   2. A `default` on a member named in `governanceMembers` fails in ANY schema,
 *      shared or not, and so does one at a shared path `reviewed` marks
 *      `governance: true`, unless the exact `<path>#<pointer>` is in `frozen`:
 *      released before the rule, kept unchanged because a released schema only
 *      changes additively, and superseded. `frozen` is debt and may only shrink.
 *   3. An allowlist entry that matches nothing is reported as stale.
 */
import fs from 'node:fs';
import path from 'node:path';

function schemaFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) schemaFiles(p, out);
    else if (entry.name.endsWith('.schema.json') && entry.name !== 'spec.meta.schema.json') out.push(p);
  }
  return out;
}

const escapePointer = (key) => key.replace(/~/g, '~0').replace(/\//g, '~1');

/**
 * Every `{ pointer, member, value }` in `schema` where a `default` sits on a
 * schema node. `member` is the property name the node is declared under, or
 * null where the node is not a property (a `$defs` entry, an array item).
 */
export function defaultsIn(schema) {
  const found = [];
  const visit = (node, pointer, member) => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      node.forEach((item, i) => visit(item, `${pointer}/${i}`, null));
      return;
    }
    if (Object.prototype.hasOwnProperty.call(node, 'default')) {
      found.push({ pointer, member, value: node.default });
    }
    for (const [key, child] of Object.entries(node)) {
      // `default`, `examples`, `const` and `enum` hold values, not schemas.
      if (key === 'default' || key === 'examples' || key === 'const' || key === 'enum') continue;
      if (key === 'properties' && child && typeof child === 'object' && !Array.isArray(child)) {
        for (const [name, sub] of Object.entries(child)) {
          visit(sub, `${pointer}/properties/${escapePointer(name)}`, name);
        }
        continue;
      }
      visit(child, `${pointer}/${escapePointer(key)}`, null);
    }
  };
  visit(schema, '', null);
  return found;
}

/** `vault/_shared/0.3/session-blob.schema.json` → `vault/_shared/session-blob.schema.json`. */
export function versionlessPath(rel) {
  return rel
    .split('/')
    .filter((segment) => !/^\d+\.\d+$/.test(segment))
    .join('/');
}

export function checkGovernanceDefaults({ specsDir, allowlistPath, fail, warn, log }) {
  const allowRel = path.relative(path.dirname(specsDir), allowlistPath);
  let allowlist;
  try {
    allowlist = JSON.parse(fs.readFileSync(allowlistPath, 'utf8'));
  } catch (e) {
    // Never fail open: a lint that cannot read its allowlist checks nothing.
    fail(allowRel, `could not be read: ${e.message}`);
    return;
  }
  const governance = new Set(allowlist.governanceMembers ?? []);
  const reviewed = new Map(Object.entries(allowlist.reviewed ?? {}));
  const frozen = new Map(Object.entries(allowlist.frozen ?? {}));
  const seenReviewed = new Set();
  const seenFrozen = new Set();
  const counts = { shared: 0, reviewed: 0, pending: 0, frozen: 0 };

  for (const [key, entry] of reviewed) {
    const ok =
      entry && typeof entry === 'object' &&
      ((typeof entry.governance === 'boolean' && typeof entry.reason === 'string' && entry.reason.trim()) ||
        (typeof entry.pending === 'string' && entry.pending.trim()));
    if (!ok) fail(allowRel, `reviewed["${key}"] needs { "governance": false, "reason": "…" }, { "governance": true, "reason": "…" } or { "pending": "…" }`);
  }

  for (const file of schemaFiles(specsDir)) {
    const rel = path.relative(specsDir, file).split(path.sep).join('/');
    let schema;
    try {
      schema = JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch {
      continue; // an unparseable schema is reported by the schema checks
    }
    const shared = rel.split('/').includes('_shared');
    for (const { pointer, member, value } of defaultsIn(schema)) {
      const exact = `${rel}#${pointer}`;
      if (member && governance.has(member)) {
        if (frozen.has(exact)) {
          seenFrozen.add(exact);
          counts.frozen++;
          continue;
        }
        fail(
          `specs/${rel}`,
          `\`${member}\` at ${pointer} has a \`default\` (${JSON.stringify(value)}). It is a governance value, and ` +
            `SPEC §6.6 rule 5 forbids defaulting one: an omitted value would become a policy nobody chose. ` +
            `Make the member required and drop the default (dtgwg-trust-tasks-spec#39).`
        );
        continue;
      }
      if (!shared) continue;
      counts.shared++;
      const key = `${versionlessPath(rel)}#${pointer}`;
      const entry = reviewed.get(key);
      if (!entry) {
        fail(
          `specs/${rel}`,
          `a shared component supplies a \`default\` (${JSON.stringify(value)}) at ${pointer}. SPEC §6.6 rule 5 forbids ` +
            `one for a governance value (a threshold, quorum, time-to-live, role, evaluation order, or any value a ` +
            `community's policy chooses). If this is one, make the member required and drop the default. If it is ` +
            `not, add "${key}" to ${allowRel} under \`reviewed\` with the reason.`
        );
        continue;
      }
      seenReviewed.add(key);
      if (entry.governance === true) {
        if (frozen.has(exact)) {
          seenFrozen.add(exact);
          counts.frozen++;
          continue;
        }
        fail(
          `specs/${rel}`,
          `a shared component supplies a \`default\` (${JSON.stringify(value)}) at ${pointer}, which ${allowRel} marks a ` +
            `governance value: ${entry.reason} SPEC §6.6 rule 5 forbids defaulting one. Make the member required and drop ` +
            `the default (dtgwg-trust-tasks-spec#39).`
        );
        continue;
      }
      if (entry.pending) {
        counts.pending++;
        warn(`specs/${rel}`, `default at ${pointer} is not yet judged under SPEC §6.6 rule 5: ${entry.pending}`);
      } else {
        counts.reviewed++;
      }
    }
  }

  for (const key of reviewed.keys()) {
    if (!seenReviewed.has(key)) warn(allowRel, `stale entry: reviewed["${key}"] matches no default`);
  }
  for (const key of frozen.keys()) {
    if (!seenFrozen.has(key)) warn(allowRel, `stale entry: frozen["${key}"] matches no governance default; remove it`);
  }
  log(
    `  Governance defaults: ${counts.shared} default(s) in shared components, ${counts.reviewed} reviewed as not governance, ` +
      `${counts.pending} pending a decision; ${counts.frozen} frozen governance default(s) in superseded versions`
  );
}
