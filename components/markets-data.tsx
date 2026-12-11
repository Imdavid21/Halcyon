"use client";
import { useEffect, useState } from "react";
import type { LiveMarket } from "../lib/midnight";

export interface MarketsState { markets: LiveMarket[]; error?: string; loading: boolean }

/** Polls /api/markets every 30 seconds. */
export function useMarkets(): MarketsState {
  const [s, setS] = useState<MarketsState>({ markets: [], loading: true });
  useEffect(() => {
    let off = false;
    const load = async () => {
      try {
        const r = await fetch("/api/markets", { cache: "no-store" });
        const j = (await r.json()) as { markets: LiveMarket[]; error?: string };
        if (!off) setS({ markets: j.markets ?? [], error: j.error, loading: false });
      } catch (e) {
        if (!off) setS({ markets: [], error: "Could not reach the markets service", loading: false });
      }
    };
    void load();
    const t = setInterval(load, 30_000);
    return () => { off = true; clearInterval(t); };
  }, []);
  return s;
}
