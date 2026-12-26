import { randomUUID } from "node:crypto";
import type { PoolClient } from "pg";
import type { User } from "./auth";
import { tx } from "./db";
import { assertAllowed, assertSameCity } from "./guards";
import { ApiError, bad } from "./http";
export type Cart = { id: string; restaurant_id: string | null };
// Every cart read-modify-write goes through this row lock.
export async function lockCart(c: PoolClient, userId: string): Promise<Cart> {
  await c.query("INSERT INTO carts (id, user_id) VALUES ($1, $2) ON CONFLICT (user_id) DO NOTHING", [randomUUID(), userId]);
  return (await c.query("SELECT id, restaurant_id FROM carts WHERE user_id = $1 FOR UPDATE", [userId])).rows[0];
}
export async function cartItems(c: PoolClient, cartId: string) {
  return (await c.query(`SELECT d.id AS "dishId", d.name, d.price, ci.qty AS quantity, d.veg_type, d.is_jain_friendly, d.spice_level, d.allergens, d.prep_time_minutes
    FROM cart_items ci JOIN dishes d ON d.id = ci.dish_id WHERE ci.cart_id = $1 ORDER BY d.id`, [cartId])).rows;
}
async function view(c: PoolClient, userId: string) {
  const cart = await lockCart(c, userId), items = await cartItems(c, cart.id);
  return { restaurantId: cart.restaurant_id, items, itemCount: items.reduce((s, i) => s + i.quantity, 0), subtotal: items.reduce((s, i) => s + i.price * i.quantity, 0) };
}
export const getCart = (user: User) => tx((c) => view(c, user.id));
export const addItem = (user: User, dishId: string, quantity: number) => tx(async (c) => {
  const cart = await lockCart(c, user.id);
  const dish = (await c.query("SELECT d.restaurant_id, d.veg_type, d.is_jain_friendly, d.allergens, r.city FROM dishes d JOIN restaurants r ON r.id = d.restaurant_id WHERE d.id = $1", [dishId])).rows[0];
  if (!dish) throw new ApiError(404, "Dish not found", "NOT_FOUND");
  assertAllowed(user, dish);
  assertSameCity(user.city, dish.city);
  if (cart.restaurant_id && cart.restaurant_id !== dish.restaurant_id) throw bad("Cart already has dishes from another restaurant", "DIFFERENT_RESTAURANT");
  const have = (await c.query("SELECT qty FROM cart_items WHERE cart_id = $1 AND dish_id = $2", [cart.id, dishId])).rows[0]?.qty ?? 0;
  if (have + quantity > 50) throw bad("At most 50 of one dish", "QUANTITY_LIMIT");
  await c.query("UPDATE carts SET restaurant_id = $2, updated_at = now() WHERE id = $1", [cart.id, dish.restaurant_id]);
  await c.query("INSERT INTO cart_items (cart_id, dish_id, qty) VALUES ($1,$2,$3) ON CONFLICT (cart_id, dish_id) DO UPDATE SET qty = cart_items.qty + EXCLUDED.qty", [cart.id, dishId, quantity]);
  return view(c, user.id);
});
export async function empty(c: PoolClient, cartId: string) {
  await c.query("DELETE FROM cart_items WHERE cart_id = $1", [cartId]);
  await c.query("UPDATE carts SET restaurant_id = NULL, updated_at = now() WHERE id = $1", [cartId]);
}
export const clearCart = (user: User) => tx(async (c) => { await empty(c, (await lockCart(c, user.id)).id); return view(c, user.id); });
export const removeItem = (user: User, dishId: string) => tx(async (c) => {
  const cart = await lockCart(c, user.id);
  const r = await c.query("DELETE FROM cart_items WHERE cart_id = $1 AND dish_id = $2", [cart.id, dishId]);
  if (!r.rowCount) throw new ApiError(404, "Dish is not in the cart", "NOT_FOUND");
  if (!(await cartItems(c, cart.id)).length) await empty(c, cart.id);
  return view(c, user.id);
});
