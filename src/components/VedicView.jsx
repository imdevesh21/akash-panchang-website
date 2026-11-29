'use client';
import React, { useState } from 'react';
import { NIY } from '../utils/format.js';

export default function VedicView({ t }) {
  const [openSet, setOpenSet] = useState({});
  const toggle = (i) => setOpenSet((prev) => ({ ...prev, [i]: !prev[i] }));

  return (
    <section className="win arya wide">
      <div className="hero">
        <div className="bigom" aria-hidden="true">ॐ</div>
        <div className="motto">
          {t('कृण्वन्तो विश्वमार्यम्')}
          <small>{t('(ऋग्वेद 9.63.5) संसार को श्रेष्ठ बनाते चलो · वेदों की ओर लौटो')}</small>
        </div>
      </div>
      <p className="note2">{t('आर्य समाज के दस नियम: किसी नियम को छूने पर पूरा पाठ खुलता है।')}</p>
      <div className="niy">
        {NIY.map((n, i) => {
          const isOpen = !!openSet[i];
          return (
            <button key={i} type="button" aria-expanded={isOpen} onClick={() => toggle(i)}>
              <b>{i + 1}</b>
              <span className="short">{t(n[0])}</span>
              <span className="full">{t(n[1])}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
