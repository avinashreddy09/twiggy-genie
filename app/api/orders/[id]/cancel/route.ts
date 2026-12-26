import { withAuth } from "@/lib/auth";
import { cancelOrder } from "@/lib/orders";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const POST = withAuth((_req, user, { params }) => cancelOrder(user, params.id));
