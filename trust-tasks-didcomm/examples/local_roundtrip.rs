//! Local DIDComm roundtrip — alice sends a Trust Task to bob, in-process.
//!
//! Demonstrates the full `pack_trust_task` / `unpack_trust_task` cycle
//! plus the framework's `TransportHandler` pipeline on the receiving
//! end. No mediator, no network — both `DIDCommAgent`s live in the
//! same process.
//!
//! Run with:
//!
//! ```sh
//! cargo run -p trust-tasks-didcomm --example local_roundtrip
//! ```

// Exercises the prebuilt specification modules on purpose; they are deprecated
// in favour of generating the tasks an application uses (trust-tasks-build).
#![allow(deprecated)]

use affinidi_messaging_didcomm::{identity::PrivateIdentity, DIDCommAgent};
use trust_tasks_didcomm::{pack_trust_task, unpack_trust_task};
use trust_tasks_rs::{specs::acl::grant::v0_2 as grant, RejectReason, TransportHandler, TrustTask};

fn main() -> Result<(), Box<dyn std::error::Error>> {
    // 1. Generate two fresh peer identities (X25519 key agreement +
    //    Ed25519 signing) and cross-register them.
    let alice = PrivateIdentity::generate("did:peer:alice");
    let bob = PrivateIdentity::generate("did:peer:bob");
    let alice_did = alice.did.clone();
    let bob_did = bob.did.clone();
    let alice_resolved = alice.to_resolved();
    let bob_resolved = bob.to_resolved();

    let mut alice_agent = DIDCommAgent::new();
    alice_agent.add_identity(alice);
    alice_agent.add_peer(bob_resolved);

    let mut bob_agent = DIDCommAgent::new();
    bob_agent.add_identity(bob);
    bob_agent.add_peer(alice_resolved);

    println!("alice = {alice_did}\nbob   = {bob_did}\n");

    // 2. Alice composes an acl/grant request and packs it. Generated
    //    payload types are `#[non_exhaustive]`, so construction goes through
    //    the builder — only the members this request carries are named.
    //    Free-text members carry a `maxLength` (SPEC §7.3), so each is a
    //    validating newtype rather than a bare `String`: the bound is checked
    //    here, at construction, and not left to the far end of the wire.
    //    acl/grant/0.2 states every authority axis explicitly — there is no
    //    default: Carol may act everywhere, may use no keys, and holds the
    //    full ceiling of the `moderator` role.
    let act = grant::AuthorityScopeAll::try_from(grant::AuthorityScopeAll::builder().scope("all"))?;
    let keys = grant::KeyScopeNone::try_from(grant::KeyScopeNone::builder().scope("none"))?;
    let capabilities = grant::CapabilityScopeCeiling::try_from(
        grant::CapabilityScopeCeiling::builder().scope("ceiling"),
    )?;
    let entry: grant::AclEntry = grant::AclEntry::builder()
        .subject("did:web:carol.example")
        .role("moderator")
        .act(act)
        .keys(keys)
        .capabilities(capabilities)
        .label(grant::AclEntryLabel::try_from(
            "Carol — content moderation",
        )?)
        .try_into()?;
    let payload: grant::Payload = grant::Payload::builder()
        .entry(entry)
        .reason(grant::PayloadReason::try_from("onboarding")?)
        .try_into()?;

    let mut request = TrustTask::for_payload(format!("urn:uuid:{}", uuid::Uuid::new_v4()), payload);
    request.issuer = Some(alice_did.clone());
    request.recipient = Some(bob_did.clone());
    request.issued_at = Some(trust_tasks_rs::issued_at_now());

    let wire = pack_trust_task(&request, &alice_agent, &alice_did, &bob_did)?;
    println!(
        "→ packed JWE ({} bytes, opaque to non-recipients)\n",
        wire.len()
    );

    // 3. Bob unpacks. The returned handler already carries the
    //    transport-authenticated peer DID.
    let (received, handler) =
        unpack_trust_task::<grant::Payload>(&wire, &bob_agent, Some(&alice_did))?;
    println!(
        "← unpacked request:\n  id: {}\n  type: {}\n  in-band issuer: {}\n  in-band recipient: {}\n  transport peer (authenticated): {}\n",
        received.id,
        received.type_uri,
        received.issuer.as_deref().unwrap_or("<none>"),
        received.recipient.as_deref().unwrap_or("<none>"),
        handler.peer().unwrap_or("<none>"),
    );

    // 4. Apply the framework's §7.2 + §4.8.1 pipeline.
    let resolved = handler.resolve_parties(&received)?;
    received.validate_basic(std::time::SystemTime::now(), &bob_did)?;
    received.enforce_audience_binding()?;
    println!(
        "✓ §4.8.1 resolved parties: issuer={} recipient={}\n",
        resolved.issuer.as_deref().unwrap_or("<none>"),
        resolved.recipient.as_deref().unwrap_or("<none>"),
    );

    // 5. Bob's domain handler accepts and crafts a response.
    let response: grant::Response = grant::Response::builder()
        .entry(received.payload.entry.clone())
        .try_into()?;
    let response_doc =
        received.respond_with(format!("urn:uuid:{}", uuid::Uuid::new_v4()), response);

    // 6. Bob packs the response back to alice.
    let response_wire = pack_trust_task(&response_doc, &bob_agent, &bob_did, &alice_did)?;
    let (alice_received, _alice_handler) =
        unpack_trust_task::<grant::Response>(&response_wire, &alice_agent, Some(&bob_did))?;

    println!(
        "← alice received response:\n  id: {}\n  type: {}\n  threadId: {}\n  role: {}\n",
        alice_received.id,
        alice_received.type_uri,
        alice_received.thread_id.as_deref().unwrap_or("<none>"),
        alice_received.payload.entry.role.as_str(),
    );

    // 7. Show a failure path: bob rejects a request with PermissionDenied.
    let reject = bob_agent;
    let _ = reject;
    let err: RejectReason = RejectReason::PermissionDenied {
        reason: "demo: bob refuses this grant".into(),
    };
    println!(
        "Failure path would produce a trust-task-error/0.1 with code={}, packed authcrypt'd back to alice.",
        err.code()
    );
    Ok(())
}
