/**
 * POST /api/legal/index
 * Builds the full-text search index from extracted documents.
 */

import { NextResponse } from 'next/server';
import { getStore, setScanResult, setExtractionResult, setIndex, addLog } from '@/lib/legal/store';
import { scanEvidenceFolder } from '@/lib/legal/scanner';
import { extractAll } from '@/lib/legal/extractor';
import { buildIndex, getIndexStats } from '@/lib/legal/indexer';
import type { ApiResponse } from '@/types/legal';

export async function POST() {
  try {
    let store = getStore();

    // Auto-extract if needed
    if (store.extractedDocuments.length === 0) {
      if (store.evidenceFiles.length === 0) {
        const { files, summary } = scanEvidenceFolder();
        setScanResult(files, summary);
        store = getStore();
      }
      addLog('info', 'No extracted documents — running extraction first…', 'index');
      const { documents, audit } = extractAll(store.evidenceFiles);
      setExtractionResult(documents, audit);
      store = getStore();
    }

    addLog('info', `Building index from ${store.extractedDocuments.length} documents…`, 'index');
    const index = buildIndex(store.extractedDocuments);
    setIndex(index);

    const stats = getIndexStats();
    addLog('success', `Index built: ${stats?.totalEntries} chunks, ${stats?.totalFiles} files`, 'index');

    const response: ApiResponse<typeof stats> = {
      success: true,
      data: stats,
      timestamp: new Date().toISOString(),
    };
    return NextResponse.json(response);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    addLog('error', `Indexing failed: ${message}`, 'index');
    return NextResponse.json(
      { success: false, error: message, timestamp: new Date().toISOString() },
      { status: 500 }
    );
  }
}

export async function GET() {
  const stats = getIndexStats();
  const response: ApiResponse<typeof stats> = {
    success: true,
    data: stats,
    timestamp: new Date().toISOString(),
  };
  return NextResponse.json(response);
}
