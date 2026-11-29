'use client';
import React from 'react';
import { Astronomy, NAK28, ayanamsa, names } from '../../shared/panchangEngine.js';
import { MCOL, clamp, deg, hm, n360 } from '../utils/format.js';

function eclLat(id, ms) {
  if (id === 'Sun' || id === 'Rahu' || id === 'Ketu') return 0;
  const tm = Astronomy.MakeTime(new Date(ms));
  return id === 'Moon' ? Astronomy.EclipticGeoMoon(tm).lat : Astronomy.Ecliptic(Astronomy.GeoVector(id, tm, true)).elat;
}

export default function EclipticMap2D({ ms, minutes, zodiacList, curNakIdx, t }) {
  if (!zodiacList) return null;
  const ay = ayanamsa(ms);
  const curNak = NAK28.names[curNakIdx];
  const W = 440, X0 = 10, DEG = (W - 20) / 60, LT = 26, LMAX = 36, LMIN = -18, SC = 2.1, PH = (LMAX - LMIN) * SC, NB = 84, H = LT + PH + NB;
  const bodies = zodiacList.map((z) => ({ id: z.id, name: z.name, lon: n360(z.sid), lat: eclLat(z.id, ms) }));
  const B = NAK28.bounds;
  const bands = B.map((b, i) => {
    const s = n360(b - ay);
    let e = n360(B[(i + 1) % B.length] - ay);
    if (e <= s) e += 360;
    return { name: NAK28.names[i], star: NAK28.stars[i], s, e, i };
  });
  const yFor = (lat) => LT + (LMAX - clamp(lat, LMIN, LMAX)) * SC;

  return (
    <section className="win wide" id="map2dwrap">
      <header>
        <h2>{t('2D चित्र: सभी ग्रह और 28 नक्षत्र')}</h2>
        <span className="note">{t(`चन्द्र नक्षत्र: ${curNak} · ${hm(minutes)} IST`)}</span>
      </header>
      <div className="map2d" id="map2d">
        {[0, 1, 2, 3, 4, 5].map((r) => {
          const a = r * 60;
          const b = a + 60;
          const X = (lon) => X0 + (lon - a) * DEG;
          const labels = [];

          const bandEls = [];
          bands.forEach((n) => {
            [0, -360, 360].forEach((sh) => {
              const s = n.s + sh;
              const e = n.e + sh;
              const lo = Math.max(s, a);
              const hi = Math.min(e, b);
              if (hi <= lo) return;
              const cur = n.name === curNak;
              bandEls.push(
                <g key={`${n.i}-${sh}`}>
                  <rect
                    x={X(lo).toFixed(1)}
                    y={LT}
                    width={((hi - lo) * DEG).toFixed(1)}
                    height={PH + NB}
                    fill={cur ? 'rgba(255,201,51,.22)' : n.i % 2 ? 'rgba(90,110,200,.10)' : 'rgba(255,255,255,.03)'}
                  />
                  <line x1={X(lo).toFixed(1)} x2={X(lo).toFixed(1)} y1={LT} y2={H} stroke="rgba(170,182,245,.35)" strokeWidth=".8" />
                </g>
              );
              labels.push({ x: X(lo), name: n.name, cur, true0: X(lo) });
            });
          });

          labels.sort((p, q) => p.x - q.x);
          let lastLbl = -99;
          const labelEls = labels.map((L, idx) => {
            const x = Math.max(L.x + 9, lastLbl + 13);
            lastLbl = x;
            return (
              <g key={idx}>
                {x - 9 > L.true0 + 1.5 && (
                  <line x1={L.true0.toFixed(1)} x2={(x - 3).toFixed(1)} y1={H - NB + 6} y2={H - NB + 6} stroke="rgba(170,182,245,.6)" strokeWidth=".6" />
                )}
                <text transform={`translate(${x.toFixed(1)} ${H - 4}) rotate(-90)`} fontSize="11" fill={L.cur ? '#FFF' : '#C9D2FF'} fontWeight={L.cur ? 700 : 500}>
                  {t(L.name)}
                </text>
              </g>
            );
          });

          const inRow = bodies.filter((p) => p.lon >= a && p.lon < b).sort((p, q) => p.lon - q.lon);
          let lastX = -99;
          let lv = 0;

          return (
            <svg key={r} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t(`निरयन भोगांश ${a}° से ${b}° तक ग्रह और नक्षत्र`)}>
              {bandEls}
              {[Math.floor(a / 30), Math.floor(a / 30) + 1].map((k) => {
                const xa = X(k * 30);
                const xb = X(k * 30 + 30);
                return (
                  <g key={k}>
                    <rect x={xa.toFixed(1)} y="2" width={(xb - xa).toFixed(1)} height={LT - 4} fill="rgba(255,201,51,.10)" stroke="rgba(255,201,51,.55)" strokeWidth=".8" />
                    <text x={((xa + xb) / 2).toFixed(1)} y="17" textAnchor="middle" fontSize="12" fill="#FFD678">
                      {t(names.rashi[k % 12])} {(k * 30) % 360}°
                    </text>
                  </g>
                );
              })}
              {[-10, 0, 10, 20, 30].map((la) => {
                const y = yFor(la);
                return (
                  <g key={la}>
                    <line
                      x1={X0}
                      x2={W - X0}
                      y1={y.toFixed(1)}
                      y2={y.toFixed(1)}
                      stroke={la === 0 ? 'rgba(255,201,51,.8)' : 'rgba(255,255,255,.12)'}
                      strokeWidth={la === 0 ? 1.4 : 0.6}
                      strokeDasharray={la === 0 ? undefined : '3 4'}
                    />
                    <text x={X0 + 2} y={(y - 2).toFixed(1)} fontSize="8" fill="#8E99C9">
                      {(la > 0 ? '+' : '') + la}°
                    </text>
                  </g>
                );
              })}
              {NAK28.rows.map((q) => {
                const lon = n360(q.lon - ay);
                if (lon < a || lon >= b) return null;
                const x = X(lon);
                const cl = q.lat > LMAX;
                const y = yFor(q.lat);
                const cur = q.name === curNak;
                const rt = x > W - 75;
                return (
                  <g key={q.serial}>
                    {cl ? (
                      <path d={`M${x.toFixed(1)} ${y - 4} l4 8 h-8 z`} fill={cur ? '#fff' : '#FFC933'} stroke={cur ? '#FFC933' : 'none'} />
                    ) : (
                      <circle cx={x.toFixed(1)} cy={y.toFixed(1)} r={cur ? 4.5 : 3} fill={cur ? '#fff' : '#FFC933'} stroke={cur ? '#FFC933' : 'none'} />
                    )}
                    <text x={(rt ? x - 5 : x + 5).toFixed(1)} y={(y + 3).toFixed(1)} textAnchor={rt ? 'end' : 'start'} fontSize="8" fill="#E6C77A">
                      {q.star}
                      {cl ? ` ↑${Math.round(q.lat)}°` : ''}
                    </text>
                  </g>
                );
              })}
              {labelEls}
              {inRow.map((p) => {
                const x = X(p.lon);
                const y = yFor(p.lat);
                const col = MCOL[p.id] || '#fff';
                const big = p.id === 'Sun' || p.id === 'Moon';
                lv = x - lastX < 34 ? lv + 1 : 0;
                lastX = x;
                const ly = y + (lv % 2 ? 22 + 11 * (lv >> 1) : -12 - 11 * (lv >> 1));
                const isNode = p.id === 'Rahu' || p.id === 'Ketu';
                return (
                  <g key={p.id}>
                    <line x1={x.toFixed(1)} x2={x.toFixed(1)} y1={y.toFixed(1)} y2={(ly + (lv % 2 ? -9 : 3)).toFixed(1)} stroke={col} strokeWidth=".7" opacity=".7" />
                    <circle cx={x.toFixed(1)} cy={y.toFixed(1)} r={big ? 6.5 : 5} fill={isNode ? '#1A1030' : col} stroke={isNode ? col : '#0A0F24'} strokeWidth="1.6">
                      <title>{`${t(p.name)} ${deg(p.lon % 30)} ${t(names.rashi[Math.floor(p.lon / 30)])}`}</title>
                    </circle>
                    <text x={x.toFixed(1)} y={ly.toFixed(1)} textAnchor="middle" fontSize="12" fontWeight="700" fill={col}>
                      {t(p.name)}
                    </text>
                  </g>
                );
              })}
            </svg>
          );
        })}
      </div>
      <p className="note">
        {t('हर चित्र निरयन भोगांश का 60° हिस्सा है (बाएँ से दाएँ)। पीली मोटी रेखा क्रान्तिवृत्त (शर 0°) है। रंगीन गोले ग्रह हैं, राहु-केतु खोखले गोले हैं। पीले बिन्दु हर नक्षत्र का योगतारा हैं (शर के अनुसार ऊपर-नीचे)। नक्षत्रों की पट्टियाँ योगतारा से अगले योगतारा तक हैं। चन्द्र जिस नक्षत्र में है, वह चमकता है। स्लाइडर से समय बदलने पर ग्रह खिसकते हैं।')}
      </p>
    </section>
  );
}
