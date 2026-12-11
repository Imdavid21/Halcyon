"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { PrivyProvider, usePrivy, useWallets } from "@privy-io/react-auth";
import { createWalletClient, custom, type Address, type WalletClient } from "viem";
import { base } from "viem/chains";

export interface WalletCtx {
  configured: boolean;
  ready: boolean;
  address?: Address;
  /** How the person signed in: their own browser wallet, or an account made with email or Google. */
  via?: "wallet" | "account";
  login: () => void;
  logout: () => void;
  getWalletClient: () => Promise<WalletClient>;
}

const Ctx = createContext<WalletCtx>({
  configured: true, ready: true, login: () => {}, logout: () => {},
  getWalletClient: async () => { throw new Error("Sign in first."); },
});
export const useWallet = () => useContext(Ctx);

type Eip1193 = {
  request: (a: { method: string; params?: unknown[] }) => Promise<unknown>;
  on?: (e: string, f: (a: string[]) => void) => void;
  removeListener?: (e: string, f: (a: string[]) => void) => void;
};
const injected = () => (typeof window === "undefined" ? undefined : (window as unknown as { ethereum?: Eip1193 }).ethereum);
const KEY = "halcyon.wallet";
const remember = (on: boolean) => { try { if (on) localStorage.setItem(KEY, "1"); else localStorage.removeItem(KEY); } catch { /* storage unavailable */ } };
const remembered = () => { try { return localStorage.getItem(KEY) === "1"; } catch { return false; } };
const BASE_HEX = `0x${base.id.toString(16)}`;

/** A wallet the browser already has (MetaMask, Coinbase Wallet, Rabby and the like), used directly. */
function useBrowserWallet() {
  const [address, setAddress] = useState<Address>();
  useEffect(() => {
    const eth = injected();
    if (!eth) return;
    const onAccounts = (a: string[]) => { setAddress(remembered() && a[0] ? (a[0] as Address) : undefined); };
    if (remembered()) eth.request({ method: "eth_accounts" }).then((a) => onAccounts(a as string[])).catch(() => {});
    eth.on?.("accountsChanged", onAccounts);
    return () => eth.removeListener?.("accountsChanged", onAccounts);
  }, []);
  const connect = useCallback(async () => {
    const eth = injected();
    if (!eth) throw new Error("No wallet was found in this browser. Open this site inside your wallet app, or use email.");
    const a = (await eth.request({ method: "eth_requestAccounts" })) as string[];
    if (!a[0]) throw new Error("The wallet did not share an address.");
    remember(true); setAddress(a[0] as Address);
  }, []);
  const disconnect = useCallback(() => { remember(false); setAddress(undefined); }, []);
  const client = useCallback(async (): Promise<WalletClient> => {
    const eth = injected();
    if (!eth || !address) throw new Error("Connect your wallet first.");
    try {
      await eth.request({ method: "wallet_switchEthereumChain", params: [{ chainId: BASE_HEX }] });
    } catch (e) {
      if ((e as { code?: number }).code !== 4902) throw e;
      await eth.request({ method: "wallet_addEthereumChain", params: [{ chainId: BASE_HEX, chainName: "Base", nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 }, rpcUrls: ["https://mainnet.base.org"], blockExplorerUrls: ["https://basescan.org"] }] });
    }
    return createWalletClient({ account: address, chain: base, transport: custom(eth) });
  }, [address]);
  return { address, connect, disconnect, client };
}

type Account = { ready: boolean; address?: Address; login: () => void; logout: () => void; client: () => Promise<WalletClient> };

/** Owns the sign in chooser and merges the two ways in. A connected browser wallet wins over an account. */
function Shell({ children, account }: { children: ReactNode; account?: Account }) {
  const bw = useBrowserWallet();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const first = useRef<HTMLButtonElement>(null);
  const address = bw.address ?? account?.address;

  useEffect(() => { if (address) setOpen(false); }, [address]);
  useEffect(() => {
    if (!open) return;
    setMsg(null); first.current?.focus();
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);

  const value = useMemo<WalletCtx>(() => ({
    configured: true,
    ready: true,
    address,
    via: bw.address ? "wallet" : account?.address ? "account" : undefined,
    login: () => setOpen(true),
    logout: () => { if (bw.address) bw.disconnect(); else account?.logout(); },
    getWalletClient: () => (bw.address ? bw.client() : account?.address ? account.client() : Promise.reject(new Error("Sign in first."))),
  }), [address, bw, account]);

  const useWalletOption = async () => {
    setBusy(true); setMsg(null);
    try { await bw.connect(); } catch (e) {
      const m = String((e as { message?: unknown })?.message ?? "");
      setMsg((e as { code?: number })?.code === 4001 || /reject|denied/i.test(m) ? "The request was declined in your wallet." : m.startsWith("No wallet") || m.startsWith("The wallet") ? m : "The wallet could not connect. Try again.");
    } finally { setBusy(false); }
  };

  return (
    <Ctx.Provider value={value}>
      {children}
      {open && (
        <div className="overlay" onClick={() => setOpen(false)}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="signin-h" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h2 id="signin-h">Sign in to Halcyon</h2>
              <button className="x" aria-label="Close" onClick={() => setOpen(false)}>x</button>
            </div>
            <button ref={first} className="opt" onClick={useWalletOption} disabled={busy}>
              <b>Use my crypto wallet</b>
              <small>MetaMask, Coinbase Wallet, Rabby or any wallet in this browser</small>
            </button>
            <button className="opt" onClick={() => { setOpen(false); account?.login(); }} disabled={!account || !account.ready}>
              <b>Use email or Google</b>
              <small>{account ? "A wallet on Base is created for you" : "Unavailable right now"}</small>
            </button>
            {msg && <div className="note warn" role="alert">{msg}</div>}
          </div>
        </div>
      )}
    </Ctx.Provider>
  );
}

function PrivyBridge({ children }: { children: ReactNode }) {
  const { ready, authenticated, login, logout } = usePrivy();
  const { wallets } = useWallets();
  const wallet = wallets.find((w) => w.walletClientType === "privy") ?? wallets[0];
  const account = useMemo<Account>(() => ({
    ready,
    address: authenticated && wallet ? (wallet.address as Address) : undefined,
    login: () => login(),
    logout: () => { void logout(); },
    client: async () => {
      if (!wallet) throw new Error("Sign in first.");
      await wallet.switchChain(base.id);
      const provider = await wallet.getEthereumProvider();
      return createWalletClient({ account: wallet.address as Address, chain: base, transport: custom(provider) });
    },
  }), [ready, authenticated, wallet, login, logout]);
  return <Shell account={account}>{children}</Shell>;
}

export function WalletProvider({ children }: { children: ReactNode }) {
  const appId = process.env.NEXT_PUBLIC_PRIVY_APP_ID;
  if (!appId) return <Shell>{children}</Shell>;
  return (
    <PrivyProvider
      appId={appId}
      config={{
        defaultChain: base,
        supportedChains: [base],
        embeddedWallets: { ethereum: { createOnLogin: "users-without-wallets" } },
        appearance: { theme: "dark", accentColor: "#1554F0" },
        loginMethods: ["email", "google"],
      }}
    >
      <PrivyBridge>{children}</PrivyBridge>
    </PrivyProvider>
  );
}
