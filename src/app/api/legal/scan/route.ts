/**
 * POST /api/legal/scan
 * Scans the evidence folder and returns a manifest of all files.
 */

import { NextResponse } from 'next/server';
import { scanEvidenceFolder } from '@/lib/legal/scanner';
import { setScanResult, addLog } from '@/lib/legal/store';
import type { ApiResponse, ScanSummary } from '@/types/legal';

export async function POST() {
  try {
    addLog('info', 'Starting evidence folder scan…', 'scan');
    const { files, summary } = scanEvidenceFolder();
    setScanResult(files, summary);
    addLog('success', `Scan complete: ${files.length} files, ${summary.totalSizeHuman}`, 'scan');

    const response: ApiResponse<ScanSummary> = {
      success: true,
      data: summary,
      timestamp: new Date().toISOString(),
    };
    return NextResponse.json(response);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    addLog('error', `Scan failed: ${message}`, 'scan');
    return NextResponse.json(
      { success: false, error: message, timestamp: new Date().toISOString() },
      { status: 500 }
    );
  }
}

export async function GET() {
  const { getStore } = await import('@/lib/legal/store');
  const store = getStore();
  const response: ApiResponse<ScanSummary | null> = {
    success: true,
    data: store.scanSummary,
    timestamp: new Date().toISOString(),
  };
  return NextResponse.json(response);
}
