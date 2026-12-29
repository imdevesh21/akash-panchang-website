'use client';
import React from 'react';
import { NAKTABLE } from '../../shared/panchangEngine.js';

const fmt3 = (x) => {
  const a = x.split(' ');
  return `${a[0]}° ${a[1]}′ ${a[2]}″`;
};

export default function YogataraTable({ currentNak, t }) {
  return (
    <section className="win wide">
      <header>
        <h2>{t('नक्षत्र विवरण: 28 योगतारा')}</h2>
      </header>
      <table className="planets">
        <thead>
          <tr>
            <th>{t('क्र.')}</th>
            <th>{t('नक्षत्र')}</th>
            <th>{t('योगतारा')}</th>
            <th>{t('भोगांश')}</th>
            <th>{t('शर')}</th>
            <th>{t('विस्तार')}</th>
          </tr>
        </thead>
        <tbody>
          {NAKTABLE.map((q, i) => (
            <tr key={q[0]} className={q[0] === currentNak ? 'sel' : ''}>
              <td>{i + 1}</td>
              <td>{t(q[0])}</td>
              <td>{q[2]}</td>
              <td>{fmt3(q[3])}</td>
              <td>{fmt3(q[4])}</td>
              <td>{fmt3(q[1])}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="note">
        {t('हर नक्षत्र अपने योगतारा के ऋतुबद्ध भोगांश से अगले योगतारा तक माना गया है। आकाश में इन्हीं भोगांश और शर पर योगतारा चिह्नित हैं। चन्द्र जिस नक्षत्र में है वह पंक्ति चमकती है।')}
      </p>
    </section>
  );
}
