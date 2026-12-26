import { withAuth } from "@/lib/auth";
import { z } from "zod";
import { body, parse } from "@/lib/http";
import { place } from "@/lib/orders";
const Body = z.object({ confirmationId: z.string().min(1) }).strict();
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const POST = withAuth(async (req, user) => place(user, parse(Body, await body(req)).confirmationId));
