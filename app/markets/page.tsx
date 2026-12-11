import { Page } from "../../components/motion";
import { MarketsTable } from "../../components/markets-table";

export const metadata = { title: "Markets | Halcyon" };

export default function Markets() {
  return (
    <Page>
      <h1 style={{ fontSize: "clamp(32px,5vw,48px)" }}>Markets</h1>
      <p className="lede">One market per stock and weekend. Fees come from the best lender offers on Morpho Midnight and refresh every 30 seconds.</p>
      <MarketsTable />
    </Page>
  );
}
