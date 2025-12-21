import { NextResponse } from "next/server"
import { PolymarketClient } from "@/lib/polymarket/client"

export async function GET() {
  console.log("[v0] Testing Polymarket API connection...")

  try {
    const client = new PolymarketClient()

    // Test 1: Fetch active markets
    console.log("[v0] Test 1: Fetching active Crypto markets...")
    const markets = await client.fetchActiveMarkets("Crypto")
    console.log(`[v0] Test 1 Result: ${markets.length} markets found`)

    const sampleMarkets = markets.slice(0, 3).map((m) => ({
      question: m.question,
      condition_id: m.condition_id,
      tokens: m.tokens?.length || 0,
      end_date: m.end_date_iso,
    }))

    // Test 2: If we have markets, fetch an order book
    let orderBookTest = null
    if (markets.length > 0 && markets[0].tokens && markets[0].tokens.length > 0) {
      const tokenId = markets[0].tokens[0].token_id
      console.log(`[v0] Test 2: Fetching order book for token ${tokenId}...`)
      const orderBook = await client.getOrderBook(tokenId)
      orderBookTest = {
        token_id: tokenId,
        bids_count: orderBook?.bids.length || 0,
        asks_count: orderBook?.asks.length || 0,
        best_bid: orderBook?.bids[0]?.price || null,
        best_ask: orderBook?.asks[0]?.price || null,
      }
      console.log(`[v0] Test 2 Result:`, orderBookTest)
    }

    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      tests: {
        markets: {
          total_count: markets.length,
          samples: sampleMarkets,
        },
        order_book: orderBookTest,
      },
    })
  } catch (error) {
    console.error("[v0] Polymarket test error:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 500 },
    )
  }
}
