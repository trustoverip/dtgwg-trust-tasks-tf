//! The TSP version this binding speaks (binding `tsp/0.3` §2.2): TSP 1.0 and
//! nothing else. A message from a peer still on a TSP draft is refused from
//! its version marker as [`TspError::UnsupportedTspVersion`], before any key is
//! used or the sender resolved; an unknown 1.x MINOR is never a version
//! refusal.
//!
//! The fixtures are the shared TSP vectors in `fixtures/tsp/messages.json`,
//! which the TypeScript, Go and Dart TSP bindings also carry (inline today:
//! `trust-tasks-ts-tsp/test/fixtures.ts`, `trust-tasks-go/tsp/interop_test.go`,
//! `trust-tasks-dart-tsp/test/interop_test.dart`). All carry the binding's
//! `{type, document}` envelope from `did:example:alice` to `did:example:bob`,
//! sealed with the same parties' keys: alice signs with the Ed25519 seed of 32
//! `0x01` bytes, and bob's X25519 private key is 32 `0x66` bytes. HPKE draws a
//! fresh ephemeral key on every seal, so none is reproducible byte for byte.

use std::path::PathBuf;

use affinidi_tsp::PrivateVid;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::time::SystemTime;
use trust_tasks_rs::{
    NoValidator, Payload, PayloadPolicy, ProofPolicy, ProofVerifier, TrustTask, VerificationError,
};
use trust_tasks_tsp::{
    advertised_sender, pack_trust_task, unpack_trust_task, TspConsumer, TspError, TSP_VERSION,
};

fn fixture() -> Value {
    let path = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../fixtures/tsp/messages.json");
    serde_json::from_str(&std::fs::read_to_string(path).expect("read fixture")).expect("fixture")
}

/// The wire bytes of the fixture message `name`.
fn wire(name: &str) -> Vec<u8> {
    let fixture = fixture();
    let message = fixture["messages"]
        .as_array()
        .expect("messages")
        .iter()
        .find(|m| m["name"] == name)
        .unwrap_or_else(|| panic!("no fixture message {name}"));
    let hex = message["wire"].as_str().expect("wire");
    (0..hex.len())
        .step_by(2)
        .map(|i| u8::from_str_radix(&hex[i..i + 2], 16).expect("fixture hex"))
        .collect()
}

/// A TSP 1.0 (`YTSP-BAA`) Direct message packed by `affinidi-tsp` 0.5.0 — the
/// crate this binding seals with.
const RUST_TSP_1_0: &str = "tsp-1.0-affinidi-tsp";

/// A TSP Rev 3 (`YTSP-AAC`) Direct message packed by `affinidi-tsp-go`, the
/// TSP the Go binding used before it moved to TSP 1.0.
const GO_REV_3: &str = "tsp-rev-3-affinidi-tsp-go";

/// A TSP Rev 2 (`YTSP-AAB`) Direct message, HPKE-Auth sealed, packed by
/// `@openvtc/vti-tsp-js` 0.2.0, the TSP the TypeScript binding used before.
const VTI_TSP_JS_REV_2: &str = "tsp-rev-2-vti-tsp-js";

fn key(hex: &Value) -> [u8; 32] {
    let hex = hex.as_str().expect("key hex");
    let bytes: Vec<u8> = (0..hex.len())
        .step_by(2)
        .map(|i| u8::from_str_radix(&hex[i..i + 2], 16).expect("key hex"))
        .collect();
    bytes.try_into().expect("32-byte key")
}

/// The fixture party `vid`, from its Ed25519 seed and X25519 private key; the
/// public keys the fixture records must be the ones they derive.
fn party(vid: &str) -> PrivateVid {
    let keys = &fixture()["parties"][vid];
    let vid = PrivateVid::from_keys(vid, key(&keys["ed25519Seed"]), key(&keys["x25519Private"]));
    assert_eq!(vid.verifying_key, key(&keys["ed25519Public"]));
    assert_eq!(vid.encryption_key, key(&keys["x25519Public"]));
    vid
}

fn alice() -> PrivateVid {
    party("did:example:alice")
}

fn bob() -> PrivateVid {
    party("did:example:bob")
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
struct Echo {
    text: String,
}

impl Payload for Echo {
    const TYPE_URI: &'static str = "https://trusttasks.org/spec/example/echo/0.1";
}

/// Pins `ProofPolicy`'s verifier type on the `AcceptUnverified` arm.
struct NoVerifier;

#[async_trait::async_trait]
impl ProofVerifier for NoVerifier {
    async fn verify<P>(&self, _doc: &TrustTask<P>) -> Result<(), VerificationError>
    where
        P: Serialize + Send + Sync,
    {
        Ok(())
    }
}

/// Just after the 1.0 fixture's `issuedAt` (the fixture's `now`).
fn fixture_now() -> SystemTime {
    affinidi_time::parse_rfc3339(fixture()["now"].as_str().expect("now")).unwrap()
}

/// Run `wire` through [`TspConsumer::receive`]. The handler panics unless
/// `expect_handled`.
async fn receive(wire: &[u8], sender: &PrivateVid, expect_handled: bool) -> Result<(), TspError> {
    let bob = bob();
    TspConsumer::new()
        .receive::<Echo, Echo, NoVerifier, NoValidator, _, _>(
            wire,
            &bob,
            &sender.to_resolved(),
            &bob.id,
            ProofPolicy::<NoVerifier>::AcceptUnverified,
            PayloadPolicy::<NoValidator>::AcceptUnvalidated,
            fixture_now(),
            || "urn:uuid:00000000-0000-4000-8000-0000000000e1".to_string(),
            |doc, _parties| async move {
                assert!(expect_handled, "the handler ran");
                Ok(doc.respond_with(
                    "urn:uuid:00000000-0000-4000-8000-0000000000b1",
                    Echo { text: "ok".into() },
                ))
            },
        )
        .await
        .map(|_| ())
}

#[test]
fn seals_tsp_1_0() {
    assert_eq!(TSP_VERSION, "1.0");
    let doc: TrustTask<Value> = serde_json::from_value(json!({
        "id": "urn:uuid:00000000-0000-4000-8000-0000000000a1",
        "type": "https://trusttasks.org/spec/example/echo/0.1",
        "payload": { "text": "hi" },
    }))
    .unwrap();
    let wire = pack_trust_task(&doc, &alice(), &bob().to_resolved()).unwrap();
    // `-E##` is three bytes and `YTSP` three more; the version code follows:
    // `f8 10 00` is `-BAA`, TSP 1.0.
    assert_eq!(wire[6..9], [0xf8, 0x10, 0x00], "sealed in TSP 1.0");
}

#[tokio::test]
async fn opens_a_tsp_1_0_message_packed_by_affinidi_tsp() {
    let wire = wire(RUST_TSP_1_0);
    assert_eq!(advertised_sender(&wire).unwrap(), "did:example:alice");

    let (doc, handler) =
        unpack_trust_task::<Echo>(&wire, &bob(), &alice().to_resolved()).expect("opens");
    assert_eq!(doc.payload.text, "from affinidi-tsp");
    assert_eq!(handler.peer(), Some("did:example:alice"));
    assert_eq!(handler.local(), Some("did:example:bob"));

    receive(&wire, &alice(), true).await.expect("handled");
}

/// A peer still on a TSP draft is refused from the version marker, before any
/// key is used: by `advertised_sender`, so the caller never resolves it; by
/// `unpack_trust_task` with the right sender and with an unrelated one; and by
/// the guarded consumer, without running the handler.
#[tokio::test]
async fn refuses_a_tsp_draft_before_the_sender_is_needed() {
    let stranger = PrivateVid::generate("did:example:stranger");
    for (name, fixture_name) in [("Rev 3", GO_REV_3), ("Rev 2", VTI_TSP_JS_REV_2)] {
        let wire = wire(fixture_name);
        let major = |r: Result<(), TspError>| match r {
            Err(TspError::UnsupportedTspVersion { major }) => major,
            Err(other) => panic!("{name}: expected UnsupportedTspVersion, got {other:?}"),
            Ok(()) => panic!("{name}: a draft message opened"),
        };

        assert_eq!(major(advertised_sender(&wire).map(|_| ())), 0, "{name}");
        assert_eq!(
            major(unpack_trust_task::<Echo>(&wire, &bob(), &alice().to_resolved()).map(|_| ())),
            0,
            "{name}"
        );
        assert_eq!(
            major(unpack_trust_task::<Echo>(&wire, &bob(), &stranger.to_resolved()).map(|_| ())),
            0,
            "{name}: refused whatever sender is passed"
        );
        assert_eq!(major(receive(&wire, &alice(), false).await), 0, "{name}");
    }
}

/// MINOR never gates a message (TSP 1.0 §3.1): a 1.x message with a MINOR this
/// binding does not know is read like any other, so one that then fails to
/// open is an ordinary failure, not a version refusal. The signature covers the
/// header, so the bumped message no longer verifies.
#[tokio::test]
async fn an_unknown_tsp_minor_is_not_a_version_refusal() {
    let mut wire = wire(RUST_TSP_1_0);
    assert_eq!(wire[6..9], [0xf8, 0x10, 0x00]);
    wire[8] = 0x05; // TSP 1.5

    assert_eq!(advertised_sender(&wire).unwrap(), "did:example:alice");
    let not_a_version_refusal = |r: Result<(), TspError>| match r {
        Err(TspError::UnsupportedTspVersion { .. }) => panic!("refused on MINOR"),
        Err(_) => {}
        Ok(()) => panic!("a tampered message opened"),
    };
    not_a_version_refusal(
        unpack_trust_task::<Echo>(&wire, &bob(), &alice().to_resolved()).map(|_| ()),
    );
    not_a_version_refusal(receive(&wire, &alice(), false).await);
}
