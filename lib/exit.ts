import { publicActions, type Address, type Hex, type WalletClient } from "viem";
import { base } from "viem/chains";
import { morphoViemExtension } from "@morpho-org/morpho-sdk";
import { MidnightApi } from "@morpho-org/morpho-sdk/midnight-api";

/** Credit units a wallet holds in one market (1 unit pays 1 USDC at maturity), plus any debt. */
export async function readPosition(walletClient: WalletClient, account: Address, marketId: Hex) {
  const client = walletClient.extend(publicActions).extend(morphoViemExtension());
  const pos = await client.morpho.midnight(base.id).getPositionData({ marketId, accountAddress: account });
  const p = pos as unknown as { credit: bigint; debt: bigint; collateral?: readonly bigint[] };
  return { credit: BigInt(p.credit), debt: BigInt(p.debt), collateral: (p.collateral ?? []).map((c) => BigInt(c)) };
}

export interface ExitArgs {
  walletClient: WalletClient;
  account: Address;
  marketId: Hex;
  units: bigint; // credit units to sell
  slippage?: string; // percent, default 0.5
  onStep?: (msg: string) => void;
}

/** Sell loan units to the best lender bids before maturity. Returns the final transaction hash. */
export async function exitEarly(a: ExitArgs): Promise<Hex> {
  const say = a.onStep ?? (() => {});
  const client = a.walletClient.extend(publicActions).extend(morphoViemExtension());
  const midnight = client.morpho.midnight(base.id);

  say("Reading the market");
  const marketData = await midnight.getMarketData(a.marketId);
  say("Pricing the best bids");
  // Quote by units so the book tells us how much USDC the units fetch.
  const quote = await MidnightApi.fetchBookQuote({ marketId: a.marketId, side: "bids", units: a.units, slippage: a.slippage ?? "0.5" });
  const worst = BigInt(quote.data.averageWorstPrice); // WAD price per unit
  const minAssets = (a.units * worst) / 10n ** 18n;

  const out = midnight.takeWithdraw({
    accountAddress: a.account,
    marketData,
    target: { type: "units", units: a.units, minSellerAssets: minAssets > 0n ? minAssets : 1n },
    takeableOffers: quote.data.takeableOffers,
    deadline: BigInt(Math.floor(Date.now() / 1000) + 600),
  });

  for (const req of await out.getRequirements()) {
    if ("sign" in req) continue;
    say("Approving");
    const h = await client.sendTransaction({ to: req.to, data: req.data, value: req.value, account: a.account, chain: base });
    await client.waitForTransactionReceipt({ hash: h });
  }
  say("Selling your loan");
  const tx = out.buildTx();
  const hash = await client.sendTransaction({ to: tx.to, data: tx.data, value: tx.value, account: a.account, chain: base });
  await client.waitForTransactionReceipt({ hash });
  return hash;
}
