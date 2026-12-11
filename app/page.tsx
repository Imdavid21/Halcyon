import Link from "next/link";
import { Week } from "../components/week";
import { Page, Stagger, Item } from "../components/motion";
import { HomeMarkets } from "../components/home-markets";

export default function Home() {
  return (
    <Page>
      <section style={{ paddingTop: 36 }}>
        <h1>Borrow against your stocks over the weekend</h1>
        <p className="lede">Lock Coinbase stock tokens on Base and take USDC at a fixed fee. Nothing gets sold while US markets are dark. You repay on Monday morning.</p>
        <div className="row">
          <Link className="btn" href="/borrow">Borrow USDC</Link>
          <Link className="btn quiet" href="/lend">Lend USDC</Link>
        </div>
        <Week />
      </section>

      <section className="section">
        <h2>Open markets</h2>
        <HomeMarkets />
      </section>

      <section className="section">
        <h2>How a weekend loan works</h2>
        <Stagger>
          <ol className="steps">
            <Item><li><div><h3>Lenders post a fee</h3><span className="muted">Before the Friday 8:00 PM ET price feed stop, lenders offer USDC at a fixed fee for one weekend.</span></div></li></Item>
            <Item><li><div><h3>Borrowers lock stock tokens</h3><span className="muted">Pick a stock, deposit it, and take the best offer. The fee is known before you sign.</span></div></li></Item>
            <Item><li><div><h3>Repay on Monday</h3><span className="muted">The loan matures Monday at 9:35 AM ET. Unpaid loans are only liquidated after the regular session opens and the feed has two fresh updates.</span></div></li></Item>
          </ol>
        </Stagger>
      </section>
    </Page>
  );
}
