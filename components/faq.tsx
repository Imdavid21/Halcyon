"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";

const QA = [
  ["What does fixed mean here?", "The rate is locked when you sign and does not move until the repay date. You are shown the interest in dollars before you confirm."],
  ["Can I be liquidated?", "Yes. If your loan grows past 62.5% of your collateral's value, anyone can sell that collateral to repay lenders, at any hour, and you pay a penalty. Halcyon caps new loans at 50% to leave room, and shows your liquidation price before you borrow."],
  ["Where does the money come from?", "Other people. Lenders post USDC offers on Morpho's fixed rate markets and Halcyon fills your loan from the cheapest ones."],
  ["Can I get out of a loan I made early?", "Usually. Portfolio lets a lender sell a loan to the best open bid before the repay date, at whatever discount the market gives."],
  ["What else can go wrong?", "A stock can gap down after earnings or a weekend, and lenders take the loss if it falls through the collateral cushion before liquidators act. These markets are new and small, so an offer may wait for a taker. The loan contracts are Morpho's, and Halcyon's own interface has not had an independent audit, so start with small amounts."],
  ["Can I use it from the US?", "No. Coinbase stock tokens are for eligible holders outside the United States."],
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
