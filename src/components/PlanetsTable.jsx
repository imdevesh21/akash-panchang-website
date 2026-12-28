'use client';
import React from 'react';
import { names, ayanamsa } from '../../shared/panchangEngine.js';
import { BODY, dm, n360 } from '../utils/format.js';

export default function PlanetsTable({ skyData, zodiacList, ms, sel, sel2, compareMode, onPickBody, t }) {
  if (!skyData || !zodiacList) return null;
  const ay = ms ? ayanamsa(ms) : 0;

  return (
    <section className="win">
      <header>
        <h2>{t('आकाश में ग्रह')}</h2>
      </header>
      <table className="planets" id="planets">
        <thead>
          <tr>
            <th></th>
            <th>{t('ऊँचाई')}</th>
            <th>{t('राशि')}</th>
          </tr>
        </thead>
        <tbody>
          {skyData.bodies.map((b) => {
            const z = zodiacList.find((x) => x.id === b.id);
            const lon = z ? n360(z.sid + ay) : 0;
            const cls = [b.alt > 0 ? '' : 'dn', b.id === sel ? 'sel' : '', b.id === sel2 ? 'sel2' : ''].filter(Boolean).join(' ');
            return (
              <tr key={b.id} className={cls}>
                <th scope="row">
                  <button
                    type="button"
                    className="pick"
                    onClick={(e) => onPickBody(b.id, compareMode || e.shiftKey)}
                  >
                    <i style={{ background: BODY[b.id][1] }} />
                    {t(BODY[b.id][0])}
                  </button>
                </th>
                <td>{b.alt.toFixed(1)}°</td>
                <td>{z ? `${t(names.rashi[Math.floor(lon / 30)])} ${dm(lon % 30)}` : '—'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="note">{t('किसी नाम को छूने पर आकाश उसी की ओर घूम जाता है। राशियाँ ऋतुबद्ध भोगांश से हैं।')}</p>
    </section>
  );
}
