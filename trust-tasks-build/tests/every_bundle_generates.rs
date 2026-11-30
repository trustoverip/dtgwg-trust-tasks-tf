//! Every registry bundle generates a Rust module.
//!
//! An application pins the versions it speaks and `trust-tasks-build`
//! generates their types from the registry's bundles through typify. This
//! repository's own Rust build no longer generates a consumer-side-only version
//! (the prebuilt modules are frozen), so a schema typify cannot take reached
//! every consumer before anything here noticed: #1441 put `if`/`then`/`else`
//! where typify merges schemas into `vta/pcs/member/attest/0.2`, typify panicked
//! ("if/then/else schemas are not supported"), and every Rust project pinning
//! that version stopped building until #1443.
//!
//! A schema construct is fine or not by what typify does with it where it
//! sits — `if`/`then`/`else` inside a `oneOf` variant generates, at the top
//! level it does not — so this runs the generator itself over every bundle,
//! rather than listing keywords.
//!
//! Ignored by default: it reads the bundles `npm run build-bundles` writes into
//! `website/specs/` (or `TT_BUNDLES_DIR`), which a plain `cargo test` has not
//! built. The deploy workflow runs it right after building them:
//!
//! ```sh
//! npm run build-bundles
//! cargo test -p trust-tasks-build --test every_bundle_generates -- --ignored
//! ```

use std::panic;
use std::path::{Path, PathBuf};

use trust_tasks_build::{generate_module, Bundle, Target};

#[test]
#[ignore = "needs the bundles `npm run build-bundles` writes"]
fn every_registry_bundle_generates_a_rust_module() {
    let dir = std::env::var_os("TT_BUNDLES_DIR")
        .map(PathBuf::from)
        .unwrap_or_else(|| Path::new(env!("CARGO_MANIFEST_DIR")).join("../website/specs"));
    assert!(
        dir.is_dir(),
        "no bundles at {} — run `npm run build-bundles` first",
        dir.display()
    );
    let bundles = bundle_files(&dir);
    assert!(
        !bundles.is_empty(),
        "no bundle.json under {}",
        dir.display()
    );

    // typify reports an unsupported construct by panicking; collect them all
    // rather than stopping at the first, and keep its debug dumps out of the log.
    let hook = panic::take_hook();
    panic::set_hook(Box::new(|_| {}));
    let mut failures = Vec::new();
    for file in &bundles {
        let bytes = std::fs::read(file).expect("readable bundle");
        let bundle = match Bundle::from_slice(&bytes) {
            Ok(b) => b,
            Err(e) => {
                failures.push(format!("{}: not a bundle: {e}", file.display()));
                continue;
            }
        };
        let id = format!("{}/{}", bundle.slug, bundle.version);
        match panic::catch_unwind(|| generate_module(&bundle, &Target::application())) {
            Ok(Ok(_)) => {}
            Ok(Err(e)) => failures.push(format!("{id}: {e}")),
            Err(p) => {
                let msg = p
                    .downcast_ref::<String>()
                    .cloned()
                    .or_else(|| p.downcast_ref::<&str>().map(|s| (*s).to_string()))
                    .unwrap_or_else(|| "panicked".to_string());
                failures.push(format!(
                    "{id}: the generator panicked: {}",
                    msg.lines().next().unwrap_or("")
                ));
            }
        }
    }
    panic::set_hook(hook);

    assert!(
        failures.is_empty(),
        "{} of {} bundles do not generate a Rust module — an application pinning one cannot build. \
         State a rule typify cannot take (e.g. if/then/else at the top level) in the \
         specification's Processing section instead (see vta/pcs/member/attest/0.2, item 1):\n  {}",
        failures.len(),
        bundles.len(),
        failures.join("\n  ")
    );
}

fn bundle_files(dir: &Path) -> Vec<PathBuf> {
    let mut out = Vec::new();
    for entry in std::fs::read_dir(dir).expect("readable bundles directory") {
        let path = entry.expect("directory entry").path();
        if path.is_dir() {
            out.extend(bundle_files(&path));
        } else if path.file_name().is_some_and(|n| n == "bundle.json") {
            out.push(path);
        }
    }
    out.sort();
    out
}
