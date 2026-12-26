import { randomBytes, randomUUID } from "node:crypto";
import { z } from "zod";
import { db } from "@/lib/db";
import { ALLERGENS, normalizeAllergen } from "@/lib/guards";
import { body, parse, route } from "@/lib/http";
const Body = z.object({
  diet: z.enum(["veg", "jain", "eggetarian", "nonveg"]),
  allergens: z.array(z.string().transform(normalizeAllergen).refine((a) => ALLERGENS.includes(a), `must be one of ${ALLERGENS.join(", ")}`)),
  city: z.string().trim().min(1),
  budget: z.number().finite().positive(),
}).strict();
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const POST = route(async (req) => {
  const b = parse(Body, await body(req));
  const token = randomBytes(32).toString("base64url");
  await db.query("INSERT INTO users (id, token, diet, allergens, city, budget) VALUES ($1,$2,$3,$4,$5,$6)", [randomUUID(), token, b.diet, b.allergens, b.city, b.budget]);
  return { token };
});
