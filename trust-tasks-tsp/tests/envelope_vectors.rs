//! Runs the shared envelope vectors in `fixtures/tsp/envelopes.json` (binding
//! `tsp/0.3` §2, §2.1, §4) through [`Envelope`]: the envelope a producer
//! builds, the delivery ids it accepts, and how a consumer reads — or refuses
//! — each decrypted payload. The TypeScript, Go and Dart TSP bindings run the
//! same file.

use std::path::PathBuf;

use serde_json::Value;
use trust_tasks_rs::TrustTask;
use trust_tasks_tsp::{Envelope, TspError};

fn fixture() -> Value {
    let path = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../fixtures/tsp/envelopes.json");
    serde_json::from_str(&std::fs::read_to_string(path).expect("read fixture")).expect("fixture")
}

fn cases(section: &str) -> Vec<Value> {
    fixture()[section].as_array().expect(section).clone()
}

/// The failure name a refusal maps to in the fixture.
fn failure_name(e: &TspError) -> &'static str {
    match e {
        TspError::InvalidBody(_) => "invalidBody",
        TspError::WrongEnvelopeType(_) => "wrongEnvelopeType",
        other => panic!("not an envelope failure: {other:?}"),
    }
}

#[test]
fn encode_vectors() {
    let cases = cases("encode");
    assert!(!cases.is_empty());
    for case in cases {
        let name = case["name"].as_str().unwrap();
        let doc: TrustTask<Value> = serde_json::from_value(case["document"].clone()).unwrap();
        let mut envelope = Envelope::new(&doc).unwrap();
        if let Some(id) = case["deliveryId"].as_str() {
            envelope = envelope.with_delivery_id(id).unwrap();
        }
        let expected = case["envelope"].as_str().unwrap();
        let written = String::from_utf8(envelope.to_bytes()).unwrap();
        // What every runtime must agree on: the same JSON value.
        assert_eq!(
            serde_json::from_str::<Value>(&written).unwrap(),
            serde_json::from_str::<Value>(expected).unwrap(),
            "{name}"
        );
        // And, for this crate, the same bytes.
        assert_eq!(written, expected, "{name}");
    }
}

#[test]
fn delivery_id_vectors() {
    let doc: TrustTask<Value> =
        serde_json::from_value(cases("encode")[0]["document"].clone()).unwrap();
    for case in cases("deliveryIds") {
        let id = case["deliveryId"].as_str().unwrap();
        let got = match Envelope::new(&doc).unwrap().with_delivery_id(id) {
            Ok(envelope) => {
                assert_eq!(envelope.delivery_id(), Some(id));
                "ok"
            }
            Err(_) => "invalidDeliveryId",
        };
        assert_eq!(got, case["expect"], "{} characters", id.chars().count());
    }
}

#[test]
fn decode_vectors() {
    let cases = cases("decode");
    assert!(!cases.is_empty());
    for case in cases {
        let name = case["name"].as_str().unwrap();
        let payload = case["payload"].as_str().unwrap();
        match (
            Envelope::from_bytes(payload.as_bytes()),
            case["expect"].as_str().unwrap(),
        ) {
            (Ok(envelope), "ok") => {
                assert_eq!(envelope.document(), &case["document"], "{name}");
                assert_eq!(
                    envelope.delivery_id(),
                    case["deliveryId"].as_str(),
                    "{name}"
                );
            }
            (Ok(_), expect) => panic!("{name}: opened, expected {expect}"),
            (Err(e), expect) => assert_eq!(failure_name(&e), expect, "{name}: {e}"),
        }
    }
}
