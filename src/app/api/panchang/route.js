import { NextResponse } from 'next/server';
import path from 'path';
import * as P from '../../../../shared/panchangEngine.js';
import { DATA_DIR, readJson } from '../../../lib/serverStore.js';

export async function GET(req) {
  try {
    const cities = await readJson(path.join(DATA_DIR, 'cities.json'), []);
    const { searchParams } = new URL(req.url);
    const dateStr = searchParams.get('date') || new Date(Date.now() + P.IST).toISOString().slice(0, 10);
    const [y, m, d] = dateStr.split('-').map(Number);
    if (!y || !m || !d) {
      return NextResponse.json({ ok: false, error: 'Invalid date format. Use YYYY-MM-DD.' }, { status: 400 });
    }

    let lat = parseFloat(searchParams.get('lat') ?? '');
    let lon = parseFloat(searchParams.get('lon') ?? '');
    let cityName = searchParams.get('cityName') || '';

    if (Number.isNaN(lat) || Number.isNaN(lon)) {
      const idx = Math.max(0, Math.min(cities.length - 1, parseInt(searchParams.get('cityIndex') ?? '0', 10) || 0));
      const c = cities[idx] || ['मुम्बई', 19.076, 72.8777, 'महाराष्ट्र'];
      lat = c[1];
      lon = c[2];
      cityName = c[0];
    }

    const r = P.compute(y, m - 1, d, lat, lon, 0);
    if (!r) {
      return NextResponse.json({ ok: false, error: 'Could not compute panchang for this location/date.' }, { status: 422 });
    }

    const moonLon00 = P.moonLonAt(Date.UTC(y, m - 1, d, 0, 0, 0));
    const nk = P.nakDetail(r);
    const fest = P.festivals(r, lat, lon);

    return NextResponse.json({ ok: true, city: cityName, panchang: r, moonLon00, nakDetail: nk, festivals: fest });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}
