"use client";

import { useState, useCallback } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { LegalCommandPanel } from "@/components/legal/command-panel";
import { LegalScanSummary } from "@/components/legal/scan-summary";
import { LegalEvidenceTable } from "@/components/legal/evidence-table";
import { LegalSearchPanel } from "@/components/legal/search-panel";
import { LegalAuditReport } from "@/components/legal/audit-report";
import { LegalLogViewer } from "@/components/legal/log-viewer";
import { LegalExtractionAudit } from "@/components/legal/extraction-audit";
import { LegalZipInventory } from "@/components/legal/zip-inventory";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Scale, FileSearch, Search, ShieldCheck, FileText, Terminal, Archive, ClipboardList } from "lucide-react";
import type {
  ScanSummary,
  EvidenceFile,
  ExtractionAudit,
  ZipInventory,
  SearchResult,
  AuditReport,
  LogEntry,
} from "@/types/legal";

export default function LegalCheckerPage() {
  const [scanSummary, setScanSummary] = useState<ScanSummary | null>(null);
  const [evidenceFiles, setEvidenceFiles] = useState<EvidenceFile[]>([]);
  const [extractionAudit, setExtractionAudit] = useState<ExtractionAudit | null>(null);
  const [zipInventory, setZipInventory] = useState<ZipInventory | null>(null);
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [auditReport, setAuditReport] = useState<AuditReport | null>(null);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [activeTab, setActiveTab] = useState("command");

  const refreshLogs = useCallback(async () => {
    try {
      const res = await fetch("/api/legal/logs");
      const json = await res.json();
      if (json.success) setLogs(json.data ?? []);
    } catch {}
  }, []);

  const handleScanComplete = useCallback((summary: ScanSummary, files: EvidenceFile[]) => {
    setScanSummary(summary);
    setEvidenceFiles(files);
    refreshLogs();
  }, [refreshLogs]);

  const handleExtractionComplete = useCallback((audit: ExtractionAudit) => {
    setExtractionAudit(audit);
    refreshLogs();
  }, [refreshLogs]);

  const handleZipInventory = useCallback((inventory: ZipInventory) => {
    setZipInventory(inventory);
    refreshLogs();
  }, [refreshLogs]);

  const handleSearchResults = useCallback((results: SearchResult[]) => {
    setSearchResults(results);
    setActiveTab("search");
    refreshLogs();
  }, [refreshLogs]);

  const handleAuditReport = useCallback((report: AuditReport) => {
    setAuditReport(report);
    setActiveTab("audit");
    refreshLogs();
  }, [refreshLogs]);

  return (
    <div className="space-y-8">
      <PageHeader
        title="KeGL / GeoLogix Legal Citation Checker"
        description="Scan evidence, extract text, build index, verify citations, and export audit reports."
      />

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="flex flex-wrap gap-1 h-auto bg-card/60 border border-primary/10 p-1">
          <TabsTrigger value="command" className="flex items-center gap-2">
            <Scale className="h-4 w-4" />
            <span className="hidden sm:inline">Commands</span>
          </TabsTrigger>
          <TabsTrigger value="scan" className="flex items-center gap-2">
            <FileSearch className="h-4 w-4" />
            <span className="hidden sm:inline">Scan</span>
          </TabsTrigger>
          <TabsTrigger value="evidence" className="flex items-center gap-2">
            <ClipboardList className="h-4 w-4" />
            <span className="hidden sm:inline">Evidence</span>
          </TabsTrigger>
          <TabsTrigger value="extraction" className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            <span className="hidden sm:inline">Extraction</span>
          </TabsTrigger>
          <TabsTrigger value="zips" className="flex items-center gap-2">
            <Archive className="h-4 w-4" />
            <span className="hidden sm:inline">ZIPs</span>
          </TabsTrigger>
          <TabsTrigger value="search" className="flex items-center gap-2">
            <Search className="h-4 w-4" />
            <span className="hidden sm:inline">Search</span>
          </TabsTrigger>
          <TabsTrigger value="audit" className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4" />
            <span className="hidden sm:inline">Audit Report</span>
          </TabsTrigger>
          <TabsTrigger value="logs" className="flex items-center gap-2">
            <Terminal className="h-4 w-4" />
            <span className="hidden sm:inline">Logs</span>
          </TabsTrigger>
        </TabsList>

        {/* Commands Tab */}
        <TabsContent value="command">
          <LegalCommandPanel
            onScanComplete={handleScanComplete}
            onExtractionComplete={handleExtractionComplete}
            onZipInventory={handleZipInventory}
            onSearchResults={handleSearchResults}
            onAuditReport={handleAuditReport}
            onTabChange={setActiveTab}
          />
        </TabsContent>

        {/* Scan Summary Tab */}
        <TabsContent value="scan">
          <LegalScanSummary summary={scanSummary} />
        </TabsContent>

        {/* Evidence Table Tab */}
        <TabsContent value="evidence">
          <LegalEvidenceTable files={evidenceFiles} />
        </TabsContent>

        {/* Extraction Audit Tab */}
        <TabsContent value="extraction">
          <LegalExtractionAudit audit={extractionAudit} />
        </TabsContent>

        {/* ZIP Inventory Tab */}
        <TabsContent value="zips">
          <LegalZipInventory inventory={zipInventory} />
        </TabsContent>

        {/* Search Tab */}
        <TabsContent value="search">
          <LegalSearchPanel
            results={searchResults}
            onSearch={handleSearchResults}
          />
        </TabsContent>

        {/* Audit Report Tab */}
        <TabsContent value="audit">
          <LegalAuditReport report={auditReport} />
        </TabsContent>

        {/* Logs Tab */}
        <TabsContent value="logs">
          <LegalLogViewer logs={logs} onRefresh={refreshLogs} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
