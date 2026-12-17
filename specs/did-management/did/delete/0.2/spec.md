---
slug: did-management/did/delete
version: "0.2"
title: DID Management — Delete
summary: A DID owner soft-deletes a hosted DID — the slot is taken off the public resolution path but content is retained for the host's recovery window.
status: draft
targetFrameworkVersion: "0.7.0"
category: did-management
keywords: [did, did-hosting, delete, soft-delete]
authors:
  - Glenn Gore (https://github.com/stormer78)
parties:
  - role: DID owner
    requirement: REQUIRED
    member: issuer
  - role: DID hosting service
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: REQUIRED
  rationale: A delete is an evidentiary record of authorised removal; auditors retain the document to corroborate the action.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: Deletion removes the DID's registry entry irreversibly. Replayed after the identifier has been re-registered it deletes the new registration, and only an acceptance window lets the registry refuse the stale document.
sideEffects:
  level: destructive
  rationale: Takes the DID off the public resolution path. Reversible only within the host's recovery window, after which resolution fails permanently — a human is consenting to making the identity unresolvable.
consequences:
  - The DID stops resolving for anyone relying on it, effective immediately.
  - Recovery is possible only inside the host's retention window; after that it is permanent.
subjectPath: /mnemonic
exposure:
  discloses: none
  actsAsSubject: false
errorCodes:
  - code: did-management/did/delete:notOwner
    meaning: The caller is not the slot's current owner (and is not an admin).
    retryable: false
  - code: did-management:unknownDomain
    meaning: The submitted `domain` is not a known hosting domain on this consumer. See [category conventions](../../../_shared/0.1/CONVENTIONS.md#2-unknown-domain-error).
    retryable: false
related: [did-management/did/disable, did-management/did/register]
---

## Abstract

The **DID Management — Delete** Trust Task soft-deletes a hosted DID. The slot is marked deleted (`record.disabled = true` and `deletedAt` set), public resolution returns a deactivation marker, and content is preserved for the host's recovery window before the background sweep eligibility kicks in. Hard deletion is the host's responsibility — not exposed as a Trust Task here.

## Status of this Document

Draft per [SPEC.md §5.3](/SPEC.md#53-maturity-levels); schema **MAY** change without notice.

## Conformance

The producer emits `type: https://trusttasks.org/spec/did-management/did/delete/0.2` with `payload.mnemonic`. The consumer verifies ownership, transitions the record, and returns the updated `DidRecord` with `changed: true`.

Delete puts an existing slot into the deleted state, so it is idempotent. Where the slot is already deleted, the consumer changes nothing — in particular it **MUST NOT** move `deletedAt`, which would extend the recovery window — and returns the record as it stands with `changed: false`. An unknown slot is still refused, and a caller who is not the owner is refused with `notOwner` whether or not the slot is deleted.

## Changes from 0.1

- **Deleting a deleted slot succeeds.** 0.1 refused it with `alreadyDeleted`, so a retry of a lost delete failed. Under [SPEC.md §7.2](/SPEC.md#72-consumer-requirements) *Relationship to idempotency* a setting operation whose target already has the requested state succeeds, and may report whether the call changed anything (trustoverip/dtgwg-trust-tasks-spec#38). 0.2 drops the code and adds a required `changed` to the response.

`0.1` remains published. A producer **SHOULD** read a 0.1 host's `alreadyDeleted` as the success it now is, with `changed: false`.

## Request

```json
{ "id": "del-1", "type": "https://trusttasks.org/spec/did-management/did/delete/0.2",
  "issuer": "did:key:z6MkAlice", "recipient": "did:web:did.example.com",
  "issuedAt": "2026-06-01T13:00:00Z", "payload": { "mnemonic": "alice" } }
```

## Response

```json
{ "id": "del-1-r", "type": "https://trusttasks.org/spec/did-management/did/delete/0.2#response",
  "threadId": "del-1", "issuer": "did:web:did.example.com", "recipient": "did:key:z6MkAlice",
  "issuedAt": "2026-06-01T13:00:01Z",
  "payload": { "record": { "mnemonic": "alice", "owner": "did:key:z6MkAlice",
    "createdAt": "2026-06-01T10:00:00Z", "updatedAt": "2026-06-01T13:00:01Z",
    "versionCount": 1, "domain": "did.example.com", "disabled": true },
    "changed": true } }
```

## Security & Privacy

### Data carried

The request names a slot by `mnemonic` (and optionally `domain`). The response carries the slot's `DidRecord` and whether this call changed anything. The record names the owner's DID, which the caller already knows.

### Correlation

A deleted DID resolves to a deactivation marker, so anyone resolving it learns that it was deleted, though not by whom. `notOwner` is returned before the state check, so a caller who does not own the slot learns nothing about whether it is deleted.

### Retention

Soft-delete preserves content for recovery; a true "forget me" guarantee requires a follow-up out-of-band purge by the host. The recovery window runs from the first delete: a repeat **MUST NOT** move `deletedAt`, or the content would be held longer than the owner asked.

### Consent/purpose

The slot is deleted at its owner's (or an admin's) request. Consumers MUST ensure deletion intent is auditable. This specification describes the consequence and requires no particular consent ([SPEC §7.3](/SPEC.md#73-specification-requirements) item 13).
