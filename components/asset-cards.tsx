"use client";
import Link from "next/link";
import { MARKETS } from "../lib/markets";
import { useMarkets } from "./markets-data";
import { usePrices } from "./usePrices";
import { goodApr, pct, usd } from "./format";

/** One card per stock: its thumbnail, price and cheapest fixed rate. */
export function AssetCards() {
  const { markets, loading } = useMarkets();
  const prices = usePrices(markets);
  return (
    <div className="assets">
      {MARKETS.map((m) => {
        const aprs = markets.filter((x) => x.symbol === m.symbol).map(goodApr).filter((a): a is number => a != null);
        const px = prices[m.symbol];
        return (
          <Link key={m.symbol} href={`/markets/${m.symbol}`} className="asset">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/thumbs/${m.symbol}.svg`} alt="" width={320} height={180} loading="lazy" />
            <span className="asset-b">
              <span><b>{m.name}</b><small className="num">{px ? usd(px.price) : px === undefined ? "..." : "Price unreadable"}</small></span>
              <span className="asset-r"><b className="num">{loading ? "..." : aprs.length ? pct(Math.min(...aprs)) : "No offers"}</b><small>borrow from</small></span>
            </span>
          </Link>
        );
      })}
    </div>
  );
}
