"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Address } from "viem";
import { useMarkets, termLabel } from "./markets-data";
import { MARKETS } from "../lib/markets";
import { feedPrice } from "../lib/chain";
import { Stagger, Item, Num } from "./motion";

const fmtFee = (n: number | null) => (n == null || Number.isNaN(n) ? null : n);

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
  const weekendLive = markets.some((m) => m.weekend);

  return (
    <>
      {error && <div className="note warn" style={{ marginBottom: 16 }}>Live offers could not be loaded: {error}</div>}
      {!loading && !error && markets.length === 0 && <div className="note" style={{ marginBottom: 16 }}>No Midnight market exists for these tokens yet.</div>}
      {!loading && !error && markets.length > 0 && !weekendLive && (
        <div className="note" style={{ marginBottom: 16 }}>Weekend markets are not live yet. The markets below mature on other dates and work the same way. Lenders can post offers on any of them.</div>
      )}
      <Stagger>
        {MARKETS.map((m) => {
          const rows = markets.filter((x) => x.symbol === m.symbol);
          const px = prices[m.symbol];
          return (
            <Item key={m.symbol}>
              <div className="card" style={{ marginBottom: 14 }}>
                <div className="row" style={{ justifyContent: "space-between" }}>
                  <div><span className="sym" style={{ fontSize: 22, fontWeight: 700 }}>{m.symbol}</span><div className="muted small">{m.name}</div></div>
                  <div style={{ textAlign: "right" }}>
                    {px ? <><b><Num value={px.price} decimals={2} prefix="$" /></b><div className="muted small">{ageText(px.age)}</div></> : px === undefined ? <div className="skel" style={{ width: 80 }} /> : <span className="muted small">Feed unreadable</span>}
                  </div>
                </div>
                <div className="list" style={{ marginTop: 14 }}>
                  {loading && <div className="skel" style={{ margin: "16px 0", width: "60%" }} />}
                  {!loading && rows.length === 0 && <div className="muted small" style={{ padding: "14px 0" }}>No market for this stock yet.</div>}
                  {rows.map((r) => {
                    const fee = fmtFee(r.bestBidFeeBps);
                    return (
                      <div className="curve-row" key={r.marketId}>
                        <div><b>{termLabel(r)}</b><small>{Math.max(0, Math.round(r.days))} days</small></div>
                        <div>{fee != null ? <><b><Num value={fee} decimals={1} suffix=" bps" /></b><small>{r.aprPct != null ? `${r.aprPct.toFixed(1)}% a year` : ""}</small></> : <span className="muted">No offers</span>}</div>
                        <div><b><Num value={r.bidDepthUsdc} prefix="$" /></b><small>Offered</small></div>
                        <div className="curve-actions">
                          <Link className="btn quiet small" href={`/borrow?stock=${m.symbol}&term=${r.maturity}`}>Borrow</Link>
                          <Link className="btn quiet small" href={`/lend?stock=${m.symbol}&term=${r.maturity}`}>Lend</Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </Item>
          );
        })}
      </Stagger>
    </>
  );
}
