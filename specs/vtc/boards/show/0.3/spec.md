---
slug: vtc/boards/show
version: "0.3"
extends: "0.2"
title: "VTC Boards — Show"
summary: "Show one board and its ideas as the caller may see them, with each accepted idea's election stage, ballot count where its board is public, and result once tallied — never who took a ticket or voted."
status: draft
targetFrameworkVersion: "0.8.0"
category: governance
keywords: [vtc, boards, unconference, ideas, elections]
parties:
- role: member or facilitator
  requirement: REQUIRED
  member: issuer
  identifierScope: any
- role: community maintainer
  requirement: REQUIRED
  member: recipient
  identifierScope: public
proofRequirement:
  requirement: RECOMMENDED
  rationale: "What is shown depends on who asks: authors and facilitators see more."
issuedAtRequirement:
  requirement: RECOMMENDED
  rationale: "A read with no side effects; a replay discloses only what the caller was already entitled to see."
sideEffects:
  level: none
  rationale: "Reads the board, its ideas, and its elections' public state; persists nothing."
exposure:
  discloses: metadata
  ingests: none
  actsAsSubject: false
  rationale: "Out: the board, its ideas with their authors' directory names, and its elections' identifiers, stages, public ballot counts and results."
retention:
  class: transient
  rationale: "A read."
errorCodes:
- code: vtc/boards/show:notFound
  meaning: "No board the caller may see has this identifier (VTI-BRD-003)."
  retryable: false
- code: vtc/boards/show:cursorInvalid
  meaning: "`cursor` was not issued for this caller, this board and these filters."
  retryable: false
related:
- vtc/boards/list
- vtc/boards/notes/list
- vtc/elections/show
---
## Abstract

The **VTC Boards — Show** Trust Task returns one board and a page of its ideas, as the caller may see them.

For each idea an election was opened for, it carries the election's identifier and stage; while voting is open and the ballot box's board is public, the number of ballots on it; and, once tallied, the result (VTI-BRD-033, VTI-BRD-041). It never says whether anyone — the caller included — took a ticket or cast a ballot: a member's portal learns that only from the member's own wallet. Facilitators also see `opening` for an accepted idea the ballot box has not registered yet (VTI-BRD-031).

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.8.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

It implements the Community Boards chapter of the Verifiable Trust Infrastructure specification (VTI-BRD-001 – VTI-BRD-080). The design is recorded in the VTC boards design note (Verifiable Trust Infrastructure, `docs/05-design-notes/vtc-boards.md`).

## Changes from 0.2

This version follows `vtc/boards/_shared/0.3`. The elections [`vtc/boards/ideas/decide/0.3`](../../ideas/decide/0.3/spec.md) opens have a crowd floor and may be small group votes, and a board has to say so (VTI-VOT-066, VTI-VOT-067). An idea's `election` gains three optional members (Conformance items 7 to 10):

- **`ballotSecrecy`** — `false` for a small group vote.
- **`crowdFloor`** — how many tickets have to be issued before anything of the election is disclosed.
- **`noResult`** — why a closed election will never have a result.

In a board's `template`, the ballot box and each of the auditors admit a DID of 8,192 characters (they admitted 2,048). Each of the trustees still admits 2,048: `Trustees` is a definition of `voting/_shared`, which has to raise it first. `vtc/boards/create/0.2` and `update/0.2` cannot set a longer one yet, and a manifest of `voting/_shared/0.5` cannot name one.

The request is unchanged, so this version declares `extends: "0.2"`. A `0.2` answer carries none of the three, whatever the election is. `0.2` remains published.

## Changes from 0.1 to 0.2

Version 0.2 carries the Board and BoardAudience of `vtc/boards/_shared/0.2`, whose audience may be an event: its registrants who are going and its hosts (VTI Community Events chapter, VTI-EVT-250 – 251). It is otherwise as 0.1.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements) in addition to the requirements stated here.

A conforming **consumer** (the community) **MUST**:

1. Answer `notFound` for a board the caller may not see (VTI-BRD-003).
2. Return the board and a page of its ideas, filtered by `state` and `topic` where given, `withdrawn` ideas only to their proposer and the board's facilitators, ordered by `proposedAt`, newest first.
3. Show each author as the community's directory would show that member to the caller (`name` absent where it is withheld), mark the caller's own with `you`, and show a departed member as `formerMember` (VTI-BRD-060).
4. For an idea with an election, carry its identifier and stage; `ballotsOnBoard` and `boardHeadIssuedAt` only while voting is open and only from a head the ballot box signed of a public board; and `result` and `certified` once tallied. **MUST NOT** carry, or let the caller infer, whether any party took a ticket or cast a ballot (VTI-BRD-033), and **SHOULD NOT** carry a running count of choices while voting is open.
5. Carry `opening` only to the board's facilitators.
6. Count in `noteCount` only the notes the caller may read (VTI-BRD-021).
7. Carry `ballotSecrecy` `false` on the election of every idea whose manifest states `smallGroup`, and on no other (VTI-VOT-067).
8. Carry `crowdFloor` for an election registered with one, as it was registered.
9. Carry `noResult` once voting has closed and either the community's signed ticket count is on the ballot box's board and below the floor, or the election asks a `text` question and the casts on the board at close carry fewer distinct tags than its `textReleaseThreshold` ([conventions §10.3](../../../../voting/_shared/0.1/CONVENTIONS.md#103-the-crowd-floor-and-the-text-threshold)). Where both apply, carry `belowCrowdFloor` once the ticket count is on the board. **MUST NOT** carry it earlier, and **MUST NOT** carry with it how many tickets were issued. Until the ticket count is on the board, a closed election to which the second reason does not apply is shown as `closed`, with neither `result` nor `noResult`.
10. Where it serves an earlier version, answer a request there with every idea the caller may see, those whose election is a small group vote among them and without the mark. **MUST NOT** leave one out or refuse the read because that version cannot mark it: the member is told what the vote is before a ticket is requested ([conventions §10.5](../../../../voting/_shared/0.1/CONVENTIONS.md#105-small-group-votes)).

A conforming **producer** (the caller's client) **MUST** show an election with `ballotSecrecy` `false` as a vote that is not secret, and **MUST NOT** call an election secret, private or anonymous because the member is absent. It **MUST NOT** take the member's confirmation from the board: what a member has to be told first is in the election's disclosure, which [`vtc/elections/show`](../../../elections/show/0.9/spec.md) carries (VTI-VOT-067).

## Authorization

**Authority: being in the board's audience, or a facilitator of it** (VTI-BRD-003). The proof establishes who is asking.

## Definitions

- `Board` — see [`board.schema.json`](../../_shared/0.3/board.schema.json).
- `BoardId` — see [`board.schema.json`](../../_shared/0.3/board.schema.json).
- `Idea` — see [`board.schema.json`](../../_shared/0.3/board.schema.json).
- `IdeaState` — see [`board.schema.json`](../../_shared/0.3/board.schema.json).
- `Topic` — see [`board.schema.json`](../../_shared/0.3/board.schema.json).

## Request

The member or facilitator (`issuer`) sends the community maintainer (`recipient`) a document whose `payload` validates against the top-level schema in [`payload.schema.json`](payload.schema.json).

### A board's open ideas

```json
{
  "id": "urn:uuid:4b0a7c2e-9d1f-4e6a-8c3b-000000000001",
  "type": "https://trusttasks.org/spec/vtc/boards/show/0.3#request",
  "issuer": "did:example:elif",
  "recipient": "did:example:community",
  "issuedAt": "2026-11-04T06:00:00Z",
  "payload": {
    "boardId": "brd_Uc7N2qLm4Rt8Vx1Z",
    "state": [
      "open"
    ]
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:example:elif#key-1",
    "created": "2026-11-04T06:00:00Z",
    "proofPurpose": "authentication",
    "proofValue": "z3ExampleProofValueNotReal"
  }
}
```

## Response

On success the community answers with a document of type `https://trusttasks.org/spec/vtc/boards/show/0.3#response` whose `payload` validates against `$defs.Response`. A refusal is a `trust-task-error` document carrying one of the codes above or a framework standard code.

### One idea open for votes

```json
{
  "id": "urn:uuid:4b0a7c2e-9d1f-4e6a-8c3b-000000000002",
  "type": "https://trusttasks.org/spec/vtc/boards/show/0.3#response",
  "issuer": "did:example:community",
  "recipient": "did:example:elif",
  "issuedAt": "2026-11-04T06:00:00Z",
  "threadId": "urn:uuid:4b0a7c2e-9d1f-4e6a-8c3b-000000000001",
  "payload": {
    "board": {
      "boardId": "brd_Uc7N2qLm4Rt8Vx1Z",
      "title": "Trust Week Unconference",
      "description": "Propose a session for Friday. The sessions with the most support fill the twelve slots.",
      "status": "open",
      "audience": {
        "kind": "members"
      },
      "proposals": {
        "opensAt": "2026-11-02T00:00:00Z",
        "closesAt": "2026-11-10T00:00:00Z"
      },
      "voting": {
        "opensAt": "2026-11-09T00:00:00Z",
        "closesAt": "2026-11-12T09:00:00Z"
      },
      "topics": [
        "Identity",
        "Governance",
        "Voting"
      ],
      "formats": [
        "Discussion",
        "Talk",
        "Workshop",
        "Demo"
      ],
      "maxIdeasPerMember": 3,
      "selectionRule": "The twelve sessions the most members would attend.",
      "timetable": [
        {
          "slotId": "a-0900",
          "label": "Room A",
          "startsAt": "2026-11-13T01:00:00Z",
          "endsAt": "2026-11-13T02:00:00Z"
        }
      ],
      "template": {
        "questions": [
          {
            "key": "attend",
            "type": "choice",
            "text": "Would you attend this session?",
            "options": [
              {
                "key": "yes",
                "label": "Yes, I'd attend"
              },
              {
                "key": "no",
                "label": "Not for me"
              }
            ],
            "minSelections": 1,
            "maxSelections": 1,
            "optional": false
          }
        ],
        "secrecy": "open",
        "revote": "replace",
        "board": {
          "visibility": "public",
          "auditors": []
        },
        "ballotBox": "did:example:ballot-box",
        "allowEarlyClose": true,
        "resultsBeforeClose": false,
        "textReleaseThreshold": 10
      },
      "createdAt": "2026-11-01T03:00:00Z",
      "facilitator": false,
      "ideaCounts": {
        "proposed": 2,
        "open": 4,
        "selected": 0,
        "notSelected": 0,
        "declined": 0,
        "merged": 0,
        "withdrawn": 0
      }
    },
    "ideas": [
      {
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
          "state": "voting",
          "ballotsOnBoard": 38,
          "boardHeadIssuedAt": "2026-11-10T04:00:00Z",
          "crowdFloor": 10
        }
      }
    ]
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

### An idea that found too few voters

Voting has closed, and the ticket count on the ballot box's board is below the floor.

```json
{
  "id": "urn:uuid:4b0a7c2e-9d1f-4e6a-8c3b-000000000003",
  "type": "https://trusttasks.org/spec/vtc/boards/show/0.3#response",
  "issuer": "did:example:community",
  "recipient": "did:example:elif",
  "issuedAt": "2026-11-12T10:00:00Z",
  "threadId": "urn:uuid:4b0a7c2e-9d1f-4e6a-8c3b-000000000001",
  "payload": {
    "board": {
      "boardId": "brd_Uc7N2qLm4Rt8Vx1Z",
      "title": "Trust Week Unconference",
      "description": "Propose a session for Friday. The sessions with the most support fill the twelve slots.",
      "status": "closed",
      "audience": {
        "kind": "members"
      },
      "proposals": {
        "opensAt": "2026-11-02T00:00:00Z",
        "closesAt": "2026-11-10T00:00:00Z"
      },
      "voting": {
        "opensAt": "2026-11-09T00:00:00Z",
        "closesAt": "2026-11-12T09:00:00Z"
      },
      "topics": [
        "Identity",
        "Governance",
        "Voting"
      ],
      "formats": [
        "Discussion",
        "Talk",
        "Workshop",
        "Demo"
      ],
      "maxIdeasPerMember": 3,
      "selectionRule": "The twelve sessions the most members would attend.",
      "timetable": [
        {
          "slotId": "a-0900",
          "label": "Room A",
          "startsAt": "2026-11-13T01:00:00Z",
          "endsAt": "2026-11-13T02:00:00Z"
        }
      ],
      "template": {
        "questions": [
          {
            "key": "attend",
            "type": "choice",
            "text": "Would you attend this session?",
            "options": [
              {
                "key": "yes",
                "label": "Yes, I'd attend"
              },
              {
                "key": "no",
                "label": "Not for me"
              }
            ],
            "minSelections": 1,
            "maxSelections": 1,
            "optional": false
          }
        ],
        "secrecy": "open",
        "revote": "replace",
        "board": {
          "visibility": "public",
          "auditors": []
        },
        "ballotBox": "did:example:ballot-box",
        "allowEarlyClose": true,
        "resultsBeforeClose": false,
        "textReleaseThreshold": 10
      },
      "createdAt": "2026-11-01T03:00:00Z",
      "facilitator": false,
      "ideaCounts": {
        "proposed": 2,
        "open": 4,
        "selected": 0,
        "notSelected": 0,
        "declined": 0,
        "merged": 0,
        "withdrawn": 0
      }
    },
    "ideas": [
      {
        "ideaId": "ida_Pk3Wq9Ls2Dn6Hy4B",
        "boardId": "brd_Uc7N2qLm4Rt8Vx1Z",
        "state": "open",
        "title": "Accessible wallet sign-in",
        "description": "The on-screen number, screen readers, and people who can't scan a code.",
        "proposer": {
          "entryId": "dir_Rb8Nc3Kq7Wz2Lp5D",
          "name": "Elif Polat"
        },
        "proposedAt": "2026-11-04T02:10:00Z",
        "noteCount": 2,
        "election": {
          "electionId": "board.brd_Uc7N2qLm4Rt8Vx1Z.ida_Pk3Wq9Ls2Dn6Hy4B",
          "state": "closed",
          "crowdFloor": 10,
          "noResult": "belowCrowdFloor"
        }
      }
    ]
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "verificationMethod": "did:example:community#key-1",
    "created": "2026-11-12T10:00:00Z",
    "proofPurpose": "assertionMethod",
    "proofValue": "z3ExampleProofValueNotReal"
  }
}
```

## Security & Privacy

### Data carried

Out: the board, its ideas, their authors' directory names as the caller may see them, and each idea's election's identifier, stage, public ballot count and result; whether it is a small group vote; its crowd floor; and, where it will never have a result, why. `noResult` says that fewer tickets than the floor were issued, and not how many. In a small group vote the floor is 2, so `belowCrowdFloor` tells a member who took a ticket that nobody else did. The community and the client cannot hide this while they say why there is no result, and it is part of what a vote that is not secret shows. Neither says more than the reason.

### Correlation

The community maintainer's identifier scope is public: it is addressed by the public DID its members and administrators already know it by, and a pairwise identifier per caller would make a board's owner differ by who asks. Members are named by their community-scoped `entryId`, never by DID. Authors are named, by design (VTI-BRD-070). Nothing links a member to a ticket or a ballot: the board holds no such record and the response carries none.

### Retention

Nothing is kept.

### Consent/purpose

A member reads what the board's audience was told it would see.
