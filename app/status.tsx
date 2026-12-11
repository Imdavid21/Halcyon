"use client";
import { useEffect, useState } from "react";
import { feedState, nextMondayMaturity } from "../lib/schedule";

const COPY = {
  frozen: ["Feeds frozen", "No price updates and no liquidations until Monday."],
  restart: ["Feed restarted on overnight prices", "No sales until the regular session opens."],
  session: ["Regular session", "Settlement is allowed at maturity."],
} as const;

function fmt(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
  return `${d}d ${h}h ${m}m`;
}

export default function Status() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => { setNow(new Date()); const t = setInterval(() => setNow(new Date()), 30_000); return () => clearInterval(t); }, []);
  if (!now) return <div className="status" style={{ minHeight: 84 }} />;
  const fs = feedState(now);
  const maturity = nextMondayMaturity(now);
  const [title, sub] = COPY[fs.state];
  return (
    <div className="status">
      <div>
        <b><span className={`dot ${fs.state}`} />{title}{fs.label ? ` (${fs.label})` : ""}</b>
        <small>{sub}</small>
      </div>
      <div>
        <small>Next maturity</small>
        <div className="big">{fmt(maturity.getTime() - now.getTime())}</div>
        <small>{maturity.toUTCString()}</small>
      </div>
    </div>
  );
}
