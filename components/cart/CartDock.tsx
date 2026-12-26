import { useState } from "react";
import CartPanel from "./CartPanel";
import { useChat } from "@/hooks/useChat";
export default function CartDock() {
  const [open, setOpen] = useState(false);
  const count = Object.values(useChat().cart).reduce((a, b) => a + b, 0);
  return <aside aria-label="Cart" className="on-paper fixed inset-x-0 bottom-0 z-10 rounded-ticket bg-paper text-ink shadow-modal lg:inset-y-4 lg:left-auto lg:right-4 lg:w-[328px]">
    <button className="min-h-16 w-full font-medium lg:hidden" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Hide cart" : `Show cart (${count})`}</button>
    <div className={`${open ? "block" : "hidden"} max-h-[60dvh] overflow-y-auto p-4 lg:block lg:max-h-full`}><CartPanel /></div>
  </aside>;
}
