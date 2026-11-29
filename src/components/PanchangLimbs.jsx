'use client';
import React from 'react';
import { stamp } from '../utils/format.js';

function SegList({ list, showPaksha, t }) {
  return list.map((s, i) => (
    <div className="seg" key={i}>
      <b>{t((showPaksha ? s.paksha + ' ' : '') + s.name)}</b>
      <span>{t(`${stamp(s.endMs)} तक`)}</span>
    </div>
  ));
}

export default function PanchangLimbs({ r, t }) {
  if (!r) return null;
  return (
    <section className="win wide">
      <header>
        <h2>{t('पंचांग के पाँच अंग')}</h2>
      </header>
      <div className="five">
        <div>
          <small>{t('वार')}</small>
          <div className="seg">
            <b>{t(r.vaar)}</b>
          </div>
        </div>
        <div>
          <small>{t('तिथि')}</small>
          <SegList list={r.tithi} showPaksha t={t} />
        </div>
        <div>
          <small>{t('नक्षत्र')}</small>
          <SegList list={r.nakshatra} t={t} />
        </div>
        <div>
          <small>{t('योग')}</small>
          <SegList list={r.yoga} t={t} />
        </div>
        <div>
          <small>{t('करण')}</small>
          <SegList list={r.karana} t={t} />
        </div>
      </div>
      <p className="note">
        {t(`राहु काल ${stamp(r.rahu.from).slice(11)} से ${stamp(r.rahu.to).slice(11)} · अभिजित् मुहूर्त ${stamp(r.abhijit.from).slice(11)} से ${stamp(r.abhijit.to).slice(11)}`)}
      </p>
    </section>
  );
}
