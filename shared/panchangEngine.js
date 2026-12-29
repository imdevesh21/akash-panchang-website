import * as Astronomy from 'astronomy-engine';

// Panchang convention: positions are taken at the stated clock instant with no ΔT (TT = UT), as in the printed Hindu ephemerides.
if (typeof Astronomy.SetDeltaTFunction === 'function') {
  Astronomy.SetDeltaTFunction(() => 0);
}

export const IST = 5.5 * 3600e3;
export const DAY = 86400e3;
const norm = (x) => ((x % 360) + 360) % 360;
const sdiff = (d) => {
  const v = norm(d);
  return v > 180 ? v - 360 : v;
};

export const names = {
  vaar: ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'],
  tithi: ['प्रतिपदा', 'द्वितीया', 'तृतीया', 'चतुर्थी', 'पञ्चमी', 'षष्ठी', 'सप्तमी', 'अष्टमी', 'नवमी', 'दशमी', 'एकादशी', 'द्वादशी', 'त्रयोदशी', 'चतुर्दशी'],
  nak: ['अश्विनी', 'भरणी', 'कृत्तिका', 'रोहिणी', 'मृगशिरा', 'आर्द्रा', 'पुनर्वसु', 'पुष्य', 'आश्लेषा', 'मघा', 'पूर्वाफाल्गुनी', 'उत्तराफाल्गुनी', 'हस्त', 'चित्रा', 'स्वाति', 'विशाखा', 'अनुराधा', 'ज्येष्ठा', 'मूल', 'पूर्वाषाढ़ा', 'उत्तराषाढ़ा', 'श्रवण', 'धनिष्ठा', 'शतभिषा', 'पूर्वाभाद्रपद', 'उत्तराभाद्रपद', 'रेवती'],
  yoga: ['विष्कुम्भ', 'प्रीति', 'आयुष्मान्', 'सौभाग्य', 'शोभन', 'अतिगण्ड', 'सुकर्मा', 'धृति', 'शूल', 'गण्ड', 'वृद्धि', 'ध्रुव', 'व्याघात', 'हर्षण', 'वज्र', 'सिद्धि', 'व्यतीपात', 'वरीयान्', 'परिघ', 'शिव', 'सिद्ध', 'साध्य', 'शुभ', 'शुक्ल', 'ब्रह्म', 'ऐन्द्र', 'वैधृति'],
  charaKarana: ['बव', 'बालव', 'कौलव', 'तैतिल', 'गर', 'वणिज', 'विष्टि (भद्रा)'],
  fixedKarana: ['शकुनि', 'चतुष्पाद', 'नाग'],
  rashi: ['मेष', 'वृषभ', 'मिथुन', 'कर्क', 'सिंह', 'कन्या', 'तुला', 'वृश्चिक', 'धनु', 'मकर', 'कुम्भ', 'मीन'],
  ritu: ['वसन्त', 'ग्रीष्म', 'वर्षा', 'शरद्', 'हेमन्त', 'शिशिर'],
  solarMonth: ['मधु', 'माधव', 'शुक्र', 'शुचि', 'नभस्', 'नभस्य', 'इष', 'ऊर्ज', 'सहस्', 'सहस्य', 'तपस्', 'तपस्य'],
  lunarMonth: ['चैत्र', 'वैशाख', 'ज्येष्ठ', 'आषाढ़', 'श्रावण', 'भाद्रपद', 'आश्विन', 'कार्तिक', 'मार्गशीर्ष', 'पौष', 'माघ', 'फाल्गुन'],
  rahuPart: [8, 2, 7, 5, 6, 4, 3],
};

export function lahiri(t) {
  const T = t.tt / 36525;
  return 23.857092 + 1.3969713 * T + 0.0003086 * T * T;
}

const sunTrop = (t) => Astronomy.SunPosition(t).elon;
const moonTrop = (t) => Astronomy.EclipticGeoMoon(t).lon;
const mk = (ms) => Astronomy.MakeTime(new Date(ms));
const T2ms = (t) => t.date.getTime();

export const NAKTABLE = [
  ['पूर्वाभाद्रपद', '15 40 14', 'α Pegasi', '353 51 48', '+19 24 15', '23 06 07', '+15 21 00'],
  ['उत्तराभाद्रपद', '10 43 23', 'γ Pegasi', '009 31 57', '+12 35 59', '00 14 38', '+15 19 58'],
  ['रेवती', '14 05 30', 'ζ Piscium', '020 15 17', '-00 12 46', '01 15 08', '+07 43 04'],
  ['अश्विनी', '14 14 00', 'β Arietis', '034 20 42', '+08 29 15', '01 56 08', '+20 56 18'],
  ['भरणी', '11 47 20', '41 Arietis', '048 34 37', '+10 27 05', '02 51 34', '+27 22 11'],
  ['कृत्तिका', '09 47 50', 'η Tauri', '060 21 53', '+04 03 12', '03 49 04', '+24 11 13'],
  ['रोहिणी', '13 55 02', 'α Tauri', '070 09 40', '-05 27 54', '04 37 27', '+16 33 47'],
  ['मृगशीर्ष', '05 02 53', 'λ Orionis', '084 04 38', '-13 21 54', '05 36 36', '+09 57 10'],
  ['आर्द्रा', '24 27 24', 'α Orionis', '089 07 29', '-16 01 20', '05 56 36', '+07 24 47'],
  ['पुनर्वसु', '15 30 39', 'β Geminorum', '113 34 48', '+06 41 09', '07 46 56', '+27 57 43'],
  ['पुष्य', '04 55 10', 'δ Cancri', '129 04 33', '+00 04 41', '08 46 11', '+18 03 26'],
  ['आश्लेषा', '16 11 10', 'α Cancri', '134 00 37', '-05 04 42', '08 59 56', '+11 45 20'],
  ['मघा', '11 29 26', 'α Leonis', '150 11 46', '+00 27 57', '10 09 47', '+11 50 18'],
  ['पूर्वाफाल्गुनी', '10 17 50', 'δ Leonis', '161 41 16', '+14 20 05', '11 15 31', '+20 22 47'],
  ['उत्तराफाल्गुनी', '21 50 05', 'β Leonis', '171 59 05', '+12 15 56', '11 50 25', '+14 25 30'],
  ['हस्त', '10 23 27', 'δ Corvi', '193 49 16', '-12 12 00', '12 31 14', '-16 39 51'],
  ['चित्रा', '00 23 31', 'α Virginis', '204 12 47', '-02 03 24', '13 26 36', '-11 18 02'],
  ['स्वाति', '20 50 57', 'α Bootis', '204 36 19', '+30 43 14', '14 16 53', '+19 02 46'],
  ['विशाखा', '17 29 20', 'α Librae', '225 23 56', '+00 21 32', '14 52 10', '-16 06 30'],
  ['अनुराधा', '07 11 28', 'δ Scorpii', '242 56 49', '-01 59 23', '16 01 56', '-22 41 54'],
  ['ज्येष्ठा', '14 49 25', 'α Scorpii', '250 08 19', '-04 34 26', '16 31 04', '-26 29 31'],
  ['मूल', '09 59 42', 'λ Scorpii', '264 57 49', '-13 47 35', '17 35 27', '-37 07 26'],
  ['पूर्वाषाढ़ा', '07 48 16', 'δ Sagittarii', '274 57 35', '-06 28 35', '18 22 44', '-29 48 59'],
  ['उत्तराषाढ़ा', '02 55 56', 'σ Sagittarii', '282 45 52', '-03 27 12', '18 56 57', '-26 15 46'],
  ['अभिजित्', '16 27 44', 'α Lyrae', '285 42 08', '+61 44 02', '18 37 52', '+38 48 39'],
  ['श्रवण', '14 33 39', 'α Aquilae', '302 09 39', '+29 18 12', '19 52 07', '+08 56 26'],
  ['धनिष्ठा', '25 14 08', 'β Delphini', '316 43 16', '+31 54 54', '20 38 50', '+14 41 22'],
  ['शतभिषक्', '11 54 32', 'λ Aquarii', '341 57 19', '-00 23 14', '22 54 02', '-07 26 07'],
];

export const NAK28 = (() => {
  const d = (s) => {
    const m = s.trim().match(/^([+-]?)(\d+)\s+(\d+)\s+(\d+)$/);
    const v = +m[2] + +m[3] / 60 + +m[4] / 3600;
    return m[1] === '-' ? -v : v;
  };
  const rows = NAKTABLE.map((r, i) => ({ serial: i + 1, name: r[0], star: r[2], lon: d(r[3]), lat: d(r[4]) }));
  const sorted = rows.slice().sort((x, y) => x.lon - y.lon);
  return {
    rows,
    names: sorted.map((x) => x.name),
    stars: sorted.map((x) => x.star),
    bounds: sorted.map((x) => x.lon),
    serial: sorted.map((x) => x.serial),
  };
})();

export function nak28Index(trop) {
  const b = NAK28.bounds;
  const t = norm(trop);
  for (let k = b.length - 1; k >= 0; k--) if (t >= b[k]) return k;
  return b.length - 1;
}

export function nak28Span(i) {
  const b = NAK28.bounds;
  return norm(b[(i + 1) % b.length] - b[i]);
}

const angles = {
  tithi: { f: (t) => norm(moonTrop(t) - sunTrop(t)), unit: 12 },
  karana: { f: (t) => norm(moonTrop(t) - sunTrop(t)), unit: 6 },
  nak: { f: (t) => norm(moonTrop(t) - lahiri(t)), unit: 360 / 27 },
  nak28: { f: (t) => norm(moonTrop(t)), bounds: true },
  yoga: { f: (t) => norm(moonTrop(t) + sunTrop(t) - 2 * lahiri(t)), unit: 360 / 27 },
};

function nextBoundary(kind, ms) {
  const a = angles[kind];
  const v0 = a.f(mk(ms));
  let target;
  if (a.bounds) {
    const bb = NAK28.bounds;
    target = bb[0];
    for (let q = 0; q < bb.length; q++) if (bb[q] > v0) { target = bb[q]; break; }
  } else {
    target = (Math.floor(v0 / a.unit) + 1) * a.unit;
  }
  const step = 5 * 60e3;
  let lo = ms;
  let hi = ms;
  for (let i = 0; i < 700; i++) {
    hi = lo + step;
    if (sdiff(a.f(mk(hi)) - target) >= 0 && sdiff(a.f(mk(lo)) - target) < 0) break;
    lo = hi;
  }
  for (let j = 0; j < 40; j++) {
    const mid = (lo + hi) / 2;
    if (sdiff(a.f(mk(mid)) - target) >= 0) hi = mid;
    else lo = mid;
  }
  return (lo + hi) / 2;
}

function segments(kind, fromMs, toMs) {
  const out = [];
  let t = fromMs;
  for (let g = 0; g < 8; g++) {
    const a = angles[kind];
    const idx = a.bounds ? nak28Index(a.f(mk(t))) : Math.floor(a.f(mk(t)) / a.unit);
    const end = nextBoundary(kind, t);
    out.push({ idx, endMs: end });
    if (end >= toMs) break;
    t = end + 1000;
  }
  return out;
}

function solveSun(target, lo, hi) {
  let l = lo;
  let h = hi;
  for (let i = 0; i < 50; i++) {
    const mid = (l + h) / 2;
    if (sdiff(sunTrop(mk(mid)) - target) < 0) l = mid;
    else h = mid;
  }
  return (l + h) / 2;
}

function newMoonAround(ms) {
  let prev = null;
  let t = ms - 32 * DAY;
  for (let i = 0; i < 4; i++) {
    const nm = Astronomy.SearchMoonPhase(0, new Date(t), 40);
    if (!nm || nm.date.getTime() > ms) break;
    prev = nm.date.getTime();
    t = prev + DAY;
  }
  const next = Astronomy.SearchMoonPhase(0, new Date(prev + DAY), 40).date.getTime();
  return { prev, next };
}

const civil = (ms) => {
  const d = new Date(ms + IST);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate(), wd: d.getUTCDay() };
};
const dayNum = (ms) => Math.floor((ms + IST) / DAY);

export function compute(y, m, d, lat, lon, elev = 0) {
  const obs = new Astronomy.Observer(lat, lon, elev);
  const midnight = Date.UTC(y, m, d, 0, 0, 0) - IST;
  const wd = new Date(Date.UTC(y, m, d)).getUTCDay();
  const r = Astronomy.SearchAltitude('Sun', obs, +1, mk(midnight), 1, 0);
  const s = Astronomy.SearchAltitude('Sun', obs, -1, mk(midnight), 1, 0);
  if (!r || !s) return null;
  const sunrise = T2ms(r);
  const sunset = T2ms(s);
  const nr = Astronomy.SearchAltitude('Sun', obs, +1, mk(sunrise + 3600e3), 1, 0);
  const nextSunrise = T2ms(nr);
  const moonrise = Astronomy.SearchRiseSet('Moon', obs, +1, mk(sunrise), 2);
  const moonset = Astronomy.SearchRiseSet('Moon', obs, -1, mk(sunrise), 2);

  const tSr = mk(sunrise);
  const sTrop = sunTrop(tSr);
  const mTrop = moonTrop(tSr);
  const ay = lahiri(tSr);
  const sSid = norm(sTrop - ay);
  const mSid = norm(mTrop - ay);

  const sEnd = sunTrop(mk(midnight + DAY - 1000));
  const boundary = Math.floor(sEnd / 30) * 30;
  const crossNow = solveSun(boundary, midnight - 33 * DAY, midnight + DAY);
  const nat = [];
  const crs = [];
  for (let q = 8; q >= 0; q--) {
    const est = crossNow - q * 30.4369 * DAY;
    const cq = q === 0 ? crossNow : solveSun(norm(boundary - q * 30), est - 5 * DAY, est + 5 * DAY);
    crs.push(cq);
    nat.push(dayNum(cq));
  }
  const st = [nat[0]];
  for (let q2 = 1; q2 < 9; q2++) st.push(Math.max(nat[q2], st[q2 - 1] + Math.max(30, Math.round((crs[q2] - crs[q2 - 1]) / DAY))));
  const todayN = dayNum(midnight);
  const curM = todayN < st[8] ? 7 : 8;
  const gate = todayN - st[curM] + 1;
  const sIdx = Math.floor(norm(boundary - (8 - curM) * 30 + 30) / 30);
  const cross = crs[curM];

  const a0 = sEnd >= 90 && sEnd < 270 ? 90 : 270;
  const a1 = a0 === 90 ? 270 : 90;
  const aS = midnight + DAY - (norm(sEnd - a0) / 0.9856) * DAY;
  const aE = midnight + DAY + (norm(a1 - sEnd) / 0.9856) * DAY;
  const ayanStart = solveSun(a0, aS - 5 * DAY, aS + 5 * DAY);
  const ayanEnd = solveSun(a1, aE - 5 * DAY, aE + 5 * DAY);
  const eps = 23.4392911 - 0.0130042 * (mk(sunrise).tt / 36525);
  const sDec = (Math.asin(Math.sin((eps * Math.PI) / 180) * Math.sin((sTrop * Math.PI) / 180)) * 180) / Math.PI;

  const nm = newMoonAround(sunrise);
  const sign1 = Math.floor(norm(sunTrop(mk(nm.prev))) / 30);
  const sign2 = Math.floor(norm(sunTrop(mk(nm.next))) / 30);
  const adhika = sign1 === sign2;
  const amanta = (sign1 + 1) % 12;

  const el = angles.tithi.f(tSr);
  const tIdx = Math.floor(el / 12);
  const krishna = tIdx >= 15;
  const purnimanta = krishna ? (amanta + 1) % 12 : amanta;

  const tithiSeg = segments('tithi', sunrise, nextSunrise);
  const nakSeg = segments('nak28', sunrise, nextSunrise);
  const yogaSeg = segments('yoga', sunrise, nextSunrise);
  const karSeg = segments('karana', sunrise, nextSunrise);

  const tithiName = (i) => {
    const n = i % 15;
    if (n === 14) return i === 14 ? 'पूर्णिमा' : 'अमावस्या';
    return names.tithi[n];
  };
  const karanaName = (k) => {
    if (k === 0) return 'किंस्तुघ्न';
    if (k >= 57) return names.fixedKarana[k - 57];
    return names.charaKarana[(k - 1) % 7];
  };

  const part = (sunset - sunrise) / 8;
  const rp = names.rahuPart[wd];
  const noon = (sunrise + sunset) / 2;

  return {
    date: { y, m, d, wd },
    lat,
    lon,
    sunrise,
    sunset,
    nextSunrise,
    moonrise: moonrise ? T2ms(moonrise) : null,
    moonset: moonset ? T2ms(moonset) : null,
    vaar: names.vaar[wd],
    sun: {
      trop: sTrop,
      sid: sSid,
      rashi: names.rashi[Math.floor(sSid / 30)],
      solarMonth: names.solarMonth[sIdx],
      ritu: names.ritu[Math.floor(sIdx / 2)],
      ayan: sEnd >= 90 && sEnd < 270 ? 'दक्षिणायन' : 'उत्तरायण',
      gola: sEnd >= 180 ? 'दक्षिण गोल' : 'उत्तर गोल',
      ayanInfo: {
        name: a0 === 90 ? 'दक्षिणायन' : 'उत्तरायण',
        next: a0 === 90 ? 'उत्तरायण' : 'दक्षिणायन',
        startName: a0 === 90 ? 'कर्क संक्रान्ति (ऋतुबद्ध 90°)' : 'मकर संक्रान्ति (ऋतुबद्ध 270°)',
        endName: a1 === 90 ? 'कर्क संक्रान्ति (ऋतुबद्ध 90°)' : 'मकर संक्रान्ति (ऋतुबद्ध 270°)',
        startMs: ayanStart,
        endMs: ayanEnd,
        dec: sDec,
        eps,
      },
      gate,
      monthStart: cross,
    },
    moon: { trop: mTrop, sid: mSid, rashi: names.rashi[Math.floor(mSid / 30)] },
    ayanamsa: ay,
    lunar: {
      purnimanta: names.lunarMonth[purnimanta],
      amanta: names.lunarMonth[amanta],
      adhika,
      paksha: krishna ? 'कृष्ण पक्ष' : 'शुक्ल पक्ष',
    },
    tithi: tithiSeg.map((g) => ({ num: g.idx + 1, name: tithiName(g.idx), paksha: g.idx >= 15 ? 'कृष्ण' : 'शुक्ल', endMs: g.endMs })),
    nakshatra: nakSeg.map((g) => ({ name: NAK28.names[g.idx], endMs: g.endMs })),
    yoga: yogaSeg.map((g) => ({ name: names.yoga[g.idx % 27], endMs: g.endMs })),
    karana: karSeg.map((g) => ({ name: karanaName(g.idx % 60), endMs: g.endMs })),
    rahu: { from: sunrise + (rp - 1) * part, to: sunrise + rp * part },
    abhijit: { from: noon - 24 * 60e3, to: noon + 24 * 60e3 },
  };
}

export function lunarAt(ms) {
  const t = mk(ms);
  const el = angles.tithi.f(t);
  const tn = Math.floor(el / 12) + 1;
  const nm = newMoonAround(ms);
  const s1 = Math.floor(norm(sunTrop(mk(nm.prev))) / 30);
  const s2 = Math.floor(norm(sunTrop(mk(nm.next))) / 30);
  const amanta = (s1 + 1) % 12;
  return { tithi: tn, amanta, purnimanta: tn > 15 ? (amanta + 1) % 12 : amanta, adhika: s1 === s2 };
}

const FEST = [
  ['नव संवत्सर · गुड़ी पड़वा', 0, 1, 'forenoon'],
  ['राम नवमी', 0, 9, 'noon'],
  ['हनुमान जयन्ती', 0, 15, 'sunrise'],
  ['अक्षय तृतीया', 1, 3, 'noon'],
  ['बुद्ध पूर्णिमा', 1, 15, 'pradosh'],
  ['जगन्नाथ रथ यात्रा', 3, 2, 'sunrise'],
  ['गुरु पूर्णिमा', 3, 15, 'noon'],
  ['नाग पंचमी', 4, 5, 'noon'],
  ['कृष्ण जन्माष्टमी', 5, 23, 'pradosh'],
  ['गणेश चतुर्थी', 5, 4, 'noon'],
  ['शारदीय नवरात्र आरम्भ', 6, 1, 'sunrise'],
  ['दुर्गा अष्टमी', 6, 8, 'sunrise'],
  ['विजयादशमी · दशहरा', 6, 10, 'aparahna'],
  ['शरद पूर्णिमा', 6, 15, 'pradosh'],
  ['धनतेरस', 7, 28, 'pradosh'],
  ['नरक चतुर्दशी', 7, 29, 'dawn'],
  ['दीपावली · लक्ष्मी पूजन', 7, 30, 'pradosh'],
  ['गोवर्धन पूजा', 7, 1, 'sunrise'],
  ['भाई दूज', 7, 2, 'aparahna', true],
  ['देवउठनी एकादशी', 7, 11, 'sunrise'],
  ['कार्तिक पूर्णिमा · देव दीपावली', 7, 15, 'pradosh'],
  ['महाशिवरात्रि', 11, 29, 'nishita'],
  ['होली (रंगवाली)', 0, 16, 'sunrise'],
];

function hmsIST(ms) {
  const x = new Date(ms + IST);
  const p = (n) => (n < 10 ? '0' + n : '' + n);
  return p(x.getUTCHours()) + ':' + p(x.getUTCMinutes());
}

export function festivals(r, lat, lon) {
  const L = r.sunset - r.sunrise;
  const out = [];
  const basis = {
    dawn: r.sunrise - 90 * 60e3,
    sunrise: r.sunrise,
    forenoon: r.sunrise + 0.2 * L,
    noon: r.sunrise + 0.5 * L,
    aparahna: r.sunrise + 0.7 * L,
    pradosh: r.sunset + 60 * 60e3,
    nishita: (r.sunset + r.nextSunrise) / 2,
  };
  const cache = {};
  const lun = (b) => cache[b] || (cache[b] = lunarAt(basis[b]));

  const w0 = r.sunset - DAY;
  const w1 = r.sunset;
  const sid = (ms) => norm(sunTrop(mk(ms)) - lahiri(mk(ms)));
  const a = Math.floor(sid(w0) / 30);
  const b = Math.floor(sid(w1) / 30);
  if (a !== b) out.push({ name: b === 9 ? 'मकर संक्रान्ति' : names.rashi[b] + ' संक्रान्ति', kind: 'पर्व' });

  const skipAdhika = lun('noon').adhika;
  const inside = (t) => {
    for (let i = 1; i < r.tithi.length; i++) {
      const g = r.tithi[i];
      if (g.num === t && g.endMs < r.nextSunrise) return lunarAt((r.tithi[i - 1].endMs + g.endMs) / 2);
    }
    return null;
  };
  const holds = (month, t, bs) => {
    const s = lun(bs);
    if (s.adhika) return false;
    if (s.purnimanta === month && s.tithi === t) return true;
    if (bs === 'sunrise') {
      const k = inside(t);
      return !!(k && !k.adhika && k.purnimanta === month);
    }
    return false;
  };

  if (!skipAdhika) {
    FEST.forEach((f) => {
      if (!holds(f[1], f[2], f[3])) return;
      if (f[4]) {
        const nx = lunarAt(basis[f[3]] + DAY);
        if (nx.purnimanta === f[1] && nx.tithi === f[2]) return;
      }
      out.push({ name: f[0], kind: 'पर्व' });
    });

    const hn = lunarAt(basis.sunrise + DAY);
    if (hn.purnimanta === 0 && hn.tithi === 16 && !hn.adhika) out.push({ name: 'होलिका दहन', kind: 'पर्व' });

    const vishti = (ms) => {
      const i = Math.floor(angles.karana.f(mk(ms)) / 6);
      return i >= 7 && i < 57 && (i - 1) % 7 === 6;
    };
    const ap = lun('aparahna');
    if (ap.purnimanta === 4 && ap.tithi === 15 && !vishti(basis.aparahna)) out.push({ name: 'रक्षा बन्धन', kind: 'पर्व' });
    else {
      const pa = lunarAt(basis.aparahna - DAY);
      const su = lun('sunrise');
      if (su.purnimanta === 4 && su.tithi === 15 && pa.purnimanta === 4 && pa.tithi === 15 && vishti(basis.aparahna - DAY)) {
        out.push({ name: 'रक्षा बन्धन', kind: 'पर्व' });
      }
    }

    const ek = lun('sunrise');
    const ekn = ek.tithi === 11 || ek.tithi === 26 ? ek.tithi : inside(11) ? 11 : inside(26) ? 26 : 0;
    if (ekn) out.push({ name: (ekn === 11 ? 'शुक्ल' : 'कृष्ण') + ' पक्ष एकादशी व्रत', kind: 'व्रत' });

    const pr = lun('pradosh');
    if (pr.tithi === 13 || pr.tithi === 28) out.push({ name: 'प्रदोष व्रत (' + (pr.tithi === 13 ? 'शुक्ल' : 'कृष्ण') + ')', kind: 'व्रत' });

    if (r.moonrise) {
      const mr = lunarAt(r.moonrise);
      if (mr.tithi === 19 && civil(r.moonrise).d === r.date.d) out.push({ name: 'संकष्टी चतुर्थी', kind: 'व्रत' });
    }
    if (lun('pradosh').tithi === 15 && !out.some((x) => /पूर्णिमा/.test(x.name))) out.push({ name: 'पूर्णिमा', kind: 'व्रत' });
    if (lun('aparahna').tithi === 30 && !out.some((x) => /दीपावली/.test(x.name))) out.push({ name: 'अमावस्या', kind: 'व्रत' });
  }

  try {
    const le = Astronomy.SearchLunarEclipse(new Date(r.sunrise - 2 * DAY));
    const lp = le.peak.date.getTime();
    if (lp >= r.sunrise - 6 * 3600e3 && lp < r.nextSunrise) {
      out.push({
        name: 'चन्द्र ग्रहण (' + ({ penumbral: 'उपछाया', partial: 'खण्ड', total: 'पूर्ण' }[le.kind] || le.kind) + '), मध्य ' + hmsIST(lp),
        kind: 'ग्रहण',
      });
    }
    const se = Astronomy.SearchLocalSolarEclipse(new Date(r.sunrise - 2 * DAY), new Astronomy.Observer(lat, lon, 0));
    const sp = se.peak.time.date.getTime();
    if (sp >= r.sunrise - 3600e3 && sp < r.nextSunrise && se.peak.altitude > 0) {
      out.push({ name: 'सूर्य ग्रहण (इस स्थान से दिखेगा), मध्य ' + hmsIST(sp), kind: 'ग्रहण' });
    }
  } catch (e) {}

  return out;
}

export function nakDetail(r) {
  const i = nak28Index(r.moon.trop);
  const nx = (i + 1) % NAK28.bounds.length;
  return {
    index: i,
    name: NAK28.names[i],
    star: NAK28.stars[i],
    span: nak28Span(i),
    start: NAK28.bounds[i],
    next: NAK28.names[nx],
    endMs: r.nakshatra[0].endMs,
  };
}

export const BODIES = [
  ['Sun', 'सूर्य'],
  ['Moon', 'चन्द्र'],
  ['Mercury', 'बुध'],
  ['Venus', 'शुक्र'],
  ['Mars', 'मंगल'],
  ['Jupiter', 'गुरु'],
  ['Saturn', 'शनि'],
];

export function sky(ms, lat, lon) {
  const obs = new Astronomy.Observer(lat, lon, 0);
  const t = mk(ms);
  const out = BODIES.map((b) => {
    const eq = Astronomy.Equator(b[0], t, obs, true, true);
    const hz = Astronomy.Horizon(t, obs, eq.ra, eq.dec, 'normal');
    return { id: b[0], name: b[1], alt: hz.altitude, az: hz.azimuth, ra: eq.ra, dec: eq.dec };
  });
  const el = norm(moonTrop(t) - sunTrop(t));
  const ill = Astronomy.Illumination('Moon', t);
  return { bodies: out, elong: el, fraction: ill.phase_fraction };
}

export function zodiac(ms) {
  const t = mk(ms);
  const ay = lahiri(t);
  const res = [];
  const rot = Astronomy.Rotation_EQJ_ECL();
  ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'].forEach((b, i) => {
    const v = Astronomy.GeoVector(b, t, true);
    const e = Astronomy.RotateVector(rot, v);
    const lonJ2000 = (Math.atan2(e.y, e.x) * 180) / Math.PI;
    res.push({ id: b, name: BODIES[i][1], sid: norm(lonJ2000 - 23.857092) });
  });
  const T = t.tt / 36525;
  const om = norm(125.0445479 - 1934.1362891 * T + 0.0020754 * T * T);
  res.push({ id: 'Rahu', name: 'राहु', sid: norm(om - ay) });
  res.push({ id: 'Ketu', name: 'केतु', sid: norm(om + 180 - ay) });
  return res;
}

export const ayanamsa = (ms) => lahiri(mk(ms));
export const moonLonAt = (ms) => moonTrop(mk(ms));
export { Astronomy };
