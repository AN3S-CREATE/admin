// KeGL / GeoLogix Legal Citation Checker — Type Definitions

export type FileStatus =
  | 'pending'
  | 'extracted'
  | 'needs_ocr'
  | 'skipped'
  | 'error';

export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';

export type VerificationStatus =
  | 'verified'
  | 'unverified'
  | 'partial'
  | 'not_found'
  | 'pending';

// ─── Evidence File ────────────────────────────────────────────────────────────
export interface EvidenceFile {
  id: string;
  relativePath: string;
  absolutePath: string;
  fileName: string;
  extension: string;
  sizeBytes: number;
  sizeHuman: string;
  mimeType: string;
  status: FileStatus;
  needsOcr: boolean;
  isZip: boolean;
  isDoc: boolean;
  isXls: boolean;
  scannedAt: string;
  extractedAt?: string;
  extractedTextPath?: string;
  pageCount?: number;
  wordCount?: number;
  errorMessage?: string;
}

// ─── Scan Summary ─────────────────────────────────────────────────────────────
export interface ScanSummary {
  totalFiles: number;
  totalSizeBytes: number;
  totalSizeHuman: string;
  byExtension: Record<string, number>;
  byStatus: Record<FileStatus, number>;
  needsOcrCount: number;
  zipCount: number;
  docCount: number;
  xlsCount: number;
  scannedAt: string;
  sourceFolder: string;
}

// ─── Extracted Text ───────────────────────────────────────────────────────────
export interface ExtractedDocument {
  fileId: string;
  fileName: string;
  relativePath: string;
  extractedAt: string;
  wordCount: number;
  charCount: number;
  pageCount?: number;
  text: string;
  chunks: TextChunk[];
}

export interface TextChunk {
  chunkId: string;
  fileId: string;
  chunkIndex: number;
  text: string;
  wordCount: number;
  startChar: number;
  endChar: number;
}

// ─── Index ────────────────────────────────────────────────────────────────────
export interface IndexEntry {
  id: string;
  fileId: string;
  fileName: string;
  relativePath: string;
  chunkIndex: number;
  text: string;
  wordCount: number;
  indexedAt: string;
}

export interface SearchResult {
  id: string;
  fileId: string;
  fileName: string;
  relativePath: string;
  chunkIndex: number;
  snippet: string;
  score: number;
  matchedTerms: string[];
}

// ─── Citation / Claim ─────────────────────────────────────────────────────────
export interface LegalClaim {
  id: string;
  type: 'citation' | 'quote' | 'statute' | 'case' | 'principle';
  rawText: string;
  normalizedText: string;
  sourceDocumentPath: string;
  lineNumber?: number;
  context: string;
}

export interface VerificationResult {
  claimId: string;
  claim: LegalClaim;
  status: VerificationStatus;
  riskLevel: RiskLevel;
  riskScore: number; // 0–100
  matchedFiles: MatchedEvidence[];
  verifiedAt: string;
  notes: string;
}

export interface MatchedEvidence {
  fileId: string;
  fileName: string;
  relativePath: string;
  snippet: string;
  matchScore: number;
  chunkIndex: number;
}

// ─── Audit Report ─────────────────────────────────────────────────────────────
export interface AuditReport {
  id: string;
  generatedAt: string;
  draftDocumentPath: string;
  totalClaims: number;
  verifiedCount: number;
  partialCount: number;
  notFoundCount: number;
  riskSummary: Record<RiskLevel, number>;
  overallRiskScore: number;
  results: VerificationResult[];
}

// ─── Extraction Audit ─────────────────────────────────────────────────────────
export interface ExtractionAudit {
  totalFiles: number;
  extracted: number;
  needsOcr: number;
  skipped: number;
  errors: number;
  auditedAt: string;
  files: ExtractionAuditEntry[];
}

export interface ExtractionAuditEntry {
  fileId: string;
  fileName: string;
  relativePath: string;
  status: FileStatus;
  wordCount?: number;
  errorMessage?: string;
}

// ─── ZIP Inventory ────────────────────────────────────────────────────────────
export interface ZipInventory {
  totalZips: number;
  inventoriedAt: string;
  zips: ZipEntry[];
}

export interface ZipEntry {
  fileId: string;
  fileName: string;
  relativePath: string;
  sizeBytes: number;
  sizeHuman: string;
  note: string;
}

// ─── API Response Wrappers ────────────────────────────────────────────────────
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  timestamp: string;
}

// ─── Store / State ────────────────────────────────────────────────────────────
export interface LegalCheckerState {
  scanSummary: ScanSummary | null;
  evidenceFiles: EvidenceFile[];
  extractionAudit: ExtractionAudit | null;
  zipInventory: ZipInventory | null;
  indexStats: { totalEntries: number; totalFiles: number; indexedAt: string } | null;
  lastSearchQuery: string;
  searchResults: SearchResult[];
  auditReport: AuditReport | null;
  isLoading: boolean;
  activeCommand: string | null;
  logs: LogEntry[];
}

export interface LogEntry {
  id: string;
  timestamp: string;
  level: 'info' | 'warn' | 'error' | 'success';
  message: string;
  command?: string;
}
