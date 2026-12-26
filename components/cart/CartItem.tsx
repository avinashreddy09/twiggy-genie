import { forwardRef } from "react";
import { motion } from "framer-motion";
import QtyStepper from "@/components/ui/QtyStepper";
import VegMark from "@/components/ui/VegMark";
import { inr } from "@/lib/format";
import { springObject } from "@/lib/motion";
import type { Dish } from "@/lib/types";
const CartItem = forwardRef<HTMLLIElement, { dish: Dish; qty: number; onQty: (q: number) => void }>(function CartItem({ dish, qty, onQty }, ref) {
  return <motion.li ref={ref} layout initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
    whileHover={{ z: 16 }} transition={springObject} className="overflow-hidden">
    <div className="py-3">
      <p className="flex items-center gap-2 text-sm font-medium"><VegMark veg={dish.veg} />{dish.name}</p>
      <p className="text-xs text-ink-muted">{dish.restaurant}. Contains {dish.allergens.join(", ")}</p>
      <div className="mt-2 flex items-center justify-between"><QtyStepper name={dish.name} qty={qty} onChange={onQty} /><span className="tabular-nums">{inr(dish.price * qty)}</span></div>
    </div>
  </motion.li>;
});
export default CartItem;
