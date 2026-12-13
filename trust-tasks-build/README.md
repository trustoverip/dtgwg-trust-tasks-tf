# trust-tasks-build

Build-time generator for [Trust Tasks](https://trusttasks.org/): your
`build.rs` turns the specification versions an application pins in
`trust-tasks.lock` into Rust types for [`trust-tasks-rs`](https://crates.io/crates/trust-tasks-rs).
An application compiles the three tasks it speaks, not the whole registry.

Pin tasks with the [`trust-tasks`](https://crates.io/crates/trust-tasks-cli) command
first. It writes `trust-tasks.toml` (what you asked for), `trust-tasks.lock` (the
exact versions and their `sha256:` digests) and the vendored bundles under
`trust-tasks/`. Commit all three. See
[consumer-side generation](https://github.com/trustoverip/dtgwg-trust-tasks-tf/blob/main/docs/design/consumer-side-generation.md)
for the model.

## Use

```sh
cargo add trust-tasks-rs                         # the runtime; no prebuilt module is on by default
cargo add --build trust-tasks-build
```

```rust
// build.rs
fn main() -> Result<(), trust_tasks_build::Error> {
    trust_tasks_build::Config::new() // ./trust-tasks.lock + ./trust-tasks/
        .compile()?;                // writes $OUT_DIR/trust_tasks_generated.rs
    Ok(())
}
```

```rust
// main.rs
mod tasks {
    include!(concat!(env!("OUT_DIR"), "/trust_tasks_generated.rs"));
}
use tasks::vault::get::v0_3 as vault_get;

tasks::declare_extends(); // once at start-up: routes newer versions that `extends` a locked one

let payload: vault_get::Payload = vault_get::Payload::builder().id("entry-42").try_into()?;
```

Each version sits at the module path `trust_tasks_rs::specs` gives it
(`<family>::<task>::v<M>_<N>`, hyphens as underscores), and holds what the
prebuilt module holds: the `Payload`/`Response` types and their builders, the
`trust_tasks_rs::Payload` impls with the version's policy constants, `EXTENDS`,
`DEPRECATION` and `ERROR_CODES`. The code is the same generator's output.

The application needs no serde, serde_json, regress or affinidi-time dependency of its
own: generated code reaches them through `trust-tasks-rs`.

`trust-tasks-build` and `trust-tasks-rs` version independently, and generated
code names items of the runtime. The generated file therefore opens with
`const _: () = ::trust_tasks_rs::__private::ABI_V2;`, the runtime contract it
was generated for. If the build's `trust-tasks-rs` is too old for this
`trust-tasks-build`, or has moved to a newer contract, compilation fails on that
line with an error naming `ABI_V2`. Upgrade whichever of the two is behind.
Files from a `trust-tasks-build` that emitted `ABI_V1` name `chrono` types, which
the runtime no longer re-exports: regenerate them.

`Config` also takes `.lockfile(path)`, `.bundle_dir(path)` and `.out_dir(path)`
when the files are not in the default places.

## The Type URI index — `.index(true)`

An application that validates, sizes or applies policy to a document by its
Type URI — before it has a type to name — wants `trust_tasks_rs::schema_index`.
That only knows the prebuilt families compiled into `trust-tasks-rs`, so once
an application drops them for generated tasks it answers `None` for every one
of its own, and a gate reading `None` as "no schema, skip validation" fails
open. Turn the index on:

```rust
trust_tasks_build::Config::new().index(true).compile()?;
```

and the generated file also carries `tasks::schema_index`, a drop-in over
exactly the locked versions:

| Item | Answers as `trust_tasks_rs::schema_index`… |
|---|---|
| `schema_for(uri) -> Option<&'static str>` | the bare Type URI for the request schema, `…#response` for the response |
| `spec_policy_for(uri) -> Option<SpecPolicy>` | request URIs only |
| `error_codes_for(uri) -> Option<&'static [DeclaredErrorCode]>` | request URIs only; `Some(&[])` for a spec that declares none |
| `max_document_bytes_for(uri) -> Option<usize>` | either side |
| `TYPE_URIS: &[&str]` | every request and `#response` URI it knows, in lock order |
| `INDEX: &[trust_tasks_rs::type_index::IndexEntry]` | the same answers as data, one entry per URI |

`INDEX` is for an application split into several generated crates: its
entries are a `trust_tasks_rs` type, so a facade combines the crates' tables
without a hand-written merge —
`trust_tasks_rs::type_index::lookup(&[vault_tasks::schema_index::INDEX, keys_tasks::schema_index::INDEX], uri)`
returns the first entry for `uri`. The framework's own specifications cannot be
locked and are not in the index: `trust_tasks_rs::schema_index` (feature
`validate`) answers for them. Off by default, and with it off the generated
file is unchanged.

## Absent, empty and `null`

Generated types keep an optional member's three states apart wherever the
schema does:

| schema of an optional member | field type | absent | `null` | value |
|---|---|---|---|---|
| array / map | `Option<Vec<T>>` / `Option<Map>` | `None` | `None` | `Some(v)` (`[]` too) |
| admits `null` | `Option<Option<T>>` | `None` | `Some(None)` | `Some(Some(v))` |
| anything else | `Option<T>` | `None` | `None` | `Some(v)` |

Only an absent member is left out when a value is written.

**Setting a member that admits `null` from an `Option`.** The builder setter
for an `Option<Option<T>>` field takes `impl TryInto<Option<Option<T>>>`, and
the standard library's `impl<T> From<T> for Option<T>` makes a plain
`Option<T>` satisfy that bound. So passing an `Option<T>` compiles, and its
`None` becomes `Some(None)`: the member is written as an explicit `null`,
not left out. Say which you mean:

```rust,ignore
// Leave the member out when there is no value:
.label(label.map(Some))   // Option<T> -> Option<Option<T>>
// Write `null` when there is no value (only where the spec gives null a meaning):
.label(Some(label))
```

This came in with 0.3, which made nullable optional members
`Option<Option<T>>`. Code written against 0.2, where the same setter took
`Option<T>`, still compiles unchanged, but where it passed `None` it now
writes `null` instead of leaving the member out.

## What it checks

Before generating anything, every vendored bundle is checked against the digest
the lockfile pins, and must name the slug, version and Type URI it is locked as.
A mismatch stops the build with `vendored bundle does not match trust-tasks.lock
— run trust-tasks check`. Builds never use the network.

## Third-party sources

A lockfile may also pin specifications from a third-party source: specifications
under an authority other than `https://trusttasks.org` (SPEC §6.5), declared
with `[sources.<name>]` in `trust-tasks.toml`. Each source's tasks get a
top-level module named for it, so source `acme`'s `payments/settle` 1.0 is
`tasks::acme::payments::settle::v1_0`. Identity is always the bundle's Type URI,
so a sourced `vault/get` and the registry's `vault/get` are different types and
never route into each other.

The build refuses:
- a source named like an official family in the same lock;
- a sourced bundle that claims the registry's authority;
- a sourced bundle with a framework slug (`trust-task*`, `trust-ceremony*`).

## Features

- **`publish`** (off by default) is the publisher's side. It builds registry
  bundles, `index.json` and the by-digest store from a `specs/` tree. It is what
  `trust-tasks registry build` and this repository's own codegen use. An
  application's build script never needs it.

## License

Apache-2.0.
