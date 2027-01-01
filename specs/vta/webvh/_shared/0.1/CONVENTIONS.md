# Entries that wait for witnesses

What a VTA does when a did:webvh log it holds has witnesses, and what it tells the caller
while they have not signed. Every task that adds an entry to such a log, or reads the
DID, follows this document and uses the definitions of
[`witnessing.schema.json`](./witnessing.schema.json).

The key words **MUST**, **MUST NOT**, **SHOULD** and **MAY** are to be interpreted as in
[RFC 2119](https://www.rfc-editor.org/rfc/rfc2119) and
[RFC 8174](https://www.rfc-editor.org/rfc/rfc8174).

## 1. Why an entry can wait

did:webvh lets a DID require that other parties, its witnesses, sign each new entry of its
log. A resolver ignores an entry until enough of them have. The witnesses that count for an
entry are those in force *before* it:

- the entry that first names witnesses in a log needs no witness;
- the entry that replaces or removes the witnesses needs the old ones.

A witness signs one entry for each version, and refuses any other for that version. So once a
VTA has asked a witness to sign an entry, it can no longer change its mind about that entry:
dropping it, or signing another in its place, could leave the DID unable to take any entry
again.

## 2. The waiting entry

When witnesses are in force for a new entry, the VTA **MUST**:

1. sign the entry and store it before it asks any witness;
2. ask the witnesses, with [`webvh/witness/sign`](../../../../webvh/witness/sign/0.1/spec.md),
   and check each proof it gets: over this entry's versionId, by a witness in force for it.
   Two proofs by one witness count once;
3. treat the entry as the DID's latest one only when the threshold is met. Until then
   everything the VTA says or does as the DID follows the entry before it: no key the entry
   adds is used, and no key it removes is given up, except as §4 says;
4. publish the entry only then, with its proofs. Where no hosting server holds the DID, the caller
   publishes both: it reads `log` and `witnessProofs` with
   [`vta/webvh/dids/get`](../../dids/get/1.1/spec.md) once the entry is in force;
5. keep asking the witnesses that have not signed, less often as time passes, for as long as
   the entry waits. A restart **MUST NOT** lose the entry or end the retries;
6. never drop the entry, change it, or sign another for its version. No request does this.

A VTA **MUST NOT** ask a witness that is not on its own list of witnesses. That list, never a
request, says where a witness is reached.

A VTA **SHOULD** warn when a request sets a threshold equal to the number of witnesses: one
witness lost for good then ends the DID's ability to change.

## 3. What the caller is told

**The request that made the entry** is answered with a success response whose `outcome` is
`awaitingWitnesses` and which carries `witnessing`. It is not an error: the entry is signed
and will come into force without anything more from the caller. The caller **MUST NOT** treat
the change as made, and **MUST** tell a person who asked for it that it is waiting. When
enough witnesses sign while the request is being served, the answer is `applied`.

A VTA **SHOULD** answer `awaitingWitnesses` rather than hold the request open for a slow
witness.

**How the caller asks again.** It reads the DID with
[`vta/webvh/dids/get`](../../dids/get/1.1/spec.md), whose response carries `witnessing` for as
long as an entry waits. When it no longer does, and the DID's log holds the entry's
`versionId`, the entry is in force. The caller does not need to repeat its request to make the
VTA try again.

**A repeat of the same request makes no second entry:**

| The repeat | Answer |
|---|---|
| the same document, or a new one with the same `idempotencyKey` | the original answer, as the framework requires ([SPEC §7.2](/SPEC.md#72-consumer-requirements) items 11 and 14). It says what was true then; `vta/webvh/dids/get` says what is true now |
| a new document without that key, while the entry waits | refused with `vta/webvh:awaitingWitnesses`, like any other change |
| a new document without that key, after the entry came into force | a new request. A producer that needs protection against this sets `idempotencyKey`, or `expectedVersionId` where the task has it |

**Any other change** to the DID while an entry waits **MUST** be refused with
`vta/webvh:awaitingWitnesses`, before anything is signed, whether or not `expectedVersionId`
names the waiting entry. Its `details` carry the `WitnessingState`, but only for a caller that
may read the DID. The one exception is a revocation (§4).

**An older version of a task** has no way to say that an entry waits. When a request at such a
version would add an entry that needs witnesses, a VTA **MUST** refuse it with
`unsupportedVersion`, before anything is signed.

## 4. Revoking a key

A key that may be stolen must not stay in use because a witness does not answer. When a
request revokes keys of a DID whose next entry needs witnesses, the VTA **MUST**:

1. stop using those keys at once, in the same write that stores the revocation, before it asks
   any witness. A restart **MUST NOT** bring them back into use;
2. keep the revocation waiting and go on trying, as §2 says. It **MUST NOT** be cancelled;
3. raise an alert to the VTA's operator and keep it until the revocation is published
   (`alert: revocationWaiting`);
4. answer with `stoppedKeys`.

**Other parties still accept a stopped key** until enough witnesses have signed and the entry is
published: they read the DID's published log, and it still lists the key. A consumer that shows
`stoppedKeys` to a person **MUST** say this in plain words. It **MUST NOT** say that the key is
revoked.

**When a stopped key was the DID's only one** for signing, or for opening messages, the DID does
neither until the revocation is in force: the key that replaces it is not valid before that.
`unavailable` says so, and the consumer **MUST** show it.

**When the witnesses have signed and the host is away**, the revocation is in force at the VTA, and
the new keys are in use, but others can't know it. `stoppedKeys` and the alert stay until the entry is
published, with `revokingEntry: waiting` and an empty `unavailable`.

**When another entry is already waiting**, the VTA stops the keys at once all the same, records
that entry's versionId in the same write, and answers with `revokingEntry: queued`. It makes the
revoking entry as soon as the waiting one is in force, and no other entry before it. A restart
between the two **MUST** carry on where it was. The revoking entry starts from
the document the waiting one leaves behind. The waiting entry is not replaced, because a witness may
have signed it already. It may also be one a thief asked for: the answer therefore
names it and what it changes (`versionId`, `changes`, `requestedBy`), and a consumer **MUST** show
that to the person revoking the key.

**A repeated revocation** of keys that are stopped already makes no further entry. It is answered with
the state as it is. Once the revoking entry is in force, a further request concerns the keys that
replaced them, also while that entry is not published: the VTA stops those too and makes another
entry. A consumer **MUST** say so to a person before it sends such a request, because repeating the
first one after an error stops good keys.

### 4.1 The one use a stopped key may keep

A VTA signs its requests to a witness, and to the service that hosts its DID, as its own DID. Both
check them against the document that is published. When a key of that DID is stopped, the VTA signs
with another key the published document lists for the purpose, if it holds one. Only when it holds
none **MAY** the stopped key sign, for one entry, which is

- the entry that revokes it; or
- where an entry was already unfinished when the key was stopped, that entry, known by the versionId
  recorded then,

these requests and nothing else:

- to a witness the DID's log names, through the service the VTA has on record for it: the request to
  sign that entry (`webvh/witness/sign`);
- to the DID's own host, the one the VTA has on record for it: the request for the version it serves
  (`did-management/did/info`), the request that publishes the log ending in that entry
  (`did-management/did/register`), and those that publish the witnesses' proofs of it
  (`webvh/witness/publish`). Where that entry changes an agent name, the log goes with that change
  instead (`did-management/agent-name/update` or `remove`), for that name only, and the VTA may ask
  which names the host holds for the DID (`did-management/agent-name/list`).

The exception ends when the revoking entry is published. Requests to the host that are still missing
then are signed with the new key.

Where a recipient needs a set of proofs, as from a DID that also lists a post-quantum key, the stopped
keys of that set sign together, and the exception covers them as one.

The VTA:

- **MUST** enforce this where it decides whether a key may sign, not in the code that makes the
  request. It **MUST** compare the request itself: its type, its recipient, the DID it
  concerns (at the host, its place there), the agent name and the versionId where there is one, and
  for a request that carries a log, that the log is the stored one, byte for byte;
- **MUST** log and audit each use;
- **MUST** name the key in `stillSignsWitnessRequests`: of a set, the one that is not post-quantum.

Without the exception the revocation could never be completed: the witnesses would not be asked, or
they would sign and the host would refuse the entry. It gives a thief nothing new, because others
accept the key until then in any case.

A witness service or a host may refuse the request because it knows the key as revoked. The entry then
stays unfinished, with the alert, and the VTA goes on trying.

## 5. Error codes

A task that follows this document declares these with exactly this meaning:

```yaml
- code: vta/webvh:awaitingWitnesses
  meaning: An earlier entry of the DID's log is signed and waits for its witnesses, so no other entry can be added (§2). `details.witnessing` describes it, for a caller that may read the DID.
  retryable: true
- code: vta/webvh:witnessNotListed
  meaning: The request, or the log it changes, names a witness that is not on the VTA's list of witnesses (§2). `details.witnesses` names it. Nothing is signed.
  retryable: false
```

## 6. Privacy

`witnessing` names the DID's witnesses, which its public log names too, and the VID that asked for
the entry, which it does not. The state is therefore given only to a caller that may read the DID.
A witness learns the DID, its whole log and the new entry before the public does.
