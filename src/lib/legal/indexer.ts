/**
 * KeGL / GeoLogix Legal Citation Checker — Full-Text Indexer
 *
 * Builds an in-memory inverted index (simulating SQLite FTS5) over extracted documents.
 * In a real Windows deployment this would write to D:\Development\Citastion App\data\indexes\legal.db
 */

import type { ExtractedDocument, IndexEntry, SearchResult } from '@/types/legal';
import { INDEXES_DIR } from './scanner';

// ─── Stop Words ───────────────────────────────────────────────────────────────
const STOP_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
  'of', 'with', 'by', 'from', 'is', 'are', 'was', 'were', 'be', 'been',
  'being', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would',
  'could', 'should', 'may', 'might', 'shall', 'that', 'this', 'these',
  'those', 'it', 'its', 'as', 'if', 'not', 'no', 'nor', 'so', 'yet',
  'both', 'either', 'neither', 'each', 'any', 'all', 'such', 'than',
  'then', 'when', 'where', 'which', 'who', 'whom', 'whose', 'what',
  'how', 'why', 'into', 'through', 'during', 'before', 'after', 'above',
  'below', 'between', 'out', 'off', 'over', 'under', 'again', 'further',
  'once', 'here', 'there', 'up', 'down', 'about', 'against', 'per',
]);

// ─── Tokenizer ────────────────────────────────────────────────────────────────

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s'-]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 2 && !STOP_WORDS.has(t));
}

// ─── In-Memory Index ──────────────────────────────────────────────────────────

export interface InvertedIndex {
  // term → list of entry IDs
  termMap: Map<string, Set<string>>;
  // entry ID → IndexEntry
  entries: Map<string, IndexEntry>;
  indexedAt: string;
  totalEntries: number;
  totalFiles: number;
}

let _index: InvertedIndex | null = null;

export function buildIndex(documents: ExtractedDocument[]): InvertedIndex {
  const termMap = new Map<string, Set<string>>();
  const entries = new Map<string, IndexEntry>();
  const now = new Date().toISOString();
  const fileIds = new Set<string>();

  for (const doc of documents) {
    fileIds.add(doc.fileId);
    for (const chunk of doc.chunks) {
      const entry: IndexEntry = {
        id: chunk.chunkId,
        fileId: doc.fileId,
        fileName: doc.fileName,
        relativePath: doc.relativePath,
        chunkIndex: chunk.chunkIndex,
        text: chunk.text,
        wordCount: chunk.wordCount,
        indexedAt: now,
      };
      entries.set(chunk.chunkId, entry);

      // Build inverted index
      const tokens = tokenize(chunk.text);
      for (const token of tokens) {
        if (!termMap.has(token)) {
          termMap.set(token, new Set());
        }
        termMap.get(token)!.add(chunk.chunkId);
      }
    }
  }

  _index = {
    termMap,
    entries,
    indexedAt: now,
    totalEntries: entries.size,
    totalFiles: fileIds.size,
  };

  return _index;
}

export function getIndex(): InvertedIndex | null {
  return _index;
}

export function getIndexStats(): { totalEntries: number; totalFiles: number; indexedAt: string } | null {
  if (!_index) return null;
  return {
    totalEntries: _index.totalEntries,
    totalFiles: _index.totalFiles,
    indexedAt: _index.indexedAt,
  };
}

// ─── Search ───────────────────────────────────────────────────────────────────

export function searchIndex(query: string, limit = 20): SearchResult[] {
  if (!_index) return [];

  const queryTokens = tokenize(query);
  if (queryTokens.length === 0) return [];

  // Score each entry by how many query terms it matches
  const scores = new Map<string, { score: number; matched: string[] }>();

  for (const token of queryTokens) {
    // Exact match
    const exactMatches = _index.termMap.get(token);
    if (exactMatches) {
      for (const entryId of exactMatches) {
        const current = scores.get(entryId) ?? { score: 0, matched: [] };
        current.score += 2; // exact match weight
        if (!current.matched.includes(token)) current.matched.push(token);
        scores.set(entryId, current);
      }
    }

    // Prefix match (partial)
    for (const [term, entryIds] of _index.termMap) {
      if (term !== token && term.startsWith(token)) {
        for (const entryId of entryIds) {
          const current = scores.get(entryId) ?? { score: 0, matched: [] };
          current.score += 1; // prefix match weight
          if (!current.matched.includes(token)) current.matched.push(token);
          scores.set(entryId, current);
        }
      }
    }
  }

  // Sort by score descending
  const sorted = Array.from(scores.entries())
    .sort((a, b) => b[1].score - a[1].score)
    .slice(0, limit);

  return sorted.map(([entryId, { score, matched }]) => {
    const entry = _index!.entries.get(entryId)!;
    const snippet = buildSnippet(entry.text, queryTokens);
    return {
      id: entryId,
      fileId: entry.fileId,
      fileName: entry.fileName,
      relativePath: entry.relativePath,
      chunkIndex: entry.chunkIndex,
      snippet,
      score,
      matchedTerms: matched,
    };
  });
}

function buildSnippet(text: string, queryTokens: string[], maxLength = 300): string {
  const lower = text.toLowerCase();
  let bestPos = 0;
  let bestScore = 0;

  // Find the position with the most query term hits
  for (let i = 0; i < lower.length - 50; i += 20) {
    const window = lower.slice(i, i + 200);
    let score = 0;
    for (const token of queryTokens) {
      if (window.includes(token)) score++;
    }
    if (score > bestScore) {
      bestScore = score;
      bestPos = i;
    }
  }

  const start = Math.max(0, bestPos - 20);
  const end = Math.min(text.length, start + maxLength);
  let snippet = text.slice(start, end).trim();
  if (start > 0) snippet = '…' + snippet;
  if (end < text.length) snippet = snippet + '…';
  return snippet;
}

// ─── Index Path Info ──────────────────────────────────────────────────────────

export function getIndexPath(): string {
  return `${INDEXES_DIR}\\legal.db`;
}
