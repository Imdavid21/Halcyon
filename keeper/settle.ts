/**
 * Halcyon keeper. Dry run by default.
 *
 *   npm run keeper                 plan only, prints the decision per market
 *   npm run keeper -- --execute    sends liquidate() for borrowers listed in the config (needs KEEPER_PRIVATE_KEY)
 *
 * STATUS: untested against a live Midnight market. The CollateralParams tuple in abi.ts is a best guess
 * and must be checked against the deployed contract ABI before --execute is used.
 */
import { readFileSync } from "node:fs";
import { createPublicClient, createWalletClient, http, parseAbi, type Address } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { base } from "viem/chains";
import { feedAbi, liquidateSignature } from "./abi";
import { settlementDecision } from "../lib/guard";

interface MarketCfg {
  name: string;
  feed: Address;
  marketTuple: unknown; // the Market struct, copied from the onchain market
  maturity: number; // unix seconds
  lastGoodPrice: number; // checkpoint, in feed units
  borrowers: { address: Address; seizedAssets: string; repaidUnits: string }[];
  collateralIndex: number;
}
interface Cfg { rpc: string; midnight: Address; sequencerFeed?: Address; markets: MarketCfg[] }

const execute = process.argv.includes("--execute");
const cfg: Cfg = JSON.parse(readFileSync(process.env.KEEPER_CONFIG ?? "keeper/config.json", "utf8"));
const pub = createPublicClient({ chain: base, transport: http(cfg.rpc) });

async function sequencerUp(): Promise<boolean> {
  if (!cfg.sequencerFeed) return true; // not configured, flagged in the log
  const r = await pub.readContract({ address: cfg.sequencerFeed, abi: feedAbi, functionName: "latestRoundData" });
  return r[1] === 0n; // 0 = up on Chainlink L2 sequencer feeds
}

async function feedInfo(feed: Address) {
  const dec = await pub.readContract({ address: feed, abi: feedAbi, functionName: "decimals" });
  const latest = await pub.readContract({ address: feed, abi: feedAbi, functionName: "latestRoundData" });
  const updates = [Number(latest[3])];
  try {
    const prev = await pub.readContract({ address: feed, abi: feedAbi, functionName: "getRoundData", args: [latest[0] - 1n] });
    updates.push(Number(prev[3]));
  } catch { /* round history not available on this proxy */ }
  return { price: Number(latest[1]) / 10 ** dec, updates };
}

async function main() {
  const now = new Date();
  const up = await sequencerUp();
  if (!cfg.sequencerFeed) console.warn("warning: no sequencerFeed configured, sequencer check skipped");
  for (const m of cfg.markets) {
    const { price, updates } = await feedInfo(m.feed);
    const decision = settlementDecision({
      now, maturity: new Date(m.maturity * 1000), updates, price, lastGoodPrice: m.lastGoodPrice, sequencerUp: up,
    });
    console.log(JSON.stringify({ t: now.toISOString(), market: m.name, price, updates, decision }));
    if (decision.action !== "settle" || !execute) continue;

    const key = process.env.KEEPER_PRIVATE_KEY as `0x${string}` | undefined;
    if (!key) throw new Error("KEEPER_PRIVATE_KEY is required with --execute");
    const wallet = createWalletClient({ account: privateKeyToAccount(key), chain: base, transport: http(cfg.rpc) });
    const abi = parseAbi([liquidateSignature]);
    for (const b of m.borrowers) {
      const args = [m.marketTuple, BigInt(m.collateralIndex), BigInt(b.seizedAssets), BigInt(b.repaidUnits), b.address, true,
        wallet.account.address, "0x0000000000000000000000000000000000000000", "0x"] as const;
      // simulate first, never send a call that would revert
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const sim = await pub.simulateContract({ address: cfg.midnight, abi, functionName: "liquidate", args: args as any, account: wallet.account });
      const hash = await wallet.writeContract(sim.request);
      console.log(JSON.stringify({ market: m.name, borrower: b.address, tx: hash }));
    }
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
