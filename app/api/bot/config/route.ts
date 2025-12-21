import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

export async function GET() {
  const supabase = await createClient()

  try {
    const { data, error } = await supabase.from("bot_config").select("*").single()

    if (error) throw error

    return NextResponse.json({ success: true, data })
  } catch (error) {
    console.error("[v0] Error fetching config:", error)
    return NextResponse.json({ success: false, error: "Failed to fetch config" }, { status: 500 })
  }
}

export async function PUT(request: Request) {
  const supabase = await createClient()

  try {
    const body = await request.json()
    const { min_profit_threshold, max_position_size, cooldown_seconds } = body

    const { data, error } = await supabase
      .from("bot_config")
      .update({
        min_profit_threshold,
        max_position_size,
        cooldown_seconds,
        updated_at: new Date().toISOString(),
      })
      .eq("id", (await supabase.from("bot_config").select("id").single()).data?.id)
      .select()
      .single()

    if (error) throw error

    // Log config update
    await supabase.from("bot_logs").insert({
      level: "info",
      message: "Bot configuration updated",
      details: { min_profit_threshold, max_position_size, cooldown_seconds },
    })

    return NextResponse.json({ success: true, data })
  } catch (error) {
    console.error("[v0] Error updating config:", error)
    return NextResponse.json({ success: false, error: "Failed to update config" }, { status: 500 })
  }
}
