import { NextResponse } from 'next/server';
import path from 'path';
import { DATA_DIR, readJson } from '../../../lib/serverStore.js';

export async function GET() {
  const cities = await readJson(path.join(DATA_DIR, 'cities.json'), []);
  return NextResponse.json({ ok: true, cities });
}
