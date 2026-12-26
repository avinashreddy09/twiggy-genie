import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import type { Call } from "./gate";
import type { Rest } from "./swap";

export async function connect(origin: string, token: string) {
  const headers = { authorization: `Bearer ${token}` };
  const client = new Client({ name: "genie", version: "1.0.0" });
  await client.connect(new StreamableHTTPClientTransport(new URL("/mcp", origin), { requestInit: { headers } }));
  const call: Call = async (name, args) => {
    const r: any = await client.callTool({ name, arguments: args });
    return r.isError ? { ok: false, error: r.content?.[0]?.text ?? "Tool failed" } : { ok: true, data: r.structuredContent };
  };
  async function http(method: string, dishId: string, body?: unknown) {
    const res = await fetch(new URL(`/api/cart/items/${encodeURIComponent(dishId)}`, origin), {
      method, headers: { ...headers, "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(`${e.error ?? "Cart update failed"} [${e.code ?? res.status}]`); }
  }
  const rest: Rest = { remove: (id) => http("DELETE", id), setQty: (id, quantity) => http("PATCH", id, { quantity }) };
  return { call, rest, close: () => client.close() };
}
