---
slug: keys/sign-http-message
version: "0.1"
title: "Keys — Sign HTTP Message"
summary: "A producer obtains an HTTP Message Signature (RFC 9421) from a key the custodian holds, with the custodian building and constraining the signature base itself, so the key never leaves and the custodian signs nothing but HTTP message signatures."
status: draft
targetFrameworkVersion: "0.6.0"
category: key-management
keywords:
  - keys
  - signing
  - http-message-signatures
  - rfc9421
  - web-bot-auth
  - custody
parties:
  - role: Producer (the party sending or answering the HTTP message)
    requirement: REQUIRED
    member: issuer
  - role: Key custodian
    requirement: REQUIRED
    member: recipient
proofRequirement:
  request: REQUIRED
  response: RECOMMENDED
  rationale: >-
    The request asks a custodian to exercise a private key on the producer's say-so, and the
    signature it obtains authenticates an HTTP message as the key's holder to a server that
    never saw the exchange. Where the transport does not already authenticate the producer, the
    proof is the only thing standing between the key and anyone who can reach the custodian.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: >-
    Signing acts with the key holder's authority. A request that cannot be placed in an
    acceptance window could be re-presented to obtain a fresh signature — with a new `created`
    — over the same components long after the producer stopped being entitled to one.
sideEffects:
  level: none
  rationale: >-
    No stored state changes. The custodian reads a key record, builds the signature base,
    signs it and returns the signature. Each request yields a signature with a new `created`,
    so the operation is not repeatable-without-consequence in the way a read is — but nothing
    at the custodian moves.
exposure:
  discloses: none
  ingests: metadata
  actsAsSubject: true
  rationale: >-
    The custodian exercises the named key's private half, producing a signature that verifies
    as that key's identity. Nothing is disclosed to the producer beyond the signature and the
    base it covers. What the request carries in is the covered components' values — the
    method, the origin and path, chosen header values and a digest of the content — never the
    content itself. Header values can be personal (an `authorization` value, a cookie), which is
    why the custodian is told not to keep them.
retention:
  class: transient
  rationale: >-
    Nothing about the request needs to survive the exchange except whatever audit line the
    deployment keeps, which this specification limits to identifiers, the covered origin and a
    digest of the signature base — not the component values.
errorCodes:
  - code: keys:notFound
    meaning: No key this producer may act on carries the named `keyId` in the namespace the request names, or the custodian's policy does not let this producer sign this message with it. See [category conventions](../../_shared/0.2/CONVENTIONS.md#1-family-error-codes).
    retryable: false
  - code: keys:invalidArgument
    meaning: A payload member is well-formed against the schema but unusable for this request — `keyOwner` beside a DID URL `keyId`, or a `lifetime` above the custodian's maximum. See [category conventions](../../_shared/0.2/CONVENTIONS.md#1-family-error-codes).
    retryable: false
  - code: keys/sign-http-message:failedPrecondition
    meaning: The named key exists but its `status` is not `active`, or the custodian has bound it to another signing protocol, so it cannot sign here.
    retryable: false
  - code: keys/sign-http-message:keyTypeUnsupported
    meaning: The named key's `keyType` has no HTTP Signature algorithm in this specification's table, or one the custodian does not implement — an `x25519` key always, and the ML-DSA key types, which the HTTP Signature Algorithms registry does not yet name.
    retryable: false
  - code: keys/sign-http-message:componentInvalid
    meaning: A covered component cannot be signed as given — an unknown derived component, a parameter its component does not allow or one incompatible with another, `req` in a request, a request-only derived component without `req` in a response, a duplicate identifier, or a value that is not the component's canonical form. `details.index` names the component (from zero).
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      required: [index]
      properties:
        index:
          type: integer
          minimum: 0
  - code: keys/sign-http-message:originNotCovered
    meaning: No covered component is `@authority` or `@target-uri`, so the signature would name no origin.
    retryable: false
knownImplementations:
  - https://github.com/OpenVTC/verifiable-trust-infrastructure
related:
  - keys/sign
  - keys/sign-jws
  - keys/sign-sshsig
  - keys/show
---

## Abstract

The **Keys — Sign HTTP Message** Trust Task lets a *producer* obtain an [HTTP Message Signature](https://www.rfc-editor.org/rfc/rfc9421) from a key held by a *key custodian*. The producer sends the components the signature is to cover — each one's identifier and its canonicalised value — and the few signature parameters it may choose; the custodian checks every component, sets the time and the algorithm itself, builds the signature base, signs it, and returns the `Signature-Input` and `Signature` field members ready to add to the message.

HTTP Message Signatures is how a client proves to a server which key stands behind a request — an agent identifying itself to the sites it fetches ([Web Bot Auth](https://datatracker.ietf.org/doc/draft-meunier-web-bot-auth-architecture/)), a webhook sender to its receiver, a client to an API that authenticates by key rather than by bearer token, a server signing its responses. The key that makes those signatures is exactly the kind a custodian holds so that a compromised client cannot carry it away.

Three properties follow, and they are the reason this is a task of its own rather than a use of [`keys/sign`](../../sign/0.3/spec.md):

- **The private key never leaves the custodian.** A client that would otherwise hold the key to sign its requests can sign without it, so a compromised client signs while its entitlement lasts but keeps no key.
- **The custodian is not a general signing oracle.** It signs only signature bases it has built, so a signature obtained here verifies as an HTTP message signature and as nothing else. A custodian that frames `keys/sign` payloads under a signing domain of its own cannot produce one through `keys/sign` at all, and should not: a signature base is ASCII text a verifier rebuilds from the message, so it cannot carry a frame.
- **The custodian knows what it is signing.** It sees which origin the message is for, which method and path, and which header values; it can refuse an origin a key was not provisioned for, and it writes an audit line that says where a signature was meant to be used. The content is covered by its digest (`Content-Digest`, [RFC 9530](https://www.rfc-editor.org/rfc/rfc9530)), which the custodian checks for shape and never needs the content to produce.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.6.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **producer** **MUST**:

1. Emit a *Trust Task document* whose `type` is `https://trusttasks.org/spec/keys/sign-http-message/0.1`, with itself as `issuer` and the custodian as `recipient`.
2. Supply each covered component's value already canonicalised, exactly as RFC 9421 §2.1 (an HTTP field) or §2.2 (a derived component) defines it for the message the producer will send. The custodian never sees the message and cannot canonicalise it.
3. Cover the message content, when the message has any, by computing its `Content-Digest` ([RFC 9530](https://www.rfc-editor.org/rfc/rfc9530)) with `sha-256` or `sha-512`, adding that field to the message, and covering `content-digest`. A signature that covers no digest says nothing about the content.
4. Add the returned `signatureInput` and `signature` to the message's `Signature-Input` and `Signature` fields unchanged (joining them with `, ` to any members the fields already hold) and send the message whose components it described.

A producer **SHOULD** verify the returned signature over the returned `signatureBase` against the key's public half (from [`keys/show`](../../show/0.2/spec.md) or the key holder's DID document) before sending the message, and **SHOULD** cover `@method` and `@path` (or `@target-uri`) in a request.

A conforming **consumer** (the key custodian) **MUST**:

1. Validate the document per [SPEC §7.2](/SPEC.md#72-consumer-requirements).
2. Refuse with `permissionDenied` ([SPEC.md §8.3](/SPEC.md#83-standard-error-codes)) only a producer that may not obtain HTTP message signatures at all, a decision made before any key is looked up. See [Authorization](#authorization).
3. Resolve `keyId` in the namespace [category conventions §6.3](../../_shared/0.2/CONVENTIONS.md#63-naming-a-key-in-a-request) names: the producer's own, or `keyOwner`'s where it is present. Decide, from its own policy, whether **this producer may sign this message with this key**. Refuse with `keys:notFound`, indistinguishably, a `keyId` the named namespace does not hold and one it holds that this producer may not act on: the same code, the same message, and no difference in timing a custodian can avoid ([category conventions §6.4](../../_shared/0.2/CONVENTIONS.md#64-answering-a-name-the-producer-may-not-reach)). Refuse a key whose `status` is not `active` with `keys/sign-http-message:failedPrecondition`.
4. Choose the algorithm from the key's `keyType` alone, by [the table below](#choosing-the-algorithm), and refuse with `keys/sign-http-message:keyTypeUnsupported` a key type the table does not list or the custodian does not implement.
5. Check every covered component as [Covered components](#covered-components) requires, and refuse the first that fails with `keys/sign-http-message:componentInvalid`, naming it in `details.index`. Refuse with `keys/sign-http-message:originNotCovered` a request that covers neither `@authority` nor `@target-uri`.
6. Write the signature parameters itself, as [Signature parameters](#signature-parameters) says, build the signature base **itself**, exactly as in [The signature base](#the-signature-base), and sign that. It **MUST NOT** sign any byte string other than a signature base it has built, and **MUST NOT** prefix, frame or otherwise transform it — a signature over anything else does not verify as an HTTP message signature.
7. Return the `Signature-Input` and `Signature` members, the signature base and the parameters it chose under the `#response` variant, and **never** the private key or any encoding of it.

### Choosing the algorithm

| `keyType` | `alg` | Signature |
|---|---|---|
| `ed25519` | `ed25519` | Ed25519 over the signature base, no prehash: the 64-octet `R \|\| S` of [RFC 8032 §5.1.6](https://www.rfc-editor.org/rfc/rfc8032#section-5.1.6) ([RFC 9421 §3.3.6](https://www.rfc-editor.org/rfc/rfc9421#section-3.3.6)) |
| `p256` | `ecdsa-p256-sha256` | ECDSA P-256 over the SHA-256 of the signature base, as the 64-octet `r \|\| s`, each zero-padded to 32 octets — never DER ([RFC 9421 §3.3.4](https://www.rfc-editor.org/rfc/rfc9421#section-3.3.4)) |
| `mldsa44`, `mldsa65`, `mldsa87` | — | The HTTP Signature Algorithms registry names no ML-DSA algorithm: `keys/sign-http-message:keyTypeUnsupported`, until one is registered and a later version of this specification adds its row |
| `x25519` | — | A key-agreement key signs nothing: always `keys/sign-http-message:keyTypeUnsupported` |

The producer cannot name an algorithm, for the reason [`keys/sign-jws`](../../sign-jws/0.3/spec.md#choosing-alg) gives: a key has one algorithm and the custodian knows it, and a producer-named one is how algorithm substitution begins ([RFC 9421 §7.3.6](https://www.rfc-editor.org/rfc/rfc9421#section-7.3.6)). The custodian always writes the `alg` parameter, so a verifier that checks it rejects the signature under any other algorithm. The registry's RSA and HMAC algorithms have no row because no custodian-held `keyType` performs them.

### Covered components

Each element of `components` names a component and carries its canonicalised value. The schema already refuses a line break, a control character, a non-ASCII character, leading or trailing whitespace, an uppercase field name and a parameter RFC 9421 does not define. The custodian checks, in this order, and refuses the first failure with `componentInvalid`:

1. **The name.** A name beginning `@` is one of the derived components of [RFC 9421 §2.2](https://www.rfc-editor.org/rfc/rfc9421#section-2.2): `@method`, `@target-uri`, `@authority`, `@scheme`, `@request-target`, `@path`, `@query`, `@query-param` or `@status`. Any other — `@signature-params` included — is refused.
2. **The message type.** When `messageType` is `request`: `@status` and the `req` parameter are refused. When it is `response`: every derived component except `@status` is refused unless it carries `req`, since it describes a request ([RFC 9421 §2.2](https://www.rfc-editor.org/rfc/rfc9421#section-2.2), [§2.4](https://www.rfc-editor.org/rfc/rfc9421#section-2.4)), and `@status` with `req` is refused.
3. **The parameters.** `name` is REQUIRED with `@query-param` and refused anywhere else. `key`, `sf`, `bs` and `tr` are refused on a derived component. `bs` is refused beside `sf` or `key` ([RFC 9421 §2.1.3](https://www.rfc-editor.org/rfc/rfc9421#section-2.1.3)).
4. **Uniqueness.** A component whose identifier — name and parameters — repeats an earlier one is refused ([RFC 9421 §2.5](https://www.rfc-editor.org/rfc/rfc9421#section-2.5) step 2.1).
5. **The value.** A derived component's value contains no HTAB. Beyond that, the custodian checks the forms it can check without the message:
   - `@method`: a non-empty HTTP token.
   - `@scheme`: a lowercase URI scheme.
   - `@authority`: a non-empty lowercase `host[:port]` — no userinfo, path, query or fragment.
   - `@target-uri`: an absolute URI with a scheme and an authority, whose scheme and host are lowercase.
   - `@path`: begins `/`. `@query`: begins `?`. `@request-target`: non-empty.
   - `@query-param`: no `&`, `=` or `#` in the value, as RFC 9421 §2.2.8 encodes it.
   - `@status`: three digits.
   - `content-digest` and `repr-digest` ([RFC 9530](https://www.rfc-editor.org/rfc/rfc9530)): without `key`, `sf` or `bs`, a Dictionary of one or more `sha-256=:…:` and `sha-512=:…:` members whose Byte Sequences decode to 32 and 64 octets; with `key` (which MUST then be `sha-256` or `sha-512`), that one Byte Sequence; never with `bs`. An algorithm RFC 9530 marks insecure or deprecated, or any other, is refused. This is the only check on content: the custodian signs that the message carries this digest, not that the digest is of any particular content.

   Every other HTTP field's value is the producer's, and the custodian signs it as given. It cannot rebuild a field from a message it never sees; what it guarantees is that each value occupies exactly its own line of the base.

The `@authority` or `@target-uri` rule is the custodian's audience check (see [Authorization](#authorization)): every signature this task makes names the origin it was made for, so a signature captured from one origin's traffic does not verify as a request to another, and a custodian can restrict a key to origins. In a response it is the request's origin (`;req`).

### Signature parameters

The custodian writes the `@signature-params` inner list's parameters in this order, and no others:

| Parameter | Value |
|---|---|
| `created` | The custodian's current time, as a UNIX timestamp in whole seconds. The producer cannot set it. |
| `expires` | `created` plus `lifetime`. A custodian **MAY** refuse with `keys:invalidArgument` a `lifetime` above its own maximum, which **SHOULD** be no more than 300 seconds for a key that signs requests. |
| `nonce` | The request's `nonce`, when present. |
| `alg` | The algorithm from [the table](#choosing-the-algorithm). |
| `keyid` | The request's `keyid` when present; otherwise the key's DID URL — the `keyId` itself when it is a DID URL, or the `did:key` DID URL of the key's public half. |
| `tag` | The request's `tag`, when present. |

Every String parameter is serialised as an sf-string. The schema admits no `"` or `\` in one, so none needs escaping.

### The signature base

The custodian builds the signature base as [RFC 9421 §2.5](https://www.rfc-editor.org/rfc/rfc9421#section-2.5) defines, from the request alone:

1. For each covered component in order: the component identifier — the name as an sf-string (`"@method"`, `"content-digest"`), followed by its parameters in the order `name`, `key`, `sf`, `bs`, `req`, `tr`, each as `;name="…"`, `;key="…"` or a bare `;sf` — then `: `, the value, and a line feed (`0x0A`).
2. Then `"@signature-params": ` followed by the inner list of the same identifiers, space-separated in parentheses, and the parameters above as `;created=…;expires=…;alg="…";keyid="…"`. No line feed follows it.

The `Signature-Input` member is `<label>=` followed by that inner list and parameters, byte for byte; the `Signature` member is `<label>=:` followed by the signature in base64 (with padding, [RFC 8941 §3.3.5](https://www.rfc-editor.org/rfc/rfc8941#section-3.3.5)) and `:`.

A custodian **SHOULD** refuse with `keys:invalidArgument` a request whose signature base would exceed 16,384 octets.

### Audit

A custodian **SHOULD** record each request — producer, key, algorithm, the covered component *names*, the covered origin (`@authority`, or the authority of `@target-uri`), `tag`, `created` and the SHA-256 digest of the signature base — and **MUST NOT** write other component values into it. A header such as `authorization` or `cookie` may be a secret, and is the producer's to keep; the digest is enough to match a signature seen later to the request that produced it.

## Authorization

The authority is **standing over the key's scope**: the custodian has recorded this producer as entitled to act on the scope the key belongs to, and the key is one the producer may name. A producer with no standing to use this task is refused with the framework's `permissionDenied`; one that has it, but not over the key the request names, receives the `keys:notFound` of [Conformance](#conformance) item 3.

Where that entitlement is expressed as a device capability, the registered value is **`signHttpMessage`** — see `Capability` in [`device/_shared`](../../../device/_shared/0.2/device-binding.schema.json). It is deliberately narrower than `sign`, and a custodian **MUST NOT** require `sign` for this task. Granting `signHttpMessage` confers no other capability. Whether `sign` also authorizes it follows the rule [`keys/sign-jws`](../../sign-jws/0.3/spec.md#authorization) gives: a custodian that frames `keys/sign` payloads under its own signing domain **SHOULD NOT** accept `sign` here, since doing so would widen every `sign` grant into a capability the framing was introduced to withhold.

Entitlement is necessary and not sufficient. A custodian **MAY** further restrict, refusing what its policy does not allow with `keys:notFound`:

- **the origin** — the hosts a key may sign messages for, matched against the covered `@authority` or `@target-uri`. This is the restriction that makes a delegated key survivable: a compromised producer can sign messages to the origins it was given, and to nothing else;
- **the tag** — a key provisioned for one profile (`web-bot-auth`) need sign under no other;
- **the message type** — a client's key need sign no responses;
- **the rate** — a quota per key bounds what a compromised producer can obtain before its entitlement is withdrawn.

None of these is something the producer can satisfy by presenting more identity: verifying the `issuer`, the transport identity or the `proof` establishes *who* asked ([SPEC §7.2 item 10](/SPEC.md#72-consumer-requirements)), never that they may.

## Definitions

* **Producer.** The party requesting the signature; identified by `issuer`. The client sending the request, or the server sending the response.
* **Key custodian.** The party holding the private key and performing the signing; identified by `recipient`.
* **Covered component.** A part of the HTTP message the signature covers, named by a component identifier (RFC 9421 §2).
* **Signature base.** The ASCII text a signer signs and a verifier rebuilds from the message (RFC 9421 §2.5).
* **`keyId`.** The key to sign with, as described by [`keys/show`](../../show/0.2/spec.md). Its type decides the algorithm.
* **`keyid`.** The signature parameter that tells a verifier which key to check with — the key's DID URL unless the request names another.

## Request

The producer sends the request to the custodian; its payload validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### Signing a request with an Ed25519 key

The message is RFC 9421's own test request (Appendix B.2) — `POST /foo?param=Value&Pet=dog` to `example.com`, with the JSON content `{"hello": "world"}` and its `Content-Digest` — and the key is RFC 9421's `test-key-ed25519` (Appendix B.1.4), named by its `did:key`.

```json
{
  "id": "urn:uuid:0d6f1f5e-6a0a-4c58-9a2b-2e0c4e9b9a11",
  "type": "https://trusttasks.org/spec/keys/sign-http-message/0.1",
  "issuer": "did:example:agent",
  "recipient": "did:example:custodian",
  "issuedAt": "2021-04-20T02:07:53Z",
  "payload": {
    "keyId": "did:key:z6Mkh4LmfP1ev9MNPGr7JbEbtD6BD4fsu1duEj83PMCs3xHG#z6Mkh4LmfP1ev9MNPGr7JbEbtD6BD4fsu1duEj83PMCs3xHG",
    "messageType": "request",
    "components": [
      { "component": "@method", "value": "POST" },
      { "component": "@authority", "value": "example.com" },
      { "component": "@path", "value": "/foo" },
      { "component": "content-type", "value": "application/json" },
      {
        "component": "content-digest",
        "value": "sha-512=:WZDPaVn/7XgHaAy8pmojAkGWoRx2UFChF41A2svX+TaPm+AbwAgBWnrIiYllu7BNNyealdVLvRwEmTHWXvJwew==:"
      }
    ],
    "lifetime": 300
  }
}
```

## Response

The custodian answers with the two field members, the signature base and the times it wrote (as RFC 3339 instants; the parameters in `signatureInput` carry the same instants as UNIX timestamps, as RFC 9421 §2.3 defines them); the payload validates against the sub-schema reachable via `$anchor: "response"`. Failures use `trust-task-error` ([SPEC §8](/SPEC.md#8-error-responses)), not the `#response` variant.

### The signature over the request

```json
{
  "id": "urn:uuid:0d6f1f5e-6a0a-4c58-9a2b-2e0c4e9b9a12",
  "type": "https://trusttasks.org/spec/keys/sign-http-message/0.1#response",
  "threadId": "urn:uuid:0d6f1f5e-6a0a-4c58-9a2b-2e0c4e9b9a11",
  "issuer": "did:example:custodian",
  "recipient": "did:example:agent",
  "issuedAt": "2021-04-20T02:07:53Z",
  "payload": {
    "keyId": "did:key:z6Mkh4LmfP1ev9MNPGr7JbEbtD6BD4fsu1duEj83PMCs3xHG#z6Mkh4LmfP1ev9MNPGr7JbEbtD6BD4fsu1duEj83PMCs3xHG",
    "algorithm": "ed25519",
    "label": "sig1",
    "signatureInput": "sig1=(\"@method\" \"@authority\" \"@path\" \"content-type\" \"content-digest\");created=1618884473;expires=1618884773;alg=\"ed25519\";keyid=\"did:key:z6Mkh4LmfP1ev9MNPGr7JbEbtD6BD4fsu1duEj83PMCs3xHG#z6Mkh4LmfP1ev9MNPGr7JbEbtD6BD4fsu1duEj83PMCs3xHG\"",
    "signature": "sig1=:98p0K1J7WYdawr7CsBD16MKb+QgPGpGBDzxDT79IVoBBVp6H22E2d8pBwXQkwFBuz2wU+4ml8ZiNxfBB7n8TAA==:",
    "signatureBase": "\"@method\": POST\n\"@authority\": example.com\n\"@path\": /foo\n\"content-type\": application/json\n\"content-digest\": sha-512=:WZDPaVn/7XgHaAy8pmojAkGWoRx2UFChF41A2svX+TaPm+AbwAgBWnrIiYllu7BNNyealdVLvRwEmTHWXvJwew==:\n\"@signature-params\": (\"@method\" \"@authority\" \"@path\" \"content-type\" \"content-digest\");created=1618884473;expires=1618884773;alg=\"ed25519\";keyid=\"did:key:z6Mkh4LmfP1ev9MNPGr7JbEbtD6BD4fsu1duEj83PMCs3xHG#z6Mkh4LmfP1ev9MNPGr7JbEbtD6BD4fsu1duEj83PMCs3xHG\"",
    "createdAt": "2021-04-20T02:07:53Z",
    "expiresAt": "2021-04-20T02:12:53Z"
  }
}
```

The example is real: the signature is Ed25519 with RFC 9421's `test-key-ed25519` over that signature base, and Ed25519 is deterministic, so a custodian holding that key reproduces it exactly. The producer adds the two members to the message:

```http
POST /foo?param=Value&Pet=dog HTTP/1.1
Host: example.com
Date: Tue, 20 Apr 2021 02:07:55 GMT
Content-Type: application/json
Content-Digest: sha-512=:WZDPaVn/7XgHaAy8pmojAkGWoRx2UFChF41A2svX+TaPm+AbwAgBWnrIiYllu7BNNyealdVLvRwEmTHWXvJwew==:
Content-Length: 18
Signature-Input: sig1=("@method" "@authority" "@path" "content-type" "content-digest");created=1618884473;expires=1618884773;alg="ed25519";keyid="did:key:z6Mkh4LmfP1ev9MNPGr7JbEbtD6BD4fsu1duEj83PMCs3xHG#z6Mkh4LmfP1ev9MNPGr7JbEbtD6BD4fsu1duEj83PMCs3xHG"
Signature: sig1=:98p0K1J7WYdawr7CsBD16MKb+QgPGpGBDzxDT79IVoBBVp6H22E2d8pBwXQkwFBuz2wU+4ml8ZiNxfBB7n8TAA==:

{"hello": "world"}
```

## Security & Privacy

### Data carried

The request carries a key identifier, the covered components' names and values, and the signature parameters the producer may choose; the response carries the two field members, the signature base and the times the custodian wrote. No key material travels in either direction, and the message content never does — only its digest. The component values are what the verifier will see in the message anyway: a method, an origin and path, a query, chosen header values. Some header values are credentials (`authorization`) or identifiers (`cookie`), and the custodian sees them only to place them in the base; [Audit](#audit) keeps them out of its records, and it **SHOULD NOT** keep them once the signature is returned.

The smallest conforming request covers one component — the origin. A producer **SHOULD** cover what its verifier checks and no more: every covered value is signed, published to the verifier, and becomes part of what the key has vouched for.

### Correlation

A signature verifies under the key's public half, and every message one key signs is linked to every other — for a client identifying itself to servers that is the intent, and the `keyid` the custodian writes (a DID URL) says so openly. A key used to sign requests to several origins links the producer's activity across them; a producer that should not be linkable across origins **SHOULD** use a key per origin, which the custodian's origin restriction can enforce.

The custodian-side trace is the sequence of requests: which keys a producer names, for which origins, how often and when — a record of the producer's HTTP traffic at the granularity of signed requests, available to the custodian even without component values.

The cross-protocol risk is bounded by construction: a signature base is ASCII text whose last line begins `"@signature-params": (`, which is no JWS signing input, no SSHSIG structure, no DER certificate request and no domain-framed `keys/sign` payload. A custodian **SHOULD** still bind a key to the protocol it signs for and refuse here, with `keys/sign-http-message:failedPrecondition`, a key it has bound to another — the format boundary stops one signature verifying as another kind; the binding stops one key speaking two protocols at all.

Replay has two layers. A replayed *request* to the custodian is bounded by the REQUIRED `issuedAt` and the consumer's duplicate handling ([SPEC §7.2 item 11](/SPEC.md#72-consumer-requirements)). A replayed *signature* is bounded by `expires`, which the custodian always writes, and by the covered origin; within its lifetime a captured signature can be replayed to the same origin unless the verifier also checks `nonce` or `created` ([RFC 9421 §7.2.2](https://www.rfc-editor.org/rfc/rfc9421#section-7.2.2)), which is why a short `lifetime` is recommended.

### Retention

Transient at the custodian. The operation stores nothing; the audit line is the only thing that survives it, and [Audit](#audit) limits it to identifiers, component names, the origin and a digest of the base — enough to answer "did this key sign a request to this origin, and at whose request" after a compromise, without the custodian becoming a store of its producers' HTTP headers.

### Consent/purpose

The purpose is exercise of an existing custody relationship: a producer already entitled over a key asks the custodian to sign an HTTP message with it. The purpose is visible in the request — the origin, the method, the profile `tag` — so a deployment can limit a key to one purpose structurally, by the origins and tags it was provisioned for. Whether a particular signature also needs a human's approval is the custodian's policy, not something this specification declares.
