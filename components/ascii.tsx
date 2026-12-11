"use client";
import { useEffect, useRef } from "react";

export const BANNER = String.raw`    __  _____    __    ________  ______  _   __
   / / / /   |  / /   / ____/\ \/ / __ \/ | / /
  / /_/ / /| | / /   / /      \  / / / /  |/ /
 / __  / ___ |/ /___/ /___    / / /_/ / /|  /
/_/ /_/_/  |_/_____/\____/   /_/\____/_/ |_/`;

/** The wordmark as ASCII art. Decorative: the real name is next to it for screen readers. */
export function Banner({ className = "" }: { className?: string }) {
  return <pre className={`banner ${className}`} aria-hidden="true">{BANNER}</pre>;
}

const RAMP = " .:-=+*#%@";
/** A slow field of characters, drawn from layered sine waves. Stands in for a hero image. */
export function AsciiField() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const CW = 11, CH = 18;
    let raf = 0, last = 0, cols = 0, rows = 0, dpr = 1;
    const size = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      const r = cv.getBoundingClientRect();
      cv.width = Math.floor(r.width * dpr); cv.height = Math.floor(r.height * dpr);
      cols = Math.ceil(r.width / CW); rows = Math.ceil(r.height / CH);
    };
    const draw = (ms: number) => {
      const t = ms / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.font = `13px "JetBrains Mono Variable", ui-monospace, Menlo, monospace`;
      ctx.textBaseline = "top";
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const u = x / cols, v = y / rows;
          // two drifting bands, strongest near the top
          const a = Math.sin(u * 6.2 + t * 0.35 + Math.sin(v * 3 + t * 0.2) * 1.4);
          const b = Math.sin(u * 13 - t * 0.22 + v * 5);
          const n = (a * 0.65 + b * 0.35 + 1) / 2;
          const k = Math.max(0, n * (1.15 - v * 1.25));
          const i = Math.min(RAMP.length - 1, Math.floor(k * RAMP.length));
          if (i === 0) continue;
          ctx.fillStyle = `rgba(${60 + k * 70}, ${120 + k * 70}, 255, ${0.18 + k * 0.6})`;
          ctx.fillText(RAMP[i], x * CW, y * CH);
        }
      }
    };
    const loop = (ms: number) => { if (ms - last > 66) { last = ms; draw(ms); } raf = requestAnimationFrame(loop); };
    size(); draw(4000);
    if (!still) raf = requestAnimationFrame(loop);
    const onR = () => { size(); draw(performance.now()); };
    window.addEventListener("resize", onR);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", onR); };
  }, []);
  return <canvas ref={ref} className="asciifield" aria-hidden="true" />;
}

/** A text meter: [|||||||.........] */
export function Meter({ value, max, cap, width = 28 }: { value: number; max: number; cap?: number; width?: number }) {
  const filled = Math.round(Math.min(1, max > 0 ? value / max : 0) * width);
  const capAt = cap != null && max > 0 ? Math.round((cap / max) * width) : width;
  const cells = Array.from({ length: width }, (_, i) => (i < filled ? (i >= capAt ? "bad" : i >= capAt * 0.75 ? "warn" : "ok") : "off"));
  return (
    <span className="meter" aria-hidden="true">
      [{cells.map((c, i) => <i key={i} className={c}>{c === "off" ? "." : "|"}</i>)}]
    </span>
  );
}
