import test from 'node:test';
import assert from 'node:assert/strict';
import { Astronomy, compute, IST, DAY, NAK28, nak28Index } from '../shared/panchangEngine.js';

const DELHI = { lat: 28.6139, lon: 77.209 };
const pad = (n) => String(n).padStart(2, '0');
const hmIST = (ms) => {
  const d = new Date(ms + IST);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
};

// F4: Equinox accuracy (2026, 2027, 2028)
test('F4: Spring equinoxes match reference IST times within 5 minutes', () => {
  const expected = [
    [2026, '2026-03-20T20:15:00+05:30'],
    [2027, '2027-03-21T01:54:00+05:30'],
    [2028, '2028-03-20T07:47:00+05:30'],
  ];
  for (const [year, iso] of expected) {
    const eq = Astronomy.Seasons(year).mar_equinox.date.getTime();
    const ref = Date.parse(iso);
    const diffMin = Math.abs(eq - ref) / 60000;
    assert.ok(diffMin <= 5, `Spring equinox ${year}: got ${hmIST(eq)}, expected ~${iso} (diff ${diffMin.toFixed(1)} min)`);
  }
});

// F3: Makara Sankranti (Sun enters tropical 270°)
test('F3: Sun enters Makara (270° ritubaddh) on 22 Dec 2026 ~02:21 IST', () => {
  const s = Astronomy.Seasons(2026).dec_solstice.date.getTime();
  const ref = Date.parse('2026-12-22T02:21:00+05:30');
  const diffMin = Math.abs(s - ref) / 60000;
  assert.ok(diffMin <= 5, `Dec solstice 2026: got ${hmIST(s)}, expected ~2026-12-22 02:21 IST (diff ${diffMin.toFixed(1)} min)`);
});

// F1 / F6: All 12 solar month starts (gate 1) match 2027-28 printed calendar
test('F1/F6: All 12 solar month starts match 2027-28 printed calendar (Delhi)', () => {
  const starts = [
    ['2027-02-20', 'मधु', 'फाल्गुन'],
    ['2027-03-22', 'माधव', 'चैत्र'],
    ['2027-04-21', 'शुक्र', 'वैशाख'],
    ['2027-05-22', 'शुचि', 'ज्येष्ठ'],
    ['2027-06-22', 'नभस्', 'आषाढ़'],
    ['2027-07-23', 'नभस्य', 'श्रावण'],
    ['2027-08-23', 'इष', 'भाद्रपद'],
    ['2027-09-23', 'ऊर्ज', 'आश्विन'],
    ['2027-10-23', 'सहस्', 'कार्तिक'],
    ['2027-11-22', 'सहस्य', 'मार्गशीर्ष'],
    ['2027-12-22', 'तपस्', 'पौष'],
    ['2028-01-21', 'तपस्य', 'माघ'],
  ];
  for (const [ds, expSolar, expLunar] of starts) {
    const [y, m, d] = ds.split('-').map(Number);
    const r = compute(y, m - 1, d, DELHI.lat, DELHI.lon, 0);
    assert.equal(r.sun.gate, 1, `${ds} should be gate 1, got ${r.sun.gate}`);
    assert.equal(r.sun.solarMonth, expSolar, `${ds} solar month mismatch`);
    assert.equal(r.lunar.amanta, expLunar, `${ds} lunar month (amanta) mismatch`);
  }
});

// F14: Learn panel ("Samjhen") invariants over 120 consecutive days
test('F14: Learn panel invariants hold across 120 consecutive days', () => {
  assert.equal(NAK28.names.length, 28, 'NAK28 must have 28 nakshatras');
  const start = Date.UTC(2027, 1, 20);
  for (let i = 0; i < 120; i++) {
    const dt = new Date(start + i * DAY);
    const r = compute(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate(), DELHI.lat, DELHI.lon, 0);
    const elong = (((r.moon.trop - r.sun.trop) % 360) + 360) % 360;
    const tNum = Math.floor(elong / 12) + 1;
    assert.equal(tNum, r.tithi[0].num, `Tithi angle mismatch on ${dt.toISOString().slice(0, 10)}`);
    const nkIdx = nak28Index(r.moon.trop);
    assert.equal(NAK28.names[nkIdx], r.nakshatra[0].name, `Nakshatra mismatch on ${dt.toISOString().slice(0, 10)}`);
  }
});
