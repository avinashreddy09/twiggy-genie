import { withAuth } from "@/lib/auth";
import { removeItem } from "@/lib/cart";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const DELETE = withAuth((_req, user, { params }) => removeItem(user, params.dishId));
export { PATCH } from "./quantity";
