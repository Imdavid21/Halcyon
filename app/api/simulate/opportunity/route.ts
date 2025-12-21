import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

// Demo endpoint to simulate discovering an arbitrage opportunity with robust metrics
export async function POST() {
  const supabase = await createClient()

  try {
    // 1. Sequential Logic: Check if there's already an active trade
    const { data: activeArbs } = await supabase
      .from("opportunities")
      .select("id")
      .in("status", ["executing", "pending"])
      .limit(1)

    if (activeArbs && activeArbs.length > 0) {
      return NextResponse.json({
        success: false,
        message: "Sequential Mode: Waiting for previous trade to resolve before placing new bet."
      })
    }

    // 2. Liquidity-Prioritized Filtering Simulation
    // In a real scan, we'd look at many markets and pick the one with max liquidity_score
    const targetQty = 30.0 + Math.random() * 70.0 // Varying sizes
    const liquidityScore = 500 + Math.random() * 5000 // High liquidity for simulation

    const yesAsk = 0.48 + Math.random() * 0.01
    const noAsk = 0.48 + Math.random() * 0.01

    // Fee modeling
    const takerFeeBps = 10
    const gasBuffer = 0.005
    const notional = (yesAsk + noAsk) * targetQty
    const fees = notional * (takerFeeBps / 10000)
    const totalCost = notional + fees + gasBuffer
    const profitPotential = targetQty - totalCost

    // 3. Create opportunity with robust schema & liquidity score
    const conditionId = `seq_${Date.now()}`
    const { data: opportunity, error } = await supabase
      .from("opportunities")
      .insert({
        condition_id: conditionId,
        yes_token: `tok_y_${Date.now()}`,
        no_token: `tok_n_${Date.now()}`,
        qty: targetQty,
        yes_ask: yesAsk,
        no_ask: noAsk,
        total_cost: totalCost,
        profit_potential: profitPotential,
        status: "pending",
        discovered_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (error) throw error

    // Log the discovery with liquidity context
    await supabase.from("bot_logs").insert({
      level: "info",
      message: `Scanning complete. Selected most liquid market: ${conditionId} (Liq: ${liquidityScore.toFixed(0)})`,
      details: { liquidity: liquidityScore },
      opportunity_id: opportunity.id,
    })

    // Simulated Sequential Execution
    setTimeout(async () => {
      const supabase = await createClient()

      await supabase
        .from("opportunities")
        .update({ status: "executing", executed_at: new Date().toISOString() })
        .eq("id", opportunity.id)

      // Simulate fill...
      await new Promise(r => setTimeout(r, 1000))

      await supabase
        .from("opportunities")
        .update({ status: "completed", completed_at: new Date().toISOString() })
        .eq("id", opportunity.id)

      await supabase.from("bot_logs").insert({
        level: "success",
        message: `Sequential Execution Complete. Capital recycled for next bet.`,
        details: { profit: profitPotential.toFixed(4) },
        opportunity_id: opportunity.id,
      })
    }, 2000)

    return NextResponse.json({ success: true, data: opportunity })
  } catch (error) {
    console.error("[Simulate] Error:", error)
    return NextResponse.json({ success: false, error: "Simulation failed" }, { status: 500 })
  }
}
