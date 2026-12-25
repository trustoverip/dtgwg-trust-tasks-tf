---
slug: acl/show
version: "0.6"
extends: "0.5"
title: ACL — Show
summary: A querying party asks an ACL maintainer for the AclEntry 0.6 it holds for one subject — its authority, whether it is a delegation, who wrote it, its claim deadline and any suspension, and the version an amendment can be made conditional on.
status: draft
targetFrameworkVersion: "0.8.0"
category: access-control
keywords:
  - acl
  - access-control
  - lookup
  - query
  - capability
parties:
  - role: Querying party
    requirement: REQUIRED
    member: issuer
  - role: ACL maintainer
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: RECOMMENDED
  rationale: A single-entry lookup is typically short-lived and consumed over an authenticated transport; a proof becomes valuable when the answer is retained, replayed, or relied upon by a third party.
sideEffects:
  level: none
  rationale: "Read-only read of a single ACL entry."
retryClass: none
exposure:
  discloses: metadata
  ingests: metadata
  actsAsSubject: false
  rationale: Discloses one subject's access state — role, act and approve scopes, capabilities and their resource qualifiers — to a querying party the maintainer's policy admits.
retention:
  class: transient
  rationale: The answer is a point-in-time read; the maintainer's own entry, not this document, is the record, and the querying party has no reason to keep it beyond the decision it informs.
subjectPath: /subject
errorCodes: []
related:
  - acl/list
  - acl/grant
  - acl/update
  - acl/revoke
---

## Abstract

The **ACL — Show** Trust Task lets a *querying party* ask the *ACL maintainer* whether a specific subject has an entry and, if so, what it contains. Version 0.6 returns an [AclEntry 0.6](../../_shared/0.6/acl-entry.schema.json): the role, the explicit act scope, the approve scope, the capabilities, the approvable capabilities, the purposes the subject may use what it reads for, the entry's `version` — what a party amending the entry from this read names as [`acl/update/0.6`](../../update/0.6/spec.md)'s `expectedVersion` — and, new in 0.5, whether the entry is a delegation (`delegator`, `redelegate`), the entry that wrote it (`writer`), its bootstrap claim deadline (`claimBy`) and, where its writer or delegator departed, its `suspension`, whose `cause` says how — since 0.6, including `removed` and `authorityRemoved`, departures that were not revocations. The response is the entry or `entry: null` — "no such entry" is a successful answer, not an error.

The task is **read-only**. It is the single-record half of the split pair with [`acl/list/0.7`](../../list/0.7/spec.md): a lookup for an unknown subject is a definite `null`, where a list filtered to one subject would return an empty page indistinguishable from "filtered out".

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.8.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)). It supersedes and extends [`acl/show/0.5`](../0.5/spec.md); [CONVENTIONS §17](../../_shared/0.6/CONVENTIONS.md) documents what a maintainer serving both must not render to a 0.5 reader, and §16 how it maps an AclEntry 0.4 onto 0.5 and what it must not render to a 0.4 reader. The writer-departure members follow the VTI specification (VTI-ACL-074 – 079).

## Changes from 0.5

- Entries are [AclEntry 0.6](../../_shared/0.6/acl-entry.schema.json), whose `suspension.cause` may be `removed` — the entry's writer or delegator departed by being removed other than by a revocation, a lapse or a withdrawal: its context or identity was deleted, or it was a provisioning entry rolled over to another — or `authorityRemoved` — its writer was not removed, but lost the `service-owner` capability it wrote the entry under ([CONVENTIONS §15](../../_shared/0.6/CONVENTIONS.md) items 1 and 8). 0.5 had no cause for either departure, and a maintainer had to state `revoked`. Nothing else changes.
- `extends: "0.5"`: a consumer implementing 0.5 accepts 0.6 documents. `0.5` remains published. A maintainer answering a 0.5 request does not render a `removed` or `authorityRemoved` suspension with another cause ([CONVENTIONS §17](../../_shared/0.6/CONVENTIONS.md)).

## Changes from 0.4 to 0.5

- Entries are [AclEntry 0.5](../../_shared/0.5/acl-entry.schema.json): `delegator` replaces `delegatedBy` and is present only on a delegation; `redelegate`, `writer`, `claimBy` and `suspension` are new.
- A suspended entry, or one past an uncleared `claimBy`, is returned as it is stored — consumer item 5 — and none of the members that narrow an entry may be redacted (item 3).
- This is a new version rather than an extension of 0.4 (no `extends`): a 0.4 reader would not know that an entry carrying `suspension` confers nothing.

## Changes from 0.3 to 0.4

- Entries are [AclEntry 0.4](../../_shared/0.4/acl-entry.schema.json): every entry states `version`, assigned by the maintainer on every write of the entry ([CONVENTIONS §13](../../_shared/0.4/CONVENTIONS.md)). No other member changes.
- `version` is never redacted: it is REQUIRED, and it is what lets the reader amend the entry without undoing a change it has not seen.
- This is a new version rather than an extension of 0.3 (no `extends`): its response carries an entry with a REQUIRED member 0.3's does not have.

## Changes from 0.2 to 0.3

- Entries are [AclEntry 0.3](../../_shared/0.3/acl-entry.schema.json): every entry states `purposes` — `{"scope": "any"}` or `{"scope": "listed", "purposes": [...]}` — what its subject may use content it reads for (VTI-ACL-100 – 110). No other member changes.
- `purposes` is never redacted: it is REQUIRED, and a client reading its absence as `any` would read a narrowed entry as wider than it is.
- This is a new version rather than an extension of 0.2 (no `extends`): its response carries an entry with a REQUIRED member 0.2's does not have.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** (the ACL maintainer) **MUST**:

1. Apply its own policy to decide whether the querying party may read the entry, and refuse with the framework's `permissionDenied` ([SPEC §8.3](/SPEC.md#83-standard-error-codes)) where it may not. A maintainer **SHOULD** permit a read wherever the querying party could modify the entry, and additionally wherever the entry's approve scope reaches the querying party — an approver needs to see the grants it is asked to bless decisions about, without thereby being able to change them.
2. Return the entry with every member it holds, in the explicit form. Every entry carries `act`, `keys`, `capabilities`, `purposes` and `version` explicitly; `approve` and `approveCapabilities` are returned whenever they confer anything.
3. Where policy redacts members, list them in `redactedFields`. It cannot redact `act`, `keys`, `capabilities`, `purposes` or `version`, which are REQUIRED; it **MUST NOT** redact `expiresAt`, `claimBy`, `delegator` or `suspension`, which narrow the entry when present, so that their absence reads as an entry wider than it is; and it **SHOULD NOT** redact `approve` or `approveCapabilities`: a redacted one is indistinguishable from an absent one, which means none, so the reader would be misinformed. A maintainer that will not disclose an authority member **SHOULD** refuse the read instead.
4. Where a maintainer will not reveal to this querying party whether the subject has an entry, answer `entry: null` rather than `permissionDenied`, so that the error does not itself disclose existence.
5. Return a suspended entry with its `suspension`, and an entry awaiting its claim with its `claimBy`, as stored — including past the deadline, where the entry confers nothing until it is rotated, re-established or removed. It **SHOULD** disclose a suspended entry only to an administrator whose act scope covers it and to its own subject (VTI-ACL-078); to any other party permitted to read entries it answers as item 4 does.

The maintainer **SHOULD** permit self-lookup: a querying party whose `issuer` equals `payload.subject` **SHOULD** receive its own entry.

## Definitions

* **Querying party.** The party initiating the lookup; `issuer`.
* **ACL maintainer.** The party answering; `recipient`.
* **Subject.** The party whose entry is looked up; `payload.subject`. May be the querying party.

## Request

The querying party sends the ACL maintainer a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### An approver looks up the subject of a pending approval

```json
{
  "id": "urn:uuid:a82a1c44-7b81-4d3e-9b51-7a3c89e3d1f2",
  "type": "https://trusttasks.org/spec/acl/show/0.6#request",
  "issuer": "did:web:dana.example",
  "recipient": "did:web:community.example",
  "issuedAt": "2026-10-02T12:00:00Z",
  "payload": {
    "subject": "did:web:bob.example"
  }
}
```

## Response

The ACL maintainer answers with a document of type `https://trusttasks.org/spec/acl/show/0.6#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json).

* `entry` — the AclEntry the maintainer holds for the subject, or `null`.
* `redactedFields` — optional; the AclEntry members omitted from `entry`.

Failures (e.g. `permissionDenied`) use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)).

### The entry, with its label redacted

Dana's approve scope reaches Bob's entry, so the maintainer lets her read it; its policy hides labels from non-administrators.

```json
{
  "id": "urn:uuid:ba2a1c44-7b81-4d3e-9b51-7a3c89e3d1f3",
  "type": "https://trusttasks.org/spec/acl/show/0.6#response",
  "threadId": "urn:uuid:a82a1c44-7b81-4d3e-9b51-7a3c89e3d1f2",
  "issuer": "did:web:community.example",
  "recipient": "did:web:dana.example",
  "issuedAt": "2026-10-02T12:00:01Z",
  "payload": {
    "entry": {
      "subject": "did:web:bob.example",
      "role": "repo-manager",
      "act": { "scope": "all" },
      "keys": { "scope": "none" },
      "purposes": { "scope": "any" },
      "capabilities": {
        "scope": "listed",
        "grants": [{ "capability": "git.repo.manage", "resource": "git-ns:github.com/acme" }]
      },
      "approve": { "scope": "all" },
      "approveCapabilities": {
        "scope": "listed",
        "grants": [{ "capability": "git.repo.manage", "resource": "git-ns:github.com/acme" }]
      },
      "writer": "did:web:carol.example",
      "createdAt": "2026-10-02T10:05:01Z",
      "createdBy": "did:web:carol.example",
      "updatedAt": "2026-10-02T11:00:01Z",
      "updatedBy": "did:web:carol.example",
      "version": 7,
      "expiresAt": "2027-04-02T00:00:00Z"
    },
    "redactedFields": ["label"]
  }
}
```

### An entry suspended because its writer was revoked

Carol, who wrote Bob's entry, was revoked as compromised, so every entry she wrote was suspended rather than transferred. Bob's entry confers nothing until an administrator who could have written it re-establishes it, and is withdrawn after `withdrawAfter` if none does. The maintainer shows it to Erin, an administrator whose act scope covers it.

```json
{
  "id": "urn:uuid:e23d8c43-8b02-4b02-b4b5-ae72c86f3013",
  "type": "https://trusttasks.org/spec/acl/show/0.6#response",
  "threadId": "urn:uuid:e12d8c43-8b02-4b02-b4b5-ae72c86f3012",
  "issuer": "did:web:community.example",
  "recipient": "did:web:erin.example",
  "issuedAt": "2026-10-09T09:00:01Z",
  "payload": {
    "entry": {
      "subject": "did:web:bob.example",
      "role": "repo-manager",
      "act": { "scope": "all" },
      "keys": { "scope": "none" },
      "purposes": { "scope": "any" },
      "capabilities": {
        "scope": "listed",
        "grants": [{ "capability": "git.repo.manage", "resource": "git-ns:github.com/acme" }]
      },
      "approve": { "scope": "none" },
      "writer": "did:web:carol.example",
      "createdAt": "2026-10-02T10:05:01Z",
      "createdBy": "did:web:carol.example",
      "updatedAt": "2026-10-08T16:40:00Z",
      "updatedBy": "did:web:dave.example",
      "version": 12,
      "suspension": {
        "departed": "did:web:carol.example",
        "cause": "compromised",
        "suspendedAt": "2026-10-08T16:40:00Z",
        "withdrawAfter": "2026-10-22T16:40:00Z"
      }
    }
  }
}
```

### An entry suspended because its writer was removed

Frank, who wrote Grace's entry, was an administrator whose identity the maintainer deleted, which removed his entry without a revocation. The deletion named no adopting entry, so everything Frank wrote was suspended, with the cause `removed`: no revocation record names Frank, and Erin, an administrator reviewing Grace's entry, can see that Frank was not revoked.

```json
{
  "id": "urn:uuid:f34e9d54-9c13-4c13-85c6-bf83d97a4124",
  "type": "https://trusttasks.org/spec/acl/show/0.6#response",
  "threadId": "urn:uuid:f23e9d54-9c13-4c13-85c6-bf83d97a4123",
  "issuer": "did:web:community.example",
  "recipient": "did:web:erin.example",
  "issuedAt": "2026-11-03T09:00:01Z",
  "payload": {
    "entry": {
      "subject": "did:web:grace.example",
      "role": "repo-manager",
      "act": { "scope": "contexts", "contexts": ["web"] },
      "keys": { "scope": "none" },
      "purposes": { "scope": "any" },
      "capabilities": { "scope": "ceiling" },
      "approve": { "scope": "none" },
      "writer": "did:web:frank.example",
      "createdAt": "2026-10-12T10:00:01Z",
      "createdBy": "did:web:frank.example",
      "updatedAt": "2026-11-02T15:20:00Z",
      "updatedBy": "did:web:community.example",
      "version": 4,
      "suspension": {
        "departed": "did:web:frank.example",
        "cause": "removed",
        "suspendedAt": "2026-11-02T15:20:00Z",
        "withdrawAfter": "2026-11-16T15:20:00Z"
      }
    }
  }
}
```

### Subject not in the ACL

```json
{
  "id": "urn:uuid:d12c7b32-7a91-4a91-a3a4-9d61b75e2f01",
  "type": "https://trusttasks.org/spec/acl/show/0.6#response",
  "threadId": "urn:uuid:c91c7b32-7a91-4a91-a3a4-9d61b75e2f00",
  "issuer": "did:web:community.example",
  "recipient": "did:web:dana.example",
  "issuedAt": "2026-10-02T12:10:01Z",
  "payload": {
    "entry": null
  }
}
```

## Security & Privacy

### Data carried

The request carries one subject identifier. The response carries that subject's whole access state: role, act and approve scopes, capability scopes with resource qualifiers, the key scope, expiry and claim deadline, provenance including `writer` and, for a delegation, `delegator`, any suspension naming the departed writer, and any label or extension members policy does not redact. A suspension discloses that its writer departed, and when — the reason item 5 limits who sees it. Context paths and qualifiers can reveal organizational structure; a role or capability can reveal a person's position. The smallest response that answers the task is the entry minus members the querying party has no need to see — but never minus an authority member, whose omission would misstate the grant (Conformance items 2–3).

### Correlation

Allowing arbitrary parties to confirm whether a VID is in the ACL is itself a disclosure; maintainers **SHOULD** limit lookups to parties with a legitimate need, and item 4 keeps a refusal from leaking existence. The querying party can correlate the subject's entry across repeated lookups over time (and see its changes). An intermediary without transport confidentiality learns the same; confidentiality **SHOULD** be enforced at the transport layer.

### Retention

The answer is a point-in-time read. The querying party **SHOULD NOT** retain it beyond the decision it informs; the maintainer's entry is the record. Where a querying party does retain an answer as evidence, it **SHOULD** require a `proof` on the response.

### Consent/purpose

The data is disclosed so that a party with a legitimate interest — an administrator, an approver deciding on a pending action, the subject itself — can see a grant. It **SHOULD NOT** be reused to profile the subject. Who may look up whom is the maintainer's policy.
