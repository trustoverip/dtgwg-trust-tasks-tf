# keys — category conventions

This document captures invariants that apply to **every** specification under
the `keys/` category. Individual specs reference this file rather than restating
the same prose; conformance is anchored here.

## 1. Family error codes

Three failure conditions mean the same thing in every `keys/*` specification
that can reach them, so they are named once here and carried by the `keys`
**family namespace** — the form [SPEC.md §8.5](/SPEC.md#85-extension-by-individual-trust-task-specifications)
rule 2 permits for "a code whose meaning is defined once for the whole family".
A consumer can recognise all three from the document's `type` alone, without
enumerating the specs that emit them.

Every specification in this category that can reach one of these conditions
**MUST** list the corresponding code in its `errorCodes` declaration:

```yaml
- code: keys:notFound
  meaning: No key this producer may act on carries the named `keyId` in the namespace the request names — whether the custodian holds no such key or holds one the producer may not reach (§6.4).
  retryable: false
- code: keys:alreadyExists
  meaning: A key record already carries the target identifier; the custodian refuses rather than overwrite it.
  retryable: false
- code: keys:invalidArgument
  meaning: A payload member is well-formed against the schema but unusable for this request — an algorithm the key type cannot perform, key material that is not a well-formed key of the declared `keyType`, or a request of a version of the task that cannot carry the type of the key it names (the `message` SHOULD name a version that can).
  retryable: false
```

Codes that only one specification can reach are **not** family codes. §8.5 rule 2
says a family namespace is "never to give a specification-specific code a broader
name than it has earned", so `keys/sign:failedPrecondition` — a key whose `status`
is not `active` — stays namespaced under its own slug.

## 2. Why these are extended codes and not §8.3 standard ones

`keys:alreadyExists` is deliberately **not** the standard `idConflict`. §8.3
defines `idConflict` over the *Trust Task document's* own `id`: it reports a
document whose `id` matches one the consumer has already accepted but whose
content differs, and it exists to keep that case distinguishable from a retry
(see [SPEC.md §7.2](/SPEC.md#72-consumer-requirements) item 11 and
[§8.4](/SPEC.md#84-retry-semantics)). A `keyId` collision is a *domain*
identifier collision inside a perfectly well-formed, never-before-seen document.
Answering it with `idConflict` would tell the producer its envelope was a
duplicate submission, sending it to inspect `id` and `threadId` rather than to
choose a different key identifier.

`keys:notFound` and `keys:invalidArgument` have no §8.3 equivalent at all.
`malformedRequest` is the nearest neighbour to the second and is still wrong:
it reports a document that failed schema validation, whereas these payloads
validate and fail on semantics the schema cannot express — that this custodian
holds no such key, or that an `ed25519` key cannot perform the named algorithm.

Adding any of these to §8.3 would mean minting a new `trust-task-error` version,
since the standard vocabulary is the `code` enum in that spec's payload schema.
They are task-specific conditions, so the extension mechanism §8.5 provides is
the right one.

## 3. `permissionDenied` is not declared

Refusing a caller who is not authorised to act on the custodian's key set is the
framework's own `permissionDenied` ([SPEC.md §8.3](/SPEC.md#83-standard-error-codes)).
Specs in this category name it in prose and **MUST NOT** declare a namespaced
`keys:permissionDenied` or `keys/<task>:permissionDenied`: §8.5 forbids an
extended code from shadowing a standard one, and a shadowed duplicate is worse
than useless — a consumer switching on the standard code would not match it, and
§8.5's fallback rule would degrade it to `taskFailed`.

## 4. Wire form

Every code above is carried on a `trust-task-error` document per
[SPEC.md §8](/SPEC.md#8-error-responses), never on the task's own `#response`
variant. A bare local part with no namespace — `not_found`, `invalid_argument` —
is not a code at all: `trust-task-error`'s `code` member requires either one of
the §8.3 standard values or a namespaced extended code, so an unnamespaced token
fails payload validation and never reaches the wire.

## 5. Versioning

The category's first release is `0.1` across every constituent spec; versions
evolve independently after that. The category as a whole carries no version
number.

Version `0.2` of this component differed from `0.1` in §6 and in the shared
`KeyRecord`, which gained `owner`; specifications adopted it by publishing a
new version of themselves that pinned `_shared/0.2`
([SPEC.md §6.6](/SPEC.md#66-shared-schema-components) item 3), and those
still pinned to `0.1` were unchanged by it.

Version `0.4` appended `mlkem768` and `mlkem1024` to `KeyType` (`0.3`
appended `mldsa87` and kept these conventions at `0.2`), and added §8 to these
conventions (its §9 was withdrawn in place, a correction to a draft:
trustoverip/dtgwg-trust-tasks-tf#1578). §7.4's rule against a key a classical secret determines
was added to both `0.2` and `0.4` in place, as a security correction to a
draft.

Version `0.5` appended `mlkem768x25519` to `KeyType` and added §10 to these
conventions, without `0.4`'s §9 (see §9).

This component is `0.6`. Its `KeyRecord` is `0.5`'s with `mlkem1024p384`
appended to `KeyType`, and these conventions are `0.5`'s with §11 added: how a
party publishes the hybrid `MLKEM1024-P384` key as a JSON Web Key. A
specification adopts it by publishing a new version of itself that pins
`_shared/0.6`; specifications pinned to an earlier version are unchanged by it.

## 6. Key identifier scope

`0.1` called a `keyId` "maintainer-scoped" and said no more. Read as one
namespace for the whole custodian, that lets any producer able to create a key
take a name every other producer then cannot use, and it turns the
custodian's refusal of a taken name into an oracle for which names other
producers hold. Every specification pinning this version scopes identifiers
as follows.

### 6.1 Two kinds of key name

1. A **DID-bound key** — one that appears as a verification method in a DID
   document — is named by that DID URL, `did:…#fragment`. The DID URL is
   unique on its own: two DID documents cannot share one, and its `keyId` is
   unique across the custodian. It has no owner namespace, and its record
   carries no `owner`.
2. Every other key is **free-standing**. Its `keyId` is unique only within its
   **owner's namespace**, and its record carries `owner`, the owner's DID. Two
   owners **MAY** each hold a free-standing key with the same `keyId`, and
   neither learns that the other does.

A `keyId` that begins `did:` and carries a fragment is a DID URL. A custodian
**MUST NOT** give a free-standing key such an identifier, and **MUST** refuse
with `keys:invalidArgument` a request that would.

### 6.2 Who owns a key

1. A key a producer creates (`keys/create`) or imports (`keys/import`) is owned
   by that producer: its namespace is keyed by the **authenticated** `issuer`
   of the request, never by a payload member. A producer cannot create a key
   in another owner's namespace.
2. A key the custodian creates on its own account (during its own setup, from
   a template, while provisioning an integration, or when it pre-generates
   rotation keys) is owned by the **custodian's own DID**.
3. A namespace belongs to its owner, not to a DID string. Where the custodian
   recognises that an owner's DID has been rotated to a new DID, the owner's
   free-standing keys move with it, and their records report the new DID as
   `owner`. A rotation **MUST NOT** leave the old DID still naming the
   namespace, which would let whoever is later known by the old DID act as
   its owner.

### 6.3 Naming a key in a request

A request names a free-standing key by `keyId` and, optionally, `keyOwner`:

1. Without `keyOwner`, a `keyId` that is not a DID URL resolves in the
   **producer's own namespace** — the authenticated `issuer`'s — and nowhere
   else. A custodian **MUST NOT** fall back to another namespace when the
   producer's own holds no such key, because a fallback would let a key
   created later in the producer's namespace silently change which key a
   standing request signs with.
2. With `keyOwner`, the `keyId` resolves in that owner's namespace. This is
   how a producer uses a key another owner holds, where the custodian's policy
   lets it. `keyOwner` grants nothing: it says where to look, and the
   custodian decides whether the producer may act on what it finds exactly as
   it would for any other key.
3. A DID URL `keyId` names its key on its own. A request carrying both a DID
   URL `keyId` and `keyOwner` is refused with `keys:invalidArgument`.

### 6.4 Answering a name the producer may not reach

Whether a named key exists is itself information. A custodian **MUST** give
the same answer — the same code, the same message, and no difference a
producer could observe in timing, size or side effects — to a request naming:

- a key that does not exist in the named namespace, and
- a key that exists but that this producer may not act on.

That answer is `keys:notFound`, or for a read that answers absence as data
(`keys/show`), the read's own "no such key". `permissionDenied`
([SPEC.md §8.3](/SPEC.md#83-standard-error-codes)) remains correct for a
producer that may not use the task **at all**, a decision the custodian makes
before it looks a key up and that therefore says nothing about any key.

`keys:alreadyExists` is answered only for a name in the producer's own
namespace (§6.2 item 1), so it reveals nothing about another owner's keys.


## 7. X-Wing key-agreement verification methods

A party that wants to receive secrets with the post-quantum sealed transfer
version 2 (HPKE base mode, X-Wing KEM, HKDF-SHA256, ChaCha20-Poly1305, info
string `vta-sealed-transfer/v2`) needs a way to publish its X-Wing
encapsulation key where any sender can find it, without a Trust Task of its
own. Where a task's request carries the key itself (`kemKey`, as in
[`provision/integration/0.4`](../../../provision/integration/0.4/spec.md)),
none is needed. Where the sender finds the recipient's key by resolving the
recipient's DID, as
[`external/credentials/issue/0.4`](../../../external/credentials/issue/0.4/spec.md)
does, the key is published in the DID document as a verification method of the
type defined here.

### 7.1 The method

An **X-Wing key-agreement verification method** is a verification method
([DID Core §5.2](https://www.w3.org/TR/did-core/#verification-methods)) with:

- **`type`**: `XWingKeyAgreementKey2026`.
- **`controller`**: the DID whose document lists it.
- **`publicKeyMultibase`**: the character `z` followed by the base58btc
  encoding of the **raw 1216-byte X-Wing encapsulation key**
  ([draft-connolly-cfrg-xwing-kem](https://datatracker.ietf.org/doc/draft-connolly-cfrg-xwing-kem/)):
  the 1184-byte ML-KEM-768 encapsulation key followed by the 32-byte X25519
  public key. There is **no multicodec prefix**.

It is listed, by reference or embedded, under **`keyAgreement`** and under no
other verification relationship: an X-Wing key encapsulates and never signs.

```json
{
  "id": "did:webvh:QmExample:example.com#xwing-0",
  "type": "XWingKeyAgreementKey2026",
  "controller": "did:webvh:QmExample:example.com",
  "publicKeyMultibase": "z…"
}
```

**Why no multicodec prefix.** A `Multikey` would carry a multicodec code
naming the key's type, but the multicodec table has no code for X-Wing. It
holds `mlkem-768-pub` (`0x120c`), still `draft`, which names only the ML-KEM
half; borrowing it would describe an X-Wing key as something it is not, and a
party that read it as ML-KEM-768 alone would encapsulate to the wrong key.
The type name says what the bytes are instead. When a multicodec code for
X-Wing is registered, a later version of these conventions moves to a
`Multikey` carrying it, and this type is kept for documents already
published.

**The term.** These conventions host no JSON-LD context. A DID document that
lists this method defines `XWingKeyAgreementKey2026` in a context of its own;
a party that processes DID documents as plain JSON, as DID resolution usually
does, reads the `type` string.

### 7.2 Checking a method before sealing to it

A sender **MUST**, before it seals to an X-Wing key-agreement method:

1. find it under the resolved document's `keyAgreement`, and nowhere else;
2. check that its `controller` is the DID being resolved;
3. decode `publicKeyMultibase`, which **MUST** begin with `z` and decode, as
   base58btc, to **exactly 1216 bytes**; and
4. refuse the method if any of these fails.

A method that fails a check is not a key-agreement key of any kind. A sender
**MUST NOT** fall back to a classical (X25519) key because an X-Wing method it
found failed: the recipient that published it asked for the post-quantum seal,
and a document altered so that the method fails would otherwise downgrade the
seal unseen.

### 7.3 Choosing a key

A document **MAY** list more than one X-Wing method, as it does during a
rotation. A sender uses the **first** one under `keyAgreement`, in document
order, unless the task names a method. A document that lists an X-Wing method
**SHOULD** also list an X25519 one, for senders that cannot yet seal version 2;
a recipient that does so **MUST** still refuse a version 1 bundle where the
task says it does
([`external/credentials/issue/0.4`](../../../external/credentials/issue/0.4/spec.md)
consumer item 6).

### 7.4 Custody

The decapsulation key is a key-agreement key like any other: generated or
derived by the party's custodian, used to open bundles and for nothing else,
and rotated by publishing a new method and retiring the old one once nothing
sealed to it is in flight. A sender learns nothing from the method but the
public key; a reader of the DID document learns that the party can receive
post-quantum sealed transfers.

**A key a classical secret determines is no post-quantum key.** The
decapsulation key **MUST NOT** be derived from, or otherwise computable from,
a secret whose public key is a classical one — an X25519, Ed25519, P-256 or
secp256k1 key — published in the same document or anywhere else. An adversary
with a quantum computer recovers such a secret from its public key, and with it
the X-Wing key: every bundle sealed to the method is then open to whoever
recorded it, exactly as a version 1 bundle is. A custodian that derives the key
derives it from a secret no public key reveals — a seed it holds, under a
derivation of the X-Wing key's own — and, so that the key is recovered as its
other keys are, records how. Versions 1.2 and 1.3 of
[`vta/webvh/dids/update`](../../../vta/webvh/dids/update/1.4/spec.md) derived
the key from the document's X25519 key-agreement secret; a method holding a
key derived that way **SHOULD** be replaced as that task's later version
describes.

## 8. ML-KEM key-agreement verification methods

A party that wants to receive messages encrypted to a post-quantum key (for
example a DIDComm envelope whose key agreement combines X25519 with ML-KEM)
publishes its ML-KEM encapsulation key in its DID document. This section
defines how. It applies to every key of type `mlkem768` or `mlkem1024`
(`KeyRecord.keyType`) that a DID document lists.

### 8.1 The method

An **ML-KEM key-agreement verification method** is a verification method
([DID Core §5.2](https://www.w3.org/TR/did-core/#verification-methods)) with:

- **`type`**: `Multikey`.
- **`controller`**: the DID whose document lists it.
- **`publicKeyMultibase`**: the character `z` followed by the base58btc
  encoding of the multicodec varint followed by the raw encapsulation key
  ([US NIST FIPS 203](https://csrc.nist.gov/pubs/fips/203/final) Table 3):

  | Key type | Multicodec | Varint | Encapsulation key |
  |---|---|---|---|
  | `mlkem1024` | `mlkem-1024-pub` (`0x120d`) | `0x8d 0x24` | 1,568 bytes |
  | `mlkem768` | `mlkem-768-pub` (`0x120c`) | `0x8c 0x24` | 1,184 bytes |

  Both codes are registered with draft status.

An ML-KEM key encapsulates and never signs, so where it may be listed is
fixed. A DID document **MUST** list an ML-KEM key-agreement verification
method, by reference or embedded, under **`keyAgreement`** only, and **MUST
NOT** list it under `authentication`, `assertionMethod`,
`capabilityInvocation` or `capabilityDelegation`. A custodian, or a VTA
publishing a document on a party's behalf, **MUST** refuse a request whose
result would list an ML-KEM key under any of those relationships, and
**MUST NOT** publish such a document. A verifier that finds an ML-KEM key
under one of them **MUST NOT** accept it as a verification method for that
relationship.

```json
{
  "id": "did:webvh:QmExample:example.com#mlkem1024-0",
  "type": "Multikey",
  "controller": "did:webvh:QmExample:example.com",
  "publicKeyMultibase": "z…"
}
```

Unlike the X-Wing method of §7, this one carries a multicodec prefix: the
table has a code for each ML-KEM parameter set, so the bytes say which key
they are. The parameter set a sender uses is the one the prefix names, never
one it assumes.

### 8.2 Checking a method before encrypting to it

A sender **MUST**, before it encrypts to an ML-KEM key-agreement method:

1. find it under the resolved document's `keyAgreement`, and nowhere else;
2. check that its `controller` is the DID being resolved;
3. decode `publicKeyMultibase`, which **MUST** begin with `z`, decode as
   base58btc, begin with one of the two prefixes above, and carry after it
   **exactly** the number of bytes that prefix's parameter set requires; and
4. refuse the method if any of these fails.

**A decode failure is an error, not a fallback.** A method whose
`publicKeyMultibase` fails a check is reported to the caller as an error: the
sender **MUST NOT** silently drop it and encrypt to a classical (X25519) key
the document also lists, nor to the other ML-KEM parameter set. The recipient
that published the key asked for a post-quantum key agreement, and a document
altered so that the method fails to decode would otherwise downgrade it
unseen. A sender that does not implement ML-KEM at all is not decoding the
method and is unaffected by this rule; whether it may then use the classical
key is the protocol's choice, and a protocol that makes one **SHOULD** say so.

### 8.3 Choosing a key

A document **MAY** list both an `mlkem1024` and an `mlkem768` method, as it does
while senders move from ML-KEM-768 to ML-KEM-1024, and **MAY** list more than
one of either, as it does during a rotation. A sender that implements both
**SHOULD** prefer `mlkem1024`; among methods of one parameter set it uses the
**first** under `keyAgreement`, in document order, unless the task or protocol
names a method. A document that lists an ML-KEM method **SHOULD** also list an
X25519 one: the post-quantum key agreements that use ML-KEM in DIDComm combine
it with X25519, and senders that implement only the classical one still need
a key.

### 8.4 Custody

The decapsulation key is a key-agreement key like any other: generated or
derived by the party's custodian, used to decapsulate and for nothing else,
and rotated by publishing a new method and retiring the old one once nothing
encrypted to it is in flight. A derived ML-KEM key is reproducible from its
64-byte seed (`d ‖ z`, FIPS 203 §6.1); `keys/export-secret` releases its
expanded decapsulation key under `mlkem-1024-priv` (`0x1315`) or
`mlkem-768-priv` (`0x1314`).

## 9. Not carried into this version

`0.4`'s §9, which published an ML-KEM-1024 key for sealed transfer version 3 as an
`MlKem1024SealedTransferKey2026` verification method, was withdrawn from `0.4` and is not part of `0.5` or `0.6`. A party that
receives a sealed transfer supplies a fresh key in its own signed request, so no document
publishes one, and the type tells nobody whether a party receives sealed transfers
(trustoverip/dtgwg-trust-tasks-tf#1578, which withdrew it from `0.4`). The number is not
reused, so a link to `0.4` §9 never lands on other text.

## 10. MLKEM768-X25519 Trust Spanning Protocol verification methods

A party that wants to receive Trust Spanning Protocol (TSP) messages encrypted
with the post-quantum HPKE of TSP Rev 3 §8.2.1 publishes its `MLKEM768-X25519`
encapsulation key in its DID document as a verification method of the form
defined here. It applies to every key of type `mlkem768x25519`
(`KeyRecord.keyType`) that a DID document lists.

**A key for TSP only.** The hybrid `MLKEM768-X25519` (HPKE KEM `0x647a`,
[draft-ietf-hpke-pq](https://datatracker.ietf.org/doc/draft-ietf-hpke-pq/)) is
the same construction as X-Wing, and its public key has the same 1,216 bytes
as §7's. It is nevertheless a different key from §7's: §7's method offers a key
for sealed transfer version 2, and this one offers a key for TSP. A custodian
**MUST NOT** publish the same encapsulation key in a §7 method and a §10
method, and **MUST NOT** use a key of this type to open a sealed transfer. A
sealed-transfer sender **MUST NOT** seal to a §10 method: it looks for §7's
`XWingKeyAgreementKey2026` type, and this method is not one. A sealed-transfer
key finder **MUST NOT** match a §10 method, whatever its bytes: it selects by `type`,
never by key length or by the multicodec prefix.

### 10.1 The method

An **MLKEM768-X25519 TSP verification method** is a verification method
([DID Core §5.2](https://www.w3.org/TR/did-core/#verification-methods)) with:

- **`type`**: `Multikey`.
- **`controller`**: the DID whose document lists it.
- **`publicKeyMultibase`**: the character `z` followed by the base58btc
  encoding of the multicodec varint for `0x300000` (`0x80 0x80 0xc0 0x01`)
  followed by the raw 1,216-byte public key: the 1,184-byte ML-KEM-768
  encapsulation key followed by the 32-byte X25519 public key.

**The code is provisional.** No public multicodec code is registered for this
hybrid yet. `0x300000` is in the multicodec private-use range and is the code
the TSP specification's own test vectors use (TSP Rev 3 Appendix A). A later
version of these conventions moves to a registered code when one exists, and a
party that publishes this method **MUST** expect to republish it then.

It is listed, by reference or embedded, under **`keyAgreement`** only, and
under no other verification relationship: the key encapsulates and never
signs. A custodian, or a VTA publishing a document on a party's behalf,
**MUST** refuse a request whose result would list it under any other
relationship.

```json
{
  "id": "did:webvh:QmExample:example.com#tsp-kem-0",
  "type": "Multikey",
  "controller": "did:webvh:QmExample:example.com",
  "publicKeyMultibase": "z…"
}
```

**Naming it for TSP.** TSP Rev 3 §8.2.2 selects the KEM by the receiver's
encryption key type, and §9.2.10 has no ciphertext code that says which KEM
sealed a message: the specification assumes a VID has one encryption key type.
A document that lists this method **and** an X25519 key-agreement method — any
document that also serves DIDComm, which needs X25519 — **MUST** name the key
TSP uses from its TSP service entry, as the method profile or the key-role
conventions say (`vta/dids/_shared/0.5` §21.6), so a sender finds one TSP
encryption key.

### 10.2 Checking a method before encrypting to it

A sender **MUST**, before it encrypts to an MLKEM768-X25519 TSP method:

1. find it under the resolved document's `keyAgreement`, and nowhere else;
2. check that its `controller` is the DID being resolved;
3. decode `publicKeyMultibase`, which **MUST** begin with `z`, decode as
   base58btc, begin with the varint for `0x300000`, and carry after it
   **exactly 1,216 bytes**, of which the first 1,184 pass FIPS 203 §7.2's
   encapsulation key check; and
4. refuse the method if any of these fails.

**A decode failure is an error, not a fallback.** A sender **MUST NOT** drop a
method that fails a check and encrypt to an X25519 key the document also
lists: the receiver asked for the post-quantum KEM, and a document altered so
that the method fails would otherwise downgrade every message to it unseen.

### 10.3 Choosing a key

Where the document's TSP service names its encryption key, the sender uses
that key. Otherwise, a sender that implements the hybrid KEM **SHOULD** use the
**first** MLKEM768-X25519 TSP method under `keyAgreement`, in document order,
ahead of any X25519 key.

A receiver that publishes both an MLKEM768-X25519 TSP method and an X25519 key
cannot tell from the ciphertext which one a sender used (TSP Rev 3 §9.2.10). It
**MAY** try its active keys in turn — the hybrid key first, then X25519 — since
HPKE binds the KEM identifier into the key schedule and a wrong key fails at
the authentication tag rather than yielding plaintext. It **MUST** try only
keys in its active state, never a retired or revoked one; **MUST** record
which key opened the message, so a reply is sealed under the same KEM and an
audit can tell the two apart; and **MUST** apply any post-quantum requirement
it has to the KEM that actually opened the message, not to what the sender's
document advertises.

### 10.4 Custody

The private key is a 32-byte seed from which `DeriveKeyPair` produces both the
ML-KEM-768 and the X25519 halves; it is the whole key, not a truncation of one.
It **MUST** be minted from the party's own key material on a derivation path or
in a key record of its own, and **MUST NOT** be computed from, or derived from,
a secret whose public key the party publishes as a classical key — in
particular, never from the party's X25519 key-agreement secret: a hybrid whose
classical half is the published X25519 key, and whose ML-KEM half follows from
the same secret, gives an adversary who recovers that one secret both halves.
It is used to decapsulate TSP messages and for nothing else, and is rotated by
publishing a new method and retiring the old one once nothing encrypted to it
is in flight. No registered multicodec names its private seed yet, so these
conventions define no multicodec form for it. Where a task releases it to the
party that operates the key — `vta/contexts/secrets/1.0`, for one — it is the
bare 32-byte seed under base64url without padding (multibase prefix `u`), with
`keyType` `mlkem768x25519` beside it as the only statement of what it is; a
reader selects it by `keyType` and never by prefix. A later version moves to a
registered seed codec when one exists, as §10.1's public key does.

## 11. MLKEM1024-P384 JSON Web Key verification methods

A party that wants to receive messages encrypted with the JOSE `HPKE-10-KE`
algorithm of
[draft-ietf-jose-hpke-pq-pqt](https://datatracker.ietf.org/doc/draft-ietf-jose-hpke-pq-pqt/)
(Table 3), which encrypts a content encryption key under the hybrid KEM
`MLKEM1024-P384` of
[draft-ietf-hpke-pq](https://datatracker.ietf.org/doc/draft-ietf-hpke-pq/) §4,
publishes its encapsulation key in its DID document as a verification method of
the form defined here. It applies to every key of type `mlkem1024p384`
(`KeyRecord.keyType`) that a DID document lists. Its ML-KEM half uses the
CNSA 2.0 parameter set ML-KEM-1024; the P-384 half is classical and the suite's
KDF is SHAKE256, so the suite as a whole is not claimed CNSA 2.0 compliant.

**A draft, versioned by `alg`.** Both drafts can still change. The identifier
below follows the draft as it stands and is versioned by the JWK's `alg`: a
later draft that changes the algorithm gives it a new `alg` value, and these
conventions follow it in a later version rather than changing what `HPKE-10-KE`
means here.

**No multicodec.** No multicodec code is registered for this key and none is
proposed. That is why the method below is a JSON Web Key and not a `Multikey`
(§8, §10): there is no code for a `publicKeyMultibase` to carry, and none is
invented here.

### 11.1 The method

An **MLKEM1024-P384 JSON Web Key verification method** is a verification method
([DID Core §5.2](https://www.w3.org/TR/did-core/#verification-methods)) with:

- **`type`**: `JsonWebKey`.
- **`controller`**: the DID whose document lists it.
- **`publicKeyJwk`**: a JSON Web Key of type `AKP` (RFC 9964 §3) with these
  required members:

  | Member | Value |
  |---|---|
  | `kty` | `AKP` |
  | `alg` | `HPKE-10-KE` |
  | `pub` | base64url, without padding, of the `SerializePublicKey()` output of the `MLKEM1024-P384` KEM: **1,665 bytes**, the 1,568-byte ML-KEM-1024 encapsulation key followed by the 97-byte uncompressed P-384 point (`0x04 ‖ X ‖ Y`, 48 bytes each) |

  `publicKeyJwk` **MUST NOT** carry `priv`, or any other private member. It
  **MAY** carry `kid`, `use` (only `enc`) and `key_ops` (only encryption
  operations); it **MUST NOT** carry `use` or `key_ops` that name another
  purpose. The HPKE ciphersuite is the one `HPKE-10-KE` names: KEM
  `MLKEM1024-P384` (`0x0051`), KDF SHAKE256 (`0x0011`), AEAD AES-256-GCM
  (`0x0002`).

It is listed, by reference or embedded, under **`keyAgreement`** only, and
under no other verification relationship: the key encapsulates and never
signs. A custodian, or a VTA publishing a document on a party's behalf,
**MUST** refuse a request whose result would list it under any other
relationship, and **MUST NOT** publish such a document. A verifier that finds
it under one of them **MUST NOT** accept it as a verification method for that
relationship.

```json
{
  "id": "did:webvh:QmExample:example.com#kem-0",
  "type": "JsonWebKey",
  "controller": "did:webvh:QmExample:example.com",
  "publicKeyJwk": {
    "kty": "AKP",
    "alg": "HPKE-10-KE",
    "pub": "…"
  }
}
```

### 11.2 Checking a method before encrypting to it

A sender **MUST**, before it encrypts to an MLKEM1024-P384 method:

1. find it under the resolved document's `keyAgreement`, and nowhere else;
2. check that its `controller` is the DID being resolved;
3. check that `publicKeyJwk.kty` is `AKP` and `publicKeyJwk.alg` is
   `HPKE-10-KE`, and that `pub` decodes as unpadded base64url to **exactly
   1,665 bytes**, of which the first 1,568 pass FIPS 203 §7.2's encapsulation
   key check and the last 97 begin with `0x04` and are a point on P-384; and
4. refuse the method if any of these fails.

**A decode failure is an error, not a fallback.** A sender **MUST NOT** drop a
method that fails a check and encrypt to a classical key the document also
lists, nor to a different post-quantum one: the receiver asked for this KEM,
and a document altered so that the method fails would otherwise downgrade
every message unseen.

### 11.3 Choosing a key

Unless the task or protocol names a method, a sender that implements
`HPKE-10-KE` uses the **first** MLKEM1024-P384 method under `keyAgreement`, in
document order. A document **MAY** list more than one, as it does during a
rotation, and **MAY** also list methods of other key types (§8, §10).

### 11.4 Custody

The private key is a 32-byte seed from which `DeriveKeyPair` produces both the
ML-KEM-1024 and the P-384 halves; it is the whole key, not a truncation of one.
It **MUST** be minted from the party's own key material on a derivation path or
in a key record of its own, and **MUST NOT** be computed from a secret whose
public key the party publishes as a classical key, in particular a P-256 or
X25519 secret: a hybrid whose ML-KEM half follows from a classical secret gives
an adversary who recovers that one secret both halves. It is used to
decapsulate and for nothing else, and is rotated by publishing a new method and
retiring the old one once nothing encrypted to it is in flight. It **MUST NOT**
be used to open a sealed transfer. No multicodec names its private seed, so
these conventions define no multicodec form for it. Where a task releases it
to the party that operates the key, it is the bare 32-byte seed under
base64url without padding (multibase prefix `u`), with `keyType`
`mlkem1024p384` beside it as the only statement of what it is; a reader
selects it by `keyType` and never by prefix.

**As multibase strings.** A task that carries the key's public half in a
multibase member (`KeyRecord.publicKey`, `publicKeyMultibase`) carries the
1,665-byte public key of §11.1, whole, under base64url without padding and the
prefix `u`: 2,221 characters. The private half is the 32-byte seed above under
the same prefix: 44 characters. Neither has a codec prefix, since none exists;
the same bytes are the `pub` and `priv` of the JWK form of
[draft-ietf-jose-hpke-pq-pqt-02](https://datatracker.ietf.org/doc/draft-ietf-jose-hpke-pq-pqt/02/)
§4 (Appendix A.6), which is informative here.
