// The demo's own tests: hermetic (no network, no files outside this example),
// deterministic (fixed keys, ids and clock), and run with `npm test`.
// SCENARIO.md "Tests every port has" lists them; every port has the same ones.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import {
  AFTER_APPROVAL_WINDOW,
  ASK,
  DEFAULT_RETRY_AFTER,
  HOLD_LIFETIME,
  MANAGEMENT_TOKEN,
  World,
  checkReply,
  queryPayload,
  retryAfterOf,
  runDemo,
  stepDiscover,
  stepGrantRequest,
  stepNotice,
  stepRevoke,
  tokenDigest,
} from "../src/demo.js";
import { HcpEntriesQuery_v0_1 as query, HcpGrantsRequest_v0_1 as grantRequest, HcpGrantsRevoked_v0_1 as revoked } from "../src/trust-tasks/index.js";

const GOLDEN = new URL("../../transcript.golden.txt", import.meta.url);
const ERROR = "https://trusttasks.org/spec/trust-task-error/0.6";
const TOKEN = "hcp_at_demo_0001"; // the grant's token, as the provider minted it
const REQUEST = `${grantRequest.TYPE_URI}#request`;

/** A world after the whole demo has run. */
async function afterDemo() {
  const world = new World();
  const result = await runDemo(world);
  return { world, ...result };
}

/** A world after steps 1 and 2: the grant is issued and active. */
async function afterGrant() {
  const world = new World();
  await stepDiscover(world);
  return { world, ...(await stepGrantRequest(world)) };
}

test("1. the eight steps print exactly the golden transcript (shared by every language's port)", async () => {
  const { transcript } = await runDemo();
  assert.equal(transcript, readFileSync(GOLDEN, "utf8"));
});

test("2. step 5, a query after revoke, fails with hcp:invalidToken (HCP 6.2.2)", async () => {
  const { postRevokeError } = await runDemo();
  assert.equal(postRevokeError.type, ERROR);
  assert.equal(postRevokeError.payload.code, "hcp:invalidToken");
});

test("3. a document altered after signing is refused with proofInvalid", async () => {
  const { world } = await afterDemo();
  const { contextClient: C, provider: P } = world;
  const signed = world.request(C, P, `${query.TYPE_URI}#request`, queryPayload(MANAGEMENT_TOKEN));
  const tampered = { ...signed, payload: { ...signed.payload, query: "Tell me everything." } };
  const reply = await world.exchange(C, P, tampered);
  assert.equal(reply.payload.code, "proofInvalid");
});

test("4. a correctly signed document that fails its schema is refused with malformedRequest", async () => {
  const { world } = await afterDemo();
  const { contextClient: C, provider: P } = world;
  const { purpose: _dropped, ...noPurpose } = queryPayload(MANAGEMENT_TOKEN);
  const reply = await world.exchange(C, P, world.request(C, P, `${query.TYPE_URI}#request`, noPurpose as query.Payload));
  assert.equal(reply.payload.code, "malformedRequest");
});

test("5. after the notice the client holds no token and has recorded the notice; a later attempt is acknowledged, not acted on", async () => {
  const { world, grantId, notice } = await afterDemo();
  const { provider: P, contextClient: C } = world;
  assert.equal(world.wallet.has(grantId), false);
  assert.deepEqual([...world.processedNotices], [[notice.payload.noticeId, grantId]]);
  // A later delivery attempt: a new document, the same threadId and payload (noticeId included).
  const ack = await world.exchange(P, C, world.request(P, C, `${revoked.TYPE_URI}#request`, notice.payload, notice.threadId));
  assert.equal(ack.type, revoked.RESPONSE_TYPE_URI);
  assert.deepEqual(ack.payload, {});
  assert.equal(world.processedNotices.size, 1);
});

test("6. the notice alone makes the client drop the grant's token and copies", async () => {
  const { world, grantId } = await afterGrant();
  await stepRevoke(world, grantId);
  assert.equal(world.wallet.has(grantId), true);
  await stepNotice(world, grantId);
  assert.equal(world.wallet.has(grantId), false);
});

test("7. the grant's token presented from another VID is refused with permissionDenied", async () => {
  const { world } = await afterGrant();
  const { management: M, provider: P } = world;
  const reply = await world.exchange(M, P, world.request(M, P, `${query.TYPE_URI}#request`, queryPayload(TOKEN)));
  assert.equal(reply.type, ERROR);
  assert.equal(reply.payload.code, "permissionDenied");
});

test("8. a grant request from an issuer that is not a registered client is refused with permissionDenied", async () => {
  const { world } = await afterDemo();
  const { management: M, provider: P } = world;
  const before = world.held.size;
  const reply = await world.exchange(M, P, world.request(M, P, REQUEST, ASK));
  assert.equal(reply.payload.code, "permissionDenied");
  assert.equal(world.held.size, before);
});

test("9. a resubmission whose payload differs from the held request is refused with malformedRequest", async () => {
  const { world, threadId } = await afterGrant();
  const { contextClient: C, provider: P } = world;
  const reply = await world.exchange(C, P, world.request(C, P, REQUEST, { ...ASK, expiresIn: 3600 }, threadId));
  assert.equal(reply.payload.code, "malformedRequest");
});

test("10. within the hour after approval a resubmission gets the same grant with a new token, never a second grant", async () => {
  const { world, threadId, grantId } = await afterGrant();
  const { contextClient: C, provider: P } = world;
  // The same payload with its members in another order: the provider compares JCS forms.
  const reordered = { subjectHint: ASK.subjectHint, expiresIn: ASK.expiresIn, access: ASK.access };
  const reply = await world.exchange(C, P, world.request(C, P, REQUEST, reordered, threadId));
  assert.equal(reply.type, grantRequest.RESPONSE_TYPE_URI);
  assert.equal(reply.payload.grant.grantId, grantId);
  assert.equal(world.grants.length, 1);
  // A newly issued token under the same grant: the provider keeps no copy of the one it sent, only digests.
  const second = reply.payload.accessToken as string;
  assert.equal(second, "hcp_at_demo_0002");
  assert.equal(reply.payload.tokenExpiresAt, reply.payload.grant.expiresAt);
  assert.deepEqual([...world.grants[0]!.tokenDigests], [tokenDigest(TOKEN), tokenDigest(second)]);
  // Both tokens are good until the grant ends, and neither is once it is revoked.
  const ask = (token: string) => world.exchange(C, P, world.request(C, P, `${query.TYPE_URI}#request`, queryPayload(token)));
  for (const token of [TOKEN, second]) assert.equal((await ask(token)).type, query.RESPONSE_TYPE_URI);
  await stepRevoke(world, grantId);
  for (const token of [TOKEN, second]) {
    const refused = await ask(token);
    assert.equal(refused.type, ERROR);
    assert.equal(refused.payload.code, "hcp:invalidToken");
  }
});

test("11. a resubmission after the hour is refused with permissionDenied", async () => {
  const { world, threadId } = await afterGrant();
  const { contextClient: C, provider: P } = world;
  world.clock.advance(AFTER_APPROVAL_WINDOW + 1);
  const reply = await world.exchange(C, P, world.request(C, P, REQUEST, ASK, threadId));
  assert.equal(reply.payload.code, "permissionDenied");
});

test("12. a resubmission once the grant is revoked is refused with permissionDenied, and no grant is issued", async () => {
  const { world, threadId } = await afterDemo();
  const { contextClient: C, provider: P } = world;
  const reply = await world.exchange(C, P, world.request(C, P, REQUEST, ASK, threadId));
  assert.equal(reply.payload.code, "permissionDenied");
  assert.equal(world.grants.length, 1);
});

test("13. a reply is used only if it comes from the party asked, on the same thread, and is signed unless the library built it", async () => {
  const world = new World();
  const { provider: P, contextClient: C } = world;
  const base = { id: "urn:uuid:00000000-0000-4000-8000-0000000000f0", type: ERROR, issuer: P.vid, recipient: C.vid, issuedAt: "2026-11-25T10:00:01Z", threadId: "t" };
  const proof = { type: "DataIntegrityProof" } as never; // presence only: the proof itself is verified separately
  checkReply({ ...base, payload: { code: "proofInvalid" } }, P, "t"); // a library-built error, unsigned
  checkReply({ ...base, payload: { code: "permissionDenied" }, proof }, P, "t");
  assert.throws(() => checkReply({ ...base, payload: { code: "permissionDenied" } }, P, "t"), /no proof/);
  assert.throws(() => checkReply({ ...base, payload: { code: "proofInvalid" } }, C, "t"), /issuer/);
  assert.throws(() => checkReply({ ...base, payload: { code: "proofInvalid" } }, P, "other"), /threadId/);
});

test("14. another registered client resubmitting on a held thread is refused with permissionDenied, and the hold is unchanged", async () => {
  const world = new World();
  const { contextClient: C, management: M, provider: P } = world;
  // A second registered client, so the check on the hold's issuer is reached (rule 1 passes).
  world.registeredClients.set(M.vid, { name: "Alex's wallet", operator: { id: "wallet.example", name: "Wallet Example Ltd" } });
  const first = world.request(C, P, REQUEST, ASK);
  const held = await world.exchange(C, P, first);
  assert.equal(held.type, "https://trusttasks.org/spec/trust-task-next-step/0.1");
  world.personApproves(first.threadId!);
  const reply = await world.exchange(M, P, world.request(M, P, REQUEST, ASK, first.threadId));
  assert.equal(reply.type, ERROR);
  assert.equal(reply.payload.code, "permissionDenied");
  const hold = world.held.get(first.threadId!)!;
  assert.equal(hold.issuer, C.vid);
  assert.equal(hold.state, "approved");
  assert.equal(world.grants.length, 0);
});

test("15. the hold's hint is read against NextStepHint, and a hint that fails is ignored as if absent", () => {
  assert.equal(retryAfterOf({ retryAfter: 1 }), 1);
  assert.equal(retryAfterOf({ retryAfter: 3600 }), 3600);
  assert.equal(retryAfterOf(undefined), DEFAULT_RETRY_AFTER);
  for (const hint of [{ retryAfter: 2.5 }, { retryAfter: 0 }, { retryAfter: "5" }, { retryAfter: 3601 }, { retryAfter: 1, extra: true }, {}, null, 5]) {
    assert.equal(retryAfterOf(hint), DEFAULT_RETRY_AFTER, JSON.stringify(hint));
  }
});

test("16. the grant's token lasts as long as the grant (no refresh in 0.1)", async () => {
  const { world } = await afterGrant();
  assert.equal(world.grants.length, 1);
  assert.equal(world.grants[0]!.tokenExpiresAt, world.grants[0]!.expiresAt);
  assert.equal(world.grants[0]!.expiresAt, "2026-11-25T14:00:06Z");
});

const DENIAL = { code: "permissionDenied", message: "The request is not authorized.", retryable: false };

test("17. after a decline the next resubmission is refused with the fixed permissionDenied, the thread never reopens, and no grant is issued", async () => {
  const { world, declined } = await afterDemo();
  const { contextClient: C, provider: P } = world;
  assert.equal(declined.refused.type, ERROR);
  assert.deepEqual(declined.refused.payload, { ...DENIAL, inResponseTo: declined.refused.payload.inResponseTo });
  assert.equal(world.held.get(declined.threadId)!.state, "declined");
  assert.equal(world.grants.length, 1); // step 2's, revoked
  world.personApproves(declined.threadId); // a later approval changes nothing
  assert.equal(world.held.get(declined.threadId)!.state, "declined");
  const again = await world.exchange(C, P, world.request(C, P, REQUEST, ASK, declined.threadId));
  assert.equal(again.payload.code, "permissionDenied");
  assert.equal(world.grants.length, 1);
});

test("18. once the hold's lifetime passes undecided the thread is refused with the fixed permissionDenied and never reopened; a new thread is put to the person again", async () => {
  const { world, expiredHold } = await afterDemo();
  assert.equal(expiredHold.refused.length, 2);
  for (const refused of expiredHold.refused) {
    assert.equal(refused.type, ERROR);
    assert.deepEqual(refused.payload, { ...DENIAL, inResponseTo: refused.payload.inResponseTo });
  }
  assert.equal(world.held.get(expiredHold.threadId)!.state, "expired");
  assert.equal(world.held.get(expiredHold.newThreadId)!.state, "pending");
  assert.equal(world.grants.length, 1); // step 2's, revoked

  // The lifetime counts from the held request's issuedAt: still pending when it has not passed.
  const fresh = new World();
  const { contextClient: C, provider: P } = fresh;
  const first = fresh.request(C, P, REQUEST, ASK);
  await fresh.exchange(C, P, first);
  fresh.clock.advance(HOLD_LIFETIME - 2); // the resubmission is issued exactly HOLD_LIFETIME after the request
  const held = await fresh.exchange(C, P, fresh.request(C, P, REQUEST, ASK, first.threadId));
  assert.equal(held.type, "https://trusttasks.org/spec/trust-task-next-step/0.1");
  assert.equal(fresh.held.get(first.threadId!)!.state, "pending");
});

test("19. a token is refused at its expiry with hcp:invalidToken; from another VID it still gets permissionDenied", async () => {
  // After the grant the clock reads 10:00:07 and the token's tokenExpiresAt is 14:00:06.
  const before = (await afterGrant()).world;
  before.clock.advance(14397);
  const last = before.request(before.contextClient, before.provider, `${query.TYPE_URI}#request`, queryPayload(TOKEN));
  assert.equal(last.issuedAt, "2026-11-25T14:00:05Z");
  const answer = await before.exchange(before.contextClient, before.provider, last);
  assert.equal(answer.type, query.RESPONSE_TYPE_URI);

  const { world } = await afterGrant();
  const { contextClient: C, management: M, provider: P } = world;
  world.clock.advance(14398);
  const atExpiry = world.request(C, P, `${query.TYPE_URI}#request`, queryPayload(TOKEN));
  assert.equal(atExpiry.issuedAt, "2026-11-25T14:00:06Z");
  const expired = await world.exchange(C, P, atExpiry);
  assert.equal(expired.type, ERROR);
  assert.equal(expired.payload.code, "hcp:invalidToken");
  const wrongVid = await world.exchange(M, P, world.request(M, P, `${query.TYPE_URI}#request`, queryPayload(TOKEN)));
  assert.equal(wrongVid.type, ERROR);
  assert.equal(wrongVid.payload.code, "permissionDenied"); // the binding comes first (question 49)
});

test("20. a revoked token presented from another VID gets permissionDenied, as a live one does: it learns nothing", async () => {
  const { world, grantId } = await afterGrant();
  const { management: M, provider: P } = world;
  await stepRevoke(world, grantId);
  const reply = await world.exchange(M, P, world.request(M, P, `${query.TYPE_URI}#request`, queryPayload(TOKEN)));
  assert.equal(reply.type, ERROR);
  assert.equal(reply.payload.code, "permissionDenied");
});

test("21. a copy's useUntil is the grant's expiresAt where the grant ends inside the hour", async () => {
  const { world } = await afterGrant();
  const { contextClient: C, provider: P } = world;
  world.clock.advance(12600); // the grant ends at 14:00:06; the query is issued at 13:30:08
  const reply = await world.exchange(C, P, world.request(C, P, `${query.TYPE_URI}#request`, queryPayload(TOKEN)));
  assert.equal(reply.type, query.RESPONSE_TYPE_URI);
  const entries = (reply.payload as { entries: { useUntil: string }[] }).entries;
  assert.ok(entries.length > 0);
  for (const entry of entries) assert.equal(entry.useUntil, "2026-11-25T14:00:06Z"); // not now + 1 h, 14:30:08
});
