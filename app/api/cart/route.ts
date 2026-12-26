import { withAuth } from "@/lib/auth";
import { clearCart, getCart } from "@/lib/cart";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const GET = withAuth((_req, user) => getCart(user));
export const DELETE = withAuth((_req, user) => clearCart(user));
