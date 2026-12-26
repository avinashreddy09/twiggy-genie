import { db } from "./db";
import { ApiError, route, type Ctx } from "./http";
export type User = { id: string; diet: "veg" | "jain" | "eggetarian" | "nonveg"; allergens: string[]; city: string; budget: number };
const unauthorized = () => new ApiError(401, "Missing or invalid token", "UNAUTHORIZED");
// null when no header is sent; a header that is present but wrong is always a 401.
export async function userFrom(req: Request): Promise<User | null> {
  const header = req.headers.get("authorization");
  if (header === null) return null;
  const token = /^Bearer (\S+)$/i.exec(header)?.[1];
  const user = token && (await db.query("SELECT id, diet, allergens, city, budget::float8 AS budget FROM users WHERE token = $1", [token])).rows[0];
  if (!user) throw unauthorized();
  return user;
}
export const withAuth = (fn: (req: Request, user: User, ctx: Ctx) => Promise<unknown>) => route(async (req, ctx) => {
  const user = await userFrom(req);
  if (!user) throw unauthorized();
  return fn(req, user, ctx);
});
