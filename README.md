# Halcyon

Fixed fee weekend USDC loans against Coinbase tokenized stocks on Base, built on Morpho Midnight.
Nothing is sold before Monday's regular session.

## What works now
- `lib/schedule.ts` feed state (frozen, restart, session), Monday 09:35 ET maturity with daylight saving, holiday closures.
- `lib/ltv.ts` max LTV and lender breakeven drop, matching the research tables.
- `lib/guard.ts` settlement decision: wait, settle, extend, halt.
- `app/` one page with live status, countdown, markets table and a US geo block (`proxy.ts`).
- `keeper/settle.ts` dry run planner and liquidate sender.
- `npm test` runs 18 unit tests.

## What is not done
- No onchain transaction has been sent. Lend and borrow actions are not in the UI yet. Use the Midnight SDK
  (`makeLend`, `takeBorrow`, `repayWithdrawCollateral`) from `@morpho-org/morpho-sdk@7.0.0`.
- Token, feed and market addresses are blank on purpose. Copy them from the Base stocks page and an existing market.
- The keeper's `CollateralParams` tuple is a guess. Check it against the deployed ABI before `--execute`.
- The keeper has no Aerodrome sale callback. It seizes collateral to the liquidator wallet.
- Max LTV of 70% is a starting point until `weekend_gap_ltv.py` results are in.

## Run
    npm install
    npm test
    npm run dev
    cp keeper/config.example.json keeper/config.json   # fill addresses
    npm run keeper                                     # dry run
    npm run keeper -- --execute                        # needs KEEPER_PRIVATE_KEY
