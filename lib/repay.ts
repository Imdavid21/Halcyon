import { maxUint256, publicActions, type Address, type Hex, type WalletClient } from "viem";
import { base } from "viem/chains";
import { morphoViemExtension } from "@morpho-org/morpho-sdk";

async function send(walletClient: WalletClient, account: Address, out: { getRequirements: () => Promise<readonly unknown[]> | readonly unknown[]; buildTx: () => { to: Address; data: Hex; value?: bigint } }, say: (m: string) => void, last: string): Promise<Hex> {
  const client = walletClient.extend(publicActions);
  for (const req of (await out.getRequirements()) as { to?: Address; data?: Hex; value?: bigint; sign?: unknown }[]) {
    if ("sign" in req || !req.to) continue;
    say("Approving");
    const h = await client.sendTransaction({ to: req.to, data: req.data, value: req.value, account, chain: base });
    await client.waitForTransactionReceipt({ hash: h });
  }
  say(last);
  const tx = out.buildTx();
  const hash = await client.sendTransaction({ to: tx.to, data: tx.data, value: tx.value, account, chain: base });
  await client.waitForTransactionReceipt({ hash });
  return hash;
}

/** Repay the whole debt in one market and take all of one collateral back. */
export async function repayAll(a: { walletClient: WalletClient; account: Address; marketId: Hex; collateralIndex: number; debt: bigint; onStep?: (m: string) => void }): Promise<Hex> {
  const say = a.onStep ?? (() => {});
  const midnight = a.walletClient.extend(publicActions).extend(morphoViemExtension()).morpho.midnight(base.id);
  say("Reading the market");
  const marketData = await midnight.getMarketData(a.marketId);
  const out = midnight.repayWithdrawCollateral({
    accountAddress: a.account,
    marketData,
    repay: { type: "full", maxBuyerAssets: a.debt + a.debt / 1000n + 1n },
    collateralWithdrawals: [{ collateralIndex: BigInt(a.collateralIndex), assets: maxUint256 }],
    collateralReceiver: a.account,
    deadline: BigInt(Math.floor(Date.now() / 1000) + 600),
  });
  return send(a.walletClient, a.account, out as never, say, "Repaying");
}

/** After maturity, turn loan units back into USDC. */
export async function collect(a: { walletClient: WalletClient; account: Address; marketId: Hex; onStep?: (m: string) => void }): Promise<Hex> {
  const say = a.onStep ?? (() => {});
  const midnight = a.walletClient.extend(publicActions).extend(morphoViemExtension()).morpho.midnight(base.id);
  say("Reading your position");
  const positionData = await midnight.getPositionData({ marketId: a.marketId, accountAddress: a.account });
  const out = midnight.redeem({ accountAddress: a.account, positionData });
  return send(a.walletClient, a.account, out as never, say, "Collecting");
}
