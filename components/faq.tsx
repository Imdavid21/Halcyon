"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";

const QA = [
  ["What happens if I do not repay?", "After Monday's regular session opens and the price feed has two fresh updates, your locked stock can be sold to cover the loan. Before that, nothing is sold."],
  ["Why weekends?", "US stock prices stop updating from Friday evening to Sunday evening. Other lending apps keep liquidating against that frozen price. Halcyon waits for a real price."],
  ["Who sets the fee?", "Lenders. They post a fixed fee per stock before the Friday feed stop and borrowers take the lowest one. The fee is fixed when you sign."],
  ["Can I use it from the US?", "No. Coinbase stock tokens are for eligible holders outside the United States, and this site blocks US traffic."],
];

export function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="faq">
      {QA.map(([q, a], i) => (
        <div key={q}>
          <button className="faq-q" aria-expanded={open === i} onClick={() => { try { navigator.vibrate?.(5); } catch { /* none */ } setOpen(open === i ? null : i); }}>
            {q}
            <motion.svg viewBox="0 0 24 24" animate={{ rotate: open === i ? 45 : 0 }} transition={{ type: "spring", stiffness: 400, damping: 26 }}><path d="M12 5v14M5 12h14" /></motion.svg>
          </button>
          <AnimatePresence initial={false}>
            {open === i && (
              <motion.div className="faq-a" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.28, ease: [0.2, 0.7, 0.2, 1] }}>
                <p>{a}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ))}
    </div>
  );
}
