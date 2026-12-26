import { z } from "zod";
import { withAuth } from "@/lib/auth";
import { addItem, getCart, removeItem } from "@/lib/cart";
import { applyQuantity } from "@/lib/cart-quantity";
import { db } from "@/lib/db";
import { bad } from "@/lib/http";

const Body = z.object({ quantity: z.number().int().min(0).max(50) }).strict();

export const PATCH = withAuth(async (req, user, ctx) => {
  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success) throw bad("quantity must be between 0 and 50", "INVALID_QUANTITY");
  const { dishId } = (await (ctx as any).params) as { dishId: string };
  const line = ((await getCart(user)) as any).items.find((i: any) => i.dishId === dishId);
  if (!line) throw bad("Dish is not in the cart", "NOT_IN_CART");
  await applyQuantity(line.quantity, body.data.quantity, {
    add: (delta) => addItem(user, dishId, delta),
    lower: (q) => db.query("UPDATE cart_items SET qty = $3 WHERE dish_id = $2 AND cart_id = (SELECT id FROM carts WHERE user_id = $1)", [user.id, dishId, q]),
    remove: () => removeItem(user, dishId),
  });
  return getCart(user);
});
