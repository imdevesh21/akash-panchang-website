'use client';
import React, { useState } from 'react';

export default function RecapStrip({ prevSlides, t }) {
  const [open, setOpen] = useState(false);
  if (!prevSlides || !prevSlides.length) return null;

  const last = prevSlides[prevSlides.length - 1];

  return (
    <div className={`recap${open ? ' open' : ''}`}>
      <button type="button" className="rc-h" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span className="rc-l">↶ {t(last.label)}</span>
        <span className="rc-c">
          {last.chips.map((c, i) => (
            <span className="rc-chip" key={i}>
              <em>{t(c[0])}</em>
              {t(String(c[1]))}
            </span>
          ))}
        </span>
        <span className="rc-t">{t('अब तक का सार')}</span>
      </button>
      <div className="rc-all">
        {prevSlides.map((s) => (
          <div className="rc-sec" key={s.label}>
            <b>{t(s.label)}</b>
            {s.chips.map((c, i) => (
              <span className="rc-chip" key={i}>
                <em>{t(c[0])}</em>
                {t(String(c[1]))}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
