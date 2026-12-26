import test from "node:test";
import assert from "node:assert/strict";
import { runTurn, runStepper } from "../lib/agent/loop.ts";
import { applyQuantity } from "../lib/cart-quantity.ts";
process.env.PENDING_STATE_SECRET = "test-secret-test-secret-test-secret";

const dish = (id, r, price, extra = {}) => ({ id, r, name: `Dish ${id}`, price, veg_type: "veg", is_jain_friendly: true, spice_level: 1, allergens: [], prep_time_minutes: 10, ...extra });
const DISHES = [dish("D0001", "R001", 200), dish("D0002", "R001", 150), dish("D0010", "R001", 100, { allergens: ["peanut"] }), dish("D0026", "R002", 180), dish("D0099", "R001", 3000), dish("D0300", "R002", 250, { name: "Veg Biryani" }), dish("D0301", "R001", 200, { name: "Chicken Biryani", veg_type: "nonveg" })];

// Stand-in for the MCP server and cart REST routes.
function world({ failAdd } = {}) {
  const cart = new Map(), log = [], confirms = new Set();
  const view = () => {
    const items = [...cart].map(([id, quantity]) => ({ ...DISHES.find((d) => d.id === id), dishId: id, quantity }));
    return { restaurantId: items[0]?.r ?? null, items, itemCount: items.length, subtotal: items.reduce((s, i) => s + i.price * i.quantity, 0) };
  };
  const ok = (data) => ({ ok: true, data });
  const no = (error) => ({ ok: false, error });
  const call = async (name, a) => {
    log.push(name);
    if (name === "view_cart") return ok(view());
    if (name === "get_menu") return ok({ restaurantId: a.restaurantId, name: `Rest ${a.restaurantId}`, isOpen: true, dishes: DISHES.filter((d) => d.r === a.restaurantId) });
    if (name === "search_restaurants") return ok({ restaurants: ["R001", "R002"].map((id) => ({ id, deliverable: true })) });
    if (name === "add_to_cart") {
      const d = DISHES.find((x) => x.id === a.dishId);
      if (failAdd === a.dishId) return no("Nope [TEST]");
      if (view().restaurantId && view().restaurantId !== d.r) return no("Different restaurant [OTHER]");
      cart.set(d.id, (cart.get(d.id) ?? 0) + a.quantity);
      return ok(view());
    }
    if (name === "preview_order") {
      const total = view().subtotal;
      if (total > 2000 && !a.overrideToken) return ok({ requiresConfirmation: true, overrideToken: "OV", total, expiresAt: new Date(Date.now() + 3e5).toISOString() });
      confirms.add("C1");
      return ok({ confirmationId: "C1", total, items: view().items, etaMinutes: 27, overBudget: false, userBudget: 500, expiresAt: new Date(Date.now() + 3e5).toISOString() });
    }
    if (name === "place_order") {
      if (!confirms.delete(a.confirmationId)) return no("Used [INVALID_CONFIRMATION]");
      const total = view().subtotal; cart.clear();
      return ok({ orderId: "O1", status: "PLACED", total });
    }
  };
  const rest = { remove: async (id) => void cart.delete(id), setQty: async (id, q) => void (q ? cart.set(id, q) : cart.delete(id)) };
  return { cart, log, call, rest };
}

const tool = (name, args = {}) => ({ role: "assistant", content: null, tool_calls: [{ id: "c" + Math.random(), type: "function", function: { name, arguments: JSON.stringify(args) } }] });
// Sends one message. The fake model plays `script`, then answers in text.
async function turn(w, client, message, script = [], extra = {}) {
  const events = [], seen = [];
  await runTurn({
    userId: "u1", profile: { diet: "veg", allergens: [], city: "Bengaluru", budget: 500 }, history: [], message, clientCart: client,
    call: w.call, rest: w.rest, emit: (e) => events.push(e),
    model: async (m, tools) => { seen.push(JSON.stringify([m, tools])); return script.shift() ?? { role: "assistant", content: "ok" }; },
    ...extra,
  });
  for (const e of events) if (e.type === "cart_update") { client[e.dishId] = (client[e.dishId] ?? 0) + e.qty; if (!client[e.dishId]) delete client[e.dishId]; }
  return { events, seen, pending: events.find((e) => e.pending)?.pending, text: events.filter((e) => e.type === "token").map((e) => e.token).join("") };
}
const order = async (w, client) => { w.cart.set("D0001", 1); return turn(w, client, "checkout", [tool("preview_order")]); };

test("preview: no ids reach the model or browser; don't place it vs yes; replay", async () => {
  const w = world(), c = {}, p = await order(w, c);
  assert.doesNotMatch(JSON.stringify(p.events) + p.seen.join(""), /C1|confirmationId|overrideToken/);
  assert.doesNotMatch(p.seen.join(""), /place_order/);
  await turn(w, c, "don't place it", [], { pending: p.pending });
  assert.ok(!w.log.includes("place_order"));
  const y = await turn(w, c, "yes", [], { pending: p.pending });
  assert.match(y.text, /Order placed/);
  assert.deepEqual(c, {});
  assert.match((await turn(w, c, "yes", [], { pending: p.pending })).text, /couldn't/);
});
test("above 2000 needs two yeses", async () => {
  const w = world(), c = {}; w.cart.set("D0099", 1);
  const a = await turn(w, c, "checkout", [tool("preview_order")]);
  const b = await turn(w, c, "yes", [], { pending: a.pending });
  assert.ok(!w.log.includes("place_order"));
  assert.ok(b.events.some((e) => e.type === "preview"));
  assert.match((await turn(w, c, "yes", [], { pending: b.pending })).text, /Order placed/);
});
test("tampered, expired or other user's token does not place", async () => {
  const w = world(), c = {}, p = await order(w, c);
  const raw = Buffer.from(p.pending, "base64url"); raw[raw.length - 1] ^= 1;
  await turn(w, c, "yes", [], { pending: raw.toString("base64url") });
  await turn(w, c, "yes", [], { pending: p.pending, userId: "u2" });
  const real = Date.now; Date.now = () => real() + 3600000;
  try { await turn(w, c, "yes", [], { pending: p.pending }); } finally { Date.now = real; }
  assert.ok(!w.log.includes("place_order"));
});
test("same-restaurant swap, real dish ids", async () => {
  const w = world(), c = {}; w.cart.set("D0001", 1);
  const r = await turn(w, c, "swap it", [tool("swap_dish", { removeDishId: "D0001", addDishId: "D0002", addRestaurantId: "R001" })]);
  assert.deepEqual([...w.cart], [["D0002", 1]]);
  assert.deepEqual(c, { D0002: 1 });
  assert.ok(r.events.some((e) => e.dish?.name === "Dish D0002"));
});
test("cross-restaurant swap asks, then clears and adds; replay is harmless", async () => {
  const w = world(), c = {}; w.cart.set("D0001", 2);
  const a = await turn(w, c, "swap", [tool("swap_dish", { removeDishId: "D0001", addDishId: "D0026", addRestaurantId: "R002" })]);
  assert.match(a.text, /different restaurant.*Clear the cart\? This removes 2 × Dish D0001/);
  assert.deepEqual([...w.cart], [["D0001", 2]]);
  await turn(w, c, "yes", [], { pending: a.pending });
  assert.deepEqual([...w.cart], [["D0026", 1]]);
  assert.match((await turn(w, c, "yes", [], { pending: a.pending })).text, /changed/);
});
test("failed cross-restaurant add restores the old cart", async () => {
  const w = world({ failAdd: "D0026" }), c = {}; w.cart.set("D0001", 2);
  const a = await turn(w, c, "swap", [tool("swap_dish", { removeDishId: "D0001", addDishId: "D0026", addRestaurantId: "R002" })]);
  const b = await turn(w, c, "yes", [], { pending: a.pending });
  assert.match(b.text, /restored/);
  assert.deepEqual([...w.cart], [["D0001", 2]]);
});
test("chat restriction blocks an add, known or unseen dish", async () => {
  for (const script of [[tool("get_menu", { restaurantId: "R001" }), tool("add_to_cart", { dishId: "D0010", quantity: 1 })], [tool("add_to_cart", { dishId: "D0010", quantity: 1 })]]) {
    const w = world();
    const r = await turn(w, {}, "lunch, no peanuts", script);
    assert.equal(w.cart.size, 0);
    assert.ok(r.events.some((e) => e.ok === false && /peanut/.test(e.error)));
  }
});
test("stepper changes quantity and emits a delta", async () => {
  const w = world(); w.cart.set("D0001", 3);
  const events = [];
  await runStepper({ userId: "u1", clientCart: { D0001: 3 }, call: w.call, rest: w.rest, emit: (e) => events.push(e) }, "D0001", 2);
  assert.deepEqual(events, [{ type: "cart_update", dishId: "D0001", qty: -1 }]);
});
test("PATCH quantity logic", async () => {
  const done = [];
  const ops = { add: async (d) => done.push(["add", d]), lower: async (q) => done.push(["lower", q]), remove: async () => done.push(["remove"]) };
  for (const [cur, to] of [[1, 3], [3, 2], [2, 0], [2, 2]]) await applyQuantity(cur, to, ops);
  assert.deepEqual(done, [["add", 2], ["lower", 2], ["remove"]]);
});

test("find_dish returns only biryani that fits, and repeat searches are blocked", async () => {
  const w = world(), c = {};
  const r = await turn(w, c, "Get me a biryani", [tool("find_dish", { query: "biryani" }), tool("add_to_cart", { dishId: "D0300", quantity: 1 }), tool("search_restaurants"), tool("search_restaurants")]);
  assert.deepEqual(c, { D0300: 1 });
  assert.doesNotMatch(r.seen.at(-1), /D0301/);
  assert.match(r.seen.at(-1), /already have search results/);
});
test("step cap reports the best match", async () => {
  const w = world();
  const r = await turn(w, {}, "biryani", Array.from({ length: 12 }, () => tool("find_dish", { query: "biryani" })));
  assert.match(r.text, /best match I found is Veg Biryani.*250/);
});

test("replies are plain text", async () => {
  const r = await turn(world(), {}, "hi", [{ role: "assistant", content: "Added **Gulab Jamun (Special)** for *you*.\n* one `two`" }]);
  assert.equal(r.text, "Added Gulab Jamun (Special) for you.\n- one two");
});

test("cart events update the real useChat reducer on add and remove", async () => {
  const { readFileSync } = await import("node:fs");
  const { stripTypeScriptTypes } = await import("node:module");
  const src = readFileSync(new URL("../hooks/useChat.tsx", import.meta.url), "utf8");
  const code = src.slice(src.indexOf("function withQty"), src.indexOf("// Token text lives"));
  const reducer = new Function(stripTypeScriptTypes(code) + "return reducer;")();
  const w = world(), c = {};
  let state = { messages: [], cart: {}, dishesById: {}, announce: "" };
  const apply = (events) => { for (const e of events) if (e.type === "cart_update") state = reducer(state, e); };
  apply((await turn(w, c, "add", [tool("add_to_cart", { dishId: "D0001", quantity: 1 })])).events);
  assert.deepEqual(state.cart, { D0001: 1 });
  assert.equal(state.dishesById.D0001.price, 200);
  apply((await turn(w, c, "remove", [tool("remove_from_cart", { dishId: "D0001" })])).events);
  assert.deepEqual(state.cart, {});
});
