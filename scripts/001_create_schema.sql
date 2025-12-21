-- Create enum types for status tracking
CREATE TYPE opportunity_status AS ENUM ('pending', 'executing', 'completed', 'failed', 'orphaned');
CREATE TYPE trade_leg_status AS ENUM ('pending', 'filled', 'cancelled', 'failed');

-- Markets table: tracks all markets we're monitoring
CREATE TABLE IF NOT EXISTS markets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  condition_id TEXT NOT NULL UNIQUE,
  question TEXT NOT NULL,
  outcome_yes TEXT,
  outcome_no TEXT,
  end_date TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Opportunities table: discovered arbitrage opportunities
CREATE TABLE IF NOT EXISTS opportunities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  condition_id TEXT NOT NULL,
  yes_ask DECIMAL(10, 8) NOT NULL,
  no_ask DECIMAL(10, 8) NOT NULL,
  spread DECIMAL(10, 8) NOT NULL,
  profit_potential DECIMAL(10, 6) NOT NULL,
  status opportunity_status DEFAULT 'pending',
  discovered_at TIMESTAMPTZ DEFAULT NOW(),
  executed_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  error_message TEXT,
  FOREIGN KEY (condition_id) REFERENCES markets(condition_id) ON DELETE CASCADE
);

-- Trades table: individual trade legs
CREATE TABLE IF NOT EXISTS trades (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  opportunity_id UUID NOT NULL,
  condition_id TEXT NOT NULL,
  side TEXT NOT NULL CHECK (side IN ('YES', 'NO')),
  size DECIMAL(10, 4) NOT NULL,
  price DECIMAL(10, 8) NOT NULL,
  status trade_leg_status DEFAULT 'pending',
  order_id TEXT,
  filled_amount DECIMAL(10, 4),
  filled_price DECIMAL(10, 8),
  submitted_at TIMESTAMPTZ DEFAULT NOW(),
  filled_at TIMESTAMPTZ,
  error_message TEXT,
  FOREIGN KEY (opportunity_id) REFERENCES opportunities(id) ON DELETE CASCADE,
  FOREIGN KEY (condition_id) REFERENCES markets(condition_id) ON DELETE CASCADE
);

-- Bot configuration table: stores bot settings and state
CREATE TABLE IF NOT EXISTS bot_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  is_running BOOLEAN DEFAULT false,
  min_profit_threshold DECIMAL(10, 6) DEFAULT 0.01,
  max_position_size DECIMAL(10, 4) DEFAULT 10.00,
  cooldown_seconds INTEGER DEFAULT 5,
  api_key_hash TEXT,
  secret_key_hash TEXT,
  last_started_at TIMESTAMPTZ,
  last_stopped_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Performance metrics table: tracks bot performance over time
CREATE TABLE IF NOT EXISTS performance_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  timestamp TIMESTAMPTZ DEFAULT NOW(),
  total_opportunities INTEGER DEFAULT 0,
  successful_trades INTEGER DEFAULT 0,
  failed_trades INTEGER DEFAULT 0,
  total_profit DECIMAL(12, 6) DEFAULT 0.00,
  total_volume DECIMAL(12, 4) DEFAULT 0.00,
  average_spread DECIMAL(10, 8)
);

-- Logs table: activity and error logs
CREATE TABLE IF NOT EXISTS bot_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  timestamp TIMESTAMPTZ DEFAULT NOW(),
  level TEXT NOT NULL CHECK (level IN ('info', 'warning', 'error', 'success')),
  message TEXT NOT NULL,
  details JSONB,
  opportunity_id UUID,
  FOREIGN KEY (opportunity_id) REFERENCES opportunities(id) ON DELETE SET NULL
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_opportunities_status ON opportunities(status);
CREATE INDEX IF NOT EXISTS idx_opportunities_discovered_at ON opportunities(discovered_at DESC);
CREATE INDEX IF NOT EXISTS idx_trades_opportunity_id ON trades(opportunity_id);
CREATE INDEX IF NOT EXISTS idx_trades_status ON trades(status);
CREATE INDEX IF NOT EXISTS idx_bot_logs_timestamp ON bot_logs(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_markets_is_active ON markets(is_active);
CREATE INDEX IF NOT EXISTS idx_markets_condition_id ON markets(condition_id);

-- Insert default bot config if not exists
INSERT INTO bot_config (is_running, min_profit_threshold, max_position_size, cooldown_seconds)
VALUES (false, 0.01, 10.00, 5)
ON CONFLICT DO NOTHING;
