import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { userFrom } from "@/lib/auth";
import { ApiError } from "@/lib/http";
import { buildServer } from "@/lib/mcp/server";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const deny = (status: number, error: string, code: string) =>
  Response.json({ error, code }, { status, headers: status === 401 ? { "WWW-Authenticate": "Bearer" } : {} });

// Auth happens here, before any transport or tool code runs.
async function authenticate(req: Request) {
  const origin = req.headers.get("origin");
  if (origin && URL.canParse(origin) === false) return deny(403, "Forbidden origin", "FORBIDDEN");
  if (origin && new URL(origin).host !== req.headers.get("host")) return deny(403, "Forbidden origin", "FORBIDDEN");
  try { return (await userFrom(req)) ?? deny(401, "Missing or invalid token", "UNAUTHORIZED"); }
  catch (e) {
    if (e instanceof ApiError) return deny(e.status, e.message, e.code);
    console.error(e);
    return deny(500, "Internal error", "INTERNAL");
  }
}
export async function POST(req: Request) {
  const user = await authenticate(req);
  if (user instanceof Response) return user;
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await buildServer(user).connect(transport);
  return transport.handleRequest(req);
}
// Stateless server: no standalone SSE stream or session to delete.
async function notAllowed(req: Request) {
  const user = await authenticate(req);
  return user instanceof Response ? user : deny(405, "Method not allowed", "METHOD_NOT_ALLOWED");
}
export const GET = notAllowed;
export const DELETE = notAllowed;
