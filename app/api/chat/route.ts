import { z } from "zod";
import { userFrom } from "@/lib/auth";
import { callModel } from "@/lib/agent/llm";
import { runStepper, runTurn } from "@/lib/agent/loop";
import { connect } from "@/lib/agent/mcp";

export const runtime = "nodejs";
export const maxDuration = 60;

const text = z.string().max(2000);
const Body = z.object({
  message: text.optional(),
  history: z.array(z.object({ role: z.enum(["user", "assistant"]), content: text })).max(100).default([]),
  cart: z.record(z.number().int()).default({}),
  pending: z.string().max(4000).optional(),
  stepper: z.object({ dishId: z.string().min(1), quantity: z.number().int().min(0).max(50) }).optional(),
}).refine((b) => b.message || b.stepper);

const fail = (status: number, error: string, code: string) => Response.json({ error, code }, { status });

export async function POST(req: Request) {
  const demo = process.env.NODE_ENV === "production" ? undefined : process.env.DEMO_TOKEN;
  const token = /^Bearer (\S+)$/i.exec(req.headers.get("authorization") ?? "")?.[1] ?? demo;
  if (!token) return fail(401, "Missing or invalid token", "UNAUTHORIZED");
  const user = await userFrom(new Request(req.url, { headers: { authorization: `Bearer ${token}` } })).catch(() => null);
  if (!user) return fail(401, "Missing or invalid token", "UNAUTHORIZED");
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail(400, "Invalid request", "VALIDATION");
  const b = parsed.data;
  const origin = process.env.APP_ORIGIN || new URL(req.url).origin;

  const stream = new ReadableStream({
    async start(controller) {
      const emit = (e: unknown) => controller.enqueue(new TextEncoder().encode(JSON.stringify(e) + "\n"));
      let mcp: Awaited<ReturnType<typeof connect>> | undefined;
      try {
        mcp = await connect(origin, token);
        const base = { userId: String(user.id), profile: user, clientCart: b.cart, call: mcp.call, rest: mcp.rest, emit, pending: b.pending };
        if (b.stepper) await runStepper(base, b.stepper.dishId, b.stepper.quantity);
        else await runTurn({ ...base, history: b.history, message: b.message!, model: callModel });
      } catch (e) {
        console.error(e);
        const id = `err${Date.now()}`;
        emit({ type: "message", id });
        emit({ type: "token", id, token: "Something went wrong. Check your cart and try again." });
        emit({ type: "message_end", id });
      } finally {
        await mcp?.close().catch(() => {});
        controller.close();
      }
    },
  });
  return new Response(stream, { headers: { "content-type": "application/x-ndjson", "cache-control": "no-store" } });
}
