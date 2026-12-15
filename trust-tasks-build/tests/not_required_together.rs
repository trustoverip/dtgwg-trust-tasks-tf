//! A `not` whose only keyword is a `required` list of two or more members
//! says "not all of these at once" (`provision/integration` 0.4/0.5's
//! `BootstrapRequest`: `kemKey` or `mlKem1024Key`, never both). typify reads
//! each member a `not.required` names as one the object may not carry, so it
//! dropped `kemKey` and `mlKem1024Key` from the generated struct and the type
//! refused every request carrying either key. The generated struct must keep
//! both as optional members.

use serde_json::json;
use trust_tasks_build::{generate_module, Bundle, Target};

fn bundle() -> Bundle {
    let schema = json!({
        "$schema": "https://json-schema.org/draft/2020-12/schema",
        "$id": "https://trusttasks.org/spec/example/not-together/0.1",
        "title": "Example NotTogether 0.1 — request payload",
        "type": "object",
        "additionalProperties": false,
        "required": ["id"],
        "properties": {
            "id": {"type": "string"},
            "first": {"type": "string"},
            "second": {"type": "string"}
        },
        "not": {"required": ["first", "second"]}
    });
    let bundle = json!({
        "bundleVersion": 1,
        "typeUri": "https://trusttasks.org/spec/example/not-together/0.1",
        "slug": "example/not-together",
        "version": "0.1",
        "status": "draft",
        "deprecation": null,
        "extends": null,
        "policy": {
            "bearer": false,
            "proofRequired": {"request": false, "response": false},
            "issuedAtRequired": {"request": false, "response": false},
            "recipientRequired": {"request": false, "response": false},
            "maxDocumentBytes": {"request": null, "response": null}
        },
        "errorCodes": [],
        "schema": schema,
        "responseSchema": null
    });
    Bundle::from_slice(&serde_json::to_vec(&bundle).unwrap()).expect("fixture bundle")
}

#[test]
fn members_a_not_forbids_together_stay_in_the_generated_struct() {
    for target in [Target::runtime_crate(), Target::application()] {
        let source = generate_module(&bundle(), &target).expect("generate");
        let file = syn::parse_file(&source).expect("generated module parses");
        let payload = file
            .items
            .iter()
            .find_map(|i| match i {
                syn::Item::Struct(s) if s.ident == "Payload" => Some(s),
                _ => None,
            })
            .unwrap_or_else(|| panic!("no Payload struct in:\n{source}"));
        let fields: Vec<String> = payload
            .fields
            .iter()
            .filter_map(|f| f.ident.as_ref().map(|i| i.to_string()))
            .collect();
        for member in ["id", "first", "second"] {
            assert!(
                fields.iter().any(|f| f == member),
                "`{member}` dropped from Payload: {fields:?}"
            );
        }
    }
}
