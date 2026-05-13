/**
 * GET /api/legal/zip-inventory
 * Returns an inventory of all ZIP archives in the evidence folder.
 */

import { NextResponse } from 'next/server';
import { getStore, setScanResult, setZipInventory } from '@/lib/legal/store';
import { scanEvidenceFolder } from '@/lib/legal/scanner';
import type { ApiResponse, ZipInventory, ZipEntry } from '@/types/legal';

export async function GET() {
  let store = getStore();

  if (store.evidenceFiles.length === 0) {
    const { files, summary } = scanEvidenceFolder();
    setScanResult(files, summary);
    store = getStore();
  }

  const zipFiles = store.evidenceFiles.filter((f) => f.isZip);

  const zips: ZipEntry[] = zipFiles.map((f) => ({
    fileId: f.id,
    fileName: f.fileName,
    relativePath: f.relativePath,
    sizeBytes: f.sizeBytes,
    sizeHuman: f.sizeHuman,
    note: 'ZIP extraction deferred — awaiting approval to extract. Contents not yet inventoried.',
  }));

  const inventory: ZipInventory = {
    totalZips: zips.length,
    inventoriedAt: new Date().toISOString(),
    zips,
  };

  setZipInventory(inventory);

  const response: ApiResponse<ZipInventory> = {
    success: true,
    data: inventory,
    timestamp: new Date().toISOString(),
  };
  return NextResponse.json(response);
}
