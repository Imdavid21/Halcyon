import { Page } from "../components/motion";
import { MarketsTable } from "../components/markets-table";
import { HomeHero } from "../components/home-hero";

export default function Home() {
  return (
    <Page>
      <HomeHero />
      <MarketsTable />
    </Page>
  );
}
