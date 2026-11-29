import { NextResponse } from 'next/server';
import path from 'path';
import { DATA_DIR, SESSION_COOKIE, SUBSCRIBERS_FILE, readJson, signSession, writeJson } from '../../../../lib/serverStore.js';

export async function POST(req) {
  try {
    const body = await req.json();
    const { name = '', phone = '', cityIndex = 0 } = body || {};
    const digits = String(phone).replace(/\D/g, '').slice(-10);
    if (!/^[6-9]\d{9}$/.test(digits)) {
      return NextResponse.json(
        { ok: false, error: 'कृपया सही 10 अंकों का मोबाइल नंबर लिखें (6, 7, 8 या 9 से शुरू)।' },
        { status: 400 }
      );
    }

    const cities = await readJson(path.join(DATA_DIR, 'cities.json'), []);
    const idx = Math.max(0, Math.min(cities.length - 1, Number(cityIndex) || 0));
    const cityName = cities[idx]?.[0] || 'मुम्बई';
    const normalized = `+91${digits}`;
    const cleanName = String(name).trim().slice(0, 40);

    const list = await readJson(SUBSCRIBERS_FILE, []);
    const existing = list.find((s) => s.phone === normalized);
    if (existing) {
      existing.name = cleanName || existing.name;
      existing.city = cityName;
      existing.cityIndex = idx;
      existing.updatedAt = new Date().toISOString();
    } else {
      list.push({
        name: cleanName,
        phone: normalized,
        city: cityName,
        cityIndex: idx,
        createdAt: new Date().toISOString(),
        lastSent: null,
      });
    }
    await writeJson(SUBSCRIBERS_FILE, list);

    const user = {
      name: cleanName,
      phone: digits,
      city: idx,
      cityName,
      synced: true,
      ts: Date.now(),
    };

    const token = signSession({ phone: digits, name: cleanName, city: idx, iat: Date.now() });
    const res = NextResponse.json({
      ok: true,
      wa: true,
      first: existing ? 'updated' : 'sent',
      user,
    });

    res.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 30,
    });
    return res;
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}
