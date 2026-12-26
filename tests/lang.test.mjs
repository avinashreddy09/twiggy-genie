import test from "node:test";
import assert from "node:assert/strict";
import { isYes, redeem, seal } from "../lib/agent/gate.ts";
import { langOf } from "../lib/agent/lang.ts";
process.env.PENDING_STATE_SECRET = "test-secret-test-secret-test-secret";

test("romanized yes words place; refusals and longer sentences do not", async () => {
  const pending = seal({ userId: "u1", kind: "place", confirmationId: "C1", expiresAt: new Date(Date.now() + 3e5).toISOString() });
  let placed = 0;
  const call = async () => (placed++, { ok: true, data: { orderId: "O1", total: 100 } });
  for (const m of ["illa", "nahi", "no", "don't place it", "haan nahi", "seri illa", "ok", "OK!"])
    assert.equal((await redeem(call, "u1", m, pending)).type, "not_a_yes", m);
  assert.equal(placed, 0);
  for (const m of ["haan", "Haan!", "ha", "haa", "ji haan", "aama", "aam", "seri", "sari", "yes"]) assert.ok(isYes(m), m);
  assert.equal((await redeem(call, "u1", "aama", pending)).type, "placed");
});
test("language of server messages", () => {
  assert.equal(langOf(["mujhe ek spicy dosa chahiye"]), "hi");
  assert.equal(langOf(["oru spicy dosai venum"]), "ta");
  assert.equal(langOf(["oru spicy dosai venum", "ok"]), "ta");
  assert.equal(langOf(["mujhe dosa chahiye", "show me the preview"]), "en");
});

test("Telugu, Malayalam, Marathi and Kannada yes words; negatives stay negative", () => {
  for (const m of ["avunu", "sare", "sarey", "athe", "sheri", "ho", "hoy", "howdu", "ha", "sari"]) assert.ok(isYes(m), m);
  for (const m of ["illa", "nahi", "nako", "venda", "vaddu", "beda", "beku", "bekku", "no", "ok", "ho ka", "ho k", "howdu beda", "athe venda"]) assert.ok(!isYes(m), m);
});
test("six languages are detected and a shared yes word keeps the language", async () => {
  const { TEXT } = await import("../lib/agent/lang.ts");
  const samples = { hi: "mujhe ek spicy dosa chahiye", ta: "oru spicy dosai venum", te: "naaku oka spicy dosa kavali", ml: "enikku oru spicy dosa venam", mr: "mala ek spicy dosa pahije", kn: "nanage ondu spicy dosa beku" };
  for (const [lang, m] of Object.entries(samples)) {
    assert.equal(langOf([m]), lang, m);
    assert.equal(langOf([m, "sari"]), lang, m);
    assert.match(TEXT[lang].preview(100), /'yes'/);
  }
});
