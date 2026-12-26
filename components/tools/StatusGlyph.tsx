import { motion } from "framer-motion";
import type { Tool } from "@/lib/types";
export default function StatusGlyph({ status }: { status: Tool["status"] }) {
  const color = { running: "text-saffron", success: "text-herb", error: "text-error" }[status];
  return <svg viewBox="0 0 24 24" role="img" aria-label={status} className={`h-6 w-6 shrink-0 ${color}`} fill="none" stroke="currentColor" strokeWidth="2.5">
    {status === "running" ? <circle cx="12" cy="12" r="8" strokeDasharray="4 4" /> :
      <motion.path key={status} d={status === "success" ? "M5 13l4 4L19 7" : "M6 6l12 12M18 6L6 18"} {...({ initial: { pathLength: 0 }, animate: { pathLength: 1 } } as any)} transition={{ duration: 0.24 }} />}
  </svg>;
}
