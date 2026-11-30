import { compute, festivals as getFestivals, IST } from '../../shared/panchangEngine.js';
import { MON, VAAR, pad } from './format.js';

function clockLabel(ms, baseDay) {
  const d = new Date(ms + IST);
  const h = d.getUTCHours();
  const m = d.getUTCMinutes();
  const part = h < 4 ? 'रात' : h < 12 ? 'सुबह' : h < 16 ? 'दोपहर' : h < 19 ? 'शाम' : 'रात';
  const h12 = h % 12 || 12;
  const same = d.getUTCDate() === baseDay.d && d.getUTCMonth() === baseDay.m;
  return `${same ? '' : `${d.getUTCDate()} ${MON[d.getUTCMonth()]} को `}${part} ${h12}:${pad(m)} बजे`;
}

function hmIST(ms) {
  const d = new Date(ms + IST);
  return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}

export function buildWhatsAppSandesh({ userName = '', city, mantras = [], y, m, d }) {
  if (!city || !mantras.length) return '';
  const now = new Date(Date.now() + IST);
  const yy = y ?? now.getUTCFullYear();
  const mm = m ?? now.getUTCMonth();
  const dd = d ?? now.getUTCDate();

  const r = compute(yy, mm, dd, city[1], city[2], 0);
  if (!r) return 'संदेश बनाने में समस्या आई।';

  const base = { m: mm, d: dd };
  const t0 = r.tithi[0];
  const t1 = r.tithi[1];
  const k0 = r.nakshatra[0];
  const k1 = r.nakshatra[1];
  const y0 = r.yoga[0];
  const c0 = r.karana[0];
  const fests = getFestivals(r, city[1], city[2]);

  const idx = Math.floor(Date.UTC(yy, mm, dd) / 86400000);
  const mt = mantras[((idx % mantras.length) + mantras.length) % mantras.length];
  const wd = new Date(Date.UTC(yy, mm, dd)).getUTCDay();

  const lines = [
    `🕉️ *॥ ॐ आकाश पंचांग ॥* 🕉️`,
    `━━━━━━━━━━━━━━━━━━━━`,
    `🙏 *नमस्ते${userName ? ` ${userName} जी` : ''}!*`,
    `📅 *${VAAR[wd]}, ${dd} ${MON[mm]} ${yy}*`,
    `📍 स्थान: *${city[0]}*`,
    ``,
    `🌙 *पंचांग के पाँच अंग*`,
    `• *तिथि:* ${t0.paksha} ${t0.name} _(${clockLabel(t0.endMs, base)} तक)_${t1 ? ` → ${t1.paksha} ${t1.name}` : ''}`,
    `• *नक्षत्र:* ${k0.name} _(${clockLabel(k0.endMs, base)} तक)_${k1 ? ` → ${k1.name}` : ''}`,
    `• *योग:* ${y0.name}  |  *करण:* ${c0.name}`,
    `• *मास:* ${r.lunar.purnimanta} _(पूर्णिमान्त)_ · ${r.sun.solarMonth} *गते ${r.sun.gate}*`,
    `• *ऋतु / अयन:* ${r.sun.ritu} · ${r.sun.ayan}`,
    ``,
    `☀️ *सूर्य व मुहूर्त (IST)*`,
    `• सूर्योदय: *${hmIST(r.sunrise)}*  |  सूर्यास्त: *${hmIST(r.sunset)}*`,
    `• ✨ अभिजित् मुहूर्त: *${hmIST(r.abhijit.from)} – ${hmIST(r.abhijit.to)}*`,
    `• ⚠️ राहु काल: *${hmIST(r.rahu.from)} – ${hmIST(r.rahu.to)}*`,
  ];

  if (fests.length) {
    lines.push(``, `🎉 *आज के विशेष पर्व / व्रत*`);
    fests.forEach((f) => lines.push(`• ${f.name} _(${f.kind})_`));
  }

  lines.push(
    ``,
    `📿 *आज का वेद मन्त्र — ${mt.name}*`,
    `_${mt.text.replace(/\n/g, '_\n_')}_`,
    ``,
    `💡 *भावार्थ:* ${mt.bhavarth || mt.bhav}`,
    `━━━━━━━━━━━━━━━━━━━━`,
    `✨ _जीवंत आकाश व पंचांग देखें:_`,
    `https://akash-panchang-website.vercel.app`,
    `🙏 *शुभ दिन! ॐ*`
  );

  return lines.join('\n');
}
