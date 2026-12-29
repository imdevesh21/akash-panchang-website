'use client';
import React, { useState } from 'react';
import { DAY, IST, stamp, deg, dm, clamp } from '../utils/format.js';

function AyanDiagramSVG({ lam, eps, t }) {
  const W = 340;
  const H = 372;
  const cx = 170;
  const cy = 182;
  const E = eps || 23.4358;
  const rad = Math.PI / 180;
  const nrm = (x) => ((x % 360) + 360) % 360;
  const P0 = (a, r) => [cx + r * Math.cos(a * rad), cy - r * Math.sin(a * rad)];
  const f = (p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
  const sector = (a0, a1, r0, r1) => {
    const big = a1 - a0 > 180 ? 1 : 0;
    return `M${f(P0(a0, r1))} A${r1} ${r1} 0 ${big} 0 ${f(P0(a1, r1))} L${f(P0(a1, r0))} A${r0} ${r0} 0 ${big} 1 ${f(P0(a0, r0))} Z`;
  };

  const dec = (Math.asin(Math.sin(E * rad) * Math.sin(lam * rad)) / rad);
  const south = lam >= 90 && lam < 270;
  const a0 = south ? 90 : 270;
  const el = nrm(lam - a0);
  const rn = ['वसन्त', 'ग्रीष्म', 'वर्षा', 'शरद्', 'हेमन्त', 'शिशिर'];
  const cur = Math.floor(nrm(lam - 330) / 60);
  const tcol = south ? 'rgba(255,201,51,.95)' : 'rgba(143,168,255,.95)';
  const sp = P0(lam, 105);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t('उत्तरायण और दक्षिणायन का वृत्त चित्र')}>
      {rn.map((name, k) => {
        const s0 = 330 + 60 * k;
        const tp = P0(s0 + 30, 135);
        return (
          <g key={name}>
            <path
              d={sector(s0, s0 + 60, 122, 148)}
              fill={k === cur ? 'rgba(255,201,51,.30)' : 'rgba(255,255,255,.05)'}
              stroke="#26305E"
              strokeWidth="1"
            />
            <text
              x={tp[0].toFixed(1)}
              y={(tp[1] + 4).toFixed(1)}
              fontSize="11"
              fontWeight={k === cur ? 700 : 500}
              fill={k === cur ? '#FFD678' : '#9AA4CC'}
              textAnchor="middle"
            >
              {t(name)}
            </text>
          </g>
        );
      })}
      <path d={`${sector(270, 360, 92, 118)} ${sector(0, 90, 92, 118)}`} fill="rgba(143,168,255,.30)" />
      <path d={`${sector(90, 180, 92, 118)} ${sector(180, 270, 92, 118)}`} fill="rgba(255,201,51,.28)" />
      {el > 1 && <path d={sector(a0, a0 + Math.min(el, 90), 92, 118)} fill={tcol} />}
      {el > 90 && <path d={sector(a0 + 90, a0 + el, 92, 118)} fill={tcol} />}
      {[0, 90, 180, 270].map((a) => {
        const p = P0(a, 88);
        const q = P0(a, 122);
        return <line key={a} x1={p[0].toFixed(1)} y1={p[1].toFixed(1)} x2={q[0].toFixed(1)} y2={q[1].toFixed(1)} stroke="#FFC933" strokeWidth="1.4" />;
      })}
      {[0, 180].map((z) => {
        const p = P0(z + 45, 105);
        const a = (z + 45 + 90) * rad;
        const d = `M${(p[0] + 5 * Math.cos(a)).toFixed(1)} ${(p[1] - 5 * Math.sin(a)).toFixed(1)} L${(p[0] - 4 * Math.cos(a) + 4 * Math.sin(a)).toFixed(1)} ${(p[1] + 4 * Math.sin(a) + 4 * Math.cos(a)).toFixed(1)} L${(p[0] - 4 * Math.cos(a) - 4 * Math.sin(a)).toFixed(1)} ${(p[1] + 4 * Math.sin(a) - 4 * Math.cos(a)).toFixed(1)} Z`;
        return <path key={z} d={d} fill="rgba(255,255,255,.55)" />;
      })}
      <text x={cx} y="16" fontSize="11" fontWeight="700" fill="#FFD678" textAnchor="middle">{t('कर्क संक्रान्ति · ऋतुबद्ध 90°')}</text>
      <text x={cx} y={H - 38} fontSize="11" fontWeight="700" fill="#FFD678" textAnchor="middle">{t('मकर संक्रान्ति · ऋतुबद्ध 270°')}</text>
      <text x={cx - 84} y={cy - 3} fontSize="9.5" fill="#C9D2FF" textAnchor="start">{t('शरद')}</text>
      <text x={cx - 84} y={cy + 9} fontSize="9.5" fill="#C9D2FF" textAnchor="start">{t('सम्पात')}</text>
      <text x={cx + 84} y={cy - 3} fontSize="9.5" fill="#C9D2FF" textAnchor="end">{t('वसन्त')}</text>
      <text x={cx + 84} y={cy + 9} fontSize="9.5" fill="#C9D2FF" textAnchor="end">{t('सम्पात')}</text>
      <text x={cx} y={cy - 14} fontSize="15" fontWeight="700" fill={south ? '#FFC933' : '#8FA8FF'} textAnchor="middle">
        {t(south ? 'दक्षिणायन' : 'उत्तरायण')}
      </text>
      <text x={cx} y={cy + 6} fontSize="10" fill="#9AA4CC" textAnchor="middle">{t('सूर्य क्रान्ति')}</text>
      <text x={cx} y={cy + 24} fontSize="13" fontWeight="700" fill="#fff" textAnchor="middle">
        {`${Math.abs(Math.floor(dec))}°${Math.round((Math.abs(dec) % 1) * 60) < 10 ? '0' : ''}${Math.round((Math.abs(dec) % 1) * 60)}′ ${t(dec < 0 ? 'दक्षिण' : 'उत्तर')}`}
      </text>
      <circle cx={sp[0].toFixed(1)} cy={sp[1].toFixed(1)} r="12" fill="rgba(255,201,51,.25)" />
      <circle cx={sp[0].toFixed(1)} cy={sp[1].toFixed(1)} r="7.5" fill="#FFC933" stroke="#fff" strokeWidth="1.8" />
      <circle cx="46" cy={H - 14} r="5" fill="#FFC933" stroke="#fff" strokeWidth="1.2" />
      <text x="56" y={H - 10} fontSize="10" fill="#C9D2FF">{t('सूर्य आज')}</text>
      <rect x="118" y={H - 20} width="12" height="10" fill="rgba(143,168,255,.8)" />
      <text x="134" y={H - 10} fontSize="10" fill="#C9D2FF">{t('उत्तरायण')}</text>
      <rect x="196" y={H - 20} width="12" height="10" fill="rgba(255,201,51,.8)" />
      <text x="212" y={H - 10} fontSize="10" fill="#C9D2FF">{t('दक्षिणायन')}</text>
      <text x="276" y={H - 10} fontSize="10" fill="#9AA4CC">{t('↺ गति')}</text>
    </svg>
  );
}

export function YearScrubber({ off, onSetOffset, t }) {
  const [val, setVal] = useState(clamp(off, -183, 183));
  const apply = (nextOff) => {
    const clamped = clamp(nextOff, -183, 183);
    setVal(clamped);
    onSetOffset(clamped);
  };
  const d = new Date(Date.now() + IST + val * DAY);
  const v = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;

  return (
    <div className="win yr">
      <header>
        <h2>{t('साल भर घूमें')}</h2>
      </header>
      <div className="yrrow">
        <button type="button" className="yrb" onClick={() => apply(val - 30)}>{t('−30 दिन')}</button>
        <input
          id="yrs"
          type="range"
          min="-183"
          max="183"
          value={val}
          step="1"
          aria-label={t('आज से दिनों का अन्तर')}
          onChange={(e) => apply(+e.target.value)}
        />
        <button type="button" className="yrb" onClick={() => apply(val + 30)}>{t('+30 दिन')}</button>
        <button type="button" className="yrb" onClick={() => apply(0)}>{t('आज')}</button>
      </div>
      <p className="note">
        {val === 0
          ? t(`${v} · आज`)
          : t(`${v} · आज से ${val > 0 ? '+' : '−'}${Math.abs(val)} दिन`)}
      </p>
    </div>
  );
}

export default function AyanaCard({ r, ms, t }) {
  if (!r) return null;
  const a = r.sun.ayanInfo;
  const tot = (a.endMs - a.startMs) / DAY;
  const gone = clamp((ms - a.startMs) / DAY, 0, tot);
  const pct = Math.round((gone / tot) * 1000) / 10;
  const dec = a.dec;
  const checkVal = (Math.asin(Math.max(-1, Math.min(1, Math.sin((dec * Math.PI) / 180) / Math.sin((a.eps * Math.PI) / 180)))) * 180) / Math.PI;
  const checkStr = (checkVal < 0 ? '−' : '') + deg(Math.abs(checkVal)).replace(/ \d+\.\d+$/, '');

  const rows = [
    ['अयन आरम्भ', `${a.name} · ${a.startName} · ${stamp(a.startMs).slice(0, 16)}`],
    ['अगला अयन', `${a.next} · ${a.endName} · ${stamp(a.endMs).slice(0, 16)}`],
    ['सूर्य क्रान्ति', `${dm(Math.abs(dec))}${dec < 0 ? ' दक्षिण' : ' उत्तर'}`],
    ['परम क्रान्ति (तिर्यकता)', deg(a.eps).replace(/ \d+\.\d+$/, '')],
    ['सूर्य भोगांश (ऋतुबद्ध)', deg(r.sun.trop)],
    ['सूत्र से जाँच: sin⁻¹(sin क्रान्ति ÷ sin परम क्रान्ति)', checkStr],
  ];

  return (
    <section className="win">
      <header>
        <h2>{t('सूर्य का अयन')}</h2>
      </header>
      <p className="ayan">
        <b>{t(a.name)}</b> · {t(r.sun.gola)} · {t(`${r.sun.ritu} ऋतु`)}
      </p>
      <div className="bar2" role="img" aria-label={t(`अयन का ${pct} प्रतिशत बीता`)}>
        <i style={{ width: `${pct}%` }} />
      </div>
      <p className="note">
        {t(`अयन का ${pct}% बीत चुका (${Math.floor(gone)} दिन बीते, ${Math.max(0, Math.ceil(tot - gone))} दिन शेष, कुल ${tot.toFixed(1)} दिन)`)}
      </p>
      <div className="ayfig">
        <AyanDiagramSVG lam={r.sun.trop} eps={a.eps} t={t} />
      </div>
      <p className="note">
        {t('वृत्त पूरा साल है: सूर्य का ऋतुबद्ध भोगांश दाईं ओर (0°, वसन्त सम्पात) से वामावर्त बढ़ता है। दाहिना आधा नीला भाग उत्तरायण है (मकर से कर्क संक्रान्ति तक, सूर्य उत्तर की ओर), और बायाँ आधा पीला भाग दक्षिणायन (कर्क से मकर संक्रान्ति तक, सूर्य दक्षिण की ओर)। बाहरी वलय छह ऋतुओं का है; चमकता हिस्सा वर्तमान ऋतु है, और अयन वलय का गाढ़ा भाग वह है जो बीत चुका।')}
      </p>
      <dl className="kv">
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt>{t(k)}</dt>
            <dd>{t(String(v))}</dd>
          </div>
        ))}
      </dl>
      <p className="note">
        {t('ऋतुबद्ध सूर्य कर्क के आरम्भ (90°) पर पहुँचे तब दक्षिणायन, और मकर के आरम्भ (270°) पर पहुँचे तब उत्तरायण शुरू होता है। क्रान्ति वह कोण है जितना सूर्य भूमध्य रेखा से उत्तर या दक्षिण है।')}
      </p>
      <p className="note">
        {t('सूत्र: sin(क्रान्ति) = sin(परम क्रान्ति) × sin(ऋतुबद्ध भोगांश)। भोगांश 0° या 180° हो तो क्रान्ति शून्य होती है (वसन्त सम्पात = मेष संक्रान्ति, शरद सम्पात = तुला संक्रान्ति)। भोगांश 270° पर परम दक्षिण क्रान्ति (उत्तरायण, मकर संक्रान्ति) और 90° पर परम उत्तर क्रान्ति (दक्षिणायन, कर्क संक्रान्ति) होती है। ये सूत्र ऋतुबद्ध भोगांश पर ही लगते हैं। जाँच वाली पंक्ति सूत्र से निकला पहले चतुर्थांश का कोण दिखाती है।')}
      </p>
    </section>
  );
}
