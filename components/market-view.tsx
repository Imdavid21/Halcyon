"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import type { Hex } from "viem";
import { MARKETS, short } from "../lib/markets";
import { useWallet } from "../lib/wallet";
import { readPosition } from "../lib/exit";
import { useMarkets, pickMarket, termLabel } from "./markets-data";
import { usePrices } from "./usePrices";
import { ActionPanel, type Side } from "./action-panel";
import { YieldCurve } from "./yield-curve";
import { dateLong, daysLeft, goodApr, pct, usd, usdShort } from "./format";

function Tabs<T extends string>({ id, tabs, value, onChange }: { id: string; tabs: readonly (readonly [T, string])[]; value: T; onChange: (t: T) => void }) {
  return (
    <div className="tabline" role="tablist">
      {tabs.map(([k, label]) => (
        <button key={k} role="tab" aria-selected={value === k} onClick={() => onChange(k)}>
          {label}
          {value === k && <motion.i layoutId={`ul-${id}`} transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
        </button>
      ))}
    </div>
  );
}

function MyPosition({ marketId, symbol }: { marketId?: string; symbol: string }) {
  const w = useWallet();
  const [p, setP] = useState<{ credit: bigint; debt: bigint } | null>(null);
  useEffect(() => {
    setP(null);
    if (!w.address || !marketId) return;
    let live = true;
    (async () => {
      try { const wc = await w.getWalletClient(); const r = await readPosition(wc, w.address!, marketId as Hex); if (live) setP(r); } catch { /* shown as empty */ }
    })();
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [w.address, marketId]);
  const u = (n: bigint) => usd(Number(n) / 1e6);
  return (
    <section className="card strip">
      <h2>My position</h2>
      {!w.address ? <span className="muted small">Sign in to see what you owe or are owed in this market.</span>
        : !p ? <span className="muted small">Reading</span>
        : p.credit === 0n && p.debt === 0n ? <span className="muted small">Nothing open in this {symbol} market.</span>
        : <span className="strip-v">{p.debt > 0n && <span>Owed by you <b className="num">{u(p.debt)}</b></span>}{p.credit > 0n && <span>Due to you <b className="num">{u(p.credit)}</b></span>}</span>}
      <Link href="/positions">Open portfolio</Link>
    </section>
  );
}

export function MarketView({ symbol }: { symbol: string }) {
  const cfg = MARKETS.find((m) => m.symbol === symbol)!;
  const params = useSearchParams();
  const router = useRouter();
  const { markets, loading, error } = useMarkets();
  const prices = usePrices(markets);
  const [term, setTerm] = useState<number | undefined>(params.get("term") ? Number(params.get("term")) : undefined);
  const [side, setSide] = useState<Side>(params.get("side") === "borrow" ? "borrow" : "lend");
  const [info, setInfo] = useState<"overview" | "parameters">("overview");
  const [mid, setMid] = useState<"offers" | "curve">("offers");
  const terms = markets.filter((m) => m.symbol === symbol);
  const live = pickMarket(markets, symbol, term);
  const px = prices[symbol];
  const apr = goodApr(live);
  const lltv = live?.lltv ?? 0.625;
  const levels = live ? live.bids.slice(0, 10) : [];
  let run = 0;
  const rows = levels.map((b) => ({ ...b, total: (run += b.usdc) }));
  const pick = (maturity: number) => { setTerm(maturity); router.replace(`/markets/${symbol}?term=${maturity}&side=${side}`, { scroll: false }); };

  return (
    <>
      <div className="mbar card">
        <Link href="/" className="back" aria-label="All markets" />
        <div className="mbar-pair"><b>USDC <i>against</i> {symbol}</b><span className="chipsline"><em>Base</em><em>{pct(lltv * 100, 1)} limit</em></span></div>
        <div className="terms" role="group" aria-label="Repay date">
          {loading && <div className="skel" style={{ width: 200, height: 36 }} />}
          {!loading && terms.length === 0 && !error && <span className="muted small">No market for {symbol} yet</span>}
          {terms.map((t) => (
            <button key={t.marketId} aria-pressed={live?.marketId === t.marketId} onClick={() => pick(t.maturity)}>
              {live?.marketId === t.marketId && <motion.span layoutId="termthumb" className="thumb" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
              <span>{termLabel(t)}<small>{daysLeft(t)}d</small></span>
            </button>
          ))}
        </div>
        <div className="mprice">{px ? <><b className="num">{usd(px.price)}</b><span className="muted small">{cfg.name}{px.age == null ? ", oracle" : ""}</span></> : px === undefined ? <div className="skel" style={{ width: 80 }} /> : <span className="muted small">Price unreadable</span>}</div>
      </div>

      {error && <div className="note warn">Live offers could not be loaded: {error}</div>}

      <div className="mgrid3">
        <aside className="mside"><ActionPanel symbol={symbol} live={live} price={px === undefined ? undefined : px?.price ?? null} side={side} onSide={setSide} /></aside>

        <section className="card minfo">
          <Tabs id="info" tabs={[["overview", "Overview"], ["parameters", "Parameters"]] as const} value={info} onChange={setInfo} />
          {info === "overview" ? (
            <div>
              <div className="kv"><span>Borrow at</span><b className="num">{apr != null ? pct(apr) : "No offers"}</b></div>
              <div className="kv"><span>Borrow liquidity</span><b className="num">{live ? usdShort(live.bidDepthUsdc) : "$0.00"}</b></div>
              <div className="kv"><span>Lender offers</span><b className="num">{live ? live.bids.length : 0}</b></div>
              <div className="kv"><span>Repay date</span><b>{live ? dateLong(live.maturity) : "None"}</b></div>
              <div className="kv"><span>Days left</span><b className="num">{live ? daysLeft(live) : 0}</b></div>
              <div className="kv"><span>{symbol} price</span><b className="num">{px ? usd(px.price) : "Unreadable"}</b></div>
            </div>
          ) : (
            <div>
              <div className="kv"><span>Market</span><b>{live ? <a href={`https://markets.morpho.org/fixed/base/${live.marketId}`} target="_blank" rel="noreferrer">{short(live.marketId)}</a> : "None"}</b></div>
              <div className="kv"><span>Network</span><b>Base</b></div>
              <div className="kv"><span>Loan</span><b>USDC</b></div>
              <div className="kv"><span>Collateral</span><b><a href={`https://basescan.org/address/${cfg.token}`} target="_blank" rel="noreferrer">{symbol} {short(cfg.token)}</a></b></div>
              <div className="kv"><span>Liquidation limit</span><b className="num">{pct(lltv * 100, 2)}</b></div>
              <div className="kv"><span>Halcyon borrow cap</span><b className="num">{pct(Math.min(cfg.maxLtv, lltv - 0.02) * 100, 1)}</b></div>
            </div>
          )}
        </section>

        <section className="card mbook">
          <Tabs id="mid" tabs={[["offers", "Lender offers"], ["curve", "Rate curve"]] as const} value={mid} onChange={setMid} />
          {mid === "offers" ? (
            rows.length > 0 ? (
              <div className="book">
                <div className="book-h"><span>Rate</span><span>Price</span><span>USDC</span><span>Total</span></div>
                {rows.map((b, i) => (
                  <div className="book-r" key={i}>
                    <i style={{ width: `${(b.total / run) * 100}%` }} />
                    <span className="num">{pct(b.aprPct, 1)}</span><span className="num">{(1 / (1 + b.feeBps / 10_000)).toFixed(5)}</span><span className="num">{b.usdc.toFixed(2)}</span><span className="num">{b.total.toFixed(2)}</span>
                  </div>
                ))}
                <p className="muted small" style={{ margin: "10px 0 0" }}>Price is what one USDC due at the repay date costs today. Borrowers are filled from the top.</p>
              </div>
            ) : <p className="muted small" style={{ margin: 0 }}>{loading ? "Loading offers" : "No offers on this date yet. The first lender sets the rate."}</p>
          ) : <YieldCurve terms={terms} selected={live?.marketId} onPick={(m) => pick(m.maturity)} />}
        </section>
      </div>

      <MyPosition marketId={live?.marketId} symbol={symbol} />
    </>
  );
}
