import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

export async function POST() {
  const supabase = await createClient()

  try {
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
      message: "Bot started successfully",
      details: { action: "start" },
    })

    return NextResponse.json({ success: true, message: "Bot started" })
  } catch (error) {
    console.error("[v0] Error starting bot:", error)
    return NextResponse.json({ success: false, error: "Failed to start bot" }, { status: 500 })
  }
}
