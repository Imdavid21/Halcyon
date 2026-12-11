"use client";
import type { Address } from "viem";
import { Gate } from "./gate";
import { Stagger, Item, Num } from "./motion";
import { useBalances } from "./useBalances";
import { useEffect, useState } from "react";
import type { Hex } from "viem";
import { useMarkets, termLabel } from "./markets-data";
import { TxStatus, useTx } from "./tx";
import { useWallet } from "../lib/wallet";
import { readPosition, exitEarly } from "../lib/exit";

type Pos = { marketId: Hex; symbol: string; label: string; credit: bigint; debt: bigint };

function Loans({ address }: { address: Address }) {
  const { markets, loading } = useMarkets();
  const wallet = useWallet();
  const tx = useTx();
  const [pos, setPos] = useState<Pos[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    if (loading || markets.length === 0) { if (!loading) setPos([]); return; }
    let live = true;
    (async () => {
      try {
        const wc = await wallet.getWalletClient();
        const rows = await Promise.all(markets.map(async (m) => {
          const p = await readPosition(wc, address, m.marketId as Hex);
          return { marketId: m.marketId as Hex, symbol: m.symbol, label: termLabel(m), ...p };
        }));
        if (live) setPos(rows.filter((r) => r.credit > 0n || r.debt > 0n));
      } catch (e) { if (live) setErr(e instanceof Error ? e.message.split("\n")[0] : "Could not read loans"); }
    })();
    return () => { live = false; };
  }, [markets, loading, address, wallet]);

  const usd = (n: bigint) => (Number(n) / 1e6).toLocaleString("en-US", { style: "currency", currency: "USD" });
  const exit = (p: Pos) => { setBusy(p.marketId); tx.run(async (step) => {
    const wc = await wallet.getWalletClient();
    return exitEarly({ walletClient: wc, account: address, marketId: p.marketId, units: p.credit, onStep: step });
  }).finally(() => setBusy(null)); };

  return (
    <>
      <h2 style={{ marginTop: 40 }}>Loans</h2>
      {err && <div className="note warn">Could not read loans: {err}</div>}
      {!err && pos === null && <div className="skel" style={{ width: "60%" }} />}
      {pos && pos.length === 0 && <div className="note">No open loans or lending positions yet. Lend or borrow from the tabs below and they show up here.</div>}
      {pos && pos.map((p) => (
        <div className="card" key={p.marketId} style={{ marginBottom: 12 }}>
          <div className="row" style={{ justifyContent: "space-between" }}>
            <div><b className="sym" style={{ fontSize: 18 }}>{p.symbol}</b><div className="muted small">Matures {p.label}</div></div>
            <div style={{ textAlign: "right" }}>
              {p.credit > 0n && <><b>{usd(p.credit)}</b><div className="muted small">Lent, paid at maturity</div></>}
              {p.debt > 0n && <><b>{usd(p.debt)}</b><div className="muted small">Owed</div></>}
            </div>
          </div>
          {p.credit > 0n && (
            <button className="btn quiet wide" style={{ marginTop: 14 }} disabled={busy === p.marketId} onClick={() => exit(p)}>Exit early</button>
          )}
        </div>
      ))}
      <TxStatus state={tx.state} />
    </>
  );
}

function View({ address }: { address: Address }) {
  const { usdc, stocks, error } = useBalances(address);
  return (
    <>
      {error && <div className="note bad" style={{ marginBottom: 16 }}>{error}</div>}
      <h2>Wallet</h2>
      <Stagger className="list">
        <Item>
          <div className="item">
            <div><span className="sym">USDC</span><small>Base</small></div>
            <div>{usdc ? <b><Num value={usdc.value} decimals={2} prefix="$" /></b> : <span className="muted">Reading</span>}</div>
            <div />
          </div>
        </Item>
        {stocks.map((s) => (
          <Item key={s.symbol}>
            <div className="item">
              <div><span className="sym">{s.symbol}</span><small>{s.price ? `$${s.price.toFixed(2)} per token` : "Price unreadable"}</small></div>
              <div><b><Num value={s.value} decimals={4} /></b><small>Tokens</small></div>
              <div>{s.price ? <b><Num value={s.value * s.price} decimals={2} prefix="$" /></b> : null}<small>Value</small></div>
            </div>
          </Item>
        ))}
      </Stagger>
      <Loans address={address} />
      <div className="note" style={{ marginTop: 24 }}>Repay borrowed USDC before the loan matures. Exit early sells your loan to the best open bid at a discount to what it pays at maturity.</div>
    </>
  );
}

export function PositionsView() {
  return <Gate>{(a) => <View address={a} />}</Gate>;
}
