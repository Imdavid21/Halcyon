import type { PolymarketClient } from "../polymarket/client"
import type { ArbitrageOpportunity } from "./scanner"
import type { OrderResponse } from "../polymarket/types"

export interface ExecutionResult {
  success: boolean
  yes_order?: OrderResponse
  no_order?: OrderResponse
  error?: string
  is_partial?: boolean
}

export class ArbitrageExecutor {
  private activeTradeCondition: string | null = null

  constructor(
    private client: PolymarketClient,
    private maxRiskBudget = 100.0,
  ) { }

  // Check if we are currently waiting for a trade to resolve
  async canExecute(): Promise<boolean> {
    if (!this.activeTradeCondition) return true

    // Check if the previous trade has resolved
    const resolved = await this.client.isMarketResolved(this.activeTradeCondition)
    if (resolved) {
      console.log(`[Executor] Previous trade ${this.activeTradeCondition} resolved. Clearing state.`)
      this.activeTradeCondition = null
      return true
    }

    return false
  }

  // Execute arbitrage by placing both YES and NO IOC orders
  async execute(opportunity: ArbitrageOpportunity): Promise<ExecutionResult> {
    if (!(await this.canExecute())) {
      return { success: false, error: "Waiting for previous trade to resolve" }
    }
    const { yes_token, no_token, qty, yes_effective_price, no_effective_price } = opportunity

    console.log(`[Executor] Attempting Arb Execution: ${opportunity.condition_id}`)

    try {
      // Place orders near-simultaneously (not truly atomic, but fast)
      const [yesResult, noResult] = await Promise.all([
        this.client.placeOrder({
          token_id: yes_token,
          side: "BUY",
          size: qty,
          price: yes_effective_price * 1.001, // Slight buffer to ensure fill
          type: "IOC",
        }),
        this.client.placeOrder({
          token_id: no_token,
          side: "BUY",
          size: qty,
          price: no_effective_price * 1.001, // Slight buffer to ensure fill
          type: "IOC",
        })
      ])

      const yesFilled = yesResult.status === "filled"
      const noFilled = noResult.status === "filled"

      // 1. Perfect Case: Both legs filled
      if (yesFilled && noFilled) {
        console.log(`[Executor] Execution SUCCESS: Both legs filled`)
        this.activeTradeCondition = opportunity.condition_id
        return { success: true, yes_order: yesResult, no_order: noResult }
      }

      // 2. Dangerous Case: Partial Fill / Orphan Leg
      if (yesFilled || noFilled) {
        console.warn(`[Executor] ORPHAN LEG DETECTED. Unwinding...`)
        await this.handleOrphanLeg(yesResult, noResult, opportunity)
        return {
          success: false,
          is_partial: true,
          yes_order: yesResult,
          no_order: noResult,
          error: "Orphan leg detected and unwound"
        }
      }

      // 3. Clean Failure: Neither leg filled
      return { success: false, error: "Neither leg filled" }

    } catch (error) {
      console.error(`[Executor] Execution Critical Error:`, error)
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      }
    }
  }

  // Immediately unwind the filled leg to minimize directional risk
  private async handleOrphanLeg(
    yesOrder: OrderResponse,
    noOrder: OrderResponse,
    opportunity: ArbitrageOpportunity
  ) {
    const filledLeg = yesOrder.status === "filled" ? "YES" : "NO"
    const tokenId = filledLeg === "YES" ? opportunity.yes_token : opportunity.no_token
    const qty = filledLeg === "YES" ? yesOrder.filled_amount : noOrder.filled_amount

    if (!qty) return

    console.log(`[Executor] Unwinding ${filledLeg} leg: ${qty} units`)

    try {
      // Place a sell order to flatten the position
      // Using a slightly lower price to ensure immediate execution
      await this.client.placeOrder({
        token_id: tokenId,
        side: "SELL",
        size: qty,
        price: 0, // Market-ish (some CLOBs use 0 for market-at-best-bid)
        type: "IOC"
      })
    } catch (e) {
      console.error(`[Executor] FAILED TO UNWIND ORPHAN LEG. Manual intervention required.`, e)
    }
  }

  updateRiskBudget(budget: number) {
    this.maxRiskBudget = budget
  }
}
