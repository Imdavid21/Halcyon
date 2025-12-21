export interface BookLevel {
  price: number
  size: number
}

export interface OrderBook {
  asset_id: string
  bids: BookLevel[]
  asks: BookLevel[]
  timestamp: number
}

export interface MarketPrice {
  condition_id: string
  asset_id: string
  yes_ask: number
  no_ask: number
  yes_bid: number
  no_bid: number
  timestamp: number
}

export interface OrderRequest {
  token_id: string
  side: "BUY" | "SELL"
  size: number
  price: number
  type: "LIMIT" | "FOK" | "IOC"
}

export interface OrderResponse {
  order_id: string
  status: "pending" | "filled" | "cancelled" | "failed"
  filled_amount?: number
  filled_price?: number
}

export interface GammaMarket {
  id: string
  conditionId: string
  question: string
  description: string
  endDate: string
  active: boolean
  closed: boolean
  category: string
  clobTokenIds: string // JSON string array
  makerBaseFee: string
  takerBaseFee: string
}
