import { NextResponse } from 'next/server';
import path from 'path';
import { DATA_DIR, readJson } from '../../../lib/serverStore.js';

export async function GET() {
  const mantras = await readJson(path.join(DATA_DIR, 'mantras.json'), []);
  return NextResponse.json({ ok: true, mantras });
}
