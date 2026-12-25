---
slug: trust-task-error
version: "0.7"
title: Trust Task Error
summary: The framework-defined response type a consumer returns when it cannot or will not act upon a received Trust Task document.
status: draft
targetFrameworkVersion: "0.8.0"
extends: "0.6"
category: framework
keywords:
  - error
  - response
  - failure
  - framework
authors:
  - Glenn Gore (https://github.com/stormer78)
parties:
  - role: Reporting consumer
    requirement: REQUIRED
    member: issuer
  - role: Original producer
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: RECOMMENDED
  rationale: An error response is typically short-lived and consumed over the same transport that delivered the failed request, but a proof becomes necessary when the failure will be retained as evidence (for example, a compliance refusal) or replayed by intermediaries.
sideEffects:
  level: none
  rationale: "A failure report returned in place of a result; changes no recipient state."
exposure:
  discloses: none
  actsAsSubject: false
delivery: synchronous
retryClass: none
errorCodes: []
related: []
---

## Abstract

The **Trust Task Error** is the framework-defined response a *consumer* returns when it cannot or will not act upon a received *Trust Task document*. It is itself a *Trust Task document*, signed and validated by the same pipeline that handles successful tasks, so an implementation does not need a parallel "error path".

This specification is the registry publication of the type reserved at [SPEC.md §8](/SPEC.md#8-error-responses). It defines the canonical `payload` shape carried by every framework-conformant error response, enumerates the standard error codes consumers **MUST** recognize, and describes how individual *Trust Task specifications* extend the code set ([SPEC.md §8.5](/SPEC.md#85-extension-by-individual-trust-task-specifications)).

A `trust-task-error` document is itself a *response*. It does not have a `#response` variant of its own.

**New in 0.7:** two standard codes for the `idempotencyKey` of framework 0.8.0, appended so that 0.7 extends 0.6 (it declares `extends: "0.6"`, [SPEC.md §5.2](/SPEC.md#52-compatibility-rules)). `idempotencyKeyReused` reports a key already bound to a different request. `idempotencyOutcomeUnknown` reports that an earlier attempt under the key began and its outcome was never recorded, so the consumer cannot say whether it took effect ([SPEC.md §7.2](/SPEC.md#72-consumer-requirements) item 14). A producer acts on neither as it would on a refusal of the request: see [Refusals of a key](#refusals-of-a-key).

**New in 0.6:** two standard codes, appended so that 0.6 extends 0.5 (it declares `extends: "0.5"`, [SPEC.md §5.2](/SPEC.md#52-compatibility-rules)). `unsupportedExtension` (framework 0.7.0) reports a namespace the document marked critical under `extCritical` that the consumer does not recognize ([SPEC.md §4.5.2](/SPEC.md#452-marking-a-namespace-critical)). `indeterminate` reports that the consumer could not decide because something it needed and does not control could not be obtained or checked ([SPEC.md §8.3](/SPEC.md#83-standard-error-codes)): neither a refusal nor a failed verification.

**New in 0.5:** the `cancelled` standard code, for a consumer that stops a task on its own initiative. It is deliberately distinct from a *producer*-requested cancellation, which is answered by a response to the `trust-task-control` document ([SPEC.md §11](/SPEC.md#11-task-control)) rather than by an error: without the distinction, no party — and no auditor reading the retained documents afterwards — could tell a withdrawal from a refusal, and the two imply opposite things about whether the producer should try again. Where effects had already occurred before the consumer stopped, `details` reports them; the code alone **MUST NOT** be read as meaning nothing happened.

**New in 0.4:** the `idConflict` standard code, reporting a document whose `id` matches one the consumer has already accepted but whose content differs. It exists to keep that case distinguishable from a retry: [SPEC.md §8.4](/SPEC.md#84-retry-semantics) defines a retry as re-sending the bit-for-bit identical document, and [SPEC.md §7.2](/SPEC.md#72-consumer-requirements) item 11 requires a consumer to absorb such a resend without executing a consequential effect twice. A document that reuses an `id` over *different* bytes is not that, and silently treating it as a retry would suppress an execution the producer may well have intended. See [Standard codes](#standard-codes).

**New in 0.3:** the optional `inResponseTo` member, which names the document the error reports on. Without it an error response is correlated only by `threadId`, which is meaningful to a party that saw the originating request and to nobody else — so a retained error names neither the task it terminated nor the instance. See [Identifying what failed](#identifying-what-failed).

## Status of this Document

This is a **draft** *Trust Task specification* per [SPEC.md §5.3](/SPEC.md#53-maturity-levels); the schema **MAY** change without notice. Feedback via the [issue tracker](https://github.com/trustoverip/dtgwg-trust-tasks-tf/issues).

## Conformance

[[RFC2119]](https://www.rfc-editor.org/rfc/rfc2119) and [[RFC8174]](https://www.rfc-editor.org/rfc/rfc8174) key-word conventions apply.

A conforming **producer** (the consumer of the original task, now reporting failure) **MUST**:

1. Emit a *Trust Task document* whose `type` is `https://trusttasks.org/spec/trust-task-error/0.7`, with itself as `issuer` and the original task's producer as `recipient`.
2. Set the document's `threadId` to the originating document's `threadId` if one was carried, or to the originating document's `id` otherwise, per [SPEC.md §4.9](/SPEC.md#49-the-threadid-member). The error document's own `id` **MUST NOT** reuse the originating document's `id`.
3. Populate `payload.code` with one of the standard codes below or a slug-namespaced extension per [SPEC.md §8.5](/SPEC.md#85-extension-by-individual-trust-task-specifications).
4. Populate `payload.retryable` with a boolean reflecting whether retrying the original document is expected to succeed.
5. Include a `proof` member where the failure is intended to be retained or replayed beyond the original transport.

A conforming **consumer** (the original producer, receiving the failure) **MUST**:

1. Validate the document per [SPEC.md §7.2](/SPEC.md#72-consumer-requirements).
2. Apply retry semantics per [SPEC.md §8.4](/SPEC.md#84-retry-semantics): **MUST NOT** re-send the original document when `retryable` is `false`; **SHOULD** wait until any `retryAfter` value and apply transport-appropriate backoff when `retryable` is `true`.
3. Recognize every standard code listed below. Unrecognized extended codes **SHOULD** be treated as `taskFailed`, but `retryable` and `retryAfter` **MUST** still be honored.

A failure that **arises while handling** a `trust-task-error` document (for example, an error document with a malformed payload) is itself reported with another `trust-task-error` whose `code` is `malformedRequest`; this is not recursion in practice because the inner document is small and well-formed by definition once it reaches the consumer.

## Definitions

* **Reporting consumer.** The party emitting the error response; identified by `issuer`. Typically the consumer of the original task that could not be acted upon.
* **Original producer.** The party that emitted the failed task; identified by `recipient`. Receives the error.

## Standard codes

The codes below are normative; every conforming consumer **MUST** recognize them. The "Default `retryable`" column gives the value an emitter **SHOULD** use unless task-specific knowledge dictates otherwise; the value actually carried on a given document is authoritative.

| Code | Meaning | Default `retryable` |
|---|---|---|
| `malformedRequest` | The document did not validate against the framework schema or the task-specific payload schema. | `false` |
| `unsupportedType` | The consumer does not recognize the `type` URI. | `false` |
| `unsupportedVersion` | The `type` URI was recognized but its `MAJOR.MINOR` version is not supported. | `false` |
| `expired` | The document's `expiresAt` was in the past at the time of evaluation. | `false` |
| `proofRequired` | A `proof` was required (by the *Trust Task specification* or consumer policy) and was missing. | `false` |
| `proofInvalid` | A `proof` was present but failed verification. | `false` |
| `permissionDenied` | The requesting party is not authorized to invoke this task. | `false` |
| `wrongRecipient` | The document's `recipient` does not identify the receiving consumer. | `false` |
| `identityMismatch` | An in-band `issuer` or `recipient` value is inconsistent with the corresponding transport-authenticated identity. | `false` |
| `idConflict` | The document's `id` matches one the consumer has already accepted, but its content differs. | `false` |
| `cancelled` | The consumer stopped the task on its own initiative — operator action, policy, capacity, or a compliance hold. | `false` |
| `taskFailed` | The consumer attempted the task and could not complete it; further detail **SHOULD** appear in `details`. | varies |
| `unavailable` | The consumer is temporarily unable to process the task. | `true` |
| `internalError` | The consumer encountered an unexpected internal failure. | `true` |
| `unsupportedExtension` | The document named a namespace critical under `extCritical` that the consumer does not recognize. The consumer understood the `type` and its version, and refused rather than process the document without the namespace. | `false` |
| `indeterminate` | The consumer could not decide, because something it needed and does not control could not be obtained or checked: the schema behind a `type`, the material behind a `verificationMethod`, a status list, or a referenced document whose digest no longer matches. Neither a refusal nor a verdict on the document. A party retaining it **MUST NOT** read it as either, and `details` **SHOULD** name the kind of reference. | `true` |
| `idempotencyKeyReused` | The document's `idempotencyKey` is already bound, in the same scope, to a different request. The consumer did not perform the document. The refusal concerns the key, not the request. | `false` |
| `idempotencyOutcomeUnknown` | An earlier attempt under the document's `idempotencyKey` began and no outcome was recorded for it, so the consumer cannot establish whether the operation took effect, and will not perform it again under that key. | `false` |

See [SPEC.md §8.3](/SPEC.md#83-standard-error-codes) for the authoritative version of this table.

## Refusals of a key

`idempotencyKeyReused` and `idempotencyOutcomeUnknown` say nothing about whether the request is acceptable ([SPEC.md §8.3](/SPEC.md#83-standard-error-codes)). An *original producer*:

- on `idempotencyKeyReused`, **MUST NOT** resend that document, and **MAY** issue the request under a fresh key only where it intends a new operation. It has used one key for two different requests;
- on `idempotencyOutcomeUnknown`, **SHOULD** establish whether the effect exists, through a read the *recipient party* offers, and request the operation again under a fresh key only where it does not.

A *reporting consumer* returning either code **MUST NOT** disclose, in `message` or `details`, the content of the request the key is bound to.

## Identifying what failed

An *error response* correlates back to the document it reports on by `threadId` ([SPEC.md §4.9](/SPEC.md#49-the-threadid-member)). That is sufficient between the two parties to an exchange: the *producer* knows what it sent.

It is not sufficient for anyone else. A `threadId` is opaque, and the error payload names neither the *Trust Task specification* the failure occurred under nor the document instance that triggered it. A party handed a retained error — a verifier evaluating it as evidence, an auditor reconstructing a sequence, an operator reading a log — sees `{"code": "taskFailed", "retryable": false}` and cannot tell what failed. For an extended code the *slug* namespace ([SPEC.md §8.5](/SPEC.md#85-extension-by-individual-trust-task-specifications)) hints at the family, but for any of the standard codes in [§8.3](/SPEC.md#83-standard-error-codes) there is no signal at all.

`inResponseTo` closes that. A *reporting consumer*:

- **SHOULD** include `inResponseTo.typeUri`, carrying the `type` of the document being reported on, **including any `#request` or `#response` fragment it carried**. This is what tells a consumer which specification's semantics apply to an extended `code`, and which specification declared the requirement that was breached.
- **SHOULD** include `inResponseTo.id`, carrying that document's `id`. Because [§4.3](/SPEC.md#43-the-id-member) makes an `id` globally unique and never reused, it names one instance where `threadId` names an exchange.
- **MUST** include both where the error is intended to be retained, replayed, or relied upon by parties beyond the immediate exchange — the same condition under which [§4.7.1](/SPEC.md#471-when-to-include-a-proof) makes a `proof` mandatory. An attributable-but-unidentifiable error is not evidence of anything.

Both members are optional in this version so that a `0.2` consumer's output remains valid `0.3`. That is a migration allowance, not a design position: a future **major** version is expected to require them, and `0.1` and `0.2` to be retired once consumers have moved.

### Disclosure

`inResponseTo` echoes values the *original producer* already chose and sent, so returning them to that producer discloses nothing new. Two cases need care:

- Under `identityMismatch` the response is addressed to the transport-authenticated sender rather than the in-band `issuer` ([SPEC.md §8.1](/SPEC.md#81-the-trust-task-error-specification)). That party is not necessarily the one that composed the document, so a *consumer* **SHOULD** omit `inResponseTo.id` in that case; the `typeUri` alone is not identifying.
- Where an error is forwarded beyond the original producer, the `typeUri` reveals which task was attempted. A *consumer* that treats the attempted task as sensitive **MAY** omit the member entirely rather than emit a partly-populated one.

## Extending the code set

An individual *Trust Task specification* **MAY** define additional codes specific to its task. Extended codes **MUST** be namespaced with the specification's `<slug>` followed by a colon and a snake_case local name — for example, `acl/grant:roleNotRecognized`. Extended codes **MUST NOT** shadow any code in the standard table above. See [SPEC.md §8.5](/SPEC.md#85-extension-by-individual-trust-task-specifications).

A consumer that does not recognize an extended code **SHOULD** treat the failure as if its code were `taskFailed`, and **MUST** still honor the `retryable` and `retryAfter` members.

## Examples

### A basic failure

The consumer rejects a document that has expired:

```json
{
  "id": "9e2a1c44-7b81-4d3e-9b51-7a3c89e3d1f2",
  "type": "https://trusttasks.org/spec/trust-task-error/0.7",
  "threadId": "4f3c9e2a-1b81-4d3e-9b51-7a3c89e3d1f2",
  "issuer": "did:web:bank.example",
  "recipient": "did:web:verifier.example",
  "issuedAt": "2026-05-16T14:22:00Z",
  "payload": {
    "code": "expired",
    "message": "Task expired at 2026-04-12T09:31:00Z.",
    "retryable": false
  }
}
```

### Naming the document that failed

```json
{
  "id": "urn:uuid:1c9b64de-7f0a-4a2e-9c31-8b5d0f2a6e41",
  "type": "https://trusttasks.org/spec/trust-task-error/0.7",
  "threadId": "urn:uuid:4f3c9e2a-1b81-4d3e-9b51-7a3c89e3d1f2",
  "issuer": "did:web:bank.example",
  "recipient": "did:web:verifier.example",
  "issuedAt": "2026-08-08T14:22:00Z",
  "payload": {
    "code": "proofRequired",
    "inResponseTo": {
      "typeUri": "https://trusttasks.org/spec/acl/grant/0.5",
      "id": "urn:uuid:4f3c9e2a-1b81-4d3e-9b51-7a3c89e3d1f2"
    },
    "message": "specification declares proof REQUIRED and the document carried none",
    "retryable": false
  }
}
```

A party holding only this document knows which specification was attempted, which instance failed, and why — none of which the same error carries without `inResponseTo`.

### Retryable, with `retryAfter`

The consumer is temporarily unable to process the task and asks the producer to wait:

```json
{
  "id": "1c5e2a1b-1b81-4d3e-9b51-7a3c89e3d1f2",
  "type": "https://trusttasks.org/spec/trust-task-error/0.7",
  "threadId": "8a91c7b3-2e62-4a91-a3a4-9d61b75e2f01",
  "issuer": "did:web:maintainer.example",
  "recipient": "did:web:org.example",
  "issuedAt": "2026-06-01T09:00:00Z",
  "payload": {
    "code": "unavailable",
    "message": "Scheduled maintenance window; retry after the timestamp below.",
    "retryable": true,
    "retryAfter": "2026-06-01T11:00:00Z"
  }
}
```

### An earlier attempt whose outcome is unknown

The maintainer began an operation, failed before recording how it ended, and then received a new document for the same operation under the same `idempotencyKey`:

```json
{
  "id": "5d0c7a92-3f1e-4b6a-8c55-1e9f0b7d2a34",
  "type": "https://trusttasks.org/spec/trust-task-error/0.7",
  "threadId": "8a91c7b3-2e62-4a91-a3a4-9d61b75e2f01",
  "issuer": "did:web:maintainer.example",
  "recipient": "did:web:org.example",
  "issuedAt": "2026-06-01T09:00:00Z",
  "payload": {
    "code": "idempotencyOutcomeUnknown",
    "message": "An earlier attempt under this idempotencyKey has no recorded outcome.",
    "retryable": false
  }
}
```

### Task-specific extended code with `details`

An `acl/change-role` request is refused because the subject's current role does not match the `fromRole` the changing authority declared — the change was built on stale state. The maintainer reports this with a slug-namespaced extended code and a `details` object whose shape is defined by the originating specification:

```json
{
  "id": "c4d2f713-9a8e-4d04-b29c-2f1b0b4cbe71",
  "type": "https://trusttasks.org/spec/trust-task-error/0.7",
  "threadId": "4f3c9e2a-1b81-4d3e-9b51-7a3c89e3d1f2",
  "issuer": "did:web:maintainer.example",
  "recipient": "did:web:org.example",
  "issuedAt": "2026-06-11T09:00:01Z",
  "payload": {
    "code": "acl/change-role:stateMismatch",
    "message": "Subject's current role is 'moderator', not 'member'.",
    "retryable": true,
    "details": {
      "currentRole": "moderator"
    }
  }
}
```

A consumer that does not implement `acl/change-role` would treat this as `taskFailed` and still honor `retryable: true`.

### Carrying a proof for retention

Where the failure will be retained as evidence (for example, a compliance refusal that needs to survive the original transport), the maintainer signs the error document:

```json
{
  "id": "9e2a1c44-7b81-4d3e-9b51-7a3c89e3d1f2",
  "type": "https://trusttasks.org/spec/trust-task-error/0.7",
  "threadId": "4f3c9e2a-1b81-4d3e-9b51-7a3c89e3d1f2",
  "issuer": "did:web:bank.example",
  "recipient": "did:web:verifier.example",
  "issuedAt": "2026-05-16T14:22:00Z",
  "payload": {
    "code": "permissionDenied",
    "message": "Sender is not on this institution's accepted-verifier list.",
    "retryable": false
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:web:bank.example#key-1",
    "created": "2026-05-16T14:22:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z58D..."
  }
}
```

## Security & Privacy

### Data carried

A standard or extended `code`, `retryable`, and optionally `retryAfter`, a free-text `message`, `inResponseTo` (the Type URI and `id` of the document the error reports on) and `details`, bounded per [SPEC.md §8.2.2](/SPEC.md#822-bounding-details). `indeterminate` names in `details` only the kind of reference that could not be obtained, never its location or contents. `idempotencyKeyReused` and `idempotencyOutcomeUnknown` never describe the request the key is bound to. No secret is carried.

### Correlation

`inResponseTo` and `threadId` tie the error to the document it answers, and the error's `issuer` names the reporting consumer. An `identityMismatch` error goes to the transport-authenticated sender, never to the contested in-band `issuer` ([SPEC.md §8.1](/SPEC.md#81-the-trust-task-error-specification)).

### Retention

An error is normally consumed by the producer over the transport that delivered the request, and kept no longer than its retry logic needs. A party that retains one as evidence keeps each extended code with the Type URI it was resolved against ([SPEC.md §8.5](/SPEC.md#85-extension-by-individual-trust-task-specifications)), and **MUST NOT** read a retained `indeterminate` as a refusal or a failed verification.

### Consent/purpose

An error reports why a task was not performed. It acts for no subject and records no consent.

An error document **MAY** carry sensitive context in `message` or `details` — for example, the name of an internal service, the identifier of a revoked credential, or the reason a particular party was denied access. Producers **SHOULD** apply the principle of least disclosure: include only what the original producer needs to understand the failure and take next-step action.

Implementations **SHOULD** include a `proof` member where the error will be retained, replayed, or relied upon by parties beyond the immediate exchange. Without a proof, a retained error document cannot be attributed to the reporting consumer after the fact and offers no integrity guarantee against tampering by intermediaries.

`retryAfter` is advisory, not enforcement. A producer that ignores `retryAfter` will simply receive another `trust-task-error` (typically with `code: unavailable`) — consumers **SHOULD NOT** rely on `retryAfter` as a rate limit.
