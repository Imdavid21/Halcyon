"use client";
import Link from "next/link";
import { useMarkets, termLabel } from "./markets-data";
import { goodApr, pct, usdShort, daysLeft } from "./format";
import { Num } from "./motion";

/** The cheapest live fixed rate across all stocks, shown as the thing you can act on. */
export function HomeHero() {
  const { markets, loading } = useMarkets();
  const live = markets.filter((m) => goodApr(m) != null && m.bidDepthUsdc > 0).sort((a, b) => (goodApr(a) as number) - (goodApr(b) as number));
  const best = live[0];
  // Lenders post one offer across many markets, so depth is not added up across them.
  const most = markets.reduce((s, m) => Math.max(s, m.bidDepthUsdc), 0);
  return (
    <div className="quote">
      {loading ? <div className="skel" style={{ height: 120, width: "100%" }} /> : best ? (
        <>
          <div className="quote-top">
            <span>Cheapest loan right now</span>
            <span className="live"><i />Live from Morpho</span>
          </div>
          <div className="quote-rate"><Num value={goodApr(best) as number} decimals={2} suffix="%" /><small>a year, fixed</small></div>
          <p>Against {best.symbol}, repaid by {termLabel(best)} ({daysLeft(best)} days). Lenders have up to {usdShort(most)} on offer per market, across {live.length} markets.</p>
          <div className="quote-cta">
            <Link className="btn blue" href={`/markets/${best.symbol}?term=${best.maturity}&side=borrow`}>Borrow at {pct(goodApr(best) as number)}</Link>
            <Link className="btn quiet" href={`/markets/${best.symbol}?term=${best.maturity}&side=lend`}>Lend USDC</Link>
          </div>
        </>
      ) : (
        <>
          <div className="quote-top"><span>No lender offers are live right now</span></div>
          <p>Be the first lender and you set the rate borrowers see.</p>
          <div className="quote-cta"><Link className="btn blue" href="/markets">See markets</Link></div>
        </>
      )}
    </div>
  );
}
