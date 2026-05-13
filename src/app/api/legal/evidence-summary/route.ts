/**
 * GET /api/legal/evidence-summary
 * Returns the full evidence file list with metadata.
 */

import { NextResponse } from 'next/server';
import { getStore } from '@/lib/legal/store';
import { scanEvidenceFolder } from '@/lib/legal/scanner';
import { setScanResult } from '@/lib/legal/store';
import type { ApiResponse, EvidenceFile } from '@/types/legal';

export async function GET() {
  let store = getStore();

  // Auto-scan if not yet done
  if (store.evidenceFiles.length === 0) {
    const { files, summary } = scanEvidenceFolder();
    setScanResult(files, summary);
    store = getStore();
  }

  const response: ApiResponse<EvidenceFile[]> = {
    success: true,
    data: store.evidenceFiles,
    timestamp: new Date().toISOString(),
  };
  return NextResponse.json(response);
}
