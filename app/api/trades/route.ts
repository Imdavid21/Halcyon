import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

export async function GET(request: Request) {
  const supabase = await createClient()
  const { searchParams } = new URL(request.url)
  const limit = Number.parseInt(searchParams.get("limit") || "100")

  try {
    const { data, error } = await supabase
      .from("trades")
      .select("*")
      .order("submitted_at", { ascending: false })
      .limit(limit)

    if (error) throw error

    return NextResponse.json({ success: true, data })
  } catch (error) {
    console.error("[v0] Error fetching trades:", error)
    return NextResponse.json({ success: false, error: "Failed to fetch trades" }, { status: 500 })
  }
}
