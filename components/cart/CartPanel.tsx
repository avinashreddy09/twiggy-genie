import { AnimatePresence } from "framer-motion";
import { useChat } from "@/hooks/useChat";
import CartItem from "./CartItem";
import AnimatedTotal from "./AnimatedTotal";
import Button from "@/components/ui/Button";
export default function CartPanel() {
  const { cart, dispatch } = useChat();
  const { dishesById } = useChat();
  const lines = Object.keys(cart).map((id) => dishesById[id]).filter(Boolean);
  const total = lines.reduce((s, d) => s + d.price * cart[d.id], 0);
  return <>
    <h2 className="font-display text-2xl">Your order</h2>
    {!lines.length && <p className="py-4 text-sm text-ink-muted">Your cart is empty. Ask Genie for a dish.</p>}
    <ul style={{ perspective: 600 }}><AnimatePresence initial={false}>
      {lines.map((d) => <CartItem key={d.id} dish={d} qty={cart[d.id]} onQty={(qty) => dispatch({ type: "set_qty", dishId: d.id, qty })} />)}
    </AnimatePresence></ul>
    <div className="my-4 flex justify-between border-t border-dashed border-control-ink pt-4"><span>Total</span><AnimatedTotal value={total} /></div>
    <Button className="w-full" disabled={!lines.length} onClick={() => dispatch({ type: "preview" })}>Preview order</Button>
  </>;
}
