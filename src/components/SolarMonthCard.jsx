'use client';
import React from 'react';
import { names } from '../../shared/panchangEngine.js';
import { stamp, deg, dm } from '../utils/format.js';
import { SunGateBadge } from './PanchangBadges.jsx';

export default function SolarMonthCard({ r, t }) {
  if (!r) return null;
  const rashiIdx = Math.floor(r.sun.trop / 30) % 12;
  const rows = [
    ['गते', <SunGateBadge key="gate" n={r.sun.gate} size="sm" />],
    ['मास', t(r.sun.solarMonth)],
    ['ऋतु', t(r.sun.ritu)],
    ['सूर्योदय', stamp(r.sunrise)],
    ['सूर्यास्त', stamp(r.sunset)],
    ['सूर्य भोगांश', deg(r.sun.trop)],
    ['सूर्य राशि', `${t(names.rashi[rashiIdx])} ${dm(r.sun.trop % 30)}`],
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
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
