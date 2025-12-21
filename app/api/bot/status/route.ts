import { NextResponse } from "next/server"
import { getBotManager } from "@/lib/arbitrage/bot-manager"

export async function GET() {
  try {
    const botManager = getBotManager()
    const status = botManager.getStatus()

    return NextResponse.json({
      success: true,
      data: status,
    })
  } catch (error) {
    console.error("[v0] Error fetching bot status:", error)
    return NextResponse.json({ success: false, error: "Failed to fetch status" }, { status: 500 })
  }
}
