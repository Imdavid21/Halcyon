import { publicActions, type Address, type Hex, type WalletClient } from "viem";
import { base } from "viem/chains";
import { morphoViemExtension } from "@morpho-org/morpho-sdk";
import { Offer, TickLib } from "@morpho-org/midnight-sdk";
import { getChainAddress } from "@morpho-org/morpho-ts";

export interface LendArgs {
  walletClient: WalletClient;
  account: Address;
  marketId: Hex;
  usdcAssets: bigint; // USDC base units
  feeBps: number; // fixed fee the lender wants for the term, in basis points
  expiry: number; // unix seconds, when the offer stops being takeable
  onStep?: (msg: string) => void;
}

/** Fee in bps to a WAD zero coupon price: price = 1 / (1 + fee). */
export function feeBpsToPriceWad(feeBps: number): bigint {
  const p = 1 / (1 + feeBps / 10_000);
  return BigInt(Math.round(p * 1e18));
}

/** The tick for a lend offer: the closest allowed price that pays the lender at least the fee they asked for. */
export function lendTick(feeBps: number, spacing = 4n): bigint {
  const want = feeBpsToPriceWad(feeBps);
  const up = TickLib.priceToTick(want, spacing); // lowest aligned tick priced at or above `want`
  return TickLib.tickToPrice(up) > want && up >= spacing ? up - spacing : up;
}

/** Publish a lend offer (a bid) for a Midnight market. Returns the transaction hash. */
export async function postLendOffer(a: LendArgs): Promise<Hex> {
  const say = a.onStep ?? (() => {});
  const client = a.walletClient.extend(publicActions).extend(morphoViemExtension());
  const midnight = client.morpho.midnight(base.id);

  say("Reading the market");
  const marketData = await midnight.getMarketData(a.marketId);
  const spacing = BigInt((marketData as unknown as { tickSpacing?: bigint | number }).tickSpacing ?? 4);
  const tick = lendTick(a.feeBps, spacing);
  const ratifier = getChainAddress(base.id, "priceRatifierV1");

  const offer = Offer.create({
    market: marketData,
    buy: true,
    maker: a.account,
    tick,
    maxAssets: a.usdcAssets,
    expiry: BigInt(a.expiry),
    ratifier,
  });

  const out = await midnight.makeLend({
    accountAddress: a.account,
    offers: { type: "priceV1", entries: [{ offer }] },
    deadline: BigInt(Math.floor(Date.now() / 1000) + 600),
    loanToken: marketData.params.loanToken,
    loanAssets: a.usdcAssets,
  });

  for (const req of await out.getRequirements()) {
    if ("sign" in req) continue;
    say("Approving");
    const h = await client.sendTransaction({ to: req.to, data: req.data, value: req.value, account: a.account, chain: base });
    await client.waitForTransactionReceipt({ hash: h });
  }
  say("Posting your offer");
  const tx = out.buildTx();
  const hash = await client.sendTransaction({ to: tx.to, data: tx.data, value: tx.value, account: a.account, chain: base });
  await client.waitForTransactionReceipt({ hash });
  return hash;
}
