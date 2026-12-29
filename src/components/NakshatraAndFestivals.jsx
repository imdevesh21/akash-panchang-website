'use client';
import React from 'react';
import { stamp, dm } from '../utils/format.js';

export function NakshatraCard({ nk, t }) {
  if (!nk) return null;
  const rows = [
    ['नक्षत्र', nk.name],
    ['योगतारा', nk.star],
    ['नक्षत्र का विस्तार', dm(nk.span)],
    ['नक्षत्रान्त काल', stamp(nk.endMs)],
    ['अगला नक्षत्र', nk.next],
  ];

  return (
    <section className="win">
      <header>
        <h2>{t('नक्षत्र विवरण')}</h2>
      </header>
      <dl className="kv">
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt>{t(k)}</dt>
            <dd>{t(String(v))}</dd>
          </div>
        ))}
      </dl>
      <p className="note">
        {t('28 नक्षत्र, तारा-आधारित सीमाएँ (कैलेंडर सुधार समिति 1952 की तालिका, ऋतुबद्ध भोगांश)। हर नक्षत्र अपने योगतारा से अगले योगतारा तक चलता है, इसलिए विस्तार असमान हैं।')}
      </p>
    </section>
  );
}

export function FestivalsCard({ festivals, t }) {
  const pv = festivals.filter((x) => x.kind !== 'व्रत');
  const vr = festivals.filter((x) => x.kind === 'व्रत');
  const all = pv.concat(vr);

  return (
    <section className="win">
      <header>
        <h2>{t('व्रत, पर्व एवं त्योहार')}</h2>
      </header>
      {all.length ? (
        <ul className="fest">
          {all.map((x, i) => (
            <li key={i}>
              <span className={`tag ${x.kind === 'व्रत' ? 'v' : x.kind === 'ग्रहण' ? 'g' : 'p'}`}>{t(x.kind)}</span>
              {t(x.name)}
            </li>
          ))}
        </ul>
      ) : (
        <p className="none">{t('आज कोई प्रमुख व्रत या पर्व नहीं है।')}</p>
      )}
    </section>
  );
}
