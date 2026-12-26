import { withAuth } from "@/lib/auth";
import { z } from "zod";
import { addItem } from "@/lib/cart";
import { body, parse } from "@/lib/http";
const Body = z.object({ dishId: z.string().min(1), quantity: z.number().int().min(1).max(50) }).strict();
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const POST = withAuth(async (req, user) => { const b = parse(Body, await body(req)); return addItem(user, b.dishId, b.quantity); });
