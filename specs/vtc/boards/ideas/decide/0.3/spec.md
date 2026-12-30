---
slug: vtc/boards/ideas/decide
version: "0.3"
extends: "0.2"
title: "VTC Boards — Ideas — Decide"
summary: "A facilitator accepts a proposed idea — opening an election for it from the board's template — declines it, merges it into another, or moves a declined idea back to proposed."
status: draft
targetFrameworkVersion: "0.8.0"
category: governance
keywords: [vtc, boards, unconference, ideas, elections]
parties:
- role: facilitator
  requirement: REQUIRED
  member: issuer
  identifierScope: any
- role: community maintainer
  requirement: REQUIRED
  member: recipient
  identifierScope: public
proofRequirement:
  requirement: REQUIRED
  rationale: "Accepting opens an election and declining takes an idea down; both must stay attributable to the facilitator."
issuedAtRequirement:
  requirement: REQUIRED
  rationale: "Consequential, so SPEC §7.3 item 17 sets REQUIRED as the floor. A replayed accept would be refused, but a replayed reopen could undo a later decline."
sideEffects:
  level: mutating
  rationale: "Accepting opens an election, which cannot be undone except by cancelling it; declining and merging change the idea's state."
retryClass: harmless
exposure:
  discloses: metadata
  ingests: metadata
  actsAsSubject: false
  rationale: "In: the decision and its reason. Out: the idea as decided."
retention:
  class: durable
  rationale: "The decision, its reason and the election it opened are board records."
errorCodes:
- code: vtc/boards/ideas/decide:rosterNotListable
  meaning: "The board's audience is an event whose roster is `hidden` or `anonymous`: an idea's election there would list its registrants to every party it lists (VTI-VOT-015), and an anonymous registrant has no identifier to list, so no idea on it is accepted (VTI-EVT-250, VTI-BRD-030)."
  retryable: false
- code: vtc/boards/ideas/decide:notFound
  meaning: "No board the caller may see has this identifier (VTI-BRD-003)."
  retryable: false
- code: vtc/boards/ideas/decide:ideaNotFound
  meaning: "No idea on this board the caller may see has this identifier."
  retryable: false
- code: vtc/boards/ideas/decide:stateInvalid
  meaning: "The decision does not apply to the idea's state: `accept`, `decline` and `merge` need `proposed` (and not being opened); `reopen` needs `declined` while proposals are open."
  retryable: false
- code: vtc/boards/ideas/decide:ownIdea
  meaning: "The caller proposed this idea and another facilitator of the board exists (VTI-BRD-013)."
  retryable: false
- code: vtc/boards/ideas/decide:mergeTargetInvalid
  meaning: "`mergeInto` names the idea itself, an idea on another board, or one that is `withdrawn`, `declined` or `merged`."
  retryable: false
- code: vtc/boards/ideas/decide:reasonRequired
  meaning: "`decline` carries no `reason`."
  retryable: false
- code: vtc/boards/ideas/decide:votingClosed
  meaning: "`accept` after the board's voting window has closed."
  retryable: false
- code: vtc/boards/ideas/decide:electionRefused
  meaning: "The community or the ballot box refused the election; the idea stays `proposed` and `opening.refusal` carries the code."
  retryable: false
related:
- vtc/boards/ideas/select
- vtc/elections/create
- vtc/elections/show
---
## Abstract

The **VTC Boards — Ideas — Decide** Trust Task is how a facilitator moves a proposed idea along (VTI-BRD-013):

- `accept` opens one election for the idea from the board's template, with the idea's title and description in its manifest (VTI-BRD-031). The idea becomes `open` only once the ballot box has registered the election; until then facilitators see it `proposed` with `opening`, and the community keeps trying, as it does for every election it creates.
- `decline` takes the idea down, with a reason the board's audience sees.
- `merge` folds the idea into another on the same board.
- `reopen` moves a declined idea back to `proposed` while proposals are open.

A facilitator does not decide their own idea while another facilitator of the board exists.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.8.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

It implements the Community Boards chapter of the Verifiable Trust Infrastructure specification (VTI-BRD-001 – VTI-BRD-080). The design is recorded in the VTC boards design note (Verifiable Trust Infrastructure, `docs/05-design-notes/vtc-boards.md`).

## Changes from 0.2

**An idea's election is created under the rules of [`vtc/elections/create/0.6`](../../../../elections/create/0.6/spec.md)** (VTI-VOT-066; Conformance item 3). `0.2` had the community create it "as `vtc/elections/create` would" and named no version, so an election could still be opened without a crowd floor.

- It is registered with [`voting/election/register/0.5`](../../../../../voting/election/register/0.5/spec.md) and no earlier version. A ballot box that does not serve it refuses the election.
- A template with `resultsBeforeClose` true opens no election. It is corrected with [`vtc/boards/update`](../../../update/0.2/spec.md) first.
- After voting closes the community states how many tickets it issued, and nothing of the election is disclosed where they were fewer than the floor.
- The idea's `election` says so, in the members `vtc/boards/_shared/0.3` adds: `ballotSecrecy`, `crowdFloor` and `noResult`, as [`vtc/boards/show/0.3`](../../../show/0.3/spec.md) describes them.

The request is unchanged, the response gains only optional members, and every error code is kept, so this version declares `extends: "0.2"`. An election already open when the community starts to follow this version keeps the rules it was registered under. `0.2` remains published.

## Changes from 0.1 to 0.2

`0.2` followed `vtc/boards/_shared/0.2`, whose board may have an event as its audience (VTI-EVT-250), and states what accepting an idea on such a board does (Conformance item 3):

- **The roll names the registrants going and the hosts.** An idea's election on an event board is enfranchised by roll rule `listed`, naming the event's registrants who are going and its hosts, as the community's records stand when the idea is accepted (VTI-EVT-250, VTI-BRD-030); on any other board, the roll admits exactly the board's audience — rule `members`, or a credential roll naming the group.
- **No idea is accepted on a `hidden` or `anonymous` event board.** A `listed` roll shows those it lists to every party it lists (VTI-VOT-015), which a `hidden` roster promised not to do, and an `anonymous` registrant has no identifier to list. An `accept` there is refused with the appended code **`rosterNotListable`** (VTI-EVT-250, VTI-BRD-031), before anything is recorded; `decline`, `merge` and `reopen` are unaffected.
- **Every election allows closing early**, whatever the template states, so that closing the board can end it (VTI-BRD-030).

The response's `Idea` and the request's members are `vtc/boards/_shared/0.2`'s, which are those of `0.1`. The code is appended, so `0.2` declares `extends: "0.1"`. `0.1` remains published.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** (the community) **MUST**:

1. Answer `notFound` and `ideaNotFound` as `vtc/boards/show` would; refuse a caller who is not a facilitator of the board with `permissionDenied`, and the idea's own proposer with `ownIdea` while the board has another facilitator. Where it has none, proceed and record `ownIdea` on the decision (VTI-BRD-013).
2. Refuse a decision its idea's state does not admit (`stateInvalid`), a decline without a reason (`reasonRequired`), and a merge into an idea that cannot take it (`mergeTargetInvalid`).
3. For `accept`: refuse after the voting window closed (`votingClosed`), and on a board whose audience is an event whose roster is `hidden` or `anonymous` with `rosterNotListable`, before recording anything (VTI-EVT-250); form the manifest from the board's template as `ElectionTemplate` describes — its roll admitting exactly the board's audience: rule `members`, a credential roll naming the group, or, for an event, rule `listed` naming the event's registrants who are going and its hosts, as the community's records stand at the acceptance (VTI-BRD-030, VTI-EVT-250); and `allowEarlyClose` true whatever the template states — with `electionId` `board.<boardId>.<ideaId>`, and create the election as [`vtc/elections/create/0.6`](../../../../elections/create/0.6/spec.md) would, under the community's own authority, without parking it (it is never binding). Record `opening` on the idea **before** asking the ballot box, and move the idea to `open` with its `election` only once the ballot box has registered it (VTI-BRD-031). Where fewer parties than the deployment's crowd floor are eligible, that refusal is `vtc/elections/create:belowCrowdFloor` (VTI-VOT-066). Where the request states `smallGroup: true`, the manifest is a small group vote's, with a `textReleaseThreshold` raised to 2 where the template's is lower, and is refused as `vtc/elections/create` refuses one (VTI-VOT-067); the community **MUST NOT** set it otherwise. A refusal leaves the idea `proposed` with `opening.refusal` and is answered `electionRefused`; an answer that has not come yet is answered with the idea as it stands, `opening` set, and the community's election sweeper finishes it.
4. **MUST NOT** open a second election for an idea: a repeated `accept` of an idea being opened is answered with the idea as it stands.
5. For `accept`, hold the election to every rule `vtc/elections/create/0.6` sets for one it creates, from its checks before recording anything to its count of the tickets issued. Register it with [`voting/election/register/0.5`](../../../../../voting/election/register/0.5/spec.md), and **MUST NOT** try an earlier version where the ballot box does not serve that one. A template that `vtc/elections/create/0.6` would refuse, one with `resultsBeforeClose` true among them, is answered `electionRefused`, and `opening.refusal` carries the code: the community **MUST NOT** change the template by itself to make it pass. An election already open when the community starts to follow this version keeps the rules it was registered under.
6. For `decline`, `merge` and `reopen`, store the decision and answer the idea; a merged idea's notes stay with it, and the idea it was merged into is named in `decision.mergedInto`.
7. Record an audit event for the decision, naming the idea by reference (VTI-BRD-080).

The retry class ([SPEC §7.3](/SPEC.md#73-specification-requirements) item 25) is `harmless`: a repeated `accept` is answered with the idea as it stands and opens no second election, and a repeat of any other decision leaves the idea in the state the first gave it or is refused with `stateInvalid`.

## Authorization

**Authority: `vtc.boards.manage` for the board**, unqualified or qualified `board:<boardId>`. Opening the election needs no `vtc.elections.manage` of the facilitator: the board's template, fixed by a holder of it, is the authority for every election accepting an idea opens (VTI-BRD-002, VTI-BRD-030). A portal key a member authorized for `vtc/boards` is never accepted for this task (VTI-BRD-051).

## Definitions

- `Idea` — see [`board.schema.json`](../../../_shared/0.3/board.schema.json).
- `IdeaId` — see [`board.schema.json`](../../../_shared/0.3/board.schema.json).
- `Reason` — see [`board.schema.json`](../../../_shared/0.3/board.schema.json).

## Request

The facilitator (`issuer`) sends the community maintainer (`recipient`) a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### Accept an idea

```json
{
  "id": "urn:uuid:4b0a7c2e-9d1f-4e6a-8c3b-000000000001",
  "type": "https://trusttasks.org/spec/vtc/boards/ideas/decide/0.3#request",
  "issuer": "did:example:aria",
  "recipient": "did:example:community",
  "issuedAt": "2026-11-04T06:00:00Z",
  "payload": {
    "ideaId": "ida_Pk3Wq9Ls2Dn6Hy4B",
    "decision": "accept"
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:example:aria#key-1",
    "created": "2026-11-04T06:00:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z3ExampleProofValueNotReal"
  }
}
```

## Response

On success the community answers with a document of type `https://trusttasks.org/spec/vtc/boards/ideas/decide/0.3#response` whose `payload` validates against `$defs.Response`. A refusal is a `trust-task-error` document carrying one of the codes above or a framework standard code.

### The idea, open for votes

```json
{
  "id": "urn:uuid:4b0a7c2e-9d1f-4e6a-8c3b-000000000002",
  "type": "https://trusttasks.org/spec/vtc/boards/ideas/decide/0.3#response",
  "issuer": "did:example:community",
  "recipient": "did:example:aria",
  "issuedAt": "2026-11-04T06:00:00Z",
  "threadId": "urn:uuid:4b0a7c2e-9d1f-4e6a-8c3b-000000000001",
  "payload": {
    "idea": {
      "ideaId": "ida_Pk3Wq9Ls2Dn6Hy4B",
      "boardId": "brd_Uc7N2qLm4Rt8Vx1Z",
      "state": "open",
      "title": "Accessible wallet sign-in",
      "description": "The on-screen number, screen readers, and people who can't scan a code. List the barriers and pick three to fix.",
      "format": "Discussion",
      "topic": "Identity",
      "proposer": {
        "entryId": "dir_Rb8Nc3Kq7Wz2Lp5D",
        "name": "Elif Polat"
      },
      "proposedAt": "2026-11-04T02:10:00Z",
      "noteCount": 2,
      "election": {
        "electionId": "board.brd_Uc7N2qLm4Rt8Vx1Z.ida_Pk3Wq9Ls2Dn6Hy4B",
        "state": "registration",
        "crowdFloor": 10
      }
    }
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:example:community#key-1",
    "created": "2026-11-04T06:00:00Z",
    "proofPurpose": "assertionMethod",
    "proofValue": "z3ExampleProofValueNotReal"
  }
}
```

### The idea, open as a small group vote

The facilitator set `smallGroup` when accepting: the board is for a committee of six.

```json
{
  "id": "urn:uuid:4b0a7c2e-9d1f-4e6a-8c3b-000000000004",
  "type": "https://trusttasks.org/spec/vtc/boards/ideas/decide/0.3#response",
  "issuer": "did:example:community",
  "recipient": "did:example:aria",
  "issuedAt": "2026-11-04T06:00:00Z",
  "threadId": "urn:uuid:4b0a7c2e-9d1f-4e6a-8c3b-000000000003",
  "payload": {
    "idea": {
      "ideaId": "ida_Vt5Qm8Xc1Jd7Rk2S",
      "boardId": "brd_Hn4Wz9Pe3Lb6Ty8C",
      "state": "open",
      "title": "Meet on Tuesdays",
      "description": "Move the committee's weekly meeting to Tuesday evening.",
      "proposer": {
        "entryId": "dir_Rb8Nc3Kq7Wz2Lp5D",
        "name": "Elif Polat"
      },
      "proposedAt": "2026-11-04T02:10:00Z",
      "noteCount": 0,
      "election": {
        "electionId": "board.brd_Hn4Wz9Pe3Lb6Ty8C.ida_Vt5Qm8Xc1Jd7Rk2S",
        "state": "registration",
        "ballotSecrecy": false,
        "crowdFloor": 2
      }
    }
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:example:community#key-1",
    "created": "2026-11-04T06:00:00Z",
    "proofPurpose": "assertionMethod",
    "proofValue": "z3ExampleProofValueNotReal"
  }
}
```

## Security & Privacy

### Data carried

In: the decision and its reason. Out: the idea, and for an accept, its election's identifier, stage and crowd floor, and whether it is a small group vote.

### Correlation

The community maintainer's identifier scope is public: it is addressed by the public DID its members and administrators already know it by, and a pairwise identifier per caller would make a board's owner differ by who asks. Members are named by their community-scoped `entryId`, never by DID. The deciding facilitator is recorded and audited but not shown to the audience.

### Retention

The decision is kept with the idea; an opened election is kept as every election is.

### Consent/purpose

The facilitator acts for the community within the board they run, opening elections only from the template an elections manager fixed.
