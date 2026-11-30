'use client';
import React, { useState, useEffect } from 'react';
import { SITE } from '../utils/format.js';
import { askAkashAI } from '../api/client.js';
import { buildWhatsAppSandesh } from '../utils/whatsappTemplate.js';

export default function DailyMantra({ mantra, activeCity, mantras, dayBase, userName = '', lang = 'hi', t }) {
  const [draft, setDraft] = useState('');
  const [savedText, setSavedText] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [speaking, setSpeaking] = useState(false);
  const [reflection, setReflection] = useState('');
  const [reflectLoading, setReflectLoading] = useState(false);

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
    setReflection('');
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
    }
  }, [mantra, key]);

  const toggleSpeak = () => {
    if (typeof window === 'undefined' || !window.speechSynthesis || !mantra) return;
    const synth = window.speechSynthesis;
    if (speaking) {
      synth.cancel();
      setSpeaking(false);
      return;
    }
    synth.cancel();
    const textToRead =
      lang === 'en'
        ? `${t(mantra.name)}. ${t(mantra.bhav)}`
        : `${mantra.name}। ${mantra.text.replace(/\n/g, ' ')}। सरल अर्थ: ${mantra.bhav}`;
    const u = new SpeechSynthesisUtterance(textToRead);
    u.lang = lang === 'en' ? 'en-IN' : 'hi-IN';
    u.rate = 0.92;
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    setSpeaking(true);
    synth.speak(u);
  };

  const handleReflection = async () => {
    if (!mantra || reflectLoading) return;
    setReflectLoading(true);
    try {
      const prompt =
        lang === 'en'
          ? `Give a short 3-line practical reflection for daily life today based on today's Veda Mantra (${mantra.name}): ${mantra.bhav}`
          : `आज के वेद मन्त्र (${mantra.name}) के आधार पर दैनिक जीवन के लिए 3 पंक्तियों का सरल और व्यावहारिक संदेश दें: ${mantra.bhav}`;
      const res = await askAkashAI({ message: prompt, lang });
      setReflection(res.reply || '');
    } catch {
      setReflection(lang === 'en' ? mantra.bhav : mantra.bhavarth || mantra.bhav);
    } finally {
      setReflectLoading(false);
    }
  };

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
      {reflection && (
        <div className="mantra-ref">
          <b>✨ {lang === 'en' ? 'Daily Reflection' : 'दैनिक जीवन में अर्थ'}</b>
          <p>{reflection}</p>
        </div>
      )}
      <div className="mc-row">
        <button type="button" className="ai-mini" onClick={toggleSpeak}>
          {speaking ? (lang === 'en' ? '⏹ Stop' : '⏹ रोकें') : lang === 'en' ? '🔊 Listen' : '🔊 सुनें'}
        </button>
        <button type="button" className="ai-mini" disabled={reflectLoading} onClick={handleReflection}>
          {reflectLoading ? '…' : lang === 'en' ? '✨ Daily Reflection' : '✨ दैनिक जीवन में अर्थ'}
        </button>
        {activeCity && mantras?.length > 0 && (
          <button
            type="button"
            className="ai-mini"
            onClick={() => {
              const sandesh = buildWhatsAppSandesh({
                userName,
                city: activeCity,
                mantras,
                y: dayBase?.y,
                m: dayBase?.m,
                d: dayBase?.d,
              });
              window.open(`https://wa.me/?text=${encodeURIComponent(sandesh)}`, '_blank', 'noopener');
            }}
          >
            📲 {lang === 'en' ? 'Share on WhatsApp' : 'WhatsApp संदेश भेजें'}
          </button>
        )}
        <a className="btn" href={link} target="_blank" rel="noopener noreferrer">
          {t('वेद.com पर पढ़ें ↗')}
        </a>
      </div>
    </section>
  );
}
