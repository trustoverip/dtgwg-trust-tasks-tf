# Community voting — conventions for the voting, vtc/elections and vta/pcs/voter tasks

A community runs polls, surveys and elections among its members. A member proves only that
they may vote, never who they are, and anyone allowed to read the ballots can count them again.
The normative requirements are **VTI-VOT-001 – 100** of the Verifiable Trust Infrastructure
specification (*Community Voting* chapter); these tasks are its wire.

Three nodes take part, each with its own family:

| Node | Family | Role |
|---|---|---|
| A **voting service** (a host service) | `voting/*` | The **ballot box**: registers elections, admits casts, keeps each election's **board**, publishes the result. Never learns who voted. |
| The community's **VTC** | `vtc/elections/*` | The **registrar**: creates elections, issues **tickets**, verifies the board, certifies the result. Never handles a ballot. |
| The member's **VTA** | `vta/pcs/voter/*`, `vta/pcs/vote` | The **voter's agent**: holds the voter's key for each election, unblinds tickets, builds casts. The member's client carries every message. |

The tasks are:

| Node | Task | What it does |
|---|---|---|
| Ballot box | [`voting/election/register`](../../election/register/0.1/spec.md) | Registers an election the community signed |
| Ballot box | [`voting/election/show`](../../election/show/0.1/spec.md) | Reads an election's state, manifest digest and current head |
| Ballot box | [`voting/election/close`](../../election/close/0.1/spec.md) | The community closes voting early, where the manifest allows it |
| Ballot box | [`voting/election/cancel`](../../election/cancel/0.1/spec.md) | The community cancels an election before it closes |
| Ballot box | [`voting/election/ticket-count`](../../election/ticket-count/0.1/spec.md) | After close, the community states how many tickets it issued (§10.3) |
| Ballot box | [`voting/ballot/cast`](../../ballot/cast/0.1/spec.md) | Admits a cast and answers with a signed receipt |
| Ballot box | [`voting/ballot/cast-encrypted`](../../ballot/cast-encrypted/0.1/spec.md) | Admits a sealed or tallied-encrypted cast |
| Ballot box | [`voting/trustees/enrol`](../../trustees/enrol/0.1/spec.md) | A trustee publishes the key its shares are sealed to |
| Ballot box | [`voting/trustees/deal`](../../trustees/deal/0.1/spec.md) | A trustee publishes its dealing |
| Ballot box | [`voting/trustees/confirm`](../../trustees/confirm/0.1/spec.md) | A trustee confirms its shares, or complains of a dealer |
| Ballot box | [`voting/trustees/justify`](../../trustees/justify/0.1/spec.md) | A dealer answers a complaint by revealing the share |
| Ballot box | [`voting/trustees/decrypt`](../../trustees/decrypt/0.1/spec.md) | A trustee publishes its partial decryptions |
| Ballot box | [`voting/trustees/status`](../../trustees/status/0.1/spec.md) | Where the trustees' ceremony stands, and what is left to do |
| Ballot box | [`voting/trustees/authorize`](../../trustees/authorize/0.1/spec.md) | The community authorizes the decryption of the targets it computed from the closed board |
| Ballot box | [`voting/board/head`](../../board/head/0.1/spec.md) | The board's current signed head |
| Ballot box | [`voting/board/read`](../../board/read/0.1/spec.md) | A range of board entries |
| Ballot box | [`voting/board/inclusion`](../../board/inclusion/0.1/spec.md) | Proof that one entry is in a head |
| Ballot box | [`voting/board/consistency`](../../board/consistency/0.1/spec.md) | Proof that one head extends another |
| Ballot box | [`voting/result/show`](../../result/show/0.1/spec.md) | The result, once tallied |
| VTC | [`vtc/elections/create`](../../../vtc/elections/create/0.1/spec.md) | Creates an election and registers it with its ballot box |
| VTC | [`vtc/elections/list`](../../../vtc/elections/list/0.1/spec.md) | The community's elections a caller may see |
| VTC | [`vtc/elections/show`](../../../vtc/elections/show/0.1/spec.md) | One election: manifest, state, checkpoints, certified result |
| VTC | [`vtc/elections/close`](../../../vtc/elections/close/0.1/spec.md) | Closes voting early |
| VTC | [`vtc/elections/cancel`](../../../vtc/elections/cancel/0.1/spec.md) | Cancels an election |
| VTC | [`vtc/elections/certify`](../../../vtc/elections/certify/0.1/spec.md) | Verifies the board and certifies the result |
| VTC | [`vtc/elections/tickets/issue`](../../../vtc/elections/tickets/issue/0.1/spec.md) | Blind-issues one eligible party's ticket |
| VTA | [`vta/pcs/voter/read`](../../../vta/pcs/voter/read/0.1/spec.md) | Signs `vtc/elections/list` or `show` as the voter's membership DID |
| VTA | [`vta/pcs/voter/register`](../../../vta/pcs/voter/register/0.1/spec.md) | Derives the election's voter key and builds the blinded ticket request |
| VTA | [`vta/pcs/voter/accept`](../../../vta/pcs/voter/accept/0.1/spec.md) | Unblinds the VTC's answer into the ticket |
| VTA | [`vta/pcs/vote`](../../../vta/pcs/vote/0.1/spec.md) | Validates a ballot against the manifest and builds the signed cast |
| VTA | [`vta/pcs/voter/receipt`](../../../vta/pcs/voter/receipt/0.1/spec.md) | Keeps a cast's receipt and checks its inclusion |
| VTA | [`vta/pcs/vote-encrypted`](../../../vta/pcs/vote-encrypted/0.2/spec.md) | Builds a sealed or tallied-encrypted cast |
| VTA | [`vta/pcs/trustee/enrol`](../../../vta/pcs/trustee/enrol/0.1/spec.md) | A trustee's transport key, and the enrolment signed as the trustee |
| VTA | [`vta/pcs/trustee/deal`](../../../vta/pcs/trustee/deal/0.2/spec.md) | The trustee's dealing, signed as the trustee |
| VTA | [`vta/pcs/trustee/keys`](../../../vta/pcs/trustee/keys/0.2/spec.md) | Opens and checks the trustee's shares and keeps its key share |
| VTA | [`vta/pcs/trustee/justify`](../../../vta/pcs/trustee/justify/0.2/spec.md) | Answers a complaint against this trustee |
| VTA | [`vta/pcs/trustee/decrypt`](../../../vta/pcs/trustee/decrypt/0.2/spec.md) | The trustee's partial decryptions, signed as the trustee |
| VTA | [`vta/pcs/trustee/read`](../../../vta/pcs/trustee/read/0.1/spec.md) | Signs `voting/trustees/status` or `voting/election/show` as the trustee |

Each of those specifications references this file rather than restating it, and conformance is
anchored here. The wire shapes are in [`voting.schema.json`](voting.schema.json).

**The encrypted levels.** An open election is cast with `voting/ballot/cast`; a sealed or
tallied-encrypted one with `voting/ballot/cast-encrypted`, under an election key its trustees
generate together with `voting/trustees/*` (§9). A ballot box that does not implement §9 refuses
to register those levels (`voting/election/register:unsupportedSecrecy`).

## 1. Terms

- **Election.** One poll, survey or election: one manifest, one roll, one board.
- **Manifest.** What an election asks and how it is decided (`Manifest`). Its **digest** is the
  SHA-256 multihash of its RFC 8785 (JCS) canonicalization, and under `voting/_shared/0.5` that of
  its projection without text, so that a manifest and its projection have the same digest (§10.1).
- **Member names.** This document names the manifest's instants `registrationOpensAt`,
  `votingOpensAt` and `votingClosesAt`, and a lifecycle entry's instant `occurredAt`, as
  `voting/_shared/0.2` defines them; `voting/_shared/0.1` and the specifications pinned to it
  carry the same members as `registrationOpens`, `votingOpens`, `votingCloses` and `at`.
- **Text release threshold.** `voting/_shared/0.3` defines the same members as `0.2`, and lets a
  manifest's `textReleaseThreshold` be as low as 1 where `0.1` and `0.2` require at least 10
  (VTI-VOT-065). It **SHOULD** be at least 10; below 10, the disclosure a member is shown before
  they request a ticket says so, and that a written answer may identify its author (VTI-VOT-090).
- **Credential roll.** `voting/_shared/0.4` defines the same members as `0.3`, and appends a
  fourth roll rule, `credential`, with a member `roll.memberOf`: a ticket goes to whoever holds a
  membership credential for that one DID — the community, one of its groups, or a party that is
  itself an active member of the community (VTI-VOT-026) — proven by a presentation carried in
  `vtc/elections/tickets/issue/0.2` (and its successors) when the holder claims their ticket, and never resolved when
  the election is created (VTI-VOT-025). One ticket is held against the credential's subject,
  never against `memberOf` (VTI-VOT-027). The roll's size is not known to anyone, so turnout is
  counted ballots against tickets issued (VTI-VOT-028). The disclosure says whose credential
  counts (`rollCredential`, VTI-VOT-090).
- **Member-party election.** An election whose credential roll names a **member party** — a
  party other than the community and its groups, which is itself a member of the community.
  The community holds no record of that party's members, so such an election is shown only to
  administrators, to the party itself and, through `vtc/elections/show/0.5` and later, to a reader who
  presents in the read their membership credential for the party, checked as a ticket claim's
  is; to anyone else it is `electionUnknown` (VTI-VOT-015). A claim of its ticket is answered the
  same way: from `vtc/elections/tickets/issue/0.3`, a signer who has not proven that membership in
  the claim itself is `electionUnknown`, never `presentationRequired`, `membershipNotProven`,
  `membershipRevoked`, `rollUntrusted`, `notOpen` or `manifestMismatch` (VTI-VOT-017). A list never carries a presentation,
  and never shows such an election to a reader who would need one — not even as a stub of its
  identifier and schedule: its voters learn of it from the party, or from a link, and read it by
  `show`. A member's VTA presents the credential only where the member chose it, for one read
  (`vta/pcs/voter/read/0.5`, VTI-VOT-016), and, from `vta/pcs/voter/read/0.6`, only where it was
  issued by the party the client names in `memberOf`.
- **A presentation is verified first.** From `vtc/elections/show/0.6` and
  `vtc/elections/tickets/issue/0.3`, a community verifies a presentation a request carries — its
  binding, its holder, the credential's proof, validity period and status — before it looks up the
  election the request names, and without reference to it. Where a check cannot be completed
  because something it does not control — the issuer's DID document, a status list, a trust
  registry — could not be obtained, it answers the framework's standard `indeterminate` (SPEC
  §8.3, retryable), identically whether the election exists, whatever its roll, and whether the
  caller could see it; never `electionUnknown` (VTI-VOT-018). The checks made after the lookup
  read only the community's own records, so an outage is never an oracle for an election.
- **Ticket.** A predicate credential system (PCS) class credential, issued blind by the
  community under the class `voter/<electionId>` and its **voting key**. It admits its holder to
  vote in one election and identifies nobody.
- **Cast.** A ballot together with the PCS attestation that admits it (`Cast`).
- **Tag.** The attestation's tag: the same for every cast made with one ticket in one election,
  unlinkable to the voter and across elections. The election's nullifier.
- **Board.** The election's append-only RFC 9162 log of what the ballot box admitted
  (`BoardEntry`), and its signed heads (`BoardHead`).
- **Receipt.** The ballot box's signed `voting/ballot/cast` response.

## 2. Separation

1. A VTC **MUST NOT** send, receive or relay a cast or a ballot under any task (VTI-VOT-001).
2. No task served by a ballot box has a member that carries a voter's identity, and a ballot
   box **MUST NOT** ask for one (VTI-VOT-002).
3. A `voting/ballot/cast` document **MUST** be issued and signed by a `did:key` generated for
   that cast alone (VTI-VOT-003), never by the voter's membership DID or any DID the voter uses
   elsewhere. The VTA generates it inside `vta/pcs/vote` and never stores it.
4. A ballot box **MUST** accept `voting/ballot/cast` over the HTTPS binding
   ([bindings/https](../../../../bindings/https/0.2/spec.md)) and **MAY** accept it over any
   other binding it serves (VTI-VOT-004). Every other task in these families follows the
   transport preference of its node.

## 3. Cryptographic binding

The suite is `ps-ddh-bls12381`: the PCS instance hidden vetting uses (BLS12-381, Σ-PS,
`Tag_DDH`), under the community's **voting** deployment, which is separate from its
hidden-vetting deployment.

1. **Deployment label.** `<community DID>#voting-pcs`, as UTF-8.
2. **Ticket class.** The root predicate whose label is `voter/<electionId>`, as UTF-8.
3. **Election point.** `id_E` is the suite's hash-to-G1 oracle with suffix `election`, under the
   domain `vti/vote/election-point/v1`, over `frame(community) ‖ frame(electionId) ‖
   frame(manifestDigest)`.
4. **Ballot context.** `app` is `"vti/vote/ballot/v1\0" ‖ frame(community) ‖ frame(electionId) ‖
   frame(manifestDigest) ‖ frame(JCS(ballot))`.
5. `frame(x)` is the length of `x` as an unsigned 64-bit big-endian integer followed by `x`.
   Strings are UTF-8. `manifestDigest` is framed as the 32 raw SHA-256 bytes, not as its
   multibase text.
6. **Cast.** `attestation` is `attest_in_context(votingKey, usk, voter/<electionId>, ticket,
   id_E, app)`; `tag` is its tag. Both are the suite's canonical compressed encoding, multibase
   base58btc.
7. **Admission.** A ballot box admits a cast only if the attestation's class encoding is that of
   `voter/<electionId>`, its `tag` equals `tag`, and `check_attestation_in_context(votingKey,
   id_E, attestation, app)` holds, with `app` rebuilt from the ballot **as received**.
8. **Board hashing.** A leaf hash is RFC 9162's `HASH(0x00 ‖ JCS(entry))`; interior nodes,
   heads and proofs are RFC 9162 §2.1 with SHA-256.
9. **Board order.** A board is the election's lifecycle in order, and whoever re-verifies one —
   the community certifying, an auditor — **MUST** refuse a board that breaks any of these:
   1. an `opened` entry precedes every cast, and its `occurredAt` is not before `votingOpensAt`;
   2. no cast follows the `closed`, `closedEarly` or `cancelled` entry; `closedEarly` appears
      only where the manifest allows an early close, and a `closed` entry's `occurredAt` is not
      before `votingClosesAt`;
   3. on a sealed or tallied-encrypted board, the `electionKey` entry precedes `opened`, and
      every `trusteeStep` precedes the `electionKey` entry;
   4. on those boards a `decryptionAuthorized` entry follows the closing entry and precedes every
      `partials` entry (§9.7);
   5. there is exactly one `result` entry, it is the last, it follows the closing entry, and its
      result's `head` is the board as it stood just before it — the tree of every entry before
      the `result` entry;
   6. a `replaced` entry names a later cast whose ballot (or encrypted form) differs from the one
      it replaces.

The reference implementation is the `vti-voting` crate of verifiable-trust-infrastructure.

## 4. Authorization

| Task | Authority |
|---|---|
| `voting/election/register`, `close`, `cancel` | The proven signer is the manifest's `community` |
| `voting/election/show` | As `voting/board/*`, and — whatever the board's visibility — every trustee the manifest names: the trustee tasks take the manifest, and decryption the time voting closed (§9.6) |
| `voting/result/show`, `voting/board/*` | Public board: anyone. Private board: the community, a DID in the manifest's `board.auditors` and, for `voting/board/inclusion` of one entry, the holder of that entry's `receiptToken` |
| `voting/ballot/cast`, `voting/ballot/cast-encrypted` | Nobody's identity: the cast's attestation is the authority (§3.7) |
| `voting/trustees/enrol`, `deal`, `confirm`, `justify`, `decrypt` | The proven signer is the manifest's trustee at the payload's trustee index (VTI-VOT-062) |
| `voting/trustees/status` | As the board reads, and — whatever the board's visibility — every trustee the manifest names: a trustee cannot take its next step without it (§9.6) |
| `voting/trustees/authorize` | The community the payload names, by proof (§9.7) |
| `vtc/elections/create`, `close`, `cancel`, `certify` | `vtc.elections.manage` (VTI-VOT-080); `create` of a `binding` manifest takes another administrator's consent (VTI-VOT-081) |
| `vtc/elections/list`, `show` | A member, for an election whose roll admits them; under a `credential` roll naming the community or one of its groups, a caller its records show the roll could admit (`list/0.5` Conformance item 1); under one naming a member party, the party itself and — in `show/0.5` and later only, never in a list — a reader whose presentation of their membership of the party passes (`show/0.6` Conformance item 8, VTI-VOT-015); `vtc.elections.manage` for every election |
| `vtc/elections/tickets/issue` | The proven signer is eligible under the roll rule and holds no ticket for the election (VTI-VOT-021, VTI-VOT-022); under a `credential` roll, eligibility is the presentation the request carries, checked at issuance (VTI-VOT-025); for a member-party election, a signer that is neither an administrator nor the party itself and has not proven the membership in the request is answered `electionUnknown` (`tickets/issue/0.3` Conformance item 3, VTI-VOT-017) |
| `vta/pcs/voter/*`, `vta/pcs/vote`, `vta/pcs/vote-encrypted` | Standing over the context; as a capability, **`pcsVoter`** (`device/_shared/0.2` `Capability`). Not `sign`; a VTA **MUST NOT** require `sign` |
| `vta/pcs/trustee/*` | Standing over the context and over the trustee persona; as a capability, **`pcsTrustee`**. Not `sign` |

Verifying the `issuer`, the transport identity or the `proof` establishes who asked, never that
they may ([SPEC §7.2 item 10](/SPEC.md#72-consumer-requirements)).

## 5. Custody (VTA)

1. A VTA **MUST NOT** return a voter key, a ticket, the blinding state of a ticket request, or
   the one-time key a cast is signed with, under any task.
2. A voter key is derived from a path allocated under the context's base for that election
   alone (VTI-VOT-023), re-derived on every use and never stored.
3. A ticket is kept wrapped like every other PCS secret of the engine, and discarded once the
   election is tallied or cancelled.

## 6. Privacy

1. Board entries carry no time of arrival (`BoardEntry`).
2. A ballot box **MUST NOT** record a cast's network address against its tag beyond the
   retention its operator discloses, and never after the election is tallied.
3. A VTA **SHOULD NOT** build a cast in the same exchange in which it accepted the ticket, and a
   client **SHOULD** let a random interval pass before sending it (VTI-VOT-033).
4. No audit record of a VTC, a VTA or a ballot box pairs a voter's identifier with a tag, a cast
   or a ballot (VTI-VOT-100).

## 7. Error codes

Each task declares its own codes with its slug. These local parts mean the same in every task
that declares them:

| Local part | Meaning |
|---|---|
| `electionUnknown` | No election with this identifier exists for this community, or the caller may not see it |
| `notOpen` | The operation needs a state the election is not in (voting not yet open, already closed, cancelled) |
| `classMismatch` | The attestation is not under this election's ticket class |
| `castInvalid` | The attestation does not verify for this election and this ballot |
| `ballotInvalid` | The ballot does not answer the manifest's questions as the manifest admits |
| `alreadyVoted` | A different ballot under this tag is counted and the manifest refuses revotes |
| `manifestMismatch` | A digest does not match the registered manifest |
| `unsupportedSecrecy` | The secrecy level is not served by this version |
| `notEligible` | The roll rule does not admit the requester |
| `alreadyIssued` | The requester already holds a ticket for this election |

Every other refusal uses the framework's standard codes (SPEC §8.3), such as
`permissionDenied` and `malformedRequest`. A check that cannot be completed because something the
node does not control could not be obtained — a status list, a trust registry, an issuer's DID
document — is the standard `indeterminate`, never a task-specific code and never
`electionUnknown`; where it concerns a presentation, it is answered before the election is looked
up (§1, *A presentation is verified first*). A repeat that conflicts with what a node already holds
has a task-specific code (`voting/election/register:alreadyRegistered`,
`vtc/elections/create:electionExists`, `vtc/elections/certify:alreadyCertified`,
`vta/pcs/voter/register:electionChanged`): the framework defines no standard `conflict`.

## 8. Retry safety

1. `voting/ballot/cast` is **idempotent**: a cast resent unchanged is answered with its first
   receipt and counted once (VTI-VOT-042).
2. `voting/election/register` is idempotent for the same `(community, electionId,
   manifestDigest)`; a registration of the same identifier with another digest is
   `voting/election/register:alreadyRegistered`.
3. `vtc/elections/tickets/issue` answers a repeat of the same signed request with the answer it
   first gave, and refuses any other request from a party that already holds a ticket
   (`alreadyIssued`).
4. **One vote is counted by the ticket and the tag, never by a record of requests.** A party holds
   at most one ticket per election (VTI-VOT-022), every cast under it carries the same tag, and a
   ballot box counts at most one ballot per tag (VTI-VOT-041). A framework `idempotencyKey`
   ([SPEC §4.14](/SPEC.md#414-the-idempotencykey-member)) adds nothing to that, and the record a
   consumer keeps to honor one would hold the caller together with the response.
5. So `voting/ballot/cast/0.2`, [`vta/pcs/vote/0.6`](../../../vta/pcs/vote/0.6/spec.md) and
   [`vta/pcs/vote-encrypted/0.6`](../../../vta/pcs/vote-encrypted/0.6/spec.md), and every later
   version of them, declare the retry class `harmless`, and their consumers ignore a key. A cast
   document never carries one.
6. A client whose VTA response was lost asks the VTA again; one whose ballot box response was lost
   resends the same cast document. It never needs to know which attempt arrived.

## 9. Trustees and the encrypted levels

The group is Ristretto255 (RFC 9496); `G` is its standard generator. The trustees are the
manifest's `trustees.dids`, indexed from 1 in that order; `t` is `trustees.threshold` and `n`
the number of trustees. `2 ≤ t ≤ n` (VTI-VOT-062), and neither the community nor the ballot box
is a trustee.

### 9.1 Encoding

A `GroupElement` is the 32-byte Ristretto encoding; a `GroupScalar` the 32-byte canonical
little-endian scalar; both multibase base58btc. A consumer **MUST** refuse a non-canonical
encoding and the identity element wherever an element is required.

### 9.2 Election context and ciphertexts

`ctx` is `frame(community) ‖ frame(electionId) ‖ frame(manifestDigest)` (§3.5), with
`manifestDigest` the digest the election was registered under (§10.1). A trustee's VTA records it at
[`vta/pcs/trustee/enrol/0.5`](../../../vta/pcs/trustee/enrol/0.5/spec.md) and uses it for every step. An
`ElGamalCiphertext` `(a, b)` under the election key `Y` encrypts the element `M` as
`(r·G, M + r·Y)` for a fresh random `r`.

### 9.3 Proofs

Every proof is non-interactive by Fiat–Shamir: the challenge is SHA-512 over
`frame(domain) ‖ frame(ctx)` followed by each listed element framed, reduced mod the group order.

- **Schnorr** (`domain`, `X`): knowledge of `x` with `X = x·G`. Prover: random `w`, `A = w·G`,
  `c = H(X, A)`, `z = w + c·x`. Verifier: `A = z·G − c·X`, check `c`.
- **Chaum–Pedersen** (`domain`, `Y`, `B`, `D`): `log_G Y = log_B D`. Hashed in the order `Y, B, D,
  A1, A2` with `A1 = z·G − c·Y`, `A2 = z·B − c·D`.
- **Disjunctive** (`domain`, `(a, b)`, values `v_1..v_k`): `(a, b)` encrypts `v_i·G` for some `i`.
  One `(c_i, z_i)` per value; the hash is over `Y, a, b`, each `v_i` as 8 bytes big-endian, then
  each `(z_i·G − c_i·a, z_i·Y − c_i·(b − v_i·G))`; the verifier checks the hash equals `Σ c_i`.

Domains: `vti/vote/trustee/pok/v1` (dealer's constant term; `ctx` extended with the dealer
index, 4 bytes big-endian), `vti/vote/trustee/transport/v1` (transport key; `ctx` extended with
the trustee index), `vti/vote/trustee/partial/v1` (partial decryption),
`vti/vote/encrypted/option/v1` (an option; `ctx` extended with `frame(tag)`, `frame(question)` and
the option's index, 8 bytes big-endian), `vti/vote/encrypted/question/v1` (a question's sum;
`ctx` extended with `frame(tag)` and `frame(question)`). `tag` is the cast's tag as its multibase
text (§3.6): a ballot's proofs hold only under the tag it is cast under, so a ballot copied into
another cast does not verify.

### 9.4 Sealed payloads

To seal bytes to a key `K` under `aadCtx`: choose a random element `R` and `r`; `kem = (r·G, R +
r·K)`; the key is `SHA-256(frame("vti/vote/sealed/key/v1") ‖ encoding(R))`; `body` is
ChaCha20-Poly1305 with that key, a nonce of twelve zero bytes (the key is used once), and
additional data `frame(aadCtx) ‖ encoding(kem.a) ‖ encoding(kem.b)`. A sealed ballot is the
Ballot's JCS bytes sealed to the election key with `aadCtx = ctx ‖ frame(tag)`, `tag` the cast's
tag as its multibase text: a sealed form copied into another cast does not open, and is spoiled. A sealed share is the share's
32 bytes sealed to the recipient's transport key with `aadCtx = ctx ‖ "share" ‖ dealer ‖
recipient` (indices 4 bytes big-endian).

### 9.5 Tallied-encrypted ballots

Only `choice` questions may be tallied-encrypted (VTI-VOT-064). Each option, in the manifest's
order, is an encryption of `0·G` or `1·G` with a disjunctive proof over `[0, 1]`. The question's
`sumProof` is a disjunctive proof over the homomorphic sum of its options' ciphertexts, for the
values the question admits: `minSelections..=maxSelections`, and `0` when it is optional, in
ascending order. The cast's attestation binds the `EncryptedBallot`'s JCS bytes (§3.4 with it in
place of the ballot); a sealed cast's binds the `SealedPayload`'s.

### 9.6 Generating the election key

1. **Enrol.** Each trustee publishes a transport key `T_j = k_j·G` with a Schnorr proof
   (`voting/trustees/enrol`). Dealing opens when all `n` have enrolled.
2. **Deal.** Each trustee draws a random polynomial `f_i` of degree `t − 1`, publishes its
   commitments `C_ik = a_ik·G`, a Schnorr proof for `C_i0`, and `s_ij = f_i(j)` sealed to each
   `T_j` (§9.4) (`voting/trustees/deal`). Confirming opens when all `n` have dealt.
3. **Confirm.** Each trustee opens its shares and checks `s_ij·G = Σ_k j^k·C_ik`, then publishes
   the dealers whose shares failed (`voting/trustees/confirm`), possibly none.
4. **Justify.** A dealer complained of may publish the share in the clear
   (`voting/trustees/justify`); anyone checks it against the commitments. A justified complaint is
   void.
5. **Form.** When every trustee has confirmed and every complaint is justified or void, or else
   at `votingOpensAt`, the **qualified** dealers are those with no unjustified complaint. The
   election key is `Y = Σ_{i∈Q} C_i0`, and trustee `j`'s verification key is `Y_j = Σ_{i∈Q}
   Σ_k j^k·C_ik`. The ballot box appends an `electionKey` entry. If fewer than `t` dealers
   qualify, or fewer than `t` trustees have confirmed, or the key is not formed by `votingOpensAt`,
   the ceremony has **failed**: no cast is admitted and the community cancels the election. With
   at most `t − 1` corrupt trustees, `t` qualified dealers include an honest one, so no coalition
   that cannot decrypt can know `Y`: a corrupt trustee complaining of every other dealer at the
   last moment fails the ceremony rather than leaving its own dealing the key.

Trustee `j`'s key share is `x_j = Σ_{i∈Q} s_ij`; a trustee whose share from a qualified dealer was
revealed by a justification uses the revealed value.

**Every step is the trustee's own.** The ballot box appends each enrolment, dealing, confirmation
and justification as a `trusteeStep` entry whose `request` is the trustee's signed request
exactly as the ballot box received it, proof included, never re-serialised. Whoever replays the
ceremony from the board — the community, an auditor, anyone the board admits — **MUST** take a
`trusteeStep` as a step only when:

1. its `type` is `voting/trustees/enrol`, `deal`, `confirm` or `justify`, at `0.1`;
2. its payload's `community` and `electionId` are the election's;
3. its `issuer` is the trustee the manifest names at the payload's trustee index — `transportKey.trustee`,
   `dealing.dealer`, `trustee` or `dealer` respectively; and
4. its proof verifies as the issuer's (framework SPEC §4.7),

and then applies its payload as that step. A board holding a step that fails any of these is not
the election's ceremony, and nothing formed from it is the election key. A `transportKey`,
`dealing`, `confirmation` or `justification` entry is never appended; a consumer **MUST** refuse a
board holding one.

The proofs are what stop the ballot box taking the trustees' place. Without them it could enrol
or deal in a trustee's name — a polynomial of its own choosing, with matching shares sealed to
that trustee's transport key — and every check above would pass while it held the election key,
able to open sealed ballots before close. A `partials` entry needs no signature: each partial
carries a Chaum–Pedersen proof under the trustee's verification key, which only the trustee's
share satisfies (§9.7). `voting/trustees/status` reports what the board holds without the
trustees' proofs: it tells a trustee its next step, and is never evidence of who took one.

**A trustee acts on the steps, never on reported values.** A trustee's VTA deals to the
transport keys, opens the dealings, answers the complaints and keeps the key share that the
signed steps establish — status's `steps`, passed on unchanged, each verified by the VTA itself
as above ([`vta/pcs/trustee/*/0.2`](../../../vta/pcs/trustee/deal/0.2/spec.md)). Taking those
from status's bare values instead would let a ballot box substitute transport keys (and open the
shares sealed to them), invent complaints (and collect the shares revealed in answer), or
replace a trustee's dealings (and its key share). A voter's VTA likewise encrypts only under the
key it forms itself from the steps ([`vta/pcs/vote-encrypted/0.2`](../../../vta/pcs/vote-encrypted/0.2/spec.md)),
never under one it is handed.

**Who reads the ceremony.** Nothing the ceremony publishes is secret — transport keys,
commitments, shares sealed to their recipients, complaints, the election key, decryption targets
— and its participants need it whatever the board's visibility: a ballot box **MUST** answer
`voting/trustees/status` and `voting/election/show` to every trustee the manifest names, on a
private board as on a public one (§4). A trustee's client signs those reads as the trustee
through [`vta/pcs/trustee/read`](../../../vta/pcs/trustee/read/0.1/spec.md). Voters need only the election key, and a voter on a private board cannot read the
board: the community **MUST** carry the formed key in
[`vtc/elections/show`](../../../vtc/elections/show/0.1/spec.md), formed itself by replaying the
ceremony from the board (which it may read whatever its visibility), so every voter its roll
admits obtains it from the community it already asks for its ticket.

### 9.7 Decrypting

After voting closes (VTI-VOT-063), the targets are each counted sealed cast's `kem`, in leaf
order, or for a tallied-encrypted election the homomorphic total of each option over the counted
casts, in the manifest's order of questions and options.

**The community authorizes what is decrypted.** Once the board holds its closing entry, the
community reads it, checks it as certification does up to that entry (the ceremony, every cast
re-admitted, §3.9), computes the targets itself, and sends
[`voting/trustees/authorize`](../../trustees/authorize/0.1/spec.md) with their count and the
digest of their JCS, under the head it read. The ballot box accepts it only if its own targets
match, and appends a `decryptionAuthorized` entry carrying it. A trustee's VTA decrypts only the
targets an authorization the community signed pins, once per election. Without it a ballot box
could list one voter's option ciphertexts as a "total", or a cast before the close, and collect
`t` honest trustees' partials of it; with it, that takes the community and the ballot box
together — the separation every other guarantee rests on (§2). Trustee
`j` publishes `d = x_j·a` for each target with a Chaum–Pedersen proof (`Y_j`, `a`, `d`)
(`voting/trustees/decrypt`). With `t` verified partials of distinct trustees, `M = b − Σ λ_j·d_j`
with Lagrange coefficients at 0. A sealed cast's `M` is `R`, which opens its ballot; an option's
total `m` is the discrete log of `M`, at most the number of counted casts. The ballot box appends
an `unsealed` entry per opened ballot, then the result as for an open election. A sealed cast
that does not open, or opens to bytes that are not a ballot valid for the manifest (§3.4), is not
counted: the ballot box appends a `spoiled` entry naming its leaf, and anyone holding the
partials can check that it does not open. In a tallied-encrypted result, a question's
`abstained` is the number of counted casts less the sum of its options' totals when its
`maxSelections` is 1; otherwise the totals do not say how many casts selected nothing, and
`abstained` is 0 — a consumer **MUST NOT** read it as a count of abstentions there.

## 10. Projections, commitments, the crowd floor and batches

`voting/_shared/0.5` adds the definitions this section describes. Its rules bind the tasks that
pin `voting/_shared/0.5` or name this section: [`voting/election/register/0.5`](../../election/register/0.5/spec.md),
[`voting/election/ticket-count/0.1`](../../election/ticket-count/0.1/spec.md),
[`voting/election/close/0.2`](../../election/close/0.2/spec.md),
[`voting/ballot/cast/0.2`](../../ballot/cast/0.2/spec.md),
[`voting/trustees/decrypt/0.2`](../../trustees/decrypt/0.2/spec.md),
[`voting/trustees/status/0.2`](../../trustees/status/0.2/spec.md),
[`vta/pcs/trustee/decrypt/0.3`](../../../vta/pcs/trustee/decrypt/0.3/spec.md),
[`voting/board/read/0.3`](../../board/read/0.3/spec.md),
[`voting/board/head/0.2`](../../board/head/0.2/spec.md),
[`vtc/elections/create/0.6`](../../../vtc/elections/create/0.6/spec.md) and
[`vtc/elections/certify/0.2`](../../../vtc/elections/certify/0.2/spec.md). A ballot box keeps,
for each election, the version of `voting/election/register` it was registered under, and runs
that election under that version's rules, whichever version of another task a request about it
names: a cast sent under `voting/ballot/cast/0.1`, or a partial decryption under
`voting/trustees/decrypt/0.1`, to an election registered under `voting/election/register/0.5` is
committed, gated and refused exactly as under the latest version of that task, with
`permissionDenied` where the version named declares no code for the refusal.

### 10.1 The manifest digest and the projection without text

A manifest's **projection** (`ManifestProjection`, VTI-VOT-012) is the manifest with each of its
texts replaced by that text's digest, and nothing else changed:

| In the manifest | In the projection |
|---|---|
| `title` | `titleDigest` |
| `description` | `descriptionDigest` |
| each question's `text` | that question's `textDigest` |
| each option's `label` | that option's `labelDigest` |

A text's digest (`TextDigest`) is `"z" ‖ base58btc(0x12 ‖ 0x20 ‖ SHA-256(UTF-8(text)))`: the
SHA-256 multihash of the text's UTF-8 bytes exactly as the manifest carries them — no Unicode
normalization, no trimming — in multibase base58btc and no other encoding. A member absent from
the manifest is absent from the projection. A member already in its `…Digest` form is left as it
is, so the projection of a projection is itself. No document carries both a text and its digest.

The manifest's **digest** (`manifestDigest`) is, under `voting/_shared/0.5`:

```
manifestDigest = "z" ‖ base58btc(0x12 ‖ 0x20 ‖ SHA-256(JCS(projection(manifest))))
```

with JCS the RFC 8785 canonicalization. The texts are hashed first and the whole is hashed over
the result, so the digest is identical whether it is computed from the manifest or from its
projection, and a ballot box holding only the projection holds the digest every cast is bound to
(VTI-VOT-011). For a manifest that carries no text, the projection is the manifest, and the digest
is the one §1 gives. Wherever this file frames `manifestDigest` (§3), it is the 32 raw SHA-256
bytes of this digest.

The projection hides a text from whoever does not have it; it does not hide a text that can be
guessed and checked against its digest, such as a candidate's name on a known slate.

### 10.2 Commit, then reveal

On an `open` election whose manifest does not allow a result before close
(`resultsBeforeClose: false`), a ballot box admits a cast as §3.7 and `voting/ballot/cast/0.2`
require, and records it on the board as a **`committedCast`** entry in place of the `cast` entry
(VTI-VOT-061):

```
nonce      = 32 random bytes, generated for this cast alone and kept by the ballot box
commitment = "z" ‖ base58btc(0x12 ‖ 0x20 ‖ SHA-256("vti/vote/commit/v1\0" ‖ frame(nonce) ‖ frame(JCS(cast))))
```

`cast` is the `Cast` exactly as admitted, `frame` is §3.5's, and `tag` on the entry is the cast's
tag. A `committedCast` entry stands for its cast in every rule of the board: one counted ballot
per tag (VTI-VOT-041), and `replaced` entries naming it by index. A manifest registered under
`voting/election/register/0.5` never allows a result before close (§10.3), so every `open` election
registered under it commits its casts.

Once voting has closed and the election may be disclosed (§10.3), the ballot box appends,
immediately and before anything else, one **`revealedCast`** entry for each `committedCast` entry,
in board order, carrying the entry's `leafIndex`, the cast and the nonce. The casts of an election
that is cancelled, or that §10.3 keeps closed, are never revealed. Whoever reads
the board checks each `revealedCast` against the entry it names: that entry is a `committedCast`,
its `tag` is the cast's tag, and its `commitment` is recomputed from the `cast` and `nonce`
revealed. The cast is then admitted again as §3.7 provides, exactly as a `cast` entry is.

§3.9's order gains, on a board run under `voting/_shared/0.5`:

1. an open board holds no `cast` entry; every `committedCast` entry
   precedes the closing entry, and, where the election may be disclosed, is revealed by exactly one
   `revealedCast` entry;
2. at most one `ticketCount` entry is on the board, after the closing entry, and every
   `revealedCast`, `decryptionAuthorized` and `partials` entry follows it; none of the
   `revealedCast` entries names an entry that is not a `committedCast`, and none is followed by
   anything but another `revealedCast` entry until all are revealed;
3. a `replaced` entry's later cast differs from the one it replaces once both are revealed;
4. the `result` entry follows every `revealedCast` entry.

A VTC **MUST NOT** certify a result while any committed cast is unrevealed, or whose reveal does
not match its commitment (VTI-VOT-061, VTI-VOT-071, `vtc/elections/certify/0.2`).

### 10.3 The crowd floor and the text threshold

An election's eligible class for VTI-CRD-053 is its ticket class, and every secrecy level is
anonymous (VTI-VOT-066). The **crowd floor** is the deployment's minimum anonymity crowd, never
below 10 — or 2 for a small group vote (§10.5) — and is registered with the election (`crowdFloor`, `voting/election/register/0.5`).

- **Before voting opens**, under the `members`, `membersAndListed` and `listed` rules, the community
  **MUST NOT** create an election, or let voting open in one, where fewer parties than the floor are
  eligible at that time: it refuses the creation (`vtc/elections/create:belowCrowdFloor`) and,
  before `votingOpensAt`, cancels an election whose roll has fallen below it
  (`vtc/elections/create/0.6`). Under a `credential` roll it cannot know the roll's size
  (VTI-VOT-028) and makes no such check.
- **After voting closes, under every roll rule**, the floor is checked against the tickets issued. A
  ballot is hidden only among the parties who took a ticket, whom the community knows by name, not
  among those who could have: where one member of a hundred took one, the community would know whose
  ballot is on the board. The community **MUST** send the ballot box a signed count of the tickets it
  issued ([`voting/election/ticket-count`](../../election/ticket-count/0.1/spec.md)), which the
  ballot box appends as a **`ticketCount`** entry carrying the request as received.
- **The text threshold** (VTI-VOT-065). Where the manifest asks a `text` question, the number of
  distinct tags among the casts on the board at close **MUST** also be at least the manifest's
  `textReleaseThreshold`. A revealed or decrypted ballot shows its written answers to whoever reads
  the board, so withholding them from the result alone would not keep them from anyone.

An election **may be disclosed** once voting has closed, the board holds a `ticketCount` of at least
the registered floor, and the text threshold is met where it applies. Until then the ballot box
reveals no committed cast (§10.2), accepts no partial decryption (`voting/trustees/decrypt/0.2`), and
computes no result, and trustees **MUST NOT** decrypt. Where the count is below the floor, or the text
threshold is not met at close, the ballot box, the trustees and the community **MUST NOT** ever
disclose any ballot, decryption or result of the election, its answers to other questions included:
it stays `closed`. What a reader still learns is the tags, the number of ballots and the number of
tickets.

For the same reason a manifest **MUST NOT** allow a result before close, under any roll rule or
secrecy level: it would disclose ballots before anyone could count the crowd they hide in.
`resultsBeforeClose` stays a member of the manifest, always `false`, so that an election registered
under an earlier version can still be represented; such an election runs under the rules of that
version.

An election that cannot reach a floor of 10 can be held only as a small group vote (§10.5). The community tells a member the floor, and
the text threshold where the manifest asks for written answers, before they request a ticket
(VTI-VOT-090).

### 10.4 Publication in batches

In an election registered under `voting/election/register/0.5`, until voting closes, a ballot box publishes board entries and heads — to every reader, the
community included, through every task that discloses them — only in batches: at most once in
each whole hour of UTC, each batch holding every entry admitted since the last, and at close
(VTI-VOT-054). Between batches a reader sees the board as the last batch left it: the same
entries, the same head, and the same count of admitted ballots. The ballot box **MAY** prove the
inclusion of one cast to the holder of its receipt at any time (`voting/board/inclusion`, and the
head in the `voting/ballot/cast` receipt), at the size of that receipt's head, and **MUST** prove the consistency of any head it
signed — a receipt's head included — with the next head it publishes. After the closing entry
the board is published as it grows.

No answer discloses the size of the unpublished board. A head, or a count of ballots, in the
answer to any task — `voting/election/register`, `voting/election/show`,
`voting/trustees/{enrol,deal,confirm,justify,status}` and a repeat of any of them included — is
the one last published. A cast resent unchanged is answered with the head its first receipt
carried, not a later one. A size the box has not published is refused as out of range, in the
same form whether or not the board has reached it; the one exception is the receipt holder's, in
`voting/board/inclusion`.

A head signed in a receipt and not yet published is the ballot box's **commitment** to a board of
that size and root holding the receipt's cast (VTI-VOT-043, VTI-VOT-054): the receipt proves the
cast was admitted at once, and the commitment becomes verifiable once the batch containing it is
published, when the voter's client checks the published head consistent with the receipt's head
(`voting/board/consistency/0.2`) and the cast included in it. A published head that is not, or a
ballot box that cannot prove it, broke the commitment (VTI-VOT-051, VTI-VOT-053).

### 10.5 Small group votes

A **small group vote** (VTI-VOT-067) is an election whose manifest has `smallGroup: true`: a vote
of a family, a committee or any group too small to hide a ballot in. No secrecy level hides a
ballot there, because the result gives it away: of two voters, each learns the other's choice.
Everything in this file applies to it, with these differences:

- **Its floor is 2.** `crowdFloor` is 2, and stands wherever §10.3 names the deployment's floor. A
  registration that is one with any other floor, or that is not one with a floor below 10, is
  `voting/election/register:invalidManifest`. A trustee's VTA takes that the election is one from
  the manifest or projection whose digest it recorded at enrolment, and from nothing sent later;
  its own deployment's floor does not apply. A trustee **MAY** decline to enrol.
- **Its text threshold is at least 2**, and need not be 10.
- **It is for small groups only.** The community refuses to create one where as many parties as its
  deployment's crowd floor are eligible at that time, or fewer than 2, wherever it can tell: from
  its own records under the first three roll rules, and under a `credential` roll naming one of its
  own groups, from its records of that group (`vtc/elections/create:smallGroupNotAllowed`).
- **It is chosen, never fallen back to.** The requester states it. No task turns another election
  into one, and an election that is not one and falls below the floor is cancelled as before.
- **Each member confirms.** The community and the member's client each tell the member, apart from
  the rest of the disclosure, that the vote is not secret and that others may work out how they
  voted; where only 2 parties vote, that each learns how the other voted; and where a `text`
  question is asked, that a written answer may identify its author. Neither calls the vote secret,
  private or anonymous. A PCS engine makes no ticket request until the client states that the member
  confirmed it (`vta/pcs/voter/register`, `smallGroupConfirmed`).
- **An older version of a read shows it without the mark.** `vtc/elections/list/0.6`,
  `vtc/boards/show/0.2`, `vtc/events/meeting/show/0.1`, the versions before them, and the earlier
  versions of the tasks that answer an idea or a motion have no member to say that a vote is a small
  group vote. Where the community serves such a version, it still answers the election, the idea or
  the motion there: it neither leaves it out nor refuses the read. This takes nothing from the
  member's protection, because such an answer carries no manifest, and no ticket is requested on it.
- **A version of `vtc/elections/show` before 0.9 is refused for it.** That answer carries the
  manifest, and before 0.9 it cannot say what the vote is. After an answer at 0.9 or later, the
  member's PCS engine makes no ticket request without the confirmation, and a version of `vta/pcs/voter/register` that
  cannot state the confirmation takes no such manifest.
