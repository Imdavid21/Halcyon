"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { useWallet } from "../lib/wallet";
import { short } from "../lib/markets";
import { Mark } from "./fx";

const I = {
  home: <path d="M4 11l8-7 8 7v8a1 1 0 01-1 1h-4v-6H9v6H5a1 1 0 01-1-1z" />,
  markets: <path d="M4 19V9m6 10V5m6 14v-7m4 7H2" />,
  borrow: <path d="M12 4v12m0 0l-5-5m5 5l5-5M5 20h14" />,
  lend: <path d="M12 20V8m0 0l-5 5m5-5l5 5M5 4h14" />,
  positions: <><rect x="4" y="6" width="16" height="13" rx="3" /><path d="M16 12.5h.01M4 10h16" /></>,
};
const TABS = [
  { href: "/", label: "Markets", icon: I.markets },
  { href: "/positions", label: "Portfolio", icon: I.positions },
  { href: "/about", label: "Guide", icon: <><path d="M5 4h10a3 3 0 013 3v13H8a3 3 0 01-3-3z" /><path d="M9 9h5m-5 4h5" /></> },
  { href: "/risk", label: "Risk", icon: <><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /><path d="M12 9v4m0 3h.01" /></> },
];
const DESK = TABS.map((t) => ({ href: t.href, label: t.label }));

const buzz = () => { try { navigator.vibrate?.(6); } catch { /* unsupported */ } };

export function Nav() {
  const path = usePathname();
  const w = useWallet();
  const [edge, setEdge] = useState(false);
  useEffect(() => {
    const f = () => setEdge(window.scrollY > 24);
    f(); window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, []);
  const on = (h: string) => (h === "/" ? path === "/" || path.startsWith("/markets") : path.startsWith(h));
  return (
    <>
      <nav className="nav" aria-label="Main" data-edge={edge ? 1 : 0}>
        <Link href="/" className="brand"><Mark />Halcyon</Link>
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
          <button className="btn blue small" onClick={() => { buzz(); w.login(); }} disabled={!w.configured || !w.ready} title={w.configured ? undefined : "Sign in is not set up on this site yet"}>Sign in</button>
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
