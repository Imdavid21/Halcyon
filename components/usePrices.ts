"use client";
import { useEffect, useState } from "react";
import type { Address } from "viem";
import { MARKETS } from "../lib/markets";
import { feedPrice, oraclePrice } from "../lib/chain";
import type { LiveMarket } from "../lib/midnight";

export type Px = { price: number; age: number | null };
/** USD price per stock token: the Chainlink feed when one is listed, else the Morpho market oracle. undefined = loading, null = unreadable. */
export function usePrices(markets: LiveMarket[]): Record<string, Px | null | undefined> {
  const [px, setPx] = useState<Record<string, Px | null | undefined>>({});
  const oracles = MARKETS.map((m) => markets.find((x) => x.symbol === m.symbol)?.oracle ?? "").join(",");
  useEffect(() => {
    let off = false;
    const list = oracles.split(",");
    MARKETS.forEach(async (m, i) => {
      let out: Px | null = null;
      try {
        if (m.feed) { const f = await feedPrice(m.feed as Address); out = { price: f.price, age: Math.floor(Date.now() / 1000) - f.updatedAt }; }
      } catch { /* fall through to the oracle */ }
      try {
        if (!out && list[i]) { const p = await oraclePrice(list[i] as Address, m.token as Address); if (p) out = { price: p, age: null }; }
      } catch { /* unreadable */ }
      if (!m.feed && !list[i]) return; // nothing to read yet
      if (!off) setPx((s) => ({ ...s, [m.symbol]: out }));
    });
    return () => { off = true; };
  }, [oracles]);
  return px;
}
