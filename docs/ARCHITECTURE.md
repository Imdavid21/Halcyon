# Architecture

How Halcyon is put together, why it is built this way, and what the Morpho integration taught me. For the short version, start with the [README](../README.md).

## The shape of it

Halcyon is a Next.js app with one server route and no database. It has three jobs.

1. Read Morpho's fixed rate order books and present them as loans with a rate, a date and a dollar cost.
2. Read prices and balances from Base so the forms can show loan to value and a liquidation price.
3. Build Morpho transactions with the official SDK and hand them to the user's wallet to sign.

Nothing is custodied, nothing is stored about the user, and there is no backend key. If Vercel disappeared, every position would still be visible and manageable on Morpho's own app.

| Layer | Choice | Why |
| --- | --- | --- |
| Framework | Next.js 16, React 19 | One server route for caching, static pages for the rest |
| Chain access | viem | Typed reads and wallet client |
| Protocol | `@morpho-org/morpho-sdk`, `@morpho-org/midnight-sdk` | Morpho's own builders for offers and bundles |
| Sign in | Privy | Email, Google or an existing wallet behind one button |
| Motion | `motion/react` | Review step and status transitions |
| Tests | Vitest | Fast unit tests for the maths |
| Hosting | Vercel | Edge country header for the geo block |

## Data flow

### Market data

`lib/midnight.ts` exports `loadMarkets()`, which the server route `app/api/markets/route.ts` calls and caches for 15 seconds per server instance. An errored result is never cached, so a bad upstream read is retried on the next request.

Steps inside `loadMarkets()`:

1. Fetch every book on Base whose collateral includes one of the four stock tokens. The call is paged with a cursor. The API rejects page sizes it does not like, so the loader tries 50, then 20, then no limit.
2. Keep books whose loan token is USDC and whose maturity is in the future.
3. The list call returns only a few price levels per book, so each book is read again with `fetchBook({ depth: 30 })`. If that read fails, the shallow levels are used.
4. For each stock, find its index in the market's collateral list. These markets accept two collaterals and the stock sits at index 1, so the index is looked up by address and never assumed.
5. Convert prices to rates. A bid at price `p` means a borrower pays `1 / p - 1` for the term. The annualised figure multiplies by `365 / days`.
6. Two markets can share a stock and a date with different oracles or limits. The loader keeps the one with more USDC on offer.

The output type is `LiveMarket`: symbol, market id, maturity, liquidation loan to value, collateral index, best borrow rate, depth in USDC, up to 30 offer levels, and the oracle address.

One thing the table is careful about: the same lender funds can back offers in several markets at once. Adding depth across markets overstates what is available, so anywhere the app summarises liquidity for a stock it takes the largest single market and does not sum.

### Prices

`components/usePrices.ts` reads a price per stock in the browser.

* If the stock has a Chainlink feed in `lib/markets.ts`, read `latestRoundData` and keep the age of the update.
* Otherwise, or if the feed read fails, read `price()` on the Morpho oracle for that market. The oracle value is scaled by 1e36 and adjusted for token decimals. Results outside 0.5 to 100,000 USD are treated as unreadable.

METAc has no feed listed, so it always takes the oracle path.

### Balances and positions

`components/useBalances.ts` reads ERC20 balances through `lib/chain.ts`. `lib/exit.ts` exports `readPosition`, which returns credit units, debt and collateral for a wallet in one market through the SDK's `getPositionData`. Portfolio calls it for every live market.

### Sign in

`lib/wallet.tsx` wraps Privy and exposes a small context: `address`, `login`, `logout`, and `getWalletClient()`. The wallet client switches to Base before returning. If `NEXT_PUBLIC_PRIVY_APP_ID` is missing, the provider is skipped and the site still renders in a read only state.

A version with a separate native wallet chooser was built and then removed. Privy already offers browser wallets, and one sign in path is easier to reason about.

## Transaction paths

Every path follows the same pattern. Read market data, build the action with the SDK, send any approvals the SDK lists as requirements, then send the final transaction and wait for the receipt. Each step reports a short status line to the UI through `components/tx.tsx`.

### Borrow, `lib/borrow.ts`

1. `getMarketData(marketId)`.
2. `MidnightApi.fetchBookQuote` on the bid side for the USDC amount with 0.5% slippage. This returns the offers to take and the worst average price.
3. Compute `maxUnits` from that price, so the borrower never owes more than quoted.
4. `supplyCollateralTakeBorrow` locks the stock tokens and takes the offers in one bundle.
5. Approvals, then the bundle.

### Lend, `lib/lend.ts`

1. `getMarketData(marketId)` and read the market's tick spacing.
2. Convert the lender's rate to a price, `1 / (1 + fee)`, then to a tick with `lendTick`.
3. `Offer.create` with `buy: true`, the tick, the USDC amount, an expiry and the `priceRatifierV1` address for Base.
4. `makeLend` with a `priceV1` offer.
5. Approvals, then the offer.

USDC leaves the lender's wallet only when a borrower takes the offer.

### Repay, `lib/repay.ts`

`repayWithdrawCollateral` with a full repay and a collateral withdrawal of the maximum amount, so the debt clears and the tokens return in one transaction. The repay allows 0.1% over the read debt to cover rounding.

### Exit early, `lib/exit.ts`

Quote the lender's units against the bid side, then `takeWithdraw` with a minimum USDC out from the quote.

### Collect, `lib/repay.ts`

After maturity, `redeem` turns credit units back into USDC.

### Builder Code

`lib/builder.ts` builds an ERC-8021 data suffix for the Base Builder Code `bc_if6h9e8v` with `Attribution.toDataSuffix` from `ox/erc8021`. `lib/wallet.tsx` passes it as `dataSuffix` when it creates the viem wallet client, so approvals and every Morpho call are attributed without touching the transaction paths. A unit test sends a transaction through a mock wallet and checks the calldata ends with the suffix. It has not yet been confirmed on a mined transaction, since none has been sent.

## Borrow limits and the review step

`components/action-panel.tsx` owns the forms.

```
cap                = min(0.50, market liquidation loan to value - 0.02)
loan to value      = borrow / (collateral * price)
liquidation price  = borrow / (collateral * market liquidation loan to value)
drop to liquidation = 1 - liquidation price / price
```

The form blocks a borrow above the cap, above the wallet's token balance, or above the USDC on offer for that date. It blocks a lend below 10 USDC or above the wallet's USDC. The loan to value meter appears only once there is a value to show.

Confirm never fires from the form. The user moves to a review step that restates the amounts, the interest in dollars, the repay date and the liquidation price, with Back and Confirm. This is the one place the design deliberately adds a step.

## Errors a person can act on

Morpho validates offers before they are accepted and returns a list of failed rules. `explain()` in `components/tx.tsx` turns those into sentences.

| Rule from Morpho | What the user reads |
| --- | --- |
| `minOfferAssetsUsd` | Offers on this market must be at least $10. |
| `min_duration` | The offer has to stay open longer. Pick a later repay date. |
| `maturity` | This repay date is too close to take new offers. Pick a later one. |
| `tick_spacing` | That rate is not on the market's price steps. Change the rate slightly and try again. |
| `min_tick`, `max_tick` | That rate is too high, or too low, for this market. |
| `duplicate_offer_hash` | You already have this exact offer open. |

Anything unrecognised is shown with the rule name, so a failure is never reduced to a generic message.

## Lessons from the Morpho integration

These cost real time and are written down so the next person does not pay for them again.

**Page sizes.** The books endpoint rejects large `limit` values with a validation error. The first production deploy showed "Validation failed" and no markets. The fix is the stepped limit and cursor loop in `fetchBooksSafe`.

**Shallow books.** The list call returns about three levels per book. Depth has to be fetched per market.

**Two collaterals.** An early filter kept only single collateral markets and returned nothing. These markets have two, and the stock is at index 1.

**Shared liquidity.** One lender's funds show up in many markets. Summing across markets overstated depth by a wide margin.

**Ticks are indexes.** An offer's `tick` is an index from 0 to 6744, aligned to the market's tick spacing, 4 by default. `TickLib.snapPriceToTick` returns a price, which looks right and is wrong. Passing it produced `Invalid offer parameter "tick" with value "998380300000000000"`. `lendTick` now uses `TickLib.priceToTick(price, spacing)`, which returns the lowest aligned tick at or above the price, and steps down one spacing when needed so the lender is never paid less than the rate they asked for. `tests/lib.test.ts` pins that behaviour.

**Minimum offer size.** Offers under 10 USDC fail the mempool check. The first error surfaced only as "validation failed with 1 issue", which is why `explain()` exists and why the form now checks the minimum before the review step.

**No feed for METAc.** The app cannot assume a Chainlink feed per stock. The market's own oracle is the fallback.

## Interface

The visual system is black with Base style blues, Inter for text and JetBrains Mono for numbers, pill controls and flat panels. The mark is the ASCII glyph `[~]`. The hero is the Aurora background from React Bits masked through a tile of characters. Meters are drawn in ASCII, for example `[|||||.....]`.

A few rules the interface holds to:

* One primary action per screen, with the cost in dollars beside the rate.
* No internal jargon on public pages. A user reads "repay date" and "lender offers", never "maturity" or "bids".
* Phone first. A tab bar on small screens, a header on wide ones, and no sideways scrolling at any width tested.
* Reduced motion is respected, focus is visible, and tap targets meet the minimum size.

Halcyon follows the journey that Morpho's own market pages established, markets table to market page to review, and keeps its own name, mark and palette.

## Geo block

`proxy.ts` runs on every request except Next's static assets. It reads `x-vercel-ip-country` and returns HTTP 451 with a plain sentence when the value is `US`. Requests with no country header, such as local development, pass through.

## Weekend loans, not live

The original design was a loan that spans the weekend feed stop and settles on Monday after the open. The pieces exist and are tested, but nothing in the live flows depends on them.

* `lib/schedule.ts` derives feed state in Eastern time through `Intl`, so daylight saving needs no hard coded offsets. States are `frozen` from Friday 20:00 to Sunday 20:00, `restart` until Monday 09:30, and `session` otherwise. It also models holiday closures. The New Year 2027 closure is an assumption and is marked unconfirmed in the code.
* `lib/guard.ts` returns `wait`, `settle`, `extend` or `halt`. It will not settle before maturity, on a non session price, with fewer than two fresh updates after the open, with the sequencer down, or when the price has moved more than 35% from the last good price.
* `lib/ltv.ts` computes the loan to value at which a lender is whole after a tail gap, slippage, oracle deviation and the fee.
* `keeper/settle.ts` is a dry run planner around that guard. Its market struct is a guess and it has never run against a live market.

The Guide page shows the weekend calendar from `schedule.ts` and says plainly that weekend loans are next.
