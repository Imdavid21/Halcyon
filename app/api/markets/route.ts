import { loadMarkets } from "../../../lib/midnight";
export const dynamic = "force-dynamic";
// One upstream read per 15 seconds, shared by everyone hitting this server instance.
let cache: { at: number; body: Awaited<ReturnType<typeof loadMarkets>> } | null = null;
export async function GET() {
  if (!cache || Date.now() - cache.at > 15_000 || cache.body.error) cache = { at: Date.now(), body: await loadMarkets() };
  return Response.json(cache.body);
}
