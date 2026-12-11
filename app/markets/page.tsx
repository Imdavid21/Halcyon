import { Page } from "../../components/motion";
import { MarketsTable } from "../../components/markets-table";

export const metadata = { title: "Markets | Halcyon" };

export default function Markets() {
  return (
    <Page>
      <h1 className="page-title">Markets</h1>
      <p className="lede">Fixed rate USDC loans against stock tokens. Open a stock to see every repay date, then borrow or lend on the one you want. Rates refresh every 30 seconds.</p>
      <MarketsTable />
    </Page>
  );
}
