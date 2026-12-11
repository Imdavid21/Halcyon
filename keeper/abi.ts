// ABI fragments taken from the Morpho Midnight contract docs (signatures only).
// The Market struct is kept as an opaque tuple built from config: the CollateralParams fields
// are not documented on the page we read, so the market tuple must be copied from an existing market.
export const feedAbi = [
  { type: "function", name: "latestRoundData", stateMutability: "view", inputs: [], outputs: [
    { name: "roundId", type: "uint80" }, { name: "answer", type: "int256" }, { name: "startedAt", type: "uint256" },
    { name: "updatedAt", type: "uint256" }, { name: "answeredInRound", type: "uint80" } ] },
  { type: "function", name: "getRoundData", stateMutability: "view", inputs: [{ name: "_roundId", type: "uint80" }], outputs: [
    { name: "roundId", type: "uint80" }, { name: "answer", type: "int256" }, { name: "startedAt", type: "uint256" },
    { name: "updatedAt", type: "uint256" }, { name: "answeredInRound", type: "uint80" } ] },
  { type: "function", name: "decimals", stateMutability: "view", inputs: [], outputs: [{ type: "uint8" }] },
] as const;

export const liquidateSignature =
  "function liquidate((uint256 chainId,address midnight,address loanToken,(address token,address oracle,uint256 lltv,uint256 liquidationCursor)[] collateralParams,uint256 maturity,uint256 rcfThreshold,address enterGate,address liquidatorGate) market, uint256 collateralIndex, uint256 seizedAssets, uint256 repaidUnits, address borrower, bool postMaturityMode, address receiver, address callback, bytes data) returns (uint256 outputSeizedAssets, uint256 outputRepaidUnits)";
