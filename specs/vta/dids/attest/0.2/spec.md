---
slug: vta/dids/attest
version: "0.2"
extends: "0.1"
title: "VTA DIDs — Attest"
summary: "A caller entitled to a key-role identity's seal obtains an attestation artefact — a credential or a status list — signed as that identity by its VTA, with every active attestation key as a proof set, parsed, constrained and recorded by the VTA."
status: draft
targetFrameworkVersion: "0.7.0"
category: key-management
keywords:
  - vta
  - did
  - key roles
  - attestation
  - verifiable-credentials
  - status list
  - proof set
  - data-integrity
  - post-quantum
  - issuance
parties:
  - role: Caller (the node or operator issuing as the identity)
    requirement: REQUIRED
    member: issuer
  - role: VTA
    requirement: REQUIRED
    member: recipient
proofRequirement:
  request: REQUIRED
  response: RECOMMENDED
  rationale: >-
    The request asks the VTA to exercise an identity's attestation keys, and what it returns is
    a credential or status list every relying party accepts as that identity's own decision
    without ever seeing this exchange. The VTA records the signing against the caller
    (VTI-VTA-006), so it must be able to attribute the request to a specific caller independently
    of the transport; where the transport does not authenticate the caller, the proof is the
    only thing standing between the seal and anyone who can reach the VTA.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: >-
    Signing acts with the identity's authority and produces evidence that outlives the
    exchange. A request that cannot be placed in an acceptance window could be re-presented to
    obtain the same artefact signed again, after the caller's authority has been withdrawn; SPEC §7.2
    item 11 can only absorb a duplicate inside a bounded window.
sideEffects:
  level: mutating
  rationale: >-
    The VTA appends to its record of what it signed (VTI-VTA-006) an entry naming the caller,
    the identity, the artefact's kind, identifier and validity, and the keys that signed it. That
    record is what a later revocation or raise counts to report the status lists to re-sign and
    the artefacts to re-issue (VTI-KEY-133). No key, identity or document changes, and the proof
    set cannot be withdrawn once returned.
consequences:
  - "Every relying party will read the signed artefact as this identity's own decision, without contacting it or its VTA."
  - "A signed status list changes the status every holder of the identity's credentials is judged by."
subjectPath: /did
exposure:
  discloses: none
  ingests: personal
  actsAsSubject: true
  rationale: >-
    The VTA exercises the identity's attestation keys, producing proofs every verifier reads as
    the identity's own assertion: a credential it issued, or the status it gives its
    credentials. Nothing is disclosed to the caller beyond the proofs over the document it sent.
    What the request carries in is the whole artefact, and the artefacts this task exists for
    are credentials about people — a membership credential names its member and whatever the
    community asserts about them — so the request is declared as carrying personal data.
retention:
  class: durable
  rationale: >-
    The VTA keeps, for as long as the artefact can be in force, a record of what it signed: the
    caller, the authority, the identity, the kind, the artefact's `id`, `type` and validity, a
    digest of the signed content, and the verification methods and cryptosuites. That is the
    record VTI-VTA-006 requires and VTI-KEY-133 re-issuance is counted from. The document
    itself is not kept, so the record never becomes a second store of every credential the
    identity issued.
maxDocumentBytes:
  request: 131072
  response: 262144
  rationale: >-
    The largest artefact this task carries is a status list credential. A bitstring status list
    of the recommended minimum size (131,072 entries, 16 KiB) whose bits do not compress
    encodes to about 22 KiB; 128 KiB leaves room for longer lists and for credentials with many
    claims, without inviting the VTA to sign bulk content. The response carries the document
    again with its proof set: an `mldsa87-jcs-2024` proof is about 6.6 KB, an
    `mldsa65-jcs-2024` one about 4.8 KB, an `mldsa44-jcs-2024` one about 3.6 KB, and an
    `eddsa-jcs-2022` or `ecdsa-jcs-2019` one about 0.3 KB, each repeating the document's
    `@context`. Twice the request covers a set of every cryptosuite this version defines.
errorCodes:
  - code: "vta/dids:notFound"
    meaning: "No such identity is held by this VTA, or the caller cannot reach it. See [conventions §17](../../_shared/0.4/CONVENTIONS.md#17-family-error-codes)."
    retryable: false
  - code: "vta/dids:notKeyRoleIdentity"
    meaning: "The identity is at key assurance level 1: it has no `attestation` role, and this task does not sign as it. See [conventions §3.1](../../_shared/0.4/CONVENTIONS.md#31-only-key-role-identities)."
    retryable: false
  - code: "vta/dids/attest:notAttestationArtefact"
    meaning: "The document does not parse as an attestation artefact of the stated `kind`: it is not a verifiable credential (`notCredential`), its `type` does not match `kind` (`kindMismatch`), or it holds a value RFC 8785 cannot serialise without changing it (`notCanonicalizable`)."
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      required: [reason]
      properties:
        reason:
          type: string
          enum: [notCredential, kindMismatch, notCanonicalizable]
  - code: "vta/dids/attest:issuerMismatch"
    meaning: "The document's `issuer` (or `issuer.id`) is absent or names a DID other than `did`. The VTA signs an artefact only as the identity the artefact itself names as its issuer."
    retryable: false
  - code: "vta/dids/attest:proofPresent"
    meaning: "The document already carries a `proof` member. This task makes an artefact's whole proof set; it neither adds to an existing proof nor strips one."
    retryable: false
  - code: "vta/dids/attest:noAttestationKey"
    meaning: "The identity has no active key bound to `attestation`, so it issues no attestation artefacts."
    retryable: false
  - code: "vta/dids/attest:keyUnavailable"
    meaning: "An active `attestation` key of the identity cannot sign now — the VTA holds no custodian record for it, or cannot use its algorithm. The VTA refuses the whole request rather than return a proof set without that key's proof."
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      required: [verificationMethod]
      properties:
        verificationMethod:
          type: string
uncheckedRules:
  - member: "/properties/document"
    rule: "The document is a W3C Verifiable Credentials Data Model v2.0 credential (first `@context` entry `https://www.w3.org/ns/credentials/v2`) whose `type` includes `VerifiableCredential`, whose `issuer` (or `issuer.id`) is `did`, which carries no `proof`, and whose `type` includes `BitstringStatusListCredential` exactly when `kind` is `statusList`."
    source: "vta/dids/attest 0.1, Parsing"
related:
  - vta/dids/keys/list
  - vta/dids/keys/revoke
  - vta/dids/upgrade
  - vta/credentials/issue
  - keys/sign-document
  - trust-task-next-step
---

## Abstract

**VTA DIDs — Attest** is how a key-role identity's attestation artefacts are signed. A caller
names an identity its VTA holds and sends an unsigned artefact — a credential, or a status list
— with the kind it says the artefact is. The VTA parses the document as an artefact of that
kind issued by that identity, refuses anything else, signs it with **every** active key bound to
the identity's `attestation` role, each under the cryptosuite its algorithm decides, attaches
the proofs as a proof set, records what it signed and for whom, and returns the signed artefact.

It exists because the VTI specification puts an identity's seal where the network cannot reach
it. At key assurance level 2 and 3 the `attestation` keys of a VTA's own identity and of every
VTC and VTN provisioned on it are held by the VTA alone (VTI-VTA-008, VTI-KEY-110), and the
VTA signs with them only material it has parsed as an attestation artefact of that identity,
requested under a capability that gates exactly that (VTI-VTA-009). A community's service
process therefore never holds its key: it obtains each credential and status list by asking
(VTI-KEY-111). This task is that request. Three properties make it a constrained operation and
not a signing oracle:

- **The VTA parses what it signs.** The document must be a verifiable credential of the stated
  kind, issued by the named identity, carrying no proof. A Trust Task document, a JWS payload,
  an arbitrary JSON object or octets are refused, so an attestation key signs nothing but
  attestation artefacts (VTI-VTA-009).
- **The VTA chooses the keys and builds the bytes.** The caller names no key and no
  cryptosuite. The set is every active `attestation` key, so a caller cannot obtain an artefact
  without its post-quantum proof — the artefact every VTI-KEY-222 verifier would refuse — and
  cannot obtain a single proof to strip from a set.
- **The VTA records it.** Every artefact signed is recorded against the caller and the
  authority it was signed under (VTI-VTA-006), which is also what a later revocation counts to
  say what must be re-signed and re-issued (VTI-KEY-133).

[`keys/sign-document`](../../../../keys/sign-document/0.5/spec.md) cannot stand in. It signs
with one named key, makes a document's only proof and never a proof set, and accepts any
document that names its signer; a VTA's gate refuses it a key bound to `attestation`. The
general oracle, [`keys/sign`](../../../../keys/sign/0.3/spec.md), frames what it signs under the
VTA's own domain tag precisely so that nothing it signs verifies as a credential proof.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets
framework version 0.6.0 and may change without a version bump while it remains a draft
([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

## Changes from 0.1

- `Did` admits up to 8,192 characters (was 4,096), so a party identified by a post-quantum `did:peer:2` (Ed25519, X25519, ML-DSA-87, ML-KEM-1024 and X-Wing keys with DIDComm and TSP services, about 7,740 characters) fits: the bound the registry sets for every DID member.
- `verificationMethod`, a DID URL, admits up to 16,384 characters (was 8,192): a DID of up to 8,192 characters and its fragment.
- `targetFrameworkVersion` is 0.7.0 (was 0.6.0).
- Nothing else changes. A larger maximum only loosens a bound, so every 0.1 document is a 0.2 document and this version declares `extends: "0.1"`.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**,
**RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in
[BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all
capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements)
in addition to the requirements stated here. The [key-role conventions](../../_shared/0.4/CONVENTIONS.md)
are part of this specification where it cites them. This task is a key-role task for the
purposes of their §3.1 (it refuses a level-1 identity) and §17 (it declares the family codes it
can reach); it changes no key and no identity, so §6 (approval of key changes) and the rows of §7
do not govern it — its authority is stated under [Authorization](#authorization).

Two statements belong in the conventions and are made here until their next version, because
this version is published and a task adds to a shared component in that component's next
version rather than in place:

- **It extends §12.** The audit vocabulary gains the action `did.attest`, appended for every
  request to this task, refusals included ([Recording](#recording)).
- **It is outside §7.** §7's table and its bar on granting key-role operations to an
  `initiator`, `application` or `reader` role or to a service acting under its own authority
  govern the operations that change keys. This task changes none, is in no row, and is granted as
  [Authorization](#authorization) states — to an `initiator` or `application` entry among
  others, which are its intended holders. A reader of §7 alone **MUST NOT** read it as refusing
  this task's grants.

A conforming **consumer** (the VTA) **MUST**:

1. Resolve `did` to a key-role identity it holds whose context the caller can reach, and refuse
   otherwise: `vta/dids:notFound` where it holds no such identity or the caller cannot reach
   it, `vta/dids:notKeyRoleIdentity` where the identity is at level 1.
2. Establish the caller's authority as [Authorization](#authorization) states before parsing
   the document, and refuse with `permissionDenied` a caller that can reach the identity but
   does not hold the capability for it, or whose authority does not cover the artefact.
3. Parse `document` as [Parsing](#parsing) requires and refuse what fails it, with the code that
   section names, before any key is touched.
4. Sign with every key [Which keys sign](#which-keys-sign) selects, as [The proof set](#the-proof-set)
   requires, and refuse the request as a whole — `vta/dids/attest:noAttestationKey` or
   `vta/dids/attest:keyUnavailable` — rather than return a set missing any of them.
5. Record the signing as [Recording](#recording) requires, durably, **before** returning the
   signed artefact; where the record cannot be written, return no artefact and answer
   `taskFailed`.
6. Return `document` with every member exactly as the caller sent it and `proof` added, and
   nothing else changed.

A conforming **producer** (the caller) **MUST** treat the returned document as the artefact to
deliver or publish, unchanged, and **MUST NOT** add, remove or reorder proofs in it.

### The VTA's own identity

The rules of this task apply to **every** attestation artefact a VTA signs with an `attestation`
key, whichever task leads to it. A VTA that issues an artefact as its own identity, or as an
identity it holds, as the effect of another task — a credential it mints under
[`vta/credentials/issue`](../../../credentials/issue/0.3/spec.md), or the authorization
credential it issues when it provisions an integration — **MUST** parse, sign, and record that
artefact exactly as it would a `vta/dids/attest` request for the same identity and document,
from the caller of the originating task, and refuse it on the same grounds.

In particular, the caller of the originating task **MUST** itself hold `sign-attestation` for
the identity, as [Authorization](#authorization) states — for the agent's own identity, by
unrestricted act scope or by a grant qualified by that DID and written under unrestricted act
authority. The originating task's own authority never substitutes for it: an entry permitted to
call `vta/credentials/issue`, or to provision an integration, that does not hold
`sign-attestation` for the identity is refused with `permissionDenied`, and no artefact is
signed. The record names both the originating task and the capability the caller held.

One consequence an implementer must not miss: **provisioning an integration at level 2 or 3.**
The authorization credential a VTA issues when it provisions an integration is an attestation
artefact of the agent's own identity. Once that identity has an active `attestation` key,
provisioning therefore requires `sign-attestation` for the agent's own DID — unrestricted act
scope, or a grant qualified by that DID and written under unrestricted act authority. A context
administrator, including an ephemeral bootstrap DID enrolled as one, cannot provision an
integration while the agent's own identity is at level 2 or 3; the request is refused with
`permissionDenied`. At level 1 the agent's identity has no `attestation` role and this task does
not apply (VTI-KEY-195), so provisioning is authorized as before.

There is no other path by which an
`attestation` key signs (VTI-VTA-009): an internal shortcut that skipped the parse or the record
would be the unconstrained signer this task exists to rule out.

### A hold is a next step

Where the VTA's policy holds a request for an approval, a consent decision or a step-up, it
answers with [`trust-task-next-step`](../../../../trust-task-next-step/0.1/spec.md) as
[SPEC §8.6](/SPEC.md#86-reserved-response-type-slugs) requires, never with an error code.
Declining the approval is a refusal, answered `permissionDenied` when the request is next sent.
Whether a hold applies is the VTA's policy; this specification states none.

### A repeated request

A request whose Trust Task document `id` the VTA has already accepted is a duplicate under
[SPEC §7.2](/SPEC.md#72-consumer-requirements) item 11. A new request for the same artefact is
not a duplicate: the VTA signs it again, with a new `created`, and records it again. Signing is
not a state the VTA holds, so there is nothing for a second request to find already done.

## Authorization

The authority this task assumes is **the capability to sign attestation artefacts for the named
identity** — `sign-attestation` in the VTI specification's capability registry (Appendix C.2) —
on the caller's entry in the VTA's access-control list. An entry holds it in one of two ways:

- **By the `administrator` role**, for the identities within the entry's act scope: an
  administrator whose act scope reaches the context a VTC's or VTN's identity belongs to holds
  it for that identity without a separate grant. For the VTA's own identity it is implied only
  by unrestricted act scope.
- **By an explicit grant**, for an `initiator` or `application` entry only, qualified by the
  identity's DID as its resource (VTI-ACL-035, VTI-ACL-111) and covering that identity alone. A
  qualified grant does not make the identity reachable: the grantee's act scope must also reach the
  context the identity belongs to, and otherwise the request is answered `vta/dids:notFound`
  (Conformance item 1). Appendix C.2 places the capability in the `initiator` and `application`
  roles' ceilings on that condition, implied by neither, and in no other role's ceiling but
  `administrator`'s, which implies it and carries no qualified grant.

Which grants may be written, and what happens to them when the grantee's entry changes, is the
VTI specification's, not this task's: VTI-ACL-111 and Appendix C.2 refuse an unqualified grant, a
grant to a `reader`, `monitor` or `administrator` entry, and a change of role that would leave a
grant on one of those, and keep a grant across a change between `initiator` and `application`;
VTI-ACL-112 refuses a grant whose writer does not itself hold `sign-attestation` for the identity,
and a write of the grantee's entry by another party that does not hold it for every grant the
resulting entry carries, and says which party a grant the write states anew takes as its writer.
A VTA enforces those when the grant or the entry is written. This task checks, at each use, what
those writes cannot fix in advance.

**At each use, a grant is bounded by its writer** (VTI-ACL-112, VTI-ACL-071). The writer is the
entry that wrote the grant, followed through that entry's rotation and through a hand-off
rollover (VTI-ACL-054 – VTI-ACL-056). A rotation moves the same entry to a new subject, so the
grant is judged by that entry under its new subject; a rollover writes a successor entry, so the
grant is judged by the successor, within the authority recorded with the hand-off (VTI-ACL-055).
Neither makes a grant lapse by itself. A VTA **MUST NOT** honour an explicit grant whose writing
entry, so followed, is no longer live or no longer holds `sign-attestation` for the identity the
grant names, and **MUST** check this at each use, not only when the grant is written. The check
follows the writing entry, never its subject: a grant whose writing entry has expired, or has been
removed for any reason other than a rotation or a hand-off rollover, is never honoured again, even
if the same subject is later enrolled or granted anew; and a grant with no stored writing entry, an
offline writer's included, is never honoured (VTI-ACL-112).

For the agent's own identity, an explicit grant confers `sign-attestation` only when it is
qualified by that DID (VTI-ACL-035) and its writer is a stored entry with unrestricted act
authority (VTI-ACL-112); an unqualified grant never covers the agent's own identity. A VTA
**MUST** refuse, when it is written, a grant for its own identity whose writer is not a stored
entry with unrestricted act authority, and **MUST NOT** honour one whose writer, followed as
above, no longer has unrestricted act authority, whenever it was written; this is checked at
each use with the writer's `sign-attestation` and live entry. Without it, a context
administrator who cannot use the agent's seal could hand it to an `initiator` or `application`
entry of its own making, and VTI-ACL-037 would not stop it: the administrator holds the
capability by role within its scope, so the
grant reads as no wider than its own.

A VTA reads act scope through the entry's stated act scope, never by inferring it from the shape
of its context list. A VTA **MAY** narrow either kind of authority
further — to one `kind`, to credential `type` values, to subjects — and refuses an artefact
outside it with `permissionDenied` (VTI-VTA-005: the subject and audience are within what the
requesting entry authorizes).

- It is a **constrained** signing capability (VTI-VTA-007). A grant of the general `sign`
  capability, of `sign-trust-task` or of any other signing capability **MUST NOT** satisfy this
  task, and a grant of this capability **MUST NOT** satisfy any of theirs.
- Its typical explicit holder is **a node's service process** — a VTC or VTN signing its
  credentials and status lists through its VTA (VTI-KEY-111) — acting under its own authority.
  That is the point of the capability: what a compromised service process gains is a caller of
  this task, bounded and recorded, never the key.
- **How this reconciles with [conventions §7](../../_shared/0.4/CONVENTIONS.md#7-authorization).**
  §7's `attestation` column requires `super-admin` to add, rotate or retire an `attestation`
  key, and bars granting key-role operations to an `initiator`, `application` or `reader` role
  or to a service under its own authority. Both govern **changing** an identity's seal: which keys it is, and so what every
  relying party will accept. This task **uses** the seal as it stands, through a parse and a
  record, and changes no key; §7 lists it in no row. So a context administrator who may not
  replace a community's attestation key may still cause it to sign that community's
  credentials, and a service process may be granted this capability and no key-role operation.
  Using the seal never confers changing it, and §7's cells are unaffected.
- The proof on the request establishes who the caller is; it is not the authority
  ([SPEC §7.2](/SPEC.md#72-consumer-requirements) item 10). The proofs the VTA makes are not
  authority either: they are what the capability entitles the caller to obtain.
- A caller that cannot reach the identity's context is answered `vta/dids:notFound`, never
  `permissionDenied`, so the refusal does not confirm the VTA holds the identity.

## Definitions

- **Attestation artefact** — as the VTI specification defines it (VTI-KEY-080, VTI-KEY-082): a
  membership, role or endorsement credential, a grant of vetting or endorsing standing, a
  status list credential, any other verifiable credential the node issues, and anything else
  that asserts to a party other than its immediate recipient a decision about a subject's
  membership, standing, authority or status.
- **Active attestation key** — a key of the identity in the `attestation` role whose state is
  `active` ([conventions §8](../../_shared/0.4/CONVENTIONS.md#8-key-states)), listed under
  `assertionMethod` and `keyRoles.attestation` in the identity's current document.
- **Proof set** — a set of Data Integrity proofs over the same document, each made independently
  over the document without `proof`, carried as the array value of `proof`
  ([VC Data Integrity](https://www.w3.org/TR/vc-data-integrity/), *Proof Sets*).

## Parsing

The VTA parses `document` as an attestation artefact of `kind` issued by `did`. It **MUST**
refuse, in this order of checks, a document:

1. that is not a verifiable credential of the W3C Verifiable Credentials Data Model v2.0 — its
  `@context` is not an array whose first entry is `https://www.w3.org/ns/credentials/v2`, or its
  `type` is not an array including `VerifiableCredential` — with `vta/dids/attest:notAttestationArtefact`, reason
  `notCredential`;
2. whose `type` includes `BitstringStatusListCredential` when `kind` is `credential`, or does not
  include it, or whose `credentialSubject.type` is not `BitstringStatusList`, when `kind` is
  `statusList` — with `notAttestationArtefact`, reason `kindMismatch`;
3. that carries a `proof` member — with `vta/dids/attest:proofPresent`;
4. whose `issuer` (a DID, or an object whose `id` is a DID) is absent or is not exactly `did` —
  with `vta/dids/attest:issuerMismatch`;
5. that RFC 8785 cannot serialise without changing it, such as a number outside IEEE 754 double
  precision or a lone surrogate — with `notAttestationArtefact`, reason `notCanonicalizable`.

Version 0.1 admits v2.0 credentials only, because the rest of this specification relies on
v2.0's vocabulary: [Recording](#recording) reads `validFrom` and `validUntil`, and
`BitstringStatusListCredential` is defined for v2.0. A credential of an earlier version of the
data model (`https://www.w3.org/2018/credentials/v1`, with `issuanceDate` and
`expirationDate`) is refused with reason `notCredential`; a later version of this task may admit
one with its own recording rules.

The VTA **MUST NOT** repair a document: it adds no member, fills no default, and rewrites no
value, because every member is signed as given. It **MAY** apply further checks of its own —
that a status list's `validUntil` is within its policy, that a credential names a subject — and
refuses what fails them with `permissionDenied`.

Version 0.1 admits verifiable credentials only. An attestation artefact that is not a
credential (VTI-KEY-082) cannot be signed through it; a later version may admit such an artefact
by a kind of its own, with its own parsing rules. A VTA **MUST NOT** sign one with an
`attestation` key by any other path in the meantime.

## Which keys sign

The VTA signs with **every** active attestation key of the identity at the moment it signs,
and with no other key:

- A key `staged` by a rotation, not yet switched in, does not sign; nor does a predecessor in
  its overlap after the successor activated, which signs nothing new
  ([conventions §10.3](../../_shared/0.4/CONVENTIONS.md#103-by-role)). A `retired` or `revoked`
  key never signs.
- A key bound to any other role — `operational`, `update`, `messaging`, `authenticator` —
  never signs an attestation artefact (VTI-KEY-080, VTI-VTA-009), whatever relationships it is
  listed in.
- Two active keys of one algorithm — a key added with `keys/add` beside one of the same
  algorithm — both sign. VTI-KEY-103 describes a set of keys of different algorithms; a set
  with two proofs of one suite is still a set every proof of which must verify (VTI-KEY-102),
  and a VTA **MAY** instead refuse to add a second active key of an algorithm already in the
  role.
- Where the identity has no active attestation key, the VTA refuses with
  `vta/dids/attest:noAttestationKey`.
- Where the VTA cannot sign with one of them — it holds no custodian record for it, or cannot
  use its algorithm — it refuses the whole request with `vta/dids/attest:keyUnavailable`, naming
  the verification method. It **MUST NOT** return a set without that key's proof: a VTI-KEY-222
  verifier able to check the missing proof would refuse the artefact as stripped, and a verifier
  unable to would accept a weaker artefact than the identity publishes.

## The proof set

For each key, the VTA builds a W3C `DataIntegrityProof`:

| Key type | `cryptosuite` | `proofValue` |
|---|---|---|
| `ed25519` | [`eddsa-jcs-2022`](https://www.w3.org/TR/vc-di-eddsa/#eddsa-jcs-2022) | base58btc (`z`) |
| `p256` | [`ecdsa-jcs-2019`](https://www.w3.org/TR/vc-di-ecdsa/#ecdsa-jcs-2019) | base58btc (`z`) |
| `mldsa44` | [`mldsa44-jcs-2024`](https://w3c.github.io/vc-di-quantum-resistant/#MLDSA_Cryptosuites) | base64url without padding (`u`) |
| `mldsa65` | [`mldsa65-jcs-2024`](https://w3c.github.io/vc-di-quantum-resistant/#MLDSA_Cryptosuites) | base64url without padding (`u`) |
| `mldsa87` | `mldsa87-jcs-2024`, as [`keys/sign-document/0.5`](../../../../keys/sign-document/0.5/spec.md#cryptosuite) pins it | base58btc (`z`) |

`mldsa44-jcs-2024` is the suite the Trust Tasks framework pins
([SPEC §4.7.1](/SPEC.md#471-cryptosuites)); `mldsa65-jcs-2024` is the W3C draft's; and
`mldsa87-jcs-2024` follows the draft's pattern but is not defined by it, as
[conventions §2.2](../../_shared/0.4/CONVENTIONS.md#22-algorithms-by-role) records. No RDFC suite
is used: this task canonicalises with RFC 8785 only.

Every proof in the set:

1. has `proofPurpose` `assertionMethod`, and the key's verification method in the identity's
   current document as `verificationMethod`;
2. has the same `created`, the VTA's clock at signing in whole seconds, returned as `created` in
   the response;
3. copies the document's `@context` into its proof configuration, as each of these cryptosuites
   requires when the document has one;
4. is made over the document **without** `proof`, independently of every other proof: the set
   is a set, not a chain, and no proof carries `previousProof`; and
5. carries no `challenge` or `domain`: an attestation artefact is addressed to every relying
   party, not to one verifier.

The VTA attaches the proofs as `proof`: a single proof object where the identity has one active
attestation key, and an array of the proofs, in the order of `keyRoles.attestation`, where it
has more. A verifier **MUST NOT** depend on the order; each proof is evaluated on its own, and
the set is accepted only as VTI-KEY-102 and VTI-KEY-222 allow.

## Recording

Before returning the artefact, the VTA **MUST** durably record (VTI-VTA-006):

- the caller and the authority the request was performed under — the access-control entry, and
  whether the capability was held by role or by an explicit grant; for an artefact issued as the effect of another task, that task's Type URI and
  document `id`;
- `did` and `kind`;
- the artefact's `id` where it has one, its `type`, and its `validFrom` and `validUntil` where
  present;
- a digest of the canonical form of the document without `proof`;
- `created`, and the verification method and cryptosuite of every proof.

The record **MUST NOT** contain the document, any claim from it beyond those members, or any
key material. It **MUST** be kept for at least as long as the artefact can be in force: it is
what a revocation of an attestation key, or a raise that retires or revokes one, counts to
report the status lists to re-sign and the artefacts to re-issue
([conventions §9.6](../../_shared/0.4/CONVENTIONS.md#96-re-issuance-after-an-attestation-key-compromise),
VTI-KEY-133).

The VTA **MUST** also append an audit row
([`audit/_shared/0.1`](../../../../audit/_shared/0.1/audit.schema.json) `AuditEnvelope`) with
`action` `did.attest` for every request, **including refusals**, with the refusal code in
`detail`. A refused attestation request is one of the rows an incident review reads first.

## Request

The caller sends the identity, the kind and the unsigned document. The payload schema is the
top-level schema in [`payload.schema.json`](payload.schema.json).

### A community's service process obtains a membership credential

```json
{
  "id": "urn:uuid:5a1e0c3b-0000-4000-8000-000000000001",
  "type": "https://trusttasks.org/spec/vta/dids/attest/0.2",
  "issuer": "did:webvh:QmVtcScid:vtc.example",
  "recipient": "did:webvh:QmVtaScid:vta.example",
  "issuedAt": "2026-12-15T09:00:00Z",
  "payload": {
    "did": "did:webvh:QmVtcScid:vtc.example",
    "kind": "credential",
    "document": {
      "@context": ["https://www.w3.org/ns/credentials/v2"],
      "id": "urn:uuid:7c2d4e6f-0000-4000-8000-0000000000aa",
      "type": ["VerifiableCredential", "MembershipCredential"],
      "issuer": "did:webvh:QmVtcScid:vtc.example",
      "validFrom": "2026-12-15T09:00:00Z",
      "validUntil": "2027-12-15T09:00:00Z",
      "credentialSubject": { "id": "did:key:z6MkMember", "memberOf": "did:webvh:QmVtcScid:vtc.example" },
      "credentialStatus": {
        "id": "https://vtc.example/status/1#94567",
        "type": "BitstringStatusListEntry",
        "statusPurpose": "revocation",
        "statusListIndex": "94567",
        "statusListCredential": "https://vtc.example/status/1"
      }
    }
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-12-15T09:00:00Z",
    "verificationMethod": "did:webvh:QmVtcScid:vtc.example#z6MkVtcOperational",
    "proofPurpose": "authentication",
    "proofValue": "z3FXQ..."
  }
}
```

The request is signed with the community's `operational` key, which its service process holds
(VTI-KEY-081, VTI-KEY-106). It asks for the community's seal and holds no part of it.

## Response

The VTA answers with the artefact signed by both of the community's active attestation keys,
Ed25519 and ML-DSA-44, as a proof set. The response schema is the sub-schema reachable via
`$anchor: "response"` in [`payload.schema.json`](payload.schema.json). Failures use
`trust-task-error`, not a `#response` document.

### The signed membership credential

```json
{
  "id": "urn:uuid:5a1e0c3b-0000-4000-8000-000000000002",
  "type": "https://trusttasks.org/spec/vta/dids/attest/0.2#response",
  "issuer": "did:webvh:QmVtaScid:vta.example",
  "recipient": "did:webvh:QmVtcScid:vtc.example",
  "issuedAt": "2026-12-15T09:00:01Z",
  "threadId": "urn:uuid:5a1e0c3b-0000-4000-8000-000000000001",
  "payload": {
    "did": "did:webvh:QmVtcScid:vtc.example",
    "kind": "credential",
    "created": "2026-12-15T09:00:01Z",
    "proofs": [
      { "verificationMethod": "did:webvh:QmVtcScid:vtc.example#z6MkVtcAttest", "cryptosuite": "eddsa-jcs-2022" },
      { "verificationMethod": "did:webvh:QmVtcScid:vtc.example#u7Q8VtcAttestPq", "cryptosuite": "mldsa44-jcs-2024" }
    ],
    "document": {
      "@context": ["https://www.w3.org/ns/credentials/v2"],
      "id": "urn:uuid:7c2d4e6f-0000-4000-8000-0000000000aa",
      "type": ["VerifiableCredential", "MembershipCredential"],
      "issuer": "did:webvh:QmVtcScid:vtc.example",
      "validFrom": "2026-12-15T09:00:00Z",
      "validUntil": "2027-12-15T09:00:00Z",
      "credentialSubject": { "id": "did:key:z6MkMember", "memberOf": "did:webvh:QmVtcScid:vtc.example" },
      "credentialStatus": {
        "id": "https://vtc.example/status/1#94567",
        "type": "BitstringStatusListEntry",
        "statusPurpose": "revocation",
        "statusListIndex": "94567",
        "statusListCredential": "https://vtc.example/status/1"
      },
      "proof": [
        {
          "@context": ["https://www.w3.org/ns/credentials/v2"],
          "type": "DataIntegrityProof",
          "cryptosuite": "eddsa-jcs-2022",
          "created": "2026-12-15T09:00:01Z",
          "verificationMethod": "did:webvh:QmVtcScid:vtc.example#z6MkVtcAttest",
          "proofPurpose": "assertionMethod",
          "proofValue": "z5Ab..."
        },
        {
          "@context": ["https://www.w3.org/ns/credentials/v2"],
          "type": "DataIntegrityProof",
          "cryptosuite": "mldsa44-jcs-2024",
          "created": "2026-12-15T09:00:01Z",
          "verificationMethod": "did:webvh:QmVtcScid:vtc.example#u7Q8VtcAttestPq",
          "proofPurpose": "assertionMethod",
          "proofValue": "uQm9..."
        }
      ]
    }
  }
}
```

(`proofValue`s abbreviated.)

### A request for a document of the wrong kind

The caller sent a status list credential as `kind: "credential"`:

```json
{
  "id": "urn:uuid:5a1e0c3b-0000-4000-8000-000000000004",
  "type": "https://trusttasks.org/spec/trust-task-error/0.6",
  "issuer": "did:webvh:QmVtaScid:vta.example",
  "recipient": "did:webvh:QmVtcScid:vtc.example",
  "issuedAt": "2026-12-15T09:05:00Z",
  "threadId": "urn:uuid:5a1e0c3b-0000-4000-8000-000000000003",
  "payload": {
    "code": "vta/dids/attest:notAttestationArtefact",
    "message": "The document's type includes BitstringStatusListCredential; send it as kind statusList.",
    "retryable": false,
    "details": { "reason": "kindMismatch" }
  }
}
```

## Security & Privacy

### Data carried

The request carries the whole unsigned artefact, which for a credential names its subject and
whatever the issuing community asserts about them; the response carries it back with the proof
set. That is unavoidable: the VTA cannot parse and constrain what it does not see (VTI-VTA-004).
A caller **MUST NOT** put in `ext` anything about the subject that is not in the artefact, and
the VTA keeps none of the document beyond the members [Recording](#recording) names. No key
material moves in either direction.

### Correlation

The VTA learns every artefact its callers issue under the identities it holds — who was
admitted, endorsed or suspended, and when. That is the point of the record, and it is why a
node's VTA is part of the node's trust boundary rather than an outside service. An observer of
the transport sees request timing and size, which track issuance; a status list's size changes
little as statuses change. Issuance timing is the node's to vary, for instance by batching.

### Retention

The VTA keeps the record of what it signed for as long as the artefact can be in force, because
a compromise of an attestation key obliges re-issuance of exactly those artefacts (VTI-KEY-133),
and keeps the audit row as its audit policy requires. The request document itself is evidence
of the caller's demand and is retained only as the audit row; the VTA **SHOULD NOT** keep the
artefact.

### Consent/purpose

The purpose is to let a node issue its attestation artefacts without holding the keys that sign
them. The artefact is used for nothing else: the VTA **MUST NOT** use the content it parses for
any purpose but deciding, signing and recording this request. Whether an issuance needs an
approval or a step-up is the VTA's policy, not this specification's; where it holds a request,
it says so with a next step.
