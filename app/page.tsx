import { Page } from "../components/motion";
import { MarketsTable } from "../components/markets-table";
import { HomeHero } from "../components/home-hero";
import { AssetCards } from "../components/asset-cards";

export default function Home() {
  return (
    <Page>
      <HomeHero />
      <AssetCards />
      <MarketsTable />
    </Page>
  );
}
