export type OpportunityStatus = "pending" | "executing" | "completed" | "failed" | "orphaned"
export type TradeLegStatus = "pending" | "filled" | "cancelled" | "failed"
export type LogLevel = "info" | "warning" | "error" | "success"

export interface Market {
  id: string
  condition_id: string
  question: string
  outcome_yes?: string
  outcome_no?: string
  end_date?: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface Opportunity {
  id: string
  condition_id: string
  yes_token: string
  no_token: string
  qty: number
  yes_ask: number // effective price
  no_ask: number // effective price
  total_cost: number
  profit_potential: number
  status: OpportunityStatus
  liquidity_score?: number
  discovered_at: string
  executed_at?: string
  completed_at?: string
  error_message?: string
}

export interface Trade {
  id: string
  opportunity_id: string
  condition_id: string
  side: "YES" | "NO"
  size: number
  price: number
  status: TradeLegStatus
  order_id?: string
  filled_amount?: number
  filled_price?: number
  submitted_at: string
  filled_at?: string
  error_message?: string
}

export interface BotConfig {
  id: string
  is_running: boolean
  min_profit_threshold: number
  max_position_size: number
  cooldown_seconds: number
  api_key_hash?: string
  secret_key_hash?: string
  last_started_at?: string
  last_stopped_at?: string
  created_at: string
  updated_at: string
}

export interface PerformanceMetrics {
  id: string
  timestamp: string
  total_opportunities: number
  successful_trades: number
  failed_trades: number
  total_profit: number
  total_volume: number
  average_spread?: number
}

export interface BotLog {
  id: string
  timestamp: string
  level: LogLevel
  message: string
  details?: Record<string, any>
  opportunity_id?: string
}
