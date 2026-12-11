"use client";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useState } from "react";

export type TxState = { phase: "idle" } | { phase: "working"; step: string } | { phase: "done"; hash: string } | { phase: "error"; message: string };

export function useTx() {
  const [state, setState] = useState<TxState>({ phase: "idle" });
  const run = useCallback(async (fn: (step: (s: string) => void) => Promise<string>) => {
    setState({ phase: "working", step: "Starting" });
    try {
      const hash = await fn((step) => setState({ phase: "working", step }));
      setState({ phase: "done", hash });
    } catch (e) {
      const raw = e instanceof Error ? e.message : String(e);
      setState({ phase: "error", message: raw.split("\n")[0].slice(0, 220) });
    }
  }, []);
  return { state, run, reset: () => setState({ phase: "idle" }) };
}

export function TxStatus({ state }: { state: TxState }) {
  return (
    <AnimatePresence mode="wait">
      {state.phase !== "idle" && (
        <motion.div key={state.phase} className={`note ${state.phase === "error" ? "bad" : ""}`} style={{ marginTop: 16 }}
          initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} role="status">
          {state.phase === "working" && <>{state.step}. Confirm in your wallet if asked.</>}
          {state.phase === "done" && <>Done. <a href={`https://basescan.org/tx/${state.hash}`} target="_blank" rel="noreferrer">View on Basescan</a></>}
          {state.phase === "error" && <>That failed: {state.message}</>}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
