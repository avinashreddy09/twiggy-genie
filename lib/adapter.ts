import { runTurn as mockTurn } from "./mock";
import type { AgentEvent, Cart } from "./types";

export const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === "true";
export type Request_ = { message?: string; history?: { role: "user" | "assistant"; content: string }[]; cart: Cart; pending?: string; stepper?: { dishId: string; quantity: number } };

export async function* runTurn(body: Request_): AsyncGenerator<AgentEvent> {
  if (USE_MOCK) { yield* mockTurn(body.message ?? "", body.cart); return; }
  const token = typeof window === "undefined" ? null : window.localStorage.getItem("twiggy_token");
  const res = await authedFetch("/api/chat", {
    method: "POST",
    headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  });
  if (!res.ok || !res.body) throw new Error((await res.json().catch(() => null))?.error ?? "Request failed");
  const reader = res.body.getReader(), decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { done, value } = await reader.read();
    buffer += decoder.decode(value, { stream: !done });
    const lines = buffer.split("\n");
    buffer = lines.pop()!;
    for (const line of lines) if (line) yield JSON.parse(line) as AgentEvent;
    if (done) return;
  }
}

// Sends the token saved by TokenBox, if there is one.
function authedFetch(url: string, init: RequestInit) {
  const headers = new Headers(init.headers);
  try { const t = localStorage.getItem("twiggy_token"); if (t) headers.set("authorization", `Bearer ${t}`); } catch {}
  return fetch(url, { ...init, headers });
}
