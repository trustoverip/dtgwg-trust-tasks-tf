---
slug: keys/export-secret
version: "0.5"
extends: "0.4"
title: "Keys Export Secret"
summary: "Release the private half of one named key to a caller entitled to it."
status: draft
targetFrameworkVersion: "0.6.0"
category: key-management
keywords: [keys, export, secret, custody, key-management]
parties:
  - role: "The party asking for the key material"
    requirement: REQUIRED
    member: issuer
  - role: "The custodian holding the key"
    requirement: REQUIRED
    member: recipient
proofRequirement:
  request: REQUIRED
  response: REQUIRED
  rationale: >-
    The request is the sole evidence of who asked for a private key, and RECOMMENDED
    would make an unsigned ask sufficient on a task whose answer is key material. The
    response is the custodian's own record of what it released, to whom and when — the
    only durable account of a secret leaving, and the thing an incident review reads.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: >-
    A request to release key material is exactly the document worth replaying, and one
    with no issuedAt cannot be placed in the bounded window SPEC §7.2 item 11 needs to
    absorb a duplicate. It is also what dates the release in the custodian's record.
sideEffects:
  level: none
  rationale: >-
    Reads existing key material and changes nothing: no key is created, rotated, revoked
    or re-derived, and a second identical request returns the same material. The
    consequence of this task is disclosure, which `exposure` carries — not mutation.
exposure:
  discloses: secret
  actsAsSubject: false
  ingests: metadata
  rationale: >-
    The response is a private key in the clear. Whatever receives one can act as that key
    until it is rotated. The request carries only an identifier.
retention:
  class: durable
  rationale: >-
    A caller asks for key material because it intends to hold and use it, so what it
    receives is durable by design rather than by omission. Naming the class is what makes
    the obligation concrete: durable custody of somebody else's secret, held to the
    standard the custodian holds its own.
errorCodes:
  - code: keys:notFound
    meaning: No key record on this custodian carries the named `keyId`.
    retryable: false
  - code: keys:invalidArgument
    meaning: The request is well-formed against the schema but names its key in two incompatible ways — a DID URL `keyId` together with `keyOwner`. See [category conventions](../../_shared/0.2/CONVENTIONS.md#1-family-error-codes).
    retryable: false
  - code: keys/export-secret:notExportable
    meaning: The key exists and the caller is entitled to it, but it is marked as not releasable. A refusal about the key rather than the caller — retrying with more authority does not change it, though a party with authority beyond the one that imposed the restriction can lift it first.
    retryable: false
  - code: keys/export-secret:neverExportable
    meaning: The key's private half is never released by this custodian under any circumstances or any authority — key material that exists only inside it, and is usable but not extractable. Distinct from notExportable, which names a decision that can be reversed; this one names a property that cannot.
    retryable: false
related:
  - keys/set-exportability
  - keys/show
  - keys/create
---

## Abstract

A custodian holds private keys and uses them on request — signing, key agreement — so
that the material never has to leave. Sometimes it does have to leave: an operator taking
a backup of one key, a service being handed the identity it will run as, a migration to a
different custodian. This task is that release, one key at a time.

It exists as its own specification because the alternative is worse in a specific way.
Where releasing a key is a side effect of some larger operation, there is no single point
at which the custodian decided to release it — nothing to refuse, nothing to record as one
act, and nothing for a policy about key custody to attach to. Naming the release makes it
a decision.

One key per request, deliberately. A batch form would make a hundred releases one
decision, and the whole value of this shape is that each one is its own.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.5.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

## Changes from 0.4

- `mlkem768x25519`, the hybrid `MLKEM768-X25519` key the Trust Spanning Protocol encrypts to (HPKE KEM `0x647a`), is accepted wherever a key type is: the shared definitions are pinned at [`keys/_shared/0.5`](../../_shared/0.5/key-record.schema.json), whose `KeyType` appends it, and whose conventions publish it as [§10](../../_shared/0.5/CONVENTIONS.md#10-mlkem768-x25519-trust-spanning-protocol-verification-methods) defines. Nothing else changes.
- `extends: "0.4"`: a consumer implementing 0.4 accepts 0.5 documents. `0.4` remains published.

## Changes from 0.3 to 0.4
- `mlkem768` and `mlkem1024` (ML-KEM-768 and ML-KEM-1024, US NIST FIPS 203) are accepted wherever a key type is: the shared definitions are pinned at [`keys/_shared/0.4`](../../_shared/0.4/key-record.schema.json), whose `KeyType` appends them. An ML-KEM key encapsulates and never signs. Nothing else changes.
- `extends: "0.3"`: a consumer implementing 0.3 accepts 0.4 documents. `0.3` remains published.

## Changes from 0.2 to 0.3

- `mldsa87` (ML-DSA-87, US NIST FIPS 204 security category 5) is accepted wherever a key type is: the shared definitions are pinned at [`keys/_shared/0.3`](../../_shared/0.3/key-record.schema.json), whose `KeyType` appends `mldsa87`. Nothing else changes.
- `extends: "0.2"`: a consumer implementing 0.2 accepts 0.3 documents. `0.2` remains published.

## Changes from 0.1 to 0.2
Free-standing key names are scoped to their owner ([category conventions §6](../../_shared/0.2/CONVENTIONS.md#6-key-identifier-scope)), and the custodian no longer tells a producer which keys it may not reach exist:

- Request **`keyOwner`** (optional DID) is added. Without it, a `keyId` that is not a DID URL resolves in the producer's own namespace and nowhere else; with it, in the named owner's. It grants nothing: the custodian decides whether the producer may act on the key it finds exactly as before. A DID URL `keyId` names its key on its own, and a request carrying both is refused with `keys:invalidArgument`.
- A key that exists but that this producer may not act on is answered **exactly** as a key that does not exist ([§6.4](../../_shared/0.2/CONVENTIONS.md#64-answering-a-name-the-producer-may-not-reach)). `permissionDenied` remains only for a producer that may not use this task at all, decided before any key is looked up.
- The shared `KeyRecord` is pinned at `_shared/0.2`, which adds `owner`.
- `keys/export-secret:neverExportable` is answered only for a key within the producer's reach. In `0.1` it was decided before the producer's standing, which let any producer learn that a key existed and what role it held.

Breaking on the wire — the meaning of a bare `keyId` changes — released as a `MINOR` increment under [§5.2](/SPEC.md#52-compatibility-rules)'s `draft` allowance. `0.1` remains published. This version does not declare `extends`: a consumer of `0.1` that ignored `keyOwner` would resolve the name in the wrong namespace, so `keyOwner` must never be silently dropped.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here, and the invariants in [the category conventions](../../_shared/0.2/CONVENTIONS.md).


**A DID URL `keyId` with `keyOwner`.** The custodian **MUST** refuse with `keys:invalidArgument` ([category conventions §1](../../_shared/0.2/CONVENTIONS.md#1-family-error-codes)) a request that carries a DID URL `keyId` together with `keyOwner` ([§6.3](../../_shared/0.2/CONVENTIONS.md#63-naming-a-key-in-a-request) item 3): a DID URL names its key on its own, so the request names no namespace to resolve it in. This is decided from the request alone, before any key is looked up, so the code says nothing about whether any key exists. Such a request never reaches the checks below: `keys/export-secret:neverExportable` and `keys/export-secret:notExportable` remain answers about a key resolved within the producer's reach, and a key the producer may not reach is still answered `keys:notFound`. `permissionDenied` remains only for a producer that may not export keys at all (see [Authorization](#authorization)). *(Added after first publication. [Category conventions §6.3](../../_shared/0.2/CONVENTIONS.md#63-naming-a-key-in-a-request) item 3 and the Changes from 0.1 to 0.2 already required this code, and [§1](../../_shared/0.2/CONVENTIONS.md#1-family-error-codes) requires a task that can reach it to declare it, which this version did not. No new refusal is introduced.)*

**Keys published in a DID's key role.** Where the custodian maintains a DID whose key roles are
governed by the [DID key-role conventions](../../../vta/dids/_shared/0.2/CONVENTIONS.md#55-exportability-and-backups),
a key in the `attestation` or `update` role is never exportable by any authority: it is generated
inside the custodian, not derived, and excluded from every backup (VTI-KEY-110, VTI-KEY-112,
VTI-KEY-113). The custodian **MUST** answer `keys/export-secret:neverExportable` for such a key, whatever the caller's authority, and **MUST** decide that from the key's role, independently of the caller's entitlement to export, so the answer reveals nothing about that entitlement. It decides it only for a key resolved within the producer's reach ([category conventions §6.3–6.4](../../_shared/0.2/CONVENTIONS.md#63-naming-a-key-in-a-request)): for any other, the answer is `keys:notFound`, so `neverExportable` cannot tell a producer that a key it cannot reach exists.

## Authorization

The authority is **standing over the key's scope**: the custodian has recorded this
producer as entitled to act on the scope the key belongs to. A producer that may not export
keys at all is refused with the framework's `permissionDenied`, decided before any key is looked up; one
that may, but not this key, receives `keys:notFound`, exactly as for a key that does not exist
([category conventions §6.4](../../_shared/0.2/CONVENTIONS.md#64-answering-a-name-the-producer-may-not-reach)).

Where that entitlement is expressed as a device capability, the registered value is
**`keyExport`** (`key-export` in the `0.1` casing) — see `Capability` in
[`device/_shared`](../../../device/_shared/0.2/device-binding.schema.json). It is
deliberately distinct from `sign`. A producer that may ask the custodian to *use* a key
loses that ability the moment its entitlement changes; a producer that has *taken* the key
keeps it after its authority is withdrawn. A custodian **MUST NOT** treat a grant of `sign`
as a grant of `keyExport`, and granting `keyExport` confers no other capability.

**Entitlement is necessary and not sufficient.** A conforming consumer applies two further
checks that no amount of authority satisfies:

- A key whose material is **never extractable** — generated inside the custodian and
  reproducible nowhere — is refused with `neverExportable`, to every caller including the
  most privileged. A custodian that made an exception for a sufficiently authorised caller
  would be describing a different key than the one it stored.
- A key marked **not releasable** (see [`keys/set-exportability`](../../set-exportability/0.2/spec.md))
  is refused with `notExportable`. That refusal is about the key, not the asker: a caller
  cannot satisfy it by presenting more authority, only by having the restriction lifted
  first — which is a separate act, deliberately harder than imposing it was.

Both are stated as consumer requirements rather than left to policy because the point of
each is that it holds *regardless* of policy. A conforming consumer **MUST** perform them
after establishing entitlement and before assembling a response.

Per [SPEC §7.2 item 10](/SPEC.md#72-consumer-requirements), verifying the `issuer`, the
transport identity or the `proof` establishes *who asked* and *that the request is
unaltered*; none of it establishes that this asker may hold this key.

## Definitions

**`keyId`** — the key to release. Chosen by the producer from what it can already see via
`keys/list` or `keys/show`. Custodian-scoped; there is no globally meaningful form.

**`keyType`** — what the key is for, from the shared enumeration: `ed25519` signs,
`x25519` performs key agreement and never signs, `p256` signs with ES256, and `mldsa44`,
`mldsa65` and `mldsa87` sign with ML-DSA (US NIST FIPS 204). An `mldsa87` private half is
its 32-byte seed under the multicodec `mldsa-87-priv-seed` (0x131c, registered with draft
status). `mlkem768` and `mlkem1024` perform key agreement with ML-KEM (US NIST FIPS 203)
and never sign; their private half is the expanded decapsulation key (2,400 and 3,168
bytes) under `mlkem-768-priv` (0x1314) or `mlkem-1024-priv` (0x1315), both registered with
draft status.

**`publicKeyMultibase`** — the public half. Chosen by the custodian, and returned so a
consumer can confirm the pair agrees before installing it.

**`privateKeyMultibase`** — the private half, multibase-encoded over multicodec-prefixed
bytes. The prefix identifies the material, so a consumer decodes by prefix rather than
trusting `keyType` alone: the two disagreeing is a custodian bug, and silently believing
the wrong one installs a key that will fail at its first use rather than here.

## Request

The producer is the party asking; the recipient is the custodian holding the key. The
payload names one key and carries nothing else — see the top-level schema in
[`payload.schema.json`](payload.schema.json).

### Asking for one key by identifier

```json
{
  "id": "urn:uuid:00000000-0000-4000-8000-000000000001",
  "type": "https://trusttasks.org/spec/keys/export-secret/0.5#request",
  "issuer": "did:example:operator",
  "recipient": "did:example:custodian",
  "issuedAt": "2026-01-01T00:00:00Z",
  "threadId": "urn:uuid:00000000-0000-4000-8000-0000000000ff",
  "payload": {
    "keyId": "did:example:issuer#key-0"
  }
}
```

## Response

The producer of the response is the recipient of the request. The payload is the key
material, reachable via `$anchor: "response"` in
[`payload.schema.json`](payload.schema.json). Failures use `trust-task-error` rather than
a `#response` document — including both refusals above, which are **not** empty successes.

A consumer **MUST NOT** answer a refused request with a response document carrying an
absent or empty `privateKeyMultibase`. A producer reading such a document has no way to
tell a withheld key from a released one, and the shape it would most likely take — an
empty string where a key belongs — is the shape most likely to be installed and used.

### The key material

```json
{
  "id": "urn:uuid:00000000-0000-4000-8000-000000000002",
  "type": "https://trusttasks.org/spec/keys/export-secret/0.5#response",
  "issuer": "did:example:custodian",
  "recipient": "did:example:operator",
  "issuedAt": "2026-01-01T00:00:01Z",
  "threadId": "urn:uuid:00000000-0000-4000-8000-0000000000ff",
  "payload": {
    "keyId": "did:example:issuer#key-0",
    "keyType": "ed25519",
    "publicKeyMultibase": "z6MkpTHR8VNsBxYAAWHut2Geadd9jSwuBV8xRoAnwWsdvktH",
    "privateKeyMultibase": "z3u2en7t5LR2WtQH5PfFqMqtVcSdd7ELrcFtnP63HKq4KLg"
  }
}
```

## Security & Privacy

### Data carried

The request carries an identifier. The response carries **a private key in the clear**,
which is the whole of this task's risk.

- The exchange **MUST** be carried over a channel confidential to the two parties and
  authenticating both. There is no minimisation available in the payload — a private key
  is either disclosed or it is not — so the protection is entirely in the carrier and in
  the checks above.
- A response **MUST NOT** be logged, cached in a shared store, or included in a diagnostic
  bundle. `privateKeyMultibase` is the member most likely to reach a log by accident,
  because it is a string in an otherwise routine-looking document.
- A producer **MUST NOT** put key material in `keyId` or `ext`.

### Correlation

The custodian learns which keys a party wants held outside it, and when. To an observer of
the channel, a sequence of these requests names the keys being extracted, in order —
which, for a custodian holding keys for several identities, is a map of which identities
are being moved or backed up. The `keyId` cannot be varied: it is the request. What a
producer can vary is *timing* and *batching* — exporting a set of keys in one burst
publishes the shape of that set more clearly than exporting them as each is needed.

### Retention

The consumer keeps the material for as long as it needs the key, and
`retention.class: durable` says so. Durable custody of somebody else's secret carries the
obligations the custodian's own storage carries: at-rest protection, no plaintext copies
outside it, and destruction when the key is rotated or the need ends. A consumer that
exported a key for a one-off migration **MUST** destroy its copy when the migration is
done rather than keep it against a future need.

The custodian **SHOULD** retain the request and response documents — without the key
material — as the record of what was released to whom and when. That record is why
`proofRequirement.response` is REQUIRED.

### Consent/purpose

The purpose is the one the producer asked for: holding or moving this key. Material
obtained here **MUST NOT** be re-disclosed — a consumer that has received a key is not
thereby a source of it for anything else, and re-export is the step that turns one
authorised release into an uncontrolled one. Descriptive only: per
[SPEC §7.3 item 13](/SPEC.md#73-specification-requirements) a specification **MUST NOT**
declare that consent, approval or a step-up is required before a custodian releases a key.
