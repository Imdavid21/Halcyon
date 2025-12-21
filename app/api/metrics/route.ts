import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

export async function GET() {
  const supabase = await createClient()

  try {
    // Get latest performance metrics
    const { data: metricsData, error: metricsError } = await supabase
      .from("performance_metrics")
      .select("*")
      .order("timestamp", { ascending: false })
      .limit(1)
      .single()

    // Get summary statistics
    const { data: opportunitiesData } = await supabase.from("opportunities").select("status, profit_potential")

    const { data: tradesData } = await supabase.from("trades").select("status, size, filled_amount")

    const totalOpportunities = opportunitiesData?.length || 0
    const completedOpportunities = opportunitiesData?.filter((o) => o.status === "completed").length || 0
    const totalProfitPotential =
      opportunitiesData?.reduce((sum, o) => sum + (Number.parseFloat(o.profit_potential as any) || 0), 0) || 0

    const filledTrades = tradesData?.filter((t) => t.status === "filled").length || 0
    const totalVolume = tradesData?.reduce((sum, t) => sum + (Number.parseFloat(t.filled_amount as any) || 0), 0) || 0

    return NextResponse.json({
      success: true,
      data: {
        latest: metricsData,
        summary: {
          total_opportunities: totalOpportunities,
          completed_opportunities: completedOpportunities,
          total_profit_potential: totalProfitPotential,
          filled_trades: filledTrades,
          total_volume: totalVolume,
        },
      },
    })
  } catch (error) {
    console.error("[v0] Error fetching metrics:", error)
    return NextResponse.json({ success: false, error: "Failed to fetch metrics" }, { status: 500 })
  }
}
