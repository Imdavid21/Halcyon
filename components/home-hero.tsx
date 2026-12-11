"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMarkets, termLabel } from "./markets-data";
import { goodApr, usdShort, daysLeft } from "./format";
import { Num } from "./motion";
import { YieldCurve } from "./yield-curve";

const WORDS = ["Fixed", "rates", "on", "your", "stocks."];

/** The pitch on the left, the live product on the right: today's cheapest rate and the curve it sits on. */
export function HomeHero() {
  const { markets, loading } = useMarkets();
  const router = useRouter();
  const live = markets.filter((m) => goodApr(m) != null && m.bidDepthUsdc > 0).sort((a, b) => (goodApr(a) as number) - (goodApr(b) as number));
  const best = live[0];
  const terms = best ? markets.filter((m) => m.symbol === best.symbol) : [];
  const to = best ? `/markets/${best.symbol}?term=${best.maturity}` : "/";
  return (
    <section className="hero">
      <div>
        <h1 aria-label={WORDS.join(" ")}>{WORDS.map((w, i) => <span key={w} aria-hidden="true" style={{ ["--i" as string]: i }}>{i === 0 ? <em>{w}</em> : w}&nbsp;</span>)}</h1>
        <p className="lede">Borrow USDC against Coinbase stock tokens on Base. The rate and the repay date are locked before you sign. Loans settle on Morpho.</p>
        <div className="row">
          <Link className="btn blue" href={`${to}${best ? "&" : "?"}side=borrow`}>Borrow USDC</Link>
          <Link className="btn quiet" href={`${to}${best ? "&" : "?"}side=lend`}>Lend USDC</Link>
        </div>
      </div>
      <div className="quote">
        {loading ? <div className="skel" style={{ height: 260, width: "100%" }} /> : best ? (
          <>
            <div className="quote-top"><span>Cheapest loan right now</span><span className="live"><i />Live</span></div>
            <div className="quote-rate"><Num value={goodApr(best) as number} decimals={2} suffix="%" /><small>a year, fixed</small></div>
            <p>Against {best.symbol}, repaid by {termLabel(best)} ({daysLeft(best)} days). {usdShort(best.bidDepthUsdc)} on offer. Tap a date to open it.</p>
            <YieldCurve terms={terms} selected={best.marketId} onPick={(m) => router.push(`/markets/${m.symbol}?term=${m.maturity}&side=borrow`)} />
          </>
        ) : (
          <>
            <div className="quote-top"><span>No lender offers are live right now</span></div>
            <p style={{ marginTop: 12 }}>Be the first lender and you set the rate borrowers see.</p>
          </>
        )}
      </div>
    </section>
  );
}
