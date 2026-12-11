"use client";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useState } from "react";

export type TxState = { phase: "idle" } | { phase: "working"; step: string } | { phase: "done"; hash: string } | { phase: "error"; message: string };

const RULES: Record<string, string> = {
  min_duration: "The offer has to stay open longer. Pick a later repay date.",
  maturity: "This repay date is too close to take new offers. Pick a later one.",
  tick_spacing: "That rate is not on the market's price steps. Change the rate slightly and try again.",
  min_tick: "That rate is too high for this market. Ask for less.",
  max_tick: "That rate is too low for this market. Ask for more.",
  duplicate_offer_hash: "You already have this exact offer open.",
};
/** Turn a Morpho offer rejection into a sentence a person can act on. */
function explain(e: unknown): string | null {
  const issues = (e as { issues?: { rule?: string; details?: { type?: string; minAssets?: bigint | string } }[] })?.issues;
  if (!Array.isArray(issues) || issues.length === 0) return null;
  return issues.map((i) => {
    if (i.details?.type === "minOfferAssetsUsd" && i.details.minAssets != null) {
      const min = Number(i.details.minAssets) / 1e6;
      return `Offers on this market must be at least $${min.toLocaleString("en-US", { maximumFractionDigits: 2 })}.`;
    }
    return RULES[i.rule ?? ""] ?? `Morpho did not accept the offer (${String(i.rule ?? "unknown reason").replace(/_/g, " ")}).`;
  }).join(" ");
}

export function useTx() {
  const [state, setState] = useState<TxState>({ phase: "idle" });
  const run = useCallback(async (fn: (step: (s: string) => void) => Promise<string>) => {
    setState({ phase: "working", step: "Starting" });
    try {
      const hash = await fn((step) => setState({ phase: "working", step }));
      setState({ phase: "done", hash });
    } catch (e) {
      const raw = e instanceof Error ? e.message : String(e);
      setState({ phase: "error", message: explain(e) ?? raw.split("\n")[0].slice(0, 220) });
    }
  }, []);
  return { state, run, reset: () => setState({ phase: "idle" }) };
}

export function TxStatus({ state }: { state: TxState }) {
  return (
    <AnimatePresence mode="wait">
      {state.phase !== "idle" && (
        <motion.div key={state.phase} className={`note ${state.phase === "error" ? "bad" : state.phase === "done" ? "ok" : ""}`} style={{ marginTop: 16 }}
          initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} role="status">
          {state.phase === "working" && <>{state.step}. Confirm in your wallet if asked.</>}
          {state.phase === "done" && <><svg className="check" viewBox="0 0 56 56" fill="none" stroke="#6E9DFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={{ display: "block", marginBottom: 8 }}><motion.circle cx="28" cy="28" r="22" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.5 }} /><motion.path d="M18 29l7 7 13-14" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.35, duration: 0.35 }} /></svg>Done. <a href={`https://basescan.org/tx/${state.hash}`} target="_blank" rel="noreferrer">View on Basescan</a></>}
          {state.phase === "error" && <>That failed: {state.message}</>}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
