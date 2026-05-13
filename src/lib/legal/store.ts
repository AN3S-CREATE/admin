/**
 * KeGL / GeoLogix Legal Citation Checker — Server-Side State Store
 *
 * Maintains in-memory state for the current session.
 * In a real deployment this would persist to SQLite.
 */

import type {
  EvidenceFile,
  ScanSummary,
  ExtractedDocument,
  ExtractionAudit,
  ZipInventory,
  AuditReport,
  LogEntry,
} from '@/types/legal';
import { getIndexStats, type InvertedIndex } from './indexer';

interface LegalStore {
  scanSummary: ScanSummary | null;
  evidenceFiles: EvidenceFile[];
  extractedDocuments: ExtractedDocument[];
  extractionAudit: ExtractionAudit | null;
  zipInventory: ZipInventory | null;
  index: InvertedIndex | null;
  auditReport: AuditReport | null;
  logs: LogEntry[];
}

// Module-level singleton (persists across API calls in the same Node.js process)
const store: LegalStore = {
  scanSummary: null,
  evidenceFiles: [],
  extractedDocuments: [],
  extractionAudit: null,
  zipInventory: null,
  index: null,
  auditReport: null,
  logs: [],
};

export function getStore(): LegalStore {
  return store;
}

export function setScanResult(files: EvidenceFile[], summary: ScanSummary): void {
  store.evidenceFiles = files;
  store.scanSummary = summary;
  addLog('info', `Scan complete: ${files.length} files found`, 'scan');
}

export function setExtractionResult(docs: ExtractedDocument[], audit: ExtractionAudit): void {
  store.extractedDocuments = docs;
  store.extractionAudit = audit;
  addLog('info', `Extraction complete: ${audit.extracted} files extracted`, 'extract');
}

export function setZipInventory(inventory: ZipInventory): void {
  store.zipInventory = inventory;
  addLog('info', `ZIP inventory: ${inventory.totalZips} archives found`, 'zip-inventory');
}

export function setIndex(index: InvertedIndex): void {
  store.index = index;
  const stats = getIndexStats();
  addLog('info', `Index built: ${stats?.totalEntries ?? 0} chunks indexed`, 'index');
}

export function setAuditReport(report: AuditReport): void {
  store.auditReport = report;
  addLog('info', `Audit report generated: ${report.totalClaims} claims checked`, 'full-check');
}

export function addLog(
  level: LogEntry['level'],
  message: string,
  command?: string
): void {
  store.logs.push({
    id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    level,
    message,
    command,
  });
  // Keep last 500 logs
  if (store.logs.length > 500) {
    store.logs = store.logs.slice(-500);
  }
}
