import { z } from "zod";
import { userFrom } from "@/lib/auth";
import { parse, route } from "@/lib/http";
import { searchRestaurants } from "@/lib/restaurants";
const bool = z.enum(["true", "false"]).transform((v) => v === "true");
const num = z.string().min(1).pipe(z.coerce.number().finite().nonnegative());
const Query = z.object({ city: z.string().min(1), cuisine: z.string().min(1), vegOnly: bool, maxPrice: num, minRating: num, maxEta: num, includeClosed: bool }).partial();
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// Public. restaurants.description is excluded inside searchRestaurants.
export const GET = route(async (req) => {
  const user = await userFrom(req);
  const q = parse(Query, Object.fromEntries(new URL(req.url).searchParams));
  // Without a token, ETA is measured from the city being searched.
  const home = user?.city ?? q.city ?? process.env.DEFAULT_CITY ?? "Bengaluru";
  return { restaurants: await searchRestaurants({ ...q, city: q.city ?? home }, home) };
});
