---
slug: vtc/members/self-remove
version: "0.1"
title: VTC Members — Self-Remove
summary: A member removes themselves from a Verifiable Trust Community, choosing how their record is disposed of.
status: draft
targetFrameworkVersion: "0.5.0"
category: governance
keywords:
  - vtc
  - members
  - community
  - self-remove
authors:
  - Glenn Gore (https://github.com/stormer78)
parties:
  - role: member
    requirement: REQUIRED
    member: issuer
  - role: community maintainer
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: REQUIRED
  rationale: A member leaving the community is a significant, self-initiated action that MUST be attributable and non-repudiable.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: The member removes themselves irreversibly and under their own authority. Replayed after they rejoined, the document ejects them again on a decision they made about a membership that no longer exists.
sideEffects:
  level: destructive
  rationale: "With disposition purge the member's record is irreversibly erased; tombstone/historical are recoverable, but the task can destroy data, so it declares the strongest class."
consequences:
  - "Removes the caller from the community; with disposition purge this is irreversible."
exposure:
  discloses: none
  actsAsSubject: true
  rationale: "The subject is the authenticated caller acting on their own membership — the task exercises the member's own authority over their own record."
errorCodes:
  - code: vtc/members/self-remove:notMember
    meaning: The authenticated caller is not a member of this community, so there is nothing to remove.
    retryable: false
  - code: vtc/members/self-remove:lastRoleAssigner
    meaning: "The removal would end the last live holding of `vtc.roles.assign`, or leave fewer holders than the community's consent threshold for authority-conferring grants requires. The same check as vtc/members/role/set item 10."
    retryable: false
---

## Abstract

The **VTC Members — Self-Remove** Trust Task removes the calling member from the community. The subject is the authenticated caller — there is no target field — so `actsAsSubject` is true. The optional `disposition` chooses how the record is handled (`purge` erases it, `tombstone`/`historical` retain a marker); omitting it uses the community's policy default, and the response reports the concrete disposition applied.

## Conformance

Producer: optionally supply `disposition`. Carry a proof.

Consumer: verify the caller is a member; if not, return `notMember`. Apply the last-role-assigner check below. Apply the disposition (resolving `policydefault` to a concrete one), remove the member and end their access-control entry, and return `{ did, disposition, removed }`. Audit the departure.

**Removal ends the access-control entry.** Removing a member ends their access-control entry, whatever the `disposition`: a former member holds no authority at the community, and does not count toward any holder count. Before removing, the community **MUST** apply [`vtc/members/role/set`](../../role/set/0.2/spec.md) item 10 to the member's entry. If the member holds `vtc.roles.assign` and the removal would leave no other live holder of it, or fewer than the community's consent threshold for authority-conferring grants requires, refuse with `lastRoleAssigner`. That check is serialised with every move that confers `vtc.roles.assign` (role/set item 14). Without it, removal is a way around role/set's guard: the last holder could leave or be removed, and the community could never grant authority again ([#1218](https://github.com/trustoverip/dtgwg-trust-tasks-tf/issues/1218)). A holder can still leave while enough others remain.

## Security & Privacy

**Self-initiated and destructive.** Because a member can `purge` their own record irreversibly, the action is proof-REQUIRED and audited. The audit row survives even a purge, so the departure is never untraceable.
