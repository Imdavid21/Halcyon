import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

// Demo endpoint to simulate discovering an arbitrage opportunity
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
        message: "Sequential Mode: Waiting for previous trade to resolve before placing new bet.",
      })
    }

    // 2. Generate realistic arbitrage opportunity
    const yesAsk = 0.48 + Math.random() * 0.01
    const noAsk = 0.48 + Math.random() * 0.01
    const spread = 1.0 - (yesAsk + noAsk)

    // Calculate profit potential (assuming $100 position)
    const positionSize = 100
    const totalCost = (yesAsk + noAsk) * positionSize
    const profitPotential = positionSize - totalCost

    const conditionId = `demo_${Date.now()}`

    const { error: marketError } = await supabase
      .from("markets")
      .insert({
        condition_id: conditionId,
        question: `Demo Market: Will event ${Date.now()} occur?`,
        outcome_yes: "Yes",
        outcome_no: "No",
        end_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        is_active: true,
      })
      .select()
      .single()

    if (marketError) throw marketError

    const { data: opportunity, error } = await supabase
      .from("opportunities")
      .insert({
        condition_id: conditionId,
        yes_ask: yesAsk,
        no_ask: noAsk,
        spread: spread,
        profit_potential: profitPotential,
        status: "pending",
        discovered_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (error) throw error

    // Log the discovery
    await supabase.from("bot_logs").insert({
      level: "info",
      message: `Demo opportunity discovered: ${conditionId}`,
      details: {
        yes_ask: yesAsk.toFixed(4),
        no_ask: noAsk.toFixed(4),
        spread: spread.toFixed(4),
        profit_potential: profitPotential.toFixed(2),
      },
      opportunity_id: opportunity.id,
    })

    // Simulated Sequential Execution
    setTimeout(async () => {
      const supabase = await createClient()

      await supabase
        .from("opportunities")
        .update({ status: "executing", executed_at: new Date().toISOString() })
        .eq("id", opportunity.id)

      // Create demo trade legs
      await supabase.from("trades").insert([
        {
          opportunity_id: opportunity.id,
          condition_id: conditionId,
          side: "YES",
          size: positionSize / yesAsk,
          price: yesAsk,
          status: "pending",
        },
        {
          opportunity_id: opportunity.id,
          condition_id: conditionId,
          side: "NO",
          size: positionSize / noAsk,
          price: noAsk,
          status: "pending",
        },
      ])

      await supabase.from("bot_logs").insert({
        level: "info",
        message: `Executing both legs for opportunity ${conditionId}`,
        opportunity_id: opportunity.id,
      })

      // Simulate fill delay
      await new Promise((r) => setTimeout(r, 1000))

      // Mark trades as filled
      await supabase
        .from("trades")
        .update({ status: "filled", filled_at: new Date().toISOString() })
        .eq("opportunity_id", opportunity.id)

      await supabase
        .from("opportunities")
        .update({ status: "completed", completed_at: new Date().toISOString() })
        .eq("id", opportunity.id)

      await supabase.from("bot_logs").insert({
        level: "success",
        message: `Sequential Execution Complete. Profit: $${profitPotential.toFixed(2)}`,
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
