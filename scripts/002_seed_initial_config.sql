-- Seed initial bot configuration
INSERT INTO bot_config (
  min_profit_threshold,
  max_position_size,
  cooldown_seconds,
  is_running,
  created_at,
  updated_at
)
VALUES (
  0.015,  -- 1.5% minimum profit threshold
  100.0,  -- $100 max position size
  60,     -- 60 seconds cooldown between trades
  false,  -- Bot starts in stopped state
  NOW(),
  NOW()
)
ON CONFLICT DO NOTHING;

-- Seed initial performance metrics record
INSERT INTO performance_metrics (
  timestamp,
  total_opportunities,
  filled_trades,
  failed_trades,
  total_profit_realized,
  total_profit_potential,
  avg_execution_time,
  created_at
)
VALUES (
  NOW(),
  0,
  0,
  0,
  0.0,
  0.0,
  0.0,
  NOW()
)
ON CONFLICT DO NOTHING;
