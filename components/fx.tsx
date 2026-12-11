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

const HUE: Record<string, number> = { NVDAc: 150, AAPLc: 205, METAc: 228, GOOGLc: 38 };
/** A ticker tile in the stock's own hue. Not a logo. */
export function Mono({ symbol, big = false }: { symbol: string; big?: boolean }) {
  return <span className={big ? "mono big" : "mono"} style={{ ["--h" as string]: HUE[symbol] ?? 180 }} aria-hidden="true">{symbol[0]}</span>;
}

/** The Halcyon mark: a sun sitting on a still horizon. */
export function Mark({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" stroke="#97FCE4" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
      <path d="M7 18a9 9 0 0118 0" /><path d="M3 18h26" /><path d="M9 23.5h14" /><path d="M13 28h6" />
    </svg>
  );
}
