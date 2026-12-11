"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { motion } from "motion/react";
import { MARKETS } from "../lib/markets";
import { useMarkets, pickMarket, termLabel } from "./markets-data";
import { usePrices } from "./usePrices";
import { ActionPanel, type Side } from "./action-panel";
import { YieldCurve } from "./yield-curve";
import { dateLong, daysLeft, goodApr, pct, usd, usdShort } from "./format";
import { short } from "../lib/markets";

export function MarketView({ symbol }: { symbol: string }) {
  const cfg = MARKETS.find((m) => m.symbol === symbol)!;
  const params = useSearchParams();
  const router = useRouter();
  const { markets, loading, error } = useMarkets();
  const prices = usePrices(markets);
  const [term, setTerm] = useState<number | undefined>(params.get("term") ? Number(params.get("term")) : undefined);
  const [side, setSide] = useState<Side>(params.get("side") === "lend" ? "lend" : "borrow");
  const terms = markets.filter((m) => m.symbol === symbol);
  const live = pickMarket(markets, symbol, term);
  const px = prices[symbol];
  const apr = goodApr(live);
  const maxLevel = live ? Math.max(1, ...live.bids.slice(0, 8).map((b) => b.usdc)) : 1;
  const pick = (maturity: number) => { setTerm(maturity); router.replace(`/markets/${symbol}?term=${maturity}&side=${side}`, { scroll: false }); };

  return (
    <>
      <Link href="/markets" className="back">All markets</Link>
      <header className="mhead">
        <div>
          <h1 className="page-title">{symbol}</h1>
          <p className="muted" style={{ margin: "6px 0 0" }}>{cfg.name} stock token, borrowed against in USDC on Base</p>
        </div>
        <div className="mprice">
          {px ? <><b className="num">{usd(px.price)}</b><span className="muted small">{px.age == null ? "Morpho oracle price" : px.age < 3600 ? `Updated ${Math.max(1, Math.floor(px.age / 60))} min ago` : `Updated ${Math.floor(px.age / 3600)} h ago`}</span></> : px === undefined ? <div className="skel" style={{ width: 90 }} /> : <span className="muted small">Price unreadable</span>}
        </div>
      </header>

      {error && <div className="note warn" style={{ marginTop: 16 }}>Live offers could not be loaded: {error}</div>}

      <div className="terms" role="group" aria-label="Repay date">
        {loading && <div className="skel" style={{ width: 220, height: 40 }} />}
        {!loading && terms.length === 0 && !error && <span className="muted">No Morpho market exists for {symbol} yet.</span>}
        {terms.map((t) => (
          <button key={t.marketId} aria-pressed={live?.marketId === t.marketId} onClick={() => pick(t.maturity)}>
            {live?.marketId === t.marketId && <motion.span layoutId="termthumb" className="thumb" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
            <span>{termLabel(t)}<small>{daysLeft(t)} days</small></span>
          </button>
        ))}
      </div>

      <div className="mgrid">
        <div className="mside"><ActionPanel symbol={symbol} live={live} price={px === undefined ? undefined : px?.price ?? null} side={side} onSide={setSide} /></div>
        <div className="mmain">
          <div className="tiles">
            <div className="tile"><span>Borrow at</span><b className="num">{apr != null ? pct(apr) : "No offers"}</b><small>fixed, yearly</small></div>
            <div className="tile"><span>On offer</span><b className="num">{live ? usdShort(live.bidDepthUsdc) : "$0.00"}</b><small>USDC from lenders</small></div>
            <div className="tile"><span>Liquidation limit</span><b className="num">{pct((live?.lltv ?? 0.625) * 100, 1)}</b><small>loan to value</small></div>
            <div className="tile"><span>Repay by</span><b>{live ? termLabel(live) : "None"}</b><small>{live ? `${daysLeft(live)} days left` : "no market"}</small></div>
          </div>

          <section className="card">
            <h2>Rate by repay date</h2>
            <YieldCurve terms={terms} selected={live?.marketId} onPick={(m) => pick(m.maturity)} />
          </section>

          <section className="card">
            <h2>Lender offers</h2>
            {live && live.bids.length > 0 ? (
              <div className="book">
                <div className="book-h"><span>Rate</span><span>Interest for the term</span><span>USDC</span></div>
                {live.bids.slice(0, 8).map((b, i) => (
                  <div className="book-r" key={i}>
                    <i style={{ width: `${(b.usdc / maxLevel) * 100}%` }} />
                    <span className="num">{pct(b.aprPct)}</span><span className="num">{pct(b.feeBps / 100, 3)}</span><span className="num">{usd(b.usdc)}</span>
                  </div>
                ))}
              </div>
            ) : <p className="muted small" style={{ margin: 0 }}>{loading ? "Loading offers" : "No offers on this date yet. The first lender sets the rate."}</p>}
          </section>

          <section className="card">
            <h2>Market details</h2>
            <div className="kv"><span>Collateral</span><b><a href={`https://basescan.org/address/${cfg.token}`} target="_blank" rel="noreferrer">{symbol} {short(cfg.token)}</a></b></div>
            <div className="kv"><span>Loan</span><b>USDC on Base</b></div>
            <div className="kv"><span>Matures</span><b>{live ? dateLong(live.maturity) : "None"}</b></div>
            <div className="kv"><span>Halcyon borrow cap</span><b>{pct(Math.min(cfg.maxLtv, (live?.lltv ?? 0.625) - 0.02) * 100, 1)} of collateral value</b></div>
            {live && <div className="kv"><span>Venue</span><b><a href={`https://markets.morpho.org/fixed/base/${live.marketId}`} target="_blank" rel="noreferrer">Morpho fixed rate market</a></b></div>}
          </section>
        </div>
      </div>
    </>
  );
}
