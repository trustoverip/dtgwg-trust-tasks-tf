//! The framework-level Trust Task document envelope (SPEC.md §4).
//!
//! [`TrustTask<P>`] is generic over the `payload` type so that a caller can
//! either parameterize with a concrete per-spec payload struct (e.g. an
//! `AclGrant`) for compile-time typing, or use [`serde_json::Value`] for
//! opaque/dynamic processing.

use std::error::Error as StdError;
use std::fmt;

use std::time::SystemTime;

use affinidi_time::Rfc3339Timestamp;
use serde::{Deserialize, Serialize};
use serde_json::Value;

use crate::ceremony::Ceremony;
use crate::error::{DocumentIdError, ErrorPayload, RejectReason};
use crate::payload::Payload;
use crate::proof::ProofOrSet;
use crate::type_uri::TypeUri;

/// The longest document `id` this library accepts, in bytes.
///
/// SPEC.md §4.3 places no bound on the form of an `id`, but a consumer keys
/// its §7.2 item-11 record by it, so a caller-chosen value becomes a store
/// key. 256 bytes holds every form the specification names — a UUID
/// (36 bytes; 45 as `urn:uuid:…`), a UUIDv7, a URN, a DID URL with path,
/// query and fragment, a multibase content address — with room to spare,
/// and stays far inside the key bound of the stores a replay guard is built
/// on.
pub const MAX_DOCUMENT_ID_LEN: usize = 256;

/// Is `id` acceptable as a document identifier (SPEC.md §4.3) — and so as
/// the key of the §7.2 item-11 record?
///
/// Non-empty, at most [`MAX_DOCUMENT_ID_LEN`] bytes, and printable ASCII
/// with no whitespace or control characters (every byte in `0x21..=0x7E`).
/// Every form the specification names is written in that set; nothing
/// outside it has a reason to be in an identifier. An empty `id` reaching an
/// LSM-tree store panics it.
///
/// [`check_document_id`] is the same check with a typed reason.
pub fn is_acceptable_document_id(id: &str) -> bool {
    check_document_id(id).is_ok()
}

/// [`is_acceptable_document_id`], saying why an `id` fails.
///
/// The checks run in the order the variants of [`DocumentIdError`] are
/// listed: empty, then too long, then the first byte outside printable
/// ASCII.
pub fn check_document_id(id: &str) -> Result<(), DocumentIdError> {
    if id.is_empty() {
        return Err(DocumentIdError::Empty);
    }
    if id.len() > MAX_DOCUMENT_ID_LEN {
        return Err(DocumentIdError::TooLong { len: id.len() });
    }
    match id.bytes().position(|b| !b.is_ascii_graphic()) {
        Some(offset) => Err(DocumentIdError::InvalidByte { offset }),
        None => Ok(()),
    }
}

/// A `trust-task-error` document — a [`TrustTask`] whose payload is an
/// [`ErrorPayload`]. This type alias is the form most consumer code holds onto
/// when raising or propagating an error response.
pub type ErrorResponse = TrustTask<ErrorPayload>;

/// A single Trust Task document, per SPEC.md §4.2.
///
/// Field naming mirrors the wire form via `#[serde(rename = ...)]`. Unknown
/// top-level members are preserved in [`extra`](Self::extra) on round-trip so
/// that forwarding consumers honor the §7.1 producer guidance to preserve
/// unrecognized members.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct TrustTask<P> {
    /// The *document identifier* — globally unique to this instance.
    pub id: String,

    /// The *thread identifier* correlating this document with others in the
    /// same logical exchange (SPEC.md §4.9).
    #[serde(rename = "threadId", default, skip_serializing_if = "Option::is_none")]
    pub thread_id: Option<String>,

    /// The `threadId` of the exchange containing this one, where this exchange
    /// is conducted inside another (SPEC.md §4.9.2).
    ///
    /// A navigation aid. It records one level of containment and does **not**
    /// change which exchange attests an event — §4.9.1 governs that, and holds
    /// whether or not this member is present. Like `thread_id` it carries no
    /// normative validation semantics: a consumer MUST NOT reject a document on
    /// the basis of `parentThreadId` alone.
    #[serde(
        rename = "parentThreadId",
        default,
        skip_serializing_if = "Option::is_none"
    )]
    pub parent_thread_id: Option<String>,

    /// Records that this document is a step of a Trust Ceremony — a flow
    /// composed of several Trust Tasks (SPEC.md §4.11).
    ///
    /// Optional in every sense: no specification declares anything about
    /// ceremonies, a document without it is fully conforming, and a consumer
    /// that does not implement ceremonies processes the document unchanged.
    /// Ignoring it is always safe, because §4.11.4 forbids deriving authority
    /// from it — there is nothing a ceremony-aware consumer may do that an
    /// unaware one omits.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub ceremony: Option<Ceremony>,

    /// The *Type URI* identifying the specification and version this document
    /// conforms to.
    #[serde(rename = "type")]
    pub type_uri: TypeUri,

    /// VID of the party responsible for the document's content.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub issuer: Option<String>,

    /// VID of the party expected to act upon the document.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub recipient: Option<String>,

    /// Timestamp recording when the document was produced (SPEC.md §4.2), as
    /// the document carries it: a received document is re-serialized with
    /// this exact text. The instant is [`Rfc3339Timestamp::system_time`].
    #[serde(
        rename = "issuedAt",
        default,
        skip_serializing_if = "Option::is_none",
        deserialize_with = "rfc3339::deserialize_opt"
    )]
    pub issued_at: Option<Rfc3339Timestamp>,

    /// Timestamp after which the document is no longer valid (SPEC.md §4.2),
    /// kept as the document carries it, like [`issued_at`](Self::issued_at).
    #[serde(
        rename = "expiresAt",
        default,
        skip_serializing_if = "Option::is_none",
        deserialize_with = "rfc3339::deserialize_opt"
    )]
    pub expires_at: Option<Rfc3339Timestamp>,

    /// The task-specific body, whose internal structure is defined by the
    /// specification identified by [`type_uri`](Self::type_uri).
    pub payload: P,

    /// Optional JSON-LD context (SPEC.md §4.6). When present, the document
    /// MUST be processable as JSON-LD.
    #[serde(rename = "@context", default, skip_serializing_if = "Option::is_none")]
    pub context: Option<JsonLdContext>,

    /// Optional Data Integrity proof binding the document to its issuer: one
    /// proof, or a proof set (SPEC.md §4.7, §4.7.4). Verify every member —
    /// see [`ProofOrSet`].
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub proof: Option<ProofOrSet>,

    /// Any additional top-level members carried by the document. Preserved on
    /// round-trip per the §7.1 / §7.2 guidance to retain unrecognized members.
    #[serde(flatten)]
    pub extra: std::collections::BTreeMap<String, Value>,
}

impl<P> TrustTask<P> {
    /// Construct a new document with only the required members populated.
    /// Optional members can be set via field assignment.
    pub fn new(id: impl Into<String>, type_uri: TypeUri, payload: P) -> Self {
        Self {
            id: id.into(),
            thread_id: None,
            parent_thread_id: None,
            ceremony: None,
            type_uri,
            issuer: None,
            recipient: None,
            issued_at: None,
            expires_at: None,
            payload,
            context: None,
            proof: None,
            extra: Default::default(),
        }
    }

    /// Construct a new document, taking the `type` URI from the payload's
    /// [`Payload`] impl. Saves callers from restating the Type URI when they
    /// already hold a typed payload from [`crate::specs`].
    ///
    /// ```rust,ignore
    /// let req = TrustTask::for_payload("req-1", AclGrant { ... });
    /// assert_eq!(req.type_uri, AclGrant::type_uri());
    /// ```
    pub fn for_payload(id: impl Into<String>, payload: P) -> Self
    where
        P: Payload,
    {
        Self::new(id, P::type_uri(), payload)
    }

    /// Apply the SPEC.md §7.2 item 8 / §4.8.2 audience-binding rule: when
    /// `proof` is present and `recipient` is absent in-band, reject the
    /// document with `malformedRequest` unless the originating
    /// specification is a *bearer specification* (§4.8.3).
    ///
    /// This check requires the payload type implement [`Payload`] so the
    /// codegen-emitted [`Payload::IS_BEARER`] flag is reachable; callers
    /// holding a `TrustTask<serde_json::Value>` should downcast via
    /// [`crate::Dispatcher`] or by hand before invoking this method.
    ///
    /// A non-bearer specification that signs every document with an
    /// in-band `recipient` (which is the safe default) always passes this
    /// check. A bearer specification opts out of audience binding at the
    /// spec layer and always passes — bearer status is published in the
    /// spec's front matter and codegened into the `Payload` impl, not
    /// chosen by the consumer.
    pub fn enforce_audience_binding(&self) -> Result<(), RejectReason>
    where
        P: Payload,
    {
        crate::SpecPolicy {
            is_bearer: P::IS_BEARER,
            // This method is item 8 alone; the other three rules belong to
            // `enforce_spec_policy`, which runs all four.
            is_proof_required: false,
            is_recipient_required: false,
            is_issued_at_required: false,
        }
        .enforce(self)
    }

    /// Apply the per-spec consumer checks that depend on the payload type's
    /// codegen-emitted flags — the *typed* subset of SPEC §7.2:
    ///
    /// * **item 5b — recipient-REQUIRED** ([`Payload::IS_RECIPIENT_REQUIRED`]):
    ///   a `recipient`-REQUIRED spec needs the recipient carried in-band, so a
    ///   document without one is `malformedRequest`.
    /// * **item 7 clause A — proof-REQUIRED** ([`Payload::IS_PROOF_REQUIRED`]):
    ///   a `proof`-REQUIRED spec rejects a proofless document with
    ///   `proofRequired`.
    /// * **§7.3 item 17 — issuedAt-REQUIRED**
    ///   ([`Payload::IS_ISSUED_AT_REQUIRED`]): a specification defining a
    ///   *consequential Trust Task* raises §4.2's `issuedAt` **SHOULD** to a
    ///   **MUST** for its own documents, so a document without one is
    ///   `malformedRequest` — the code §7.2 item 13 already uses for the
    ///   freshness rejections, since §8.3 defines no dedicated one and
    ///   `expired` would misdescribe a document that was never acceptable.
    ///   This is the *specification's* requirement, not the consumer's; see
    ///   [`FreshnessPolicy::require_issued_at`](crate::FreshnessPolicy::require_issued_at)
    ///   for the consumer-side counterpart, which is applied separately.
    /// * **item 8 — audience binding** ([`Self::enforce_audience_binding`]).
    ///
    /// This is the single source of truth for the flag-driven §7.2 checks. Both
    /// the library [`consume_inbound`](crate::consume_inbound) path and any
    /// binding-specific pipeline (for example the HTTPS server) call it, so the
    /// two cannot diverge on the check set as new flag-driven rules are added.
    /// It does **not** include the non-typed checks (expiry, recipient/transport
    /// cross-check, proof *verification*), which each pipeline applies around
    /// this call per its own transport model.
    pub fn enforce_spec_policy(&self) -> Result<(), RejectReason>
    where
        P: Payload,
    {
        crate::SpecPolicy::of::<P>().enforce(self)
    }

    /// Returns `true` if `expires_at` is set and `now ≥ expiresAt`
    /// (inclusive bound per SPEC.md §4.2). The instant `expiresAt` is
    /// itself treated as expired, matching JWT-style semantics.
    /// SPEC §4.2 permits a consumer to apply a small clock-skew tolerance
    /// (typically ≤ 60s); apply that at the caller by adjusting `now`.
    pub fn is_expired_at(&self, now: SystemTime) -> bool {
        matches!(&self.expires_at, Some(t) if t.system_time() <= now)
    }

    /// Apply the framework-level rejection rules from SPEC.md §7.2 items 4
    /// and 5, after the library's bound on the document `id`:
    ///
    /// * `id` — reject an `id` that is empty, longer than
    ///   [`MAX_DOCUMENT_ID_LEN`] bytes, or not printable ASCII
    ///   ([`check_document_id`]), as [`RejectReason::InvalidDocumentId`]
    ///   (`malformedRequest`). This runs first, so no later stage — the
    ///   item-11 record above all — is handed an `id` it cannot key by.
    /// * Item 4 — reject when `expiresAt` is set and `now ≥ expiresAt`
    ///   (inclusive bound per the post-0.2 §4.2 wording).
    /// * Item 5 — reject when `recipient` is set and does not identify
    ///   `my_vid`.
    ///
    /// # ⚠ This is *not* the full §7.2 check
    ///
    /// A conforming consumer pipeline runs every item of §7.2. This method
    /// covers items 4 and 5 only, plus the `id` bound above:
    ///
    /// | §7.2 item | What it checks                                              | Where it lives                                      |
    /// |-----------|-------------------------------------------------------------|-----------------------------------------------------|
    /// | 1         | Framework schema validation                                 | caller responsibility (e.g. `serde` + feature `validate`); the `id` bound is in **`validate_basic`** |
    /// | 2         | Payload schema validation                                   | caller (typed `TrustTask<P>` + feature `validate`)  |
    /// | 3         | Unknown `type` URI                                          | [`crate::Dispatcher`] / caller's type registry      |
    /// | **4**     | **Expiry**                                                  | **`validate_basic`**                                |
    /// | **5**     | **Recipient mismatch**                                      | **`validate_basic`**                                |
    /// | 6         | In-band vs transport identity                               | [`TransportHandler::resolve_parties`](crate::TransportHandler::resolve_parties) |
    /// | 7         | Proof handling (`IS_PROOF_REQUIRED` + verification policy)  | [`consume_inbound`](crate::consume_inbound) + [`ProofVerifier`](crate::ProofVerifier) (cryptosuite in a companion crate) |
    /// | 8         | Audience binding (proof+no-recipient on non-bearer specs)   | [`enforce_audience_binding`](Self::enforce_audience_binding) |
    /// | 9, 10, 12 | No authority from `ceremony`; validation is not authorization; re-evaluate before effects | the caller's handler |
    /// | 11        | Duplicate-execution record                                  | [`consume_inbound`](crate::consume_inbound), per its [`ConsumeChecks`](crate::ConsumeChecks) |
    /// | 13        | Acceptance window over `issuedAt`                           | [`validate_freshness`](Self::validate_freshness), run by `consume_inbound` |
    ///
    /// The framework's share of the §7.2 pipeline is bundled in
    /// [`consume_inbound`](crate::consume_inbound) — items 2–8, 11 and 13
    /// in one call. Direct use of `validate_basic` is for callers that have
    /// their own composition.
    ///
    /// Treat `validate_basic(now, my_vid)?` as **stage 2** of a multi-stage
    /// validation. Calling only this method on an inbound document
    /// produces a non-conforming consumer.
    pub fn validate_basic(&self, now: SystemTime, my_vid: &str) -> Result<(), RejectReason> {
        check_document_id(&self.id)?;
        if let Some(expires_at) = &self.expires_at {
            // SPEC §4.2 / §7.2 item 4: inclusive bound — `now ≥ expiresAt`
            // is expired. Equivalent to `expires_at <= now`.
            if expires_at.system_time() <= now {
                return Err(RejectReason::Expired {
                    expires_at: expires_at.clone(),
                });
            }
        }
        if let Some(recipient) = self.recipient.as_deref() {
            if recipient != my_vid {
                return Err(RejectReason::WrongRecipient {
                    in_band: recipient.to_string(),
                    expected: my_vid.to_string(),
                });
            }
        }
        Ok(())
    }

    /// Build the `trust-task-error` response document for this request,
    /// per the spec's "Reporting consumer" conformance rules.
    ///
    /// Wires:
    ///
    /// * `type` → [`TRUST_TASK_ERROR_TYPE_URI`], the one `trust-task-error`
    ///   version this library emits.
    /// * `threadId` → this request's `threadId`, falling back to its `id`
    ///   per SPEC.md §4.9.
    /// * `issuer` → this request's `recipient` (the rejecting consumer).
    /// * `recipient` → this request's `issuer` (the original producer).
    /// * `issuedAt` → [`issued_at_now`]: now, in whole seconds (SPEC §13.1).
    ///
    /// `payload` is taken as-is. Pass an [`ErrorPayload`] you constructed
    /// directly, the output of [`ErrorPayload::from`] applied to a
    /// [`RejectReason`], or anything else that converts via [`Into`].
    ///
    /// The caller supplies `id`; the framework does not constrain its form
    /// beyond uniqueness (SPEC.md §4.3). UUIDv4 is the recommended default;
    /// a consumer applying [`Self::validate_basic`] refuses one that fails
    /// [`check_document_id`].
    ///
    /// When this request's own `id` fails [`check_document_id`], it is not
    /// copied into the response: `threadId` is then this request's
    /// `threadId` alone, and `inResponseTo` carries no `id`.
    ///
    /// # ⚠ Identity-mismatch safety
    ///
    /// This method copies `request.issuer` verbatim into the error
    /// response's `recipient`. Under most rejections (`Expired`,
    /// `ProofRequired`, `ProofInvalid`, `TaskFailed`, …) the in-band
    /// `issuer` is a value the consumer has reason to trust — for example,
    /// because [`TransportHandler::resolve_parties`](crate::TransportHandler::resolve_parties)
    /// already accepted it. Under [`RejectReason::IdentityMismatch`],
    /// however, that in-band `issuer` is by definition the contested
    /// identity and MUST NOT be addressed as the error response's
    /// recipient (SPEC.md §8.1, §10.4). For that case, use either
    /// [`Self::reject_with_recipient`] with an explicit transport-
    /// authenticated recipient, or
    /// [`TransportHandler::reject`](crate::TransportHandler::reject),
    /// which applies the §8.1 routing policy automatically.
    pub fn reject_with(
        &self,
        id: impl Into<String>,
        payload: impl Into<ErrorPayload>,
    ) -> ErrorResponse {
        self.reject_with_recipient(id, payload, self.issuer.clone())
    }

    /// Build the `trust-task-error` response document with an explicit
    /// `recipient`. Use this when the safe default in [`Self::reject_with`]
    /// does not apply — most importantly under
    /// [`RejectReason::IdentityMismatch`], where SPEC.md §8.1 requires the
    /// response to address the transport-authenticated sender rather than
    /// the in-band (contested) issuer.
    ///
    /// `recipient = None` is conformant: SPEC.md §8.1 permits a consumer
    /// faced with an `identityMismatch` rejection and no transport-
    /// authenticated sender to suppress the response entirely; the caller
    /// can choose to drop the returned `ErrorResponse` in that case.
    pub fn reject_with_recipient(
        &self,
        id: impl Into<String>,
        payload: impl Into<ErrorPayload>,
        recipient: Option<String>,
    ) -> ErrorResponse {
        // An `id` that fails `check_document_id` is not echoed: not as the
        // `threadId` fallback, and not in `inResponseTo` below. It may be
        // empty (which the error document's own schema refuses) or as long as
        // the request body, and the error is about exactly that value.
        let echoable_id = is_acceptable_document_id(&self.id).then(|| self.id.clone());
        let thread_id = self.thread_id.clone().or_else(|| echoable_id.clone());
        let mut payload = payload.into();
        // §8.2 — name the document this error reports on, so the error means
        // something to a party that did not see the request. Populated here
        // rather than left to the caller because the builder is the only place
        // that reliably has the originating document in hand.
        if payload.in_response_to.is_none() {
            payload.in_response_to = Some(crate::InResponseTo {
                type_uri: self.type_uri.to_string(),
                // §8.1/§8.2 — under `identityMismatch` the response is
                // addressed to the transport-authenticated sender, not the
                // in-band issuer. That party did not necessarily compose the
                // document, so its identifier is not echoed back.
                id: match &payload.code {
                    crate::TrustTaskCode::Standard(crate::StandardCode::IdentityMismatch) => None,
                    _ => echoable_id,
                },
            });
        }
        ErrorResponse {
            id: id.into(),
            thread_id,
            // §7.1 — the same enactment is carried onto every document of a
            // step, error responses included, so a rejection stays inside the
            // ceremony it belongs to rather than falling out of it.
            ceremony: self.ceremony.clone(),
            // §4.9.2 — the whole exchange shares one parent, so the error
            // response stays inside the same enclosing exchange.
            parent_thread_id: self.parent_thread_id.clone(),
            type_uri: trust_task_error_type_uri(),
            issuer: self.recipient.clone(),
            recipient,
            issued_at: Some(issued_at_now()),
            expires_at: None,
            payload,
            context: None,
            proof: None,
            extra: Default::default(),
        }
    }

    /// Build the success-response document for this request, per SPEC.md
    /// §4.4.1. The mirror of [`reject_with`](Self::reject_with) for the
    /// success path.
    ///
    /// Wires:
    ///
    /// * `type` → this request's Type URI with `#response` fragment.
    /// * `threadId` → this request's `threadId`, falling back to its `id`
    ///   per SPEC.md §4.9.
    /// * `issuer` → this request's `recipient` (the responding party).
    /// * `recipient` → this request's `issuer` (the original producer).
    /// * `issuedAt` → [`issued_at_now`]: now, in whole seconds (SPEC §13.1).
    ///
    /// `R` is the response payload type defined by the originating *Trust
    /// Task specification*'s `$anchor: "response"` sub-schema. A spec that
    /// defines no success response is fire-and-forget; do not call this
    /// method for such specs (SPEC.md §4.4.1).
    pub fn respond_with<R>(&self, id: impl Into<String>, payload: R) -> TrustTask<R> {
        let thread_id = self.thread_id.clone().or_else(|| Some(self.id.clone()));
        TrustTask {
            id: id.into(),
            thread_id,
            // §7.1 — as for an error response, the response half of a step
            // belongs to the same enactment as the request.
            ceremony: self.ceremony.clone(),
            // §4.9.2 — the whole exchange shares one parent.
            parent_thread_id: self.parent_thread_id.clone(),
            type_uri: self.type_uri.with_response(),
            issuer: self.recipient.clone(),
            recipient: self.issuer.clone(),
            issued_at: Some(issued_at_now()),
            expires_at: None,
            payload,
            context: None,
            proof: None,
            extra: Default::default(),
        }
    }
}

/// The instant a document this library stamps carries in `issuedAt`: now,
/// truncated to the **whole second**.
///
/// SPEC §13.1 item 3: "A full-precision timestamp is a fingerprint: two
/// documents bearing unrelated identifiers and the same millisecond were
/// produced by the same process", and a producer **MAY** round `issuedAt`
/// *down* to a coarser granularity while it stays inside the consumer's
/// acceptance window. The system clock reads at nanosecond precision — nine
/// fractional digits on Linux — so every error response, response and
/// request this library stamped carried that fingerprint, and a reader with a
/// narrower RFC 3339 profile refused it (#970).
///
/// A whole second is the coarsest value that is safe without knowing the
/// specification: §13.1 leaves the minute or the hour to a specification
/// that says how much skew its consumers allow, and a second is inside every
/// window a consumer applies. The Go and Dart libraries stamp the same form
/// (`2026-10-28T05:14:12Z`), and so does the TypeScript one.
///
/// Rounding **down** never dates a document in the future, which §7.2 item 13
/// refuses. Readers are unaffected: [`TrustTask`] parses `issuedAt` and
/// `expiresAt` at any RFC 3339 precision, and a document received is never
/// re-stamped.
///
/// # Panics
///
/// Only if the system clock reads a year outside 0000–9999, which RFC 3339
/// cannot write.
pub fn issued_at_now() -> Rfc3339Timestamp {
    match Rfc3339Timestamp::now_secs() {
        Ok(now) => now,
        Err(e) => panic!("the system clock cannot be written as RFC 3339: {e}"),
    }
}

/// Reading `issuedAt` and `expiresAt` (SPEC §4.2, RFC 3339 `date-time`).
pub(crate) mod rfc3339 {
    use std::time::SystemTime;

    use affinidi_time::Rfc3339Timestamp;
    use serde::{de::Error as _, Deserialize, Deserializer};

    /// `YYYY-MM-DD(T|t)hh:mm:ss[.f+](Z|z|±hh:mm)` with every field in range:
    /// month 1-12, a day the month has (leap years included), hour 0-23,
    /// minute and second 0-59 (no leap second), and an offset of at most
    /// 23:59. A general RFC 3339 parser would also take a space for the `T`
    /// and a leap second. The TypeScript, Go and Dart runtimes apply the same rule,
    /// and `fixtures/consume/timestamps.json` holds the shared cases.
    pub(crate) fn parse(s: &str) -> Option<SystemTime> {
        let b = s.as_bytes();
        let num = |r: std::ops::Range<usize>| -> Option<u32> {
            let d = b.get(r)?;
            d.iter()
                .all(u8::is_ascii_digit)
                .then(|| d.iter().fold(0u32, |n, c| n * 10 + u32::from(c - b'0')))
        };
        if b.len() < 20
            || b[4] != b'-'
            || b[7] != b'-'
            || !matches!(b[10], b'T' | b't')
            || b[13] != b':'
            || b[16] != b':'
        {
            return None;
        }
        let (year, month, day) = (num(0..4)?, num(5..7)?, num(8..10)?);
        let (hour, minute, second) = (num(11..13)?, num(14..16)?, num(17..19)?);
        if hour > 23 || minute > 59 || second > 59 {
            return None;
        }
        if day == 0 || day > days_in_month(year, month)? {
            return None;
        }
        let mut rest = &b[19..];
        if let Some(fraction) = rest.strip_prefix(b".") {
            let n = fraction.iter().take_while(|c| c.is_ascii_digit()).count();
            if n == 0 {
                return None;
            }
            rest = &fraction[n..];
        }
        match rest {
            [b'Z' | b'z'] => {}
            [b'+' | b'-', ..] if rest.len() == 6 && rest[3] == b':' => {
                let oh = num(b.len() - 5..b.len() - 3)?;
                let om = num(b.len() - 2..b.len())?;
                if oh > 23 || om > 59 {
                    return None;
                }
            }
            _ => return None,
        }
        // Every field is now known to be in range, so the parser reads the
        // same instant the other runtimes do.
        affinidi_time::parse_rfc3339(s).ok()
    }

    /// Days in `month` (1-12) of `year`, or `None` for a month out of range.
    fn days_in_month(year: u32, month: u32) -> Option<u32> {
        let leap =
            (year.is_multiple_of(4) && !year.is_multiple_of(100)) || year.is_multiple_of(400);
        Some(match month {
            1 | 3 | 5 | 7 | 8 | 10 | 12 => 31,
            4 | 6 | 9 | 11 => 30,
            2 if leap => 29,
            2 => 28,
            _ => return None,
        })
    }

    /// `deserialize_with` for an optional RFC 3339 member.
    pub(crate) fn deserialize_opt<'de, D>(d: D) -> Result<Option<Rfc3339Timestamp>, D::Error>
    where
        D: Deserializer<'de>,
    {
        match Option::<String>::deserialize(d)? {
            None => Ok(None),
            Some(s) => parse(&s)
                .and_then(|_| Rfc3339Timestamp::parse(s.clone()).ok())
                .map(Some)
                .ok_or_else(|| {
                    D::Error::custom(format!(
                        "{s:?} is not an RFC 3339 date-time with every field in range"
                    ))
                }),
        }
    }
}

/// The `type` URI every error response this library emits carries.
///
/// **The single source of truth for the emitted `trust-task-error` version.**
/// Three different answers were previously in circulation — this crate and the
/// TypeScript runtime emitted `0.5`, the HTTPS server emitted `0.2`, and the
/// READMEs described `0.1` — which meant a producer could not know from the
/// documentation which schema an error response would validate against, and a
/// version bump had to be found in four places. Construct error responses via
/// [`TrustTask::reject_with`] / [`TrustTask::reject_with_recipient`], or read
/// the URI from here; do not spell it out again.
///
/// The TypeScript counterpart is `TRUST_TASK_ERROR_TYPE_URI` in
/// `trust-tasks-ts/src/_runtime/document.ts`, kept equal to this value.
///
/// The version is the one whose schema covers what this library writes: the
/// `inResponseTo` member of §8.2 and every standard code it can emit. Per §5.2
/// forward-minor compatibility a consumer of an earlier `0.x` SHOULD accept it.
/// Moving it is a change to [`TRUST_TASK_ERROR_TYPE_URI`] alone; do not restate
/// the number in prose, here or elsewhere.
///
/// The value is [`TRUST_TASK_ERROR_TYPE_URI`], which is also
/// [`ErrorPayload`]'s [`Payload::TYPE_URI`], so the URI an error response is
/// stamped with and the URI its payload type routes on cannot differ.
pub fn trust_task_error_type_uri() -> TypeUri {
    <ErrorPayload as Payload>::type_uri()
}

/// The `trust-task-error` Type URI this library emits — see
/// [`trust_task_error_type_uri`], which parses it.
///
/// `check-bindings` reads the version from this line and holds it equal to
/// `TRUST_TASK_ERROR_TYPE_URI` (TypeScript), `TrustTaskErrorTypeURI` (Go) and
/// `trustTaskErrorTypeUri` (Dart).
pub const TRUST_TASK_ERROR_TYPE_URI: &str = "https://trusttasks.org/spec/trust-task-error/0.7";

impl fmt::Display for ErrorResponse {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "{} [{}]", self.payload, self.id)
    }
}

impl StdError for ErrorResponse {
    fn source(&self) -> Option<&(dyn StdError + 'static)> {
        Some(&self.payload)
    }
}

/// The value of the optional `@context` member, per SPEC.md §4.6 / JSON-LD.
///
/// JSON-LD permits a string, an array of strings or objects, or an object;
/// the framework places no further constraint.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(untagged)]
pub enum JsonLdContext {
    /// A single context URL.
    Single(String),
    /// An array of context URLs and/or inline objects.
    Multiple(Vec<Value>),
    /// An inline context object.
    Object(serde_json::Map<String, Value>),
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde::{Deserialize, Serialize};

    #[derive(Debug, PartialEq, Serialize, Deserialize)]
    #[serde(rename_all = "camelCase")]
    struct AclChangeRole {
        subject: String,
        from_role: String,
        to_role: String,
    }

    #[test]
    fn parses_spec_example_one() {
        // SPEC.md §4.2 Example 1.
        let json = r#"{
            "id": "4f3c9e2a-1b81-4d3e-9b51-7a3c89e3d1f2",
            "type": "https://trusttasks.org/spec/acl/change-role/0.1",
            "issuer": "did:web:org.example",
            "recipient": "did:web:maintainer.example",
            "issuedAt": "2026-06-10T14:00:00Z",
            "expiresAt": "2026-06-11T14:00:00Z",
            "payload": {
                "subject": "did:web:bob.example",
                "fromRole": "member",
                "toRole": "moderator"
            },
            "proof": {
                "type": "DataIntegrityProof",
                "cryptosuite": "eddsa-rdfc-2022",
                "verificationMethod": "did:web:org.example#key-1",
                "created": "2026-06-10T14:00:00Z",
                "proofPurpose": "assertionMethod",
                "proofValue": "z5xy..."
            }
        }"#;

        let doc: TrustTask<AclChangeRole> = serde_json::from_str(json).unwrap();
        assert_eq!(doc.id, "4f3c9e2a-1b81-4d3e-9b51-7a3c89e3d1f2");
        assert_eq!(doc.type_uri.slug(), "acl/change-role");
        assert_eq!(doc.issuer.as_deref(), Some("did:web:org.example"));
        assert_eq!(doc.payload.to_role, "moderator");
        assert!(doc.thread_id.is_none());
        // The specification declares `proof` REQUIRED, so the example carries one.
        assert!(doc.proof.is_some());
        assert!(doc.extra.is_empty());
    }

    /// SPEC §4.9.2 — the whole inner exchange shares one parent, so both the
    /// success response and the error response stay inside the enclosing
    /// exchange. A response that dropped it would strand the inner exchange.
    #[test]
    fn parent_thread_id_is_carried_onto_responses() {
        const PARENT: &str = "urn:uuid:9b1d3f60-52a8-4c17-8e44-1d9c7b05f3ae";
        let mut req = TrustTask::new(
            "req-1",
            "https://trusttasks.org/spec/acl/grant/0.1".parse().unwrap(),
            serde_json::json!({}),
        );
        req.thread_id = Some("inner-1".into());
        req.parent_thread_id = Some(PARENT.into());
        req.issuer = Some("did:web:org.example".into());
        req.recipient = Some("did:web:maintainer.example".into());

        let ok = req.respond_with("resp-1", serde_json::json!({}));
        assert_eq!(ok.parent_thread_id.as_deref(), Some(PARENT));
        assert_eq!(ok.thread_id.as_deref(), Some("inner-1"));

        let err = req.reject_with(
            "err-1",
            ErrorPayload::new(crate::TrustTaskCode::from(crate::StandardCode::TaskFailed)),
        );
        assert_eq!(err.parent_thread_id.as_deref(), Some(PARENT));
    }

    /// Absent, not null. An explicit `None` that serialised would imply the
    /// exchange has a null parent rather than no parent.
    #[test]
    fn parent_thread_id_is_omitted_from_the_wire_when_unset() {
        let req = TrustTask::new(
            "req-1",
            "https://trusttasks.org/spec/acl/grant/0.1".parse().unwrap(),
            serde_json::json!({}),
        );
        let wire = serde_json::to_string(&req).unwrap();
        assert!(!wire.contains("parentThreadId"), "wire: {wire}");
    }

    /// Round-trips under the wire name from §4.2, not the Rust field name.
    #[test]
    fn parent_thread_id_round_trips_under_its_wire_name() {
        let json = serde_json::json!({
            "id": "req-1",
            "type": "https://trusttasks.org/spec/acl/grant/0.1",
            "threadId": "inner-1",
            "parentThreadId": "outer-1",
            "payload": {}
        });
        let doc: TrustTask<serde_json::Value> = serde_json::from_value(json).unwrap();
        assert_eq!(doc.parent_thread_id.as_deref(), Some("outer-1"));
        let back = serde_json::to_value(&doc).unwrap();
        assert_eq!(back["parentThreadId"], "outer-1");
    }

    #[test]
    fn round_trips_minimum_document() {
        let doc = TrustTask::new(
            "abc",
            TypeUri::canonical("acl/change-role", 0, 1).unwrap(),
            AclChangeRole {
                subject: "did:web:bob.example".to_string(),
                from_role: "member".to_string(),
                to_role: "moderator".to_string(),
            },
        );

        let json = serde_json::to_value(&doc).unwrap();
        // Omitted optional members are not serialized.
        assert!(json.get("threadId").is_none());
        assert!(json.get("issuer").is_none());
        assert!(json.get("@context").is_none());
        assert!(json.get("proof").is_none());

        let back: TrustTask<AclChangeRole> = serde_json::from_value(json).unwrap();
        assert_eq!(back, doc);
    }

    #[test]
    fn preserves_unknown_top_level_members() {
        let json = r#"{
            "id": "x",
            "type": "https://trusttasks.org/spec/acl/change-role/0.1",
            "payload": {"subject":"s","fromRole":"member","toRole":"moderator"},
            "x-experimental": "kept"
        }"#;

        let doc: TrustTask<AclChangeRole> = serde_json::from_str(json).unwrap();
        assert_eq!(
            doc.extra.get("x-experimental").and_then(Value::as_str),
            Some("kept")
        );

        let rendered = serde_json::to_value(&doc).unwrap();
        assert_eq!(
            rendered.get("x-experimental").and_then(Value::as_str),
            Some("kept")
        );
    }

    #[test]
    fn detects_expiry() {
        let mut doc = TrustTask::new(
            "abc",
            TypeUri::canonical("acl/change-role", 0, 1).unwrap(),
            serde_json::json!({}),
        );
        let expiry: Rfc3339Timestamp = "2026-04-12T09:31:00Z".parse().unwrap();
        doc.expires_at = Some(expiry.clone());

        let before = affinidi_time::parse_rfc3339("2026-04-12T09:00:00Z").unwrap();
        let after = affinidi_time::parse_rfc3339("2026-04-12T10:00:00Z").unwrap();
        assert!(!doc.is_expired_at(before));
        assert!(doc.is_expired_at(after));
        // SPEC §4.2 — `now == expiresAt` is expired (inclusive bound).
        assert!(doc.is_expired_at(expiry.system_time()));
    }
}
