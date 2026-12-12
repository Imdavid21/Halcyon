# Status

Written December 12, 2026. What is proven, what is not, and how the build got here.

## Summary

| Area | State |
| --- | --- |
| Live site | Up at https://v0-arbitrage-bot-architecture.vercel.app |
| Markets served | 20 USDC markets, four stocks, five repay dates |
| Sign in | Works with email, Google and browser wallets through Privy. Tested with MetaMask |
| Reading positions | Works against a real wallet |
| Lend | Offer built and submitted, passes Morpho's checks except the 10 USDC minimum. Not yet completed with funds |
| Borrow | Built, not yet run with funds |
| Repay, Exit early, Collect | Built, not yet run with funds |
| Volume through Halcyon | 0 USDC |
| Completed transactions | 0 |
| Contracts deployed by Halcyon | None |
| Independent audit of the front end | None |

## What was checked

### Unit tests

`npm test` runs 21 tests in `tests/lib.test.ts`.

| Group | What it pins |
| --- | --- |
| Loan to value | The research table values, the breakeven drop at 70%, 49 hours of interest at 4.66%, and rejection of a positive tail loss |
| Schedule | Saturday frozen, the Friday 20:00 and Sunday 20:00 Eastern boundaries, Monday 09:30 open, the Christmas 2026 closure, next Monday maturity, and 09:35 Eastern holding across the March 2027 clock change |
| Guard | Waits before maturity and on a Sunday price, settles with two fresh updates in range, extends after an hour of stale data, extends then halts on an out of bounds move, waits when the sequencer is down |
| Lend tick | The tick is an index in range, aligned to spacing, and never pays the lender less than asked |
| Builder code | The suffix encodes `bc_if6h9e8v` with the 8021 marker, and a transaction sent through the wallet client ends with it |

### Type check and build

`npx tsc --noEmit` is clean and `npm run build` completes on the commit that is live.

### Browser suite

Run with Playwright against the production build, with `/api/markets` and Base RPC reads mocked so results do not depend on live liquidity. The last run passed 236 of 236 checks. The scripts were kept in a scratch directory and are not in this repository.

What the suite covered:

* Every route at four widths, with one top heading per page and no sideways scroll.
* Named controls, tap target sizes and keyboard focus.
* Redirects for `/borrow`, `/lend` and `/markets`, and the not found page.
* Icons, share image and share metadata.
* The home to market journey and the review step.
* Borrow maths: 2 NVDAc and 110 USDC gives 44% loan to value and an 88 USDC liquidation price.
* Blocks for amounts over the cap and over the liquidity on offer.
* Lend earnings at the repay date.
* Empty, error and unreachable states for market data.
* Reduced motion.
* HTTP 451 for a United States request and 200 for an India request.

### Live test with a real wallet

Done in Chrome with MetaMask on December 11, 2026. The wallet held 2.48 USDC on Base and no stock tokens.

* Home and market pages loaded live data, with token logos.
* Privy sign in with MetaMask completed.
* Portfolio read real positions: nothing owed, nothing lent, 2.48 USDC in the wallet.
* The lend review step worked and Confirm reached Morpho.
* Morpho rejected the offer for size only. The message shown was "Offers on this market must be at least $10."

Two bugs were found and fixed in this test: the tick was sent as a price, and the rejection reason was hidden behind a generic message. Both are described in [ARCHITECTURE.md](ARCHITECTURE.md#lessons-from-the-morpho-integration).

## What was not checked

* A completed lend, borrow, repay, early exit or collect. Each needs funds: at least 10 USDC for a lend, and stock tokens for a borrow.
* Behaviour at and after a market's maturity with a live position.
* Liquidation of a real position.
* Screen readers.
* Link previews on X, Telegram and similar. Their crawlers may be served the 451 page if they fetch from the United States.
* Load. The server route caches per instance for 15 seconds and has not been stress tested.

## Known issues

| Issue | Effect | Plan |
| --- | --- | --- |
| METAc can show "Price unavailable" in the Portfolio wallet tab | Value of a METAc balance is not shown there. Market pages price it from the Morpho oracle | Pass the market oracle into the wallet tab |
| Link previews may be blocked | Shared links can show no card | Decide on a policy for preview crawlers with legal input |
| Thin lender depth | Larger borrows cannot fill | Bring in lender liquidity |
| No weekend maturities exist | The weekend loan product cannot launch | Work with Morpho on Monday morning markets |
| `keeper/` is untested | Must not be run with `--execute` | Rewrite against the deployed ABI when weekend markets exist |
| No license file | Rights reserved by default | Owner to choose a license |

## Build log

All of the Halcyon work landed on December 11, 2026.

1. First version: weekend loans, schedule, guard and loan to value libraries, a one page status view and the geo block.
2. Privy sign in, borrow and lend flows, markets and positions pages.
3. Books loading fixed after the live site showed "Validation failed": stepped page sizes, cursor paging, full depth per market.
4. Market selection corrected: USDC markets only, two collateral markets kept, one market per stock and date, shared lender liquidity no longer summed.
5. Restructure to markets table, market page with panels, and a review step before any signature.
6. Several design passes ending in the current system: black, Base style blues, ASCII mark and meters, asset thumbnails, Aurora hero.
7. Accessibility pass: target sizes, button roles, placeholder contrast, phone header.
8. Production copy pass: internal terms removed, duplicate footer links on phones removed, risk page folded into the Guide.
9. Portfolio redesign with a signed out preview and clear actions per position.
10. Live wallet test, then the tick fix, plain language rejection messages and the 10 USDC check before review.

The repository's history before December 11, 2026 belongs to an unrelated earlier project that this app replaced.
