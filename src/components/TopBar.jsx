'use client';
import React from 'react';
import { cityLabel } from '../utils/format.js';

export default function TopBar({
  off,
  onTabChange,
  dateStr,
  onDateChange,
  cities,
  cityIdx,
  onCityChange,
  user,
  onOpenUser,
  onGoHome,
  lang,
  onToggleLang,
  t,
}) {
  const tabs = [
    { o: -1, label: 'बीता कल' },
    { o: 0, label: 'आज' },
    { o: 1, label: 'आने वाला कल' },
  ];

  return (
    <header className="bar">
      <h1>
        <a
          href="/"
          className="brand-home"
          onClick={(e) => {
            if (onGoHome) {
              e.preventDefault();
              onGoHome();
            }
          }}
        >
          <span className="omh">ॐ</span> {t('श्री मोहन कृति आर्ष पत्रकम्')}
        </a>
      </h1>
      <div className="tabs" role="tablist" aria-label={t('दिन')}>
        {tabs.map((tab) => {
          const on = off === tab.o;
          return (
            <button
              key={tab.o}
              className={`tab${on ? ' on' : ''}`}
              role="tab"
              aria-selected={on}
              type="button"
              onClick={() => onTabChange(tab.o)}
            >
              {t(tab.label)}
            </button>
          );
        })}
      </div>
      <label htmlFor="dateInput" hidden>
        {t('तारीख़')}
      </label>
      <input id="dateInput" type="date" value={dateStr} onChange={(e) => onDateChange(e.target.value)} />
      <label htmlFor="city" hidden>
        {t('स्थान')}
      </label>
      <select id="city" value={cityIdx} onChange={(e) => onCityChange(+e.target.value)}>
        {cities.map((c, i) => (
          <option key={c[0] + i} value={i}>
            {t(cityLabel(c))}
          </option>
        ))}
      </select>
      <button
        type="button"
        className={`usrchip${user ? ' active' : ' guest'}`}
        onClick={onOpenUser}
      >
        {user
          ? `🙏 ${user.name || user.email || `+91 ${user.phone?.slice(0, 2)}••••`} · ${t('आज का संदेश')}`
          : `🙏 ${t('लॉगिन')}`}
      </button>
      <button
        id="langbtn"
        type="button"
        onClick={onToggleLang}
        aria-label={lang === 'en' ? 'Switch to Hindi' : 'Switch to English'}
        className="langbtn"
      >
        {lang === 'en' ? 'हिन्दी' : 'EN'}
      </button>
    </header>
  );
}
