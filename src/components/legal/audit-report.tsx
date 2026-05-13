"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ShieldCheck, Download, ChevronDown, ChevronUp, FileText } from "lucide-react";
import { cn } from "@/lib/utils";
import type { AuditReport, VerificationResult, RiskLevel } from "@/types/legal";

interface AuditReportProps {
  report: AuditReport | null;
}

const riskConfig: Record<RiskLevel, { label: string; color: string; bg: string }> = {
  low: { label: 'LOW', color: 'text-green-400', bg: 'bg-green-500/20 border-green-500/30' },
  medium: { label: 'MEDIUM', color: 'text-yellow-400', bg: 'bg-yellow-500/20 border-yellow-500/30' },
  high: { label: 'HIGH', color: 'text-orange-400', bg: 'bg-orange-500/20 border-orange-500/30' },
  critical: { label: 'CRITICAL', color: 'text-red-400', bg: 'bg-red-500/20 border-red-500/30' },
};

const statusConfig: Record<string, { label: string; color: string }> = {
  verified: { label: '✅ VERIFIED', color: 'text-green-400' },
  partial: { label: '⚠️ PARTIAL', color: 'text-yellow-400' },
  unverified: { label: '❌ UNVERIFIED', color: 'text-orange-400' },
  not_found: { label: '🚫 NOT FOUND', color: 'text-red-400' },
  pending: { label: '⏳ PENDING', color: 'text-muted-foreground' },
};

export function LegalAuditReport({ report }: AuditReportProps) {
  const [expandedClaim, setExpandedClaim] = useState<string | null>(null);

  if (!report) {
    return (
      <Card className="glass-card border-primary/10">
        <CardContent className="flex flex-col items-center justify-center py-16 text-muted-foreground gap-3">
          <ShieldCheck className="h-12 w-12 opacity-30" />
          <p>No audit report yet. Run the <code className="text-primary">full-check</code> command first.</p>
        </CardContent>
      </Card>
    );
  }

  const overallRiskLevel: RiskLevel =
    report.overallRiskScore >= 75 ? 'critical' :
    report.overallRiskScore >= 50 ? 'high' :
    report.overallRiskScore >= 25 ? 'medium' : 'low';

  const riskCfg = riskConfig[overallRiskLevel];

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card className="glass-card border-primary/10">
        <CardHeader>
          <div className="flex items-start justify-between gap-4">
            <div>
              <CardTitle className="text-lg flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-primary" />
                Citation Audit Report
              </CardTitle>
              <p className="text-xs text-muted-foreground mt-1">
                Generated {new Date(report.generatedAt).toLocaleString()} · {report.draftDocumentPath}
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => window.open('/api/legal/report?format=excel', '_blank')}>
                <Download className="h-3 w-3 mr-1" /> CSV
              </Button>
              <Button variant="outline" size="sm" onClick={() => window.open('/api/legal/report?format=word', '_blank')}>
                <Download className="h-3 w-3 mr-1" /> MD
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="glass-card border-primary/10">
          <CardContent className="pt-4 pb-3">
            <div className="text-2xl font-bold text-primary">{report.totalClaims}</div>
            <div className="text-xs text-muted-foreground">Total Claims</div>
          </CardContent>
        </Card>
        <Card className="glass-card border-green-500/20">
          <CardContent className="pt-4 pb-3">
            <div className="text-2xl font-bold text-green-400">{report.verifiedCount}</div>
            <div className="text-xs text-muted-foreground">Verified</div>
          </CardContent>
        </Card>
        <Card className="glass-card border-yellow-500/20">
          <CardContent className="pt-4 pb-3">
            <div className="text-2xl font-bold text-yellow-400">{report.partialCount}</div>
            <div className="text-xs text-muted-foreground">Partial Match</div>
          </CardContent>
        </Card>
        <Card className="glass-card border-red-500/20">
          <CardContent className="pt-4 pb-3">
            <div className="text-2xl font-bold text-red-400">{report.notFoundCount}</div>
            <div className="text-xs text-muted-foreground">Not Found</div>
          </CardContent>
        </Card>
      </div>

      {/* Overall Risk */}
      <Card className={cn("glass-card border", riskCfg.bg)}>
        <CardContent className="pt-4 pb-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Overall Risk Score</p>
              <div className={cn("text-3xl font-bold mt-1", riskCfg.color)}>
                {report.overallRiskScore}<span className="text-lg font-normal">/100</span>
              </div>
            </div>
            <Badge variant="outline" className={cn("text-sm px-3 py-1", riskCfg.bg, riskCfg.color)}>
              {riskCfg.label}
            </Badge>
          </div>
          <div className="mt-3 h-2 bg-background/50 rounded-full overflow-hidden">
            <div
              className={cn("h-full rounded-full transition-all", {
                'bg-green-500': overallRiskLevel === 'low',
                'bg-yellow-500': overallRiskLevel === 'medium',
                'bg-orange-500': overallRiskLevel === 'high',
                'bg-red-500': overallRiskLevel === 'critical',
              })}
              style={{ width: `${report.overallRiskScore}%` }}
            />
          </div>
        </CardContent>
      </Card>

      {/* Risk Breakdown */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {(Object.entries(report.riskSummary) as [RiskLevel, number][]).map(([level, count]) => {
          const cfg = riskConfig[level];
          return (
            <Card key={level} className={cn("glass-card border", cfg.bg)}>
              <CardContent className="pt-3 pb-3">
                <div className={cn("text-xl font-bold", cfg.color)}>{count}</div>
                <div className="text-xs text-muted-foreground">{cfg.label} risk</div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Claim Results */}
      <div className="space-y-3">
        <h3 className="text-sm font-medium text-muted-foreground">Detailed Results ({report.results.length} claims)</h3>
        {report.results.map((result) => (
          <ClaimCard
            key={result.claimId}
            result={result}
            isExpanded={expandedClaim === result.claimId}
            onToggle={() => setExpandedClaim(expandedClaim === result.claimId ? null : result.claimId)}
          />
        ))}
      </div>
    </div>
  );
}

function ClaimCard({
  result,
  isExpanded,
  onToggle,
}: {
  result: VerificationResult;
  isExpanded: boolean;
  onToggle: () => void;
}) {
  const riskCfg = riskConfig[result.riskLevel];
  const statusCfg = statusConfig[result.status] ?? { label: result.status, color: 'text-muted-foreground' };

  return (
    <Card className={cn("glass-card border transition-colors", riskCfg.bg)}>
      <CardContent className="pt-3 pb-3">
        <button
          onClick={onToggle}
          className="w-full text-left"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <code className="text-xs font-mono text-muted-foreground">{result.claimId}</code>
                <Badge variant="outline" className="text-xs bg-primary/10 text-primary border-primary/20">
                  {result.claim.type}
                </Badge>
                <span className={cn("text-xs font-medium", statusCfg.color)}>{statusCfg.label}</span>
              </div>
              <p className="text-sm mt-1 line-clamp-2 text-muted-foreground italic">
                "{result.claim.rawText.slice(0, 120)}{result.claim.rawText.length > 120 ? '…' : ''}"
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <div className="text-right">
                <div className={cn("text-lg font-bold", riskCfg.color)}>{result.riskScore}</div>
                <div className="text-xs text-muted-foreground">risk</div>
              </div>
              {isExpanded ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
            </div>
          </div>
        </button>

        {isExpanded && (
          <div className="mt-4 space-y-3 border-t border-primary/10 pt-3">
            <div>
              <p className="text-xs text-muted-foreground mb-1">Full Claim Text</p>
              <blockquote className="text-sm border-l-2 border-primary/30 pl-3 italic text-muted-foreground">
                {result.claim.rawText}
              </blockquote>
            </div>

            {result.matchedFiles.length > 0 && (
              <div>
                <p className="text-xs text-muted-foreground mb-2">Matched Evidence</p>
                <div className="space-y-2">
                  {result.matchedFiles.map((m, i) => (
                    <div key={i} className="p-2 rounded bg-background/30 border border-primary/10">
                      <div className="flex items-center gap-2 mb-1">
                        <FileText className="h-3 w-3 text-primary" />
                        <span className="text-xs font-medium">{m.fileName}</span>
                        <Badge variant="outline" className="text-xs bg-primary/10 text-primary border-primary/20">
                          score: {m.matchScore}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground italic">{m.snippet.slice(0, 200)}…</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div>
              <p className="text-xs text-muted-foreground mb-1">Verification Notes</p>
              <p className="text-xs text-muted-foreground">{result.notes}</p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
