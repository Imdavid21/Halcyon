"use client";
import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import { parseUnits, type Address, type Hex } from "viem";
import { Gate } from "./gate";
import { Num, Tap } from "./motion";
import { TxStatus, useTx } from "./tx";
import { useMarkets, pickMarket, termLabel } from "./markets-data";
import { useBalances } from "./useBalances";
import { useWallet } from "../lib/wallet";
import { MARKETS } from "../lib/markets";
import { borrowAgainstStock } from "../lib/borrow";
import { breakevenDrop } from "../lib/ltv";

function Form({ address }: { address: Address }) {
  const params = useSearchParams();
  const wallet = useWallet();
  const { markets } = useMarkets();
  const { stocks, usdc, error } = useBalances(address);
  const [symbol, setSymbol] = useState(params.get("stock") ?? MARKETS[0].symbol);
  const [coll, setColl] = useState("");
  const [borrow, setBorrow] = useState("");
  const tx = useTx();

  const cfg = MARKETS.find((m) => m.symbol === symbol)!;
  const [term, setTerm] = useState<number | undefined>(params.get("term") ? Number(params.get("term")) : undefined);
  const terms = markets.filter((m) => m.symbol === symbol);
  const live = pickMarket(markets, symbol, term);
  const bal = stocks.find((s) => s.symbol === symbol);
  const collNum = Number(coll) || 0;
  const borrowNum = Number(borrow) || 0;
  const value = bal?.price ? collNum * bal.price : null;
  const maxBorrow = value != null ? value * cfg.maxLtv : null;
  const ltv = value && value > 0 ? borrowNum / value : 0;
  const fee = live?.bestBidFeeBps != null && !Number.isNaN(live.bestBidFeeBps) ? live.bestBidFeeBps : null;
  const feeUsd = fee != null ? (borrowNum * fee) / 10_000 : null;

  const problem = useMemo(() => {
    if (!live) return "No market exists for this stock and weekend yet.";
    if (fee == null) return "No lender has posted an offer for this market yet.";
    if (!bal?.price) return "The price feed could not be read, so the loan limit cannot be checked.";
    if (collNum <= 0 || borrowNum <= 0) return null;
    if (bal && collNum > bal.value) return `You hold ${bal.value.toLocaleString()} ${symbol}.`;
    if (maxBorrow != null && borrowNum > maxBorrow) return `At ${(cfg.maxLtv * 100).toFixed(0)}% you can borrow up to $${maxBorrow.toFixed(2)}.`;
    return null;
  }, [live, fee, bal, collNum, borrowNum, maxBorrow, cfg.maxLtv, symbol]);
  const ready = !!live && !problem && collNum > 0 && borrowNum > 0;

  const submit = () => tx.run(async (step) => {
    if (!live || !bal) throw new Error("Market not loaded");
    const walletClient = await wallet.getWalletClient();
    return borrowAgainstStock({
      walletClient, account: address, marketId: live.marketId as Hex, collateralIndex: live.collateralIndex,
      collateralAssets: parseUnits(coll, bal.decimals), borrowAssets: parseUnits(borrow, 6), onStep: step,
    });
  });

  return (
    <div className="split">
      <div>
        <div className="chips" role="group" aria-label="Stock">
          {MARKETS.map((m) => (
            <button key={m.symbol} aria-pressed={symbol === m.symbol} onClick={() => setSymbol(m.symbol)}>
              {symbol === m.symbol && <motion.span layoutId="stockthumb" className="thumb" transition={{ type: "spring", stiffness: 500, damping: 36 }} />}
              <span>{m.symbol}</span>
            </button>
          ))}
        </div>
        {terms.length > 1 && (
          <div className="chips" role="group" aria-label="Term" style={{ marginTop: 12 }}>
            {terms.map((t) => (
              <button key={t.marketId} aria-pressed={live?.marketId === t.marketId} onClick={() => setTerm(t.maturity)}>
                {live?.marketId === t.marketId && <motion.span layoutId="borrowterm" className="thumb" transition={{ type: "spring", stiffness: 500, damping: 36 }} />}
                <span>{termLabel(t)}</span>
              </button>
            ))}
          </div>
        )}
        <div className="field">
          <label htmlFor="coll">Stock to lock</label>
          <div className="input">
            <input id="coll" inputMode="decimal" placeholder="0" value={coll} onChange={(e) => setColl(e.target.value.replace(/[^0-9.]/g, ""))} />
            <span className="unit">{symbol}</span>
            {bal && <Tap className="btn quiet small" onClick={() => setColl(String(bal.value))}>Max</Tap>}
          </div>
          <div className="muted small" style={{ marginTop: 6 }}>{bal ? `You hold ${bal.value.toLocaleString()} ${symbol}${value != null ? `, worth about $${value.toLocaleString(undefined, { maximumFractionDigits: 0 })}` : ""}` : error ?? "Reading your balance"}</div>
        </div>
        <div className="field">
          <label htmlFor="bor">USDC to borrow</label>
          <div className="input">
            <input id="bor" inputMode="decimal" placeholder="0" value={borrow} onChange={(e) => setBorrow(e.target.value.replace(/[^0-9.]/g, ""))} />
            <span className="unit">USDC</span>
            {maxBorrow != null && <Tap className="btn quiet small" onClick={() => setBorrow(String(Math.floor(maxBorrow * 0.98 * 100) / 100))}>Safe max</Tap>}
          </div>
        </div>
        {problem && <div className="note warn" style={{ marginTop: 16 }}>{problem}</div>}
        <TxStatus state={tx.state} />
      </div>

      <div className="panel" aria-live="polite">
        <h3>Your weekend loan</h3>
        <div className="kv"><span>Fixed fee</span><b>{fee != null ? <><Num value={fee} decimals={1} suffix=" bps" />{feeUsd != null && borrowNum > 0 ? `, $${feeUsd.toFixed(2)}` : ""}</> : "No offers"}</b></div>
        <div className="kv"><span>Loan to value</span><b><Num value={ltv * 100} decimals={1} suffix="%" /> of {(cfg.maxLtv * 100).toFixed(0)}%</b></div>
        <div className="gauge" aria-hidden="true"><motion.i animate={{ scaleX: Math.min(1, ltv / cfg.maxLtv), backgroundColor: ltv / cfg.maxLtv > 0.9 ? "#d93a41" : ltv / cfg.maxLtv > 0.7 ? "#d98a00" : "#0f9d63" }} initial={{ scaleX: 0 }} transition={{ type: "spring", stiffness: 160, damping: 22 }} style={{ width: "100%" }} /></div>
        <div className="kv"><span>Drop before lender loss</span><b>{(breakevenDrop(cfg.maxLtv, 0.03) * 100).toFixed(1)}%</b></div>
        <div className="kv"><span>Repay by</span><b>{live ? new Date(live.maturity * 1000).toLocaleString("en-US", { timeZone: "America/New_York", weekday: "short", hour: "numeric", minute: "2-digit" }) + " ET" : "Monday 9:35 AM ET"}</b></div>
        <div className="kv"><span>Your USDC</span><b>{usdc ? `$${usdc.value.toLocaleString(undefined, { maximumFractionDigits: 2 })}` : "Reading"}</b></div>
        <div className="stick">
        <Tap className="btn blue wide" onClick={submit} disabled={!ready || tx.state.phase === "working"}>
          {tx.state.phase === "working" ? "Working" : "Borrow USDC"}
        </Tap>
        </div>
        <p className="muted small" style={{ margin: "14px 0 0" }}>Collateral is locked until you repay. If you do not repay by maturity, it can be sold after Monday's open.</p>
      </div>
    </div>
  );
}

export function BorrowForm() {
  return <Gate>{(a) => <Form address={a} />}</Gate>;
}
