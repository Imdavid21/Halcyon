"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { useWallet } from "../lib/wallet";
import { short } from "../lib/markets";

const I = {
  home: <path d="M4 11l8-7 8 7v8a1 1 0 01-1 1h-4v-6H9v6H5a1 1 0 01-1-1z" />,
  markets: <path d="M4 19V9m6 10V5m6 14v-7m4 7H2" />,
  borrow: <path d="M12 4v12m0 0l-5-5m5 5l5-5M5 20h14" />,
  lend: <path d="M12 20V8m0 0l-5 5m5-5l5 5M5 4h14" />,
  positions: <><rect x="4" y="6" width="16" height="13" rx="3" /><path d="M16 12.5h.01M4 10h16" /></>,
};
const TABS = [
  { href: "/", label: "Home", icon: I.home },
  { href: "/markets", label: "Markets", icon: I.markets },
  { href: "/borrow", label: "Borrow", icon: I.borrow },
  { href: "/lend", label: "Lend", icon: I.lend },
  { href: "/positions", label: "Wallet", icon: I.positions },
];
const DESK = [...TABS.map((t) => ({ href: t.href, label: t.label === "Wallet" ? "Positions" : t.label })), { href: "/risk", label: "Risk" }];

const buzz = () => { try { navigator.vibrate?.(6); } catch { /* unsupported */ } };

export function Nav() {
  const path = usePathname();
  const w = useWallet();
  const on = (h: string) => (h === "/" ? path === "/" : path.startsWith(h));
  return (
    <>
      <nav className="nav" aria-label="Main">
        <Link href="/" className="brand"><span className="mark" />Halcyon</Link>
        <div className="links">
          {DESK.map((l) => (
            <Link key={l.href} href={l.href} aria-current={on(l.href) ? "page" : undefined}>
              {on(l.href) && <motion.span layoutId="navpill" className="pillbg" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
              {l.label}
            </Link>
          ))}
        </div>
        {w.address ? (
          <button className="btn quiet small" onClick={w.logout} title="Sign out">{short(w.address)}</button>
        ) : (
          <button className="btn small" onClick={() => { buzz(); w.login(); }} disabled={!w.configured || !w.ready}>Sign in</button>
        )}
      </nav>
      <nav className="tabs" aria-label="Sections">
        {TABS.map((t) => (
          <Link key={t.href} href={t.href} className="tab" aria-current={on(t.href) ? "page" : undefined} onClick={buzz}>
            {on(t.href) && <motion.span layoutId="tabbg" className="bg" transition={{ type: "spring", stiffness: 520, damping: 34 }} />}
            <motion.svg viewBox="0 0 24 24" whileTap={{ scale: 0.82 }} animate={{ y: on(t.href) ? -1 : 0 }}>{t.icon}</motion.svg>
            <span>{t.label}</span>
          </Link>
        ))}
      </nav>
    </>
  );
}
