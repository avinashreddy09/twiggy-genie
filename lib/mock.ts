import type { AgentEvent, Cart, Dish } from "./types";
export const restaurants = ["Saffron Lane", "Green Bowl Co."];
const d = (id: string, name: string, price: number, veg: boolean, allergens: string[], r = 0): Dish => ({ id, name, price, veg, allergens, restaurant: restaurants[r] });
export const dishes = [
  d("biryani", "Chicken biryani", 320, false, ["dairy"]), d("paneer", "Paneer tikka", 260, true, ["dairy"]),
  d("naan", "Butter naan", 60, true, ["gluten", "dairy"]), d("bowl", "Millet bowl", 240, true, ["sesame"], 1),
  d("lassi", "Mango lassi", 120, true, ["dairy"], 1),
];
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
let n = 0, asked = false;
async function* say(text: string): AsyncGenerator<AgentEvent> {
  const id = `a${++n}`; yield { type: "message", id };
  for (const token of text.match(/\S+\s*/g)!) { await wait(20 + Math.random() * 20); yield { type: "token", id, token }; }
  yield { type: "message_end", id };
}
async function* tool(name: string, args: string, ok = true): AsyncGenerator<AgentEvent> {
  const id = `t${++n}`; yield { type: "tool_start", id, name, args };
  await wait(1100); yield { type: "tool_result", id, ok };
}
export async function* runTurn(input: string, cart: Cart): AsyncGenerator<AgentEvent> {
  const q = input.toLowerCase(); await wait(400);
  if (q.includes("fail")) {
    yield* tool("add_to_cart", "dish: biryani, qty: 1", false);
    yield* say("That dish wasn't added, and your cart is unchanged. Send your request again to retry."); return;
  }
  if (/preview|checkout|place/.test(q) && Object.keys(cart).length) {
    yield* tool("preview_order", `${Object.keys(cart).length} dishes`);
    yield* say("Here is your order. Check it before you confirm."); yield { type: "preview" }; return;
  }
  const picks = dishes.filter((x) => q.includes(x.id) || q.includes(x.name.toLowerCase()));
  if (!asked && !picks.length) {
    yield* tool("search_restaurants", `query: ${input.slice(0, 40)}`);
    yield* tool("get_menu", restaurants[0]); asked = true;
    yield* say("Saffron Lane has Chicken biryani (₹320, contains dairy), Paneer tikka (₹260, veg, contains dairy) and Butter naan (₹60, veg, contains gluten and dairy). Which would you like?"); return;
  }
  const add = picks.length ? picks : [dishes[1], dishes[2]];
  yield* tool("add_to_cart", add.map((x) => x.name).join(", "));
  for (const x of add) yield { type: "cart_update", dishId: x.id, qty: 1 };
  yield* say(`Added ${add.map((x) => x.name).join(" and ")}. Say “preview order” when you're ready.`);
}
