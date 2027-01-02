---
slug: vta/contexts/secrets
version: "2.0"
title: "VTA Context Secrets"
summary: "Fetch the private key material for the DID of one trust context, with each key's lifecycle state, sealed post-quantum to a single-use ML-KEM-1024 key the request carries, so that no private key appears in the response or in any record of it."
status: draft
targetFrameworkVersion: "0.7.0"
category: key-management
keywords: [vta, contexts, secrets, provisioning, bootstrap, integration, rotation, holder of record, sealed-transfer, post-quantum]
parties:
  - role: "The service operating the context, asking for the keys of the DID it was provisioned with"
    requirement: REQUIRED
    member: issuer
  - role: "The agent holding the context and its key material"
    requirement: REQUIRED
    member: recipient
proofRequirement:
  request: REQUIRED
  response: REQUIRED
  rationale: >-
    The request is the sole evidence that the party asking is the party the context was
    granted to, and its proof is what binds `sealingKey` to that party: without it, anyone
    on the path could substitute a key of their own and receive the context's keys. The
    response is REQUIRED because its proof covers `sealedSecrets` and so the bundle's
    digest — it is the anchor the producer trusts the bundle by, the sealed transfer
    carrying only the `PinnedOnly` assertion — and because it is the recipient's own record
    of what it released, to whom and when, which it can now keep whole, since nothing in it
    is a usable secret.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: >-
    A request to release key material is exactly the document worth replaying, and a
    document with no issuedAt cannot be placed in the bounded window SPEC §7.2 item 11
    needs to absorb a duplicate. It is also what dates the release in the recipient's
    audit record.
sideEffects:
  level: none
  rationale: >-
    Reads existing key material and changes nothing: no key is created, rotated,
    revoked or re-derived. Sealing makes no state either; a second request with a fresh
    `sealingKey` returns the same keys in a different seal. The consequence of this task
    is disclosure, which `exposure` carries — not mutation.
exposure:
  discloses: secret
  actsAsSubject: false
  ingests: metadata
  rationale: >-
    The response carries private keys, sealed with sealed transfer version 3 to the
    ML-KEM-1024 key the request carries. Whoever opens it can sign, decrypt and
    authenticate as the context's DID until those keys are rotated — the whole authority
    of that DID, not a scoped subset of it — so the disclosure is a secret even though no
    party but the producer can read it. The request carries a context id and a public key
    made for this request alone.
retention:
  class: durable
  rationale: >-
    The point of the exchange is that the service keeps the keys and goes on operating
    as the DID across restarts, so what it opens is durable by design rather than by
    omission. Naming it here is what makes the obligation in Security & Privacy →
    Retention concrete: durable custody of a secret, held to the same standard as the
    recipient's own storage. The documents themselves carry no usable secret and may be
    kept as the record of the release.
maxDocumentBytes:
  response: 196608
  rationale: >-
    The serialized response document, proof included, is what Conformance item 7 holds to
    this bound. Its budget: `sealedSecrets` at its 131072-character bound, plus about 2,100
    characters for its armor's line breaks escaped as `\n` in JSON (one per 64-character
    line); `did`, `issuer` and `recipient` at 8,192 characters each; an ML-DSA-87 proof —
    a 4,627-byte signature in multibase (about 6,400 characters) and a
    `verificationMethod` DID URL of up to 16,384 characters; and under 2 KiB for `id`,
    `type`, `threadId`, `issuedAt`, `bundleVersion`, `bundleDigest` and the JSON itself.
    That is about 182,000 bytes, inside 192 KiB. The bound is needed because a version 3
    bundle adds an ML-KEM-1024 encapsulation (1568 bytes) to every chunk and armors the
    result in base64, and an ML-KEM-1024 key is released as its 3168-byte expanded
    decapsulation key, so a DID holding several post-quantum keys during a change —
    `staged`, `active` and `retiring` side by side — does not fit the 64 KiB a party
    applies to a Trust Task by default. The request is a context id and a key of at most
    2,143 characters, well inside the default.
errorCodes:
  - code: vta/contexts/secrets:sealingKeyInvalid
    meaning: "`sealingKey` is not an ML-KEM-1024 encapsulation key: it does not decode from base58btc to exactly 1568 bytes, or it fails the encapsulation key check of FIPS 203 §7.2 (a coefficient not below q = 3329). Or the recipient has recorded the key's digest for another document `id` (Conformance item 9). Decided at Conformance item 1, before entitlement and before the context is looked up, so it says nothing about any context. The producer makes a new key and asks again."
    retryable: false
  - code: vta/contexts/secrets:notFound
    meaning: No context with this id exists within the caller's entitlement. A caller not entitled to the id is refused for that reason instead, and because entitlement is checked before existence, "not found" is only ever said to a caller already entitled to hear it — so the pair leaks nothing about ids the caller may not reach.
    retryable: false
  - code: vta/contexts/secrets:failedPrecondition
    meaning: "The context exists within the producer's entitlement, but it has no DID whose keys may be used: no DID is recorded on it, the DID has been deactivated, or every key the recipient holds for it is withdrawn — its `KeyRecord` `status` is `revoked`, its state under [DID key-role conventions §8](../../../dids/_shared/0.6/CONVENTIONS.md#8-key-states) is `retired` or `revoked`, or it is `retiring` with its `holdUntil` passed. A withdrawn key is never released, whatever the caller's authority, and a holder told this stops operating as the DID rather than wait for keys, once the error's proof verifies against the recipient (producer item 9). The same condition `keys/export-secret:failedPrecondition` names for one key. Answered only to an entitled producer, after existence, so it says nothing about a context the producer cannot reach."
    retryable: false
  - code: vta/contexts/secrets:notReleasable
    meaning: The context is reachable and has key material, but the recipient's policy marks that material as non-releasable. A refusal about the key, the same for every caller — retrying as a more privileged caller does not change it.
    retryable: false
  - code: vta/contexts/secrets:responseTooLarge
    meaning: "The keys this producer is entitled to are releasable, but the response that carries them would exceed `maxDocumentBytes` (196608 bytes, serialized, proof included) or the bound on `sealedSecrets` (131072 characters). The recipient refuses rather than drop keys to make it fit or answer over either bound, and discards the bundle it built unreturned. The task has no partial form, so asking again does not help: the DID holds more key material than this version carries."
    retryable: false
uncheckedRules:
  - member: "/$defs/SecretEntry/properties/holdUntil"
    rule: "`holdUntil` is present exactly when `state` is `retiring`."
    source: "Definitions, `holdUntil`"
related:
  - vta/contexts/secrets/changed
  - vta/contexts/secrets/adopted
  - vta/contexts/get
  - vta/contexts/update-did
  - vta/backup/initiate-export
  - keys/export-secret
  - external/credentials/issue
---

## Abstract

A service that has been provisioned with a trust context — a mediator, a data-room host,
any long-running integration — needs the private keys of that context's DID before it can
do anything as that DID. This task is how it asks for them: one request naming the
context and carrying a key to seal the answer to, one response carrying the DID and its
key material sealed to that key.

It is a Trust Task rather than an API call because the request is an instruction a service
gives *its own* agent, authorised by the agent having granted that service the context —
and because releasing a secret is the exchange most worth having signed evidence of on
both sides. A bare endpoint would leave the recipient with a log line where it needs a
document it can produce later.

The alternative shapes are both worse. Provisioning the keys into the service out of band
means an operator handling private keys by hand, and a service that can never be
re-provisioned without repeating that. Having the service generate its own keys and
register the public halves means the agent no longer knows what it is delegating to, and
cannot rotate the DID's keys without the service's cooperation. Here the agent generates,
holds and can rotate; the service fetches.

## Changes from 1.1

1.1 carried the private keys in the response as plaintext JSON, protected only by the
channel. That response is also the recipient's signed record of what it released, so the
keys reached whatever kept documents: response stores, duplicate-execution records,
recorders and diagnostic dumps. And most channels a post-quantum key travels over still
establish their keys classically, so a recorded 1.1 response is opened by whoever later
breaks that channel. This version seals the keys inside the response.

- **The request carries the key.** `sealingKey` is a required payload member: a raw
  ML-KEM-1024 encapsulation key the producer makes for this request alone, exactly as
  [`external/credentials/issue/0.5`](../../../../external/credentials/issue/0.5/spec.md)
  defines it. The request's proof covers it, so it is bound to the producer as the
  context's entitlement is.
- **One seal, no fallback.** The response carries the keys only in `sealedSecrets`, a
  sealed-transfer bundle sealed with version 3 to `sealingKey` and to nothing else. The
  1.1 `secrets` array is gone from the response; its entries, unchanged, are the
  cleartext's `secrets` (`ContextSecretsPayload`). `did`, `bundleVersion` and
  `bundleDigest` stay in the clear, and `did` and `bundleVersion` are repeated inside the
  seal. A producer that is refused never falls back to 1.x (producer item 2).
- **A withdrawn key is never released, and a holder drops what is withdrawn.** A revoked
  or retired key, or a retiring one past its `holdUntil`, is never in the bundle; a context
  with no DID whose keys may be used is refused with the new
  `vta/contexts/secrets:failedPrecondition`, as
  [`keys/export-secret/0.6`](../../../../keys/export-secret/0.6/spec.md) refuses one key. A
  holder that loads a newer bundle destroys every key of the DID that bundle shows to be
  withdrawn (producer item 7), and a duplicate request is answered from a stored response only while
  the bundle is unchanged ([Retries](#retries)).
- **Two more refusals**: `vta/contexts/secrets:sealingKeyInvalid` for a key that is not an
  ML-KEM-1024 encapsulation key, and `vta/contexts/secrets:responseTooLarge` for a response
  above the bound it now declares (`maxDocumentBytes`).
- **Both proofs are as strong as the seal.** When the producer's DID document lists a
  post-quantum authentication key, the request's proof is made by it; when the
  recipient's does, the response's proof is, and a producer refuses one that is not
  (Conformance items 1 and 10, producer item 4).

The `staged`, `active` and `retiring` states, the holder-of-record rule, 1.1's refusal codes
and its order — entitlement before existence — are kept; the rules above are added to
them. This is a new MAJOR version, not a MINOR: the request gains a required member and the
response drops `secrets`, and a 1.1 recipient that accepted a newer minor version of its
own MAJOR ([SPEC §5.2](/SPEC.md#52-compatibility-rules)) would ignore `sealingKey` and
answer in plaintext. A recipient that implements only 1.x **MUST** reject a 2.0 document,
as it must any MAJOR it does not implement. `1.1` and `1.0` remain published.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.7.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **recipient** checks, **in this order**, before it returns anything — and, but
for the sealing and signing item 7 needs, before anything is signed:

1. **The request is bound to its key.** `sealingKey` lies inside the payload, so the
   request's proof covers it; the recipient **MUST** reject a request whose proof does not
   verify over the document as received, as for every task. When the DID document of the
   request's signer lists a post-quantum signing verification method (ML-DSA) under
   `authentication`, the request's proof **MUST** be made by one — the proof itself, or one
   proof of a proof set — or the recipient refuses with `permissionDenied`; a recipient
   that verifies only a single proof refuses a proof set the same way: a seal no quantum
   adversary can open is worth nothing if the same adversary can forge the request and
   substitute its own key. Then the key itself: it **MUST** decode from base58btc to
   exactly 1568 bytes and pass the encapsulation key check of FIPS 203 §7.2 (every
   coefficient below q = 3329, so that re-encoding the decoded key yields the same bytes),
   and, where the recipient records key digests (item 9), its digest **MUST NOT** be
   recorded for another document `id`. Else `vta/contexts/secrets:sealingKeyInvalid`.
   Every refusal at this item comes before item 2, so a malformed or reused key teaches the
   producer nothing about contexts. A duplicate of the same document is not a reuse: it is
   answered as [Retries](#retries) says.
2. **The producer is entitled to the context named in `id`** (see
   [Authorization](#authorization)). Else `permissionDenied`, decided before the context
   is looked up. A condition on the request alone, one that needs no record of the context —
   the binding or transport it arrived on, say — is also refused here with
   `permissionDenied`, and that refusal's `message` **MAY** say what to change, such as the
   bindings the recipient accepts: it reveals nothing about any context.
3. **The context exists.** Else `vta/contexts/secrets:notFound`.
4. **It has a DID whose keys may still be used.** The recipient **MUST** refuse with
   `vta/contexts/secrets:failedPrecondition` when no DID is recorded on the context, when
   its DID has been deactivated, or when it holds key material for the DID and every such
   key is withdrawn: its `KeyRecord` `status` is `revoked`
   ([`keys/revoke`](../../../../keys/revoke/0.2/spec.md)), its state under
   [DID key-role conventions §8](../../../dids/_shared/0.6/CONVENTIONS.md#8-key-states) is
   `retired` or `revoked`, or it is `retiring` and its `holdUntil` has passed. The state is
   read from the recipient's live record on every request.
5. **The material is releasable** under the recipient's policy. Else
   `vta/contexts/secrets:notReleasable`. It comes after item 4, so a producer is never told
   to have a reversible restriction lifted for a DID whose keys could still not be released.
   A refusal about the key, the same for every caller, is `notReleasable`.
6. **Any further condition on the caller.** A profile or the recipient's policy **MAY**
   refuse on further conditions about the caller that need the context's records; each is
   answered with `permissionDenied` after the `notReleasable` check and before
   `responseTooLarge`, the same for every such condition, and **MUST NOT** state which
   condition failed. A condition on the request alone is decided at item 2.
7. **The response fits**: the response document, serialized as it will be sent with its
   proof, is no longer than `maxDocumentBytes` (196608 bytes), and `sealedSecrets` no
   longer than its bound (131072 characters). Else
   `vta/contexts/secrets:responseTooLarge`. The recipient learns this by building the
   bundle as items 8 and 9 say and the document around it. It **MUST NOT** leave keys out
   to make it fit and **MUST NOT** answer over either bound. A bundle built here and
   refused **MUST** be discarded unreturned, and is subject to the same rule against
   logging as one returned.

Then it:

8. **MUST** put in the cleartext's `secrets` the keys of `did` that the producer may
   receive and no others: its `active` keys to every entitled producer, and its `staged`
   and `retiring` keys to the DID's holder of record only (see
   [Authorization](#authorization)). It **MUST NOT** include a withdrawn key (item 4),
   whatever the producer's authority: revoking a key-agreement key, or retiring one past its
   hold, ends the decryption it served, and releasing its private half would restore that
   decryption to whoever receives it.
   **While a change of the DID's keys is unfinished** — planned, waiting for its holder,
   published but not yet confirmed, or stopped part-way — the recipient **MUST NOT** leave out,
   because of that change, a key this producer should still have. It releases each key in the
   state the key really has. It never releases a key that is being revoked, from the moment the
   revocation is accepted, also before the document says so. When it cannot tell which keys and
   states are current, it **MUST** refuse with the framework's `unavailable`, and the producer
   asks again. A bundle that lacks a key does not tell the producer that a change is unfinished,
   and a producer that follows an earlier text of producer item 7 destroys the key.
   A signing key past its switch is not such a key: nobody signs with it any more, and a `retiring`
   key is released for decryption, which it cannot do. The recipient leaves it out, also while the
   DID's document still lists it, and names the keys that take its place in the `switch` notice of
   [`vta/contexts/secrets/changed`](../changed/0.3/spec.md).
9. **MUST** return the keys only inside `sealedSecrets`: a sealed-transfer bundle whose
   cleartext is a `ContextSecretsPayload`, sealed with sealed transfer version 3 (HPKE base
   mode, ML-KEM-1024 KEM `0x0042`, HKDF-SHA384, AES-256-GCM, info string
   `vta-sealed-transfer/v3`) to `sealingKey`.
   - **MUST NOT** seal to any other key: not one the producer's DID document publishes, of
     any type, and not the X25519 key of a `did:key`. **MUST NOT** seal with sealed
     transfer version 2 or 1. Version 3 is the minimum suite and the only one: a
     recipient's configured floor for sealed transfers (a minimum version of 1, 2 or 3) is
     always met by it and never makes this task seal lower or refuse.
   - **MUST NOT** put a private key, or any member of a `SecretEntry`, anywhere in the
     response outside the seal.
   - **MUST NOT** log, store or audit the cleartext or anything from which a key can be
     rebuilt. It **MAY** record `sealingKey`'s SHA-256 digest beside the release, never the
     key, and refuse at item 1 a key whose digest it has recorded for another document
     `id`: a reused key gives up the forward secrecy producer item 1 relies on.
10. **MUST** use the `PinnedOnly` producer assertion for the bundle, and **MUST** sign the
    response document (its proof is REQUIRED): the response proof covers `sealedSecrets`
    and so the bundle's digest, and it is the anchor the producer trusts the bundle by.
    When the recipient's DID document lists an ML-DSA verification method under
    `authentication`, the response's proof **MUST** be made by one — the proof itself, or
    one proof of a proof set (see [Post-quantum posture](#post-quantum-posture)).

A **producer**:

1. **MUST** make a fresh ML-KEM-1024 key pair for each request, with a cryptographically
   secure source, send its encapsulation key as `sealingKey`, and keep the decapsulation key
   in memory only, until the answer is opened or the request is abandoned; then it **MUST**
   destroy it. A retry of the same document carries the same key, so that a recipient that
   answers a duplicate ([Retries](#retries)) answers with a bundle the producer can still
   open. It **MUST NOT** use the key for another request, nor publish it.
2. **MUST NOT**, after any refusal of a 2.0 request, ask with a 1.x request instead, and
   **MUST** treat a reply of any type other than this version's `#response` or a
   `trust-task-error` as a failure. Should such a reply carry key material — a 1.x
   response, say — the producer **MUST NOT** install it and **MUST** treat those keys as
   exposed: they crossed the wire in the clear.
3. **MUST** verify the response's proof against the recipient's DID before opening the
   bundle.
4. **MUST**, when the recipient's DID document lists an ML-DSA verification method under
   `authentication`, refuse a response whose proof is not made by one (a classical proof
   alone), and not open its bundle.
5. **MUST** refuse a `sealedSecrets` that is not a version 3 bundle, and **MUST** open it
   only with the decapsulation key of the `sealingKey` it sent; a bundle that does not open
   with it is discarded. The response's proof does not make another version acceptable: the
   recipient it identifies may be the one that downgraded.
6. **MUST**, before installing anything, discard a bundle whose cleartext `did` or
   `bundleVersion` differs from the response's, whose `secrets` array does not hash to
   `bundleDigest`, or whose `did` differs from the DID the producer expects, whenever it
   expects one (from an earlier bundle, its configuration or the provisioning that gave it
   the context). It **MUST** check every `keyId` is a verification method of `did`, and,
   for each `active` key, derive the public key from the private one and check that it
   equals the key of the verification method `keyId` names in the resolved document of
   `did`; it **MUST** discard the bundle if any check fails.
7. **MUST**, on loading a bundle whose `bundleVersion` is higher than that of the bundle it
   holds for `did`, destroy every key of `did` it holds that the new bundle shows to be
   withdrawn, and no other. What a missing key shows depends on whom the bundle was released
   to, and the response does not say whether that is the DID's holder of record
   ([Authorization](#authorization)): to any other entitled producer the recipient releases
   the `active` keys alone (Conformance item 8), so a `staged` or `retiring` key missing from
   that answer shows nothing about the key.
   - **A bundle to the holder of record.** A bundle whose `secrets` carries at least one
     `staged` or `retiring` key was released to the holder of record of `did`, since the
     recipient releases those keys to no one else. Such a bundle carries every key of `did`
     the holder may hold, and every key of `did` the producer holds that it does not carry is
     withdrawn or no longer the producer's to hold: the producer **MUST** destroy it. That
     includes a `retiring` key whose `holdUntil` has not passed: the recipient releases a
     `retiring` key to the holder of record for the whole of its hold, so one missing from
     such a bundle, where the bundle is not incomplete, has been revoked.
   - **Any other bundle** — one whose `secrets` are all `active`, or empty — may have been
     released to a party that is not, or is no longer, the holder of record, and shows only
     which keys of `did` are `active`. The producer **MUST** destroy every key it holds as
     `active` that the bundle does not carry, and **MUST NOT** destroy a key it holds as
     `staged` or `retiring` because the bundle does not carry it. It keeps a `retiring` key,
     for decryption only, until its `holdUntil`, and a `staged` key under the rules of that
     state. Such a bundle never ends the decryption hold of a `retiring` key before its
     `holdUntil` ([VTI-KEY-236](https://trustoverip.github.io/dtgwg-vti-spec/),
     [DID key-role conventions §8](../../../dids/_shared/0.6/CONVENTIONS.md#8-key-states)).
   - The producer **MUST NOT** take a bundle to be one to the holder of record on any other
     ground: not because an earlier bundle carried a `staged` or `retiring` key, and not
     because it was sent a `vta/contexts/secrets/changed` notice. A holder of record stays
     one only until its record is removed
     ([VTI-KEY-227](https://trustoverip.github.io/dtgwg-vti-spec/)), and nothing on the
     wire tells it when that happens.
   - **Neither applies to an incomplete bundle**: see
     [An incomplete bundle](#an-incomplete-bundle). The producer tests every bundle it would load,
     whatever made it fetch, before it installs or destroys anything.
   - **A replaced signing key is not missing.** The producer **MUST NOT** count a bundle as
     incomplete because it lacks a signing key that meets every condition of
     [A replaced signing key](#a-replaced-signing-key), and **MUST** count it as incomplete where
     one of them fails. A producer without this exception never answers `switched`, and the change
     of the signing key does not end.

   A bundle whose `bundleVersion` is lower than that of the bundle it has loaded is not installed,
   and the producer reports it to its operator. The operator **MAY** accept it, for example after the
   recipient was restored from a backup. The producer then treats it as a bundle with a higher
   `bundleVersion`, and makes the test for an incomplete bundle.

   A key the recipient no longer releases is withdrawn or no longer the producer's to hold,
   and a withdrawn key is refused for every use — signing, encryption and decryption alike —
   from the moment the producer learns of it, from a bundle to the holder of record as above
   or from the `revoke` phase of
   [`vta/contexts/secrets/changed/0.2`](../changed/0.2/spec.md), whatever `holdUntil` an
   earlier bundle or a `vta/contexts/secrets/changed` notice gave. For a revoked key, this
   supersedes the decryption hold that `vta/contexts/secrets/changed/0.1` producer and consumer items 5
   give it (the revoked keys sent in `retire`, kept until `holdUntil`): the holder destroys
   it at once, as the `revoke` phase of
   [`vta/contexts/secrets/changed/0.2`](../changed/0.2/spec.md) does: a revocation arrives
   there with no hold.
8. **MUST** install the keys in its own key storage and then destroy the cleartext; it
   **MUST NOT** keep the cleartext, or write it anywhere, beside that storage.
9. **MUST NOT** act on `vta/contexts/secrets:failedPrecondition` — stop operating as the
   DID, destroy its keys — unless the error document's proof verifies against the
   recipient's DID. Over a binding confidential only hop by hop, an intermediary can forge
   an unsigned error; one that could make a holder discard its keys would be a denial of
   service for the price of a forged string. An unproven `failedPrecondition` is a failure
   of this request only.

### An incomplete bundle

A bundle can lack a key that the producer still needs, because of a fault or an unfinished change
at the recipient. While the DID's document lists the key, others encrypt to it and accept its
signatures, so destroying it protects no one and can stop the service.

**The test.** The producer makes it for each key of `did` that it holds as `active`, and for each
other key that producer item 7 would have it destroy. The bundle is **incomplete** if it carries
such a key in no state, while the DID's document, resolved afresh and not from a cache, lists the
key under a verification relationship and does not mark it `revoked`
([DID key-role conventions §9.1](../../../dids/_shared/0.7/CONVENTIONS.md#91-how-a-revocation-is-recorded)).
A key is the same only if both its key id and its public key are the same. A key the producer does
not hold is never tested, and one the bundle carries as `staged` or `retiring` is not missing. Nor is
a signing key that another has replaced ([A replaced signing key](#a-replaced-signing-key)).

**The document.** One that cannot be resolved, that does not verify, or that is older than a
version the producer has already acted on, counts as not resolved. A bundle that lacks a tested
key is then incomplete too.

**With an incomplete bundle** the producer:

1. **MUST NOT** destroy a key, or change the state in which it holds one, because of the bundle. It
   **MUST NOT** record the `bundleVersion` as loaded, nor send
   [`vta/contexts/secrets/adopted`](../adopted/0.2/spec.md) for it.
2. **MUST** report each missing key to its operator, and ask again after a delay.
3. **SHOULD** install the `active` keys the bundle carries beside those it holds, and **MUST** do so
   after a verified `revoke` notice, since a replacement may be among them. Each is first checked
   as producer item 6 says, which needs the document. It never installs a revoked key.
4. Uses a missing key as before, except under a relationship (`authentication`, `assertionMethod` or
   `keyAgreement`) for which the bundle gave it an `active` key of the same key type that the
   document lists there. There it uses the new key, and the missing one for decryption only. It
   keeps this across a restart, until a later bundle decides.

**The operator** **MAY** confirm that a missing key is withdrawn, for example because its role was
given to another holder. The producer then destroys that key. Nothing else confirms it: no message,
and no number of repeated answers.

**What is never kept.** Whatever the bundle carries, and whether or not the document can be
resolved, the producer stops using and destroys:

- a key named in a verified `revoke` notice
  ([`vta/contexts/secrets/changed/0.2`](../changed/0.2/spec.md));
- a key that the DID's verified log marks `revoked`; and
- the whole set, on a proven `vta/contexts/secrets:failedPrecondition` (producer item 9).

A `did:web` document has no log that proves who marked the key. There the producer stops using a key
marked `revoked`, keeps it, and tells its operator. It destroys the key on one of the other grounds
above, or when a bundle that is not incomplete lacks it.

**When a correct bundle is incomplete.** The recipient sends one in four cases:

- *The producer is not the holder of record.* It is not shown `retiring` keys. When a key is
  replaced, it keeps the old one, and reports it, until the document no longer lists it. This ends
  by itself.
- *A revocation is accepted and not yet published.* This ends with the `revoke` notice, or when the
  document marks the key.
- *A role was given to another holder.* This ends when the operator confirms it, or when the
  document no longer lists the key.
- *A key was removed, or a new one given up before it was published, and the producer cannot resolve
  the current document, or is still served the one from before the change.* This ends when it
  resolves the current document, or when the operator confirms it.

### A replaced signing key

In a planned change of a signing key the new key is published beside the old one, and the document
lists both until the holder of record has answered `switched`. From the `switch` notice on, the
recipient no longer releases the old key (Conformance item 8). By the test above alone, every bundle
would then lack a listed key, the producer could not answer, and the old key would stay in the
document for good.

So the bundle is not incomplete for a key it lacks if all of these hold:

1. The key signs, and is not a key-agreement key.
2. The producer has verified a `switch` or `retire` notice
   ([`vta/contexts/secrets/changed`](../changed/0.3/spec.md), 0.2 or later) from the recipient for
   `did`. That change is the one it follows, and it has not yet answered `retired`.
3. That notice replaces the key. A `retire` notice replaces the keys it names in `retire`. A `switch`
   notice names only the new ones. Without `carried`, it replaces signing keys that the producer held
   as `active` when it first verified a `switch` notice of that change and that it does not name in
   `switch`. The producer records their public keys then, and keeps them across a restart. A key it got
   later is not among them. With `carried`, the change is a raise and replaces nothing.
4. The notice names at least one signing key in `switch`, and the bundle carries each of them as
   `active` and the DID's document lists each.
5. After a `switch` notice, the bundle lacks no more signing keys than the notice names new ones. A
   recipient mints one new key for each key it replaces
   ([`vta/dids/keys/rotate`](../../../dids/keys/rotate/1.7/spec.md), consumer item 2), so a bundle
   that lacks more is faulty, and then none of them counts as replaced. The producer counts the
   missing keys, not the ones it holds: a signing key that is not replaced stays in the bundle. It
   counts over the whole change: a key that an earlier bundle of the same change lacked, and that the
   producer has destroyed since, counts as missing too.

A new key can be of another `keyType` than the one it replaces, because a rotation can change the
algorithm. A producer that cannot operate without a key of the old type keeps the old key, reports it to
its operator, and does not answer `switched`.

The key then counts as withdrawn by the bundle: producer item 7 applies to it, and to a bundle that
lacks no other tested key. What the key signed before stays valid while the document lists the key.

On no other ground is a listed key taken to be replaced: not because the bundle carries a newer key,
not because the document lists one, and not because of a notice that does not verify. A producer that
fetches after the switch and before the notice has reached it holds an incomplete bundle. It keeps
the old key, and the notice ends that.

### Retries

The keys a release returns change when a key is revoked, so a stored response can go
stale inside the duplicate-execution window ([SPEC §7.2](/SPEC.md#72-consumer-requirements)
item 11). On every duplicate the recipient **MUST** check entitlement (item 2) again, even
when nothing else has changed: a producer whose grant has been withdrawn since the original
response is refused with `permissionDenied`, not given the stored response. Past that check,
a recipient **MAY** answer a duplicate document with its original response **only** while
the DID's `bundleVersion` is unchanged since that response. Otherwise it
**MUST** evaluate the duplicate anew from item 2 — entitlement, the DID's state, the key
rules — and either seal the current keys to the same `sealingKey` in a new response, or
refuse as those items say. It **MUST NOT** re-deliver a key that has been withdrawn since
the original response. Producer item 1 keeps the decapsulation key for a retry of the same
document for this reason. A producer that has destroyed it sends a new request, with a new
`id` and a new `sealingKey`.

### Older versions

A recipient that implements this version and also serves `1.1` or `1.0` **MUST** leave
withdrawn keys (item 4) out of those answers too, and **SHOULD** refuse there with
`vta/contexts/secrets:notReleasable` where this version refuses with `failedPrecondition`,
since those versions declare no code for that condition and an older request type would
otherwise release what this one refuses. Those versions carry keys in plaintext; whether a
recipient still serves them, and to whom, is its policy, and a deployment that holds keys
only in sealed transfers serves this version alone.

## Authorization

The authority is **the producer's standing in the named context**: the recipient has
recorded this producer as a party to that context, and that record is what entitles it to
the context's DID and to nothing else. A consumer **MUST** resolve the producer's
entitlement against the context named in `id`, and **MUST NOT** infer it from the producer
being a known or previously served party — an entitlement to one context says nothing
about another, and a task that returns key material is where that distinction is load
bearing.

This is not identity checking. Per [SPEC §7.2 item 10](/SPEC.md#72-consumer-requirements),
verifying the `issuer`, the transport identity or the `proof` establishes *who asked* and
*that the request is unaltered*; none of it establishes that this asker may hold this
context's keys. Both checks are required and the second is the one this task turns on. The
proof does one more thing here: it binds `sealingKey` to the entitled producer, so that
the party the keys are sealed to is the party that was authorised, not whoever relayed the
request.

The entitlement is **narrow rather than privileged**, and that is the design. A service
authorised for its own context reaches exactly the DID it was provisioned with; a party
with wide authority over the recipient is not thereby entitled to any context's keys under
this task, because the check is scope, not rank. A consumer that implements the
entitlement as a privilege level rather than as a scope will get this backwards and hand a
broadly-authorised caller every context's key material.

**Keys that are not `active` go to the holder of record only.** The recipient records, for
each DID whose keys it delivers to another party, that party as the DID's *holder of
record* (VTI-KEY-227). A consumer **MUST** release a `staged` or `retiring` key only to the
holder of record of `did`, and to any other entitled producer **MUST** answer with the
`active` keys alone, as 1.0 does. A staged key is one no sender can yet encrypt to and no
verifier yet accepts; handing it to a party that does not operate the DID gains that party
a key before anyone can notice it has one. The response does not say which of the two
answers it is: a producer can tell that it was released to the holder of record only when
it carries a `staged` or `retiring` key, and producer item 7 says what a missing key shows
in each case.

**Entitlement is necessary and not sufficient.** A withdrawn key is never released, to any
caller, and a context with no other is refused with `failedPrecondition` (Conformance
item 4); withdrawing a key ends what it can do, and releasing its private half would undo
that for whoever receives it. A consumer **MAY** also refuse to release key material it
holds — see `vta/contexts/secrets:notReleasable` — and **MAY** refuse on further
conditions about the caller with `permissionDenied` (Conformance items 2 and 6). Whether any
given key is releasable, and what it takes to change that, is the consumer's policy; per
[SPEC §7.3 item 13](/SPEC.md#73-specification-requirements) this specification does not
declare that consent, human approval or a step-up is required.

## Definitions

**`id`** — the context whose DID's key material is being asked for. Chosen by the
producer, from the context it was provisioned with. For a nested context this is the full
path (`parent/leaf`). A consumer resolves it in its own namespace; there is no globally
meaningful form.

**`sealingKey`** — the raw ML-KEM-1024 encapsulation key (FIPS 203, 1568 bytes),
base58btc multibase (`z`) with no multicodec prefix, that the producer makes for one
request. The keys are sealed to it with sealed transfer version 3 and to nothing else
(Conformance item 9). It is the same member, with the same rules, as `sealingKey` in
[`external/credentials/issue/0.5`](../../../../external/credentials/issue/0.5/spec.md). No
DID document publishes it: a sealing key in a DID document would tell everyone who
resolves the DID that it receives secrets, would be one long-lived key every answer is
sealed to, and would have to be delivered to whatever opens the answers. A key in the
request does none of that, and a fresh one per request means a decapsulation key stolen
later opens no answer but its own.

**`did`** — the DID the returned secrets belong to. Chosen by the recipient: it is the DID
recorded on the named context, not something the producer asks for. A producer that
expects a DID **MUST** compare the two and discard the bundle if they differ (producer
item 6), because a mismatch means the context's DID has been changed under it (see
`vta/contexts/update-did`), or that the response is not the recipient's, and the keys it
is about to install belong to a different identity than the one it believes it is.

**`sealedSecrets`** — the sealed-transfer bundle carrying the keys: ASCII armor
(`-----BEGIN VTA SEALED BUNDLE-----`, with `Bundle-Id`, `Digest-Algo` and `Chunk` headers
bound into the associated data) around a version 3 seal to `sealingKey`, with the
`PinnedOnly` producer assertion. Its cleartext is a `ContextSecretsPayload`. Chosen by the
recipient.

**`ContextSecretsPayload`** — the cleartext of `sealedSecrets`, defined in
[`payload.schema.json`](payload.schema.json) (`$defs/ContextSecretsPayload`): `did` and
`bundleVersion`, equal to the response's, and `secrets`. It never appears on the wire
outside a seal.

**`secrets`** — one entry per verification method of `did` whose secret the recipient
holds and is willing to release to this producer, never a withdrawn key. Chosen by the
recipient. The array **MAY** be empty; see Response.

**`bundleVersion`** — a counter the recipient keeps over the whole key set of `did`, not
over what any one producer is given, and raises whenever a key of `did` is added, changes
state or is withdrawn — a `staged` or `retiring` key included, whether or not this producer
may receive it. Chosen by the recipient. Every entitled producer asking at the same moment
is told the same version. A producer that is not the holder of record can therefore see the
version rise while the keys it is given, and `bundleDigest`, stay the same: a higher version
says that the DID's keys changed, not that this producer's did, and what it shows about a
missing key is in producer item 7. A holder that sees the version it already loaded has
nothing to do, and need not open the seal.

**`bundleDigest`** — lowercase hex SHA-256 over the RFC 8785 (JCS) canonical form of the
cleartext's `secrets` array. Chosen by the recipient; the holder recomputes it after opening
the seal and **MUST** discard a bundle whose digest does not match, and names it in
`vta/contexts/secrets/adopted` to say which bundle it loaded.

**`state`** — the key's lifecycle state at the recipient, chosen by it:

- `staged` — delivered ahead of the history entry that will publish it
  ([VTI-KEY-228](https://trustoverip.github.io/dtgwg-vti-spec/)). The holder loads it and
  **MAY** decrypt with it, and **MUST NOT** sign with it or name it as a sender key until
  [`vta/contexts/secrets/changed`](../changed/0.2/spec.md) tells it to switch.
- `active` — published and current.
- `retiring` — removed, or about to be removed, from the DID document. The holder keeps it
  to decrypt only, until `holdUntil`, and **MUST NOT** sign or encrypt with it. A key the
  DID document no longer lists is `retiring` only during its hold under
  [DID key-role conventions §8](../../../dids/_shared/0.6/CONVENTIONS.md#8-key-states): a
  `messaging` key of a holder of record, after the change that removed it, until its
  hold ends. It goes to the holder of record alone, for decryption only. A
  revoked key never does.

A withdrawn key has no `state` here because it is never released: one whose `KeyRecord`
`status` is `revoked`, one that has reached `retired` or `revoked` under
[DID key-role conventions §8](../../../dids/_shared/0.6/CONVENTIONS.md#8-key-states), or a
`retiring` key whose `holdUntil` has passed.

**`holdUntil`** — present exactly when `state` is `retiring`: the instant until which the
holder keeps the key, persisted rather than only in memory, because a sender holding a
cached document can still encrypt to it, and what it sent can still be waiting at a mediator. After it the holder **MUST** destroy the key.
It is the key's `holdUntil` under
[DID key-role conventions §8](../../../dids/_shared/0.6/CONVENTIONS.md#8-key-states).
Once the change that removes the key is published, it is the cache horizon of that change
plus the delivery wait defined there, which the recipient records when it publishes the change. Until then it is the key's
planned hold. While the DID document still lists the key, the holder keeps it past a
planned hold that has passed, because the removal can come later than planned. A holder
that gets a later `holdUntil` for a key it holds keeps the key until the later instant.
The later value can come from a newer bundle, or from the `retire` notice of
[`vta/contexts/secrets/changed`](../changed/0.2/spec.md). The recipient reads `holdUntil`
from its live record on every request (Conformance item 4).

**`keyId`** — the verification method the key backs, as an absolute DID URL under `did`.
Chosen by the DID document, which is what makes it usable: an inbound message names the
recipient key it was encrypted to by this identifier, so a consumer that installs key
material under a locally-invented name will hold the right key and fail to find it.

**`keyType`** — what the key is for: `ed25519` signs, `x25519` is a key-agreement key and
signs nothing, `p256` is an ECDSA key for ES256. `mldsa44`, `mldsa65` and `mldsa87` sign
(ML-DSA, FIPS 204); `mldsa65` is the parameter set Trust Spanning Protocol signs with.
`mlkem1024` is the ML-KEM-1024 key of the hybrid DIDComm envelope, and `mlkem768x25519` the
MLKEM768-X25519 key a party decapsulates Trust Spanning Protocol messages with
([`keys/_shared/0.5` §10](../../../../keys/_shared/0.5/CONVENTIONS.md)); both encapsulate and
never sign.

**`privateKeyMultibase`** — the private key itself, multibase-encoded (Base58BTC) over its
multicodec-prefixed bytes. The prefix identifies the key material, so a consumer decodes
by prefix rather than trusting position or ordering. The post-quantum keys are carried by
the codecs that name their private halves: the ML-DSA seeds (`0x131a`, `0x131b`, `0x131c`)
and ML-KEM-1024's decapsulation key (`0x1315`).

One key type has no such codec. An `mlkem768x25519` key's private half is a 32-byte seed
from which both its halves follow, and no registered multicodec names it
([`keys/_shared/0.5` §10.4](../../../../keys/_shared/0.5/CONVENTIONS.md)). Its
`privateKeyMultibase` is therefore the bare seed under base64url without padding — the
multibase prefix `u` — and `keyType` is the only statement of what it is. A recipient
**MUST** select such an entry by `keyType`, **MUST** refuse one whose decoded value is not
exactly 32 bytes, and **MUST NOT** decode it by prefix: a different base keeps a reader that
sniffs `z` prefixes from taking the seed for another algorithm's key.

## Request

The producer is the service operating the context; the recipient is the agent holding it.
The payload names one context and the key to seal the answer to, and carries nothing else —
see the top-level schema in [`payload.schema.json`](payload.schema.json).

### A service asks for the keys of the context it was provisioned with

```json
{
  "id": "urn:uuid:00000000-0000-4000-8000-000000000001",
  "type": "https://trusttasks.org/spec/vta/contexts/secrets/2.0#request",
  "issuer": "did:example:room-host",
  "recipient": "did:example:agent",
  "issuedAt": "2026-01-01T00:00:00Z",
  "threadId": "urn:uuid:00000000-0000-4000-8000-0000000000ff",
  "payload": {
    "id": "rooms/host-1",
    "sealingKey": "zvRYs5gCYBY6aPnxmxCP2bXPbnBSTJn3eVnrDz4k3a6sYJhZtr7QFWsY9H1gfRHZSbhad6QBU9KTu9FJKHwfGK2CFpF8A66VC8cDTLvTRSnY5ApeACrAAfD3WgC5odzHy5UF4yDbxbSEUfEBA13yahrZoQtsg1Nb6JKXwgyTvfQzU9K3bh62zS3vEXDY3kjAJ8jEKqjXAf1MQ1tQBBCWdxBckQXDujpPRHq2wgV9aVpTc6kJQSRj5fvm75YyzisLCRiE8ZpLnBXGeNWig9rPXs1ZeAQAmAqLbxXPYRCx15GTNseUnzXZJpXcqwEekAfvzU1Fnn3Hjr2hCzYh29XiARQoDnjLCZPiRd4gAF2Rc8aS1tHXivekjn8sypSnVTBsH7rDQy2w82C1WtuEvCaLpV7AMy7DHYNTLCzBccdi3PejsA6LqhXwygWiWtEnDTmXcehJuczAUY81EymDJD9HKePdePTGAo47fjvphNVbci74gtTL5m3rt9LdeEKkporcJ3Wm85V7on6ozj1cYbAcvQGyC9tRE9an9M2UaEUWtKkKRFLYvwydqALgE91A4uwtYUCsDH7o1pQTYXMEeu7yaoDbxP7PmNcebNwWLMtakQcni2e4y1dRRXm6Hq4RE1GYZm86H9sF1yfdjQLjNwyPqrNmcruCPzL5NccsnuEfZ657AiSdNBL8gymsW3xL9kz2KmVYMHGPDJqJUWDYMNtDVnQkLzrZAQtZ8ZurSc6phrgkU9J8w1pbPq7QJnMEEt9FEPBmxKSTDr3aqPqvNVGax2NqbJX9gudinbyd3AXXFes29gZTu99z1XVsu1rWqQCCsX7VobmzZA4JBSerLFL5APp6zPGaABxgdjoWm4SETUyMnyNmBbDfy9Wy38xcLW2FnAVv46T37YU8YPUM916pkCRe6PEFqzLsz4NUNdm8axczcmimbADTY35fzas3WQufXJqNpAr1DV4AQHnJhe7GzDfHnxUpR6e1jFBu7McecVj2N9oWohm1bpzZwuYEsPHknnE82JebQe7XT4NQnedQRisUNnCe4GXYADgBr3FcRa4qpuqBWrG6XJXq4V8f86uLrzSb8eysbsLP2YPeEBexbdQKG3YtrUhCUJQ7s1egTHJ4vuRvxS5Jwn74RAjdLRZb7KZrjV2Z5fS9qfJAbKqYb9XYvSUMRoJD1xJYVc9dZdoCQ7rK4MgyzyLCwCCNzbXHbTS5paPd19TohRbGzHWbBZxon6C4ihdxSV1rT68y6G8bjkoK23TamccGwDMVLtZWVC3LvASZ3MSLNVNVjq9Go8bhPVyaEiGPnZD6mwbfPQxyHKWaeCyCs41WhQHkH5MoKeUSL9M1hFxA2n6oC7mtsBe3AvQNAYHVDMXsfoPS6xmfDz62k4P9G1e66SLd76tFyRZ66APBR2ZPipv18DKXkKtZycEgXU2U7tsCkGYedNDyitseB2dM2bfFa8wJjep3Du714snwGZuw2xjukpTXHGDAZheEp4bNxU5ovT81TrmKh7vyWnmePEYurqh7ga3Gp5AzP8ZKy8DxVSJtTqXVq6rS3iTPSCh5WbEgxmMzCFho4ZQWtg5qDkwhXWDCf9tpWRdMXV6kx2xAjFEYSqewb31f6jZz8q1K4NmVmDZoAKJ9mgPccfJzMkRaGx28uMWEnu77UiHQ5YxxofSBuFNdVBXH3s6sF4BchY9CAkzzAdcDJaEv1FConNSpTXwPGtPvzYCCCHHDZBq7rx4K56cptv6fqPgQAek534MAipaS11LnCA55vYTT6cRqn38TfUko8QNpUHxqrM4sbTbhnCytWpEDUomGeTtrVwK1zikLfv27gdSYvYU8WTe7CB3EiYrfG9DZpdhFMbSJzpqh9QANtyJLfypcjsFGV8AkEc7zJFdSNJx9ihxQCS6XpGuQaE5cbiQQ3T4KCwumfndzDn9oHXmhGM1yZ1JvpSeYGRiTRCKs5Xy4sJSibTMqjifcsige4CodkiKxMyyr8KnseJ619tn3s7XF3TctBrSwkN9rCpuot33VxqTgNWWy5NB1tJdXnJjVQ13rQT6DPit6un6neztAKwhb4mkz1qjw5AVBaJW6vYYovQuV1LXaJS1nCGxgs41X59Q6TheEkGYm7raGRCWSEdoDmN"
  }
}
```

## Response

The producer of the response is the recipient of the request. The payload is the sub-schema
reachable via `$anchor: "response"` in [`payload.schema.json`](payload.schema.json): `did`,
`bundleVersion` and `bundleDigest` in the clear, and `sealedSecrets`, whose cleartext is a
`ContextSecretsPayload` of `did`, `bundleVersion` and `secrets` as an array of
`{ keyId, keyType, privateKeyMultibase, state, holdUntil? }`. Failures use
`trust-task-error` rather than a `#response` document.

`secrets` **MAY** be empty. A context whose DID has no releasable key material is not a
failure, and a consumer that reports an empty array as an error will misreport a context
that is simply not provisioned yet. A producer that
holds keys tests an empty array as any other bundle ([An incomplete bundle](#an-incomplete-bundle)),
and it is not the answer while a change of the DID's keys keeps back a key the producer should
have (Conformance item 8). The distinguishable cases are: no such
context within the producer's entitlement (`notFound`), a context with no DID whose keys
may be used (`failedPrecondition`), a context whose material exists but is withheld
(`notReleasable`), and a context that has none (an empty array). A producer
not entitled to the id it named is refused for *that* reason rather than told the context
does not exist; a consumer **MUST** check entitlement before existence, so that `notFound`
distinguishes nothing for a producer who was never going to be told either way. An empty
array is still sealed.

A consumer **MUST** check every `keyId` is a verification method of `did` before
installing anything, and **MUST** discard an entry that is not. Together with the
public-key check of producer item 6, this keeps a recipient's storage-side naming mistake,
or a response that is not the recipient's, from being installed as though the DID document
had said it.

### A bundle to the holder of record during a change

The holder has been sent a `deliver` notice; the new key-agreement key is staged beside the
active one. The armor is abbreviated.

```json
{
  "id": "urn:uuid:00000000-0000-4000-8000-000000000002",
  "type": "https://trusttasks.org/spec/vta/contexts/secrets/2.0#response",
  "issuer": "did:example:agent",
  "recipient": "did:example:room-host",
  "issuedAt": "2026-01-01T00:00:01Z",
  "threadId": "urn:uuid:00000000-0000-4000-8000-0000000000ff",
  "payload": {
    "did": "did:webvh:QmExample:example.com:rooms:host-1",
    "bundleVersion": 7,
    "bundleDigest": "3f1c1b0e5a8f2d4c6b7a9e0d1c2b3a4f5e6d7c8b9a0f1e2d3c4b5a6978877665",
    "sealedSecrets": "-----BEGIN VTA SEALED BUNDLE-----\nBundle-Id: 9b2e…\nDigest-Algo: sha-256\nChunk: 0/1\n\nQ29udGV4dFNlY3JldHNQYXlsb2FkQ2lwaGVydGV4dENvbnRleHRTZWNyZXRzUGF5\n=Q1JD\n-----END VTA SEALED BUNDLE-----"
  }
}
```

The cleartext the holder opens from it:

```json
{
  "did": "did:webvh:QmExample:example.com:rooms:host-1",
  "bundleVersion": 7,
  "secrets": [
    {
      "keyId": "did:webvh:QmExample:example.com:rooms:host-1#key-0",
      "keyType": "ed25519",
      "privateKeyMultibase": "z3u2en7t5LR2WtQH5PfFqMqtVcSdd7ELrcFtnP63HKq4KLg",
      "state": "active"
    },
    {
      "keyId": "did:webvh:QmExample:example.com:rooms:host-1#key-1",
      "keyType": "x25519",
      "privateKeyMultibase": "z3wei82HkeQBoBJXbtEbnH3ohvHYqRJmDwtjEZ7Bn5UWMwZ",
      "state": "active"
    },
    {
      "keyId": "did:webvh:QmExample:example.com:rooms:host-1#z6LSkCqExample",
      "keyType": "x25519",
      "privateKeyMultibase": "z3wei82HkeQBoBJXbtEbnH3ohvHYqRJmDwtjEZ7Bn5UWMxA",
      "state": "staged"
    }
  ]
}
```

### A bundle after a switch of the signing key

The recipient has published a new signing key beside `#key-0` and sent the `switch` notice, which
names the new key in `switch`. The DID's document still lists `#key-0`. The cleartext of the bundle
fetched after the notice does not carry it:

```json
{
  "did": "did:webvh:QmExample:example.com:rooms:host-1",
  "bundleVersion": 9,
  "secrets": [
    {
      "keyId": "did:webvh:QmExample:example.com:rooms:host-1#z6MkOperationalExample",
      "keyType": "ed25519",
      "privateKeyMultibase": "z3u2RhErZEGEPQoX72wwNiAQiFxJjUEx7pmQ6djbr6Lbzgyt",
      "state": "active"
    },
    {
      "keyId": "did:webvh:QmExample:example.com:rooms:host-1#key-1",
      "keyType": "x25519",
      "privateKeyMultibase": "z3wei82HkeQBoBJXbtEbnH3ohvHYqRJmDwtjEZ7Bn5UWMwZ",
      "state": "active"
    }
  ]
}
```

The bundle is not incomplete: the notice replaces `#key-0`, one signing key is missing for one new
one, and the bundle carries the new key, which is in the document. The holder destroys `#key-0`, signs
with the new key and answers `switched`. The recipient then removes `#key-0` from the document. Had the
bundle also lacked `#key-1`, it would be incomplete, and the holder would keep both old keys and ask
again.

### Refused: every key of the DID has been revoked

The DID's keys were revoked for compromise and the identity has no replacement at this
recipient. Nothing is sealed or returned. The error is signed, so the holder may act on it
(producer item 9).

```json
{
  "id": "urn:uuid:00000000-0000-4000-8000-000000000003",
  "type": "https://trusttasks.org/spec/trust-task-error/0.6#response",
  "issuer": "did:example:agent",
  "recipient": "did:example:room-host",
  "issuedAt": "2026-01-01T00:00:01Z",
  "threadId": "urn:uuid:00000000-0000-4000-8000-0000000000ff",
  "payload": {
    "code": "vta/contexts/secrets:failedPrecondition",
    "inResponseTo": {
      "typeUri": "https://trusttasks.org/spec/vta/contexts/secrets/2.0#request",
      "id": "urn:uuid:00000000-0000-4000-8000-000000000001"
    },
    "message": "Every key of this context's DID is withdrawn; none can be released.",
    "retryable": false
  }
}
```

## Security & Privacy

### Data carried

The request carries a context id and a public key made for this request alone. A producer
**MUST NOT** put key material, credentials or personal data in it; there is no free-form
member for it to appear in, and `ext` is not one. `sealingKey` says nothing about the
producer beyond this request: it is fresh, unpublished, and links the request to no other.

The response carries **private keys, sealed**, which is the whole of this task's risk.
Whoever opens the seal can act as the context's DID until the keys are rotated. What the
seal protects, and what it does not:

- **It protects the keys from everything but the producer.** They are readable only with
  the decapsulation key of `sealingKey`, which never left the producer. Whatever transport
  carried the response, and whatever relayed, terminated, logged, cached or recorded it —
  a response store, a duplicate-execution record, a mediator's queue, a diagnostic dump —
  holds ciphertext. That is the difference from 1.1, where the same document was a
  plaintext copy of the DID's authority wherever it was kept.
- **It does not hide the metadata.** `did`, `bundleVersion`, `bundleDigest`, the length of
  `sealedSecrets` (which tracks how many keys of which types were released, and so whether
  a change is under way, and whether the bundle is empty), the parties, `threadId` and the
  timing stay in the clear. `bundleDigest` reveals nothing of a non-empty key set, but over
  an empty one it is the constant digest of `[]`. A channel confidential end to end between
  the two parties hides all of this from intermediaries, and a recipient **SHOULD** prefer
  one; it is no longer what protects the keys, so a recipient **MAY** serve this version
  over a binding that is confidential only hop by hop. On such a binding an intermediary
  can drop or replace an unsigned error, which is why producer item 9 acts on
  `failedPrecondition` only when its proof verifies.
- **It does not replace the authorization check.** A seal to an unauthorised producer's
  key is a release to that producer. The check in [Authorization](#authorization), and the
  proof that binds `sealingKey` to the entitled producer, decide who receives the keys; the
  seal only decides that nobody else does.

A recipient **MUST NOT** log, cache or audit the cleartext, and a producer holds it no
longer than it takes to install the keys (producer item 8). The smallest response that
answers the task is the keys of the named context's DID only. A recipient **MUST NOT**
include key material belonging to another context or to another DID, however convenient it
would be for a caller that operates several.

### Post-quantum posture

The seal is post-quantum: sealed transfer version 3 is ML-KEM-1024 with HKDF-SHA384 and
AES-256-GCM, the NSA CNSA 2.0 parameter sets throughout, so a response recorded today is
not opened by a future quantum adversary. That matters most for the key-agreement keys a
bundle carries: a private key-agreement key opens everything ever encrypted to it, so a
bundle opened years from now discloses years of traffic. It also settles, for this task,
the gap [`keys/export-secret/0.6`](../../../../keys/export-secret/0.6/spec.md) records for
post-quantum keys released over classical channels: the channel no longer matters to the
keys, and the seal is security category 5, stronger than the category 3 key establishment
of the Trust Spanning Protocol channel that task accepts.

Three things remain classical unless the parties choose otherwise, and this version says
which each is:

- **The request's proof.** It binds `sealingKey`; an adversary who can forge it can
  substitute a key of its own and receive the keys. So a producer whose DID document lists
  an ML-DSA authentication key **MUST** sign with it (Conformance item 1), and one that has
  none is as safe as its classical signature for as long as that holds — an attack that
  must succeed while the request is in flight, not one that can be mounted against a
  recording.
- **The response's proof.** It anchors the bundle (`PinnedOnly`). An adversary who can
  forge it can seal keys of its choosing to `sealingKey`, which is public; it cannot read
  the real keys, but it can make the producer operate with keys the adversary knows. A
  holder that already runs a DID would install keys that do not match its document. But a
  producer at cold start, told a DID of the adversary's choosing, would operate as an
  identity the adversary controls, and everything sent to it, or signed by it, would be
  the adversary's. That is disclosure, not denial of service. So a recipient whose DID
  document lists an ML-DSA authentication key **MUST** make the response's proof with it
  (Conformance item 10), a producer **MUST** refuse a classical-only proof from such a
  recipient (producer item 4), and **MUST** check the `did` against the one it expects and
  every `active` key against the resolved document (producer item 6). What remains is a
  producer with no expected DID talking to a recipient with no ML-DSA key: its first
  bundle is as safe as the recipient's classical signature.
- **The keys themselves.** A bundle carrying `ed25519`, `x25519` or `p256` keys carries
  classical keys under a post-quantum seal; the seal protects their confidentiality in
  transit and at rest, not what a quantum adversary can do with the public halves the DID
  document publishes.

### A revocation the holder does not learn of

A producer keeps a key that a bundle lacks until something proves that it is withdrawn. So a
producer that missed the `revoke` notice and cannot resolve the DID's document, or is served one
from before the revocation, goes on using a revoked key, although the bundle no longer carries it.
It reports the missing key each time it asks, and its operator can confirm the withdrawal. Others
stop accepting the key as soon as they have the new document. A recipient **SHOULD** repeat a
`revoke` notice until it is answered.

### Correlation

The recipient necessarily learns which context a service is operating and when it started
or restarted, since a fetch is what a cold start looks like. That is unavoidable and
unobjectionable: the recipient is the party that provisioned the context.

To an observer or intermediary, the request and response are correlatable to each other by
`threadId`, and a sequence of them is correlatable to one service by the `issuer` and the
`did` the response names. Neither identifier can be varied here — the `issuer` is the
entitlement, so a producer that varied it would not be authorised. `bundleDigest` and
`bundleVersion` correlate the documents that name the same bundle, including
`vta/contexts/secrets/adopted`. `sealingKey` correlates nothing: it is fresh per request.
What a producer can vary is *timing*: a service that fetches on every restart publishes its
restart pattern to anyone watching the channel, and one that fetches once and holds does
not.

### Retention

The consumer keeps the key material for as long as it operates as the DID — that is the
purpose, and `retention.class: durable` says so. Durable custody of a secret carries the
obligations the recipient's own key storage carries: at rest protection, no plaintext
copies outside it, and destruction when the service is decommissioned, when a `retiring`
key's `holdUntil` passes, when a newer bundle shows a key to be withdrawn (producer item 7),
or when the keys are rotated. A consumer that no longer operates the context **MUST**
destroy what it holds rather than keep it against a future need. The decapsulation key of
`sealingKey` is not part of that custody: it is destroyed once the bundle is opened
(producer item 1), so a retained response opens for nobody.

The recipient **SHOULD** retain the request and response documents as the record of what
was released to whom and when. In this version it **MAY** retain them whole — the response
holds no usable secret once the producer has destroyed its decapsulation key — and the
duplicate-execution record **MAY** hold the original response, which it returns to a
duplicate only as [Retries](#retries) allows. That record is the reason
`proofRequirement.response` is REQUIRED, and it is what makes a later rotation decision
reviewable. It holds no cleartext, and a recipient keeps none.

### Consent/purpose

The purpose is operating the named context's DID. Key material obtained here **MUST NOT**
be reused to act as that DID outside that purpose, and **MUST NOT** be re-disclosed — a
consumer that has opened a bundle is not thereby a source of it for anything else. This
is descriptive: per [SPEC §7.3 item 13](/SPEC.md#73-specification-requirements) a
specification **MUST NOT** declare that consent, approval or a step-up is required, and
whether a recipient demands any of those before releasing is its policy.
