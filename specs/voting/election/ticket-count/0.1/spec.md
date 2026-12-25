---
slug: voting/election/ticket-count
version: "0.1"
title: "Voting — Election Ticket Count"
summary: "After voting closes in an election, the community tells the ballot box, signed, how many tickets it issued; the ballot box records the count on the board and discloses nothing of the election unless it reaches the crowd floor."
status: draft
targetFrameworkVersion: "0.8.0"
category: governance
keywords:
  - voting
  - election
  - ballot-box
  - crowd-floor
  - anonymity
parties:
  - role: Community (the election's registrar)
    requirement: REQUIRED
    member: issuer
    identifierScope: public
  - role: Ballot box (voting service)
    requirement: REQUIRED
    member: recipient
    identifierScope: public
proofRequirement:
  request: REQUIRED
  response: REQUIRED
  rationale: >-
    The count decides whether anything of the election is ever disclosed, and it goes on the
    board, where every auditor and every recount reads it. Anyone reading the board must be able
    to show that the community itself stated it, after the transport has closed, so the request
    is signed by the community and recorded exactly as received. The response carries the head
    that covers the statement, signed by being in a document the ballot box signs.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: >-
    Consequential under SPEC §3, so SPEC §7.3 item 17 sets REQUIRED as the floor.
sideEffects:
  level: destructive
  rationale: >-
    Irreversible: the statement is appended to an append-only board, and it decides, once and for
    all, whether the election's casts are revealed, decrypted and counted. A count below the
    crowd floor withholds every ballot, decryption and result of the election for good.
retryClass: harmless
subjectPath: /community
exposure:
  discloses: metadata
  ingests: metadata
  actsAsSubject: false
  rationale: >-
    In: the election's identifier, its manifest digest and the number of tickets the community
    issued — no voter, and no time of any issuance. Out: the election's summary and the head that
    covers the statement.
retention:
  class: durable
  rationale: >-
    The signed statement is on the board for as long as the board is kept: it is what entitled
    the ballot box to reveal and count, and what a recount checks the number of counted ballots
    against (VTI-VOT-072).
errorCodes:
  - code: voting/election/ticket-count:electionUnknown
    meaning: "No election with this identifier exists for this community."
    retryable: false
  - code: voting/election/ticket-count:notOpen
    meaning: "The election is not in a state that takes a count: voting has not closed, or the election was cancelled."
    retryable: false
  - code: voting/election/ticket-count:manifestMismatch
    meaning: "`manifestDigest` is not the digest of the registered manifest."
    retryable: false
  - code: voting/election/ticket-count:countNotTaken
    meaning: "The election was registered under a version of voting/election/register earlier than 0.5, which has no crowd floor and takes no count."
    retryable: false
  - code: voting/election/ticket-count:alreadyCounted
    meaning: "The board already holds a count for this election, with another number. A count is stated once."
    retryable: false
related:
  - voting/election/register
  - voting/election/close
  - voting/trustees/decrypt
  - voting/result/show
  - vtc/elections/create
  - vtc/elections/certify
---

## Abstract

The **Voting — Election Ticket Count** Trust Task carries the community's signed count of the tickets it issued for an election. Every secrecy level of community voting is anonymous, and no anonymous interaction is opened or disclosed below the deployment's crowd floor (VTI-CRD-053). A ballot is hidden only among the parties who took a ticket, and the community knows who they are, so the crowd can be counted only once no more tickets are issued, whatever the roll rule. So once voting closes it states the count to the ballot box, which appends it to the board as a `ticketCount` entry and, only where it reaches the floor the election was registered with and the manifest's text threshold is met where it asks for written answers (VTI-VOT-065), reveals the committed casts, accepts the trustees' partial decryptions and publishes the result (VTI-VOT-066). The community's VTC sends it on its own once voting has closed ([`vtc/elections/create/0.6`](../../../../vtc/elections/create/0.6/spec.md)). The family's shared rules are in [`CONVENTIONS.md`](../../../_shared/0.1/CONVENTIONS.md), §10.3 in particular.

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.8.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements), and the rules of the family's [conventions](../../../_shared/0.1/CONVENTIONS.md), in addition to the requirements stated here.

A conforming **producer** (the community) **MUST**:

1. Send the request once voting in the election has closed — at its closing time or on an early close — and not before, signed as the community's DID with `community` set to it.
2. Set `ticketsIssued` to the number of tickets its issuance record holds for the election (VTI-VOT-072), and `manifestDigest` to the digest it registered.
3. Keep the number, durably, before it first sends it, and send it until the ballot box answers: the same document while it is still fresh ([SPEC §7.2](/SPEC.md#72-consumer-requirements)), and after that a new one, freshly signed, stating the same number. It **MUST NOT** state another number for the same election.

A conforming **consumer** (the ballot box) **MUST**, in this order:

1. Validate the document per [SPEC §7.2](/SPEC.md#72-consumer-requirements).
2. Refuse with `permissionDenied` unless the proven signer is `community` (VTI-VOT-012). This comes first so that nobody but the community learns whether an election exists.
3. Refuse with `voting/election/ticket-count:electionUnknown` when no election `electionId` is registered for `community`.
4. Refuse with `voting/election/ticket-count:manifestMismatch` unless `manifestDigest` is the registered manifest's digest.
5. Refuse with `voting/election/ticket-count:countNotTaken` where the election was registered under a version of [`voting/election/register`](../../register/0.5/spec.md) earlier than 0.5.
6. Refuse with `voting/election/ticket-count:notOpen` unless the board holds a `closed` or `closedEarly` entry; a cancelled election takes no count.
7. Where the board already holds a `ticketCount` entry: answer with the election as it now stands if that entry's request states the same `ticketsIssued`, and change nothing; refuse with `voting/election/ticket-count:alreadyCounted` otherwise.
8. Otherwise append a `TicketCountEntry` carrying the request exactly as received, never re-serialised, and answer with the election's summary, whose `ticketsIssued` is the count and whose `head` covers the entry.
9. Then, where the election may be disclosed — `ticketsIssued` is at least the election's `crowdFloor` and, where the manifest asks a `text` question, the board holds casts under at least `textReleaseThreshold` distinct tags — reveal every committed cast and tally an `open` election, or accept the trustees' partial decryptions of a sealed or tallied-encrypted one ([conventions §10.2, §10.3](../../../_shared/0.1/CONVENTIONS.md#10-projections-commitments-the-crowd-floor-and-batches)). Otherwise it **MUST NOT** ever reveal a committed cast, accept a partial decryption, compute or publish a result, or disclose any ballot of the election (VTI-VOT-065, VTI-VOT-066): the election stays `closed`.

A statement is the community's word on its own issuance record; the ballot box records it and does not check it. A community that states more tickets than it issued is caught at certification and by any auditor holding the issuance record (VTI-VOT-072), and a count below the number of ballots the board holds is itself evidence that it is wrong.

The retry class ([SPEC §7.3](/SPEC.md#73-specification-requirements) item 25) is `harmless`: the same count repeated is answered with the election as it stands and adds no entry to the board.

## Authorization

The authority is **being the community the manifest names** ([conventions §4](../../../_shared/0.1/CONVENTIONS.md#4-authorization)), enforced by consumer item 2: only the registrar holds the issuance record the count comes from. The proof establishes who signed; the authority is the equality with `community`. Which of the community's administrators, if any, see the count before it is sent is the community's own rule, outside this task.

## Definitions

- **`community`**, **`electionId`** — the election the count is for.
- **`manifestDigest`** — the digest of its registered manifest.
- **`ticketsIssued`** — the number of tickets the community issued for the election.
- **Crowd floor** — the minimum anonymity crowd the election was registered with (`crowdFloor`, [`voting/election/register/0.5`](../../register/0.5/spec.md)), never below 10 (VTI-CRD-053), or 2 for a small group vote (VTI-VOT-067, [conventions §10.5](../../../_shared/0.1/CONVENTIONS.md#105-small-group-votes)).
- **`election`** (response) — the summary after the statement was recorded.

## Request

The community sends the request to the election's ballot box once voting has closed. The payload is the top-level schema in [`payload.schema.json`](payload.schema.json).

### Example

```json
{
  "id": "urn:uuid:5a0e2c11-0000-4000-8000-00000000d001",
  "type": "https://trusttasks.org/spec/voting/election/ticket-count/0.1#request",
  "issuer": "did:webvh:QmCommunity:vtc.example.org",
  "recipient": "did:webvh:QmVote:vote.example.net",
  "issuedAt": "2026-11-16T09:05:00Z",
  "threadId": "urn:uuid:5a0e2c11-0000-4000-8000-00000000d0ff",
  "payload": {
    "community": "did:webvh:QmCommunity:vtc.example.org",
    "electionId": "network-poll-2026",
    "manifestDigest": "zQmdS4rW5KVeTDJRrQjLqKJXbPwm5hB1UmmyKMeN5E1Jjhm",
    "ticketsIssued": 42
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-11-16T09:05:00Z",
    "verificationMethod": "did:webvh:QmCommunity:vtc.example.org#key-1",
    "proofPurpose": "assertionMethod",
    "proofValue": "z4kP9sTqExampleCommunitySignatureOverTheTicketCount"
  }
}
```

## Response

The ballot box answers with the payload under `$anchor: "response"` in [`payload.schema.json`](payload.schema.json). Failures use `trust-task-error`, not a `#response` document.

### Example

The count reaches the floor of 10, so the ballot box goes on to reveal the committed casts and tally; the head covers the `ticketCount` entry.

```json
{
  "id": "urn:uuid:5a0e2c11-0000-4000-8000-00000000d002",
  "type": "https://trusttasks.org/spec/voting/election/ticket-count/0.1#response",
  "issuer": "did:webvh:QmVote:vote.example.net",
  "recipient": "did:webvh:QmCommunity:vtc.example.org",
  "issuedAt": "2026-11-16T09:05:01Z",
  "threadId": "urn:uuid:5a0e2c11-0000-4000-8000-00000000d0ff",
  "payload": {
    "election": {
      "electionId": "network-poll-2026",
      "community": "did:webvh:QmCommunity:vtc.example.org",
      "manifestDigest": "zQmdS4rW5KVeTDJRrQjLqKJXbPwm5hB1UmmyKMeN5E1Jjhm",
      "state": "closed",
      "ballotsAdmitted": 31,
      "head": {
        "electionId": "network-poll-2026",
        "treeSize": 34,
        "rootHash": "zQmXoypizjW3WknFiJnKLwHCnL72vedxjQkDDP1mXWo6uco",
        "issuedAt": "2026-11-16T09:05:01Z"
      },
      "crowdFloor": 10,
      "ticketsIssued": 42
    }
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-11-16T09:05:01Z",
    "verificationMethod": "did:webvh:QmVote:vote.example.net#key-1",
    "proofPurpose": "assertionMethod",
    "proofValue": "z5nR2qWkExampleBallotBoxSignatureOverTheCountHead"
  }
}
```

## Security & Privacy

### Data carried

The election's identifier, its manifest digest and one number. No voter, no ticket, and no time of any issuance: the count says how large the crowd was, never who was in it or when they joined it. It goes on the board, so every reader the board's visibility admits learns how many tickets were issued — which under a credential roll is what turnout is measured against (VTI-VOT-028), and which [`vtc/elections/show`](../../../../vtc/elections/show/0.7/spec.md) already shows the community's administrators.

### Correlation

None about voters. Both parties use public identifiers (identifier scope `public`): the community is named by the manifest, and the ballot box is the one the manifest names.

### Retention

Durable: the signed statement is a board entry, kept as long as the board, and the evidence that the ballot box revealed and counted only a crowd at least as large as the floor.

### Consent/purpose

To let the ballot box enforce the crowd floor against the tickets actually taken, which only the community can count. The count is used for that decision and for checking the number of counted ballots against it; never to identify a voter. This section is descriptive: per [SPEC §7.3 item 13](/SPEC.md#73-specification-requirements) it does not declare whether consent, approval or a step-up is required.
