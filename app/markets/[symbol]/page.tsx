import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Page } from "../../../components/motion";
import { MarketView } from "../../../components/market-view";
import { MARKETS } from "../../../lib/markets";

export function generateStaticParams() { return MARKETS.map((m) => ({ symbol: m.symbol })); }
export async function generateMetadata({ params }: { params: Promise<{ symbol: string }> }) {
  const { symbol } = await params;
  return { title: `${symbol} | Halcyon` };
}
export default async function Market({ params }: { params: Promise<{ symbol: string }> }) {
  const { symbol } = await params;
  if (!MARKETS.some((m) => m.symbol === symbol)) notFound();
  return <Page><Suspense><MarketView symbol={symbol} /></Suspense></Page>;
}
