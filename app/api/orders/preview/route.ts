import { withAuth } from "@/lib/auth";
import { z } from "zod";
import { body, parse } from "@/lib/http";
import { preview } from "@/lib/orders";
const Body = z.object({ overrideToken: z.string().min(1).optional(), confirm: z.literal(true).optional() }).strict()
  .refine((b) => !b.overrideToken === !b.confirm, "overrideToken and confirm: true go together");
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const POST = withAuth(async (req, user) => preview(user, parse(Body, await body(req)).overrideToken));
