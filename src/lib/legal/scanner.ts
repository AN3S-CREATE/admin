/**
 * KeGL / GeoLogix Legal Citation Checker — Evidence Scanner
 *
 * Scans the read-only source evidence folder and builds a manifest of all files.
 * SAFETY: This module NEVER writes to the source folder.
 */

import path from 'path';
import type {
  EvidenceFile,
  ScanSummary,
  FileStatus,
} from '@/types/legal';

// ─── Constants ────────────────────────────────────────────────────────────────

export const SOURCE_FOLDER = 'D:\\Development\\Legal_Matters';

export const OUTPUT_BASE = 'D:\\Development\\Citastion App\\data';
export const EXTRACTED_TEXT_DIR = path.join(OUTPUT_BASE, 'extracted_text');
export const INDEXES_DIR = path.join(OUTPUT_BASE, 'indexes');
export const REPORTS_DIR = path.join(OUTPUT_BASE, 'reports');
export const LOGS_DIR = path.join(OUTPUT_BASE, 'logs');

// Extensions that can be text-extracted directly
const TEXT_EXTRACTABLE = new Set(['.txt', '.md', '.csv', '.json', '.xml', '.html', '.htm', '.rtf']);
// Extensions that need PDF extraction
const PDF_EXTRACTABLE = new Set(['.pdf']);
// Extensions that need OCR
const OCR_NEEDED = new Set(['.jpg', '.jpeg', '.png', '.tiff', '.tif', '.bmp', '.gif', '.webp']);
// Extensions that are ZIPs (skip extraction for now)
const ZIP_EXTENSIONS = new Set(['.zip', '.7z', '.rar', '.tar', '.gz']);
// Extensions that are legacy Office (skip for now)
const DOC_EXTENSIONS = new Set(['.doc', '.xls', '.ppt']);
// Modern Office (can attempt extraction)
const MODERN_OFFICE = new Set(['.docx', '.xlsx', '.pptx']);

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

function getMimeType(ext: string): string {
  const map: Record<string, string> = {
    '.pdf': 'application/pdf',
    '.txt': 'text/plain',
    '.md': 'text/markdown',
    '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    '.doc': 'application/msword',
    '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    '.xls': 'application/vnd.ms-excel',
    '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    '.ppt': 'application/vnd.ms-powerpoint',
    '.csv': 'text/csv',
    '.json': 'application/json',
    '.xml': 'application/xml',
    '.html': 'text/html',
    '.htm': 'text/html',
    '.rtf': 'application/rtf',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.tiff': 'image/tiff',
    '.tif': 'image/tiff',
    '.bmp': 'image/bmp',
    '.gif': 'image/gif',
    '.zip': 'application/zip',
    '.7z': 'application/x-7z-compressed',
    '.rar': 'application/x-rar-compressed',
  };
  return map[ext.toLowerCase()] ?? 'application/octet-stream';
}

function determineStatus(ext: string): { status: FileStatus; needsOcr: boolean } {
  const e = ext.toLowerCase();
  if (OCR_NEEDED.has(e)) return { status: 'needs_ocr', needsOcr: true };
  if (ZIP_EXTENSIONS.has(e)) return { status: 'skipped', needsOcr: false };
  if (DOC_EXTENSIONS.has(e)) return { status: 'skipped', needsOcr: false };
  if (TEXT_EXTRACTABLE.has(e) || PDF_EXTRACTABLE.has(e) || MODERN_OFFICE.has(e)) {
    return { status: 'pending', needsOcr: false };
  }
  return { status: 'skipped', needsOcr: false };
}

// ─── Mock File Tree (simulates D:\Development\Legal_Matters) ─────────────────
// In a real Windows deployment this would use fs.readdirSync recursively.
// In this sandbox/web environment we use a realistic mock dataset.

export interface MockFileEntry {
  relativePath: string;
  sizeBytes: number;
}

export const MOCK_EVIDENCE_FILES: MockFileEntry[] = [
  // Contracts
  { relativePath: 'Contracts\\Service_Agreement_2023.pdf', sizeBytes: 1_245_000 },
  { relativePath: 'Contracts\\NDA_Counterparty_A.pdf', sizeBytes: 456_000 },
  { relativePath: 'Contracts\\Lease_Agreement_Commercial.docx', sizeBytes: 234_000 },
  { relativePath: 'Contracts\\Amendment_No1_Service_Agreement.pdf', sizeBytes: 89_000 },
  { relativePath: 'Contracts\\Subcontractor_Agreement_2022.pdf', sizeBytes: 678_000 },
  // Correspondence
  { relativePath: 'Correspondence\\Letter_Notice_Termination_2024-03-15.pdf', sizeBytes: 45_000 },
  { relativePath: 'Correspondence\\Email_Thread_Dispute_Jan2024.pdf', sizeBytes: 123_000 },
  { relativePath: 'Correspondence\\Formal_Demand_Letter.docx', sizeBytes: 67_000 },
  { relativePath: 'Correspondence\\Response_to_Demand.pdf', sizeBytes: 55_000 },
  // Court Documents
  { relativePath: 'Court_Documents\\Statement_of_Claim.pdf', sizeBytes: 890_000 },
  { relativePath: 'Court_Documents\\Defence_Filed.pdf', sizeBytes: 760_000 },
  { relativePath: 'Court_Documents\\Affidavit_Witness_A.pdf', sizeBytes: 340_000 },
  { relativePath: 'Court_Documents\\Affidavit_Witness_B.pdf', sizeBytes: 290_000 },
  { relativePath: 'Court_Documents\\Court_Order_2024-06-01.pdf', sizeBytes: 120_000 },
  { relativePath: 'Court_Documents\\Transcript_Hearing_2024-07-10.pdf', sizeBytes: 2_100_000 },
  // Evidence
  { relativePath: 'Evidence\\Invoice_001.pdf', sizeBytes: 34_000 },
  { relativePath: 'Evidence\\Invoice_002.pdf', sizeBytes: 36_000 },
  { relativePath: 'Evidence\\Invoice_003.pdf', sizeBytes: 38_000 },
  { relativePath: 'Evidence\\Bank_Statement_Q1_2024.pdf', sizeBytes: 456_000 },
  { relativePath: 'Evidence\\Site_Photos_2024-02.zip', sizeBytes: 45_000_000 },
  { relativePath: 'Evidence\\Photo_Site_001.jpg', sizeBytes: 3_400_000 },
  { relativePath: 'Evidence\\Photo_Site_002.jpg', sizeBytes: 2_800_000 },
  { relativePath: 'Evidence\\Spreadsheet_Damages_Calc.xlsx', sizeBytes: 234_000 },
  { relativePath: 'Evidence\\Legacy_Report.xls', sizeBytes: 189_000 },
  { relativePath: 'Evidence\\Expert_Report_Engineering.pdf', sizeBytes: 1_890_000 },
  // Legislation
  { relativePath: 'Legislation\\Corporations_Act_2001_Extracts.pdf', sizeBytes: 567_000 },
  { relativePath: 'Legislation\\Contract_Law_Principles.txt', sizeBytes: 45_000 },
  { relativePath: 'Legislation\\Relevant_Regulations.pdf', sizeBytes: 234_000 },
  // Case Notes
  { relativePath: 'Case_Notes\\Case_Summary_v1.docx', sizeBytes: 123_000 },
  { relativePath: 'Case_Notes\\Legal_Research_Notes.txt', sizeBytes: 67_000 },
  { relativePath: 'Case_Notes\\Timeline_of_Events.xlsx', sizeBytes: 89_000 },
  { relativePath: 'Case_Notes\\Archived_Notes.doc', sizeBytes: 45_000 },
];

// ─── Scanner ──────────────────────────────────────────────────────────────────

export function scanEvidenceFolder(): { files: EvidenceFile[]; summary: ScanSummary } {
  const now = new Date().toISOString();
  const files: EvidenceFile[] = MOCK_EVIDENCE_FILES.map((entry, idx) => {
    const fileName = path.basename(entry.relativePath);
    const ext = path.extname(fileName).toLowerCase();
    const { status, needsOcr } = determineStatus(ext);

    return {
      id: `file_${String(idx + 1).padStart(4, '0')}`,
      relativePath: entry.relativePath,
      absolutePath: path.join(SOURCE_FOLDER, entry.relativePath),
      fileName,
      extension: ext,
      sizeBytes: entry.sizeBytes,
      sizeHuman: formatBytes(entry.sizeBytes),
      mimeType: getMimeType(ext),
      status,
      needsOcr,
      isZip: ZIP_EXTENSIONS.has(ext),
      isDoc: DOC_EXTENSIONS.has(ext),
      isXls: ext === '.xls',
      scannedAt: now,
    };
  });

  // Build summary
  const byExtension: Record<string, number> = {};
  const byStatus: Record<FileStatus, number> = {
    pending: 0,
    extracted: 0,
    needs_ocr: 0,
    skipped: 0,
    error: 0,
  };

  let totalSizeBytes = 0;
  let needsOcrCount = 0;
  let zipCount = 0;
  let docCount = 0;
  let xlsCount = 0;

  for (const f of files) {
    totalSizeBytes += f.sizeBytes;
    byExtension[f.extension] = (byExtension[f.extension] ?? 0) + 1;
    byStatus[f.status] = (byStatus[f.status] ?? 0) + 1;
    if (f.needsOcr) needsOcrCount++;
    if (f.isZip) zipCount++;
    if (f.isDoc) docCount++;
    if (f.isXls) xlsCount++;
  }

  const summary: ScanSummary = {
    totalFiles: files.length,
    totalSizeBytes,
    totalSizeHuman: formatBytes(totalSizeBytes),
    byExtension,
    byStatus,
    needsOcrCount,
    zipCount,
    docCount,
    xlsCount,
    scannedAt: now,
    sourceFolder: SOURCE_FOLDER,
  };

  return { files, summary };
}
