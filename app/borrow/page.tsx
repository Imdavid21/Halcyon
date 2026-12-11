import { redirect } from "next/navigation";
import { MARKETS } from "../../lib/markets";

export default async function Go({ searchParams }: { searchParams: Promise<{ stock?: string; term?: string }> }) {
  const q = await searchParams;
  const symbol = MARKETS.some((m) => m.symbol === q.stock) ? q.stock : MARKETS[0].symbol;
  redirect(`/markets/${symbol}?side=borrow${q.term ? `&term=${Number(q.term) || ""}` : ""}`);
}
