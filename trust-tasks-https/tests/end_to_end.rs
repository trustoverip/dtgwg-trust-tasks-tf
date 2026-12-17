//! End-to-end exercise of the HTTPS binding.
//!
//! Spins up a real `HttpsServer` on an ephemeral port and makes real
//! [`HttpsClient`] calls against it. Covers:
//!
//! * Success path: `acl/grant` → `#response`.
//! * Auth-derived identity-mismatch: in-band issuer ≠ bearer-resolved VID
//!   produces an HTTP 422 + `identity_mismatch` document.
//! * Unsupported type: a Type URI the server has no handler for produces
//!   HTTP 422 + `unsupported_type`.
//! * Spec-handler rejection: an authenticated but unauthorized sender
//!   produces `permission_denied`.
//! * The security regressions this crate has had to fix: the attribution
//!   gate, the route-before-verify ordering, request/response binding on
//!   the client, discovery privacy, the status table, and `Content-Type`.

// Exercises the prebuilt specification modules on purpose; they are deprecated
// in favour of generating the tasks an application uses (trust-tasks-build).
#![allow(deprecated)]

use std::net::SocketAddr;
use std::sync::atomic::{AtomicUsize, Ordering as AtomicOrdering};
use std::sync::{Arc, Mutex};

use serde::Serialize;
use std::time::SystemTime;
use tokio::net::TcpListener;
use trust_tasks_https::{BearerAuth, ClientError, HttpsClient, HttpsServer};
use trust_tasks_rs::{
    specs::acl::{grant, list, revoke, show},
    specs::task_consent::granted::v0_1 as granted,
    specs::trust_task_discovery::v0_3 as discovery,
    DocumentDigest, FreshnessPolicy, InMemoryReplayGuard, Payload, Proof, ProofVerifier,
    RejectReason, ReplayGuard, ReplayGuardError, ReplayVerdict, StandardCode, TrustTask, TypeUri,
    VerificationError,
};

const SERVER_VID: &str = "did:web:maintainer.example";

/// Test verifier that accepts every proof. Used by fixtures that need
/// to exercise the verifier-configured path without standing up a
/// cryptosuite implementation.
struct AcceptAllVerifier;

#[async_trait::async_trait]
impl ProofVerifier for AcceptAllVerifier {
    async fn verify<P>(&self, _doc: &TrustTask<P>) -> Result<(), VerificationError>
    where
        P: Serialize + Send + Sync,
    {
        Ok(())
    }
}

/// Test verifier that rejects every proof with `SignatureInvalid`. Used
/// by the proof-invalid integration test.
struct RejectAllVerifier;

#[async_trait::async_trait]
impl ProofVerifier for RejectAllVerifier {
    async fn verify<P>(&self, _doc: &TrustTask<P>) -> Result<(), VerificationError>
    where
        P: Serialize + Send + Sync,
    {
        Err(VerificationError::SignatureInvalid)
    }
}

/// Which proof-handling strategy the test server uses.
enum VerifierMode {
    /// No verifier configured — server falls back to "reject any
    /// proof-bearing document with `malformed_request`".
    None,
    /// Accept every proof. Used by the happy-path tests against
    /// REQUIRED specs (acl/grant, acl/revoke).
    AcceptAll,
    /// Reject every proof with `SignatureInvalid`. Used to exercise
    /// the `proof_invalid` path.
    RejectAll,
}

/// Build the test server's app router and bind to localhost:0 (kernel
/// chooses a free port). Returns the address the OS picked.
async fn spawn_server_with(verifier: VerifierMode) -> SocketAddr {
    let auth = BearerAuth::from_pairs([
        ("alice", "did:web:alice.example"),
        ("eve", "did:web:eve.example"),
    ]);

    let mut builder = HttpsServer::builder()
        .local_vid(SERVER_VID)
        .with_auth(auth)
        .on::<grant::v0_2::Payload, _>(|req, _ctx| {
            Ok(grant::v0_2::Response::builder()
                .entry(req.payload.entry.clone())
                .try_into()
                .expect("acl grant response builder"))
        })
        .on::<revoke::v0_2::Payload, _>(|_req, _ctx| {
            Ok(revoke::v0_2::Response::builder()
                .entry(Option::<revoke::v0_2::AclEntry>::None)
                .try_into()
                .expect("acl revoke response builder"))
        })
        // acl/list is `proofRequirement: RECOMMENDED` — the binding
        // accepts proofless requests for it regardless of verifier
        // configuration. The handler also exercises the
        // PermissionDenied path for the authorization test: only alice
        // is on the ACL, so an authenticated eve is refused *by the
        // handler* (as distinct from the attribution gate upstream,
        // which refuses an unattributable caller before this runs).
        // A fire-and-forget spec (`sync/event` defines no `$defs.Response`)
        // registered through `on_ack`. `on` cannot take it — those specs get
        // no `RequestPayload` impl — which is the whole point of the split.
        .on_ack::<granted::Payload, _>(|_req, _ctx| Ok(()))
        .on::<list::v0_3::Payload, _>(|_req, ctx| {
            if ctx.authenticated_sender.as_deref() != Some("did:web:alice.example") {
                return Err(RejectReason::PermissionDenied {
                    reason: "list is restricted".into(),
                });
            }
            // SPEC §4.8.1 resolved parties are available to handlers
            // without re-running resolve_parties — assert the wiring so
            // a regression fails the happy_path_acl_list test below.
            assert_eq!(
                ctx.resolved.issuer.as_deref(),
                Some("did:web:alice.example")
            );
            assert_eq!(ctx.resolved.recipient.as_deref(), Some(SERVER_VID));
            Ok(list_response())
        })
        // Auto-advertise the registered handlers (and discovery itself) via
        // trust-task-discovery.
        .enable_discovery();

    builder = match verifier {
        VerifierMode::None => builder,
        // The stub verifiers resolve nothing, so the fixture's `did:web`
        // proofs may reach them; the `did:key`-only default is pinned by
        // `default_did_method_screen_*` below.
        VerifierMode::AcceptAll => builder
            .with_verifier(AcceptAllVerifier)
            .allow_any_did_method(),
        VerifierMode::RejectAll => builder
            .with_verifier(RejectAllVerifier)
            .allow_any_did_method(),
    };

    let server = builder.build();

    let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let addr = listener.local_addr().unwrap();
    let app = server.into_router();
    tokio::spawn(async move {
        axum::serve(listener, app).await.unwrap();
    });
    addr
}

/// Default fixture for tests that don't care about proof handling —
/// `VerifierMode::AcceptAll` covers both proof-bearing and proofless
/// flows on the bundled handlers.
async fn spawn_server() -> SocketAddr {
    spawn_server_with(VerifierMode::AcceptAll).await
}

/// An `acl/grant/0.2` entry. 0.2 requires every authority axis (`act`,
/// `keys`, `capabilities`) to be stated; there is no default.
fn acl_entry(subject: &str, role: &str) -> grant::v0_2::AclEntry {
    serde_json::from_value(serde_json::json!({
        "subject": subject,
        "role": role,
        "act": { "scope": "all" },
        "keys": { "scope": "all" },
        "capabilities": { "scope": "ceiling" }
    }))
    .expect("a valid acl/grant/0.2 entry")
}

fn entry() -> grant::v0_2::AclEntry {
    acl_entry("did:web:carol.example", "admin")
}

fn grant_payload() -> grant::v0_2::Payload {
    grant::v0_2::Payload::builder()
        .entry(entry())
        .try_into()
        .expect("acl grant payload builder")
}

fn list_response() -> list::v0_3::Response {
    list::v0_3::Response::builder()
        .entries(Vec::new())
        .try_into()
        .expect("acl list response builder")
}

fn build_client(addr: SocketAddr, my_vid: &str, my_token: Option<&str>) -> HttpsClient {
    let mut builder = HttpsClient::builder()
        .server_url(format!("http://{addr}"))
        .server_vid(SERVER_VID)
        .my_vid(my_vid);
    if let Some(t) = my_token {
        builder = builder.my_token(t);
    }
    builder.build().unwrap()
}

/// Happy path via `acl/list` — a `proofRequirement: RECOMMENDED` spec
/// the server accepts without a proof (independent of verifier
/// configuration).
#[tokio::test]
async fn happy_path_acl_list() {
    let addr = spawn_server().await;
    let client = build_client(addr, "did:web:alice.example", Some("alice"));

    let req = TrustTask::for_payload("urn:uuid:test-list-1", list::v0_3::Payload::default());

    let resp = client.send::<list::v0_3::Payload>(req).await.unwrap();

    assert_eq!(
        resp.type_uri,
        "https://trusttasks.org/spec/acl/list/0.3#response"
            .parse::<TypeUri>()
            .unwrap()
    );
    assert!(resp.payload.entries.is_empty());
    assert!(resp.payload.next_cursor.is_none());
    assert_eq!(resp.thread_id.as_deref(), Some("urn:uuid:test-list-1"));
    // Server's response addresses the original producer.
    assert_eq!(resp.recipient.as_deref(), Some("did:web:alice.example"));
}

#[tokio::test]
async fn identity_mismatch_when_in_band_issuer_differs_from_token() {
    let addr = spawn_server().await;
    // Send as alice (bearer = alice) but claim to be carol (in-band issuer).
    let client = build_client(addr, "did:web:carol.example", Some("alice"));

    let req = TrustTask::for_payload("urn:uuid:test-mismatch", grant_payload());

    let err = client.send::<grant::v0_2::Payload>(req).await.unwrap_err();

    match err {
        ClientError::TrustTaskError { http_status, error } => {
            // Binding spec §4: identityMismatch is in the flat 422 bucket.
            assert_eq!(http_status, 422);
            assert_eq!(error.payload.code, StandardCode::IdentityMismatch.into());
            // SPEC §12.4: message MUST NOT name either VID.
            let msg = error.payload.message.as_deref().unwrap_or("");
            assert!(!msg.contains("alice"), "wire leak: {msg}");
            assert!(!msg.contains("carol"), "wire leak: {msg}");
        }
        other => panic!("expected TrustTaskError, got {other:?}"),
    }
}

#[tokio::test]
async fn unsupported_type_for_unregistered_uri() {
    let addr = spawn_server().await;
    let client = build_client(addr, "did:web:alice.example", Some("alice"));

    // We send an acl/show request — the test server didn't register a
    // handler for it, so the dispatcher returns UnsupportedType.
    let req = TrustTask::for_payload(
        "urn:uuid:test-unsupported",
        show::v0_2::Payload::builder()
            .subject("did:web:bob.example")
            .try_into()
            .expect("acl show payload builder"),
    );

    let err = client.send::<show::v0_2::Payload>(req).await.unwrap_err();

    match err {
        ClientError::TrustTaskError { http_status, error } => {
            assert_eq!(http_status, 422);
            assert_eq!(error.payload.code, StandardCode::UnsupportedType.into());
        }
        other => panic!("expected TrustTaskError, got {other:?}"),
    }
}

#[tokio::test]
async fn discovery_advertises_registered_handlers() {
    let addr = spawn_server().await;
    let client = build_client(addr, "did:web:alice.example", Some("alice"));

    // Empty pattern list ⇒ "give me everything".
    let req = TrustTask::for_payload("urn:uuid:test-discover-all", discovery::Payload::default());

    let resp = client.send::<discovery::Payload>(req).await.unwrap();

    let mut got: Vec<&str> = resp.payload.supported_types.iter().map(uri_of).collect();
    got.sort();
    // Discovery itself is advertised in every version the server answers;
    // the superseded ones are asserted on their own below, so this list is
    // the one that holds after they are withdrawn.
    assert!(got.contains(&"https://trusttasks.org/spec/trust-task-discovery/0.3"));
    got.retain(|uri| !uri.contains("/spec/trust-task-discovery/"));
    assert_eq!(
        got,
        vec![
            "https://trusttasks.org/spec/acl/grant/0.2",
            "https://trusttasks.org/spec/acl/list/0.3",
            "https://trusttasks.org/spec/acl/revoke/0.2",
            // Registered via `on_ack` — a fire-and-forget handler is a
            // handler, so discovery advertises it like any other.
            "https://trusttasks.org/spec/task-consent/granted/0.1",
        ],
        "enable_discovery() should advertise the registered handlers"
    );
    // SPEC §5.1.1: the full release, PATCH included.
    assert_eq!(
        resp.payload
            .framework_version
            .as_ref()
            .map(|v| v.to_string()),
        Some("0.7.0".to_string())
    );

    // SPEC §4.4.1: the success response carries the #response variant
    // of the request's Type URI.
    assert_eq!(
        resp.type_uri,
        "https://trusttasks.org/spec/trust-task-discovery/0.3#response"
            .parse::<TypeUri>()
            .unwrap()
    );
    assert_eq!(
        resp.thread_id.as_deref(),
        Some("urn:uuid:test-discover-all")
    );
}

/// `trust-task-discovery/0.3` end to end: `enable_discovery()` advertises the
/// acceptance window the server enforces — its freshness policy, set here
/// *after* `enable_discovery()` to pin that the advertised window is the
/// applied one whatever the builder order — and the response on the wire is
/// the 0.3 shape.
#[tokio::test]
async fn discovery_0_3_advertises_the_enforced_acceptance_window() {
    let server = HttpsServer::builder()
        .local_vid(SERVER_VID)
        .with_auth(BearerAuth::from_pairs([("alice", "did:web:alice.example")]))
        .on::<list::v0_3::Payload, _>(|_req, _ctx| Ok(list_response()))
        .enable_discovery()
        .freshness(
            FreshnessPolicy::consequential()
                .with_max_age(std::time::Duration::from_secs(600))
                .with_skew(std::time::Duration::from_secs(30)),
        )
        .build();
    let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let addr = listener.local_addr().unwrap();
    let app = server.into_router();
    tokio::spawn(async move {
        axum::serve(listener, app).await.unwrap();
    });

    // The raw wire form first: a 0.3 request, a 0.3 response carrying the
    // window at the top level.
    let raw = reqwest::Client::new()
        .post(format!("http://{addr}/trust-tasks"))
        .header("authorization", "Bearer alice")
        .header("content-type", "application/json")
        .body(
            serde_json::json!({
                "id": "urn:uuid:test-discover-window",
                "type": "https://trusttasks.org/spec/trust-task-discovery/0.3",
                "issuer": "did:web:alice.example",
                "recipient": SERVER_VID,
                "issuedAt": trust_tasks_rs::issued_at_now().to_string(),
                "payload": { "patterns": ["acl/*"] }
            })
            .to_string(),
        )
        .send()
        .await
        .unwrap();
    assert_eq!(raw.status(), reqwest::StatusCode::OK);
    let body: serde_json::Value = raw.json().await.unwrap();
    assert_eq!(
        body["type"],
        "https://trusttasks.org/spec/trust-task-discovery/0.3#response"
    );
    assert_eq!(
        body["payload"],
        serde_json::json!({
            "supportedTypes": ["https://trusttasks.org/spec/acl/list/0.3"],
            "frameworkVersion": "0.7.0",
            "acceptanceWindow": { "maxAgeSeconds": 600, "clockSkewSeconds": 30 }
        })
    );

    // And the typed client reads it back.
    let client = build_client(addr, "did:web:alice.example", Some("alice"));
    let resp = client
        .send::<discovery::Payload>(TrustTask::for_payload(
            "urn:uuid:test-discover-window-typed",
            discovery::Payload::default(),
        ))
        .await
        .unwrap();
    let window = resp.payload.acceptance_window.expect("window advertised");
    assert_eq!(window.max_age_seconds.get(), 600);
    assert_eq!(window.clock_skew_seconds, 30);
}

/// `with_discovery` answers from the caller's registry as given: it states a
/// window only when the registry does, because the server cannot know the
/// registry describes this server.
#[tokio::test]
async fn with_discovery_states_only_the_registry_s_window() {
    let server = HttpsServer::builder()
        .local_vid(SERVER_VID)
        .with_auth(BearerAuth::from_pairs([("alice", "did:web:alice.example")]))
        .with_discovery(
            trust_tasks_rs::discovery::DiscoveryRegistry::new()
                .with_str("https://trusttasks.org/spec/acl/list/0.3"),
        )
        .build();
    let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let addr = listener.local_addr().unwrap();
    let app = server.into_router();
    tokio::spawn(async move {
        axum::serve(listener, app).await.unwrap();
    });

    let client = build_client(addr, "did:web:alice.example", Some("alice"));
    let resp = client
        .send::<discovery::Payload>(TrustTask::for_payload(
            "urn:uuid:test-discover-registry",
            discovery::Payload::default(),
        ))
        .await
        .unwrap();
    assert!(resp.payload.acceptance_window.is_none());
    assert_eq!(
        resp.payload
            .supported_types
            .iter()
            .map(uri_of)
            .collect::<Vec<_>>(),
        vec!["https://trusttasks.org/spec/acl/list/0.3"]
    );
}

#[tokio::test]
async fn discovery_filter_returns_only_matching_slugs() {
    let addr = spawn_server().await;
    let client = build_client(addr, "did:web:alice.example", Some("alice"));

    let req = TrustTask::for_payload(
        "urn:uuid:test-discover-acl",
        discovery::Payload::builder()
            .patterns(vec!["acl/*"
                .parse::<discovery::PayloadPatternsItem>()
                .unwrap()])
            .try_into()
            .expect("discovery payload builder"),
    );

    let resp = client.send::<discovery::Payload>(req).await.unwrap();

    let mut got: Vec<&str> = resp.payload.supported_types.iter().map(uri_of).collect();
    got.sort();
    assert_eq!(
        got,
        vec![
            "https://trusttasks.org/spec/acl/grant/0.2",
            "https://trusttasks.org/spec/acl/list/0.3",
            "https://trusttasks.org/spec/acl/revoke/0.2",
        ],
        "acl/* should match the three acl handlers but not trust-task-discovery"
    );
}

fn uri_of(entry: &discovery::ResponseSupportedTypesItem) -> &str {
    match entry {
        discovery::ResponseSupportedTypesItem::Uri(s) => s.as_str(),
        discovery::ResponseSupportedTypesItem::Object { type_, .. } => type_.as_str(),
        // Generated enums are `#[non_exhaustive]` as of trust-tasks-rs 0.14:
        // a variant added to the schema is no longer a source break here.
        _ => panic!("unrecognised discovery entry variant"),
    }
}

/// SPEC §7.2 item 7 (REQUIRED clause). `acl/grant` has
/// `proofRequirement.requirement: REQUIRED` in front matter, so codegen
/// emits `IS_PROOF_REQUIRED = true`. The server MUST reject a proofless
/// `acl/grant` request with `proof_required`, regardless of whether the
/// binding has its own verifier.
#[tokio::test]
async fn proof_required_when_spec_requires_and_doc_lacks_proof() {
    let addr = spawn_server().await;
    let client = build_client(addr, "did:web:alice.example", Some("alice"));

    // No proof on a REQUIRED spec.
    let req = TrustTask::for_payload("urn:uuid:test-proof-required", grant_payload());

    let err = client.send::<grant::v0_2::Payload>(req).await.unwrap_err();

    match err {
        ClientError::TrustTaskError { http_status, error } => {
            // Binding spec §4: proofRequired is in the flat 422 bucket.
            assert_eq!(http_status, 422);
            assert_eq!(error.payload.code, StandardCode::ProofRequired.into());
        }
        other => panic!("expected TrustTaskError, got {other:?}"),
    }
}

/// SPEC §8.1 — under `identity_mismatch`, the response MUST address the
/// transport-authenticated peer, not the contested in-band issuer. The
/// PR added a proof-bearing rejection earlier in the pipeline; this test
/// pins that identity_mismatch still wins (it runs before proof
/// handling), and that no identity oracle is created by the new path.
#[tokio::test]
async fn proof_bearing_with_identity_mismatch_routes_to_transport_peer() {
    let addr = spawn_server().await;
    // Send as alice (bearer = alice) but claim to be carol (in-band issuer).
    let client = build_client(addr, "did:web:carol.example", Some("alice"));

    let mut req = TrustTask::for_payload("urn:uuid:test-proof-and-mismatch", grant_payload());
    req.proof = Some(
        Proof {
            proof_type: "DataIntegrityProof".into(),
            cryptosuite: "eddsa-rdfc-2022".into(),
            verification_method: "did:web:carol.example#key-1".into(),
            created: trust_tasks_rs::issued_at_now(),
            proof_purpose: "assertionMethod".into(),
            proof_value: "z3kg".into(),
            extra: Default::default(),
        }
        .into(),
    );

    let err = client.send::<grant::v0_2::Payload>(req).await.unwrap_err();

    match err {
        ClientError::TrustTaskError { http_status, error } => {
            assert_eq!(http_status, 422);
            // §8.1: identity_mismatch wins over the proof-rejection
            // path because the in-band issuer is contested and we
            // MUST NOT leak that "your proof was rejected" to a
            // potential impostor.
            assert_eq!(error.payload.code, StandardCode::IdentityMismatch.into());
            // Wire message MUST NOT name either VID.
            let msg = error.payload.message.as_deref().unwrap_or("");
            assert!(!msg.contains("alice"), "wire leak: {msg}");
            assert!(!msg.contains("carol"), "wire leak: {msg}");
        }
        other => panic!("expected TrustTaskError, got {other:?}"),
    }
}

/// SECURITY: with no proof verifier configured, a producer-supplied
/// proof represents an integrity assertion the server cannot honour;
/// silently dropping it would mislead the producer. The server MUST
/// reject with `malformed_request`.
#[tokio::test]
async fn proof_bearing_document_rejected_when_server_has_no_verifier() {
    // Explicitly use the no-verifier fixture — the default fixture
    // configures an AcceptAllVerifier which would accept this proof.
    let addr = spawn_server_with(VerifierMode::None).await;
    let client = build_client(addr, "did:web:alice.example", Some("alice"));

    let mut req = TrustTask::for_payload("urn:uuid:test-proof-rejected", grant_payload());
    req.proof = Some(
        Proof {
            proof_type: "DataIntegrityProof".into(),
            cryptosuite: "eddsa-rdfc-2022".into(),
            verification_method: "did:web:alice.example#key-1".into(),
            created: trust_tasks_rs::issued_at_now(),
            proof_purpose: "assertionMethod".into(),
            proof_value: "z3kg".into(),
            extra: Default::default(),
        }
        .into(),
    );

    let err = client.send::<grant::v0_2::Payload>(req).await.unwrap_err();

    match err {
        ClientError::TrustTaskError { http_status, error } => {
            assert_eq!(http_status, 400);
            assert_eq!(error.payload.code, StandardCode::MalformedRequest.into());
            let msg = error.payload.message.as_deref().unwrap_or("");
            // Message MUST cite spec + policy but MUST NOT name the
            // server's configuration (no "verifier", no "configured" —
            // those would let a probe fingerprint the deployment).
            assert!(
                msg.contains("policy") && msg.contains("§7.2"),
                "message should cite the spec rule, not internals: {msg}"
            );
            assert!(!msg.contains("verifier"), "wire leak (config): {msg}");
            assert!(!msg.contains("configured"), "wire leak (config): {msg}");
        }
        other => panic!("expected TrustTaskError, got {other:?}"),
    }
}

/// Happy path against the REQUIRED-proof spec `acl/grant`. The
/// fixture's `AcceptAllVerifier` accepts the proof; the dispatch
/// closure's `IS_PROOF_REQUIRED` check is satisfied because the
/// document carries one. End-to-end re-enables the original
/// happy-path test that the earlier IS_PROOF_REQUIRED fix had to
/// disable (no verifier hook existed at that point).
#[tokio::test]
async fn happy_path_acl_grant_with_verifier() {
    let addr = spawn_server().await; // default fixture: AcceptAll
    let client = build_client(addr, "did:web:alice.example", Some("alice"));

    let mut req = TrustTask::for_payload("urn:uuid:test-grant-verified", grant_payload());
    req.proof = Some(
        Proof {
            proof_type: "DataIntegrityProof".into(),
            cryptosuite: "eddsa-rdfc-2022".into(),
            verification_method: "did:web:alice.example#key-1".into(),
            created: trust_tasks_rs::issued_at_now(),
            proof_purpose: "assertionMethod".into(),
            proof_value: "z3kg".into(),
            extra: Default::default(),
        }
        .into(),
    );

    let resp = client.send::<grant::v0_2::Payload>(req).await.unwrap();

    assert_eq!(
        resp.type_uri,
        "https://trusttasks.org/spec/acl/grant/0.2#response"
            .parse::<TypeUri>()
            .unwrap()
    );
    assert_eq!(&*resp.payload.entry.role, "admin");
    assert_eq!(resp.recipient.as_deref(), Some("did:web:alice.example"));
}

/// Verifier returns `Err` → server rejects with `proofInvalid`, carrying the
/// constant wire message and **not** the verifier's own description. Pins the
/// `RejectReason::ProofInvalid` mapping, the configured-verifier failure path
/// on the binding, and the §10.4 rule that the message says nothing the
/// verifier learned.
///
/// This test asserted the opposite — `msg.contains("signature")` — until
/// `trust-tasks-rs` 0.11.18, under the name
/// `proof_invalid_when_verifier_rejects`. A verifier's error text names DIDs
/// the consumer tried to resolve, whether a resolver answered, and what a
/// fetched DID document contained; the party reading it is by construction
/// unauthenticated, because the proof did not verify. SPEC §12.4 states the
/// rule for `identityMismatch` and generalises it to every standard code:
/// messages are "derived from the code identifier and the *Trust Task
/// specification*'s public vocabulary, not from consumer-side authentication
/// context".
///
/// The companion assertion below keeps the original intent — the detail is
/// still *available*, on `RejectReason`'s `Display`, which is the operator's
/// log line. Sanitising the wire did not discard it.
#[tokio::test]
async fn proof_invalid_wire_message_withholds_the_verifier_description() {
    let addr = spawn_server_with(VerifierMode::RejectAll).await;
    let client = build_client(addr, "did:web:alice.example", Some("alice"));

    // `acl/list` is RECOMMENDED, so the test isolates the verifier-
    // rejects path from the IS_PROOF_REQUIRED path.
    let mut req = TrustTask::for_payload(
        "urn:uuid:test-proof-invalid",
        list::v0_3::Payload::default(),
    );
    req.proof = Some(
        Proof {
            proof_type: "DataIntegrityProof".into(),
            cryptosuite: "eddsa-rdfc-2022".into(),
            verification_method: "did:web:alice.example#key-1".into(),
            created: trust_tasks_rs::issued_at_now(),
            proof_purpose: "assertionMethod".into(),
            proof_value: "z3kg".into(),
            extra: Default::default(),
        }
        .into(),
    );

    let err = client.send::<list::v0_3::Payload>(req).await.unwrap_err();

    match err {
        ClientError::TrustTaskError { http_status, error } => {
            assert_eq!(http_status, 422);
            assert_eq!(error.payload.code, StandardCode::ProofInvalid.into());

            // The wire message is the constant, and carries nothing the
            // verifier learned about this consumer's resolver or the DID
            // documents it fetched.
            let msg = error.payload.message.as_deref().unwrap_or("");
            assert_eq!(msg, trust_tasks_rs::PROOF_INVALID_WIRE_MESSAGE);
            for leaked in ["signature", "resolve", "did:web:", "verificationMethod"] {
                assert!(!msg.contains(leaked), "verifier detail on the wire: {msg}");
            }
        }
        other => panic!("expected TrustTaskError, got {other:?}"),
    }

    // …and the description is still there for the operator. The binding maps
    // every `VerificationError` through `RejectReason::ProofInvalid`, whose
    // `Display` is what a `tracing` layer or a log line renders; only
    // `wire_message` is sanitised. A change that dropped the reason outright
    // would pass the assertions above and leave operators debugging blind.
    let reason = RejectReason::ProofInvalid {
        reason: VerificationError::SignatureInvalid.to_string(),
    };
    assert!(
        reason.to_string().contains("signature"),
        "the operator-facing rendering lost the verifier's description: {reason}"
    );
    assert_ne!(reason.to_string(), reason.wire_message());
}

#[tokio::test]
async fn permission_denied_from_spec_handler() {
    let addr = spawn_server().await;
    // Authenticated as eve, who is not on the list ACL — the *handler*
    // refuses. (An unauthenticated caller never reaches the handler at
    // all; see `unattributable_document_is_rejected_before_the_handler`.)
    let client = build_client(addr, "did:web:eve.example", Some("eve"));

    let req = TrustTask::for_payload(
        "urn:uuid:test-list-unauthorized",
        list::v0_3::Payload::default(),
    );

    let err = client.send::<list::v0_3::Payload>(req).await.unwrap_err();

    match err {
        ClientError::TrustTaskError { http_status, error } => {
            assert_eq!(http_status, 403);
            assert_eq!(error.payload.code, StandardCode::PermissionDenied.into());
        }
        other => panic!("expected TrustTaskError, got {other:?}"),
    }
}

// ─── SPEC §12.2 parser hardening (pre-auth DoS controls) ──────────────────

/// An over-limit body is rejected by the router's `DefaultBodyLimit` before
/// it is buffered, parsed, or authenticated — an audited memory-exhaustion
/// control (SPEC §12.2). 512 KiB exceeds the 256 KiB cap.
#[tokio::test]
async fn oversized_body_is_rejected_before_processing() {
    let addr = spawn_server().await;
    let big = vec![b'a'; 512 * 1024];
    let resp = reqwest::Client::new()
        .post(format!("http://{addr}/trust-tasks"))
        .body(big)
        .send()
        .await
        .unwrap();
    assert_eq!(resp.status(), reqwest::StatusCode::PAYLOAD_TOO_LARGE);
}

/// A pathologically nested JSON body within the size budget exceeds
/// `serde_json`'s default 128-level recursion limit, so it fails to parse
/// (→ `malformedRequest`/400) rather than overflowing the stack.
#[tokio::test]
async fn deeply_nested_body_fails_to_parse_not_overflow() {
    let addr = spawn_server().await;
    let body = "[".repeat(1000) + &"]".repeat(1000);
    let resp = reqwest::Client::new()
        .post(format!("http://{addr}/trust-tasks"))
        .header("content-type", "application/json")
        .body(body)
        .send()
        .await
        .unwrap();
    assert_eq!(resp.status(), reqwest::StatusCode::BAD_REQUEST);
}

// ─── Regressions from the PR #75 security re-review ───────────────────────

/// SPEC §12.4 — the suppressed identity-mismatch path must be indistinguishable
/// from a plain parse failure: same HTTP status AND same body code. Previously
/// the body was a generic `malformedRequest` but the status stayed 403 (derived
/// from the original IdentityMismatch reason), leaking a 403-vs-400 oracle to an
/// unauthenticated prober.
#[tokio::test]
async fn suppressed_identity_mismatch_is_indistinguishable_from_parse_failure() {
    let addr = spawn_server().await;
    let client = reqwest::Client::new();
    let url = format!("http://{addr}/trust-tasks");

    // No bearer + in-band recipient that mismatches the server VID → the server
    // cannot address a response (no transport sender) → suppressed path.
    let mismatch = client
        .post(&url)
        .header("content-type", "application/json")
        .body(
            serde_json::json!({
                "id": "urn:uuid:probe",
                "type": "https://trusttasks.org/spec/acl/grant/0.2",
                "issuer": "did:web:alice.example",
                "recipient": "did:web:wrong.example",
                "payload": { "entry": {
                    "subject": "did:web:carol.example",
                    "role": "admin",
                    "act": { "scope": "all" },
                    "keys": { "scope": "all" },
                    "capabilities": { "scope": "ceiling" }
                } }
            })
            .to_string(),
        )
        .send()
        .await
        .unwrap();
    let mismatch_status = mismatch.status();
    let mismatch_code =
        mismatch.json::<serde_json::Value>().await.unwrap()["payload"]["code"].clone();

    // A garbage body → genuine parse failure.
    let garbage = client
        .post(&url)
        .header("content-type", "application/json")
        .body("not json")
        .send()
        .await
        .unwrap();
    let garbage_status = garbage.status();
    let garbage_code =
        garbage.json::<serde_json::Value>().await.unwrap()["payload"]["code"].clone();

    assert_eq!(mismatch_status, reqwest::StatusCode::BAD_REQUEST);
    assert_eq!(
        mismatch_status, garbage_status,
        "status must not distinguish the two"
    );
    assert_eq!(mismatch_code, serde_json::json!("malformedRequest"));
    assert_eq!(
        mismatch_code, garbage_code,
        "body code must not distinguish the two"
    );
}

/// SPEC §7.2 item 5b — recipient-REQUIRED must be enforced on the HTTPS pipeline
/// too (not only the library `consume_inbound` path). acl/grant declares its
/// recipient REQUIRED; a document with no in-band recipient is malformed even
/// though the transport could fill it.
#[tokio::test]
async fn https_enforces_recipient_required_with_no_in_band_recipient() {
    let addr = spawn_server().await;
    let resp = reqwest::Client::new()
        .post(format!("http://{addr}/trust-tasks"))
        .header("authorization", "Bearer alice")
        .header("content-type", "application/json")
        .body(
            serde_json::json!({
                "id": "urn:uuid:no-recip",
                "type": "https://trusttasks.org/spec/acl/grant/0.2",
                "issuer": "did:web:alice.example",
                // `issuedAt` is load-bearing here: the default freshness
                // policy requires it, and without it this document would be
                // refused at step 5b with the same `malformedRequest` — the
                // assertion below would pass while never reaching the
                // recipient-REQUIRED check it exists to exercise.
                "issuedAt": trust_tasks_rs::issued_at_now().to_string(),
                "payload": { "entry": {
                    "subject": "did:web:carol.example",
                    "role": "admin",
                    "act": { "scope": "all" },
                    "keys": { "scope": "all" },
                    "capabilities": { "scope": "ceiling" }
                } }
            })
            .to_string(),
        )
        .send()
        .await
        .unwrap();
    let status = resp.status();
    let code = resp.json::<serde_json::Value>().await.unwrap()["payload"]["code"].clone();
    assert_eq!(status, reqwest::StatusCode::BAD_REQUEST);
    assert_eq!(code, serde_json::json!("malformedRequest"));
}

/// The server runs the §7.2 checks in `consume_inbound`'s order: a document
/// addressed elsewhere is `wrongRecipient` even when its in-band issuer also
/// contradicts the bearer token, rather than `identityMismatch`.
#[tokio::test]
async fn a_misaddressed_document_is_wrong_recipient_before_identity_mismatch() {
    let addr = spawn_server().await;
    let resp = reqwest::Client::new()
        .post(format!("http://{addr}/trust-tasks"))
        .header("authorization", "Bearer alice")
        .header("content-type", "application/json")
        .body(
            serde_json::json!({
                "id": "urn:uuid:misaddressed",
                "type": "https://trusttasks.org/spec/acl/grant/0.2",
                "issuer": "did:web:carol.example",
                "recipient": "did:web:elsewhere.example",
                "issuedAt": trust_tasks_rs::issued_at_now().to_string(),
                "payload": { "entry": {
                    "subject": "did:web:carol.example",
                    "role": "admin",
                    "act": { "scope": "all" },
                    "keys": { "scope": "all" },
                    "capabilities": { "scope": "ceiling" }
                } }
            })
            .to_string(),
        )
        .send()
        .await
        .unwrap();
    let code = resp.json::<serde_json::Value>().await.unwrap()["payload"]["code"].clone();
    assert_eq!(code, serde_json::json!("wrongRecipient"));
}

/// The client must never hang on an unresponsive peer: its `reqwest::Client`
/// carries finite timeouts by default, so a server that accepts the
/// connection and then goes silent surfaces as an error.
#[tokio::test]
async fn client_times_out_on_a_silent_server() {
    use std::time::Duration;
    use trust_tasks_https::HttpsClient;
    use trust_tasks_rs::specs::acl::grant::v0_2 as grant;

    // Accepts connections, never answers.
    let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
    let addr = listener.local_addr().unwrap();
    tokio::spawn(async move {
        let mut held = Vec::new();
        loop {
            let Ok((socket, _)) = listener.accept().await else {
                break;
            };
            held.push(socket);
        }
    });

    let client = HttpsClient::builder()
        .server_url(format!("http://{addr}"))
        .server_vid("did:web:server.example")
        .my_vid("did:web:alice.example")
        .timeout(Duration::from_millis(200))
        .build()
        .unwrap();

    let request = trust_tasks_rs::TrustTask::for_payload(
        "urn:uuid:timeout-test".to_string(),
        timeout_payload(),
    );

    let started = std::time::Instant::now();
    let err = client.send::<grant::Payload>(request).await.unwrap_err();
    assert!(
        started.elapsed() < Duration::from_secs(5),
        "the call must fail fast, not hang"
    );
    match err {
        trust_tasks_https::ClientError::Http(e) => assert!(e.is_timeout(), "got: {e}"),
        other => panic!("expected Http timeout error, got: {other}"),
    }
}

// ─── Attribution gate (finding 1) ─────────────────────────────────────────

/// Fixture whose `acl/list` handler records every `resolved.issuer` it is
/// invoked with, so a test can assert the handler was never reached rather
/// than merely that *some* rejection happened.
async fn spawn_spy_server(require_attribution: bool) -> (SocketAddr, Arc<Mutex<Vec<String>>>) {
    let seen: Arc<Mutex<Vec<String>>> = Arc::new(Mutex::new(Vec::new()));
    let recorder = Arc::clone(&seen);

    let server = HttpsServer::builder()
        .local_vid(SERVER_VID)
        .with_auth(BearerAuth::from_pairs([("alice", "did:web:alice.example")]))
        .require_attribution(require_attribution)
        .on::<list::v0_3::Payload, _>(move |_req, ctx| {
            recorder
                .lock()
                .unwrap()
                .push(ctx.resolved.issuer.clone().unwrap_or_default());
            Ok(list_response())
        })
        .build();

    let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let addr = listener.local_addr().unwrap();
    let app = server.into_router();
    tokio::spawn(async move {
        axum::serve(listener, app).await.unwrap();
    });
    (addr, seen)
}

/// `acl/grant` request for the client-timeout test, built through the
/// generated builder rather than a struct literal.
fn timeout_payload() -> grant::v0_2::Payload {
    grant::v0_2::Payload::builder()
        .entry(acl_entry("did:web:carol.example", "moderator"))
        .try_into()
        .expect("acl grant payload builder")
}

fn list_payload() -> list::v0_3::Payload {
    list::v0_3::Payload::default()
}

/// REGRESSION (attribution-open default). A document arriving with neither a
/// transport-authenticated peer nor a `proof` is attributable to nobody: with
/// no peer the framework falls back entirely to the in-band `issuer`, and
/// `acl/list` is one of the many specs whose front matter does not declare
/// `proof` REQUIRED, so nothing downstream objected. Before the fix this POST
/// reached the handler with `resolved.issuer == "did:web:victim.example"` — an
/// attacker-chosen string presented to the handler as the caller's identity.
#[tokio::test]
async fn unattributable_document_is_rejected_before_the_handler() {
    let (addr, seen) = spawn_spy_server(true).await;
    // No bearer token, no proof, and an issuer the sender simply asserts.
    let client = build_client(addr, "did:web:victim.example", None);

    let err = client
        .send::<list::v0_3::Payload>(TrustTask::for_payload(
            "urn:uuid:test-unattributable",
            list_payload(),
        ))
        .await
        .unwrap_err();

    match err {
        ClientError::TrustTaskError { http_status, error } => {
            assert_eq!(http_status, 422);
            assert_eq!(error.payload.code, StandardCode::ProofRequired.into());
        }
        other => panic!("expected proofRequired, got {other:?}"),
    }

    assert!(
        seen.lock().unwrap().is_empty(),
        "the handler MUST NOT run for an unattributable document; it saw {:?}",
        seen.lock().unwrap()
    );
}

/// The attribution gate runs before the route lookup, so a sender it refuses
/// gets one answer whether or not the `type` is registered: the route table is
/// not readable without attribution. An authenticated sender still learns that
/// a type is unsupported.
#[tokio::test]
async fn unattributed_sender_gets_one_answer_for_registered_and_unregistered_types() {
    let (addr, seen) = spawn_spy_server(true).await;
    let anonymous = build_client(addr, "did:web:alice.example", None);

    let registered = anonymous
        .send::<list::v0_3::Payload>(TrustTask::for_payload(
            "urn:uuid:test-route-registered",
            list_payload(),
        ))
        .await
        .unwrap_err();
    let unregistered = anonymous
        .send::<show::v0_2::Payload>(TrustTask::for_payload(
            "urn:uuid:test-route-unregistered",
            show::v0_2::Payload::builder()
                .subject("did:web:bob.example")
                .try_into()
                .expect("acl show payload builder"),
        ))
        .await
        .unwrap_err();
    for err in [registered, unregistered] {
        match err {
            ClientError::TrustTaskError { http_status, error } => {
                assert_eq!(http_status, 422);
                assert_eq!(error.payload.code, StandardCode::ProofRequired.into());
            }
            other => panic!("expected proofRequired, got {other:?}"),
        }
    }
    assert!(seen.lock().unwrap().is_empty());

    let authenticated = build_client(addr, "did:web:alice.example", Some("alice"));
    let err = authenticated
        .send::<show::v0_2::Payload>(TrustTask::for_payload(
            "urn:uuid:test-route-authenticated",
            show::v0_2::Payload::builder()
                .subject("did:web:bob.example")
                .try_into()
                .expect("acl show payload builder"),
        ))
        .await
        .unwrap_err();
    match err {
        ClientError::TrustTaskError { error, .. } => {
            assert_eq!(error.payload.code, StandardCode::UnsupportedType.into())
        }
        other => panic!("expected unsupportedType, got {other:?}"),
    }
}

/// The gate is not "authenticated only" — an in-band `proof` is the other
/// admissible form of attribution, and a proof-bearing document gets past it
/// (here to be refused further down by the no-verifier policy, which is a
/// different rejection with a different code).
#[tokio::test]
async fn proof_bearing_document_passes_the_attribution_gate() {
    let (addr, _seen) = spawn_spy_server(true).await;
    let client = build_client(addr, "did:web:alice.example", None);

    let mut req = TrustTask::for_payload("urn:uuid:test-attributed-by-proof", list_payload());
    req.proof = Some(
        Proof {
            proof_type: "DataIntegrityProof".into(),
            cryptosuite: "eddsa-rdfc-2022".into(),
            verification_method: "did:web:alice.example#key-1".into(),
            created: trust_tasks_rs::issued_at_now(),
            proof_purpose: "assertionMethod".into(),
            proof_value: "z3kg".into(),
            extra: Default::default(),
        }
        .into(),
    );

    let err = client.send::<list::v0_3::Payload>(req).await.unwrap_err();

    match err {
        ClientError::TrustTaskError { error, .. } => assert_eq!(
            error.payload.code,
            StandardCode::MalformedRequest.into(),
            "must fail on the no-verifier policy, not on attribution"
        ),
        other => panic!("expected the no-verifier rejection, got {other:?}"),
    }
}

/// The documented escape hatch still works, and does exactly what its
/// rustdoc warns it does: the handler receives an attacker-asserted issuer.
#[tokio::test]
async fn require_attribution_false_restores_the_permissive_path() {
    let (addr, seen) = spawn_spy_server(false).await;
    let client = build_client(addr, "did:web:victim.example", None);

    client
        .send::<list::v0_3::Payload>(TrustTask::for_payload(
            "urn:uuid:test-optout",
            list_payload(),
        ))
        .await
        .unwrap();

    assert_eq!(
        seen.lock().unwrap().as_slice(),
        ["did:web:victim.example".to_string()]
    );
}

// ─── Ordering: routing before proof verification (finding 2) ──────────────

/// Verifier that records whether it was ever asked to verify anything.
struct SpyVerifier(Arc<AtomicUsize>);

#[async_trait::async_trait]
impl ProofVerifier for SpyVerifier {
    async fn verify<P>(&self, _doc: &TrustTask<P>) -> Result<(), VerificationError>
    where
        P: Serialize + Send + Sync,
    {
        self.0.fetch_add(1, AtomicOrdering::SeqCst);
        Ok(())
    }
}

/// REGRESSION (SSRF / amplification). Verifying a proof resolves its
/// `verificationMethod` DID, which for `did:web` is an outbound HTTPS request
/// to a host the *sender* named. The proof block used to run as step 4a, ahead
/// of route lookup at step 5 — so a stranger could make this server fetch an
/// arbitrary host by POSTing a document whose `type` it does not even
/// implement. Routing now runs first: an unknown type never reaches the
/// verifier.
#[tokio::test]
async fn unknown_type_is_rejected_before_the_verifier_is_called() {
    let calls = Arc::new(AtomicUsize::new(0));
    let server = HttpsServer::builder()
        .local_vid(SERVER_VID)
        .with_auth(BearerAuth::from_pairs([("alice", "did:web:alice.example")]))
        .with_verifier(SpyVerifier(Arc::clone(&calls)))
        // Deliberately registers only acl/list — acl/show is unknown.
        .on::<list::v0_3::Payload, _>(|_req, _ctx| Ok(list_response()))
        .build();
    let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let addr = listener.local_addr().unwrap();
    let app = server.into_router();
    tokio::spawn(async move {
        axum::serve(listener, app).await.unwrap();
    });

    let client = build_client(addr, "did:web:alice.example", Some("alice"));
    let mut req = TrustTask::for_payload(
        "urn:uuid:test-ssrf-ordering",
        show::v0_2::Payload::builder()
            .subject("did:web:bob.example")
            .try_into()
            .expect("acl show payload builder"),
    );
    req.proof = Some(
        Proof {
            proof_type: "DataIntegrityProof".into(),
            cryptosuite: "eddsa-rdfc-2022".into(),
            // The host an attacker would want this server to fetch.
            verification_method: "did:web:attacker-chosen.example#key-1".into(),
            created: trust_tasks_rs::issued_at_now(),
            proof_purpose: "assertionMethod".into(),
            proof_value: "z3kg".into(),
            extra: Default::default(),
        }
        .into(),
    );

    let err = client.send::<show::v0_2::Payload>(req).await.unwrap_err();

    match err {
        ClientError::TrustTaskError { error, .. } => {
            assert_eq!(error.payload.code, StandardCode::UnsupportedType.into())
        }
        other => panic!("expected unsupportedType, got {other:?}"),
    }
    assert_eq!(
        calls.load(AtomicOrdering::SeqCst),
        0,
        "the verifier MUST NOT be reachable via a type this server does not route"
    );
}

/// `allowed_did_methods` screens `proof.verificationMethod` before the
/// verifier is called, so an unlisted DID method cannot trigger resolution.
#[tokio::test]
async fn disallowed_did_method_never_reaches_the_verifier() {
    let calls = Arc::new(AtomicUsize::new(0));
    let server = HttpsServer::builder()
        .local_vid(SERVER_VID)
        .with_auth(BearerAuth::from_pairs([("alice", "did:web:alice.example")]))
        .with_verifier(SpyVerifier(Arc::clone(&calls)))
        .allowed_did_methods(["key"])
        .on::<list::v0_3::Payload, _>(|_req, _ctx| Ok(list_response()))
        .build();
    let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let addr = listener.local_addr().unwrap();
    let app = server.into_router();
    tokio::spawn(async move {
        axum::serve(listener, app).await.unwrap();
    });

    let client = build_client(addr, "did:web:alice.example", Some("alice"));
    let mut req = TrustTask::for_payload("urn:uuid:test-did-method-screen", list_payload());
    req.proof = Some(
        Proof {
            proof_type: "DataIntegrityProof".into(),
            cryptosuite: "eddsa-rdfc-2022".into(),
            verification_method: "did:web:attacker-chosen.example#key-1".into(),
            created: trust_tasks_rs::issued_at_now(),
            proof_purpose: "assertionMethod".into(),
            proof_value: "z3kg".into(),
            extra: Default::default(),
        }
        .into(),
    );

    let err = client.send::<list::v0_3::Payload>(req).await.unwrap_err();

    match err {
        ClientError::TrustTaskError { error, .. } => {
            assert_eq!(error.payload.code, StandardCode::ProofInvalid.into());
            let msg = error.payload.message.as_deref().unwrap_or("");
            // The accepted set is deployment config — it must not leak.
            assert!(!msg.contains("key"), "wire leak (policy): {msg}");
        }
        other => panic!("expected proofInvalid, got {other:?}"),
    }
    assert_eq!(calls.load(AtomicOrdering::SeqCst), 0);
}

/// A server with a verifier and no DID-method choice accepts `did:key` only:
/// a `did:web` proof is refused before the verifier is asked to resolve it.
#[tokio::test]
async fn default_did_method_screen_admits_did_key_only_when_a_verifier_is_set() {
    async fn spawn(calls: &Arc<AtomicUsize>, any: bool) -> SocketAddr {
        let mut builder = HttpsServer::builder()
            .local_vid(SERVER_VID)
            .with_auth(BearerAuth::from_pairs([("alice", "did:web:alice.example")]))
            .with_verifier(SpyVerifier(Arc::clone(calls)))
            .on::<list::v0_3::Payload, _>(|_req, _ctx| Ok(list_response()));
        if any {
            builder = builder.allow_any_did_method();
        }
        let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
        let addr = listener.local_addr().unwrap();
        let app = builder.build().into_router();
        tokio::spawn(async move {
            axum::serve(listener, app).await.unwrap();
        });
        addr
    }
    fn with_vm(id: &str, vm: &str) -> TrustTask<list::v0_3::Payload> {
        let mut req = TrustTask::for_payload(id, list_payload());
        req.proof = Some(
            Proof {
                proof_type: "DataIntegrityProof".into(),
                cryptosuite: "eddsa-jcs-2022".into(),
                verification_method: vm.into(),
                created: trust_tasks_rs::issued_at_now(),
                proof_purpose: "assertionMethod".into(),
                proof_value: "z3kg".into(),
                extra: Default::default(),
            }
            .into(),
        );
        req
    }

    assert_eq!(trust_tasks_https::DEFAULT_ALLOWED_DID_METHODS, ["key"]);

    let calls = Arc::new(AtomicUsize::new(0));
    let addr = spawn(&calls, false).await;
    let client = build_client(addr, "did:web:alice.example", Some("alice"));
    let err = client
        .send::<list::v0_3::Payload>(with_vm(
            "urn:uuid:test-default-screen-web",
            "did:web:elsewhere.example#key-1",
        ))
        .await
        .unwrap_err();
    match err {
        ClientError::TrustTaskError { error, .. } => {
            assert_eq!(error.payload.code, StandardCode::ProofInvalid.into())
        }
        other => panic!("expected proofInvalid, got {other:?}"),
    }
    assert_eq!(calls.load(AtomicOrdering::SeqCst), 0);

    client
        .send::<list::v0_3::Payload>(with_vm(
            "urn:uuid:test-default-screen-key",
            "did:key:z6MkExample#z6MkExample",
        ))
        .await
        .expect("did:key passes the default screen");
    assert_eq!(calls.load(AtomicOrdering::SeqCst), 1);

    // `allow_any_did_method` lifts the default.
    let calls = Arc::new(AtomicUsize::new(0));
    let addr = spawn(&calls, true).await;
    let client = build_client(addr, "did:web:alice.example", Some("alice"));
    client
        .send::<list::v0_3::Payload>(with_vm(
            "urn:uuid:test-any-method",
            "did:web:elsewhere.example#key-1",
        ))
        .await
        .expect("any method accepted when opted in");
    assert_eq!(calls.load(AtomicOrdering::SeqCst), 1);
}

// ─── Response binding (finding 3) ─────────────────────────────────────────

/// A server that answers every POST with one canned body and status. Stands
/// in for a compromised or confused peer, a proxy that crossed two
/// exchanges, or anything else that can put a well-formed document in front
/// of a client that did not ask for it.
async fn spawn_canned_server(status: u16, body: serde_json::Value) -> SocketAddr {
    let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let addr = listener.local_addr().unwrap();
    let app = axum::Router::new().route(
        "/trust-tasks",
        axum::routing::post(move || {
            let body = body.clone();
            async move {
                (
                    axum::http::StatusCode::from_u16(status).unwrap(),
                    [(axum::http::header::CONTENT_TYPE, "application/json")],
                    serde_json::to_vec(&body).unwrap(),
                )
            }
        }),
    );
    tokio::spawn(async move {
        axum::serve(listener, app).await.unwrap();
    });
    addr
}

/// The document a well-behaved server would return for `request_id`, as JSON,
/// so a test can corrupt exactly one member and change nothing else.
fn well_formed_list_response(request_id: &str) -> serde_json::Value {
    let mut req = TrustTask::for_payload(request_id.to_string(), list_payload());
    req.issuer = Some("did:web:alice.example".into());
    req.recipient = Some(SERVER_VID.into());
    let resp = req.respond_with("urn:uuid:canned-response", list_response());
    serde_json::to_value(&resp).unwrap()
}

async fn send_against_canned(body: serde_json::Value, request_id: &str) -> ClientError {
    let addr = spawn_canned_server(200, body).await;
    let client = build_client(addr, "did:web:alice.example", Some("alice"));
    client
        .send::<list::v0_3::Payload>(TrustTask::for_payload(
            request_id.to_string(),
            list_payload(),
        ))
        .await
        .expect_err("the client must not accept this response")
}

/// REGRESSION. The client used to return any 2xx body that deserialised as
/// `TrustTask<Resp>`. HTTP's request/response pairing is not a security
/// property, so a response answering a *different* exchange was accepted as
/// the answer to this one.
#[tokio::test]
async fn response_with_foreign_thread_id_is_rejected() {
    let mut body = well_formed_list_response("urn:uuid:test-thread-binding");
    body["threadId"] = serde_json::json!("urn:uuid:some-other-exchange");

    match send_against_canned(body, "urn:uuid:test-thread-binding").await {
        ClientError::ResponseThreadMismatch { expected, actual } => {
            assert_eq!(expected, "urn:uuid:test-thread-binding");
            assert_eq!(actual.as_deref(), Some("urn:uuid:some-other-exchange"));
        }
        other => panic!("expected ResponseThreadMismatch, got {other:?}"),
    }
}

/// REGRESSION. `type` was never checked, so any document whose payload
/// happened to be shape-compatible with `Resp` was accepted — including the
/// *request* variant echoed back, and including a different task entirely.
#[tokio::test]
async fn response_with_wrong_type_is_rejected() {
    let mut body = well_formed_list_response("urn:uuid:test-type-binding");
    body["type"] = serde_json::json!("https://trusttasks.org/spec/acl/list/0.3");

    match send_against_canned(body, "urn:uuid:test-type-binding").await {
        ClientError::ResponseTypeMismatch { expected, actual } => {
            assert_eq!(
                expected,
                "https://trusttasks.org/spec/acl/list/0.3#response"
            );
            assert_eq!(actual, "https://trusttasks.org/spec/acl/list/0.3");
        }
        other => panic!("expected ResponseTypeMismatch, got {other:?}"),
    }
}

/// REGRESSION. `issuer` was never checked against the configured
/// `server_vid`, so a response from a party the client never addressed was
/// indistinguishable from one that came from the server.
#[tokio::test]
async fn response_from_unexpected_issuer_is_rejected() {
    let mut body = well_formed_list_response("urn:uuid:test-issuer-binding");
    body["issuer"] = serde_json::json!("did:web:mallory.example");

    match send_against_canned(body, "urn:uuid:test-issuer-binding").await {
        ClientError::ResponseIssuerMismatch { expected, actual } => {
            assert_eq!(expected, SERVER_VID);
            assert_eq!(actual.as_deref(), Some("did:web:mallory.example"));
        }
        other => panic!("expected ResponseIssuerMismatch, got {other:?}"),
    }
}

/// REGRESSION. `recipient` was never checked against `my_vid`, so a document
/// addressed to somebody else was accepted and its contents surfaced to this
/// caller.
#[tokio::test]
async fn response_addressed_to_someone_else_is_rejected() {
    let mut body = well_formed_list_response("urn:uuid:test-recipient-binding");
    body["recipient"] = serde_json::json!("did:web:carol.example");

    match send_against_canned(body, "urn:uuid:test-recipient-binding").await {
        ClientError::ResponseRecipientMismatch { expected, actual } => {
            assert_eq!(expected, "did:web:alice.example");
            assert_eq!(actual.as_deref(), Some("did:web:carol.example"));
        }
        other => panic!("expected ResponseRecipientMismatch, got {other:?}"),
    }
}

/// A correctly-bound response still passes every check — the binding must
/// reject substitutions, not legitimate answers.
#[tokio::test]
async fn well_formed_response_passes_every_binding_check() {
    let body = well_formed_list_response("urn:uuid:test-binding-happy");
    let addr = spawn_canned_server(200, body).await;
    let client = build_client(addr, "did:web:alice.example", Some("alice"));

    let resp = client
        .send::<list::v0_3::Payload>(TrustTask::for_payload(
            "urn:uuid:test-binding-happy",
            list_payload(),
        ))
        .await
        .unwrap();
    assert_eq!(
        resp.thread_id.as_deref(),
        Some("urn:uuid:test-binding-happy")
    );
}

/// REGRESSION. An error response reporting on a different document (SPEC
/// §8.2 `inResponseTo.id`) used to surface to this caller as the outcome of
/// its own request.
#[tokio::test]
async fn error_response_about_another_document_is_rejected() {
    let req = TrustTask::for_payload("urn:uuid:someone-elses-request".to_string(), list_payload());
    let error_doc = req.reject_with(
        "urn:uuid:canned-error".to_string(),
        RejectReason::PermissionDenied {
            reason: "nope".into(),
        },
    );
    let body = serde_json::to_value(&error_doc).unwrap();
    assert!(
        body["payload"]["inResponseTo"]["id"]
            == serde_json::json!("urn:uuid:someone-elses-request"),
        "fixture must actually carry a foreign inResponseTo.id: {body}"
    );

    let addr = spawn_canned_server(403, body).await;
    let client = build_client(addr, "did:web:alice.example", Some("alice"));
    let err = client
        .send::<list::v0_3::Payload>(TrustTask::for_payload(
            "urn:uuid:test-error-binding",
            list_payload(),
        ))
        .await
        .unwrap_err();

    match err {
        ClientError::ErrorResponseMismatch { expected, actual } => {
            assert_eq!(expected, "urn:uuid:test-error-binding");
            assert_eq!(actual, "urn:uuid:someone-elses-request");
        }
        other => panic!("expected ErrorResponseMismatch, got {other:?}"),
    }
}

// ─── Response proofs: as received, and on error responses too ────────────

/// A `did:key` signer for canned responses: `(secret, did)`.
fn response_signer(seed: u8) -> (affinidi_secrets_resolver::secrets::Secret, String) {
    use affinidi_secrets_resolver::secrets::Secret;
    let pk_mb = Secret::generate_ed25519(None, Some(&[seed; 32]))
        .get_public_keymultibase()
        .expect("ed25519 public multikey");
    let vm = format!("did:key:{pk_mb}#{pk_mb}");
    let mut secret = Secret::generate_ed25519(Some(&vm), Some(&[seed; 32]));
    secret.id = vm.clone();
    (secret, vm.split('#').next().unwrap().to_string())
}

async fn sign_value(
    doc: serde_json::Value,
    secret: &affinidi_secrets_resolver::secrets::Secret,
) -> serde_json::Value {
    use trust_tasks_proof::affinidi::{sign_trust_task, SignOptions};
    sign_trust_task(&doc, secret, SignOptions::new())
        .await
        .expect("sign")
}

/// A client requiring signed responses from `server_did`.
fn verifying_client(addr: SocketAddr, server_did: &str) -> HttpsClient {
    HttpsClient::builder()
        .server_url(format!("http://{addr}"))
        .server_vid(server_did)
        .my_vid("did:web:alice.example")
        .with_response_verifier(trust_tasks_proof::affinidi::Verifier::for_did_key())
        .build()
        .unwrap()
}

/// REGRESSION. The client verified a response's proof over the parsed and
/// re-serialised document, so a genuine signature over an `issuedAt` written
/// with `+00:00` (which re-renders as `Z`) was refused. It is now checked
/// over the body as received.
#[tokio::test]
async fn a_response_proof_is_verified_over_the_body_as_received() {
    let (secret, server_did) = response_signer(11);
    let request_id = "urn:uuid:test-response-as-received";
    let issued_at = trust_tasks_rs::issued_at_now()
        .as_str()
        .replace('Z', "+00:00");
    let body = serde_json::json!({
        "id": "urn:uuid:canned-signed-response",
        "type": format!("{}#response", list::v0_3::Payload::TYPE_URI),
        "threadId": request_id,
        "issuer": server_did,
        "recipient": "did:web:alice.example",
        "issuedAt": issued_at,
        "payload": serde_json::to_value(list_response()).unwrap(),
    });
    let signed = sign_value(body, &secret).await;

    let addr = spawn_canned_server(200, signed).await;
    let client = verifying_client(addr, &server_did);
    client
        .send::<list::v0_3::Payload>(TrustTask::for_payload(request_id, list_payload()))
        .await
        .expect("a valid signature over the received body verifies");
}

fn error_body(request_id: &str, issuer: &str) -> serde_json::Value {
    let mut req = TrustTask::for_payload(request_id.to_string(), list_payload());
    req.issuer = Some("did:web:alice.example".into());
    req.recipient = Some(issuer.into());
    let mut error_doc = req.reject_with(
        "urn:uuid:canned-error".to_string(),
        RejectReason::PermissionDenied {
            reason: "nope".into(),
        },
    );
    error_doc.issuer = Some(issuer.into());
    error_doc.recipient = Some("did:web:alice.example".into());
    serde_json::to_value(&error_doc).unwrap()
}

/// REGRESSION. With a response verifier configured, an unsigned
/// `trust-task-error` was still returned as the server's answer. It is now
/// reported as unverified, with the document kept for diagnostics.
#[tokio::test]
async fn an_unsigned_error_response_is_unverified_when_proofs_are_required() {
    let (_secret, server_did) = response_signer(12);
    let request_id = "urn:uuid:test-unsigned-error";
    let addr = spawn_canned_server(403, error_body(request_id, &server_did)).await;
    let client = verifying_client(addr, &server_did);
    let err = client
        .send::<list::v0_3::Payload>(TrustTask::for_payload(request_id, list_payload()))
        .await
        .unwrap_err();
    match err {
        ClientError::UnverifiedErrorResponse {
            http_status,
            reason,
            error,
        } => {
            assert_eq!(http_status, 403);
            assert!(reason.contains("no proof"), "{reason}");
            assert_eq!(error.payload.code, StandardCode::PermissionDenied.into());
        }
        other => panic!("expected UnverifiedErrorResponse, got {other:?}"),
    }
}

/// An error signed by another party is unverified too, even though its
/// proof is internally valid.
#[tokio::test]
async fn an_error_response_signed_by_another_party_is_unverified() {
    let (_server_secret, server_did) = response_signer(13);
    let (other_secret, other_did) = response_signer(14);
    let request_id = "urn:uuid:test-foreign-error";
    let signed = sign_value(error_body(request_id, &other_did), &other_secret).await;
    let addr = spawn_canned_server(403, signed).await;
    let client = verifying_client(addr, &server_did);
    let err = client
        .send::<list::v0_3::Payload>(TrustTask::for_payload(request_id, list_payload()))
        .await
        .unwrap_err();
    assert!(
        matches!(err, ClientError::UnverifiedErrorResponse { .. }),
        "expected UnverifiedErrorResponse, got {err:?}"
    );
}

/// An error signed by the configured server is its answer.
#[tokio::test]
async fn a_signed_error_response_from_the_server_is_returned() {
    let (secret, server_did) = response_signer(15);
    let request_id = "urn:uuid:test-signed-error";
    let signed = sign_value(error_body(request_id, &server_did), &secret).await;
    let addr = spawn_canned_server(403, signed).await;
    let client = verifying_client(addr, &server_did);
    let err = client
        .send::<list::v0_3::Payload>(TrustTask::for_payload(request_id, list_payload()))
        .await
        .unwrap_err();
    match err {
        ClientError::TrustTaskError { http_status, error } => {
            assert_eq!(http_status, 403);
            assert_eq!(error.payload.code, StandardCode::PermissionDenied.into());
        }
        other => panic!("expected TrustTaskError, got {other:?}"),
    }
}

// ─── Discovery privacy (finding 4) ────────────────────────────────────────

async fn spawn_discovery_server(public: bool) -> SocketAddr {
    let mut builder = HttpsServer::builder()
        .local_vid(SERVER_VID)
        .with_auth(BearerAuth::from_pairs([("alice", "did:web:alice.example")]))
        // Isolate the discovery gate from the attribution gate, which would
        // otherwise reject an unauthenticated caller further upstream.
        .require_attribution(false)
        .on::<list::v0_3::Payload, _>(|_req, _ctx| Ok(list_response()))
        .enable_discovery();
    if public {
        builder = builder.public_discovery();
    }
    let server = builder.build();
    let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let addr = listener.local_addr().unwrap();
    let app = server.into_router();
    tokio::spawn(async move {
        axum::serve(listener, app).await.unwrap();
    });
    addr
}

/// REGRESSION. `enable_discovery()` installed the registry with no auth
/// predicate, so any unauthenticated POST got back the server's full route
/// table. SPEC §12 says a responder SHOULD authenticate the discoverer first.
#[tokio::test]
async fn discovery_requires_an_authenticated_sender_by_default() {
    let addr = spawn_discovery_server(false).await;
    let client = build_client(addr, "did:web:stranger.example", None);

    let err = client
        .send::<discovery::Payload>(TrustTask::for_payload(
            "urn:uuid:test-discovery-unauth",
            discovery::Payload::default(),
        ))
        .await
        .unwrap_err();

    match err {
        ClientError::TrustTaskError { http_status, error } => {
            assert_eq!(http_status, 403);
            assert_eq!(error.payload.code, StandardCode::PermissionDenied.into());
            // The refusal must not itself enumerate anything.
            let msg = error.payload.message.as_deref().unwrap_or("");
            assert!(!msg.contains("acl/"), "wire leak (route table): {msg}");
        }
        other => panic!("expected permissionDenied, got {other:?}"),
    }
}

/// The opt-in restores the old behaviour for a genuinely public route table,
/// and does so regardless of whether it is called before or after
/// `enable_discovery()`.
#[tokio::test]
async fn public_discovery_opt_in_answers_unauthenticated_callers() {
    let addr = spawn_discovery_server(true).await;
    let client = build_client(addr, "did:web:stranger.example", None);

    let resp = client
        .send::<discovery::Payload>(TrustTask::for_payload(
            "urn:uuid:test-discovery-public",
            discovery::Payload::default(),
        ))
        .await
        .unwrap();
    assert!(!resp.payload.supported_types.is_empty());
}

// ─── Server hardening (finding 5) ─────────────────────────────────────────

/// REGRESSION. `dispatch_handler` took raw `Bytes` and never looked at
/// `Content-Type`, though the binding spec §2 makes `application/json` a MUST.
/// `text/plain` is one of the media types a cross-origin `fetch` or HTML form
/// may send *without* a CORS preflight, so any page in a victim's browser
/// could drive this endpoint. Requiring JSON forces the preflight.
#[tokio::test]
async fn non_json_content_type_is_rejected_with_415() {
    let addr = spawn_server().await;
    let url = format!("http://{addr}/trust-tasks");
    let document = serde_json::json!({
        "id": "urn:uuid:simple-request",
        "type": "https://trusttasks.org/spec/acl/list/0.3",
        "issuer": "did:web:alice.example",
        "recipient": SERVER_VID,
        "payload": {}
    })
    .to_string();

    for content_type in ["text/plain", "application/x-www-form-urlencoded"] {
        let resp = reqwest::Client::new()
            .post(&url)
            .header("content-type", content_type)
            .body(document.clone())
            .send()
            .await
            .unwrap();
        assert_eq!(
            resp.status(),
            reqwest::StatusCode::UNSUPPORTED_MEDIA_TYPE,
            "{content_type} must not reach the dispatch pipeline"
        );
    }

    // A missing Content-Type is equally not a declaration of JSON.
    let resp = reqwest::Client::new()
        .post(&url)
        .body(document.clone())
        .send()
        .await
        .unwrap();
    assert_eq!(
        resp.status(),
        reqwest::StatusCode::UNSUPPORTED_MEDIA_TYPE,
        "an absent Content-Type must not be treated as application/json"
    );

    // …and the documented form, with parameters, is still accepted.
    let resp = reqwest::Client::new()
        .post(&url)
        .header("content-type", "application/json; charset=utf-8")
        .header("authorization", "Bearer alice")
        .body(document)
        .send()
        .await
        .unwrap();
    assert_ne!(resp.status(), reqwest::StatusCode::UNSUPPORTED_MEDIA_TYPE);
}

/// REGRESSION (slowloris). `serve()` was a bare `axum::serve` with no
/// timeout layer, so a client that sent headers announcing a body and then
/// went quiet held a connection and a task open for as long as it liked, at
/// no cost to itself. `into_router` now applies a [`TimeoutLayer`]: the
/// request is abandoned with `408 Request Timeout` when its budget expires.
///
/// The client here is raw TCP because that is what the attack is — a
/// well-behaved HTTP client will not announce a `Content-Length` it has no
/// intention of sending.
#[tokio::test]
async fn stalled_request_body_is_cut_off_with_408() {
    use tokio::io::{AsyncReadExt, AsyncWriteExt};

    let server = HttpsServer::builder()
        .local_vid(SERVER_VID)
        .with_auth(BearerAuth::from_pairs([("alice", "did:web:alice.example")]))
        .request_timeout(std::time::Duration::from_millis(150))
        .on::<list::v0_3::Payload, _>(|_req, _ctx| Ok(list_response()))
        .build();
    let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let addr = listener.local_addr().unwrap();
    let app = server.into_router();
    tokio::spawn(async move {
        axum::serve(listener, app).await.unwrap();
    });

    let mut socket = tokio::net::TcpStream::connect(addr).await.unwrap();
    // Announce 4096 bytes of body, then send one and stall forever.
    socket
        .write_all(
            b"POST /trust-tasks HTTP/1.1\r\n\
              Host: localhost\r\n\
              Content-Type: application/json\r\n\
              Authorization: Bearer alice\r\n\
              Content-Length: 4096\r\n\
              \r\n\
              {",
        )
        .await
        .unwrap();
    socket.flush().await.unwrap();

    let started = std::time::Instant::now();
    let mut response = Vec::new();
    tokio::time::timeout(
        std::time::Duration::from_secs(5),
        socket.read_to_end(&mut response),
    )
    .await
    .expect("the server must not hold a stalled connection open indefinitely")
    .unwrap();

    let head = String::from_utf8_lossy(&response);
    assert!(
        head.starts_with("HTTP/1.1 408"),
        "expected 408 Request Timeout, got: {head:?}"
    );
    assert!(
        started.elapsed() < std::time::Duration::from_secs(5),
        "the connection must be released promptly"
    );
}

// ─── Binding identifier (finding 7) ───────────────────────────────────────

/// The crate implements `bindings/https/0.2`; the constant said `0.1`.
#[test]
fn binding_uri_names_the_current_binding_version() {
    assert_eq!(
        trust_tasks_https::BINDING_URI,
        "https://trusttasks.org/binding/https/0.2"
    );
}

// ─── SPEC §7.2 item 11 — duplicate-execution defence ──────────────────────
//
// Before this section existed, the HTTPS server ran its own §7.2 pipeline and
// never reached `consume_inbound`, so an HTTPS deployment had **no** record of
// what it had executed: a captured request body — or an ordinary client,
// proxy or load-balancer retry — granted the same ACL entry as many times as
// it arrived, and a *different* document under a reused `id` was executed
// rather than refused with `idConflict`. Every test below fails against that
// server.

/// A [`ReplayGuard`] whose store is down. Its message deliberately names a
/// host and a scheme, because SPEC §12.4 says none of that may reach the wire.
struct FailingReplayGuard;

#[async_trait::async_trait]
impl ReplayGuard for FailingReplayGuard {
    async fn claim(
        &self,
        _id: &str,
        _digest: &DocumentDigest,
        _retain_until: Option<SystemTime>,
        _now: SystemTime,
    ) -> Result<ReplayVerdict, ReplayGuardError> {
        Err(ReplayGuardError(
            "connection refused: redis://replay-store.internal.example:6379".into(),
        ))
    }
}

/// A guard that keeps the claim but never the response — the shape a
/// fire-and-forget specification has, and the shape any guard that declines to
/// cache bodies has. A duplicate is then absorbed in silence rather than
/// answered with a result.
struct ClaimOnlyGuard(InMemoryReplayGuard);

#[async_trait::async_trait]
impl ReplayGuard for ClaimOnlyGuard {
    async fn claim(
        &self,
        id: &str,
        digest: &DocumentDigest,
        retain_until: Option<SystemTime>,
        now: SystemTime,
    ) -> Result<ReplayVerdict, ReplayGuardError> {
        self.0.claim(id, digest, retain_until, now).await
    }

    async fn record_response(
        &self,
        id: &str,
        _response: Option<&serde_json::Value>,
    ) -> Result<(), ReplayGuardError> {
        // Completion is recorded; the body is not.
        self.0.record_response(id, None).await
    }

    async fn release(&self, id: &str, digest: &DocumentDigest) -> Result<(), ReplayGuardError> {
        self.0.release(id, digest).await
    }
}

/// A guard that reports every arrival as a duplicate of an execution still in
/// progress — the state SPEC §7.2 says to expose rather than begin another
/// execution for.
struct InFlightGuard;

#[async_trait::async_trait]
impl ReplayGuard for InFlightGuard {
    async fn claim(
        &self,
        _id: &str,
        _digest: &DocumentDigest,
        _retain_until: Option<SystemTime>,
        _now: SystemTime,
    ) -> Result<ReplayVerdict, ReplayGuardError> {
        Ok(ReplayVerdict::Duplicate {
            prior_response: None,
            in_flight: true,
        })
    }
}

/// What the `acl/list` handler on a replay fixture should do.
enum HandlerBehaviour {
    /// Succeed every time, counting invocations.
    Succeed,
    /// Refuse the first invocation (`permissionDenied`, non-retryable),
    /// succeed thereafter — exercises the recorded-refusal path.
    RefuseFirst,
    /// Refuse the first invocation (`unavailable`, retryable), succeed
    /// thereafter — exercises the release-on-refusal path.
    RefuseFirstRetryable,
}

/// Fixture for the replay tests: an `acl/list` handler that counts its own
/// invocations, so a test can assert the effect happened exactly once rather
/// than merely that *some* answer came back.
async fn spawn_replay_server(
    configure: impl FnOnce(
        trust_tasks_https::HttpsServerBuilder,
    ) -> trust_tasks_https::HttpsServerBuilder,
    behaviour: HandlerBehaviour,
) -> (SocketAddr, Arc<AtomicUsize>) {
    let calls = Arc::new(AtomicUsize::new(0));
    let counter = Arc::clone(&calls);

    let builder = HttpsServer::builder()
        .local_vid(SERVER_VID)
        .with_auth(BearerAuth::from_pairs([("alice", "did:web:alice.example")]))
        .on::<list::v0_3::Payload, _>(move |_req, _ctx| {
            let n = counter.fetch_add(1, AtomicOrdering::SeqCst);
            match &behaviour {
                HandlerBehaviour::Succeed => {}
                HandlerBehaviour::RefuseFirst if n == 0 => {
                    return Err(RejectReason::PermissionDenied {
                        reason: "first attempt refused".into(),
                    });
                }
                HandlerBehaviour::RefuseFirstRetryable if n == 0 => {
                    return Err(RejectReason::Unavailable { retry_after: None });
                }
                HandlerBehaviour::RefuseFirst | HandlerBehaviour::RefuseFirstRetryable => {}
            }
            Ok(list_response())
        });

    let server = configure(builder).build();
    let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let addr = listener.local_addr().unwrap();
    let app = server.into_router();
    tokio::spawn(async move {
        axum::serve(listener, app).await.unwrap();
    });
    (addr, calls)
}

/// A bit-for-bit `acl/list` document. Reused verbatim by the resend tests:
/// §8.4 defines a retry as an identical resend, and §7.2 keys the record on a
/// digest of the canonical document, so the *same string* is the point.
///
/// `role`, when given, is an `acl/list` filter: a member the payload type
/// accepts, so a document carrying it differs in content and still parses —
/// the pipeline refuses a payload that does not parse before it consults the
/// record.
fn replay_body(id: &str, issued_at: SystemTime, role: Option<&str>) -> String {
    let mut payload = serde_json::Map::new();
    if let Some(role) = role {
        payload.insert("role".into(), serde_json::json!(role));
    }
    serde_json::json!({
        "id": id,
        "type": "https://trusttasks.org/spec/acl/list/0.3",
        "issuer": "did:web:alice.example",
        "recipient": SERVER_VID,
        "issuedAt": affinidi_time::format_rfc3339(issued_at).unwrap(),
        "payload": serde_json::Value::Object(payload),
    })
    .to_string()
}

async fn post_raw(addr: SocketAddr, body: &str) -> (u16, String) {
    let resp = reqwest::Client::new()
        .post(format!("http://{addr}/trust-tasks"))
        .header("authorization", "Bearer alice")
        .header("content-type", "application/json")
        .body(body.to_string())
        .send()
        .await
        .unwrap();
    let status = resp.status().as_u16();
    (status, resp.text().await.unwrap())
}

/// SPEC §7.2 item 11: a document already accepted under an `id` MUST NOT cause
/// the effect a second time. The assertion is on the *handler*, not on the
/// response — a server that answered identically while executing twice would
/// pass a response-only test and still be the bug.
#[tokio::test]
async fn identical_resend_does_not_dispatch_the_handler_twice() {
    let (addr, calls) = spawn_replay_server(|b| b, HandlerBehaviour::Succeed).await;
    let body = replay_body("urn:uuid:replay-once", std::time::SystemTime::now(), None);

    let (first_status, _) = post_raw(addr, &body).await;
    let (second_status, _) = post_raw(addr, &body).await;

    assert_eq!(first_status, 200);
    assert_eq!(second_status, 200, "a duplicate is not an error (§7.2)");
    assert_eq!(
        calls.load(AtomicOrdering::SeqCst),
        1,
        "the consequential effect MUST NOT happen twice"
    );
}

/// §7.2 (*Disposition of a duplicate*): "where the specification defines a
/// success response, the consumer SHOULD return the previously determined
/// result". Byte-identical, because it *is* the previous result.
#[tokio::test]
async fn duplicate_is_answered_with_the_recorded_response() {
    let (addr, _calls) = spawn_replay_server(|b| b, HandlerBehaviour::Succeed).await;
    let body = replay_body(
        "urn:uuid:replay-recorded",
        std::time::SystemTime::now(),
        None,
    );

    let (_, first) = post_raw(addr, &body).await;
    let (status, second) = post_raw(addr, &body).await;

    assert_eq!(status, 200);
    assert_eq!(
        second, first,
        "the duplicate must be answered with the response the first execution produced"
    );
    // Not a `trust-task-error`: "the task did not fail, it already happened".
    let doc: serde_json::Value = serde_json::from_str(&second).unwrap();
    assert_eq!(
        doc["type"],
        serde_json::json!("https://trusttasks.org/spec/acl/list/0.3#response")
    );
}

/// §7.2 item 11: a *different* document under the same `id` MUST be rejected
/// with `idConflict` and MUST NOT be treated as a retry of the original.
#[tokio::test]
async fn different_document_under_a_reused_id_is_an_id_conflict() {
    let (addr, calls) = spawn_replay_server(|b| b, HandlerBehaviour::Succeed).await;
    let issued = std::time::SystemTime::now();
    let original = replay_body("urn:uuid:replay-conflict", issued, None);
    // Same `id`, same instant, different content.
    let altered = replay_body("urn:uuid:replay-conflict", issued, Some("admin"));

    let (first_status, _) = post_raw(addr, &original).await;
    let (status, body) = post_raw(addr, &altered).await;

    assert_eq!(first_status, 200);
    assert_eq!(status, 409);
    let doc: serde_json::Value = serde_json::from_str(&body).unwrap();
    assert_eq!(doc["payload"]["code"], serde_json::json!("idConflict"));
    assert_eq!(
        calls.load(AtomicOrdering::SeqCst),
        1,
        "the conflicting document MUST NOT be executed"
    );
}

/// A consumer that cannot consult its record has not satisfied item 11, so it
/// MUST NOT execute. `unavailable` + `retryable` is the honest answer: the
/// producer's bit-for-bit resend will be absorbed once the store is back.
#[tokio::test]
async fn guard_error_fails_closed_to_unavailable_and_does_not_dispatch() {
    let (addr, calls) = spawn_replay_server(
        |b| b.with_replay_guard(FailingReplayGuard),
        HandlerBehaviour::Succeed,
    )
    .await;

    let (status, body) = post_raw(
        addr,
        &replay_body("urn:uuid:guard-down", std::time::SystemTime::now(), None),
    )
    .await;

    assert_eq!(status, 503);
    let doc: serde_json::Value = serde_json::from_str(&body).unwrap();
    assert_eq!(doc["payload"]["code"], serde_json::json!("unavailable"));
    assert_eq!(doc["payload"]["retryable"], serde_json::json!(true));
    assert_eq!(
        calls.load(AtomicOrdering::SeqCst),
        0,
        "a guard error MUST NOT be executed through"
    );
    // SPEC §12.4: the store's identity and failure mode stay in the log.
    let message = doc["payload"]["message"].as_str().unwrap_or("");
    assert!(!message.contains("redis"), "wire leak: {message}");
    assert!(
        !message.contains("replay-store.internal.example"),
        "wire leak: {message}"
    );
}

/// §7.2 (*Disposition of a duplicate*): where the specification defines no
/// success response, silence is correct — and "in no case is a duplicate
/// reported as `taskFailed`; the task did not fail, it already happened."
/// `204 No Content` is the closest HTTP comes to silence.
#[tokio::test]
async fn duplicate_with_no_recorded_response_is_silence_not_a_failure() {
    let (addr, calls) = spawn_replay_server(
        |b| b.with_replay_guard(ClaimOnlyGuard(InMemoryReplayGuard::new(16))),
        HandlerBehaviour::Succeed,
    )
    .await;
    let body = replay_body("urn:uuid:replay-silent", std::time::SystemTime::now(), None);

    let (first_status, _) = post_raw(addr, &body).await;
    let (status, second) = post_raw(addr, &body).await;

    assert_eq!(first_status, 200);
    assert_eq!(status, 204, "silence, not a failure");
    assert!(second.is_empty());
    assert_eq!(calls.load(AtomicOrdering::SeqCst), 1);
}

/// §7.2: "where the original execution is still in progress, the consumer
/// SHOULD return or expose the existing execution state rather than begin
/// another." `202 Accepted` is HTTP's word for *accepted, outcome not yet
/// available*, and it is the honest one: the document was accepted, it is
/// being executed by the first delivery, and nothing failed — 200 would claim
/// a result that does not exist yet, 409 a conflict that does not exist at
/// all, and any error code a failure that did not happen.
///
/// Driven by a guard that reports the verdict rather than by racing two live
/// deliveries: whether a second request overlaps the first is a property of
/// the runtime's scheduling, while the disposition of an in-flight duplicate
/// is a property of this binding — which is what is under test here.
#[tokio::test]
async fn in_flight_duplicate_is_accepted_not_re_executed() {
    let (addr, calls) = spawn_replay_server(
        |b| b.with_replay_guard(InFlightGuard),
        HandlerBehaviour::Succeed,
    )
    .await;

    let (status, body) = post_raw(
        addr,
        &replay_body(
            "urn:uuid:replay-in-flight",
            std::time::SystemTime::now(),
            None,
        ),
    )
    .await;

    assert_eq!(status, 202, "existing execution state, not a second one");
    assert!(body.is_empty(), "202 carries no result document");
    assert_eq!(
        calls.load(AtomicOrdering::SeqCst),
        0,
        "an in-flight duplicate MUST NOT begin another execution"
    );
}

/// A **retryable** refusal from the handler releases the claim. SPEC §8.4: the
/// consumer has just told the producer it MAY re-send the document
/// bit-for-bit, so the resend must be evaluated afresh — holding the claim
/// would answer it with the same failure forever.
#[tokio::test]
async fn a_retryable_refusal_releases_the_claim() {
    let (addr, calls) = spawn_replay_server(|b| b, HandlerBehaviour::RefuseFirstRetryable).await;
    let body = replay_body(
        "urn:uuid:replay-released",
        std::time::SystemTime::now(),
        None,
    );

    let (first_status, _) = post_raw(addr, &body).await;
    let (second_status, _) = post_raw(addr, &body).await;

    assert_eq!(first_status, 503, "the handler refused this one, retryably");
    assert_eq!(
        second_status, 200,
        "the resend must be re-evaluated, not absorbed as a duplicate of a refusal"
    );
    assert_eq!(calls.load(AtomicOrdering::SeqCst), 2);
}

/// A **non-retryable** refusal is the determination for that document, as it
/// is in `consume_inbound`: it is recorded, and a bit-for-bit resend is
/// answered with it — same body, same status — without running the handler
/// again. (Before the server ran the shared pipeline it released the claim on
/// every refusal; a new attempt is a new `id`, SPEC §8.4.)
#[tokio::test]
async fn a_non_retryable_refusal_is_recorded_and_replayed() {
    let (addr, calls) = spawn_replay_server(|b| b, HandlerBehaviour::RefuseFirst).await;
    let body = replay_body(
        "urn:uuid:replay-refused",
        std::time::SystemTime::now(),
        None,
    );

    let (first_status, first) = post_raw(addr, &body).await;
    let (second_status, second) = post_raw(addr, &body).await;

    assert_eq!(first_status, 403, "the handler refused this one");
    assert_eq!(second_status, 403, "the recorded refusal keeps its status");
    assert_eq!(second, first, "the duplicate is answered with the record");
    assert_eq!(calls.load(AtomicOrdering::SeqCst), 1);

    // A new attempt under a new `id` is evaluated afresh.
    let (status, _) = post_raw(
        addr,
        &replay_body(
            "urn:uuid:replay-refused-2",
            std::time::SystemTime::now(),
            None,
        ),
    )
    .await;
    assert_eq!(status, 200);
    assert_eq!(calls.load(AtomicOrdering::SeqCst), 2);
}

/// The documented escape hatch does exactly what its rustdoc warns it does:
/// with no record kept, the same document executes as many times as it arrives.
#[tokio::test]
async fn replay_protection_false_restores_the_undefended_path() {
    let (addr, calls) =
        spawn_replay_server(|b| b.replay_protection(false), HandlerBehaviour::Succeed).await;
    let body = replay_body("urn:uuid:replay-optout", std::time::SystemTime::now(), None);

    post_raw(addr, &body).await;
    post_raw(addr, &body).await;

    assert_eq!(
        calls.load(AtomicOrdering::SeqCst),
        2,
        "opting out means opting out"
    );
}

// ─── SPEC §7.2 item 13 — the freshness bound ──────────────────────────────

/// A document stamped further back than the acceptance window is refused —
/// and, crucially, refused *before* it can be executed. Without this bound a
/// captured body stayed executable indefinitely, and the replay record that
/// bounds it would have to be retained forever.
#[tokio::test]
async fn a_stale_document_is_refused_and_never_dispatched() {
    let (addr, calls) = spawn_replay_server(|b| b, HandlerBehaviour::Succeed).await;
    let long_ago = std::time::SystemTime::now() - std::time::Duration::from_secs(2 * 3600);

    let (status, body) = post_raw(addr, &replay_body("urn:uuid:stale", long_ago, None)).await;

    assert_eq!(status, 422);
    let doc: serde_json::Value = serde_json::from_str(&body).unwrap();
    assert_eq!(doc["payload"]["code"], serde_json::json!("expired"));
    assert_eq!(calls.load(AtomicOrdering::SeqCst), 0);
    // §10.4: the window's size is consumer policy and naming it invites a
    // probe for the boundary.
    let message = doc["payload"]["message"].as_str().unwrap_or("");
    assert!(!message.contains("2 hours"), "wire leak: {message}");
}

/// A document cannot have been produced after the moment it arrived.
#[tokio::test]
async fn a_future_dated_document_is_refused_and_never_dispatched() {
    let (addr, calls) = spawn_replay_server(|b| b, HandlerBehaviour::Succeed).await;
    let tomorrow = std::time::SystemTime::now() + std::time::Duration::from_secs(86_400);

    let (status, body) = post_raw(addr, &replay_body("urn:uuid:future", tomorrow, None)).await;

    assert_eq!(status, 400);
    let doc: serde_json::Value = serde_json::from_str(&body).unwrap();
    assert_eq!(
        doc["payload"]["code"],
        serde_json::json!("malformedRequest")
    );
    assert_eq!(calls.load(AtomicOrdering::SeqCst), 0);
}

/// The window is configurable, and widening it widens the replay record in
/// lockstep — SPEC §7.2 makes them one bound, which is why there is one knob.
#[tokio::test]
async fn a_widened_window_accepts_what_the_default_refuses() {
    let (addr, calls) = spawn_replay_server(
        |b| {
            b.freshness(
                FreshnessPolicy::consequential()
                    .with_max_age(std::time::Duration::from_secs(6 * 3600)),
            )
        },
        HandlerBehaviour::Succeed,
    )
    .await;
    let long_ago = std::time::SystemTime::now() - std::time::Duration::from_secs(2 * 3600);

    let (status, _) = post_raw(addr, &replay_body("urn:uuid:widened", long_ago, None)).await;

    assert_eq!(status, 200);
    assert_eq!(calls.load(AtomicOrdering::SeqCst), 1);
}

// ─── SPEC §12.4 — the serde path must not reach the wire ──────────────────

/// REGRESSION. The server rendered `serde_json::Error`'s `Display` straight
/// onto the wire on both of its deserialisation paths — "unknown field
/// `pageSize`, expected one of …  at line 1 column 214" — which describes this
/// consumer's internal type layout and its framing of the body to anyone
/// willing to POST malformed JSON. `RejectReason::malformed_from_serde` maps
/// the failure to its category instead; the detail belongs in the log.
#[tokio::test]
async fn payload_deserialisation_failure_does_not_leak_the_serde_path() {
    let (addr, _calls) = spawn_replay_server(|b| b, HandlerBehaviour::Succeed).await;

    let body = serde_json::json!({
        "id": "urn:uuid:bad-payload",
        "type": "https://trusttasks.org/spec/acl/list/0.3",
        "issuer": "did:web:alice.example",
        "recipient": SERVER_VID,
        "issuedAt": trust_tasks_rs::issued_at_now().to_string(),
        "payload": { "pageSize": "not-a-number" },
    })
    .to_string();

    let (status, response) = post_raw(addr, &body).await;
    assert_eq!(status, 400);
    let doc: serde_json::Value = serde_json::from_str(&response).unwrap();
    assert_eq!(
        doc["payload"]["code"],
        serde_json::json!("malformedRequest")
    );
    let message = doc["payload"]["message"].as_str().unwrap_or("");
    for leak in ["pageSize", "not-a-number", "line 1", "column"] {
        assert!(
            !message.contains(leak),
            "serde detail reached the wire ({leak:?}): {message}"
        );
    }
}

/// The same rule on the document-parse path, which had the same `format!`.
#[tokio::test]
async fn document_parse_failure_does_not_leak_the_serde_path() {
    let (addr, _calls) = spawn_replay_server(|b| b, HandlerBehaviour::Succeed).await;

    // Well-formed JSON, wrong shape for a Trust Task document.
    let (status, response) = post_raw(addr, r#"{"id": 42}"#).await;
    assert_eq!(status, 400);
    let doc: serde_json::Value = serde_json::from_str(&response).unwrap();
    let message = doc["payload"]["message"].as_str().unwrap_or("");
    for leak in ["line 1", "column", "invalid type"] {
        assert!(
            !message.contains(leak),
            "serde detail reached the wire ({leak:?}): {message}"
        );
    }
}

/// A fire-and-forget specification — one with no `$defs.Response` — is
/// registerable through `on_ack` and answered `204 No Content`.
///
/// This is the half of the `on`/`on_ack` split that is easy to lose.
/// Constraining `on` to `RequestPayload` closes the mismatched-pair hole,
/// but SPEC §4.4.1 fire-and-forget specs deliberately get no
/// `RequestPayload` impl, so without `on_ack` a server could not register a
/// handler for one at all. 204 is the status the binding already gives a
/// duplicate of a completed fire-and-forget execution.
#[tokio::test]
async fn a_fire_and_forget_spec_is_registerable_and_answers_204() {
    let addr = spawn_server().await;

    let doc = serde_json::json!({
        "id": "urn:uuid:4b1f0f9a-6b1f-4a2e-9d8e-1f0a2b3c4d5e",
        "type": granted::Payload::TYPE_URI,
        "issuer": "did:web:alice.example",
        "recipient": SERVER_VID,
        "issuedAt": trust_tasks_rs::issued_at_now().to_string(),
        "payload": {
            "status": "granted",
            "payloadDigest": "zQmbWqxBEKC3P8tqsKc98xmWNzrzDtRLMiMPL8wBuTGsMnR",
            "taskType": "https://trusttasks.org/spec/acl/grant/0.2",
        },
    });

    let resp = reqwest::Client::new()
        .post(format!("http://{addr}/trust-tasks"))
        .header("content-type", "application/json")
        .bearer_auth("alice")
        .json(&doc)
        .send()
        .await
        .unwrap();

    assert_eq!(
        resp.status(),
        reqwest::StatusCode::NO_CONTENT,
        "a fire-and-forget acknowledgement is 204"
    );
    assert!(
        resp.bytes().await.unwrap().is_empty(),
        "204 carries no body"
    );
}

// ─── Proofs are verified over the document as received ────────────────────

/// REGRESSION. The server verified a proof over `TrustTask<Value>`
/// re-serialised, which re-renders the framework timestamps: a genuine proof
/// over a document whose producer wrote `issuedAt` with `+00:00` (or a
/// non-zero-padded fraction) was refused `proofInvalid`. The proof is now
/// checked over the request body as received.
#[tokio::test]
async fn a_proof_is_verified_over_the_body_as_received() {
    use affinidi_secrets_resolver::secrets::Secret;
    use trust_tasks_proof::affinidi::{sign_trust_task, SignOptions, Verifier};

    const SEED: [u8; 32] = [7u8; 32];
    let pk_mb = Secret::generate_ed25519(None, Some(&SEED))
        .get_public_keymultibase()
        .expect("ed25519 public multikey");
    let vm = format!("did:key:{pk_mb}#{pk_mb}");
    let mut secret = Secret::generate_ed25519(Some(&vm), Some(&SEED));
    secret.id = vm.clone();
    let did = vm.split('#').next().unwrap().to_string();

    let server = HttpsServer::builder()
        .local_vid(SERVER_VID)
        .with_verifier(Verifier::for_did_key())
        .on::<list::v0_3::Payload, _>(|_req, _ctx| Ok(list_response()))
        .build();
    let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let addr = listener.local_addr().unwrap();
    let app = server.into_router();
    tokio::spawn(async move {
        axum::serve(listener, app).await.unwrap();
    });

    // `+00:00` is valid RFC 3339; chrono re-serialised it as `Z`.
    let issued_at = trust_tasks_rs::issued_at_now()
        .as_str()
        .replace('Z', "+00:00");
    let doc = serde_json::json!({
        "id": "urn:uuid:test-as-received",
        "type": list::v0_3::Payload::TYPE_URI,
        "issuer": did,
        "recipient": SERVER_VID,
        "issuedAt": issued_at,
        "payload": {},
    });
    let signed = sign_trust_task(&doc, &secret, SignOptions::new())
        .await
        .expect("sign");

    let resp = reqwest::Client::new()
        .post(format!("http://{addr}/trust-tasks"))
        .header("content-type", "application/json")
        .body(serde_json::to_vec(&signed).unwrap())
        .send()
        .await
        .unwrap();
    let status = resp.status();
    let body: serde_json::Value = resp.json().await.unwrap();
    assert_eq!(status, reqwest::StatusCode::OK, "{body}");
    assert_eq!(
        body["type"],
        format!("{}#response", list::v0_3::Payload::TYPE_URI)
    );
}

// --- trust-task-discovery 0.1 / 0.2 (superseded) ----------------------------
// 0.1 and 0.2 are superseded by 0.3 and answered until they are withdrawn; the
// withdrawal batch deletes this block.
#[allow(deprecated)] // names the superseded 0.1 and 0.2 types on purpose
mod superseded_discovery {
    use super::*;
    use trust_tasks_rs::specs::trust_task_discovery::{v0_1, v0_2};

    /// `enable_discovery()` advertises discovery in every version it answers.
    #[tokio::test]
    async fn enable_discovery_also_advertises_0_1_and_0_2() {
        let addr = spawn_server().await;
        let client = build_client(addr, "did:web:alice.example", Some("alice"));
        let resp = client
            .send::<discovery::Payload>(TrustTask::for_payload(
                "urn:uuid:test-discover-versions",
                discovery::Payload::default(),
            ))
            .await
            .unwrap();
        let got: Vec<&str> = resp.payload.supported_types.iter().map(uri_of).collect();
        assert!(got.contains(&"https://trusttasks.org/spec/trust-task-discovery/0.1"));
        assert!(got.contains(&"https://trusttasks.org/spec/trust-task-discovery/0.2"));
    }

    #[tokio::test]
    async fn discovery_0_1_is_answered_in_0_1_with_a_two_part_framework_version() {
        let addr = spawn_server().await;
        let client = build_client(addr, "did:web:alice.example", Some("alice"));

        let req = TrustTask::for_payload("urn:uuid:test-discover-v0-1", v0_1::Payload::default());
        let resp = client.send::<v0_1::Payload>(req).await.unwrap();

        assert_eq!(
            resp.type_uri,
            "https://trusttasks.org/spec/trust-task-discovery/0.1#response"
                .parse::<TypeUri>()
                .unwrap()
        );
        // 0.1 can only say MAJOR.MINOR.
        assert_eq!(
            resp.payload
                .framework_version
                .as_ref()
                .map(|v| v.to_string()),
            Some("0.7".to_string())
        );
        assert!(resp.payload.supported_types.iter().any(|e| matches!(
            e,
            v0_1::ResponseSupportedTypesItem::Uri(u) if u == "https://trusttasks.org/spec/acl/grant/0.2"
        )));
    }

    #[tokio::test]
    async fn discovery_0_2_is_answered_in_0_2_with_a_three_part_framework_version() {
        let addr = spawn_server().await;
        let client = build_client(addr, "did:web:alice.example", Some("alice"));

        let req = TrustTask::for_payload("urn:uuid:test-discover-v0-2", v0_2::Payload::default());
        let resp = client.send::<v0_2::Payload>(req).await.unwrap();

        assert_eq!(
            resp.type_uri,
            "https://trusttasks.org/spec/trust-task-discovery/0.2#response"
                .parse::<TypeUri>()
                .unwrap()
        );
        // SPEC §5.1.1: the full release, PATCH included.
        assert_eq!(
            resp.payload
                .framework_version
                .as_ref()
                .map(|v| v.to_string()),
            Some("0.7.0".to_string())
        );
        assert!(resp.payload.supported_types.iter().any(|e| matches!(
            e,
            v0_2::ResponseSupportedTypesItem::Uri(u) if u == "https://trusttasks.org/spec/acl/grant/0.2"
        )));
    }

    /// The discovery-privacy gate covers the superseded versions too.
    #[tokio::test]
    async fn the_superseded_versions_also_require_an_authenticated_sender() {
        let addr = spawn_discovery_server(false).await;
        let client = build_client(addr, "did:web:stranger.example", None);
        let err = client
            .send::<v0_2::Payload>(TrustTask::for_payload(
                "urn:uuid:test-discovery-unauth-v0-2",
                v0_2::Payload::default(),
            ))
            .await
            .unwrap_err();
        match err {
            ClientError::TrustTaskError { http_status, .. } => assert_eq!(http_status, 403),
            other => panic!("expected permissionDenied, got {other:?}"),
        }
    }
}
// --- end trust-task-discovery 0.1 / 0.2 (superseded) ------------------------

/// §7.2 item 11 compares the body **as received**: the same instant written
/// with and without fractional seconds is a different serialization, so a
/// second document under the `id` that differs only there is an `idConflict`.
/// A digest over the parsed document re-renders the timestamp and cannot see
/// the difference.
#[tokio::test]
async fn a_differently_spelled_timestamp_under_a_reused_id_is_an_id_conflict() {
    let (addr, calls) = spawn_replay_server(|b| b, HandlerBehaviour::Succeed).await;
    let issued = trust_tasks_rs::issued_at_now().to_string();
    let with_fraction = issued.replace('Z', ".000Z");
    let body = |issued_at: &str| {
        serde_json::json!({
            "id": "urn:uuid:replay-spelling",
            "type": "https://trusttasks.org/spec/acl/list/0.3",
            "issuer": "did:web:alice.example",
            "recipient": SERVER_VID,
            "issuedAt": issued_at,
            "payload": {},
        })
        .to_string()
    };

    let (first_status, _) = post_raw(addr, &body(&issued)).await;
    let (status, reply) = post_raw(addr, &body(&with_fraction)).await;

    assert_eq!(first_status, 200);
    assert_eq!(status, 409);
    let doc: serde_json::Value = serde_json::from_str(&reply).unwrap();
    assert_eq!(doc["payload"]["code"], serde_json::json!("idConflict"));
    assert_eq!(calls.load(AtomicOrdering::SeqCst), 1);
}

/// §7.2 item 11: a member the handler does not read — here an unrecognised
/// top-level member — is part of the document, so adding one under a reused
/// `id` is an `idConflict`, not a retry.
#[tokio::test]
async fn an_added_member_under_a_reused_id_is_an_id_conflict() {
    let (addr, calls) = spawn_replay_server(|b| b, HandlerBehaviour::Succeed).await;
    let original = replay_body("urn:uuid:replay-extra", std::time::SystemTime::now(), None);
    let mut extended: serde_json::Value = serde_json::from_str(&original).unwrap();
    extended["trace"] = serde_json::json!("abc");

    let (first_status, _) = post_raw(addr, &original).await;
    let (status, reply) = post_raw(addr, &extended.to_string()).await;

    assert_eq!(first_status, 200);
    assert_eq!(status, 409);
    let doc: serde_json::Value = serde_json::from_str(&reply).unwrap();
    assert_eq!(doc["payload"]["code"], serde_json::json!("idConflict"));
    assert_eq!(calls.load(AtomicOrdering::SeqCst), 1);
}

// ─── Client transport limits ─────────────────────────────────────────────

/// Serve one fixed raw reply (status, headers, body) to every POST, counting
/// the requests it receives.
async fn spawn_raw_server(
    status: u16,
    headers: Vec<(&'static str, String)>,
    body: Vec<u8>,
) -> (SocketAddr, Arc<AtomicUsize>) {
    let hits = Arc::new(AtomicUsize::new(0));
    let counter = Arc::clone(&hits);
    let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let addr = listener.local_addr().unwrap();
    let app = axum::Router::new().route(
        "/trust-tasks",
        axum::routing::post(move || {
            let headers = headers.clone();
            let body = body.clone();
            counter.fetch_add(1, AtomicOrdering::SeqCst);
            async move {
                let mut response = axum::response::Response::builder()
                    .status(status)
                    .header(axum::http::header::CONTENT_TYPE, "application/json");
                for (name, value) in headers {
                    response = response.header(name, value);
                }
                response.body(axum::body::Body::from(body)).unwrap()
            }
        }),
    );
    tokio::spawn(async move {
        axum::serve(listener, app).await.unwrap();
    });
    (addr, hits)
}

#[test]
fn a_plain_http_server_url_is_refused_unless_loopback_or_allowed() {
    let refused = |b: trust_tasks_https::HttpsClientBuilder| match b.build() {
        Err(ClientError::Config(msg)) => msg,
        Err(other) => panic!("expected a configuration error, got {other:?}"),
        Ok(_) => panic!("expected a configuration error"),
    };

    let msg = refused(HttpsClient::builder().server_url("http://server.example"));
    assert!(msg.contains("allow_insecure_http"), "{msg}");

    // A bearer token never crosses non-loopback http, even when http is
    // otherwise allowed.
    let msg = refused(
        HttpsClient::builder()
            .server_url("http://server.example")
            .my_token("alice")
            .allow_insecure_http(true),
    );
    assert!(msg.contains("bearer token"), "{msg}");

    refused(HttpsClient::builder().server_url("ftp://server.example"));

    HttpsClient::builder()
        .server_url("http://server.example")
        .allow_insecure_http(true)
        .build()
        .expect("token-less http is allowed when asked for");
    for url in [
        "http://127.0.0.1:3000",
        "http://localhost:3000",
        "http://[::1]:3000",
    ] {
        HttpsClient::builder()
            .server_url(url)
            .my_token("alice")
            .build()
            .unwrap_or_else(|e| panic!("{url}: {e}"));
    }
    HttpsClient::builder()
        .server_url("https://server.example")
        .my_token("alice")
        .build()
        .expect("https");
}

/// A redirect is returned, not followed, so the document is never re-posted
/// to another URL.
#[tokio::test]
async fn redirects_are_not_followed_by_default() {
    let (elsewhere, elsewhere_hits) = spawn_raw_server(200, Vec::new(), b"{}".to_vec()).await;
    let (addr, _) = spawn_raw_server(
        307,
        vec![("location", format!("http://{elsewhere}/trust-tasks"))],
        Vec::new(),
    )
    .await;
    let client = build_client(addr, "did:web:alice.example", Some("alice"));
    let err = client
        .send::<list::v0_3::Payload>(TrustTask::for_payload(
            "urn:uuid:test-redirect",
            list_payload(),
        ))
        .await
        .unwrap_err();
    match err {
        ClientError::HttpStatus { http_status, .. } => assert_eq!(http_status, 307),
        other => panic!("expected HttpStatus 307, got {other:?}"),
    }
    assert_eq!(elsewhere_hits.load(AtomicOrdering::SeqCst), 0);
}

/// A response over the cap is refused, whether or not it declares its length.
#[tokio::test]
async fn a_response_over_max_response_bytes_is_refused() {
    let big = format!("{{\"pad\":\"{}\"}}", "x".repeat(4096)).into_bytes();
    let (addr, _) = spawn_raw_server(200, Vec::new(), big).await;
    let client = HttpsClient::builder()
        .server_url(format!("http://{addr}"))
        .server_vid(SERVER_VID)
        .my_vid("did:web:alice.example")
        .max_response_bytes(1024)
        .build()
        .unwrap();
    let err = client
        .send::<list::v0_3::Payload>(TrustTask::for_payload(
            "urn:uuid:test-too-large",
            list_payload(),
        ))
        .await
        .unwrap_err();
    match err {
        ClientError::ResponseTooLarge { limit } => assert_eq!(limit, 1024),
        other => panic!("expected ResponseTooLarge, got {other:?}"),
    }
}

/// Error text does not quote what the peer sent.
#[tokio::test]
async fn client_errors_do_not_quote_the_response_body() {
    let marker = "BODY-MARKER";
    let body = format!("{marker}{}", "z".repeat(2048)).into_bytes();
    let (addr, _) = spawn_raw_server(502, vec![], body).await;
    let client = build_client(addr, "did:web:alice.example", Some("alice"));
    let err = client
        .send::<list::v0_3::Payload>(TrustTask::for_payload(
            "urn:uuid:test-status-body",
            list_payload(),
        ))
        .await
        .unwrap_err();
    assert!(!err.to_string().contains(marker), "{err}");
    match err {
        ClientError::HttpStatus { body, .. } => assert!(body.len() <= 512, "{}", body.len()),
        other => panic!("expected HttpStatus, got {other:?}"),
    }

    // A 2xx that is not the expected document: serde's own message would
    // quote the offending value.
    let (addr, _) = spawn_raw_server(
        200,
        vec![],
        format!("{{\"id\": \"urn:uuid:x\", \"type\": \"{marker}\", \"payload\": {{}}}}")
            .into_bytes(),
    )
    .await;
    let client = build_client(addr, "did:web:alice.example", Some("alice"));
    let err = client
        .send::<list::v0_3::Payload>(TrustTask::for_payload(
            "urn:uuid:test-decode-body",
            list_payload(),
        ))
        .await
        .unwrap_err();
    assert!(matches!(err, ClientError::ResponseDecode(_)), "{err:?}");
    assert!(!err.to_string().contains(marker), "{err}");
}

/// A payload type whose schema allows `ext` and `extCritical` at its root,
/// from the shared SPEC §4.5.2 vectors. The type models only `subject`.
#[derive(serde::Serialize, serde::Deserialize)]
struct Marked {
    subject: String,
}

#[derive(serde::Serialize, serde::Deserialize)]
struct MarkedResponse {
    ok: bool,
}

const MARKED: &str = "https://trusttasks.org/spec/conformance/marked/0.1";

impl Payload for Marked {
    const TYPE_URI: &'static str = MARKED;
    const PAYLOAD_SCHEMA: Option<&'static str> = Some(include_str!(
        "../../fixtures/consume/ext-critical.schema.json"
    ));
}

impl Payload for MarkedResponse {
    const TYPE_URI: &'static str = "https://trusttasks.org/spec/conformance/marked/0.1#response";
}

impl trust_tasks_rs::RequestPayload for Marked {
    type Response = MarkedResponse;
}

async fn spawn_marked_server(
    recognized: &'static [&'static str],
    runs: Arc<AtomicUsize>,
) -> SocketAddr {
    let server = HttpsServer::builder()
        .local_vid(SERVER_VID)
        .with_auth(BearerAuth::from_pairs([("alice", "did:web:alice.example")]))
        .recognized_extensions(recognized)
        .on::<Marked, _>(move |_req, _ctx| {
            runs.fetch_add(1, AtomicOrdering::SeqCst);
            Ok(MarkedResponse { ok: true })
        })
        .build();
    let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let addr = listener.local_addr().unwrap();
    let app = server.into_router();
    tokio::spawn(async move {
        axum::serve(listener, app).await.unwrap();
    });
    addr
}

async fn post_marked(addr: SocketAddr, id: &str) -> (reqwest::StatusCode, serde_json::Value) {
    let resp = reqwest::Client::new()
        .post(format!("http://{addr}/trust-tasks"))
        .header("authorization", "Bearer alice")
        .header("content-type", "application/json")
        .body(
            serde_json::json!({
                "id": id,
                "type": MARKED,
                "issuer": "did:web:alice.example",
                "recipient": SERVER_VID,
                "issuedAt": trust_tasks_rs::issued_at_now().to_string(),
                "payload": {
                    "subject": "s",
                    "ext": { "org.example.a": 1 },
                    "extCritical": ["org.example.a"]
                }
            })
            .to_string(),
        )
        .send()
        .await
        .unwrap();
    let status = resp.status();
    (status, resp.json().await.unwrap())
}

/// SPEC §4.5.2: a namespace marked critical that the server does not
/// implement is refused before the handler; one it implements is processed.
#[tokio::test]
async fn a_critical_namespace_is_understood_or_refused() {
    let runs = Arc::new(AtomicUsize::new(0));
    let addr = spawn_marked_server(&[], Arc::clone(&runs)).await;
    let (status, body) = post_marked(addr, "urn:uuid:00000000-0000-4000-8000-0000000000c1").await;
    assert_eq!(status, reqwest::StatusCode::UNPROCESSABLE_ENTITY);
    assert_eq!(body["payload"]["code"], "unsupportedExtension");
    assert_eq!(
        runs.load(AtomicOrdering::SeqCst),
        0,
        "the handler must not run"
    );

    let addr = spawn_marked_server(&["org.example.a"], Arc::clone(&runs)).await;
    let (status, body) = post_marked(addr, "urn:uuid:00000000-0000-4000-8000-0000000000c2").await;
    assert_eq!(status, reqwest::StatusCode::OK, "{body}");
    assert_eq!(runs.load(AtomicOrdering::SeqCst), 1);
}
