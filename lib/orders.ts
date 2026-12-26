import { randomUUID } from "node:crypto";
import type { PoolClient } from "pg";
import type { User } from "./auth";
import { cartItems, empty, lockCart, type Cart } from "./cart";
import { db, tx } from "./db";
import { travelMinutes } from "./geo";
import { assertAllowed, assertSameCity } from "./guards";
import { ApiError, bad } from "./http";
import { getRestaurant } from "./restaurants";
const LIMIT = 2000, STEPS = ["PLACED", "ACCEPTED", "PREPARING", "OUT_FOR_DELIVERY", "DELIVERED"];
type Items = Awaited<ReturnType<typeof cartItems>>;
type Snapshot = { restaurantId: string | null; items: { dishId: string; quantity: number; price: number }[]; total: number };
const snapshot = (cart: Cart, items: Items): Snapshot => ({ restaurantId: cart.restaurant_id,
  items: items.map(({ dishId, quantity, price }) => ({ dishId, quantity, price })), total: items.reduce((s, i) => s + i.price * i.quantity, 0) });
function assertSame(saved: Snapshot, now: Snapshot) {
  const key = (s: Snapshot) => JSON.stringify([s.restaurantId, s.items.map((i) => [i.dishId, i.quantity])]);
  if (key(saved) !== key(now)) throw bad("Cart changed since preview", "CART_CHANGED");
  if (saved.items.some((i, n) => i.price !== now.items[n].price)) throw bad("Prices changed since preview", "PRICE_CHANGED");
}
async function assertOrderable(user: User, restaurantId: string | null, items: Items) {
  if (!items.length || !restaurantId) throw bad("Cart is empty", "EMPTY_CART");
  const r = await getRestaurant(restaurantId);
  if (!r?.is_open) throw bad("Restaurant is closed", "RESTAURANT_CLOSED");
  assertSameCity(user.city, r.city); // also catches carts filled before this rule
  items.forEach((i) => assertAllowed(user, i));
  return r;
}
// Single claiming UPDATE: of two simultaneous requests only one gets the row.
async function claim(c: PoolClient, id: string, userId: string, isOverride: boolean): Promise<Snapshot> {
  const row = (await c.query("UPDATE confirmations SET used = true WHERE id = $1 AND user_id = $2 AND is_override = $3 AND used = false AND expires_at > now() RETURNING cart_snapshot", [id, userId, isOverride])).rows[0];
  if (!row) throw isOverride ? bad("Override token is invalid, used or expired", "INVALID_OVERRIDE") : bad("Confirmation is invalid, used or expired", "INVALID_CONFIRMATION");
  return row.cart_snapshot;
}
async function store(c: PoolClient, userId: string, snap: Snapshot, isOverride: boolean) {
  const id = randomUUID();
  const { rows } = await c.query("INSERT INTO confirmations (id, user_id, cart_snapshot, expires_at, is_override) VALUES ($1,$2,$3, now() + interval '5 minutes', $4) RETURNING expires_at", [id, userId, JSON.stringify(snap), isOverride]);
  return { id, expiresAt: rows[0].expires_at as Date };
}
export const preview = (user: User, overrideToken?: string) => tx(async (c) => {
  const cart = await lockCart(c, user.id);
  const approved = overrideToken ? await claim(c, overrideToken, user.id, true) : null;
  const items = await cartItems(c, cart.id), snap = snapshot(cart, items);
  if (approved) assertSame(approved, snap);
  const r = await assertOrderable(user, cart.restaurant_id, items);
  const budget = { overBudget: snap.total > user.budget, userBudget: user.budget };
  if (snap.total > LIMIT && !approved) {
    const o = await store(c, user.id, snap, true);
    return { requiresConfirmation: true, reason: "above_2000", total: snap.total, overrideToken: o.id, expiresAt: o.expiresAt, ...budget };
  }
  const k = await store(c, user.id, snap, false);
  const etaMinutes = Math.ceil(Math.max(...items.map((i) => i.prep_time_minutes)) + travelMinutes(user.city, r.lat, r.lng));
  return { confirmationId: k.id, total: snap.total, items, etaMinutes, expiresAt: k.expiresAt, ...budget };
});
export const place = (user: User, confirmationId: string) => tx(async (c) => {
  const cart = await lockCart(c, user.id);
  const saved = await claim(c, confirmationId, user.id, false); // any later throw rolls the claim back
  const items = await cartItems(c, cart.id), snap = snapshot(cart, items);
  assertSame(saved, snap);
  await assertOrderable(user, cart.restaurant_id, items);
  const orderId = randomUUID();
  await c.query("INSERT INTO orders (id, user_id, restaurant_id, total, status) VALUES ($1,$2,$3,$4,'PLACED')", [orderId, user.id, cart.restaurant_id, snap.total]);
  for (const i of snap.items) await c.query("INSERT INTO order_items (order_id, dish_id, qty, price_at_order) VALUES ($1,$2,$3,$4)", [orderId, i.dishId, i.quantity, i.price]);
  await empty(c, cart.id);
  return { orderId, status: "PLACED", total: snap.total };
});
const COLS = `id, restaurant_id AS "restaurantId", total, status, created_at AS "createdAt"`;
// One step per 15s since updated_at; a late read catches up several steps.
async function advanceOrderStatus(c: PoolClient, id: string, userId: string) {
  await c.query(`UPDATE orders o SET status = ($3::text[])[s.i + s.n], updated_at = o.updated_at + s.n * interval '15 seconds'
    FROM (SELECT array_position($3::text[], status) AS i,
      LEAST(floor(extract(epoch FROM now() - updated_at) / 15)::int, cardinality($3::text[]) - array_position($3::text[], status)) AS n
      FROM orders WHERE id = $1 AND user_id = $2 FOR UPDATE) s
    WHERE o.id = $1 AND s.i IS NOT NULL AND s.n > 0`, [id, userId, STEPS]);
}
async function load(c: PoolClient, userId: string, id: string) {
  await advanceOrderStatus(c, id, userId);
  const order = (await c.query(`SELECT ${COLS} FROM orders WHERE id = $1 AND user_id = $2`, [id, userId])).rows[0];
  if (!order) throw new ApiError(404, "Order not found", "NOT_FOUND");
  order.items = (await c.query(`SELECT oi.dish_id AS "dishId", d.name, oi.qty AS quantity, oi.price_at_order AS "priceAtOrder" FROM order_items oi JOIN dishes d ON d.id = oi.dish_id WHERE oi.order_id = $1 ORDER BY oi.dish_id`, [id])).rows;
  return order;
}
export const getOrder = (user: User, id: string) => tx((c) => load(c, user.id, id));
export async function listOrders(user: User) {
  const { rows } = await db.query("SELECT id FROM orders WHERE user_id = $1 ORDER BY created_at DESC", [user.id]);
  const orders = [];
  for (const { id } of rows) orders.push(await getOrder(user, id));
  return { orders };
}
export const cancelOrder = (user: User, id: string) => tx(async (c) => {
  const order = await load(c, user.id, id);
  if (order.status === "CANCELLED") throw bad("Order is already cancelled", "ALREADY_CANCELLED");
  if (!["PLACED", "ACCEPTED"].includes(order.status)) throw bad("Cannot cancel after PREPARING", "TOO_LATE");
  await c.query("UPDATE orders SET status = 'CANCELLED', updated_at = now() WHERE id = $1", [id]);
  return { ...order, status: "CANCELLED" };
});
