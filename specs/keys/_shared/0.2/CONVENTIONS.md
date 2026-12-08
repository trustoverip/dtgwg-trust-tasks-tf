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

This component is `0.2`. It differs from `0.1` in §6 and in the shared
`KeyRecord`, which gains `owner`. A specification adopts it by publishing a
new version of itself that pins `_shared/0.2`
([SPEC.md §6.6](/SPEC.md#66-shared-schema-components) item 3); specifications
still pinned to `0.1` are unchanged by it.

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

