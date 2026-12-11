import { Page, Stagger, Item } from "../../components/motion";
import { MARKETS } from "../../lib/markets";
import { breakevenDrop } from "../../lib/ltv";

export const metadata = { title: "Risk | Halcyon" };

export default function Risk() {
  return (
    <Page>
      <h1 style={{ fontSize: "clamp(32px,5vw,48px)" }}>Risk</h1>
      <p className="lede">What can go wrong, and how much room lenders have before it costs them.</p>

      <section className="section" style={{ marginTop: 40 }}>
        <h2>Loan limits</h2>
        <table>
          <thead><tr><th>Stock</th><th>Max loan to value</th><th>Drop a lender absorbs</th><th>At 80% instead</th></tr></thead>
          <tbody>
            {MARKETS.map((m) => (
              <tr key={m.symbol}>
                <td><b>{m.symbol}</b></td>
                <td>{(m.maxLtv * 100).toFixed(0)}%</td>
                <td>{(breakevenDrop(m.maxLtv, 0.03) * 100).toFixed(1)}%</td>
                <td>{(breakevenDrop(0.8, 0.03) * 100).toFixed(1)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="muted small" style={{ marginTop: 12 }}>The drop figure assumes 3% slippage when selling, a 0.5% oracle error and a 0.3% fee. The worst weekend move we have a source for is 14.2% for NVDA, so the buffer is real, but it is not a guarantee.</p>
      </section>

      <section className="section">
        <h2>What can still go wrong</h2>
        <Stagger>
          <div style={{ display: "grid", gap: 14, maxWidth: "64ch" }}>
            <Item><div className="note"><h3>Gaps bigger than the buffer</h3>An earnings surprise, a halt or a market wide shock can move a stock further than the buffer over one weekend. Lenders carry that loss.</div></Item>
            <Item><div className="note"><h3>Delayed settlement</h3>If a stock is halted or its feed is stale on Monday, settlement waits and can be extended up to three times. Interest does not stop the risk during that time.</div></Item>
            <Item><div className="note"><h3>Feed and token risk</h3>Prices come from Chainlink feeds on Base and the tokens are issued by Coinbase. A fault in either one reaches the loan.</div></Item>
            <Item><div className="note"><h3>Access</h3>Coinbase stock tokens are for eligible holders outside the United States. This site blocks US traffic. It is not legal advice.</div></Item>
            <Item><div className="note"><h3>Software</h3>The contracts are Morpho Midnight. This interface is unaudited and was built in days for a hackathon. Start small.</div></Item>
          </div>
        </Stagger>
      </section>
    </Page>
  );
}
