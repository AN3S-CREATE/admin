"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FileText, CheckCircle2, AlertTriangle, XCircle, SkipForward } from "lucide-react";
import type { ExtractionAudit, FileStatus } from "@/types/legal";

interface ExtractionAuditProps {
  audit: ExtractionAudit | null;
}

const statusConfig: Record<FileStatus, { icon: React.ReactNode; color: string; label: string }> = {
  extracted: { icon: <CheckCircle2 className="h-3 w-3" />, color: 'bg-green-500/20 text-green-400 border-green-500/30', label: 'Extracted' },
  needs_ocr: { icon: <AlertTriangle className="h-3 w-3" />, color: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30', label: 'Needs OCR' },
  skipped: { icon: <SkipForward className="h-3 w-3" />, color: 'bg-orange-500/20 text-orange-400 border-orange-500/30', label: 'Skipped' },
  error: { icon: <XCircle className="h-3 w-3" />, color: 'bg-red-500/20 text-red-400 border-red-500/30', label: 'Error' },
  pending: { icon: null, color: 'bg-blue-500/20 text-blue-400 border-blue-500/30', label: 'Pending' },
};

export function LegalExtractionAudit({ audit }: ExtractionAuditProps) {
  if (!audit) {
    return (
      <Card className="glass-card border-primary/10">
        <CardContent className="flex flex-col items-center justify-center py-16 text-muted-foreground gap-3">
          <FileText className="h-12 w-12 opacity-30" />
          <p>No extraction data yet. Run the <code className="text-primary">extract</code> command first.</p>
        </CardContent>
      </Card>
    );
  }

  const summaryItems = [
    { label: 'Extracted', value: audit.extracted, color: 'text-green-400' },
    { label: 'Needs OCR', value: audit.needsOcr, color: 'text-yellow-400' },
    { label: 'Skipped', value: audit.skipped, color: 'text-orange-400' },
    { label: 'Errors', value: audit.errors, color: 'text-red-400' },
    { label: 'Total', value: audit.totalFiles, color: 'text-primary' },
  ];

  return (
    <div className="space-y-6">
      {/* Summary */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {summaryItems.map((item) => (
          <Card key={item.label} className="glass-card border-primary/10">
            <CardContent className="pt-4 pb-3">
              <div className={`text-2xl font-bold font-sans ${item.color}`}>{item.value}</div>
              <div className="text-xs text-muted-foreground mt-0.5">{item.label}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Safety Notice */}
      <Card className="glass-card border-yellow-500/20 bg-yellow-500/5">
        <CardContent className="pt-4 pb-3">
          <p className="text-xs text-yellow-400">
            ⚠️ <strong>Safety:</strong> All extracted text is written to{' '}
            <code className="font-mono">D:\Development\Citastion App\data\extracted_text\</code>.
            The source folder <code className="font-mono">D:\Development\Legal_Matters</code> is never modified.
            Files marked <em>needs_ocr</em> are catalogued only — OCR requires explicit approval.
          </p>
        </CardContent>
      </Card>

      {/* File Table */}
      <Card className="glass-card border-primary/10">
        <CardHeader>
          <CardTitle className="text-sm">Extraction Details ({audit.files.length} files)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-primary/10 text-muted-foreground text-xs">
                  <th className="text-left py-2 pr-4 font-medium">File</th>
                  <th className="text-left py-2 pr-4 font-medium">Path</th>
                  <th className="text-left py-2 pr-4 font-medium">Status</th>
                  <th className="text-right py-2 pr-4 font-medium">Words</th>
                  <th className="text-left py-2 font-medium">Notes</th>
                </tr>
              </thead>
              <tbody>
                {audit.files.map((f) => {
                  const cfg = statusConfig[f.status] ?? statusConfig.pending;
                  return (
                    <tr key={f.fileId} className="border-b border-primary/5 hover:bg-primary/5 transition-colors">
                      <td className="py-2 pr-4 font-medium max-w-[180px] truncate" title={f.fileName}>
                        {f.fileName}
                      </td>
                      <td className="py-2 pr-4 text-muted-foreground max-w-[180px] truncate font-mono text-xs" title={f.relativePath}>
                        {f.relativePath}
                      </td>
                      <td className="py-2 pr-4">
                        <Badge variant="outline" className={`text-xs flex items-center gap-1 w-fit ${cfg.color}`}>
                          {cfg.icon}
                          {cfg.label}
                        </Badge>
                      </td>
                      <td className="py-2 pr-4 text-right text-muted-foreground text-xs">
                        {f.wordCount ?? '—'}
                      </td>
                      <td className="py-2 text-xs text-muted-foreground max-w-[200px] truncate" title={f.errorMessage}>
                        {f.errorMessage ?? ''}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
