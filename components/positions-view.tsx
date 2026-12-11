"use client";
import type { Address } from "viem";
import { Gate } from "./gate";
import { Stagger, Item, Num } from "./motion";
import { useBalances } from "./useBalances";

function View({ address }: { address: Address }) {
  const { usdc, stocks, error } = useBalances(address);
  return (
    <>
      {error && <div className="note bad" style={{ marginBottom: 16 }}>{error}</div>}
      <h2>Wallet</h2>
      <Stagger className="list">
        <Item>
          <div className="item" style={{ gridTemplateColumns: "1.2fr 1fr 1fr" }}>
            <div><span className="sym">USDC</span><small>Base</small></div>
            <div>{usdc ? <b><Num value={usdc.value} decimals={2} prefix="$" /></b> : <span className="muted">Reading</span>}</div>
            <div />
          </div>
        </Item>
        {stocks.map((s) => (
          <Item key={s.symbol}>
            <div className="item" style={{ gridTemplateColumns: "1.2fr 1fr 1fr" }}>
              <div><span className="sym">{s.symbol}</span><small>{s.price ? `$${s.price.toFixed(2)} per token` : "Price unreadable"}</small></div>
              <div><b><Num value={s.value} decimals={4} /></b><small>Tokens</small></div>
              <div>{s.price ? <b><Num value={s.value * s.price} decimals={2} prefix="$" /></b> : null}<small>Value</small></div>
            </div>
          </Item>
        ))}
      </Stagger>
      <div className="note" style={{ marginTop: 32 }}>Open loans and offers appear here once the Midnight position reader is wired in. Until then, track a loan on the market page of Morpho, and repay before Monday 9:35 AM ET.</div>
    </>
  );
}

export function PositionsView() {
  return <Gate>{(a) => <View address={a} />}</Gate>;
}
