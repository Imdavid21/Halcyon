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

/** Pick a market for a stock: the given maturity, else a weekend market, else the nearest date with offers. */
export function pickMarket(markets: LiveMarket[], symbol: string, maturity?: number): LiveMarket | undefined {
  const mine = markets.filter((m) => m.symbol === symbol);
  if (maturity) { const hit = mine.find((m) => m.maturity === maturity); if (hit) return hit; }
  return mine.find((m) => m.weekend) ?? mine.find((m) => m.bids.length > 0) ?? mine[0];
}

export const termLabel = (m: LiveMarket) =>
  m.weekend ? "This weekend" : new Date(m.maturity * 1000).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "America/New_York" });
