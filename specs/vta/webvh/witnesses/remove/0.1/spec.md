---
slug: vta/webvh/witnesses/remove
version: "0.1"
title: "VTA WebVH Witnesses — Remove"
summary: "A super-administrator takes a did:webvh witness off the list, unless a DID the VTA holds still needs it."
status: draft
targetFrameworkVersion: "0.8.0"
category: did-management
parties:
  - role: Super-administrator
    requirement: REQUIRED
    member: issuer
  - role: VTA
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: REQUIRED
  rationale: "The list decides who can approve, or hold up, every change to the VTA's DIDs. Who changed it must be provable without the transport."
issuedAtRequirement:
  requirement: REQUIRED
  rationale: "Replayed after the witness was added again, a removal would take off one the operator wants."
sideEffects:
  level: mutating
  rationale: "Takes the witness off the list. No DID and no log changes."
subjectPath: /name
retryClass: harmless
exposure:
  discloses: none
  actsAsSubject: false
  rationale: "The response repeats the name."
errorCodes:
  - code: "vta/webvh/witnesses/remove:notFound"
    meaning: "No witness of this name is on the list."
    retryable: false
  - code: "vta/webvh/witnesses/remove:inUse"
    meaning: "The log of a DID the VTA holds still needs this witness: it is in force there, or an entry waits for it. `details.dids` names those the caller may read. Replace the witness in those DIDs first."
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      properties:
        dids:
          type: array
          items: { type: string, maxLength: 8192 }
related:
  - vta/webvh/witnesses/register
  - vta/webvh/witnesses/list
  - vta/webvh/dids/update
  - webvh/witness/sign
---

## Abstract

**VTA WebVH Witnesses — Remove** takes a witness off the list of those a VTA may use.

## Status of this Document

This is a **draft** *Trust Task specification* per [SPEC.md §5.3](/SPEC.md#53-maturity-levels); the schema **MAY** change without notice.

## Conformance

[[RFC2119]](https://www.rfc-editor.org/rfc/rfc2119) and [[RFC8174]](https://www.rfc-editor.org/rfc/rfc8174) apply.

A conforming **consumer** (the VTA) **MUST**:

1. Refuse with `notFound` a name that is not on the list.
2. Refuse with `inUse` while the log of a DID it holds has the witness in force, names it for its next entry, or has
   an entry waiting for its signature. The VTA asks only witnesses on its list, so that DID could take no
   further entry. No member of the request overrides this.
3. Change no DID and no log.

To replace a witness whose service moved to another DID, the operator first gives the DIDs another witness.

## Authorization

Authority is the **super-administrator role**, as for adding one.

Verifying the producer's VID or `proof` establishes *who is asking*, never *what they may do* ([SPEC §7.2 item 10](/SPEC.md#72-consumer-requirements)). The role check follows, and is the authorization.

## Request

```json
{
  "id": "1a2b3c4d-0000-4000-8000-000000000001",
  "type": "https://trusttasks.org/spec/vta/webvh/witnesses/remove/0.1",
  "issuer": "did:key:z6MkSuperAdmin",
  "recipient": "did:web:vta.example",
  "issuedAt": "2026-12-31T11:00:00Z",
  "payload": {
    "name": "north"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-12-31T11:00:00Z",
    "verificationMethod": "did:key:z6MkSuperAdmin#z6MkSuperAdmin",
    "proofPurpose": "authentication",
    "proofValue": "z3FXQ..."
  }
}
```

## Response

```json
{
  "id": "2b3c4d5e-0000-4000-8000-000000000002",
  "type": "https://trusttasks.org/spec/vta/webvh/witnesses/remove/0.1#response",
  "issuer": "did:web:vta.example",
  "recipient": "did:key:z6MkSuperAdmin",
  "issuedAt": "2026-12-31T11:00:01Z",
  "threadId": "1a2b3c4d-0000-4000-8000-000000000001",
  "payload": {
    "name": "north"
  }
}
```

## Security & Privacy

### Data carried

A name. The refusal `inUse` names DIDs, and only those the caller may read.

### Correlation

The task tells the caller nothing it could not read from the list.

### Retention

The record is deleted. The audit row says who removed it and when.

### Consent/purpose

The operator of the VTA configures its own infrastructure. No data subject's consent is involved.
