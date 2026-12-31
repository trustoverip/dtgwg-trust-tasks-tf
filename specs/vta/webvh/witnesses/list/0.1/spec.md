---
slug: vta/webvh/witnesses/list
version: "0.1"
title: "VTA WebVH Witnesses — List"
summary: "List the did:webvh witnesses a VTA may use."
status: draft
targetFrameworkVersion: "0.8.0"
category: did-management
parties:
  - role: Caller
    requirement: REQUIRED
    member: issuer
  - role: VTA
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: OPTIONAL
  rationale: "A read with no durable state change."
sideEffects:
  level: none
  rationale: "Enumeration only."
retryClass: none
exposure:
  discloses: metadata
  actsAsSubject: false
  rationale: "Discloses which witness services the VTA may use. A log that names a witness is public already; which service holds its key is not."
errorCodes: []
related:
  - vta/webvh/witnesses/register
  - vta/webvh/witnesses/remove
  - vta/webvh/dids/update
  - webvh/witness/sign
---

## Abstract

**VTA WebVH Witnesses — List** returns the witnesses this VTA may use for the logs of its did:webvh DIDs, so
that a person can choose one by name.

## Status of this Document

This is a **draft** *Trust Task specification* per [SPEC.md §5.3](/SPEC.md#53-maturity-levels); the schema **MAY** change without notice.

## Conformance

[[RFC2119]](https://www.rfc-editor.org/rfc/rfc2119) and [[RFC8174]](https://www.rfc-editor.org/rfc/rfc8174) apply.

A conforming **consumer** (the VTA) **MUST** return the whole list, by name, and **MUST NOT** contact any
witness to answer.

There is no `get` task: the list is short, a caller chooses from all of it, and a name that is not in it is not
a witness the VTA may use.

## Authorization

Any authenticated caller may read this. The list confers nothing: choosing a witness for a DID takes authority
over that DID, and changing the list takes the super-administrator role.

## Request

```json
{
  "id": "1a2b3c4d-0000-4000-8000-000000000001",
  "type": "https://trusttasks.org/spec/vta/webvh/witnesses/list/0.1",
  "issuer": "did:key:z6MkOperator",
  "recipient": "did:web:vta.example",
  "issuedAt": "2026-12-31T11:00:00Z",
  "payload": {}
}
```

## Response

```json
{
  "id": "2b3c4d5e-0000-4000-8000-000000000002",
  "type": "https://trusttasks.org/spec/vta/webvh/witnesses/list/0.1#response",
  "issuer": "did:web:vta.example",
  "recipient": "did:key:z6MkOperator",
  "issuedAt": "2026-12-31T11:00:01Z",
  "threadId": "1a2b3c4d-0000-4000-8000-000000000001",
  "payload": {
    "witnesses": [
      {
        "name": "north",
        "serviceDid": "did:web:witness.example",
        "witness": "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK",
        "createdAt": "2026-12-31T11:00:01Z"
      }
    ]
  }
}
```

## Security & Privacy

### Data carried

Names, DIDs and public keys. No secret.

### Correlation

The list shows which witness services one operator relies on, also for DIDs whose logs do not name them yet.

### Retention

The VTA keeps nothing because of a read.

### Consent/purpose

The caller chooses or checks a witness. No data subject's consent is involved.
