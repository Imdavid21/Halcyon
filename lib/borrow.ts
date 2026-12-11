import { publicActions, type Address, type Hex, type WalletClient } from "viem";
import { base } from "viem/chains";
import { morphoViemExtension } from "@morpho-org/morpho-sdk";
import { MidnightApi } from "@morpho-org/morpho-sdk/midnight-api";

export interface BorrowArgs {
  walletClient: WalletClient;
  account: Address;
  marketId: Hex;
  collateralIndex: number;
  collateralAssets: bigint; // in token base units
  borrowAssets: bigint; // USDC base units
  onStep?: (msg: string) => void;
}

/** Supply collateral and borrow USDC against the best lender bids in one bundle. Returns the final tx hash. */
export async function borrowAgainstStock(a: BorrowArgs): Promise<Hex> {
  const say = a.onStep ?? (() => {});
  const client = a.walletClient.extend(publicActions).extend(morphoViemExtension());
  const midnight = client.morpho.midnight(base.id);

  say("Reading the market");
  const marketData = await midnight.getMarketData(a.marketId);
  say("Pricing the best lender bids");
  const quote = await MidnightApi.fetchBookQuote({ marketId: a.marketId, side: "bids", assets: a.borrowAssets, slippage: "0.5" });
  const worst = BigInt(quote.data.averageWorstPrice); // WAD price of one unit
  const maxUnits = (a.borrowAssets * 10n ** 18n) / worst + 1n;

  const out = midnight.supplyCollateralTakeBorrow({
    accountAddress: a.account,
    marketData,
    collateralSupplies: [{ collateralIndex: BigInt(a.collateralIndex), assets: a.collateralAssets }],
    target: { type: "assets", assets: a.borrowAssets, maxUnits },
    takeableOffers: quote.data.takeableOffers,
    deadline: BigInt(Math.floor(Date.now() / 1000) + 600),
  });

  for (const req of await out.getRequirements()) {
    if ("sign" in req) continue; // signature requirements are not used on this path
    say("Approving");
    const h = await client.sendTransaction({ to: req.to, data: req.data, value: req.value, account: a.account, chain: base });
    await client.waitForTransactionReceipt({ hash: h });
  }
  say("Sending the loan");
  const tx = out.buildTx();
  const hash = await client.sendTransaction({ to: tx.to, data: tx.data, value: tx.value, account: a.account, chain: base });
  await client.waitForTransactionReceipt({ hash });
  return hash;
}
