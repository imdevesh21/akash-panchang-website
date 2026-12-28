'use client';
import React, { useRef, useState, useEffect, useCallback } from 'react';
import { names } from '../../shared/panchangEngine.js';

const EPS = 23.4393;
const MON_HI = ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितम्बर', 'अक्टूबर', 'नवम्बर', 'दिसम्बर'];
const MON_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function dmx(x) {
  const v = ((x % 360) + 360) % 360;
  const d = Math.floor(v);
  const m = Math.floor((v - d) * 60);
  return `${d}° ${m < 10 ? '0' : ''}${m}′`;
}

export default function Ayana3DCard({ r, lang = 'hi', t }) {
  const isEn = lang === 'en';
  const todayLon = r?.sun?.trop ?? 270;
  const [lon, setLon] = useState(() => Math.round(todayLon) % 360);
  const [playing, setPlaying] = useState(false);
  const canvasRef = useRef(null);
  const yawRef = useRef(-0.5);
  const dragRef = useRef(null);
  const lonRef = useRef(lon);

  useEffect(() => {
    lonRef.current = lon;
  }, [lon]);

  useEffect(() => {
    setLon(Math.round(todayLon) % 360);
  }, [Math.round(todayLon)]);

  const draw = useCallback(
    (curLon) => {
      const c = canvasRef.current;
      if (!c) return;
      const cw = c.clientWidth;
      if (!cw) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const W = cw;
      const H = 310;
      if (c.width !== Math.round(W * dpr)) {
        c.width = Math.round(W * dpr);
        c.height = Math.round(H * dpr);
      }
      const x = c.getContext('2d');
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
      x.clearRect(0, 0, W, H);

      const yaw = yawRef.current;
      const P0 = (a, b, d) => {
        const cy = Math.cos(yaw);
        const sy = Math.sin(yaw);
        const xr = a * cy - b * sy;
        const yr = a * sy + b * cy;
        const ph = 0.62;
        const sc = Math.min(W / 300, H / 280) * 1.1;
        return [W / 2 + xr * sc, H * 0.52 - (yr * Math.sin(ph) + d * Math.cos(ph)) * sc, yr * Math.cos(ph) - d * Math.sin(ph), sc];
      };

      const LR = Math.round(curLon) % 360;
      const lam = (curLon * Math.PI) / 180;
      const R = 105;
      const e = (EPS * Math.PI) / 180;
      const ex = -R * Math.cos(lam);
      const ey = -R * Math.sin(lam);

      // Orbit disc
      x.beginPath();
      for (let i = 0; i <= 120; i++) {
        const p = P0(R * Math.cos((i * Math.PI) / 60), R * Math.sin((i * Math.PI) / 60), 0);
        if (i) x.lineTo(p[0], p[1]);
        else x.moveTo(p[0], p[1]);
      }
      x.fillStyle = 'rgba(80,100,200,.10)';
      x.fill();
      x.strokeStyle = 'rgba(143,168,255,.55)';
      x.lineWidth = 1.2;
      x.stroke();

      // 0° direction line
      const o = P0(0, 0, 0);
      const t0 = P0(R * 1.3, 0, 0);
      x.strokeStyle = '#7FD6A0';
      x.lineWidth = 1.4;
      x.setLineDash([5, 4]);
      x.beginPath();
      x.moveTo(o[0], o[1]);
      x.lineTo(t0[0], t0[1]);
      x.stroke();
      x.setLineDash([]);
      x.fillStyle = '#7FD6A0';
      x.font = '11px sans-serif';
      x.textAlign = 'center';
      x.fillText(isEn ? '0° direction (vernal equinox)' : '0° दिशा (वसन्त सम्पात)', Math.min(W - 75, Math.max(75, t0[0])), t0[1] - 9);

      // Four cardinal points
      const K = [
        [0, '0° · 20-21 मार्च', '0° · 20-21 Mar'],
        [90, '90° · 21 जून', '90° · 21 Jun'],
        [180, '180° · 23 सितम्बर', '180° · 23 Sep'],
        [270, '270° · 22 दिसम्बर', '270° · 22 Dec'],
      ];
      K.forEach((k) => {
        const a = (k[0] * Math.PI) / 180;
        const m = P0(-R * Math.cos(a), -R * Math.sin(a), 0);
        const on = Math.abs(((curLon - k[0] + 540) % 360) - 180) > 176;
        x.beginPath();
        x.arc(m[0], m[1], on ? 5 : 3.5, 0, 7);
        x.fillStyle = on ? '#FFC933' : '#8FA8FF';
        x.fill();
        const m2 = P0(-R * 1.3 * Math.cos(a), -R * 1.3 * Math.sin(a), 0);
        x.fillStyle = on ? '#FFC933' : '#AEB9E8';
        x.font = `${on ? 'bold ' : ''}10.5px sans-serif`;
        x.textAlign = 'center';
        x.fillText(isEn ? k[2] : k[1], Math.min(W - 52, Math.max(52, m2[0])), m2[1] + (k[0] === 270 ? -4 : 17));
      });

      // Sun
      const sp = P0(0, 0, 0);
      const sg = x.createRadialGradient(sp[0], sp[1], 2, sp[0], sp[1], 34);
      sg.addColorStop(0, 'rgba(255,230,140,1)');
      sg.addColorStop(0.35, 'rgba(255,170,40,.85)');
      sg.addColorStop(1, 'rgba(255,120,0,0)');
      x.fillStyle = sg;
      x.beginPath();
      x.arc(sp[0], sp[1], 34, 0, 7);
      x.fill();
      x.beginPath();
      x.arc(sp[0], sp[1], 13, 0, 7);
      x.fillStyle = '#FFE08A';
      x.fill();

      // Earth-Sun line + longitude arc
      const ep = P0(ex, ey, 0);
      x.strokeStyle = 'rgba(255,224,138,.7)';
      x.lineWidth = 1.2;
      x.beginPath();
      x.moveTo(ep[0], ep[1]);
      x.lineTo(sp[0], sp[1]);
      x.stroke();

      const ep0 = P0(ex + R * 0.9, ey, 0);
      x.strokeStyle = '#7FD6A0';
      x.setLineDash([4, 4]);
      x.beginPath();
      x.moveTo(ep[0], ep[1]);
      x.lineTo(ep0[0], ep0[1]);
      x.stroke();
      x.setLineDash([]);

      x.beginPath();
      for (let i = 0; i <= 40; i++) {
        const aa = (lam * i) / 40;
        const p = P0(ex + 34 * Math.cos(aa), ey + 34 * Math.sin(aa), 0);
        if (i) x.lineTo(p[0], p[1]);
        else x.moveTo(p[0], p[1]);
      }
      x.strokeStyle = '#FF9F5C';
      x.lineWidth = 2.2;
      x.stroke();
      x.fillStyle = '#FFB27A';
      x.font = 'bold 11px sans-serif';
      x.textAlign = 'right';
      x.fillText(`λ = ${LR}°`, Math.max(46, ep[0] - 24), ep[1] + 4);

      // Tilted Earth
      const ax = [0, Math.sin(e), Math.cos(e)];
      const N = P0(ex + ax[0] * 30, ey + ax[1] * 30, ax[2] * 30);
      const S2 = P0(ex - ax[0] * 30, ey - ax[1] * 30, -ax[2] * 30);
      x.strokeStyle = '#EAF2FF';
      x.lineWidth = 1.6;
      x.beginPath();
      x.moveTo(S2[0], S2[1]);
      x.lineTo(N[0], N[1]);
      x.stroke();

      const er = 13 * ep[3];
      const lx = sp[0] - ep[0];
      const ly = sp[1] - ep[1];
      const ll = Math.hypot(lx, ly) || 1;
      const eg = x.createRadialGradient(ep[0] + (lx / ll) * er * 0.45, ep[1] + (ly / ll) * er * 0.45, 1, ep[0], ep[1], er * 1.1);
      eg.addColorStop(0, '#9CC8FF');
      eg.addColorStop(0.55, '#2F6FD6');
      eg.addColorStop(1, '#0B1B4A');
      x.beginPath();
      x.arc(ep[0], ep[1], er, 0, 7);
      x.fillStyle = eg;
      x.fill();

      x.strokeStyle = 'rgba(255,255,255,.55)';
      x.lineWidth = 1;
      x.beginPath();
      for (let i = 0; i <= 40; i++) {
        const b2 = (i * Math.PI) / 20;
        const vx = Math.cos(b2);
        const vy = Math.sin(b2);
        const p = P0(ex + 13 * vx, ey + 13 * vy * Math.cos(e), 13 * -vy * Math.sin(e));
        if (i) x.lineTo(p[0], p[1]);
        else x.moveTo(p[0], p[1]);
      }
      x.stroke();
      x.fillStyle = '#EAF2FF';
      x.font = 'bold 10px sans-serif';
      x.textAlign = 'center';
      x.fillText(isEn ? 'N' : 'उ', N[0], N[1] - 4);
    },
    [isEn]
  );

  useEffect(() => {
    draw(lon);
  }, [lon, draw]);

  useEffect(() => {
    const onResize = () => draw(lonRef.current);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [draw]);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    const step = () => {
      setLon((prev) => (prev + 0.6) % 360);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const LR = Math.round(lon) % 360;
  const lam = (lon * Math.PI) / 180;
  const dec = (Math.asin(Math.sin((EPS * Math.PI) / 180) * Math.sin(lam)) * 180) / Math.PI;
  const ad = Math.abs(dec);
  let dd = Math.floor(ad);
  let mm = Math.round((ad - dd) * 60);
  if (mm === 60) {
    dd++;
    mm = 0;
  }
  const uttar = LR >= 270 || LR < 90;
  const ri = Math.floor(((LR + 30) % 360) / 60);
  const dn = Math.round((LR / 360) * 365.2422);
  const dt = new Date(Date.UTC(2026, 2, 20) + dn * 86400000);
  let off270 = todayLon - 270;
  if (off270 < -180) off270 += 360;

  return (
    <section className="win kd-ay3">
      <header>
        <h2>{isEn ? '3D view: how the Sun gets to 270°' : '3D दृश्य: सूर्य का 270° कैसे बनता है?'}</h2>
      </header>
      <canvas
        ref={canvasRef}
        className="a3c"
        height="310"
        aria-label="3D Earth orbit"
        onPointerDown={(e) => {
          dragRef.current = { x: e.clientX, yaw: yawRef.current };
          try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
        }}
        onPointerMove={(e) => {
          if (!dragRef.current) return;
          yawRef.current = dragRef.current.yaw + (e.clientX - dragRef.current.x) * 0.01;
          draw(lonRef.current);
        }}
        onPointerUp={() => { dragRef.current = null; }}
        onPointerCancel={() => { dragRef.current = null; }}
      />
      <div className="a3ctl">
        <label className="a3sl">
          {isEn ? "Sun's longitude" : 'सूर्य का भोगांश'} <b className="a3v">{LR}°</b>
          <input
            className="a3r"
            type="range"
            min="0"
            max="359"
            step="1"
            value={LR}
            onChange={(e) => { setPlaying(false); setLon(+e.target.value); }}
            aria-label="Sun longitude"
          />
        </label>
        <div className="a3b">
          {[0, 90, 180, 270].map((v) => (
            <button key={v} type="button" onClick={() => { setPlaying(false); setLon(v); }}>{v}°</button>
          ))}
          <button type="button" onClick={() => setPlaying((p) => !p)}>
            {playing ? '⏸ ' : '▶ '}{isEn ? (playing ? 'Pause' : 'Play') : (playing ? 'रोकें' : 'चलाएँ')}
          </button>
          <button type="button" onClick={() => { setPlaying(false); setLon(Math.round(todayLon) % 360); }}>
            {isEn ? 'Today' : 'आज'}
          </button>
        </div>
      </div>
      <p className="a3hint">{isEn ? 'Drag the picture to turn the view.' : 'घुमाने के लिए चित्र पर उँगली या माउस खींचें।'}</p>

      <div className="a3out">
        {isEn ? (
          <>Sun longitude <b>{LR}°</b> (about {dt.getUTCDate()} {MON_EN[dt.getUTCMonth()]}) · declination <b>{dd}°{String(mm).padStart(2, '0')}′ {dec >= 0 ? 'north' : 'south'}</b> · <b>{uttar ? 'Uttarayana' : 'Dakshinayana'}</b> · season {t(names.ritu[ri])}</>
        ) : (
          <>सूर्य का भोगांश <b>{LR}°</b> (लगभग {dt.getUTCDate()} {MON_HI[dt.getUTCMonth()]}) · क्रान्ति (झुकाव) <b>{dd}°{String(mm).padStart(2, '0')}′ {dec >= 0 ? 'उत्तर' : 'दक्षिण'}</b> · <b>{uttar ? 'उत्तरायण' : 'दक्षिणायन'}</b> · {names.ritu[ri]} ऋतु</>
        )}
      </div>

      <div className="a3g">
        <i style={{ left: `${(((dec + EPS) / (2 * EPS)) * 100).toFixed(1)}%` }} />
      </div>
      <div className="a3gl">
        <span>{isEn ? '−23°26′ (south)' : '−23°26′ (दक्षिण)'}</span>
        <span>{isEn ? '0° equator' : '0° भूमध्य रेखा'}</span>
        <span>{isEn ? '+23°26′ (north)' : '+23°26′ (उत्तर)'}</span>
      </div>

      {r?.sun && (
        <div className="a3why">
          <h4>{isEn ? 'How do we get 270°?' : '270° कैसे निकला?'}</h4>
          <ol>
            <li>{isEn ? <><b>Where does 0° start?</b> The point where the Sun&apos;s path (the ecliptic) crosses the equator going north is the vernal equinox. Longitude is counted from there (green line).</> : <><b>0° कहाँ से?</b> जिस बिन्दु पर सूर्य का मार्ग (क्रान्तिवृत्त) भूमध्य रेखा को उत्तर की ओर काटता है, उसे वसन्त सम्पात कहते हैं। भोगांश यहीं से गिना जाता है। (चित्र में हरी रेखा)</>}</li>
            <li>{isEn ? <><b>Four turning points:</b> 360° ÷ 4 = 90°. So 0° is spring equinox, 90° June solstice, 180° autumn equinox, 270° December solstice.</> : <><b>चार मोड़:</b> 360° ÷ 4 = 90°। इसलिए 0° वसन्त सम्पात, 90° कर्क संक्रान्ति, 180° शरद सम्पात, 270° मकर संक्रान्ति।</>}</li>
            <li>{isEn ? <><b>The tilted axis:</b> Earth&apos;s axis is tilted 23°26′ and keeps pointing the same way in space. Formula: declination = sin⁻¹(sin 23.44° × sin longitude).</> : <><b>झुका हुआ अक्ष:</b> पृथ्वी का अक्ष 23°26′ झुका है और अन्तरिक्ष में एक ही दिशा में रहता है। सूत्र: क्रान्ति = sin⁻¹(sin 23.44° × sin भोगांश)।</>}</li>
            <li>{isEn ? <><b>At 270°</b> sin 270° = −1, so declination = −23°26′: <b>Uttarayana</b> begins here. Today the Sun is at {dmx(todayLon)}, which is {dmx(Math.abs(off270))} from 270° (gate {r.sun.gate}).</> : <><b>270° पर</b> sin 270° = −1, इसलिए क्रान्ति = −23°26′: यहीं से <b>उत्तरायण</b> शुरू होता है। आज सूर्य {dmx(todayLon)} पर है, यानी 270° से {dmx(Math.abs(off270))} की दूरी पर (गते {r.sun.gate})।</>}</li>
          </ol>
        </div>
      )}
    </section>
  );
}
