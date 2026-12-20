---
slug: acl/lift-revocation
version: "0.2"
extends: "0.1"
title: ACL — Lift Revocation
summary: An administrator removes the revocation record a maintainer keeps for a revoked subject, so that the subject may be granted authority in the revoked scope again — as its own, audited operation that grants nothing itself.
status: draft
targetFrameworkVersion: "0.7.0"
category: access-control
keywords:
  - acl
  - access-control
  - revocation
  - tombstone
  - re-enrolment
parties:
  - role: Lifting authority
    requirement: REQUIRED
    member: issuer
  - role: ACL maintainer
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: REQUIRED
  rationale: A lift undoes the one lasting effect of a revocation. The maintainer, an auditor and the administrators who made the revocation need to verify, after the fact, who decided that the subject may come back and when, which only a proof the lifting authority cannot repudiate establishes.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: A lift replayed after the subject has been revoked again would clear the newer record, re-admitting a subject the maintainer was told a second time to keep out. Only the duplicate-execution record of SPEC §7.2 item 11 stops the second execution, and that record is bounded by the acceptance window this member supplies.
sideEffects:
  level: mutating
  rationale: "Removes a revocation record, so that a later acl/grant, acl/update or acl/swap-key may give the subject authority in the revoked scope again; recoverable by revoking the subject again, which writes a new record."
consequences:
  - The subject may again be granted, rotated onto or widened into the scope it was revoked from — by a separate operation, bounded like any other.
  - The lift grants the subject nothing. It holds no entry until one is written for it.
exposure:
  discloses: metadata
  ingests: metadata
  actsAsSubject: false
  rationale: The request names one subject and a reason; the response returns the revoked scope that was lifted, which the lifting authority already administers in full.
retention:
  class: durable
  rationale: The accepted document is the record that a revocation's bar was removed and by whom — the counterpart an auditor reads beside the revocation it undoes.
subjectPath: /subject
errorCodes:
  - code: acl/lift-revocation:noRevocationRecord
    meaning: The maintainer holds no revocation record for the subject that reaches any context in the lifting authority's act scope. A record the lifting authority could not see is reported the same way, so the code does not disclose one.
    retryable: false
  - code: acl/lift-revocation:scopeNotCovered
    meaning: The subject's revocation record reaches contexts outside the lifting authority's act scope. A lift removes the whole record, so only an authority covering every context of it — unrestricted act scope where the record is unrestricted — may lift it.
    retryable: false
related:
  - acl/revoke
  - acl/grant
  - acl/update
  - acl/swap-key
---

## Abstract

The **ACL — Lift Revocation** Trust Task removes a **revocation record**: the durable record a maintainer keeps of a subject it revoked, which bars that subject from being granted authority in the revoked scope again (VTI-ACL-083 – 089 of the VTI specification). [`acl/grant/0.4`](../../grant/0.4/spec.md), [`acl/update/0.5`](../../update/0.5/spec.md) and [`acl/swap-key/0.2`](../../swap-key/0.2/spec.md) refuse such a write with `subjectRevoked`, and none of them carries a member that overrides the refusal.

Lifting is a separate task because it is the one operation that undoes a revocation. Folded into a grant as a flag, it would be set by the same tooling whose reuse of a stale or revoked credential the record exists to stop. Kept apart, it is a decision a named administrator makes on purpose, on the audit trail, before any grant can follow.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

## Changes from 0.1

- `subject` admits up to 8,192 characters (was 4,096), so a party identified by a post-quantum `did:peer:2` (Ed25519, X25519, ML-DSA-87, ML-KEM-1024 and X-Wing keys with DIDComm and TSP services, about 7,740 characters) fits: the bound the registry sets for every DID member.
- `targetFrameworkVersion` is 0.7.0 (was 0.6.0).
- Nothing else changes. A larger maximum only loosens a bound, so every 0.1 document is a 0.2 document and this version declares `extends: "0.1"`.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **producer** (the lifting authority) **MUST**:

1. Emit a *Trust Task document* whose `type` is `https://trusttasks.org/spec/acl/lift-revocation/0.2`, with itself as `issuer` and the ACL maintainer as `recipient`, carrying a `proof` ([SPEC §4.7](/SPEC.md#47-proof)) and an `issuedAt`.
2. State a `reason`. A lift is read later by someone deciding whether it was right, and the reason is the only account of it the document carries.
3. Send the lift on its own. A producer **MUST NOT** issue a lift as an automatic step of a grant, a rotation or a re-provisioning that was refused with `subjectRevoked`; the refusal is the signal that a person needs to decide.

A conforming **consumer** (the ACL maintainer) **MUST**, in addition to validating the document and verifying the `proof`:

1. Evaluate the lift against the **lifting authority's stored entry**, never against a token or credential summarising it, and refuse a lifting authority with no live entry, or whose role is not administrative, with `permissionDenied`.
2. Refuse a lift whose subject is the lifting authority itself with `permissionDenied`.
3. Refuse with `noRevocationRecord` where it holds no record for the subject, and where the record it holds reaches no context in the lifting authority's act scope.
4. Refuse with `scopeNotCovered` where the record reaches a context the lifting authority's act scope does not cover. An unrestricted record is covered only by unrestricted act scope.
5. Durably record the lift in its audit trail before committing it, at its highest severity, naming the lifting authority, the subject, the revoked scope lifted and the `reason`. A consumer that cannot record it **MUST NOT** commit it.
6. Remove the whole record in one atomic step, conditional on the record being the one the decision was made on: a record widened by a revocation made meanwhile is lifted only by a new request.
7. Write no entry for the subject. Re-enrolling the subject is a separate grant, bounded by the granter's own authority like any other.
8. On acceptance, persist the document as the evidentiary record of the lift.

## Authorization

**Authority: administrative act authority over every context the record reaches.** A revocation record binds the scope its revoked entry reached, and only an authority that could have revoked that entry — one whose act scope covers all of it — could have written it. Lifting it is the reverse decision, so it takes the same authority, held in full: an administrator of one of the contexts cannot lift a record that also bars the subject from a context it does not administer. Conformance items 1, 2 and 4 enforce this.

The `proof` establishes *who* asked and that the request is *unaltered* ([SPEC §7.2 item 10](/SPEC.md#72-consumer-requirements)). It is what lets the maintainer find the lifting authority's stored entry; it is not itself the authorization. A maintainer may route a lift through an approval or a step-up before it executes. That is the maintainer's policy; this specification does not require any such gate.

## Definitions

* **Lifting authority.** The party invoking the lift; identified by `issuer`.
* **ACL maintainer.** The party that holds the access-control list and its revocation records; identified by `recipient`.
* **Revocation record.** What the maintainer keeps when it revokes a subject's entry: the subject, the **revoked scope**, the revoking party and the time. The revoked scope is `all` where the revoked entry's act or approve scope was `all`, or where neither named a context; otherwise it is the contexts its act and approve scopes named. A later revocation of the same subject widens the record and never narrows it.
* **Subject** (`subject`). The revoked party whose record is to be lifted.
* **Reason** (`reason`). The lifting authority's account of why the subject may come back.
* **Lifted scope** (`liftedScope`). In the response: the revoked scope the record held, which no longer bars the subject.

## Request

The lifting authority sends the ACL maintainer a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### A context administrator lifting a record within its context

```json
{
  "id": "urn:uuid:5b1f0c2e-7d3a-4a8e-9f61-2c4d8e0a1b11",
  "type": "https://trusttasks.org/spec/acl/lift-revocation/0.2#request",
  "issuer": "did:webvh:QmExampleScid:example.com:acme-admin",
  "recipient": "did:webvh:QmExampleScid:example.com:acme-vta",
  "issuedAt": "2026-12-12T09:30:00Z",
  "threadId": "urn:uuid:5b1f0c2e-7d3a-4a8e-9f61-2c4d8e0a1bff",
  "payload": {
    "subject": "did:key:z6MkexampleRevokedLaptopKey",
    "reason": "Laptop recovered and re-imaged; key confirmed not exposed. Ticket OPS-4411."
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:webvh:QmExampleScid:example.com:acme-admin#key-1",
    "created": "2026-12-12T09:30:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z3kgExampleProofValue"
  }
}
```

## Response

The ACL maintainer answers with a document of type `https://trusttasks.org/spec/acl/lift-revocation/0.2#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json). It names the subject and the scope that was lifted. Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)), not the `#response` variant.

### The record lifted

```json
{
  "id": "urn:uuid:5b1f0c2e-7d3a-4a8e-9f61-2c4d8e0a1b12",
  "type": "https://trusttasks.org/spec/acl/lift-revocation/0.2#response",
  "issuer": "did:webvh:QmExampleScid:example.com:acme-vta",
  "recipient": "did:webvh:QmExampleScid:example.com:acme-admin",
  "issuedAt": "2026-12-12T09:30:01Z",
  "threadId": "urn:uuid:5b1f0c2e-7d3a-4a8e-9f61-2c4d8e0a1bff",
  "payload": {
    "subject": "did:key:z6MkexampleRevokedLaptopKey",
    "liftedScope": { "scope": "contexts", "contexts": ["acme/eng"] }
  }
}
```

### Refused: the record reaches beyond the lifting authority

```json
{
  "id": "urn:uuid:5b1f0c2e-7d3a-4a8e-9f61-2c4d8e0a1b13",
  "type": "https://trusttasks.org/spec/trust-task-error/0.5",
  "issuer": "did:webvh:QmExampleScid:example.com:acme-vta",
  "recipient": "did:webvh:QmExampleScid:example.com:acme-admin",
  "issuedAt": "2026-12-12T09:30:01Z",
  "threadId": "urn:uuid:5b1f0c2e-7d3a-4a8e-9f61-2c4d8e0a1bff",
  "payload": {
    "code": "acl/lift-revocation:scopeNotCovered",
    "message": "The subject's revocation record reaches contexts outside your act scope.",
    "retryable": false
  }
}
```

## Security & Privacy

### Data carried

The request carries one subject identifier and a free-text `reason`. The response carries the subject and the lifted scope, whose context paths can reveal organizational structure; the lifting authority administers every one of them already (conformance item 4). A producer **MUST NOT** place in `reason` or `ext` anything it would not be comfortable signing and having retained as evidence, and **SHOULD NOT** put personal data there — a ticket reference serves better than an account of a person's circumstances.

`noRevocationRecord` is deliberately returned both where no record exists and where one exists that reaches nothing the lifting authority administers, so that the task cannot be used to learn which subjects another administrator has revoked.

### Correlation

The maintainer learns which administrator lifted which subject's record, which is the purpose of the task. An intermediary on a transport without confidentiality learns the same and can join the subject across tasks on its identifier. `threadId` joins a request to its response and nothing else.

### Retention

The accepted document is **durable** evidence: it is the record that a revocation's bar was removed, and it is read beside the revocation it undoes. A maintainer **SHOULD** retain it at least as long as it retains the record of the revocation. The duplicate-execution record of [SPEC §7.2 item 11](/SPEC.md#72-consumer-requirements) is bounded by the acceptance window `issuedAt` supplies.

### Consent/purpose

The data is collected to record and enforce the decision that a revoked subject may be granted authority again, and to attribute it to the administrator who made it. It **SHOULD NOT** be reused for any other purpose. Whether a lift must be approved by further parties or preceded by a step-up is the maintainer's policy and is not declared here.
