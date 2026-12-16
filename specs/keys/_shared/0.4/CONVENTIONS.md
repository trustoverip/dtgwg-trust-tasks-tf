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
  meaning: A payload member is well-formed against the schema but unusable for this request — an algorithm the key type cannot perform, or key material that is not a well-formed key of the declared `keyType`.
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

This component is `0.4`. Its `KeyRecord` is `0.3`'s with `mlkem768` and
`mlkem1024` appended to `KeyType` (`0.3` appended `mldsa87` and kept these
conventions at `0.2`), and these conventions are `0.2`'s with §8 and §9 added. §7.4's rule against a key a
classical secret determines was added to both `0.2` and `0.4` in place, as a
security correction to a draft. A
specification adopts it by publishing a new version of itself that pins
`_shared/0.4`; specifications pinned to an earlier version are unchanged by it.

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

## 9. ML-KEM-1024 sealed-transfer verification methods

A party that wants to receive secrets with the post-quantum sealed transfer
version 3 (HPKE base mode, ML-KEM-1024 KEM `0x0042`, HKDF-SHA384, AES-256-GCM,
info string `vta-sealed-transfer/v3`) publishes its ML-KEM-1024 encapsulation
key for it in its DID document as a verification method of the type defined
here. Where a task's request carries the key itself (`mlKem1024Key`, as in
[`provision/integration/0.5`](../../../provision/integration/0.5/spec.md)),
none is needed.

**A key of its own, apart from §8's.** A document that lists an ML-KEM-1024
key for DIDComm (§8) does not thereby offer it for sealed transfers, and this
method is never one. The two keys serve two protocols, and are rotated and
retired apart: a party that stops receiving hybrid DIDComm keeps receiving
sealed transfers, and the reverse. A custodian **MUST NOT** publish the same
encapsulation key in a §8 method and a §9 method.

### 9.1 The method

An **ML-KEM-1024 sealed-transfer verification method** is a verification
method ([DID Core §5.2](https://www.w3.org/TR/did-core/#verification-methods))
with:

- **`type`**: `MlKem1024SealedTransferKey2026`.
- **`controller`**: the DID whose document lists it.
- **`publicKeyMultibase`**: the character `z` followed by the base58btc
  encoding of the **raw 1,568-byte ML-KEM-1024 encapsulation key**
  ([US NIST FIPS 203](https://csrc.nist.gov/pubs/fips/203/final)). There is
  **no multicodec prefix**.

It is listed, by reference or embedded, under **`keyAgreement`** only, **after
every X25519 method and every §8 method**, and under no other verification
relationship.

```json
{
  "id": "did:webvh:QmExample:example.com#key-4",
  "type": "MlKem1024SealedTransferKey2026",
  "controller": "did:webvh:QmExample:example.com",
  "publicKeyMultibase": "z…"
}
```

**Why no multicodec prefix.** `mlkem-1024-pub` would describe the bytes
exactly, and §8 uses it — which is the reason not to here. A stack that picks
its DIDComm key by multicodec prefix rather than by `type` would take a
prefixed sealed-transfer key for DIDComm, and the separation this section
exists for would hold only for senders that read `type`. Without the prefix, a
stack that does not know this type finds nothing it can use; the type says
what the bytes are.

**Why after every X25519 and §8 method.** A sender that takes the first
`keyAgreement` method that decodes as the key it wants never reaches this one:
the X25519 and §8 methods it is looking for come first.

**The term.** As for §7: a DID document that lists the method defines
`MlKem1024SealedTransferKey2026` in a context of its own, such as
`{"MlKem1024SealedTransferKey2026": "https://w3id.org/vti#MlKem1024SealedTransferKey2026"}`;
a party that processes DID documents as plain JSON reads the `type` string.

### 9.2 Checking a method before sealing to it

A sender **MUST**, before it seals to an ML-KEM-1024 sealed-transfer method:

1. find it under the resolved document's `keyAgreement`, and nowhere else;
2. check that its `controller` is the DID being resolved;
3. decode `publicKeyMultibase`, which **MUST** begin with `z` and decode, as
   base58btc, to **exactly 1,568 bytes** that FIPS 203 §7.2's encapsulation
   key check accepts; and
4. refuse the method if any of these fails.

A method that fails a check is not a key-agreement key of any kind. A sender
**MUST NOT** fall back to an X-Wing (§7) or X25519 key because an ML-KEM-1024
sealed-transfer method it found failed: the recipient that published it asked
for the version 3 seal, and a document altered so that the method fails would
otherwise downgrade the seal unseen.

### 9.3 Choosing a key

A document **MAY** list more than one, as it does during a rotation. A sender
uses the **first** under `keyAgreement`, in document order, unless the task
names a method.

A sender that implements version 3 and finds such a method **MUST** seal
version 3 to it, ahead of any X-Wing (§7) or X25519 method the document also
lists. A sender that does not implement version 3 is not decoding the method;
whether it may then seal version 2 or version 1 is the task's choice, and a
task that makes one **MUST** say so. A document that lists this method
**SHOULD** also list an X-Wing method for senders that cannot yet seal version
3, and an X25519 one for those that cannot seal version 2.

### 9.4 Custody

As §7.4, and with the same rule: the decapsulation key **MUST NOT** be
derived from, or computable from, a secret whose public key is a classical
one. It is a key of its own, minted by the party's custodian from its own key
material, used to open sealed transfers and for nothing else, recoverable as
the party's other keys are, and rotated by publishing a new method and retiring
the old one once nothing sealed to it is in flight. A custodian that holds the
key for a party which opens its own sealed transfers — a community that
received its keys at provisioning, say — **MUST** deliver it to that party with
the party's other key-agreement secrets before it lists the method, or senders
seal to a key nobody who receives the bundle can open.
