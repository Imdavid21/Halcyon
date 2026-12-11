"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import type { Address, Hex } from "viem";
import { formatUnits } from "viem";
import { Mono } from "./fx";
import { Meter } from "./ascii";
import { Num } from "./motion";
import { useBalances } from "./useBalances";
import { useMarkets, termLabel } from "./markets-data";
import { TxStatus, useTx } from "./tx";
import { useWallet } from "../lib/wallet";
import { readPosition, exitEarly } from "../lib/exit";
import { repayAll, collect } from "../lib/repay";
import { usd } from "./format";

type Pos = { marketId: Hex; symbol: string; label: string; maturity: number; collateralIndex: number; credit: bigint; debt: bigint; locked: bigint };
type Tab = "loans" | "lending" | "wallet";
const u6 = (n: bigint) => Number(n) / 1e6;

function View({ address }: { address: Address }) {
  const { usdc, stocks, error } = useBalances(address);
  const { markets, loading } = useMarkets();
  const wallet = useWallet();
  const tx = useTx();
  const [tab, setTab] = useState<Tab>("loans");
  const [pos, setPos] = useState<Pos[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const done = tx.state.phase === "done";
  useEffect(() => { if (done) setTick((t) => t + 1); }, [done]);

  useEffect(() => {
    if (loading) return;
    if (markets.length === 0) { setPos([]); return; }
    let live = true;
    (async () => {
      try {
        const wc = await wallet.getWalletClient();
        const rows = await Promise.all(markets.map(async (m) => {
          const p = await readPosition(wc, address, m.marketId as Hex);
          return { marketId: m.marketId as Hex, symbol: m.symbol, label: termLabel(m), maturity: m.maturity, collateralIndex: m.collateralIndex, credit: p.credit, debt: p.debt, locked: p.collateral[m.collateralIndex] ?? 0n };
        }));
        if (live) { setPos(rows); setErr(null); }
      } catch (e) { if (live) setErr(e instanceof Error ? e.message.split("\n")[0].slice(0, 160) : "Could not read positions"); }
    })();
    return () => { live = false; };
    // markets refresh every 30s; re-read only when the set of markets or a finished action changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [markets.map((m) => m.marketId).join(","), loading, address, tick]);

  const loans = (pos ?? []).filter((p) => p.debt > 0n || p.locked > 0n);
  const lends = (pos ?? []).filter((p) => p.credit > 0n);
  const owed = loans.reduce((s, p) => s + u6(p.debt), 0), lent = lends.reduce((s, p) => s + u6(p.credit), 0);
  const dec = (symbol: string) => stocks.find((s) => s.symbol === symbol)?.decimals ?? 18;
  const now = Date.now() / 1000;
  const busy = tx.state.phase === "working";
  const act = (fn: (wc: Awaited<ReturnType<typeof wallet.getWalletClient>>, step: (s: string) => void) => Promise<string>) => tx.run(async (step) => fn(await wallet.getWalletClient(), step));

  return (
    <>
      <div className="tiles three">
        <div className="tile"><span>You owe</span><b className="num">{pos ? usd(owed) : "..."}</b><small>across {loans.filter((l) => l.debt > 0n).length} loans</small></div>
        <div className="tile"><span>You lent</span><b className="num">{pos ? usd(lent) : "..."}</b><small>paid back at maturity</small></div>
        <div className="tile"><span>USDC in wallet</span><b className="num">{usdc ? usd(usdc.value) : "..."}</b><small>on Base</small></div>
      </div>

      <div className="seg2 wide" role="group" aria-label="Portfolio sections">
        {(["loans", "lending", "wallet"] as Tab[]).map((t) => (
          <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>
            {tab === t && <motion.span layoutId="porttab" className="thumb" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
            <span>{t === "loans" ? "Loans" : t === "lending" ? "Lending" : "Wallet"}</span>
          </button>
        ))}
      </div>

      {(error || err) && tab !== "wallet" && <div className="note warn" style={{ marginTop: 16 }}>Could not read your positions. Try again in a moment.</div>}
      <TxStatus state={tx.state} />

      {tab === "loans" && (
        <div className="plist">
          {!pos && !err && <div className="skel" style={{ height: 80, width: "100%" }} />}
          {pos && loans.length === 0 && <div className="empty"><h3>No loans yet</h3><p>Borrow USDC against a stock token and it shows up here with its repay date.</p><Link className="btn blue" href="/">Find a rate</Link></div>}
          {loans.map((p) => (
            <div className="card pos" key={p.marketId}>
              <div className="pos-n"><Mono symbol={p.symbol} /><span><b className="sym">{p.symbol}</b><small>Repay by {p.label}</small></span></div>
              <div><b className="num">{usd(u6(p.debt))}</b><small>Owed</small></div>
              <div><b className="num">{Number(formatUnits(p.locked, dec(p.symbol))).toLocaleString(undefined, { maximumFractionDigits: 4 })}</b><small>{p.symbol} locked</small></div>
              <button className="btn quiet" disabled={busy || p.debt === 0n} onClick={() => act((wc, step) => repayAll({ walletClient: wc, account: address, marketId: p.marketId, collateralIndex: p.collateralIndex, debt: p.debt, onStep: step }))}>Repay and unlock</button>
            </div>
          ))}
        </div>
      )}

      {tab === "lending" && (
        <div className="plist">
          {!pos && !err && <div className="skel" style={{ height: 80, width: "100%" }} />}
          {pos && lends.length === 0 && <div className="empty"><h3>Nothing lent yet</h3><p>Post a USDC offer at the rate you want. It earns once a borrower takes it.</p><Link className="btn blue" href="/">Lend USDC</Link></div>}
          {lends.map((p) => (
            <div className="card pos" key={p.marketId}>
              <div className="pos-n"><Mono symbol={p.symbol} /><span><b className="sym">{p.symbol}</b><small>{p.maturity > now ? `Pays on ${p.label}` : "Matured"}</small></span></div>
              <div><b className="num">{usd(u6(p.credit))}</b><small>Due to you</small></div>
              <div />
              {p.maturity > now
                ? <button className="btn quiet" disabled={busy} onClick={() => act((wc, step) => exitEarly({ walletClient: wc, account: address, marketId: p.marketId, units: p.credit, onStep: step }))}>Exit early</button>
                : <button className="btn quiet" disabled={busy} onClick={() => act((wc, step) => collect({ walletClient: wc, account: address, marketId: p.marketId, onStep: step }))}>Collect USDC</button>}
            </div>
          ))}
          {lends.length > 0 && <p className="muted small">Exit early sells the loan to the best open bid, at a discount to what it pays at maturity.</p>}
        </div>
      )}

      {tab === "wallet" && (
        <div className="plist">
          {error && <div className="note bad">Could not read your wallet. Try again in a moment.</div>}
          <div className="card pos"><div><b className="sym">USDC</b><small>Base</small></div><div><b>{usdc ? <Num value={usdc.value} decimals={2} prefix="$" /> : "..."}</b><small>Balance</small></div><div /><div /></div>
          {stocks.map((s) => (
            <div className="card pos" key={s.symbol}>
              <div className="pos-n"><Mono symbol={s.symbol} /><span><b className="sym">{s.symbol}</b><small>{s.price ? `${usd(s.price)} per token` : "Price unavailable"}</small></span></div>
              <div><b><Num value={s.value} decimals={4} /></b><small>Tokens</small></div>
              <div>{s.price ? <><b><Num value={s.value * s.price} decimals={2} prefix="$" /></b><small>Value</small></> : null}</div>
              <Link className="btn quiet" href={`/markets/${s.symbol}?side=borrow`}>Borrow</Link>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

const ROWS = [["NVDAc", 0.44], ["AAPLc", 0.28], ["METAc", 0.36]] as const;

/** Signed out: the same page shape with nothing in it, and one clear way in. */
function SignedOut() {
  const w = useWallet();
  return (
    <div className="pf-out">
      <div className="pf-cta">
        <h2>See your loans in one place</h2>
        <p>Sign in with your own crypto wallet, or with email or Google. If you do not have a wallet, one is created for you on Base.</p>
        <div className="row">
          {w.configured
            ? <button className="btn blue" onClick={w.login} disabled={!w.ready}>Sign in</button>
            : <span className="muted small">Sign in is unavailable right now.</span>}
          <Link className="btn" href="/">Browse markets</Link>
        </div>
      </div>
      <div className="pf-ghost" aria-hidden="true">
        <div className="tiles three">
          <div className="tile"><span>You owe</span><b className="num">$0.00</b><small>across 0 loans</small></div>
          <div className="tile"><span>You lent</span><b className="num">$0.00</b><small>paid back at maturity</small></div>
          <div className="tile"><span>USDC in wallet</span><b className="num">$0.00</b><small>on Base</small></div>
        </div>
        {ROWS.map(([sym, v]) => (
          <div className="card pos" key={sym}>
            <div className="pos-n"><Mono symbol={sym} /><span><b className="sym">{sym}</b><small>Repay date</small></span></div>
            <div><Meter value={v} max={0.625} cap={0.5} width={18} /></div>
            <div><b className="num">$0.00</b><small>Owed</small></div>
            <span className="btn quiet">Repay</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function PositionsView() {
  const w = useWallet();
  return w.address ? <View address={w.address} /> : <SignedOut />;
}
