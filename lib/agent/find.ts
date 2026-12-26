import type { Call } from "./gate";
import { violation } from "./restrictions";
import type { Limits } from "./restrictions";

// Words that describe a request rather than name a dish.
const FILLER = new Set("a an the for me my some something any get order want food dish dishes meal meals lunch dinner breakfast snack light office under people veg vegetarian jain spicy hot dessert desserts sweet sweets chinese please".split(" "));
const DESSERT = /jamun|rasmalai|custard|brownie|chikki|kheer|halwa|kulfi|ice cream/i;
const CHINESE = /noodle|manchurian|fried rice|schezwan|kung pao|chilli paneer/i;

/** Named foods must match by name. Descriptions ("spicy veg dinner") become filters. */
export function matcher(query: string) {
  const text = query.toLowerCase().replace(/\b(?:no|without)\s+\w+/g, " ").replace(/\b\w+[- ]free\b/g, " ").replace(/\bnon[- ]?veg\w*/g, " ");
  const words = text.split(/[^a-z]+/).filter(Boolean);
  const has = (...w: string[]) => w.some((x) => words.includes(x));
  const foods = words.filter((w) => !FILLER.has(w)).map((w) => (w.length > 3 ? w.replace(/s$/, "") : w));
  const category = has("dessert", "desserts", "sweet", "sweets") ? DESSERT : has("chinese") ? CHINESE : null;
  const spicy = has("spicy", "hot");
  const test = (d: any) => foods.every((w) => d.name.toLowerCase().includes(w))
    && (!category || category.test(d.name))
    && (foods.length > 0 || !!category || (!DESSERT.test(d.name) && !/^jeera rice/i.test(d.name)))
    && (!spicy || d.spice_level >= 3)
    && (!has("veg", "vegetarian") || d.veg_type === "veg")
    && (!has("jain") || d.is_jain_friendly);
  return { test, spicy };
}

/** Searches once, then reads every deliverable menu, so the model never has to hunt for a dish. */
export async function findDish(call: Call, limits: Limits, query: string, maxPrice: number) {
  const found = await call("search_restaurants", {});
  if (!found.ok) return found;
  const places = found.data.restaurants.filter((r: any) => r.deliverable && r.isOpen !== false);
  const load = async (r: any) => {
    const get = () => call("get_menu", { restaurantId: r.id }).catch((e) => ({ ok: false as const, error: String(e) }));
    const first = await get();
    return { r, m: first.ok ? first : await get() };
  };
  const menus: Awaited<ReturnType<typeof load>>[] = [];
  // A few at a time: all at once can exhaust database connections.
  for (let i = 0; i < places.length; i += 4) menus.push(...(await Promise.all(places.slice(i, i + 4).map(load))));
  const { test, spicy } = matcher(query);
  const hits = menus.flatMap(({ r, m }) => !m.ok ? [] : m.data.dishes
    .filter((d: any) => test(d) && !violation(d, limits))
    .map((d: any) => ({ dishId: d.id, name: d.name, price: d.price, veg_type: d.veg_type, is_jain_friendly: d.is_jain_friendly, spice_level: d.spice_level, allergens: d.allergens, restaurantId: r.id, restaurant: m.data.name, rating: r.rating })));
  const menusFailed = menus.filter((x) => !x.m.ok).length;
  if (!hits.length && menusFailed) return { ok: false as const, error: "Some menus could not be loaded, so availability is unknown. Try again." };
  hits.sort((a: any, b: any) => (spicy ? b.spice_level - a.spice_level : 0) || (b.rating ?? 0) - (a.rating ?? 0) || a.price - b.price);
  const matches = hits.filter((h: any) => h.price <= maxPrice).slice(0, 5);
  const overBudget = matches.length ? [] : [...hits].sort((a: any, b: any) => a.price - b.price).slice(0, 3);
  return { ok: true as const, data: { matches, overBudget, restaurantsChecked: places.length, menusFailed } };
}
