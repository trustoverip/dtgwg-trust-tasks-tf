---
slug: vault/sign-trust-task
version: "0.4"
title: Vault — Sign Trust Task
summary: A vault consumer asks the vault maintainer to attach a Data Integrity proof to a Trust Task envelope, signing as the principal DID of a `didSelfIssued` (or `didcommPeer`) vault entry. The long-term signing key never leaves the maintainer.
status: draft
targetFrameworkVersion: "0.7.0"
category: credentials
keywords:
  - vault
  - credentials
  - signing
  - data-integrity
  - siop
authors:
  - Glenn Gore (https://github.com/stormer78)
parties:
  - role: vault consumer
    requirement: REQUIRED
    member: issuer
  - role: vault maintainer
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: REQUIRED
  rationale: Sign-trust-task causes the maintainer to sign an arbitrary Trust Task envelope as the holder's principal DID — equivalent in power to a session-mint, performed inline whenever the consumer needs to issue a follow-up task in an already-authenticated session. The consumer's identity MUST be verifiable so every signature the maintainer produces is attributable to a specific Companion or Service.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: Signing acts with the subject's authority and produces a document other parties rely on independently of this exchange. A signing request that cannot be aged out can be re-presented for further signatures over the same content indefinitely.
sideEffects:
  level: mutating
  rationale: "Attaches a Data Integrity proof as the entry's principal DID; the long-term key never leaves the maintainer."
consequences:
  - "Produces a signature attributable to the entry's principal DID."
exposure:
  discloses: none
  actsAsSubject: true
  rationale: "Produces a Data Integrity signature as the entry's principal DID."
errorCodes:
  - code: vault/sign-trust-task:notFound
    meaning: No entry with this id exists in the consumer's scope.
    retryable: false
  - code: vault/sign-trust-task:notSignable
    meaning: The entry's `secretKind` has no DID-based signing identity (`password`, `passkey`, `oauthTokens`, `bearerToken`, `sshKey`, `custom`). Only `didSelfIssued` and `didcommPeer` entries can sign Trust Tasks. Or the envelope's `type` is a version item 9 lists as signed for `assertionMethod`, and the principal's identity separates its keys by role, so the only keys it lists under `assertionMethod` are keys the maintainer may not sign a Trust Task document with; the producer uses the later version of that task.
    retryable: false
  - code: vault/sign-trust-task:envelopeInvalid
    meaning: The supplied `unsignedEnvelope` is missing a framework-required field (`id`, `type`, `issuer`, `recipient`, `issuedAt`, `payload`) or carries fields the maintainer cannot canonicalise.
    retryable: false
  - code: vault/sign-trust-task:envelopeIssuerMismatch
    meaning: The supplied envelope's `issuer` does not match the entry's `principalDid`. The maintainer refuses to sign — the consumer MUST set `issuer = principalDid` for the entry being used. This guards against the consumer accidentally requesting a signature for an issuer the maintainer can't actually authenticate as.
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      properties:
        envelopeIssuer: { type: "string" }
        expectedIssuer: { type: "string" }
  - code: vault/sign-trust-task:envelopeAlreadyProofed
    meaning: The supplied envelope already carries a `proof`. The maintainer refuses to re-sign — strip the existing proof and resubmit.
    retryable: false
  - code: vault/sign-trust-task:envelopeExpired
    meaning: The supplied envelope's `expiresAt` is in the past. Signing it would produce a stale credential.
    retryable: false
  - code: vault/sign-trust-task:policyDeny
    meaning: Policy denies sign-trust-task for this consumer + entry combination outright (no step-up will satisfy it).
    retryable: false
---

## Abstract

The **Vault — Sign Trust Task** Trust Task asks the maintainer to attach a Data Integrity proof to a Trust Task envelope, signing as the principal DID of a `didSelfIssued` or `didcommPeer` vault entry. The long-term signing key never leaves the maintainer.

This task complements `vault/proxy-login/0.3`: proxy-login mints a *session credential* (a SIOPv2 id_token, an OAuth bearer, etc.) at session-start time; sign-trust-task signs *individual Trust Tasks* the consumer needs to issue *during* an already-authenticated session.

### Motivating use case

A consumer logs in to a relying party via `vault/proxy-login/0.3`. The RP authenticates the resulting session as the vault entry's `principalDid` (the `iss`/`sub` of the SIOP id_token). The consumer then needs to send the RP a follow-up Trust Task — for example `acl/grant/0.3` to add a new admin. The RP's verifier requires the task's `proof.verificationMethod` to match the authenticated session's DID. If the consumer signs the task with its own holder DID (the wallet's general identity), the RP rejects with `proofInvalid`: "proof verificationMethod DID does not match the authenticated caller."

`vault/sign-trust-task/0.1` closes that gap: the consumer hands the unsigned task to the maintainer, the maintainer signs as `principalDid`, the resulting envelope is acceptable to the RP.

### Difference from `keys/sign` and the maintainer's signing oracle

A maintainer's generic signing oracle (e.g. `POST /keys/{key_id}/sign` in a typical VTA) signs *arbitrary bytes*. `vault/sign-trust-task/0.1` is a higher-level operation: the maintainer parses the envelope, validates it conforms to the framework, validates `issuer == principalDid`, and emits a *canonical* `eddsa-jcs-2022` Data Integrity proof. The consumer doesn't have to know how to canonicalise the envelope or how to format the proof block. This is to vault what `proxyLogin` is to the underlying SIOP id_token signing — a vault-scoped, audited, policy-gated, capability-checked wrapper.

## Changes from 0.3

- **The proof purpose is decided by the envelope's type and version.** 0.3
  signed every version of `auth/step-up/approve-response`, `task-consent/decision`
  and `confirm/response` for `assertionMethod`. Their newer versions —
  [`auth/step-up/approve-response/0.8`](../../../auth/step-up/approve-response/0.8/spec.md)
  and [`task-consent/decision/0.3`](../../../task-consent/decision/0.3/spec.md),
  with [`auth/oob/grant/0.5`](../../../auth/oob/grant/0.5/spec.md) — are signed
  for `authentication`, so that an identity that separates its keys by role,
  whose `assertionMethod` lists only `attestation` keys that never sign a Trust
  Task document, can approve
  ([VTI](https://trustoverip.github.io/dtgwg-vti-spec/), *Identity and Keys*,
  *What each role signs*: VTI-KEY-081, VTI-KEY-087; and VTI-VTA-009). A 0.3
  maintainer would sign them for `assertionMethod`, and their consumers refuse
  that. 0.4 names the versions that are signed for `assertionMethod` (item 9);
  every later version of those tasks is signed for `authentication`.
- **Approvals need the principal's user verification** (item 7a). Unless the
  envelope declines, a grant needs the user-verification decision it already
  required, now carried in a new OPTIONAL request member, `userVerification`. An
  approving step-up answer or task-consent decision needs that decision or a
  user-verified step-up bound to the envelope's digest. From these versions the
  proof purpose no longer marks an approval, so the gate is stated by type.
- **`notSignable` also covers a listed version the maintainer cannot sign** for a
  principal whose identity separates its keys by role (item 9).
- **`auth/oob/grant` 0.1 to 0.4 are on the list.** Those versions require the
  grant to be signed for `assertionMethod`, and 0.3's list omitted them, so a 0.3
  maintainer signed a grant its consumer refuses.
- The response and the set of codes are 0.3's; the request gains
  `userVerification`, and `notSignable`'s meaning is wider. The proof a 0.4 maintainer
  attaches differs from a 0.3 maintainer's for the same envelope, so this version
  declares no `extends`, and no longer declares `wireCompatibleWith`. `0.3`
  remains published.

## Changes from 0.2 to 0.3

- **A step-up is a next step.** 0.2 answered a request its policy held for a step-up with the error `stepUpRequired`, carrying a `StepUpChallenge` in `details`. The request is understood and will run once the step-up is supplied, which is a hold, not a failure (trustoverip/dtgwg-trust-tasks-spec#36, [SPEC.md §8.6](/SPEC.md#86-reserved-response-type-slugs)). 0.3 answers with a `trust-task-next-step/0.1` whose single `expects` entry names this task, `continuation: "resubmit"`, and whose `hint` is the same `StepUpChallenge`. The producer resubmits — a new document, in the same thread — with `stepUpProof`.
- `stepUpRequired` is gone, so this version declares no `extends`. The request, the response and every other code are unchanged. `0.2` remains published. A producer **SHOULD** treat a 0.2 maintainer's `stepUpRequired` as the next step it now is.

## Conformance

A conforming **producer** **MUST**:

1. Populate `entryId` with a vault entry the producer knows is `didSelfIssued` or `didcommPeer`. Other `secretKind`s are rejected with `notSignable`.
2. Populate `unsignedEnvelope` with a complete Trust Task envelope per the framework (§4.x of SPEC.md): `id`, `type`, `issuer`, `recipient`, `issuedAt`, `payload` are REQUIRED; `threadId`, `expiresAt`, `ext` are OPTIONAL. The envelope MUST NOT carry a `proof`.
3. Set `unsignedEnvelope.issuer` to the entry's `principalDid`. The producer learns `principalDid` from the entry metadata (`vault/list/0.4` / `vault/get/0.3` returns it; the proxy-login response also carries it implicitly via the minted id_token's `iss`).
4. Carry a `proof`.
5. On a next step naming this task whose `hint` is a `StepUpChallenge`, validate the hint, satisfy the demanded method, and resubmit — a new document with a fresh `id`, in the same thread — with `stepUpProof` carrying the proof and the challenge id. **MUST NOT** act on a next step whose `expects` names any other task.

A conforming **consumer** (the vault maintainer) **MUST**:

1. Verify proof and the consumer's `SignTrustTask` capability on the entry.
2. Verify `entry.secretKind` is `didSelfIssued` or `didcommPeer`. Reject with `notSignable` otherwise.
3. Verify `unsignedEnvelope.issuer == entry.principalDid`. Reject with `envelopeIssuerMismatch` on mismatch.
4. Verify `unsignedEnvelope` has no `proof` member. Reject with `envelopeAlreadyProofed` if present.
5. Verify the envelope's framework-required fields (`id`, `type`, `issuer`, `recipient`, `issuedAt`, `payload`) are all present and well-typed. `type` MUST parse as a Trust Task Type URI, since it decides the proof purpose (item 9). Reject with `envelopeInvalid` otherwise. The maintainer is NOT obligated to validate the inner `payload` against the task type's schema — that's the recipient's job — and reads nothing in it except `decision`, for the types item 7a names. The maintainer signs the envelope as it stands.
6. If `expiresAt` is present and in the past, reject with `envelopeExpired`.
7. Evaluate the policy engine against `{ entry, consumer, envelope: { type, recipient }, request: { kind: "sign_trust_task" } }`. Possible outcomes: `allow`, `requireStepUp`, `deny`. On `requireStepUp`, mint a challenge id and answer with a `trust-task-next-step/0.1` document in the request's thread: `continuation` `resubmit`, and one `expects` entry whose `typeUri` is `https://trusttasks.org/spec/vault/sign-trust-task/0.4` and whose `hint` is a `StepUpChallenge` ([`consumer-context.schema.json`](../../_shared/0.2/consumer-context.schema.json)) naming the `method`, the `challengeId` and, optionally, `ttlSeconds`. A held request is not refused, so the maintainer **MUST NOT** answer it with an *error response* ([SPEC.md §8.6](/SPEC.md#86-reserved-response-type-slugs)). On the resubmission, verify the proof against the challenge id, and for an envelope item 7a covers apply its binding to the envelope's digest; on success, proceed.
7a. **Approvals need the principal's user verification**, and this is evaluated as part of item 7, before any `allow` is acted on. It applies to an envelope whose `type` is [`auth/oob/grant`](../../../auth/oob/grant/0.5/spec.md), [`auth/step-up/approve-response`](../../../auth/step-up/approve-response/0.8/spec.md) or [`task-consent/decision`](../../../task-consent/decision/0.3/spec.md), in any version. For these types, and only for them, the maintainer reads `payload.decision`. Unless it is exactly the declining value of that task — `decline` for a grant, `denied` for an approve-response, `deny` for a task-consent decision — the maintainer **MUST NOT** sign without evidence that the principal's human verified **this** envelope, and its outcome is at least `requireStepUp` unless that evidence is present. A value it does not recognise, or a missing one, needs the evidence. The envelope's **digest** is the digest its own specification defines for this purpose (for a grant, [`auth/oob/grant/0.5`](../../../auth/oob/grant/0.5/spec.md) producer item 4); where it defines none, the SHA-256 multihash, in base58btc multibase, of the [RFC 8785](https://www.rfc-editor.org/rfc/rfc8785) canonical form of `unsignedEnvelope`. The evidence is one of:
   1. **A user-verification decision**, carried in `userVerification`: a complete signed [`task-consent/decision`](../../../task-consent/decision/0.3/spec.md) document, of 0.2 or later, whose `decision` is `approve` and whose `payloadDigest` is the envelope's digest, proved by the user-verification key enrolled for the requesting device, verified over its members as received, its `id` never accepted before. This is the evidence a grant **MUST** carry, as [`auth/oob/grant/0.5`](../../../auth/oob/grant/0.5/spec.md) producer item 4 requires; a step-up never stands in for it.
   2. **A user-verified step-up**, for an approve-response or a task-consent decision only. On demanding it under item 7 the maintainer **MUST** record the challenge against the envelope's digest, and on the resubmission **MUST** refuse unless the resubmitted envelope has the identical digest and the challenge is unspent and unexpired, and **MUST** then spend it. The proof is accepted only of these kinds:
      - `webauthnUv`: a WebAuthn assertion whose challenge is the `challengeId` (which the maintainer **MAY** derive from the digest), with the user-verified flag set, by a credential registered to the principal at the maintainer;
      - `pushApproval`: the maintainer sends the step-up to an approver device the principal enrolled with it, which shows its human the envelope's `type`, `recipient` and `decision` and the operation it approves in words, and answers with an [`auth/step-up/approver/attest`](../../../auth/step-up/approver/attest/0.3/spec.md) statement with `purpose: decision`, `challenge` the `challengeId`, `boundTo` the envelope's digest and `audience` the maintainer, signed by that device's own key — not through this task, so the gate does not recurse. The maintainer verifies the statement and compares `boundTo` with the digest it recorded.

      `totp` is never accepted here: a one-time code binds to nothing, neither the envelope nor the gesture of the human who saw it.

   A `webauthn` approve-response already carries the human's gesture, but over the relying party's challenge, with a credential the relying party registered, which the maintainer cannot verify as this envelope's approval; it does not satisfy this item by itself. Such an answer needs no proof ([`auth/step-up/approve-response/0.8`](../../../auth/step-up/approve-response/0.8/spec.md) producer item 5), so an approver that holds only the gesture sends it unsigned and is not prompted twice. The signature this task produces is what a relying party takes as the human's decision, and it cannot see how the maintainer obtained it.
8. On allow, JCS-canonicalise the envelope (proof slot first set to the proof's metadata without `proofValue`, per the eddsa-jcs-2022 Data Integrity rules), sign with the entry's signing key, attach `proof` to the envelope, return.
9. The proof's `verificationMethod` MUST be `<principalDid>#<signingKeyId>` (same shape the proxy-login id_tokens use). `proof.cryptosuite` MUST be `eddsa-jcs-2022`. `proof.proofPurpose` MUST be decided by the envelope's `type` alone. It is `assertionMethod` exactly when `type` is a `https://trusttasks.org` Type URI (bare or `#request`, never `#response`) of one of these versions, which define their documents as the issuer's attestation (a closed list): [`auth/oob/grant`](../../../auth/oob/grant/0.4/spec.md) 0.1, 0.2, 0.3 and 0.4; [`auth/step-up/approve-response`](../../../auth/step-up/approve-response/0.7/spec.md) 0.1 to 0.7; [`task-consent/decision`](../../../task-consent/decision/0.2/spec.md) 0.1 and 0.2; and [`confirm/response`](../../../confirm/response/0.1/spec.md) 0.1. It is `authentication` for every other document, which is operational, including every later version of those tasks — [`auth/oob/grant/0.5`](../../../auth/oob/grant/0.5/spec.md), [`auth/step-up/approve-response/0.8`](../../../auth/step-up/approve-response/0.8/spec.md) and [`task-consent/decision/0.3`](../../../task-consent/decision/0.3/spec.md) on — the `#response` variant of every type, and any private registry's type that reuses one of their slugs. Where the principal's identity separates its keys by role, a proof for `authentication` is made with its `operational` key, and a listed version needs a key the maintainer may not sign a Trust Task document with ([VTI](https://trustoverip.github.io/dtgwg-vti-spec/) VTI-KEY-081, VTI-VTA-009): the maintainer refuses it with `vault/sign-trust-task:notSignable`, and the producer uses the later version. Type URIs are compared exactly, without case folding or other normalisation. The consumer does not choose the purpose, and the maintainer MUST NOT sign any other document for `assertionMethod`.
10. Audit-log the sign with `{ who, when, entryId, envelope: { id, type, recipient }, outcome }`. The audit MUST NOT include the envelope's `payload` (which may carry sensitive RP-side data).

## Payload

`payload.entryId` (REQUIRED).

`payload.unsignedEnvelope` (REQUIRED) — the Trust Task envelope to sign. MUST NOT carry a `proof`. MUST set `issuer = principalDid`.

`payload.consumerContext` (optional).

`payload.stepUpProof` (REQUIRED on the resubmission a step-up next step asks for).

`payload.userVerification` (OPTIONAL; REQUIRED for an approving grant) — the user-verification decision of item 7a: a complete signed `task-consent/decision` document by the requesting device's user-verification key over the envelope's digest.

## Response

`payload.signedEnvelope` — the supplied envelope with a `proof` attached.

## Examples

### Initial request

```json
{
  "id": "sttsk-1234",
  "type": "https://trusttasks.org/spec/vault/sign-trust-task/0.4",
  "issuer": "did:peer:2.Ez6LSc…",
  "recipient": "did:web:vta.example",
  "issuedAt": "2026-05-27T08:48:00Z",
  "payload": {
    "entryId": "vault_01HZX2_did_self_issued",
    "unsignedEnvelope": {
      "id": "urn:uuid:b11a487f-e98c-4929-9ab9-c5dd210499d6",
      "type": "https://trusttasks.org/spec/acl/grant/0.3",
      "issuer": "did:webvh:QmTenant…:host.example:work-persona",
      "recipient": "did:webvh:QmRp…:host.example",
      "issuedAt": "2026-05-27T08:48:11.163Z",
      "payload": {
        "entry": {
          "subject": "did:example:test",
          "role": "admin"
        }
      }
    }
  },
  "proof": { "…": "…" }
}
```

The `unsignedEnvelope.issuer` (`did:webvh:…:work-persona`) matches the principalDid of the referenced vault entry. The maintainer signs and returns.

### Response

```json
{
  "id": "sttsk-resp-1234",
  "type": "https://trusttasks.org/spec/vault/sign-trust-task/0.4#response",
  "threadId": "sttsk-1234",
  "issuer": "did:web:vta.example",
  "recipient": "did:peer:2.Ez6LSc…",
  "issuedAt": "2026-05-27T08:48:00Z",
  "payload": {
    "signedEnvelope": {
      "id": "urn:uuid:b11a487f-e98c-4929-9ab9-c5dd210499d6",
      "type": "https://trusttasks.org/spec/acl/grant/0.3",
      "issuer": "did:webvh:QmTenant…:host.example:work-persona",
      "recipient": "did:webvh:QmRp…:host.example",
      "issuedAt": "2026-05-27T08:48:11.163Z",
      "payload": { "entry": { "subject": "did:example:test", "role": "admin" } },
      "proof": {
        "type": "DataIntegrityProof",
        "cryptosuite": "eddsa-jcs-2022",
        "verificationMethod": "did:webvh:QmTenant…:host.example:work-persona#z6Mk…",
        "created": "2026-05-27T08:48:00.123Z",
        "proofPurpose": "authentication",
        "proofValue": "z47…"
      }
    }
  },
  "proof": { "…": "…" }
}
```

The consumer extracts `payload.signedEnvelope` and forwards it to the RP. The RP's verifier sees `proof.verificationMethod` = principalDid = authenticated session DID → accepts.

### Issuer mismatch → error

Consumer request with wrong issuer:

```json
{
  "payload": {
    "entryId": "vault_01HZX2_did_self_issued",
    "unsignedEnvelope": {
      "issuer": "did:key:z6MkHolder…",
      "…": "…"
    }
  }
}
```

Maintainer's first response:

```json
{
  "id": "urn:uuid:6f2a1b90-4c73-4e01-9a2d-1f5b7c0e83d4",
  "type": "https://trusttasks.org/spec/trust-task-error/0.2",
  "threadId": "sttsk-1234-bad",
  "issuer": "did:web:vta.example",
  "recipient": "did:peer:2.Ez6LSc…",
  "issuedAt": "2026-05-16T14:22:00Z",
  "payload": {
    "code": "vault/sign-trust-task:envelopeIssuerMismatch",
    "message": "envelope.issuer must equal the entry's principalDid",
    "details": {
      "envelopeIssuer": "did:key:z6MkHolder…",
      "expectedIssuer": "did:webvh:QmTenant…:host.example:work-persona"
    }
  }
}
```

The producer is expected to set `unsignedEnvelope.issuer` correctly on retry. The maintainer does not silently fix this — see Security & Privacy.

## Security & Privacy

### Data carried

The request carries an entry identifier, the unsigned envelope the consumer wants signed, and optionally the consumer's context and a step-up proof. The response carries the same envelope with a `proof` attached. The envelope's `payload` can be anything the inner task defines, so the maintainer learns it in full.

**Key containment.** The principal's long-term signing key MUST stay on the maintainer side throughout. Maintainers MUST NOT log the key, MUST NOT include it in any response field, MUST NOT export it to the consumer. The maintainer's signing oracle (per implementation) wipes the key from memory immediately after signing.

**Strict issuer match.** The maintainer MUST refuse to sign envelopes whose `issuer` differs from the entry's `principalDid`, rather than silently overwriting. Silent overwrite would mask consumer bugs (e.g. the consumer thinks it's asking for a signature as DID X but the maintainer signs as Y) and could surface as cryptic verification failures at the recipient. Explicit mismatch failure forces the consumer to make the issuer choice deliberately.

**Proof-already-present rejection.** The maintainer MUST refuse to sign an envelope that already has a `proof`. Re-signing a proofed envelope would either replace existing crypto material the consumer didn't author or chain proofs (unsupported by the framework). The consumer strips and resubmits if it needs to re-sign.

**Relationship to `proxyLogin` nonce.** `proxyLogin` carries an optional `nonce` that the maintainer embeds in the minted SIOP id_token. Sign-trust-task does not have a `nonce` field at the envelope level — if the recipient needs an anti-replay nonce, it lives in the task's `payload` (defined by the recipient's task type) and the consumer is responsible for populating it before submission. The maintainer just signs what's there.

### Correlation

**Proof purpose follows the document type.** A proof made for `assertionMethod` is an attestation a third party may rely on long after the exchange; one made for `authentication` shows that the issuer's controller produced an operational message. The maintainer decides which from the envelope's `type` and never from the consumer, so a consumer holding `SignTrustTask` cannot turn an operational request into something that reads as the principal's attestation, and a relying party that refuses `assertionMethod` on operational tasks accepts what the maintainer signs. The acceptable purposes are the ones the inner task's own specification names; a relying party checks the purpose against the key's verification relationship as usual.

**Issuer-DID exfiltration.** A misconfigured consumer that submits arbitrary envelopes risks the maintainer signing tasks the operator did not intend. Defence in depth:
* `SignTrustTask` is a separate capability from `ProxyLogin`. Operators can grant proxy-login without sign-trust-task to limit blast radius.
* Policy MAY restrict signing to a configured list of `envelope.type` values per consumer (e.g. an AI Agent Service might be limited to `vault/upsert/0.4` and `auth/refresh/0.2` only).
* Every signature is audited with `{ envelope.id, envelope.type, recipient }` so unexpected `type` values are detectable post-hoc.

### Retention

**Payload privacy in audit logs.** The envelope's `payload` is omitted from the maintainer's audit record because it can carry sensitive task-specific content (an ACL grant subject, a vault entry update, etc.). The audit records only the *fact* of the signature plus the envelope's `id`, `type`, and `recipient` — enough to correlate with other side-channel observations.

**Replay.** The maintainer's `id` is the idempotency key. A retry of the same sign-trust-task request id within the maintainer's idempotency window returns the same signed envelope (with the same `proof.created` timestamp). Different `id` = new signature (which will differ in `proof.created` and `proof.proofValue`).

### Consent/purpose

The maintainer signs as the principal only for a consumer holding `SignTrustTask` on the entry, under its own policy. **Step-up disposition.** Sign-trust-task SHOULD require step-up at parity with `vault/proxy-login` — both produce credentials capable of authorising further actions at the RP. The default policy SHOULD demand recent UV ≤ 60 seconds. Where the policy calls for a step-up, the maintainer answers with a next step and signs only on the resubmission that carries the proof. Per [SPEC §7.3 item 13](/SPEC.md#73-specification-requirements) this specification describes that disposition rather than requiring it.
