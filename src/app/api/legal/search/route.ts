/**
 * GET /api/legal/search?q=contract+termination&limit=20
 * Searches the index for matching evidence chunks.
 */

import { NextRequest, NextResponse } from 'next/server';
import { getStore, setScanResult, setExtractionResult, setIndex, addLog } from '@/lib/legal/store';
import { scanEvidenceFolder } from '@/lib/legal/scanner';
import { extractAll } from '@/lib/legal/extractor';
import { buildIndex, searchIndex, getIndexStats } from '@/lib/legal/indexer';
import type { ApiResponse, SearchResult } from '@/types/legal';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q') ?? '';
    const limit = parseInt(searchParams.get('limit') ?? '20', 10);

    if (!query.trim()) {
      return NextResponse.json(
        { success: false, error: 'Query parameter "q" is required', timestamp: new Date().toISOString() },
        { status: 400 }
      );
    }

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
      addLog('info', 'Auto-building index for search…', 'search');
      const index = buildIndex(store.extractedDocuments);
      setIndex(index);
    }

    addLog('info', `Searching for: "${query}"`, 'search');
    const results = searchIndex(query, limit);
    addLog('success', `Search returned ${results.length} results for "${query}"`, 'search');

    const response: ApiResponse<SearchResult[]> = {
      success: true,
      data: results,
      timestamp: new Date().toISOString(),
    };
    return NextResponse.json(response);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json(
      { success: false, error: message, timestamp: new Date().toISOString() },
      { status: 500 }
    );
  }
}
