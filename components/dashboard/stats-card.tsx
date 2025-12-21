import type React from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ArrowDownIcon, ArrowUpIcon } from "lucide-react"

interface StatsCardProps {
  title: string
  value: string | number
  change?: number
  prefix?: string
  suffix?: string
  icon?: React.ReactNode
}

export function StatsCard({ title, value, change, prefix = "", suffix = "", icon }: StatsCardProps) {
  const hasPositiveChange = change !== undefined && change > 0
  const hasNegativeChange = change !== undefined && change < 0

  return (
    <Card className="bg-card border-border">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        {icon && <div className="text-muted-foreground">{icon}</div>}
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold text-foreground">
          {prefix}
          {value}
          {suffix}
        </div>
        {change !== undefined && (
          <div className="flex items-center gap-1 mt-1 text-xs">
            {hasPositiveChange && (
              <>
                <ArrowUpIcon className="h-3 w-3 text-profit" />
                <span className="text-profit font-medium">+{change.toFixed(2)}%</span>
              </>
            )}
            {hasNegativeChange && (
              <>
                <ArrowDownIcon className="h-3 w-3 text-loss" />
                <span className="text-loss font-medium">{change.toFixed(2)}%</span>
              </>
            )}
            {!hasPositiveChange && !hasNegativeChange && (
              <span className="text-muted-foreground font-medium">0.00%</span>
            )}
            <span className="text-muted-foreground ml-1">vs last hour</span>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
