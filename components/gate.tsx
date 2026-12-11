"use client";
import type { ReactNode } from "react";
import { useWallet } from "../lib/wallet";

/** Shows children when signed in, otherwise a plain sign in prompt. */
export function Gate({ children }: { children: (address: `0x${string}`) => ReactNode }) {
  const w = useWallet();
  if (!w.configured) {
    return <div className="note warn">Wallets are not switched on for this deployment yet. The site owner needs to set NEXT_PUBLIC_PRIVY_APP_ID.</div>;
  }
  if (!w.address) {
    return (
      <div className="note">
        <p style={{ margin: "0 0 14px" }}>Sign in with email, Google or a wallet. An embedded wallet on Base is created for you if you do not have one.</p>
        <button className="btn" onClick={w.login} disabled={!w.ready}>Sign in</button>
      </div>
    );
  }
  return <>{children(w.address)}</>;
}
