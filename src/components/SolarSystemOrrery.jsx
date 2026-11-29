'use client';
import React, { useRef, useEffect, useState } from 'react';
import { Astronomy } from '../../shared/panchangEngine.js';

const B = [
  ['Mercury', 'बुध', '#C9C9C9', 87.97, 3],
  ['Venus', 'शुक्र', '#FFE3A0', 224.7, 4.5],
  ['Earth', 'पृथ्वी', '#6FB0FF', 365.25, 5],
  ['Mars', 'मंगल', '#FF7A5C', 687, 4],
  ['Jupiter', 'गुरु', '#F2C98A', 4332.6, 8],
  ['Saturn', 'शनि', '#E8D49A', 10759, 7],
];

const elo = (b, d) => Astronomy.Ecliptic(Astronomy.HelioVector(b, d)).vec;

export default function SolarSystemOrrery({ isActive, t }) {
  const cvRef = useRef(null);
  const outRef = useRef(null);
  const tipRef = useRef(null);
  const [play, setPlay] = useState(() =>
    typeof window !== 'undefined' ? !window.matchMedia('(prefers-reduced-motion: reduce)').matches : true
  );
  const [dir, setDir] = useState(1);
  const [speed, setSpeed] = useState(30);
  const [selInfo, setSelInfo] = useState(null);

  const stateRef = useRef({
    rot: -0.6,
    tilt: 0.55,
    zoom: 1.2,
    simMs: Date.now(),
    play,
    dir,
    speed,
    sel: -1,
    hover: -1,
    pos: [],
    last: 0,
    drag: null,
    orbits: null,
    W: 0,
    H: 0,
  });

  useEffect(() => {
    stateRef.current.play = play;
    stateRef.current.dir = dir;
    stateRef.current.speed = speed;
  }, [play, dir, speed]);

  useEffect(() => {
    const cv = cvRef.current;
    if (!cv) return;
    const cx = cv.getContext('2d');
    const st = stateRef.current;

    const mkOrbits = () => {
      const base = Astronomy.MakeTime(new Date(Date.now()));
      st.orbits = B.map((b) => {
        const pts = [];
        for (let i = 0; i <= 160; i++) {
          const v = elo(b[0], base.AddDays((b[3] * i) / 160));
          pts.push([Math.atan2(v.y, v.x), Math.sqrt(v.x * v.x + v.y * v.y)]);
        }
        return pts;
      });
    };

    const size = () => {
      const r = window.devicePixelRatio || 1;
      const w = cv.clientWidth;
      const h = cv.clientHeight;
      if (!w || !h) return;
      st.W = w;
      st.H = h;
      cv.width = w * r;
      cv.height = h * r;
      cx.setTransform(r, 0, 0, r, 0, 0);
    };

    const ro = window.ResizeObserver ? new ResizeObserver(size) : null;
    if (ro) ro.observe(cv);

    const proj = (a, d) => {
      const R = (Math.min(st.W, st.H) * 0.46 * st.zoom) / Math.sqrt(10);
      const r = R * Math.sqrt(d);
      const th = a + st.rot;
      return [st.W / 2 + r * Math.cos(th), st.H / 2 + r * Math.sin(th) * st.tilt];
    };

    const fmt = (ms) => {
      const d = new Date(ms);
      return `${d.getUTCDate()}/${d.getUTCMonth() + 1}/${d.getUTCFullYear()}`;
    };

    let rafId = 0;
    const loop = (now) => {
      if (isActive && !document.hidden) {
        if (!st.W) size();
        if (st.W) {
          if (!st.orbits) mkOrbits();
          const dt = st.last ? (now - st.last) / 1000 : 0;
          st.last = now;
          if (st.play) st.simMs += st.dir * st.speed * 86400000 * Math.min(dt, 0.1);
          const T = Astronomy.MakeTime(new Date(st.simMs));
          cx.clearRect(0, 0, st.W, st.H);

          const pu = 1 + 0.06 * Math.sin(now / 500);
          const g = cx.createRadialGradient(st.W / 2, st.H / 2, 0, st.W / 2, st.H / 2, 46 * pu);
          g.addColorStop(0, '#FFF6C8');
          g.addColorStop(0.25, 'rgba(255,200,60,.9)');
          g.addColorStop(1, 'rgba(255,150,30,0)');
          cx.fillStyle = g;
          cx.beginPath();
          cx.arc(st.W / 2, st.H / 2, 46 * pu, 0, 7);
          cx.fill();

          st.orbits.forEach((o, i) => {
            cx.beginPath();
            o.forEach((p, k) => {
              const q = proj(p[0], p[1]);
              if (k) cx.lineTo(q[0], q[1]);
              else cx.moveTo(q[0], q[1]);
            });
            cx.strokeStyle = i === st.sel ? 'rgba(255,201,51,.65)' : 'rgba(150,170,255,.22)';
            cx.lineWidth = i === st.sel ? 1.6 : 1;
            cx.stroke();
          });

          const items = [];
          let ev = null;
          B.forEach((b, i) => {
            const v = elo(b[0], T);
            const a = Math.atan2(v.y, v.x);
            const d = Math.sqrt(v.x * v.x + v.y * v.y);
            const p = proj(a, d);
            if (i === 2) ev = v;
            items.push({ i, p, z: Math.sin(a + st.rot), v });
          });
          st.pos = items;
          items.sort((a, b) => a.z - b.z);
          items.forEach((it) => {
            const b = B[it.i];
            const [x, y] = it.p;
            const rr = b[4] * (1 + 0.25 * it.z) * Math.min(1.4, Math.max(0.8, Math.min(st.W, st.H) / 520)) + (it.i === st.hover || it.i === st.sel ? 2 : 0);
            const gl = cx.createRadialGradient(x, y, 0, x, y, rr * 3);
            gl.addColorStop(0, b[2] + 'AA');
            gl.addColorStop(1, 'rgba(0,0,0,0)');
            cx.fillStyle = gl;
            cx.beginPath();
            cx.arc(x, y, rr * 3, 0, 7);
            cx.fill();
            if (it.i === 5) {
              cx.strokeStyle = 'rgba(232,212,154,.8)';
              cx.lineWidth = 1.5;
              cx.beginPath();
              cx.ellipse(x, y, rr * 2.1, rr * 0.8 + rr * 0.6 * st.tilt, -0.35, 0, 7);
              cx.stroke();
            }
            cx.fillStyle = b[2];
            cx.beginPath();
            cx.arc(x, y, rr, 0, 7);
            cx.fill();
            if (it.i === 2) {
              const ml = Astronomy.EclipticGeoMoon(T);
              const ma = (ml.lon * Math.PI) / 180 + st.rot;
              cx.fillStyle = '#E8ECF8';
              cx.beginPath();
              cx.arc(x + 17 * Math.cos(ma), y + 17 * Math.sin(ma) * st.tilt, 2.2, 0, 7);
              cx.fill();
              cx.strokeStyle = 'rgba(232,236,248,.25)';
              cx.beginPath();
              cx.ellipse(x, y, 17, 17 * st.tilt, 0, 0, 7);
              cx.stroke();
            }
            cx.font = '600 12px "Noto Sans Devanagari", system-ui';
            cx.fillStyle = it.i === st.sel ? '#FFD678' : '#C9D2FF';
            cx.textAlign = 'center';
            cx.fillText(t(b[1]), x, y - rr - 6);
          });
          cx.font = '600 12px "Noto Sans Devanagari", system-ui';
          cx.fillStyle = '#FFD678';
          cx.textAlign = 'center';
          cx.fillText(t('सूर्य'), st.W / 2, st.H / 2 + 62);

          if (outRef.current) {
            outRef.current.textContent = fmt(st.simMs) + (Math.abs(st.simMs - Date.now()) < 86400000 ? t(' · आज') : '');
          }
          if (st.sel >= 0 && ev) {
            const P = st.pos.find((q) => q.i === st.sel);
            if (P) {
              const dS = Math.sqrt(P.v.x * P.v.x + P.v.y * P.v.y + P.v.z * P.v.z);
              const dx = P.v.x - ev.x;
              const dy = P.v.y - ev.y;
              const dz = P.v.z - ev.z;
              const dE = Math.sqrt(dx * dx + dy * dy + dz * dz);
              setSelInfo({ idx: st.sel, dS, dE });
            }
          }
        }
      } else {
        st.last = 0;
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      if (ro) ro.disconnect();
    };
  }, [isActive, t]);

  const near = (e) => {
    const r = cvRef.current.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    let best = -1;
    let bd = 22;
    stateRef.current.pos.forEach((q) => {
      const d = Math.hypot(q.p[0] - x, q.p[1] - y);
      if (d < bd) { bd = d; best = q.i; }
    });
    return best;
  };

  return (
    <section className="win orr wide">
      <header>
        <h2>{t('सौरमण्डल: सूर्य के चारों ओर ग्रह (ऊपर से देखा)')}</h2>
      </header>
      <div className="orrw">
        <canvas
          ref={cvRef}
          className="orrc"
          role="img"
          aria-label={t('सौरमण्डल का चलता नक्शा')}
          style={{ touchAction: 'none' }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            stateRef.current.drag = { x: e.clientX, y: e.clientY, moved: 0 };
          }}
          onPointerMove={(e) => {
            const st = stateRef.current;
            const tip = tipRef.current;
            if (st.drag) {
              const dx = e.clientX - st.drag.x;
              const dy = e.clientY - st.drag.y;
              st.drag.moved += Math.abs(dx) + Math.abs(dy);
              st.rot += dx * 0.008;
              st.tilt = Math.max(0.2, Math.min(1, st.tilt + dy * 0.004));
              st.drag.x = e.clientX;
              st.drag.y = e.clientY;
              if (tip) tip.hidden = true;
              return;
            }
            st.hover = near(e);
            e.currentTarget.style.cursor = st.hover >= 0 ? 'pointer' : 'grab';
            if (tip) {
              if (st.hover >= 0) {
                const r = e.currentTarget.getBoundingClientRect();
                tip.hidden = false;
                tip.textContent = t(B[st.hover][1]);
                tip.style.left = `${e.clientX - r.left + 12}px`;
                tip.style.top = `${e.clientY - r.top - 28}px`;
              } else {
                tip.hidden = true;
              }
            }
          }}
          onPointerUp={(e) => {
            const st = stateRef.current;
            if (st.drag && st.drag.moved < 6) {
              const n = near(e);
              st.sel = n === st.sel ? -1 : n;
              if (st.sel < 0) setSelInfo(null);
            }
            st.drag = null;
          }}
          onPointerLeave={() => {
            stateRef.current.hover = -1;
            if (tipRef.current) tipRef.current.hidden = true;
          }}
        />
        <div ref={tipRef} className="orrtip" hidden />
      </div>
      <div className="orrctl">
        <button type="button" className="orp" onClick={() => setPlay((p) => !p)}>
          {t(play ? '❚❚ रोकें' : '▶ चलाएँ')}
        </button>
        <button type="button" className="orr1" title={t('उल्टा चलाएँ')} onClick={() => setDir((d) => -d)}>
          {t(dir < 0 ? '⏩ सीधा' : '⏪ उल्टा')}
        </button>
        <label>
          {t('गति')}{' '}
          <select className="ors" value={speed} onChange={(e) => setSpeed(+e.target.value)}>
            <option value="1">{t('1 दिन/से')}</option>
            <option value="10">{t('10 दिन/से')}</option>
            <option value="30">{t('30 दिन/से')}</option>
            <option value="120">{t('120 दिन/से')}</option>
            <option value="365">{t('1 वर्ष/से')}</option>
          </select>
        </label>
        <button type="button" className="orn" onClick={() => { stateRef.current.simMs = Date.now(); }}>
          {t('आज')}
        </button>
        <button type="button" className="orz" aria-label={t('छोटा')} onClick={() => { stateRef.current.zoom = Math.max(0.5, stateRef.current.zoom * 0.85); }}>
          −
        </button>
        <button type="button" className="orz" aria-label={t('बड़ा')} onClick={() => { stateRef.current.zoom = Math.min(2.2, stateRef.current.zoom * 1.18); }}>
          +
        </button>
        <output ref={outRef} className="ord" />
      </div>
      <p className="note">{t('उँगली या माउस से खींचकर घुमाएँ और झुकाएँ · किसी ग्रह को छुएँ तो उसका विवरण मिलता है · चन्द्रमा पृथ्वी के पास घूमता दिखता है')}</p>
      <div className="ori">
        {selInfo ? (
          <>
            <b>{t(B[selInfo.idx][1])}</b> · {t('सूर्य से')} {selInfo.dS.toFixed(2)} AU ({(selInfo.dS * 149.6).toFixed(0)} {t('मिलियन किमी')}) · {t('पृथ्वी से')} {selInfo.dE.toFixed(2)} AU · {t('प्रकाश आने में')} {(selInfo.dE * 8.317).toFixed(1)} {t('मिनट')} · {t('एक परिक्रमा')}{' '}
            {B[selInfo.idx][3] < 400 ? `${B[selInfo.idx][3].toFixed(0)} ${t('दिन')}` : `${(B[selInfo.idx][3] / 365.25).toFixed(1)} ${t('वर्ष')}`}
          </>
        ) : (
          t('किसी ग्रह को छुएँ।')
        )}
      </div>
    </section>
  );
}
