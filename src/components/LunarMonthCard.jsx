'use client';
import React from 'react';
import { stamp, deg } from '../utils/format.js';
import { MoonPhaseBadge } from './PanchangBadges.jsx';

export default function LunarMonthCard({ r, moonLon00, t }) {
  if (!r) return null;
  const rows = [
    ['चान्द्र मास', t(r.lunar.amanta + (r.lunar.adhika ? ' (अधिक)' : ''))],
    ['पक्ष', t(r.lunar.paksha)],
    [
      'तिथि',
      <span key="ti">
        <MoonPhaseBadge num={r.tithi[0].num} />
        {t(r.tithi[0].name)}
      </span>,
    ],
    ['तिथ्यान्त काल', stamp(r.tithi[0].endMs)],
    ['चन्द्रोदय', r.moonrise ? stamp(r.moonrise) : '—'],
    ['चन्द्रास्त', r.moonset ? stamp(r.moonset) : '—'],
    ['चन्द्र भोगांश', deg(moonLon00)],
  ];

  return (
    <section className="win">
      <header>
        <h2>{t('चंद्र मास')}</h2>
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
