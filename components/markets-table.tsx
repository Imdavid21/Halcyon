"use client";
import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useMarkets, termLabel } from "./markets-data";
import { usePrices } from "./usePrices";
import { MARKETS } from "../lib/markets";
import { daysLeft, goodApr, pct, usd, usdShort } from "./format";

/** Stocks as rows, each opening to its repay dates. `limit` trims the list for the home page. */
export function MarketsTable({ compact = false }: { compact?: boolean }) {
  const { markets, error, loading } = useMarkets();
  const prices = usePrices(markets);
  const [open, setOpen] = useState<string | null>(compact ? null : MARKETS[0].symbol);
  const rows = MARKETS.map((m) => {
    const terms = markets.filter((x) => x.symbol === m.symbol);
    const aprs = terms.map(goodApr).filter((a): a is number => a != null);
    return { m, terms, lo: aprs.length ? Math.min(...aprs) : null, hi: aprs.length ? Math.max(...aprs) : null, depth: terms.reduce((s, t) => Math.max(s, t.bidDepthUsdc), 0) };
  }).sort((a, b) => b.depth - a.depth || b.terms.length - a.terms.length);

  return (
    <>
      {error && <div className="note warn" style={{ marginBottom: 16 }}>Live offers could not be loaded: {error}</div>}
      {!compact && (
        <div className="apphead">
          <h1>Fixed rate markets</h1>
          <div className="pills">
            <span>Markets <b className="num">{loading ? "..." : markets.length}</b></span>
            <span>Most on offer <b className="num">{loading ? "..." : usdShort(markets.reduce((s, m) => Math.max(s, m.bidDepthUsdc), 0))}</b></span>
          </div>
        </div>
      )}
      <div className="mtable" role="table" aria-label="Markets">
        <div className="mt-h" role="row"><span>Market</span><span>Price</span><span>Borrow at</span><span>On offer</span><span /></div>
        {rows.map(({ m, terms, lo, hi, depth }) => {
          const px = prices[m.symbol];
          const isOpen = open === m.symbol;
          return (
            <div key={m.symbol} className="mt-g">
              <button className="mt-r" role="row" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : m.symbol)}>
                <span className="mt-sym"><b>USDC <i>against</i> {m.symbol}</b><small className="chipsline"><em>Base</em>{terms[0] ? <em>{pct(terms[0].lltv * 100, 1)} limit</em> : null}<em>{m.name}</em></small></span>
                <span data-l="Price" className="num">{px ? usd(px.price) : px === undefined && (loading || m.feed) ? <i className="skel" style={{ width: 56, display: "inline-block" }} /> : "Unreadable"}</span>
                <span data-l="Borrow at" className="num">{loading ? <i className="skel" style={{ width: 70, display: "inline-block" }} /> : lo != null && hi != null ? (hi - lo < 0.005 ? pct(lo) : `${pct(lo)} to ${pct(hi)}`) : terms.length ? "No offers" : "No market yet"}</span>
                <span data-l="On offer" className="num">{loading ? "" : usdShort(depth)}</span>
                <motion.svg className="chev" viewBox="0 0 24 24" animate={{ rotate: isOpen ? 180 : 0 }}><path d="M6 9l6 6 6-6" /></motion.svg>
              </button>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div className="mt-terms" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.24, ease: [0.2, 0.7, 0.2, 1] }}>
                    {terms.length === 0 && <div className="mt-empty">{loading ? "Loading" : `Morpho has no fixed rate market for ${m.symbol} yet.`} <Link href={`/markets/${m.symbol}`}>Open {m.symbol}</Link></div>}
                    {terms.map((t) => {
                      const apr = goodApr(t);
                      return (
                        <Link key={t.marketId} className="mt-t" href={`/markets/${m.symbol}?term=${t.maturity}`}>
                          <span><b>{termLabel(t)}</b><small>{daysLeft(t)} days</small></span>
                          <span className="num">{apr != null ? pct(apr) : "No offers"}</span>
                          <span className="num">{usdShort(t.bidDepthUsdc)}</span>
                          <span className="go">Open</span>
                        </Link>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </>
  );
}
