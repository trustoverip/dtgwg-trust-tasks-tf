# DID key roles — conventions for the method-neutral vta/dids tasks (0.7)

**What 0.7 changes from [0.6](../0.6/CONVENTIONS.md).** `mlkem1024p384`, the hybrid
`MLKEM1024-P384` key that the JOSE algorithm `HPKE-10-KE` encrypts to, may be a `messaging`
key (§2.2), published in `keyAgreement` only as
[`keys/_shared/0.6` §11](../../../../keys/_shared/0.6/CONVENTIONS.md#11-mlkem1024-p384-json-web-key-verification-methods)
defines. [`key-roles.schema.json`](key-roles.schema.json) now takes `KeyType` and `KeyOrigin`
from [`keys/_shared/0.6`](../../../../keys/_shared/0.6/key-record.schema.json), whose
`KeyType` appends it; it is otherwise 0.5's. No posture mints the key and none counts it
(§21.2 item 4, §21.3); a replacement of a revoked one is another of the same type (§14
item 7). A VTA **MUST** refuse, rather than leave out, a key of this type in a request or
response of a task that still pins 0.5's `KeyType` (§14
item 9). `keys/add` 1.6, `keys/rotate`
1.5 and later, `keys/retire` 1.6, `keys/revoke` 1.6, `keys/list` 1.4, `recover` 1.6 and `upgrade` 1.6
reference this version; `create` and `update` keep their earlier references and neither names
or carries the key, while `posture/set` 1.1 keeps its 0.6 references and is refused for an identity
whose change would carry or retire one (§14 item 9). §22.7 keeps the key out of a role
another party holds until it can be delivered there. The method profiles stay in 0.5.

**Added to 0.7 since.** §22.8 says who may see a change that waits for a holder of record,
confirm a gate for it, and end it, with the `vta/dids/changes` tasks and
[`held-changes.schema.json`](held-changes.schema.json), and §22.9 how the holder may ask for a
rotation. §22.9 item 7, on a rotation that is ended before it is published, came later, with
`changes/request` and `changes/request/status` 0.2. §22.1 says how the key owner is
recorded and shown while the VTA runs, with [`owner/set`](../../owner/set/0.1/spec.md),
[`key-owner.schema.json`](key-owner.schema.json) and `vta/dids/get` 0.4; §22.11 how a request without a
preview is approved; and §22.8 takes `revoked` in `changes/advance` 0.4. `keys/rotate` 1.6 is the first
task that answers `waitingForHolder`. Nothing in 0.7 changes for keys only the VTA holds.

**What 0.6 changes from [0.5](../0.5/CONVENTIONS.md).** Keys held outside the VTA. A VTA
mints and custodies the keys of identities it does not operate — a mediator, a community
node, a witness, a registry — each of which holds working copies of its identity's
`operational` and `messaging` keys and is the party that signs and decrypts with them. 0.5
assumed the VTA was that party. 0.6 adds §22: each identity has one **key owner**, the
only party that publishes changes to its keys (VTI-KEY-226), and a **holder of record**
for keys delivered elsewhere (VTI-KEY-227); new keys reach the holder before they are
published (VTI-KEY-228); a held key is removed only after the holder holds its successor
and the cache horizon has passed (VTI-KEY-229); online revocation must leave the holder a
key in every role it empties, and the last key is revoked only offline (VTI-KEY-230); no
online change strands the VTA's own transport (VTI-KEY-231); and no entry leaves a
service advertising a capability its keys cannot serve (VTI-KEY-232). §3.5 item 2 now
retires replaced keys **with overlap**, resolving its contradiction with VTI-KEY-147 in
favour of overlap, and carries post-quantum key-agreement keys across a raise. §10.2
gains phase 0 (deliver and acknowledge). §10.3's `messaging` row names the holder.
§17 gains `vta/dids:heldElsewhere`, `vta/dids:wouldStrandTransport`,
`vta/dids:lastKeyOfRole`, `vta/dids:notOwner`, `vta/dids:holderNotConfirmed` and
`vta/dids:capabilityStranded`. §21.7 item 1 admits two entries where a holder holds a key
being retired. The four tasks whose changes can remove a held key move to this version
(upgrade 1.5, keys/retire 1.5, keys/revoke 1.5, posture/set 1.1); every other task keeps its
0.5 reference, and the schemas and method profiles stay in 0.5. The VTI requirements
cited here are proposed in [dtgwg-vti-spec#202](https://github.com/trustoverip/dtgwg-vti-spec/pull/202).
§8 also defines a `retiring` key's **hold** and its `holdUntil`. A `messaging` key a holder
of record holds stays `retiring` after the change that removes it, until that change's cache
horizon. During that time it goes to the holder alone, for decryption only, and a revoked
key gets no such exception. This was clarified in place. As first published, §8 called the
removed key `retired`, which contradicted §22.3 item 4's decryption hold.

**What 0.5 changes from [0.4](../0.4/CONVENTIONS.md).** An identity declares one
**cryptographic posture** — `classical`, `hybrid` or `pq` — and the VTA derives from it the
post-quantum keys the identity publishes, the document entries that advertise them and what
the identity refuses (§21). A new task, [`vta/dids/posture/set`](../../posture/set/1.0/spec.md),
moves an identity between postures in one change, and
[`vta/dids/create/1.6`](../../create/1.6/spec.md) takes the posture a new identity starts in.
`mlkem768x25519`, the hybrid `MLKEM768-X25519` key the Trust Spanning Protocol encrypts to,
joins the algorithms a `messaging` key may hold (§2.2), through
[`keys/_shared/0.5`](../../../../keys/_shared/0.5/key-record.schema.json)'s `KeyType`, which
[`key-roles.schema.json`](key-roles.schema.json) now references; it is published as
[`keys/_shared/0.5` §10](../../../../keys/_shared/0.5/CONVENTIONS.md#10-mlkem768-x25519-trust-spanning-protocol-verification-methods)
defines, and minted only for a posture (§21.3). §2.2 now states which ML-DSA suites a
published W3C draft defines. §17 gains `vta/dids:pqRequired`, `vta/dids:postureUnsupported`
and `vta/dids:ownIdentityClassical`. Every key-role task moves to this version together (the
list below); the three tasks of §20 keep their 0.2 references. Everything else is 0.4
unchanged.


**What 0.4 changes from [0.3](../0.3/CONVENTIONS.md).** `mlkem1024` and `mlkem768`
(ML-KEM-1024 and ML-KEM-768, US NIST FIPS 203) join `x25519` as the algorithms a
`messaging` key may hold (§2.2), through
[`keys/_shared/0.4`](../../../../keys/_shared/0.4/key-record.schema.json)'s `KeyType`, which
[`key-roles.schema.json`](key-roles.schema.json) now references. An ML-KEM key is
published as its family's conventions define
([`keys/_shared/0.4` §8](../../../../keys/_shared/0.4/CONVENTIONS.md#8-ml-kem-key-agreement-verification-methods)),
and a published ML-KEM key that fails to decode is an error, never a fallback to the
classical key. Nine of the key-role tasks move to this version (the list below).
[`keys/retire/1.2`](../../keys/retire/1.2/spec.md) and
[`keys/revoke/1.2`](../../keys/revoke/1.2/spec.md) keep their 0.3 references, so they cannot
name an ML-KEM key, and a VTA refuses one there (§14 item 6); `keys/retire/1.3` and
`keys/revoke/1.3` reference 0.4 and can. A compromised ML-KEM key's replacement is an
ML-KEM key of the same or a higher parameter set (§14 item 7). The three tasks of §20 keep
their 0.2 references. Everything else is 0.3 unchanged.

**What 0.3 changed from [0.2](../0.2/CONVENTIONS.md).** `mldsa87` (ML-DSA-87, US NIST
FIPS 204 security category 5) joins the algorithms a signing role may hold (§2.2), through
[`keys/_shared/0.3`](../../../../keys/_shared/0.3/key-record.schema.json)'s `KeyType`, which
[`key-roles.schema.json`](key-roles.schema.json) now references. An `mldsa87` key
signs JOSE (RFC 9964 registers the `ML-DSA-87` algorithm and the `AKP` JSON Web Key type)
and Data Integrity proofs under `mldsa87-jcs-2024`, an identifier the W3C Quantum-Resistant
Cryptosuites draft does not define. Trust Spanning Protocol binds ML-DSA-65 only. The key-role tasks move
to this version together (the list below); the three tasks of §20 keep their 0.2
references. Everything else is 0.2 unchanged.

**What 0.2 changed from [0.1](../0.1/CONVENTIONS.md).** The family gains three tasks that
answer for **every** identity a VTA holds, not only key-role identities — what it holds,
one identity's summary, and which methods it supports — so a client asks those questions
once rather than once per DID method (§20). Everything else is 0.1 unchanged: §3.1's
refusal of a level-1 identity is scoped to the key-role tasks it was written for, §18 adds
the summary a profile states, and a profile for `did:key` is added
([`method-profiles/key.md`](../0.5/method-profiles/key.md)), which is ineligible for key roles and
exists for §20 alone. The key-role tasks kept their 0.1 references until 0.3.

This document holds the invariants shared by every task that creates a **key-role
identity** or reads or changes its keys, whatever DID method the identity uses:

- [`vta/dids/create/1.6`](../../create/1.6/spec.md) — create a key-role identity, at key assurance level 2 or 3, from a key-role DID template;
- [`vta/dids/upgrade/1.6`](../../upgrade/1.6/spec.md) — raise an identity's key assurance level in place: from 1 to 2 or 3, or from 2 to 3;
- [`vta/dids/keys/list/1.4`](../../keys/list/1.4/spec.md) — the roles, their keys, the recovery commitment and the rotation history;
- [`vta/dids/keys/add/1.6`](../../keys/add/1.6/spec.md) — add a key to a role (a post-quantum key beside a classical one);
- [`vta/dids/keys/rotate/1.5`](../../keys/rotate/1.5/spec.md) — a planned rotation of one role, staged and overlapped, including the replacement of the recovery commitment;
- [`vta/dids/keys/retire/1.6`](../../keys/retire/1.6/spec.md) — a planned retirement, which is also how a rotation completes or aborts;
- [`vta/dids/keys/revoke/1.6`](../../keys/revoke/1.6/spec.md) — revocation for compromise, including recovery of the update authority;
- [`vta/dids/recover/1.6`](../../recover/1.6/spec.md) — a replacement VTA takes over a level-3 identity whose VTA was lost, with the recovery key;
- [`vta/dids/update/1.4`](../../update/1.4/spec.md) — changes that are not key changes;
- [`vta/dids/posture/set/1.1`](../../posture/set/1.1/spec.md) — move an identity to another cryptographic posture (§21), with every key and document change it implies, in one change;
- [`vta/dids/owner/set/0.1`](../../owner/set/0.1/spec.md) — record who changes an identity's keys (§22.1).

and the invariants of the three tasks that answer for every identity, at any level (§20):

- [`vta/dids/list/0.1`](../../list/0.1/spec.md) — the identities a caller may see, one summary each;
- [`vta/dids/get/0.4`](../../get/0.4/spec.md) — one identity's summary, and its key owner (§22.1);
- [`vta/dids/methods/list/0.1`](../../methods/list/0.1/spec.md) — the DID methods the VTA holds, lists and creates, and the tasks that serve each.

Each task references this file rather than restating it; conformance is anchored here.
The wire shapes are in [`key-roles.schema.json`](key-roles.schema.json). What differs
between DID methods — and only that — is in the **method profiles** under
[`method-profiles/`](../0.5/method-profiles/README.md).

The requirements a VTA, a node and a verifier must meet regardless of protocol are the
Verifiable Trust Infrastructure specification's *Key roles* section (VTI-KEY-070 onward).
These tasks are how a client drives a VTA that meets them. Where this document and the VTI
specification disagree, the VTI specification is the requirement and this document is the
defect.

This family supersedes the did:webvh-only key-role tasks (`vta/webvh/dids/keys/*/1.0`,
`vta/webvh/dids/rotate-keys/2.0`, `vta/webvh/dids/update/2.0` and `2.1`) and their
conventions (`vta/_shared/0.3`). Nothing here depends on did:webvh except its profile.

## 1. Threat model

Every rule below follows from one of these threats. A rule whose threat is not named is
a rule nobody can tell when to relax, so each section cites the threat it answers.

### 1.1 What is protected

| Asset | Why it matters | Held by |
|---|---|---|
| **A1 — the change authority** (`update`) | Whoever holds it decides every key the identity has, forever. Its theft is the theft of the identity. | The VTA; at level 3, with a recovery key outside it |
| **A2 — the community's seal** (`attestation`) | It signs decisions others rely on long after delivery and without contacting the node: credentials, endorsements, **status lists**. A forged status list silently re-admits everyone suspended. | The VTA only |
| **A3 — the node's voice** (`operational`) | It signs what the node says now: Trust Task requests and responses, messages, notices. Forgery impersonates the node in conversations, not in decisions. | The node's service process |
| **A4 — confidentiality** (`messaging`) | It opens what is sent to the node. | The node's service process |
| **A5 — a person's presence** (`authenticator`) | It proves a human was there: sign-in, step-up, approval. | The person's authenticator |

### 1.2 Who attacks, and how

| Threat | Adversary and capability |
|---|---|
| **T1 — service compromise** | Code execution in the node's service process: the part that parses untrusted network input. Reads every key that process holds. The most likely compromise. |
| **T2 — VTA compromise** | Full read of one VTA's protection boundary: its seed, its store, its memory. Uses every key in it. |
| **T3 — backup theft** | A copy of a VTA backup and whatever unlocks it. Offline, unbounded time, unnoticed. |
| **T4 — VTA loss** | The VTA's boundary is destroyed: hardware failure, enclave measurement change with no way back, deleted account. Nothing is stolen; everything inside is gone. |
| **T5 — insider or stolen administrator credential** | A party able to send a correctly signed administrative request, alone. |
| **T6 — consent substitution** | Getting a human's approval for one change and spending it on another: a client that renders its own diff, an elevated session, a delegated key answering for its owner. |
| **T7 — stale verifier** | A verifier relying on a cached document after the node changed it, in either direction: refusing a new key, or trusting a revoked one. |
| **T8 — backdating** | A thief holding a key writes whatever dates it likes into what it signs. |
| **T9 — algorithm failure** | An algorithm breaks — classically or to a quantum adversary — at a moment nobody chose. |
| **T10 — correlation** | An observer learns the node's layout, operators or members from what its document publishes. |

### 1.3 The rules each threat produces

| Threat | Rule | Section |
|---|---|---|
| T1 | A key exposed to routine traffic can never sign an attestation artefact or change the identity: roles are separate relationships, separate material, separate custody | §2, §5 |
| T1 | The service process holds `operational` and `messaging` keys only; it obtains attestations by asking the VTA, which parses, constrains and records | §5.1 |
| T2 | At level 3, the change authority survives a VTA compromise only through a recovery key in another protection boundary, and a witness that will not let the recovery commitment be dropped or the level lowered. Below level 3 a VTA compromise is the identity's loss | §3.4, §5.3, §5.4 |
| T3 | At level 3, `attestation` and `update` keys are generated, not derived, and nothing that unlocks them is in a backup; a backup restores only what the service process could already reveal. At level 2 a backup carries them, by the operator's choice | §3.4, §5.1, §5.5 |
| T4 | At level 3, loss is recovered by the recovery key and re-issuance, never by restore; at levels 1 and 2, by restore | §3.4, §9.5 |
| T5 | Changes to the seal and the change authority need a super-admin, a bound step-up, and for the change authority a quorum; revocation stays reachable with less | §6, §7 |
| T6 | Approvals bind to a VTA-computed preview; only the approver's own evidence counts; a delegated key is never an approver | §6 |
| T7 | Planned rotations publish before use and overlap past a cache horizon; revocations take effect at once and verifiers re-resolve | §10 |
| T8 | A revoked key's compromise time is published; nothing it signed is judged by its own dates | §9, §13 |
| T9 | Successors keep their algorithm unless one is named; proof sets are all-must-verify; no conversion between curves; post-quantum keys join beside classical ones | §14 |
| T10 | `keyRoles` carries only role names and method identifiers; fragments derive from keys; custody, boundaries and schedules stay out of the public projection | §11, §15 |

### 1.4 What these tasks cannot protect against

Stated so nobody believes otherwise:

- **A VTA's own identity under T2.** A VTA is the custodian of its own keys, so its
  operational and attestation keys live in one boundary. The separation still stops the
  operational key being used to sign an attestation (a misuse, not a theft) and keeps the
  attestation key out of backups, but a full compromise of a VTA yields its own seal. Only
  the recovery key (§5.3) survives it.
- **Any identity below level 3 under T2.** Its routine successor and every role key are in
  the VTA, so a party holding the VTA holds the identity. The operator's remedy is
  deactivation and a successor identity (§9.4).
- **did:webvh under T2 without witnesses.** Every did:webvh entry is authorized by a
  committed key, and the routine successor sits in the VTA. A party holding the VTA can
  append an entry that drops the recovery commitment, or lowers the level, before the
  operator uses it. That is why level 3 requires a witness enforcing §5.4; without one the
  recovery key would protect against loss (T4) only.
- **What a level does not show.** A verifier can check a level's structure, not its custody:
  which process holds a key, whether it was generated, whether it is in a backup, and where
  the recovery key is are the operator's statements (§3.4.4).
- **An operator who approves what they did not read.** Binding makes an approval exact; it
  cannot make it considered.

## 2. Roles and the relationships they own

### 2.1 The registry

A VTA **MUST** bind every key it holds for a key-role identity to exactly one role, **MUST**
publish each verification method in exactly its role's relationship and nowhere else, and
**MUST** keep the document's `keyRoles` map (§15) in agreement with both in every change it
makes:

| Role | Relationship | Proof purpose | Used for | Custody | Origin |
|---|---|---|---|---|---|
| `attestation` | `assertionMethod` | `assertionMethod` | Attestation artefacts (VTI-KEY-080): credentials, endorsements, status lists — through the VTA's signing service only | The VTA only | **Generated** at level 3; derived or generated at level 2 |
| `operational` | `authentication` | `authentication` | The node's own traffic (VTI-KEY-081) | May be held by the node's service process | Derived |
| `messaging` | `keyAgreement` | none | Key agreement; signs nothing | May be held by the node's service process | Derived (X25519 or ML-KEM, each in its own right) |
| `update` | none — the method's change authority (method profile) | as the method defines | Authorizing changes to the identifier | The VTA (routine) and, at level 3, a recovery custodian (recovery) | **Generated** at level 3; derived or generated at level 2 |
| `authenticator` | `authentication` | none — WebAuthn assertions only | A person's sign-in and step-up evidence | The person's authenticator | Enrolled, never generated by the VTA |

Consequences a conforming VTA **MUST** honour:

1. **`attestation` keys are the only `assertionMethod` keys, and `messaging` keys are
   `keyAgreement` keys only.** A document listing an operational or messaging key in
   `assertionMethod` lets a key exposed to routine traffic (T1) sign a status list. A VTA
   **MUST NOT** publish one, and **MUST** refuse any request whose result would be one. A
   `messaging` key, of any algorithm, **MUST** be listed under `keyAgreement` only, and
   **MUST NOT** appear under `authentication`, `assertionMethod`, `capabilityInvocation` or
   `capabilityDelegation`; a VTA **MUST** refuse any request whose result would list one
   there. For an ML-KEM key this is also its family's rule
   ([`keys/_shared/0.5` §8](../../../../keys/_shared/0.5/CONVENTIONS.md#8-ml-kem-key-agreement-verification-methods)):
   an encapsulation key cannot sign, so listing it where a signature is expected only
   misleads a verifier.
2. **`capabilityInvocation` and `capabilityDelegation` are reserved** (VTI-KEY-075). A VTA
   **MUST NOT** list a method in either.
3. **A key serves one role for its whole life.** Moving a key between roles is a retirement
   from one and an addition to the other, with fresh material under a fresh identifier. The
   same public key **MUST NOT** appear in two roles, in two identities, or in the identity's
   history under another role (VTI-KEY-071). Reuse would undo the separation without
   changing a single document, and would link the identities for every observer (T10).
4. **The update authority is never a role-bound verification method** (VTI-KEY-093). Where a
   method itself renders its change authority into the document as verification methods,
   the method profile says so and the identity is eligible only if the profile can keep
   those methods out of every relationship (§3.2).
5. **A rotation rewrites the role everywhere it appears** — its relationship, `keyRoles`,
   and any other reference in the document.
6. **Every key the VTA holds has a custodian record**, created atomically with the change
   that publishes it. A document naming a key the VTA cannot find is an identity whose next
   rotation silently skips it.
7. **Fragments of new verification methods SHOULD be derived from the key** (VTI-KEY-150),
   so a fragment reveals nothing about the node's layout (T10) and cannot be reissued under
   other material.

### 2.2 Algorithms by role

`attestation`, `operational` and `update` keys sign: `ed25519`, `p256`, `mldsa44`,
`mldsa65` or `mldsa87`, further limited by what the method profile accepts for `update`. `messaging`
keys agree keys: `x25519`, `mlkem1024`, `mlkem768`, `mlkem768x25519` or `mlkem1024p384`. Any other pairing is
`vta/dids:unsupportedKeyType`. §14 says
how algorithms change.

The three ML-DSA parameter sets serve different consumers. The published W3C
Quantum-Resistant Cryptosuites draft (the First Public Working Draft of 16 June 2026)
defines Data Integrity suites for ML-DSA-44 only (`mldsa44-rdfc-2024`, `mldsa44-jcs-2024`,
`mldsa44-sd-2024`); the editor's draft adds the ML-DSA-65 suites (`mldsa65-jcs-2024` among
them, w3c/vc-di-quantum-resistant#51), and the ML-DSA-87 ones are proposed there
(w3c/vc-di-quantum-resistant#69 and #70). A suite that no published draft defines is a
**draft suite** in this family: a VTA may sign with it, and marks it so (§21.2). Proofs
follow the editor's draft, not the published draft's older examples: pure ML-DSA with an
empty context string, a base64url `proofValue`, `proof.@context` on a JCS proof, and a
`verificationMethod` that carries its fragment. Trust Spanning Protocol
Rev 3 §8.1 mandates ML-DSA-65, and ML-DSA-87 (the parameter set US NSA CNSA 2.0 requires)
signs JOSE ([RFC 9964](https://www.rfc-editor.org/rfc/rfc9964): the `ML-DSA-87` algorithm,
published as an `AKP` JSON Web Key; multibase-encoded with the multicodec `mldsa-87-pub`,
0x1212, whose registration is draft) and Data Integrity proofs under `mldsa87-jcs-2024`:
ML-DSA-87 over JCS hash data with SHA-512, its `proofValue` base58btc (`z`), as
[`keys/sign-document/0.3`](../../../../keys/sign-document/0.3/spec.md#cryptosuite) pins it.
`mldsa87-jcs-2024` follows the W3C Quantum-Resistant Cryptosuites pattern, but that draft
does not define it. An `mldsa87` key may therefore add a proof to a proof set (§14 item 2);
whether a method profile counts it for an entry is the profile's rule, and none counts it
yet. Trust Spanning Protocol binds ML-DSA-65 only: an `mldsa87` key signs no TSP message.

A `messaging` role may hold ML-KEM keys beside its X25519 key. ML-KEM-1024 is the
parameter set US NSA CNSA 2.0 requires; ML-KEM-768 is carried beside it while senders
move. An ML-KEM key encapsulates and never signs, and the key agreements that use it in
DIDComm combine it with X25519, so a role that holds an ML-KEM key **SHOULD** also hold an
`x25519` one. Each is published in `keyAgreement` as its own verification method: an
`x25519` key as today, an ML-KEM key as a `Multikey` under the multicodec of its parameter
set (`mlkem-1024-pub`, `0x120d`, or `mlkem-768-pub`, `0x120c`), exactly as
[`keys/_shared/0.5` §8](../../../../keys/_shared/0.5/CONVENTIONS.md#8-ml-kem-key-agreement-verification-methods)
defines. A VTA **MUST NOT** publish an ML-KEM key whose `publicKeyMultibase` does not decode
under that section's checks, and a party resolving the document **MUST** treat a published
ML-KEM key that fails them as an error, not silently use the classical key instead (§8.2
there): a document altered so that the post-quantum key fails would otherwise downgrade
every message to it unseen.

A `messaging` role may also hold one `mlkem768x25519` key: the hybrid `MLKEM768-X25519`
(HPKE KEM `0x647a`) that Trust Spanning Protocol Rev 3 §8.2.1 encrypts to. It is published
as
[`keys/_shared/0.5` §10](../../../../keys/_shared/0.5/CONVENTIONS.md#10-mlkem768-x25519-trust-spanning-protocol-verification-methods)
defines — a `Multikey` under a provisional multicodec, never an `XWingKeyAgreementKey2026` —
and serves TSP only: no sealed transfer is sealed to it, and no DIDComm envelope. A VTA mints
it only for a `hybrid` or `pq` identity that has a TSP service (§21.3), from key material of
its own (item 3 of §14 and §10.4 there). Only a posture change adds or removes one:
[`keys/add`](../../keys/add/1.6/spec.md) **MUST** refuse `mlkem768x25519`
(`vta/dids:unsupportedKeyType`), while [`keys/rotate`](../../keys/rotate/1.5/spec.md),
[`keys/retire`](../../keys/retire/1.6/spec.md) and [`keys/revoke`](../../keys/revoke/1.6/spec.md)
treat it as any other `messaging` key.

A `messaging` role may also hold `mlkem1024p384` keys: the hybrid `MLKEM1024-P384` (HPKE KEM
`0x0051`) that the JOSE algorithm `HPKE-10-KE` of draft-ietf-jose-hpke-pq-pqt encrypts a
content encryption key to, so a party that receives JWE-encrypted messages (an agent gateway,
for one) can publish a key to receive them. It is published as
[`keys/_shared/0.6` §11](../../../../keys/_shared/0.6/CONVENTIONS.md#11-mlkem1024-p384-json-web-key-verification-methods)
defines — a `JsonWebKey` of type `AKP`, since no multicodec exists for it — and **only** in
`keyAgreement`: it encapsulates and never signs, so a VTA **MUST** refuse a change whose result
would list it under any other relationship, and **MUST NOT** publish a document that does. It
serves JOSE `HPKE-10-KE` only: no sealed transfer is sealed to it (§11.4 there), and neither
DIDComm envelope nor TSP uses it. Unlike `mlkem768x25519`, a request adds it on its own
([`keys/add`](../../keys/add/1.6/spec.md), [`keys/rotate`](../../keys/rotate/1.5/spec.md)); no
posture does (§21.2 item 4). A VTA mints it from key material of its own on a path of its own,
never from a classical secret the identity publishes (§5.1, §11.4 there). A role holding one
**SHOULD** also hold an `x25519` key, as for any key-agreement key, for the senders that do not
implement it. The ML-KEM-1024 half of its suite is the CNSA 2.0 parameter set, but the P-384
half and the SHAKE256 KDF are not, so a VTA **MUST NOT** present it as CNSA 2.0 compliant.

### 2.3 `authenticator` keys

§16.

## 3. Key-role identities and method profiles

### 3.1 Only key-role identities

These tasks operate **only** on a **key-role identity**: a service DID at key assurance
level 2 or 3 (§3.4), whose every published verification method is bound to exactly one
role as §2 requires, with `keyRoles` in agreement, whose change authority is held as §5.3
requires at its level, and whose method has an eligible profile. A level-1 identity — one
key in both `authentication` and `assertionMethod`, also holding the update authority, as
every DID created before key roles is — is conformant (VTI-KEY-146), and is not a key-role
identity. Every **key-role task** (the first list above) except
[`upgrade`](../../upgrade/1.0/spec.md), `keys/list` included, **MUST** refuse it with
`vta/dids:notKeyRoleIdentity`, and **MUST NOT** guess roles for its keys or repair it. The
tasks of §20 are not key-role tasks: they summarise every identity and change none, and
**MUST NOT** refuse one for its level. So **MUST** they refuse any document that
declares level 2 or 3 and breaks §2.

`upgrade` raises a level-1 identity in place, with fresh keys for every role (§3.5). A
client **MUST** word the refusal as that instruction — "This DID has a single key (level 1).
Raise it to level 2 with `dids upgrade`, or create a new identity" — and not as a failure to
retry.

A level-1 identity keeps being managed by the method-specific tasks it was created with
(for did:webvh, `vta/webvh/dids/update/1.0` and `vta/webvh/dids/rotate-keys/1.0`; for
did:webs, [`vta/webs/dids/update/0.1`](../../../webs/dids/update/0.1/spec.md) and
[`vta/webs/dids/rotate-keys/0.1`](../../../webs/dids/rotate-keys/0.1/spec.md)) until it
is raised. A VTA **MUST** refuse those tasks for a key-role identity, because they cannot
change one role without the others: the did:webvh tasks with the framework's
`unsupportedVersion`, and the did:webs tasks with `vta/webs/dids/<task>:notFound`, as that
family's [conventions §1](../../../webs/_shared/0.2/CONVENTIONS.md#1-which-identities)
require.

### 3.2 Eligibility

A DID method can carry key-role identities only if it provides all of:

1. **A verifiable history** with a change authority, so that rotation is recorded and
   attributable (VTI-KEY-004, VTI-KEY-041).
2. **Commitment to successor change authority** — pre-rotation — able to commit to more
   than one successor, so that a recovery key can be committed beside the routine one
   (§5.3).
3. **Rotation without changing the identifier**, and **deactivation**.
4. **Controller-chosen verification relationships**: the controller decides which
   relationship each verification method is listed in, and the method does not place the
   change authority in any relationship (§2.1 item 4).
5. **Historic resolution** by version, so a verifier can resolve the document current at a
   past time (§13).
6. **A place for `keyRoles`** and for a revoked method's `revoked` value in the document
   (§9.1, §15).

A method missing any of these is **ineligible**. A VTA **MUST** refuse to create a
key-role identity under an ineligible method, or under a method it holds no profile for,
with `vta/dids:methodNotEligible`, carrying in `details.missing` the numbers of the
criteria above the method does not meet. These are ineligible by construction and **MUST**
be refused:

| Method | Missing |
|---|---|
| `did:key`, `did:jwk`, `did:peer:0` | 1–6: the identifier is the key; nothing can rotate |
| `did:peer:2`, `did:peer:4` | 1, 2, 3, 5: no update at all |
| `did:web` | 1, 2, 5: a document anyone holding the host can rewrite, with no history and no commitment |

A client bootstrap identity (`did:key`, VTI-KEY-002) is not a key-role identity and is not
refused anything by this rule; it is simply outside it.

### 3.3 What a method profile states

A profile states only what differs between methods, under these headings, so that adding a
method never changes this document or the task schemas:

1. **Eligibility** — §3.2 item by item, and the method names (`DidMethodName`) it covers.
2. **The change authority** — what the `update` role is in this method; how the routine and
   recovery keys are committed; which changes move the update authority
   (`updateKeyRotates`); the threshold, if any.
3. **Versions** — what `versionId` and `expectedVersionId` carry; how a past version is
   resolved.
4. **Rendering** — how §2's relationships, `keyRoles` and `revoked` appear in the generated
   document.
5. **The cache horizon input** — the method's stated validity period (§10.1).
6. **Publication** — the artefacts a change produces (`PublishedArtifact.name`).
7. **Recovery signing** — the form of `RecoverySigningRequest.unsignedChange` and
   `proofOptions`.
8. **Method parameters** — the schema `methodParameters` is validated against in
   `create` and `update`, and which parameters are fixed at creation.
9. **Algorithms** the method accepts for the change authority.

A VTA **MUST** validate `methodParameters` against the profile's schema and refuse any
member it does not define with `vta/dids:methodParameterUnsupported`.

### 3.4 Key assurance levels

The VTI specification sorts DIDs into three classes (VTI-KEY-190 to VTI-KEY-193):
**relationship** DIDs (pairwise, `did:peer`, per-community — one key is normal), **persona**
DIDs (a person's own identity — one key or passkeys, with `keyRoles` marking only
`authenticator`), and **service** DIDs (a VTA, VTC, VTN, registry, host service, mediator or
integration). These tasks serve service DIDs, and a service DID has a **key assurance
level** its operator chooses (VTI-KEY-194). Every level is conformant; each verifier's
policy decides which level it accepts for which use (VTI-KEY-200).

| Level | Name | What the VTA holds and how | Protects against | After the VTA is lost | After the VTA is compromised |
|---|---|---|---|---|---|
| 1 | single key | One signing key for everything; no `keyRoles` | — | restore | the identity is lost |
| 2 | role-separated | `keyRoles`; `attestation` and `update` keys held only by the VTA, which **MAY** derive them from the seed and **MAY** keep them in its own backup | T1 | restore | deactivate; successor identity |
| 3 | recoverable | Level 2, with `attestation` and `update` keys generated, never in a backup, protected at rest independently of the seed; a recovery key held by a recovery custodian (§5.6); a witness enforcing §5.4 | T1, T2, T3, T4 | recover (§9.5) | recover (§9.4) |

Each layer answers one threat: role separation with VTA custody answers T1; generation and
exclusion from backups answer T3; the recovery key answers T2 and T4. The recovery key is
required at level 3 only, because only there are the keys out of the backup: at level 2 a
lost VTA's keys come back with its backup, so its loss needs no recovery key.

#### 3.4.1 What each level requires of these tasks

| Rule | Level 2 | Level 3 |
|---|---|---|
| §2 roles, §15 `keyRoles` | ✓ | ✓ |
| §5.1 origin of `attestation`, `update` | derived or generated | generated |
| §5.2 protection at rest independent of the seed | — | ✓ |
| §5.3 routine successor committed | ✓ (may be derived) | ✓ (generated) |
| §5.3 recovery commitment, §9.4 `scope: boundary`, `recover` | — : refused with `vta/dids:assuranceLevelMismatch` | ✓ |
| §5.4 witness enforcing the level | SHOULD | **MUST** (`vta/dids:witnessRequired`), unless the profile's next-key threshold stands in (§5.4) |
| §5.4 witness enforcing the recovery commitment | — | **MUST** |
| §5.5 `inBackups: false`, never exportable | exportable only in the VTA's own backup | ✓ |
| §6 preview, bound step-up, quorum | as §6.5 | as §6.5 |

#### 3.4.2 The declaration

A VTA **MUST** render, in every version of a level-2 or level-3 identity, a top-level
`keyAssurance` member of the document (VTI-KEY-197):

```json
"keyAssurance": { "level": 3, "recoveryCommitment": "<the recovery commitment, as the method profile writes it>" }
```

or, where a threshold custodian holds the recovery key (§5.7):

```json
"keyAssurance": { "level": 3, "recoveryCommitment": { "threshold": 2, "commitments": ["<member 1's commitment>", "<member 2's>", "<member 3's>"] } }
```

`level` is `2` or `3`; `recoveryCommitment` is present at level 3 only, and names which of
the method's next-key commitments in the same version are recovery commitments — one, or a
threshold over several. Nothing else may be in it. Its JSON-LD term is `{ "@id": "https://w3id.org/vti#keyAssurance",
"@type": "@json" }`, in the VTI key-roles context beside `keyRoles` (§15). A document
without `keyAssurance` is at level 1.

#### 3.4.3 How a verifier establishes the level

A verifier takes the declared level and caps it at what the document and history show
(VTI-KEY-199): level 2 needs `keyRoles` and no method in two relationships; level 3 needs
`recoveryCommitment` among the version's next-key commitments and not the only one, a
witnessed version where the method has witnesses, and a commitment that changed only in an
entry authorized by the previous recovery key or witnessed. A version declaring a lower
level than an earlier one makes every later version level 1. It judges an attestation
artefact at the level of the versions in which the artefact's key is bound (VTI-KEY-201).

#### 3.4.4 What stays the operator's statement

From the document and the history a verifier cannot learn: which process holds a key; whether
the `attestation` and `update` keys were generated, are out of every backup and are protected
at rest independently of the seed; where the recovery key is, and which kind of custodian
holds it; whether the witness is outside the VTA's boundary and applies §5.4. A VTA
**MUST** therefore declare a level only where it holds the identity as that level requires,
and **MUST NOT** publish anything about custody to support the declaration (§15,
VTI-KEY-150).

### 3.5 Raising a level

A level is raised in place by [`vta/dids/upgrade`](../../upgrade/1.0/spec.md), never
lowered (VTI-KEY-147, VTI-KEY-148). The raise is one change, authorized by the identity's
current update authority, that:

1. mints fresh keys for every role whose custody the new level tightens — from level 1,
   every role, with a routine update key and its committed successor; from level 2 to 3,
   the `attestation` keys and the routine update key and successor;
2. settles every replaced key — every key of a level-1 identity, its key-agreement keys
   included, not only its signing key. A replaced key is **retired with overlap** (§10):
   the raise leaves it listed in its relationships beside its replacement, first among
   the keys of its algorithm, and a later change removes it once §22.3 allows. Where a
   holder of record holds the keys, the raise keeps them and later rotations replace them
   (§22.10). Where it may
   have been exposed it is revoked instead, with a compromise time (§9), subject to §22.4.
   Each post-quantum key-agreement key of the identity (an ML-KEM, `mlkem768x25519` or `mlkem1024p384` key)
   is **carried** into the `messaging` role of the new level, never dropped, so every
   service the document advertises stays servable (§22.6);
3. renders `keyAssurance` with the new level and, at level 3, commits the recovery key with
   its proof of possession (§5.3) and names a witness enforcing §5.4.

No key keeps its place across a raise unless its custody already meets the new level: the
`operational` and `messaging` keys of a level-2 identity stay at level 3; the single key of a
level-1 identity never takes the `attestation` or the `update` role, because it has signed
attestation artefacts and been held by the service process (VTI-KEY-071). It may stay as the
`operational` key, which is the custody it already had: as the caller's choice in
[`vta/dids/upgrade`](../../upgrade/1.7/spec.md), and always where a posture change raises the
identity (§21.7) or a holder of record holds its keys (§22.10). An attestation artefact signed before the raise
stays an artefact of the lower level, because its key is bound only there; the node
re-signs every status list at once and re-issues what its relying parties need at the
higher level (VTI-KEY-149).

A VTA **MUST** refuse, with `vta/dids:assuranceLevelMismatch`, any change that would render
a lower level than the identity's current one, and any request to raise to a level the
identity already has. To lower a level, an operator creates a new identity.

## 4. Creation

A key-role identity is created, at level 2 or 3, by [`vta/dids/create`](../../create/1.1/spec.md) from a
**key-role DID template**: a `schemaVersion` 3 template
([`vta/_shared/0.12/did-template.schema.json`](../../../_shared/0.12/did-template.schema.json))
whose `keyRoles` block is a list of `RoleLayout`s and whose `document` carries **no** key
members. Such a template is uploaded and managed with
[`vta/did-templates/create/3.4`](../../../did-templates/create/3.4/spec.md) and its siblings
(`schemaVersion` 3 first appeared in 3.2). A key-role template describes the identity's services, aliases and other
non-key members; the VTA renders every key member — `verificationMethod`, the
relationships and `keyRoles` — from the layout and §2, and from nothing else. A template
cannot place a key in a relationship, because it cannot name a relationship at all. That is
the point: under the v1 and v2 template shapes the template's `document` decided which
relationship a key appeared in, and every built-in put one key in both `authentication`
and `assertionMethod`.

A VTA creating a key-role identity **MUST**:

1. Refuse a template that is not `schemaVersion` 3, or whose `document` contains any of
   `verificationMethod`, `authentication`, `assertionMethod`, `keyAgreement`,
   `capabilityInvocation`, `capabilityDelegation` or `keyRoles`, with
   `vta/dids/create:templateNotKeyRole`.
2. Require a layout with at least one `operational`, one `messaging` and one `update` key.
   An `attestation` layout is required for an identity that issues attestation artefacts —
   a VTA, a VTC, a VTN — and omitted otherwise. An `authenticator` layout is refused: those
   keys are enrolled, not created.
3. Mint every key fresh, by its role's origin (§5.1). A creation **MUST NOT** accept a
   caller-supplied key, key identifier, document carrying keys, or existing history to
   adopt: none of them can show the custody §5 requires.
4. Commit, in the first version, a routine update successor, and at level 3 the recovery
   commitment (§5.3); render `keyAssurance` (§3.4.2).
5. At level 3, refuse a method with witnesses unless `methodParameters` names at least one
   witness enforcing §5.4, or the method profile's next-key threshold stands in for it as
   §5.4 allows (`vta/dids:witnessRequired`); at level 2, warn `noWitnesses` when none is
   named.
6. Do all of this under preview and approval (§6), so the approver sees the exact public
   keys and document.
7. Honour the template's level floor. A template **MAY** carry, in `defaults`,
   `"keyAssurance": { "level": <2|3>, "minimum": <1|2|3> }`. `level` is the default a
   client offers when its caller names none; it binds no one. `minimum` binds: a VTA
   **MUST** refuse a creation whose `assuranceLevel` is below it
   (`vta/dids/create:assuranceLevelBelowTemplate`). A template cannot cap a level, so a
   caller may always ask for more. This is the same one-way rule the template shape already
   applies to `portable`: a template can tighten what a caller asked for, never loosen it.
   The right level depends on what the service does — a mediator confers nothing, a
   community's credentials are relied on for years — and the template is what knows which
   kind of service it describes (VTI-KEY-196).

A level-1 identity is not created by this family: it is what the method-specific creation
tasks produce (for did:webvh, `vta/webvh/dids/create`; for did:webs,
[`vta/webs/dids/create`](../../../webs/dids/create/0.2/spec.md), which creates level 1
only), and what `upgrade` raises.

## 5. Custody

### 5.1 Generated and derived roles, and why

| Role | Origin | Why |
|---|---|---|
| `attestation` | Level 3: generated from the VTA's CSPRNG inside its boundary (`origin: internal`). Level 2: derived from the context's base or generated, at the VTA's choice | T3: a derived key is reproducible from the seed, so every backup and every copy of the seed is a second seal kept wherever backups are kept. Generation removes that copy. The cost — a lost VTA loses the key — is paid by re-issuance (§9.5), which exists anyway. Level 2 accepts T3 to keep restore working. |
| `update` (routine) | As `attestation`, by level | T3, and the change authority is worth more than the seal. At level 3 its loss is paid by the recovery key; at level 2, by restore. |
| `update` (recovery) | Level 3 only. Generated by the recovery custodian, never by this VTA | T2/T4: it is worth exactly as much as its independence from the VTA. |
| `operational`, `messaging` | Derived from the context's derivation base (VTI-KEY-030) | They are already exposed to the service process (T1), so a backup adds no exposure the service does not, and restoring them restores the node's voice and mailbox without republishing. Their compromise is bounded by §2: they can neither seal nor change the identity. |

A derived `messaging` key **SHOULD** be derived as X25519 at its own path; a derived
ML-KEM `messaging` key is generated from a 64-byte seed (`d ‖ z`) derived at a path of its
own, never from another key's material; a derived `mlkem1024p384` one is the 32-byte seed of
`keys/_shared/0.6` §11.4, derived at a path of its own on the same terms. It **MUST NOT**
be the birational image of a published key or of a key of another role, so a compromise of
the operational key yields nothing about the messaging key, and the reverse (T1, T9). The
image of an Ed25519 key derived at a path of its own for this purpose alone, and published
nowhere, is not excluded: that Ed25519 key signs nothing and is no other role's
(VTI-KEY-184 as it is being narrowed; the amendment to the VTI specification is pending).

### 5.2 Protection boundaries

A **protection boundary** is a set of hardware, software and secrets such that a full
compromise (T2) or loss (T4) of it yields neither the use nor the material of any key held
in another boundary. Two keys are in the same boundary whenever one compromise or one loss
reaches both — including through a backup, a seed, a storage key derived from a seed, or
credentials one holds to the other's store. A boundary is a property of what unlocks a key,
not of where its ciphertext sits.

What that means for the VTA deployments VTI has:

| Deployment | Boundary | What unlocks a generated key | `ProtectionClass` |
|---|---|---|---|
| **Plain VTA** | The host: its filesystem, its seed backend and the credentials it holds to that backend | Read access to the store | `software` |
| **Hardened VTA** | The host, as plain; the store is encrypted, but under a key the host can produce | The seed (or the host's credentials to it) and the store | `encryptedAtRest` |
| **TEE VTA** | The enclave image (its measurement) together with the KMS key whose policy releases material only to that measurement | Running that image | `enclave` |
| **External custodian** | A second VTA with its own seed, operator and host; a hardware token held offline; an HSM or cloud key service whose use requires credentials no VTA of this identity holds | That custodian alone | `externalCustodian` (as seen from this VTA) |

Every one of the three VTA deployments is **one boundary**. A cloud secret manager holding
a plain VTA's seed is not a second boundary for that VTA, because the VTA holds the
credentials that read it; a mnemonic printed and locked away is a second boundary for
*loss* but not for any key derived from it, because the running VTA holds the seed. A TEE
VTA is a stronger boundary — the host operator cannot read inside it — but it is still one:
the enclave holds every key it generates.

At level 3, within one boundary, a generated key **MUST** be protected at rest under a key
that is not derivable from the VTA's seed and is not present in any backup (VTI-KEY-118).
Otherwise a backup plus the seed decrypts what generation was meant to make unrecoverable
(T3). A VTA that cannot do this — a plain VTA, or one whose store key is derived from its
seed — **MUST** report the key's `protection` truthfully and warn `protectionBelowPolicy`.
At level 2 the store's own protection is enough, because the key is in the backup by
design; the preview warns `roleKeysInBackups` instead.

### 5.3 The change authority: a routine key and a recovery key

Pre-rotation protects an identity only if the key that authorizes the next change is not
reachable by whoever compromised the current one. A VTA cannot meet that alone, because a
VTA is one boundary (§5.2). At level 2 the `update` role has only routine keys, and the
identity is protected against T1 and a leaked routine key, not against T2. At level 3 it
has two classes of key:

- **Routine** (`updateKeyClass: routine`): generated and held by the VTA. It authorizes the
  identity's ordinary changes. Its committed successor is also generated and held by the
  VTA.
- **Recovery** (`updateKeyClass: recovery`): generated and held by a **recovery custodian**
  in a boundary other than the VTA's (VTI-KEY-116). The VTA holds only its commitment.

A conforming VTA **MUST**, at level 3:

1. Commit, in **every** version, both a routine successor and the recovery key, as the
   method profile says how (`recoveryCommitted: true`), and name the recovery commitment in
   `keyAssurance.recoveryCommitment` (§3.4.2).
2. Carry the recovery commitment forward **unchanged** in every change it makes, except a
   change that uses the recovery key (§9.4) or replaces the commitment
   ([`keys/rotate`](../../keys/rotate/1.0/spec.md) with `role: update` and
   `recoveryCommitment`) — by an entry the current recovery key authorizes
   (`useRecoveryKey: true`), or, where that key is lost, with the quorum of §6.5.
3. Refuse to create or raise a level-3 identity, and refuse any change, that would leave it
   with no recovery commitment, with `vta/dids:recoveryCommitmentRequired`.
4. Accept a recovery commitment only with a **proof of possession** of the recovery key,
   over the request's `previewId`, so that a typing error cannot commit the identity to a
   key nobody holds. The VTA verifies the proof and then discards the public key unless
   the method requires it published (VTI-KEY-119).
5. Refuse a recovery commitment whose key is in the VTA's own boundary — derived from its
   seed, generated by it, or held in a store it can read — with
   `vta/dids:recoveryCommitmentRequired`. It cannot always tell; a recovery key the VTA
   generated, it always can.

A VTA never holds a level-3 identity's recovery key. Its operator supplies the commitment
at creation, or when raising to level 3, from a custodian of their choosing (§5.6), and the
VTA refuses a level-3 identity without one. This is deliberate: an identity whose every
successor key sits in its VTA has pre-rotation in form and nothing in substance against T2.
A request that carries a recovery commitment for a level-2 identity is refused with
`vta/dids:assuranceLevelMismatch`: a level-2 identity with a recovery key would have the
recovery key's cost, without level 3's backup exclusion or witness, and a verifier could not
tell it from level 2.

### 5.4 Witnesses and the recovery commitment

Item 2 above binds a conforming VTA. A compromised one (T2) is not conforming: holding the
routine successor, it can append a change that drops the recovery commitment, or lowers the
level, after which the recovery key authorizes nothing. Where the method has witnesses
(did:webvh witnesses, KERI witnesses), a level-3 identity **MUST** be witnessed by at least
one witness in a boundary other than the VTA's (VTI-KEY-129) whose policy refuses a change
that:

1. declares a lower level than the change before it;
2. declares level 3 without naming, in `keyAssurance.recoveryCommitment`, one of its own
   next-key commitments distinct from the others; or
3. names a different recovery commitment, or none, unless the change is authorized by the
   previous recovery key, or the witness is shown the approvals `keys/rotate` recorded for
   a replacement.

A level-2 identity **SHOULD** be witnessed by a witness applying item 1. A VTA **MUST**
refuse to create, raise to or keep a level-3 identity without such a witness
(`vta/dids:witnessRequired`) — including an `update` that would remove the last one —
except as the next paragraph allows, and **MUST** warn `noWitnesses` on every preview of an
unwitnessed level-2 identity. The witness **MAY** be operated by the recovery custodian,
which is already outside the VTA's boundary.

Where the method lets the next-key threshold require more than one key (KERI), the profile
**SHOULD** make every rotation of the change authority require the recovery custodian, and
use routine keys only for changes that do not rotate it; that closes T2 without a witness.
Where the method's establishment rules make the recovery custodian's signature necessary
for every change of the change authority — under KERI, a next-key threshold over
`[R′, K]` that no set of keys without K satisfies — the threshold **MAY** stand in for the
witness (VTI-KEY-129). A level-3 identity under such a profile is not refused
`vta/dids:witnessRequired` for want of a witness, and counts as witnessed for the level a
verifier establishes (VTI-KEY-199 item 3, as the amendment proposed to the VTI
specification would have it). Witnesses then remain **SHOULD**: they no longer guard the
recovery commitment, which the threshold enforces, but they still detect duplicity — two
histories for one identifier — which a log published only at the one host the identifier
names cannot show. The `did:webs` profile so requires
([§2](../0.5/method-profiles/webs.md#2-the-change-authority)), and its key event log is published
at that host (§6 of the profile).

### 5.5 Exportability and backups

1. `attestation` and `update` keys **MUST** be reported `exportable: false` and
   `neverExportable: true` from the moment they are minted, and at level 3 `inBackups:
   false`. At level 2 they **MAY** be in the VTA's own backup (`inBackups: true`) and in no
   other backup, export or transfer. An
   attestation key is used only by the VTA's signing service, for material it has parsed as
   an attestation artefact of that identity (VTI-VTA-009); a routine update key only to
   authorize that identity's changes.
2. For such a key, [`keys/export-secret`](../../../../keys/export-secret/0.1/spec.md)
   **MUST** answer `keys/export-secret:neverExportable` and
   [`keys/set-exportability`](../../../../keys/set-exportability/0.1/spec.md) with
   `exportable: true` **MUST** answer `keys/set-exportability:notPermittedForThisKey`,
   whatever the caller's authority. No provisioning bundle (VTI-VTA-033) may carry them,
   and at level 3 no backup (VTI-KEY-112), nor anything that unlocks them.
3. [`keys/revoke`](../../../../keys/revoke/0.1/spec.md) **MUST** refuse a key published in a
   role of an identity, with `keys/revoke:boundToIdentifier`; withdrawing it is
   [`vta/dids/keys/revoke`](../../keys/revoke/1.0/spec.md), which changes the document and
   custody together.
4. A retired `attestation` or `messaging` key **MUST** be destroyed when the retiring change
   is published (VTI-KEY-125; §10.3); its record survives with `destroyed: true`. A
   `messaging` key a holder of record holds is not retired by that change: it is `retiring`
   until its hold ends (§8), and is destroyed then. Until then the key owner keeps its
   private half only to release it to the holder of record (§8, "The hold"). A revoked
   key **MUST NOT** be used for anything; a revoked `messaging` key **MUST NOT** decrypt
   anything received after `compromisedSince`.
5. No response of any task in this family carries private key material, in any member or in
   `ext`.

### 5.6 Recovery custodians

At level 3 the recovery key is held by one of three kinds of custodian (VTI-KEY-205), which
the operator declares in `RecoveryCommitment.custodian` (`RecoveryCustodianKind`). The VTA
cannot verify the declaration; it verifies the proof of possession, refuses a key it
generated or can derive, records the kind in custody, and never publishes it.

| Kind | What it is | How it signs a recovery change |
|---|---|---|
| `separateKey` | A key held away from every VTA of the identity: a passphrase-encrypted key file kept offline, a hardware token, a key service whose credentials no such VTA holds, or a key from a recovery mnemonic generated for it on a machine no such VTA controls. **Never** a key from the VTA's own seed | Out of band: the operator takes `RecoverySigningRequest` to the key, checks it there, and returns `recoveryProof` |
| `vta` | A second VTA with its own seed, operator and host, holding the key with level-3 custody | The custodian VTA checks the change itself and asks its own operator (VTI-KEY-206); the request **MAY** be sent to `custodian.did` |
| `thresholdGroup` | n members, each a `separateKey` or `vta` custodian holding a whole key of its own, of which t must authorize (§5.7) | Every member checks the change and asks its own operator; the entry carries t of their proofs, which the witness and verifiers count |

Whatever the kind, the custodian **MUST** check the change itself (VTI-KEY-128): that it
reveals the key the custodian holds and commits to a fresh one held as §5.3 requires. A
recovery key, of any kind, is an Ed25519 key under the did:webvh profile; nothing on the wire
differs by kind except the declaration and, for a threshold custodian, the number of
commitments and proofs.

### 5.7 Threshold custodians

A threshold custodian (VTI-KEY-210 to VTI-KEY-221) is n **members**, each a `separateKey` or
`vta` custodian in its own protection boundary, each holding **one whole recovery key of its
own**, of which any t — 2 ≤ t < n — must authorize a recovery. It is a condition over whole
keys, not a threshold signature scheme: nothing is shared, nothing is assembled, each member
signs the exact entry with its own key, and every proof names its signer. For this family:

- the group is offered as a `ThresholdRecoveryCommitment`: `threshold`, and `members`, each
  a key with its own `keyType`, `publicKeyMultibase`, `proofOfPossession` and `custodian`
  (`separateKey` or `vta`). `create/1.1`, `upgrade/1.0` and `recover/1.1` take it in
  `recoveryCommitment`, which accepts either form. `keys/rotate/1.0` and `keys/revoke/1.0` were released with
  `recoveryCommitment` a single key, so they take a group in a separate, optional
  `thresholdRecoveryCommitment`, never beside `recoveryCommitment` (a request carrying both
  is `malformedRequest`). `recover/1.0`, whose `recoveryCommitment` is required, commits a
  single key only; [`recover/1.1`](../../recover/1.1/spec.md) commits either form, so an
  identity recovers straight back to a threshold custodian. The VTA computes **n** commitments, verifies every
  proof of possession over the same `previewId`, refuses any member key it generated or can
  derive, and keeps only the commitments and the custody records;
- `keyAssurance.recoveryCommitment` is rendered as `{ "threshold": t, "commitments": [...] }`
  naming every member's commitment (§3.4.2), and every commitment is carried forward
  unchanged until the group changes;
- a recovery, or a replacement of the recovery commitment, is an entry whose proof set
  carries proofs by **at least t distinct members** (VTI-KEY-215). The recovering VTA sends
  each `vta` member the `RecoverySigningRequest`; each fetches the history, computes the
  entry and checks it itself, asks its own operator, and returns its proof (VTI-KEY-214). A
  `separateKey` member signs out of band. The VTA assembles the proofs into the entry and
  returns them as `recoveryProof`;
- the method's own proof is one of the t (for did:webvh, by a member key the entry names in
  `updateKeys`); the witness and every VTI verifier count the rest, and count only distinct
  members whose keys the previous version committed (VTI-KEY-212);
- the group's size and threshold are visible in the document; which VTAs hold the keys is
  not published (VTI-KEY-150). The signers' public keys are revealed at use, like any
  pre-rotation key, and are replaced;
- adding or removing a member, or changing t, is a replacement of the recovery commitment
  authorized by t current members, committing fresh keys for the whole new group
  (VTI-KEY-218). Fewer than t members reachable means the change waits; nothing lowers the
  threshold (VTI-KEY-217).

Each member's key is of an algorithm the method profile admits for the proof it makes. Under
the did:webvh profile that is `ed25519` for every key the method counts; a member **MAY** add
an ML-DSA proof to the set for verifiers whose policy requires one (VTI-KEY-219). Under the
did:webs profile the condition is the method's own `nt` threshold.

The group's rules — distinct boundaries with no subject approving at t members
(VTI-KEY-211), each member's key in level-3 custody (VTI-KEY-213), each member checking the
entry itself (VTI-KEY-214), the signing request as a Trust Task over TSP or DIDComm
(VTI-KEY-216) — bind the members, and need **no ceremony tasks**: the only message between
VTAs is the `RecoverySigningRequest` that already exists. Reconstructing a split key to sign
(Shamir, SLIP-39) is not a threshold custodian (VTI-KEY-220) and is declared as `separateKey`;
neither is a threshold signature scheme that yields one signature from shares, which an
earlier draft used and this version drops.

A threshold custodian **MUST NOT** hold an `attestation` key and **SHOULD NOT** hold the
routine update keys under did:webvh (VTI-KEY-221): every entry would be a t-member ceremony
that reveals t committed keys.

## 6. Approval

Every mutating key-role task is `destructive`. Whether a particular request needs a human's
step-up, or a quorum, is the VTA's policy, which a Trust Task specification does not decide
([SPEC §7.3 item 13](/SPEC.md#73-specification-requirements)); the VTI specification sets
the floor that policy must meet (VTI-KEY-180 to VTI-KEY-183) and §6.5 restates it. What
these tasks fix is **how** an approval is obtained and **what it binds**, so that no
approval can be spent on a change nobody saw (T6).

### 6.1 Preview first

Every mutating task accepts `dryRun: true`. The VTA **MUST** compute the preview by running
the handler it would run to apply the change, against the identity's current version, and
**MUST** return a `IdentityChangePreview`: the complete resulting document (with `keyRoles`),
every change the plan makes — including any movement of the update authority the method
requires — and the warnings a human should see. A dry run writes nothing except the plan,
held under its `previewId` until `expiresAt`. Any key the plan adds is **generated or
derived when the preview is computed**, held `pending` (unusable, unpublished), and
destroyed if the plan expires, is superseded or is aborted, so the preview shows the exact
public key and the approval binds it. A VTA **SHOULD** hold at most one outstanding preview
per identity, role and caller, and **MAY** rate-limit dry runs.

The response carries `preview` when `outcome` is `preview`, `pendingApproval` or
`awaitingRecoveryProof`; `approvals` when it is `pendingApproval`; and `newVersionId` when
it is `applied`. (The schemas cannot state these conditionals because the generated
bindings cannot express one; they are requirements all the same.)

The apply request carries the `previewId` back. A VTA holding a `previewId`:

1. **MUST** apply exactly the previewed plan, or nothing;
2. **MUST** refuse with `vta/dids:previewStale` when the plan has expired, was computed
   against a version the identity has moved past, or was computed for a request whose
   payload (other than `dryRun`, `previewId` and `recoveryProof`) differs;
3. **MUST** treat the plan as consumed once applied.

A client **MUST** render the VTA's preview and **MUST NOT** render a document it computed
itself: a locally computed diff of a role change shows one key swapped and hides the
movement of the update authority, and every signature over the resulting approval still
verifies.

### 6.2 Step-up is bound to the preview

Where the VTA's policy requires a human's step-up, the VTA **MUST** require a **bound**
step-up ([`auth/step-up/approve-request/0.5`](../../../../auth/step-up/approve-request/0.5/spec.md)),
bound to the request's `previewId`, and **MUST NOT** accept a session elevation in its
place: an elevated session is a window any process holding the administrator's signing key
can spend on a change the administrator never saw.

A request needing a step-up it does not have is refused with `vta/dids:stepUpRequired`,
carrying the step-up request inline in `details.stepUpRequest` (`boundTo` a digest of the
task type and `previewId` salted with the step-up's `challenge`, `sessionId` absent). A
request with no `previewId` is refused the same way after the VTA has computed and stored a
preview, which it carries in `details.preview`. The step-up's `reason` **MUST** name the
identity, the role and the operation in words — *"Rotate the attestation key of
vtc.example: every credential and status list issued from 26 September will be signed by
the new key"* — never a generic "confirm this action".

### 6.3 Whose evidence counts

An approval counts only when it is the **approver's own** evidence, as
[`auth/step-up/approve-response/0.7`](../../../../auth/step-up/approve-response/0.7/spec.md)
defines it: a proof by a key in the approver's own identifier (`didSigned`), a WebAuthn
assertion by a passkey registered to the approver (`webauthn`), or a statement by one of the
approver's bound step-up approvers (`approverSigned`). Therefore:

1. A proof by a key the VTA records as acting for an approver — a console signing key
   enrolled with `auth/signing-key/enroll`, or any other delegation — is **never** an
   approval, whatever evidence kind it claims; the answer is `subjectMismatch`. A delegated
   key may carry the initiator's *request* to the VTA, as it may carry any request the
   delegation covers; it may not answer the step-up that request triggers.
2. A key of the identity being changed — any role — is never an approver of that change,
   and a node's own keys are never an approver of any key-role change (VTI-KEY-115). A VTC
   console relays a change its human administrator approves; the VTA authorizes the
   administrator, not the VTC.
3. An `authenticator` key (§16) is approval evidence only for the person whose identity
   lists it.

### 6.4 Quorum

Where policy requires more than one approval, the VTA **MUST** count only distinct
approvers — distinct VIDs, each holding the operation's column in §7, each with its own
evidence under §6.3 — and **MUST** count the initiator once at most. Every approval is bound
to the `previewId`.

Once the initiator's approval is recorded and more are needed, the VTA answers
`outcome: "pendingApproval"` with the `KeyChangeApprovalState`, sends approve-requests bound
to the same `previewId` to the other eligible approvers, and applies the plan **itself**
when the count is reached — under the initiator's authorization, recording every approver
in the audit row. It **MUST NOT** apply a plan whose `expiresAt` has passed, and records it
`expired`. A pending plan holds the role: a second change to it is
`vta/dids:rotationInProgress` until the first is applied, expired or withdrawn — except a
**revocation for compromise, which is never blocked** by a pending, staged or overlapping
change to the same role. It supersedes it, and the superseded plan is recorded `aborted`.

### 6.5 What each change requires

The floor the VTI specification sets for a VTA's policy (VTI-KEY-180 to VTI-KEY-182):

| Change | Authority (§7) | Bound step-up | Quorum |
|---|---|---|---|
| `create`, level 2 | context `admin` | SHOULD | MAY |
| `create`, level 3 | context `admin` | **MUST** | MAY |
| `upgrade` to level 2 | `super-admin` | **MUST** | SHOULD (2) |
| `upgrade` to level 3 | `super-admin`, plus the recovery key's proof of possession | **MUST** | **MUST** (2) where two eligible approvers exist |
| Add, rotate, retire — `operational`, `messaging` | context `admin` | SHOULD | MAY |
| Add, rotate, retire — `attestation` | `super-admin` | **MUST** | SHOULD (2) |
| Confirm a gate for a holder of record (`changes/advance`) | as the change it advances | **MUST** | as the change it advances |
| Record the key owner (`owner/set`) | `super-admin`, and the published history agrees (§22.1) | **MUST** | **MUST** (2); the step-up alone in single-administrator mode (VTI-APV-022) |
| End a change before it is published (`changes/abort`) | as the change it ends | MAY | **MUST NOT** be required |
| Rotate `update` (routine) | `super-admin` | **MUST** | SHOULD (2) |
| Replace the recovery commitment, authorized by the current recovery key | `super-admin`, plus the new key's proof of possession and the custodian's recovery proof | **MUST** | **MUST NOT** be required: the custodian's own check is the second approval, and a threshold custodian's t approvals are a quorum (VTI-KEY-181) |
| Replace the recovery commitment, recovery key lost | `super-admin`, plus the new key's proof of possession | **MUST** | **MUST** (2) where two eligible approvers exist |
| Revoke — any role but `update` | context `admin` | **MUST** | **MUST NOT** be required |
| Revoke `update`; recover | `super-admin`, plus the recovery custodian's proof where it is used | **MUST** | **MUST NOT** be required |
| `update` (non-key members) | context `admin` | SHOULD | MAY |

Revocation is deliberately easier to reach than addition. Revoking removes authority and
cannot be used to gain it — any replacement is generated inside the VTA and never leaves —
so the worst an abusive revocation achieves is a denial of service the audit trail
attributes. Making a context administrator wait for a quorum before withdrawing a stolen
seal leaves it trusted for exactly as long as the wait. Replacing the recovery commitment
is the opposite: it is the one change that, made by an adversary (T5), silently disarms the
identity's recovery, and it is never urgent.

## 7. Authorization

Authority is checked against the caller's entry in the VTA's access-control list for the
**context the identity belongs to**, after the proof has established who the caller is
([SPEC §7.2 item 10](/SPEC.md#72-consumer-requirements)):

| Operation | `operational`, `messaging` | `attestation` | `update` | `authenticator` |
|---|---|---|---|---|
| `keys/list`, public projection | any ACL role reaching the context | same | same | same |
| `keys/list`, custody projection | context `admin`, `super-admin` | same | same | same |
| `keys/add`, `keys/rotate`, `keys/retire` | context `admin`, `super-admin` | `super-admin` | `super-admin` | — (passkey ceremony) |
| `changes/list` | context `admin`, `super-admin` | same | same | same |
| `changes/advance`, `changes/abort` | as `keys/rotate` for every role in the change; `super-admin` for a `raise` or a `lowering` (§22.10); for a `removal` (§22.5), as the task that removed the keys, for a `revocation`, as `keys/revoke`, and for both `super-admin` where the offline command did it; never a party to it (§22.8) | same | same | — |
| `changes/request`, `changes/request/status` | the identity's holder of record (§22.9), whatever its ACL role | — | — | — |
| `changes/request/decline` | as `keys/rotate` for one of the roles asked for, and never the asker (§22.9) | — | — | — |
| `keys/revoke` | context `admin`, `super-admin` | context `admin`, `super-admin` | `super-admin` | context `admin`, `super-admin`, or the person the identity represents |
| `recover` | — | — | `super-admin` of the recovering VTA | — |
| `create`, `update` | context `admin`, `super-admin` | | | |
| `upgrade` | `super-admin` | | | |
| `posture/set` | `super-admin` | | | |
| `owner/set` | `super-admin`, and never a party to the identity (§22.1) | | | |

- A VTA **MAY** narrow any cell and **MAY** delegate the `attestation` column to a named
  context administrator by an explicit ACL scope. It **MUST NOT** widen a cell by default,
  and **MUST NOT** grant any of these to an `initiator`, `application` or `reader` role, or
  to a service acting under its own authority. `changes/request` and its `status` are the
  exception: they are a holder's, and change no key.
  There is one more exception: a VTA **MAY** let a service whose entry holds
  `context-did-create` ([VTI-CTX-043](https://trustoverip.github.io/dtgwg-vti-spec/)) `create`
  an identity for a context in its reach that has no primary DID, on the terms of
  [`create`](../../create/1.6/spec.md#a-service-that-holds-context-did-create). That grant
  reaches no other operation in the table.
- A caller that cannot reach the identity's context is answered `vta/dids:notFound`, never
  `permissionDenied`, so the refusal does not confirm the VTA holds the identity. A caller
  that can reach the context but lacks the cell is answered `permissionDenied`.
- Act scope is read through the ACL entry's act scope, never by testing whether its context
  list is empty.

## 8. Key states

A key moves `pending` → `staged` → `active` → `retiring` → `retired` on a planned rotation,
and from any published state to `revoked` on compromise. An `update` key is `committed`
until the identifier reveals it, then `active`, then `retired` when the authority moves on
(or `revoked`). `retired` and `revoked` are terminal; a key never returns from either.

**The hold.** A key is `retiring` from the switch (§10.2 phase 3) until its **hold** ends,
and `retired` from then on. Senders holding a document cached before the change that
removes a key can still encrypt to it until that change's cache horizon (§10.1), and a
message sent at that last moment can then wait at a mediator until the holder of record
fetches it. §22.3 item 4 lets the holder decrypt it. So the hold of a `messaging` key a
holder of record holds ends one **delivery wait** after the cache horizon of the change that
removes it. Every other key's hold ends when the change removing it is published. A signing
key has nothing to decrypt, and a key only the key owner decrypts with is destroyed at
removal (§10.3).

**The delivery wait** is the longest time a message sent to the DID can wait before the
holder receives it: the longest message expiry of the mediators the DID's document named at
any time from the publication of the change that removes the key until its cache horizon.
A key owner that does not know the expiry of one of them **MUST** use at least 7 days for
it. Where the document names no mediator, the delivery wait is zero. A hold that is too
long keeps a key readable for longer than needed, to the holder alone; one that is too short
loses messages for good.

**`holdUntil`.** The instant a `retiring` key's hold ends is its `holdUntil`, which
[`vta/contexts/secrets`](../../../contexts/secrets/2.0/spec.md) gives the holder of record
with the key.

1. When the key owner publishes the change that removes a key, it **MUST** record the
   key's `holdUntil`: the cache horizon it computes for that change (§10.1), from the
   change's own publication time, plus the delivery wait. It **MUST** keep that record until the instant has passed, so
   that a request after a restart is answered with the same value.
2. Until that change is published, the key's `holdUntil` is its **planned hold**. For a
   `messaging` key a holder of record holds, that is `overlapUntil` (§10.2) plus the longer
   of the document's current validity period and the verifier cache cap, plus the delivery
   wait. For any other key,
   it is `overlapUntil`.
3. A key whose removal has not been published has not passed its hold, whatever its planned
   hold says. The removal can come later than `overlapUntil`, because phase 4 also waits for
   the holder's acknowledgement (§22.3). The key owner **MUST NOT** treat such a key as past
   its hold, and the holder of record keeps it while the identifier's current document lists
   it.
4. A removal later than planned moves the key's `holdUntil` to the value item 1 records. The
   key owner tells each holder of record the recorded value in the `retire` phase of
   [`vta/contexts/secrets/changed`](../../../contexts/secrets/changed/0.2/spec.md), whose
   `holdUntil` is this value. A holder given more than one `holdUntil` for a key keeps the
   key until the latest of them.

**Who may use a `retiring` key, and for what.** No party signs or encrypts with a
`retiring` key (§10.2 phase 3). After the change removing a `messaging` key is published,
its hold is the one exception to the rule that a key no longer in the document is refused
for every use:

1. The key owner **MUST** release the key's private half during the hold to the holder of
   record of its role (§22.2) and to no other party, whatever the other party's authority,
   and only through `vta/contexts/secrets`, as a `retiring` key with its `holdUntil`.
2. The holder of record **MUST** use the key for decryption only. It **MUST NOT** sign,
   authenticate, encrypt or name a sender key with it, and **MUST** destroy it when its
   `holdUntil` passes.
3. Every other task and interface **MUST** treat a removed key in its hold as `retired`:
   [`keys/export-secret`](../../../../keys/export-secret/0.6/spec.md),
   [`keys/unwrap-cek`](../../../../keys/unwrap-cek/0.1/spec.md), signing, and the key
   owner's own decryption. The key owner does not use the key for anything during the hold.
4. When the hold ends, the key is `retired` and **MUST** be refused for every use,
   decryption included, by every party and at every interface.

A `revoked` key has no hold, and this exception does not apply to it. It **MUST NOT** be
released to any party, the holder of record included, from the moment it is revoked. Its
holder destroys its copy at once, as the `revoke` phase of `vta/contexts/secrets/changed`
says.

Why release a removed key at all: a holder of record that restarts during the hold would
otherwise lose the key it is meant to keep under §22.3 item 4. Messages senders encrypted
from a cached document, and messages waiting at a mediator, would then go unread for no security gain. The holder already held
the key, so releasing it again to the holder alone, for decryption alone, gives no other
party anything. A revoked key is one an adversary may hold. A copy kept to decrypt would
keep readable, to the holder, exactly what the adversary can read. So a revocation has no
hold.

## 9. Compromise

### 9.1 How a revocation is recorded

A planned retirement and a revocation for compromise **MUST** be distinguishable in the
identifier's history and in its current document (VTI-KEY-120), and the compromise time
**MUST** be published (VTI-KEY-121). The encoding, wherever the method lets the controller
write the document (method profile, §3.3 item 4):

- **Retired** — the verification method leaves its relationship, `keyRoles`, and
  `verificationMethod`.
- **Revoked** — the verification method leaves its relationship and `keyRoles`, and
  **stays in `verificationMethod`** with the `revoked` property of W3C Controlled
  Identifiers (the `revoked` term of the Multikey and Data Integrity contexts) set to
  `compromisedSince`. It stays there for the identity's life (VTI-KEY-126, VTI-KEY-127).

Why this encoding and not a VTI-specific member: `revoked` is already defined, already in
the contexts a Multikey document uses, and already acted on by generic Data Integrity
verifiers, which will not verify a proof by a method whose `revoked` time has passed. A
bespoke member would protect only VTI verifiers. Why keep the method listed rather than
record revocations in `keyRoles`: `keyRoles` holds only roles and method identifiers
(VTI-KEY-150), and a method absent from `keyRoles` is already relied on for nothing
(VTI-KEY-092), so a revoked method kept in `verificationMethod` is inert to a VTI verifier
and refused by a generic one. `revoked` is used **only** for compromise; a VTA **MUST NOT**
set it on a planned retirement, because a verifier reading it applies VTI-KEY-133 and
refuses everything the key signed that is not otherwise proven earlier.

### 9.2 The compromise time

`compromisedSince` is the earliest instant from which the key is to be treated as
compromised. A producer **SHOULD** err early; where it cannot establish the time it **MUST**
give the time the key was first published. Every proof between the real compromise and the
declared instant is one a verifier will accept (T8). A `compromisedSince` in the future is
refused (`vta/dids/keys/revoke:compromiseTimeInFuture`).

### 9.3 Emergency replacement

A revocation has **no overlap** (VTI-KEY-123) and is never blocked (§6.4). Where revoking
would leave the role with no active key — or the caller asks — the VTA generates (or, for
`operational` and `messaging`, derives at a fresh path) a replacement **in the same
change**, published `active` at once, with no cache-horizon wait. A verifier with a cached
document meets a signature by an unknown key and must re-resolve (VTI-KEY-134): the price
of not trusting a stolen key for a day. The replacement of a revoked `operational` or
`messaging` key **MUST NOT** be derived from the same path or any path derivable from
material the compromise exposed; where the compromise may have exposed the seed (T2),
replacements of every derived role **MUST** be generated, and the operator told to plan a
new identity.
The replacement of a revoked ML-KEM `messaging` key is an ML-KEM key of the same or a
higher parameter set, and of a revoked `mlkem1024p384` key another `mlkem1024p384` key
(§14 item 7).

### 9.4 Compromise of the change authority

`keys/revoke` with `role: update` takes a `scope`:

- **`key`** — one routine update key is believed exposed, the VTA's boundary is not (a key
  leaked through a signing side channel, say). The VTA moves the authority to its committed
  routine successor and commits fresh successors, carrying the recovery commitment forward.
- **`boundary`** — level 3 only. The VTA's boundary may be compromised, so its routine
  successor is too. Only the recovery key can authorize the change. The VTA computes the change — revealing
  the recovery key, revoking the routine keys, publishing replacements for every role key
  the compromise reached, and committing a fresh routine successor **and a fresh recovery
  commitment** supplied with its proof of possession — and answers `awaitingRecoveryProof`
  with a `RecoverySigningRequest`. The recovery custodian checks the change itself, signs
  it, and the proof is returned as `recoveryProof` on the apply request. A recovery key is
  used once: every change that reveals it commits a new one (VTI-KEY-128).

At level 2 there is no recovery key, so `scope: boundary` is refused with
`vta/dids:assuranceLevelMismatch`: a level-2 identity whose VTA may be compromised **MUST**
be deactivated, if the operator still can, and a successor identity created
(VTI-KEY-124) — the method-specific deactivation (for did:webvh, `vta/webvh/dids/delete`;
for did:webs, a rotation to no next keys, as the profile's §1 says) is the instrument. Where no uncompromised committed key remains at level 3 — the recovery
key is lost or exposed too — the same applies. A VTA **MUST NOT** go on operating an
identity whose history it no longer solely controls.

### 9.5 Loss of the VTA

At level 1 and level 2, a lost VTA is recovered by restoring its backup, which carries the
identity's keys; `recover` refuses such an identity with `vta/dids:assuranceLevelMismatch`.

At level 3, when a VTA is lost (T4), its generated keys are gone and nothing restores them:
they are not in any backup (§5.5). A replacement VTA takes the identity over with
[`vta/dids/recover`](../../recover/1.1/spec.md): it obtains the identity's history, generates
new `attestation`, routine `update` and — where the lost VTA's seed is not available —
`operational` and `messaging` keys, and computes one change that reveals the recovery key,
publishes the new keys, retires the lost `attestation` keys, and commits a fresh routine
successor and recovery commitment (VTI-KEY-117). The custodian signs it as in §9.4. Where
the loss may have exposed the keys rather than destroyed them, the lost keys are revoked,
not retired. Afterwards the node re-signs every status list at once and re-issues every
other attestation artefact in force no later than its renewal.

### 9.6 Re-issuance after an attestation-key compromise

A revoked `attestation` key makes everything it signed suspect from `compromisedSince`
(VTI-KEY-133). The node **MUST** re-sign every status list under a sound attestation key
at once — a status list nobody can trust re-admits everyone suspended — and **MUST**
re-issue, under a sound key, every attestation artefact still in force that its VTA's
signing record (VTI-VTA-006) shows it issued, with identical claims and expiry. For a VTC
that is [`vtc/credentials/reissue`](../../../../vtc/credentials/reissue/0.1/spec.md). The
revocation's response states the obligation in `followUp`, and its preview warns
`attestationReissuanceRequired`.

## 10. Overlap by role

### 10.1 The cache horizon

The **cache horizon** of a change is its publication time plus the longer of the
document's stated validity period (the method profile's TTL, VTI-KEY-060) and the
**verifier cache cap** — the oldest copy of a document a verifier may rely on (VTI-KEY-134,
24 hours). After it, no conforming verifier or sender acts on a copy older than that
change. A VTA **MUST** use the cap the VTI specification publishes, **MUST NOT** use a
shorter one, and reports the horizon as `cacheHorizonAt`.

### 10.2 Phases of a planned rotation

| Phase | Change | Successor | Predecessor | Earliest |
|---|---|---|---|---|
| **0. Deliver** | none — only where a holder of record holds the role (§22.2): the successor is delivered to the holder, which proves it holds it | `pending` | `active` | — |
| **1. Publish** | successor added to the role's relationship and `keyRoles` | `staged` | `active` | — |
| **2. Wait** | none | `staged` | `active` | until the cache horizon of change 1 |
| **3. Switch** | none — the VTA signs (or prefers) the successor, never again the predecessor | `active` | `retiring` | `activatesAt` ≥ cache horizon |
| **4. Retire** | predecessor removed | `active` | `retiring` until its hold ends (§8), then `retired` | `overlapUntil` > `activatesAt` |

Phase 0 is skipped where no holder of record holds the role. Where one does, phase 1 waits
for its proof of possession, and phases 3 and 4 also wait for its acknowledgement of the
switch (§22.3).

A VTA **MUST NOT** switch before the cache horizon, **MUST NOT** end a planned overlap by any
means before the horizon has passed and the successor has switched
(`vta/dids/keys/retire:notYetActive`, `vta/dids/keys/rotate:overlapTooShort`), and **MAY**
abort at any phase before retirement by retiring the successor, except where a holder of record
holds the role (§22.8).

### 10.3 By role

| Role | During the overlap | At retirement |
|---|---|---|
| `attestation` | Both in `assertionMethod` and `keyRoles`; new artefacts signed only by the active key | Predecessor removed and **destroyed**; what it signed verifies against the version current at issuance (VTI-KEY-132) |
| `operational` | Both in `authentication`; new traffic signed only by the active key; a peer accepts either | Predecessor removed and destroyed |
| `messaging` | Both in `keyAgreement`; the VTA, or the holder of record (§22.2), holds both private halves and decrypts with either; the predecessor stays first among the keys of its algorithm until the holder has switched; senders may encrypt to either and **SHOULD** prefer the later, which phase 0 guarantees the holder already holds | Predecessor removed and **destroyed**. Where a holder of record holds it, it is destroyed when its hold ends (§8): until then only the holder decrypts with it, and the key owner releases it to the holder alone. A message to it afterwards is refused with a decryption failure that tells the sender to re-resolve |
| `update` | **No overlap.** The authority moves to a committed successor in one change, as the method profile says | — |
| `authenticator` | Not rotated; a person enrols a new passkey and removes the old | — |

A revocation has no overlap in any role (§9.3).

## 11. What a caller sees

`keys/list` answers in one of two projections and says which in `projection`:

- **`public`** — what the published document and history already tell anyone who resolves
  the identity: each published key's verification method, role, algorithm, public half,
  `active` or `revoked` state with `compromisedSince`, the update keys the method reveals,
  `recoveryCommitted`, and each rotation's kind, state and version identifiers. It **MUST
  NOT** include `pending` keys, the `staged` and `retiring` distinctions, deadlines,
  custody, boundaries, labels, initiators, approvers or reasons. `staged` and `retiring` are
  withheld because together they tell an observer which published key the VTA is not
  signing with — the one whose misuse would be noticed last.
- **`custody`** — the public projection plus custody. Only for the callers §7 names.

A VTA **MUST NOT** echo a `reason` or a boundary label into anything published.

## 12. Audit

A VTA **MUST** append an audit row ([`audit/_shared/0.1`](../../../../audit/_shared/0.1/audit.schema.json)
`AuditEnvelope`) for every one of these, **including refusals**:

| `action` | When |
|---|---|
| `did.create` | An identity was created, left pending, or refused |
| `did.upgrade` | An identity's key assurance level was raised, left pending, or refused |
| `did.keys.preview` | A preview was computed and stored |
| `did.keys.approval` | An approval bound to a preview was recorded or declined, with its evidence kind |
| `did.keys.add`, `did.keys.rotate`, `did.keys.retire`, `did.keys.revoke`, `did.update` | A change was applied, left pending, or refused |
| `did.keys.recoveryRequested`, `did.keys.recoveryProof` | A recovery signing request was issued; a recovery proof was received and verified or refused |
| `did.keys.recover` | A replacement VTA took an identity over |
| `did.keys.activate`, `did.keys.autoRetire` | The VTA switched or retired on schedule |
| `did.keys.deliver`, `did.keys.holderConfirmed` | New keys were sent to a holder of record; a gate was met for one, with the holder's or the administrator's identifier |
| `did.changes.advance`, `did.changes.abort` | An administrator confirmed a gate for a holder, or ended a change, or was refused |
| `did.changes.request`, `did.changes.request.decline` | A holder of record asked for a rotation, or was refused the asking; an administrator declined it |
| `did.owner.set` | The key owner was changed, or refused |
| `did.keys.destroy` | A retired key's private half was destroyed |
| `did.keys.expired` | A pending plan expired unapplied |

`actor` is the authenticated caller (for scheduled actions and a quorum's final apply, the
initiator whose authorization it acts under); `target` is the identity; `detail` carries the
role, verification-method identifiers and public-key fingerprints, base and resulting
version identifiers, `previewId` and `rotationId`, approvers with evidence kinds,
`compromisedSince`, `scope`, and the refusal code. It **MUST NOT** carry private key
material or boundary labels. A refusal of an `attestation` or `update` operation is the row
an incident review reads first; a VTA that audits only successes has no record of the
attempts that matter.

## 13. Judging material signed before a change

The VTI specification's *Judging material signed before a rotation* (VTI-KEY-130 to 135)
is normative. These tasks produce the evidence it relies on:

- A **retired** key's proofs are judged against the identifier version current at
  issuance, resolved by version (method profile, §3.3 item 3). For an attestation key the
  retiring change bounds the issuance time of everything it signed, because the key was
  destroyed (VTI-KEY-132).
- A **revoked** key's proofs are accepted only on evidence the signer cannot backdate that
  they predate `compromisedSince` (VTI-KEY-131). A `created` value in the proof, a
  credential's `validFrom`, or any other date the signer wrote is never such evidence (T8).

## 14. Algorithm agility and post-quantum keys

1. **No silent downgrade.** A successor keeps its predecessor's algorithm unless the request
   names another (`keyType`), and a named one must suit the role (§2.2) and be in the VTA's
   accepted set (VTI-KEY-013). A key-role template's layout mints every algorithm it lists,
   and a VTA that cannot mint one refuses the creation (`unsupportedKeyType`) rather than
   substituting — the template v2 preference fallback does not apply to key roles, because
   a fallback is a downgrade nobody approved. A `keyType` can also take an algorithm away from
   the role: rotating its Ed25519 and its ML-DSA-65 key into `ed25519` leaves it without
   ML-DSA. From [`keys/rotate/1.7`](../../keys/rotate/1.7/spec.md) the preview warns
   `roleLosesAlgorithm` and names the algorithms, so that the person who approves sees it.
2. **Proof sets.** A role may hold keys of several algorithms — an Ed25519 and an ML-DSA-44
   `attestation` key, or an ML-DSA-87 one under `mldsa87-jcs-2024` (§2.2) — that sign as a
   proof set (VTI-KEY-103), and a verifier evaluates every
   proof in its accepted set and refuses on any failure (VTI-KEY-102). A post-quantum key
   joins a role with [`keys/add`](../../keys/add/1.0/spec.md); a classical key leaves it,
   once verifiers are ready, with `keys/retire`, whose preview warns
   `roleWillHaveNoClassicalKey`.
3. **No conversion from another key.** An `x25519` key **SHOULD** be generated or derived
   as X25519. A VTA **MUST NOT** publish an X25519 key computed from a published key or from
   a key of another role, even where a method's guidance suggests it: it would make the
   messaging key a function of the operational key, or of the change authority. An X25519
   key computed from an Ed25519 key that exists only for it, on a path of its own and
   published nowhere, is not such a key (§5.1). This follows VTI-KEY-184 as it is being
   narrowed; the amendment to the VTI specification is pending, and until it lands
   VTI-KEY-184's text forbids every X25519 key computed from an Ed25519 key.
4. **The change authority** uses what the method profile accepts. Commitment by hash keeps a
   committed key's public half unpublished until it is used, so a recovery key committed by
   hash is not exposed to an adversary who can recover private keys from public ones
   (T9) for as long as it is unused.
5. **Retiring an algorithm** (VTI-KEY-013) is a rotation of every key using it, role by
   role, through these tasks.
6. **ML-KEM keys and the tasks still on 0.3.** [`keys/retire/1.2`](../../keys/retire/1.2/spec.md)
   and [`keys/revoke/1.2`](../../keys/revoke/1.2/spec.md) reference 0.3, whose `KeyType`
   has no `mlkem768` or `mlkem1024`, and so cannot name an ML-KEM key in a request or report
   one in a response. A VTA **MUST** refuse a request to either that names an ML-KEM key, or
   whose response would have to carry one, with `vta/dids:unsupportedKeyType`, and **MUST
   NOT** answer it with the key left out. `keys/retire/1.2` predates this rule and does not
   declare the code; a client of it **MUST** treat it as the non-retryable refusal §17
   defines. [`keys/retire/1.3`](../../keys/retire/1.3/spec.md) and
   [`keys/revoke/1.3`](../../keys/revoke/1.3/spec.md) reference 0.4 and carry ML-KEM keys
   like any other: a rotation involving one is completed or aborted with `keys/retire` 1.3,
   and an ML-KEM key believed compromised is revoked with `keys/revoke` 1.3 (§9).
7. **Replacing a revoked ML-KEM key.** The replacement of a revoked ML-KEM key (§9.3) is an
   ML-KEM key of the **same or a higher** parameter set: an `mlkem1024` key is replaced only
   by an `mlkem1024` key, an `mlkem768` key by an `mlkem768` or an `mlkem1024` key. Neither is replaced by an `x25519` key, nor an `x25519`
   key by an ML-KEM one: the two are separate keys of the role (§2.2), and swapping one for
   the other would silently remove the post-quantum key agreement, or the classical half of
   the hybrid, the role was publishing (item 1). A revoked or lost (`recover`) `mlkem1024p384` key is replaced only
   by an `mlkem1024p384` key: it is a different KEM from the ML-KEM keys, so neither replaces
   the other. A VTA **MUST** refuse any other `keyType` with `vta/dids:unsupportedKeyType`.
8. **Leaving no ML-KEM key.** A change that removes the last ML-KEM key from an identity's
   `keyAgreement` — a retirement, a revocation with no ML-KEM replacement, or an aborted
   rotation — **MUST** also remove from the same version of the document anything that tells
   a sender to use a post-quantum key agreement with it, such as an entry for a post-quantum
   profile in a messaging service's `accept` list: a sender that follows the advertisement
   finds no key to encapsulate to, and [`keys/_shared/0.5` §8.2](../../../../keys/_shared/0.5/CONVENTIONS.md#82-checking-a-method-before-encrypting-to-it)
   makes that an error, not a fallback. The preview's `document` shows the removal. An
   `mlkem1024p384` key is not an ML-KEM key for this item: it serves no DIDComm envelope, and
   removing it removes no advertisement.
9. **`mlkem1024p384` and the tasks still on 0.5's key types.** An earlier version of a task that
   now references 0.7 — [`keys/add` 1.5](../../keys/add/1.5/spec.md),
   [`recover` 1.5](../../recover/1.5/spec.md) and [`upgrade` 1.5](../../upgrade/1.5/spec.md)
   among them — pins `keys/_shared/0.5`'s `KeyType` and cannot name an `mlkem1024p384` key in a
   request or report one in a response. A VTA **MUST** refuse a request to any of them that
   names one, or whose result would have to carry one because the identity holds one, with
   `vta/dids:unsupportedKeyType`, and **MUST NOT** answer it with the key left out; the `message`
   **SHOULD** name a version that can carry it (the list at the head of this file). A version
   that predates this rule and does not declare the code: a client of it **MUST** treat the
   answer as the non-retryable refusal §17 defines. [`posture/set` 1.1](../../posture/set/1.1/spec.md)
   is in this set: it pins `keys/_shared/0.5`'s `KeyType` and the 0.6 conventions, which do not
   contain this version's §2.2 or §21.3, so its `Response.keys[]` cannot list the key, and a VTA
   **MUST** refuse a posture change that would carry or retire one (a raise of a level-1
   identity carries it, §3.5 item 2) with `vta/dids:unsupportedKeyType`. A posture change a
   0.7-aware task serves still neither adds nor removes the key (§21.3). [`create/1.6`](../../create/1.6/spec.md)
   and [`update/1.4`](../../update/1.4/spec.md) keep their references because neither can name
   or carry the key: `create` mints none and an `update` changes no key.

## 15. The `keyRoles` property

`keyRoles` lives **in the identifier document**, as a top-level member — not in the method's
own parameters, which differ by method and which many resolvers do not return, and not in a
linked resource, which a verifier would have to fetch and trust separately. It is a map from
each registered role the identity uses (except `update`) to a non-empty array of
verification-method identifiers (VTI-KEY-090, VTI-KEY-095).

Its JSON-LD term definition is fixed by the VTI specification (VTI-KEY-096):

```json
{
  "@context": {
    "keyRoles": {
      "@id": "https://w3id.org/vti#keyRoles",
      "@container": "@index",
      "@type": "@id"
    }
  }
}
```

The role names are index keys: they are VTI registry identifiers, compared as strings, not
IRIs. A document using it adds the VTI key-roles context (`https://w3id.org/vti/v1`) to its
`@context`. A VTA **MUST** render it from the roles it holds, never from a template.

## 16. `authenticator` keys (passkeys)

A passkey verification method is a key on a **person's** authenticator, enrolled by the
WebAuthn ceremony ([`vta/passkey-vms/*`](../../../passkey-vms/)), whose private half no VTA
holds. It has a role of its own, `authenticator`, because no other role fits it: it is not
the node's voice (`operational`), because it is held by a person and not the node; and it
signs no Data Integrity proof, only WebAuthn assertions.

1. An `authenticator` key is listed in `authentication` and `keyRoles.authenticator` of the
   identity of the **person who holds it** — their persona — and nowhere else.
2. It is **never** permitted on the durable identity of a VTA, a VTC or a VTN, or of any
   integration. A person's device in a node's document is a key the node does not hold
   that can speak as the node (T1 without even a compromise), and it lists a person in a
   node's public document (T10, VTI-KEY-151). The passkey ceremony **MUST** refuse such an
   identity, and `keys/add` refuses the role for every identity
   (`vta/dids:notApplicableToRole`).
3. A verifier **MUST** accept an `authenticator` key only for a WebAuthn assertion — sign-in,
   or `webauthn` step-up evidence (§6.3) — and **MUST NOT** accept a Data Integrity proof
   under it. A verifier of operational material accepts only `operational` keys. The two
   share `authentication`, and `keyRoles` is what tells them apart (VTI-KEY-073).
4. It is removed by the passkey ceremony's revoke, or for compromise (a lost device) by
   [`keys/revoke`](../../keys/revoke/1.0/spec.md), which the person the identity represents
   may also request. It is not rotated, added or retired by these tasks.

## 17. Family error codes

Carried by the `vta/dids` family namespace
([SPEC §8.5](/SPEC.md#85-extension-by-individual-trust-task-specifications) rule 2). Every
task that can reach one **MUST** declare it.

```yaml
- code: vta/dids:notFound
  meaning: No such identity is held by this VTA, or the caller cannot reach its context.
  retryable: false
- code: vta/dids:keyNotFound
  meaning: The named key is not a key of this identity in the stated role and state.
  retryable: false
- code: vta/dids:versionConflict
  meaning: The identity's latest version no longer matches `expectedVersionId`.
  retryable: false
- code: vta/dids:previewStale
  meaning: The `previewId` is unknown, expired, applied, computed against a superseded version, or for a different request.
  retryable: false
- code: vta/dids:stepUpRequired
  meaning: Policy requires a step-up bound to this change's preview; `details.stepUpRequest` carries it and `details.preview` the plan.
  retryable: true
- code: vta/dids:unsupportedKeyType
  meaning: The key type cannot serve the role, is not in the VTA's accepted set, or cannot be minted by this VTA; or the task version cannot carry the key the request names or the identity holds (§14 item 9).
  retryable: false
- code: vta/dids:wouldEmptyRole
  meaning: The change would leave the role with no active key.
  retryable: false
- code: vta/dids:rotationInProgress
  meaning: The role already has a change staged, overlapping or awaiting approval or a recovery proof.
  retryable: false
- code: vta/dids:recoveryCommitmentRequired
  meaning: The identity would have no recovery commitment, or the offered one is not in another protection boundary or lacks a valid proof of possession.
  retryable: false
- code: vta/dids:recoveryProofInvalid
  meaning: The recovery proof does not verify over the previewed change under the committed recovery key.
  retryable: false
- code: vta/dids:notKeyRoleIdentity
  meaning: The identity was not created with key roles. These tasks do not operate on it; create a new identity with key roles instead.
  retryable: false
- code: vta/dids:methodNotEligible
  meaning: The identity's DID method has no profile, or its profile is ineligible for key roles; `details.missing` lists the criteria it fails.
  retryable: false
- code: vta/dids:methodParameterUnsupported
  meaning: A `methodParameters` member is not defined by the method profile, or may not change after creation.
  retryable: false
- code: vta/dids:notApplicableToRole
  meaning: The operation or a member given does not apply to this role.
  retryable: false
- code: vta/dids:assuranceLevelMismatch
  meaning: The operation or a member given needs a different key assurance level from the identity's or the request's — a recovery commitment, `scope: boundary` or `recover` below level 3, or a change that would lower the level.
  retryable: false
- code: vta/dids:witnessRequired
  meaning: A level-3 identity under a method with witnesses must be witnessed by a witness enforcing the level and the recovery commitment, unless the method profile's next-key threshold stands in for one (§5.4); the request names none, or would remove the last.
  retryable: false
- code: vta/dids:pqRequired
  meaning: The identity's posture is `pq`, and the request, its proof or the channel it came over lacks the post-quantum protection §21.5 requires — a request proof with no verifying ML-DSA proof, or a message that opened only under a classical key.
  retryable: false
- code: vta/dids:postureUnsupported
  meaning: The identity cannot hold the requested posture — its method cannot publish a key the posture suite needs, it is below key assurance level 2 and cannot be raised in place, or the VTA cannot mint a key the suite needs; `details.missing` names what is missing.
  retryable: false
- code: vta/dids:ownIdentityClassical
  meaning: The request would set another identity to `pq` while the VTA's own identity is `classical`, so the VTA could no longer reach it (§21.5).
  retryable: false
- code: vta/dids:heldElsewhere
  meaning: The change would remove or replace a key a holder of record holds before the holder holds its successor (§22.5). `details.holders` names the evidence and `details.safeSequence` the order to follow; the request may be re-sent with `acknowledgeHolderBreak` where §22.5 allows it.
  retryable: false
- code: vta/dids:wouldStrandTransport
  meaning: The identity is one the VTA's own transport depends on, and the change would remove, revoke or replace a key its holder has not proved it holds the successor of (§22.4). No member of the request overrides it; the change is available only offline.
  retryable: false
- code: vta/dids:lastKeyOfRole
  meaning: The revocation would leave a role or verification relationship of a held identity with no other key its holder holds (§22.4). It is available only through the VTA's offline command.
  retryable: false
- code: vta/dids:notOwner
  meaning: This VTA is not the identity's key owner (§22.1); `details.owner` names the party that is.
  retryable: false
- code: vta/dids:partyToChange
  meaning: The caller holds keys of the change, is the identity being changed, or asked for the change (§22.8). It may ask, and answer for what it has loaded; an administrator who is not a party decides.
  retryable: false
- code: vta/dids:holderNotConfirmed
  meaning: The change is waiting on the holder of record's proof of possession or acknowledgement (§22.3), and the request would move it past that gate.
  retryable: true
- code: vta/dids:capabilityStranded
  meaning: The change would leave a service advertising a capability no remaining key serves (§22.6), and the request does not also change the service.
  retryable: false
```

## 18. Adding a method

A method is added by publishing its profile — a `method-profiles/<name>.md` under §3.3's
headings and, where it takes parameters, a `method-profiles/<name>-parameters.schema.json` — in a new
version of this shared folder. Nothing in this document, the shared schema or the task
schemas changes: `DidMethodName` is a pattern, `methodParameters` is validated against the
profile, and `PublishedArtifact` and `RecoverySigningRequest` carry the method's own forms
as data. A profile that cannot meet §3.2 says so and declares the method ineligible, which
is also a profile: the refusal it produces is then a statement, not an accident.

A profile also states, under a tenth heading, **Summary details**: the member a
`DidSummary` carries for the method under `methodDetails` (§20.3), and how the method's
records map onto the summary's common members. A method a VTA lists but that is
ineligible for key roles — `did:key` — has a profile for that heading alone.

## 19. Threshold custodians need no ceremony tasks

An earlier draft outlined a `vta/threshold/*` family — distributed key generation, signing
rounds, refresh and liveness — for a threshold custodian built on a threshold signature
scheme. This version's threshold custodian is a condition over whole keys (§5.7), so none of
that exists: each member signs the entry with its own key, the only message between VTAs is
the `RecoverySigningRequest` the family already defines, and liveness is each member signing
a domain-separated challenge that is never a change of any identity (VTI-KEY-217).

## 20. Every identity: list, get and methods

A VTA holds identities of several methods. Which ones it holds, and what each is, is one
question whatever the method, and the three tasks below answer it once. What a method's
identities *do* — creation, updates, rotation, their logs and key event logs, deletion —
stays with that method's tasks, and with the key-role tasks above for a key-role identity.

### 20.1 Which identities are summarised

A VTA **MUST** summarise every identity it holds a record of, at any key assurance level
and under any method it holds a profile for:

- an identity of a method with records of its own — `did:webvh` and its `did:scid:vh:1`
  form, `did:webs` — whether created by a method's own `create` task, by `vta/dids/create`,
  by provisioning, or as the VTA's own identity;
- a `did:key` the VTA minted, which it holds as a key record whose id is the DID's own
  `did:key:<multibase>#<multibase>` form ([`method-profiles/key.md`](../0.5/method-profiles/key.md)).

It **MUST NOT** summarise a DID it holds no record of — one it resolves, one an ACL entry
names, one it minted and handed away without keeping (a `did:peer` sealed into a
provisioning bundle). `methods/list` says which methods are listed, so a caller knows the
answer is not every identifier the VTA ever made.

One identity is **one summary**. A `did:scid:vh:1` identity is summarised once, in the form
it is presented in, with its other form in `alsoKnownAs`.

### 20.2 Who sees what

Authority is **access to each identity's context**, applied per identity, exactly as for
any other context-scoped record. A VTA **MUST NOT** disclose an identity whose context the
caller cannot reach: `list` leaves it out, and a `list` narrowed to such a context answers
an empty page; `get` answers `vta/dids/get:notFound`, the same as for a DID it does not
hold. An identity with no context — which only an unrestricted caller can reach — is
summarised to that caller alone.

### 20.3 The summary

A `DidSummary` ([`did-summary.schema.json`](../0.2/did-summary.schema.json)) carries what every
identity has, whatever its method, and `methodDetails` for what only its method has, keyed
by the method's `DidMethodName` and defined by its profile's Summary details. A consumer
**MUST** ignore a `methodDetails` member it does not recognise: a method is added by a
profile, never by changing the schema, and a client predating the profile still reads the
common members.

- `signingKeyId` and `keyAgreementKeyId` are the VTA's ids for the keys the identity
  currently signs and agrees keys with — what a client needs to have the VTA act as the
  identity. They are absent where the identity has no such key, never guessed.
- `class` is the DID class it was created in (VTI-KEY-190 – 193), absent where none was
  recorded. A VTA **MUST NOT** infer a class it did not record.
- `primary` is whether the identity is its context's own DID.
- `deactivated` is whether the identity has been ended. A `list` leaves deactivated
  identities out unless asked for them.

### 20.4 Methods

`methods/list` reports, for each method the VTA holds a profile for: whether its
identities are `listed` (§20.1), whether the VTA will `create` one now — the build *and*
its configuration, so a method switched off is reported switched off — the DID classes a
creation may state, and the task types that serve the method's identities. A client
**SHOULD** decide what to offer for an identity from this answer rather than from the DID
string's prefix, so that a method added to the VTA reaches it without a client release.

## 21. Cryptographic posture

An identity's post-quantum keys, the document entries that advertise them and what the
identity refuses are not chosen one key at a time. An identity declares one **cryptographic
posture**, and a VTA derives all three from it. One value replaces per-key choices that a
client, a template and a VTA would otherwise each make, and that other parties would each read
differently.

| Posture | Keys | Sends | Accepts | Signs |
|---|---|---|---|---|
| `classical` | Ed25519, X25519 | classical | classical | Ed25519 |
| `hybrid` | the classical keys and the suite's post-quantum keys (§21.2) | post-quantum wherever the peer supports it, classical otherwise | both | Ed25519, and ML-DSA beside it where §21.5 calls for a proof set |
| `pq` | the same keys as `hybrid` | post-quantum only | post-quantum only | a proof set: Ed25519 and ML-DSA |

`pq` publishes the same keys as `hybrid`. DIDComm's post-quantum envelope and the Trust
Spanning Protocol's only post-quantum KEM are hybrids that combine X25519 with ML-KEM, and a
DID method may mandate classical proofs on its log (did:webvh does). So `pq` means
post-quantum protection is **required** on every channel, not that classical keys are absent.
A hybrid is secure while either of its halves holds.

### 21.1 The declaration

An identity's posture is declared in its identifier document as a top-level member, beside
`keyAssurance` (§3.4.2):

```json
"cryptoPosture": "hybrid"
```

Its value is a `CryptoPosture` ([`key-roles.schema.json`](key-roles.schema.json)). Its JSON-LD
term is `{ "@id": "https://w3id.org/vti#cryptoPosture" }`, in the VTI key-roles context
beside `keyRoles` (§15) and `keyAssurance`.

1. **Only a key-role identity declares one.** `hybrid` and `pq` need key roles: the
   post-quantum keys are role keys (§21.2). A VTA **MUST NOT** declare a posture on a level-1
   identity, and raises one in place to level 2 when it is asked to set `hybrid` or `pq`
   (§21.7). `classical` is the posture of every identity that declares none.
2. **Only the full suite declares `hybrid` or `pq`.** A VTA **MUST** declare `hybrid` or `pq`
   only in a version that holds every key §21.2 and §21.3 require of that posture. Until then
   it declares nothing, so a level-2 identity holding some post-quantum keys — an ML-DSA-44
   `attestation` key and an ML-KEM-1024 `messaging` key, say — is `classical` with
   post-quantum keys, not `hybrid`.
3. **Declared, then capped.** A party reading a document takes the declared posture and caps
   it at what the document publishes, as §3.4.3 caps the declared level: a document declaring
   `hybrid` whose `operational` role holds no ML-DSA key is `classical` for signing, and a
   reader that reports posture reports the gap. A party **MUST NOT** treat a document as
   `hybrid` or `pq` on the strength of its keys alone; an ML-KEM key already published with
   `didcomm/v2;env=pq-hybrid` in a service's `accept` list keeps working for DIDComm as
   [`keys/_shared/0.5` §8](../../../../keys/_shared/0.5/CONVENTIONS.md#8-ml-kem-key-agreement-verification-methods)
   defines, whatever the document declares.
4. **One reading.** Every party that acts on a posture — the VTA, a mediator, a sender, a
   console — **SHOULD** derive it with one implementation of items 2 and 3 rather than its
   own, so that two parties never disagree about the same document.

### 21.2 The posture suite

The keys a posture requires are fixed by a **posture suite**. This version defines suite
`2026`; a later suite (CNSA 2.0 strength, say) is reached by rotating keys, not by new
members.

| Role (relationship) | `classical` | `hybrid` and `pq` add | Used for |
|---|---|---|---|
| `operational` (`authentication`) | `ed25519` | `mldsa65` | Trust Task request and response proofs, TSP signatures, audit checkpoints |
| `attestation` (`assertionMethod`), where the identity has the role | `ed25519` | `mldsa44` by default; `mldsa65` or `mldsa87` where the identity chooses it, each a draft suite (§2.2) | credentials, status lists |
| `messaging` (`keyAgreement`) | `x25519` | `mlkem1024` where the document has a DIDComm service; `mlkem768x25519` where it has a TSP service (§21.3) | the DIDComm hybrid envelope; TSP's hybrid HPKE |
| `update` (the method's change authority) | as the method profile accepts | the same, with pre-rotation required (§21.3) | the identifier's log |

1. **ML-DSA-65 is operational.** Trust Spanning Protocol Rev 3 §8.1 mandates ML-DSA-65, and
   the `operational` key signs TSP messages, so the suite's operational key is `mldsa65`,
   signing Data Integrity proofs under `mldsa65-jcs-2024`, a draft suite (§2.2).
2. **ML-DSA-44 attests by default.** Attestation artefacts are verified by third parties, and
   `mldsa44-jcs-2024` is the suite a published W3C draft defines. An identity **MAY** choose
   `mldsa65` or `mldsa87` instead; the VTA records the key's suite as a draft suite in its key
   record and warns `draftSuite` in the preview. A draft mark is removed when a published W3C
   draft defines the suite, and no key is minted again for it.
3. **No sealed-transfer key.** No posture publishes a key for sealed transfer. A party that
   receives a sealed transfer supplies a fresh key in its own signed request, as the
   sealed-transfer tasks define; a VTA **MUST NOT** seal to a key a posture published.
4. **Not minted by any posture:** `mlkem768`, which senders keep accepting where it is already
   published, `p256`, and `mlkem1024p384`, which an operator adds by request (§2.2) and which
   counts toward no posture (§21.1 item 2, the table above).

### 21.3 Keys follow services

A VTA mints a key-agreement key only for a channel the identity's document has:

1. an `mlkem1024` `messaging` key where the document has a DIDComm messaging service;
2. an `mlkem768x25519` `messaging` key where it has a TSP service (`TSPTransport`).

No service the document has calls for an `mlkem1024p384` key, which serves JOSE `HPKE-10-KE`
and so no service channel of this section: a VTA mints one only when asked (§2.2), publishes
it in `keyAgreement` only (§2.2), and neither adds nor removes one when a posture or a service
changes. It is not one of the keys a posture requires, so holding or lacking one changes no
identity's posture (§21.1 item 2 and the §21.2 table), and removing the last one triggers no §14 item 8 clean-up.

A change that adds such a service to a `hybrid` or `pq` identity adds its key in the same
version, and a change that removes the last such service retires the key in the same version
(§14 item 8 applies to the `mlkem1024` key). Every key is minted from the VTA's own key
material under the custody rules of §5 for its role; none is computed from another key
(§14 item 3).

Under a method whose log is signed by the update key with a classical algorithm, a `hybrid`
or `pq` identity **MUST** have pre-rotation on: a committed next key is not exposed until it
signs, so an adversary able to recover private keys from public ones cannot forge the next
entry. A posture change turns it on in the same version where it is off
(`requirePreRotation`).

### 21.4 DIDComm `accept` lists

A VTA renders each DIDComm messaging service's `accept` list from the posture:

| Posture | `accept` holds |
|---|---|
| `classical` | the classical profiles only; no `didcomm/v2;env=pq-hybrid` |
| `hybrid` | `didcomm/v2;env=pq-hybrid` and the classical profiles |
| `pq` | `didcomm/v2;env=pq-hybrid` only |

So a classical sender that honours `accept` stops before it sends to a `pq` identity.

### 21.5 What a posture requires of each surface

A party holding a `hybrid` or `pq` identity **MUST** behave as follows, and a party
communicating with one **SHOULD**:

| Surface | `classical` | `hybrid` | `pq` |
|---|---|---|---|
| DIDComm received | classical | hybrid or classical | hybrid only; anything else is refused |
| DIDComm sent | classical | hybrid where the peer is `hybrid` or `pq`, classical otherwise | hybrid only; a classical peer is refused, naming its posture |
| TSP encryption | X25519 HPKE | the hybrid KEM where the receiver publishes it, X25519 otherwise | the hybrid KEM only |
| TSP signature (one per message) | Ed25519 | ML-DSA-65 where the receiver declares `hybrid` or `pq`, Ed25519 otherwise | ML-DSA-65 only, signed-only messages included |
| Trust Task proofs it signs | Ed25519 | a proof set, Ed25519 and ML-DSA-65, where the recipient's effective posture is `hybrid` or `pq` and it is known to accept one (for example, because it sent one, or because it is declared `pq`), or the task's specification requires the ML-DSA proof, or it is a reply (item 7); one Ed25519 proof otherwise | a proof set: Ed25519 and ML-DSA-65 |
| Trust Task proofs it verifies | as today | requires the ML-DSA proof wherever the signer publishes an ML-DSA key | also refuses a signer that publishes no post-quantum key |
| Sealed transfer it accepts | the configured floor | version 2 or later | version 3 only |

1. **The Ed25519 proof stays under `pq`.** A `pq` verifier requires the ML-DSA proof, so the
   Ed25519 one weakens nothing, and classical and `hybrid` verifiers keep working. `pq` is
   what a verifier requires, not what a signer leaves out.
2. **A refused request.** A `vta/dids` task that a `pq` identity refuses for want of
   post-quantum protection answers `vta/dids:pqRequired`.
3. **A mediator relays.** A service acting for other parties — a mediator — applies its own
   posture to what is addressed to it: forward wrappers, its own authentication, Trust Tasks
   and administration. It relays other parties' inner messages untouched, and each recipient
   enforces its own posture, unless the recipient's account asks the service to enforce it
   there (as the mediator's account tasks define).
4. **The VTA keeps its reach.** A VTA **MUST** refuse to set an identity to `pq` while its own
   identity is `classical` (`vta/dids:ownIdentityClassical`): it could no longer reach a
   mediator or service it manages.
5. **Cut-off and caches.** A change to `pq` warns `classicalPeersCutOff`, and every posture
   change warns `cachedDocumentsSendClassical`: a sender holding a cached copy of the document
   keeps using the keys it lists until it resolves the identifier again.
6. **Which published key counts.** The ML-DSA proof is required where the signer's document
   lists an ML-DSA key under the verification relationship named by the proof's `proofPurpose`
   ([SPEC.md §4.7.4](/SPEC.md#474-proof-sets)); a key listed only under another relationship does
   not require it.
7. **Replies carry both signatures.** A service with both kinds of keys always answers with both
   signatures, and all clients must be able to check both before a service is switched to
   `hybrid`. So a service whose document lists an Ed25519 and an ML-DSA key for the purpose
   **MUST** sign every reply, a next step and an *error response* included, with a proof set of
   both, whatever it knows about the recipient. This is the case in which
   [SPEC.md §4.7.4](/SPEC.md#474-proof-sets) has the *parties*' trust framework call for sets. An
   operator **MUST NOT** switch a service to `hybrid` while a client that it has to keep serving
   cannot verify such a set.

   There is one exception. An *error response* **MAY** be unsigned where:

   - the service has verified no proof of the request: there is none, it does not verify, or the
     service refused the request before it checked the proof;
   - its sender is not one the service knows, for example because the service's access-control
     list has no entry for it; or
   - the request is a copy of a document the service has already answered. Anyone who has seen
     the document can send it again.

   An error repeats values of the request it answers, so a service that signed every error would
   sign text that a stranger chose, and would answer a small request with a much larger reply, as
   often as it is sent. An unsigned error **SHOULD** be about as small as the request allows.

   The last case covers only an error the service makes for the copy itself. Where
   [SPEC.md §7.2](/SPEC.md#72-consumer-requirements) has the service repeat the outcome it
   recorded for a document it accepted, that outcome carries both signatures, an *error response*
   included. A sender whose first answer was lost may still get no more than an unsigned error for
   the copy. It then asks again in a new document, where
   [SPEC.md §8.4](/SPEC.md#84-retry-semantics) allows one, and the answer to that is signed.
   Where it does not, the sender finds out in another way what became of the request, for example
   with a task that reads the state.

   Anyone on the way can write or change an unsigned error, or make one of a signed error by
   removing its proof. So an error whose proof does not verify, or lacks one of the signatures this
   item requires, counts as unsigned too. The recipient of an unsigned error **MAY** show it, or
   log it, as something the service may have said. It **MUST NOT** take it for an acknowledgement,
   nor for a refusal that changes state: it does not mark a request as settled, drop queued work,
   give up because the error says `retryable: false`, end an exchange or a grant, or change what it
   knows about the service's keys, posture or capabilities. To the recipient, the request is
   unanswered, and may have been carried out.

Decision D2 of the post-quantum VTA design (prefer hybrid, allow classical) holds for
`hybrid`; `pq` is the operator's explicit exception for one identity.

### 21.6 The Trust Spanning Protocol

1. **Every layer.** A posture applies per VID at every layer of a TSP message: the hop to an
   intermediary, the inner message, signed-only messages and relationship-forming messages.
2. **One TSP encryption key.** TSP Rev 3 §8.2.2 selects the KEM by the receiver's key type,
   and §9.2.10 has no ciphertext code that says which KEM sealed a message. A document that
   publishes an `mlkem768x25519` key and an X25519 one **MUST** name the key TSP uses from its
   TSP service entry, in a member `encryptionKey` holding the verification method's identifier
   (JSON-LD term `https://w3id.org/vti#tspEncryptionKey`). A `pq` identity whose only channel is
   TSP publishes no X25519 key at all, so its key set alone says what to use.
3. **The receiver's fallback.** A receiver that publishes both keys **MAY** try them as
   [`keys/_shared/0.5` §10.3](../../../../keys/_shared/0.5/CONVENTIONS.md#103-choosing-a-key)
   allows, for senders that ignore item 2. Under `pq` it tries only the hybrid key: a message
   that opens only under X25519 is refused. It tries only active keys, and records which key
   opened the message.
4. **Signatures name themselves.** ML-DSA-65 and Ed25519 signatures carry different CESR
   codes, so a verifier picks the key from the code. TSP has no proof set: a message carries
   one signature, chosen as §21.5 says.
5. **Silent drops.** TSP defines no error for a refused classical message. A TSP
   implementation that does not read `cryptoPosture` sends classical to a `pq` identity and is
   dropped without a reply. Under `hybrid`, protection of a message against an adversary who
   records it now and decrypts it later depends on the sender choosing the hybrid key.
6. **Provisional code points.** TSP's ML-DSA-65 signature code (`1AAQ`), the hybrid KEM
   identifier `0x647a` and the hybrid key's multicodec are provisional. A `pq` identity has no
   classical fallback if one changes before its specification is final; a change that relies
   on them warns `provisionalCodePoints`.

### 21.7 Changing posture

1. **One change, or two where a key is held elsewhere.** A posture change is one version of
   the document: every key minted, carried or retired, any raise of the assurance level,
   every `accept` list, pre-rotation and the declaration. Where a holder of record holds a
   key the change retires, the retirement is a later change under §22.3: the first change
   declares the posture and rewrites the `accept` lists so nothing advertises the keys
   being retired, and the second removes them. With `acknowledgeHolderBreak: true` a move to a
   lower posture is one change that waits for no holder (§22.10). [`vta/dids/posture/set`](../../posture/set/1.1/spec.md) previews it and applies
   it (§6).
2. **Raising the level in place.** Setting `hybrid` or `pq` on a level-1 identity raises it to
   level 2 in the same change, as [`vta/dids/upgrade`](../../upgrade/1.4/spec.md) would: same
   identifier, its keys carried into their roles. Where a holder of record holds its keys, the
   new ones are delivered before that change is published (§22.10). Where the VTA already has a path that raises
   its own identity, the change **MUST** use it rather than a second one.
3. **Down retires for good.** Moving to a lower posture retires the post-quantum keys the
   lower posture does not hold, and a retired key is never brought back (§8, §10.3): it is
   refused for every use, decapsulation included. Moving up again mints fresh keys. The
   preview warns `keysRetiredForGood`.
4. **Within key roles.** Raising an identity already at level 2 adds keys to its roles; it is
   not a level change. Keys a posture adds are subject to §14 like any other: a role keeps a
   classical key while a classical verifier needs one.

## 22. Keys held outside the VTA

### 22.1 The key owner

Every identity has exactly one **key owner** (VTI-KEY-226): the party that decides and
publishes changes to its keys. It is one of

- **this VTA** — an identity it minted and whose keys it delivers to a service (a
  mediator, a community node, a witness, a registry), or one it operates itself;
- **another VTA** — an identity this VTA holds a copy of, or whose custody its operator
  moved to a different VTA;
- **the service itself** — a service that rotates its own keys, as a DID hosting service
  managing its own key generations does after a VTA minted its first identity.

A VTA records, per identity, whether it is the key owner and, where it is not, which party
is. The key owner changes only by an explicit, audited hand-over; it is never inferred from
which party last published. A VTA that is not the key owner **MUST** refuse every task in
this family that would publish a change to the identity's keys with
`vta/dids:notOwner`, naming the owner in `details.owner`.

While the VTA runs, an administrator sees the owner with
[`vta/dids/get/0.4`](../../get/0.4/spec.md) and changes it with
[`vta/dids/owner/set`](../../owner/set/0.1/spec.md), its only online way:

1. The identity's published history **MUST** agree: for a hand-over another party can write the
   next entry already, and for taking the identity back this VTA can and nobody else. The VTA
   verifies the history itself. This is a condition for the change and never the cause of one.
2. It needs a super administrator who holds no key of the identity, is not it and is not the party
   named as its owner (`vta/dids:partyToChange`), their bound step-up, and a second one's consent
   (§22.11).
3. The VTA's own identity is always its own.

Where the history cannot show it, only an offline command of the VTA, run with its network
interfaces stopped, changes the owner. It **SHOULD** warn where the history disagrees.

### 22.2 The holder of record

Where the key owner delivers an identity's `operational` or `messaging` private keys to
another party, that party is a **holder of record** (VTI-KEY-227). The key owner records it
by its own identifier where it has one (an integration's VTA credential), and by the
identity's trust context otherwise. Every delivery is evidence of a holder, for the life of
the identity unless an administrator removes the record by an audited action:

1. provisioning the identity for another party;
2. any export of the identity's context secrets, sealed or otherwise;
3. a re-delivery of the identity's keys.

An identity the VTA's own transport depends on — the mediator through which it is reached —
is always held, whether or not one of these is recorded.

### 22.3 Deliver, publish, switch, remove

Where a holder of record holds a role, a planned change to that role runs in this order:

1. **Deliver (§10.2 phase 0).** The VTA mints the new key and delivers it to the holder
   before any change publishes it, and the holder proves it holds it: for a signing key, a
   signature by the new key over a challenge the VTA chose; for a key-agreement key, the
   plaintext of a challenge the VTA sealed to it (VTI-KEY-228).
2. **Publish beside the old.** One change publishes the new key beside the old one, which
   stays first among the keys of its algorithm in each relationship.
3. **Switch.** After the cache horizon of step 2, the holder switches to the new key and
   acknowledges it; where preference is published as order, a change reorders the keys.
4. **Remove.** After the holder's acknowledgement and the cache horizon of the last change
   listing the old key first, a change retires it (VTI-KEY-229). The holder keeps the old
   key's private half for decryption until its hold ends: that change's own cache horizon
   plus the delivery wait (§8). The key owner
   records that instant as the key's `holdUntil` when it publishes the change. Until it
   passes, the key stays `retiring` and is released to the holder alone, for decryption only
   (§8). A revoked key has no such hold (§22.4).

A task that would move a change past a gate the holder has not met **MUST** be refused with
`vta/dids:holderNotConfirmed`. Where the holder cannot be reached, the change waits, and an
administrator may advance it by an audited confirmation that the key was delivered out of
band (§22.8).

### 22.4 Revocation of a held key, and the VTA's own transport

A revocation for compromise of a key a holder of record holds is applied online only where,
after it, every role and relationship it removes the key from still lists another key the
holder holds (VTI-KEY-230). Otherwise — the revocation of the last such key, which cuts the
holder off, including one that §9.3 would follow with an emergency replacement the holder
does not yet hold — every network-reachable interface **MUST** refuse it with
`vta/dids:lastKeyOfRole`, and the VTA **MUST** offer it through an offline command, run with
its network interfaces stopped. This is VTI-KEY-182's carve-out: the offline command is not
blocked, needs one approval at most, and waits on no pending change.

Where the role keeps another key the holder holds and the request also asks for a replacement, the
replacement is a key the holder does not hold. The VTA **MUST** make the revocation without waiting,
and **MUST** leave the replacement out and say so in the preview and the response, unless the
request acknowledges that the holder does not have the new key. An acknowledged replacement is
audited as §22.5 says. Where a holder took the keys only after the preview, the VTA applies the
approved plan as it was shown, with the replacement, and **MUST** audit that nobody acknowledged it.
An audit record that cannot be written does not hold up the revocation; the VTA **MUST** raise a
security alert instead.

A change that would remove, revoke or replace a `keyAgreement` or `authentication` key of an
identity the VTA's own transport depends on, whose successor the holder has not proved it
holds, **MUST** be refused online with `vta/dids:wouldStrandTransport` (VTI-KEY-231). No
request member overrides it; it is available only offline.

### 22.5 Until §22.3 is implemented

A VTA that does not yet implement §22.3 for a task **MUST** refuse, with
`vta/dids:heldElsewhere`, a change by that task that would remove or replace a key a holder of
record holds (VTI-KEY-233): a raise that settles level-1 keys, a posture change that retires
keys, a retirement, a same-identifier rotation, an update that drops a key. The refusal
carries `details.holders` (the evidence of each holder) and `details.safeSequence` (what to
do instead). The request **MAY** be re-sent with `acknowledgeHolderBreak: true`, which the
VTA **MUST** audit with the evidence it overrode and **MUST NOT** honour where §22.4 applies.
A preview of such a change **SHOULD** carry the same evidence as a warning, so the operator
sees it before the step-up.

A change made on that acknowledgement is one change that waits for nobody. The holder is told with a
`removed` notice, under a `changeId` of its own, and learns what to do from its bundle
([`vta/contexts/secrets/changed/0.3`](../../../contexts/secrets/changed/0.3/spec.md)).
[`changes/list/0.3`](../../changes/list/0.3/spec.md) shows it with `kind: "removal"`: `predecessors`
are the removed keys the holders held, `replaced` the key ids that now name another key, `successors`
the replacements published under other key ids, and `removedInVersionId` the version that did it. It is
open, waiting for `removed`, until every holder has answered, an administrator has confirmed it, or
90 days have passed. Nothing else waits for it: it refuses no other change to the identity.
[`changes/advance/0.3`](../../changes/advance/0.3/spec.md) with `removed` closes it for a holder that
cannot answer. [`changes/abort`](../../changes/abort/0.2/spec.md) can end nothing here: it answers
`alreadyPublished` for a removal, open or ended, and no key comes back. A VTA
that sends the `removed` notice **MUST** serve 0.3 of `changes/list` and `changes/advance`.

### 22.6 Advertisements stay true

No change may leave the document advertising a capability its listed keys cannot serve
(VTI-KEY-232): a DIDComm `accept` profile (§21.4) — `didcomm/v2;env=pq-hybrid` with no
ML-KEM key, say — or a transport service whose key-agreement algorithm no listed key
provides. A change that removes the last key serving one **MUST** remove the advertisement in
the same change, and the preview shows it; a task whose request cannot express that change
**MUST** be refused with `vta/dids:capabilityStranded`.

### 22.7 A `mlkem1024p384` key and a holder of record

A holder of record loads its keys, after a restart as at first, through
[`vta/contexts/secrets`](../../../contexts/secrets/2.0/spec.md). Version 2.0 cannot carry an
`mlkem1024p384` key: its `keyType` does not name one. A holder of an identity with such a key
could not be given all the keys the document lists. So, until the key owner and the holder
both use a version that can carry the key, the key owner:

1. **MUST** refuse, with `vta/dids:unsupportedKeyType`, a change that would add an
   `mlkem1024p384` key to a `messaging` role a holder of record holds (§22.2).
   `acknowledgeHolderBreak` does not override it; and
2. **MUST NOT** make another party the holder of record of a `messaging` role that has one,
   by provisioning or otherwise.

### 22.8 Seeing, advancing and ending a change

A change under §22.3 can wait for days, and for as long as its holder does not answer. Three
tasks let an administrator deal with one while the VTA runs:
[`changes/list`](../../changes/list/0.3/spec.md),
[`changes/advance`](../../changes/advance/0.3/spec.md) and
[`changes/abort`](../../changes/abort/0.2/spec.md). A VTA that answers `waitingForHolder`
**MUST** serve all three. The rules hold whoever started the change, and whoever asked for it.

Version 0.1 of the three has no name for a raise or for a move back to `classical` (§22.10). There
a VTA leaves both out of `changes/list`, and answers `vta/dids/changes:unknownChange` for one in
`changes/advance` and `changes/abort`, naming 0.2 in the `message`. It never shows either as another
kind of change. A VTA that raises an identity a service holds **MUST** serve 0.2.

Version 0.2 of `changes/list` and `changes/advance`, and 0.1, have no name for a removal that did not
wait for its holder (§22.5). There a VTA leaves it out of the list, and answers `unknownChange` for one
in `advance`, naming 0.3 in the `message`. They also have no name for a change that ended because nobody
answered for 90 days. Once it has ended, a VTA leaves it out there, also where the request names its
`changeId` or asks for ended changes, and answers `unknownChange` in `advance`, naming 0.3 in the
`message`. It **MUST NOT** show it as `aborted`. That says that nothing was published, and an
administrator could take a compromised key to be still good.

A change that is refused because another one is open (`vta/dids:rotationInProgress`) **MUST** be
refused with a `message` that names the open change by its `changeId`, and says that
`changes/list/0.2` shows it where it is a raise. The caller may be using 0.1, which would show it
nothing. The `changeId` is named only to a caller who may list the change.

**A change is published** from the moment the VTA lets an entry of it out, signed: to a
hosting service, to a witness, or to a caller that publishes it itself. Whoever has a signed
entry can publish it, so a VTA that does not know what became of one counts the change as
published.

**The parties to a change** are:

1. every holder of record of a key in it, by whichever of its credentials;
2. the identity whose keys change, and every key of it; and
3. a service that asked for the change (§22.9).

**A party to a change neither starts nor moves it.** A VTA **MUST** refuse a planned change to
a held role, `changes/advance` and `changes/abort` from a party to the change with `vta/dids:partyToChange`, whatever its
entry in the access-control list allows, and **MUST NOT** count its evidence towards the
approval of another's request. A holder has one way to move a change on, which is to prove
what it has done with
[`vta/contexts/secrets/adopted`](../../../contexts/secrets/adopted/0.2/spec.md). If its word
alone were enough, a stolen copy of its credential could have a key published that the real
holder does not hold, or keep in use the very keys the rotation is meant to replace. A holder can also say
that it cannot follow the change
([`declined`](../../../contexts/secrets/adopted/0.4/spec.md)). That moves nothing: the change waits, and the
administrator sees why.

A service may also run under an administrator's entry that the VTA does not know to be a
service's. So a VTA **MUST** treat every credential to which it has released the identity's
private keys as a possible party: it accepts a planned change to a held role, `advance` or
`abort` from one only with an
approval that shows a person was there (§6.3) — `webauthn`, or `approverSigned` by an
approver that has its user confirm — and never on `didSigned`, which a program can produce.
For `abort` this holds even where policy asks for no other step-up.

**Advancing** records an administrator's word in place of one holder's answer, at one gate.

1. It takes the place of the answer and of nothing else. Every cache horizon, `activatesAt`
   and `overlapUntil` is waited out as if the holder had answered, and the hold of a removed
   key (§8) is not shortened.
2. A VTA **MUST** record it as the administrator's and **MUST NOT** present it as the holder's
   proof, in a response, an audit row or anywhere else.
3. It is refused for an identity the VTA's own transport depends on
   (`vta/dids:wouldStrandTransport`, §22.4). There the holder's proof is the only way online. The gates
   `removed` and `revoked` are the exception: the keys are gone already, and confirming either
   changes no key.
4. A holder's own answer that arrives later is still verified and recorded beside it.
5. `revoked` is confirmed online from version 0.4 of `changes/advance`. Before it, the offline command
   was the only way, and 0.1 to 0.3 refuse the gate.

**Ending** a change is possible only before it is published.

1. The VTA **MUST** decide between ending a change and publishing it once, so that exactly one
   happens, also across a crash. After `changes/abort` is answered, no entry of the change may
   leave the VTA.
2. It destroys the successors' private halves, raises the `bundleVersion` of the identity's
   bundle, and releases them to nobody again. It **MUST NOT** use them, or derive them again,
   for a later change: a holder may still have a copy.
3. It leaves alone what has already happened: notices that were sent, the copies a holder has
   loaded, approvals that were spent and the audit trail. A holder drops its copies when it
   next loads a bundle, which no longer carries them. An `adopted` it sends for the change is
   answered `unknownChange`, which tells it to fetch.
4. It leaves the document, the predecessors and every other change as they were. Starting again
   is a new change, with its own preview, approval, keys and `changeId`.

**Once published, a change only goes forward.** Senders and verifiers may be using the
successor, and the holder may be using it alone. So no task withdraws a published change:
`changes/abort` answers `vta/dids/changes/abort:alreadyPublished`. An unwanted successor is
replaced by the next rotation, and one believed compromised is revoked, which supersedes the
change (§6.4). The one other way is for a raise: a move back to `classical` supersedes it
(§22.10).

A VTA **MUST** keep a change while it is open and for at least 30 days after it ends, so that
`changes/list` can say how it ended. Where an administrator closed a change that only tells a holder
of keys that are gone already, it **MUST** also keep it until 90 days have passed since it opened the
change, so that a late answer can be recorded
([`vta/contexts/secrets/adopted/0.3`](../../../contexts/secrets/adopted/0.3/spec.md)).

### 22.9 A holder asks for a rotation

A holder of record may have its own reason to want new keys: a schedule, or an administrator
of the service who told it to. It can ask, with
[`changes/request`](../../changes/request/0.2/spec.md), and see what became of it with
[`changes/request/status`](../../changes/request/status/0.2/spec.md). It cannot decide.

1. **A request changes nothing.** The VTA mints no key, delivers none and publishes nothing for
   it. It records the request and lets the administrators know.
2. **An administrator answers it by rotating.** There is no approval task. An administrator who
   agrees rotates the role with [`keys/rotate`](../../keys/rotate/1.7/spec.md), with its own
   preview, its own request and its own step-up, all of them about the change itself. While a
   request is open, a rotation of a role it names that delivers keys to the asker serves it: the
   VTA names the asker in the change's `requestedBy` and in the step-up's `reason`, and adds the
   change to the request's `changeIds`. For this rotation a bound step-up **MUST** be required,
   whatever §6.5 allows otherwise. A role whose rotation for this request is published is
   answered, and a later rotation of it does not serve the request.
3. **The asker is a party** (§22.8). It cannot start the rotation, count towards its approval,
   advance it or end it. A quorum is reached without it.
4. **One open request for an identity.** A second is refused until the first is decided or has
   expired. A request lapses at its `expiresAt`, at most 7 days after it was made. For this rule
   a request also counts as open while it is `started` and a change in its `changeIds` is not
   published and has not ended, because it can still wait again (item 7).
5. **An administrator who disagrees declines it** with
   [`changes/request/decline`](../../changes/request/decline/0.1/spec.md), which needs no
   step-up: nothing changes. A VTA **MUST NOT** accept another request for the identity until
   24 hours after one was declined or has expired, so that a stolen credential cannot wear
   administrators down until one agrees. The 24 hours run from the request's `decidedAt`. For one
   that expired while it waited, that is its `expiresAt`. For one that was `started` and expired
   because a rotation was ended after `expiresAt`, it is the end of that rotation: an
   administrator who has just ended a rotation is not asked again at once.
6. A request **MUST NOT** be used to report a compromise. It waits for a person, and a
   compromised key needs [`keys/revoke`](../../keys/revoke/1.6/spec.md) at once.
7. **A rotation ended before it is published answers nothing.** When a change that serves a
   request ends unpublished (§22.8), by [`changes/abort`](../../changes/abort/0.2/spec.md) or
   because it was superseded, the VTA **MUST** take it out of the request's `changeIds` in the
   same write. A request that was `started` then waits again until its `expiresAt`, which does not
   move, and is `expired` if that has passed. Another rotation can serve it. An administrator who
   ended the rotation because the answer is no declines the request with
   [`changes/request/decline`](../../changes/request/decline/0.1/spec.md) as well. The request is
   `outdated` instead, whether or not its time is over, where a revocation of the keys superseded
   the change, the identity was deleted or is no longer this VTA's, or the asker is no longer its
   holder of record. If it was for two roles, a rotation of the other role goes on and stays in
   `changeIds`. Without this rule a service would expect keys that nobody will deliver.

   Once every change in `changeIds` is published, a `started` request stays `started`, whatever
   happens to those keys later.

   Versions 0.1 of `changes/request` and `changes/request/status`, and 0.1 and 0.2 of
   `changes/list`, call `started` final. A VTA answers them with the request as it stands when it
   is asked, so one that was `started` can be `waitingForApproval`, `expired` or `outdated` in a
   later answer. [`changes/request/status`](../../changes/request/status/0.2/spec.md) 0.2 says
   what that means for their clients.

### 22.10 Raising an identity a service holds

An identity that a VTA minted for a service before key roles has one signing key, and its
service holds every key it has. It cannot be rotated as §22.3 says, because only a key-role
identity can list two keys of a role. One **raise** makes it one:
[`posture/set`](../../posture/set/1.2/spec.md) to `hybrid`, or
[`upgrade`](../../upgrade/1.7/spec.md) with `previousKeys: keep`, which stays classical. These
rules also hold for a posture change that adds keys to an identity which has key roles already.

**A raise adds keys and removes none.** Replacing every key of a working service in the change
that also moves its level and its update authority leaves nothing to fall back on if any part of
it is wrong. So:

1. The single signing key becomes the `operational` key. Every key-agreement key goes into
   `messaging` under the identifier it has. A VTA mints no `operational` or `messaging` key of an
   algorithm it carries. The keys carried are the change's `carried`.
2. **Deliver.** Once the raise has every approval, the VTA delivers the `operational` and
   `messaging` keys it adds, and waits for `loaded` from every holder of record. It publishes
   nothing before. The `attestation` and `update` keys it mints stay with the VTA.
3. **Publish.** One entry holds the new level, the roles, the keys added, the update key and,
   for a posture change, the posture and the `accept` lists. The VTA computes it against the
   identity's version at that time, and **MUST** make in it the changes that were approved and no
   others. If it cannot, it publishes nothing and the change is `superseded`.
4. **Switch.** The VTA sends the `switch` notice as soon as it knows that entry to be published,
   without waiting for the cache horizon: nothing is replaced, and a verifier that applies the
   published-algorithm rule ([SPEC.md §4.7.4](/SPEC.md#474-proof-sets)) requires the new signing
   key's proof from then on. From then on the holder signs every reply with a proof set, the new
   signing keys **beside** the carried one, and a request as §21.5 says. It answers `switched`.
   That completes the change. There is no `retired`.
5. **A raise that adds no key the holder needs**, as a classical one of an identity with an
   Ed25519 and an X25519 key, asks the holder all the same, because it changes what the signing
   key may be used for. The `deliver` notice has no `add` and challenges the carried signing key.
   Nothing is published before `loaded`, and the answer is `waitingForHolder`.

**Who may move it.** Confirming a gate of a raise, moving it on and ending it need the authority
that starting it needs: a `super-admin` (§7), with the step-up and the quorum §6.5 gives for the
raise. The change's `roles` name every role it touches, `attestation` and `update` too. Ending it
destroys every key minted for it, the `attestation` and `update` keys included.

**What the holder must be ready for.** The kept key leaves `assertionMethod` in the raise's
entry (§2.1). A service that signs with it for that purpose has its proofs refused from then on,
and a level is never lowered. A service with both kinds of keys always answers with both
signatures, and all clients must be able to check both before a service is switched to `hybrid`.
So the order is: first the clients that can check both, and a release of the service that is
ready, then the raise. A holder is ready when, from `switched` on, it picks its keys by role, signs
operational messages for `authentication`, and signs as item 4 says.

1. Every notice of a raise names the keys that stay in use in `carried`. A holder that knows that
   member **MUST NOT** answer `loaded` unless it is ready, and then answers with
   `raiseReady: true`. A holder that validates the notice against an older schema refuses it, and
   does not answer.
2. A VTA **MUST** refuse a `loaded` for a raise without `raiseReady: true`
   (`vta/contexts/secrets/adopted:notReady`), and publishes nothing for it.
3. The preview **MUST** warn `holderReadinessUnknown` where a holder of record has never answered
   `raiseReady: true`. An answer to a rotation shows nothing about it.
4. An administrator who advances `loaded` for a holder says that its release is ready. The
   step-up's `reason` **MUST** say that, and that `assertionMethod` loses the kept key.

**While documents and signatures disagree.** No order of steps avoids the two gaps below. A new
signing key's proof fails for a verifier that has the old document, and a classical proof alone
fails, under the published-algorithm rule, for one that has the new.

1. *After the switch, a verifier with a cached document* does not find the new key in it. It
   refuses the proof set until its copy expires, which may take until the cache horizon (§10.1).
   A verifier **SHOULD** instead resolve the document again, past its cache, once, before it
   refuses a proof made with a verification method its copy does not list, and **SHOULD** limit
   how often it does so for one DID. The same rule holds for attestation artefacts
   (VTI-KEY-134).
2. *After the publication, a service that does not yet sign with the new key* is refused by every
   verifier that has the new document and applies the rule. Documents it signed shortly before
   are refused too. This ends when the service signs with the new key, and not before: there is
   no time limit, and an administrator's `advance` of `switched` does not end it. The VTA
   **SHOULD** publish as soon as the last `loaded` arrives, when the service is known to be
   running. It **MUST** tell the administrators while a published raise waits for `switched`.
   They start the service, or go back to `classical` as below.

**The keys from before the raise are still in use.** For a single-key identity, a raise is the
first of three steps. The
other two are a rotation of `operational` and one of `messaging`, each a request of its own with
its own preview and approval ([`keys/rotate`](../../keys/rotate/1.7/spec.md)). An identity that
had key roles already has custody records for its keys, and needs neither the rotations nor the
warning; `carried` names its keys all the same.

1. The preview warns `carriedKeysInUse`. The response and the change name the keys in `carried`.
2. The administrator **SHOULD** make both rotations once the raise is complete. They cover the
   classical key of each role, and any older key beside it; `replace` names them where the role
   also holds a key the raise added. The raise's change being open refuses them
   (`vta/dids:rotationInProgress`).
3. A VTA **SHOULD** keep telling its administrators, wherever it reports on its identities or its
   own health, of an identity whose carried keys are still in use, until none is.

**Where it can stop, and the way back.** Outside the two gaps above, the service goes on working
with the keys it had.

| It stops | What is published | The way back |
|---|---|---|
| before approval | nothing | let the preview lapse |
| waiting for `loaded` | nothing | [`changes/abort`](../../changes/abort/0.2/spec.md): every key minted for the raise is destroyed and the identity is as it was |
| `publishing` | perhaps the entry, which counts as published (§22.8) | none until the VTA knows; it finishes the entry or finds it published |
| waiting for `switched` | the raised document, with the old keys and the new | forward: the holder answers when it is back, or [`changes/advance`](../../changes/advance/0.3/spec.md). `advance` completes the change and does not make the service sign. If the service cannot use the new keys, set the posture to `classical` again, as below; the level stays |
| after the raise, before a rotation | the same | nothing to undo: the old keys keep working, with no time limit |
| during a rotation | as [`keys/rotate`](../../keys/rotate/1.7/spec.md) says | ended before its entry is published; after it, only forward |

**Back to `classical`.** This way back never waits for a holder that cannot answer. A move to
`classical` with `acknowledgeHolderBreak: true` is **one** change, whether or not a raise is
open. It removes the post-quantum signing key from `authentication` and the post-quantum
key-agreement keys from `keyAgreement`, with every advertisement of them, and declares the
posture. It answers `applied`, and supersedes an open raise. A holder that signs with the carried
key works again for each verifier as soon as that verifier has the new document. One that had
switched already has its proof sets refused until it loads the new bundle, which is the break the
administrator acknowledges. The VTA raises the `bundleVersion`, sends a `retire` notice with the
`holdUntil` of the key-agreement keys, and waits for no answer.

That notice has a `changeId` of its own, and [`changes/list`](../../changes/list/0.3/spec.md) shows
its change with `kind: "lowering"`: `predecessors` are the keys removed that the holder held,
`removedInVersionId` is the version without them, and there are no `successors`. It is open, waiting
for `retired`, until every holder has answered, an administrator has confirmed it, or 90 days have
passed ([`vta/contexts/secrets/changed/0.3`](../../../contexts/secrets/changed/0.3/spec.md)), so that
an administrator can see which service still has to load its new bundle. Nothing else waits for it: it refuses no other change to the identity.
[`changes/advance`](../../changes/advance/0.2/spec.md) with `retired` closes it for a holder that
cannot answer, and needs the `super-admin` authority the posture change needed.
[`changes/abort`](../../changes/abort/0.2/spec.md) answers `alreadyPublished`.

For an identity the VTA's own transport depends on, such as its mediator, §22.4 refuses that move
and `advance` online (`vta/dids:wouldStrandTransport`). There are two ways on: the mediator's own
answer, or an offline command that makes the same one change with the VTA's network interfaces
stopped. A VTA that raises such an identity **MUST** have that command.

**What cannot be undone.** Once the entry is published, the identity stays a key-role identity.
Its identifier, its keys and their identifiers are the ones it had. What it loses for good is the
use of the kept key for `assertionMethod`.

### 22.11 Approval of a request without a preview

Some requests change no key and so have no preview to bind an approval to:
[`changes/advance`](../../changes/advance/0.4/spec.md),
[`owner/set`](../../owner/set/0.1/spec.md) and, outside this family,
[`vta/webvh/servers/retire-orphan`](../../../webvh/servers/retire-orphan/0.2/spec.md). Their
approval is bound to the request itself. For the last two, and for the gate `revoked` of the first:

1. **The requester's step-up.** The VTA answers with a
   [`trust-task-next-step`](../../../../trust-task-next-step/0.1/spec.md) whose `continuation` is
   `resubmit` and whose `expects` has one entry,
   `https://trusttasks.org/spec/auth/step-up/approve-response/0.8`, with an
   [`auth/step-up/approve-request/0.7`](../../../../auth/step-up/approve-request/0.7/spec.md) payload
   as its `hint`. Its `boundTo` is a digest of the task's type and the request's payload, salted with
   the step-up's `challenge`, and `sessionId` is absent. An elevated session never stands in for it.
2. **A person was there.** Only `webauthn`, or `approverSigned` by an approver that has its user
   confirm, counts (§6.3). `didSigned` does not: a program can produce it. An agent **MUST NOT** answer
   the step-up for a person, and **MUST NOT** sign such a request as one without that person's
   agreement to it.
3. **A second person**, where the task asks for one. Once the step-up is there, the VTA sends a
   [`task-consent/request`](../../../../task-consent/request/0.1/spec.md) for the same request to the
   other eligible approvers, and answers the requester with a next step that expects
   [`task-consent/decision`](../../../../task-consent/decision/0.3/spec.md) from one of them. An
   eligible approver holds the authority the task itself asks for, is not the requester, and is not a
   party that the task refuses as its requester. The decision is made with the approver's own
   evidence, under item 2 (`excludeRequester` is true). Where no eligible approver exists, the request
   is refused with `permissionDenied`, and nothing is sent.
4. **Single-administrator mode** (VTI-APV-022). Where the VTA's operator has set that mode on its host,
   the step-up of item 1 takes the place of the second person's consent, and the audit row says so. The
   mode is never set, and never offered, over the network.
5. **What was shown is what is done.** An approval is spent on that one payload, once, and expires with
   its request. After the last one the VTA makes the task's own checks again, since the host or the
   history may have changed while it waited. A declined one is `permissionDenied`.

The task says what the approver is shown. It is written by the VTA from what it has checked. The
requester's `reason` is shown as the requester's words.
