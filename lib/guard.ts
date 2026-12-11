import { feedState } from "./schedule";

export interface GuardInput {
  now: Date;
  maturity: Date;
  /** unix seconds of the last feed updates, newest first */
  updates: number[];
  price: number;
  lastGoodPrice: number;
  boundsPct?: number;
  sequencerUp: boolean;
  extensionsUsed?: number;
  maxExtensions?: number;
}

export type Decision =
  | { action: "settle" }
  | { action: "wait"; reason: string }
  | { action: "extend"; reason: string }
  | { action: "halt"; reason: string };

/** Decide whether the keeper may sell collateral. Never settles on a Sunday print or before maturity. */
export function settlementDecision(g: GuardInput): Decision {
  const boundsPct = g.boundsPct ?? 0.35;
  const maxExt = g.maxExtensions ?? 3;
  if (g.now < g.maturity) return { action: "wait", reason: "before maturity" };
  if (!g.sequencerUp) return { action: "wait", reason: "sequencer down" };

  const fs = feedState(g.now);
  if (fs.state !== "session") return { action: "wait", reason: `feed state ${fs.state}` };

  // regular session open is 09:30 ET. maturity is 09:35 ET, so two updates after the open are required.
  const openMs = g.maturity.getTime() - 5 * 60_000;
  const fresh = g.updates.filter((u) => u * 1000 >= openMs);
  if (fresh.length < 2) {
    if ((g.extensionsUsed ?? 0) >= maxExt) return { action: "halt", reason: "stale feed, extensions exhausted" };
    const lateMs = g.maturity.getTime() + 60 * 60_000;
    if (g.now.getTime() > lateMs) return { action: "extend", reason: "feed still stale after 60 minutes" };
    return { action: "wait", reason: "need two fresh updates after the open" };
  }

  const move = Math.abs(g.price / g.lastGoodPrice - 1);
  if (move > boundsPct) {
    if ((g.extensionsUsed ?? 0) >= maxExt) return { action: "halt", reason: "price outside bounds, extensions exhausted" };
    return { action: "extend", reason: `price moved ${(move * 100).toFixed(1)}%, outside bounds` };
  }
  return { action: "settle" };
}
