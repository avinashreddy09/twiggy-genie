import test from "node:test";
import assert from "node:assert/strict";
import { seal, open, redeem, runPreview } from "../lib/agent/gate.ts";
import { MODEL_TOOLS, sanitize } from "../lib/agent/tools.ts";
process.env.PENDING_STATE_SECRET = "test-secret-test-secret-test-secret";
const soon = () => new Date(Date.now() + 300000).toISOString();

// Stand-in for the MCP server, with single-use ids.
function fake(total = 500) {
  const calls = [], used = new Set();
  const once = (id, data) => used.has(id) ? { ok: false, error: "used" } : (used.add(id), { ok: true, data });
  const call = async (name, args) => {
    calls.push([name, args]);
    if (name === "place_order") return once(args.confirmationId, { orderId: "O1", total });
    if (total > 2000 && !args.overrideToken)
      return { ok: true, data: { requiresConfirmation: true, overrideToken: "OV", total, expiresAt: soon() } };
    const res = { ok: true, data: { confirmationId: "C1", total, items: [{ dishId: "D0001" }], etaMinutes: 27, expiresAt: soon(), overBudget: false, userBudget: 500 } };
    return args.overrideToken ? once(args.overrideToken, res.data) : res;
  };
  return { call, calls, placed: () => calls.filter(([n]) => n === "place_order").length };
}

test("model tools hide placement and confirm fields", () => {
  assert.doesNotMatch(JSON.stringify(MODEL_TOOLS), /place_order|confirmationId|overrideToken|"confirm"/);
  assert.deepEqual(sanitize({ a: [{ confirmationId: "x", overrideToken: "y", total: 1 }] }), { a: [{ total: 1 }] });
});
test("preview gives the browser display fields only, sealed ids", async () => {
  const r = await runPreview(fake().call, "u1");
  assert.doesNotMatch(JSON.stringify(r.display), /C1|confirmationId/);
  assert.doesNotMatch(Buffer.from(r.pending, "base64url").toString(), /C1|confirmationId/);
});
test("don't place it does not place; yes does; replay fails", async () => {
  const f = fake(), r = await runPreview(f.call, "u1");
  assert.equal((await redeem(f.call, "u1", "don't place it", r.pending)).type, "not_a_yes");
  assert.equal(f.placed(), 0);
  assert.equal((await redeem(f.call, "u1", "Yes!", r.pending)).type, "placed");
  assert.equal((await redeem(f.call, "u1", "yes", r.pending)).type, "error");
});
test("above 2000 takes two yeses", async () => {
  const f = fake(6000), a = await runPreview(f.call, "u1");
  assert.equal(a.type, "confirm_amount");
  const b = await redeem(f.call, "u1", "yes", a.pending);
  assert.equal(b.type, "preview");
  assert.deepEqual(f.calls[1], ["preview_order", { overrideToken: "OV", confirm: true }]);
  assert.equal(f.placed(), 0);
  assert.equal((await redeem(f.call, "u1", "yes", b.pending)).type, "placed");
});
test("tampered, expired and wrong-user tokens are rejected", async () => {
  const f = fake(), { pending } = await runPreview(f.call, "u1");
  const bytes = Buffer.from(pending, "base64url"); bytes[bytes.length - 1] ^= 1;
  for (const [user, token, now] of [["u1", bytes.toString("base64url")], ["u2", pending], ["u1", pending, Date.now() + 3600000]])
    assert.equal((await redeem(f.call, user, "yes", token, now)).type, "invalid");
  assert.equal(f.placed(), 0);
  const swap = seal({ userId: "u1", expiresAt: soon(), kind: "swap" });
  assert.equal((await redeem(f.call, "u1", "yes", swap)).type, "invalid");
  assert.ok(open(swap, "u1"));
});
