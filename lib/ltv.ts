export interface LtvInputs { q: number; slippage: number; oracleDev?: number; fee?: number }

/** Maximum loan to value so the lender is whole after a tail weekend gap q (negative), sale slippage, oracle deviation and fee. */
export function ltvMax({ q, slippage, oracleDev = 0.005, fee = 0.003 }: LtvInputs): number {
  if (q > 0) throw new Error("q must be the tail loss as a negative number");
  return ((1 + q) * (1 - slippage) * (1 - oracleDev)) / (1 + fee);
}

/** Weekend drop a lender can absorb at a given LTV. */
export function breakevenDrop(ltv: number, slippage: number, oracleDev = 0.005, fee = 0.003): number {
  return 1 - (ltv * (1 + fee)) / ((1 - slippage) * (1 - oracleDev));
}

/** Interest for a number of hours at an annual rate, as a fraction. */
export function weekendInterest(apr: number, hours = 49): number {
  return (apr * hours) / (365 * 24);
}

export const MVP_MAX_LTV: Record<string, number> = { NVDAc: 0.5, AAPLc: 0.5, METAc: 0.5, GOOGLc: 0.5 };
