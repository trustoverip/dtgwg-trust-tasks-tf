//! The library's bound on a document `id` (SPEC.md §4.3): 1 to
//! `MAX_DOCUMENT_ID_LEN` bytes of printable ASCII, no whitespace. Enforced by
//! `validate_basic`, so by `consume_inbound` / `consume_dispatched`, before
//! the item-11 record is keyed by the `id`.

use serde_json::{json, Value};
use std::time::SystemTime;
use trust_tasks_rs::{
    check_document_id, is_acceptable_document_id, DocumentIdError, RejectReason, StandardCode,
    TrustTask, TypeUri, MAX_DOCUMENT_ID_LEN,
};

const ME: &str = "did:web:bank.example";

/// Every form SPEC.md §4.3 names, and the edges of the bound, stays valid.
const ACCEPTED: &[(&str, &str)] = &[
    ("single byte", "a"),
    ("UUIDv4", "0f8fad5b-d9cb-469f-a165-70867728950e"),
    ("UUIDv7", "01890a5d-ac96-774b-bcce-b302099a8057"),
    ("urn:uuid", "urn:uuid:0f8fad5b-d9cb-469f-a165-70867728950e"),
    ("other URN", "urn:example:trust-task:42"),
    ("bare DID", "did:example:123456789abcdefghi"),
    (
        "DID URL with path, query and fragment",
        "did:web:example.com:user:alice/tasks/1?versionId=3&x=%20y#key-1",
    ),
    (
        "did:webvh",
        "did:webvh:QmQyqxL7Lf4u3DLFqqbM7cWqKbwbxMGaHG2BLbVh9j8tAh:example.com",
    ),
    (
        "multibase base58btc",
        "zQmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG",
    ),
    (
        "multibase base64url",
        "uEiDkQ-6E3NdUNFyvuqXLe8VfpL4O_CskGrHBcAvKBvXeqQ",
    ),
    ("HTTPS URL", "https://issuer.example/tasks/1"),
    (
        "every printable ASCII punctuation",
        "!\"#$%&'()*+,-./:;<=>?@[\\]^_`{|}~",
    ),
];

/// What the check refuses, and the reason it gives.
fn refused() -> Vec<(&'static str, String, DocumentIdError)> {
    vec![
        ("empty", String::new(), DocumentIdError::Empty),
        (
            "one byte over the bound",
            "a".repeat(MAX_DOCUMENT_ID_LEN + 1),
            DocumentIdError::TooLong {
                len: MAX_DOCUMENT_ID_LEN + 1,
            },
        ),
        (
            "64 KiB",
            "a".repeat(64 * 1024),
            DocumentIdError::TooLong { len: 64 * 1024 },
        ),
        (
            "over the bound and not ASCII: length wins",
            "é".repeat(MAX_DOCUMENT_ID_LEN),
            DocumentIdError::TooLong {
                len: 2 * MAX_DOCUMENT_ID_LEN,
            },
        ),
        (
            "space alone",
            " ".into(),
            DocumentIdError::InvalidByte { offset: 0 },
        ),
        (
            "leading space",
            " req-1".into(),
            DocumentIdError::InvalidByte { offset: 0 },
        ),
        (
            "trailing newline",
            "req-1\n".into(),
            DocumentIdError::InvalidByte { offset: 5 },
        ),
        (
            "inner space",
            "req 1".into(),
            DocumentIdError::InvalidByte { offset: 3 },
        ),
        (
            "tab",
            "req\t1".into(),
            DocumentIdError::InvalidByte { offset: 3 },
        ),
        (
            "carriage return",
            "req\r1".into(),
            DocumentIdError::InvalidByte { offset: 3 },
        ),
        (
            "NUL",
            "req\u{0}1".into(),
            DocumentIdError::InvalidByte { offset: 3 },
        ),
        (
            "DEL",
            "req\u{7f}".into(),
            DocumentIdError::InvalidByte { offset: 3 },
        ),
        (
            "non-ASCII letter",
            "réq".into(),
            DocumentIdError::InvalidByte { offset: 1 },
        ),
        (
            "no-break space",
            "req\u{a0}1".into(),
            DocumentIdError::InvalidByte { offset: 3 },
        ),
        (
            "zero-width space",
            "req\u{200b}1".into(),
            DocumentIdError::InvalidByte { offset: 3 },
        ),
    ]
}

fn doc(id: &str) -> TrustTask<Value> {
    TrustTask::new(
        id,
        TypeUri::canonical("acl/change-role", 0, 1).unwrap(),
        json!({}),
    )
}

fn now() -> SystemTime {
    affinidi_time::parse_rfc3339("2026-05-17T00:00:00Z").unwrap()
}

#[test]
fn bound_is_256_bytes() {
    assert_eq!(MAX_DOCUMENT_ID_LEN, 256);
}

#[test]
fn accepted_ids() {
    let at_bound = "a".repeat(MAX_DOCUMENT_ID_LEN);
    let cases = ACCEPTED
        .iter()
        .map(|(name, id)| (*name, *id))
        .chain([("exactly the bound", at_bound.as_str())]);
    for (name, id) in cases {
        assert!(id.len() <= MAX_DOCUMENT_ID_LEN, "{name}: fixture too long");
        assert_eq!(check_document_id(id), Ok(()), "{name}");
        assert!(is_acceptable_document_id(id), "{name}");
        assert_eq!(doc(id).validate_basic(now(), ME), Ok(()), "{name}");
    }
}

#[test]
fn refused_ids() {
    for (name, id, want) in refused() {
        assert_eq!(check_document_id(&id), Err(want), "{name}");
        assert!(!is_acceptable_document_id(&id), "{name}");
        assert_eq!(
            doc(&id).validate_basic(now(), ME),
            Err(RejectReason::InvalidDocumentId(want)),
            "{name}"
        );
    }
}

/// The predicate is the one downstream stores rely on: every byte of
/// printable ASCII and nothing else.
#[test]
fn every_single_byte() {
    for b in 0u8..=0x7f {
        let id = (b as char).to_string();
        assert_eq!(
            is_acceptable_document_id(&id),
            (0x21..=0x7e).contains(&b),
            "byte {b:#04x}"
        );
    }
}

/// The `id` is checked before expiry and recipient, so a document that fails
/// several checks is refused for its `id`, and as `malformedRequest`.
#[test]
fn id_is_checked_first_and_reported_as_malformed_request() {
    let mut d = doc("");
    d.expires_at = Some("2026-04-12T09:31:00Z".parse().unwrap());
    d.recipient = Some("did:web:not-me.example".into());
    let reason = d.validate_basic(now(), ME).unwrap_err();
    assert_eq!(
        reason,
        RejectReason::InvalidDocumentId(DocumentIdError::Empty)
    );
    assert_eq!(reason.code(), StandardCode::MalformedRequest);
}

/// Neither the rejection message nor the error response echoes a refused
/// `id`.
#[test]
fn refused_id_is_not_echoed() {
    let long = format!("secret-{}", "x".repeat(MAX_DOCUMENT_ID_LEN));
    for id in ["", "has space", long.as_str()] {
        let d = doc(id);
        let reason = d.validate_basic(now(), ME).unwrap_err();
        let wire = reason.wire_message();
        assert!(
            wire.starts_with("malformed request: document id "),
            "{wire}"
        );
        if !id.is_empty() {
            assert!(!wire.contains(id), "{wire}");
        }

        let err = d.reject_with("err-1", reason);
        assert_eq!(err.thread_id, None, "{id:?}");
        let in_response_to = err.payload.in_response_to.as_ref().expect("inResponseTo");
        assert_eq!(in_response_to.id, None, "{id:?}");
        if !id.is_empty() {
            assert!(!serde_json::to_string(&err).unwrap().contains(id), "{id:?}");
        }
    }
}

/// A request's own `threadId` is still carried when its `id` is refused.
#[test]
fn refused_id_keeps_the_requests_thread_id() {
    let mut d = doc("");
    d.thread_id = Some("thread-42".into());
    let err = d.reject_with("err-1", StandardCode::MalformedRequest);
    assert_eq!(err.thread_id.as_deref(), Some("thread-42"));
}

/// An acceptable `id` is still echoed, as before.
#[test]
fn accepted_id_is_echoed() {
    let d = doc("req-1");
    let err = d.reject_with("err-1", StandardCode::Expired);
    assert_eq!(err.thread_id.as_deref(), Some("req-1"));
    assert_eq!(
        err.payload.in_response_to.unwrap().id.as_deref(),
        Some("req-1")
    );
}
