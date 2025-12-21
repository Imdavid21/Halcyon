"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { PlayIcon, StopCircleIcon, SettingsIcon } from "lucide-react"
import { useState } from "react"

interface BotControlsProps {
  isRunning: boolean
  config: {
    min_profit_threshold: number
    max_position_size: number
    cooldown_seconds: number
  }
  onStart: () => void
  onStop: () => void
  onUpdateConfig: (config: any) => void
}

export function BotControls({ isRunning, config, onStart, onStop, onUpdateConfig }: BotControlsProps) {
  const [minProfit, setMinProfit] = useState(config.min_profit_threshold || 0.01)
  const [maxPosition, setMaxPosition] = useState(config.max_position_size || 10)
  const [cooldown, setCooldown] = useState(config.cooldown_seconds || 5)

  const handleSaveConfig = () => {
    onUpdateConfig({
      min_profit_threshold: minProfit,
      max_position_size: maxPosition,
      cooldown_seconds: cooldown,
    })
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <div
              className={`h-3 w-3 rounded-full ${isRunning ? "bg-profit animate-pulse-glow" : "bg-muted-foreground"}`}
            />
            Bot Status
          </CardTitle>
          <CardDescription>{isRunning ? "Active and scanning markets" : "Inactive"}</CardDescription>
        </CardHeader>
        <CardContent className="flex gap-2">
          {!isRunning ? (
            <Button onClick={onStart} className="flex-1 bg-profit hover:bg-profit/90 text-white">
              <PlayIcon className="mr-2 h-4 w-4" />
              Start Bot
            </Button>
          ) : (
            <Button onClick={onStop} variant="destructive" className="flex-1">
              <StopCircleIcon className="mr-2 h-4 w-4" />
              Stop Bot
            </Button>
          )}
        </CardContent>
      </Card>

      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <SettingsIcon className="h-4 w-4" />
            Configuration
          </CardTitle>
          <CardDescription>Adjust bot parameters</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-2">
            <Label htmlFor="min-profit" className="text-sm">
              Min Profit Threshold
            </Label>
            <Input
              id="min-profit"
              type="number"
              step="0.001"
              value={minProfit}
              onChange={(e) => {
                const val = Number.parseFloat(e.target.value)
                setMinProfit(Number.isNaN(val) ? 0 : val)
              }}
              className="bg-background border-border"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="max-position" className="text-sm">
              Max Position Size ($)
            </Label>
            <Input
              id="max-position"
              type="number"
              step="1"
              value={maxPosition}
              onChange={(e) => {
                const val = Number.parseFloat(e.target.value)
                setMaxPosition(Number.isNaN(val) ? 0 : val)
              }}
              className="bg-background border-border"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="cooldown" className="text-sm">
              Cooldown (seconds)
            </Label>
            <Input
              id="cooldown"
              type="number"
              step="1"
              value={cooldown}
              onChange={(e) => {
                const val = Number.parseInt(e.target.value)
                setCooldown(Number.isNaN(val) ? 0 : val)
              }}
              className="bg-background border-border"
            />
          </div>
          <Button onClick={handleSaveConfig} className="w-full" variant="secondary">
            Save Configuration
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
