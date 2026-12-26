import { withAuth } from "@/lib/auth";
import { getOrder } from "@/lib/orders";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const GET = withAuth((_req, user, { params }) => getOrder(user, params.id));
