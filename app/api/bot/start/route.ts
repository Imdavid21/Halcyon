import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"
import { getBotManager } from "@/lib/arbitrage/bot-manager"

export async function POST() {
  const supabase = await createClient()

  try {
    const botManager = getBotManager()
    await botManager.start()

    // Update bot config to running state
    const { error } = await supabase
      .from("bot_config")
      .update({
        is_running: true,
        last_started_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", (await supabase.from("bot_config").select("id").single()).data?.id)

    if (error) throw error

    // Log the start event
    await supabase.from("bot_logs").insert({
      level: "success",
      message: "Bot started successfully and connected to Polymarket",
      details: { action: "start" },
    })

    return NextResponse.json({ success: true, message: "Bot started and scanning Polymarket" })
  } catch (error) {
    console.error("[v0] Error starting bot:", error)
    return NextResponse.json({ success: false, error: "Failed to start bot" }, { status: 500 })
  }
}
