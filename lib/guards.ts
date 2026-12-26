import type { User } from "./auth";
import { bad } from "./http";
export const ALLERGENS = ["dairy", "gluten", "soy", "peanut", "tree_nut", "egg", "shellfish"];
const ALIASES: Record<string, string> = { peanuts: "peanut", eggs: "egg", tree_nuts: "tree_nut" };
export const normalizeAllergen = (a: string) => { const k = a.trim().toLowerCase(); return ALIASES[k] ?? k; };
export function assertSameCity(userCity: string, restaurantCity: string) {
  if (userCity.trim().toLowerCase() !== restaurantCity.trim().toLowerCase()) throw bad(`Restaurant is in ${restaurantCity}; delivery is only within ${userCity}`, "CROSS_CITY");
}
export function assertAllowed(user: User, d: { veg_type: string; is_jain_friendly: boolean; allergens: string[] }) {
  const mine = user.allergens.map(normalizeAllergen);
  const hit = d.allergens.map(normalizeAllergen).find((a) => mine.includes(a));
  if (hit) throw bad(`Contains allergen: ${hit}`, "ALLERGEN");
  const ok = { veg: d.veg_type === "veg", jain: d.veg_type === "veg" && d.is_jain_friendly, eggetarian: d.veg_type !== "nonveg", nonveg: true }[user.diet];
  if (!ok) throw bad(`Dish does not fit a ${user.diet} diet`, "DIET_MISMATCH");
}
