import type { ZodType, ZodTypeDef } from "zod";
export class ApiError extends Error {
  constructor(public status: number, message: string, public code: string) { super(message); }
}
export const bad = (message: string, code: string) => new ApiError(400, message, code);
export type Ctx = { params: Record<string, string> };
export function route(fn: (req: Request, ctx: Ctx) => Promise<unknown>) {
  return async (req: Request, ctx: Ctx) => {
    try { return Response.json(await fn(req, ctx)); }
    catch (e) {
      if (e instanceof ApiError) return Response.json({ error: e.message, code: e.code }, { status: e.status });
      console.error(e);
      return Response.json({ error: "Internal error", code: "INTERNAL" }, { status: 500 });
    }
  };
}
export function parse<T>(schema: ZodType<T, ZodTypeDef, unknown>, data: unknown): T {
  const r = schema.safeParse(data);
  if (r.success) return r.data;
  const i = r.error.issues[0];
  throw bad(`${i.path.join(".") || "body"}: ${i.message}`, "VALIDATION");
}
export async function body(req: Request): Promise<unknown> {
  const text = await req.text();
  if (!text) return {};
  try { return JSON.parse(text); } catch { throw bad("Body must be JSON", "VALIDATION"); }
}
