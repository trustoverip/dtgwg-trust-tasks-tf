//! Error-response payload for the `trust-task-error` framework spec. The SDK
//! emits the `0.5` form — lowerCamelCase codes including `idConflict` and
//! `cancelled`, and the
//! `inResponseTo` member that names the document being reported on. The parser
//! also accepts the `0.1` snake_case codes, so a current consumer can read a
//! `0.1` peer.
//!
//! Models the structure defined in SPEC.md §8.2 and §8.3. The set of standard
//! codes is encoded as the [`StandardCode`] enum; task-specific extensions
//! (SPEC.md §8.5) are namespaced strings carried in the [`TrustTaskCode`]
//! `Extended` variant.

use std::error::Error as StdError;
use std::fmt;
use std::str::FromStr;

use std::time::SystemTime;

use affinidi_time::Rfc3339Timestamp;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use thiserror::Error;

use crate::transport::ConsistencyError;

/// Names the *Trust Task document* an [`ErrorPayload`] reports on (SPEC.md
/// §8.2).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct InResponseTo {
    /// The reported-on document's `type`, **including** any `#request` or
    /// `#response` fragment it carried — that fragment is what tells a consumer
    /// which variant's semantics apply.
    #[serde(rename = "typeUri")]
    pub type_uri: String,

    /// The reported-on document's `id`. Globally unique and never reused
    /// (SPEC.md §4.3), so it names one instance where `threadId` names an
    /// exchange.
    ///
    /// Omitted under `identityMismatch`: per §8.1 the response is addressed to
    /// the transport-authenticated sender rather than the in-band `issuer`, and
    /// that party did not necessarily compose the document.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub id: Option<String>,
}

/// The `payload` of a `trust-task-error/0.7` document, per SPEC.md §8.2.
///
/// Exchange-level correlation is carried by the surrounding
/// [`TrustTask`](crate::TrustTask)'s `threadId`; *which document* this error
/// reports on is carried here, by [`in_response_to`](Self::in_response_to).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ErrorPayload {
    /// Short identifier for the failure category.
    pub code: TrustTaskCode,

    /// Identifies the *Trust Task document* this error reports on (SPEC.md
    /// §8.2).
    ///
    /// `threadId` correlates the exchange for a party that saw the originating
    /// request, and identifies nothing to anyone else. Without this, a retained
    /// error names neither the specification the failure occurred under nor the
    /// instance that triggered it — and for the standard codes of §8.3 there is
    /// no other signal of origin at all.
    ///
    /// **SHOULD** be populated in general, and **MUST** be where the error will
    /// be retained, replayed, or relied upon beyond the original producer. The
    /// document builders on [`TrustTask`](crate::TrustTask) populate it for you.
    #[serde(
        rename = "inResponseTo",
        default,
        skip_serializing_if = "Option::is_none"
    )]
    pub in_response_to: Option<InResponseTo>,

    /// Human-readable description. Non-normative; intended for logs and
    /// operator UI.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub message: Option<String>,

    /// Whether the producer MAY retry the original document. Per SPEC.md §8.4,
    /// "retry" means re-sending bit-for-bit; a new document with a fresh `id`
    /// is not a retry.
    pub retryable: bool,

    /// Earliest time at which the producer SHOULD retry. Meaningful only when
    /// [`retryable`](Self::retryable) is `true`.
    #[serde(
        rename = "retryAfter",
        default,
        skip_serializing_if = "Option::is_none"
    )]
    pub retry_after: Option<Rfc3339Timestamp>,

    /// Task-specific extension data. The shape is defined by the
    /// originating *Trust Task specification* (SPEC.md §8.5).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub details: Option<Value>,
}

impl ErrorPayload {
    /// Construct a minimal payload for `code`. `retryable` is initialized to
    /// the code's default per the §8.3 table (overridable via
    /// [`with_retryable`](Self::with_retryable)). All other members are absent.
    pub fn new(code: impl Into<TrustTaskCode>) -> Self {
        let code = code.into();
        let retryable = match &code {
            TrustTaskCode::Standard(c) => c.default_retryable(),
            // Per SPEC §8.5, an unrecognized extension code is treated as
            // `taskFailed` — which defaults to non-retryable. The producer of
            // the extension MAY override.
            TrustTaskCode::Extended { .. } => false,
        };
        Self {
            code,
            in_response_to: None,
            message: None,
            retryable,
            retry_after: None,
            details: None,
        }
    }

    /// Name the document this error reports on (SPEC.md §8.2).
    ///
    /// Prefer the builders on [`TrustTask`](crate::TrustTask), which populate
    /// this from the request being rejected — including the §8.1 rule that the
    /// `id` is omitted under `identityMismatch`. Use this directly only when
    /// constructing a payload without the originating document in hand.
    pub fn about(mut self, type_uri: impl Into<String>, id: Option<String>) -> Self {
        self.in_response_to = Some(InResponseTo {
            type_uri: type_uri.into(),
            id,
        });
        self
    }

    /// Attach a human-readable message.
    pub fn with_message(mut self, message: impl Into<String>) -> Self {
        self.message = Some(message.into());
        self
    }

    /// Override the `retryable` flag (default is taken from
    /// [`StandardCode::default_retryable`]).
    pub fn with_retryable(mut self, retryable: bool) -> Self {
        self.retryable = retryable;
        self
    }

    /// Attach a `retryAfter` hint. Meaningful only when `retryable` is `true`.
    ///
    /// Written as given. To stamp one from a [`SystemTime`] in the whole
    /// seconds the libraries write, use
    /// [`Rfc3339Timestamp::from_system_time_secs`].
    pub fn with_retry_after(mut self, when: Rfc3339Timestamp) -> Self {
        self.retry_after = Some(when);
        self
    }

    /// Attach task-specific extension data.
    pub fn with_details(mut self, details: Value) -> Self {
        self.details = Some(details);
        self
    }

    /// Resolve this payload's code to a [`StandardCode`] the consumer is
    /// guaranteed to recognize, applying the SPEC §8.5 fallback:
    /// unrecognized extension codes collapse to [`StandardCode::TaskFailed`].
    ///
    /// Standard codes are returned as-is.
    pub fn effective_code(&self) -> StandardCode {
        match &self.code {
            TrustTaskCode::Standard(c) => *c,
            TrustTaskCode::Extended { .. } => StandardCode::TaskFailed,
        }
    }

    /// Apply the SPEC §8.4 retry-semantics check.
    ///
    /// Returns `true` only when:
    ///   * `retryable` is `true`, AND
    ///   * `retry_after` is either absent or already past `now`.
    ///
    /// A `false` return means the producer **MUST NOT** retry yet (or at all,
    /// when `retryable` is `false`). "Retry" here is the strict bit-for-bit
    /// sense from SPEC §8.4 — issuing a new document with a fresh `id` is
    /// always permitted regardless of this value.
    pub fn should_retry_at(&self, now: SystemTime) -> bool {
        if !self.retryable {
            return false;
        }
        match &self.retry_after {
            None => true,
            Some(t) => t.system_time() <= now,
        }
    }
}

/// `trust-task-error` is a *Trust Task specification* like any other (SPEC
/// §8.1), so its payload is a [`Payload`](crate::Payload): an error response
/// can be built with [`TrustTask::for_payload`](crate::TrustTask::for_payload),
/// sealed by a binding's `pack_trust_task`, consumed with
/// [`consume_inbound`](crate::consume_inbound) and routed by a
/// [`Dispatcher`](crate::Dispatcher).
///
/// [`TYPE_URI`](crate::Payload::TYPE_URI) is the version this library
/// **emits** ([`crate::trust_task_error_type_uri`]), because a `Payload`'s Type
/// URI is the one its documents are stamped with. Deserializing is more
/// lenient than that: the `0.1` snake_case codes still parse. A dispatcher
/// routes `0.6`, and any later version whose declared extension chain reaches
/// it (SPEC §5.2); an earlier version's document is `unsupportedVersion` there,
/// so a producer reading replies from older peers reads them untyped.
///
/// The constants are the `0.6` front matter's, hand-copied because the
/// codegen skips this slug: the original producer (`recipient`) is a
/// **REQUIRED** party, and a proof is `RECOMMENDED`, not required.
/// [`PAYLOAD_SCHEMA`](crate::Payload::PAYLOAD_SCHEMA) stays `None`: the type is
/// the constraint, as it was before this impl existed.
impl crate::Payload for ErrorPayload {
    const TYPE_URI: &'static str = crate::document::TRUST_TASK_ERROR_TYPE_URI;
    const IS_RECIPIENT_REQUIRED: bool = true;
}

impl From<StandardCode> for ErrorPayload {
    fn from(code: StandardCode) -> Self {
        Self::new(code)
    }
}

impl From<TrustTaskCode> for ErrorPayload {
    fn from(code: TrustTaskCode) -> Self {
        Self::new(code)
    }
}

impl fmt::Display for ErrorPayload {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self.message.as_deref() {
            Some(msg) => write!(f, "{}: {}", self.code, msg),
            None => write!(f, "{}", self.code),
        }
    }
}

impl StdError for ErrorPayload {}

/// An error code — either a framework-standard code (SPEC.md §8.3) or an
/// extension code namespaced by a spec's slug (SPEC.md §8.5).
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum TrustTaskCode {
    /// One of the framework-defined codes recognized by every conforming
    /// consumer.
    Standard(StandardCode),

    /// A specification-extended code in the form `<slug>:<local>`.
    ///
    /// The code names a slug but no authority, so it means something only
    /// against the Type URI of the request it answers (SPEC.md §8.5):
    /// `vault/get:notFound` from the registry's `vault/get` and from a private
    /// one are different codes. Resolve it with `inResponseTo.typeUri` (or
    /// the request you sent), never by the string alone, and keep that Type
    /// URI beside it anywhere the code outlives the exchange.
    Extended {
        /// The slug owning this extension, e.g. `"trust-task-control"` or `"acl/grant"`.
        slug: String,
        /// The local code identifier within the slug's namespace.
        local: String,
    },
}

/// The framework-defined standard error codes (SPEC.md §8.3).
///
/// Marked `#[non_exhaustive]` as of 0.7.0: the framework adds a standard code
/// from time to time (`idConflict` in 0.4), and without this every such
/// addition would be a breaking change for any downstream `match`. Downstream
/// code must carry a wildcard arm; in exchange, future codes arrive as a minor
/// bump rather than a major one.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum StandardCode {
    /// The document did not validate against the framework schema or the
    /// task-specific payload schema.
    MalformedRequest,
    /// The consumer does not recognize the `type` URI.
    UnsupportedType,
    /// The `type` URI was recognized but its `MAJOR.MINOR` is not supported.
    UnsupportedVersion,
    /// `expiresAt` was in the past at the time of evaluation.
    Expired,
    /// A `proof` was required and was missing.
    ProofRequired,
    /// A `proof` was present but failed verification.
    ProofInvalid,
    /// The requesting party is not authorized to invoke this task.
    PermissionDenied,
    /// The document's `recipient` does not identify the receiving consumer.
    WrongRecipient,
    /// An in-band `issuer` or `recipient` is inconsistent with the transport-
    /// authenticated identity for the same party.
    IdentityMismatch,
    /// The document's `id` matches one the consumer has already accepted, but
    /// its content differs (SPEC.md §7.2 item 11).
    IdConflict,
    /// The consumer stopped the task on its own initiative — operator action,
    /// policy, capacity, or a compliance hold (SPEC.md §11). Distinct from a
    /// producer-requested cancellation, which is answered by a response to the
    /// `trust-task-control` document rather than by an error.
    Cancelled,
    /// The recipient party attempted the task and could not complete it.
    TaskFailed,
    /// The recipient party is temporarily unable to process the task.
    Unavailable,
    /// The recipient party encountered an unexpected internal failure.
    InternalError,
    /// The document named a namespace critical under `extCritical` that the
    /// consumer does not recognize (SPEC.md §4.5.2). The consumer understood
    /// the `type` and its version, and refused rather than process the
    /// document without the namespace. New in `trust-task-error/0.6`.
    UnsupportedExtension,
    /// The recipient party could not decide, because something it needed and
    /// does not control could not be obtained or checked: the schema behind a
    /// `type`, the material behind a `verificationMethod`, a status list, or a
    /// referenced document whose digest no longer matches (SPEC.md §8.3).
    /// Neither a refusal nor a failed verification: a party retaining it
    /// must not read it as either. New in `trust-task-error/0.6`.
    Indeterminate,
    /// The document's `idempotencyKey` is already bound, in the same scope, to
    /// a different request (SPEC.md §7.2 item 14). The document was not
    /// performed. It refuses the key, not the request: never resend the
    /// document, and use a fresh key only for a new operation. New in
    /// `trust-task-error/0.7`.
    IdempotencyKeyReused,
    /// An earlier attempt under the document's `idempotencyKey` has no recorded
    /// outcome, so the consumer cannot tell whether it took effect and will not
    /// perform the operation again under that key (SPEC.md §7.2 item 14).
    /// Check whether the effect exists before asking again under a fresh key.
    /// New in `trust-task-error/0.7`.
    IdempotencyOutcomeUnknown,
}

impl StandardCode {
    /// The default `retryable` value an emitter SHOULD use per SPEC.md §8.3,
    /// unless task-specific knowledge dictates otherwise.
    ///
    /// `TaskFailed` is `varies` in the spec; we treat its default as `false`.
    pub fn default_retryable(self) -> bool {
        matches!(
            self,
            StandardCode::Unavailable | StandardCode::InternalError | StandardCode::Indeterminate
        )
    }

    /// The wire-form string this code is emitted as.
    ///
    /// As of framework 0.2 the standard codes are lowerCamelCase (SPEC.md
    /// §8.3 / Appendix B). `parse_standard` still accepts the framework
    /// 0.1 snake_case spellings so a 0.2 consumer can read a 0.1 peer.
    pub fn as_str(self) -> &'static str {
        match self {
            StandardCode::MalformedRequest => "malformedRequest",
            StandardCode::UnsupportedType => "unsupportedType",
            StandardCode::UnsupportedVersion => "unsupportedVersion",
            StandardCode::Expired => "expired",
            StandardCode::ProofRequired => "proofRequired",
            StandardCode::ProofInvalid => "proofInvalid",
            StandardCode::PermissionDenied => "permissionDenied",
            StandardCode::WrongRecipient => "wrongRecipient",
            StandardCode::IdentityMismatch => "identityMismatch",
            StandardCode::IdConflict => "idConflict",
            StandardCode::Cancelled => "cancelled",
            StandardCode::TaskFailed => "taskFailed",
            StandardCode::Unavailable => "unavailable",
            StandardCode::InternalError => "internalError",
            StandardCode::UnsupportedExtension => "unsupportedExtension",
            StandardCode::Indeterminate => "indeterminate",
            StandardCode::IdempotencyKeyReused => "idempotencyKeyReused",
            StandardCode::IdempotencyOutcomeUnknown => "idempotencyOutcomeUnknown",
        }
    }
}

impl fmt::Display for StandardCode {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(self.as_str())
    }
}

/// Reason a string fails to parse as a [`TrustTaskCode`].
#[derive(Debug, Error, PartialEq, Eq)]
pub enum ParseCodeError {
    /// The code is empty.
    #[error("error code is empty")]
    Empty,
    /// The namespace portion before `:` is not a valid slug.
    #[error("extension code namespace {0:?} is not a valid slug")]
    InvalidNamespace(String),
    /// The local portion after `:` is empty or malformed.
    #[error("extension code local part {0:?} is invalid")]
    InvalidLocal(String),
}

crate::serde_str::serde_via_str!(TrustTaskCode, "a Trust Task error code");

impl FromStr for TrustTaskCode {
    type Err = ParseCodeError;

    fn from_str(s: &str) -> Result<Self, Self::Err> {
        if s.is_empty() {
            return Err(ParseCodeError::Empty);
        }
        match s.split_once(':') {
            Some((slug, local)) => {
                validate_slug(slug)
                    .map_err(|_| ParseCodeError::InvalidNamespace(slug.to_string()))?;
                validate_local(local)
                    .map_err(|_| ParseCodeError::InvalidLocal(local.to_string()))?;
                Ok(TrustTaskCode::Extended {
                    slug: slug.to_string(),
                    local: local.to_string(),
                })
            }
            None => Ok(TrustTaskCode::Standard(parse_standard(s)?)),
        }
    }
}

impl fmt::Display for TrustTaskCode {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            TrustTaskCode::Standard(c) => f.write_str(c.as_str()),
            TrustTaskCode::Extended { slug, local } => write!(f, "{slug}:{local}"),
        }
    }
}

impl From<StandardCode> for TrustTaskCode {
    fn from(code: StandardCode) -> Self {
        TrustTaskCode::Standard(code)
    }
}

impl TrustTaskCode {
    /// Construct an extended code `<slug>:<local>` after validating both
    /// halves against SPEC.md §8.5's grammar (slug per §6.1, local per
    /// `spec.meta.schema.json`'s `errorCodes[].code` pattern after the
    /// colon). Returns [`ParseCodeError`] when either is malformed.
    ///
    /// Round-trips cleanly through [`Display`](fmt::Display) and
    /// [`FromStr`](std::str::FromStr) — a guarantee the hand-rolled
    /// struct-literal form (`TrustTaskCode::Extended { slug, local }`)
    /// does not enforce.
    pub fn new_extended(
        slug: impl Into<String>,
        local: impl Into<String>,
    ) -> Result<Self, ParseCodeError> {
        let slug = slug.into();
        let local = local.into();
        validate_slug(&slug).map_err(|_| ParseCodeError::InvalidNamespace(slug.clone()))?;
        validate_local(&local).map_err(|_| ParseCodeError::InvalidLocal(local.clone()))?;
        Ok(TrustTaskCode::Extended { slug, local })
    }
}

/// An extended error code a *Trust Task specification* declares in its
/// `errorCodes` front matter (SPEC.md §7.3 item 9, §8.5).
///
/// `trust-tasks-codegen` emits one of these per declaration, as a constant in
/// the generated module's `error_codes` submodule, and collects them into that
/// module's `ERROR_CODES` slice. [`crate::schema_index::error_codes_for`]
/// serves the same slice by Type URI, for a consumer that dispatches on the URI
/// and has no module to name.
///
/// The point is that the code string is **read from the specification**, not
/// written at the call site. A hand-written literal can name a code the
/// specification never declared, and nothing notices: the consumer on the other
/// end degrades it to `taskFailed` (§8.5) and the distinction the specification
/// drew is lost without a trace.
///
/// ```rust,ignore
/// use trust_tasks_rs::specs::acl::grant::v0_2 as grant;
///
/// // Emit it — `retryable` comes from the declaration, not a guess.
/// let payload: ErrorPayload = grant::error_codes::ROLE_NOT_RECOGNIZED.into();
///
/// // Or keep the wire string, in a `const` context.
/// const ROLE_NOT_RECOGNIZED: &str = grant::error_codes::ROLE_NOT_RECOGNIZED.code;
/// ```
///
/// `#[non_exhaustive]` so the declaration's remaining member (`meaning`) can be
/// carried later without a breaking change.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub struct DeclaredErrorCode {
    /// The fully qualified code as it appears on the wire, `<namespace>:<local>`
    /// — e.g. `"acl/grant:roleNotRecognized"`. The namespace is the declaring
    /// specification's slug or a family prefix of it (§8.5 rule 2).
    pub code: &'static str,

    /// The `retryable` value the specification declares for this code — the
    /// value an emitter SHOULD send (§8.4).
    pub retryable: bool,

    /// The JSON Schema the specification declares for this error's `details`
    /// member (`detailsSchema`, §7.3 item 9), or `None` when it declares none.
    ///
    /// Self-contained: a `$ref` the specification makes into a shared schema
    /// file is resolved and carried inline, so the text compiles with no base
    /// URI. An emitter can check the `details` it builds against it, rather than
    /// against a copy it keeps by hand and that drifts when the specification
    /// changes — with the `validate` feature, [`check_details`](Self::check_details).
    pub details_schema: Option<&'static str>,
}

impl DeclaredErrorCode {
    /// The constructor code generated outside this crate uses — by
    /// `trust-tasks-build`, in an application, where the `#[non_exhaustive]`
    /// struct cannot be written as a literal. Not a public API: a code built by
    /// hand is exactly the undeclared literal this type exists to replace.
    #[doc(hidden)]
    pub const fn __from_declaration(
        code: &'static str,
        retryable: bool,
        details_schema: Option<&'static str>,
    ) -> Self {
        Self {
            code,
            retryable,
            details_schema,
        }
    }

    /// The namespace before the colon: the declaring specification's slug, or
    /// a family prefix of it.
    pub fn namespace(&self) -> &'static str {
        self.code
            .split_once(':')
            .map(|(namespace, _)| namespace)
            .unwrap_or(self.code)
    }

    /// The local part after the colon, e.g. `"roleNotRecognized"`.
    pub fn local(&self) -> &'static str {
        self.code
            .split_once(':')
            .map(|(_, local)| local)
            .unwrap_or("")
    }

    /// Check `details` against this code's declared
    /// [`details_schema`](Self::details_schema).
    ///
    /// Succeeds when the specification declares no `detailsSchema`: it then
    /// places no constraint on the member beyond its being an object (§8.2),
    /// and there is nothing here to check. The §8.2.2 size bound is not a
    /// schema constraint and is not checked here.
    #[cfg(feature = "validate")]
    #[cfg_attr(docsrs, doc(cfg(feature = "validate")))]
    pub fn check_details(
        &self,
        details: &serde_json::Value,
    ) -> Result<(), crate::validate::ValidationError> {
        match self.details_schema {
            Some(schema) => crate::validate::SHARED.check(schema, details),
            None => Ok(()),
        }
    }

    /// Whether `code` is this declared code.
    ///
    /// A method rather than `PartialEq<DeclaredErrorCode> for TrustTaskCode`:
    /// a second `PartialEq` impl on `TrustTaskCode` makes every
    /// `assert_eq!(code, StandardCode::X.into())` ambiguous, which would break
    /// consumers that compile today.
    ///
    /// Compares namespace and local part, so a [`TrustTaskCode`] parsed off the
    /// wire and one built with [`Payload::extended_code`](crate::Payload::extended_code)
    /// both match.
    pub fn matches(&self, code: &TrustTaskCode) -> bool {
        match code {
            TrustTaskCode::Extended { slug, local } => {
                slug == self.namespace() && local == self.local()
            }
            TrustTaskCode::Standard(_) => false,
        }
    }
}

impl fmt::Display for DeclaredErrorCode {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(self.code)
    }
}

impl From<DeclaredErrorCode> for TrustTaskCode {
    /// Infallible: the generator refuses to emit a code that does not parse,
    /// so a [`DeclaredErrorCode`] from `crate::specs` always converts.
    fn from(declared: DeclaredErrorCode) -> Self {
        TrustTaskCode::Extended {
            slug: declared.namespace().to_string(),
            local: declared.local().to_string(),
        }
    }
}

impl From<DeclaredErrorCode> for ErrorPayload {
    /// An error payload carrying `declared`, with `retryable` set to the value
    /// the specification declares rather than the §8.5 `taskFailed` default
    /// [`ErrorPayload::new`] applies to an extended code it knows nothing about.
    fn from(declared: DeclaredErrorCode) -> Self {
        ErrorPayload::new(TrustTaskCode::from(declared)).with_retryable(declared.retryable)
    }
}

/// Why a document `id` is not one this library accepts — the typed result of
/// [`check_document_id`](crate::check_document_id), carried by
/// [`RejectReason::InvalidDocumentId`].
///
/// No variant carries the identifier itself: an `id` that fails the check is
/// by definition one that should not be echoed into a log line or onto the
/// wire, and one of them is longer than any log line should be.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Error)]
#[non_exhaustive]
pub enum DocumentIdError {
    /// The `id` is the empty string.
    #[error("document id is empty")]
    Empty,

    /// The `id` is longer than [`MAX_DOCUMENT_ID_LEN`](crate::MAX_DOCUMENT_ID_LEN)
    /// bytes.
    #[error("document id is {len} bytes, over the {max}-byte bound", max = crate::MAX_DOCUMENT_ID_LEN)]
    TooLong {
        /// The length of the rejected `id`, in bytes.
        len: usize,
    },

    /// The `id` contains a byte that is not printable ASCII — whitespace, a
    /// control character, or any byte of a non-ASCII character.
    #[error("document id contains a byte outside printable ASCII at offset {offset}")]
    InvalidByte {
        /// The byte offset of the first offending byte.
        offset: usize,
    },
}

/// Typed rejection conditions a conforming consumer raises while applying
/// SPEC.md §7.2.
///
/// Each variant carries the context needed to render a meaningful operator
/// message and maps to a single [`StandardCode`] from §8.3. The `From` impl
/// produces an [`ErrorPayload`] with the matching code, retryable default,
/// and a message derived from the variant's fields.
///
/// Use this on the consumer side to turn `?`-propagated errors from
/// `resolve_parties` / `validate_basic` / your own task logic into a
/// well-formed error response.
#[derive(Debug, Clone, PartialEq, Eq, Error)]
pub enum RejectReason {
    /// The document did not validate against the framework or payload schema.
    #[error("malformed request: {reason}")]
    MalformedRequest {
        /// Human-readable explanation, surfaced as `message` in the response.
        reason: String,
    },

    /// The document's `id` is empty, longer than
    /// [`MAX_DOCUMENT_ID_LEN`](crate::MAX_DOCUMENT_ID_LEN) bytes, or not
    /// printable ASCII ([`check_document_id`](crate::check_document_id)).
    /// Reported as `malformedRequest`. Raised by
    /// [`TrustTask::validate_basic`](crate::TrustTask::validate_basic) before
    /// anything keys a record by the `id`.
    #[error("malformed request: {0}")]
    InvalidDocumentId(#[from] DocumentIdError),

    /// The consumer does not implement this `type` URI.
    #[error("unsupported type: {type_uri}")]
    UnsupportedType {
        /// The unsupported Type URI as it appeared in the document.
        type_uri: String,
    },

    /// The consumer recognizes the type but not at this `MAJOR.MINOR`.
    #[error("unsupported version: {type_uri}")]
    UnsupportedVersion {
        /// The unsupported Type URI as it appeared in the document.
        type_uri: String,
    },

    /// The document's `expiresAt` was in the past.
    #[error("document expired at {expires_at}")]
    Expired {
        /// The expiry timestamp carried in the rejected document.
        expires_at: Rfc3339Timestamp,
    },

    /// The document falls outside the consumer's acceptance window
    /// (SPEC.md §7.2, *Bounding the record*) — either because its `issuedAt`
    /// is older than the window, or because it carries no timestamp the
    /// consumer can place in one.
    ///
    /// Reported as `expired`: §8.3 defines no separate code, and the window is
    /// the consumer's own bound on when it is still willing to act, which is
    /// what `expired` means to the producer.
    #[error("outside the consumer's acceptance window ({detail:?})")]
    Stale {
        /// Which of the two window failures occurred. For the operator's log;
        /// both render the same wire message.
        detail: crate::freshness::StaleReason,
    },

    /// The document's `id` matches one the consumer has already accepted, but
    /// its content differs (SPEC.md §7.2 item 11).
    ///
    /// The later document **MUST NOT** be treated as a retry of the original.
    #[error("id already accepted under different content (SPEC §7.2 item 11)")]
    IdConflict,

    /// A `proof` was required by the spec or consumer policy but was missing.
    #[error("proof required but not present")]
    ProofRequired,

    /// A `proof` was present but failed verification.
    #[error("proof verification failed: {reason}")]
    ProofInvalid {
        /// Human-readable explanation, surfaced as `message`.
        reason: String,
    },

    /// A `proof` could be neither verified nor refuted because a proof's
    /// verification method could not be obtained (SPEC §4.7.4) — reported as
    /// `indeterminate`, which the sender may retry. Its wire message is a
    /// constant, as for [`Self::ProofInvalid`].
    #[error("proof could not be verified: {reason}")]
    ProofIndeterminate {
        /// Diagnostic explanation, for the operator's log only.
        reason: String,
    },

    /// The requesting party is not authorized to invoke this task.
    #[error("permission denied: {reason}")]
    PermissionDenied {
        /// Human-readable explanation, surfaced as `message`.
        reason: String,
    },

    /// The document's `recipient` is set but does not identify the consumer.
    #[error("wrong recipient: in-band {in_band:?}, expected {expected:?}")]
    WrongRecipient {
        /// Value carried by the document's `recipient` member.
        in_band: String,
        /// VID of the consumer that received the document.
        expected: String,
    },

    /// An in-band party identity contradicts the transport-derived value.
    #[error(transparent)]
    IdentityMismatch(#[from] ConsistencyError),

    /// The task was attempted but could not be completed.
    #[error("task failed: {reason}")]
    TaskFailed {
        /// Human-readable explanation, surfaced as `message`.
        reason: String,
        /// Optional spec-defined extension data; carried verbatim into
        /// [`ErrorPayload::details`].
        details: Option<Value>,
    },

    /// The consumer is temporarily unable to process the task.
    #[error("temporarily unavailable")]
    Unavailable {
        /// Optional retry-after hint, surfaced as `retryAfter`.
        retry_after: Option<Rfc3339Timestamp>,
    },

    /// The document marked an `ext` namespace critical (SPEC §4.5.2) that
    /// the consumer does not recognize.
    #[error("unsupported critical extension: {namespace}")]
    UnsupportedExtension {
        /// The first unrecognized namespace named in `extCritical`.
        namespace: String,
    },

    /// The consumer encountered an unexpected internal failure.
    #[error("internal error: {reason}")]
    InternalError {
        /// Human-readable explanation, surfaced as `message`.
        reason: String,
    },
}

impl RejectReason {
    /// The [`StandardCode`] that corresponds to this rejection.
    pub fn code(&self) -> StandardCode {
        match self {
            RejectReason::MalformedRequest { .. } => StandardCode::MalformedRequest,
            RejectReason::InvalidDocumentId(_) => StandardCode::MalformedRequest,
            RejectReason::UnsupportedType { .. } => StandardCode::UnsupportedType,
            RejectReason::UnsupportedVersion { .. } => StandardCode::UnsupportedVersion,
            RejectReason::Expired { .. } => StandardCode::Expired,
            RejectReason::Stale { .. } => StandardCode::Expired,
            RejectReason::IdConflict => StandardCode::IdConflict,
            RejectReason::ProofRequired => StandardCode::ProofRequired,
            RejectReason::ProofInvalid { .. } => StandardCode::ProofInvalid,
            RejectReason::ProofIndeterminate { .. } => StandardCode::Indeterminate,
            RejectReason::PermissionDenied { .. } => StandardCode::PermissionDenied,
            RejectReason::WrongRecipient { .. } => StandardCode::WrongRecipient,
            RejectReason::IdentityMismatch(_) => StandardCode::IdentityMismatch,
            RejectReason::TaskFailed { .. } => StandardCode::TaskFailed,
            RejectReason::Unavailable { .. } => StandardCode::Unavailable,
            RejectReason::InternalError { .. } => StandardCode::InternalError,
            RejectReason::UnsupportedExtension { .. } => StandardCode::UnsupportedExtension,
        }
    }

    /// Message safe to attach to a wire-serialised [`ErrorPayload`].
    ///
    /// SPEC.md §8.1 (final paragraph) and §10.4 require error-response
    /// messages to be free of consumer-side authentication context. The
    /// [`Display`](std::fmt::Display) implementation (and `to_string()`)
    /// is intentionally chatty for *diagnostic* purposes — it names both the
    /// in-band and the transport-authenticated identities under
    /// [`Self::IdentityMismatch`] and the consumer's own VID under
    /// [`Self::WrongRecipient`], which makes log lines actionable but is
    /// exactly the identity oracle a wire-exposed message must not provide.
    ///
    /// Variants whose `Display` is already consumer-side-neutral (`Expired`,
    /// `ProofRequired`, …) return the same string the `Display` would. The
    /// variants that would otherwise leak consumer-side state return a
    /// sanitised constant.
    ///
    /// # `ProofInvalid` is sanitised
    ///
    /// SPEC §12.4 states the rule for `identityMismatch` and then generalises
    /// it: "the same principle applies to every standard code: error messages
    /// **SHOULD** be derived from the code identifier and the *Trust Task
    /// specification*'s public vocabulary, not from consumer-side
    /// authentication context."
    ///
    /// A `ProofInvalid { reason }` built from a verifier's error text is
    /// exactly that context. Real strings a cryptosuite backend produces
    /// include `resolve did:web:x: connection refused`, `verificationMethod …
    /// not present in DID document`, and `verificationMethod is controlled by
    /// {vm_did}, not the document issuer {issuer}`. Returned on the wire to an
    /// *unauthenticated* sender — the proof did not verify, so the sender is
    /// by definition not authenticated — those answer questions the sender
    /// asked by choosing what to put in `proof`: which DIDs this consumer can
    /// reach, whether a resolver is up, and what a DID document it fetched
    /// contains. That is a resolver-reachability and DID-document oracle, free
    /// of charge and at the sender's chosen rate.
    ///
    /// The `reason` remains on the [`Display`](std::fmt::Display) impl, which
    /// is where the operator reads it.
    pub fn wire_message(&self) -> String {
        match self {
            // Identity-bearing rejections: sanitised constants. The
            // transport-derived and in-band values stay in logs only.
            RejectReason::IdentityMismatch(_) => IDENTITY_MISMATCH_WIRE_MESSAGE.to_string(),
            RejectReason::WrongRecipient { .. } => WRONG_RECIPIENT_WIRE_MESSAGE.to_string(),
            // Verifier-internal detail: resolver reachability, DID document
            // content, key-controller relationships. See the note above.
            RejectReason::ProofInvalid { .. } => PROOF_INVALID_WIRE_MESSAGE.to_string(),
            RejectReason::ProofIndeterminate { .. } => PROOF_INDETERMINATE_WIRE_MESSAGE.to_string(),
            // The window is consumer policy; its size is not the producer's
            // business and stating it invites a probe for the boundary.
            RejectReason::Stale { .. } => STALE_WIRE_MESSAGE.to_string(),
            // Names the store, its host, and its failure mode.
            RejectReason::Unavailable { .. } => UNAVAILABLE_WIRE_MESSAGE.to_string(),
            // All other variants carry no consumer-side authentication
            // context — their `Display` is safe for the wire.
            other => other.to_string(),
        }
    }

    /// Build a `malformedRequest` from a `serde_json` failure without echoing
    /// the deserializer's pointer into the document.
    ///
    /// `serde_json::Error::to_string()` renders as, for example, `missing
    /// field 'subject' at line 1 column 214` or `unknown field 'admin',
    /// expected one of …` — the member path, the offset, and sometimes the
    /// full set of expected members. On the wire that describes the
    /// consumer's internal type layout to anyone willing to send malformed
    /// JSON, and the offsets describe how the consumer framed the body.
    ///
    /// This maps the error to its *category* — which is what a producer can
    /// act on — and leaves the detail for the log. Transport bindings that
    /// deserialize a body themselves should use this rather than
    /// `format!("{e}")`, so one rule holds across the framework.
    pub fn malformed_from_serde(err: &serde_json::Error) -> Self {
        use serde_json::error::Category;
        let reason = match err.classify() {
            Category::Syntax => "document is not well-formed JSON",
            Category::Eof => "document ended before a complete JSON value was read",
            Category::Data => {
                "document does not match the schema for its type \
                 (a member is missing, unexpected, or of the wrong type)"
            }
            Category::Io => "document could not be read",
        };
        RejectReason::MalformedRequest {
            reason: reason.to_string(),
        }
    }
}

/// Wire message for `identityMismatch` (SPEC §8.1, §10.4).
pub const IDENTITY_MISMATCH_WIRE_MESSAGE: &str =
    "in-band identity does not match transport-derived identity";

/// Wire message for `wrongRecipient` — never naming the consumer's own VID.
pub const WRONG_RECIPIENT_WIRE_MESSAGE: &str = "document recipient does not identify this consumer";

/// Wire message for `proofInvalid`. Constant by design — see
/// [`RejectReason::wire_message`].
pub const PROOF_INVALID_WIRE_MESSAGE: &str = "proof verification failed";

/// Wire message for a proof that could not be verified because a
/// verification method could not be obtained (`indeterminate`). Constant for
/// the reason [`PROOF_INVALID_WIRE_MESSAGE`] is.
pub const PROOF_INDETERMINATE_WIRE_MESSAGE: &str = "proof could not be verified at this time";

/// Wire message for a document outside the consumer's acceptance window.
pub const STALE_WIRE_MESSAGE: &str =
    "document is outside the consumer's acceptance window (SPEC §7.2)";

/// Wire message for `unavailable`. Constant so a backing-store outage does not
/// name the store on the wire.
pub const UNAVAILABLE_WIRE_MESSAGE: &str = "temporarily unavailable";

impl From<RejectReason> for ErrorPayload {
    fn from(reason: RejectReason) -> Self {
        let code = reason.code();
        let mut payload = ErrorPayload::new(code).with_message(reason.wire_message());
        match reason {
            RejectReason::Unavailable {
                retry_after: Some(when),
            } => {
                payload = payload.with_retry_after(when);
            }
            RejectReason::TaskFailed {
                details: Some(d), ..
            } => {
                payload = payload.with_details(d);
            }
            _ => {}
        }
        payload
    }
}

fn parse_standard(s: &str) -> Result<StandardCode, ParseCodeError> {
    Ok(match s {
        // Framework 0.2 lowerCamelCase spellings (emitted form) and the
        // framework 0.1 snake_case spellings are both accepted, so a 0.2
        // consumer can still read an error response from a 0.1 peer.
        "malformedRequest" | "malformed_request" => StandardCode::MalformedRequest,
        "unsupportedType" | "unsupported_type" => StandardCode::UnsupportedType,
        "unsupportedVersion" | "unsupported_version" => StandardCode::UnsupportedVersion,
        "expired" => StandardCode::Expired,
        "proofRequired" | "proof_required" => StandardCode::ProofRequired,
        "proofInvalid" | "proof_invalid" => StandardCode::ProofInvalid,
        "permissionDenied" | "permission_denied" => StandardCode::PermissionDenied,
        "wrongRecipient" | "wrong_recipient" => StandardCode::WrongRecipient,
        "idConflict" | "id_conflict" => StandardCode::IdConflict,
        "cancelled" | "canceled" => StandardCode::Cancelled,
        "identityMismatch" | "identity_mismatch" => StandardCode::IdentityMismatch,
        "taskFailed" | "task_failed" => StandardCode::TaskFailed,
        "unavailable" => StandardCode::Unavailable,
        "internalError" | "internal_error" => StandardCode::InternalError,
        "unsupportedExtension" => StandardCode::UnsupportedExtension,
        "indeterminate" => StandardCode::Indeterminate,
        "idempotencyKeyReused" => StandardCode::IdempotencyKeyReused,
        "idempotencyOutcomeUnknown" => StandardCode::IdempotencyOutcomeUnknown,
        // A bare token that doesn't match a standard code is treated as a
        // malformed extension (extensions require a colon-namespaced slug).
        other => return Err(ParseCodeError::InvalidLocal(other.to_string())),
    })
}

fn validate_slug(slug: &str) -> Result<(), ()> {
    if slug.is_empty() {
        return Err(());
    }
    for segment in slug.split('/') {
        validate_segment(segment).ok_or(())?;
    }
    Ok(())
}

fn validate_segment(seg: &str) -> Option<()> {
    let mut chars = seg.chars();
    let first = chars.next()?;
    if !first.is_ascii_lowercase() {
        return None;
    }
    let mut prev_hyphen = false;
    for c in chars {
        match c {
            'a'..='z' | '0'..='9' => prev_hyphen = false,
            '-' => {
                if prev_hyphen {
                    return None;
                }
                prev_hyphen = true;
            }
            _ => return None,
        }
    }
    if prev_hyphen {
        return None;
    }
    Some(())
}

fn validate_local(local: &str) -> Result<(), ()> {
    // The local portion of an extended code (`<slug>:<local>`) must start with
    // a lowercase letter, then permits letters, digits, and underscores —
    // matching the `errorCodes` pattern in spec.meta.schema.json. Uppercase is
    // accepted so framework 0.2 lowerCamelCase locals (e.g. `documentRevoked`)
    // parse; underscores are accepted so frozen framework 0.1 snake_case locals
    // (e.g. `document_revoked`) still parse.
    let mut chars = local.chars();
    let first = chars.next().ok_or(())?;
    if !first.is_ascii_lowercase() {
        return Err(());
    }
    for c in chars {
        match c {
            'a'..='z' | 'A'..='Z' | '0'..='9' | '_' => {}
            _ => return Err(()),
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn round_trips_standard_codes() {
        for code in [
            StandardCode::MalformedRequest,
            StandardCode::UnsupportedType,
            StandardCode::UnsupportedVersion,
            StandardCode::Expired,
            StandardCode::ProofRequired,
            StandardCode::ProofInvalid,
            StandardCode::PermissionDenied,
            StandardCode::WrongRecipient,
            StandardCode::IdentityMismatch,
            StandardCode::TaskFailed,
            StandardCode::Unavailable,
            StandardCode::InternalError,
            StandardCode::UnsupportedExtension,
            StandardCode::Indeterminate,
            StandardCode::IdempotencyKeyReused,
            StandardCode::IdempotencyOutcomeUnknown,
        ] {
            let wire = code.as_str();
            let parsed: TrustTaskCode = wire.parse().unwrap();
            assert_eq!(parsed, TrustTaskCode::Standard(code));
            assert_eq!(parsed.to_string(), wire);
        }
    }

    #[test]
    fn parses_legacy_snake_case_codes_and_re_emits_camel() {
        // Framework 0.1 emitted snake_case codes; a 0.2 consumer must still
        // parse those (lenient parse) while re-emitting the 0.2 camelCase form
        // so the wire moves forward. This pins the whole 0.1-compat arm of
        // `parse_standard`, which was otherwise untested.
        let legacy = [
            ("malformed_request", StandardCode::MalformedRequest),
            ("unsupported_type", StandardCode::UnsupportedType),
            ("unsupported_version", StandardCode::UnsupportedVersion),
            ("proof_required", StandardCode::ProofRequired),
            ("proof_invalid", StandardCode::ProofInvalid),
            ("permission_denied", StandardCode::PermissionDenied),
            ("wrong_recipient", StandardCode::WrongRecipient),
            ("identity_mismatch", StandardCode::IdentityMismatch),
            ("task_failed", StandardCode::TaskFailed),
            ("internal_error", StandardCode::InternalError),
        ];
        for (snake, code) in legacy {
            let parsed: TrustTaskCode = snake.parse().unwrap();
            assert_eq!(parsed, TrustTaskCode::Standard(code), "parse {snake}");
            // Re-emits the 0.2 camelCase spelling, not the snake input.
            assert_eq!(parsed.to_string(), code.as_str());
            assert_ne!(
                parsed.to_string(),
                snake,
                "{snake} should re-emit as camelCase"
            );
        }
    }

    #[test]
    fn deserializes_legacy_snake_error_payload_and_re_emits_camel() {
        // A trust-task-error/0.1 payload with a snake_case code deserializes,
        // its code resolves to the camelCase StandardCode, and re-serializing
        // emits the 0.2 spelling.
        let payload: ErrorPayload =
            serde_json::from_str(r#"{"code":"proof_invalid","retryable":false}"#).unwrap();
        assert_eq!(payload.code, StandardCode::ProofInvalid.into());
        let out = serde_json::to_value(&payload).unwrap();
        assert_eq!(out["code"], "proofInvalid");
    }

    #[test]
    fn parses_extension_code() {
        let parsed: TrustTaskCode = "trust-task-control:already_cancelled".parse().unwrap();
        assert_eq!(
            parsed,
            TrustTaskCode::Extended {
                slug: "trust-task-control".to_string(),
                local: "already_cancelled".to_string(),
            }
        );
        assert_eq!(parsed.to_string(), "trust-task-control:already_cancelled");
    }

    #[test]
    fn parses_hierarchical_extension_code() {
        let parsed: TrustTaskCode = "acl/grant:permission_denied".parse().unwrap();
        assert!(matches!(
            parsed,
            TrustTaskCode::Extended { ref slug, ref local }
            if slug == "acl/grant" && local == "permission_denied"
        ));
    }

    #[test]
    fn rejects_invalid_namespace() {
        let err: ParseCodeError = "Bad:code".parse::<TrustTaskCode>().unwrap_err();
        assert!(matches!(err, ParseCodeError::InvalidNamespace(s) if s == "Bad"));
    }

    #[test]
    fn default_retryable_matches_spec_table() {
        assert!(!StandardCode::MalformedRequest.default_retryable());
        assert!(!StandardCode::Expired.default_retryable());
        assert!(StandardCode::Unavailable.default_retryable());
        assert!(StandardCode::InternalError.default_retryable());
        assert!(StandardCode::Indeterminate.default_retryable());
        assert!(!StandardCode::UnsupportedExtension.default_retryable());
        assert!(!StandardCode::IdempotencyKeyReused.default_retryable());
        assert!(!StandardCode::IdempotencyOutcomeUnknown.default_retryable());
    }

    #[test]
    fn serializes_payload_as_json() {
        let payload = ErrorPayload {
            code: StandardCode::Expired.into(),
            in_response_to: None,
            message: Some("expired".to_string()),
            retryable: false,
            retry_after: None,
            details: None,
        };
        let json = serde_json::to_value(&payload).unwrap();
        assert_eq!(
            json,
            serde_json::json!({
                "code": "expired",
                "message": "expired",
                "retryable": false
            })
        );
    }

    #[test]
    fn new_payload_takes_default_retryable() {
        let p = ErrorPayload::new(StandardCode::Expired);
        assert!(!p.retryable);
        let p = ErrorPayload::new(StandardCode::Unavailable);
        assert!(p.retryable);
    }

    #[test]
    fn builder_methods_compose() {
        let when: Rfc3339Timestamp = "2026-05-17T00:00:00Z".parse().unwrap();
        let payload = ErrorPayload::new(StandardCode::Unavailable)
            .with_message("nodes draining")
            .with_retry_after(when.clone())
            .with_details(serde_json::json!({ "drain_eta": "30s" }));

        assert_eq!(payload.message.as_deref(), Some("nodes draining"));
        assert_eq!(payload.retry_after, Some(when));
        assert!(payload.retryable);
        assert!(payload.details.is_some());
    }

    #[test]
    fn effective_code_falls_back_for_extensions() {
        // SPEC §8.5: unrecognized extension codes are treated as taskFailed
        // by consumers that don't implement the originating spec.
        let payload = ErrorPayload::new(TrustTaskCode::Extended {
            slug: "trust-task-control".into(),
            local: "alreadyCancelled".into(),
        });
        assert_eq!(payload.effective_code(), StandardCode::TaskFailed);

        let payload = ErrorPayload::new(StandardCode::Expired);
        assert_eq!(payload.effective_code(), StandardCode::Expired);
    }

    #[test]
    fn should_retry_at_respects_retryable_flag() {
        let now = affinidi_time::parse_rfc3339("2026-05-17T12:00:00Z").unwrap();
        let p = ErrorPayload::new(StandardCode::Expired);
        assert!(!p.should_retry_at(now));
    }

    #[test]
    fn should_retry_at_waits_for_retry_after() {
        let later: Rfc3339Timestamp = "2026-05-17T12:00:00Z".parse().unwrap();
        let now = affinidi_time::parse_rfc3339("2026-05-17T11:59:00Z").unwrap();
        let p = ErrorPayload::new(StandardCode::Unavailable).with_retry_after(later.clone());
        assert!(!p.should_retry_at(now));
        assert!(p.should_retry_at(later.system_time()));
    }

    #[test]
    fn reject_reason_maps_to_correct_code() {
        let cases: &[(RejectReason, StandardCode)] = &[
            (
                RejectReason::MalformedRequest { reason: "x".into() },
                StandardCode::MalformedRequest,
            ),
            (RejectReason::ProofRequired, StandardCode::ProofRequired),
            (
                RejectReason::Unavailable { retry_after: None },
                StandardCode::Unavailable,
            ),
        ];
        for (reason, expected) in cases {
            assert_eq!(reason.code(), *expected);
        }
    }

    #[test]
    fn reject_reason_into_payload_carries_message_and_details() {
        let payload: ErrorPayload = RejectReason::Expired {
            expires_at: "2026-04-12T09:31:00Z".parse().unwrap(),
        }
        .into();
        assert_eq!(payload.code, StandardCode::Expired.into());
        assert!(payload.message.as_deref().unwrap().contains("2026-04-12"));
        assert!(!payload.retryable);

        let payload: ErrorPayload = RejectReason::TaskFailed {
            reason: "downstream rejected".into(),
            details: Some(serde_json::json!({ "trace": "abc" })),
        }
        .into();
        assert!(payload.details.is_some());
    }

    #[test]
    fn consistency_error_flows_into_reject_reason_via_question_mark() {
        fn go() -> Result<(), RejectReason> {
            Err(ConsistencyError::IssuerMismatch {
                in_band: "did:web:a".into(),
                transport: "did:web:b".into(),
            })?;
            Ok(())
        }
        let err = go().unwrap_err();
        assert_eq!(err.code(), StandardCode::IdentityMismatch);
    }
}
