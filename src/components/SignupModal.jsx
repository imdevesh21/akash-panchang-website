'use client';
import React, { useState, useMemo, useEffect } from 'react';
import { compute, IST } from '../../shared/panchangEngine.js';
import { loginWithFirebaseToken, logoutUser } from '../api/client.js';
import {
  isFirebaseConfigured,
  signInWithGoogle,
  signInWithEmail,
  signUpWithEmail,
  resetPasswordEmail,
  firebaseSignOut,
} from '../lib/firebaseClient.js';
import { cityLabel, MON, VAAR, pad } from '../utils/format.js';

function clockLabel(ms, baseDay) {
  const d = new Date(ms + IST);
  const h = d.getUTCHours();
  const m = d.getUTCMinutes();
  const part = h < 4 ? 'रात' : h < 12 ? 'सुबह' : h < 16 ? 'दोपहर' : h < 19 ? 'शाम' : 'रात';
  const h12 = h % 12 || 12;
  const same = d.getUTCDate() === baseDay.d && d.getUTCMonth() === baseDay.m;
  return `${same ? '' : `${d.getUTCDate()} ${MON[d.getUTCMonth()]} को `}${part} ${h12}:${pad(m)} बजे`;
}

function buildDailyMessage(user, cities, mantras) {
  if (!user || !cities.length || !mantras.length) return '';
  const n = new Date(Date.now() + IST);
  const y = n.getUTCFullYear();
  const m = n.getUTCMonth();
  const d = n.getUTCDate();
  const c = cities[user.city] || cities[0];
  const r = compute(y, m, d, c[1], c[2], 0);
  if (!r) return 'संदेश बनाने में समस्या आई।';
  const base = { m, d };
  const t0 = r.tithi[0], t1 = r.tithi[1], k0 = r.nakshatra[0], k1 = r.nakshatra[1];
  const idx = Math.floor(Date.UTC(y, m, d) / 86400000);
  const mt = mantras[((idx % mantras.length) + mantras.length) % mantras.length];
  const wd = new Date(Date.UTC(y, m, d)).getUTCDay();

  return [
    `🙏 नमस्ते${user.name ? ' ' + user.name : ''}!`,
    '',
    `🌅 आज का पंचांग — ${VAAR[wd]}, ${d} ${MON[m]} ${y} (${c[0]})`,
    '',
    `📅 तिथि: ${t0.paksha} ${t0.name} — ${clockLabel(t0.endMs, base)} तक${t1 ? `, फिर ${t1.paksha} ${t1.name}` : ''}`,
    `☀️ गते: ${r.sun.gate} ${r.sun.solarMonth} (${r.sun.ritu} ऋतु)`,
    `⭐ नक्षत्र: ${k0.name} — ${clockLabel(k0.endMs, base)} तक${k1 ? `, फिर ${k1.name}` : ''}`,
    `🌄 सूर्योदय ${clockLabel(r.sunrise, base).replace(' बजे', '')} · सूर्यास्त ${clockLabel(r.sunset, base)}`,
    '',
    `🕉️ दिन की शुरुआत के लिए वेद मन्त्र (${mt.name}):`,
    mt.text,
    '',
    `भावार्थ: ${mt.bhavarth || mt.bhav}`,
    '',
    'शुभ दिन! ॐ',
  ].join('\n');
}

function mapFirebaseError(err) {
  const code = err?.code || '';
  if (code === 'auth/popup-closed-by-user') return 'लॉगिन विंडो बन्द कर दी गई।';
  if (code === 'auth/invalid-email') return 'कृपया सही ईमेल पता लिखें।';
  if (code === 'auth/user-not-found' || code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
    return 'ईमेल या पासवर्ड गलत है।';
  }
  if (code === 'auth/email-already-in-use') return 'यह ईमेल पहले से पंजीकृत है। कृपया लॉगिन करें।';
  if (code === 'auth/weak-password') return 'पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।';
  if (code === 'auth/unauthorized-domain') return 'यह डोमेन Firebase Console में Authorized Domains में जोड़ना होगा।';
  if (code === 'auth/configuration-not-found') {
    return 'Firebase Console में Authentication अभी चालू नहीं है। कृपया Authentication → Get Started पर जाकर Google और Email/Password चालू करें।';
  }
  if (code === 'auth/operation-not-allowed') {
    return 'यह लॉगिन विकल्प (Email/Password या Google) Firebase Console में Sign-in method में Enable नहीं है। कृपया उसे चालू करें।';
  }
  return err?.message || 'लॉगिन करने में समस्या आई।';
}

export default function SignupModal({
  open,
  onClose,
  user,
  onSaveUser,
  onClearUser,
  cities,
  selectedCityIdx,
  onSelectCity,
  mantras,
  t,
}) {
  const [authTab, setAuthTab] = useState('signin'); // 'signin' | 'signup'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [city, setCity] = useState(selectedCityIdx);
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (open) {
      setCity(user?.city ?? selectedCityIdx);
      setError('');
      setInfoMsg('');
    }
  }, [open, user, selectedCityIdx]);

  const msg = useMemo(() => buildDailyMessage(user, cities, mantras), [user, cities, mantras]);

  if (!open) return null;

  const completeBackendSession = async (idToken) => {
    const res = await loginWithFirebaseToken({ idToken, cityIndex: +city });
    if (res?.ok && res.user) {
      onSaveUser(res.user);
      onSelectCity(+city);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setInfoMsg('');
    setSubmitting(true);
    try {
      const idToken = await signInWithGoogle();
      await completeBackendSession(idToken);
    } catch (err) {
      setError(mapFirebaseError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfoMsg('');
    if (!email.trim() || !password) {
      setError('कृपया ईमेल और पासवर्ड लिखें।');
      return;
    }
    setSubmitting(true);
    try {
      const idToken =
        authTab === 'signup'
          ? await signUpWithEmail(name, email.trim(), password)
          : await signInWithEmail(email.trim(), password);
      await completeBackendSession(idToken);
    } catch (err) {
      setError(mapFirebaseError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    setError('');
    setInfoMsg('');
    if (!email.trim()) {
      setError('पासवर्ड रीसेट के लिए पहले अपना ईमेल लिखें।');
      return;
    }
    setSubmitting(true);
    try {
      await resetPasswordEmail(email.trim());
      setInfoMsg('पासवर्ड रीसेट लिंक आपके ईमेल पर भेज दिया गया है।');
    } catch (err) {
      setError(mapFirebaseError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    setSubmitting(true);
    await firebaseSignOut();
    try {
      await logoutUser();
    } catch {}
    onClearUser();
    setSubmitting(false);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(msg);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  return (
    <div id="login" role="dialog" aria-modal="true" onClick={(e) => { if (e.target.id === 'login') onClose(); }}>
      <div className="lgc">
        <button type="button" className="lgclose" aria-label="Close" onClick={onClose}>✕</button>
        <div className="om">ॐ</div>

        {!user ? (
          <>
            <h2>{t('आकाश पंचांग में आपका स्वागत है')}</h2>
            <p className="sub">{t('अपने Firebase खाते (Google या ईमेल) से लॉगिन करें और अपने शहर का दैनिक पंचांग व वेद मन्त्र पाएँ।')}</p>

            {!isFirebaseConfigured && (
              <div className="lgwarn">
                Firebase keys missing. Copy <code>.env.example</code> to <code>.env.local</code> and add your <code>NEXT_PUBLIC_FIREBASE_*</code> values.
              </div>
            )}

            <button
              type="button"
              className="lggoogle"
              disabled={submitting || !isFirebaseConfigured}
              onClick={handleGoogle}
            >
              <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
                <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"/>
                <path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z"/>
                <path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238A11.91 11.91 0 0 1 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z"/>
                <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 0 1-4.087 5.571l.003-.002 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z"/>
              </svg>
              <span>{t('Google से लॉगिन करें')}</span>
            </button>

            <div className="lgdiv"><span>{t('या ईमेल से')}</span></div>

            <div className="lgtabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={authTab === 'signin'}
                className={authTab === 'signin' ? 'on' : ''}
                onClick={() => { setAuthTab('signin'); setError(''); }}
              >
                {t('लॉगिन')}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={authTab === 'signup'}
                className={authTab === 'signup' ? 'on' : ''}
                onClick={() => { setAuthTab('signup'); setError(''); }}
              >
                {t('नया खाता')}
              </button>
            </div>

            <form onSubmit={handleEmailSubmit} noValidate>
              {authTab === 'signup' && (
                <>
                  <label htmlFor="lgn">{t('नाम (वैकल्पिक)')}</label>
                  <input
                    id="lgn"
                    type="text"
                    autoComplete="name"
                    maxLength={40}
                    placeholder={t('आपका शुभ नाम')}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </>
              )}
              <label htmlFor="lge-mail">{t('ईमेल')}</label>
              <input
                id="lge-mail"
                type="email"
                autoComplete="email"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <label htmlFor="lgp-pass">{t('पासवर्ड')}</label>
              <input
                id="lgp-pass"
                type="password"
                autoComplete={authTab === 'signup' ? 'new-password' : 'current-password'}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <label htmlFor="lgc">{t('आपका शहर')}</label>
              <select id="lgc" value={city} onChange={(e) => setCity(+e.target.value)}>
                {cities.map((c, i) => (
                  <option key={c[0] + i} value={i}>{t(cityLabel(c))}</option>
                ))}
              </select>

              <div className="lge" role="alert">{error ? t(error) : ''}</div>
              {infoMsg && <p className="sub" style={{ color: '#8FE0A8', margin: '4px 0 0' }}>{t(infoMsg)}</p>}

              <button className="lgb" type="submit" disabled={submitting || !isFirebaseConfigured}>
                {submitting ? '…' : t(authTab === 'signup' ? 'खाता बनाएँ' : 'लॉगिन करें')}
              </button>
            </form>

            <div className="lgx">
              {authTab === 'signin' && (
                <>
                  <button type="button" onClick={handleForgotPassword} disabled={!isFirebaseConfigured}>
                    {t('पासवर्ड भूल गए?')}
                  </button>
                  {' · '}
                </>
              )}
              <button
                type="button"
                onClick={() => {
                  try { sessionStorage.setItem('pj_skip', '1'); } catch {}
                  onClose();
                }}
              >
                {t('बिना लॉगिन के पंचांग देखें')}
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="lgprof">
              {user.photoURL && <img src={user.photoURL} alt="" className="lgav" referrerPolicy="no-referrer" />}
              <div>
                <h2>{t(`स्वागत है${user.name ? ', ' + user.name : ''} 🙏`)}</h2>
                <p className="sub" style={{ marginBottom: 0 }}>{user.email || (user.phone ? `+91 ${user.phone}` : '')}</p>
              </div>
            </div>
            <div className="lgm">{msg}</div>
            <div className="lgrow">
              <button className="lgb" type="button" onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener')}>
                {t('WhatsApp पर भेजें')}
              </button>
              <button className="lgb alt" type="button" onClick={handleCopy}>
                {copied ? t('कॉपी हो गया ✓') : t('संदेश कॉपी करें')}
              </button>
            </div>
            <button className="lgb alt" type="button" style={{ marginTop: 8 }} onClick={onClose}>
              {t('पंचांग देखें')}
            </button>
            <div className="lgx">
              <button type="button" disabled={submitting} onClick={handleLogout}>{t('लॉगआउट करें')}</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
