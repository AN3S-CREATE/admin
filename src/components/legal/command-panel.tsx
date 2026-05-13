"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import {
  ScanLine, FileText, Database, Search, ShieldCheck,
  Archive, ClipboardList, Download, Loader2, CheckCircle2, AlertCircle
} from "lucide-react";
import type {
  ScanSummary, EvidenceFile, ExtractionAudit,
  ZipInventory, SearchResult, AuditReport
} from "@/types/legal";
import { SAMPLE_DRAFT_TEXT } from "@/lib/legal/constants";

interface CommandPanelProps {
  onScanComplete: (summary: ScanSummary, files: EvidenceFile[]) => void;
  onExtractionComplete: (audit: ExtractionAudit) => void;
  onZipInventory: (inventory: ZipInventory) => void;
  onSearchResults: (results: SearchResult[]) => void;
  onAuditReport: (report: AuditReport) => void;
  onTabChange: (tab: string) => void;
}

type CommandStatus = 'idle' | 'running' | 'success' | 'error';

interface CommandState {
  status: CommandStatus;
  message: string;
}

const initialState: CommandState = { status: 'idle', message: '' };

export function LegalCommandPanel({
  onScanComplete,
  onExtractionComplete,
  onZipInventory,
  onSearchResults,
  onAuditReport,
  onTabChange,
}: CommandPanelProps) {
  const [states, setStates] = useState<Record<string, CommandState>>({});
  const [searchQuery, setSearchQuery] = useState("contract termination");
  const [draftText, setDraftText] = useState(SAMPLE_DRAFT_TEXT);
  const [draftPath, setDraftPath] = useState("C:\\path\\to\\draft.docx");

  const setState = (cmd: string, state: CommandState) => {
    setStates((prev) => ({ ...prev, [cmd]: state }));
  };

  const getState = (cmd: string): CommandState => states[cmd] ?? initialState;

  // ── Scan ──────────────────────────────────────────────────────────────────
  const runScan = async () => {
    setState('scan', { status: 'running', message: 'Scanning evidence folder…' });
    try {
      const res = await fetch('/api/legal/scan', { method: 'POST' });
      const json = await res.json();
      if (!json.success) throw new Error(json.error);

      // Also fetch file list
      const filesRes = await fetch('/api/legal/evidence-summary');
      const filesJson = await filesRes.json();

      onScanComplete(json.data, filesJson.data ?? []);
      setState('scan', { status: 'success', message: `${json.data.totalFiles} files found (${json.data.totalSizeHuman})` });
      onTabChange('scan');
    } catch (err) {
      setState('scan', { status: 'error', message: err instanceof Error ? err.message : 'Scan failed' });
    }
  };

  // ── Evidence Summary ──────────────────────────────────────────────────────
  const runEvidenceSummary = async () => {
    setState('evidence', { status: 'running', message: 'Loading evidence summary…' });
    try {
      const res = await fetch('/api/legal/evidence-summary');
      const json = await res.json();
      if (!json.success) throw new Error(json.error);

      const scanRes = await fetch('/api/legal/scan');
      const scanJson = await scanRes.json();

      onScanComplete(scanJson.data, json.data ?? []);
      setState('evidence', { status: 'success', message: `${json.data?.length ?? 0} files loaded` });
      onTabChange('evidence');
    } catch (err) {
      setState('evidence', { status: 'error', message: err instanceof Error ? err.message : 'Failed' });
    }
  };

  // ── ZIP Inventory ─────────────────────────────────────────────────────────
  const runZipInventory = async () => {
    setState('zip', { status: 'running', message: 'Inventorying ZIP archives…' });
    try {
      const res = await fetch('/api/legal/zip-inventory');
      const json = await res.json();
      if (!json.success) throw new Error(json.error);
      onZipInventory(json.data);
      setState('zip', { status: 'success', message: `${json.data.totalZips} ZIP archives found` });
      onTabChange('zips');
    } catch (err) {
      setState('zip', { status: 'error', message: err instanceof Error ? err.message : 'Failed' });
    }
  };

  // ── Extract ───────────────────────────────────────────────────────────────
  const runExtract = async () => {
    setState('extract', { status: 'running', message: 'Extracting text from evidence files…' });
    try {
      const res = await fetch('/api/legal/extract', { method: 'POST' });
      const json = await res.json();
      if (!json.success) throw new Error(json.error);
      onExtractionComplete(json.data);
      setState('extract', {
        status: 'success',
        message: `${json.data.extracted} extracted, ${json.data.needsOcr} need OCR, ${json.data.skipped} skipped`,
      });
      onTabChange('extraction');
    } catch (err) {
      setState('extract', { status: 'error', message: err instanceof Error ? err.message : 'Failed' });
    }
  };

  // ── Index ─────────────────────────────────────────────────────────────────
  const runIndex = async () => {
    setState('index', { status: 'running', message: 'Building full-text search index…' });
    try {
      const res = await fetch('/api/legal/index', { method: 'POST' });
      const json = await res.json();
      if (!json.success) throw new Error(json.error);
      setState('index', {
        status: 'success',
        message: `${json.data?.totalEntries ?? 0} chunks indexed across ${json.data?.totalFiles ?? 0} files`,
      });
    } catch (err) {
      setState('index', { status: 'error', message: err instanceof Error ? err.message : 'Failed' });
    }
  };

  // ── Search ────────────────────────────────────────────────────────────────
  const runSearch = async () => {
    if (!searchQuery.trim()) return;
    setState('search', { status: 'running', message: `Searching for "${searchQuery}"…` });
    try {
      const res = await fetch(`/api/legal/search?q=${encodeURIComponent(searchQuery)}&limit=20`);
      const json = await res.json();
      if (!json.success) throw new Error(json.error);
      onSearchResults(json.data ?? []);
      setState('search', { status: 'success', message: `${json.data?.length ?? 0} results found` });
    } catch (err) {
      setState('search', { status: 'error', message: err instanceof Error ? err.message : 'Failed' });
    }
  };

  // ── Full Check ────────────────────────────────────────────────────────────
  const runFullCheck = async () => {
    setState('fullcheck', { status: 'running', message: 'Running full citation verification…' });
    try {
      const res = await fetch('/api/legal/full-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ draftText, draftPath }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error);
      onAuditReport(json.data);
      setState('fullcheck', {
        status: 'success',
        message: `${json.data.totalClaims} claims checked — overall risk: ${json.data.overallRiskScore}/100`,
      });
    } catch (err) {
      setState('fullcheck', { status: 'error', message: err instanceof Error ? err.message : 'Failed' });
    }
  };

  // ── Download Report ───────────────────────────────────────────────────────
  const downloadReport = async (format: 'excel' | 'word' | 'scan' | 'extraction') => {
    window.open(`/api/legal/report?format=${format}`, '_blank');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Left: Pipeline Commands */}
      <div className="space-y-4">
        <Card className="glass-card border-primary/10">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <ScanLine className="h-5 w-5 text-primary" />
              Pipeline Commands
            </CardTitle>
            <CardDescription>
              Run commands in sequence: scan → extract → index → search / full-check
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <CommandButton
              label="scan"
              description="Scan D:\Development\Legal_Matters (read-only)"
              icon={<ScanLine className="h-4 w-4" />}
              state={getState('scan')}
              onClick={runScan}
            />
            <CommandButton
              label="evidence-summary"
              description="List all evidence files with metadata"
              icon={<ClipboardList className="h-4 w-4" />}
              state={getState('evidence')}
              onClick={runEvidenceSummary}
            />
            <CommandButton
              label="zip-inventory"
              description="Inventory ZIP archives (no extraction yet)"
              icon={<Archive className="h-4 w-4" />}
              state={getState('zip')}
              onClick={runZipInventory}
            />
            <CommandButton
              label="extract"
              description="Extract text from eligible files"
              icon={<FileText className="h-4 w-4" />}
              state={getState('extract')}
              onClick={runExtract}
            />
            <CommandButton
              label="index"
              description="Build SQLite FTS5 full-text index"
              icon={<Database className="h-4 w-4" />}
              state={getState('index')}
              onClick={runIndex}
            />
          </CardContent>
        </Card>

        {/* Download Reports */}
        <Card className="glass-card border-primary/10">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Download className="h-5 w-5 text-primary" />
              Export Reports
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-2">
            <Button variant="outline" size="sm" onClick={() => downloadReport('excel')} className="justify-start gap-2">
              <Download className="h-3 w-3" /> Excel (CSV)
            </Button>
            <Button variant="outline" size="sm" onClick={() => downloadReport('word')} className="justify-start gap-2">
              <Download className="h-3 w-3" /> Word (MD)
            </Button>
            <Button variant="outline" size="sm" onClick={() => downloadReport('scan')} className="justify-start gap-2">
              <Download className="h-3 w-3" /> Scan Report
            </Button>
            <Button variant="outline" size="sm" onClick={() => downloadReport('extraction')} className="justify-start gap-2">
              <Download className="h-3 w-3" /> Extraction Audit
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Right: Search & Full Check */}
      <div className="space-y-4">
        {/* Search */}
        <Card className="glass-card border-primary/10">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Search className="h-5 w-5 text-primary" />
              Search Index
            </CardTitle>
            <CardDescription>
              python run_checker.py search "query"
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex gap-2">
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="contract termination"
                onKeyDown={(e) => e.key === 'Enter' && runSearch()}
                className="bg-background/50"
              />
              <Button onClick={runSearch} disabled={getState('search').status === 'running'}>
                {getState('search').status === 'running' ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Search className="h-4 w-4" />
                )}
              </Button>
            </div>
            <StatusMessage state={getState('search')} />
          </CardContent>
        </Card>

        {/* Full Check */}
        <Card className="glass-card border-primary/10">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-primary" />
              Full Citation Check
            </CardTitle>
            <CardDescription>
              python run_checker.py full-check "C:\path\to\draft.docx"
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground">Draft Document Path</Label>
              <Input
                value={draftPath}
                onChange={(e) => setDraftPath(e.target.value)}
                placeholder="C:\path\to\draft.docx"
                className="bg-background/50 font-mono text-xs"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground">Draft Text (paste or use sample)</Label>
              <Textarea
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
                rows={8}
                className="bg-background/50 font-mono text-xs resize-none"
                placeholder="Paste draft document text here…"
              />
            </div>
            <Button
              onClick={runFullCheck}
              disabled={getState('fullcheck').status === 'running'}
              className="w-full"
            >
              {getState('fullcheck').status === 'running' ? (
                <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Verifying Citations…</>
              ) : (
                <><ShieldCheck className="h-4 w-4 mr-2" /> Run Full Citation Check</>
              )}
            </Button>
            <StatusMessage state={getState('fullcheck')} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function CommandButton({
  label,
  description,
  icon,
  state,
  onClick,
}: {
  label: string;
  description: string;
  icon: React.ReactNode;
  state: CommandState;
  onClick: () => void;
}) {
  return (
    <div className="flex items-center gap-3 p-3 rounded-lg border border-primary/10 bg-background/30 hover:bg-background/50 transition-colors">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <code className="text-xs font-mono text-primary bg-primary/10 px-1.5 py-0.5 rounded">
            {label}
          </code>
          {state.status === 'success' && <CheckCircle2 className="h-3 w-3 text-green-400 shrink-0" />}
          {state.status === 'error' && <AlertCircle className="h-3 w-3 text-red-400 shrink-0" />}
        </div>
        <p className="text-xs text-muted-foreground mt-0.5 truncate">{description}</p>
        {state.message && (
          <p className={cn(
            "text-xs mt-1 truncate",
            state.status === 'success' ? 'text-green-400' :
            state.status === 'error' ? 'text-red-400' :
            'text-muted-foreground'
          )}>
            {state.message}
          </p>
        )}
      </div>
      <Button
        size="sm"
        variant="outline"
        onClick={onClick}
        disabled={state.status === 'running'}
        className="shrink-0"
      >
        {state.status === 'running' ? (
          <Loader2 className="h-3 w-3 animate-spin" />
        ) : (
          icon
        )}
      </Button>
    </div>
  );
}

function StatusMessage({ state }: { state: CommandState }) {
  if (!state.message) return null;
  return (
    <p className={cn(
      "text-xs",
      state.status === 'success' ? 'text-green-400' :
      state.status === 'error' ? 'text-red-400' :
      'text-muted-foreground'
    )}>
      {state.status === 'running' && '⏳ '}
      {state.status === 'success' && '✅ '}
      {state.status === 'error' && '❌ '}
      {state.message}
    </p>
  );
}
