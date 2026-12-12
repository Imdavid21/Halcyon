# Halcyon

Fixed rate USDC loans against Coinbase stock tokens on Base, settled on Morpho.

Live app: https://v0-arbitrage-bot-architecture.vercel.app

Halcyon is a consumer front end over Morpho's fixed rate markets. A holder of NVDAc, AAPLc, METAc or GOOGLc locks the tokens, borrows USDC at a rate that is fixed until a chosen repay date, and gets the tokens back on repayment. A lender posts USDC at a rate of their choosing and earns that rate if a borrower takes the offer. Halcyon deploys no contracts and never holds funds. Every loan is a position on Morpho's fixed rate contract on Base.

Built for Base's Stocks Maxxing program, Programmable Stock Markets track.

## Contents

* [What a user can do](#what-a-user-can-do)
* [Current status](#current-status)
* [How it works](#how-it-works)
* [Contracts and addresses](#contracts-and-addresses)
* [Run it locally](#run-it-locally)
* [Project layout](#project-layout)
* [Tests and checks](#tests-and-checks)
* [Deployment](#deployment)
* [Access restrictions](#access-restrictions)
* [Risks](#risks)
* [Roadmap](#roadmap)
* [More documentation](#more-documentation)

## What a user can do

| Page | Route | What it does |
| --- | --- | --- |
| Markets | `/` | One row per stock and repay date with the best borrow rate, the annualised rate, days left and USDC on offer |
| Market | `/markets/[symbol]` | Repay date chips, lender offers by rate, rate by repay date chart, market parameters, and the Lend or Borrow panel with a review step |
| Portfolio | `/positions` | Open loans with Repay and unlock, lending positions with Exit early and Collect USDC, wallet balances |
| Guide | `/about` | The loan in three steps, the weekend calendar, and questions and answers |

`/borrow` and `/lend` redirect to the matching market page. `/markets` redirects to `/`.

The four actions map to Morpho calls one to one.

| Action | What the user sees | Morpho SDK call |
| --- | --- | --- |
| Borrow | Enter tokens to lock and USDC to borrow, review interest in dollars and the liquidation price, confirm | `supplyCollateralTakeBorrow` |
| Lend | Enter USDC and a rate, review earnings at the repay date, confirm | `makeLend` with a `priceV1` offer |
| Repay | One button that repays the full debt and returns the collateral in the same transaction | `repayWithdrawCollateral` |
| Exit early | Sell a lending position to the best bids before the repay date | `takeWithdraw` |
| Collect | After the repay date, turn loan units back into USDC | `redeem` |

## Current status

Written on December 12, 2026. This section is kept honest on purpose, since the repository is part of a judged submission.

Working on the live site:

* Markets load from Morpho's API for 20 USDC markets across the four stocks, with five repay dates from December 25, 2026 to June 25, 2027.
* Sign in through Privy with email, Google or a browser wallet. Tested with MetaMask.
* Portfolio reads real positions and balances for a signed in wallet.
* Borrow and lend forms compute interest, loan to value and the liquidation price, and block amounts over the cap, over the wallet balance or over the liquidity on offer.
* A lend offer built by the app reaches Morpho's offer checks and passes every rule except size. Morpho requires offers of at least 10 USDC and the test wallet held 2.48 USDC.

Not yet proven:

* No transaction has been completed through Halcyon. Volume is 0 USDC. Borrow, repay, exit early and collect are built and typed against the SDK but have not been run with funds.
* METAc has no Chainlink feed on Base, so its price comes from the Morpho market oracle. The Portfolio wallet tab can show "Price unavailable" for METAc.
* Link previews may fail for crawlers that fetch from the United States, because the geo block applies to them as well.
* No screen reader testing has been done. Keyboard and contrast checks have.
* The front end has had no independent security review. The contracts are Morpho's.

The full breakdown with evidence is in [docs/STATUS.md](docs/STATUS.md).

## How it works

Morpho's fixed rate markets trade zero coupon units. One unit pays 1 USDC at the market's maturity. A lender buys units below 1 USDC and a borrower sells them, so the price fixes the rate for the whole term.

```
price p of one unit, with 0 < p <= 1
fee paid by the borrower   = 1 / p - 1
annualised rate            = fee * 365 / days to maturity
```

Halcyon reads the order book for each market, shows lender offers as rates, and builds the transaction for whichever side the user picks.

```
Browser                      Vercel                       External
-------                      ------                       --------
Markets, Market pages  --->  /api/markets (15s cache) --> Morpho fixed rate API (order books)
Prices, balances       ------------------------------->   Base RPC (Chainlink feeds, Morpho oracles, ERC20)
Sign in                ------------------------------->   Privy
Borrow, lend, repay    ------------------------------->   Morpho fixed rate contract on Base
                             proxy.ts returns 451 for requests from the United States
```

Borrow limits are stricter than the protocol's. Each market has a liquidation loan to value set by Morpho, 62.5% for most of these markets and 77% for some GOOGLc ones. Halcyon caps new loans at the lower of 50% and that limit minus 2 points.

```
loan to value      = USDC borrowed / (tokens locked * price)
liquidation price  = USDC borrowed / (tokens locked * liquidation loan to value)

Example: lock 2 NVDAc at 125 USDC, borrow 110 USDC
loan to value      = 110 / 250           = 44%
liquidation price  = 110 / (2 * 0.625)   = 88 USDC
```

The longer write up, including what I learned integrating the Morpho SDK, is in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Contracts and addresses

Halcyon has no contracts of its own. These are the addresses the app talks to, all on Base mainnet (chain id 8453).

| What | Address |
| --- | --- |
| Morpho fixed rate contract | `0x2F7a3AA739ba5792Ce1b4eA046117f2C0095BCA6` |
| USDC | `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913` |
| NVDAc token | `0xb20000000000000000000078ee7ce2fE4908108C` |
| AAPLc token | `0xb200000000000000000000C2e324d24d7eEcd1fb` |
| METAc token | `0xb2000000000000000000008bC8786B856E61707C` |
| GOOGLc token | `0xb2000000000000000000002D0BA3164cc74f58B7` |
| NVDAc price feed | `0x04689a41629776563E6822F76f2e57D148d28513` |
| AAPLc price feed | `0x787f13dEa48Db0897CbCDD985de77809D837F988` |
| GOOGLc price feed | `0x5bF49E0ffA937CE2FfF033c739aD7C634c4D34F2` |

Every transaction the app sends carries the Base Builder Code `bc_if6h9e8v` as an ERC-8021 data suffix, set once on the wallet client in `lib/wallet.tsx` from `lib/builder.ts`. It adds a few bytes of calldata and changes nothing about the call.

Token addresses come from base.org/stocks and the Morpho market pages. Feed addresses come from docs.base.org. They live in `lib/markets.ts`. Market ids are not hard coded. They are discovered from the Morpho API on every load.

## Run it locally

Requires Node 20.9 or later. Built and tested on Node 22.

```bash
git clone https://github.com/Imdavid21/somethingtodo.git
cd somethingtodo
npm install
cp .env.example .env.local     # then set NEXT_PUBLIC_PRIVY_APP_ID
npm run dev                    # http://localhost:3000
```

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_PRIVY_APP_ID` | For sign in | App id from dashboard.privy.io. Public by design. Without it the site still loads and shows markets, and sign in reports that it is unavailable. |

No other secrets are needed. Market data comes from Morpho's public API and chain reads use the public Base RPC.

| Command | What it runs |
| --- | --- |
| `npm run dev` | Next.js dev server |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm test` | Vitest unit tests |
| `npm run keeper` | Dry run of the experimental weekend settlement planner, see [Roadmap](#roadmap) |

## Project layout

```
app/
  page.tsx                 Markets home: hero, asset cards, markets table
  markets/[symbol]/        Market page
  positions/               Portfolio
  about/                   Guide
  api/markets/route.ts     Server read of Morpho order books, cached 15 seconds
  layout.tsx               Fonts, nav, footer, share metadata
  globals.css              All styles
components/
  action-panel.tsx         Lend and Borrow forms with the review step
  market-view.tsx          Market page body: offers, parameters, position strip
  markets-table.tsx        Home table
  positions-view.tsx       Portfolio, signed out and signed in
  yield-curve.tsx          Rate by repay date chart
  tx.tsx                   Transaction state and plain language errors
  bg/Aurora.tsx            Hero background (React Bits)
  ...                      Nav, asset thumbnails, meters, FAQ, formatting, data hooks
lib/
  midnight.ts              Loads and normalises Morpho order books
  borrow.ts                Lock collateral and borrow
  lend.ts                  Post a lend offer, tick maths
  repay.ts                 Repay and unlock, collect after maturity
  exit.ts                  Read a position, sell a lending position early
  chain.ts                 Base RPC reads: feeds, oracles, balances
  markets.ts               The four stocks, their tokens and feeds
  wallet.tsx               Privy sign in and wallet client
  builder.ts               Base Builder Code and its data suffix
  schedule.ts              US market calendar for the stock feeds
  ltv.ts, guard.ts         Weekend loan research, not used by the live flows yet
keeper/                    Experimental weekend settlement planner, not deployed
tests/lib.test.ts          Unit tests
proxy.ts                   United States geo block
docs/                      Architecture and status
```

## Tests and checks

```bash
npm test                # 21 unit tests
npx tsc --noEmit        # type check
npm run build           # production build
```

The unit tests cover the loan to value maths, the US market calendar including daylight saving and the Christmas closure, the settlement guard, the lend offer tick, and the Builder Code suffix on sent transactions. The tick test exists because of a real bug found during live testing, described in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#lessons-from-the-morpho-integration).

Before the final deploy I also ran a browser suite with Playwright against the production build, with market data and chain reads mocked. It passed 236 of 236 checks across four screen widths. Those scripts were run from a scratch directory and are not in this repository. What they covered is listed in [docs/STATUS.md](docs/STATUS.md#what-was-checked).

## Deployment

The site runs on Vercel. Pushing to `main` builds and deploys to production. `vercel.json` pins the framework to Next.js. The only environment variable to set in Vercel is `NEXT_PUBLIC_PRIVY_APP_ID`.

## Access restrictions

Coinbase's stock tokens are offered to eligible holders outside the United States. `proxy.ts` reads Vercel's country header and returns HTTP 451 for requests from the United States. This is a blunt edge filter. It does not check eligibility, and it is not a substitute for the token issuer's own rules.

## Risks

* Liquidation. If the stock falls to the liquidation price, liquidators can sell the collateral at any hour, with a penalty.
* Weekend gaps. Stock feeds stop from Friday evening to Sunday evening Eastern time. A large move over a weekend can pass through a liquidation price before anyone can act, and a lender can lose part of a loan if the gap is bigger than the collateral cushion.
* Thin liquidity. Lender depth on these markets was about 330 USDC per market on December 12, 2026. The same lender funds can appear across several markets, so depth across markets does not add up.
* Front end risk. This interface has not been independently audited. It builds transactions with Morpho's SDK and the user signs each one in their own wallet.
* Protocol and token risk. Halcyon inherits the risks of Morpho's contracts, the price oracles and the stock tokens themselves.

Nothing here is financial or legal advice.

## Roadmap

The project began as weekend loans: borrow before the Friday feed stop, settle on Monday after the regular session opens, so nothing is sold on a stale or overnight price. That needs markets whose maturity sits on Monday morning, and none exist yet. Halcyon serves the monthly maturities that do exist and keeps the weekend work ready.

* `lib/schedule.ts` models the feed calendar: frozen, restart and session states, Monday 09:35 Eastern maturity, holiday closures.
* `lib/guard.ts` decides when settlement is safe: wait, settle, extend or halt.
* `lib/ltv.ts` sizes the loan to value a lender can survive across a weekend gap.
* `keeper/` is a dry run planner for that settlement. It is untested against a live market, its market struct is a guess, and it must not be run with `--execute` as it stands.

Next steps, in order: complete funded loans on each flow, bring in lender liquidity, open weekend maturity markets with Morpho, and get an independent review of the front end.

## More documentation

* [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) covers data flow, each transaction path, design decisions and integration lessons.
* [docs/STATUS.md](docs/STATUS.md) covers what is verified, what is not, known issues and the build log.

## Credits

Built by Uddalak Das ([@ninja_writer21](https://x.com/ninja_writer21)).

Morpho for the fixed rate markets and SDK. Coinbase for the stock tokens. Base for the chain. Privy for sign in. React Bits for the Aurora background. Token logos from Morpho's asset CDN.

No license file is included yet, so all rights are reserved until one is added.
