// Weekend and holiday schedule for the stock feeds. All times are derived in America/New_York
// so daylight saving is handled by the platform, not by hard coded UTC offsets.

export type FeedState = "frozen" | "restart" | "session";

const TZ = "America/New_York";

export interface EtParts { y: number; mo: number; d: number; h: number; mi: number; dow: number }

export function etParts(date: Date): EtParts {
  const f = new Intl.DateTimeFormat("en-US", {
    timeZone: TZ, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric",
    hour: "numeric", minute: "numeric", weekday: "short",
  });
  const p: Record<string, string> = {};
  for (const x of f.formatToParts(date)) p[x.type] = x.value;
  const dows = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return { y: +p.year, mo: +p.month, d: +p.day, h: +p.hour, mi: +p.minute, dow: dows.indexOf(p.weekday) };
}

// Convert an Eastern wall clock time to a UTC Date by searching around the naive guess.
export function etToUtc(y: number, mo: number, d: number, h: number, mi: number): Date {
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  for (const offsetH of [4, 5]) {
    const t = new Date(guess + offsetH * 3600_000);
    const p = etParts(t);
    if (p.y === y && p.mo === mo && p.d === d && p.h === h && p.mi === mi) return t;
  }
  throw new Error("invalid eastern time");
}

// Extra closures beyond a normal weekend. Each is [start, end] in Eastern wall clock.
// Dec 24 to Dec 27 is from the 23/5 schedule notes. Jan 1 2027 is an ASSUMPTION (same rule), unconfirmed.
export interface Closure { label: string; start: [number, number, number, number, number]; end: [number, number, number, number, number]; confirmed: boolean }
export const HOLIDAY_CLOSURES: Closure[] = [
  { label: "Christmas 2026", start: [2026, 12, 24, 17, 0], end: [2026, 12, 27, 20, 0], confirmed: true },
  { label: "New Year 2027", start: [2026, 12, 31, 17, 0], end: [2027, 1, 3, 20, 0], confirmed: false },
];


/** Feed state for a moment in time. frozen: no updates. restart: feed live but only overnight prices until Monday 09:30 ET. */
export function feedState(now: Date): { state: FeedState; label?: string } {
  for (const c of HOLIDAY_CLOSURES) {
    const s = etToUtc(...c.start), e = etToUtc(...c.end);
    if (now >= s && now < e) return { state: "frozen", label: c.label };
    // after a holiday restart, restart state until the next regular open (09:30 ET next trading day)
    const reopen = new Date(e.getTime() + 13.5 * 3600_000);
    if (now >= e && now < reopen) return { state: "restart", label: c.label };
  }
  const p = etParts(now);
  const mins = p.h * 60 + p.mi;
  if (p.dow === 6) return { state: "frozen" };
  if (p.dow === 5 && mins >= 20 * 60) return { state: "frozen" };
  if (p.dow === 0 && mins < 20 * 60) return { state: "frozen" };
  if (p.dow === 0) return { state: "restart" };
  if (p.dow === 1 && mins < 9 * 60 + 30) return { state: "restart" };
  return { state: "session" };
}

/** Next Monday 09:35 ET maturity strictly after `now`. */
export function nextMondayMaturity(now: Date): Date {
  const p = etParts(now);
  let add = (1 - p.dow + 7) % 7;
  let d = etToUtc(p.y, p.mo, p.d, 9, 35);
  d = new Date(d.getTime() + add * 86400_000);
  let dp = etParts(d);
  if (dp.h !== 9 || dp.mi !== 35) d = etToUtc(dp.y, dp.mo, dp.d, 9, 35);
  if (d.getTime() <= now.getTime()) {
    d = new Date(d.getTime() + 7 * 86400_000);
    dp = etParts(d);
    if (dp.h !== 9 || dp.mi !== 35) d = etToUtc(dp.y, dp.mo, dp.d, 9, 35);
  }
  return d;
}

export function nextMondayMaturityUnix(now: Date): number {
  return Math.floor(nextMondayMaturity(now).getTime() / 1000);
}

/** Start of the most recent normal weekend freeze (Friday 20:00 ET) at or before `now`. */
export function lastFridayClose(now: Date): Date {
  const p = etParts(now);
  const daysBack = (p.dow - 5 + 7) % 7;
  let cand = new Date(etToUtc(p.y, p.mo, p.d, 20, 0).getTime() - daysBack * 86400_000);
  const cp = etParts(cand);
  if (cp.h !== 20) cand = etToUtc(cp.y, cp.mo, cp.d, 20, 0);
  if (cand.getTime() > now.getTime()) {
    cand = new Date(cand.getTime() - 7 * 86400_000);
    const c2 = etParts(cand);
    if (c2.h !== 20) cand = etToUtc(c2.y, c2.mo, c2.d, 20, 0);
  }
  return cand;
}
