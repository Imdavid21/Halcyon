"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import type { Opportunity } from "@/lib/types"

interface OpportunitiesTableProps {
  opportunities: Opportunity[]
}

export function OpportunitiesTable({ opportunities }: OpportunitiesTableProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-profit/20 text-profit border-profit/30"
      case "executing":
        return "bg-info/20 text-info border-info/30"
      case "failed":
        return "bg-loss/20 text-loss border-loss/30"
      case "orphaned":
        return "bg-warning/20 text-warning border-warning/30"
      default:
        return "bg-muted/20 text-muted-foreground border-muted/30"
    }
  }

  return (
    <Card className="bg-card border-border">
      <CardHeader>
        <CardTitle>Recent Opportunities</CardTitle>
        <CardDescription>Latest arbitrage opportunities detected</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="relative overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left py-3 px-4 font-medium text-muted-foreground">Time</th>
                <th className="text-left py-3 px-4 font-medium text-muted-foreground">Market ID</th>
                <th className="text-right py-3 px-4 font-medium text-muted-foreground">YES Ask</th>
                <th className="text-right py-3 px-4 font-medium text-muted-foreground">NO Ask</th>
                <th className="text-right py-3 px-4 font-medium text-muted-foreground">Avg Cost</th>
                <th className="text-right py-3 px-4 font-medium text-muted-foreground">Profit</th>
                <th className="text-center py-3 px-4 font-medium text-muted-foreground">Status</th>
              </tr>
            </thead>
            <tbody>
              {opportunities.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-muted-foreground">
                    No opportunities detected yet
                  </td>
                </tr>
              ) : (
                opportunities.map((opp) => (
                  <tr key={opp.id} className="border-b border-border hover:bg-muted/5">
                    <td className="py-3 px-4 text-foreground">{new Date(opp.discovered_at).toLocaleTimeString()}</td>
                    <td className="py-3 px-4 font-mono text-xs text-muted-foreground">
                      {opp.condition_id.slice(0, 12)}...
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-foreground">
                      ${Number(opp.yes_ask).toFixed(4)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-foreground">${Number(opp.no_ask).toFixed(4)}</td>
                    <td className="py-3 px-4 text-right font-mono text-foreground">
                      ${((opp.total_cost || 0) / (opp.qty || 1)).toFixed(4)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-profit font-medium">
                      +${Number(opp.profit_potential).toFixed(4)}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <Badge className={getStatusColor(opp.status)}>{opp.status}</Badge>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  )
}
