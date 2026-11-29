import { NextResponse } from 'next/server';
import { isAdminAuthorized } from '../../../../lib/serverStore.js';

export async function GET(req) {
  if (!isAdminAuthorized(req)) {
    return NextResponse.json({ ok: false, error: 'Unauthorized: invalid admin key' }, { status: 401 });
  }
  const { searchParams } = new URL(req.url);
  const phone = String(searchParams.get('phone') || '').replace(/\D/g, '');
  const city = String(searchParams.get('city') || 'मुम्बई');
  if (!/^[6-9]\d{9}$/.test(phone)) {
    return NextResponse.json({ ok: false, error: 'Valid 10-digit phone required' }, { status: 400 });
  }
  return NextResponse.json({
    ok: true,
    simulated: true,
    phone: '+91' + phone,
    city,
    sentAt: new Date().toISOString(),
  });
}
