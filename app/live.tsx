"use client";
import { useEffect, useState } from "react";
import type { LiveMarket } from "../lib/midnight";
import { short } from "../lib/markets";

const fmtFee = (n: number | null) => (n == null || Number.isNaN(n) ? "no offers" : `${n.toFixed(1)} bps`);

export default function Live() {
  const [data, setData] = useState<{ markets: LiveMarket[]; error?: string } | null>(null);
  useEffect(() => {
    const load = () => fetch("/api/markets").then((r) => r.json()).then(setData).catch(() => setData({ markets: [], error: "request failed" }));
    load();
    const t = setInterval(load, 30_000);
    return () => clearInterval(t);
  }, []);
  if (!data) return <p className="note">Loading Morpho Midnight books</p>;
  if (data.error) return <p className="note">Midnight books unavailable right now: {data.error}</p>;
  if (data.markets.length === 0) return <p className="note">No open Midnight market with a future maturity for these tokens yet. Markets appear here as soon as they exist onchain.</p>;
  return (
    <div className="cards">
      {data.markets.map((m) => (
        <div className="card" key={m.symbol}>
          <div className="sym">{m.symbol}</div>
          <div className="nm">Matures {new Date(m.maturity * 1000).toUTCString()}</div>
          <div className="kv"><span>Borrower fee (best bid)</span><span>{fmtFee(m.bestBidFeeBps)}</span></div>
          <div className="kv"><span>Lender ask</span><span>{fmtFee(m.bestAskFeeBps)}</span></div>
          <div className="kv"><span>Bid depth</span><span>${m.bidDepthUsdc.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span></div>
          <div className="kv"><span>Market LLTV</span><span>{(m.lltv * 100).toFixed(1)}%</span></div>
          <div className="kv"><span>Market id</span><span className="mono">{short(m.marketId)}</span></div>
        </div>
      ))}
    </div>
  );
}
