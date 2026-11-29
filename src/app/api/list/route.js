import { NextResponse } from 'next/server';
import { SUBSCRIBERS_FILE, isAdminAuthorized, readJson } from '../../../lib/serverStore.js';

export async function GET(req) {
  if (!isAdminAuthorized(req)) {
    return NextResponse.json({ ok: false, error: 'Unauthorized: invalid admin key' }, { status: 401 });
  }
  const rows = await readJson(SUBSCRIBERS_FILE, []);
  const { searchParams } = new URL(req.url);
  if (searchParams.get('format') === 'csv') {
    const csv = ['phone,name,city,createdAt,lastSent']
      .concat(rows.map((r) => [r.phone, r.name || '', r.city || '', r.createdAt || '', r.lastSent || ''].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')))
      .join('\n');
    return new NextResponse(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="subscribers.csv"',
      },
    });
  }
  return NextResponse.json({ ok: true, count: rows.length, wa: true, rows });
}
