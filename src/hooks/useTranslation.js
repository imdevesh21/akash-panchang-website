'use client';
import { useState, useCallback, useEffect } from 'react';
import { WORDS, PHRASES } from '../data/translations.js';

const LS_KEY = 'pj_lang';
const DEV = /[ऀ-ॿ]/;
const PH_KEYS = Object.keys(PHRASES).sort((a, b) => b.length - a.length);

const RULES = [
  [/अयन का (\d+(?:\.\d+)?)% बीत चुका \((\d+) दिन बीते, (\d+) दिन शेष, कुल (\d+(?:\.\d+)?) दिन\)/g, 'Ayana is $1% complete ($2 days passed, $3 days left, $4 days in total)'],
  [/राहु काल (\S+) से (\S+) · अभिजित् मुहूर्त (\S+) से (\S+)/g, 'Rahu Kaal $1 to $2 · Abhijit Muhurta $3 to $4'],
  [/अयन का (\d+(?:\.\d+)?) प्रतिशत बीता/g, 'Ayana $1 percent complete'],
  [/(\d{4}-\d{2}-\d{2} \d{2}:\d{2}(?::\d{2})?|\d{1,2}:\d{2}(?::\d{2})?) तक/g, 'until $1'],
  [/(\d{1,2}) (जनवरी|फ़रवरी|मार्च|अप्रैल|मई|जून|जुलाई|अगस्त|सितम्बर|अक्टूबर|नवम्बर|दिसम्बर) (\d{4})/g, (_m, d, mo, y) => `${d} ${WORDS[mo] || mo} ${y}`],
  [/(\d+(?:\.\d+)?)° (उत्तर|दक्षिण)/g, (_m, d, h) => `${d}° ${WORDS[h] || h}`],
  [/(\d+)° ?(\d+)(?:′|') ?(?:(\d+(?:\.\d+)?)")?\s*(उत्तर|दक्षिण)\b/g, (_m, d, mi, _s, h) => `${d}°${mi}′ ${WORDS[h] || h}`],
  [/°(उ|द)(?![ऀ-ॿ])/g, (_m, h) => `°${h === 'उ' ? 'N' : 'S'}`],
  [/°पू(?![ऀ-ॿ])/g, '°E'],
];

const trCache = new Map();

export function translateHiToEn(s) {
  if (!s || typeof s !== 'string' || !DEV.test(s)) return s;
  if (trCache.has(s)) return trCache.get(s);

  let out = s;
  const key = s.trim();
  if (PHRASES[key] !== undefined) {
    out = s.replace(key, PHRASES[key]);
  } else {
    for (let i = 0; i < RULES.length; i++) out = out.replace(RULES[i][0], RULES[i][1]);
    for (let i = 0; i < PH_KEYS.length; i++) {
      const k = PH_KEYS[i];
      if (out.includes(k)) out = out.split(k).join(PHRASES[k]);
    }
    if (DEV.test(out)) {
      let unknown = false;
      out = out.replace(/[ऀ-ॿ]+/g, (w) => {
        if (WORDS[w] !== undefined) return WORDS[w];
        unknown = true;
        return w;
      });
      if (unknown && s.length > 40) out = s;
    }
  }
  if (trCache.size > 6000) trCache.clear();
  trCache.set(s, out);
  return out;
}

export function useTranslation() {
  const [lang, setLangState] = useState('hi');

  useEffect(() => {
    try {
      if (localStorage.getItem(LS_KEY) === 'en') setLangState('en');
    } catch {}
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang === 'en' ? 'en' : 'hi';
    document.documentElement.classList.toggle('en', lang === 'en');
    document.title = lang === 'en' ? 'Akash Panchang' : 'आकाश पंचांग';
  }, [lang]);

  const setLang = useCallback((next) => {
    setLangState(next);
    try {
      localStorage.setItem(LS_KEY, next);
    } catch {}
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === 'en' ? 'hi' : 'en');
  }, [lang, setLang]);

  const t = useCallback((str) => (lang === 'en' ? translateHiToEn(str) : str), [lang]);

  return { lang, setLang, toggleLang, t };
}
