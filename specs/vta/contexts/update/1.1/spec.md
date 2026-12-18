---
slug: vta/contexts/update
version: "1.1"
title: VTA Contexts — Update
summary: A super-administrator edits a context's name, description, DID or policy; the id is fixed because ACL scopes name it.
status: draft
targetFrameworkVersion: "0.7.0"
category: did-management
keywords:
  - vta
  - context
  - update
  - policy
  - scope
authors:
  - Glenn Gore (https://github.com/stormer78)
parties:
  - role: Super-administrator
    requirement: REQUIRED
    member: issuer
  - role: VTA
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: REQUIRED
  rationale: A policy edit changes what the context permits for everyone inside it, so the VTA must attribute the change to a specific administrator independently of the transport.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: An update overwrites the context's settings, so a stale copy reverts the isolation boundary's configuration to an earlier revision without saying that it has.
sideEffects:
  level: mutating
  rationale: "Edits a context's metadata and, where supplied, replaces its policy."
subjectPath: /id
exposure:
  discloses: none
  actsAsSubject: false
errorCodes:
  - code: vta/contexts/update:notFound
    meaning: No context with this id is reachable by the caller.
    retryable: false
related:
  - vta/contexts/create
  - vta/contexts/get
  - vta/contexts/update-did
  - vta/contexts/list
---

## Abstract

**VTA Contexts — Update** edits a [context](../../list/1.0/spec.md): its name,
description, DID, or the `ContextPolicy` that restricts what may be presented,
signed and exported within it.

The id is not editable. ACL scopes name contexts by id, so renaming one would
silently detach every grant that referenced it — a caller wanting a different
id creates a new context and moves what belongs in it.

## Status of this Document

This is a **draft** *Trust Task specification* per [SPEC.md §5.3](/SPEC.md#53-maturity-levels); the schema **MAY** change without notice.

## Changes from 1.0

- **`exportAllowed` is required.** 1.0's policy came from `vta/_shared/0.1`, where an omitted `exportAllowed` defaulted to `true`: a policy written without a word about export permitted it. Whether a context's contents may leave it is a governance value, which a shared schema never defaults ([SPEC.md §6.6](/SPEC.md#66-shared-schema-components) rule 5, trustoverip/dtgwg-trust-tasks-spec#39). 1.1 takes its policy from `vta/_shared/0.13`, where `exportAllowed` is required and has no default, so every policy states it.

`1.0` remains published, and a 1.0 policy that omits `exportAllowed` still permits export there.

## Conformance

[[RFC2119]](https://www.rfc-editor.org/rfc/rfc2119) and [[RFC8174]](https://www.rfc-editor.org/rfc/rfc8174) apply.

Members other than `id` are optional, and an omitted member **MUST** leave that
field unchanged. This is a patch.

`contextPolicy` is the exception and is supplied **whole**: a consumer **MUST**
replace the stored policy with the one supplied rather than merging them. The
distinction matters because policy members mean *unrestricted* by absence — a
merge would make it impossible to lift a restriction, since the member's
absence would be read as "leave it as it was" rather than "remove it".

A `contextPolicy` **MUST** state `exportAllowed`, and a consumer **MUST** refuse one that does not, as the schema does. It is the one policy member that is never unrestricted by absence: a replacement policy says whether the context's contents may leave it.

A conforming **consumer** **MUST** answer `vta/contexts/update:notFound` for an
id the caller cannot reach, whether or not it exists.

## Authorization

Authority is the **super-administrator role**. It is deliberately higher than
the administrator role that [creates](../../create/1.0/spec.md) a context: a
policy edit changes what every holder of the context may do inside it, so it
sits with the authority that governs the VTA rather than the one that governs
the context.

The required `proof` attributes the edit for audit. It is not the
authorization; the role check is, and it follows signature verification
([SPEC §7.2 item 10](/SPEC.md#72-consumer-requirements)).

## Request

Replacing a policy so the context may only present to two named verifiers, and
may not be exported:

```json
{
  "id": "3c4d5e6f-7081-492a-b3c4-d5e6f7081920",
  "type": "https://trusttasks.org/spec/vta/contexts/update/1.1",
  "issuer": "did:key:z6MkSuperAdmin",
  "recipient": "did:web:vta.example",
  "issuedAt": "2026-08-19T09:30:00Z",
  "payload": {
    "id": "personal/banking",
    "description": "Accounts, payment credentials and mandates",
    "contextPolicy": {
      "trustedVerifiers": ["did:web:bank.example", "did:web:broker.example"],
      "exportAllowed": false
    }
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-08-19T09:30:00Z",
    "verificationMethod": "did:key:z6MkSuperAdmin#z6MkSuperAdmin",
    "proofPurpose": "authentication",
    "proofValue": "z58Gh..."
  }
}
```

Because the policy is replaced whole, the request above also **removes** any
`presentableTypes` and `signableKeys` restrictions the context previously had:
they are absent from the new policy, and absent means unrestricted.

## Response

```json
{
  "id": "4d5e6f70-8192-4a3b-c4d5-e6f708192a3b",
  "type": "https://trusttasks.org/spec/vta/contexts/update/1.1#response",
  "issuer": "did:web:vta.example",
  "recipient": "did:key:z6MkSuperAdmin",
  "issuedAt": "2026-08-19T09:30:01Z",
  "threadId": "3c4d5e6f-7081-492a-b3c4-d5e6f7081920",
  "payload": {
    "id": "personal/banking",
    "name": "Banking",
    "description": "Accounts, payment credentials and mandates",
    "parent": "personal",
    "basePath": "personal/banking",
    "createdAt": "2026-03-11T08:30:00Z",
    "updatedAt": "2026-08-19T09:30:01Z"
  }
}
```

The response is the context record, which does **not** carry the policy. A
caller that needs to confirm the policy it just set reads it back with
[`vta/contexts/get`](../../get/1.0/spec.md) rather than inferring success from
this response.

## Security & Privacy

### Data carried

The request carries a context's id, and optionally its name, description, DID and policy. The policy names verifiers, credential types and key ids, and says whether the context's contents may be exported. The response carries the updated context record.

The whole-replacement rule for `contextPolicy` is the sharp edge of this task.
A caller that reads a policy, edits one member, and writes back only that
member has removed every other restriction — and the response will not tell it
so. A conforming producer sends the complete intended policy every time.

Lifting `exportAllowed` is not retroactive: material already exported under a
permissive policy stays exported. Setting it to `false` constrains what happens
next, and nothing more.

**Free text.** `name` is free text, bounded at 256 characters — a display name,
not prose. It is OPTIONAL here, as a patch member should be. It is authored by
the operator performing the update, read by every operator who later lists or
inspects contexts, and **retained** by the VTA for the life of the context,
replacing the previous name outright. It carries no authorization meaning:
renaming a context grants and revokes nothing, and an ACL grant that named the
context before the rename still names it after.

### Correlation

A policy's `trustedVerifiers` names the parties a context presents to. The VTA holds that list and every super-administrator who can read the context sees it; it is not sent to the verifiers it names.

### Retention

The VTA keeps the current policy for the life of the context and replaces it whole on each update. The signed request is kept as the audit record of who changed the policy and when.

### Consent/purpose

The super-administrator role makes this change for everyone who holds the context, and the signed request is what attributes it. `exportAllowed` is stated on every replacement so that whether a context's contents may leave it is always an administrator's explicit choice, never a default.
