import { createPublicClient, http, parseAbi, formatUnits, type Address } from "viem";
import { base } from "viem/chains";

export const USDC: Address = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
export const publicClient = createPublicClient({ chain: base, transport: http() });

export const erc20Abi = parseAbi([
  "function balanceOf(address) view returns (uint256)",
  "function decimals() view returns (uint8)",
]);
export const feedAbi = parseAbi([
  "function decimals() view returns (uint8)",
  "function latestRoundData() view returns (uint80,int256,uint256,uint256,uint80)",
]);

export async function tokenBalance(token: Address, owner: Address) {
  const [bal, dec] = await Promise.all([
    publicClient.readContract({ address: token, abi: erc20Abi, functionName: "balanceOf", args: [owner] }),
    publicClient.readContract({ address: token, abi: erc20Abi, functionName: "decimals" }),
  ]);
  return { raw: bal, decimals: dec, value: Number(formatUnits(bal, dec)) };
}

/** Latest feed price in USD and its age in seconds. Throws if the feed is unreadable. */
export async function feedPrice(feed: Address) {
  const [dec, round] = await Promise.all([
    publicClient.readContract({ address: feed, abi: feedAbi, functionName: "decimals" }),
    publicClient.readContract({ address: feed, abi: feedAbi, functionName: "latestRoundData" }),
  ]);
  return { price: Number(round[1]) / 10 ** dec, updatedAt: Number(round[3]) };
}
