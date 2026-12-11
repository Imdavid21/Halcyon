// Token addresses are from base.org/stocks and the Morpho market pages. Feed addresses are from docs.base.org.
// A stock with no feed listed here is priced from its Morpho market oracle instead.
export interface MarketView { symbol: string; name: string; maxLtv: number; token: string; feed: string; marketId?: string }
export const MARKETS: MarketView[] = [
  { symbol: "NVDAc", name: "NVIDIA", maxLtv: 0.5, token: "0xb20000000000000000000078ee7ce2fE4908108C", feed: "0x04689a41629776563E6822F76f2e57D148d28513" },
  { symbol: "AAPLc", name: "Apple", maxLtv: 0.5, token: "0xb200000000000000000000C2e324d24d7eEcd1fb", feed: "0x787f13dEa48Db0897CbCDD985de77809D837F988" },
  { symbol: "METAc", name: "Meta", maxLtv: 0.5, token: "0xb2000000000000000000008bC8786B856E61707C", feed: "" },
  { symbol: "GOOGLc", name: "Alphabet", maxLtv: 0.5, token: "0xb2000000000000000000002D0BA3164cc74f58B7", feed: "0x5bF49E0ffA937CE2FfF033c739aD7C634c4D34F2" },
];
export const short = (a: string) => `${a.slice(0, 6)}...${a.slice(-4)}`;
