---
slug: vtc/members/role/set
version: "0.2"
title: "VTC Members — Role Set"
summary: "An administrator moves a subject's community role with a compare-and-swap on the current role, carrying the administrative authority it implies and issuing the role credential; a demotion lands even while the credential signer is unavailable, its credential following."
status: draft
targetFrameworkVersion: "0.7.0"
category: governance
keywords:
  - vtc
  - members
  - community role
  - promote
  - demote
  - role credential
parties:
  - role: administrator
    requirement: REQUIRED
    member: issuer
    identifierScope: pairwise
  - role: community maintainer
    requirement: REQUIRED
    member: recipient
    identifierScope: public
proofRequirement:
  requirement: REQUIRED
  rationale: "A community role move can make a member an administrator or take that standing away, and issues the credential the subject presents its role with. It must be attributable to one administrator after the transport has closed — by the administrators asked to approve a parked move, by the subject a demotion is reported to, and by the audit trail."
issuedAtRequirement:
  requirement: REQUIRED
  rationale: "A role move overwrites the entry's role rather than incrementing it, so a stale copy applied out of order reinstates a role an administrator has already moved the subject off. The compare-and-swap on `fromRole` refuses most such copies, and the issue time bounds the window SPEC §7.2 item 11 must hold a duplicate for."
sideEffects:
  level: mutating
  rationale: "Moves the subject's community role, moves the administrative authority with it where that authority is the one the role implies, and issues a role credential at the new role — with the move, or for a demotion made while the community's credential signer is unavailable, as soon as it is available again. Recoverable by moving the role back, which issues another credential."
consequences:
  - "The subject holds the new community role, and — where its administrative authority was the one its previous role implied — the authority the new role implies, at its next authorization decision."
  - "A move away from an administrative role is a privilege reduction effective at once, not at the expiry of a session or token, and not at the issue of the new role credential."
  - "The subject is issued a role credential at the new role, in the response or — for a demotion answered `roleVacState: pending` — later, delivered to it. The credential it held before is not revoked by this task and stays verifiable until it expires."
subjectPath: /subject
exposure:
  discloses: metadata
  ingests: metadata
  actsAsSubject: false
  rationale: "The request names a DID, two roles and an operator-authored reason. The response returns the subject's access-control entry and the role credential issued to it — a credential naming the subject and the community, which the subject receives anyway and which a presentation must be signed by the subject to use."
retention:
  class: durable
  rationale: "The chain of role moves for a subject is how the community, and the subject, reconstruct how administrative standing was acquired and withdrawn, on whose word and on whose approval."
errorCodes:
  - code: vtc/members/role/set:notFound
    meaning: "`subject` holds no access-control entry at the community, or none the requester can reach."
    retryable: false
  - code: vtc/members/role/set:stateMismatch
    meaning: "The subject's current community role is not `fromRole`; the move was based on stale state. Re-read the member and send the move from the role it holds."
    retryable: true
    detailsSchema:
      type: object
      additionalProperties: false
      required: [currentRole]
      properties:
        currentRole: { type: string, minLength: 1, maxLength: 128 }
  - code: vtc/members/role/set:roleNotRecognized
    meaning: "`fromRole` or `toRole` is not a community role this community recognises."
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      required: [offendingRole]
      properties:
        offendingRole: { type: string, minLength: 1, maxLength: 128 }
  - code: vtc/members/role/set:roleNotAssignable
    meaning: "`toRole` or the subject's current role is `application`, which marks a non-member the community records for its resource grants rather than a role a member holds. A non-member is made a member with vtc/members/admit."
    retryable: false
  - code: vtc/members/role/set:delegationExceedsGranter
    meaning: "Under the new role the entry would hold administrative authority — a capability, or a capability to approve — that the requester does not hold itself."
    retryable: false
    detailsSchema:
      type: object
      additionalProperties: false
      required: [axes]
      properties:
        axes:
          type: array
          minItems: 1
          items:
            type: string
            enum: [capabilities, approveCapabilities]
  - code: vtc/members/role/set:lastRoleAssigner
    meaning: "The move would end the subject's role-assignment capability and leave no other live holder of it, or too few to meet the community's consent threshold for authority-conferring grants. Make another administrator, or lower the threshold, first."
    retryable: false
  - code: vtc/members/role/set:deniedByPolicy
    meaning: "The community's role-change policy refuses this move."
    retryable: false
related:
  - vtc/members/admit
  - vtc/members/make-membership
  - vtc/members/update
  - vtc/members/renew
  - vtc/members/credentials
  - vtc/members/authority-reduced-notice
  - vtc/admin/actions/show
  - acl/change-role
  - auth/step-up/approve-request
  - credential-exchange/issue
  - trust-task-next-step
---

## Abstract

**VTC Members — Role Set** moves a subject from one community role to another:
`member` to `admin`, `admin` to `member`, `member` to `moderator`, or to and
from a community's custom roles. The community role is the role a membership
holds — the one its role credential states — and at a Verifiable Trust
Community it also implies an administrative role: `admin` implies
`community-admin`, `moderator` implies `moderator`, `issuer` implies
`credential-officer`, and every other community role implies none.

The task is **state-checked**. The producer names the role the subject holds
(`fromRole`) and the one to move it to (`toRole`), and a mismatch is
`stateMismatch`, so a race against another administrator surfaces as a refusal
rather than a silent overwrite.

The move carries what a community role carries:

- **Administrative authority.** Where the entry's administrative authority is
  exactly the one its current community role implies, that authority follows
  the role: promoting a member to `admin` makes it a `community-admin`, and
  moving an `admin` to `member` withdraws it. Where the entry holds
  administrative authority stated on its own — granted, narrowed or qualified
  with [`acl/grant/0.5`](../../../../../acl/grant/0.5/spec.md) or
  [`acl/update/0.6`](../../../../../acl/update/0.6/spec.md) — that authority is
  kept, and only the community role moves.
- **The role credential.** A subject with a member record is issued a role
  credential at its new role, returned in the response and delivered to it.

**A demotion does not wait for a signature.** A community may sign its
credentials through a signer it operates but does not host in-process — at a
Verifiable Trust Community of key assurance level 2, its Verifiable Trust
Agent. When that signer is unavailable, the community cannot issue the role
credential. Under 0.1 the response had to carry the credential, so the move
could not complete, and a community that could not sign had to refuse a
demotion: the administrator being removed kept their authority for as long as
the signer was down. Under 0.2 a **demotion** lands at once, the response says
the credential is **pending** (`roleVacState: pending`), and the community
issues and delivers it when its signer returns. A move that is **not** a
demotion still requires its credential, and is refused with `unavailable`
while the signer is down.

**Why a task of its own.** A community role is the community's notion, not the
access-control list's. [`acl/change-role/0.3`](../../../../../acl/change-role/0.3/spec.md)
moves an entry's administrative role, a ceiling over capabilities, which is the
same operation at any maintainer. Moving a community role also means issuing
a membership's role credential and applying the community's own role-change
policy, and neither belongs in a generic access-control task.
[`vtc/members/update/0.1`](../../../update/0.1/spec.md) also accepts a `role`, for
any role but `admin`. This task can move any assignable role, `admin` included,
and adds the compare-and-swap.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.7.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

## Changes from 0.1

- **A pending role credential.** The `#response` gains `roleVacState`
  (`issued` or `pending`), present exactly where 0.1 required `roleVac`.
  `roleVac` is now present exactly when `roleVacState` is `issued`. A
  demotion made while the community's credential signer is unavailable lands
  and answers `pending` (item 17); the community owes the subject the
  credential and issues it when the signer returns (item 18).
- **Everything else needs its credential first.** A move that is not a
  demotion obtains its role credential before anything is written, and is
  refused with the standard `unavailable` code, writing nothing, when it
  cannot (item 16). 0.1 did not say when the credential was issued relative to
  the write.
- **No other signer.** A community **MUST NOT** issue the credential with a
  key other than the one it issues role credentials with to avoid a pending
  answer (item 19).
- **Demotion** is defined (Definitions), and the request and every refusal
  are unchanged. The error codes are 0.1's.

`0.1` remains published. A requester reading a 0.1 response may assume
`roleVac` is present whenever the subject has a member record and `changed`
is true; a community that can answer `pending` **MUST** therefore serve this
task at 0.2, and **MUST NOT** answer a 0.1 request with a move whose
credential it could not issue — it refuses that request with `unavailable`
instead, demotion or not.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **producer** (`issuer`) supplies `subject`, `fromRole` — the role it read from the community, never one it assumes — and `toRole`, optionally `reason`, and carries a proof. A producer reading a response **MUST** read `roleVacState` and **MUST NOT** infer from an absent `roleVac` that the subject has no member record.

A conforming **community** (`recipient`) checks, in this order, before its policy runs:

1. **The requester holds `vtc.roles.assign`** — read from the signer's live access-control entry, or for a delegated signing key ([`auth/signing-key/enroll`](../../../../../auth/signing-key/enroll/0.2/spec.md)) the entry of the identity it acts for, at execution time; an entry that has expired or is suspended holds nothing. Else `permissionDenied`.
2. **The subject is not the requester.** Nobody moves their own community role, in either direction: a promotion would be self-elevation, and a demotion of oneself is still a change to an administrator's standing that another administrator should make. `permissionDenied`, naming this task as what another administrator would send.
3. **The subject holds an entry.** Else `notFound`, which the community **MUST** also answer for an entry the requester may not see, whether or not it exists.
4. **The roles are assignable.** Either role not recognised is `roleNotRecognized`, naming it. `application` as `toRole`, or as the role the entry holds, is `roleNotAssignable`.
5. **The entry holds `fromRole`.** Else `stateMismatch`, with the role it holds in `details.currentRole`.
6. **The requester covers the entry.** Its own entry **MUST** hold every capability, at every qualifier, that the subject's entry holds, else `permissionDenied`: moving a role re-grants the entry, and nobody re-grants authority they could not have granted.

Then:

7. **A move to the role already held** — `fromRole` equal to `toRole` — changes nothing. The community answers with `changed: false` and the entry, writes nothing, issues no credential, asks for no step-up or approval, and omits `roleVacState` and `roleVac`. Setting a role is a state, so a repeated request for it succeeds ([SPEC §7.2](/SPEC.md#72-consumer-requirements), "A target already in the requested state").
8. **The resulting entry.** The community computes the entry as it will stand: the community role set to `toRole`; the administrative authority set to the one `toRole` implies when the entry's administrative authority is exactly the one `fromRole` implies, and otherwise kept unchanged. Every other member of the entry is kept.
9. **Bounded by the requester.** The resulting entry's effective capabilities and capabilities to approve **MUST** lie within the requester's own, else `delegationExceedsGranter`, naming the axes that do not.
10. **The last role assigner.** A move that ends the subject's `vtc.roles.assign` **MUST** be refused with `lastRoleAssigner` when no other live holder of it would remain, or when fewer would remain than the community's consent threshold for authority-conferring grants requires. A community that could no longer grant or consent to authority could not repair itself.
11. **The community's role-change policy decides** whether the move happens now, is referred for other administrators' approval, or is refused (`deniedByPolicy`). The policy sees the requester's role, the subject's current role, `toRole`, whether the move confers or withdraws administrative authority, and whether it is a demotion. It **MUST NOT** be able to widen items 1 to 10, nor choose a different role.

When the community holds the move:

12. **Re-authentication bound to this document.** A community that asks the requester for a step-up before it executes a move asks for one bound to a digest of this document's `type` and whole `payload`, as [`auth/step-up/approve-request/0.7`](../../../../../auth/step-up/approve-request/0.7/spec.md) defines a bound step-up and delivers it inline. It **MUST NOT** elevate a session to do so. A gesture recorded for one move **MUST NOT** authorize any other, and **MUST** be spent by the move it authorizes in the same write as the entry (item 15). A move refused with `unavailable` (item 16) writes nothing, so its gesture is not spent, and the same move sent again finds it.
13. **A parked move.** A move the community parks for other administrators' approval is answered with [`trust-task-next-step/0.1`](../../../../../trust-task-next-step/0.1/spec.md) as [`vtc/admin/actions/show/0.3`](../../../../admin/actions/show/0.3/spec.md) describes. An approval **MUST** count only from a holder of the capability the move confers or withdraws who is neither the requester nor the subject. When the approvals are complete the community executes the parked document itself, **exactly once**, and **MUST** first re-run items 1 to 11 against the community as it is then. It answers on the request's `threadId` with this task's `#response` or a `trust-task-error`. A parked move that is not a demotion and whose credential cannot be issued when its approvals complete **MUST NOT** execute; the community keeps it parked and executes it when its signer is available again, re-running items 1 to 11 then, until the parked action expires.

On execution:

14. **Serialised.** The community **MUST** serialise the check of item 5 with the write, so that two concurrent moves of one subject cannot both pass it, and **MUST** serialise every move that confers `vtc.roles.assign` with every other, so that the check of item 10 and the count it relies on cannot interleave. Where it obtains a credential (item 16) outside that serialisation, it **MUST** re-run item 5 under it, and **MUST** discard the credential, delivering and recording nothing, when the check then fails.
15. **Written and applied at once.** It **MUST** write the entry of item 8, setting `updatedAt` and `updatedBy`, and **MUST** apply it at the subject's next authorization decision. A move that withdraws administrative authority **MUST NOT** wait for a session, token, cached decision or credential, and **MUST** re-evaluate the entries whose `delegatedBy` is the subject.
16. **A move that is not a demotion is credentialed first.** Where the subject has a member record and the move is not a demotion, the community **MUST** obtain the role credential at `toRole` before it writes anything — the entry, the spent gesture of item 12, or the audit row of an executed move. If its credential signer is unavailable it **MUST** refuse the move with the standard `unavailable` code ([SPEC §8.3](/SPEC.md#83-standard-error-codes)), `retryable: true`, and write nothing. It **MUST NOT** answer `pending` for such a move: authority conferred without the credential that evidences it is the state this item exists to prevent.
17. **A demotion is not held for its credential.** Where the subject has a member record and the move is a demotion, the community **MUST** attempt to issue the role credential at `toRole`, and **MUST NOT** wait on an unavailable signer for longer than it would hold any request open. If the credential is issued, it answers `roleVacState: issued` with it in `roleVac`. If its credential signer is unavailable, it **MUST NOT** refuse the move for that reason. It **MUST** write, in the same write as the entry of item 15, a durable record that the subject is owed a role credential, and answers `roleVacState: pending` with no `roleVac`. It answers `pending` only because its signer is unavailable, never as a matter of policy or load.
18. **An owed credential.** When its credential signer is available again, the community **MUST** issue each owed role credential at the community role the subject holds **at that time** — which may no longer be `toRole`, if another move followed — record it as the membership's role credential, clear the record of item 17, and deliver it to the subject as it does on a join approval, over [`credential-exchange/issue`](../../../../../credential-exchange/issue/0.1/spec.md), holding one it cannot deliver for the subject's next contact. A membership is owed at most one credential: a later move replaces the record rather than adding to it, and a move that issues its credential clears it. A membership that has ended is owed nothing. Until the owed credential is issued, the community **MUST NOT** go on treating the credential the subject held before as the membership's role credential: a read of the membership's credentials ([`vtc/members/credentials`](../../../credentials/0.1/spec.md)) returns none.
19. **No other signer.** The community **MUST NOT** issue a role credential with any key other than the one it issues role credentials with, or through any signer other than the one it uses for them, to avoid a refusal of item 16 or a `pending` answer of item 17. A community whose signer is unavailable answers as those items say.
20. **The role credential when the signer is available.** Where the subject has a member record and the credential is issued with the move, the community **MUST** record it as the membership's role credential and return it as `roleVac`, with `roleVacState: issued`. It **SHOULD** deliver it to the subject as it does on a join approval; that delivery is best effort, and the credential is in the response whether or not it succeeds. A subject with an entry and no member record has no role credential; none is issued or owed, and `roleVacState` is omitted.
21. **A demoted administrator is told.** A move that withdraws administrative authority from the subject **MUST** be followed by [`vtc/members/authority-reduced-notice/0.1`](../../../authority-reduced-notice/0.1/spec.md) to the subject, saying whether any other administrator agreed. The notice does not wait for an owed credential.
22. **Audited.** The community **MUST** audit the move: the requester, the subject, `fromRole`, `toRole`, the administrative authority before and after, how it was allowed (`approval`), the parked action's identifier when there was one, `reason`, and whether the role credential was issued or is owed. It **MUST** audit the later issue of an owed credential as its own event, naming the move that owed it. A withdrawal of administrative authority that no other administrator agreed to **SHOULD** be audited at the community's highest severity.

## Authorization

The authority this task presupposes is the **`vtc.roles.assign` capability at the community**, held over everything the subject's entry holds — the standing to say which role a member holds — read from the signer's access-control entry (or the entry a delegated signing key acts for) at execution time. Verifying the proof establishes who asked, never that they may ([SPEC §7.2](/SPEC.md#72-consumer-requirements) item 10). A move that confers administrative authority is a delegation of it, and is further bounded by the requester's own entry (item 9): nobody delegates what they do not hold. `stateMismatch` is a concurrency failure, not a permission one, and `unavailable` is neither.

**The policy decides; it does not authorize.** The community's role-change policy can refuse or refer a move; it cannot allow one the checks above refuse, and it cannot choose a different role.

**The model this task is designed for.** A community implementing administrator step-up asks the requester for a re-authentication bound to this one document (item 12) before it executes a move that widens administrative authority — a promotion to `admin` in particular — and before it parks one. A community requiring consent for authority-conferring grants parks a move that confers such a capability (`vtc.roles.assign` among them) until other holders of it agree (item 13). A move that withdraws another administrator's authority is, at such a community, held for the requester's bound re-authentication and the consent of a party other than both the requester and the subject; where no such party exists, it proceeds, is reported to the subject (item 21) and is audited at the highest severity. In the Verifiable Trust Infrastructure these are VTI-OPS-050/051, VTI-APV-018 and VTI-APV-019. Whether a step-up or consent is required, and for which moves, is the community's policy, which this specification does not declare ([SPEC §7.3](/SPEC.md#73-specification-requirements) item 13).

The approvers' own signed decisions, not the requester's proof, carry their consent. The requester's re-authentication is evidence that the requester took this decision, never that anyone else agreed to it.

## Definitions

- **Community role** — the role a membership holds (`member`, `moderator`, `issuer`, `admin`, `custom:<name>`), in the community's wire form, as [`vtc/_shared/0.1/member.schema.json`](../../../../_shared/0.1/member.schema.json) carries it. In an `AclEntry` 0.2 it travels in `ext["org.openvtc"].communityRole`; `entry.role` is the administrative role.
- **Implied administrative authority** — the administrative role a community role implies, at its full ceiling: `admin` → `community-admin`, `moderator` → `moderator`, `issuer` → `credential-officer`; any other community role, none.
- **Demotion** — a move whose resulting entry (item 8) holds no capability, and no capability to approve, that the subject's current entry does not hold, **and** which either withdraws some administrative authority from the entry or has `toRole` `member`. `admin` → `member`, `admin` → `moderator` and `custom:<name>` → `member` are demotions. `member` → `custom:<name>` is not, even where it moves no administrative authority: the credential it issues states a role relying parties may grant things for, and nothing is urgent about issuing it. A move that both withdraws one capability and confers another is not a demotion.
- **Credential signer** — the key, and the service holding it, with which the community issues role credentials: at a Verifiable Trust Community of key assurance level 2, its Verifiable Trust Agent. It is a dependency the community operates, so its failure is answered `unavailable`, never `indeterminate` ([SPEC §8.3](/SPEC.md#83-standard-error-codes)).
- **Owed role credential** — the record a demotion answered `pending` writes (item 17): that the subject's membership is owed a role credential at its current community role.
- **`application` entry** — an access-control entry of the `application` community role: a non-member the community records because it holds resource grants. It is never a membership, and no role moves onto or off it here.
- **Role credential** (`roleVac`) — a Verifiable Authority Credential the community issues to a member, whose `credentialSubject.authority` is `{ scope: <community DID>, actions: ["role:<name>"] }`.
- `AclEntry` — see [`acl/_shared/0.2/acl-entry.schema.json`](../../../../../acl/_shared/0.2/acl-entry.schema.json). `Approval` — see [`vtc/_shared/0.1/admission.schema.json`](../../../../_shared/0.1/admission.schema.json).

## Request

The administrator sends the community the subject, the role it holds and the role to move it to. The payload is described by [`payload.schema.json`](payload.schema.json), and is unchanged from 0.1.

### Promote a member to admin

```json
{
  "id": "urn:uuid:7d1e2f30-4a5b-4c6d-8e9f-0a1b2c3d4e5f",
  "type": "https://trusttasks.org/spec/vtc/members/role/set/0.2#request",
  "issuer": "did:web:carol.example",
  "recipient": "did:webvh:QmCommunity:community.example",
  "issuedAt": "2026-10-30T09:00:00Z",
  "threadId": "urn:uuid:7d1e2f30-4a5b-4c6d-8e9f-0a1b2c3d4e5f",
  "payload": {
    "subject": "did:web:bob.example",
    "fromRole": "member",
    "toRole": "admin",
    "reason": "Takes over moderation of the events programme."
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:web:carol.example#key-1",
    "created": "2026-10-30T09:00:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z5RoleSetExampleProofValue"
  }
}
```

### Demote an admin to member

```json
{
  "id": "urn:uuid:1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d",
  "type": "https://trusttasks.org/spec/vtc/members/role/set/0.2#request",
  "issuer": "did:web:carol.example",
  "recipient": "did:webvh:QmCommunity:community.example",
  "issuedAt": "2026-12-21T14:00:00Z",
  "threadId": "urn:uuid:1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d",
  "payload": {
    "subject": "did:web:dave.example",
    "fromRole": "admin",
    "toRole": "member",
    "reason": "Administrator key reported lost."
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:web:carol.example#key-1",
    "created": "2026-12-21T14:00:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z5RoleSetDemoteExampleProofValue"
  }
}
```

## Response

The community answers with the subject's community role as it now stands, the entry that holds it and, for a member, whether the role credential at the new role was issued — with it — or is owed: the sub-schema reachable via `$anchor: "response"` in [`payload.schema.json`](payload.schema.json). A held move is first answered as items 12 and 13 describe, and this response follows when it executes. A refusal is a `trust-task-error`.

### Promoted

The promotion above, once Carol's bound re-authentication was recorded and another administrator approved it. Bob's administrative authority was the one `member` implies (none), so it follows the role: he is now a `community-admin`.

```json
{
  "id": "urn:uuid:8e2f3041-5b6c-4d7e-9f0a-1b2c3d4e5f60",
  "type": "https://trusttasks.org/spec/vtc/members/role/set/0.2#response",
  "issuer": "did:webvh:QmCommunity:community.example",
  "recipient": "did:web:carol.example",
  "issuedAt": "2026-10-30T09:20:00Z",
  "threadId": "urn:uuid:7d1e2f30-4a5b-4c6d-8e9f-0a1b2c3d4e5f",
  "payload": {
    "subject": "did:web:bob.example",
    "role": "admin",
    "previousRole": "member",
    "changed": true,
    "approval": "approved",
    "entry": {
      "subject": "did:web:bob.example",
      "role": "community-admin",
      "act": { "scope": "all" },
      "keys": { "scope": "none" },
      "capabilities": { "scope": "ceiling" },
      "approve": { "scope": "all" },
      "approveCapabilities": { "scope": "ceiling" },
      "delegatedBy": "did:web:carol.example",
      "createdAt": "2026-06-01T00:00:00Z",
      "createdBy": "did:web:carol.example",
      "updatedAt": "2026-10-30T09:20:00Z",
      "updatedBy": "did:web:carol.example",
      "ext": { "org.openvtc": { "communityRole": "admin" } }
    },
    "roleVacState": "issued",
    "roleVac": {
      "@context": ["https://www.w3.org/ns/credentials/v2"],
      "type": ["VerifiableCredential", "DTGCredential", "AuthorityCredential"],
      "issuer": "did:webvh:QmCommunity:community.example",
      "validUntil": "2026-11-29T09:20:00Z",
      "credentialSubject": {
        "id": "did:web:bob.example",
        "authority": { "scope": "did:webvh:QmCommunity:community.example", "actions": ["role:admin"] }
      }
    }
  }
}
```

The credential is abbreviated here; the community returns it whole, proof included.

### Demoted while the credential signer is unavailable

The demotion above, at a community whose Verifiable Trust Agent is unreachable. Dave's `community-admin` authority is withdrawn at once and he is sent the notice of item 21; his `role:member` credential is owed, and reaches him when the community can sign it.

```json
{
  "id": "urn:uuid:2b3c4d5e-6f70-4b8c-9d0e-1f2a3b4c5d6e",
  "type": "https://trusttasks.org/spec/vtc/members/role/set/0.2#response",
  "issuer": "did:webvh:QmCommunity:community.example",
  "recipient": "did:web:carol.example",
  "issuedAt": "2026-12-21T14:00:02Z",
  "threadId": "urn:uuid:1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d",
  "payload": {
    "subject": "did:web:dave.example",
    "role": "member",
    "previousRole": "admin",
    "changed": true,
    "approval": "policyAllowed",
    "entry": {
      "subject": "did:web:dave.example",
      "role": "member",
      "act": { "scope": "none" },
      "keys": { "scope": "none" },
      "capabilities": { "scope": "none" },
      "createdAt": "2026-06-01T00:00:00Z",
      "createdBy": "did:web:carol.example",
      "updatedAt": "2026-12-21T14:00:02Z",
      "updatedBy": "did:web:carol.example",
      "ext": { "org.openvtc": { "communityRole": "member" } }
    },
    "roleVacState": "pending"
  }
}
```

### Refused: a promotion while the credential signer is unavailable

The promotion above, sent while the community's Verifiable Trust Agent is unreachable. Nothing was written, and Carol's bound re-authentication was not spent; she sends the move again later.

```json
{
  "id": "urn:uuid:3c4d5e6f-7081-4c9d-8e1f-2a3b4c5d6e7f",
  "type": "https://trusttasks.org/spec/trust-task-error/0.6",
  "issuer": "did:webvh:QmCommunity:community.example",
  "recipient": "did:web:carol.example",
  "issuedAt": "2026-10-30T09:00:03Z",
  "threadId": "urn:uuid:7d1e2f30-4a5b-4c6d-8e9f-0a1b2c3d4e5f",
  "payload": {
    "code": "unavailable",
    "message": "The community cannot issue role credentials at the moment; nothing was changed.",
    "retryable": true
  }
}
```

### Refused: the role moved underneath

```json
{
  "id": "urn:uuid:9f304152-6c7d-4e8f-a01b-2c3d4e5f6071",
  "type": "https://trusttasks.org/spec/trust-task-error/0.6",
  "issuer": "did:webvh:QmCommunity:community.example",
  "recipient": "did:web:carol.example",
  "issuedAt": "2026-10-30T09:00:01Z",
  "threadId": "urn:uuid:7d1e2f30-4a5b-4c6d-8e9f-0a1b2c3d4e5f",
  "payload": {
    "code": "vtc/members/role/set:stateMismatch",
    "message": "did:web:bob.example holds the role moderator, not member.",
    "retryable": true,
    "details": { "currentRole": "moderator" }
  }
}
```

The administrator re-reads the member and, if the move still makes sense, sends it from `moderator`.

## Security & Privacy

**Why only a demotion may be pending.** The two directions fail differently when the community cannot sign. A demotion refused because the signer is down keeps authority that administrators decided to withdraw, for as long as the signer stays down — and a signer outage is something an attacker can cause. Letting it land costs nothing in authority: what the subject may do at the community is read from the entry at each decision (item 15), never from the credential, and the credential the subject held before stays verifiable until it expires under 0.1 as well. A promotion or lateral move that landed without its credential would put the community's record and the subject's evidence out of step in the other direction: authority conferred at the community, recorded nowhere the credential signer saw, at a moment when the signer — the party whose signing record an incident review relies on — could not be consulted. Nothing about a promotion is urgent enough to justify that, and it was usually held for a step-up or approvals anyway; refusing it with `unavailable`, retryable, writing nothing (item 16) costs the administrator a resend.

**The previous role credential outlives the move.** A role credential states the role a member held when it was issued, and this task does not revoke the one it replaces. A member demoted from `admin` can therefore still present a credential saying `role:admin` until that credential's `validUntil` — whether the new credential was issued with the move or is owed. A community **SHOULD** issue role credentials short-lived for that reason, and a relying party that needs a member's *current* role **SHOULD** treat a role credential as evidence of the role at issuance only. Authority at the community itself never rests on the credential: it is read from the entry at each decision (item 15).

**An owed credential is issued for the role held then.** The record of item 17 says a credential is owed, not which role it states, so that a demotion followed by another move while the signer is down cannot end with the subject receiving a credential for a role it no longer holds (item 18).

**No fallback signer.** A community that, rather than answer `pending` or `unavailable`, signed the credential with a key held in-process would undo what operating a separate credential signer is for (item 19).

**Promotion is the high-value target.** A move to `admin` confers the power to grant authority. That is why the requester must already hold that power over everything the subject holds (items 1, 6 and 9), why the move can be held for a re-authentication bound to this one document rather than to a session (item 12) — a session elevation would let a process holding the requester's signing key spend it on moves the requester never saw — and why a community can require other holders' consent (item 13).

**A demotion is not deferred.** Withdrawn authority applies at the subject's next authorization decision, and the subject's delegations are re-evaluated (item 15). A demotion that waited for a session to expire, or for a signer to return, would leave a window in which the administrator being removed still acts as one.

### Data carried

The request carries a DID, two community roles and an optional reason of at most 1024 characters. `reason` lands in the audit trail and is shown to the administrators asked to approve a parked move, and — for a demotion — in the notice the subject receives (item 21). A producer **MUST NOT** put a third party into it, and **SHOULD** write it for the subject as well as the approvers.

The response returns the subject's access-control entry and, for a member, the role credential issued to it or the statement that it is owed. Both are the community's records about the subject, returned to an administrator entitled to change them. The credential is the subject's to hold, and a presentation of it must be signed by the subject to be of use. `roleVacState` discloses to the requester that the community's credential signer was unavailable at that moment, which the requester, an administrator, is entitled to know.

### Correlation

The community maintainer is addressed by its public DID, the identifier members, administrators and verifiers already know it by. The administrator declares `identifierScope: pairwise`: the audit trail must name the same administrator over time, and nothing here needs anyone outside the community to recognise them.

Each move links the subject's DID to a role at the community, durably, in the entry, the role credential and the audit trail. The role credential is presented by the subject at its own discretion. A relying party that sees two of them can tell the subject's role changed between their issuance; an owed credential's `validFrom` is the time it was issued, not the time of the move, and a relying party **MUST NOT** read it as the time of the move.

### Retention

Durable. The entry lasts as long as the subject's standing. The audit row of each move — who moved whom, between which roles, with what administrative authority before and after, on whose approval, why, and whether its credential was issued or owed — outlasts it, because the chain of moves is how the community and the subject reconstruct how administrative standing was acquired and withdrawn. The record of an owed credential (item 17) is kept only until the credential is issued or the membership ends. A community **SHOULD** keep the audit rows on the same schedule as its other records of granted and withdrawn authority.

### Consent/purpose

The purpose is the community's governance of who holds which role. The `reason` is collected for the community's accountability, for the approvers of a parked move and for a demoted subject, and **SHOULD NOT** be reused for anything else. The subject's consent is not sought: a role is the community's decision about its own membership. A demoted administrator is told (item 21), so that the reduction is never silent. Whether a move needs a second administrator, or a step-up, is the community's policy; this specification describes the model and does not require a gate ([SPEC §7.3](/SPEC.md#73-specification-requirements) item 13).
