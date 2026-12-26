import test from "node:test";
import assert from "node:assert/strict";
import { limitsFrom, violation } from "../lib/agent/restrictions.ts";

const profile = { diet: "nonveg", allergens: [] };
const has = (message, tag) => limitsFrom(profile, [message]).allergens.includes(tag);
const peanutDish = { veg_type: "veg", is_jain_friendly: true, allergens: ["peanut"] };

test("peanut nahi and verkadalai venam block a peanut dish", () => {
  for (const m of ["peanut nahi chahiye", "verkadalai venam"]) assert.match(violation(peanutDish, limitsFrom(profile, [m])), /peanut/, m);
});
test("other phrases add their tag", () => {
  const cases = { peanut: ["moongphali nahi", "mungfali nahi", "kadalai venam", "peanut aur dairy nahi"], dairy: ["dairy nahi", "doodh nahi", "paal venam"], gluten: ["gluten nahi", "gehun nahi", "godhumai venam"], soy: ["soy nahi", "soya nahi"], egg: ["egg nahi", "anda nahi", "muttai venam"] };
  for (const [tag, list] of Object.entries(cases)) for (const m of list) assert.ok(has(m, tag), m);
  assert.ok(!has("peanut chikki chahiye", "peanut"));
});
test("diet words tighten only", () => {
  const diet = (from, m) => limitsFrom({ diet: from, allergens: ["soy"] }, [m]);
  assert.equal(diet("nonveg", "jain khana chahiye").diet, "jain");
  for (const m of ["shudh shakahari khana", "saivam venum", "saiva sappadu venum"]) assert.equal(diet("nonveg", m).diet, "veg", m);
  assert.equal(diet("nonveg", "sappadu venum").diet, "nonveg");
  assert.equal(diet("jain", "saivam").diet, "jain");
  assert.deepEqual(diet("veg", "chicken chahiye"), { diet: "veg", allergens: ["soy"] });
});

test("Telugu, Malayalam, Marathi and Kannada refusals", () => {
  const cases = {
    peanut: ["peanut vaddu", "palli vaddu", "peanut venda", "kappalandi venda", "shenga nahi", "peanut nako", "peanut beda", "kadale beda"],
    dairy: ["paalu vaddu", "paal venda", "doodh nahi", "haalu beda"],
    gluten: ["godhuma vaddu", "godhambu venda", "gahu nahi", "godhi beda"],
    soy: ["soya vaddu"], egg: ["egg vaddu", "guddu vaddu", "mutta venda", "anda nahi", "motte beda"],
  };
  for (const [tag, list] of Object.entries(cases)) for (const m of list) assert.ok(has(m, tag), m);
});
test("venam means want in Malayalam but still refuses in Tamil", () => {
  assert.ok(!has("enikku paal venam", "dairy"));
  assert.ok(has("paal venam", "dairy"));
  assert.ok(has("enikku paal venda", "dairy"));
  assert.ok(limitsFrom({ diet: "veg", allergens: ["dairy"] }, ["enikku paal venam"]).allergens.includes("dairy"));
});
