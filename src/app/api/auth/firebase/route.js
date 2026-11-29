import { NextResponse } from 'next/server';
import path from 'path';
import { DATA_DIR, SESSION_COOKIE, SUBSCRIBERS_FILE, readJson, signSession, writeJson } from '../../../../lib/serverStore.js';

export async function POST(req) {
  try {
    const { idToken, cityIndex = 0 } = await req.json();
    if (!idToken || typeof idToken !== 'string') {
      return NextResponse.json({ ok: false, error: 'Missing Firebase idToken.' }, { status: 400 });
    }

    const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ ok: false, error: 'Firebase API key not configured on server.' }, { status: 500 });
    }

    // Verify Firebase ID token via official Identity Toolkit lookup
    const verifyRes = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    });
    const verifyJson = await verifyRes.json();
    const fbUser = verifyJson?.users?.[0];
    if (!verifyRes.ok || !fbUser?.localId) {
      return NextResponse.json({ ok: false, error: 'Invalid or expired Firebase token.' }, { status: 401 });
    }

    const cities = await readJson(path.join(DATA_DIR, 'cities.json'), []);
    const idx = Math.max(0, Math.min(cities.length - 1, Number(cityIndex) || 0));
    const cityName = cities[idx]?.[0] || 'मुम्बई';

    const uid = fbUser.localId;
    const email = fbUser.email || '';
    const name = fbUser.displayName || (email ? email.split('@')[0] : 'भक्त');
    const photoURL = fbUser.photoUrl || '';

    const list = await readJson(SUBSCRIBERS_FILE, []);
    const existing = list.find((s) => s.uid === uid || (email && s.email === email));
    if (existing) {
      existing.uid = uid;
      existing.email = email || existing.email;
      existing.name = name || existing.name;
      existing.photoURL = photoURL || existing.photoURL;
      existing.city = cityName;
      existing.cityIndex = idx;
      existing.updatedAt = new Date().toISOString();
    } else {
      list.push({
        uid,
        email,
        name,
        photoURL,
        city: cityName,
        cityIndex: idx,
        createdAt: new Date().toISOString(),
        lastSent: null,
      });
    }
    await writeJson(SUBSCRIBERS_FILE, list);

    const user = {
      uid,
      email,
      name,
      photoURL,
      city: idx,
      cityName,
      provider: 'firebase',
    };

    const token = signSession({ uid, email, name, photoURL, city: idx, iat: Date.now() });
    const res = NextResponse.json({ ok: true, user });
    res.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 30,
    });
    return res;
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}
