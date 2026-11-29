import { NextResponse } from 'next/server';
import path from 'path';
import { DATA_DIR, readJson } from '../../../lib/serverStore.js';

export async function GET() {
  const skydata = await readJson(path.join(DATA_DIR, 'skydata.json'), { stars: [], lines: [] });
  return NextResponse.json({ ok: true, skydata });
}
