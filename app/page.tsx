import Link from "next/link";
import { Week } from "../components/week";
import { Page, Stagger, Item } from "../components/motion";
import { HomeMarkets } from "../components/home-markets";
import { Ticker } from "../components/ticker";
import { Faq } from "../components/faq";

export default function Home() {
  return (
    <Page>
      <section className="hero">
        <h1>Borrow against stocks. Skip the weekend.</h1>
        <p className="lede">Lock Coinbase stock tokens on Base and take USDC at a fixed fee. Nothing gets sold while US markets are dark.</p>
        <div className="row">
          <Link className="btn blue" href="/borrow">Borrow USDC</Link>
          <Link className="btn quiet" href="/lend">Lend USDC</Link>
        </div>
        <Ticker />
        <Week />
      </section>

      <section className="section">
        <h2>Real prices only</h2>
        <Stagger className="features">
          <Item><div className="card"><h3>Fixed fee</h3><span className="muted">You see the full cost before you sign. No rate that moves under you.</span></div></Item>
          <Item><div className="card"><h3>No weekend liquidations</h3><span className="muted">Sales wait for the Monday open and two fresh price updates.</span></div></Item>
          <Item><div className="card"><h3>Your wallet</h3><span className="muted">Non custodial loans on Morpho Midnight. You repay or you get sold, nothing in between.</span></div></Item>
        </Stagger>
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
            <Item><li><div><h3>Borrowers lock stock tokens</h3><span className="muted">Pick a stock, deposit it, and take the best offer.</span></div></li></Item>
            <Item><li><div><h3>Repay on Monday</h3><span className="muted">The loan matures Monday at 9:35 AM ET. Unpaid loans are only sold after the open.</span></div></li></Item>
          </ol>
        </Stagger>
      </section>

      <section className="section">
        <h2>Questions</h2>
        <Faq />
      </section>
    </Page>
  );
}
