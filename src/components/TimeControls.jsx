'use client';
import React, { useRef, useEffect } from 'react';
import { IST } from '../../shared/panchangEngine.js';
import { clamp, hm, pad, skyColors } from '../utils/format.js';

const CH = { L: 34, R: 10, T: 8, B: 22 };

export default function TimeControls({
  minutes,
  onSetMinutes,
  playing,
  onTogglePlay,
  onJump,
  onNow,
  isLive,
  liveClockStr,
  series,
  t,
}) {
  const chartRef = useRef(null);

  useEffect(() => {
    const c = chartRef.current;
    if (!c || !series) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(280, Math.floor(c.getBoundingClientRect().width));
    const h = 150;
    c.width = w * dpr;
    c.height = h * dpr;
    const x = c.getContext('2d');
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    const pw = w - CH.L - CH.R;
    const ph = h - CH.T - CH.B;
    const yMin = -60;
    const yMax = 90;
    const X = (m) => CH.L + (pw * m) / 1440;
    const Y = (a) => CH.T + (ph * (yMax - a)) / (yMax - yMin);

    for (let i = 0; i < 144; i++) {
      const cc = skyColors(series.sun[i]);
      const gr = x.createLinearGradient(0, CH.T, 0, CH.T + ph);
      gr.addColorStop(0, `rgb(${cc[0].map(Math.round)})`);
      gr.addColorStop(1, `rgb(${cc[1].map(Math.round)})`);
      x.fillStyle = gr;
      x.fillRect(X(i * 10), CH.T, X(10) - X(0) + 0.6, ph);
    }

    x.fillStyle = 'rgba(8,10,18,.6)';
    x.fillRect(CH.L, Y(0), pw, ph - (Y(0) - CH.T));
    x.strokeStyle = 'rgba(255,255,255,.5)';
    x.lineWidth = 1;
    x.beginPath();
    x.moveTo(CH.L, Y(0));
    x.lineTo(CH.L + pw, Y(0));
    x.stroke();

    x.fillStyle = 'rgba(225,232,250,.9)';
    x.font = '11px "Noto Sans Devanagari", sans-serif';
    x.textAlign = 'right';
    [-30, 0, 30, 60, 90].forEach((a) => x.fillText(`${a}°`, CH.L - 5, Y(a) + 4));
    x.textAlign = 'center';
    [0, 3, 6, 9, 12, 15, 18, 21, 24].forEach((hr) => x.fillText(pad(hr), X(hr * 60), h - 6));

    const line = (arr, col, lw) => {
      x.strokeStyle = col;
      x.lineWidth = lw;
      x.beginPath();
      arr.forEach((a, i) => {
        const px = X(i * 10);
        const py = Y(Math.max(yMin, a));
        if (i) x.lineTo(px, py);
        else x.moveTo(px, py);
      });
      x.stroke();
    };
    line(series.moon, '#E9EDF7', 1.8);
    line(series.sun, '#FFC933', 2.4);

    const cx = X(minutes);
    x.strokeStyle = '#fff';
    x.setLineDash([3, 3]);
    x.beginPath();
    x.moveTo(cx, CH.T);
    x.lineTo(cx, CH.T + ph);
    x.stroke();
    x.setLineDash([]);
  }, [series, minutes]);

  return (
    <section className="time" aria-label={t('समय')}>
      <div className="tr">
        <button id="play" type="button" aria-pressed={playing} aria-label={t('समय चलाएँ')} onClick={onTogglePlay}>
          {playing ? '❚❚' : '▶'}
        </button>
        <button type="button" onClick={() => onSetMinutes(minutes - 60)}>{t('−1 घं')}</button>
        <button type="button" onClick={() => onSetMinutes(minutes + 60)}>{t('+1 घं')}</button>
        <button type="button" onClick={() => onJump('rise')}>{t('सूर्योदय')}</button>
        <button type="button" onClick={() => onJump('noon')}>{t('मध्याह्न')}</button>
        <button type="button" onClick={() => onJump('set')}>{t('सूर्यास्त')}</button>
        <button type="button" onClick={onNow}>{t('अभी')}</button>
        <span id="liveclock" className={`live${isLive ? ' on' : ''}`}>
          {t(liveClockStr)}
        </span>
        <output id="timeout" htmlFor="slider">
          {hm(minutes)}
        </output>
      </div>
      <label htmlFor="slider" hidden>{t('दिन का समय')}</label>
      <input
        id="slider"
        type="range"
        min="0"
        max="1439"
        step="1"
        value={minutes}
        onChange={(e) => onSetMinutes(+e.target.value)}
      />
      <canvas
        ref={chartRef}
        id="chart"
        role="img"
        aria-label={t('दिन भर सूर्य और चन्द्र की ऊँचाई')}
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          onSetMinutes(clamp((e.clientX - r.left - CH.L) / (r.width - CH.L - CH.R), 0, 1) * 1440);
        }}
      />
      <p className="legend">
        <span><i className="lg" style={{ background: '#FFC933' }} />{t('सूर्य की ऊँचाई')}</span>
        <span><i className="lg" style={{ background: '#E9EDF7' }} />{t('चन्द्र की ऊँचाई')}</span>
        <span>{t('0° से नीचे का भाग क्षितिज के नीचे है। ग्राफ़ पर छूकर समय चुनें।')}</span>
      </p>
    </section>
  );
}
