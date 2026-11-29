'use client';
import React, { useState, useEffect } from 'react';
import { SITE } from '../utils/format.js';

export default function DailyMantra({ mantra, t }) {
  const [draft, setDraft] = useState('');
  const [savedText, setSavedText] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const key = mantra ? `bb:${mantra.v}${mantra.ref.join('-')}` : '';

  useEffect(() => {
    if (!mantra) return;
    let stored = '';
    try {
      stored = localStorage.getItem(key) || '';
    } catch {}
    const initial = stored || mantra.bhavarth || '';
    setSavedText(initial);
    setDraft(initial);
    setStatusMsg('');
  }, [mantra, key]);

  if (!mantra) return null;

  const nm = {
    rv: ['ऋग्वेद', 'मण्डल', 'सूक्त', 'मन्त्र'],
    yv: ['यजुर्वेद', 'अध्याय', 'मन्त्र'],
    av: ['अथर्ववेद', 'काण्ड', 'सूक्त', 'मन्त्र'],
  }[mantra.v];

  const link =
    mantra.v === 'rv'
      ? `${SITE}rigveda/${mantra.ref.join('/')}`
      : SITE + (mantra.v === 'yv' ? 'yajurveda_info' : 'atharvaveda_info');

  const handleSave = () => {
    const val = draft.trim();
    setSavedText(val);
    try {
      localStorage.setItem(key, val);
      setStatusMsg('सहेज लिया (केवल इस ब्राउज़र में)');
    } catch {
      setStatusMsg('यहाँ सहेजना सम्भव नहीं, पर पाठ ऊपर दिख रहा है');
    }
  };

  const handleRemove = () => {
    setDraft('');
    setSavedText('');
    try {
      localStorage.removeItem(key);
    } catch {}
    setStatusMsg('हटा दिया');
  };

  return (
    <section className="mantra" id="mantra">
      <header>
        <h2>{t('आज का वेद मन्त्र')}</h2>
      </header>
      <p className="mn">{t(mantra.name)}</p>
      <blockquote>
        {mantra.text.split('\n').map((line, i) => (
          <React.Fragment key={i}>
            {i > 0 && <br />}
            {line}
          </React.Fragment>
        ))}
      </blockquote>
      <p className="mr">
        {t(nm[0])} · {mantra.ref.map((x, i) => `${t(nm[i + 1])} ${x}`).join(' · ')}
      </p>
      <p className="sa">
        <span className="lab">{t('सरल अर्थ')}</span>
        {t(mantra.bhav)}
      </p>
      <div className="bb">
        <span className="lab om">{t('ॐ भावार्थभाषाः')}</span>
        {savedText && <span className="bbn">{t('आर्य समाज की वैदिक दृष्टि से संक्षिप्त भावार्थ')}</span>}
        <p className={`bbt${savedText ? '' : ' dim'}`}>
          {savedText
            ? savedText.split('\n').map((l, i) => (
                <React.Fragment key={i}>
                  {i > 0 && <br />}
                  {t(l)}
                </React.Fragment>
              ))
            : t('इस मन्त्र का भावार्थभाषाः वेद.com के मन्त्र-पृष्ठ पर लिखा मिलता है। नीचे से उसे चिपकाकर यहीं सहेजें।')}
        </p>
        <details className="bbe" open={!savedText}>
          <summary>{t(savedText ? 'बदलें' : 'भावार्थभाषाः जोड़ें')}</summary>
          <textarea
            rows="5"
            aria-label={t('भावार्थभाषाः')}
            placeholder={t('वेद.com से भावार्थभाषाः यहाँ चिपकाएँ')}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
          <div className="bbr">
            <button type="button" className="bbs" onClick={handleSave}>
              {t('सहेजें')}
            </button>
            <button type="button" className="bbc" onClick={handleRemove}>
              {t('हटाएँ')}
            </button>
            <span className="note">{statusMsg ? t(statusMsg) : ''}</span>
          </div>
        </details>
      </div>
      <p className="mc">
        <a className="btn" href={link} target="_blank" rel="noopener noreferrer">
          {t('वेद.com पर पढ़ें ↗')}
        </a>
      </p>
    </section>
  );
}
