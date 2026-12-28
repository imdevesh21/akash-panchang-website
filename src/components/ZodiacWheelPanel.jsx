'use client';
import React, { useRef, useEffect } from 'react';
import { Astronomy, NAK28, ayanamsa, nak28Index, names } from '../../shared/panchangEngine.js';
import { FCOL, FGL, FNM, deg, hm, n360 } from '../utils/format.js';

const FFONT = '"Noto Sans Devanagari", "Mukta", sans-serif';

function fitText(g, txt, maxW, fs) {
  g.font = `500 ${fs}px ${FFONT}`;
  const w = g.measureText(txt).width;
  if (w > maxW) {
    fs = Math.max(6.5, (fs * maxW) / w);
    g.font = `500 ${fs}px ${FFONT}`;
  }
}

export default function ZodiacWheelPanel({ ms, minutes, zodiacList, isActive, t }) {
  const wheelRef = useRef(null);

  const bodies = React.useMemo(() => {
    if (!zodiacList) return [];
    const tm = Astronomy.MakeTime(new Date(ms));
    const ay = ayanamsa(ms);
    return zodiacList.map((z) => {
      let lat = 0;
      if (z.id === 'Moon') lat = Astronomy.EclipticGeoMoon(tm).lat;
      else if (z.id !== 'Sun' && z.id !== 'Rahu' && z.id !== 'Ketu') {
        lat = Astronomy.Ecliptic(Astronomy.GeoVector(z.id, tm, true)).elat;
      }
      return { id: z.id, sid: n360(z.sid + ay), lat, nak: NAK28.names[nak28Index(n360(z.sid + ay))], ay };
    });
  }, [ms, zodiacList]);

  useEffect(() => {
    if (!bodies.length) return;
    const ay = bodies[0].ay;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    // Draw wheel
    const c = wheelRef.current;
    if (c) {
      const sz = Math.floor(c.getBoundingClientRect().width);
      if (sz >= 100) {
        c.width = sz * dpr;
        c.height = sz * dpr;
        const x = c.getContext('2d');
        x.setTransform(dpr, 0, 0, dpr, 0, 0);
        const M = Math.min(66, sz * 0.15);
        const cx = sz / 2;
        const cy = sz / 2;
        const R = sz / 2 - M;
        const rad = Math.PI / 180;
        const A0 = (d) => (d - 90) * rad;
        x.fillStyle = '#070B1C';
        x.fillRect(0, 0, sz, sz);
        const NB = NAK28.bounds;
        const NN = NAK28.names;
        const cur = nak28Index(n360(bodies[1].sid));

        const sector = (r0, r1, d0, d1, fill, stroke) => {
          x.beginPath();
          x.arc(cx, cy, r1, A0(d0), A0(d1));
          x.arc(cx, cy, r0, A0(d1), A0(d0), true);
          x.closePath();
          if (fill) { x.fillStyle = fill; x.fill(); }
          if (stroke) { x.strokeStyle = stroke; x.lineWidth = 1; x.stroke(); }
        };

        const RF = ['#1A2150', '#141A42'];
        for (let i = 0; i < 12; i++) {
          sector(R * 0.9, R, i * 30, i * 30 + 30, RF[i % 2], '#3A4688');
          const a = A0(i * 30 + 15);
          x.save();
          x.translate(cx + Math.cos(a) * R * 0.95, cy + Math.sin(a) * R * 0.95);
          x.fillStyle = '#FFD678';
          const lbl = t(names.rashi[i]);
          fitText(x, lbl, R * 0.13, Math.max(10, R * 0.065));
          x.textAlign = 'center';
          x.textBaseline = 'middle';
          x.fillText(lbl, 0, 0);
          x.restore();
        }

        const n = NB.length;
        const r0 = R * 0.5;
        const r1 = R * 0.9;
        for (let i = 0; i < n; i++) {
          const s0 = n360(NB[i]);
          const s1 = n360(NB[(i + 1) % n]);
          const sp = n360(s1 - s0);
          sector(r0, r1, s0, s0 + sp, i === cur ? 'rgba(255,201,51,.55)' : i % 2 ? '#101839' : '#18214D', '#5B69B5');
          const mid = s0 + sp / 2;
          const a2 = A0(mid);
          const rc = (r0 + r1) / 2;
          const lbl = t(NN[i]);
          x.save();
          x.translate(cx, cy);
          if (sp >= 4.2) {
            const flip = Math.cos(a2) < 0;
            x.rotate(flip ? a2 + Math.PI : a2);
            x.textAlign = 'center';
            x.textBaseline = 'middle';
            x.fillStyle = i === cur ? '#fff' : '#D6DCF5';
            fitText(x, lbl, r1 - r0 - 8, Math.max(9, R * 0.05));
            x.fillText(lbl, flip ? -rc : rc, 0);
          } else {
            x.strokeStyle = '#FFC933';
            x.lineWidth = 1;
            x.beginPath();
            x.moveTo(Math.cos(a2) * r1, Math.sin(a2) * r1);
            x.lineTo(Math.cos(a2) * (R + 6), Math.sin(a2) * (R + 6));
            x.stroke();
            const rt = Math.cos(a2) >= 0;
            const lx = Math.cos(a2) * (R + 8);
            let ly = Math.sin(a2) * (R + 8);
            x.fillStyle = '#FFD678';
            x.textBaseline = 'middle';
            x.textAlign = Math.abs(Math.cos(a2)) < 0.25 ? 'center' : rt ? 'left' : 'right';
            if (Math.abs(Math.cos(a2)) < 0.25) ly += Math.sin(a2) > 0 ? 8 : -8;
            fitText(x, lbl, M - 10 + (Math.abs(Math.cos(a2)) < 0.25 ? 40 : 0), Math.max(9, R * 0.05));
            x.fillText(lbl, lx, ly);
          }
          x.restore();
          x.fillStyle = '#FFC933';
          x.beginPath();
          x.arc(cx + Math.cos(A0(s0)) * r1, cy + Math.sin(A0(s0)) * r1, 2.4, 0, 6.2832);
          x.fill();
        }

        x.fillStyle = '#0A1030';
        x.beginPath();
        x.arc(cx, cy, r0 - 1, 0, 6.2832);
        x.fill();
        x.strokeStyle = '#26305E';
        x.stroke();

        const order = bodies.slice().sort((p, q) => p.sid - q.sid);
        const lastAt = [-99, -99, -99, -99];
        const lvl = {};
        order.forEach((b) => {
          let L = 0;
          while (L < 3 && Math.abs(b.sid - lastAt[L]) < 9) L++;
          lastAt[L] = b.sid;
          lvl[b.id] = L;
        });

        bodies.forEach((b) => {
          const rr = r0 - 14 - lvl[b.id] * 17;
          const a3 = A0(b.sid);
          const px = cx + Math.cos(a3) * rr;
          const py = cy + Math.sin(a3) * rr;
          x.strokeStyle = FCOL[b.id];
          x.lineWidth = 1;
          x.globalAlpha = 0.6;
          x.beginPath();
          x.moveTo(cx + Math.cos(a3) * r0, cy + Math.sin(a3) * r0);
          x.lineTo(px, py);
          x.stroke();
          x.globalAlpha = 1;
          x.fillStyle = FCOL[b.id];
          x.beginPath();
          x.arc(px, py, 9, 0, 6.2832);
          x.fill();
          x.fillStyle = '#0A1030';
          x.font = `700 10.5px ${FFONT}`;
          x.textAlign = 'center';
          x.textBaseline = 'middle';
          x.fillText(FGL[b.id], px, py + 0.5);
        });

        x.fillStyle = '#9AA4CC';
        x.font = `500 ${Math.max(10, R * 0.055)}px ${FFONT}`;
        x.textAlign = 'center';
        x.textBaseline = 'middle';
        x.fillText(t('चन्द्र नक्षत्र'), cx, cy - R * 0.07);
        x.fillStyle = '#fff';
        x.font = `600 ${Math.max(12, R * 0.07)}px ${FFONT}`;
        x.fillText(t(NN[cur]), cx, cy + R * 0.02);
        x.fillStyle = '#9AA4CC';
        x.font = `500 ${Math.max(10, R * 0.05)}px ${FFONT}`;
        x.fillText(`${hm(minutes)} IST`, cx, cy + R * 0.1);
      }
    }
  }, [bodies, minutes, isActive, t]);

  return (
    <section className="win wide" id="flatbox" aria-label={t('राशि चक्र और नक्षत्र')}>
      <header>
        <h2>{t('राशि चक्र और 28 नक्षत्र')}</h2>
      </header>
      <div className="flatgrid">
        <canvas ref={wheelRef} id="wheel" role="img" aria-label={t('राशि चक्र: 12 राशियाँ, 28 नक्षत्र और सभी ग्रह')} />
        <div id="flatlist">
          <table>
            <thead>
              <tr>
                <th>{t('ग्रह')}</th>
                <th>{t('राशि')}</th>
                <th>{t('नक्षत्र')}</th>
              </tr>
            </thead>
            <tbody>
              {bodies.map((b) => (
                <tr key={b.id}>
                  <td>
                    <i style={{ background: FCOL[b.id] }} />
                    {t(FNM[b.id])}
                  </td>
                  <td>
                    {t(names.rashi[Math.floor(b.sid / 30)])} {deg(b.sid % 30)}
                  </td>
                  <td>{t(b.nak)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <p className="note" style={{ marginTop: 10 }}>
        {t('ऋतुबद्ध भोगांश। बाहरी घेरे में 12 राशियाँ, उसके भीतर 28 नक्षत्र (हर नक्षत्र अपने योगतारा से अगले योगतारा तक), बीच में ग्रह। चन्द्र वाला नक्षत्र चमकता है।')}
      </p>
    </section>
  );
}
