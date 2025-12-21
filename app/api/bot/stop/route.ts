import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"
import { getBotManager } from "@/lib/arbitrage/bot-manager"

export async function POST() {
  const supabase = await createClient()

  try {
    const botManager = getBotManager()
    await botManager.stop()

    // Update bot config to stopped state
    const { error } = await supabase
      .from("bot_config")
      .update({
        is_running: false,
        last_stopped_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", (await supabase.from("bot_config").select("id").single()).data?.id)

    if (error) throw error

    // Log the stop event
    await supabase.from("bot_logs").insert({
      level: "info",
      message: "Bot stopped by user",
      details: { action: "stop" },
    })

    return NextResponse.json({ success: true, message: "Bot stopped" })
  } catch (error) {
    console.error("[v0] Error stopping bot:", error)
    return NextResponse.json({ success: false, error: "Failed to stop bot" }, { status: 500 })
  }
}
