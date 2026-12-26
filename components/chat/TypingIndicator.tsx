import { motion, useReducedMotion } from "framer-motion";
export default function TypingIndicator() {
  const still = useReducedMotion();
  return <div role="status" aria-label="Genie is typing" className="flex gap-1 p-3">
    {[0, 1, 2].map((i) => <motion.span key={i} className="h-2 w-2 rounded-full bg-muted" animate={still ? {} : { y: -5 }}
      transition={{ type: "spring", stiffness: 300, damping: 12, repeat: Infinity, repeatType: "reverse", delay: i * 0.12 }} />)}
  </div>;
}
