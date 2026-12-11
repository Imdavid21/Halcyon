"use client";
import { useState } from "react";
import { motion } from "motion/react";
import { parseUnits, type Address, type Hex } from "viem";
import { Gate } from "./gate";
import { Tap } from "./motion";
import { TxStatus, useTx } from "./tx";
import { useMarkets, pickMarket, termLabel } from "./markets-data";
import { useBalances } from "./useBalances";
import { useWallet } from "../lib/wallet";
import { MARKETS } from "../lib/markets";
import { breakevenDrop } from "../lib/ltv";
import { postLendOffer } from "../lib/lend";
import { lastFridayClose } from "../lib/schedule";

function Form({ address }: { address: Address }) {
  const wallet = useWallet();
  const { markets } = useMarkets();
  const { usdc } = useBalances(address);
  const [symbol, setSymbol] = useState(MARKETS[0].symbol);
  const [amount, setAmount] = useState("");
  const [fee, setFee] = useState("3");
  const tx = useTx();
  const [term, setTerm] = useState<number | undefined>(undefined);
  const terms = markets.filter((m) => m.symbol === symbol);
  const live = pickMarket(markets, symbol, term);
  const amt = Number(amount) || 0;
  const feeNum = Number(fee) || 0;
  const earn = (amt * feeNum) / 10_000;
  const best = live?.bestBidFeeBps != null && !Number.isNaN(live.bestBidFeeBps) ? live.bestBidFeeBps : null;
  const tooMuch = usdc != null && amt > usdc.value;
  const ready = !!live && amt > 0 && feeNum > 0 && !tooMuch;

  const submit = () => tx.run(async (step) => {
    if (!live) throw new Error("Market not loaded");
    const walletClient = await wallet.getWalletClient();
    // Offers expire at the Friday feed stop, or at maturity if that is sooner.
    const friday = Math.floor(lastFridayClose(new Date(live.maturity * 1000)).getTime() / 1000);
    const expiry = Math.min(live.maturity, Math.max(friday, Math.floor(Date.now() / 1000) + 900));
    return postLendOffer({ walletClient, account: address, marketId: live.marketId as Hex, usdcAssets: parseUnits(amount, 6), feeBps: feeNum, expiry, onStep: step });
  });

  return (
    <div className="split">
      <div>
        <div className="chips" role="group" aria-label="Stock">
          {MARKETS.map((m) => (
            <button key={m.symbol} aria-pressed={symbol === m.symbol} onClick={() => setSymbol(m.symbol)}>
              {symbol === m.symbol && <motion.span layoutId="lendthumb" className="thumb" transition={{ type: "spring", stiffness: 500, damping: 36 }} />}
              <span>{m.symbol}</span>
            </button>
          ))}
        </div>
        {terms.length > 1 && (
          <div className="chips" role="group" aria-label="Term" style={{ marginTop: 12 }}>
            {terms.map((t) => (
              <button key={t.marketId} aria-pressed={live?.marketId === t.marketId} onClick={() => setTerm(t.maturity)}>
                {live?.marketId === t.marketId && <motion.span layoutId="lendterm" className="thumb" transition={{ type: "spring", stiffness: 500, damping: 36 }} />}
                <span>{termLabel(t)}</span>
              </button>
            ))}
          </div>
        )}
        <div className="field">
          <label htmlFor="amt">USDC to offer</label>
          <div className="input">
            <input id="amt" inputMode="decimal" placeholder="0" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))} />
            <span className="unit">USDC</span>
            {usdc && <Tap className="btn quiet small" onClick={() => setAmount(String(usdc.value))}>Max</Tap>}
          </div>
          <div className="muted small" style={{ marginTop: 6 }}>{usdc ? `You hold $${usdc.value.toLocaleString(undefined, { maximumFractionDigits: 2 })} USDC` : "Reading your balance"}</div>
        </div>
        <div className="field">
          <label htmlFor="fee">Weekend fee you want</label>
          <div className="input">
            <input id="fee" inputMode="decimal" value={fee} onChange={(e) => setFee(e.target.value.replace(/[^0-9.]/g, ""))} />
            <span className="unit">bps</span>
          </div>
          <div className="muted small" style={{ marginTop: 6 }}>{best != null ? `The best offer now asks ${best.toFixed(1)} bps. Lower fees fill first.` : "No other offers yet. You would set the first price."}</div>
        </div>
        {tooMuch && <div className="note warn" style={{ marginTop: 16 }}>That is more USDC than you hold.</div>}
        {!live && <div className="note warn" style={{ marginTop: 16 }}>No market exists for this stock and weekend yet.</div>}
        <TxStatus state={tx.state} />
      </div>
      <div className="panel" aria-live="polite">
        <h3>Your offer</h3>
        <div className="kv"><span>You earn if filled</span><b>${earn.toFixed(2)}</b></div>
        <div className="kv"><span>Annualized</span><b>{feeNum > 0 ? `${((feeNum / 10_000) * (365 / 3) * 100).toFixed(1)}%` : "None"}</b></div>
        <div className="kv"><span>Your risk</span><b>A weekend drop beyond the {(breakevenDrop(0.6, 0.03) * 100).toFixed(1)}% buffer</b></div>
        <div className="kv"><span>Offer expires</span><b>Friday 8:00 PM ET</b></div>
        <div className="stick">
        <Tap className="btn blue wide" onClick={submit} disabled={!ready || tx.state.phase === "working"}>
          {tx.state.phase === "working" ? "Working" : "Post offer"}
        </Tap>
        </div>
        <p className="muted small" style={{ margin: "14px 0 0" }}>Unfilled USDC stays in your wallet. You get your USDC back at maturity if the borrower repays, or from the sale of their stock if not.</p>
      </div>
    </div>
  );
}

export function LendForm() {
  return <Gate>{(a) => <Form address={a} />}</Gate>;
}
