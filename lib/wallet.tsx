"use client";
import { createContext, useContext, useMemo, type ReactNode } from "react";
import { PrivyProvider, usePrivy, useWallets } from "@privy-io/react-auth";
import { createWalletClient, custom, type Address, type WalletClient } from "viem";
import { base } from "viem/chains";
import { DATA_SUFFIX } from "./builder";

export interface WalletCtx {
  configured: boolean;
  ready: boolean;
  address?: Address;
  login: () => void;
  logout: () => void;
  getWalletClient: () => Promise<WalletClient>;
}

const Ctx = createContext<WalletCtx>({
  configured: false, ready: true, login: () => {}, logout: () => {},
  getWalletClient: async () => { throw new Error("Sign in is unavailable right now."); },
});
export const useWallet = () => useContext(Ctx);

function PrivyBridge({ children }: { children: ReactNode }) {
  const { ready, authenticated, login, logout } = usePrivy();
  const { wallets } = useWallets();
  const wallet = wallets.find((w) => w.walletClientType === "privy") ?? wallets[0];
  const value = useMemo<WalletCtx>(() => ({
    configured: true,
    ready,
    address: authenticated && wallet ? (wallet.address as Address) : undefined,
    login: () => login(),
    logout: () => { void logout(); },
    getWalletClient: async () => {
      if (!wallet) throw new Error("Sign in first.");
      await wallet.switchChain(base.id);
      const provider = await wallet.getEthereumProvider();
      // dataSuffix tags every transaction sent through this client with the Base Builder Code.
      return createWalletClient({ account: wallet.address as Address, chain: base, transport: custom(provider), dataSuffix: DATA_SUFFIX });
    },
  }), [ready, authenticated, wallet, login, logout]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function WalletProvider({ children }: { children: ReactNode }) {
  const appId = process.env.NEXT_PUBLIC_PRIVY_APP_ID;
  if (!appId) return <>{children}</>;
  return (
    <PrivyProvider
      appId={appId}
      config={{
        defaultChain: base,
        supportedChains: [base],
        embeddedWallets: { ethereum: { createOnLogin: "users-without-wallets" } },
        appearance: { theme: "light", accentColor: "#0000FF", showWalletLoginFirst: false },
        loginMethods: ["email", "google", "wallet"],
      }}
    >
      <PrivyBridge>{children}</PrivyBridge>
    </PrivyProvider>
  );
}
