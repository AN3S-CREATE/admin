"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ClipboardList, Search } from "lucide-react";
import type { EvidenceFile, FileStatus } from "@/types/legal";

interface EvidenceTableProps {
  files: EvidenceFile[];
}

const statusColors: Record<FileStatus, string> = {
  pending: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  extracted: 'bg-green-500/20 text-green-400 border-green-500/30',
  needs_ocr: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  skipped: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
  error: 'bg-red-500/20 text-red-400 border-red-500/30',
};

export function LegalEvidenceTable({ files }: EvidenceTableProps) {
  const [filter, setFilter] = useState("");

  const filtered = files.filter(
    (f) =>
      f.fileName.toLowerCase().includes(filter.toLowerCase()) ||
      f.relativePath.toLowerCase().includes(filter.toLowerCase()) ||
      f.extension.toLowerCase().includes(filter.toLowerCase())
  );

  if (files.length === 0) {
    return (
      <Card className="glass-card border-primary/10">
        <CardContent className="flex flex-col items-center justify-center py-16 text-muted-foreground gap-3">
          <ClipboardList className="h-12 w-12 opacity-30" />
          <p>No evidence files loaded. Run <code className="text-primary">scan</code> or <code className="text-primary">evidence-summary</code> first.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="glass-card border-primary/10">
      <CardHeader>
        <div className="flex items-center justify-between gap-4">
          <CardTitle className="text-lg flex items-center gap-2">
            <ClipboardList className="h-5 w-5 text-primary" />
            Evidence Files ({files.length})
          </CardTitle>
          <div className="relative w-64">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Filter files…"
              className="pl-8 bg-background/50 h-8 text-sm"
            />
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-primary/10 text-muted-foreground text-xs">
                <th className="text-left py-2 pr-4 font-medium">File</th>
                <th className="text-left py-2 pr-4 font-medium">Path</th>
                <th className="text-left py-2 pr-4 font-medium">Ext</th>
                <th className="text-right py-2 pr-4 font-medium">Size</th>
                <th className="text-left py-2 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((file) => (
                <tr
                  key={file.id}
                  className="border-b border-primary/5 hover:bg-primary/5 transition-colors"
                >
                  <td className="py-2 pr-4 font-medium max-w-[200px] truncate" title={file.fileName}>
                    {file.fileName}
                  </td>
                  <td className="py-2 pr-4 text-muted-foreground max-w-[200px] truncate font-mono text-xs" title={file.relativePath}>
                    {file.relativePath}
                  </td>
                  <td className="py-2 pr-4">
                    <code className="text-xs font-mono text-primary bg-primary/10 px-1 py-0.5 rounded">
                      {file.extension}
                    </code>
                  </td>
                  <td className="py-2 pr-4 text-right text-muted-foreground text-xs">
                    {file.sizeHuman}
                  </td>
                  <td className="py-2">
                    <Badge variant="outline" className={`text-xs ${statusColors[file.status]}`}>
                      {file.status.replace('_', ' ')}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <p className="text-center text-muted-foreground py-8 text-sm">No files match your filter.</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
