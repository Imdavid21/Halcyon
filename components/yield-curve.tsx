"use client";
import type { LiveMarket } from "../lib/midnight";
import { termLabel } from "./markets-data";

/** Borrow rate by maturity for one stock. Tap a point to pick that term. */
export function YieldCurve({ terms, selected, onPick }: { terms: LiveMarket[]; selected?: string; onPick: (m: LiveMarket) => void }) {
  const pts = terms.filter((t) => t.aprPct != null && !Number.isNaN(t.aprPct));
  if (pts.length < 2) return <p className="muted small" style={{ margin: 0 }}>The curve appears once at least two maturities have lender offers.</p>;
  const W = 640, H = 220, L = 44, R = 16, T = 16, B = 34;
  const ys = pts.map((p) => p.aprPct as number);
  const lo = Math.min(...ys), hi = Math.max(...ys);
  const pad = Math.max(0.05, (hi - lo) * 0.25);
  const y0 = Math.max(0, lo - pad), y1 = hi + pad;
  const x = (i: number) => L + (i * (W - L - R)) / (pts.length - 1);
  const y = (v: number) => T + (1 - (v - y0) / (y1 - y0)) * (H - T - B);
  const d = pts.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.aprPct as number).toFixed(1)}`).join(" ");
  const ticks = [y0, (y0 + y1) / 2, y1];
  return (
    <svg className="curve" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Borrow rate by maturity">
      {ticks.map((t) => (
        <g key={t}>
          <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} className="grid" />
          <text x={L - 8} y={y(t) + 4} textAnchor="end">{t.toFixed(2)}%</text>
        </g>
      ))}
      <defs><linearGradient id="curvefill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#2fd9c8" stopOpacity=".28" /><stop offset="1" stopColor="#2fd9c8" stopOpacity="0" /></linearGradient></defs>
      <path d={`${d} L${x(pts.length - 1).toFixed(1)},${H - B} L${x(0).toFixed(1)},${H - B} Z`} className="area" />
      <path d={d} className="line" pathLength={1} />
      {pts.map((p, i) => (
        <g key={p.marketId} className="pt" tabIndex={0} role="button" aria-label={`${termLabel(p)}, ${(p.aprPct as number).toFixed(2)} percent`} aria-pressed={p.marketId === selected}
          onClick={() => onPick(p)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPick(p); } }}>
          <rect x={Math.max(0, x(i) - (W - L - R) / (pts.length - 1) / 2)} y={0} width={(W - L - R) / (pts.length - 1)} height={H} className="hit" />
          <circle cx={x(i)} cy={y(p.aprPct as number)} r={p.marketId === selected ? 7 : 5} className={p.marketId === selected ? "dot on" : "dot"} />
          <text x={x(i)} y={H - 10} textAnchor={i === 0 ? "start" : i === pts.length - 1 ? "end" : "middle"}>{termLabel(p)}</text>
        </g>
      ))}
    </svg>
  );
}
