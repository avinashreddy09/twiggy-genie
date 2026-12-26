import { useEffect } from "react";
import { motion, useReducedMotion, useSpring, useTransform } from "framer-motion";
import { inr } from "@/lib/format";
import { springTotal } from "@/lib/motion";
export default function AnimatedTotal({ value }: { value: number }) {
  const still = useReducedMotion();
  const spring = useSpring(value, springTotal);
  const text = useTransform(spring, inr);
  useEffect(() => { spring.set(value); }, [spring, value]);
  return <strong data-total className="text-[28px] leading-8 tabular-nums">{still ? inr(value) : <motion.span>{text}</motion.span>}</strong>;
}
