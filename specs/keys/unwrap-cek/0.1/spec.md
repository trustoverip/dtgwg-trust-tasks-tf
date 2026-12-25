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
    The response is a key of at most 86 characters, the echoed `keyId` and, for ECDH-1PU, the sender's DID (each up
    to 16,384 characters), plus the same envelope and proof.
errorCodes:
  - code: keys:invalidArgument
    meaning: A payload member is well-formed against the schema but its structure is unusable for this request, or names an `alg` this custodian does not serve, decided from the request alone before any key is looked up, as Refusals lists. It says nothing about any key. See [category conventions](../../_shared/0.6/CONVENTIONS.md#1-family-error-codes).
    retryable: false
  - code: keys/unwrap-cek:channelNotAccepted
    meaning: >-
      The exchange is not on a channel this task requires: not end-to-end confidential with post-quantum key establishment, or the reply cannot be sealed to a post-quantum key the producer holds itself. Decided before any key is looked up, so it says nothing about any key; the `message` names the bindings the custodian accepts. Retry on an accepted channel.
    retryable: false
  - code: keys/unwrap-cek:unwrapFailed
    meaning: >-
      The custodian did not return a content-encryption key. The one external answer for every refusal that depends on the named key or keys, on the sender's key, or on the cryptographic content of the request: a key that does not exist, is out of the producer's reach, belongs to no identity the producer's authorization entry operates, is the custodian's own, is not a key-agreement key of the type `alg` needs, is exportable, or is retiring past its overlap end, retired or revoked; a sender key that does not resolve under `keyAgreement`; an invalid point; and a failed unwrap. It carries no `details` and does not say which applied; the reason is in the custodian's audit record only.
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
  - member: "/properties/protectedHeader"
    rule: "With `alg` `ECDH-1PU+A256KW` or `ECDH-1PU+MLKEM1024+A256KW`, the decoded protected header carries `skid`, a DID URL; where it also carries `apu`, `apu` decodes to `skid`."
    source: "Operation, Sender authentication; DIDComm v2.1 authcrypt"
  - member: "/properties/contentTag"
    rule: "`contentTag` is present exactly when `alg` is `ECDH-1PU+A256KW` or `ECDH-1PU+MLKEM1024+A256KW`."
    source: "Definitions, `contentTag`"
  - member: "/$defs/Response/properties/senderDid"
    rule: "`senderDid` is present exactly when the request's `alg` is `ECDH-1PU+A256KW` or `ECDH-1PU+MLKEM1024+A256KW`, and is the DID of the `skid` the custodian resolved."
    source: "Operation, Sender authentication"
related:
  - keys/show
  - keys/create
  - keys/set-exportability
  - keys/export-secret
  - keys/sign
  - vta/contexts/secrets
---

## Abstract

A party whose identity a custodian manages has to open the encrypted messages peers send it. It can do that only with the private half of a key-agreement key. Today the choices are to hold that key itself (the custodian releases it, with [`keys/export-secret`](../../export-secret/0.6/spec.md) or [`vta/contexts/secrets`](../../../vta/contexts/secrets/2.0/spec.md)) or to hold nothing and not decrypt.

This task is the third choice. The producer sends the one JWE recipient entry addressed to a key (or, for the hybrid envelope, a pair of keys) the custodian holds. The custodian performs the private-key steps (an elliptic-curve Diffie-Hellman, an HPKE decapsulation, or for the hybrid envelope both a Diffie-Hellman and an ML-KEM decapsulation) and returns the **content-encryption key (CEK)**. The producer opens the message body itself with it. The private key never leaves the custodian and the custodian never sees the body.

The custodian is a **decryption oracle** for anyone who may use this task: it will perform the private-key step for any entry it is handed. The gain over releasing the key is that the access is revocable, observable, scoped and not a copy. Most of the conformance rules below are about authorization, the reply channel and the audit record, because they, not the cryptography, bound the risk.

That gain holds only if the key cannot also be released. A key this task serves is therefore one the custodian has marked, one way, as never exportable (see [Exportability](#exportability)).

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.7.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)). Questions this draft leaves for review are listed under [Open questions](#open-questions).

`HPKE-10-KE` is defined by Internet-Drafts that can still change: [draft-ietf-jose-hpke-pq-pqt](https://datatracker.ietf.org/doc/draft-ietf-jose-hpke-pq-pqt/) (revision 02), which names the algorithm, and [draft-ietf-jose-hpke-encrypt](https://datatracker.ietf.org/doc/draft-ietf-jose-hpke-encrypt/) (revision 22), which defines HPKE key encryption in a JWE (§6, `ek`, and the `Recipient_structure` of §6.1). This task is versioned by `alg`: a revision that changes the algorithm is a new `alg` value, and does not change what `HPKE-10-KE` means here.

**`HPKE-10-KE` inside DIDComm is non-standard.** DIDComm v2.1 defines only ECDH-ES and ECDH-1PU key wrapping. Carrying `HPKE-10-KE` in a DIDComm envelope, and the accept profile that advertises it (proposed as `didcomm/v2;env=pq-hpke`), are an extension pending agreement with the DIDComm specification's maintainers and other implementations; another DIDComm implementation will not read such an envelope. What is standard is the JOSE and HPKE layer this task performs. This task serves the entry whatever envelope carried it.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here, and the invariants in [the category conventions](../../_shared/0.6/CONVENTIONS.md) with one stated exception: where [§1](../../_shared/0.6/CONVENTIONS.md#1-family-error-codes) and [§6.4](../../_shared/0.6/CONVENTIONS.md#64-answering-a-name-the-producer-may-not-reach) require `keys:notFound` for a key that does not exist or that the producer may not reach, this task answers `keys/unwrap-cek:unwrapFailed`, and does not declare `keys:notFound` ([Refusals](#refusals); [Open questions](#open-questions) item 6).

A conforming **producer** **MUST**:

1. Emit a *Trust Task document* whose `type` is `https://trusttasks.org/spec/keys/unwrap-cek/0.1`, with itself as `issuer` and the custodian as `recipient`, carrying `issuedAt` and a `proof`.
2. Send it only over a channel [Channel requirement](#channel-requirement) accepts, and hold the post-quantum key the reply is sealed to itself, never a key it asks this custodian to use.
3. Copy `alg`, `enc`, `protectedHeader` and the one recipient entry from the received JWE as received, never re-serialised, and name the key or keys by `keyId` (and `pqKeyId`), not by the entry's `kid`.
4. For ECDH-1PU, treat the message as authenticated only as coming from the response's `senderDid`, and never from a sender identifier it read from the message itself; and refuse a decrypted plaintext whose `from` is not `senderDid`, as DIDComm v2.1 requires of a recipient of an authcrypt message.
5. Use the CEK only to open the one message the entry belongs to, never log, cache or re-disclose it, and discard it once the body is opened.
6. Not put key material in `keyId`, `keyOwner` or `ext`.

A conforming **consumer** (the key custodian) **MUST**:

1. Validate the document per [SPEC §7.2](/SPEC.md#72-consumer-requirements), and refuse with `permissionDenied` ([SPEC §8.3](/SPEC.md#83-standard-error-codes)) a producer whose authorization entry does not hold `keyAgree`, before any key is looked up ([Authorization](#authorization)).
2. Refuse with `keys/unwrap-cek:channelNotAccepted`, before any key is looked up, an exchange that is not on an accepted channel or whose reply it cannot seal to a post-quantum key the producer holds itself ([Channel requirement](#channel-requirement)).
3. Refuse with `keys:invalidArgument`, before any key is looked up, a request whose structure is wrong and decidable from the request alone, and for those only ([Refusals](#refusals) step 3).
4. Read the producer's authorization entry and the named key's state live, on this call, and never from a value cached in a session or from an earlier call.
5. Serve a key only if it is within the producer's reach ([category conventions §6.3](../../_shared/0.6/CONVENTIONS.md#63-naming-a-key-in-a-request)), **and** belongs to an identity the producer's authorization entry is authorised to operate, **and** is not one of the custodian's own identity keys or a key whose identifier the custodian fixes ([Which keys a producer may use](#which-keys-a-producer-may-use)).
6. Serve a key only if it is a key-agreement key of the type `alg` needs, is marked one way as never exportable, and is in a state this task serves ([Exportability](#exportability), [Key state](#key-state)).
7. For ECDH-1PU, resolve `skid` itself, use only a key the sender's DID document lists under `keyAgreement`, and return that DID as `senderDid` ([Sender authentication](#sender-authentication)).
8. Perform the point checks of [Point and secret checks](#point-and-secret-checks) itself on every public input it uses.
9. Answer every refusal that depends on a key or on the cryptographic content of the request with the one code `keys/unwrap-cek:unwrapFailed`, the same `message` and no `details`, and put the specific reason only in its audit record ([Refusals](#refusals)).
10. Write the audit record of [Audit](#audit) for every call, and return no CEK unless that record has been durably written.
11. Return the CEK and nothing derived from a private key under the `#response` variant: never a shared secret, a key-encryption key, or any encoding of a private key.

## Authorization

The authority is **standing to perform key agreement with the named key for the identity it belongs to**. Two things are required, and both are checked on every call:

- the capability **`keyAgree`**, which the producer's authorization entry holds (`key-agree` where a custodian's own ACL vocabulary is kebab-case, as `signJws` is `sign-jws` there). It is registered in the `Capability` enumeration of [`device/_shared`](../../../device/_shared/0.2/device-binding.schema.json), so a device-bound grant can confer it as well as the custodian's own role and ACL records; and
- the identity scope of [Which keys a producer may use](#which-keys-a-producer-may-use).

A producer that holds the capability but not the identity reaches no key; one that operates the identity but lacks the capability may not use the task.

`keyAgree` is distinct from `sign` and from `keyExport` (see [`keys/export-secret`](../../export-secret/0.6/spec.md#authorization)):

- It is not `sign`. A producer that may have a key sign loses nothing it holds when its authority changes; a producer that may open messages gains a standing ability to read every message addressed to the key. A custodian **MUST NOT** treat a grant of `sign` as a grant of `keyAgree`, and **MUST NOT** treat the converse as one.
- It is not `keyExport`. `keyExport` means a copy of the key can leave the custodian. Here nothing does: only a per-message result does. A custodian **MUST NOT** treat a grant of `keyAgree` as a grant of `keyExport`, and granting `keyAgree` confers no other capability.
- It does not authenticate as the identity. A task that lets a producer send authenticated messages as the identity (an ECDH-1PU wrap on the sending side) needs a capability of its own; a custodian **MUST NOT** satisfy one under `keyAgree`.

A producer that lacks `keyAgree` is refused with the framework's `permissionDenied` ([SPEC §8.3](/SPEC.md#83-standard-error-codes)), decided before any key is looked up, so the refusal says nothing about any key ([category conventions §6.4](../../_shared/0.6/CONVENTIONS.md#64-answering-a-name-the-producer-may-not-reach)).

### Which keys a producer may use

Reaching a key under [category conventions §6.3](../../_shared/0.6/CONVENTIONS.md#63-naming-a-key-in-a-request), in the namespace the request names or within a scope (a context, a tenant) the producer may act in, is **necessary and not sufficient**. A scope can hold the key-agreement keys of many identities, and a check that the key is merely within it would let any `keyAgree` holder read messages addressed to every identity there. So a custodian **MUST**, in addition:

1. Serve the named key only if it belongs to an **identity the producer's authorization entry is authorised to operate**. This is the decryption counterpart of a signing custodian checking that the stated issuer is its principal (VTI-VTA-005), and it is a separate check from the scope check, made after it. How an entry names the identities it operates is the custodian's own (see [Open questions](#open-questions)); an entry that names none operates none for this task.
2. For a hybrid `alg`, serve the pair only if `keyId` and `pqKeyId` belong to the **same** identity and each passes the scope check and item 1 on its own.
3. Refuse, whatever the producer's role or authority, a key of the **custodian's own identity**, and every key whose identifier the custodian fixes for itself (such as its own DID's `#key-0`). Unwrapping with the custodian's own key-agreement key would open traffic addressed to the custodian, including other producers' requests.

A key that fails any of these is refused exactly as a key that does not exist ([Refusals](#refusals)): the answer does not tell a producer that the key exists or which identity it belongs to.

Per [SPEC §7.2 item 10](/SPEC.md#72-consumer-requirements), verifying the `issuer`, the transport identity or the `proof` establishes *who asked* and *that the request is unaltered*; none of it establishes that this asker may open messages addressed to this key. The `proof` does not authenticate the *message*: the custodian does not know who sent the JWE beyond what ECDH-1PU proves, and the entry may have been replayed from any source.

A consumer **MAY** refuse the task as a matter of its own policy. Per [SPEC §14](/SPEC.md#14-governance-considerations) item 4 this specification does not declare that consent, human approval or a step-up is required.

## Operation

The custodian performs the private-key step or steps named by `alg`, with the key named by `keyId` (and, for a hybrid `alg`, `pqKeyId`), and returns the CEK. It does nothing else with the request. The CEK is the output boundary, not the raw shared secret: for HPKE the key schedule runs inside the HPKE implementation and no shared secret is available, and the CEK is also the smallest result for the ECDH algorithms.

| `alg` | Key type | Private-key work | Entry inputs |
|---|---|---|---|
| `ECDH-ES+A256KW` | `x25519` | ECDH of the key with `epk` from the protected header, the Concat KDF of RFC 7518 §4.6 (with `AlgorithmID` = `alg`, `apu` and `apv` from the protected header, and `keydatalen` = 256), then AES-256 key unwrap of `encryptedKey` | `protectedHeader`, `recipientEntry.encryptedKey` |
| `ECDH-1PU+A256KW` | `x25519` | As above (`keydatalen` = 256), with the second ECDH of the key with the sender's key the custodian resolved from `skid`, and `contentTag` bound into the KDF as [draft-madden-jose-ecdh-1pu-04](https://datatracker.ietf.org/doc/draft-madden-jose-ecdh-1pu/) §2.3 defines it, as DIDComm v2.1 profiles it | the above, `contentTag` |
| `ECDH-ES+MLKEM1024+A256KW` | `x25519` (`keyId`) and `mlkem1024` (`pqKeyId`) | The ECDH of the classical key with `epk`, the ML-KEM-1024 decapsulation of `ek` with the second key, the hybrid KDF below, then AES-256 key unwrap of `encryptedKey` | `protectedHeader`, `pqKeyId`, `recipientEntry.header.ek`, `recipientEntry.encryptedKey` |
| `ECDH-1PU+MLKEM1024+A256KW` | `x25519` and `mlkem1024` | As above, with the second ECDH with the sender's key resolved from `skid` and `contentTag` bound into the KDF | the above, `contentTag` |
| `HPKE-10-KE` | `mlkem1024p384` | HPKE base-mode `Open` with KEM `MLKEM1024-P384` (`0x0051`), KDF SHAKE256 (`0x0011`) and AEAD AES-256-GCM (`0x0002`) over `ek` (from the protected header or `recipientEntry.header`) and `recipientEntry.encryptedKey`; the plaintext is the CEK | `protectedHeader`, optionally `recipientEntry.header.ek`, `recipientEntry.encryptedKey` |

**ECDH-1PU key derivation** (draft-madden-jose-ecdh-1pu-04 §2.3). The shared secret is `Z = Ze || Zs`, with `Ze` the ECDH of the key with `epk` and `Zs` the ECDH of the key with the sender's static key resolved from `skid` ([Sender authentication](#sender-authentication)). The Concat KDF takes `AlgorithmID` = `ECDH-1PU+A256KW`, `apu` and `apv` base64url-decoded from the protected header, `keydatalen` = 256, and `contentTag`, decoded and prefixed with its length as a 32-bit big-endian integer, in `SuppPubInfo` after the key-data length. Returning the CEK and not `Z` or the key-encryption key is deliberate: `Zs` is the static-static secret between a sender and this key, and a producer that held it could forge authenticated ECDH-1PU messages from that sender to this key's holder.

### Point and secret checks

The custodian's implementation **MUST** perform these checks itself and **MUST NOT** rely on the shared key derivation of the DIDComm library for the hybrid algorithms, which does not perform them. Each failure is refused with `keys/unwrap-cek:unwrapFailed` and recorded as a security event ([Audit](#audit)), because invalid points are how an invalid-curve attack probes a key.

- **X25519**, for every ECDH step, classical or hybrid: reject an `epk` or a resolved sender key of small order, and reject an all-zero shared secret ([RFC 7748 §6.1](https://www.rfc-editor.org/rfc/rfc7748#section-6.1)).
- **P-384**, for `HPKE-10-KE`: the last 97 bytes of `ek` are the classical half of the `MLKEM1024-P384` encapsulation. Reject them unless they are a SEC1 uncompressed point (leading byte `0x04`) whose coordinates are each less than the field prime and which lies on P-384; the point at infinity has no such encoding and is rejected. This is required even where the HPKE implementation also checks, so the refusal is the uniform one and is recorded.

### Hybrid ML-KEM-1024 key derivation

The two hybrid `alg` values are the extension of the Affinidi DIDComm library (`affinidi-messaging-didcomm`), used between parties whose DID documents publish an ML-KEM-1024 key and the `didcomm/v2;env=pq-hybrid` profile; they are not JOSE or DIDComm standards, and the `alg` versions the construction. Whether this version serves them is an open question ([Open questions](#open-questions)); a custodian that does not serve them refuses them with `keys:invalidArgument`, from the request alone and before any key is looked up ([Refusals](#refusals) step 3). The custodian holds both keys and performs both private-key steps and the KDF itself. The shared secret is `Z = Ze || K` for `ECDH-ES+MLKEM1024+A256KW` and `Z = Ze || Zs || K` for `ECDH-1PU+MLKEM1024+A256KW`, with `Ze` the ECDH of the `keyId` key with `epk`, `Zs` the ECDH of it with the sender's key resolved from `skid`, and `K` the 32-byte shared secret of the ML-KEM-1024 decapsulation of `ek` with the `pqKeyId` key. The Concat KDF takes `AlgorithmID` = the `alg` string, `apu` and `apv` base64url-decoded from the protected header (`apu` empty when absent), a 256-bit output, and a final length-prefixed (32-bit, big-endian) field of `SHA-256(ek) || contentTag`, where `ek` is the decoded ML-KEM ciphertext and `contentTag` is empty for ECDH-ES; the output is the AES-256 key that unwraps `encryptedKey`. The hash binds the key to the exact ciphertext decapsulated. A recipient entry carries its own `kid` and `pq_kid`; the custodian selects keys by `keyId` and `pqKeyId` alone.

**Implicit rejection.** ML-KEM decapsulation of a ciphertext of the right length never reports failure: a tampered ciphertext yields a pseudo-random secret, and the failure appears only when the AES key unwrap (or the HPKE `Open`) does not authenticate. The custodian **MUST** treat that as every other cryptographic failure, `keys/unwrap-cek:unwrapFailed`, and a caller **MUST NOT** be able to tell a failure of the ML-KEM step, the ECDH step or the unwrap apart by code, message or size, nor by timing that depends on a secret.

### Where `ek` is carried

For `HPKE-10-KE` the HPKE encapsulated secret `ek` is in the protected header (a compact or single-recipient JWE) **or** in `recipientEntry.header`, **exactly one** of them. For a hybrid `alg` it is the ML-KEM-1024 ciphertext and is in `recipientEntry.header` only. A request carrying it elsewhere, in both places, in neither, for a classical ECDH `alg`, or that does not decode as unpadded base64url, or with a decoded length other than the `alg`'s (1,665 bytes for `HPKE-10-KE`, 1,568 for a hybrid `alg`) is refused with `keys:invalidArgument`.

For `HPKE-10-KE` the HPKE `info` is the `Recipient_structure` of draft-ietf-jose-hpke-encrypt §6.1: the ASCII bytes of `JOSE-HPKE rcpt`, the byte `0xFF`, the ASCII bytes of the `enc` value, the byte `0xFF`, and `recipient_extra_info`, which is the **empty** octet sequence in this version. The HPKE `aad` is the empty octet sequence. HPKE PSK mode is **not served**: a protected header that carries `psk_id` is refused with `keys:invalidArgument`, and an entry header that carries it fails the schema (`recipientEntry.header` is closed) with `malformedRequest`.

### Sender authentication

**ECDH-1PU: the custodian binds the sender.** A CEK that unwraps under ECDH-1PU proves that the sender held the static private key whose public half went into the KDF. If the producer supplied that public key, the custodian would have proved nothing about who sent the message. So for `ECDH-1PU+A256KW` and `ECDH-1PU+MLKEM1024+A256KW` the custodian **MUST**:

1. Read `skid` from the decoded `protectedHeader`, which **MUST** carry it as a DID URL; where the header also carries `apu`, `apu` **MUST** decode to `skid`, as DIDComm v2.1 authcrypt requires. A header that does not is refused with `keys:invalidArgument`.
2. Resolve the DID of `skid` itself, before it looks up the named key, and use as the sender's static key only the X25519 verification method `skid` identifies **and** that the resolved document lists under `keyAgreement`. A key not so listed, not an X25519 key, or revoked in the document is refused with `keys/unwrap-cek:unwrapFailed`. A DID document the custodian cannot obtain is answered `indeterminate` ([SPEC §8.3](/SPEC.md#83-standard-error-codes)), whose `details` say that a DID document could not be obtained and nothing more.
3. **Resolve under its outbound-fetch protections.** The producer chooses `skid`, and so chooses what the custodian resolves, before any key or identity check. Resolution **MUST** therefore go through the same protections the custodian applies to any fetch a caller can direct: it **MUST NOT** connect to a loopback, private, link-local or cloud-metadata address (checked on the address actually connected to, after DNS resolution and on every redirect), and **MUST** bound the time and the response size of each resolution. A resolution refused by these protections, or that exceeds a bound, is answered `indeterminate` exactly as one that failed, with the same `details` and no difference in timing the custodian can avoid, so the answer cannot be used to probe which hosts the custodian can reach. A custodian **SHOULD** also rate-limit resolutions per producer.
4. **Cache only with a freshness bound.** A custodian **MAY** cache a resolved DID document, for no longer than a freshness bound it sets (and never longer than the document's own validity period where the method states one), so that a document that removes or revokes the sender's key is honoured once the bound has passed.
5. On success, return the DID of `skid` as `senderDid` in the response. It is the authenticated sender; a producer **MUST NOT** treat any other sender identifier in the message as authenticated.

The request carries no sender public key: a member supplying one is refused by the schema.

**`HPKE-10-KE` is anonymous.** HPKE's authenticated mode is not defined for ML-KEM, so there is no sender key, and a sender is known only by a signature inside the message, verified by the producer. Sender authentication on that arm therefore needs sign-then-anoncrypt, which runs against VTI-KEY-152 (a node SHOULD authenticate single-recipient material by authenticated encryption rather than by a signature) and against DIDComm v2.1's default of authcrypt. That is a divergence still to be decided in the VTI specification; this task neither performs nor checks the signature, and returns no `senderDid` for it.

**Multi-recipient.** A JWE with several recipients is served one entry per request. A JWE using `HPKE-10-KE` has only quantum-resistant recipients (draft-ietf-jose-hpke-pq-pqt §5).

**Served in this version.** ECDH-ES and ECDH-1PU with `x25519` keys, and `HPKE-10-KE` with `mlkem1024p384` keys. The hybrid ECDH-ES and ECDH-1PU with ML-KEM-1024 (an `x25519` key and an `mlkem1024` key) are defined above, and whether this version serves them is open. A P-256 key is a signing type in the shared definitions and is not served for key agreement, and the ML-KEM-768 variants of the hybrid are not served. Serving either is an additive change.

**Suite strength.** `mlkem1024p384` is a hybrid. ML-KEM-1024 is the CNSA 2.0 parameter set; the P-384 half and the SHAKE256 KDF are not, so the suite is not claimed CNSA 2.0 compliant. The hybrid ML-KEM-1024 envelope likewise has a CNSA 2.0 half (ML-KEM-1024) and a classical half that is not a CNSA curve (X25519, with a SHA-256 KDF), so it is not claimed compliant either.

## Key state

A key's state is read from the custodian's live record on every call, never from a session or an earlier call, so revoking a key, narrowing the producer's entry or withdrawing `keyAgree` takes effect on the next request.

For a key published in a role of an identity, the states are those of [DID key-role conventions §8](../../../vta/dids/_shared/0.6/CONVENTIONS.md#8-key-states):

- **`active`** — served.
- **`retiring`** — served only until the overlap end (`overlapUntil`) the custodian recorded when the planned rotation began ([§10.2](../../../vta/dids/_shared/0.6/CONVENTIONS.md#102-phases-of-a-planned-rotation)), checked against the current time on every call, so messages already in transit to the retiring key can still be opened while it remains listed (VTI-KEY-122). From that instant it is refused.
- **`retired`** — refused. A retired `messaging` key is destroyed when the retiring change is published ([§5.5](../../../vta/dids/_shared/0.6/CONVENTIONS.md#55-exportability-and-backups) item 4), so there is nothing to serve.
- **`revoked`** — refused immediately, with no overlap (VTI-KEY-123), from the step that records the revocation: a key revoked for compromise by [`vta/dids/keys/revoke`](../../../vta/dids/keys/revoke/1.6/spec.md) or listed in the identity's document with the Controlled Identifiers `revoked` property ([§9.1](../../../vta/dids/_shared/0.7/CONVENTIONS.md#91-how-a-revocation-is-recorded), set only for compromise). A message encrypted to it and not yet opened stays unopened; that is what revocation is for.
- `pending`, `staged` and `committed` keys are not yet in use and are refused.

For a key with no identity role, the `KeyRecord` `status` of the [shared definitions](../../_shared/0.6/key-record.schema.json) governs: `active` is served and `revoked` (by [`keys/revoke`](../../revoke/0.2/spec.md)) is refused.

Every refusal for state is answered `keys/unwrap-cek:unwrapFailed` and recorded as a security event.

## Refusals

A custodian decides in this order, and answers the first that applies:

1. **`permissionDenied`** if the producer's authorization entry lacks `keyAgree`. Decided before anything else is looked up.
2. **`keys/unwrap-cek:channelNotAccepted`** if the exchange is not on a channel [Channel requirement](#channel-requirement) accepts, or the reply cannot be sealed as it requires. A task-specific code, so a producer that holds the capability can tell a channel problem from a refusal of its authority; decided before any key is looked up.
3. **`keys:invalidArgument`** for a request whose structure is wrong and is decidable from the request alone, and for these only: `keyId` or `pqKeyId` is a DID URL and `keyOwner` is present ([category conventions §6.3](../../_shared/0.6/CONVENTIONS.md#63-naming-a-key-in-a-request) item 3); `pqKeyId` is absent for a hybrid `alg` or present for any other; `protectedHeader` does not decode (base64url, then a JSON object); a decoded `alg` or `enc` differs from the request's; `psk_id` is present in the protected header (in the entry header it is a schema failure, `malformedRequest`); `contentTag` is present or absent contrary to `alg` (present exactly for the two ECDH-1PU algorithms); for ECDH-1PU, the protected header carries no `skid` that is a DID URL, or carries an `apu` that does not decode to it; `ek` is carried where Operation does not allow it (both places, neither, a protected-header `ek` for a hybrid `alg`, or any `ek` for a classical ECDH `alg`) or does not decode as base64url, or its decoded length is not the `alg`'s; `enc` is not `A256CBC-HS512` with `ECDH-1PU+A256KW` or a hybrid `alg`; `alg` is one this custodian does not serve (a fact about the custodian, the same for every key). Decided before any key is looked up, so it says nothing about any key.
4. **`indeterminate`**, for ECDH-1PU only, if the DID document of `skid` cannot be obtained, or its resolution is refused by the custodian's outbound-fetch protections or exceeds their bounds ([Sender authentication](#sender-authentication)); its `details` say only that a DID document could not be obtained. Decided before any key is looked up, so it says nothing about the custodian's keys; because the producer chose what was resolved, the custodian answers a refused, a timed-out and a failed resolution alike.
5. **`keys/unwrap-cek:unwrapFailed`** for everything else, in one uniform answer:
   - the named key, or for a hybrid `alg` either key, does not exist in the namespace the request names, or is out of the producer's reach;
   - it belongs to no identity the producer's authorization entry operates, the hybrid pair belongs to two identities, or it is a key of the custodian's own identity or one whose identifier the custodian fixes;
   - it is not a key-agreement key, or its type does not match `alg` (`x25519` for the classical ECDH algorithms, `x25519` for `keyId` and `mlkem1024` for `pqKeyId` for a hybrid `alg`, `mlkem1024p384` for `HPKE-10-KE`); a signing key is always refused, so one key is never used across protocols (VTI-KEY-021);
   - it is not marked one way as never exportable ([Exportability](#exportability));
   - its state is not one [Key state](#key-state) serves;
   - for ECDH-1PU, the sender's key is not an X25519 key the resolved document lists under `keyAgreement`;
   - an `epk` that is absent, malformed, off the curve or of small order, a P-384 half of `ek` that fails [the point checks](#point-and-secret-checks), an all-zero shared secret;
   - an ML-KEM decapsulation that yields a secret under which the key unwrap does not authenticate (implicit rejection), a key unwrap or HPKE `Open` that does not authenticate, a key of the wrong length for its type, a CEK of the wrong length for `enc`.

**One uniform refusal.** For step 5 the custodian **MUST** give the same code, the same `message` and no `details`, with no difference a producer could observe in size or side effects. Timing **MAY** vary only with inputs the producer already holds and knows are public (`epk`, the resolved sender key, the length of `ek`), and **MUST NOT** vary with which check failed, with whether a key exists, or with any secret-dependent outcome. A producer **MUST NOT** be able to tell an unknown key from a key out of its reach, from a key of an identity it does not operate, from a revoked key, from an invalid point, from a tampered entry: any of them distinguishable turns the custodian into a probing oracle for which keys exist, or for the key itself. The custodian **MUST** record the specific reason in its audit record ([Audit](#audit)), and never in a reply or a log line the producer can read.

This task answers both cases of [category conventions §6.4](../../_shared/0.6/CONVENTIONS.md#64-answering-a-name-the-producer-may-not-reach) (a key that does not exist and one the producer may not reach) with `keys/unwrap-cek:unwrapFailed` rather than `keys:notFound`, and so does not declare `keys:notFound`. §6.4's rule is that the two answers are the same; here they are also the same as every cryptographic failure, because a separate not-found answer would tell a producer that a key exists and is within its reach whenever it received the cryptographic one.

Unwrapping succeeds or fails; there is no partial result.

## Channel requirement

The CEK travels in the **response**. A reply on a classical channel, together with a recorded ciphertext, defeats the post-quantum layer of the message: an attacker who later breaks the channel recovers the CEK and so the message. So the whole exchange **MUST** be carried over a channel that is confidential end-to-end between the producer and the custodian and whose key establishment is post-quantum: the TSP binding with a hybrid key (`MLKEM768-X25519`), or the DIDComm binding with a post-quantum hybrid envelope (ML-KEM-1024 with a classical key agreement, profile `didcomm/v2;env=pq-hybrid`, whose `accept`-list form is defined in [DID conventions §21.4](../../../vta/dids/_shared/0.6/CONVENTIONS.md#214-didcomm-accept-lists)). A channel confidential only hop by hop does not qualify, the HTTPS binding included: TLS terminates wherever the custodian's operator terminates it, and the CEK exists in the clear there.

A custodian **MUST** refuse the task with `keys/unwrap-cek:channelNotAccepted` over any other channel. It refuses after the capability check and before it looks up any key or performs any private-key step, and the refusal's `message` **SHOULD** name the bindings it accepts (for example "Accepted bindings: TSP with MLKEM768-X25519; DIDComm with didcomm/v2;env=pq-hybrid"). Before unwrapping, it **MUST** check that it can seal the reply to a post-quantum key the producer publishes, and **MUST** fail closed, refusing in the same way, when it cannot. A request on a post-quantum channel whose reply would go out on a classical one is exactly the case refused.

**The reply-channel key is held locally.** The key the reply is sealed to (the DIDComm ML-KEM-1024 key or the TSP `MLKEM768-X25519` key) **MUST** be one the producer holds itself, not one the custodian holds for it and opens with this task: a reply sealed to such a key could be opened only by asking this task for its CEK, which is circular, and the CEK it protects would travel under no key the producer controls. A custodian **MUST** fail closed with `channelNotAccepted` when the key it would seal to is a key it holds.

The reply is only as strong in transit as the key establishment of the channel that carries it.

## Audit

A custodian **MUST** write an audit record for every call, whatever the outcome, with at least: the producer; the `keyId` (and `pqKeyId`); the identity the key belongs to, where one was resolved; `alg`; `enc`; the channel; for ECDH-1PU, `skid` and the `senderDid` it resolved; a **SHA-256 digest of the recipient entry** (the request's `recipientEntry` member, the entry's header and `encryptedKey`, serialised with the JSON Canonicalization Scheme of [RFC 8785](https://www.rfc-editor.org/rfc/rfc8785)), so a later investigation can match a received frame without the trail holding it; the outcome; and, for a refusal, the **specific internal reason** behind the uniform answer.

- It **MUST NOT** record the CEK, the entry's `encryptedKey` or `ek` themselves, the protected header, a shared secret, or any key material, in the record or in a reply or log line produced on an error path.
- It **MUST** mark as a **security event** every refusal for capability, identity scope, the custodian's own key, exportability or key state, and every input refused by [the point checks](#point-and-secret-checks).
- **The audit fails closed.** The custodian **MUST NOT** return a CEK unless the record of that call has been durably written. It writes the record before it answers, on every path; if the write fails it answers `unavailable` ([SPEC §8.3](/SPEC.md#83-standard-error-codes)) whatever the outcome would have been, so that answer says nothing about the key.

Because the custodian never sees the body it cannot bind a request to a fresh message, and a replayed entry is indistinguishable from a new one: the audit record and a rate limit per producer are the controls it has. A custodian **SHOULD** rate-limit this task more tightly than it limits signing.

## Exportability

A key this task serves **MUST** be marked, before its first use by this task, as **never exportable, one way**: no authority can make it exportable again. The custodian **MUST** refuse it on every door through which a private key can leave: [`keys/export-secret`](../../export-secret/0.6/spec.md), a context's secrets bundle such as [`vta/contexts/secrets`](../../../vta/contexts/secrets/2.0/spec.md), a provisioning bundle, and any offline export. A key that is exportable, or whose non-exportable marking can be reversed, **MUST NOT** be served, and is refused with `keys/unwrap-cek:unwrapFailed`. Otherwise the oracle is not a substitute for a copy but an addition to one: whoever could export the key reads every message without the audit record or the revocation this task relies on.

Where the marking lives:

- **A key published in a role of an identity.** The custody record's `neverExportable` ([DID key-role conventions §5.5](../../../vta/dids/_shared/0.6/CONVENTIONS.md#55-exportability-and-backups)), "true when no authority can make the key exportable", is the marking this task requires. §5.5 item 1 requires it today only of `attestation` and `update` keys, and [`keys/export-secret`](../../export-secret/0.6/spec.md) and [`keys/set-exportability`](../../set-exportability/0.5/spec.md) decide their one-way refusals (`neverExportable`, `notPermittedForThisKey`) from those roles, not from the marking. So this specification adds the requirement itself: a custodian that serves a `messaging` key with this task **MUST** set `neverExportable` on it when it is minted and **MUST** refuse that key on every export door above, and through `keys/set-exportability`, whatever those tasks' own role rules say. That §5.5 and the two export tasks should decide from `neverExportable` rather than from the role is a follow-up for them ([Open questions](#open-questions) item 8).
- **A key with only a `KeyRecord`.** The [shared definitions](../../_shared/0.6/key-record.schema.json) carry `exportable`, which [`keys/set-exportability`](../../set-exportability/0.5/spec.md) can set back to `true`, so it is reversible and is **not** the marking this task requires, and `keys/create` cannot set it at creation. `keys/_shared/0.6` has no one-way member. Until a version of the shared definitions adds one, such a key cannot be served (see [Open questions](#open-questions)).

An identity that moves from holding its key-agreement keys itself to using this task **rotates** to a new key minted never exportable; re-marking a key that has already been released does not make it unreleased. `keys/create` 0.6 pins `keys/_shared/0.6` and can mint a `mlkem1024p384` key, but the key it creates has only a `KeyRecord`, which carries no one-way marking and which `keys/create` cannot set, so this task cannot serve it yet (see [Open questions](#open-questions) item 2).

## Definitions

**`keyId`**, **`keyOwner`** — name the key as everywhere in `keys/*` ([category conventions §6](../../_shared/0.6/CONVENTIONS.md#6-key-identifier-scope)). Chosen by the producer, normally the `keyAgreement` DID URL the sender encrypted to.

**`alg`**, **`enc`** — the JWE algorithms, carried as JOSE spells them (externally owned values are carried verbatim, never re-cased, per SPEC §4.10). Chosen by the sender of the JWE; the producer copies them from the message.

**`protectedHeader`** — the JWE protected header, the base64url string as received. Not a re-serialised copy: the ECDH algorithms derive from values in it (`epk`, `apu`, `apv`), ECDH-1PU names its sender in it (`skid`), and the producer authenticates the body over this exact string.

**`pqKeyId`** — hybrid `alg` only: the ML-KEM-1024 key (key type `mlkem1024`) the recipient entry's `pq_kid` names, held by the custodian in the namespace `keyOwner` names (or the producer's own) beside `keyId`. Chosen by the producer from the entry. Absent for every other `alg`.

**`recipientEntry`** — the single `recipients` entry addressed to `keyId`: `encryptedKey` (the entry's `encrypted_key`) and the encapsulated secret `ek`: the HPKE one for `HPKE-10-KE` (1,665 bytes, 2,220 base64url characters), which is `header.ek` or a member of the protected header, exactly one; the ML-KEM-1024 ciphertext for a hybrid `alg` (1,568 bytes, 2,091 characters), in `header.ek`. `header.kid` and `header.pq_kid` are informational.

**`contentTag`** — ECDH-1PU only: the JWE `tag`. The sender's static key is not a request member: the custodian resolves it from the protected header's `skid` ([Sender authentication](#sender-authentication)).

**`senderDid`** — ECDH-1PU only, in the response: the DID of the `skid` the custodian resolved, whose `keyAgreement` key the unwrap authenticated.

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

The custodian reads `skid` (`did:example:peer#key-1`) from the protected header, resolves `did:example:peer`, and uses the X25519 key that document lists under `keyAgreement` as the sender's key. Whether this version serves the hybrid arm is open ([Open questions](#open-questions)).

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

### The content-encryption key of a hybrid ECDH-1PU entry

`senderDid` is the sender the custodian authenticated.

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
    "cek": "v3xGc_maLpiCXHPF9-sTFKwMWVA0NKkERiJjLN4T1w8Seyn8Lm34Jz8u8t6PeflPbK1YZ7G9AgrXDqKfuNXFAg",
    "senderDid": "did:example:peer"
  }
}
```

### A refused unwrap

The same document, whatever the cause: a key that does not exist, a key out of the producer's reach or of an identity it does not operate, a revoked or retired key, an exportable key, a sender key not under `keyAgreement`, an invalid point, a tampered entry.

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

The request carries ciphertext the custodian never opens, public values (an ephemeral public key, an encapsulated secret) and identifiers, including, for ECDH-1PU, the sender's key identifier (`skid`) the custodian resolves. The response carries, for ECDH-1PU, the sender's DID. It carries **a content-encryption key in the clear**, which opens exactly one message.

- The exchange **MUST** use the channel [Channel requirement](#channel-requirement) describes.
- A response **MUST NOT** be logged, cached in a shared store or included in a diagnostic bundle, and the producer **MUST** discard the CEK once the body is opened.
- A producer **MUST NOT** put key material in `keyId`, `keyOwner` or `ext`. The custodian **MUST NOT** retain the CEK or the entry's ciphertext after replying.
- `protectedHeader` can carry the sender's identifier (`skid`, `apu`). It is the producer's to disclose, and a custodian **MUST NOT** use it for anything but the unwrap, resolving the sender's key for ECDH-1PU, and the audit fields above.

### Correlation

The custodian learns that the producer received a message addressed to this key at this moment, and, per call, the algorithms and the sender identifier in the header where the sender used authenticated encryption, and its resolution of that sender's DID is visible to whoever serves the DID document. It does not learn the sender of an anonymous message, the body or its size. Call volume reveals the producer's inbound message rate, one call per message. The producer can vary nothing here: the entry is the request. An observer of a hop that is not end-to-end confidential sees the same, which is another reason for the channel requirement.

### Acceptance window

A consumer **SHOULD** accept a request only within a short window of its `issuedAt`, seconds to a few minutes, and reject an older or future-dated one with `malformedRequest`, as [SPEC §7.2](/SPEC.md#72-consumer-requirements) item 13 requires. This is consumer policy, not a number the specification fixes: the custodian cannot bind a request to a fresh message, so the window and the per-producer rate limit are what bound a replayed entry.

### Retention

The custodian keeps the audit record and nothing of the request or the CEK; `retention.class: transient` says so. The producer keeps the CEK only until the body is opened.

### Locally held channel key

Because the reply must be sealed to a post-quantum key the producer holds itself (see Channel requirement), a producer whose DIDComm and TSP keys are all custodian-held needs at least one locally held post-quantum channel key to use this task.

### Consent/purpose

The purpose is opening the one message the entry belongs to. A CEK obtained here **MUST NOT** be re-disclosed or used for anything else, and a producer is not thereby a source of decryption for other parties. The custodian remains a decryption oracle for a producer that holds the capability, and withdrawing `keyAgree` (or narrowing the identities the producer's entry operates) is what ends that access, on the next call; it does not defend against a producer that is compromised while it holds it. Descriptive only: per [SPEC §14](/SPEC.md#14-governance-considerations) item 4 a specification **MUST NOT** declare that consent, approval or a step-up is required.

## Open questions

These are left open by this draft and by the design it follows; each must be settled before the specification leaves `draft`.

1. **The hybrid ML-KEM-1024 arm.** The design this task follows left serving `ECDH-ES+MLKEM1024+A256KW` and `ECDH-1PU+MLKEM1024+A256KW` remotely as "decide before release": it gives receive parity with peers that speak only the current hybrid, at the cost of a second post-quantum key type held by the custodian. This draft defines the arm and does not decide whether a conforming custodian serves it.
2. **A one-way never-exportable marking for a key with only a `KeyRecord`.** `keys/_shared/0.6` has no such member, and `exportable` is reversible ([Exportability](#exportability)). A later version of the shared definitions (and a `keys/create` that sets it at creation) is needed before such a key can be served.
3. **How an authorization entry names the identities it operates** ([Which keys a producer may use](#which-keys-a-producer-may-use) item 1): a grant for an identity, as the VTI specification's `sign-attestation` grant is (VTI-ACL-112), or a resource qualifier on `keyAgree`.
4. **`HPKE-10-KE` sender authentication.** Sign-then-anoncrypt runs against VTI-KEY-152 and DIDComm v2.1's authcrypt default ([Sender authentication](#sender-authentication)); it needs a decision in the VTI specification, or the arm waits for an authenticated post-quantum mode.
5. **The DIDComm profile for `HPKE-10-KE`** (`didcomm/v2;env=pq-hpke`) and the use of `HPKE-10-KE` in a DIDComm envelope are non-standard, pending agreement ([Status of this Document](#status-of-this-document)).
6. **The uniform refusal and §6.4.** This task answers a key the producer cannot reach with `keys/unwrap-cek:unwrapFailed`, not the `keys:notFound` [category conventions §6.4](../../_shared/0.6/CONVENTIONS.md#64-answering-a-name-the-producer-may-not-reach) names ([Refusals](#refusals)). Whether the conventions should recognise a task's single uniform refusal in place of `keys:notFound` is for the category.
7. **The post-quantum reply rule.** `keys/export-secret` 0.6 now applies the same channel and reply-sealing rule, but only to a `mlkem1024p384` key; for every other key type its requirement is still end-to-end confidentiality alone. Confirm the rule here, or accept sealing each CEK to the producer as an alternative; and decide whether `keys/export-secret` should apply it to every post-quantum key type.
8. **The export tasks and `neverExportable`.** §5.5, `keys/export-secret` and `keys/set-exportability` decide their one-way refusals from the `attestation` and `update` roles. They should decide from `neverExportable`, so that a `messaging` key this task serves is refused by them on their own terms and not only by the requirement in [Exportability](#exportability).
