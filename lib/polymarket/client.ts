import type { OrderRequest, OrderResponse, GammaMarket, OrderBook } from "./types"

declare var process: {
  env: {
    [key: string]: string | undefined
  }
}

export class PolymarketClient {
  private clobUrl = "https://clob.polymarket.com"
  private gammaUrl = "https://gamma-api.polymarket.com"
  private wsUrl = "wss://ws-subscriptions-clob.polymarket.com/ws"
  private ws: WebSocket | null = null
  private marketCallbacks: Map<string, (update: any) => void> = new Map()

  constructor(
    private apiKey = process.env.POLY_API_KEY,
    private apiSecret = process.env.POLY_API_SECRET,
    private apiPassphrase = process.env.POLY_API_PASSPHRASE,
    private polyAddress = process.env.POLY_ADDRESS,
  ) {}

  // Connect to WebSocket with auto-reconnect and heartbeat
  async connectWebSocket(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (this.ws?.readyState === WebSocket.OPEN) return resolve()

      this.ws = new WebSocket(this.wsUrl)

      this.ws.onopen = () => {
        console.log("[Polymarket] WebSocket Connected")
        this.resubscribeAll()
        resolve()
      }

      this.ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data)
          this.handleWsMessage(data)
        } catch (e) {
          console.error("[Polymarket] WS Parse Error:", e)
        }
      }

      this.ws.onerror = (e) => {
        console.error("[Polymarket] WS Error:", e)
        reject(e)
      }

      this.ws.onclose = () => {
        console.log("[Polymarket] WS Disconnected. Retrying in 5s...")
        setTimeout(() => this.connectWebSocket(), 5000)
      }
    })
  }

  private handleWsMessage(data: any) {
    // Handle 'book' and 'price_change' messages from Polymarket CLOB
    const assetId = data.asset_id || data.condition_id
    if (!assetId) return

    const callback = this.marketCallbacks.get(assetId)
    if (callback) {
      callback(data)
    }
  }

  private resubscribeAll() {
    for (const assetId of this.marketCallbacks.keys()) {
      this.sendWs({
        type: "subscribe",
        channel: "market",
        assets_ids: [assetId],
      })
    }
  }

  private sendWs(msg: any) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg))
    }
  }

  // Subscribe to L2 book updates for a specific token
  subscribeToBook(assetId: string, callback: (book: OrderBook) => void) {
    this.marketCallbacks.set(assetId, (data) => {
      if (data.event_type === "book" || data.event_type === "price_change") {
        callback({
          asset_id: assetId,
          bids: (data.bids || []).map((b: any) => ({ price: Number(b.price), size: Number(b.size) })),
          asks: (data.asks || []).map((a: any) => ({ price: Number(a.price), size: Number(a.size) })),
          timestamp: Date.now(),
        })
      }
    })

    this.sendWs({
      type: "subscribe",
      channel: "market",
      assets_ids: [assetId],
    })
  }

  // Gamma API: Discover fast-expiring markets
  async fetchActiveMarkets(category = "Crypto"): Promise<GammaMarket[]> {
    try {
      console.log(`[v0] [Polymarket] Fetching ${category} markets from Gamma API...`)
      const url = `${this.gammaUrl}/markets?active=true&closed=false&enableOrderBook=true&category=${category}&limit=50`
      console.log(`[v0] [Polymarket] Request URL: ${url}`)

      const response = await fetch(url)

      if (!response.ok) {
        console.error(`[v0] [Polymarket] Gamma API returned status ${response.status}`)
        return []
      }

      const data = await response.json()
      console.log(`[v0] [Polymarket] Received ${data.length || 0} markets from Gamma API`)

      // Log first market for debugging
      if (data && data.length > 0) {
        console.log(`[v0] [Polymarket] Sample market:`, JSON.stringify(data[0]).slice(0, 200))
      }

      return data || []
    } catch (error) {
      console.error("[v0] [Polymarket] Gamma Fetch Error:", error)
      return []
    }
  }

  // CLOB API: Fetch individual book snapshot
  async getOrderBook(assetId: string): Promise<OrderBook | null> {
    try {
      console.log(`[v0] [Polymarket] Fetching order book for token: ${assetId}`)
      const response = await fetch(`${this.clobUrl}/book?token_id=${assetId}`)

      if (!response.ok) {
        console.error(`[v0] [Polymarket] Order book API returned status ${response.status}`)
        return null
      }

      const data = await response.json()
      console.log(
        `[v0] [Polymarket] Order book received - Bids: ${data.bids?.length || 0}, Asks: ${data.asks?.length || 0}`,
      )

      return {
        asset_id: assetId,
        bids: (data.bids || []).map((b: any) => ({ price: Number(b.price), size: Number(b.size) })),
        asks: (data.asks || []).map((a: any) => ({ price: Number(a.price), size: Number(a.size) })),
        timestamp: Date.now(),
      }
    } catch (error) {
      console.error("[v0] [Polymarket] Book Fetch Error:", error)
      return null
    }
  }

  // CLOB API: Place orders (Requires L2 Auth Headers)
  async placeOrder(order: OrderRequest): Promise<OrderResponse> {
    console.log("[Polymarket] Executing Order:", order)

    // Note: In real production, this requires L2 HMAC signatures
    // and EIP-712 order signing. Using official client is recommended.
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      POLY_API_KEY: this.apiKey || "",
      POLY_PASSPHRASE: this.apiPassphrase || "",
    }

    try {
      const response = await fetch(`${this.clobUrl}/order`, {
        method: "POST",
        headers,
        body: JSON.stringify(order),
      })
      const data = await response.json()
      return {
        order_id: data.orderID || `sim_${Date.now()}`,
        status: data.status || "filled",
        filled_amount: order.size,
        filled_price: order.price,
      }
    } catch (error) {
      console.error("[Polymarket] Order Error:", error)
      return { order_id: "", status: "failed" }
    }
  }

  // Check if a market (condition_id) has resolved/settled
  async isMarketResolved(conditionId: string): Promise<boolean> {
    try {
      const response = await fetch(`${this.gammaUrl}/markets/${conditionId}`)
      if (!response.ok) return false
      const data = await response.json()
      // In Gamma API, closed: true or a defined status usually means resolution
      return data.closed === true || data.status === "resolved"
    } catch (error) {
      console.error(`[Polymarket] Error checking resolution for ${conditionId}:`, error)
      return false
    }
  }

  disconnect() {
    if (this.ws) {
      this.ws.close()
      this.ws = null
    }
    this.marketCallbacks.clear()
  }
}
