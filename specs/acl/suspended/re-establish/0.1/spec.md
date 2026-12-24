---
slug: acl/suspended/re-establish
version: "0.1"
title: ACL — Re-establish a Suspended Dependant
summary: An administrator adopts one suspended dependant of a departed administrator — an entry, delegation, grant, appointment, binding or creator or owner record — so that it stands on the adopter's word and confers authority again, unchanged.
status: draft
targetFrameworkVersion: "0.8.0"
category: access-control
keywords:
  - acl
  - access-control
  - departure
  - suspension
  - re-establish
  - adopt
authors:
  - Glenn Gore (https://github.com/stormer78)
parties:
  - role: Adopting administrator
    requirement: REQUIRED
    member: issuer
  - role: ACL maintainer
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: REQUIRED
  rationale: Re-establishing puts authority back in force on the adopter's word. The maintainer, and anyone later asking why the dependant confers authority, must be able to verify who stood behind it and when; the proof is the adopter's signed statement that it does.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: A re-establishment replayed after the dependant was withdrawn and written anew, or after the adopter was itself narrowed, would put the adopter behind a state it never examined. The maintainer needs a window in which to refuse the stale document.
sideEffects:
  level: mutating
  rationale: "Transfers one suspended dependant to the caller's entry and lifts its suspension; reversible by acl/revoke of the dependant, or by the adopter's own departure."
retryClass: harmless
consequences:
  - The dependant confers authority again — exactly the authority it had, no wider — from the caller's next authorization decision under it.
  - The caller becomes the dependant's writer, delegator, appointer, creator or owner, and answers for it when the caller departs in turn.
exposure:
  discloses: metadata
  ingests: metadata
  actsAsSubject: false
  rationale: The request identifies one suspended dependant; the response returns it, as now stored, to the administrator who adopted it.
retention:
  class: durable
  rationale: The accepted document is the record of who stood behind the dependant after its writer departed — what an auditor reads beside the revocation that suspended it.
uncheckedRules:
  - member: "/properties/dependant"
    rule: "A dependant carries `subject`, `resource`, or both, as its `kind` requires."
    source: "Producer"
  - member: "/$defs/Response/properties/dependant"
    rule: "A dependant carries `subject`, `resource`, or both, as its `kind` requires."
    source: "Recipient"
errorCodes:
  - code: acl/suspended/re-establish:notFound
    meaning: No suspended dependant matching `dependant` and `departed` exists that the caller's act scope covers — it was never suspended, has been re-established or withdrawn, or lies outside the caller's scope. The answer is the same in every case.
    retryable: false
  - code: acl/suspended/re-establish:adopterIneligible
    meaning: The caller's entry could not itself write the dependant at this moment — it holds no administrative role, is suspended or unclaimed, or the dependant exceeds it on an axis of CONVENTIONS §9 (or, for a delegation, its at-use bound). Nothing changes.
    retryable: false
  - code: acl/suspended/re-establish:dependantExpired
    meaning: The dependant has passed its own expiry; it is restored only by being written anew.
    retryable: false
  - code: acl/suspended/re-establish:subjectRevoked
    meaning: The dependant's subject holds a revocation record overlapping its reach (VTI-ACL-086); it is restored only by being written anew after an audited lift of the record (acl/lift-revocation).
    retryable: false
  - code: acl/suspended/re-establish:versionConflict
    meaning: The `expectedVersion` precondition failed — the suspended entry has been written since the caller read it — and nothing was written.
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      required: [expectedVersion, currentVersion]
      properties:
        expectedVersion: { type: integer }
        currentVersion: { type: integer }
related:
  - acl/suspended/list
  - acl/revoke
  - acl/grant
  - acl/lift-revocation
---

## Abstract

When an administrator departs, what it wrote or stood behind is either transferred in the same operation to an adopting administrator the revoker names, or **suspended** ([`acl/revoke/0.4`](../../../revoke/0.4/spec.md), [CONVENTIONS §15](../../../_shared/0.5/CONVENTIONS.md)). A suspended dependant confers nothing, and is withdrawn at its deadline unless it is **re-established**: transferred, after the departure, to an adopting entry that could itself write it at that moment, on the request of that entry's holder (VTI-ACL-077).

The **ACL — Re-establish a Suspended Dependant** Trust Task is that request. The caller names one suspended dependant, as [`acl/suspended/list/0.1`](../../list/0.1/spec.md) disclosed it, and the departed subject it stood on; the maintainer makes the caller's entry its writer, delegator, appointer, creator or owner, lifts the suspension, and changes nothing else. The request carries no member that could change the dependant, so re-establishing never widens it; an administrator that wants it different re-establishes it and then amends it, or lets it be withdrawn and writes it anew.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.8.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)). It tracks a draft of the VTI specification (VTI-ACL-074 – 079, [trustoverip/dtgwg-vti-spec#221](https://github.com/trustoverip/dtgwg-vti-spec/pull/221)) and will follow that draft until it is merged.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **producer** (the adopting administrator) **SHOULD** examine the dependant — and, where it was suspended because its writer was compromised, what it has been used for — before re-establishing it, and **SHOULD** state in `reason` what it examined. It **SHOULD** send `expectedVersion` for an entry or a grant it read.

A conforming **consumer** (the ACL maintainer), in one atomic operation, **MUST**:

1. Find the suspended dependant matching `dependant` whose `suspension.departed` equals `departed`, among those the caller's act scope covers as [`acl/suspended/list/0.1`](../../list/0.1/spec.md) consumer item 1 defines. Not found, re-established, withdrawn or outside that scope → `notFound`, the same answer in every case.
2. Where `expectedVersion` is present, refuse with `versionConflict` unless the suspended entry's `version` equals it.
3. Refuse with `dependantExpired` a dependant past its own expiry, and with `subjectRevoked` one whose subject holds a revocation record overlapping its reach (VTI-ACL-077, VTI-ACL-086).
4. Refuse with `adopterIneligible` unless the caller's entry is a live entry — not the dependant itself, not suspended, not past an uncleared `claimBy` — that holds an administrative role and could itself write the dependant at this moment under [CONVENTIONS §9](../../../_shared/0.5/CONVENTIONS.md), and, for a delegation, hold it within its own authority now (VTI-ACL-075 item 1, VTI-ACL-071).
5. Transfer the dependant to the caller's entry — making it the dependant's `writer` and, for a delegation, its `delegator`, or its appointer, creator or owner — remove its `suspension`, assign an entry a new `version`, and change nothing else. It **MUST NOT** widen the dependant on any axis.
6. Apply the re-establishment from the next authorization decision under the dependant, and audit it, naming the departed entry, the dependant and the adopting entry (VTI-ACL-079).
7. Return the dependant, the adopter and, for an entry or a grant, the entry as now stored.

A dependant re-established this way is the adopter's: when the adopter departs, it is the adopter's dependant, transferred or suspended in turn.

The retry class ([SPEC §7.3](/SPEC.md#73-specification-requirements) item 25) is `harmless`: a dependant is re-established once, and a repeat finds no suspended dependant (`notFound`, item 1) and changes nothing. A caller whose answer was lost reads the dependant itself, whose `writer` or `delegator` is then the caller.

## Authorization

**Authority: being an administrator who could write the dependant now.** Re-establishing is a write of the dependant on the caller's word, so it needs exactly the authority writing it would: consumer item 4 checks it against the caller's own stored entry at this moment, not the departed writer's and not the revoker's. A caller that could not have written the dependant cannot keep it in force, however it learned of it.

**Disclosure is not authority.** The administrators who are shown a suspended dependant ([`acl/suspended/list/0.1`](../../list/0.1/spec.md)) are those whose act scope covers it; being shown one does not mean being able to adopt it — an administrator may cover a context without being able to write a particular role or capability in it. Item 4 is the check.

The `proof` identifies the caller so its stored entry can be read and the re-establishment attributed; it is not the authorization.

## Definitions

* **Adopting administrator.** The party re-establishing the dependant; `issuer`. Its entry becomes the adopting entry.
* **ACL maintainer.** The party that holds the suspensions; `recipient`.
* **Re-establishing.** The transfer of a suspended dependant, after its writer's departure, to an adopting entry that meets VTI-ACL-075 item 1 at that moment (VTI-ACL-077).

## Request

The adopting administrator sends the ACL maintainer a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### The root administrator re-establishes Erin's assistant

```json
{
  "id": "urn:uuid:6e807caa-d1e7-4394-91b7-d09eef49d7fa",
  "type": "https://trusttasks.org/spec/acl/suspended/re-establish/0.1#request",
  "issuer": "did:web:root-admin.example",
  "recipient": "did:web:vta.example",
  "issuedAt": "2026-10-03T09:30:00Z",
  "payload": {
    "dependant": { "kind": "entry", "subject": "did:key:z6MkpTHR8VNsBxYAAWHut2Geadd9jSwuBV8xRoAnwWsdvktH" },
    "departed": "did:web:erin.example",
    "expectedVersion": 52,
    "reason": "Agent still runs the refunds reconciliation; reviewed its last 30 days of actions."
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:web:root-admin.example#key-1",
    "created": "2026-10-03T09:30:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z7efExampleProofValue"
  }
}
```

## Response

The ACL maintainer answers with a document of type `https://trusttasks.org/spec/acl/suspended/re-establish/0.1#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json).

* `dependant` — echo of the re-established dependant.
* `adopter` — the caller, now standing behind it.
* `entry` — for an entry or a grant, the entry as now stored: no `suspension`, a new `version`, the caller as `writer` (and as `delegator`, for a delegation).

Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)).

### Re-established

```json
{
  "id": "urn:uuid:7f918dbb-e2f8-44a5-a2c8-e1aff05ae80b",
  "type": "https://trusttasks.org/spec/acl/suspended/re-establish/0.1#response",
  "threadId": "urn:uuid:6e807caa-d1e7-4394-91b7-d09eef49d7fa",
  "issuer": "did:web:vta.example",
  "recipient": "did:web:root-admin.example",
  "issuedAt": "2026-10-03T09:30:01Z",
  "payload": {
    "dependant": { "kind": "entry", "subject": "did:key:z6MkpTHR8VNsBxYAAWHut2Geadd9jSwuBV8xRoAnwWsdvktH" },
    "adopter": "did:web:root-admin.example",
    "entry": {
      "subject": "did:key:z6MkpTHR8VNsBxYAAWHut2Geadd9jSwuBV8xRoAnwWsdvktH",
      "role": "initiator",
      "act": { "scope": "contexts", "contexts": ["ctx/payments", "ctx/refunds"] },
      "keys": { "scope": "none" },
      "purposes": { "scope": "listed", "purposes": ["taskExecution"] },
      "capabilities": { "scope": "listed", "grants": [{ "capability": "payments.read" }] },
      "approve": { "scope": "none" },
      "delegator": "did:web:root-admin.example",
      "writer": "did:web:root-admin.example",
      "label": "Erin's assistant",
      "createdAt": "2026-09-14T08:00:01Z",
      "createdBy": "did:web:erin.example",
      "updatedAt": "2026-10-03T09:30:01Z",
      "updatedBy": "did:web:root-admin.example",
      "version": 53,
      "expiresAt": "2026-11-14T00:00:00Z"
    }
  }
}
```

## Security & Privacy

### Data carried

The request identifies one suspended dependant and the departed subject; the response returns it as now stored. Both carry what an [`acl/show/0.5`](../../../show/0.5/spec.md) of the same entry would. A producer **MUST NOT** put in `reason` or `ext` personal data beyond what the audit trail needs.

**Re-establishing after a compromise.** A dependant suspended because its writer was compromised may be an attacker's write. The producer obligation to examine it before standing behind it is the control; the maintainer cannot tell an attacker's entry from the administrator's own, which is why it transferred nothing at the revocation.

**No oracle.** `notFound` is the same for a dependant that never existed, one already re-established or withdrawn, and one outside the caller's scope, so the task does not reveal suspensions the caller may not see. `adopterIneligible`, `dependantExpired` and `subjectRevoked` are answered only for a dependant the caller's act scope covers, which [`acl/suspended/list/0.1`](../../list/0.1/spec.md) would show it anyway.

### Correlation

The maintainer learns which administrator stood behind which of a departed administrator's writes, and when — the purpose of the task. An intermediary without transport confidentiality learns the same. `threadId` joins request and response.

### Retention

The accepted document is **durable**: maintainers **SHOULD** keep it as long as the dependant it re-established, beside the revocation that suspended it.

### Consent/purpose

The data is collected to put a departed administrator's write back in force on another administrator's word, and to record that. It **SHOULD NOT** be reused for other purposes.
