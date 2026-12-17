---
slug: vtc/members/admin-remove
version: "0.1"
title: VTC Members — Admin-Remove
summary: An administrator removes a member from the community, choosing the record disposition and recording a reason.
status: draft
targetFrameworkVersion: "0.5.0"
category: governance
keywords:
  - vtc
  - members
  - community
  - admin-remove
authors:
  - Glenn Gore (https://github.com/stormer78)
parties:
  - role: administrator
    requirement: REQUIRED
    member: issuer
  - role: community maintainer
    requirement: REQUIRED
    member: recipient
proofRequirement:
  requirement: REQUIRED
  rationale: An admin removing another member is a high-trust, irreversible-capable action; it MUST be attributable to the operator who ordered it.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: Administrative removal ejects a member irreversibly. Replayed after they rejoined it ejects them again, and the community's record then shows two removals with one decision behind them.
sideEffects:
  level: destructive
  rationale: "With disposition purge the member's record is irreversibly erased; the task can destroy data, so it declares the strongest class."
consequences:
  - "Removes the target member; with disposition purge this is irreversible."
subjectPath: /did
exposure:
  discloses: none
  actsAsSubject: false
errorCodes:
  - code: vtc/members/admin-remove:notFound
    meaning: No member with the supplied did exists.
    retryable: false
  - code: vtc/members/admin-remove:lastRoleAssigner
    meaning: "The removal would end the last live holding of `vtc.roles.assign`, or leave fewer holders than the community's consent threshold for authority-conferring grants requires. The same check as vtc/members/role/set item 10."
    retryable: false
---

## Abstract

The **VTC Members — Admin-Remove** Trust Task lets an administrator remove another member, identified by `did`, with an optional `disposition` and an operator `reason` recorded in the audit trail. The counterpart to [`vtc/members/self-remove`](../../self-remove/0.1/) for the admin-initiated case.

## Conformance

Producer: supply `did`; optionally `disposition` and `reason`. Carry a proof.

Consumer: verify the community-admin capability. Resolve the member; if none, return `notFound`. Apply the last-role-assigner check below. Apply the disposition, remove the member and end their access-control entry, and return `{ did, disposition, removed }`. Audit the removal with the operator `reason`.

**Removal ends the access-control entry.** Removing a member ends their access-control entry, whatever the `disposition`: a former member holds no authority at the community, and does not count toward any holder count. Before removing, the community **MUST** apply [`vtc/members/role/set`](../../role/set/0.1/spec.md) item 10 to the member's entry. If the member holds `vtc.roles.assign` and the removal would leave no other live holder of it, or fewer than the community's consent threshold for authority-conferring grants requires, refuse with `lastRoleAssigner`. That check is serialised with every move that confers `vtc.roles.assign` (role/set item 14). Without it, removal is a way around role/set's guard: the last holder could leave or be removed, and the community could never grant authority again ([#1218](https://github.com/trustoverip/dtgwg-trust-tasks-tf/issues/1218)). A holder can still leave while enough others remain.

## Security & Privacy

**High-trust and destructive.** Removing another member — irreversibly under `purge` — is proof-REQUIRED and audited with the operator's reason. In deployments that require a second approver for member removal, the maintainer gates this task behind the community's confirm flow; that gate is applied at the enforcement point and is orthogonal to this payload.
