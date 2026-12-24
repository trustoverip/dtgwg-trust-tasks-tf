---
slug: acl/suspended/list
version: "0.1"
title: ACL — List Suspended Dependants
summary: An administrator asks an ACL maintainer for the suspended dependants of departed administrators that its own act scope covers — each with the departed entry it stood on and the deadline by which it is withdrawn unless re-established.
status: draft
targetFrameworkVersion: "0.8.0"
category: access-control
keywords:
  - acl
  - access-control
  - departure
  - suspension
  - re-establish
  - review
  - list
authors:
  - Glenn Gore (https://github.com/stormer78)
parties:
  - role: Querying administrator
    requirement: REQUIRED
    member: issuer
  - role: ACL maintainer
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: RECOMMENDED
  rationale: Most listings are read over an authenticated transport and acted on at once; a proof matters when a listing is kept as the evidence that a review found every suspended dependant before its deadline.
sideEffects:
  level: none
  rationale: "Read-only enumeration of suspended dependants."
retryClass: none
exposure:
  discloses: metadata
  ingests: metadata
  actsAsSubject: false
  rationale: Discloses, to an administrator whose act scope covers them, the suspended entries and records of departed administrators — subjects, scopes, the departed subject and the deadline.
retention:
  class: transient
  rationale: A listing is a point-in-time read; the maintainer's suspensions are the record.
uncheckedRules:
  - member: "/$defs/Response/properties/dependants/items/properties/dependant"
    rule: "A dependant carries `subject`, `resource`, or both, as its `kind` requires."
    source: "Recipient"
errorCodes:
  - code: acl/suspended/list:cursorMismatch
    meaning: The `cursor` was minted under different filters than this request states. A cursor never resumes under a changed question.
    retryable: false
related:
  - acl/revoke
  - acl/suspended/re-establish
  - acl/list
  - acl/show
---

## Abstract

When an administrator departs — revoked by [`acl/revoke/0.4`](../../../revoke/0.4/spec.md), lapsed at its expiry or claim deadline, or withdrawn — everything it wrote or stood behind that nobody adopted is **suspended**: it confers nothing until an administrator who could write it now re-establishes it, and it is withdrawn at a deadline the maintainer states ([CONVENTIONS §15](../../../_shared/0.5/CONVENTIONS.md)). The VTI specification requires the maintainer to disclose each suspended dependant, with the departed entry and its deadline, to every administrator whose act scope covers it (VTI-ACL-078).

The **ACL — List Suspended Dependants** Trust Task is that disclosure, on request: it returns, page by page, the suspended dependants the querying administrator's act scope covers, earliest deadline first. Each is a [`SuspendedDependant`](../../../_shared/0.5/acl-entry.schema.json): the dependant, its `suspension` and, for an entry, the entry as stored. The administrator re-establishes what it will stand behind with [`acl/suspended/re-establish/0.1`](../../re-establish/0.1/spec.md); what nobody re-establishes is withdrawn.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.8.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)). It tracks a draft of the VTI specification (VTI-ACL-074 – 079, [trustoverip/dtgwg-vti-spec#221](https://github.com/trustoverip/dtgwg-vti-spec/pull/221)) and will follow that draft until it is merged.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** (the ACL maintainer) **MUST**:

1. Return only suspended dependants the querying party's live, unsuspended entry covers by its act scope: for an entry or a grant, one whose reach — the contexts its act and approve scopes name, or all where either is unrestricted or neither names one — the querying party's act scope covers; for another kind, one whose object lies within it (VTI-ACL-009, VTI-ACL-078). A party with no such entry receives an empty list, never an error that says so.
2. Answer a querying party whose act scope covers no suspended dependant exactly as one whose scope covers some that match no filter: with an empty `dependants`. Whether any suspension exists outside the querying party's scope **MUST NOT** be discoverable from the answer.
3. Return each dependant with its `suspension` as stored, and for `kind: entry` and `kind: grant` the suspended entry as stored, with every member — none redacted that narrows it ([CONVENTIONS §5](../../../_shared/0.5/CONVENTIONS.md)).
4. Apply every filter given, conjunctively; order by `withdrawAfter`, earliest first; and refuse a `cursor` minted under different filters with `cursorMismatch`.
5. Never return a dependant that has been re-established or withdrawn.

A conforming **producer** **SHOULD** read the list before each departed administrator's earliest deadline and re-establish, or deliberately let lapse, each dependant it covers.

## Definitions

* **Querying administrator.** The party asking; `issuer`.
* **ACL maintainer.** The party that holds the suspensions; `recipient`.
* **Suspended dependant.** A dependant of a departed entry that was neither transferred nor yet re-established or withdrawn ([CONVENTIONS §15](../../../_shared/0.5/CONVENTIONS.md)).

## Request

The querying administrator sends the ACL maintainer a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json). Every member is optional.

### Everything Erin's departure left suspended, as the root administrator sees it

```json
{
  "id": "urn:uuid:4c6e5a88-bfc5-4172-bf95-be7ccd27b5d8",
  "type": "https://trusttasks.org/spec/acl/suspended/list/0.1#request",
  "issuer": "did:web:root-admin.example",
  "recipient": "did:web:vta.example",
  "issuedAt": "2026-10-03T09:00:00Z",
  "payload": {
    "departed": "did:web:erin.example"
  }
}
```

## Response

The ACL maintainer answers with a document of type `https://trusttasks.org/spec/acl/suspended/list/0.1#response`, whose `payload` validates against the `$anchor: "response"` sub-schema in [`payload.schema.json`](payload.schema.json).

* `dependants` — the page, earliest deadline first.
* `nextCursor` — present when more match.

Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)).

### One suspended delegation

```json
{
  "id": "urn:uuid:5d7f6b99-c0d6-4283-80a6-cf8dde38c6e9",
  "type": "https://trusttasks.org/spec/acl/suspended/list/0.1#response",
  "threadId": "urn:uuid:4c6e5a88-bfc5-4172-bf95-be7ccd27b5d8",
  "issuer": "did:web:vta.example",
  "recipient": "did:web:root-admin.example",
  "issuedAt": "2026-10-03T09:00:01Z",
  "payload": {
    "dependants": [
      {
        "dependant": { "kind": "entry", "subject": "did:key:z6MkpTHR8VNsBxYAAWHut2Geadd9jSwuBV8xRoAnwWsdvktH" },
        "suspension": {
          "departed": "did:web:erin.example",
          "cause": "adopterIneligible",
          "suspendedAt": "2026-10-02T18:00:01Z",
          "withdrawAfter": "2026-11-01T18:00:01Z"
        },
        "entry": {
          "subject": "did:key:z6MkpTHR8VNsBxYAAWHut2Geadd9jSwuBV8xRoAnwWsdvktH",
          "role": "initiator",
          "act": { "scope": "contexts", "contexts": ["ctx/payments", "ctx/refunds"] },
          "keys": { "scope": "none" },
          "purposes": { "scope": "listed", "purposes": ["taskExecution"] },
          "capabilities": { "scope": "listed", "grants": [{ "capability": "payments.read" }] },
          "approve": { "scope": "none" },
          "delegator": "did:web:erin.example",
          "writer": "did:web:erin.example",
          "label": "Erin's assistant",
          "createdAt": "2026-09-14T08:00:01Z",
          "createdBy": "did:web:erin.example",
          "updatedAt": "2026-10-02T18:00:01Z",
          "updatedBy": "did:web:root-admin.example",
          "version": 52,
          "expiresAt": "2026-11-14T00:00:00Z",
          "suspension": {
            "departed": "did:web:erin.example",
            "cause": "adopterIneligible",
            "suspendedAt": "2026-10-02T18:00:01Z",
            "withdrawAfter": "2026-11-01T18:00:01Z"
          }
        }
      }
    ]
  }
}
```

## Security & Privacy

### Data carried

The request carries filters; the response carries suspended entries — subjects, roles, scopes, capabilities — and the identifiers of objects whose creator or owner departed, with the departed subject and the deadline. It is the same disclosure [`acl/list/0.6`](../../../list/0.6/spec.md) makes of live entries, bounded by the same act scope.

**No disclosure outside scope.** A suspension reveals that an administrator departed and what it stood behind. Consumer items 1 and 2 confine that to the administrators who could re-establish it, and keep an empty answer from saying whether anything is suspended elsewhere.

### Correlation

The maintainer learns which administrator reviewed which departures, and when; that is part of the review's audit trail. An intermediary without transport confidentiality learns the same. `threadId` joins request and response.

### Retention

A listing is transient. A querying administrator that keeps one as evidence of a review **SHOULD** keep it with a proof and no longer than the review needs.

### Consent/purpose

The data is disclosed so that an administrator can decide whether to stand behind what a departed administrator wrote. It **SHOULD NOT** be reused for any other purpose.
