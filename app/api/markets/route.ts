import { loadMarkets } from "../../../lib/midnight";
export const dynamic = "force-dynamic";
export async function GET() {
  return Response.json(await loadMarkets());
}
