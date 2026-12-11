import { MidnightApi } from "@morpho-org/morpho-sdk/midnight-api";
import type { Address } from "viem";
import { MARKETS } from "./markets";
import { etParts } from "./schedule";

export const BASE_ID = 8453;
const WAD = 10n ** 18n;

export interface LiveMarket {
  symbol: string;
  marketId: string;
  maturity: number;
  lltv: number;
  collateralIndex: number;
  bestBidFeeBps: number | null; // what a borrower pays, from the best lender bid
  bestAskFeeBps: number | null;
  bidDepthUsdc: number;
  bidTick: number | null;
  weekend: boolean; // matures Monday morning ET
  days: number;
  aprPct: number | null; // best bid fee annualized
  oracle: string; // Morpho oracle for this collateral
  bids: OfferLevel[]; // lender offers, cheapest for a borrower first
  collaterals: number; // how many collateral tokens this market accepts
}
export interface OfferLevel { feeBps: number; aprPct: number; usdc: number }

/** Every book for these tokens. Follows the cursor, and steps the page size down because the API rejects sizes it does not like. */
async function fetchBooksSafe(tokens: Address[]) {
  let last: unknown;
  for (const limit of [50, 20, undefined]) {
    try {
      const all = [];
      let cursor: string | undefined;
      for (let page = 0; page < 12; page++) {
        const res = await MidnightApi.fetchBooks({ chainIds: [BASE_ID], collateralTokens: tokens, ...(limit ? { limit } : {}), ...(cursor ? { cursor } : {}) });
        all.push(...res.data);
        cursor = res.cursor ?? undefined;
        if (!cursor || res.data.length === 0) break;
      }
      return { data: all };
    } catch (e) { last = e; }
  }
  throw last;
}
/** The list call returns only a few price levels per book, so read each book again with more depth. */
async function deepBids(marketId: string, fallback: readonly { price: string; assets: string; tick: number }[]) {
  try {
    const one = await MidnightApi.fetchBook({ marketId: marketId as `0x${string}`, depth: 30 });
    return one.data.bids;
  } catch { return fallback; }
}
function describe(e: unknown): string {
  if (!(e instanceof Error)) return "Midnight API unreachable";
  const d = (e as { details?: unknown }).details;
  return d ? `${e.message} (${JSON.stringify(d).slice(0, 160)})` : e.message;
}

/** Price p of one unit (pays 1 loan token at maturity). Fee to a borrower = 1/p - 1, in basis points. */
export function priceToFeeBps(priceWad: string): number {
  const p = Number((BigInt(priceWad) * 1_000_000n) / WAD) / 1_000_000;
  if (p <= 0 || p > 1) return NaN;
  return (1 / p - 1) * 10_000;
}

/** Every open maturity for the stock tokens, nearest first per token. Returns [] on any API failure. */
export async function loadMarkets(now = Date.now() / 1000): Promise<{ markets: LiveMarket[]; error?: string }> {
  try {
    const res = await fetchBooksSafe(MARKETS.map((m) => m.token as Address));
    const out: LiveMarket[] = [];
    const seen = new Set<string>();
    const USDC = "0x833589fcd6edb6e08f4c7c32d4f71b54bda02913";
    res.data = res.data.filter((b) => b.loanToken.toLowerCase() === USDC);
    const wanted = res.data.filter((b) => b.maturity > now && !seen.has(b.marketId) && seen.add(b.marketId));
    const depth = new Map(await Promise.all(wanted.map(async (b) => [b.marketId, await deepBids(b.marketId, b.bids)] as const)));
    for (const m of MARKETS) {
      const books = res.data
        .filter((b, i, arr) => b.maturity > now && arr.findIndex((x) => x.marketId === b.marketId) === i && b.collaterals.some((c) => c.token.toLowerCase() === m.token.toLowerCase()))
        .sort((a, b) => a.maturity - b.maturity);
      for (const b of books) {
        const idx = b.collaterals.findIndex((c) => c.token.toLowerCase() === m.token.toLowerCase());
        const col = b.collaterals[idx];
        const bids = depth.get(b.marketId) ?? b.bids;
        const bid = bids[0];
        const ask = b.asks[0];
        const days = (b.maturity - now) / 86400;
        const p = etParts(new Date(b.maturity * 1000));
        const fee = bid ? priceToFeeBps(bid.price) : null;
        out.push({
          symbol: m.symbol,
          marketId: b.marketId,
          maturity: b.maturity,
          collateralIndex: idx,
          lltv: Number((BigInt(col.lltv) * 10000n) / WAD) / 10000,
          bestBidFeeBps: fee,
          bestAskFeeBps: ask ? priceToFeeBps(ask.price) : null,
          bidDepthUsdc: bids.reduce((s2, l) => s2 + Number(l.assets) / 1e6, 0),
          bidTick: bid ? bid.tick : null,
          weekend: p.dow === 1 && p.h < 12,
          days,
          aprPct: fee != null && !Number.isNaN(fee) && days > 0 ? (fee / 10_000) * (365 / days) * 100 : null,
          oracle: col.oracle,
          collaterals: b.collaterals.length,
          bids: bids.slice(0, 30).map((l) => {
            const f = priceToFeeBps(l.price);
            return { feeBps: f, aprPct: days > 0 ? (f / 10_000) * (365 / days) * 100 : 0, usdc: Number(l.assets) / 1e6 };
          }).filter((l) => !Number.isNaN(l.feeBps)),
        });
      }
    }
    // Two markets can share a stock and a date (different oracle or limit). Keep the one with more USDC on offer.
    const bestOf = new Map<string, LiveMarket>();
    for (const m of out) {
      const k = `${m.symbol}:${m.maturity}`, cur = bestOf.get(k);
      if (!cur || m.bidDepthUsdc > cur.bidDepthUsdc) bestOf.set(k, m);
    }
    return { markets: out.filter((m) => bestOf.get(`${m.symbol}:${m.maturity}`) === m) };
  } catch (e) {
    return { markets: [], error: describe(e) };
  }
}
