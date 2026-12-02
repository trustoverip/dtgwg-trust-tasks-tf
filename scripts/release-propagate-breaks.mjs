#!/usr/bin/env node
// Give a breaking release to every crate that depends on one being released as
// breaking — and to no other.
//
//   node scripts/release-propagate-breaks.mjs <before-file>
//
// Called by scripts/release-pr.sh right after `release-plz update`. <before-file>
// holds one `<crate> <version>` line per published crate, as it was before
// release-plz ran. Run from the repository root.
//
// ── Why ──────────────────────────────────────────────────────────────────────
//
// release-plz sizes each crate from the commits that touched its own files, so
// a break in `trust-tasks-rs` used to reach its dependants as a PATCH — a lie a
// consumer finds at compile time, because they expose its types:
//
//     error[E0308]: expected `TrustTask<Value>`, found a different `TrustTask<Value>`
//
// That was fixed with one release-plz `version_group` over every crate built on
// trust-tasks-rs. It over-corrected: a group takes the highest bump of any
// member, so a break in one binding (#1474 removed one unused function from
// `trust-tasks-didcomm`) made all eight crates a breaking release — the core
// included, though nothing in it changed. A break only travels DOWN the
// dependency graph, to the crates that depend on the broken one.
//
// So the group is gone, and this script does the propagation instead:
//
//   1. A crate is breaking when release-plz moved its compatibility field
//      (below 1.0, the leading non-zero component — cargo's rule).
//   2. Every crate with a normal or build dependency on a breaking crate is
//      breaking too, transitively. Dev-dependencies do not count.
//   3. Each crate made breaking by (2) whose version release-plz did not already
//      move across the boundary is set, with `release-plz set-version`, to the
//      breaking successor of its version before the release, and its new
//      changelog section says why.
//
// A break in trust-tasks-rs still reaches every crate built on it, exactly as
// the group did; a break in a binding reaches the binding and the `trust-tasks`
// facade that re-exports it, and nothing else.

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** The part of a version that cargo treats as the compatibility boundary. */
export function compatKey(version) {
  const [maj, min, pat] = version.split("-")[0].split(".").map(Number);
  if (maj) return `${maj}`;
  if (min) return `0.${min}`;
  return `0.0.${pat}`;
}

/** The first version after `version` that cargo treats as incompatible with it. */
export function breakingSuccessor(version) {
  const [maj, min, pat] = version.split("-")[0].split(".").map(Number);
  if (maj) return `${maj + 1}.0.0`;
  if (min) return `0.${min + 1}.0`;
  return `0.0.${pat + 1}`;
}

/**
 * What to change.
 *
 * @param packages [{ name, version, dir, deps: [internal dependency names] }]
 *                 every workspace member, with versions as release-plz left them
 * @param before   Map of published crate name -> version before release-plz
 * @returns [{ name, dir, from, to, via: [breaking dependency names] }]
 */
export function plan(packages, before) {
  const breaking = new Set(
    packages
      .filter((p) => before.has(p.name) && compatKey(before.get(p.name)) !== compatKey(p.version))
      .map((p) => p.name)
  );
  const via = new Map();
  for (let grew = true; grew; ) {
    grew = false;
    for (const p of packages) {
      if (breaking.has(p.name)) continue;
      const up = p.deps.filter((d) => breaking.has(d));
      if (up.length) {
        breaking.add(p.name);
        via.set(p.name, up);
        grew = true;
      }
    }
  }
  const changes = [];
  for (const p of packages) {
    if (!via.has(p.name) || !before.has(p.name)) continue; // unpublished: nothing to release
    changes.push({ name: p.name, dir: p.dir, from: before.get(p.name), to: breakingSuccessor(before.get(p.name)), via: via.get(p.name) });
  }
  return changes;
}

/** Add the reason under the crate's new changelog heading. Returns the new text. */
export function noteBreak(changelog, version, via, versions) {
  const lines = changelog.split("\n");
  const at = lines.findIndex((l) => l.startsWith(`## [${version}]`));
  if (at < 0) return changelog;
  const deps = via.map((d) => `\`${d}\` ${versions.get(d)}`).join(", ");
  const note = [
    "",
    "### Changed",
    "",
    `- Released as a breaking version because it depends on, and exposes, a crate whose release is breaking: ${deps}.`,
  ];
  lines.splice(at + 1, 0, ...note);
  return lines.join("\n");
}

function workspace() {
  const meta = JSON.parse(execFileSync("cargo", ["metadata", "--no-deps", "--format-version", "1"], { encoding: "utf8" }));
  const root = meta.workspace_root;
  const members = new Set(meta.packages.map((p) => p.name));
  return meta.packages.map((p) => ({
    name: p.name,
    version: p.version,
    dir: path.relative(root, path.dirname(p.manifest_path)),
    deps: p.dependencies.filter((d) => d.path && members.has(d.name) && d.kind !== "dev").map((d) => d.name),
  }));
}

function main() {
  const [beforeFile] = process.argv.slice(2);
  if (!beforeFile) {
    console.error("usage: release-propagate-breaks.mjs <before-file>");
    process.exit(2);
  }
  const before = new Map(
    fs
      .readFileSync(beforeFile, "utf8")
      .split("\n")
      .filter(Boolean)
      .map((l) => l.trim().split(/\s+/))
  );
  const changes = plan(workspace(), before);
  if (!changes.length) return;
  execFileSync("release-plz", ["set-version", ...changes.map((c) => `${c.name}@${c.to}`)], { stdio: "inherit" });
  const versions = new Map(workspace().map((p) => [p.name, p.version]));
  for (const c of changes) {
    const file = path.join(c.dir, "CHANGELOG.md");
    if (fs.existsSync(file)) fs.writeFileSync(file, noteBreak(fs.readFileSync(file, "utf8"), c.to, c.via, versions));
    console.log(`::notice::${c.name} ${c.from} -> ${c.to}: breaking because ${c.via.join(", ")} is`);
  }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main();
