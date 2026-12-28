'use client';
import React, { useEffect, useState } from 'react';
import { IST, names } from '../../shared/panchangEngine.js';

const pad = (n) => (n < 10 ? `0${n}` : `${n}`);
const hm = (ms) => {
  if (!ms) return '--:--';
  const x = new Date(ms + IST);
  return `${pad(x.getUTCHours())}:${pad(x.getUTCMinutes())}`;
};

function drawCard(r, mainDate, cityName, isEn, t) {
  const W = 1080;
  const H = 1350;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const g = cv.getContext('2d');
  const FF = '"Noto Sans Devanagari","Mukta","Segoe UI",system-ui,sans-serif';

  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#222C70');
  bg.addColorStop(0.45, '#0F1542');
  bg.addColorStop(1, '#060919');
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);

  let seed = 7;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < 160; i++) {
    g.globalAlpha = 0.15 + rnd() * 0.6;
    g.fillStyle = '#fff';
    g.beginPath();
    g.arc(rnd() * W, rnd() * H, 0.5 + rnd() * 1.7, 0, 7);
    g.fill();
  }
  g.globalAlpha = 1;

  g.textAlign = 'center';
  g.fillStyle = '#FFC933';
  g.font = `600 40px ${FF}`;
  g.fillText(`ॐ  ${isEn ? 'Shri Mohan Kriti Arsh Patrakam' : 'श्री मोहन कृति आर्ष पत्रकम्'}`, W / 2, 92);

  g.strokeStyle = 'rgba(255,201,51,.45)';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(W / 2 - 170, 118);
  g.lineTo(W / 2 + 170, 118);
  g.stroke();

  g.fillStyle = '#F4F6FF';
  g.font = `700 62px ${FF}`;
  g.fillText(mainDate, W / 2, 205);
  g.fillStyle = '#A9B4E6';
  g.font = `500 32px ${FF}`;
  g.fillText(cityName, W / 2, 254);

  // Moon disc
  const e = (((r.moon.trop - r.sun.trop) % 360) + 360) % 360;
  const cx = W / 2;
  const cy = 470;
  const R = 150;
  const gl = g.createRadialGradient(cx, cy, R * 0.8, cx, cy, R * 2.1);
  gl.addColorStop(0, 'rgba(255,230,160,.30)');
  gl.addColorStop(1, 'rgba(255,230,160,0)');
  g.fillStyle = gl;
  g.beginPath();
  g.arc(cx, cy, R * 2.1, 0, 7);
  g.fill();

  g.save();
  g.translate(cx, cy);
  g.beginPath();
  g.arc(0, 0, R, 0, 7);
  g.fillStyle = '#1B2354';
  g.fill();
  g.strokeStyle = 'rgba(190,205,255,.35)';
  g.lineWidth = 3;
  g.stroke();

  const wan = e > 180;
  const a = wan ? 360 - e : e;
  const c = Math.cos((a * Math.PI) / 180);
  const rx = Math.abs(c) * R;
  g.save();
  if (wan) g.scale(-1, 1);
  g.beginPath();
  g.arc(0, 0, R, -Math.PI / 2, Math.PI / 2, false);
  g.ellipse(0, 0, Math.max(0.01, rx), R, 0, Math.PI / 2, -Math.PI / 2, c > 0);
  g.closePath();
  const lg = g.createRadialGradient(-R * 0.3, -R * 0.3, R * 0.1, 0, 0, R);
  lg.addColorStop(0, '#FFF8DC');
  lg.addColorStop(1, '#E9D9A2');
  g.fillStyle = lg;
  g.fill();
  g.restore();
  g.restore();

  const t0 = r.tithi[0];
  g.fillStyle = '#FFC933';
  g.font = `700 74px ${FF}`;
  g.fillText(t(`${t0.paksha} ${t0.name}`), W / 2, 725);
  g.fillStyle = '#C6CEF2';
  g.font = `500 32px ${FF}`;
  g.fillText(`${isEn ? 'Tithi ends ' : 'तिथि समाप्ति '}${hm(t0.endMs)}`, W / 2, 775);

  const nk = r.nakshatra[0];
  const cards = [
    [isEn ? 'Nakshatra' : 'नक्षत्र', t(nk.name), `${isEn ? 'till ' : 'तक '}${hm(nk.endMs)}`],
    [isEn ? 'Lunar month' : 'चान्द्र मास', t(r.lunar.amanta + (r.lunar.adhika ? ' (अधिक)' : '')), t(r.lunar.paksha)],
    [isEn ? 'Solar month' : 'सौर मास', t(r.sun.solarMonth), `${isEn ? 'day ' : 'गते '}${r.sun.gate}`],
    [isEn ? 'Season · Ayana' : 'ऋतु · अयन', t(r.sun.ritu), t(r.sun.ayan)],
    [isEn ? 'Sun · Rashi' : 'सूर्य · राशि', `${t(names.rashi[Math.floor(r.sun.trop / 30) % 12])} ${Math.floor(r.sun.trop % 30)}°`, `${isEn ? 'Rise ' : 'उदय '}${hm(r.sunrise)}`],
    [isEn ? 'Sun · Day' : 'सूर्य · दिन', `${isEn ? 'Set ' : 'अस्त '}${hm(r.sunset)}`, r.sunset && r.sunrise ? `${Math.floor((r.sunset - r.sunrise) / 3600e3)}${isEn ? 'h ' : ' घं '}${pad(Math.round(((r.sunset - r.sunrise) / 60e3) % 60))}${isEn ? 'm' : ' मि'}` : ''],
    [isEn ? 'Moon · Rashi' : 'चन्द्र · राशि', `${t(names.rashi[Math.floor(r.moon.trop / 30) % 12])} ${Math.floor(r.moon.trop % 30)}°`, `${isEn ? 'Rise ' : 'उदय '}${hm(r.moonrise)}`],
    [isEn ? 'Moon · Set' : 'चन्द्र · अस्त', hm(r.moonset), `${isEn ? 'Lit ' : 'प्रकाश '}${Math.round(((1 - Math.cos((e * Math.PI) / 180)) / 2) * 100)}%`],
  ];

  cards.forEach((cd, i) => {
    const x = 70 + (i % 2) * 470;
    const y = 815 + Math.floor(i / 2) * 118;
    g.fillStyle = 'rgba(255,255,255,.07)';
    g.strokeStyle = 'rgba(140,155,230,.35)';
    g.lineWidth = 2;
    g.beginPath();
    if (g.roundRect) g.roundRect(x, y, 450, 102, 20);
    else g.rect(x, y, 450, 102);
    g.fill();
    g.stroke();

    g.textAlign = 'left';
    g.fillStyle = '#9AA6DC';
    g.font = `500 24px ${FF}`;
    g.fillText(cd[0], x + 24, y + 34);
    g.fillStyle = '#F4F6FF';
    g.font = `700 34px ${FF}`;
    g.fillText(cd[1], x + 24, y + 74);
    g.fillStyle = '#FFC933';
    g.font = `500 24px ${FF}`;
    g.textAlign = 'right';
    g.fillText(cd[2], x + 426, y + 74);
    g.textAlign = 'center';
  });

  g.fillStyle = '#7F8BC4';
  g.font = `500 26px ${FF}`;
  g.fillText(isEn ? 'Ritubaddh Vedic panchang · the only Vedic panchang' : 'ऋतुबद्ध वैदिक पञ्चाङ्ग · एकमात्र वैदिक पञ्चाङ्ग', W / 2, 1328);
  return cv;
}

export default function ShareCardModal({ open, onClose, r, mainDate, cityName, lang = 'hi', t }) {
  const isEn = lang === 'en';
  const [imgUrl, setImgUrl] = useState(null);
  const [blob, setBlob] = useState(null);

  useEffect(() => {
    if (!open || !r?.moon) return undefined;
    let url = null;
    let cancelled = false;

    const run = () => {
      if (cancelled) return;
      const cv = drawCard(r, mainDate, cityName, isEn, t);
      cv.toBlob((b) => {
        if (!b || cancelled) return;
        url = URL.createObjectURL(b);
        setBlob(b);
        setImgUrl(url);
      }, 'image/png');
    };

    if (document.fonts?.load) {
      Promise.all([
        document.fonts.load('600 40px "Noto Sans Devanagari"'),
        document.fonts.load('700 40px "Noto Sans Devanagari"'),
      ]).then(run, run);
    } else {
      run();
    }

    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
      setImgUrl(null);
    };
  }, [open, r, mainDate, cityName, isEn, t]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const fileName = `panchang-${String(mainDate).replace(/[^0-9A-Za-z\u0900-\u097F]+/g, '-')}.png`;

  const handleDownload = () => {
    if (!imgUrl) return;
    const a = document.createElement('a');
    a.href = imgUrl;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const handleShare = async () => {
    if (!blob) return;
    try {
      const file = new File([blob], fileName, { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: 'श्री मोहन कृति आर्ष पत्रकम्', text: mainDate });
        return;
      }
    } catch {}
    handleDownload();
  };

  return (
    <div className="shov" role="dialog" aria-modal="true" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="shbox">
        {imgUrl ? <img alt="panchang card" src={imgUrl} /> : <p className="shn">{isEn ? 'Generating card…' : 'कार्ड बन रहा है…'}</p>}
        <p className="shn">{isEn ? 'On a phone you can also press and hold the picture to save it.' : 'फ़ोन पर चित्र को देर तक दबाकर भी सहेज सकते हैं।'}</p>
        <div className="shb">
          <button type="button" className="shs" onClick={handleShare}>📤 {isEn ? 'Share' : 'साझा करें'}</button>
          <button type="button" className="shd" onClick={handleDownload}>⬇ {isEn ? 'Download' : 'डाउनलोड'}</button>
          <button type="button" className="shc" onClick={onClose}>{isEn ? 'Close' : 'बन्द'}</button>
        </div>
      </div>
    </div>
  );
}
