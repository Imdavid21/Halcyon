"use client";
import { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import { parseUnits, type Hex } from "viem";
import type { LiveMarket } from "../lib/midnight";
import { MARKETS } from "../lib/markets";
import { useWallet } from "../lib/wallet";
import { borrowAgainstStock } from "../lib/borrow";
import { postLendOffer } from "../lib/lend";
import { useBalances } from "./useBalances";
import { TxStatus, useTx } from "./tx";
import { Tap } from "./motion";
import { dateLong, daysLeft, fillFee, goodApr, pct, usd } from "./format";

export type Side = "borrow" | "lend";
const clean = (v: string) => v.replace(/[^0-9.]/g, "").replace(/(\..*)\./g, "$1");

function Health({ ltv, cap, lltv }: { ltv: number; cap: number; lltv: number }) {
  const n = 32, filled = Math.round(Math.min(1, ltv / lltv) * n), capAt = Math.round((cap / lltv) * n);
  return (
    <div className="health" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <i key={i} className={i < filled ? (i >= capAt ? "bad" : i >= capAt * 0.75 ? "warn" : "ok") : ""} />
      ))}
    </div>
  );
}

export function ActionPanel({ symbol, live, price, side, onSide }: { symbol: string; live?: LiveMarket; price: number | null | undefined; side: Side; onSide: (s: Side) => void }) {
  const w = useWallet();
  const cfg = MARKETS.find((m) => m.symbol === symbol)!;
  const { stocks, usdc } = useBalances(w.address);
  const bal = stocks.find((s) => s.symbol === symbol);
  const tx = useTx();
  const [coll, setColl] = useState("");
  const [borrow, setBorrow] = useState("");
  const [amount, setAmount] = useState("");
  const best = goodApr(live);
  const [rate, setRate] = useState("");
  useEffect(() => { if (!rate && best != null) setRate(best.toFixed(2)); }, [best, rate]);

  const lltv = live?.lltv ?? 0.625;
  const cap = Math.min(cfg.maxLtv, lltv - 0.02);
  const days = live ? Math.max(1, daysLeft(live)) : 0;
  const px = price ?? bal?.price ?? null;

  // borrow maths
  const collNum = Number(coll) || 0, borrowNum = Number(borrow) || 0;
  const value = px != null ? collNum * px : null;
  const maxBorrow = value != null ? Math.min(value * cap, live?.bidDepthUsdc ?? 0) : null;
  const ltv = value && value > 0 ? borrowNum / value : 0;
  const fill = fillFee(live, borrowNum);
  const interest = fill ? (borrowNum * fill.feeBps) / 10_000 : null;
  const liqPrice = collNum > 0 && borrowNum > 0 ? borrowNum / (collNum * lltv) : null;
  const dropToLiq = px && liqPrice ? 1 - liqPrice / px : null;

  const borrowProblem = useMemo(() => {
    if (!live) return "This stock has no market for that date yet.";
    if (live.bids.length === 0) return "No lender has offered USDC on this date yet. Pick another date, or lend here first.";
    if (px == null) return price === undefined ? null : "The price could not be read, so the loan limit cannot be checked.";
    if (collNum <= 0 || borrowNum <= 0) return null;
    if (bal && collNum > bal.value) return `You hold ${bal.value.toLocaleString()} ${symbol}.`;
    if (borrowNum > live.bidDepthUsdc) return `Lenders have ${usd(live.bidDepthUsdc)} on offer for this date.`;
    if (value != null && borrowNum > value * cap) return `You can borrow up to ${usd(value * cap)} against that, which is ${pct(cap * 100, 0)} of its value.`;
    return null;
  }, [live, px, price, collNum, borrowNum, bal, symbol, value, cap]);

  // lend maths
  const amt = Number(amount) || 0, rateNum = Number(rate) || 0;
  const feeBps = (rateNum / 100) * (days / 365) * 10_000;
  const earn = (amt * feeBps) / 10_000;
  const lendProblem = !live ? "This stock has no market for that date yet." : usdc && amt > usdc.value ? `You hold ${usd(usdc.value)}.` : null;

  const ready = side === "borrow" ? !!live && !borrowProblem && collNum > 0 && borrowNum > 0 && !!bal : !!live && !lendProblem && amt > 0 && rateNum > 0;
  const working = tx.state.phase === "working";

  const submit = () => tx.run(async (step) => {
    if (!live || !w.address) throw new Error("Market not loaded");
    const walletClient = await w.getWalletClient();
    if (side === "borrow") {
      if (!bal) throw new Error("Balance not loaded");
      return borrowAgainstStock({ walletClient, account: w.address, marketId: live.marketId as Hex, collateralIndex: live.collateralIndex, collateralAssets: parseUnits(coll, bal.decimals), borrowAssets: parseUnits(borrow, 6), onStep: step });
    }
    const now = Math.floor(Date.now() / 1000);
    const expiry = Math.max(now + 900, Math.min(live.maturity - 3600, now + 7 * 86400));
    return postLendOffer({ walletClient, account: w.address, marketId: live.marketId as Hex, usdcAssets: parseUnits(amount, 6), feeBps, expiry, onStep: step });
  });

  return (
    <div className="panel" id="trade">
      <div className="seg2" role="tablist" aria-label="Action">
        {(["borrow", "lend"] as Side[]).map((s) => (
          <button key={s} role="tab" aria-selected={side === s} onClick={() => { tx.reset(); onSide(s); }}>
            {side === s && <motion.span layoutId="sidethumb" className="thumb" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
            <span>{s === "borrow" ? "Borrow" : "Lend"}</span>
          </button>
        ))}
      </div>

      {side === "borrow" ? (
        <>
          <label className="box">
            <span className="box-top"><span>You lock</span><span className="tok">{symbol}</span></span>
            <input inputMode="decimal" placeholder="0" value={coll} onChange={(e) => setColl(clean(e.target.value))} aria-label={`${symbol} to lock`} />
            <span className="box-bot">
              <span>{value != null ? usd(value) : "$0.00"}</span>
              {bal ? (
                <span className="quick">
                  {bal.value.toLocaleString(undefined, { maximumFractionDigits: 4 })} held
                  <button type="button" onClick={() => setColl(String(bal.value / 2))}>Half</button>
                  <button type="button" onClick={() => setColl(String(bal.value))}>Max</button>
                </span>
              ) : null}
            </span>
          </label>
          <label className="box">
            <span className="box-top"><span>You get</span><span className="tok">USDC</span></span>
            <input inputMode="decimal" placeholder="0" value={borrow} onChange={(e) => setBorrow(clean(e.target.value))} aria-label="USDC to borrow" />
            <span className="box-bot">
              <span>{live ? `${usd(live.bidDepthUsdc)} on offer` : ""}</span>
              {maxBorrow != null && maxBorrow > 0 ? <span className="quick"><button type="button" onClick={() => setBorrow((Math.floor(maxBorrow * 100) / 100).toString())}>Max</button></span> : null}
            </span>
          </label>

          <div className="kvs">
            <div className="kv"><span>Fixed rate</span><b>{fill ? `${pct(fill.aprPct)} a year` : best != null ? `from ${pct(best)} a year` : "No offers"}</b></div>
            <div className="kv"><span>Interest for the whole term</span><b>{interest != null ? usd(interest) : "$0.00"}</b></div>
            <div className="kv"><span>You repay</span><b>{interest != null ? usd(borrowNum + interest) : "$0.00"}{live ? ` by ${dateLong(live.maturity)}` : ""}</b></div>
            <div className="kv"><span>Loan to value</span><b>{pct(ltv * 100, 1)} of {pct(lltv * 100, 1)} limit</b></div>
          </div>
          <Health ltv={ltv} cap={cap} lltv={lltv} />
          <div className="kv"><span>Liquidation price</span><b>{liqPrice && px ? `${usd(liqPrice)} (now ${usd(px)})` : "Enter amounts"}</b></div>
          {dropToLiq != null && dropToLiq > 0 && dropToLiq < 0.25 && !borrowProblem && (
            <div className="note warn" role="alert">A {pct(dropToLiq * 100, 1)} drop in {symbol} lets liquidators sell your collateral, at any hour, with a penalty. Borrow less to leave more room.</div>
          )}
          {borrowProblem && <div className="note warn" role="alert">{borrowProblem}</div>}
        </>
      ) : (
        <>
          <label className="box">
            <span className="box-top"><span>You lend</span><span className="tok">USDC</span></span>
            <input inputMode="decimal" placeholder="0" value={amount} onChange={(e) => setAmount(clean(e.target.value))} aria-label="USDC to lend" />
            <span className="box-bot">
              <span>{usdc ? `${usd(usdc.value)} in wallet` : ""}</span>
              {usdc && usdc.value > 0 ? <span className="quick"><button type="button" onClick={() => setAmount(String(Math.floor(usdc.value * 100) / 100))}>Max</button></span> : null}
            </span>
          </label>
          <label className="box">
            <span className="box-top"><span>Your rate</span><span className="tok">% a year</span></span>
            <input inputMode="decimal" placeholder="5.00" value={rate} onChange={(e) => setRate(clean(e.target.value))} aria-label="Yearly rate you ask for" />
            <span className="box-bot"><span>{best != null ? `Cheapest offer now is ${pct(best)}. Ask less to be taken first.` : "No offers yet. Yours sets the rate."}</span></span>
          </label>
          <div className="kvs">
            <div className="kv"><span>You earn if fully taken</span><b>{usd(earn)}</b></div>
            <div className="kv"><span>Paid back</span><b>{live ? dateLong(live.maturity) : "Pick a date"}</b></div>
            <div className="kv"><span>Offer stays open</span><b>Up to 7 days</b></div>
            <div className="kv"><span>Backed by</span><b>{symbol} worth at least {pct(100 / lltv, 0)} of the loan</b></div>
          </div>
          <div className="note">USDC leaves your wallet only when a borrower takes the offer. If the stock gaps down further than the collateral cushion before liquidators act, you can lose part of the loan.</div>
          {lendProblem && <div className="note warn" role="alert">{lendProblem}</div>}
        </>
      )}

      <div className={w.configured ? "cta" : "cta still"}>
        {!w.configured ? (
          <div className="note warn">Sign in is not switched on for this site yet, so you can look up rates but not trade.</div>
        ) : !w.address ? (
          <Tap className="btn blue wide" onClick={w.login} disabled={!w.ready}>Sign in to {side}</Tap>
        ) : (
          <Tap className="btn blue wide" onClick={submit} disabled={!ready || working}>
            {working ? "Working" : side === "borrow" ? (borrowNum > 0 ? `Borrow ${usd(borrowNum)}` : "Borrow USDC") : amt > 0 ? `Offer ${usd(amt)}` : "Post lend offer"}
          </Tap>
        )}
      </div>
      <TxStatus state={tx.state} />
    </div>
  );
}
