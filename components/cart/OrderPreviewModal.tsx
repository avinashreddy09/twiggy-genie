import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useChat } from "@/hooks/useChat";
import { inr } from "@/lib/format";
import { ui } from "@/lib/motion";
import Button from "@/components/ui/Button";
export default function OrderPreviewModal() {
  const { preview, cart, dispatch } = useChat();
  const box = useRef<HTMLDivElement>(null);
  const { dishesById } = useChat();
  const lines = Object.keys(cart).map((id) => dishesById[id]).filter(Boolean);
  useEffect(() => {
    if (!preview) return;
    const trigger = document.activeElement as HTMLElement | null;
    box.current?.querySelector("button")?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") return dispatch({ type: "close" });
      if (e.key !== "Tab" || !box.current) return;
      const f = Array.from(box.current.querySelectorAll("button"));
      const i = f.indexOf(document.activeElement as HTMLButtonElement);
      e.preventDefault();
      f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    };
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("keydown", key);
      setTimeout(() => {
        if (trigger && trigger !== document.body && trigger.isConnected && !trigger.matches(":disabled")) trigger.focus();
        else document.getElementById("composer")?.focus();
      });
    };
  }, [preview, dispatch]);
  return <AnimatePresence>{preview && <motion.div className="fixed inset-0 z-20 grid place-items-center bg-overlay p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={ui}>
    <motion.div ref={box} role="dialog" aria-modal="true" aria-labelledby="preview-title" initial={{ y: 24 }} animate={{ y: 0 }} transition={{ ...ui, duration: 0.42 }}
      className="on-paper w-full max-w-sm rounded-ticket bg-paper p-6 text-ink shadow-modal">
      <h2 id="preview-title" className="font-display text-2xl">Confirm your order</h2>
      <ul className="my-4 space-y-1 text-sm">{lines.map((d) => <li key={d.id} className="flex justify-between"><span>{cart[d.id]} × {d.name}</span><span>{inr(d.price * cart[d.id])}</span></li>)}</ul>
      <p className="mb-4 flex justify-between border-t border-dashed border-control-ink pt-3 text-xl font-semibold"><span>Total</span><span>{inr(lines.reduce((s, d) => s + d.price * cart[d.id], 0))}</span></p>
      <Button className="w-full" onClick={() => dispatch({ type: "placed", id: `placed${Date.now()}` })}>Yes, place order</Button>
      <button className="mt-2 min-h-11 w-full rounded-control border border-control-ink text-sm" onClick={() => dispatch({ type: "close" })}>Back to cart</button>
    </motion.div>
  </motion.div>}</AnimatePresence>;
}
