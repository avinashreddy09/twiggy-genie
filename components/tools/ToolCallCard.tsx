import { motion, useReducedMotion } from "framer-motion";
import StatusGlyph from "./StatusGlyph";
import { ease } from "@/lib/motion";
import type { Tool } from "@/lib/types";
export default function ToolCallCard({ name, args, status }: Tool) {
  const still = useReducedMotion();
  return <div data-status={status} className="relative flex items-center gap-3 overflow-hidden rounded-control border border-control bg-raised p-3">
    {status === "running" && !still && <motion.div aria-hidden className="absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/10 to-transparent"
      variants={{ scan: { x: ["-100%", "300%"], transition: { duration: 1.2, ease, repeat: Infinity } } }} animate="scan" />}
    <StatusGlyph status={status} />
    <div className="min-w-0"><p className="text-sm font-medium">{name}</p><p className="truncate text-xs text-muted">{args}</p></div>
    {status === "error" && <span className="ml-auto text-sm text-error">Failed</span>}
  </div>;
}
