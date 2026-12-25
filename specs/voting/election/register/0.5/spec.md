---
slug: voting/election/register
version: "0.5"
title: "Voting — Election Register"
summary: "A community registers an election — its signed manifest or the manifest's projection without text, the voting key its tickets are issued under and the crowd floor it is held to — with the ballot box the manifest names."
status: draft
targetFrameworkVersion: "0.8.0"
category: governance
keywords:
  - voting
  - election
  - ballot-box
  - poll
  - manifest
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
    The registration fixes, for the life of the election, what is asked, who may vote and which
    key admits a cast. Anyone recounting the election later needs to show that the community
    itself registered exactly this manifest and key, after the transport that carried it has
    closed, so the request is signed by the community. The response carries the board's first
    head, which is signed by being carried in a document the ballot box signs.
issuedAtRequirement:
  requirement: REQUIRED
  rationale: >-
    Consequential under SPEC §3, so SPEC §7.3 item 17 sets REQUIRED as the floor: the ballot box
    must be able to place a registration in a bounded acceptance window.
sideEffects:
  level: mutating
  rationale: >-
    Creates the election at the ballot box: its manifest, its voting parameters and an empty
    board, whose lifecycle the ballot box then runs.
retryClass: harmless
subjectPath: /community
exposure:
  discloses: metadata
  ingests: metadata
  actsAsSubject: false
  rationale: >-
    In: the manifest the community publishes, or its projection without text, and its public
    voting key — nothing about any voter. Out: the ballot box's summary of the election (state, counts, head).
retention:
  class: durable
  rationale: >-
    The manifest and the voting key are what every cast is checked against and what any
    recount starts from, so the ballot box keeps them for as long as it keeps the board.
errorCodes:
  - code: voting/election/register:alreadyRegistered
    meaning: "This election is already registered here with another manifest digest or voting key; a registered manifest never changes (VTI-VOT-013)."
    retryable: false
  - code: voting/election/register:manifestMismatch
    meaning: "`manifestDigest` is not the digest of `manifest` (CONVENTIONS §10.1), computed over the manifest's projection."
    retryable: false
  - code: voting/election/register:unsupportedSecrecy
    meaning: "The manifest's secrecy level is not served by this version (0.1 serves `open` only)."
    retryable: false
  - code: voting/election/register:invalidManifest
    meaning: "The manifest is well-formed but cannot be run: it names another ballot box, its times are out of order, a question cannot be answered as specified, or it allows a result before close (VTI-VOT-066)."
    retryable: false
related:
  - voting/election/show
  - voting/election/close
  - voting/election/cancel
  - voting/ballot/cast
  - voting/election/ticket-count
  - vtc/elections/create
---
## Abstract

The **Voting — Election Register** Trust Task is how a community hands an election to its ballot box. The community signs a request carrying the election's manifest — or the manifest's projection without text, where the community keeps its question text to itself — the manifest's digest, the voting key the election's tickets are issued under, and the crowd floor the election is held to; the ballot box checks that the community is who registers it, recomputes the digest, checks the manifest can be run, and creates the election's empty board. The community's VTC sends it from inside [`vtc/elections/create`](../../../../vtc/elections/create/0.6/spec.md). The family's shared rules are in [`CONVENTIONS.md`](../../../_shared/0.1/CONVENTIONS.md).

## Status of this Document

This specification is a **draft** ([SPEC §5.3](/SPEC.md#53-maturity-levels)). It targets framework version 0.8.0 and may change without a version bump while it remains a draft ([SPEC §5.2](/SPEC.md#52-compatibility-rules)).

## Changes from 0.4

- **The manifest or its projection.** `manifest` is now either the [`Manifest`](../../../_shared/0.5/voting.schema.json) of `voting/_shared/0.5` or its **`ManifestProjection`**: every member of the manifest, with `title`, `description`, each question's `text` and each option's `label` replaced by its SHA-256 multihash under the member name with the suffix `Digest` (VTI-VOT-012, VTI-VOT-014). In `0.4` a manifest without text was the manifest with those members left out, and its digest differed from the full manifest's.
- **One digest for both.** `manifestDigest` is now the SHA-256 multihash of the RFC 8785 (JCS) canonicalization of the manifest's **projection** ([conventions §10.1](../../../_shared/0.1/CONVENTIONS.md#101-the-manifest-digest-and-the-projection-without-text)), so it is the same whether the community registers the manifest or its projection, and a member shown the manifest by the community computes the digest the ballot box holds. In `0.4` it was the digest of the manifest's own canonicalization. For a manifest that carries no text the two are equal.
- **The crowd floor.** The request carries `crowdFloor`, at least 10 (VTI-CRD-053). The ballot box reveals no committed cast, accepts no partial decryption and publishes no result until the board holds the community's ticket count ([`voting/election/ticket-count`](../../ticket-count/0.1/spec.md)) of at least the floor, and never where it is below (VTI-VOT-066). This holds under every roll rule: a ballot is hidden only among the parties who took a ticket. The response's `ElectionSummary` carries the floor and, once stated, the ticket count.
- **The text threshold covers the board.** An election that asks a `text` question discloses nothing unless casts under at least `textReleaseThreshold` distinct tags were admitted (VTI-VOT-065): a revealed ballot shows its written answers to every reader of the board, whatever the result withholds.
- **No result before close.** A manifest whose `resultsBeforeClose` is true is refused with `invalidManifest`, under any roll rule: the crowd cannot be counted before voting closes (VTI-VOT-066).
- **The checks a ballot box makes are stated whole.** Consumer item 4 refuses a level the ballot box does not serve, as conventions §9 already provided, where `0.4` named `open` alone; item 5 also refuses an encrypted level with no trustees, which conventions §9 requires.
- **The board's lifecycle** gains the commit-then-reveal of an open election without a result before close (VTI-VOT-061) and the hourly publication of entries and heads while voting is open (VTI-VOT-054): see the lifecycle below and [conventions §10](../../../_shared/0.1/CONVENTIONS.md#10-projections-commitments-the-crowd-floor-and-batches).

A `0.4` registration has no `crowdFloor` and another digest rule, so this is a new version rather than an in-place edit, released as a `MINOR` increment under [§5.2](/SPEC.md#52-compatibility-rules)'s `draft` allowance. `0.4` remains published; a ballot box serving both keeps, for each election, the version it was registered under, and applies that version's digest rule and lifecycle to it.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHOULD**, **SHOULD NOT**, **RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described in [BCP 14](https://www.rfc-editor.org/info/bcp14) when, and only when, they appear in all capitals.

A conforming producer and consumer satisfy [SPEC §7.1 and §7.2](/SPEC.md#7-minimum-requirements), and the rules of the family's [conventions](../../../_shared/0.1/CONVENTIONS.md), in addition to the requirements stated here.

A conforming **producer** (the community) **MUST**:

1. Sign the request as the community's DID, and set `community` and `manifest.community` to it.
2. Set `manifestDigest` to the digest of the manifest as [conventions §10.1](../../../_shared/0.1/CONVENTIONS.md#101-the-manifest-digest-and-the-projection-without-text) defines it (VTI-VOT-011), and send in `manifest` either the manifest itself or its projection, made by that section's rule from the same manifest. It **SHOULD** send the projection where the board is `private` (VTI-VOT-014).
3. Set `manifest.ballotBox` to the DID of the ballot box it sends the request to.
4. Send `parameters` with the voting key, never the community's hidden-vetting helper key (VTI-VOT-020).
5. Set `crowdFloor` to its deployment's crowd floor, at least 10 (VTI-CRD-053), and never to less than the floor it applies when it opens voting and issues tickets — or to 2 for a small group vote, and only for one (VTI-VOT-067, [conventions §10.5](../../../_shared/0.1/CONVENTIONS.md#105-small-group-votes)).

A conforming **consumer** (the ballot box) **MUST**, in this order:

1. Validate the document per [SPEC §7.2](/SPEC.md#72-consumer-requirements). A `textReleaseThreshold` below 1 or a `crowdFloor` below 2 fails the schema and is `malformedRequest`. A `textReleaseThreshold` from 1 to 9 is valid: VTI-VOT-065 asks for at least 10 and lets a community go lower, for a small community or a survey that still needs written answers, so long as its members are told (VTI-VOT-090). A ballot box **MUST NOT** refuse a manifest for it.
2. Refuse with `permissionDenied` unless the proven signer, `community` and `manifest.community` are the same DID (VTI-VOT-012).
3. Compute the digest of `manifest` as received by [conventions §10.1](../../../_shared/0.1/CONVENTIONS.md#101-the-manifest-digest-and-the-projection-without-text) — projecting it first, which leaves a projection unchanged — and refuse with `voting/election/register:manifestMismatch` if it is not `manifestDigest`.
4. Refuse with `voting/election/register:unsupportedSecrecy` unless `manifest.secrecy` is a level the ballot box serves: `open`, and `sealed` and `talliedEncrypted` only where it implements conventions §9 (VTI-VOT-060).
5. Refuse with `voting/election/register:invalidManifest` when any of these holds:
   - `manifest.ballotBox` is not the ballot box's own DID (the document's `recipient`);
   - `registrationOpensAt` ≤ `votingOpensAt` < `votingClosesAt` does not hold, or `votingClosesAt` has already passed;
   - two questions share a `key`, or two options of one question share a `key`;
   - a `choice` question has `minSelections` > `maxSelections` or `maxSelections` greater than its number of options;
   - a `score` question has `min` ≥ `max`;
   - `trustees` is present on an `open` manifest, or absent from a `sealed` or `talliedEncrypted` one;
   - `resultsBeforeClose` is true (VTI-VOT-066);
   - `manifest.smallGroup` is true and `crowdFloor` is not 2 or `textReleaseThreshold` is below 2 where a `text` question is asked, or `manifest.smallGroup` is not true and `crowdFloor` is below 10 (VTI-VOT-067, [conventions §10.5](../../../_shared/0.1/CONVENTIONS.md#105-small-group-votes)).
6. Treat a registration of the same `(community, electionId)` with the same `manifestDigest`, the same `parameters` and the same `crowdFloor` as a repeat: answer with the election as it now stands and change nothing, whether the repeat carries the manifest or its projection. Refuse one with another digest, other parameters or another floor with `voting/election/register:alreadyRegistered` (VTI-VOT-013).
7. Otherwise create the election with an empty board, in state `registered` (or `registration` once `registrationOpensAt` has passed), keep the manifest or projection exactly as received, and answer with its summary, carrying `crowdFloor`.

A ballot box that holds only a projection holds no question text, and **MUST NOT** ask the community or anyone else for it: the projection carries every member the ballot box needs to admit a cast, keep the board and compute the result, whose questions and options it names by `key`.

Once an election is registered, the ballot box **MUST** run its lifecycle on its own clock ([conventions §10](../../../_shared/0.1/CONVENTIONS.md#10-projections-commitments-the-crowd-floor-and-batches)):

1. At `votingOpensAt`, append a `LifecycleEntry` of kind `opened` and enter `voting`.
2. While voting is open, publish entries and heads only in batches, at most once in each whole hour of UTC, each batch holding every entry admitted since the last (VTI-VOT-054, conventions §10.4).
3. At `votingClosesAt`, unless the election was closed early or cancelled, append a `LifecycleEntry` of kind `closed`, enter `closed`, and publish the board as it then stands.
4. On an `open` board, reveal every committed cast — one `revealedCast` entry per `committedCast` entry, in board order — once the election may be disclosed: voting has closed, the board holds a `ticketCount` entry stating at least `crowdFloor` tickets and, where the manifest asks a `text` question, the casts on the board carry at least `textReleaseThreshold` distinct tags (VTI-VOT-061, VTI-VOT-065, VTI-VOT-066, conventions §10.2, §10.3).
5. Once closed and, where item 4 applies, revealed, compute the result from the board and the registration alone (VTI-VOT-070), append it as a `ResultEntry`, and enter `tallied`. The ballot box **MUST NOT** compute or publish a result, reveal a cast or accept a partial decryption before the election may be disclosed as item 4 states, and where the statement is below `crowdFloor`, or the text threshold is not met at close, it **MUST NOT** ever do any of them: the election stays `closed` (VTI-VOT-065, VTI-VOT-066). A cancelled election is never revealed or tallied.

The retry class ([SPEC §7.3](/SPEC.md#73-specification-requirements) item 25) is `harmless`: the same registration repeated is answered with the election as it stands and changes nothing.

## Authorization

The authority is **being the community the manifest names**: only a community registers its own elections ([conventions §4](../../../_shared/0.1/CONVENTIONS.md#4-authorization)). Consumer item 2 enforces it by comparing the proven signer with `community` and `manifest.community`. The proof establishes who signed; the authority is the equality, and a document signed by anyone else — an administrator's own DID included — registers nothing. Whether a community's ballot box accepts registrations from a given community at all (an operator serving several communities, or one) is the ballot box's own policy, outside this specification.

## Definitions

- **`community`** — the community's DID; the registrar of the election.
- **`manifest`** — the election's manifest (`Manifest`) or its projection without text (`ManifestProjection`).
- **`manifestDigest`** — the manifest's digest, as the community computed it ([conventions §10.1](../../../_shared/0.1/CONVENTIONS.md#101-the-manifest-digest-and-the-projection-without-text)).
- **`parameters`** — the community's voting parameters (`VotingParameters`); `votingKey` is the key every cast's attestation is checked against ([conventions §3](../../../_shared/0.1/CONVENTIONS.md#3-cryptographic-binding)).
- **`crowdFloor`** — the least number of tickets issued for which anything of the election is disclosed (VTI-CRD-053, VTI-VOT-066).
- **`election`** (response) — the ballot box's summary of the election (`ElectionSummary`), including the board's current head and the crowd floor.

## Request

The community sends the request to the ballot box its manifest names. The payload is the top-level schema in [`payload.schema.json`](payload.schema.json).

### Example: a projection without text

A private-board election, registered by its projection: the ballot box holds the hashes of the title, the question and the option labels, never their text. The digest is the one the full manifest — `"title": "Board election 2026"`, `"text": "Elect up to two board members"`, labels `"Ana"`, `"Ben"` and `"Cai"` — yields.

```json
{
  "id": "urn:uuid:5a0e2c11-0000-4000-8000-00000000a011",
  "type": "https://trusttasks.org/spec/voting/election/register/0.5#request",
  "issuer": "did:webvh:QmCommunity:vtc.example.org",
  "recipient": "did:webvh:QmVote:vote.example.net",
  "issuedAt": "2026-11-01T10:00:00Z",
  "threadId": "urn:uuid:5a0e2c11-0000-4000-8000-00000000a1ff",
  "payload": {
    "community": "did:webvh:QmCommunity:vtc.example.org",
    "manifest": {
      "electionId": "board-2026",
      "community": "did:webvh:QmCommunity:vtc.example.org",
      "titleDigest": "zQmWDPKTjgwhykNFEjyf3f4DfmUCCWypfmYzXuQcqx3sJXZ",
      "questions": [
        {
          "key": "board",
          "type": "choice",
          "textDigest": "zQmfWJUb79PdevoaiS8wrsCtndkpcsihicPZ81Q8xBHyvN9",
          "options": [
            { "key": "ana", "labelDigest": "zQmdKiYtQaTX1ndWqT4DEhrtrerSj4BaqdW6f3S1D7ESeuK" },
            { "key": "ben", "labelDigest": "zQmNYZqQdZB2jfY27QW93PvfnbFy7iAwctNz6fHhqupkmxf" },
            { "key": "cai", "labelDigest": "zQmeHd2gqwvyDL64jkwA8QZep8HKhriKKW4e5Ca6tfbTnqG" }
          ],
          "minSelections": 0,
          "maxSelections": 2,
          "optional": false
        }
      ],
      "secrecy": "open",
      "roll": { "rule": "members" },
      "registrationOpensAt": "2026-11-02T09:00:00Z",
      "votingOpensAt": "2026-11-09T09:00:00Z",
      "votingClosesAt": "2026-11-16T09:00:00Z",
      "revote": "replace",
      "board": { "visibility": "private", "auditors": ["did:web:audit.example"] },
      "ballotBox": "did:webvh:QmVote:vote.example.net",
      "binding": true,
      "allowEarlyClose": false,
      "resultsBeforeClose": false,
      "textReleaseThreshold": 10
    },
    "manifestDigest": "zQmdS4rW5KVeTDJRrQjLqKJXbPwm5hB1UmmyKMeN5E1Jjhm",
    "parameters": {
      "suite": "ps-ddh-bls12381",
      "votingKey": "z4rVtgKeyBS12381G2abcdefghXyZ9wQ7nPkM"
    },
    "crowdFloor": 10
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-11-01T10:00:00Z",
    "verificationMethod": "did:webvh:QmCommunity:vtc.example.org#key-1",
    "proofPurpose": "assertionMethod",
    "proofValue": "z5Vy7mR3ExampleCommunitySignatureOverTheRegistration"
  }
}
```

## Response

The ballot box answers with the payload under `$anchor: "response"` in [`payload.schema.json`](payload.schema.json): the election's summary, with the board's first (empty) head and the crowd floor. Failures use `trust-task-error`, not a `#response` document.

### Example

```json
{
  "id": "urn:uuid:5a0e2c11-0000-4000-8000-00000000a012",
  "type": "https://trusttasks.org/spec/voting/election/register/0.5#response",
  "issuer": "did:webvh:QmVote:vote.example.net",
  "recipient": "did:webvh:QmCommunity:vtc.example.org",
  "issuedAt": "2026-11-01T10:00:01Z",
  "threadId": "urn:uuid:5a0e2c11-0000-4000-8000-00000000a1ff",
  "payload": {
    "election": {
      "electionId": "board-2026",
      "community": "did:webvh:QmCommunity:vtc.example.org",
      "manifestDigest": "zQmdS4rW5KVeTDJRrQjLqKJXbPwm5hB1UmmyKMeN5E1Jjhm",
      "state": "registered",
      "ballotsAdmitted": 0,
      "head": {
        "electionId": "board-2026",
        "treeSize": 0,
        "rootHash": "zQmdfTbBqBPQ7VNxZEYEj14VmRuZBkqFbiwReogJgS1zR1n",
        "issuedAt": "2026-11-01T10:00:01Z"
      },
      "crowdFloor": 10
    }
  },
  "proof": {
    "type": "DataIntegrityProof",
    "cryptosuite": "eddsa-jcs-2022",
    "created": "2026-11-01T10:00:01Z",
    "verificationMethod": "did:webvh:QmVote:vote.example.net#key-1",
    "proofPurpose": "assertionMethod",
    "proofValue": "z3hJ8sKqExampleBallotBoxSignatureOverTheFirstHead"
  }
}
```

## Security & Privacy

### Data carried

The manifest or its projection (questions and options by key and type, their bounds, times, roll rule, board visibility, auditor DIDs), the community's public voting key and its crowd floor. Nothing about any voter: the roll rule names a rule, and the `listed` DIDs it may carry are parties the community chose to enfranchise by name, which the community publishes anyway. A community that does not want its ballot box to hold the question text registers the projection (VTI-VOT-014): the ballot box then holds a SHA-256 of each text, which confirms a text a reader already has and does not reveal one it does not — though a short or predictable text, such as an option labelled with a candidate's name from a known slate, can be confirmed by guessing, so a community whose option labels must stay confidential from the ballot box **SHOULD NOT** rely on the projection alone for that. The manifest's `title`, `description`, `text` and `label` are free text written by the community, which signs the document; a ballot box shows them, where it holds and shows them at all, as the community's words.

### Correlation

The ballot box learns which community runs which election and when. Both parties use public identifiers — the identifier scope of both is `public`, because a voter must be able to find the ballot box the manifest names and recognise the community whose election it is, and neither identifier says anything about a voter.

### Retention

Durable. The registration is the starting point of every recount (VTI-VOT-070): a ballot box keeps the signed request for as long as it keeps the board, and a community keeps the signed response with it.

### Consent/purpose

To run one election as its manifest describes. The ballot box uses the manifest or projection, the key and the floor only to admit casts, keep the board and compute the result. This section is descriptive: per [SPEC §7.3 item 13](/SPEC.md#73-specification-requirements) it does not declare whether consent, approval or a step-up is required.
