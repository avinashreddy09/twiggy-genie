// Human gate. Only server code here may place an order or redeem an override.
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

export type Pending = {
  userId: string;
  expiresAt: string;
  kind: "place" | "override" | "swap";
  confirmationId?: string;
  overrideToken?: string;
  swap?: { removeDishId?: string; addDishId: string; addRestaurantId: string; quantity: number; cartHash: string };
};
export type McpResult = { ok: true; data: any } | { ok: false; error: string };
export type Call = (name: string, args: Record<string, unknown>) => Promise<McpResult>;

function key(): Buffer {
  const secret = process.env.PENDING_STATE_SECRET;
  if (!secret || secret.length < 32) throw new Error("PENDING_STATE_SECRET must be at least 32 characters");
  return createHash("sha256").update(secret).digest();
}

export function seal(p: Pending): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key(), iv);
  const body = Buffer.concat([c.update(JSON.stringify(p), "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]).toString("base64url");
}

/** Returns null for a tampered, expired or someone else's token. */
export function open(token: string, userId: string, now = Date.now()): Pending | null {
  const k = key();
  try {
    const raw = Buffer.from(token, "base64url");
    const d = createDecipheriv("aes-256-gcm", k, raw.subarray(0, 12), { authTagLength: 16 });
    d.setAuthTag(raw.subarray(12, 28));
    const p: Pending = JSON.parse(Buffer.concat([d.update(raw.subarray(28)), d.final()]).toString("utf8"));
    return p.userId === userId && Date.parse(p.expiresAt) > now ? p : null;
  } catch {
    return null;
  }
}

export function cartHash(items: { dishId: string; quantity: number }[]): string {
  const lines = items.map((i) => `${i.dishId}:${i.quantity}`).sort().join("|");
  return createHash("sha256").update(lines).digest("hex");
}

const YES = new Set(["yes", "place", "order it", "confirm", "haan", "ha", "haa", "ji haan", "aama", "aam", "seri", "sari", "avunu", "sare", "sarey", "athe", "sheri", "ho", "hoy", "howdu"]);
export const isYes = (message: string) => YES.has(message.trim().toLowerCase().replace(/[.!]+$/, "").replace(/\s+/g, " "));

export type Outcome =
  | { type: "not_a_yes" }
  | { type: "invalid" }
  | { type: "error"; error: string }
  | { type: "preview"; display: Record<string, unknown>; pending: string }
  | { type: "confirm_amount"; total: number; pending: string }
  | { type: "placed"; orderId: string; total: number };

/** Runs preview_order and keeps the ids inside the sealed token. */
export async function runPreview(call: Call, userId: string, args: Record<string, unknown> = {}): Promise<Outcome> {
  const r = await call("preview_order", args);
  if (!r.ok) return { type: "error", error: r.error };
  const { confirmationId, overrideToken, expiresAt, total, items, etaMinutes, overBudget, userBudget } = r.data;
  if (overrideToken) {
    return { type: "confirm_amount", total, pending: seal({ userId, expiresAt, kind: "override", overrideToken }) };
  }
  return {
    type: "preview",
    display: { items, total, etaMinutes, overBudget, userBudget },
    pending: seal({ userId, expiresAt, kind: "place", confirmationId }),
  };
}

/** Handles the reply to a pending place or override question. Swap tokens belong to swap.ts. */
export async function redeem(call: Call, userId: string, message: string, token: string, now = Date.now()): Promise<Outcome> {
  if (!isYes(message)) return { type: "not_a_yes" };
  const p = open(token, userId, now);
  if (!p || p.kind === "swap") return { type: "invalid" };
  if (p.kind === "override") return runPreview(call, userId, { overrideToken: p.overrideToken, confirm: true });
  const r = await call("place_order", { confirmationId: p.confirmationId });
  return r.ok ? { type: "placed", orderId: r.data.orderId, total: r.data.total } : { type: "error", error: r.error };
}
