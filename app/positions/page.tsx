import { Page } from "../../components/motion";
import { PositionsView } from "../../components/positions-view";
export const metadata = { title: "Positions | Halcyon" };
export default function Positions() {
  return (
    <Page>
      <h1 className="page-title">Positions</h1>
      <p className="lede">What you hold on Base right now.</p>
      <PositionsView />
    </Page>
  );
}
