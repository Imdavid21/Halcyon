import type { OrderBook } from "../polymarket/types"

export interface ArbitrageOpportunity {
  condition_id: string
  yes_token: string
  no_token: string
  qty: number
  yes_effective_price: number
  no_effective_price: number
  total_cost: number
  estimated_profit: number
  liquidity_score: number // Combined available size at top asks
  timestamp: number
}

export class ArbitrageScanner {
  private minEdge = 0.015 // 1.5 cents margin (fees + slippage)
  private takerFeeBps = 10 // Example: 0.1% or 10 bps
  private gasBuffer = 0.005 // Fixed buffer for gas/safety

  constructor(minEdge = 0.015) {
    this.minEdge = minEdge
  }

  // Walk the book to find effective cost for a target quantity
  private getCostForSize(book: OrderBook, qty: number): number | null {
    let remaining = qty
    let totalCost = 0

    // Sort asks by price (already sorted usually)
    for (const lvl of book.asks) {
      const take = Math.min(remaining, lvl.size)
      totalCost += take * lvl.price
      remaining -= take
      if (remaining <= 1e-9) return totalCost / qty
    }

    return null // Insufficient depth
  }

  // Estimate fees for a given notional value
  private estimateFees(notional: number): number {
    return notional * (this.takerFeeBps / 10000)
  }

  // Check if a pair of YES/NO books present an opportunity
  evaluate(
    conditionId: string,
    yesBook: OrderBook,
    noBook: OrderBook,
    targetQty = 50.0
  ): ArbitrageOpportunity | null {
    const yesPrice = this.getCostForSize(yesBook, targetQty)
    const noPrice = this.getCostForSize(noBook, targetQty)

    if (yesPrice === null || noPrice === null) return null

    const notional = (yesPrice + noPrice) * targetQty
    const fees = this.estimateFees(notional)
    const totalCost = notional + fees + this.gasBuffer

    const maxCost = (1.0 - this.minEdge) * targetQty

    if (totalCost <= maxCost) {
      // Combined liquidity score (min of top level sizes)
      const yesBestSize = yesBook.asks[0]?.size || 0
      const noBestSize = noBook.asks[0]?.size || 0
      const liquidityScore = Math.min(yesBestSize, noBestSize)

      console.log(`[Scanner] Arb Found: ${conditionId}, Cost: ${totalCost.toFixed(4)}, Liq: ${liquidityScore.toFixed(2)}`)

      return {
        condition_id: conditionId,
        yes_token: yesBook.asset_id,
        no_token: noBook.asset_id,
        qty: targetQty,
        yes_effective_price: yesPrice,
        no_effective_price: noPrice,
        total_cost: totalCost,
        estimated_profit: targetQty - totalCost,
        liquidity_score: liquidityScore,
        timestamp: Date.now(),
      }
    }

    return null
  }

  // Find the most liquid opportunity from a list
  findBest(opportunities: ArbitrageOpportunity[]): ArbitrageOpportunity | null {
    if (opportunities.length === 0) return null
    return opportunities.reduce((best, curr) => (curr.liquidity_score > best.liquidity_score ? curr : best))
  }

  updateConfig(config: { minEdge?: number; takerFeeBps?: number }) {
    if (config.minEdge !== undefined) this.minEdge = config.minEdge
    if (config.takerFeeBps !== undefined) this.takerFeeBps = config.takerFeeBps
  }
}
