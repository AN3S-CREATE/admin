/**
 * GET /api/legal/report?format=excel|word|scan|extraction
 * Downloads a generated report.
 */

import { NextRequest, NextResponse } from 'next/server';
import { getStore } from '@/lib/legal/store';
import {
  generateExcelReport,
  generateWordReport,
  generateScanReport,
  generateExtractionAuditReport,
  getReportPath,
} from '@/lib/legal/reporter';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const format = searchParams.get('format') ?? 'word';
  const store = getStore();

  try {
    if (format === 'excel') {
      if (!store.auditReport) {
        return NextResponse.json({ success: false, error: 'No audit report available. Run full-check first.' }, { status: 400 });
      }
      const csv = generateExcelReport(store.auditReport);
      return new NextResponse(csv, {
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': `attachment; filename="audit_report.csv"`,
        },
      });
    }

    if (format === 'word') {
      if (!store.auditReport) {
        return NextResponse.json({ success: false, error: 'No audit report available. Run full-check first.' }, { status: 400 });
      }
      const md = generateWordReport(store.auditReport);
      return new NextResponse(md, {
        headers: {
          'Content-Type': 'text/markdown',
          'Content-Disposition': `attachment; filename="audit_report.md"`,
        },
      });
    }

    if (format === 'scan') {
      if (!store.scanSummary) {
        return NextResponse.json({ success: false, error: 'No scan data available. Run scan first.' }, { status: 400 });
      }
      const md = generateScanReport(store.scanSummary);
      return new NextResponse(md, {
        headers: {
          'Content-Type': 'text/markdown',
          'Content-Disposition': `attachment; filename="scan_report.md"`,
        },
      });
    }

    if (format === 'extraction') {
      if (!store.extractionAudit) {
        return NextResponse.json({ success: false, error: 'No extraction audit available. Run extract first.' }, { status: 400 });
      }
      const md = generateExtractionAuditReport(store.extractionAudit);
      return new NextResponse(md, {
        headers: {
          'Content-Type': 'text/markdown',
          'Content-Disposition': `attachment; filename="extraction_audit.md"`,
        },
      });
    }

    return NextResponse.json({ success: false, error: `Unknown format: ${format}` }, { status: 400 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
