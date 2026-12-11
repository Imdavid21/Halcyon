import { Page, Stagger, Item } from "../../components/motion";
import { MARKETS } from "../../lib/markets";

export const metadata = { title: "Risk | Halcyon" };
const LLTV = 0.625;

export default function Risk() {
  return (
    <Page>
      <h1 className="page-title">Risk</h1>
      <p className="lede">What can go wrong for borrowers and lenders, in plain numbers.</p>

      <section className="section" style={{ marginTop: 40 }}>
        <h2>How much room a borrower has</h2>
        <div className="card" style={{ overflowX: "auto" }}>
          <table>
            <thead><tr><th>You borrow this share of your collateral</th><th>Price drop that gets you liquidated</th></tr></thead>
            <tbody>
              {[0.25, 0.4, MARKETS[0].maxLtv, 0.6].map((l) => (
                <tr key={l}><td><b>{(l * 100).toFixed(0)}%</b>{l === MARKETS[0].maxLtv ? " (Halcyon cap)" : l > MARKETS[0].maxLtv ? " (not offered here)" : ""}</td><td>{((1 - l / LLTV) * 100).toFixed(1)}%</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted small" style={{ marginTop: 12 }}>Morpho liquidates a loan once it passes {(LLTV * 100).toFixed(1)}% of collateral value. That can happen at any hour, including when US markets are shut and the price feed is using its last value.</p>
      </section>

      <section className="section">
        <h2>What can still go wrong</h2>
        <Stagger>
          <div style={{ display: "grid", gap: 14, maxWidth: "64ch" }}>
            <Item><div className="note"><h3>Liquidation</h3>If the stock falls enough, your collateral is sold to repay lenders and you pay a penalty of up to about 12.7%. Borrowing less is the only protection.</div></Item>
            <Item><div className="note"><h3>Gaps for lenders</h3>A stock can open far below its last price after earnings, a halt or a weekend. If it falls through the collateral cushion before liquidators act, lenders take the loss.</div></Item>
            <Item><div className="note"><h3>Thin markets</h3>These markets are new and small. A lender may wait for a borrower, and Exit early only works when someone is bidding.</div></Item>
            <Item><div className="note"><h3>Price and token risk</h3>Prices come from oracles on Base and the tokens are issued by Coinbase. A fault in either one reaches the loan.</div></Item>
            <Item><div className="note"><h3>Access</h3>Coinbase stock tokens are for eligible holders outside the United States. This site blocks US traffic. Nothing here is legal or financial advice.</div></Item>
            <Item><div className="note"><h3>Software</h3>The contracts are Morpho's. This interface is unaudited and was built in days for a hackathon. Start small.</div></Item>
          </div>
        </Stagger>
      </section>
    </Page>
  );
}
