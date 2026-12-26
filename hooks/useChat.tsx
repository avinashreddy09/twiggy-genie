"use client";
import { createContext, useCallback, useContext, useMemo, useReducer, useRef } from "react";
import { MotionConfig } from "framer-motion";
import { runTurn, USE_MOCK } from "@/lib/adapter";
import { dishes } from "@/lib/mock";
import TokenBox from "@/components/chat/TokenBox";
import type { AgentEvent, Cart, Dish, Msg, PreviewInfo } from "@/lib/types";

type State = { messages: Msg[]; cart: Cart; dishesById: Record<string, Dish>; previewInfo: PreviewInfo; busy: boolean; typing: boolean; preview: boolean; announce: string };
type Action = Exclude<AgentEvent, { type: "token" | "message_end" }> | { type: "user"; id: string } | { type: "idle" } | { type: "close" } | { type: "set_qty"; dishId: string; qty: number } | { type: "placed"; id: string } | { type: "announce"; text: string };
const init: State = { messages: [], cart: {}, dishesById: USE_MOCK ? Object.fromEntries(dishes.map((d) => [d.id, d])) : {}, previewInfo: {}, busy: false, typing: false, preview: false, announce: "" };
function withQty(cart: Cart, id: string, qty: number) { const c = { ...cart, [id]: qty }; if (qty < 1) delete c[id]; return c; }
function reducer(s: State, a: Action): State {
  switch (a.type) {
    case "user": return { ...s, busy: true, typing: true, messages: [...s.messages, { id: a.id, role: "user" }] };
    case "message": return { ...s, typing: false, messages: [...s.messages, { id: a.id, role: "assistant" }] };
    case "tool_start": return { ...s, typing: false, messages: [...s.messages, { id: a.id, role: "tool", tool: { name: a.name, args: a.args, status: "running" } }] };
    case "tool_result": return { ...s, messages: s.messages.map((m) => m.id === a.id ? { ...m, tool: { ...m.tool!, status: a.ok ? "success" : "error", error: a.ok ? undefined : a.error } } : m) };
    case "cart_update": case "set_qty": {
      const known = a.type === "cart_update" && a.dish ? { ...s.dishesById, [a.dishId]: a.dish } : s.dishesById;
      const qty = a.type === "cart_update" ? (s.cart[a.dishId] ?? 0) + a.qty : a.qty;
      const announce = a.type === "cart_update" && a.qty === 0 ? s.announce : `${known[a.dishId]?.name ?? a.dishId}, quantity ${qty}`;
      return { ...s, dishesById: known, cart: withQty(s.cart, a.dishId, qty), announce };
    }
    case "preview": { const { type, ...previewInfo } = a; return { ...s, preview: true, previewInfo }; }
    case "close": return { ...s, preview: false };
    case "placed": return { ...s, preview: false, cart: {}, messages: [...s.messages, { id: a.id, role: "assistant" }], announce: "Mock order placed" };
    case "announce": return { ...s, announce: a.text };
    case "idle": return { ...s, busy: false, typing: false };
  }
}
// Token text lives outside React state so only StreamingText re-renders per token.
function createStream() {
  const text = new Map<string, string>(), subs = new Map<string, () => void>();
  return {
    get: (id: string) => text.get(id) ?? "",
    push: (id: string, t: string) => { text.set(id, (text.get(id) ?? "") + t); subs.get(id)?.(); },
    subscribe: (id: string, fn: () => void) => { subs.set(id, fn); return () => { subs.delete(id); }; },
  };
}
type Api = State & { stream: ReturnType<typeof createStream>; send: (t: string) => void; dispatch: React.Dispatch<Action> };
const Ctx = createContext<Api | null>(null);
export const useChat = () => useContext(Ctx)!;
export function ChatProvider({ children }: { children: React.ReactNode }) {
  const [state, rawDispatch] = useReducer(reducer, init);
  const stream = useMemo(createStream, []);
  const ref = useRef(state); ref.current = state;
  const lock = useRef(false);
  const pending = useRef<string | undefined>(undefined);
  const run = useCallback(async (text: string | null, stepper?: { dishId: string; quantity: number }) => {
    if (lock.current || (text !== null && !text.trim())) return;
    lock.current = true;
    const history = ref.current.messages.filter((m) => m.role !== "tool").map((m) => ({ role: m.role as "user" | "assistant", content: stream.get(m.id).slice(0, 2000) })).slice(-100);
    const token = pending.current;
    // A pending question is answered by the next message only.
    if (text !== null) {
      pending.current = undefined;
      const id = `u${Date.now()}`; stream.push(id, text); rawDispatch({ type: "user", id });
    }
    try {
      for await (const e of runTurn({ message: text ?? undefined, history, cart: ref.current.cart, pending: token, stepper })) {
        if (e.type === "token") stream.push(e.id, e.token);
        else if (e.type === "message_end") { if (e.pending) pending.current = e.pending; rawDispatch({ type: "announce", text: stream.get(e.id) }); }
        else rawDispatch(e);
      }
    } catch (err) {
      const id = `e${Date.now()}`; rawDispatch({ type: "message", id }); stream.push(id, err instanceof Error ? err.message : "Request failed");
    } finally { lock.current = false; rawDispatch({ type: "idle" }); }
  }, [stream]);
  const send = useCallback((text: string) => { void run(text); }, [run]);
  // Steppers and the modal's Yes button go to the server without component changes.
  const dispatch = useCallback((a: Action) => {
    if (!USE_MOCK && a.type === "set_qty") void run(null, { dishId: a.dishId, quantity: Math.min(50, Math.max(0, a.qty)) });
    else if (!USE_MOCK && a.type === "placed") { rawDispatch({ type: "close" }); void run("yes"); }
    else rawDispatch(a);
  }, [run]);
  return <Ctx.Provider value={{ ...state, stream, send, dispatch }}><MotionConfig reducedMotion="user">{children}<TokenBox /></MotionConfig></Ctx.Provider>;
}
