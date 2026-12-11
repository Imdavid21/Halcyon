"use client";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { feedState, lastFridayClose, nextMondayMaturity } from "../lib/schedule";

const HOUR = 3600_000;
const DESC = {
  frozen: ["Feeds frozen", "No price updates. No liquidations."],
  restart: ["Feed back on overnight prices", "Nothing is sold until the open."],
  session: ["Regular session", "Settlement is allowed."],
} as const;

function dur(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
  return d > 0 ? `${d}d ${h}h` : `${h}h ${m}m`;
}

/** The loan week: Friday feed stop to Monday maturity, with a marker for now. */
export function Week() {
  const reduce = useReducedMotion();
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => { setNow(new Date()); const t = setInterval(() => setNow(new Date()), 30_000); return () => clearInterval(t); }, []);
  if (!now) return <div style={{ minHeight: 150 }} />;

  let close = lastFridayClose(now);
  let maturity = nextMondayMaturity(new Date(close.getTime() + HOUR));
  if (now.getTime() > maturity.getTime()) {
    close = lastFridayClose(new Date(now.getTime() + 7 * 86400_000));
    maturity = nextMondayMaturity(new Date(close.getTime() + HOUR));
  }
  const span = maturity.getTime() - close.getTime();
  const pos = Math.min(1, Math.max(0, (now.getTime() - close.getTime()) / span));
  const inWindow = now.getTime() >= close.getTime() && now.getTime() <= maturity.getTime();
  const fs = feedState(now);
  const [title, sub] = DESC[fs.state];

  // Feed restart is about an hour before the open on the Sunday night schedule. Show the frozen block up to ~Sunday 20:00 ET.
  const restartAt = new Date(close.getTime() + 48 * HOUR);
  const frozenFrac = Math.min(0.97, Math.max(0.2, (restartAt.getTime() - close.getTime()) / span));
  const restartFrac = Math.min(0.99, (maturity.getTime() - 30 * 60_000 - close.getTime()) / span);
  const parts = [
    { cls: "frozen", w: frozenFrac, label: "Feeds frozen" },
    { cls: "restart", w: Math.max(0.02, restartFrac - frozenFrac), label: "" },
    { cls: "session", w: Math.max(0.02, 1 - restartFrac), label: "" },
  ];

  return (
    <div className="week" aria-label="This weekend loan window">
      <div className="week-bar" role="img" aria-label={`Loan window, ${Math.round(pos * 100)} percent elapsed`}>
        {parts.map((p, i) => (
          <motion.div key={i} className={`seg ${p.cls}`} style={{ width: `${p.w * 100}%` }}
            initial={reduce ? false : { scaleX: 0 }} animate={{ scaleX: 1 }}
            transition={{ delay: 0.15 + i * 0.28, duration: 0.7, ease: [0.2, 0.7, 0.2, 1] }}>
            {p.label}
          </motion.div>
        ))}
        {inWindow && (
          <motion.div className="now" initial={reduce ? false : { left: "0%" }} animate={{ left: `${pos * 100}%` }}
            transition={{ delay: 1.1, type: "spring", stiffness: 70, damping: 18 }} />
        )}
      </div>
      <div className="week-meta">
        <div>
          <b>{title}</b>
          <div className="muted small">{sub}</div>
        </div>
        <div style={{ textAlign: "right" }}>
          {inWindow ? (
            <>
              <b className="num">{dur(maturity.getTime() - now.getTime())}</b>
              <div className="muted small">to maturity, Mon {maturity.toLocaleString("en-US", { timeZone: "America/New_York", hour: "numeric", minute: "2-digit" })} ET</div>
            </>
          ) : (
            <>
              <b className="num">{dur(close.getTime() - now.getTime())}</b>
              <div className="muted small">until lenders must post, Fri 8:00 PM ET</div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
