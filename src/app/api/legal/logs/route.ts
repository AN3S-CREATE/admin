/**
 * GET /api/legal/logs
 * Returns the operation log.
 */

import { NextResponse } from 'next/server';
import { getStore } from '@/lib/legal/store';
import type { ApiResponse, LogEntry } from '@/types/legal';

export async function GET() {
  const store = getStore();
  const response: ApiResponse<LogEntry[]> = {
    success: true,
    data: store.logs,
    timestamp: new Date().toISOString(),
  };
  return NextResponse.json(response);
}
