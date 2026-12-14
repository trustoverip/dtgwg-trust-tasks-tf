---
slug: vta/did-templates/list
version: "3.4"
extends: "3.3"
title: VTA DID-Template — List
summary: An authenticated caller lists the DID templates in one scope on a VTA — global when contextId is absent, context-scoped when present.
status: draft
targetFrameworkVersion: "0.6.0"
category: did-management
keywords:
  - vta
  - did-template
  - did
  - provisioning
  - list
  - context
authors:
  - Glenn Gore (https://github.com/stormer78)
parties:
  - role: Authenticated caller
    requirement: REQUIRED
    member: issuer
  - role: VTA
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: RECOMMENDED
  rationale: Listing is a pure read that discloses only non-secret provisioning metadata and changes nothing. The transport-level session that authenticates the caller (plus context access when contextId is present) is sufficient to authorize it; a producer proof adds a transport-independent identity for the VTA's audit trail, so it is RECOMMENDED rather than REQUIRED. The blanket REQUIRED of 1.0 was re-derived per task for 2.0 — mutations keep REQUIRED, pure reads do not.
sideEffects:
  level: none
  rationale: "Read-only listing of DID templates in the selected scope."
exposure:
  discloses: metadata
  actsAsSubject: false
errorCodes: []
related:
  - vta/did-templates/get
  - vta/did-templates/create
  - vta/did-templates/update
  - vta/did-templates/delete
  - vta/did-templates/render
---

## Abstract

The **VTA DID-Template — List** Trust Task returns every DID template stored in **one scope** on a Verifiable Trust Agent. A *DID template* is the JSON shape of a DID document with `{TOKEN}` placeholders plus the variable contract the VTA's renderer enforces; the VTA fills the placeholders with keys it mints and caller-supplied variables when provisioning an integration.

The scope is selected by the **optional `contextId`** field:

* **Absent** — the **global** scope: templates visible to every context on the VTA. Any authenticated caller may list them.
* **Present** — that **context's** scope: templates visible within a single context. The caller must have access to the context.

Version 2.0 merges the 1.0 pair [`vta/did-templates/list/1.0`](../1.0/spec.md) and [`vta/contexts/did-templates/list/1.0`](../../../contexts/did-templates/list/1.0/spec.md) into this single task; the per-scope authorization moved from the slug structure to the `contextId` field.

## Status of this Document

This is a **draft** *Trust Task specification* per [SPEC.md §5.3](/SPEC.md#53-maturity-levels); the schema **MAY** change without notice. Feedback via the [issue tracker](https://github.com/trustoverip/dtgwg-trust-tasks-tf/issues).

## Changes from 3.3

- `mlkem768` and `mlkem1024` (ML-KEM, US NIST FIPS 203) are appended to both `algorithms` lists: the shared definitions are pinned at [`vta/_shared/0.12`](../../../_shared/0.12/did-template.schema.json), whose key-role layouts come from `vta/dids/_shared/0.4`. An ML-KEM key serves `keyAgreement` only. Nothing else changes.
- `extends: "3.3"`: a consumer implementing 3.3 accepts 3.4 documents. `3.3` remains published.

## Changes from 3.2 to 3.3

- The template shape is [`vta/_shared/0.11`](../../../_shared/0.11/did-template.schema.json)'s `DidTemplate`: 0.9's, with `mldsa87` appended to both `algorithms` lists and each key-role layout's `algorithms` (through [`vta/dids/_shared/0.3`](../../../dids/_shared/0.3/key-roles.schema.json)).
- [`vta/_shared/0.11`](../../../../vta/_shared/0.11/did-template.schema.json) declares the bounds a new version owes (CONTRIBUTING-SPECS.md, "Bounds and URL members"): `methods` at most 32, `requiredVars` at most 64, `keyRoles` and each `algorithms` list at most 16, and (through [`vta/dids/_shared/0.3`](../../../../vta/dids/_shared/0.3/key-roles.schema.json)) each role layout's `algorithms` at most 16. A bound added where there was none narrows the schema, so this version does not declare `extends: "3.2"`; a document within the bounds is otherwise one 3.2 accepts. `3.2` remains published.

## Changes from 3.1 to 3.2
* The template shape is `vta/_shared/0.9`'s `DidTemplate`, which adds `schemaVersion` **3** — a **key-role template** — and its `keyRoles` member: a list of role layouts naming, for each key role of the identity, the algorithms to mint. A v3 template's `document` carries no key members; the VTA renders `verificationMethod`, the verification relationships and `keyRoles` from the layout and the key-role registry, so a template cannot place a key in a relationship its role does not own ([`vta/dids/_shared/0.1/CONVENTIONS.md`](../../../dids/_shared/0.1/CONVENTIONS.md) §4). Key-role identities are created from v3 templates by [`vta/dids/create`](../../../dids/create/1.0/spec.md).
* Nothing else changes. A VTA implementing 3.2 **MUST** refuse a v3 template whose `document` contains `verificationMethod`, any verification relationship or `keyRoles`, or that also carries `keys`.

Additive: 3.2 `extends` 3.1, so a consumer implementing 3.1 accepts 3.2 documents. `3.1` remains published and pinned to `vta/_shared/0.7`.

## Conformance

[[RFC2119]](https://www.rfc-editor.org/rfc/rfc2119) and [[RFC8174]](https://www.rfc-editor.org/rfc/rfc8174) key-word conventions apply.

A conforming **producer** (the authenticated caller) **MUST**:

1. Emit a *Trust Task document* whose `type` is `https://trusttasks.org/spec/vta/did-templates/list/3.4`, with itself as `issuer` and the VTA as `recipient`.
2. Populate `payload.contextId` with the target context to list that context's templates, or omit it to list the global templates.

A conforming producer **SHOULD** include a `proof` member per [SPEC.md §4.7](/SPEC.md#47-proof) so the read is attributable independent of transport.

A conforming **consumer** (the VTA) **MUST**:

1. Validate the document per [SPEC.md §7.2](/SPEC.md#72-consumer-requirements) and verify the `proof` when present.
2. Where the producer is not an authenticated caller — or, when `payload.contextId` is present, lacks access to that context — respond with the framework's `permissionDenied` ([SPEC.md §8.3](/SPEC.md#83-standard-error-codes)).
3. On success, return every stored template in the selected scope as `payload.templates` — an empty array when none exist.

## Definitions

* **Authenticated caller.** The party invoking the task; identified by `issuer`. Any caller the VTA can authenticate; access to `payload.contextId` is additionally required when it is present.
* **VTA.** The Verifiable Trust Agent that stores and renders templates; identified by `recipient`.
* **DidTemplateRecord.** A stored template plus provenance (scope, timestamps, creator DID) — see the [shared definition](../../../_shared/0.12/did-template.schema.json).

## Request

A *request* document carries `type: https://trusttasks.org/spec/vta/did-templates/list/3.4` with a payload that validates against the top-level schema in `payload.schema.json`. The only parameter is the optional `contextId` scope selector.

### List the global templates

```json
{
  "id": "4e5f6071-8293-a4b5-c6d7-e8f9a0b1c2d3",
  "type": "https://trusttasks.org/spec/vta/did-templates/list/3.4",
  "issuer": "did:web:admin.example",
  "recipient": "did:web:vta.example",
  "issuedAt": "2026-07-29T09:00:00Z",
  "payload": {},
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:web:admin.example#key-1",
    "created": "2026-07-29T09:00:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z3kg..."
  }
}
```

### List a context's templates

```json
{
  "id": "5f607182-93a4-b5c6-d7e8-f9a0b1c2d3e4",
  "type": "https://trusttasks.org/spec/vta/did-templates/list/3.4",
  "issuer": "did:web:admin.example",
  "recipient": "did:web:vta.example",
  "issuedAt": "2026-07-29T09:05:00Z",
  "payload": {
    "contextId": "primary"
  }
}
```

## Response

A success *response* document carries `type: https://trusttasks.org/spec/vta/did-templates/list/3.4#response`, with a payload that validates against the `$anchor: "response"` sub-schema in `payload.schema.json`. The response payload carries the `templates` array of persisted **DidTemplateRecord** values for the selected scope.

Failures use `trust-task-error` ([SPEC.md §8](/SPEC.md#8-error-responses)), not the `#response` variant. Listing has no task-specific errors.

### The stored templates

Response to the global request example. Each record's resolved `scope` names where it lives:

```json
{
  "id": "60718293-a4b5-c6d7-e8f9-a0b1c2d3e4f5",
  "type": "https://trusttasks.org/spec/vta/did-templates/list/3.4#response",
  "threadId": "4e5f6071-8293-a4b5-c6d7-e8f9a0b1c2d3",
  "issuer": "did:web:vta.example",
  "recipient": "did:web:admin.example",
  "issuedAt": "2026-07-29T09:00:01Z",
  "payload": {
    "templates": [
      {
        "schemaVersion": 1,
        "name": "messaging-bridge",
        "kind": "messaging-bridge",
        "description": "DIDComm messaging bridge host.",
        "methods": ["webvh", "web"],
        "requiredVars": ["MEDIATOR_DID"],
        "optionalVars": { "ACCEPT": ["didcomm/v2"] },
        "defaults": { "preRotationCount": 2 },
        "document": {
          "id": "{DID}",
          "verificationMethod": [
            {
              "id": "{DID}#{SIGNING_KEY_MB}",
              "type": "Multikey",
              "controller": "{DID}",
              "publicKeyMultibase": "{SIGNING_KEY_MB}"
            }
          ],
          "service": [
            {
              "id": "{DID}#didcomm",
              "type": "DIDCommMessaging",
              "serviceEndpoint": { "uri": "{MEDIATOR_DID}", "accept": "{ACCEPT}" }
            }
          ]
        },
        "scope": { "type": "global" },
        "createdAt": "2026-07-29T09:00:01Z",
        "updatedAt": "2026-07-29T09:00:01Z",
        "createdBy": "did:web:admin.example"
      }
    ]
  }
}
```

## Security & Privacy

**Scope selection is authorization, not filtering.** The `contextId` field selects which scope is read, and the VTA authorizes against it server-side: the global scope is open to any authenticated caller, a context scope only to callers with access to that context. A caller cannot enumerate a context's templates by guessing its id — lack of access yields `permissionDenied`, the same as for any other context operation.

**Attributed read, proportionate proof.** Listing templates discloses only non-secret provisioning metadata, so the producer `proof` is **RECOMMENDED** rather than REQUIRED: the transport session already authorizes the read, and the proof's value here is a transport-independent identity for the VTA's audit trail. Deployments that require attributable reads SHOULD reject unproven requests as a matter of local policy.

**Templates are shapes, not secrets.** A template contains only placeholder tokens and public document structure — never key material. The VTA mints all keys at render time; a template never carries a private key. Even so, the optional `ext` extension (see [SPEC.md §4.5.1](/SPEC.md#451-the-ext-extension-member)) is signed alongside the rest of the payload when a proof is present, so producers **MUST NOT** place data in `ext` they would not be comfortable signing.

### Data carried

The response carries stored templates — placeholder tokens and public document
structure, never key material.

The `keys` block makes a read **a disclosure of cryptographic posture**: the
response says, for every template in scope, whether the DIDs minted from it are
classical or post-quantum. A reader who can list templates learns the shape of
the deployment's migration, which is a more concentrated view than resolving DID
documents one at a time. The authorization gate is therefore the whole of the
protection here; there is no minimisation available in the payload, because a
template with its `keys` block elided would not be a usable answer.

### Correlation

The recipient learns which operator is reading and when. A poll correlates to one
operator by `issuer` and publishes its cadence to anyone watching the channel;
request and response correlate by `threadId`.

The returned provenance — creator DID and timestamps — correlates each template to
the operator who wrote it, so a read discloses not only the current shape but who
shaped it.

### Retention

Caller-side. A consumer **SHOULD** treat a fetched template as a cache of the
recipient's record rather than a copy of record, and **SHOULD NOT** persist it
beyond the operation that needed it — a stale template read back later describes
a shape the VTA may no longer mint, and acting on one is how a caller provisions
against a configuration that no longer exists.

### Consent/purpose

An administrative read by an operator the ACL already authorizes, scoped to the
templates that operator may see. **No subject data is involved and no consent
ceremony applies.** The purpose is bounded by the same scope as the write: a
context administrator sees that context's templates, not the global scope.
