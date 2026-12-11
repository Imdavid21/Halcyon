"use client";
import { useEffect, useState } from "react";
import type { Address } from "viem";
import { MARKETS } from "../lib/markets";
import { USDC, feedPrice, tokenBalance } from "../lib/chain";

export interface Bal { symbol: string; token: Address; value: number; raw: bigint; decimals: number; price: number | null; feedAge: number | null }

export function useBalances(address?: Address) {
  const [usdc, setUsdc] = useState<{ value: number; raw: bigint } | null>(null);
  const [stocks, setStocks] = useState<Bal[]>([]);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!address) { setUsdc(null); setStocks([]); return; }
    let off = false;
    (async () => {
      try {
        const u = await tokenBalance(USDC, address);
        const rows = await Promise.all(MARKETS.map(async (m) => {
          const b = await tokenBalance(m.token as Address, address);
          let price: number | null = null, feedAge: number | null = null;
          try { if (!m.feed) throw new Error("no feed"); const f = await feedPrice(m.feed as Address); price = f.price; feedAge = Math.floor(Date.now() / 1000) - f.updatedAt; } catch { /* feed unreadable */ }
          return { symbol: m.symbol, token: m.token as Address, value: b.value, raw: b.raw, decimals: b.decimals, price, feedAge };
        }));
        if (!off) { setUsdc({ value: u.value, raw: u.raw }); setStocks(rows); setError(null); }
      } catch {
        if (!off) setError("Could not read balances from Base. Try again in a moment.");
      }
    })();
    return () => { off = true; };
  }, [address]);
  return { usdc, stocks, error };
}
