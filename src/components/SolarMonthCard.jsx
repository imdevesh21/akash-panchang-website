'use client';
import React from 'react';
import { stamp, deg, dm } from '../utils/format.js';

export default function SolarMonthCard({ r, t }) {
  if (!r) return null;
  const rows = [
    ['गते', r.sun.gate],
    ['मास', r.sun.solarMonth],
    ['ऋतु', r.sun.ritu],
    ['सूर्योदय', stamp(r.sunrise)],
    ['सूर्यास्त', stamp(r.sunset)],
    ['सूर्य भोगांश', deg(r.sun.trop)],
    ['सूर्य राशि (निरयन)', `${r.sun.rashi} ${dm(r.sun.sid % 30)}`],
  ];

  return (
    <section className="win">
      <header>
        <h2>{t('सूर्य मास')}</h2>
      </header>
      <dl className="kv">
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt>{t(k)}</dt>
            <dd>{t(String(v))}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
