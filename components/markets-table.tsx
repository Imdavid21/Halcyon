"use client";
import { useEffect, useState } from "react";
import type { Address } from "viem";
import { useMarkets } from "./markets-data";
import { MARKETS, short } from "../lib/markets";
import { feedPrice } from "../lib/chain";
import { Stagger, Item, Num } from "./motion";

export function MarketsTable() {
  const { markets, error, loading } = useMarkets();
  const [prices, setPrices] = useState<Record<string, { price: number; age: number } | null>>({});
  useEffect(() => {
    MARKETS.forEach(async (m) => {
      try {
        const f = await feedPrice(m.feed as Address);
        setPrices((p) => ({ ...p, [m.symbol]: { price: f.price, age: Math.floor(Date.now() / 1000) - f.updatedAt } }));
      } catch { setPrices((p) => ({ ...p, [m.symbol]: null })); }
    });
  }, []);
  const ageText = (s: number) => (s < 3600 ? `${Math.floor(s / 60)} min old` : s < 172800 ? `${Math.floor(s / 3600)} h old` : `${Math.floor(s / 86400)} d old`);
  return (
    <>
      {error && <div className="note warn" style={{ marginBottom: 16 }}>Live offers could not be loaded: {error}</div>}
      {!loading && !error && markets.length === 0 && <div className="note" style={{ marginBottom: 16 }}>No Midnight market with a future maturity exists for these tokens yet. Markets show up here once they are created onchain.</div>}
      <Stagger className="list">
        {MARKETS.map((m) => {
          const live = markets.find((x) => x.symbol === m.symbol);
          const px = prices[m.symbol];
          return (
            <Item key={m.symbol}>
              <div className="item">
                <div><span className="sym">{m.symbol}</span><small>{m.name}</small></div>
                <div>{px ? <><b><Num value={px.price} decimals={2} prefix="$" /></b><small>{ageText(px.age)}</small></> : (px === undefined ? <div className="skel" /> : <span className="muted">Feed unreadable</span>)}</div>
                <div>{live?.bestBidFeeBps != null && !Number.isNaN(live.bestBidFeeBps) ? <><b><Num value={live.bestBidFeeBps} decimals={1} suffix=" bps" /></b><small>Best borrower fee</small></> : (loading ? <div className="skel" /> : <span className="muted">No offers</span>)}</div>
                <div>{live ? <><b><Num value={live.bidDepthUsdc} prefix="$" /></b><small>Offered</small></> : <span className="muted">No market</span>}</div>
                <div>{live ? <><b>{(live.lltv * 100).toFixed(0)}% market limit</b><small>Matures {new Date(live.maturity * 1000).toLocaleString("en-US", { timeZone: "America/New_York", weekday: "short", hour: "numeric", minute: "2-digit" })} ET, {short(live.marketId)}</small></> : <><b>{(m.maxLtv * 100).toFixed(0)}% planned limit</b><small>{short(m.token)}</small></>}</div>
              </div>
            </Item>
          );
        })}
      </Stagger>
    </>
  );
}
