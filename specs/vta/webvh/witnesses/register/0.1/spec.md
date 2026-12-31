---
slug: vta/webvh/witnesses/register
version: "0.1"
title: "VTA WebVH Witnesses — Register"
summary: "A super-administrator puts a did:webvh witness on the list of those the VTA may use, once its service lets the VTA ask."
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
  rationale: "Replayed after the witness was taken off, a registration would put back one the operator no longer trusts."
sideEffects:
  level: mutating
  rationale: "Adds a witness the VTA may ask. No DID uses it until a change to that DID names it."
subjectPath: /name
retryClass: harmless
exposure:
  discloses: none
  actsAsSubject: false
  rationale: "The response is the record just given. It holds no secret."
errorCodes:
  - code: "vta/webvh/witnesses/register:notAuthorized"
    meaning: "The witness's service does not let this VTA ask that witness. The witness's operator has to allow the VTA's DID first. Nothing is stored."
    retryable: true
  - code: "vta/webvh/witnesses/register:unknownWitness"
    meaning: "The service holds no witness with that key. Nothing is stored."
    retryable: false
  - code: "vta/webvh/witnesses/register:serviceUnreachable"
    meaning: "The service's DID does not resolve, says no way to reach it, or the service gave no usable answer. Nothing is stored."
    retryable: true
  - code: "vta/webvh/witnesses/register:signsWithoutChecking"
    meaning: "The service signed something that is not a did:webvh log, so its signature would say nothing. Nothing is stored."
    retryable: false
related:
  - vta/webvh/witnesses/list
  - vta/webvh/witnesses/remove
  - vta/webvh/dids/update
  - webvh/witness/sign
---

## Abstract

**VTA WebVH Witnesses — Register** puts a witness on the list of those a VTA may use.

A did:webvh DID may require that witnesses sign each new entry of its log. The log names a witness only by
the `did:key` it signs with, and that has no address. So each VTA keeps a list that says which service holds
which witness's key, and people choose a witness from it by name.

## Status of this Document

This is a **draft** *Trust Task specification* per [SPEC.md §5.3](/SPEC.md#53-maturity-levels); the schema **MAY** change without notice.

## Conformance

[[RFC2119]](https://www.rfc-editor.org/rfc/rfc2119) and [[RFC8174]](https://www.rfc-editor.org/rfc/rfc8174) apply.

A conforming **consumer** (the VTA) **MUST**:

1. Refuse a caller that is not a super-administrator before anything else, and contact no service for it.
2. Refuse with `idConflict` ([SPEC.md §8.3](/SPEC.md#83-standard-error-codes)) a `name` or a `witness` the list
   has already. One key under two names would look like two witnesses, and a log counts it once.
3. Reach the service only as its DID document says, and authenticate its answer by that DID.
4. Before it stores anything, establish that the service lets the VTA ask that witness. It sends
   [`webvh/witness/sign`](../../../../../webvh/witness/sign/0.1/spec.md) with a `logContent` that is not a log. A
   service decides who may ask, and whether it holds the witness, before it reads the log, so:

   | The service answers | The VTA |
   |---|---|
   | `webvh/witness/sign:invalidLog` | stores the record |
   | `permissionDenied` | refuses with `notAuthorized` |
   | `webvh/witness/sign:notFound` | refuses with `unknownWitness` |
   | a signature | refuses with `signsWithoutChecking` |
   | anything else, or nothing | refuses with `serviceUnreachable` |

5. Check the caller's role again once the service has answered, before it stores the record.
6. Never add a witness to the list in any other way. A request that changes a DID **MUST NOT** be able to add
   one.

## Authorization

Authority is the **super-administrator role**. A witness on the list can be named by the logs of every DID the
VTA holds. One that signs anything protects nothing, and one that signs nothing stops the DID that names it.

Verifying the producer's VID or `proof` establishes *who is asking*, never *what they may do* ([SPEC §7.2 item 10](/SPEC.md#72-consumer-requirements)). The role check follows, and is the authorization.

## Request

```json
{
  "id": "1a2b3c4d-0000-4000-8000-000000000001",
  "type": "https://trusttasks.org/spec/vta/webvh/witnesses/register/0.1",
  "issuer": "did:key:z6MkSuperAdmin",
  "recipient": "did:web:vta.example",
  "issuedAt": "2026-12-31T11:00:00Z",
  "payload": {
    "name": "north",
    "serviceDid": "did:web:witness.example",
    "witness": "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK"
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
  "type": "https://trusttasks.org/spec/vta/webvh/witnesses/register/0.1#response",
  "issuer": "did:web:vta.example",
  "recipient": "did:key:z6MkSuperAdmin",
  "issuedAt": "2026-12-31T11:00:01Z",
  "threadId": "1a2b3c4d-0000-4000-8000-000000000001",
  "payload": {
    "name": "north",
    "serviceDid": "did:web:witness.example",
    "witness": "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK",
    "createdAt": "2026-12-31T11:00:01Z"
  }
}
```

## Security & Privacy

### Data carried

The request carries a name, a DID and a public key. No secret travels in either direction. The service learns
the VTA's DID and that it may want this witness. It is given no log.

### Correlation

A witness that serves several VTAs, or several DIDs of one, sees that they use it. An operator who wants two DIDs
kept apart gives them different witnesses.

### Retention

The record is kept until the witness is removed. The audit row says who added it and when.

### Consent/purpose

The operator of the VTA configures its own infrastructure. The witness's operator agrees by allowing the VTA's
DID. No data subject's consent is involved.
