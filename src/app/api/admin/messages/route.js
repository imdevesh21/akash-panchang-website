import { NextResponse } from 'next/server';
import { MESSAGES_FILE, isAdminAuthorized, readJson, writeJson } from '../../../../lib/serverStore.js';

export async function POST(req) {
  if (!isAdminAuthorized(req)) {
    return NextResponse.json({ ok: false, error: 'Unauthorized: invalid admin key' }, { status: 401 });
  }
  const body = await req.json();
  const { city, days } = body || {};
  if (!city || !Array.isArray(days)) {
    return NextResponse.json({ ok: false, error: 'city and days[] are required' }, { status: 400 });
  }
  const store = await readJson(MESSAGES_FILE, {});
  store[city] = days;
  await writeJson(MESSAGES_FILE, store);
  return NextResponse.json({ ok: true, city, days: days.length });
}
