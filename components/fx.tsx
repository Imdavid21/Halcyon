"use client";
import { useEffect } from "react";

/** Feeds the pointer position to whichever surface is under it, for the edge glow. */
export function Fx() {
  useEffect(() => {
    if (window.matchMedia("(hover: none)").matches) return;
    const move = (e: PointerEvent) => {
      const el = (e.target as HTMLElement | null)?.closest?.(".card, .panel, .mtable, .quote") as HTMLElement | null;
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${e.clientX - r.left}px`);
      el.style.setProperty("--my", `${e.clientY - r.top}px`);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, []);
  return null;
}

import { useState } from "react";

/** An image can fail before React attaches onError, so check it once it mounts too. */
const failed = (set: (b: boolean) => void) => (el: HTMLImageElement | null) => { if (el && el.complete && el.naturalWidth === 0) set(true); };

const cdn = (symbol: string) => `https://cdn.morpho.org/assets/logos/${symbol.toLowerCase()}.svg`;
/** The token's logo from the Morpho asset list. Falls back to an ASCII tile when none loads. */
export function Mono({ symbol, big = false }: { symbol: string; big?: boolean }) {
  const [bad, setBad] = useState(false);
  const size = big ? 44 : 36;
  if (bad) return <span className={big ? "mono big" : "mono"} aria-hidden="true">[{symbol[0]}]</span>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img className={big ? "tokimg big" : "tokimg"} src={cdn(symbol)} width={size} height={size} alt="" ref={failed(setBad)} onError={() => setBad(true)} />;
}
/** Small token logo for inline labels such as USDC. */
export function Tok({ symbol, size = 18 }: { symbol: string; size?: number }) {
  const [bad, setBad] = useState(false);
  if (bad) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="tokimg sm" src={cdn(symbol)} width={size} height={size} alt="" ref={failed(setBad)} onError={() => setBad(true)} />;
}
/** Base chain logo from the DefiLlama icon set. Hidden if it does not load. */
export function BaseIcon({ size = 16 }: { size?: number }) {
  const [bad, setBad] = useState(false);
  if (bad) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="tokimg sm" src="https://icons.llamao.fi/icons/chains/rsz_base.jpg" width={size} height={size} alt="Base" title="Base" ref={failed(setBad)} onError={() => setBad(true)} />;
}

/** The Halcyon mark: a still wave held in brackets. */
export function Mark({ size = 24 }: { size?: number }) {
  return <span className="amark" style={{ fontSize: size * 0.72 }} aria-hidden="true">[~]</span>;
}
