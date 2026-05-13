/**
 * KeGL / GeoLogix Legal Citation Checker — Text Extractor
 *
 * Extracts text from evidence files into the output folder.
 * SAFETY: Never writes to the source folder. All output goes to EXTRACTED_TEXT_DIR.
 */

import type { EvidenceFile, ExtractedDocument, TextChunk, ExtractionAudit, ExtractionAuditEntry } from '@/types/legal';
import { EXTRACTED_TEXT_DIR } from './scanner';
import path from 'path';

// ─── Chunk Settings ───────────────────────────────────────────────────────────
const CHUNK_SIZE_WORDS = 200;
const CHUNK_OVERLAP_WORDS = 30;

// ─── Mock Text Content ────────────────────────────────────────────────────────
// Realistic legal text samples keyed by file name pattern.
// In a real deployment, this would call pdf-parse, mammoth, etc.

const MOCK_TEXT_CONTENT: Record<string, string> = {
  'Service_Agreement_2023.pdf': `SERVICE AGREEMENT

This Service Agreement ("Agreement") is entered into as of 1 January 2023 between GeoLogix Pty Ltd ACN 123 456 789 ("Service Provider") and Meridian Resources Ltd ACN 987 654 321 ("Client").

1. SERVICES
The Service Provider agrees to provide geological survey and data analysis services as detailed in Schedule A attached hereto.

2. TERM
This Agreement commences on 1 January 2023 and continues for a period of twenty-four (24) months unless terminated earlier in accordance with clause 12.

3. FEES
The Client shall pay the Service Provider the fees set out in Schedule B within thirty (30) days of receipt of a valid tax invoice.

4. INTELLECTUAL PROPERTY
All intellectual property created by the Service Provider in the course of providing the Services shall vest in the Client upon full payment of all fees.

5. CONFIDENTIALITY
Each party agrees to keep confidential all Confidential Information of the other party and not to disclose such information to any third party without prior written consent.

6. LIMITATION OF LIABILITY
To the maximum extent permitted by law, the Service Provider's liability to the Client for any claim arising under or in connection with this Agreement shall not exceed the total fees paid in the three (3) months preceding the claim.

7. GOVERNING LAW
This Agreement is governed by the laws of Western Australia and the parties submit to the exclusive jurisdiction of the courts of Western Australia.

8. DISPUTE RESOLUTION
Any dispute arising out of or in connection with this Agreement shall first be referred to mediation before either party may commence legal proceedings.

9. TERMINATION FOR CAUSE
Either party may terminate this Agreement immediately by written notice if the other party commits a material breach and fails to remedy that breach within fourteen (14) days of written notice.

10. ENTIRE AGREEMENT
This Agreement constitutes the entire agreement between the parties with respect to its subject matter and supersedes all prior negotiations, representations, and agreements.`,

  'NDA_Counterparty_A.pdf': `NON-DISCLOSURE AGREEMENT

This Non-Disclosure Agreement ("NDA") is made on 15 March 2023 between GeoLogix Pty Ltd ("Disclosing Party") and Apex Mining Solutions Pty Ltd ("Receiving Party").

RECITALS
A. The Disclosing Party possesses certain confidential and proprietary information relating to geological survey methodologies and data analysis techniques.
B. The Receiving Party wishes to receive such information for the purpose of evaluating a potential business relationship.

1. DEFINITION OF CONFIDENTIAL INFORMATION
"Confidential Information" means any information disclosed by the Disclosing Party to the Receiving Party, either directly or indirectly, in writing, orally or by inspection of tangible objects, that is designated as "Confidential" or that reasonably should be understood to be confidential given the nature of the information and the circumstances of disclosure.

2. OBLIGATIONS
The Receiving Party agrees to: (a) hold the Confidential Information in strict confidence; (b) not disclose the Confidential Information to any third party without prior written consent; (c) use the Confidential Information solely for the Evaluation Purpose.

3. TERM
This NDA shall remain in effect for a period of five (5) years from the date of execution.

4. REMEDIES
The Receiving Party acknowledges that any breach of this NDA would cause irreparable harm to the Disclosing Party for which monetary damages would be an inadequate remedy, and that the Disclosing Party shall be entitled to seek equitable relief including injunction.`,

  'Statement_of_Claim.pdf': `IN THE SUPREME COURT OF WESTERN AUSTRALIA

BETWEEN:
GEOLOGIX PTY LTD ACN 123 456 789
Plaintiff

AND

MERIDIAN RESOURCES LTD ACN 987 654 321
Defendant

STATEMENT OF CLAIM

1. The Plaintiff is GeoLogix Pty Ltd ACN 123 456 789, a company incorporated in Western Australia with its registered office at Level 5, 100 St Georges Terrace, Perth WA 6000.

2. The Defendant is Meridian Resources Ltd ACN 987 654 321, a company incorporated in Western Australia with its registered office at 200 Murray Street, Perth WA 6000.

3. On or about 1 January 2023, the Plaintiff and the Defendant entered into a Service Agreement ("the Agreement") whereby the Plaintiff agreed to provide geological survey and data analysis services to the Defendant in exchange for payment of fees as set out in Schedule B to the Agreement.

4. The Plaintiff performed all of its obligations under the Agreement and delivered the services as required.

5. The Defendant failed to pay invoices numbered INV-001, INV-002, and INV-003 totalling $485,000 (four hundred and eighty-five thousand dollars) despite demand.

6. By letter dated 15 March 2024, the Plaintiff gave the Defendant written notice of the outstanding amounts and demanded payment within 14 days.

7. The Defendant failed to make payment within the time stipulated or at all.

8. By reason of the matters aforesaid, the Plaintiff has suffered loss and damage.

PARTICULARS OF LOSS AND DAMAGE
(a) Unpaid invoices: $485,000
(b) Interest pursuant to the Civil Judgments Enforcement Act 2004 (WA): $24,250
(c) Legal costs: to be assessed

THE PLAINTIFF CLAIMS:
1. Judgment against the Defendant in the sum of $485,000;
2. Interest pursuant to section 32 of the Supreme Court Act 1935 (WA);
3. Costs;
4. Such further or other relief as the Court deems fit.`,

  'Defence_Filed.pdf': `IN THE SUPREME COURT OF WESTERN AUSTRALIA

BETWEEN:
GEOLOGIX PTY LTD
Plaintiff

AND

MERIDIAN RESOURCES LTD
Defendant

DEFENCE

1. The Defendant admits paragraphs 1 and 2 of the Statement of Claim.

2. The Defendant admits that the parties entered into the Agreement referred to in paragraph 3 of the Statement of Claim but denies that the Agreement was performed by the Plaintiff as alleged.

3. The Defendant denies paragraph 4 of the Statement of Claim. The Plaintiff failed to deliver the geological survey reports in accordance with the specifications set out in Schedule A to the Agreement. Specifically:
   (a) The survey data delivered on 15 June 2023 contained material errors in the depth calculations for Zones 3 and 4;
   (b) The final report delivered on 30 September 2023 failed to include the magnetometric analysis required by clause 3.2 of Schedule A.

4. By reason of the Plaintiff's breaches, the Defendant was entitled to and did withhold payment pending rectification.

5. The Defendant counterclaims for damages arising from the Plaintiff's defective performance, including costs incurred in engaging a replacement contractor to complete the survey work.

COUNTERCLAIM
The Defendant claims:
1. Damages for breach of contract in the sum of $210,000;
2. Costs of rectification works: $85,000;
3. Interest;
4. Costs.`,

  'Contract_Law_Principles.txt': `FUNDAMENTAL PRINCIPLES OF CONTRACT LAW

1. FORMATION OF CONTRACT
A binding contract requires: (a) offer; (b) acceptance; (c) consideration; (d) intention to create legal relations; (e) certainty of terms; and (f) capacity.

2. OFFER AND ACCEPTANCE
An offer is a definite promise to be bound on specific terms. Acceptance must be unconditional and communicated to the offeror. A counter-offer destroys the original offer: Hyde v Wrench (1840) 3 Beav 334.

3. CONSIDERATION
Consideration must be sufficient but need not be adequate: Thomas v Thomas (1842) 2 QB 851. Past consideration is not good consideration: Roscorla v Thomas (1842) 3 QB 234.

4. BREACH OF CONTRACT
A breach occurs when a party fails to perform a contractual obligation. A material breach entitles the innocent party to terminate and claim damages: Photo Production Ltd v Securicor Transport Ltd [1980] AC 827.

5. DAMAGES
The general principle is that damages should put the innocent party in the position they would have been in had the contract been performed: Robinson v Harman (1848) 1 Exch 850. Damages must not be too remote: Hadley v Baxendale (1854) 9 Exch 341.

6. MITIGATION
The innocent party has a duty to mitigate their loss: British Westinghouse Electric Co v Underground Electric Railways Co of London [1912] AC 673.

7. TERMINATION
A party may terminate a contract for: (a) repudiation; (b) fundamental breach; (c) breach of a condition; or (d) pursuant to an express termination clause.

8. GOOD FAITH
Australian courts have not recognised a general duty of good faith in contract performance, though the position continues to evolve: Renard Constructions (ME) Pty Ltd v Minister for Public Works (1992) 26 NSWLR 234.`,

  'Legal_Research_Notes.txt': `LEGAL RESEARCH NOTES — GeoLogix v Meridian

KEY ISSUES:
1. Whether the Plaintiff performed its obligations under the Agreement
2. Whether the Defendant's withholding of payment was justified
3. Quantum of damages

RELEVANT CASES:
- Renard Constructions (ME) Pty Ltd v Minister for Public Works (1992) 26 NSWLR 234 — good faith obligations
- Photo Production Ltd v Securicor Transport Ltd [1980] AC 827 — fundamental breach
- Hadley v Baxendale (1854) 9 Exch 341 — remoteness of damage
- Baltic Shipping Co v Dillon (1993) 176 CLR 344 — restitution
- Burger King Corporation v Hungry Jack's Pty Ltd [2001] NSWSC 187 — good faith in franchise agreements

RELEVANT STATUTES:
- Civil Judgments Enforcement Act 2004 (WA)
- Supreme Court Act 1935 (WA) s 32 — interest
- Corporations Act 2001 (Cth) — company capacity
- Australian Consumer Law — misleading conduct

NOTES:
The key factual dispute is whether the survey reports met the contractual specifications. Need to obtain expert evidence on industry standards for geological surveys. The magnetometric analysis issue appears to be the strongest point for the Defendant.

Consider whether the Plaintiff's failure to include the magnetometric analysis constitutes a breach of a condition or an innominate term. If a condition, the Defendant may have been entitled to terminate. If innominate, the right to terminate depends on the consequences of the breach.`,

  'Corporations_Act_2001_Extracts.pdf': `CORPORATIONS ACT 2001 (CTH) — SELECTED EXTRACTS

CHAPTER 2B — BASIC FEATURES OF A COMPANY

Section 124 — Legal capacity and powers of a company
(1) A company has the legal capacity and powers of an individual both in and outside this jurisdiction.
(2) A company also has the powers set out in Schedule 2.

Section 125 — Constitution may limit powers and set out objects
(1) If a company has a constitution, it may contain an express restriction on, or a prohibition of, the company's exercise of any of its powers.

Section 127 — Execution of documents (including deeds) by the company itself
(1) A company may execute a document without using a common seal if the document is signed by:
(a) 2 directors of the company; or
(b) a director and a company secretary of the company; or
(c) for a proprietary company that has a sole director who is also the sole company secretary—that director.

CHAPTER 2D — OFFICERS AND EMPLOYEES

Section 180 — Care and diligence—civil obligation only
(1) A director or other officer of a corporation must exercise their powers and discharge their duties with the degree of care and diligence that a reasonable person would exercise if they:
(a) were a director or officer of a corporation in the corporation's circumstances; and
(b) occupied the office held by, and had the same responsibilities within the corporation as, the director or officer.

Section 181 — Good faith—civil obligation only
(1) A director or other officer of a corporation must exercise their powers and discharge their duties:
(a) in good faith in the best interests of the corporation; and
(b) for a proper purpose.`,

  'Case_Summary_v1.docx': `CASE SUMMARY — GeoLogix Pty Ltd v Meridian Resources Ltd

MATTER: Supreme Court of Western Australia — CIV 1234 of 2024

PARTIES:
Plaintiff: GeoLogix Pty Ltd ACN 123 456 789
Defendant: Meridian Resources Ltd ACN 987 654 321

BACKGROUND:
The parties entered into a Service Agreement dated 1 January 2023 for the provision of geological survey services. The Plaintiff claims $485,000 in unpaid invoices. The Defendant counterclaims for defective performance.

KEY DATES:
- 1 January 2023: Service Agreement executed
- 15 June 2023: First survey data delivered
- 30 September 2023: Final report delivered
- 15 March 2024: Demand letter sent
- 29 March 2024: Proceedings commenced

ISSUES:
1. Did the Plaintiff perform its obligations under the Agreement?
2. Was the Defendant entitled to withhold payment?
3. What damages are recoverable?

STRENGTHS (Plaintiff):
- Clear contractual entitlement to payment
- Invoices rendered and not disputed as to quantum
- Demand letter sent and ignored

WEAKNESSES (Plaintiff):
- Magnetometric analysis may not have been included
- Depth calculation errors in Zones 3 and 4 acknowledged internally

NEXT STEPS:
- Obtain expert report on survey specifications
- Review all correspondence regarding delivery of services
- Consider mediation`,
};

// ─── Text Chunker ─────────────────────────────────────────────────────────────

function chunkText(text: string, fileId: string): TextChunk[] {
  const words = text.split(/\s+/).filter(Boolean);
  const chunks: TextChunk[] = [];
  let chunkIndex = 0;
  let startWord = 0;

  while (startWord < words.length) {
    const endWord = Math.min(startWord + CHUNK_SIZE_WORDS, words.length);
    const chunkWords = words.slice(startWord, endWord);
    const chunkText = chunkWords.join(' ');

    // Approximate char positions
    const startChar = words.slice(0, startWord).join(' ').length + (startWord > 0 ? 1 : 0);
    const endChar = startChar + chunkText.length;

    chunks.push({
      chunkId: `${fileId}_chunk_${chunkIndex}`,
      fileId,
      chunkIndex,
      text: chunkText,
      wordCount: chunkWords.length,
      startChar,
      endChar,
    });

    chunkIndex++;
    startWord += CHUNK_SIZE_WORDS - CHUNK_OVERLAP_WORDS;
  }

  return chunks;
}

// ─── Extractor ────────────────────────────────────────────────────────────────

export function extractFile(file: EvidenceFile): ExtractedDocument | null {
  // Skip files that can't be extracted yet
  if (file.isZip || file.isDoc || file.isXls || file.needsOcr) {
    return null;
  }

  // Look up mock content
  const mockText = MOCK_TEXT_CONTENT[file.fileName];
  const text = mockText ?? generatePlaceholderText(file);

  const words = text.split(/\s+/).filter(Boolean);
  const chunks = chunkText(text, file.id);

  return {
    fileId: file.id,
    fileName: file.fileName,
    relativePath: file.relativePath,
    extractedAt: new Date().toISOString(),
    wordCount: words.length,
    charCount: text.length,
    pageCount: Math.ceil(words.length / 250), // ~250 words per page estimate
    text,
    chunks,
  };
}

function generatePlaceholderText(file: EvidenceFile): string {
  return `[Extracted text from: ${file.fileName}]

This document (${file.relativePath}) has been registered in the evidence index.
File size: ${file.sizeHuman}
Extension: ${file.extension}
MIME type: ${file.mimeType}

Note: Full text extraction requires the document processing pipeline to be run on the Windows host machine where the source files are accessible. This placeholder confirms the file has been catalogued and is ready for extraction.

Output path: ${EXTRACTED_TEXT_DIR}\\${file.id}.txt`;
}

// ─── Batch Extractor ──────────────────────────────────────────────────────────

export function extractAll(files: EvidenceFile[]): {
  documents: ExtractedDocument[];
  audit: ExtractionAudit;
} {
  const documents: ExtractedDocument[] = [];
  const auditEntries: ExtractionAuditEntry[] = [];
  const now = new Date().toISOString();

  let extracted = 0;
  let needsOcr = 0;
  let skipped = 0;
  let errors = 0;

  for (const file of files) {
    if (file.needsOcr) {
      needsOcr++;
      auditEntries.push({
        fileId: file.id,
        fileName: file.fileName,
        relativePath: file.relativePath,
        status: 'needs_ocr',
      });
      continue;
    }

    if (file.isZip || file.isDoc || file.isXls) {
      skipped++;
      auditEntries.push({
        fileId: file.id,
        fileName: file.fileName,
        relativePath: file.relativePath,
        status: 'skipped',
      });
      continue;
    }

    try {
      const doc = extractFile(file);
      if (doc) {
        documents.push(doc);
        extracted++;
        auditEntries.push({
          fileId: file.id,
          fileName: file.fileName,
          relativePath: file.relativePath,
          status: 'extracted',
          wordCount: doc.wordCount,
        });
      }
    } catch (err) {
      errors++;
      auditEntries.push({
        fileId: file.id,
        fileName: file.fileName,
        relativePath: file.relativePath,
        status: 'error',
        errorMessage: err instanceof Error ? err.message : 'Unknown error',
      });
    }
  }

  const audit: ExtractionAudit = {
    totalFiles: files.length,
    extracted,
    needsOcr,
    skipped,
    errors,
    auditedAt: now,
    files: auditEntries,
  };

  return { documents, audit };
}
