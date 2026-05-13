/**
 * KeGL / GeoLogix Legal Citation Checker — Citation Verifier
 *
 * Extracts legal claims from a draft document and verifies them against
 * the indexed evidence. Risk-scores each claim.
 *
 * SAFETY: Only marks a claim as verified if it is found in the approved
 * source folder and passes verification checks.
 */

import type {
  LegalClaim,
  VerificationResult,
  MatchedEvidence,
  AuditReport,
  RiskLevel,
} from '@/types/legal';
import { searchIndex } from './indexer';
export { SAMPLE_DRAFT_TEXT } from './constants';

// ─── Claim Extractors ─────────────────────────────────────────────────────────

// Patterns for detecting legal citations in text
const CITATION_PATTERNS = [
  // Case citations: Smith v Jones [2020] NSWCA 123
  /\b([A-Z][a-zA-Z\s]+)\s+v\s+([A-Z][a-zA-Z\s]+)\s+[\[(]\d{4}[\])]\s+[A-Z]+\s+\d+/g,
  // Statute references: Corporations Act 2001 (Cth) s 180
  /\b([A-Z][a-zA-Z\s]+Act\s+\d{4})\s*\([A-Za-z]+\)(?:\s+s\s+\d+[A-Z]?)?/g,
  // Section references: section 32 of the Supreme Court Act 1935 (WA)
  /\bsection\s+\d+[A-Z]?\s+of\s+the\s+[A-Z][a-zA-Z\s]+Act\s+\d{4}/gi,
  // Clause references: clause 12, clause 3.2
  /\bclause\s+\d+(?:\.\d+)?/gi,
];

const QUOTE_PATTERN = /"([^"]{20,500})"/g;

// ─── Claim Extractor ──────────────────────────────────────────────────────────

export function extractClaims(draftText: string, sourcePath: string): LegalClaim[] {
  const claims: LegalClaim[] = [];
  let claimIdx = 0;

  const makeId = () => `claim_${String(++claimIdx).padStart(4, '0')}`;

  // Extract case citations
  const casePattern = /\b([A-Z][a-zA-Z\s&']+)\s+v\s+([A-Z][a-zA-Z\s&']+)\s*[\[(](\d{4})[\])]\s*([A-Z]+\s+\d+)/g;
  let m: RegExpExecArray | null;
  while ((m = casePattern.exec(draftText)) !== null) {
    const rawText = m[0].trim();
    const context = draftText.slice(Math.max(0, m.index - 100), m.index + rawText.length + 100);
    claims.push({
      id: makeId(),
      type: 'case',
      rawText,
      normalizedText: rawText.replace(/\s+/g, ' ').trim(),
      sourceDocumentPath: sourcePath,
      context,
    });
  }

  // Extract statute references
  const statutePattern = /([A-Z][a-zA-Z\s]+Act\s+\d{4})\s*\(([A-Za-z]+)\)(?:\s+s(?:ection)?\s+(\d+[A-Z]?))?/g;
  while ((m = statutePattern.exec(draftText)) !== null) {
    const rawText = m[0].trim();
    const context = draftText.slice(Math.max(0, m.index - 100), m.index + rawText.length + 100);
    claims.push({
      id: makeId(),
      type: 'statute',
      rawText,
      normalizedText: rawText.replace(/\s+/g, ' ').trim(),
      sourceDocumentPath: sourcePath,
      context,
    });
  }

  // Extract quotes
  while ((m = QUOTE_PATTERN.exec(draftText)) !== null) {
    const rawText = m[1].trim();
    if (rawText.length < 20) continue;
    const context = draftText.slice(Math.max(0, m.index - 50), m.index + m[0].length + 50);
    claims.push({
      id: makeId(),
      type: 'quote',
      rawText,
      normalizedText: rawText.replace(/\s+/g, ' ').trim(),
      sourceDocumentPath: sourcePath,
      context,
    });
  }

  // Extract legal principles (common phrases)
  const principlePatterns = [
    /\b(duty to mitigate)\b/gi,
    /\b(remoteness of damage)\b/gi,
    /\b(fundamental breach)\b/gi,
    /\b(material breach)\b/gi,
    /\b(good faith)\b/gi,
    /\b(equitable relief)\b/gi,
    /\b(injunction)\b/gi,
    /\b(specific performance)\b/gi,
    /\b(unjust enrichment)\b/gi,
    /\b(promissory estoppel)\b/gi,
  ];

  for (const pattern of principlePatterns) {
    while ((m = pattern.exec(draftText)) !== null) {
      const rawText = m[0].trim();
      const context = draftText.slice(Math.max(0, m.index - 100), m.index + rawText.length + 100);
      // Avoid duplicates
      if (!claims.some((c) => c.normalizedText.toLowerCase() === rawText.toLowerCase())) {
        claims.push({
          id: makeId(),
          type: 'principle',
          rawText,
          normalizedText: rawText,
          sourceDocumentPath: sourcePath,
          context,
        });
      }
    }
  }

  return claims;
}

// ─── Risk Scorer ──────────────────────────────────────────────────────────────

function calculateRisk(
  claim: LegalClaim,
  matches: MatchedEvidence[]
): { riskLevel: RiskLevel; riskScore: number; notes: string } {
  if (matches.length === 0) {
    return {
      riskLevel: 'critical',
      riskScore: 95,
      notes: 'No supporting evidence found in the approved source folder. This claim cannot be verified.',
    };
  }

  const bestScore = Math.max(...matches.map((m) => m.matchScore));

  if (bestScore >= 80) {
    return {
      riskLevel: 'low',
      riskScore: 10,
      notes: `Strong match found in ${matches[0].fileName}. Claim appears well-supported.`,
    };
  } else if (bestScore >= 50) {
    return {
      riskLevel: 'medium',
      riskScore: 45,
      notes: `Partial match found in ${matches[0].fileName}. Manual review recommended.`,
    };
  } else if (bestScore >= 20) {
    return {
      riskLevel: 'high',
      riskScore: 75,
      notes: `Weak match only. Claim may be inaccurate or unsupported. Verify manually.`,
    };
  } else {
    return {
      riskLevel: 'critical',
      riskScore: 90,
      notes: `Very weak match. Claim is likely unsupported by available evidence.`,
    };
  }
}

// ─── Verifier ─────────────────────────────────────────────────────────────────

export function verifyClaim(claim: LegalClaim): VerificationResult {
  const searchQuery = claim.normalizedText.slice(0, 100);
  const searchResults = searchIndex(searchQuery, 5);

  const matchedEvidence: MatchedEvidence[] = searchResults.map((r) => ({
    fileId: r.fileId,
    fileName: r.fileName,
    relativePath: r.relativePath,
    snippet: r.snippet,
    matchScore: Math.min(100, r.score * 10),
    chunkIndex: r.chunkIndex,
  }));

  const { riskLevel, riskScore, notes } = calculateRisk(claim, matchedEvidence);

  let status: VerificationResult['status'];
  if (matchedEvidence.length === 0) {
    status = 'not_found';
  } else if (riskScore <= 20) {
    status = 'verified';
  } else if (riskScore <= 60) {
    status = 'partial';
  } else {
    status = 'unverified';
  }

  return {
    claimId: claim.id,
    claim,
    status,
    riskLevel,
    riskScore,
    matchedFiles: matchedEvidence,
    verifiedAt: new Date().toISOString(),
    notes,
  };
}

export function verifyDocument(
  draftText: string,
  draftPath: string
): AuditReport {
  const claims = extractClaims(draftText, draftPath);
  const results = claims.map(verifyClaim);

  const riskSummary: Record<RiskLevel, number> = {
    low: 0,
    medium: 0,
    high: 0,
    critical: 0,
  };

  let verifiedCount = 0;
  let partialCount = 0;
  let notFoundCount = 0;

  for (const r of results) {
    riskSummary[r.riskLevel]++;
    if (r.status === 'verified') verifiedCount++;
    else if (r.status === 'partial') partialCount++;
    else if (r.status === 'not_found') notFoundCount++;
  }

  const overallRiskScore =
    results.length > 0
      ? Math.round(results.reduce((sum, r) => sum + r.riskScore, 0) / results.length)
      : 0;

  return {
    id: `report_${Date.now()}`,
    generatedAt: new Date().toISOString(),
    draftDocumentPath: draftPath,
    totalClaims: claims.length,
    verifiedCount,
    partialCount,
    notFoundCount,
    riskSummary,
    overallRiskScore,
    results,
  };
}

// SAMPLE_DRAFT_TEXT is re-exported from constants.ts (see top of file)
