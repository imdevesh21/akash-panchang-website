import { NextResponse } from 'next/server';
import { SUBSCRIBERS_FILE, readJson, writeJson } from '../../../lib/serverStore.js';

export async function POST(req) {
  try {
    const body = await req.json();
    const { name = '', phone = '', city = '' } = body || {};
    const cleanPhone = String(phone).replace(/\s+/g, '');
    if (!/^\+?91?[6-9]\d{9}$/.test(cleanPhone)) {
      return NextResponse.json({ ok: false, error: 'Invalid Indian mobile number.' }, { status: 400 });
    }
    const normalized = cleanPhone.startsWith('+91') ? cleanPhone : '+91' + cleanPhone.slice(-10);
    const list = await readJson(SUBSCRIBERS_FILE, []);
    const existing = list.find((s) => s.phone === normalized);
    if (existing) {
      existing.name = String(name).trim() || existing.name;
      existing.city = String(city).trim() || existing.city;
      existing.updatedAt = new Date().toISOString();
    } else {
      list.push({
        name: String(name).trim(),
        phone: normalized,
        city: String(city).trim() || 'मुम्बई',
        createdAt: new Date().toISOString(),
        lastSent: null,
      });
    }
    await writeJson(SUBSCRIBERS_FILE, list);
    return NextResponse.json({ ok: true, wa: true, first: existing ? 'updated' : 'sent' });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}
