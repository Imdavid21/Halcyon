"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import type { BotLog } from "@/lib/types"
import { AlertCircleIcon, CheckCircleIcon, InfoIcon, AlertTriangleIcon } from "lucide-react"

interface ActivityLogProps {
  logs: BotLog[]
}

export function ActivityLog({ logs }: ActivityLogProps) {
  const getLogIcon = (level: string) => {
    switch (level) {
      case "success":
        return <CheckCircleIcon className="h-4 w-4 text-profit" />
      case "error":
        return <AlertCircleIcon className="h-4 w-4 text-loss" />
      case "warning":
        return <AlertTriangleIcon className="h-4 w-4 text-warning" />
      default:
        return <InfoIcon className="h-4 w-4 text-info" />
    }
  }

  const getLogColor = (level: string) => {
    switch (level) {
      case "success":
        return "text-profit"
      case "error":
        return "text-loss"
      case "warning":
        return "text-warning"
      default:
        return "text-info"
    }
  }

  return (
    <Card className="bg-card border-border">
      <CardHeader>
        <CardTitle>Activity Log</CardTitle>
        <CardDescription>Real-time bot activity and events</CardDescription>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[400px] pr-4">
          <div className="space-y-3">
            {logs.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">No activity yet</div>
            ) : (
              logs.map((log) => (
                <div key={log.id} className="flex items-start gap-3 pb-3 border-b border-border last:border-0">
                  <div className="mt-0.5">{getLogIcon(log.level)}</div>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-medium ${getLogColor(log.level)}`}>{log.message}</p>
                    <p className="text-xs text-muted-foreground mt-1">{new Date(log.timestamp).toLocaleString()}</p>
                    {log.details && (
                      <pre className="text-xs text-muted-foreground mt-1 overflow-x-auto">
                        {JSON.stringify(log.details, null, 2)}
                      </pre>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  )
}
