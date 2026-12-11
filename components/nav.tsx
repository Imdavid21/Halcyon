"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { useWallet } from "../lib/wallet";
import { short } from "../lib/markets";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/markets", label: "Markets" },
  { href: "/borrow", label: "Borrow" },
  { href: "/lend", label: "Lend" },
  { href: "/positions", label: "Positions" },
  { href: "/risk", label: "Risk" },
];

export function Nav() {
  const path = usePathname();
  const w = useWallet();
  return (
    <nav className="nav" aria-label="Main">
      <Link href="/" className="brand"><span className="mark" />Halcyon</Link>
      <div className="links">
        {LINKS.map((l) => {
          const active = l.href === "/" ? path === "/" : path.startsWith(l.href);
          return (
            <Link key={l.href} href={l.href} aria-current={active ? "page" : undefined}>
              {active && <motion.span layoutId="navpill" className="pillbg" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
              {l.label}
            </Link>
          );
        })}
      </div>
      {w.address ? (
        <button className="btn quiet small" onClick={w.logout} title="Sign out">{short(w.address)}</button>
      ) : (
        <button className="btn small" onClick={w.login} disabled={!w.configured || !w.ready}>Sign in</button>
      )}
    </nav>
  );
}
