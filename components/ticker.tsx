"use client";
import { useMarkets } from "./markets-data";
import { MARKETS } from "../lib/markets";

/** Scrolling strip of live fees, falling back to loan limits. */
export function Ticker() {
  const { markets } = useMarkets();
  const items = MARKETS.map((m) => {
    const live = markets.find((x) => x.symbol === m.symbol);
    const f = live?.bestBidFeeBps;
    return { k: m.symbol, v: f != null && !Number.isNaN(f) ? `${f.toFixed(1)} bps` : `${(m.maxLtv * 100).toFixed(0)}% LTV` };
  });
  const row = [...items, ...items, ...items, ...items];
  return (
    <div className="ticker" aria-hidden="true">
      <div className="ticker-track">
        {[0, 1].map((n) => row.map((it, i) => <span key={`${n}-${i}`}><b>{it.k}</b>{it.v}</span>))}
      </div>
    </div>
  );
}
