import { Page, Stagger, Item } from "../../components/motion";
import { HomeHero } from "../../components/home-hero";
import { Week } from "../../components/week";
import { Faq } from "../../components/faq";

export const metadata = { title: "Guide | Halcyon" };

export default function About() {
  return (
    <Page>
      <section className="hero">
        <h1>Borrow against your stocks at a rate that stays put.</h1>
        <p className="lede">Lock Coinbase stock tokens on Base, take USDC, and know the full cost and the repay date before you sign.</p>
        <HomeHero />
      </section>
      <section className="section">
        <h2>How a loan works</h2>
        <Stagger>
          <ol className="steps">
            <Item><li><div><h3>Pick a market and a repay date</h3><span className="muted">Each date has its own fixed rate, set by what lenders are offering.</span></div></li></Item>
            <Item><li><div><h3>Review, then confirm</h3><span className="muted">You see the interest in dollars and your liquidation price on the review step, before anything is signed.</span></div></li></Item>
            <Item><li><div><h3>Repay any time up to the date</h3><span className="muted">Pay back from Portfolio and your tokens unlock in the same transaction.</span></div></li></Item>
          </ol>
        </Stagger>
      </section>
      <section className="section">
        <h2>Weekend loans are next</h2>
        <p className="lede" style={{ marginTop: 0 }}>US stock prices stop updating from Friday evening to Sunday evening. Halcyon is built to add loans that open before that gap and close on Monday morning. Those markets are not live on Morpho yet, so today you borrow to the monthly dates.</p>
        <Week />
      </section>
      <section className="section">
        <h2>Questions</h2>
        <Faq />
      </section>
    </Page>
  );
}
