'use client';
import React, { useState, useEffect, useMemo } from 'react';
import { NAK28, nak28Index, names, IST } from '../../shared/panchangEngine.js';

const TN_HI = ['प्रतिपदा', 'द्वितीया', 'तृतीया', 'चतुर्थी', 'पञ्चमी', 'षष्ठी', 'सप्तमी', 'अष्टमी', 'नवमी', 'दशमी', 'एकादशी', 'द्वादशी', 'त्रयोदशी', 'चतुर्दशी'];
const TN_EN = ['Pratipada', 'Dwitiya', 'Tritiya', 'Chaturthi', 'Panchami', 'Shashthi', 'Saptami', 'Ashtami', 'Navami', 'Dashami', 'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi'];
const MON_SHORT_HI = ['जन', 'फ़र', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुला', 'अग', 'सित', 'अक्टू', 'नव', 'दिस'];
const MON_SHORT_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const TERMS = ['tithi', 'nakshatra', 'gate', 'ritu', 'ayan'];
const TLAB = {
  tithi: ['तिथि', 'Tithi'],
  nakshatra: ['नक्षत्र', 'Nakshatra'],
  gate: ['गते', 'Gate'],
  ritu: ['ऋतु', 'Ritu'],
  ayan: ['अयन', 'Ayana'],
};

function dmx(x) {
  const v = ((x % 360) + 360) % 360;
  const d = Math.floor(v);
  const m = Math.floor((v - d) * 60);
  return `${d}° ${m < 10 ? '0' : ''}${m}′`;
}

function tnm(ti) {
  if (ti === 15) return ['पूर्णिमा', 'Purnima'];
  if (ti === 30) return ['अमावस्या', 'Amavasya'];
  const i = (ti - 1) % 15;
  return [TN_HI[i], TN_EN[i]];
}

function phase(a) {
  if (a < 12 || a >= 348) return ['नया चाँद (दिखता नहीं)', 'New Moon (not visible)'];
  if (a < 72) return ['बढ़ता पतला चाँद', 'Waxing crescent'];
  if (a < 108) return ['आधा चाँद, बढ़ता', 'Half Moon, waxing'];
  if (a < 168) return ['बढ़ता, लगभग पूरा', 'Waxing gibbous'];
  if (a < 192) return ['पूरा चाँद', 'Full Moon'];
  if (a < 252) return ['घटता, लगभग पूरा', 'Waning gibbous'];
  if (a < 288) return ['आधा चाँद, घटता', 'Half Moon, waning'];
  return ['घटता पतला चाँद', 'Waning crescent'];
}

function fmtShort(ms, isEn) {
  const d = new Date(ms + IST);
  const mo = isEn ? MON_SHORT_EN[d.getUTCMonth()] : MON_SHORT_HI[d.getUTCMonth()];
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return `${d.getUTCDate()} ${mo} ${hh}:${mm}`;
}

function MoonShape({ a }) {
  const w = a > 180;
  const th = ((w ? 360 - a : a) * Math.PI) / 180;
  const r = 34;
  const rx = Math.abs(Math.cos(th)) * r;
  const sw = th < Math.PI / 2 ? 0 : 1;
  return (
    <>
      <circle r={r} fill="#1A2048" stroke="#8FA8FF" strokeWidth="2" />
      <g transform={w ? 'scale(-1 1)' : undefined}>
        {th >= 0.02 && (
          <path d={`M0 -${r} A${r} ${r} 0 0 1 0 ${r} A${rx.toFixed(2)} ${r} 0 0 ${sw} 0 -${r} Z`} fill="#F4F1D8" />
        )}
      </g>
    </>
  );
}

function StripMark({ x, col }) {
  return (
    <g>
      <path d={`M${(x - 4).toFixed(1)} 0 L${(x + 4).toFixed(1)} 0 L${x.toFixed(1)} 8 Z`} fill={col} />
      <line x1={x.toFixed(1)} y1="8" x2={x.toFixed(1)} y2="40" stroke={col} strokeWidth="1.4" />
    </g>
  );
}

export default function LearnPanchangCard({ r, lang = 'hi', t }) {
  const isEn = lang === 'en';
  const todayElong = useMemo(() => {
    if (!r?.moon || !r?.sun) return 0;
    return (((r.moon.trop - r.sun.trop) % 360) + 360) % 360;
  }, [r]);

  const [ang, setAng] = useState(todayElong);
  const [term, setTerm] = useState('tithi');

  useEffect(() => {
    setAng(todayElong);
  }, [todayElong]);

  if (!r?.moon || !r?.sun) return null;

  const Lx = (hi, en) => (isEn ? en : hi);
  const NB = NAK28.bounds;
  const NN = NAK28.names;
  const ix = nak28Index(r.moon.trop);
  const sg = Math.floor(r.sun.trop / 30) % 12;
  const tCur = Math.floor(todayElong / 12);

  // Dial SVG geometry
  const cx = 120, cy = 120, R = 78;
  const th = (ang * Math.PI) / 180;
  const mx = cx + R * Math.cos(th);
  const my = cy - R * Math.sin(th);
  const big = ang > 180 ? 1 : 0;

  const dialTithi = Math.floor(ang / 12) + 1;
  const dialTn = tnm(dialTithi);
  const dialPk = dialTithi <= 15;
  const dialPh = phase(ang);

  const rel = 12.19;
  const durH = (12 / rel) * 24;
  const avgH = Math.floor(durH);
  const avgM = Math.round((durH - avgH) * 60);

  const renderTermBox = () => {
    const a0 = NB[ix];
    const a1 = NB[(ix + 1) % NB.length];
    if (term === 'tithi') {
      return isEn ? (
        <><b>Tithi</b> = the time the angle between Moon and Sun takes to grow by 12°. 30 tithis make 360°: 15 Shukla (new to full Moon) and 15 Krishna (full to new).<br />Today: Moon − Sun = <b>{dmx(todayElong)}</b>, which is {(todayElong / 12).toFixed(2)} × 12° → <b>tithi {tCur + 1}</b>.</>
      ) : (
        <><b>तिथि</b> = चन्द्रमा और सूर्य के बीच का कोण 12° बढ़ने में लगा समय। 30 तिथियों में 360° पूरा होता है: 15 शुक्ल (अमावस्या से पूर्णिमा), 15 कृष्ण (पूर्णिमा से अमावस्या)।<br />आज: चन्द्र − सूर्य = <b>{dmx(todayElong)}</b>, यानी {(todayElong / 12).toFixed(2)} बार 12° → <b>{tCur + 1}वीं तिथि</b>।</>
      );
    }
    if (term === 'nakshatra') {
      return isEn ? (
        <><b>Nakshatra</b> = the star-segment of the Moon&apos;s path that holds the Moon today (28 segments including Abhijit; they are not equal).<br />Today: Moon longitude <b>{dmx(r.moon.trop)}</b> lies between {dmx(a0)} and {dmx(a1)} → <b>{t(NN[ix])}</b>.</>
      ) : (
        <><b>नक्षत्र</b> = चन्द्रमा के पथ के तारा-खण्डों में से वह खण्ड जिसमें चन्द्रमा आज है (28 खण्ड, अभिजित् सहित; खण्ड बराबर नहीं हैं)।<br />आज: चन्द्र भोगांश <b>{dmx(r.moon.trop)}</b> खण्ड {dmx(a0)} से {dmx(a1)} में है → <b>{NN[ix]}</b>।</>
      );
    }
    if (term === 'gate') {
      return isEn ? (
        <><b>Gate</b> = days passed in the Sun&apos;s current ritubaddh month. The month changes when the Sun enters the next 30°.<br />Today: Sun at <b>{dmx(r.sun.trop)}</b>, day <b>{r.sun.gate}</b> of the month {t(r.sun.solarMonth)}.</>
      ) : (
        <><b>गते</b> = सूर्य के वर्तमान ऋतुबद्ध मास के बीते दिन। मास तब बदलता है जब सूर्य अगले 30° में प्रवेश करता है।<br />आज: सूर्य <b>{dmx(r.sun.trop)}</b> पर है, {r.sun.solarMonth} मास का <b>{r.sun.gate}वाँ गते</b>।</>
      );
    }
    if (term === 'ritu') {
      return isEn ? (
        <><b>Ritu</b> = every 60° of the Sun&apos;s longitude is one season, i.e. two solar months. Six seasons make the 360° year.<br />Today: Sun <b>{dmx(r.sun.trop)}</b> → season <b>{t(r.sun.ritu)}</b>.</>
      ) : (
        <><b>ऋतु</b> = सूर्य के भोगांश के हर 60° की एक ऋतु, यानी दो सौर मास। छह ऋतुएँ मिलकर 360° का वर्ष बनाती हैं।<br />आज: सूर्य <b>{dmx(r.sun.trop)}</b> → <b>{r.sun.ritu} ऋतु</b>।</>
      );
    }
    return isEn ? (
      <><b>Ayana</b> = the Sun&apos;s drift north or south. From 270° (Makara) to 90° (Karka) it is <b>Uttarayana</b>, from 90° to 270° <b>Dakshinayana</b>.<br />Today: Sun <b>{dmx(r.sun.trop)}</b> → <b>{t(r.sun.ayan)}</b>.</>
    ) : (
      <><b>अयन</b> = सूर्य का उत्तर या दक्षिण की ओर जाना। 270° (मकर) से 90° (कर्क) तक <b>उत्तरायण</b>, 90° से 270° तक <b>दक्षिणायन</b>।<br />आज: सूर्य <b>{dmx(r.sun.trop)}</b> → <b>{r.sun.ayan}</b>।</>
    );
  };

  return (
    <section className="win wide kd-learn">
      <header>
        <h2>{Lx('समझें: आज का पंचांग कैसे बना?', "Learn: how today's panchang is made")}</h2>
      </header>
      <p className="note">
        {isEn
          ? <>A panchang comes from just two positions: the longitudes of the <b>Sun</b> and the <b>Moon</b> (angles along the ecliptic). Below are today&apos;s real numbers.</>
          : <>पंचांग केवल दो पिण्डों की स्थिति से बनता है: <b>सूर्य</b> और <b>चन्द्रमा</b> के भोगांश (क्रान्तिवृत्त पर कोण)। नीचे आज की असली संख्याएँ हैं।</>}
      </p>

      <div className="kdl-grid">
        <div className="kdl-dial">
          <svg className="kd-dial" viewBox="0 0 250 240" role="img" aria-label="Moon, Earth and Sun angle">
            <defs>
              <marker id="kdla" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
                <path d="M0 0L6 3L0 6z" fill="#FFC933" />
              </marker>
            </defs>
            <circle cx={cx} cy={cy} r={R} fill="none" stroke="#26306A" strokeWidth="1.2" strokeDasharray="3 4" />
            {Array.from({ length: 30 }).map((_, i) => {
              const tt = (i * 12 * Math.PI) / 180;
              const c = Math.cos(tt);
              const s = Math.sin(tt);
              return (
                <line
                  key={i}
                  x1={(cx + (R - 4) * c).toFixed(1)}
                  y1={(cy - (R - 4) * s).toFixed(1)}
                  x2={(cx + (R + 4) * c).toFixed(1)}
                  y2={(cy - (R + 4) * s).toFixed(1)}
                  stroke={i % 15 === 0 ? '#FFC933' : '#3A4680'}
                  strokeWidth={i % 15 === 0 ? 2 : 1}
                />
              );
            })}
            {[-2, -1, 0, 1, 2].map((i) => (
              <line key={i} x1="236" y1={120 + i * 22} x2="206" y2={120 + i * 22} stroke="#FFC933" strokeWidth="1.5" opacity=".55" markerEnd="url(#kdla)" />
            ))}
            {ang > 0.5 && (
              <path
                d={`M${cx} ${cy} L${cx + 40} ${cy} A40 40 0 ${big} 0 ${(cx + 40 * Math.cos(th)).toFixed(1)} ${(cy - 40 * Math.sin(th)).toFixed(1)} Z`}
                fill="#8FA8FF"
                opacity=".28"
              />
            )}
            <line x1={cx} y1={cy} x2={cx + R + 8} y2={cy} stroke="#FFC933" strokeWidth="1" opacity=".5" />
            <line x1={cx} y1={cy} x2={mx.toFixed(1)} y2={my.toFixed(1)} stroke="#8FA8FF" strokeWidth="1.4" />
            <circle cx={cx} cy={cy} r="13" fill="#2F6FD6" />
            <circle cx={cx - 4} cy={cy - 4} r="5" fill="#5DA0FF" opacity=".6" />
            <g transform={`translate(${mx.toFixed(1)} ${my.toFixed(1)}) scale(.4)`}>
              <MoonShape a={ang} />
            </g>
            <text x="244" y="104" fill="#FFC933" fontSize="11" textAnchor="end">☀</text>
            <text x={cx} y={cy + 4} fill="#fff" fontSize="8" textAnchor="middle">{Lx('पृथ्वी', 'Earth')}</text>
            <text x={cx + R + 4} y={cy + 26} fill="#FFC933" fontSize="9" textAnchor="end">{Lx('अमावस्या', 'New Moon')}</text>
            <text x={cx - R - 6} y={cy + 26} fill="#E9EDF7" fontSize="9" textAnchor="middle">{Lx('पूर्णिमा', 'Full Moon')}</text>
          </svg>

          <label className="kdl-sl">
            {Lx('चन्द्रमा को घुमाएँ', 'Move the Moon')}
            <input type="range" min="0" max="359" step="1" value={Math.round(ang)} onChange={(e) => setAng(+e.target.value)} aria-label="Moon angle" />
          </label>

          <div className="kdl-mv">
            <svg className="kdl-mvs" viewBox="-40 -40 80 80" role="img" aria-label="Moon as seen from Earth">
              <MoonShape a={ang} />
            </svg>
            <span className="kdl-mvc">{Lx('पृथ्वी से दिखता चाँद', 'The Moon as seen from Earth')}</span>
          </div>

          <div className="kdl-out">
            {isEn ? (
              <>Angle <b>{dmx(ang)}</b> → <b>tithi {dialTithi}</b>: {dialPk ? 'Shukla' : 'Krishna'} {dialTn[1]} · {dialPh[1]}</>
            ) : (
              <>कोण <b>{dmx(ang)}</b> → <b>{dialTithi}वीं तिथि</b>: {dialPk ? 'शुक्ल' : 'कृष्ण'} {dialTn[0]} · {dialPh[0]}</>
            )}
          </div>
          <button type="button" className="kdl-reset" onClick={() => setAng(todayElong)}>
            {Lx('आज पर लौटें', 'Back to today')}
          </button>
        </div>

        <div className="kdl-steps">
          <h3>{Lx('तीन क़दम', 'Three steps')}</h3>
          <ol>
            <li>
              {isEn ? (
                <><b>Tithi:</b> Moon {dmx(r.moon.trop)} − Sun {dmx(r.sun.trop)} = {dmx(todayElong)} ÷ 12° → <b>tithi {tCur + 1}</b></>
              ) : (
                <><b>तिथि:</b> चन्द्र {dmx(r.moon.trop)} − सूर्य {dmx(r.sun.trop)} = {dmx(todayElong)} ÷ 12° → <b>{tCur + 1}वीं तिथि</b> ({r.tithi[0].paksha} {r.tithi[0].name})</>
              )}
            </li>
            <li>
              {isEn ? (
                <><b>Nakshatra:</b> Moon {dmx(r.moon.trop)} is in the segment {dmx(NB[ix])}–{dmx(NB[(ix + 1) % NB.length])} → <b>{t(NN[ix])}</b></>
              ) : (
                <><b>नक्षत्र:</b> चन्द्र {dmx(r.moon.trop)} खण्ड {dmx(NB[ix])}–{dmx(NB[(ix + 1) % NB.length])} में → <b>{NN[ix]}</b></>
              )}
            </li>
            <li>
              {isEn ? (
                <><b>Sun:</b> {dmx(r.sun.trop)} → {dmx(r.sun.trop % 30)} into sign {t(names.rashi[sg])} · month {t(r.sun.solarMonth)}, gate {r.sun.gate} · season {t(r.sun.ritu)} · {t(r.sun.ayan)}</>
              ) : (
                <><b>सूर्य:</b> {dmx(r.sun.trop)} → {names.rashi[sg]} राशि के {dmx(r.sun.trop % 30)} पर · {r.sun.solarMonth} मास, गते {r.sun.gate} · {r.sun.ritu} ऋतु · {r.sun.ayan}</>
              )}
            </li>
          </ol>
          <p className="note">
            {Lx(
              'ये मान आज के सूर्योदय के क्षण के हैं; तिथि और नक्षत्र दिन में बदल सकते हैं (समाप्ति समय ऊपर के कार्डों में हैं)।',
              "These values are for the moment of today's sunrise; tithi and nakshatra can change during the day (end times are in the cards above)."
            )}
          </p>

          <div className="kdl-bars">
            {/* Tithi Strip */}
            <div className="kdl-bar">
              <h4>{Lx('तिथि-पट्टी: 360° के 30 भाग (हर भाग 12°)', 'Tithi strip: 360° in 30 parts (12° each)')}</h4>
              <svg viewBox="0 0 360 60" role="img" aria-label="tithi strip">
                {Array.from({ length: 30 }).map((_, i) => (
                  <g key={i}>
                    <rect
                      x={i * 12 + 0.5}
                      y="12"
                      width="11"
                      height="22"
                      rx="2"
                      fill={i === tCur ? (i < 15 ? '#FFC933' : '#8FA8FF') : i < 15 ? 'rgba(255,201,51,.24)' : 'rgba(143,168,255,.22)'}
                    />
                    {((i + 1) % 5 === 0 || i === 0) && (
                      <text x={i * 12 + 6} y="46" fill={i === tCur ? '#fff' : '#8E99C8'} fontSize="7" textAnchor="middle">{i + 1}</text>
                    )}
                  </g>
                ))}
                <StripMark x={todayElong} col="#fff" />
                <text x="2" y="57" fill="#FFC933" fontSize="7" textAnchor="start">{Lx('अमावस्या', 'New Moon')}</text>
                <text x="180" y="57" fill="#E9EDF7" fontSize="7" textAnchor="middle">{Lx('पूर्णिमा', 'Full Moon')}</text>
                <text x="358" y="57" fill="#FFC933" fontSize="7" textAnchor="end">{Lx('अमावस्या', 'New Moon')}</text>
              </svg>
              <p>
                {isEn ? (
                  <>White arrow = today&apos;s angle {dmx(todayElong)} → <b>tithi {tCur + 1}</b>. It ends at <b>{fmtShort(r.tithi[0].endMs, true)}</b>.</>
                ) : (
                  <>सफ़ेद तीर = आज का कोण {dmx(todayElong)} → <b>{tCur + 1}वीं तिथि</b>। यह तिथि <b>{fmtShort(r.tithi[0].endMs, false)}</b> पर समाप्त होगी।</>
                )}
              </p>
            </div>

            {/* Nakshatra Strip */}
            <div className="kdl-bar">
              <h4>{Lx('नक्षत्र-पट्टी: चन्द्रमा का पथ (360°) और 28 तारा-खण्ड', "Nakshatra strip: the Moon's path (360°) in 28 star-segments")}</h4>
              <svg viewBox="0 0 360 54" role="img" aria-label="nakshatra strip">
                {NB.map((a0, i) => {
                  let a1 = i + 1 < NB.length ? NB[i + 1] : NB[0] + 360;
                  if (a1 < a0) a1 += 360;
                  const segs = a1 > 360 ? [[a0, 360], [0, a1 - 360]] : [[a0, a1]];
                  return segs.map((s, si) => (
                    <rect
                      key={`${i}-${si}`}
                      x={(s[0] + 0.3).toFixed(2)}
                      y="12"
                      width={Math.max(0.5, s[1] - s[0] - 0.6).toFixed(2)}
                      height="22"
                      fill={i === ix ? '#FFC933' : i % 2 ? 'rgba(143,168,255,.30)' : 'rgba(143,168,255,.14)'}
                    />
                  ));
                })}
                <StripMark x={r.moon.trop} col="#fff" />
                {[0, 90, 180, 270].map((d) => (
                  <text key={d} x={d + 2} y="46" fill="#8E99C8" fontSize="7" textAnchor="start">{d}°</text>
                ))}
                <text
                  x={r.moon.trop < 230 ? r.moon.trop + 8 : r.moon.trop - 8}
                  y="7"
                  fill="#FFC933"
                  fontSize="7.5"
                  textAnchor={r.moon.trop < 230 ? 'start' : 'end'}
                >
                  {`${t(NN[ix])}  ${dmx(NB[ix])}–${dmx(NB[(ix + 1) % NB.length])}`}
                </text>
              </svg>
              <p>
                {isEn ? (
                  <>The yellow segment is today&apos;s nakshatra <b>{t(NN[ix])}</b>. The segments are not equal, so a nakshatra can be shorter or longer.</>
                ) : (
                  <>पीला खण्ड = आज का नक्षत्र <b>{NN[ix]}</b>। खण्डों की चौड़ाई बराबर नहीं है, इसलिए नक्षत्र कभी छोटा और कभी लम्बा चलता है।</>
                )}
              </p>
            </div>

            {/* Sun Strip */}
            <div className="kdl-bar">
              <h4>{Lx('सूर्य-पट्टी: वर्ष, ऋतु और अयन', 'Sun strip: year, seasons and ayana')}</h4>
              <svg viewBox="0 0 360 60" role="img" aria-label="sun year strip">
                {names.ritu.map((rt, k) => {
                  const st = (60 * k - 30 + 360) % 360;
                  const cols = ['#7FD6A0', '#FFB85C', '#6FA8FF', '#FFD97A', '#E58F6E', '#A9B8E8'];
                  const on = rt === r.sun.ritu;
                  const segs = st + 60 > 360 ? [[st, 360], [0, st + 60 - 360]] : [[st, st + 60]];
                  return (
                    <g key={rt}>
                      {segs.map((s, si) => (
                        <rect key={si} x={s[0] + 0.4} y="12" width={s[1] - s[0] - 0.8} height="16" rx="2" fill={cols[k]} opacity={on ? '.95' : '.28'} />
                      ))}
                      <text x={k === 0 ? 15 : (60 * k) % 360} y="24" fill={on ? '#10142F' : '#CBD3F2'} fontSize="7.5" textAnchor="middle">
                        {isEn ? t(rt).split(' ')[0] : rt}
                      </text>
                    </g>
                  );
                })}
                {names.rashi.map((rs, i) => (
                  <g key={rs}>
                    <line x1={i * 30 + 15} y1="28" x2={i * 30 + 15} y2="31" stroke="#5C68A8" />
                    <text x={i * 30 + 15} y="38" fill={i === sg ? '#FFC933' : '#8E99C8'} fontSize="6.2" textAnchor="middle">
                      {isEn ? t(rs).slice(0, 5) : rs.slice(0, 4)}
                    </text>
                  </g>
                ))}
                <rect x="270" y="43" width="90" height="4" fill="#FFC933" opacity=".8" />
                <rect x="0" y="43" width="90" height="4" fill="#FFC933" opacity=".8" />
                <rect x="90" y="43" width="180" height="4" fill="#8FA8FF" opacity=".7" />
                <text x="315" y="56" fill="#FFC933" fontSize="7" textAnchor="middle">{Lx('उत्तरायण', 'Uttarayana')}</text>
                <text x="45" y="56" fill="#FFC933" fontSize="7" textAnchor="middle">{Lx('उत्तरायण', 'Uttarayana')}</text>
                <text x="180" y="56" fill="#8FA8FF" fontSize="7" textAnchor="middle">{Lx('दक्षिणायन', 'Dakshinayana')}</text>
                <StripMark x={r.sun.trop} col="#fff" />
              </svg>
              <p>
                {isEn ? (
                  <>The Sun moves about 1° a day: 360° ≈ 365 days. Today it is at <b>{dmx(r.sun.trop)}</b>, in the season {t(r.sun.ritu)}.</>
                ) : (
                  <>सूर्य रोज़ लगभग 1° आगे बढ़ता है: 360° ≈ 365 दिन। आज वह <b>{dmx(r.sun.trop)}</b> पर है, {r.sun.ritu} ऋतु में।</>
                )}
              </p>
            </div>

            <div className="kdl-calc">
              <h4>{Lx('एक तिथि कितनी लम्बी होती है?', 'How long is one tithi?')}</h4>
              <div className="kdl-eq">
                <span>{Lx('चन्द्रमा ≈ 13.2°/दिन', 'Moon ≈ 13.2°/day')}</span>
                <i>−</i>
                <span>{Lx('सूर्य ≈ 1.0°/दिन', 'Sun ≈ 1.0°/day')}</span>
                <i>=</i>
                <span>{Lx('अन्तर ≈ 12.2°/दिन', 'gap ≈ 12.2°/day')}</span>
              </div>
              <p>
                {isEn ? (
                  <>12° ÷ 12.2° per day ≈ <b>{avgH} h {avgM} min</b> on average per tithi. The Moon&apos;s speed varies, so a real tithi lasts roughly 19 to 26 hours.</>
                ) : (
                  <>12° ÷ 12.2° प्रति दिन ≈ <b>{avgH} घण्टे {avgM} मिनट</b> औसत एक तिथि। चन्द्रमा की चाल घटती-बढ़ती है, इसलिए असली तिथि लगभग 19 से 26 घण्टे तक की होती है।</>
                )}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="kdl-terms" role="tablist">
        {TERMS.map((k) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={term === k}
            onClick={() => setTerm(k)}
          >
            ⓘ {Lx(TLAB[k][0], TLAB[k][1])}
          </button>
        ))}
      </div>
      <div className="kdl-box">{renderTermBox()}</div>
    </section>
  );
}
