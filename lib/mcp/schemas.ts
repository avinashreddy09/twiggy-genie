import { z } from "zod";
// Outputs are parsed through these before returning. z.object strips unlisted keys, e.g. `description`.
const s = z.string(), n = z.number(), b = z.boolean();
const restaurant = z.object({ id: s, name: s, city: s, cuisine: s, lat: n, lng: n, rating: n, open_hours: s, price_band: n, isOpen: b, deliverable: b, etaMinutes: n.nullable() });
const dish = z.object({ id: s, name: s, price: n, veg_type: s, is_jain_friendly: b, spice_level: n, allergens: z.array(s), prep_time_minutes: n });
const cartItem = z.object({ dishId: s, name: s, price: n, quantity: n, veg_type: s, is_jain_friendly: b, spice_level: n, allergens: z.array(s), prep_time_minutes: n });
const cart = { restaurantId: s.nullable(), items: z.array(cartItem), itemCount: n, subtotal: n };
const order = { id: s, restaurantId: s, total: n, status: s, createdAt: s, items: z.array(z.object({ dishId: s, name: s, quantity: n, priceAtOrder: n })) };
export const input = {
  search: { cuisine: s.optional(), vegOnly: b.optional(), maxPrice: n.nonnegative().optional(), minRating: n.nonnegative().optional(), maxEta: n.nonnegative().optional(), includeClosed: b.optional(), city: s.min(1).optional() },
  menu: { restaurantId: s.min(1) },
  add: { dishId: s.min(1), quantity: n.int() }, // range is checked in the handler so it returns a [CODE]
  preview: { overrideToken: s.min(1).optional(), confirm: b.optional(), confirmAbove2000: b.optional() },
  place: { confirmationId: s.min(1) },
  order: { orderId: s.min(1) },
  none: {},
};
export const output = {
  search: { restaurants: z.array(restaurant) },
  menu: { restaurantId: s, name: s, isOpen: b, dishes: z.array(dish) },
  cart,
  preview: { requiresConfirmation: b.optional(), reason: s.optional(), overrideToken: s.optional(), confirmationId: s.optional(), total: n, items: z.array(cartItem).optional(), etaMinutes: n.optional(), expiresAt: s, overBudget: b, userBudget: n },
  place: { orderId: s, status: s, total: n },
  order,
};
