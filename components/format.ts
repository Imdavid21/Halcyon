import type { LiveMarket } from "../lib/midnight";

export const usd = (n: number, d = 2) => n.toLocaleString("en-US", { style: "currency", currency: "USD", minimumFractionDigits: d, maximumFractionDigits: d });
export const usdShort = (n: number) => (n >= 1e6 ? `$${(n / 1e6).toFixed(2)}M` : n >= 1e3 ? `$${(n / 1e3).toFixed(2)}K` : usd(n));
export const pct = (n: number, d = 2) => `${n.toFixed(d)}%`;
export const dateLong = (unix: number) => new Date(unix * 1000).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "America/New_York" });
export const daysLeft = (m: LiveMarket) => Math.max(0, Math.round(m.days));
export const goodApr = (m?: LiveMarket) => (m && m.aprPct != null && !Number.isNaN(m.aprPct) ? m.aprPct : null);

/** Walk the lender offers to fill `amount` USDC. Returns the blended fee in bps, or null when there is not enough on offer. */
export function fillFee(m: LiveMarket | undefined, amount: number): { feeBps: number; aprPct: number } | null {
  if (!m || amount <= 0) return null;
  let left = amount, cost = 0, apr = 0;
  for (const l of m.bids) {
    const take = Math.min(left, l.usdc);
    cost += take * l.feeBps; apr += take * l.aprPct; left -= take;
    if (left <= 1e-9) return { feeBps: cost / amount, aprPct: apr / amount };
  }
  return null;
}

/** Dollar amounts that may be tiny, such as interest on a few dollars for a few days. */
export const usdFine = (n: number) => (n > 0 && n < 0.01 ? "under $0.01" : usd(n));
