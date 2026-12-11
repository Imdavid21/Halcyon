"use client";
import { animate, motion, useInView, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { useEffect, useRef, type ReactNode } from "react";

/** Page wrapper: one calm fade on route change. */
export function Page({ children }: { children: ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <motion.main initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: [0.2, 0.7, 0.2, 1] }}>
      {children}
    </motion.main>
  );
}

/** Staggered list container. Children use <Item>. */
export function Stagger({ children, className }: { children: ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div className={className} initial={reduce ? false : "hide"} animate="show" variants={{ show: { transition: { staggerChildren: 0.07 } } }}>
      {children}
    </motion.div>
  );
}
export function Item({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div className={className} variants={{ hide: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 260, damping: 26 } } }}>
      {children}
    </motion.div>
  );
}

/** Tweens to `value` whenever it changes. */
export function Num({ value, decimals = 0, prefix = "", suffix = "" }: { value: number; decimals?: number; prefix?: string; suffix?: string }) {
  const reduce = useReducedMotion();
  const mv = useMotionValue(reduce ? value : 0);
  const text = useTransform(mv, (v) => `${prefix}${v.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}${suffix}`);
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useInView(ref, { once: true });
  useEffect(() => {
    if (reduce) { mv.set(value); return; }
    if (!seen) return;
    const c = animate(mv, value, { duration: 0.8, ease: [0.2, 0.7, 0.2, 1] });
    return () => c.stop();
  }, [value, seen, reduce, mv]);
  return <motion.span ref={ref} className="num">{text}</motion.span>;
}

/** Spring tap feedback for buttons. */
export function Tap({ children, className, onClick, disabled, type = "button" }: { children: ReactNode; className?: string; onClick?: () => void; disabled?: boolean; type?: "button" | "submit" }) {
  return (
    <motion.button type={type} className={className} onClick={() => { try { navigator.vibrate?.(6); } catch { /* none */ } onClick?.(); }} disabled={disabled}
      whileHover={disabled ? undefined : { scale: 1.03 }} whileTap={disabled ? undefined : { scale: 0.96 }}
      transition={{ type: "spring", stiffness: 500, damping: 28 }}>
      {children}
    </motion.button>
  );
}
