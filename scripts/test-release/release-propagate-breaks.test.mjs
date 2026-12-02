// A breaking release must reach every crate that depends on the broken one —
// they expose its types — and no other. These drive the planning half of
// scripts/release-propagate-breaks.mjs on the shape of this workspace; the
// release-plz half (`set-version`) is release-plz's own.

import { test } from "node:test";
import assert from "node:assert/strict";

import { breakingSuccessor, compatKey, noteBreak, plan } from "../release-propagate-breaks.mjs";

// The workspace as `cargo metadata` describes it, normal and build deps only.
const workspace = (versions) =>
  [
    ["trust-tasks-rs", []],
    ["trust-tasks-https", ["trust-tasks-rs"]],
    ["trust-tasks-proof", ["trust-tasks-rs"]],
    ["trust-tasks-didcomm", ["trust-tasks-rs"]],
    ["trust-tasks-didcomm-v1", ["trust-tasks-rs"]],
    ["trust-tasks-tsp", ["trust-tasks-rs"]],
    ["trust-tasks-capability-client", ["trust-tasks-rs"]],
    ["trust-tasks-ceremony", []],
    [
      "trust-tasks",
      [
        "trust-tasks-rs",
        "trust-tasks-https",
        "trust-tasks-proof",
        "trust-tasks-didcomm",
        "trust-tasks-didcomm-v1",
        "trust-tasks-tsp",
        "trust-tasks-capability-client",
        "trust-tasks-ceremony",
      ],
    ],
    ["trust-tasks-build", []],
    ["trust-tasks-cli", ["trust-tasks-build"]],
    ["trust-tasks-codegen", ["trust-tasks-rs"]], // publish = false
  ].map(([name, deps]) => ({ name, dir: name, deps, version: versions[name] ?? "0.44.4" }));

const before = new Map(
  workspace({}).filter((p) => p.name !== "trust-tasks-codegen").map((p) => [p.name, p.version])
);

const targets = (changes) => Object.fromEntries(changes.map((c) => [c.name, c.to]));

test("the 0.x compatibility boundary is cargo's", () => {
  assert.equal(compatKey("0.44.4"), "0.44");
  assert.equal(compatKey("0.0.3"), "0.0.3");
  assert.equal(compatKey("1.2.3"), "1");
  assert.equal(breakingSuccessor("0.44.4"), "0.45.0");
  assert.equal(breakingSuccessor("0.0.3"), "0.0.4");
  assert.equal(breakingSuccessor("1.2.3"), "2.0.0");
});

test("a binding's break reaches the facade, not the core or the other bindings (#1474)", () => {
  // What release-plz alone produced for #1474: the two bindings it touched
  // breaking, the core a patch for its own commits, the facade a patch.
  const after = workspace({
    "trust-tasks-didcomm": "0.45.0",
    "trust-tasks-didcomm-v1": "0.45.0",
    "trust-tasks-rs": "0.44.5",
    "trust-tasks": "0.44.5",
  });
  const changes = plan(after, before);
  assert.deepEqual(targets(changes), { "trust-tasks": "0.45.0" });
  assert.deepEqual(changes[0].via, ["trust-tasks-didcomm", "trust-tasks-didcomm-v1"]);
});

test("a core break reaches every crate built on it, as the version group did", () => {
  const changes = plan(workspace({ "trust-tasks-rs": "0.45.0" }), before);
  assert.deepEqual(targets(changes), {
    "trust-tasks-https": "0.45.0",
    "trust-tasks-proof": "0.45.0",
    "trust-tasks-didcomm": "0.45.0",
    "trust-tasks-didcomm-v1": "0.45.0",
    "trust-tasks-tsp": "0.45.0",
    "trust-tasks-capability-client": "0.45.0",
    "trust-tasks": "0.45.0",
  });
});

test("each crate moves from its own version, once versions have diverged", () => {
  const diverged = { "trust-tasks-https": "0.45.2", "trust-tasks": "0.46.1" };
  const was = new Map([...before, ...Object.entries(diverged)]);
  const changes = plan(workspace({ ...diverged, "trust-tasks-https": "0.46.0" }), was);
  assert.deepEqual(targets(changes), { "trust-tasks": "0.47.0" });
});

test("a crate release-plz already sized as breaking is left alone", () => {
  const changes = plan(workspace({ "trust-tasks-rs": "0.45.0", "trust-tasks-tsp": "0.45.0" }), before);
  assert.equal(targets(changes)["trust-tasks-tsp"], undefined);
});

test("no break, nothing to change; unpublished crates are never released", () => {
  assert.deepEqual(plan(workspace({ "trust-tasks-rs": "0.44.5" }), before), []);
  const changes = plan(workspace({ "trust-tasks-rs": "0.45.0" }), before);
  assert.ok(!changes.some((c) => c.name === "trust-tasks-codegen"));
});

test("a break outside the core group stays with its dependants", () => {
  const was = new Map([...before, ["trust-tasks-build", "0.3.1"], ["trust-tasks-cli", "0.2.7"]]);
  const changes = plan(workspace({ "trust-tasks-build": "0.4.0", "trust-tasks-cli": "0.2.7" }), was);
  assert.deepEqual(targets(changes), { "trust-tasks-cli": "0.3.0" });
});

test("the reason goes under the crate's new changelog heading", () => {
  const changelog = [
    "# Changelog",
    "",
    "## [0.45.0](https://example.invalid/compare) — 2026-12-02",
    "",
    "",
    "## [0.44.4](https://example.invalid/compare) — 2026-12-01",
    "",
  ].join("\n");
  const versions = new Map([["trust-tasks-didcomm", "0.45.0"]]);
  const out = noteBreak(changelog, "0.45.0", ["trust-tasks-didcomm"], versions).split("\n");
  assert.equal(out[2], "## [0.45.0](https://example.invalid/compare) — 2026-12-02");
  assert.equal(out[4], "### Changed");
  assert.match(out[6], /breaking: `trust-tasks-didcomm` 0\.45\.0\.$/);
  assert.equal(noteBreak(changelog, "9.9.9", ["x"], versions), changelog);
});
