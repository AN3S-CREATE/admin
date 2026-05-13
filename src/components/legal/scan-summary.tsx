"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FileSearch, HardDrive, Eye, Archive, FileX, Camera } from "lucide-react";
import type { ScanSummary } from "@/types/legal";

interface ScanSummaryProps {
  summary: ScanSummary | null;
}

export function LegalScanSummary({ summary }: ScanSummaryProps) {
  if (!summary) {
    return (
      <Card className="glass-card border-primary/10">
        <CardContent className="flex flex-col items-center justify-center py-16 text-muted-foreground gap-3">
          <FileSearch className="h-12 w-12 opacity-30" />
          <p>No scan data yet. Run the <code className="text-primary">scan</code> command first.</p>
        </CardContent>
      </Card>
    );
  }

  const statCards = [
    { label: 'Total Files', value: summary.totalFiles.toString(), icon: FileSearch, color: 'text-primary' },
    { label: 'Total Size', value: summary.totalSizeHuman, icon: HardDrive, color: 'text-blue-400' },
    { label: 'Needs OCR', value: summary.needsOcrCount.toString(), icon: Camera, color: 'text-yellow-400' },
    { label: 'ZIP Archives', value: summary.zipCount.toString(), icon: Archive, color: 'text-orange-400' },
    { label: 'Legacy .doc/.xls', value: (summary.docCount + summary.xlsCount).toString(), icon: FileX, color: 'text-red-400' },
    { label: 'Ready to Extract', value: summary.byStatus.pending.toString(), icon: Eye, color: 'text-green-400' },
  ];

  return (
    <div className="space-y-6">
      {/* Source Info */}
      <Card className="glass-card border-primary/10">
        <CardHeader>
          <CardTitle className="text-sm font-medium text-muted-foreground">Source Folder (Read-Only)</CardTitle>
        </CardHeader>
        <CardContent>
          <code className="text-primary font-mono text-sm">{summary.sourceFolder}</code>
          <p className="text-xs text-muted-foreground mt-1">
            Scanned at {new Date(summary.scannedAt).toLocaleString()}
          </p>
        </CardContent>
      </Card>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {statCards.map((card) => (
          <Card key={card.label} className="glass-card border-primary/10">
            <CardContent className="pt-4 pb-3">
              <card.icon className={`h-5 w-5 mb-2 ${card.color}`} />
              <div className={`text-2xl font-bold font-sans ${card.color}`}>{card.value}</div>
              <div className="text-xs text-muted-foreground mt-0.5">{card.label}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* By Extension */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="glass-card border-primary/10">
          <CardHeader>
            <CardTitle className="text-sm">Files by Extension</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {Object.entries(summary.byExtension)
                .sort((a, b) => b[1] - a[1])
                .map(([ext, count]) => (
                  <div key={ext} className="flex items-center justify-between">
                    <code className="text-xs font-mono text-primary bg-primary/10 px-1.5 py-0.5 rounded">
                      {ext}
                    </code>
                    <div className="flex items-center gap-2">
                      <div
                        className="h-1.5 bg-primary/40 rounded-full"
                        style={{ width: `${Math.max(20, (count / summary.totalFiles) * 120)}px` }}
                      />
                      <span className="text-sm font-medium w-6 text-right">{count}</span>
                    </div>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card border-primary/10">
          <CardHeader>
            <CardTitle className="text-sm">Files by Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {Object.entries(summary.byStatus).map(([status, count]) => {
                const colors: Record<string, string> = {
                  pending: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
                  extracted: 'bg-green-500/20 text-green-400 border-green-500/30',
                  needs_ocr: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
                  skipped: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
                  error: 'bg-red-500/20 text-red-400 border-red-500/30',
                };
                return (
                  <div key={status} className="flex items-center justify-between">
                    <Badge variant="outline" className={colors[status]}>
                      {status.replace('_', ' ')}
                    </Badge>
                    <span className="text-sm font-medium">{count}</span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
