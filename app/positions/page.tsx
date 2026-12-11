import { Page } from "../../components/motion";
import { PositionsView } from "../../components/positions-view";
export const metadata = { title: "Portfolio | Halcyon" };
export default function Positions() {
  return (
    <Page>
      <h1 className="page-title">Portfolio</h1>
      <PositionsView />
    </Page>
  );
}
