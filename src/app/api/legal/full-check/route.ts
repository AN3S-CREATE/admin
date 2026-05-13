/**
 * POST /api/legal/full-check
 * Verifies all legal citations/claims in a draft document.
 * Body: { draftText: string, draftPath: string }
 */

import { NextRequest, NextResponse } from 'next/server';
import { getStore, setScanResult, setExtractionResult, setIndex, setAuditReport, addLog } from '@/lib/legal/store';
import { scanEvidenceFolder } from '@/lib/legal/scanner';
import { extractAll } from '@/lib/legal/extractor';
import { buildIndex, getIndexStats } from '@/lib/legal/indexer';
import { verifyDocument, SAMPLE_DRAFT_TEXT } from '@/lib/legal/verifier';
import type { ApiResponse, AuditReport } from '@/types/legal';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const draftText: string = body.draftText ?? SAMPLE_DRAFT_TEXT;
    const draftPath: string = body.draftPath ?? 'C:\\path\\to\\draft.docx';

    let store = getStore();

    // Auto-build index if needed
    if (!getIndexStats()) {
      if (store.evidenceFiles.length === 0) {
        const { files, summary } = scanEvidenceFolder();
        setScanResult(files, summary);
        store = getStore();
      }
      if (store.extractedDocuments.length === 0) {
        const { documents, audit } = extractAll(store.evidenceFiles);
        setExtractionResult(documents, audit);
        store = getStore();
      }
      addLog('info', 'Auto-building index for full-check…', 'full-check');
      const index = buildIndex(store.extractedDocuments);
      setIndex(index);
    }

    addLog('info', `Running full citation check on: ${draftPath}`, 'full-check');
    const report = verifyDocument(draftText, draftPath);
    setAuditReport(report);

    addLog(
      'success',
      `Full check complete: ${report.totalClaims} claims, ${report.verifiedCount} verified, overall risk ${report.overallRiskScore}/100`,
      'full-check'
    );

    const response: ApiResponse<AuditReport> = {
      success: true,
      data: report,
      timestamp: new Date().toISOString(),
    };
    return NextResponse.json(response);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    addLog('error', `Full check failed: ${message}`, 'full-check');
    return NextResponse.json(
      { success: false, error: message, timestamp: new Date().toISOString() },
      { status: 500 }
    );
  }
}

export async function GET() {
  const store = getStore();
  const response: ApiResponse<AuditReport | null> = {
    success: true,
    data: store.auditReport,
    timestamp: new Date().toISOString(),
  };
  return NextResponse.json(response);
}
