"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { SparklesIcon } from "lucide-react"
import { useState } from "react"

export function DemoControls() {
  const [isSimulating, setIsSimulating] = useState(false)

  const handleSimulate = async () => {
    setIsSimulating(true)
    try {
      const response = await fetch("/api/simulate/opportunity", { method: "POST" })
      const data = await response.json()
      if (data.success) {
        console.log("[v0] Simulated opportunity:", data.data)
      }
    } catch (error) {
      console.error("[v0] Error simulating:", error)
    } finally {
      setTimeout(() => setIsSimulating(false), 2000)
    }
  }

  return (
    <Card className="bg-card border-border border-dashed">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <SparklesIcon className="h-4 w-4 text-primary" />
          Demo Mode
        </CardTitle>
        <CardDescription>Simulate arbitrage opportunities for testing</CardDescription>
      </CardHeader>
      <CardContent>
        <Button onClick={handleSimulate} disabled={isSimulating} className="w-full bg-transparent" variant="outline">
          {isSimulating ? "Simulating..." : "Simulate Opportunity"}
        </Button>
      </CardContent>
    </Card>
  )
}
