"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Archive } from "lucide-react";
import type { ZipInventory } from "@/types/legal";

interface ZipInventoryProps {
  inventory: ZipInventory | null;
}

export function LegalZipInventory({ inventory }: ZipInventoryProps) {
  if (!inventory) {
    return (
      <Card className="glass-card border-primary/10">
        <CardContent className="flex flex-col items-center justify-center py-16 text-muted-foreground gap-3">
          <Archive className="h-12 w-12 opacity-30" />
          <p>No ZIP inventory yet. Run the <code className="text-primary">zip-inventory</code> command first.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="glass-card border-orange-500/20 bg-orange-500/5">
        <CardContent className="pt-4 pb-3">
          <p className="text-xs text-orange-400">
            📦 <strong>ZIP Extraction Deferred:</strong> {inventory.totalZips} ZIP archive(s) found.
            Contents are not yet extracted. ZIP extraction requires explicit approval.
            No files inside ZIPs have been read or modified.
          </p>
        </CardContent>
      </Card>

      <Card className="glass-card border-primary/10">
        <CardHeader>
          <CardTitle className="text-sm flex items-center gap-2">
            <Archive className="h-4 w-4 text-primary" />
            ZIP Archives ({inventory.totalZips})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {inventory.zips.length === 0 ? (
            <p className="text-muted-foreground text-sm text-center py-4">No ZIP archives found.</p>
          ) : (
            <div className="space-y-3">
              {inventory.zips.map((zip) => (
                <div
                  key={zip.fileId}
                  className="flex items-start justify-between p-3 rounded-lg border border-primary/10 bg-background/30"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <Archive className="h-4 w-4 text-orange-400 shrink-0" />
                      <span className="font-medium text-sm truncate">{zip.fileName}</span>
                    </div>
                    <p className="text-xs text-muted-foreground font-mono mt-0.5 truncate">{zip.relativePath}</p>
                    <p className="text-xs text-orange-400/80 mt-1">{zip.note}</p>
                  </div>
                  <div className="text-right ml-4 shrink-0">
                    <Badge variant="outline" className="bg-orange-500/20 text-orange-400 border-orange-500/30 text-xs">
                      {zip.sizeHuman}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
