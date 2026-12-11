import Status from "./status";
import Live from "./live";
import { MARKETS, short } from "../lib/markets";
import { breakevenDrop } from "../lib/ltv";

export default function Page() {
  return (
    <>
      <nav className="nav">
        <div className="brand"><span className="mark" />Halcyon</div>
        <a className="pill ghost" href="#markets">Markets</a>
      </nav>
      <header className="hero">
        <h1>Weekend loans for <span>tokenized stocks</span></h1>
        <p>Borrow USDC against Coinbase stock tokens on Base for a fixed fee. Nothing is sold until Monday's regular session opens.</p>
        <div className="row">
          <a className="pill" href="#markets">See markets</a>
          <a className="pill ghost" href="#how">How it works</a>
        </div>
      </header>
      <Status />
      <h2 id="live">Live Midnight markets</h2>
      <Live />
      <h2 id="markets">Risk limits</h2>
      <div className="cards">
        {MARKETS.map((m) => (
          <div className="card" key={m.symbol}>
            <div className="sym">{m.symbol}</div>
            <div className="nm">{m.name}</div>
            <div className="kv"><span>Max LTV</span><span>{(m.maxLtv * 100).toFixed(0)}%</span></div>
            <div className="kv"><span>Drop a lender absorbs</span><span>{(breakevenDrop(m.maxLtv, 0.03) * 100).toFixed(1)}%</span></div>
            <div className="kv"><span>Token</span><span className="mono">{short(m.token)}</span></div>
            <div className="kv"><span>Market</span><span>{m.marketId ? short(m.marketId) : "not live yet"}</span></div>
          </div>
        ))}
      </div>
      <h2 id="how">How it works</h2>
      <ol className="steps">
        <li>Lenders post a fixed weekend fee per stock before the Friday 8pm ET feed stop.</li>
        <li>A borrower locks stock tokens, takes the best offer and receives USDC.</li>
        <li>Repay by Monday 9:35am ET. Unpaid loans are liquidated only after the regular session has opened and the feed has two fresh updates.</li>
      </ol>
      <h2>Risks</h2>
      <p className="note">A weekend drop larger than the buffer above causes loss to lenders. Trading halts, splits or a stale feed can delay settlement by up to 24 hours. Available only outside the United States. Unaudited software, built for the Base Stocks Maxxing hackathon.</p>
      <footer>Halcyon. Built on Morpho Midnight on Base.</footer>
    </>
  );
}
