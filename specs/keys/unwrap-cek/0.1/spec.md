---
slug: keys/unwrap-cek
version: "0.1"
title: "Keys — Unwrap Content-Encryption Key"
summary: "A producer asks a key custodian to perform the private-key steps of opening a JWE with the key-agreement key or keys the custodian holds and never releases, and receives the content-encryption key."
status: draft
targetFrameworkVersion: "0.7.0"
category: key-management
keywords: [keys, key-agreement, decryption, jwe, didcomm, hpke, custody, decryption-oracle]
parties:
  - role: "Producer (the party that received a JWE addressed to a key the custodian holds)"
    requirement: REQUIRED
    member: issuer
  - role: "Key custodian"
    requirement: REQUIRED
    member: recipient
proofRequirement:
  request: REQUIRED
  response: REQUIRED
  rationale: >-
    The request asks a custodian to exercise a private key on the producer's say-so, so
    the custodian must be able to attribute it, and the transport is not enough where a
    proof is the only thing between the key and anyone who can reach the endpoint. The
    response is the custodian's own record that it released a content-encryption key to
    this producer for this key at this time, the only durable account of that release.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: >-
    The custodian never sees the message body, so it cannot tell a replayed entry from a
    new one. A request with no issuedAt cannot be placed in an acceptance window at all,
    so a captured one could be presented again later; the window narrows that replay,
    and is the only freshness bound the custodian has.
sideEffects:
  level: none
  rationale: >-
    No key is created, rotated, revoked or changed, and a second identical request
    returns the same content-encryption key: the operation is a pure function of the
    request and the key. The per-call audit record the custodian keeps is its own
    bookkeeping, not state the task changes.
exposure:
  discloses: secret
  actsAsSubject: true
  ingests: metadata
  rationale: >-
    The response is a content-encryption key. Whoever holds it, together with the
    ciphertext it opens, reads that message. The custodian exercises the named key's
    private half, which is the key's holder acting as itself. The request carries
    ciphertext the custodian never opens and public values, and no secret.
retention:
  class: transient
  rationale: >-
    The custodian derives the key for this call and keeps nothing: not the content-encryption
    key, not the entry's ciphertext. The producer keeps the key only as long as it needs to
    open the one message.
maxDocumentBytes:
  request: 196608
  response: 65536
  rationale: >-
    The request holds a protected header of up to 65,536 characters (room for a
    post-quantum did:peer:2 key id, once as `skid` and once base64url-encoded as `apu`),
    a 2,220-character HPKE or 2,091-character ML-KEM-1024 encapsulated secret, four key ids
    (`keyId`, `pqKeyId`, the entry's `kid` and `pq_kid`, each up to 16,384 characters) and an owner DID, about 145,000
    characters at the member maxima, plus the envelope and a post-quantum proof (an ML-DSA-87 signature is about
    6,300 characters, its verification method up to 16,384).
    The response is a key of at most 86 characters plus the same envelope and proof.
errorCodes:
  - code: keys:notFound
    meaning: No key this producer may act on carries the named `keyId` in the namespace the request names, whether the custodian holds no such key or holds one the producer may not reach. See [category conventions](../../_shared/0.6/CONVENTIONS.md#1-family-error-codes).
    retryable: false
  - code: keys:invalidArgument
    meaning: A payload member is well-formed against the schema but unusable for this request, as Refusals lists. See [category conventions](../../_shared/0.6/CONVENTIONS.md#1-family-error-codes).
    retryable: false
  - code: keys/unwrap-cek:failedPrecondition
    meaning: The named key exists and is within the producer's reach, but its `status` is not `active`.
    retryable: false
  - code: keys/unwrap-cek:keyTypeUnsupported
    meaning: The named key exists and is within the producer's reach, but is not a key this task serves for the request's `alg`, for example a signing key, or a key-agreement key of another type.
    retryable: false
  - code: keys/unwrap-cek:channelNotAccepted
    meaning: >-
      The exchange is not on a channel this task requires: not end-to-end confidential with post-quantum key establishment, or the reply cannot be sealed to a key the producer holds locally. A refusal about the channel, not the producer's authority; retry on an accepted channel.
    retryable: false
  - code: keys/unwrap-cek:unwrapFailed
    meaning: >-
      The unwrap did not succeed. The one answer for every failure that depends on the key or on the cryptographic content of the request: it carries no `details` and does not say which step failed.
    retryable: false
uncheckedRules:
  - member: "/properties/protectedHeader"
    rule: "Where the decoded protected header carries `alg` or `enc`, each equals the request member of the same name."
    source: "Definitions, `protectedHeader`"
  - member: "/properties/enc"
    rule: "With `alg` `ECDH-1PU+A256KW` or either hybrid ML-KEM-1024 `alg`, `enc` is `A256CBC-HS512`."
    source: "Operation; DIDComm v2.1 and the hybrid envelope, which carry a 64-byte CEK"
  - member: "/properties/pqKeyId"
    rule: "`pqKeyId` is present exactly when `alg` is `ECDH-ES+MLKEM1024+A256KW` or `ECDH-1PU+MLKEM1024+A256KW`."
    source: "Definitions, `pqKeyId`"
  - member: "/properties/recipientEntry/properties/header/properties/ek"
    rule: "`ek` is carried for `HPKE-10-KE` in exactly one of the protected header and `recipientEntry.header`, for a hybrid `alg` in `recipientEntry.header` only, and for the other algorithms in neither; its decoded length is 1,665 bytes for `HPKE-10-KE` and 1,568 bytes for a hybrid `alg`."
    source: "Operation, Where `ek` is carried"
  - member: "/properties/senderPublicKey"
    rule: "`senderPublicKey` is present exactly when `alg` is `ECDH-1PU+A256KW` or `ECDH-1PU+MLKEM1024+A256KW`."
    source: "Definitions, `senderPublicKey`"
  - member: "/properties/contentTag"
    rule: "`contentTag` is present exactly when `alg` is `ECDH-1PU+A256KW` or `ECDH-1PU+MLKEM1024+A256KW`."
    source: "Definitions, `contentTag`"
related:
  - keys/show
  - keys/create
  - keys/set-exportability
  - keys/export-secret
  - keys/sign
  - vta/contexts/secrets
---

## Abstract

A party whose identity a custodian manages has to open the encrypted messages peers send it. It can do that only with the private half of a key-agreement key. Today the choices are to hold that key itself (the custodian releases it, with [`keys/export-secret`](../../export-secret/0.5/spec.md) or [`vta/contexts/secrets`](../../../vta/contexts/secrets/1.1/spec.md)) or to hold nothing and not decrypt.

This task is the third choice. The producer sends the one JWE recipient entry addressed to a key (or, for the hybrid envelope, a pair of keys) the custodian holds. The custodian performs the private-key steps (an elliptic-curve Diffie-Hellman, an HPKE decapsulation, or for the hybrid envelope both a Diffie-Hellman and an ML-KEM decapsulation) and returns the **content-encryption key (CEK)**. The producer opens the message body itself with it. The private key never leaves the custodian and the custodian never sees the body.

The custodian is a **decryption oracle** for anyone who may use this task: it will perform the private-key step for any entry it is handed. The gain over releasing the key is that the access is revocable, observable and not a copy. Most of the conformance rules below are about authorization, the reply channel and the audit record, because they, not the cryptography, bound the risk.

The key is the one the producer names. Whether the key can also be released is a separate property, `exportable`, which this task neither reads nor changes (see [Exportability](#exportability)).

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.7.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

`HPKE-10-KE` is defined by Internet-Drafts that can still change: [draft-ietf-jose-hpke-pq-pqt](https://datatracker.ietf.org/doc/draft-ietf-jose-hpke-pq-pqt/) (revision 02), which names the algorithm, and [draft-ietf-jose-hpke-encrypt](https://datatracker.ietf.org/doc/draft-ietf-jose-hpke-encrypt/) (revision 22), which defines HPKE key encryption in a JWE (§6, `ek`, and the `Recipient_structure` of §6.1). This task is versioned by `alg`: a revision that changes the algorithm is a new `alg` value, and does not change what `HPKE-10-KE` means here.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here, and the invariants in [the category conventions](../../_shared/0.6/CONVENTIONS.md).

## Authorization

The authority is **standing to perform key agreement with the named key**: the custodian has recorded this producer as entitled to act on the key's scope, and has granted it the capability **`key-agree`** (`keyAgree` in the camelCase a device binding uses, as `keyExport` is). That value is **not yet in** the `Capability` enumeration of `device/_shared`, which gains it in an additive follow-up, so until then a device-bound grant cannot confer it: only the custodian's own role and ACL records can. Both are required. A producer that holds the capability but not the key's scope reaches no key (below); one with the scope but no capability may not use the task.

`key-agree` is distinct from `sign` and from `key-export` (`keyExport`, see [`keys/export-secret`](../../export-secret/0.5/spec.md#authorization)):

- It is not `sign`. A producer that may have a key sign loses nothing it holds when its authority changes; a producer that may open messages gains a standing ability to read every message addressed to the key. A custodian **MUST NOT** treat a grant of `sign` as a grant of `key-agree`, and **MUST NOT** treat the converse as one.
- It is not `key-export`. `key-export` means a copy of the key can leave the custodian. Here nothing does: only a per-message result does. A custodian **MUST NOT** treat a grant of `key-agree` as a grant of `key-export`, and granting `key-agree` confers no other capability.

A producer that lacks `key-agree` is refused with the framework's `permissionDenied` ([SPEC §8.3](/SPEC.md#83-standard-error-codes)), decided before any key is looked up. A producer that has it but may not act on the named key, in the namespace the request names, receives `keys:notFound`, **exactly** as for a key that does not exist ([category conventions §6.4](../../_shared/0.6/CONVENTIONS.md#64-answering-a-name-the-producer-may-not-reach)). That includes a key in another context.

Per [SPEC §7.2 item 10](/SPEC.md#72-consumer-requirements), verifying the `issuer`, the transport identity or the `proof` establishes *who asked* and *that the request is unaltered*; none of it establishes that this asker may open messages addressed to this key. The `proof` does not authenticate the *message*: the custodian does not know who sent the JWE, and the entry may have been replayed from any source.

A consumer **MAY** refuse the task as a matter of its own policy. Per [SPEC §14](/SPEC.md#14-governance-considerations) item 4 this specification does not declare that consent, human approval or a step-up is required.

## Operation

The custodian performs the private-key step or steps named by `alg`, with the key named by `keyId` (and, for a hybrid `alg`, `pqKeyId`), and returns the CEK. It does nothing else with the request. The CEK is the output boundary, not the raw shared secret: for HPKE the key schedule runs inside the HPKE implementation and no shared secret is available, and the CEK is also the smallest result for the ECDH algorithms.

| `alg` | Key type | Private-key work | Entry inputs |
|---|---|---|---|
| `ECDH-ES+A256KW` | `x25519` | ECDH of the key with `epk` from the protected header, the Concat KDF of RFC 7518 §4.6 (with `apu` and `apv` from the protected header), then AES-256 key unwrap of `encryptedKey` | `protectedHeader`, `recipientEntry.encryptedKey` |
| `ECDH-1PU+A256KW` | `x25519` | As above, with the second ECDH of the key with `senderPublicKey`, and `contentTag` bound into the KDF as [draft-madden-jose-ecdh-1pu-04](https://datatracker.ietf.org/doc/draft-madden-jose-ecdh-1pu/) §2.3 defines it, as DIDComm v2.1 profiles it | the above, `senderPublicKey`, `contentTag` |
| `ECDH-ES+MLKEM1024+A256KW` | `x25519` (`keyId`) and `mlkem1024` (`pqKeyId`) | The ECDH of the classical key with `epk`, the ML-KEM-1024 decapsulation of `ek` with the second key, the hybrid KDF below, then AES-256 key unwrap of `encryptedKey` | `protectedHeader`, `pqKeyId`, `recipientEntry.header.ek`, `recipientEntry.encryptedKey` |
| `ECDH-1PU+MLKEM1024+A256KW` | `x25519` and `mlkem1024` | As above, with the second ECDH with `senderPublicKey` and `contentTag` bound into the KDF | the above, `senderPublicKey`, `contentTag` |
| `HPKE-10-KE` | `mlkem1024p384` | HPKE base-mode `Open` with KEM `MLKEM1024-P384` (`0x0051`), KDF SHAKE256 (`0x0011`) and AEAD AES-256-GCM (`0x0002`) over `ek` (from the protected header or `recipientEntry.header`) and `recipientEntry.encryptedKey`; the plaintext is the CEK | `protectedHeader`, optionally `recipientEntry.header.ek`, `recipientEntry.encryptedKey` |

**ECDH-1PU key derivation** (draft-madden-jose-ecdh-1pu-04 §2.3). The shared secret is `Z = Ze || Zs`, with `Ze` the ECDH of the key with `epk` and `Zs` the ECDH of the key with `senderPublicKey`. The Concat KDF takes `AlgorithmID` = `ECDH-1PU+A256KW`, `apu` and `apv` base64url-decoded from the protected header, and `contentTag`, decoded and prefixed with its length as a 32-bit big-endian integer, in `SuppPubInfo` after the key-data length. Returning the CEK and not `Z` or the key-encryption key is deliberate: `Zs` is the static-static secret between a sender and this key, and a producer that held it could forge authenticated ECDH-1PU messages from that sender to this key's holder.

**Point and secret checks.** For every ECDH step, classical or hybrid, the custodian **MUST** reject an `epk` or `senderPublicKey` of small order and **MUST** reject an all-zero X25519 shared secret ([RFC 7748 §6.1](https://www.rfc-editor.org/rfc/rfc7748#section-6.1)); both are `keys/unwrap-cek:unwrapFailed`. The custodian's implementation **MUST** perform these checks itself and **MUST NOT** rely on the shared key derivation of the DIDComm library for the hybrid algorithms, which does not perform them.

**Hybrid ML-KEM-1024 key derivation.** The two hybrid `alg` values are the extension of the Affinidi DIDComm library (`affinidi-messaging-didcomm`), used between parties whose DID documents publish an ML-KEM-1024 key and the `didcomm/v2;env=pq-hybrid` profile; they are not JOSE or DIDComm standards, and the `alg` versions the construction. The custodian holds both keys and performs both private-key steps and the KDF itself. The shared secret is `Z = Ze || K` for `ECDH-ES+MLKEM1024+A256KW` and `Z = Ze || Zs || K` for `ECDH-1PU+MLKEM1024+A256KW`, with `Ze` the ECDH of the `keyId` key with `epk`, `Zs` the ECDH of it with `senderPublicKey`, and `K` the 32-byte shared secret of the ML-KEM-1024 decapsulation of `ek` with the `pqKeyId` key. The Concat KDF takes `AlgorithmID` = the `alg` string, `apu` and `apv` base64url-decoded from the protected header (`apu` empty when absent), a 256-bit output, and a final length-prefixed (32-bit, big-endian) field of `SHA-256(ek) || contentTag`, where `ek` is the decoded ML-KEM ciphertext and `contentTag` is empty for ECDH-ES; the output is the AES-256 key that unwraps `encryptedKey`. The hash binds the key to the exact ciphertext decapsulated. A recipient entry carries its own `kid` and `pq_kid`; the custodian selects keys by `keyId` and `pqKeyId` alone.

**Implicit rejection.** ML-KEM decapsulation of a ciphertext of the right length never reports failure: a tampered ciphertext yields a pseudo-random secret, and the failure appears only when the AES key unwrap does not authenticate. The custodian **MUST** treat that as every other cryptographic failure, `keys/unwrap-cek:unwrapFailed`, and a caller **MUST NOT** be able to tell a failure of the ML-KEM step, the ECDH step or the unwrap apart by code, message or size, nor by timing that depends on a secret.

**Where `ek` is carried.** For `HPKE-10-KE` the HPKE encapsulated secret `ek` is in the protected header (a compact or single-recipient JWE) **or** in `recipientEntry.header`, **exactly one** of them. For a hybrid `alg` it is the ML-KEM-1024 ciphertext and is in `recipientEntry.header` only. A request carrying it elsewhere, in both places, in neither, for a classical ECDH `alg`, or that does not decode as unpadded base64url, or with a decoded length other than the `alg`'s (1,665 bytes for `HPKE-10-KE`, 1,568 for a hybrid `alg`) is refused with `keys:invalidArgument`.

For `HPKE-10-KE` the HPKE `info` is the `Recipient_structure` of draft-ietf-jose-hpke-encrypt §6.1: the ASCII bytes of `JOSE-HPKE rcpt`, the byte `0xFF`, the ASCII bytes of the `enc` value, the byte `0xFF`, and `recipient_extra_info`, which is the **empty** octet sequence in this version. The HPKE `aad` is the empty octet sequence. HPKE PSK mode is **not served**: a protected header that carries `psk_id` is refused with `keys:invalidArgument`, and an entry header that carries it fails the schema (`recipientEntry.header` is closed) with `malformedRequest`.

**Served in this version.** ECDH-ES and ECDH-1PU with `x25519` keys, the hybrid ECDH-ES and ECDH-1PU with ML-KEM-1024 (an `x25519` key and an `mlkem1024` key), and `HPKE-10-KE`. A P-256 key is a signing type in the shared definitions and is not served for key agreement, and the ML-KEM-768 variants of the hybrid are not served. Serving either is an additive change.

**Sender authentication is the producer's.** `HPKE-10-KE` is anonymous (HPKE's authenticated mode is not defined for ML-KEM), so there is no sender key to supply, and a sender is known only by a signature inside the message. For ECDH-1PU, classical or hybrid, the custodian uses the `senderPublicKey` it is given and does not resolve or authenticate the sender.

**Multi-recipient.** A JWE with several recipients is served one entry per request. A JWE using `HPKE-10-KE` has only quantum-resistant recipients (draft-ietf-jose-hpke-pq-pqt §5).

**Suite strength.** `mlkem1024p384` is a hybrid. ML-KEM-1024 is the CNSA 2.0 parameter set; the P-384 half and the SHAKE256 KDF are not, so the suite is not claimed CNSA 2.0 compliant. The hybrid ML-KEM-1024 envelope likewise has a CNSA 2.0 half (ML-KEM-1024) and a classical half that is not a CNSA curve (X25519, with a SHA-256 KDF), so it is not claimed compliant either.

## Refusals

A custodian decides in this order, and answers the first that applies:

1. **`permissionDenied`** if the producer lacks `key-agree`.
2. **`keys/unwrap-cek:channelNotAccepted`** if the exchange is not on a channel [Channel requirement](#channel-requirement) accepts. A task-specific code, so a producer that holds the capability can tell a channel problem from a refusal of its authority.
3. **`keys:invalidArgument`** if `keyId` or `pqKeyId` is a DID URL and `keyOwner` is present ([category conventions §6.3](../../_shared/0.6/CONVENTIONS.md#63-naming-a-key-in-a-request) item 3), or if `pqKeyId` is absent for a hybrid `alg` or present for any other. Decided from the request alone, before any key is looked up, so it says nothing about any key and `keys:notFound` cannot mask it.
4. **`keys:notFound`** if no key within the producer's reach carries `keyId`, or, for a hybrid `alg`, `pqKeyId` (above). The answer is the same whichever of the two is missing or out of reach. `keyId` and `pqKeyId` each resolve on their own under [§6.3](../../_shared/0.6/CONVENTIONS.md#63-naming-a-key-in-a-request): one may be a DID URL and the other a bare identifier, and there is no namespace the two share beyond `keyOwner`.
5. **`keys/unwrap-cek:failedPrecondition`** if the key's `status` is not `active`; for a hybrid `alg`, if either the `x25519` key or the `pqKeyId` key is not. A `revoked` key is not served, and a custodian **MUST NOT** serve it for a message sent before the revocation. A producer that rotates a key **SHOULD** revoke the old one only after a grace period in which messages already sent to it can still arrive.
6. **`keys/unwrap-cek:keyTypeUnsupported`** if the key is not held for key agreement, or its type does not match `alg` (`x25519` for the classical ECDH algorithms, `x25519` for `keyId` and `mlkem1024` for `pqKeyId` for a hybrid `alg`, `mlkem1024p384` for `HPKE-10-KE`). A signing key is always refused here, so one key is never used across protocols.
7. **`keys:invalidArgument`** for a request whose structure is wrong and is decidable from the request alone, and for these only: `protectedHeader` does not decode (base64url, then a JSON object); a decoded `alg` or `enc` differs from the request's; `psk_id` is present in the protected header (in the entry header it is a schema failure, `malformedRequest`); `senderPublicKey` or `contentTag` is present or absent contrary to `alg` (present exactly for the two ECDH-1PU algorithms); `ek` is carried where Operation does not allow it (both places, neither, a protected-header `ek` for a hybrid `alg`, or any `ek` for a classical ECDH `alg`) or does not decode as base64url, or its decoded length is not the `alg`'s; `enc` is not `A256CBC-HS512` with `ECDH-1PU+A256KW` or a hybrid `alg`.
8. **`keys/unwrap-cek:unwrapFailed`** for everything else. That is every failure that depends on the key or on the cryptographic content of the request: an `epk` that is absent, malformed, off the curve or of small order, an all-zero shared secret, an ML-KEM decapsulation that yields a secret under which the key unwrap does not authenticate (implicit rejection), a key unwrap or HPKE `Open` that does not authenticate, a key of the wrong length for its type, a CEK of the wrong length for `enc`.

**One uniform failure.** For step 8 the custodian **MUST** give the same code, the same `message` and no `details`, with no difference a producer could observe in size. Timing **MAY** vary only with inputs the producer already holds and knows are public (`epk`, `senderPublicKey`, the length of `ek`), and **MUST NOT** vary with which check failed or with any secret-dependent outcome. It **MUST NOT** let a producer tell an invalid point from a wrong sender key from a tampered ML-KEM ciphertext from a tampered entry: any of them distinguishable turns the custodian into a probing oracle for the key. The custodian **MAY** record the internal reason in its audit record (below), never in a reply.

Unwrapping succeeds or fails; there is no partial result.

## Channel requirement

The CEK travels in the **response**. A reply on a classical channel, together with a recorded ciphertext, defeats the post-quantum layer of the message: an attacker who later breaks the channel recovers the CEK and so the message. So the whole exchange **MUST** be carried over a channel that is confidential end-to-end between the producer and the custodian and whose key establishment is post-quantum: the TSP binding with a hybrid key (`MLKEM768-X25519`), or the DIDComm binding with a post-quantum hybrid envelope (ML-KEM-1024 with a classical key agreement, profile `didcomm/v2;env=pq-hybrid`, whose `accept`-list form is defined in [DID conventions §21.4](../../../vta/dids/_shared/0.6/CONVENTIONS.md#214-didcomm-accept-lists)). A channel confidential only hop by hop does not qualify, the HTTPS binding included: TLS terminates wherever the custodian's operator terminates it, and the CEK exists in the clear there.

A custodian **MUST** refuse the task with `keys/unwrap-cek:channelNotAccepted` over any other channel. It refuses after establishing entitlement and before performing the private-key step, and the refusal **SHOULD** name the bindings it accepts. Before unwrapping, it **MUST** check that it can seal the reply to a post-quantum key the producer publishes, and **MUST** fail closed, refusing in the same way, when it cannot. A request on a post-quantum channel whose reply would go out on a classical one is exactly the case refused.

**The reply-channel key is held locally.** The key the reply is sealed to (the DIDComm ML-KEM-1024 key or the TSP `MLKEM768-X25519` key) **MUST** be one the producer holds itself, not one the custodian holds for it and opens with this task: a reply sealed to such a key could be opened only by asking this task for its CEK, which is circular, and the CEK it protects would travel under no key the producer controls. A custodian **MUST** fail closed with `channelNotAccepted` when the key it would seal to is a key it holds.

The reply is only as strong in transit as the key establishment of the channel that carries it.

## Audit

A custodian **MUST** write an audit record for every call, whatever the outcome, with at least: the producer, the `keyId` (and `pqKeyId`), `alg`, `enc`, the channel, and the outcome. It **MUST NOT** record the CEK, the entry's `encryptedKey` or `ek`, the protected header, a shared secret, or any key material, in the record or in a reply or log line produced on an error path. Because the custodian never sees the body it cannot bind a request to a fresh message, and a replayed entry is indistinguishable from a new one: the audit record and a rate limit per producer are the controls it has. A custodian **SHOULD** rate-limit this task more tightly than it limits signing.

## Exportability

The shared `KeyRecord` already says whether a key's private half may leave the custodian: its `exportable` member, set by [`keys/set-exportability`](../../set-exportability/0.5/spec.md), where `false` means the custodian "refuses every export of this key and can only be asked to *use* it — signing, key agreement — so the material never leaves". `keys/export-secret:neverExportable` is narrower: it applies to a key in a DID's `attestation` or `update` role, never to a key-agreement key. This specification adds no member for any of it.

This task works on any `active` key of a served type, exportable or not, and neither reads nor changes `exportable`. A producer that wants the key never to leave the custodian marks it non-exportable with `keys/set-exportability`. Two gaps follow, and this task does not close them: `keys/create` cannot set `exportable` at creation, so a key is created and then marked in a second step; and the setting is reversible, since `keys/set-exportability` can set it back to `true`. Also, no `keys/create` version pins `keys/_shared/0.6` yet, so a `mlkem1024p384` key cannot be requested through that task until one does.

## Definitions

**`keyId`**, **`keyOwner`** — name the key as everywhere in `keys/*` ([category conventions §6](../../_shared/0.6/CONVENTIONS.md#6-key-identifier-scope)). Chosen by the producer, normally the `keyAgreement` DID URL the sender encrypted to.

**`alg`**, **`enc`** — the JWE algorithms, carried as JOSE spells them (externally owned values are carried verbatim, never re-cased, per SPEC §4.10). Chosen by the sender of the JWE; the producer copies them from the message.

**`protectedHeader`** — the JWE protected header, the base64url string as received. Not a re-serialised copy: the ECDH algorithms derive from values in it (`epk`, `apu`, `apv`), and the producer authenticates the body over this exact string.

**`pqKeyId`** — hybrid `alg` only: the ML-KEM-1024 key (key type `mlkem1024`) the recipient entry's `pq_kid` names, held by the custodian in the namespace `keyOwner` names (or the producer's own) beside `keyId`. Chosen by the producer from the entry. Absent for every other `alg`.

**`recipientEntry`** — the single `recipients` entry addressed to `keyId`: `encryptedKey` (the entry's `encrypted_key`) and the encapsulated secret `ek`: the HPKE one for `HPKE-10-KE` (1,665 bytes, 2,220 base64url characters), which is `header.ek` or a member of the protected header, exactly one; the ML-KEM-1024 ciphertext for a hybrid `alg` (1,568 bytes, 2,091 characters), in `header.ek`. `header.kid` and `header.pq_kid` are informational.

**`senderPublicKey`**, **`contentTag`** — ECDH-1PU only: the sender's static X25519 public key as a JWK, and the JWE `tag`.

**`cek`** — the content-encryption key. Chosen by the sender of the message and recovered by the custodian; 32 bytes for `A256GCM` and `XC20P`, 64 for `A256CBC-HS512`, the only `enc` the hybrid algorithms carry.

## Request

The producer is the party that received the JWE, the recipient is the custodian. The payload names the key and carries the entry — see the top-level schema in [`payload.schema.json`](payload.schema.json).

### Opening an ECDH-ES entry

```json
{
  "id": "urn:uuid:00000000-0000-4000-8000-000000000001",
  "type": "https://trusttasks.org/spec/keys/unwrap-cek/0.1#request",
  "issuer": "did:example:service",
  "recipient": "did:example:custodian",
  "issuedAt": "2026-01-01T00:00:00Z",
  "threadId": "urn:uuid:00000000-0000-4000-8000-0000000000f1",
  "payload": {
    "keyId": "did:example:service#key-agreement-1",
    "alg": "ECDH-ES+A256KW",
    "enc": "A256GCM",
    "protectedHeader": "eyJ0eXAiOiJhcHBsaWNhdGlvbi9kaWRjb21tLWVuY3J5cHRlZCtqc29uIiwiYWxnIjoiRUNESC1FUytBMjU2S1ciLCJlbmMiOiJBMjU2R0NNIiwiZXBrIjp7Imt0eSI6Ik9LUCIsImNydiI6IlgyNTUxOSIsIngiOiJ3MDVNZzNBelUtNTMyX2JPOVAyQmxsdlNZM2h3d1ZUQUM2SHFEMFVzX1JZIn0sImFwdiI6InNUVC1OUnQtYnU3Sm1UMm9XRzluQVRKc1lnSTNBNHlvY0FiWTI4MGpGTTQifQ",
    "recipientEntry": {
      "encryptedKey": "10V8eNvVNg0F42VVislv4aJcfx49CR8WI8hH0tD_MfZEVPlcD74v1g",
      "header": { "kid": "did:example:service#key-agreement-1" }
    }
  }
}
```

### Opening an HPKE-10-KE entry

```json
{
  "id": "urn:uuid:00000000-0000-4000-8000-000000000003",
  "type": "https://trusttasks.org/spec/keys/unwrap-cek/0.1#request",
  "issuer": "did:example:service",
  "recipient": "did:example:custodian",
  "issuedAt": "2026-01-01T00:00:10Z",
  "threadId": "urn:uuid:00000000-0000-4000-8000-0000000000f2",
  "payload": {
    "keyId": "did:example:service#kem-0",
    "alg": "HPKE-10-KE",
    "enc": "A256GCM",
    "protectedHeader": "eyJ0eXAiOiJhcHBsaWNhdGlvbi9kaWRjb21tLWVuY3J5cHRlZCtqc29uIiwiYWxnIjoiSFBLRS0xMC1LRSIsImVuYyI6IkEyNTZHQ00ifQ",
    "recipientEntry": {
      "encryptedKey": "cTKBrjj0MqkJoyGWPYEUL3D8Y2SZ8ZmuD1qjc9jSNrq3dhusM-kuqxPbwIie-u_7",
      "header": {
        "kid": "did:example:service#kem-0",
        "ek": "qN6E151QIbnUjHHBnL15NHS3J50XN2R-vZNKBfXqSlIzTagr8IZVZvNYkmSwNQa7ZFw9kWXHfU7g69QjYfXH0jm1Yb2VVpj_Oihm8t0EZ4CHszwdqrE-8VhTtODLbhDh48q7y_EjyFtXwMWiaArM_CIwxlWOVvPu0HZnljFMByH8cjvqLgBsFEuWGw5E9qA563jO-Lz97-8RaHLreCQT3Ox8XoK4LRrewSbAk_lCbdxUY-nIo8WduBfj2tSw-KSCRDjJfF51XOS2tNwrdNU_oAMW-FWXDUvp3gMCUbgjPUWFS5U8thTzuwtGaQhyzzpan9hPiRn71ILIksTA1cyf4SELXs6W8lCi0UO2ZT75p7MbHe28VwXt6ftXzB1GxXv57TgWwkhjG6luqe7JoWSyzrjSYXqfacAmfrr03qqF849T4GxVvb07UWGOR311b5Wx87kpECn7kqosmsNAN2np_8O_74PADNmRsjYiNoAhf6U0xTp65Vl2K32w9fvgSmo1UzMpRpCo7nQge4nAU3LNPjIgVosdnaZAuSP69cCMq4cxYuRczQrRxZKl-wiBfD1dKoCJgtoaoUdBoEiM2xqQSHxfFkwCB_a7X7T0dYImrwzGpP1KluuP1bNww1TOpQcC9LOWNF9fhjl5I_WXTRCuttdAzo-Ll4K3rqv_F3xiai_j9mtItK0Wmarv4uDtspj_NMs5xf3A7hFxADzczWj55-QPqeQPQe7wsDyZRJX1hTGZIYRP4PqTC7zyk1gWdmI_heiou56X7692IXOs0ueRMBz93nTl8DRUSHaTkqrhmGTjj0NggOxOK4DCMXAs57u5efaH36NjH41D0OYwV00UJOzvBuzbVmCGqH0Pr1b2Ay44z16G7t2wNB68-udQOJ99CVHH0tWLyjbgzHntmMyDyuueYrITxjx9H5qe4MOucYKWZLztV34gdov2h4M__x-bZlJUe0dduDyhp2-nG-KV3Q2SNPpvmH_-tIYoN4CUJXnc1arGlP54Ua4WygI1szcEUOUQ2Q7Q1IGN5ZnkXUCC-1zK13MfGm1lwW4jJAZ98kV6ujdzYpF_0RKIpFBo0t148dDqsaXYq00UIUShdzTflfiPp6tog2LqD5w9mRaElzvK-fJW4lyLlEGKqhJCgI7HvPWIUn0KR9P3rNeK1k_SnomCWWm4blJkfXD_2e2qKdbm3ZcYKleExmuVjUlhJKEEJOyCNZD9iVUZVRSRgaMfIwBso_KKdzVpLVGo6G7_GDuxjJjh_6FLmQKFsXFOGVcBCK_aSRP_92bNL4J5QG3vROftIIS9dtl2_X59njuoJE5CKKW8fJY6nWIydX0ksvLfFGvo498Uut8bO9ZQJ5cw69SZEfwgUA9Ws3UHZIgEVH16EiP5QchDiMbvUP_-KboXIjwU1jBsdm_mwOplsebNGX_y0kegc96nByqG4zU0bKUVqFZY_-Ca0Wm-aXSVLHYPbBuVlH5cGitY0yjTO-_NB4eg_2jBFa6EYPMRnL5rqnTzJfpX7jjElKGnv0g2i0OgcKf-LdY_Aj9ZpkHJHBfmE1CF0DOpx5PYVFC8MBQFC9qPukNkzN9ugAiirS6PhY9pc94zRPk2S-_iyxIzHQ_reUJ6exraJiLmMve5LUm56o0qvtWDBetXnD_QUX2cNFze8yX9u0nZCTyE9KqmsACCd-mx5cV25FbAmCSj2yVjDOknF6nDAIGSvYUZnUC-5CKEHGdtRUr7XjVjQjPfuItUJtRonoERSFFShP9LDPA0fX34RhOa-PVSUuHU_6dExeCHYiVC9eTbahLKvCEOPMoFPlBsrYROwDJLv86kcXnHIMkmnXCVsD9cGSESZOz9cNF61uZVesk99U0uV31l0uMYB9LQormpMJXtW9ZA6UDKngNzABiMaIh-0E-LqX0imMoD5LchSZVSrlxi4MwhdGKorZ2-lJwZatG0RRQeUGyB2smbyYXGBif13FcoQaXkcCF-iMUV9p8BqTGpEBg7byt-5eughXPro9MeqJW22xj81E6XtsrK8FucnSXmN_J9pwwqDKmmXjW9VZ9vF1PhfZNdlHluPD1btP4BGJJLTxEtnzs4LDc17oIcR5lFKQKjqMCk8Y8sdNOxJ_HK1ZMT_XCbrSOoYwaATlBezEFQuOj0VeXzXvW4n6FLpWv46CSFmiKp5tR3wZ9sKrUtW-SssVXjDp3sRG431Z3cjAwX0tc59St9"
      }
    }
  }
}
```

### Opening a single-recipient HPKE-10-KE entry with `ek` in the protected header

```json
{
  "id": "urn:uuid:00000000-0000-4000-8000-000000000006",
  "type": "https://trusttasks.org/spec/keys/unwrap-cek/0.1#request",
  "issuer": "did:example:service",
  "recipient": "did:example:custodian",
  "issuedAt": "2026-01-01T00:00:20Z",
  "threadId": "urn:uuid:00000000-0000-4000-8000-0000000000f4",
  "payload": {
    "keyId": "did:example:service#kem-0",
    "alg": "HPKE-10-KE",
    "enc": "A256GCM",
    "protectedHeader": "eyJ0eXAiOiJhcHBsaWNhdGlvbi9kaWRjb21tLWVuY3J5cHRlZCtqc29uIiwiYWxnIjoiSFBLRS0xMC1LRSIsImVuYyI6IkEyNTZHQ00iLCJlayI6InFONkUxNTFRSWJuVWpISEJuTDE1TkhTM0o1MFhOMlItdlpOS0JmWHFTbEl6VGFncjhJWlZadk5Za21Td05RYTdaRnc5a1dYSGZVN2c2OVFqWWZYSDBqbTFZYjJWVnBqX09paG04dDBFWjRDSHN6d2RxckUtOFZoVHRPRExiaERoNDhxN3lfRWp5RnRYd01XaWFBck1fQ0l3eGxXT1Z2UHUwSFpubGpGTUJ5SDhjanZxTGdCc0ZFdVdHdzVFOXFBNTYzak8tTHo5Ny04UmFITHJlQ1FUM094OFhvSzRMUnJld1NiQWtfbENiZHhVWS1uSW84V2R1QmZqMnRTdy1LU0NSRGpKZkY1MVhPUzJ0TndyZE5VX29BTVctRldYRFV2cDNnTUNVYmdqUFVXRlM1VTh0aFR6dXd0R2FRaHl6enBhbjloUGlSbjcxSUxJa3NUQTFjeWY0U0VMWHM2VzhsQ2kwVU8yWlQ3NXA3TWJIZTI4VndYdDZmdFh6QjFHeFh2NTdUZ1d3a2hqRzZsdXFlN0pvV1N5enJqU1lYcWZhY0FtZnJyMDNxcUY4NDlUNEd4VnZiMDdVV0dPUjMxMWI1V3g4N2twRUNuN2txb3Ntc05BTjJucF84T183NFBBRE5tUnNqWWlOb0FoZjZVMHhUcDY1VmwySzMydzlmdmdTbW8xVXpNcFJwQ283blFnZTRuQVUzTE5QaklnVm9zZG5hWkF1U1A2OWNDTXE0Y3hZdVJjelFyUnhaS2wtd2lCZkQxZEtvQ0pndG9hb1VkQm9FaU0yeHFRU0h4ZkZrd0NCX2E3WDdUMGRZSW1yd3pHcFAxS2x1dVAxYk53dzFUT3BRY0M5TE9XTkY5ZmhqbDVJX1dYVFJDdXR0ZEF6by1MbDRLM3Jxdl9GM3hpYWlfajltdEl0SzBXbWFydjR1RHRzcGpfTk1zNXhmM0E3aEZ4QUR6Y3pXajU1LVFQcWVRUFFlN3dzRHlaUkpYMWhUR1pJWVJQNFBxVEM3enlrMWdXZG1JX2hlaW91NTZYNzY5MklYT3MwdWVSTUJ6OTNuVGw4RFJVU0hhVGtxcmhtR1RqajBOZ2dPeE9LNERDTVhBczU3dTVlZmFIMzZOakg0MUQwT1l3VjAwVUpPenZCdXpiVm1DR3FIMFByMWIyQXk0NHoxNkc3dDJ3TkI2OC11ZFFPSjk5Q1ZISDB0V0x5amJnekhudG1NeUR5dXVlWXJJVHhqeDlINXFlNE1PdWNZS1daTHp0VjM0Z2RvdjJoNE1fX3gtYlpsSlVlMGRkdUR5aHAyLW5HLUtWM1EyU05QcHZtSF8tdElZb040Q1VKWG5jMWFyR2xQNTRVYTRXeWdJMXN6Y0VVT1VRMlE3UTFJR041Wm5rWFVDQy0xeksxM01mR20xbHdXNGpKQVo5OGtWNnVqZHpZcEZfMFJLSXBGQm8wdDE0OGREcXNhWFlxMDBVSVVTaGR6VGZsZmlQcDZ0b2cyTHFENXc5bVJhRWx6dkstZkpXNGx5TGxFR0txaEpDZ0k3SHZQV0lVbjBLUjlQM3JOZUsxa19Tbm9tQ1dXbTRibEprZlhEXzJlMnFLZGJtM1pjWUtsZUV4bXVWalVsaEpLRUVKT3lDTlpEOWlWVVpWUlNSZ2FNZkl3QnNvX0tLZHpWcExWR282RzdfR0R1eGpKamhfNkZMbVFLRnNYRk9HVmNCQ0tfYVNSUF85MmJOTDRKNVFHM3ZST2Z0SUlTOWR0bDJfWDU5bmp1b0pFNUNLS1c4ZkpZNm5XSXlkWDBrc3ZMZkZHdm80OThVdXQ4Yk85WlFKNWN3NjlTWkVmd2dVQTlXczNVSFpJZ0VWSDE2RWlQNVFjaERpTWJ2VVBfLUtib1hJandVMWpCc2RtX213T3Bsc2ViTkdYX3kwa2VnYzk2bkJ5cUc0elUwYktVVnFGWllfLUNhMFdtLWFYU1ZMSFlQYkJ1VmxINWNHaXRZMHlqVE8tX05CNGVnXzJqQkZhNkVZUE1Sbkw1cnFuVHpKZnBYN2pqRWxLR252MGcyaTBPZ2NLZi1MZFlfQWo5WnBrSEpIQmZtRTFDRjBET3B4NVBZVkZDOE1CUUZDOXFQdWtOa3pOOXVnQWlpclM2UGhZOXBjOTR6UlBrMlMtX2l5eEl6SFFfcmVVSjZleHJhSmlMbU12ZTVMVW01Nm8wcXZ0V0RCZXRYbkRfUVVYMmNORnplOHlYOXUwblpDVHlFOUtxbXNBQ0NkLW14NWNWMjVGYkFtQ1NqMnlWakRPa25GNm5EQUlHU3ZZVVpuVUMtNUNLRUhHZHRSVXI3WGpWalFqUGZ1SXRVSnRSb25vRVJTRkZTaFA5TERQQTBmWDM0UmhPYS1QVlNVdUhVXzZkRXhlQ0hZaVZDOWVUYmFoTEt2Q0VPUE1vRlBsQnNyWVJPd0RKTHY4NmtjWG5ISU1rbW5YQ1ZzRDljR1NFU1pPejljTkY2MXVaVmVzazk5VTB1VjMxbDB1TVlCOUxRb3JtcE1KWHRXOVpBNlVES25nTnpBQmlNYUloLTBFLUxxWDBpbU1vRDVMY2hTWlZTcmx4aTRNd2hkR0tvcloyLWxKd1phdEcwUlJRZVVHeUIyc21ieVlYR0JpZjEzRmNvUWFYa2NDRi1pTVVWOXA4QnFUR3BFQmc3Ynl0LTVldWdoWFBybzlNZXFKVzIyeGo4MUU2WHRzcks4RnVjblNYbU5fSjlwd3dxREttbVhqVzlWWjl2RjFQaGZaTmRsSGx1UEQxYnRQNEJHSkpMVHhFdG56czRMRGMxN29JY1I1bEZLUUtqcU1DazhZOHNkTk94Sl9ISzFaTVRfWENiclNPb1l3YUFUbEJlekVGUXVPajBWZVh6WHZXNG42RkxwV3Y0NkNTRm1pS3A1dFIzd1o5c0tyVXRXLVNzc1ZYakRwM3NSRzQzMVozY2pBd1gwdGM1OVN0OSJ9",
    "recipientEntry": {
      "encryptedKey": "cTKBrjj0MqkJoyGWPYEUL3D8Y2SZ8ZmuD1qjc9jSNrq3dhusM-kuqxPbwIie-u_7"
    }
  }
}
```

### Opening a hybrid ECDH-1PU+MLKEM1024+A256KW entry

```json
{
  "id": "urn:uuid:00000000-0000-4000-8000-000000000007",
  "type": "https://trusttasks.org/spec/keys/unwrap-cek/0.1#request",
  "issuer": "did:example:service",
  "recipient": "did:example:custodian",
  "issuedAt": "2026-01-01T00:00:30Z",
  "threadId": "urn:uuid:00000000-0000-4000-8000-0000000000f5",
  "payload": {
    "keyId": "did:example:service#key-agreement-1",
    "pqKeyId": "did:example:service#mlkem-1",
    "alg": "ECDH-1PU+MLKEM1024+A256KW",
    "senderPublicKey": { "kty": "OKP", "crv": "X25519", "x": "mPKvOFmdJh224RUDTN6Z_DkgeQRC9HApbaxnx0x1hAE" },
    "contentTag": "nM3qSMMl6cDfwAXBfDpN5mzyRx9aBJq9dno6bPuTWY4",
    "enc": "A256CBC-HS512",
    "protectedHeader": "eyJ0eXAiOiJhcHBsaWNhdGlvbi9kaWRjb21tLWVuY3J5cHRlZCtqc29uIiwiYWxnIjoiRUNESC0xUFUrTUxLRU0xMDI0K0EyNTZLVyIsImVuYyI6IkEyNTZDQkMtSFM1MTIiLCJza2lkIjoiZGlkOmV4YW1wbGU6cGVlciNrZXktMSIsImFwdSI6IlpHbGtPbVY0WVcxd2JHVTZjR1ZsY2lOclpYa3RNUSIsImFwdiI6InF0VWtGS2EwcDdiaUdwbFU5X2JoNFhRR1MtSDJqdjRhbkFXanlXS0M1VWMiLCJlcGsiOnsia3R5IjoiT0tQIiwiY3J2IjoiWDI1NTE5IiwieCI6ImdzeXM1SmRXdnJjQ08ySVRRb2dTZVJHYWRqOEY3N0gwYlVjNFVoMmp0M00ifX0",
    "recipientEntry": {
      "encryptedKey": "AZrFb5HNaE2t43t8aPBR9zEgc8oAA5VAUBcPNIyfXqBoWEta0wdqy_62JWaDMUE3dfVxLYNf9x9HLi5t29O9UWo2r2qKlgt1",
      "header": {
        "kid": "did:example:service#key-agreement-1",
        "pq_kid": "did:example:service#mlkem-1",
        "ek": "3-YSmTxNXPGOFeuORBNrBkE6EQOd9RbcwksmZ0GgIuBrOXiE0NBcYXSUVPKA9PeFyU7jeE133QjrwPeHVh0CnDGFyryjzLnAw2U7iraddQcwXvuOaTNi5F_7SK1InzowdcXLaXupw1zvMTcysnwAMYo-iEO_ByXjNSrCJXosqHhfbiaG_0lu20rhrRuT7WXGXHK9_eP-kpQKfENxaUSiXPO0-vgNdjiVK7rfnsWPlrVyykqdJRBhKKQd7EMnTlzdEu53h2G_WabHdkPcYELlv6157IhLW72uzvDEDjigPe_EQGp7MHtdkyodSc6Uccm-h0ZoZWBzd6l8S28s1BzWhEV07AvI7mLf4Qp5xBlr8_peVeTnGRHYQdlL5T_GdTQ8OTDTSe06bid2oKRuH7S9_8x3ZN2H_6gVjIXwBnnj9ESzqL-I_LmICTvLxc_lNKIr0lyGTMkpoZzgFdBjgFRSfm7NAAAyvNBXC-tUNY8nUy0Y-ZUahxE0NMrnrtE8iNF8IGubb8UztCD-kXdqWjqSNR4zTLQS9Si7VoKlECkIf3MX9N17JR-Gkro4DHE-Jcionx_mvN8Id3O0OGzvrRDh5DJrUhwi3ozNKS4YHYUH70IAh5_O2h25juGW5xsjk7NWYK5Mz2Wu01FPDGkQsRKUHmehGV4Z41-O29fiY5eEFWMUEBQA3Ui7H9AU6pKcq1ftFHDy8tA6j-rZUrL15h0pMmMpl7LVuzQ6G3QL9YS3UOqmcVqPYheCeoJ2wxQK8VgbIZ5XfbhPo6KrLxlpqvo2j90wMkFmoL57yyaE1LU6XuCXhxAkO66QgVKeKXYYOZibAD4CWzKPF08bBt1_nV4UmlQSQ_-7z2zFQuTVqryYqLzQUgjCNUALBCcBylnBCgFm-gkq9OxrUlqElOlh24un8-h6PWGMgJDxpHy_iasESpHQzYVb0zcnQiH3g9JU6dHnScjBRUO_q1o_wzKUerQfTtZXFls61EXVVawFd8kJWdcNpjdGqF_tz_MpgWTKSpksCKSBmtr0oejzOr7q0N1gPwlpubj319JdcPbrX5rNQ-CYSpCwzuhbvoHWRhNSfzVmHGBS97Rc3FopqTE79rX_NSE6i6aisVyruXtLQHhwvqpXevBY850PQGarja7URk_y40ywgNnctqWhQ0GxtmFXy-xtieOU1PmYiJeou75Rs6VQKHu-wsMKYjDTQhEhL3Ps8H6jH-3dihpEFm8hmmvuhP-rtelsmdvaHiHfQaOP7y9Uj-L_nWBLxIfigmQz7pN-YJ7vxrS6KSpIFtaa2UZMMGN0bS06jMt7GH2YoCHEajtElgSaP8sye8ISgt2a1omoBczBRHlCV-iEIXqc2zISeuxxMFn_XFHyxZYfubE9w1BwIr_vFzFjiBbux7dUBUz2QeziUilvO_3ERF2r1ILXnzR781FWsPgk-Py65cqMXbZh_bXIhK4dwMRAco1Uyb_A9U9UeueXP_8QI_hIqJ4NAG5Xtz6pz2lQr3sE5NSy54Q2QS11WEizkk1u-t-1vsrEn71sje0drtIEeA7bmle3dLleNQnYIHpg5Pwcyb4chuEeD7hDvZscBgh7ijQDgdfg3S7RIJ3Bye66SkQHh46g-4WyYYMe0AkyJE3Ta5IH_e75ZVfFXKFr_6O3GwK570DcqcxDAyrlzEMLaDxwXebtTh__vKfRnrBiNLEMpssTkNtIvs4kzZZUTvfw9ow9oyVtXAoeuzLgt-aYnUbOOKvfZxGLg-ZYurItPlSOZkn6oaUuUWclkOkg0op9tT8M6qb9bjqeTMQcAHcSoeY2dMMYI-D6cB3ym_XJSgUsmYxQCrXBrTEu-VM1JAJYZvv-xhbYfsfLemAUDICWmiWhaPVOuu1JsL4P0pi_oLiN6nqzB0vMXKtUznAgEf_K4hJrVEsTnY08-jIGFqFfgshK6lpgAD81HZUH_I2uGc427AJiHjwTCdUMTDbd-bNrjslkV7GGlcTQ1zKg2gpqVRd63VNZMdbmSwXoeUpHynfY2k5DW38wQn_rnrMzLGi3b4OPgjYClyrFScdaXSVA76iphBPJZfCCGQP6iz0UTnuICiat1BA"
      }
    }
  }
}
```

## Response

The producer of the response is the recipient of the request. The payload is the CEK, reachable via `$anchor: "response"` in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error`, not a `#response` document: a consumer **MUST NOT** answer a refused request with a response document whose `cek` is absent or empty.

A repeated request returns the same CEK: the task is a pure function of the entry and the key, and the custodian keeps no record that would make a repeat a conflict.

### The content-encryption key

```json
{
  "id": "urn:uuid:00000000-0000-4000-8000-000000000002",
  "type": "https://trusttasks.org/spec/keys/unwrap-cek/0.1#response",
  "issuer": "did:example:custodian",
  "recipient": "did:example:service",
  "issuedAt": "2026-01-01T00:00:01Z",
  "threadId": "urn:uuid:00000000-0000-4000-8000-0000000000f1",
  "payload": {
    "keyId": "did:example:service#key-agreement-1",
    "cek": "st4DhgSez6-1TUD2gLJY3Hsq_aAzvAMyDI6MZToLUIo"
  }
}
```

### The content-encryption key of a hybrid entry

```json
{
  "id": "urn:uuid:00000000-0000-4000-8000-000000000008",
  "type": "https://trusttasks.org/spec/keys/unwrap-cek/0.1#response",
  "issuer": "did:example:custodian",
  "recipient": "did:example:service",
  "issuedAt": "2026-01-01T00:00:31Z",
  "threadId": "urn:uuid:00000000-0000-4000-8000-0000000000f5",
  "payload": {
    "keyId": "did:example:service#key-agreement-1",
    "cek": "v3xGc_maLpiCXHPF9-sTFKwMWVA0NKkERiJjLN4T1w8Seyn8Lm34Jz8u8t6PeflPbK1YZ7G9AgrXDqKfuNXFAg"
  }
}
```

### A key that is not active

```json
{
  "id": "urn:uuid:00000000-0000-4000-8000-000000000004",
  "type": "https://trusttasks.org/spec/trust-task-error/0.6",
  "issuer": "did:example:custodian",
  "recipient": "did:example:service",
  "issuedAt": "2026-01-01T00:00:11Z",
  "threadId": "urn:uuid:00000000-0000-4000-8000-0000000000f2",
  "payload": {
    "code": "keys/unwrap-cek:failedPrecondition",
    "message": "The named key is not active.",
    "retryable": false
  }
}
```

### A failed unwrap

The same document, whatever the cause: an invalid point, a wrong sender key, a tampered entry.

```json
{
  "id": "urn:uuid:00000000-0000-4000-8000-000000000005",
  "type": "https://trusttasks.org/spec/trust-task-error/0.6",
  "issuer": "did:example:custodian",
  "recipient": "did:example:service",
  "issuedAt": "2026-01-01T00:00:12Z",
  "threadId": "urn:uuid:00000000-0000-4000-8000-0000000000f3",
  "payload": {
    "code": "keys/unwrap-cek:unwrapFailed",
    "message": "The entry could not be unwrapped.",
    "retryable": false
  }
}
```

## Security & Privacy

### Data carried

The request carries ciphertext the custodian never opens, public values (an ephemeral public key, an encapsulated secret, optionally the sender's public key) and identifiers. The response carries **a content-encryption key in the clear**, which opens exactly one message.

- The exchange **MUST** use the channel [Channel requirement](#channel-requirement) describes.
- A response **MUST NOT** be logged, cached in a shared store or included in a diagnostic bundle, and the producer **MUST** discard the CEK once the body is opened.
- A producer **MUST NOT** put key material in `keyId`, `keyOwner` or `ext`. The custodian **MUST NOT** retain the CEK or the entry's ciphertext after replying.
- `protectedHeader` can carry the sender's identifier (`skid`, `apu`). It is the producer's to disclose, and a custodian **MUST NOT** use it for anything but the unwrap and the audit fields above.

### Correlation

The custodian learns that the producer received a message addressed to this key at this moment, and, per call, the algorithms and the sender identifier in the header where the sender used authenticated encryption. It does not learn the sender of an anonymous message, the body or its size. Call volume reveals the producer's inbound message rate, one call per message. The producer can vary nothing here: the entry is the request. An observer of a hop that is not end-to-end confidential sees the same, which is another reason for the channel requirement.

### Acceptance window

A consumer **SHOULD** accept a request only within a short window of its `issuedAt`, seconds to a few minutes, and reject an older or future-dated one with `malformedRequest`, as [SPEC §7.2](/SPEC.md#72-consumer-requirements) item 13 requires. This is consumer policy, not a number the specification fixes: the custodian cannot bind a request to a fresh message, so the window and the per-producer rate limit are what bound a replayed entry.

### Retention

The custodian keeps the audit record and nothing of the request or the CEK; `retention.class: transient` says so. The producer keeps the CEK only until the body is opened.

### Locally held channel key

Because the reply must be sealed to a post-quantum key the producer holds itself (see Channel requirement), a producer whose DIDComm and TSP keys are all custodian-held needs at least one locally held post-quantum channel key to use this task.

### Consent/purpose

The purpose is opening the one message the entry belongs to. A CEK obtained here **MUST NOT** be re-disclosed or used for anything else, and a producer is not thereby a source of decryption for other parties. The custodian remains a decryption oracle for a producer that holds the capability, and revoking `key-agree` is what ends that access; it does not defend against a producer that is compromised while it holds it. Descriptive only: per [SPEC §14](/SPEC.md#14-governance-considerations) item 4 a specification **MUST NOT** declare that consent, approval or a step-up is required.
