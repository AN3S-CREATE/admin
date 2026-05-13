/**
 * POST /api/legal/extract
 * Extracts text from all eligible evidence files.
 */

import { NextResponse } from 'next/server';
import { getStore, setScanResult, setExtractionResult, addLog } from '@/lib/legal/store';
import { scanEvidenceFolder } from '@/lib/legal/scanner';
import { extractAll } from '@/lib/legal/extractor';
import type { ApiResponse, ExtractionAudit } from '@/types/legal';

export async function POST() {
  try {
    let store = getStore();

    if (store.evidenceFiles.length === 0) {
      addLog('info', 'No scan data found — running scan first…', 'extract');
      const { files, summary } = scanEvidenceFolder();
      setScanResult(files, summary);
      store = getStore();
    }

    addLog('info', `Starting text extraction for ${store.evidenceFiles.length} files…`, 'extract');
    const { documents, audit } = extractAll(store.evidenceFiles);
    setExtractionResult(documents, audit);

    addLog('success', `Extraction complete: ${audit.extracted} extracted, ${audit.needsOcr} need OCR, ${audit.skipped} skipped`, 'extract');

    const response: ApiResponse<ExtractionAudit> = {
      success: true,
      data: audit,
      timestamp: new Date().toISOString(),
    };
    return NextResponse.json(response);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    addLog('error', `Extraction failed: ${message}`, 'extract');
    return NextResponse.json(
      { success: false, error: message, timestamp: new Date().toISOString() },
      { status: 500 }
    );
  }
}

export async function GET() {
  const store = getStore();
  const response: ApiResponse<ExtractionAudit | null> = {
    success: true,
    data: store.extractionAudit,
    timestamp: new Date().toISOString(),
  };
  return NextResponse.json(response);
}
