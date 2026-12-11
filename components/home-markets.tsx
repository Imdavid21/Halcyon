"use client";
import Link from "next/link";
import { useMarkets } from "./markets-data";
import { MARKETS } from "../lib/markets";
import { Stagger, Item, Num } from "./motion";
import { breakevenDrop } from "../lib/ltv";

export function HomeMarkets() {
  const { markets, error, loading } = useMarkets();
  return (
    <>
      {error && <div className="note warn" style={{ marginBottom: 16 }}>Live offers could not be loaded: {error}. Risk limits below still apply.</div>}
      <Stagger className="list">
        {MARKETS.map((m) => {
          const live = markets.find((x) => x.symbol === m.symbol);
          return (
            <Item key={m.symbol}>
              <div className="item" style={{ gridTemplateColumns: "1.2fr 1fr 1fr 1fr auto" }}>
                <div><span className="sym">{m.symbol}</span><small>{m.name}</small></div>
                <div>
                  {live?.bestBidFeeBps != null && !Number.isNaN(live.bestBidFeeBps) ? <b><Num value={live.bestBidFeeBps} decimals={1} suffix=" bps" /></b> : <span className="muted">{loading ? "Loading" : "No offers"}</span>}
                  <small>Best fee</small>
                </div>
                <div><b>{(m.maxLtv * 100).toFixed(0)}%</b><small>Max loan to value</small></div>
                <div><b>{(breakevenDrop(m.maxLtv, 0.03) * 100).toFixed(1)}%</b><small>Drop lenders absorb</small></div>
                <Link className="btn quiet small" href={`/borrow?stock=${m.symbol}`}>Borrow</Link>
              </div>
            </Item>
          );
        })}
      </Stagger>
    </>
  );
}
