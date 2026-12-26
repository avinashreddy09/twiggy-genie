import { withAuth } from "@/lib/auth";
import { listOrders } from "@/lib/orders";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const GET = withAuth((_req, user) => listOrders(user));
