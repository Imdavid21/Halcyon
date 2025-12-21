import { PolymarketClient } from "../polymarket/client"
import { ArbitrageScanner } from "./scanner"
import { createClient } from "@/lib/supabase/server"
import type { OrderBook, GammaMarket } from "../polymarket/types"

export class BotManager {
  private polyClient: PolymarketClient
  private scanner: ArbitrageScanner
  private isRunning = false
  private scanInterval: NodeJS.Timeout | null = null
  private activeSubscriptions = new Set<string>()

  constructor() {
    this.polyClient = new PolymarketClient()
    this.scanner = new ArbitrageScanner(0.015) // 1.5% minimum edge
  }

  async start() {
    if (this.isRunning) {
      console.log("[v0] [BotManager] Already running")
      return
    }

    console.log("[v0] [BotManager] Starting bot...")
    this.isRunning = true

    // Connect to Polymarket WebSocket
    try {
      console.log("[v0] [BotManager] Connecting to Polymarket WebSocket...")
      await this.polyClient.connectWebSocket()
      console.log("[v0] [BotManager] Successfully connected to Polymarket WebSocket")
    } catch (error) {
      console.error("[v0] [BotManager] Failed to connect to WebSocket:", error)
      await this.logToDatabase("error", "Failed to connect to Polymarket WebSocket", { error })
    }

    // Start scanning for markets and opportunities immediately
    console.log("[v0] [BotManager] Starting initial scan...")
    this.scanForOpportunities()

    // Set up periodic scanning (every 30 seconds)
    this.scanInterval = setInterval(() => {
      console.log("[v0] [BotManager] Running periodic scan...")
      this.scanForOpportunities()
    }, 30000)

    await this.logToDatabase("success", "Bot started and scanning for opportunities", {})
  }

  async stop() {
    console.log("[BotManager] Stopping bot...")
    this.isRunning = false

    if (this.scanInterval) {
      clearInterval(this.scanInterval)
      this.scanInterval = null
    }

    this.polyClient.disconnect()
    this.activeSubscriptions.clear()

    await this.logToDatabase("info", "Bot stopped", {})
  }

  private async scanForOpportunities() {
    if (!this.isRunning) {
      console.log("[v0] [BotManager] Bot not running, skipping scan")
      return
    }

    console.log("[v0] [BotManager] ========== Starting Market Scan ==========")

    try {
      // Fetch active markets from Gamma API
      console.log("[v0] [BotManager] Fetching active crypto markets...")
      const markets = await this.polyClient.fetchActiveMarkets("Crypto")
      console.log(`[v0] [BotManager] Found ${markets.length} active crypto markets`)

      if (markets.length === 0) {
        console.log("[v0] [BotManager] No markets returned from Gamma API")
        await this.logToDatabase("warning", "No markets found in Gamma API", {})
        return
      }

      // Filter for binary markets with both YES and NO tokens
      const binaryMarkets = markets.filter((m: GammaMarket) => m.tokens && m.tokens.length === 2)

      console.log(`[v0] [BotManager] Filtered to ${binaryMarkets.length} binary markets`)

      if (binaryMarkets.length === 0) {
        console.log("[v0] [BotManager] No binary markets found")
        await this.logToDatabase("info", "No binary markets available", { total_markets: markets.length })
        return
      }

      // Check each market for arbitrage opportunities
      let opportunitiesFound = 0
      const marketsToCheck = binaryMarkets.slice(0, 20) // Check first 20 markets

      console.log(`[v0] [BotManager] Checking ${marketsToCheck.length} markets for arbitrage...`)

      for (const market of marketsToCheck) {
        const foundOpportunity = await this.checkMarket(market)
        if (foundOpportunity) opportunitiesFound++
      }

      console.log(`[v0] [BotManager] ========== Scan Complete: ${opportunitiesFound} opportunities found ==========`)

      await this.logToDatabase(
        "info",
        `Scanned ${marketsToCheck.length} markets, found ${opportunitiesFound} opportunities`,
        {
          total_markets: markets.length,
          binary_markets: binaryMarkets.length,
          checked_markets: marketsToCheck.length,
          opportunities_found: opportunitiesFound,
        },
      )
    } catch (error) {
      console.error("[v0] [BotManager] Error scanning markets:", error)
      await this.logToDatabase("error", "Error scanning markets", { error: String(error) })
    }
  }

  private async checkMarket(market: GammaMarket): Promise<boolean> {
    try {
      if (!market.tokens || market.tokens.length !== 2) {
        console.log(`[v0] [BotManager] Skipping market ${market.condition_id} - not binary`)
        return false
      }

      const yesToken = market.tokens.find((t: any) => t.outcome === "Yes")
      const noToken = market.tokens.find((t: any) => t.outcome === "No")

      if (!yesToken || !noToken) {
        console.log(`[v0] [BotManager] Skipping market ${market.condition_id} - missing YES/NO tokens`)
        return false
      }

      console.log(`[v0] [BotManager] Checking market: ${market.question}`)
      console.log(`[v0] [BotManager]   YES token: ${yesToken.token_id}`)
      console.log(`[v0] [BotManager]   NO token: ${noToken.token_id}`)

      // Fetch order books for both tokens
      const yesBook = await this.polyClient.getOrderBook(yesToken.token_id)
      const noBook = await this.polyClient.getOrderBook(noToken.token_id)

      if (!yesBook || !noBook) {
        console.log(`[v0] [BotManager] Could not fetch order books for ${market.condition_id}`)
        return false
      }

      // Check if books have sufficient liquidity
      if (yesBook.asks.length === 0 || noBook.asks.length === 0) {
        console.log(`[v0] [BotManager] Insufficient liquidity for ${market.condition_id}`)
        return false
      }

      const yesAsk = yesBook.asks[0].price
      const noAsk = noBook.asks[0].price
      const spread = 1.0 - (yesAsk + noAsk)

      console.log(`[v0] [BotManager]   YES ask: ${yesAsk}, NO ask: ${noAsk}, Spread: ${spread.toFixed(4)}`)

      // Evaluate for arbitrage opportunity
      const opportunity = this.scanner.evaluate(market.condition_id, yesBook, noBook, 50.0)

      if (opportunity) {
        console.log(`[v0] [BotManager] 🎯 ARBITRAGE OPPORTUNITY FOUND!`)
        console.log(`[v0] [BotManager]   Market: ${market.question}`)
        console.log(`[v0] [BotManager]   Profit: ${(spread * 100).toFixed(2)}%`)
        await this.saveOpportunity(market, yesBook, noBook)
        return true
      } else {
        console.log(`[v0] [BotManager]   No arbitrage (spread too small or negative)`)
      }

      return false
    } catch (error) {
      console.error(`[v0] [BotManager] Error checking market ${market.condition_id}:`, error)
      return false
    }
  }

  private async saveOpportunity(market: GammaMarket, yesBook: OrderBook, noBook: OrderBook) {
    const supabase = await createClient()

    try {
      // First, save or update the market
      const { error: marketError } = await supabase.from("markets").upsert(
        {
          condition_id: market.condition_id,
          question: market.question || "Unknown Market",
          end_date: market.end_date_iso || new Date(Date.now() + 86400000).toISOString(),
          category: market.category || "Crypto",
          yes_token_id: market.tokens[0]?.token_id || "",
          no_token_id: market.tokens[1]?.token_id || "",
          status: market.closed ? "closed" : "active",
          updated_at: new Date().toISOString(),
        },
        { onConflict: "condition_id" },
      )

      if (marketError) {
        console.error("[BotManager] Error saving market:", marketError)
        return
      }

      // Calculate spread and profit potential
      const yesAsk = yesBook.asks[0]?.price || 0
      const noAsk = noBook.asks[0]?.price || 0
      const spread = 1.0 - (yesAsk + noAsk)
      const profitPotential = spread * 100 // As percentage

      // Save the opportunity
      const { error: oppError } = await supabase.from("opportunities").insert({
        condition_id: market.condition_id,
        yes_ask: yesAsk,
        no_ask: noAsk,
        spread: spread,
        profit_potential: profitPotential,
        status: "pending",
        discovered_at: new Date().toISOString(),
      })

      if (oppError) {
        console.error("[BotManager] Error saving opportunity:", oppError)
      } else {
        console.log(
          `[BotManager] Saved opportunity for ${market.question}: spread=${spread.toFixed(4)}, profit=${profitPotential.toFixed(2)}%`,
        )
        await this.logToDatabase("success", `Found arbitrage opportunity: ${market.question}`, {
          condition_id: market.condition_id,
          spread: spread,
          profit_potential: profitPotential,
        })
      }
    } catch (error) {
      console.error("[BotManager] Error in saveOpportunity:", error)
    }
  }

  private async logToDatabase(level: string, message: string, details: any) {
    try {
      const supabase = await createClient()
      await supabase.from("bot_logs").insert({
        level,
        message,
        details,
        created_at: new Date().toISOString(),
      })
    } catch (error) {
      console.error("[BotManager] Error logging to database:", error)
    }
  }

  getStatus() {
    return {
      isRunning: this.isRunning,
      activeSubscriptions: this.activeSubscriptions.size,
    }
  }
}

// Global singleton instance
let botManagerInstance: BotManager | null = null

export function getBotManager(): BotManager {
  if (!botManagerInstance) {
    botManagerInstance = new BotManager()
  }
  return botManagerInstance
}
