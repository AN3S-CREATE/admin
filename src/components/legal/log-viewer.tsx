"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Terminal, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import type { LogEntry } from "@/types/legal";

interface LogViewerProps {
  logs: LogEntry[];
  onRefresh: () => void;
}

const levelConfig: Record<LogEntry['level'], { color: string; prefix: string }> = {
  info: { color: 'text-blue-400', prefix: 'INFO ' },
  warn: { color: 'text-yellow-400', prefix: 'WARN ' },
  error: { color: 'text-red-400', prefix: 'ERROR' },
  success: { color: 'text-green-400', prefix: 'OK   ' },
};

export function LegalLogViewer({ logs, onRefresh }: LogViewerProps) {
  return (
    <Card className="glass-card border-primary/10">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <Terminal className="h-5 w-5 text-primary" />
            Operation Log ({logs.length} entries)
          </CardTitle>
          <Button variant="outline" size="sm" onClick={onRefresh}>
            <RefreshCw className="h-3 w-3 mr-1" /> Refresh
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {logs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-muted-foreground gap-3">
            <Terminal className="h-10 w-10 opacity-30" />
            <p className="text-sm">No log entries yet. Run a command to see output here.</p>
          </div>
        ) : (
          <div className="bg-black/40 rounded-lg p-4 font-mono text-xs space-y-1 max-h-[500px] overflow-y-auto">
            {[...logs].reverse().map((log) => {
              const cfg = levelConfig[log.level];
              const time = new Date(log.timestamp).toLocaleTimeString();
              return (
                <div key={log.id} className="flex gap-2">
                  <span className="text-muted-foreground/50 shrink-0">{time}</span>
                  <span className={cn("shrink-0 font-bold", cfg.color)}>{cfg.prefix}</span>
                  {log.command && (
                    <Badge variant="outline" className="text-xs bg-primary/10 text-primary border-primary/20 h-4 px-1 shrink-0">
                      {log.command}
                    </Badge>
                  )}
                  <span className={cn("break-all", cfg.color)}>{log.message}</span>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
