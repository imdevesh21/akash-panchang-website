import { NextResponse } from 'next/server';
import path from 'path';
import * as P from '../../../../../shared/panchangEngine.js';
import { DATA_DIR, readJson } from '../../../../lib/serverStore.js';

export async function GET(req) {
  const mantras = await readJson(path.join(DATA_DIR, 'mantras.json'), []);
  const { searchParams } = new URL(req.url);
  const dateStr = searchParams.get('date') || new Date(Date.now() + P.IST).toISOString().slice(0, 10);
  const [y, m, d] = dateStr.split('-').map(Number);
  const n = Math.floor(Date.UTC(y, m - 1, d) / P.DAY);
  const mantra = mantras[((n % mantras.length) + mantras.length) % mantras.length] || null;
  return NextResponse.json({ ok: true, date: dateStr, mantra });
}
