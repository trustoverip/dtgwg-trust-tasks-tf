---
slug: device/disable
version: "0.2"
title: Device — Disable
summary: Disable a Companion or Service; the maintainer revokes its ACL entry and refuses subsequent authentication, but does not actively instruct the device to wipe its cache.
status: draft
targetFrameworkVersion: "0.7.0"
category: identity
keywords:
  - device
  - disable
  - revoke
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
  rationale: Disable is a state-changing operation that withdraws access — high-trust, audited.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: Disabling a device replayed after it has legitimately been re-enabled takes it out of service again, and the payload alone cannot distinguish a stale instruction from a current one.
sideEffects:
  level: mutating
  rationale: "Revokes a device's ACL entry and refuses its authentication; recoverable by re-enrolling."
subjectPath: /deviceId
exposure:
  discloses: none
  actsAsSubject: false
errorCodes:
  - code: device/disable:notFound
    meaning: No DeviceBinding with this id (or the consumer cannot see it).
    retryable: false
---

## Abstract

The **Device — Disable** Trust Task revokes a registered device's access without actively wiping its cache. Use it when you want to passively neutralise a device (e.g. a stale ChromeBook you've stopped using) but don't have evidence of compromise. For active wipe, use `device/wipe/0.2`.

## Conformance

Producer: populate `deviceId`. Consumer: verify `DeviceAdmin`, set `disabledAt = now`, revoke the device's ACL entry, expire its refresh tokens, emit `sync/event/0.2` of kind `acl.changed` with `change: "device_disabled"`, return the disabledAt time.

Disable is idempotent. A retry on an already-disabled device changes nothing, emits no second `sync/event`, and returns the original `disabledAt` with `changed: false`. A first disable returns `changed: true`.

## Changes from 0.1

- **One answer for a repeat.** 0.1 said a retry returns the original `disabledAt`, and also declared `alreadyDisabled` for the same case, so a maintainer could answer either way and a consumer had to handle both. Under [SPEC.md §7.2](/SPEC.md#72-consumer-requirements) *Relationship to idempotency* a setting operation whose target already has the requested state succeeds, and may report whether the call changed anything (trustoverip/dtgwg-trust-tasks-spec#38). 0.2 drops `alreadyDisabled` and adds a required `changed` to the response.
- The request and response are given as complete example documents.

`0.1` remains published. A consumer **SHOULD** read a 0.1 maintainer's `alreadyDisabled` as the success it now is, with `changed: false`.

## Payload

`deviceId` (REQUIRED), `reason` (optional, audit-logged).

## Request

```json
{
  "id": "urn:uuid:5a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d",
  "type": "https://trusttasks.org/spec/device/disable/0.2",
  "issuer": "did:key:z6MkpTHR8VNsBxYAAWHut2Geadd9jSwuBV8xRoAnwWsdvktH",
  "recipient": "did:web:vault.example",
  "issuedAt": "2026-12-17T09:00:00Z",
  "payload": {
    "deviceId": "dev_7f3a9c",
    "reason": "Stale laptop, no longer in use."
  }
}
```

## Response

`deviceId`, `disabledAt` and `changed`. A retry of the request above, after the first disable took effect:

```json
{
  "id": "urn:uuid:6b2c3d4e-5f60-4b7c-9d8e-0f1a2b3c4d5e",
  "type": "https://trusttasks.org/spec/device/disable/0.2#response",
  "threadId": "urn:uuid:5a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d",
  "issuer": "did:web:vault.example",
  "recipient": "did:key:z6MkpTHR8VNsBxYAAWHut2Geadd9jSwuBV8xRoAnwWsdvktH",
  "issuedAt": "2026-12-17T09:05:00Z",
  "payload": {
    "deviceId": "dev_7f3a9c",
    "disabledAt": "2026-12-17T09:00:01Z",
    "changed": false
  }
}
```

## Security & Privacy

### Data carried

The request carries a device identifier and an optional `reason`. The response carries the identifier, when the device was disabled and whether this call changed anything. `reason` is free text that is audit-logged: a caller **SHOULD NOT** put personal data in it.

**Defense in depth.** Disabling revokes server-side access; it does NOT instruct the device to wipe. A still-connected device sees its tokens expire and is locked out from re-authentication. If you suspect compromise, use `device/wipe/0.2`.

### Correlation

The `sync/event` the maintainer emits tells the consumer's other devices that this one was disabled. A repeat emits nothing, so the event stream shows each disable once.

### Retention

**Audit.** Logged with `{ who disabled, when, deviceId, reason? }`. The maintainer keeps the original `disabledAt` and reports it on every repeat. It does not overwrite it.

### Consent/purpose

A device is disabled at the instruction of a party holding `DeviceAdmin`, usually its owner. This specification describes the consequence and requires no particular consent ([SPEC §7.3](/SPEC.md#73-specification-requirements) item 13).
