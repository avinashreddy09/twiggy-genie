import { cartHash, seal } from "./gate";
import type { Call, Pending } from "./gate";
import { violation } from "./restrictions";
import type { Limits } from "./restrictions";

export type Rest = { remove: (dishId: string) => Promise<void>; setQty: (dishId: string, quantity: number) => Promise<void> };
export type SwapArgs = { removeDishId?: string; addDishId: string; addRestaurantId: string; quantity?: number };
export type SwapResult = { type: "done" } | { type: "error"; error: string } | { type: "ask"; question: string; pending: string };
type Io = { userId: string; call: Call; rest: Rest; limits: Limits };
const fail = (error: string): SwapResult => ({ type: "error", error });

/** Reads the new dish and checks it before anything in the cart is touched. */
async function precheck(io: Io, a: SwapArgs) {
  const menu = await io.call("get_menu", { restaurantId: a.addRestaurantId });
  if (!menu.ok) return { error: menu.error };
  const dish = menu.data.dishes.find((d: any) => d.id === a.addDishId);
  if (!dish) return { error: "Dish is not on that menu [NOT_FOUND]" };
  if (!menu.data.isOpen) return { error: "Restaurant is closed [CLOSED]" };
  const bad = violation(dish, io.limits);
  if (bad) return { error: bad };
  const found = await io.call("search_restaurants", {});
  if (!found.ok) return { error: found.error };
  if (!found.data.restaurants.some((r: any) => r.id === a.addRestaurantId && r.deliverable))
    return { error: "Restaurant does not deliver to your city [CROSS_CITY]" };
  return { dish, restaurant: menu.data.name as string };
}

export async function swap(io: Io, a: SwapArgs): Promise<SwapResult> {
  const quantity = a.quantity ?? 1;
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 50) return fail("quantity must be between 1 and 50 [INVALID_QUANTITY]");
  if (a.removeDishId === a.addDishId) return fail("That dish is already in the cart [SAME_DISH]");
  const pre = await precheck(io, a);
  if ("error" in pre) return fail(pre.error!);
  const cart = await io.call("view_cart", {});
  if (!cart.ok) return fail(cart.error);
  const items = cart.data.items;
  if (a.removeDishId && !items.some((i: any) => i.dishId === a.removeDishId)) return fail("That dish is not in the cart [NOT_FOUND]");
  if (cart.data.restaurantId && cart.data.restaurantId !== a.addRestaurantId && items.length) {
    const dropped = items.map((i: any) => `${i.quantity} × ${i.name}`).join(", ");
    return {
      type: "ask",
      question: `${pre.dish.name} is at a different restaurant (${pre.restaurant}). Clear the cart? This removes ${dropped}. Reply "yes" to do it.`,
      pending: seal({
        userId: io.userId, kind: "swap", expiresAt: new Date(Date.now() + 5 * 60_000).toISOString(),
        swap: { removeDishId: a.removeDishId, addDishId: a.addDishId, addRestaurantId: a.addRestaurantId, quantity, cartHash: cartHash(items) },
      }),
    };
  }
  const added = await io.call("add_to_cart", { dishId: a.addDishId, quantity });
  if (!added.ok) return fail(added.error);
  if (a.removeDishId) await io.rest.remove(a.removeDishId);
  return { type: "done" };
}

/** The yes to "clear the cart?". */
export async function confirmSwap(io: Io, p: Pending): Promise<SwapResult> {
  const s = p.swap!;
  const cart = await io.call("view_cart", {});
  if (!cart.ok) return fail(cart.error);
  const old: { dishId: string; quantity: number }[] = cart.data.items;
  if (cartHash(old) !== s.cartHash) return fail("Your cart changed, so nothing was swapped. Ask again. [CART_CHANGED]");
  const pre = await precheck(io, s);
  if ("error" in pre) return fail(pre.error!);
  let error: string;
  try {
    for (const i of old) await io.rest.remove(i.dishId);
    const added = await io.call("add_to_cart", { dishId: s.addDishId, quantity: s.quantity });
    if (added.ok) return { type: "done" };
    error = added.error;
  } catch (e) {
    error = e instanceof Error ? e.message : "Swap failed";
  }
  // Put back whatever is missing.
  const now = await io.call("view_cart", {});
  const have = new Set(now.ok ? now.data.items.map((i: any) => i.dishId) : []);
  const lost: string[] = [];
  for (const i of old) {
    if (have.has(i.dishId)) continue;
    if (!(await io.call("add_to_cart", { dishId: i.dishId, quantity: i.quantity })).ok) lost.push(i.dishId);
  }
  return fail(lost.length ? `${error}. I could not restore: ${lost.join(", ")}` : `${error}. Your old cart is restored.`);
}
