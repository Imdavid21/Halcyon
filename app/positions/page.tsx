import { Page } from "../../components/motion";
import { PositionsView } from "../../components/positions-view";
export const metadata = { title: "Portfolio | Halcyon" };
export default function Positions() {
  return (
    <Page>
      <h1 className="page-title">Portfolio</h1>
      <p className="lede">What you owe, what you are owed, and what is in your wallet.</p>
      <PositionsView />
    </Page>
  );
}
