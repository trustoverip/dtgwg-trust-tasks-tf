---
slug: vault/sign-trust-task
version: "0.5"
title: Vault — Sign Trust Task
summary: A vault consumer asks the maintainer to sign a Trust Task envelope as the principal DID of a `didSelfIssued` or `didcommPeer` vault entry, with one Data Integrity proof or a proof set of a classical and an ML-DSA proof. The long-term keys never leave the maintainer.
status: draft
targetFrameworkVersion: "0.8.0"
category: credentials
keywords:
  - vault
  - credentials
  - signing
  - data-integrity
  - siop
  - post-quantum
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
retryClass: harmless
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
    meaning: The entry's `secretKind` has no DID-based signing identity (`password`, `passkey`, `oauthTokens`, `bearerToken`, `sshKey`, `custom`). Only `didSelfIssued` and `didcommPeer` entries can sign Trust Tasks. Or the envelope's `type` is a version item 9 lists as signed for `assertionMethod`, and the principal's identity separates its keys by role, so the only keys it lists under `assertionMethod` are keys the maintainer may not sign a Trust Task document with; the producer uses the later version of that task. Or the envelope is one item 7a covers, does not decline, and the request carries no user verification item 7a accepts. Or the envelope needs a proof set and the maintainer cannot make its ML-DSA member (item 9a). `details.reason` says which.
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      required: [reason]
      properties:
        reason:
          type: string
          enum: [secretKind, assertionMethodVersion, userVerificationRequired, userVerificationInvalid, userVerificationSpent, userVerificationDeclined, userVerificationLocked, userVerificationFactorRefused, postQuantumKeyUnavailable]
        lockedUntil:
          type: string
          format: date-time
        attemptsRemaining:
          type: integer
          minimum: 0
          description: With `userVerificationInvalid` for a wrong PIN, the wrong proofs left before the PIN locks.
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

A consumer logs in to a relying party via `vault/proxy-login/0.3`. The RP authenticates the resulting session as the vault entry's `principalDid` (the `iss`/`sub` of the SIOP id_token). The consumer then needs to send the RP a follow-up Trust Task — for example `acl/grant/0.5` to add a new admin. The RP's verifier requires the task's `proof.verificationMethod` to match the authenticated session's DID. If the consumer signs the task with its own holder DID (the wallet's general identity), the RP rejects with `proofInvalid`: "proof verificationMethod DID does not match the authenticated caller."

`vault/sign-trust-task/0.1` closes that gap: the consumer hands the unsigned task to the maintainer, the maintainer signs as `principalDid`, the resulting envelope is acceptable to the RP.

### Difference from `keys/sign` and the maintainer's signing oracle

A maintainer's generic signing oracle (e.g. `POST /keys/{key_id}/sign` in a typical VTA) signs *arbitrary bytes*, behind a fixed frame that keeps the signature from verifying as a document's `proof` ([`keys/sign`](../../../keys/sign/0.3/spec.md#what-the-custodian-signs)). `vault/sign-trust-task/0.1` is a higher-level operation: the maintainer parses the envelope, validates it conforms to the framework, validates `issuer == principalDid`, and emits *canonical* Data Integrity proofs: an `eddsa-jcs-2022` proof and, where item 9a calls for one, an ML-DSA proof beside it. The consumer doesn't have to know how to canonicalise the envelope or how to format the proof block. This is to vault what `proxyLogin` is to the underlying SIOP id_token signing — a vault-scoped, audited, policy-gated, capability-checked wrapper.

## Changes from 0.4

- **The signed envelope may carry a proof set.** 0.4 fixes the proof to one
  `eddsa-jcs-2022` proof. A recipient whose identity is `hybrid` or `pq`
  ([`vta/dids` conventions §21](../../../vta/dids/_shared/0.7/CONVENTIONS.md#21-cryptographic-posture)) refuses that
  proof from a principal whose document publishes an ML-DSA key for the same
  purpose. For such a recipient, once the maintainer knows that it accepts a proof
  set, and for any recipient when the principal itself
  is `pq` or the envelope is a reply, a 0.5 maintainer signs with both keys and `proof` is a
  [proof set](/SPEC.md#474-proof-sets) (item 9a). In every other case it is one
  proof, as in 0.4.
- **The caller may say that the recipient accepts a set, and must accept both
  forms.** The request gains one OPTIONAL member, `recipientAcceptsProofSet`,
  because the recipient usually talks to the caller and never to the maintainer.
  It can add a proof and never removes one (item 9a). The JSON type of `signedEnvelope.proof` says which form came back:
  an object is one proof, an array is a proof set (producer item 7).
- **A principal without an ML-DSA key is signed for as before**, with one proof
  and no error. `notSignable` gains the reason `postQuantumKeyUnavailable`, for a
  principal whose document publishes such a key that the maintainer cannot sign
  with.
- This version declares no `extends`: a caller of 0.4 is not required to accept
  an array. A maintainer that serves both versions signs a 0.4 request with one
  proof (*Serving 0.4 beside this version*). `0.4` remains published.

## Changes from 0.3 to 0.4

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
  envelope declines, an envelope of `auth/oob/grant`, `auth/step-up/approve-response`
  or `task-consent/decision` is signed only on the principal's user verification
  for that envelope, carried in a new OPTIONAL request member, `userVerification`.
  For the versions item 9 lists, signed only for a principal whose keys are not
  separated by role, the maintainer's policy decides the form, as before. For
  every other version and every key-role principal the form is closed: a
  `task-consent/decision` addressed to the maintainer over the envelope's digest,
  proved by the requesting device's user-verification key or carrying a `webauthn`,
  `approverSigned` or `pin` factor; or a remote approval the maintainer asked an
  approver device for and received itself — showing it the envelope it approves and
  a match code — answered with a next step (`UserVerificationPending`) while it is
  pending. The maintainer may refuse a factor by policy, and a factor satisfies a
  policy step-up only where it meets the method that step-up names. Anything else is refused with
  `notSignable`. A step-up never stands in for it, though a valid
  `userVerification` satisfies a policy step-up that asks for user verification.
  What it spends is spent only when the signature is made. A grant already
  required a user-verification decision; from these versions the proof purpose no
  longer marks an approval, so the gate is stated by type.
- **`notSignable` also covers a listed version the maintainer cannot sign** for a
  principal whose identity separates its keys by role (item 9), and an approving
  envelope item 7a covers without the user verification it needs, and carries a
  `details.reason`.
- **`auth/oob/grant` 0.1 to 0.4 are on the list.** Those versions require the
  grant to be signed for `assertionMethod`, and 0.3's list omitted them, so a 0.3
  maintainer signed a grant its consumer refuses.
- The response and the set of codes are 0.3's; the request gains
  `userVerification`, and `notSignable`'s meaning is wider (item 7a, item 9). The proof a 0.4 maintainer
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
5. On a next step naming this task whose `hint` is a `StepUpChallenge`, validate the hint, satisfy the demanded method, and resubmit — a new document with a fresh `id`, in the same thread — with `stepUpProof` carrying the proof and the challenge id. On one whose `hint` is a `UserVerificationPending`, resubmit the same `unsignedEnvelope`, unchanged, with `userVerification: { "remote": true }`, once a `task-consent/granted` notice arrives or at intervals until `expiresAt`; the requesting surface **MUST** show the match code derived from the hint's `payloadDigest`, for its human to compare with the approver device's. **MUST NOT** act on a next step whose `expects` names any other task.
6. For an envelope item 7a covers that does not decline, carry the principal's user verification in `userVerification` (consumer item 7a).
7. Accept `signedEnvelope.proof` in both forms: an object, one proof, and an array, a [proof set](/SPEC.md#474-proof-sets). It learns which it got from the JSON type alone. It **MUST** deliver the signed envelope with its `proof` unchanged: a set with a member removed still verifies member by member, and the recipient that needed the set refuses it. A producer that cannot carry an array to the recipient uses `0.4`.
8. Set `recipientAcceptsProofSet` only when it knows that the envelope's `recipient` accepts a proof set: for example because it verified a proof set that the recipient signed, or because the recipient's own documentation or trust framework says so. A `hybrid` posture alone does not say so ([SPEC.md §4.7.4](/SPEC.md#474-proof-sets)); a recipient's software can be older than proof sets. A producer whose envelope was refused with `proofInvalid`, by an *error response* that itself carries a proof set by the recipient, has learned it, and **MAY** ask for a new signature with the member set.

A conforming **consumer** (the vault maintainer) **MUST**:

1. Verify proof and the consumer's `SignTrustTask` capability on the entry.
2. Verify `entry.secretKind` is `didSelfIssued` or `didcommPeer`. Reject with `notSignable` otherwise.
3. Verify `unsignedEnvelope.issuer == entry.principalDid`. Reject with `envelopeIssuerMismatch` on mismatch.
4. Verify `unsignedEnvelope` has no `proof` member. Reject with `envelopeAlreadyProofed` if present.
5. Verify the envelope's framework-required fields (`id`, `type`, `issuer`, `recipient`, `issuedAt`, `payload`) are all present and well-typed. `type` MUST parse as a Trust Task Type URI, since it decides the proof purpose (item 9). Reject with `envelopeInvalid` otherwise. The maintainer is NOT obligated to validate the inner `payload` against the task type's schema — that's the recipient's job — and reads nothing in it except `decision`, for the types item 7a names. The maintainer signs the envelope as it stands.
6. If `expiresAt` is present and in the past, reject with `envelopeExpired`.
7. Evaluate the policy engine against `{ entry, consumer, envelope: { type, recipient }, request: { kind: "sign_trust_task" } }`. Possible outcomes: `allow`, `requireStepUp`, `deny`. On `requireStepUp`, mint a challenge id and answer with a `trust-task-next-step/0.1` document in the request's thread: `continuation` `resubmit`, and one `expects` entry whose `typeUri` is `https://trusttasks.org/spec/vault/sign-trust-task/0.5` and whose `hint` is a `StepUpChallenge` ([`consumer-context.schema.json`](../../_shared/0.2/consumer-context.schema.json)) naming the `method`, the `challengeId` and, optionally, `ttlSeconds`. A held request is not refused, so the maintainer **MUST NOT** answer it with an *error response* ([SPEC.md §8.6](/SPEC.md#86-reserved-response-type-slugs)). On the resubmission, verify the proof against the challenge id; on success, proceed. Where the step-up the policy asks for is the principal's user verification, a request that carries a `userVerification` valid under item 7a satisfies it, and the maintainer proceeds without a next step, but only when the factor that `userVerification` rests on meets the method the step-up names: a PIN or a remote approval does not meet a step-up that names a passkey (`webauthnUv`), for example.
7a. **Approvals need the principal's user verification**, evaluated with item 7 and before any `allow` is acted on. It applies when `type` is a `https://trusttasks.org` Type URI, bare or `#request`, whose slug is [`auth/oob/grant`](../../../auth/oob/grant/0.5/spec.md), [`auth/step-up/approve-response`](../../../auth/step-up/approve-response/0.8/spec.md) or [`task-consent/decision`](../../../task-consent/decision/0.3/spec.md). It matches the slug in any version, a version it does not know included, so it fails closed. For these types, and only for them, the maintainer reads `payload.decision`. Unless it is exactly the declining value of that task — `decline` for a grant, `denied` for an approve-response, `deny` for a task-consent decision — the maintainer **MUST NOT** sign without the principal's user verification for this envelope, whatever its policy engine answers. A missing or unrecognised `decision` value needs it.

   **Which user verification.** For a version item 9 lists, which the maintainer signs only for a principal whose identity does not separate its keys by role, it applies the user verification its policy requires for that version, as under 0.3, and the rest of this item does not bind it. For every other version, and for every version where the principal's identity separates its keys by role, the principal's user verification is exactly one of the two forms below, carried in `userVerification`, and nothing else satisfies it: no step-up next step, no policy outcome and no other evidence. Without one the maintainer **MUST** refuse with `notSignable`, except that a remote approval not yet given is answered with the next step its form defines.

   The **requesting device** is the party whose proof on this request item 1 verified. Each form below needs that device to be enrolled with the maintainer as a device of the entry's principal; a consumer holding `SignTrustTask` that is not such a device — an AI agent service, for example — can satisfy neither, and is refused. The envelope's **digest** is the SHA-256 multihash, as base58btc multibase text (`z…`), of the [RFC 8785](https://www.rfc-editor.org/rfc/rfc8785) canonical form of `unsignedEnvelope` exactly as received. Digests are compared as decoded multihashes, never as multibase text.

   **Form 1 — a user-verification decision.** `userVerification` is a signed [`task-consent/decision`](../../../task-consent/decision/0.3/spec.md) document, valid only when all of these hold:
   1. It is a complete, signed `task-consent/decision` document of version 0.2 or later, verified as a document in its own right over its members exactly as received, whose `decision` is `approve`.
   2. Its `recipient` is the maintainer's own DID; its `issuedAt` is within the maintainer's acceptance window ([SPEC §7.2](/SPEC.md#72-consumer-requirements) item 13); and its `id` is one the maintainer has never accepted before.
   3. Its `challenge` and its `payloadDigest` are both the envelope's digest, as base58btc multibase text.
   4. It is proved by one of:
      - the user-verification key the maintainer has enrolled for the requesting device as a device of the entry's principal, which that device uses only after its human's user verification; or
      - the requesting device's own key, with `evidence` of a kind [`task-consent/decision/0.3`](../../../task-consent/decision/0.3/spec.md) defines, verified as that specification's consumer item 7 requires, with the maintainer as executor. For `webauthn`, the assertion is by a passkey registered to the principal at the maintainer, with the user-verified flag set, over the UTF-8 bytes of the challenge text. For `approverSigned`, the statement is an [`auth/step-up/approver/attest`](../../../auth/step-up/approver/attest/0.3/spec.md) document of version 0.1 or later, with an `id` the maintainer has never accepted before, `purpose: decision`, `subject` the requesting device, `audience` and `recipient` the maintainer, and `challenge` and `boundTo` the envelope's digest, whose issuer is a step-up approver enrolled to the principal at the maintainer. For `pin`, the maintainer holds the PIN verifier enrolled for the requesting device and applies that specification's guess limit, after every other check of this form; a locked PIN is refused unchecked, with `notSignable`, `userVerificationLocked` and `lockedUntil`.

   **Form 2 — a remote approval the maintainer received itself.** `userVerification` is `{ "remote": true }`, and is valid only where the maintainer has enrolled, for the requesting device, a remote approver: an approver device enrolled to the entry's principal that the requesting device may name. Where several are enrolled, the maintainer chooses one for each request, and accepts an approval from that one only. Enrolling a remote approver, like enrolling a PIN verifier or a user-verification key, is the binding of a factor to the principal ([VTI](https://trustoverip.github.io/dtgwg-vti-spec/) VTI-APV-016).
   - **The request.** The maintainer asks that approver device, never the requesting device, with a [`task-consent/request/0.1`](../../../task-consent/request/0.1/spec.md) for the pending task **this request**: `taskType` is `https://trusttasks.org/spec/vault/sign-trust-task/0.5`, and the pending payload is `{ "entryId": <entryId>, "unsignedEnvelope": <unsignedEnvelope exactly as received>, "userVerification": { "remote": true } }`, which validates against this task's payload schema as that specification's producer item 2 requires. Its `payloadDigest` is computed from it, the type and a fresh `challenge` of at least 128 bits of entropy as that specification's *Binding* item 1 requires, so it is salted, bound to this task and covers the envelope exactly. `requester` is the requesting device's DID, `approverSet` names an approver set whose only member is that approver device, `minApprovals` is 1 and `excludeRequester` is `true`.
   - **What the approver sees.** Its `effects`, `consequences` and other display members are derived from the envelope in the pending payload, not by a dry run of this task's handler (which, on a request carrying `remote: true`, would raise the request again) — the same octets the digest covers ([VTI](https://trustoverip.github.io/dtgwg-vti-spec/) VTI-APV-011, VTI-APV-013) — and name at least the envelope's `type`, its `recipient`, and the members that decide what it does: for a grant, its `origin`, `sessionKey`, `sessionEndsAt` and `signingScope` or `aclScope`; for an approve-response or a task-consent decision, the operation it approves. The requesting surface **MUST** show the match code that request specification describes, derived from `payloadDigest` (it receives it in the hint below); the approver device shows the same code and approves only after its human confirms that the two match.
   - **What the approver signs.** A `task-consent/decision`, of version 0.2 or later, echoing that `challenge` and `payloadDigest`, proved by the approver device's own key, which it uses only after its human's user verification. The maintainer accepts it through its `task-consent/decision` consumer requirements, as executor of that request, and records the approval as single use, valid until the request's `expiresAt`. It never accepts an approval for this purpose that it did not receive itself.
   - **Bounds.** It raises at most one such request at a time per envelope digest, requesting device and approver, and **MUST** bound the number of pending remote requests one requesting device may hold (VTI-APV-021); past the bound it refuses with `notSignable` and `userVerificationInvalid`.
   - **While the request is pending**, the maintainer answers with a `trust-task-next-step/0.1` document in the request's thread: `continuation` `resubmit`, and one `expects` entry whose `typeUri` is `https://trusttasks.org/spec/vault/sign-trust-task/0.5` and whose `hint` is a `UserVerificationPending` (`kind: remoteApproval`, the request's `payloadDigest` and `expiresAt`). A held request is not refused, so the maintainer **MUST NOT** answer it with an *error response*.
   - **When the approval has been given**, it signs a resubmission only from the requesting device named in the request, whose `entryId`, `unsignedEnvelope` and `userVerification` — and only those members, not `consumerContext`, `stepUpProof` or `recipientAcceptsProofSet` — re-derive the request's `payloadDigest`, and only on the approval of the approver that request named, consuming the approval. A resubmission from another device, or one resting on another approver's approval, is refused with `notSignable` and `userVerificationInvalid`.
   - A declined request is refused with `notSignable` and `userVerificationDeclined`; an expired one, and one whose approver is no longer one the requesting device may name, with `notSignable` and `userVerificationInvalid`.

   **Policy.** The maintainer **MAY**, by policy, refuse a factor for a type or a principal — `pin`, or form 2, for example — and refuses it with `notSignable` and `userVerificationFactorRefused`. Each refusal under this item carries `details.reason`: `userVerificationRequired` (none carried), `userVerificationInvalid` (one that is not valid), `userVerificationSpent` (one already spent), `userVerificationDeclined` (a remote approval declined), `userVerificationLocked` (a PIN locked, with `lockedUntil`), or `userVerificationFactorRefused`.

   **Single use.** The maintainer records a decision's `id`, an approver statement's `id` and a remote approval as spent atomically with making the signature, and only then: a request it holds for a step-up or a pending remote approval spends nothing, and the resubmission may carry the same `userVerification`. A spent one is refused with `notSignable` and `userVerificationSpent`.

   The signature this task produces is what a relying party takes as the human's decision, and it cannot see how the maintainer obtained it.
8. On allow, decide the form of the proof (item 9a), JCS-canonicalise the envelope without `proof`, sign it with the entry's signing key under `eddsa-jcs-2022` and, for a proof set, also with the principal's ML-DSA key, each as that cryptosuite's Data Integrity rules require, attach `proof` to the envelope, return.
9. The `verificationMethod` of every proof MUST be `<principalDid>#<signingKeyId>` (same shape the proxy-login id_tokens use). A single proof's `cryptosuite` MUST be `eddsa-jcs-2022`. The `proofPurpose`, the same for every member of a set, MUST be decided by the envelope's `type` alone. It is `assertionMethod` exactly when `type` is a `https://trusttasks.org` Type URI (bare or `#request`, never `#response`) of one of these versions, which define their documents as the issuer's attestation (a closed list): [`auth/oob/grant`](../../../auth/oob/grant/0.4/spec.md) 0.1, 0.2, 0.3 and 0.4; [`auth/step-up/approve-response`](../../../auth/step-up/approve-response/0.7/spec.md) 0.1 to 0.7; [`task-consent/decision`](../../../task-consent/decision/0.2/spec.md) 0.1 and 0.2; and [`confirm/response`](../../../confirm/response/0.1/spec.md) 0.1. It is `authentication` for every other document, which is operational, including every later version of those tasks — [`auth/oob/grant/0.5`](../../../auth/oob/grant/0.5/spec.md), [`auth/step-up/approve-response/0.8`](../../../auth/step-up/approve-response/0.8/spec.md) and [`task-consent/decision/0.3`](../../../task-consent/decision/0.3/spec.md) on — the `#response` variant of every type, and any private registry's type that reuses one of their slugs. Where the principal's identity separates its keys by role, every proof for `authentication` is made with an `operational` key, and a listed version needs a key the maintainer may not sign a Trust Task document with ([VTI](https://trustoverip.github.io/dtgwg-vti-spec/) VTI-KEY-081, VTI-VTA-009): the maintainer refuses it with `vault/sign-trust-task:notSignable`, and the producer uses the later version. Type URIs are compared exactly, without case folding or other normalisation. The consumer does not choose the purpose, and the maintainer MUST NOT sign any other document for `assertionMethod`.
9a. **One proof or a set.** The maintainer decides the form from the *effective* posture ([conventions §21.1](../../../vta/dids/_shared/0.7/CONVENTIONS.md#211-the-declaration)) of two DID documents: the principal's and that of the envelope's `recipient`.

   - It is a **proof set** when the principal's document lists an ML-DSA key the principal signs with, under the verification relationship of the proof's purpose, and at least one of these holds: the principal is `pq`; the recipient is `pq`; the recipient is `hybrid` and the maintainer knows that it accepts a proof set; the envelope is a reply; or the request carries `recipientAcceptsProofSet`. The set has exactly two members with the same `proofPurpose` and `created`: one under `eddsa-jcs-2022` by the entry's signing key, and one by that ML-DSA key under the cryptosuite of its parameter set (`mldsa65-jcs-2024` for ML-DSA-65).
   - **Replies.** A service with both kinds of keys always answers with both signatures, and all clients must be able to check both before a service is switched to `hybrid` ([conventions §21.5](../../../vta/dids/_shared/0.7/CONVENTIONS.md#215-what-a-posture-requires-of-each-surface) item 7). An envelope is a reply when its `type` is a `#response`, a `trust-task-next-step` or a `trust-task-error`. The maintainer does not look at the recipient's posture for one. The same rule holds for the maintainer's own answers to this task.
   - Otherwise it is **one proof**, `eddsa-jcs-2022`. That includes a principal whose document lists no ML-DSA key for the purpose, whatever the recipient's posture. It is not an error: the request succeeds as under 0.4. A recipient that asks more of its callers, as a `pq` one does, answers for itself.
   - **What the maintainer can know.** A `hybrid` posture says that the recipient publishes post-quantum keys, not that its software reads an array ([SPEC.md §4.7.4](/SPEC.md#474-proof-sets)). The maintainer knows that a recipient accepts a set when, for example, the recipient sent the maintainer a document of its own whose proof set verified in full. Many recipients never send the maintainer anything; there the caller, which receives the recipient's replies, is the one that can know, and `recipientAcceptsProofSet` is how it says so. The member adds a proof for this envelope, whatever the recipient's posture. Its absence takes nothing away, and it has no value that asks for one proof. The maintainer **MUST NOT** keep it as knowledge for another request: it is one caller's word, and a wrong one would have the recipient refuse other callers' envelopes.
   - When the recipient's document cannot be read and the maintainer does not know from elsewhere that the recipient accepts a set, it signs with **one proof**, unless the principal is `pq`, the envelope is a reply or the request carries `recipientAcceptsProofSet`, and SHOULD record the recipient's DID with the reason in its diagnostic log, so that a refusal by that recipient can be explained. It SHOULD read the document through its resolver's cache, so that signing does not wait for a resolution each time.
   - When a set is called for and the maintainer cannot make its ML-DSA member — it does not hold the private key, or the key is retired — it **MUST** refuse with `notSignable` and `postQuantumKeyUnavailable`, and **MUST NOT** answer with the classical proof alone. When it cannot read the principal's own document it refuses in the same way.

   The caller can add to the form with `recipientAcceptsProofSet` and cannot reduce it. It is told the form in no other member than `proof`.
10. Audit-log the sign with `{ who, when, entryId, envelope: { id, type, recipient }, outcome }`, and the cryptosuites it signed with. The audit MUST NOT include the envelope's `payload` (which may carry sensitive RP-side data).

### Serving 0.4 beside this version

A maintainer that serves 0.4 and earlier too signs those requests with one `eddsa-jcs-2022` proof, as those versions require, whatever the recipient's posture. For a principal that is `pq` it **SHOULD** refuse them instead, with `policyDeny`: every recipient that applies the posture rules refuses one proof from such a principal, and an error here is easier to act on than one there. A producer that calls a maintainer which does not serve 0.5 falls back to 0.4 as for any newer version of a task.

## Payload

`payload.entryId` (REQUIRED).

`payload.unsignedEnvelope` (REQUIRED) — the Trust Task envelope to sign. MUST NOT carry a `proof`. MUST set `issuer = principalDid`.

`payload.consumerContext` (optional).

`payload.stepUpProof` (REQUIRED on the resubmission a step-up next step asks for).

`payload.recipientAcceptsProofSet` (OPTIONAL) — `true`, the only value: the producer knows that the envelope's `recipient` accepts a proof set (producer item 8, consumer item 9a).

`payload.userVerification` (OPTIONAL; REQUIRED for an envelope item 7a covers that does not decline) — the principal's user verification of item 7a: a complete signed `task-consent/decision` addressed to the maintainer, over the envelope's digest (form 1), or `{ "remote": true }` (form 2).

## Response

`payload.signedEnvelope` — the supplied envelope with a `proof` attached: an object, one proof, or an array of two, a proof set (item 9a).

## Examples

### Initial request

```json
{
  "id": "sttsk-1234",
  "type": "https://trusttasks.org/spec/vault/sign-trust-task/0.5",
  "issuer": "did:peer:2.Ez6LSc…",
  "recipient": "did:web:vta.example",
  "issuedAt": "2026-05-27T08:48:00Z",
  "payload": {
    "entryId": "vault_01HZX2_did_self_issued",
    "unsignedEnvelope": {
      "id": "urn:uuid:b11a487f-e98c-4929-9ab9-c5dd210499d6",
      "type": "https://trusttasks.org/spec/acl/grant/0.5",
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
  "type": "https://trusttasks.org/spec/vault/sign-trust-task/0.5#response",
  "threadId": "sttsk-1234",
  "issuer": "did:web:vta.example",
  "recipient": "did:peer:2.Ez6LSc…",
  "issuedAt": "2026-05-27T08:48:00Z",
  "payload": {
    "signedEnvelope": {
      "id": "urn:uuid:b11a487f-e98c-4929-9ab9-c5dd210499d6",
      "type": "https://trusttasks.org/spec/acl/grant/0.5",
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

### Response with a proof set

The same request, where the principal's document lists an ML-DSA-65 key under `authentication` and the recipient's document is `hybrid` and the maintainer knows that it accepts a proof set:

```json
{
  "id": "sttsk-resp-1235",
  "type": "https://trusttasks.org/spec/vault/sign-trust-task/0.5#response",
  "threadId": "sttsk-1235",
  "issuer": "did:web:vta.example",
  "recipient": "did:peer:2.Ez6LSc…",
  "issuedAt": "2026-05-27T08:48:00Z",
  "payload": {
    "signedEnvelope": {
      "id": "urn:uuid:0d4c1a52-7f0e-4f0b-8f60-3e0c5f6b2a11",
      "type": "https://trusttasks.org/spec/acl/grant/0.5",
      "issuer": "did:webvh:QmTenant…:host.example:work-persona",
      "recipient": "did:webvh:QmRp…:host.example",
      "issuedAt": "2026-05-27T08:48:11.163Z",
      "payload": { "entry": { "subject": "did:example:test", "role": "admin" } },
      "proof": [
        {
          "type": "DataIntegrityProof",
          "cryptosuite": "eddsa-jcs-2022",
          "verificationMethod": "did:webvh:QmTenant…:host.example:work-persona#z6Mk…",
          "created": "2026-05-27T08:48:00Z",
          "proofPurpose": "authentication",
          "proofValue": "z47…"
        },
        {
          "type": "DataIntegrityProof",
          "cryptosuite": "mldsa65-jcs-2024",
          "verificationMethod": "did:webvh:QmTenant…:host.example:work-persona#key-5",
          "created": "2026-05-27T08:48:00Z",
          "proofPurpose": "authentication",
          "proofValue": "u…"
        }
      ]
    }
  },
  "proof": { "…": "…" }
}
```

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

**No silent downgrade.** The members of a set do not sign one another, so whoever forwards the envelope can drop the ML-DSA member and leave a valid classical proof. A `hybrid` or `pq` recipient detects that, because the principal's document publishes the key whose proof is missing. For the same reason the maintainer refuses rather than sign with one key when it cannot make the ML-DSA proof the rule calls for.

**Relationship to `proxyLogin` nonce.** `proxyLogin` carries an optional `nonce` that the maintainer embeds in the minted SIOP id_token. Sign-trust-task does not have a `nonce` field at the envelope level — if the recipient needs an anti-replay nonce, it lives in the task's `payload` (defined by the recipient's task type) and the consumer is responsible for populating it before submission. The maintainer just signs what's there.

### Correlation

**Proof purpose follows the document type.** A proof made for `assertionMethod` is an attestation a third party may rely on long after the exchange; one made for `authentication` shows that the issuer's controller produced an operational message. The maintainer decides which from the envelope's `type` and never from the consumer, so a consumer holding `SignTrustTask` cannot turn an operational request into something that reads as the principal's attestation, and a relying party that refuses `assertionMethod` on operational tasks accepts what the maintainer signs. The acceptable purposes are the ones the inner task's own specification names; a relying party checks the purpose against the key's verification relationship as usual.

**Issuer-DID exfiltration.** A misconfigured consumer that submits arbitrary envelopes risks the maintainer signing tasks the operator did not intend. Defence in depth:
* `SignTrustTask` is a separate capability from `ProxyLogin`. Operators can grant proxy-login without sign-trust-task to limit blast radius.
* Policy MAY restrict signing to a configured list of `envelope.type` values per consumer (e.g. an AI Agent Service might be limited to `vault/upsert/0.4` and `auth/refresh/0.2` only).
* Every signature is audited with `{ envelope.id, envelope.type, recipient }` so unexpected `type` values are detectable post-hoc.

### Retention

**Payload privacy in audit logs.** The envelope's `payload` is omitted from the maintainer's audit record because it can carry sensitive task-specific content (an ACL grant subject, a vault entry update, etc.). The audit records only the *fact* of the signature plus the envelope's `id`, `type`, and `recipient` — enough to correlate with other side-channel observations.

**Replay.** The maintainer's `id` is the idempotency key. A retry of the same sign-trust-task request id within the maintainer's idempotency window returns the same signed envelope (with the same `proof.created` timestamp). Different `id` = new signature (which will differ in `proof.created` and `proof.proofValue`). A repeat is harmless: a second signature is over the same envelope, whose `id` its recipient accepts once.

### Consent/purpose

The maintainer signs as the principal only for a consumer holding `SignTrustTask` on the entry, under its own policy. **Step-up disposition.** Sign-trust-task SHOULD require step-up at parity with `vault/proxy-login` — both produce credentials capable of authorising further actions at the RP. The default policy SHOULD demand recent UV ≤ 60 seconds. Where the policy calls for a step-up, the maintainer answers with a next step and signs only on the resubmission that carries the proof. Per [SPEC §7.3 item 13](/SPEC.md#73-specification-requirements) this specification describes that disposition rather than requiring it.
