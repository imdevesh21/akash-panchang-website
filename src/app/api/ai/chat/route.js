import { NextResponse } from 'next/server';
import path from 'path';
import * as P from '../../../../../shared/panchangEngine.js';
import { DATA_DIR, readJson } from '../../../../lib/serverStore.js';

const pad = (n) => (n < 10 ? '0' + n : '' + n);
function fmtIST(ms) {
  const x = new Date(ms + P.IST);
  return `${pad(x.getUTCHours())}:${pad(x.getUTCMinutes())}`;
}
function fmtDateIST(ms) {
  const x = new Date(ms + P.IST);
  return `${x.getUTCFullYear()}-${pad(x.getUTCMonth() + 1)}-${pad(x.getUTCDate())}`;
}

function getUpcomingEvents(y, m, d, lat, lon, days = 45) {
  const events = [];
  const startMs = Date.UTC(y, m, d);
  for (let i = 0; i < days; i++) {
    const dt = new Date(startMs + i * P.DAY);
    const r = P.compute(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate(), lat, lon, 0);
    if (!r) continue;
    const fests = P.festivals(r, lat, lon);
    if (fests.length) {
      const ds = `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
      events.push({ date: ds, vaar: r.vaar, items: fests.map((f) => `${f.name} (${f.kind})`) });
    }
  }
  return events;
}

function buildLocalReply(q, ctx, lang) {
  const low = q.toLowerCase();
  const { r, skyData, festivals, mantra, upcoming, dateStr, cityName } = ctx;
  const actions = [];

  if (/राहु|rahu|अभिजित|abhijit|मुहूर्त|muhurat|shubh|शुभ/.test(low)) {
    actions.push({ type: 'slide', index: 1, label: lang === 'en' ? 'View Panchang' : 'पंचांग खोलें' });
    return {
      reply:
        lang === 'en'
          ? `For ${cityName} on ${dateStr}:\n• **Abhijit Muhurta (auspicious):** ${fmtIST(r.abhijit.from)} – ${fmtIST(r.abhijit.to)} IST\n• **Rahu Kaal (avoid new work):** ${fmtIST(r.rahu.from)} – ${fmtIST(r.rahu.to)} IST`
          : `${cityName} (${dateStr}) के लिए:\n• **अभिजित् मुहूर्त (शुभ):** ${fmtIST(r.abhijit.from)} से ${fmtIST(r.abhijit.to)} IST\n• **राहु काल:** ${fmtIST(r.rahu.from)} से ${fmtIST(r.rahu.to)} IST`,
      actions,
    };
  }

  if (/ग्रह|planet|sky|आकाश|दिख|visible|venus|शुक्र|jupiter|गुरु|mars|मंगल|saturn|शनि|moon|चन्द्र|sun|सूर्य/.test(low)) {
    const up = skyData.bodies.filter((b) => b.alt > 0);
    actions.push({ type: 'slide', index: 0, label: lang === 'en' ? 'Open Sky View' : 'आकाश दर्शन खोलें' });
    if (up.length) {
      const top = up.find((b) => b.id !== 'Sun') || up[0];
      actions.push({ type: 'center', bodyId: top.id, label: lang === 'en' ? `Center ${top.id}` : `${top.name} पर घुमाएँ` });
    }
    return {
      reply:
        up.length === 0
          ? lang === 'en'
            ? 'No major planets are currently above the horizon at this selected time.'
            : 'चुने हुए समय पर कोई प्रमुख ग्रह क्षितिज के ऊपर नहीं है।'
          : (lang === 'en' ? `Above the horizon right now in ${cityName}:\n` : `${cityName} में अभी क्षितिज के ऊपर:\n`) +
            up.map((b) => `• **${lang === 'en' ? b.id : b.name}**: ${b.alt.toFixed(1)}° altitude, ${b.az.toFixed(0)}° azimuth`).join('\n'),
      actions,
    };
  }

  if (/एकादशी|ekadashi|पूर्णिमा|purnima|अमावस्या|amavasya|पर्व|व्रत|festival|tyohar|त्योहार|ग्रहण|eclipse|अगला|next|upcoming/.test(low)) {
    actions.push({ type: 'slide', index: 4, label: lang === 'en' ? 'Festivals & Nakshatra' : 'पर्व और नक्षत्र' });
    if (upcoming.length) {
      actions.push({
        type: 'jumpDate',
        date: upcoming[0].date,
        label: lang === 'en' ? `Jump to ${upcoming[0].date}` : `${upcoming[0].date} पर जाएँ`,
      });
    }
    const list = upcoming.slice(0, 8).map((u) => `• **${u.date}** (${u.vaar}): ${u.items.join(', ')}`).join('\n');
    return {
      reply:
        (lang === 'en' ? 'Upcoming fasts, festivals & eclipses (next 45 days):\n' : 'आगामी व्रत, पर्व एवं ग्रहण (अगले 45 दिन):\n') +
        (list || (lang === 'en' ? 'None found in the next 45 days.' : 'अगले 45 दिनों में कोई विशेष पर्व नहीं मिला।')),
      actions,
    };
  }

  if (/मन्त्र|mantra|वेद|veda|भावार्थ|meaning/.test(low) && mantra) {
    actions.push({ type: 'slide', index: 5, label: lang === 'en' ? 'Open Today\'s Mantra' : 'आज का मन्त्र खोलें' });
    return {
      reply:
        lang === 'en'
          ? `**Today's Mantra (${mantra.name}):**\n${mantra.text}\n\n**Meaning:** ${mantra.bhav}`
          : `**आज का वेद मन्त्र (${mantra.name}):**\n${mantra.text}\n\n**सरल अर्थ:** ${mantra.bhav}`,
      actions,
    };
  }

  // Default: complete today's Panchang summary
  actions.push({ type: 'slide', index: 1, label: lang === 'en' ? '5 Limbs of Panchang' : 'पंचांग के पाँच अंग' });
  const t0 = r.tithi[0];
  const k0 = r.nakshatra[0];
  return {
    reply:
      lang === 'en'
        ? `**${cityName} · ${dateStr} (${r.vaar})**\n• **Tithi:** ${t0.paksha} ${t0.name} (until ${fmtIST(t0.endMs)})\n• **Nakshatra:** ${k0.name} (until ${fmtIST(k0.endMs)})\n• **Sunrise / Sunset:** ${fmtIST(r.sunrise)} / ${fmtIST(r.sunset)} IST\n• **Abhijit Muhurta:** ${fmtIST(r.abhijit.from)}–${fmtIST(r.abhijit.to)} | **Rahu Kaal:** ${fmtIST(r.rahu.from)}–${fmtIST(r.rahu.to)}`
        : `**${cityName} · ${dateStr} (${r.vaar})**\n• **तिथि:** ${t0.paksha} ${t0.name} (${fmtIST(t0.endMs)} तक)\n• **नक्षत्र:** ${k0.name} (${fmtIST(k0.endMs)} तक)\n• **सूर्योदय / सूर्यास्त:** ${fmtIST(r.sunrise)} / ${fmtIST(r.sunset)} IST\n• **अभिजित् मुहूर्त:** ${fmtIST(r.abhijit.from)}–${fmtIST(r.abhijit.to)} · **राहु काल:** ${fmtIST(r.rahu.from)}–${fmtIST(r.rahu.to)}` +
          (festivals.length ? `\n• **पर्व/व्रत:** ${festivals.map((f) => f.name).join(', ')}` : ''),
    actions,
  };
}

export async function POST(req) {
  try {
    const body = await req.json();
    const {
      message = '',
      history = [],
      date,
      cityIndex = 0,
      lat: rawLat,
      lon: rawLon,
      cityName: rawCityName,
      minutes = 720,
      lang = 'hi',
    } = body || {};

    if (!String(message).trim()) {
      return NextResponse.json({ ok: false, error: 'Message is required.' }, { status: 400 });
    }

    const cities = await readJson(path.join(DATA_DIR, 'cities.json'), []);
    const mantras = await readJson(path.join(DATA_DIR, 'mantras.json'), []);
    const dateStr = date || fmtDateIST(Date.now());
    const [y, m, d] = dateStr.split('-').map(Number);

    let lat = parseFloat(rawLat ?? '');
    let lon = parseFloat(rawLon ?? '');
    let cityName = rawCityName || '';
    if (Number.isNaN(lat) || Number.isNaN(lon)) {
      const c = cities[Math.max(0, Math.min(cities.length - 1, Number(cityIndex) || 0))] || ['मुम्बई', 19.076, 72.8777];
      lat = c[1];
      lon = c[2];
      cityName = c[0];
    }

    const r = P.compute(y, m - 1, d, lat, lon, 0);
    if (!r) return NextResponse.json({ ok: false, error: 'Panchang unavailable for this date/location.' }, { status: 422 });

    const ms = Date.UTC(y, m - 1, d) - P.IST + Number(minutes) * 60e3;
    const skyData = P.sky(ms, lat, lon);
    const festivals = P.festivals(r, lat, lon);
    const upcoming = getUpcomingEvents(y, m - 1, d, lat, lon, 45);
    const n = Math.floor(Date.UTC(y, m - 1, d) / P.DAY);
    const mantra = mantras[((n % mantras.length) + mantras.length) % mantras.length] || null;

    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey) {
      const groundedContext = {
        city: cityName,
        date: dateStr,
        selectedTimeIST: `${pad(Math.floor(minutes / 60))}:${pad(Math.floor(minutes % 60))}`,
        vaar: r.vaar,
        sunriseIST: fmtIST(r.sunrise),
        sunsetIST: fmtIST(r.sunset),
        tithi: r.tithi.map((x) => `${x.paksha} ${x.name} until ${fmtIST(x.endMs)}`),
        nakshatra: r.nakshatra.map((x) => `${x.name} until ${fmtIST(x.endMs)}`),
        yoga: r.yoga.map((x) => `${x.name} until ${fmtIST(x.endMs)}`),
        karana: r.karana.map((x) => `${x.name} until ${fmtIST(x.endMs)}`),
        solarMonth: `${r.sun.solarMonth} (Gate ${r.sun.gate}, ${r.sun.ritu} Ritu, ${r.sun.ayan})`,
        lunarMonth: `${r.lunar.purnimanta} (Purnimanta) / ${r.lunar.amanta} (Amanta)${r.lunar.adhika ? ' [Adhika]' : ''}`,
        rahuKaalIST: `${fmtIST(r.rahu.from)} - ${fmtIST(r.rahu.to)}`,
        abhijitMuhurtaIST: `${fmtIST(r.abhijit.from)} - ${fmtIST(r.abhijit.to)}`,
        todaysFestivals: festivals,
        upcomingFestivalsNext45Days: upcoming.slice(0, 15),
        skyBodiesAtSelectedTime: skyData.bodies.map((b) => ({
          id: b.id,
          name: b.name,
          altitudeDeg: +b.alt.toFixed(1),
          azimuthDeg: +b.az.toFixed(1),
          aboveHorizon: b.alt > 0,
        })),
        todaysMantra: mantra ? { name: mantra.name, text: mantra.text, bhav: mantra.bhav } : null,
      };

      const systemPrompt =
        `You are "आकाश सहायक" (Akash Sahayak), an expert Vedic Panchang, Arya Samaj, and Astronomy assistant for the Akash Panchang app. ` +
        `Answer ONLY using the grounded astronomical & Panchang data below (never guess tithis, times, or dates). ` +
        `Reply concisely in ${lang === 'en' ? 'English' : 'Hindi (Devanagari)'}. ` +
        `GROUNDED_DATA:\n${JSON.stringify(groundedContext)}`;

      const contents = [
        ...history.slice(-6).map((h) => ({
          role: h.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: String(h.content || '') }],
        })),
        { role: 'user', parts: [{ text: String(message) }] },
      ];

      try {
        const gRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: systemPrompt }] },
              contents,
              generationConfig: { temperature: 0.3, maxOutputTokens: 500 },
            }),
          }
        );
        const gJson = await gRes.json();
        const text = gJson?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (gRes.ok && text) {
          const localHints = buildLocalReply(message, { r, skyData, festivals, mantra, upcoming, dateStr, cityName }, lang);
          return NextResponse.json({ ok: true, reply: text.trim(), mode: 'gemini', actions: localHints.actions });
        }
      } catch {
        // Fall through to grounded local responder
      }
    }

    const local = buildLocalReply(message, { r, skyData, festivals, mantra, upcoming, dateStr, cityName }, lang);
    return NextResponse.json({ ok: true, reply: local.reply, mode: 'local', actions: local.actions });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}
