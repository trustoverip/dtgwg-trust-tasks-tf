//! A proof made with a key the resolver's cached DID document does not list
//! for its purpose yet: the document is resolved once more, past the cache, before the proof
//! is refused (`CachedDidResolver::with_refresh`).

#![cfg(feature = "affinidi")]

use std::future::Future;
use std::pin::Pin;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::{Arc, Mutex};
use std::time::Duration;

use affinidi_did_common::{Document, DID};
use affinidi_did_resolver_cache_sdk::{
    config::DIDCacheConfigBuilder, AsyncResolver, DIDCacheClient, MethodName, Resolution,
    ResolverError,
};
use affinidi_secrets_resolver::secrets::Secret;
use serde_json::{json, Value};
use trust_tasks_proof::affinidi::{
    sign_trust_task, sign_trust_task_set, CachedDidResolver, SignOptions, Verifier,
};
use trust_tasks_rs::VerificationError;

const ISSUER: &str = "did:web:issuer.example";
const INTERVAL: Duration = Duration::from_secs(30);

/// The issuer's host, which counts what is fetched from it.
#[derive(Clone, Default)]
struct Host {
    document: Arc<Mutex<Option<Value>>>,
    fetches: Arc<AtomicUsize>,
}

impl AsyncResolver for Host {
    fn name(&self) -> &str {
        "Host"
    }

    fn resolve<'a>(
        &'a self,
        _did: &'a DID,
    ) -> Pin<Box<dyn Future<Output = Resolution> + Send + 'a>> {
        self.fetches.fetch_add(1, Ordering::SeqCst);
        let document = self.document.lock().unwrap().clone();
        Box::pin(async move {
            // Long enough for what arrives meanwhile to run.
            for _ in 0..10 {
                tokio::task::yield_now().await;
            }
            Some(match document {
                Some(document) => {
                    Ok(serde_json::from_value::<Document>(document).expect("a DID document"))
                }
                None => Err(ResolverError::ResolutionFailed("the host is down".into())),
            })
        })
    }
}

impl Host {
    fn publish(&self, document: Value) {
        *self.document.lock().unwrap() = Some(document);
    }

    fn fetches(&self) -> usize {
        self.fetches.load(Ordering::SeqCst)
    }

    /// A resolver over this host that has the current document in its cache.
    async fn resolver(&self) -> CachedDidResolver {
        let mut client = DIDCacheClient::new(DIDCacheConfigBuilder::default().build())
            .await
            .expect("a local client");
        client.set_resolver(MethodName::Web, Box::new(self.clone()));
        client.resolve(ISSUER).await.expect("the first document");
        assert_eq!(self.fetches(), 1);
        CachedDidResolver::new(Arc::new(client))
    }
}

fn key(name: &str) -> Secret {
    let seed = [name.as_bytes()[0]; 32];
    Secret::generate_ed25519(Some(&format!("{ISSUER}#{name}")), Some(&seed))
}

/// The issuer's document with `keys`, of which `signing` are listed under
/// `authentication` and the others under no relationship.
fn document(keys: &[&str], signing: &[&str]) -> Value {
    let id = |name: &&str| format!("{ISSUER}#{name}");
    json!({
        "@context": ["https://www.w3.org/ns/did/v1", "https://w3id.org/security/multikey/v1"],
        "id": ISSUER,
        "verificationMethod": keys.iter().map(|name| json!({
            "id": id(name),
            "type": "Multikey",
            "controller": ISSUER,
            "publicKeyMultibase": key(name).get_public_keymultibase().expect("multikey"),
        })).collect::<Vec<_>>(),
        "authentication": signing.iter().map(id).collect::<Vec<_>>(),
    })
}

fn unsigned() -> Value {
    json!({
        "id": "9b2e7f14-3c5a-4e8d-a1f6-0d4b8c2e9a73",
        "type": "https://trusttasks.org/spec/acl/change-role/0.1",
        "issuer": ISSUER,
        "recipient": "did:web:maintainer.example",
        "issuedAt": "2026-06-10T14:00:00Z",
        "payload": { "subject": "did:web:bob.example", "fromRole": "member", "toRole": "moderator" },
    })
}

async fn signed(name: &str) -> Value {
    sign_trust_task(&unsigned(), &key(name), SignOptions::new())
        .await
        .expect("sign")
}

/// The reason a method the document does not have was always refused for.
fn is_unlisted(err: &VerificationError) -> bool {
    matches!(err, VerificationError::Other(why) if why.contains("is not listed under authentication"))
}

#[tokio::test]
async fn a_key_added_after_the_document_was_cached_is_accepted() {
    let host = Host::default();
    host.publish(document(&["old"], &["old"]));
    let verifier = Verifier::with_resolver(Arc::new(host.resolver().await.with_refresh(INTERVAL)));
    host.publish(document(&["old", "new"], &["old", "new"]));

    let doc = signed("new").await;
    verifier.verify_raw(&doc).await.expect("the new key");
    assert_eq!(host.fetches(), 2);
    // From the cache now, for this key and the one before.
    verifier.verify_raw(&doc).await.expect("again");
    verifier
        .verify_raw(&signed("old").await)
        .await
        .expect("the old key");
    assert_eq!(host.fetches(), 2);
}

#[tokio::test]
async fn without_with_refresh_nothing_is_resolved_again() {
    let host = Host::default();
    host.publish(document(&["old"], &["old"]));
    let verifier = Verifier::with_resolver(Arc::new(host.resolver().await));
    host.publish(document(&["old", "new"], &["old", "new"]));

    let err = verifier.verify_raw(&signed("new").await).await.unwrap_err();
    assert!(is_unlisted(&err), "{err}");
    assert_eq!(host.fetches(), 1);
}

#[tokio::test]
async fn a_made_up_method_causes_one_fetch_an_interval() {
    let host = Host::default();
    host.publish(document(&["old"], &["old"]));
    let resolver = host.resolver().await.with_refresh(INTERVAL);
    let doc = signed("made-up").await;
    for _ in 0..5 {
        // The limit is the resolver's, whatever number of verifiers share it.
        let verifier = Verifier::with_resolver(Arc::new(resolver.clone()));
        let err = verifier.verify_raw(&doc).await.unwrap_err();
        assert!(is_unlisted(&err), "{err}");
    }
    assert_eq!(host.fetches(), 2);

    tokio::time::pause();
    tokio::time::advance(INTERVAL).await;
    let verifier = Verifier::with_resolver(Arc::new(resolver));
    for _ in 0..5 {
        verifier.verify_raw(&doc).await.unwrap_err();
    }
    assert_eq!(host.fetches(), 3);
}

/// Those that arrive while the document is being fetched wait for it.
#[tokio::test]
async fn documents_that_arrive_together_share_one_fetch() {
    let host = Host::default();
    host.publish(document(&["old"], &["old"]));
    let verifier = Verifier::with_resolver(Arc::new(host.resolver().await.with_refresh(INTERVAL)));
    host.publish(document(&["old", "new"], &["old", "new"]));

    let doc = signed("new").await;
    let (a, b, c) = tokio::join!(
        verifier.verify_raw(&doc),
        verifier.verify_raw(&doc),
        verifier.verify_raw(&doc)
    );
    assert!(a.is_ok() && b.is_ok() && c.is_ok());
    assert_eq!(host.fetches(), 2);
}

#[tokio::test]
async fn a_bad_signature_causes_no_fetch() {
    let host = Host::default();
    host.publish(document(&["old"], &["old"]));
    let verifier = Verifier::with_resolver(Arc::new(host.resolver().await.with_refresh(INTERVAL)));

    let mut doc = signed("old").await;
    doc["payload"]["toRole"] = json!("admin");
    let err = verifier.verify_raw(&doc).await.unwrap_err();
    assert!(matches!(err, VerificationError::SignatureInvalid), "{err}");

    // Nor beside a member whose method is unknown: the set is refused either way.
    let mut set = sign_trust_task_set(
        &unsigned(),
        &[&key("made-up"), &key("old")],
        SignOptions::new(),
    )
    .await
    .expect("sign");
    set["payload"]["toRole"] = json!("admin");
    let err = verifier.verify_raw(&set).await.unwrap_err();
    assert!(matches!(err, VerificationError::SignatureInvalid), "{err}");
    assert_eq!(host.fetches(), 1);
}

#[tokio::test]
async fn a_key_given_its_role_after_the_document_was_cached_is_accepted() {
    let host = Host::default();
    host.publish(document(&["old", "kept"], &["old"]));
    let verifier = Verifier::with_resolver(Arc::new(host.resolver().await.with_refresh(INTERVAL)));
    host.publish(document(&["old", "kept"], &["old", "kept"]));

    verifier
        .verify_raw(&signed("kept").await)
        .await
        .expect("the key has the role now");
    assert_eq!(host.fetches(), 2);
}

/// One fetch an interval for the DID, whichever of the two reasons causes it.
#[tokio::test]
async fn a_key_without_the_role_shares_the_limit_with_made_up_methods() {
    let host = Host::default();
    host.publish(document(&["old", "kept"], &["old"]));
    let verifier = Verifier::with_resolver(Arc::new(host.resolver().await.with_refresh(INTERVAL)));

    for name in ["kept", "made-up", "kept", "made-up"] {
        let err = verifier.verify_raw(&signed(name).await).await.unwrap_err();
        assert!(is_unlisted(&err), "{name}: {err}");
    }
    assert_eq!(host.fetches(), 2);
}

#[tokio::test]
async fn a_revoked_or_expired_key_causes_no_fetch() {
    for (member, at, fetches) in [
        ("revoked", "2026-01-01T00:00:00Z", 1),
        ("expires", "2026-01-01T00:00:00Z", 1),
        ("expires", "not a time", 1),
        ("expires", "9999-01-01T00:00:00Z", 2),
    ] {
        let host = Host::default();
        let mut held = document(&["old", "kept"], &["old"]);
        held["verificationMethod"][1][member] = json!(at);
        host.publish(held);
        let resolver = host.resolver().await.with_refresh(INTERVAL);
        let verifier = Verifier::with_resolver(Arc::new(resolver));

        let err = verifier
            .verify_raw(&signed("kept").await)
            .await
            .unwrap_err();
        assert!(is_unlisted(&err), "{member} {at}: {err}");
        assert_eq!(host.fetches(), fetches, "{member} {at}");
    }
}

/// A document that was just fetched is not fetched again.
#[tokio::test]
async fn a_document_not_from_the_cache_is_not_resolved_again() {
    let host = Host::default();
    host.publish(document(&["old"], &["old"]));
    let resolver = host.resolver().await.with_refresh(INTERVAL);
    resolver.client().remove(ISSUER).await;
    let verifier = Verifier::with_resolver(Arc::new(resolver));

    let err = verifier
        .verify_raw(&signed("made-up").await)
        .await
        .unwrap_err();
    assert!(is_unlisted(&err), "{err}");
    assert_eq!(host.fetches(), 2);
}

/// The proof is refused for the reason it had, not as one that could not be
/// checked, and the cached document still serves the keys it has.
#[tokio::test]
async fn a_failed_fetch_refuses_for_the_original_reason() {
    let host = Host::default();
    host.publish(document(&["old"], &["old"]));
    let verifier = Verifier::with_resolver(Arc::new(host.resolver().await.with_refresh(INTERVAL)));
    *host.document.lock().unwrap() = None;

    for _ in 0..3 {
        let err = verifier.verify_raw(&signed("new").await).await.unwrap_err();
        assert!(is_unlisted(&err), "{err}");
    }
    assert_eq!(host.fetches(), 2);
    verifier
        .verify_raw(&signed("old").await)
        .await
        .expect("the document in the cache stays");
}

#[tokio::test]
async fn a_proof_set_causes_one_fetch() {
    let host = Host::default();
    host.publish(document(&["old"], &["old"]));
    let verifier = Verifier::with_resolver(Arc::new(host.resolver().await.with_refresh(INTERVAL)));
    host.publish(document(&["a", "b"], &["a", "b"]));

    let set = sign_trust_task_set(&unsigned(), &[&key("a"), &key("b")], SignOptions::new())
        .await
        .expect("sign");
    verifier.verify_raw(&set).await.expect("both new keys");
    assert_eq!(host.fetches(), 2);
}

/// The whole set is checked against the new document, which may have dropped
/// a key that the cached one still had.
#[tokio::test]
async fn a_member_whose_key_the_new_document_dropped_is_refused() {
    let host = Host::default();
    host.publish(document(&["old"], &["old"]));
    let verifier = Verifier::with_resolver(Arc::new(host.resolver().await.with_refresh(INTERVAL)));
    host.publish(document(&["new"], &["new"]));

    let set = sign_trust_task_set(&unsigned(), &[&key("old"), &key("new")], SignOptions::new())
        .await
        .expect("sign");
    let err = verifier.verify_raw(&set).await.unwrap_err();
    assert!(is_unlisted(&err), "{err}");
    assert_eq!(host.fetches(), 2);
}
