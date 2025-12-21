"use client"

import { useEffect, useState, useCallback } from "react"
import { StatsCard } from "@/components/dashboard/stats-card"
import { BotControls } from "@/components/dashboard/bot-controls"
import { OpportunitiesTable } from "@/components/dashboard/opportunities-table"
import { ActivityLog } from "@/components/dashboard/activity-log"
import { DemoControls } from "@/components/dashboard/demo-controls"
import { useRealtimeUpdates } from "@/hooks/use-realtime-updates"
import { TrendingUpIcon, DollarSignIcon, TargetIcon, ActivityIcon } from "lucide-react"
import type { Opportunity, BotLog, BotConfig } from "@/lib/types"

export default function DashboardPage() {
  const [botConfig, setBotConfig] = useState<BotConfig | null>(null)
  const [opportunities, setOpportunities] = useState<Opportunity[]>([])
  const [logs, setLogs] = useState<BotLog[]>([])
  const [metrics, setMetrics] = useState({
    total_opportunities: 0,
    successful_trades: 0,
    total_profit: 0,
    active_positions: 0,
  })

  const handleOpportunityUpdate = useCallback((payload: any) => {
    console.log("[v0] Opportunity update received:", payload)
    if (payload.eventType === "INSERT") {
      setOpportunities((prev) => [payload.new, ...prev].slice(0, 20))
      fetchMetrics()
    } else if (payload.eventType === "UPDATE") {
      setOpportunities((prev) => prev.map((opp) => (opp.id === payload.new.id ? payload.new : opp)))
      fetchMetrics()
    }
  }, [])

  const handleLogUpdate = useCallback((payload: any) => {
    console.log("[v0] Log update received:", payload)
    if (payload.eventType === "INSERT") {
      setLogs((prev) => [payload.new, ...prev].slice(0, 50))
    }
  }, [])

  useRealtimeUpdates("opportunities", handleOpportunityUpdate)
  useRealtimeUpdates("bot_logs", handleLogUpdate)

  useEffect(() => {
    fetchBotConfig()
    fetchOpportunities()
    fetchLogs()
    fetchMetrics()

    // Poll for config updates every 5 seconds
    const interval = setInterval(() => {
      fetchBotConfig()
    }, 5000)

    return () => clearInterval(interval)
  }, [])

  const fetchBotConfig = async () => {
    try {
      const response = await fetch("/api/bot/config")
      const data = await response.json()
      if (data.success) {
        console.log("[v0] Bot config fetched:", data.data)
        setBotConfig(data.data)
      }
    } catch (error) {
      console.error("[v0] Error fetching bot config:", error)
    }
  }

  const fetchOpportunities = async () => {
    try {
      const response = await fetch("/api/opportunities?limit=20")
      const data = await response.json()
      if (data.success) {
        console.log("[v0] Opportunities fetched:", data.data.length)
        setOpportunities(data.data)
      }
    } catch (error) {
      console.error("[v0] Error fetching opportunities:", error)
    }
  }

  const fetchLogs = async () => {
    try {
      const response = await fetch("/api/logs?limit=50")
      const data = await response.json()
      if (data.success) {
        console.log("[v0] Logs fetched:", data.data.length)
        setLogs(data.data)
      }
    } catch (error) {
      console.error("[v0] Error fetching logs:", error)
    }
  }

  const fetchMetrics = async () => {
    try {
      const response = await fetch("/api/metrics")
      const data = await response.json()
      if (data.success && data.data.summary) {
        setMetrics({
          total_opportunities: data.data.summary.total_opportunities || 0,
          successful_trades: data.data.summary.filled_trades || 0,
          total_profit: data.data.summary.total_profit_potential || 0,
          active_positions: 0,
        })
      }
    } catch (error) {
      console.error("[v0] Error fetching metrics:", error)
    }
  }

  const handleStartBot = async () => {
    try {
      console.log("[v0] Starting bot...")
      const response = await fetch("/api/bot/start", { method: "POST" })
      const data = await response.json()
      if (data.success) {
        console.log("[v0] Bot started successfully")
        fetchBotConfig()
        fetchLogs()
      }
    } catch (error) {
      console.error("[v0] Error starting bot:", error)
    }
  }

  const handleStopBot = async () => {
    try {
      console.log("[v0] Stopping bot...")
      const response = await fetch("/api/bot/stop", { method: "POST" })
      const data = await response.json()
      if (data.success) {
        console.log("[v0] Bot stopped successfully")
        fetchBotConfig()
        fetchLogs()
      }
    } catch (error) {
      console.error("[v0] Error stopping bot:", error)
    }
  }

  const handleUpdateConfig = async (config: any) => {
    try {
      const response = await fetch("/api/bot/config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      })
      const data = await response.json()
      if (data.success) {
        fetchBotConfig()
        fetchLogs()
      }
    } catch (error) {
      console.error("[v0] Error updating config:", error)
    }
  }

  if (!botConfig) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-muted-foreground">Loading dashboard...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Polymarket Arbitrage Bot</h1>
            <p className="text-muted-foreground mt-1">Cross-spread arbitrage trading dashboard</p>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <StatsCard
            title="Total Opportunities"
            value={metrics.total_opportunities}
            icon={<TargetIcon className="h-4 w-4" />}
          />
          <StatsCard
            title="Successful Trades"
            value={metrics.successful_trades}
            icon={<ActivityIcon className="h-4 w-4" />}
          />
          <StatsCard
            title="Total Profit"
            value={metrics.total_profit.toFixed(4)}
            prefix="$"
            icon={<DollarSignIcon className="h-4 w-4" />}
          />
          <StatsCard
            title="Active Positions"
            value={metrics.active_positions}
            icon={<TrendingUpIcon className="h-4 w-4" />}
          />
        </div>

        {/* Bot Controls & Demo */}
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <BotControls
              isRunning={botConfig.is_running}
              config={{
                min_profit_threshold: botConfig.min_profit_threshold,
                max_position_size: botConfig.max_position_size,
                cooldown_seconds: botConfig.cooldown_seconds,
              }}
              onStart={handleStartBot}
              onStop={handleStopBot}
              onUpdateConfig={handleUpdateConfig}
            />
          </div>
          <DemoControls />
        </div>

        {/* Opportunities Table */}
        <OpportunitiesTable opportunities={opportunities} />

        {/* Activity Log */}
        <ActivityLog logs={logs} />
      </div>
    </div>
  )
}
