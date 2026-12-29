'use client';
import React, { useState, useEffect, useCallback } from 'react';
import { IST, DAY, compute, festivals as computeFestivals, nakDetail as computeNakDetail, moonLonAt } from '../../shared/panchangEngine.js';
import { SunGateBadge, MoonPhaseBadge } from './PanchangBadges.jsx';
import PanchangLimbs from './PanchangLimbs.jsx';
import SolarMonthCard from './SolarMonthCard.jsx';
import LunarMonthCard from './LunarMonthCard.jsx';
import AyanaCard from './AyanaCard.jsx';
import Ayana3DCard from './Ayana3DCard.jsx';
import { NakshatraCard, FestivalsCard } from './NakshatraAndFestivals.jsx';
import LearnPanchangCard from './LearnPanchangCard.jsx';
import ShareCardModal from './ShareCardModal.jsx';

const MONH = ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितम्बर', 'अक्टूबर', 'नवम्बर', 'दिसम्बर'];
const WD = ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'];
const LUN = ['चैत्र', 'वैशाख', 'ज्येष्ठ', 'आषाढ़', 'श्रावण', 'भाद्रपद', 'आश्विन', 'कार्तिक', 'मार्गशीर्ष', 'पौष', 'माघ', 'फाल्गुन'];
const SAMV = ['प्रभव', 'विभव', 'शुक्ल', 'प्रमोद', 'प्रजापति', 'अङ्गिरा', 'श्रीमुख', 'भाव', 'युवा', 'धाता', 'ईश्वर', 'बहुधान्य', 'प्रमाथी', 'विक्रम', 'वृष', 'चित्रभानु', 'सुभानु', 'तारण', 'पार्थिव', 'व्यय',
  'सर्वजित्', 'सर्वधारी', 'विरोधी', 'विकृति', 'खर', 'नन्दन', 'विजय', 'जय', 'मन्मथ', 'दुर्मुख', 'हेमलम्बी', 'विलम्बी', 'विकारी', 'शार्वरी', 'प्लव', 'शुभकृत्', 'शोभन', 'क्रोधी', 'विश्वावसु', 'पराभव',
  'प्लवङ्ग', 'कीलक', 'सौम्य', 'साधारण', 'विरोधकृत्', 'परिधावी', 'प्रमादी', 'आनन्द', 'राक्षस', 'नल', 'पिङ्गल', 'कालयुक्त', 'सिद्धार्थी', 'रौद्र', 'दुर्मति', 'दुन्दुभि', 'रुधिरोद्गारी', 'रक्ताक्षी', 'क्रोधन', 'अक्षय'];

const pad = (n) => (n < 10 ? `0${n}` : `${n}`);
const dnum = (y, m, d) => Math.floor(Date.UTC(y, m, d) / DAY);
const ymd = (n) => {
  const x = new Date(n * DAY);
  return { y: x.getUTCFullYear(), m: x.getUTCMonth(), d: x.getUTCDate() };
};
const hmDiff = (ms, base) => {
  if (ms == null) return '--:--';
  const m = Math.max(0, Math.round((ms - base) / 60000));
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
};
const lunIdx = (nm) => {
  for (let i = 0; i < 12; i++) if (String(nm).includes(LUN[i])) return i;
  return -1;
};
const getEra = (o, r) => {
  const i = lunIdx(r.lunar.amanta);
  const old = o.m <= 3 && i >= 8;
  return { vik: o.y + (old ? 56 : 57), shaka: o.y - (old ? 79 : 78) };
};
const getSamv = (vik) => SAMV[(((vik - 2030) % 60) + 60) % 60];

export default function VedicCalendar({ ctx, activeCity, onPickDate, lang = 'hi', t }) {
  const isEn = lang === 'en';
  const [monthData, setMonthData] = useState({ start: 0, days: [], loading: true });
  const [anchorDay, setAnchorDay] = useState(() => dnum(ctx.y, ctx.m, ctx.d));
  const [selectedDay, setSelectedDay] = useState(null);
  const [shareOpen, setShareOpen] = useState(false);

  const selectedDayNum = dnum(ctx.y, ctx.m, ctx.d);

  useEffect(() => {
    setAnchorDay((prev) => {
      const { start, days } = monthData;
      if (days.length && selectedDayNum >= start && selectedDayNum < start + days.length) return prev;
      return selectedDayNum;
    });
  }, [selectedDayNum]); // eslint-disable-line react-hooks/exhaustive-deps

  const computeDay = useCallback(
    (n) => {
      const o = ymd(n);
      const key = `kdc5|${n}|${ctx.lat}|${ctx.lon}`;
      try {
        const cached = localStorage.getItem(key);
        if (cached) {
          const parsed = JSON.parse(cached);
          if (parsed?.r) return { n, o, r: parsed.r, f: parsed.f || [] };
        }
      } catch {}
      const r = compute(o.y, o.m, o.d, ctx.lat, ctx.lon, 0);
      let f = [];
      if (r) {
        try { f = computeFestivals(r, ctx.lat, ctx.lon) || []; } catch {}
        try { localStorage.setItem(key, JSON.stringify({ r, f })); } catch {}
      }
      return { n, o, r, f };
    },
    [ctx.lat, ctx.lon]
  );

  useEffect(() => {
    let cancelled = false;
    setMonthData((m) => ({ ...m, loading: true }));

    const timer = setTimeout(() => {
      if (cancelled) return;
      const d0 = computeDay(anchorDay);
      if (!d0.r) {
        setMonthData({ start: anchorDay, days: [], loading: false });
        return;
      }
      const start = anchorDay - (d0.r.sun.gate - 1);
      const days = [];
      for (let i = 0; i < 32; i++) {
        const d = computeDay(start + i);
        if (i > 0 && (!d.r || d.r.sun.gate === 1)) break;
        days.push(d);
      }
      if (!cancelled) setMonthData({ start, days, loading: false });
    }, 0);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [anchorDay, computeDay]);

  useEffect(() => {
    if (!selectedDay) return undefined;
    document.documentElement.classList.add('kd-lock');
    const onKey = (e) => {
      if (e.key === 'Escape' && !shareOpen) setSelectedDay(null);
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.documentElement.classList.remove('kd-lock');
      document.removeEventListener('keydown', onKey);
    };
  }, [selectedDay, shareOpen]);

  const { start, days, loading } = monthData;
  const first = days[0];
  const last = days[days.length - 1];
  const today = Math.floor((Date.now() + IST) / DAY);

  const e1 = first?.r ? getEra(first.o, first.r) : null;
  const e2 = last?.r ? getEra(last.o, last.r) : null;
  const sn1 = e1 ? getSamv(e1.vik) : '';
  const sn2 = e2 ? getSamv(e2.vik) : '';
  const srishti = e2 ? e2.vik + 1972947045 : 0;

  const engSpan =
    first && last
      ? first.o.m === last.o.m
        ? `${t(MONH[first.o.m])} ${last.o.y}`
        : first.o.y === last.o.y
        ? `${t(MONH[first.o.m])}–${t(MONH[last.o.m])} ${last.o.y}`
        : `${t(MONH[first.o.m])} ${first.o.y}–${t(MONH[last.o.m])} ${last.o.y}`
      : '';

  const lunSpan =
    first?.r && last?.r
      ? `${t(first.r.lunar.amanta)} ${e1.vik}${first.r.lunar.amanta === last.r.lunar.amanta && e1.vik === e2.vik ? '' : `–${t(last.r.lunar.amanta)} ${e2.vik}`}`
      : '';

  const wd0 = first ? new Date(first.n * DAY).getUTCDay() : 0;

  const handleCellClick = (d) => {
    const ds = `${d.o.y}-${pad(d.o.m + 1)}-${pad(d.o.d)}`;
    if (onPickDate) onPickDate(ds);
    setSelectedDay(d);
  };

  const selTitle = selectedDay
    ? `${t(WD[new Date(selectedDay.n * DAY).getUTCDay()])}, ${selectedDay.o.d} ${t(MONH[selectedDay.o.m])} ${selectedDay.o.y}`
    : '';
  const selCity = activeCity?.[0] ? t(activeCity[0]) : '';
  const selMs = selectedDay ? Date.UTC(selectedDay.o.y, selectedDay.o.m, selectedDay.o.d) : 0;

  return (
    <section className="win wide kd">
      <header>
        <h2>{t('वैदिक कालदर्शक')}</h2>
      </header>
      <div className="kd-nav">
        <button type="button" onClick={() => setAnchorDay(start - 1)}>
          ◀ {isEn ? 'Previous month' : 'पिछला मास'}
        </button>
        <b className="kd-ttl">
          {first?.r ? `${t(first.r.sun.solarMonth)} ${isEn ? 'month' : 'मास'} · ${engSpan}` : '…'}
        </b>
        <button type="button" onClick={() => setAnchorDay(today)}>
          {isEn ? 'Today' : 'आज'}
        </button>
        <button type="button" onClick={() => setAnchorDay(selectedDayNum)}>
          {isEn ? 'Month of selected date' : 'चुनी हुई तारीख़ का मास'}
        </button>
        <button type="button" onClick={() => setAnchorDay(start + days.length)}>
          {isEn ? 'Next month' : 'अगला मास'} ▶
        </button>
      </div>
      <p className="note kd-hint">
        {isEn
          ? 'Click any date: the panchang, month, ayana, 3D orbit, and learn panel appear in a pop-up.'
          : 'किसी भी तारीख़ पर क्लिक करें: उस तारीख़ का पंचांग, मास, अयन, 3D दृश्य और समझें पैनल एक पॉप-अप में दिखेगा।'}
      </p>
      <p className="kd-key">
        <span>
          <SunGateBadge n="☀" size="xs" />
          {isEn ? 'Inside the sun: the gate (solar day)' : 'सूर्य के भीतर: गते (सौर दिन)'}
        </span>
        <span>
          <MoonPhaseBadge num={11} />
          {isEn ? 'Moon phase: shown with the tithi' : 'चन्द्रमा की कला: तिथि के साथ'}
        </span>
      </p>

      {loading && !days.length ? (
        <p className="note">{isEn ? 'Calculating…' : 'गणना हो रही है…'}</p>
      ) : !first?.r ? (
        <p className="err">{isEn ? 'Could not calculate for this place and month.' : 'इस स्थान और मास के लिए गणना नहीं हो सकी।'}</p>
      ) : (
        <>
          <div className="kd-head">
            <p className="kd-sam">
              {isEn ? 'Srishti Samvat' : 'सृष्टि संवत्'} — {srishti} · {isEn ? 'Shaka Samvat' : 'शक संवत्'} — {e2.shaka} · {isEn ? 'Vikram Samvat' : 'विक्रम संवत्'} — {e2.vik} “{sn1 === sn2 ? sn1 : `${sn1} / ${sn2}`}”
            </p>
            <div className="kd-info">
              <div>{lunSpan}</div>
              <div>{t(first.r.sun.ayan)}</div>
              <div className="kd-big">{t(first.r.sun.solarMonth)} {isEn ? 'month' : 'मास'}</div>
              <div>{t(first.r.sun.ritu)} {isEn ? 'season' : 'ऋतु'}</div>
              <div>{engSpan}</div>
            </div>
          </div>

          <div className="kd-scroll">
            <div className="kd-grid kd-in" role="grid" aria-label="Calendar of the month">
              {WD.map((w) => (
                <div key={w} className={`kd-h${w === 'रविवार' ? ' kd-r' : ''}`}>{t(w)}</div>
              ))}
              {Array.from({ length: wd0 }).map((_, i) => (
                <div key={`empty-${i}`} className="kd-c kd-e" />
              ))}
              {days.map((d, ix) => {
                if (!d.r) return <div key={d.n} className="kd-c kd-e" />;
                const base = Date.UTC(d.o.y, d.o.m, d.o.d) - IST;
                const wd = new Date(d.n * DAY).getUTCDay();
                const ti = d.r.tithi[0];
                const nk = d.r.nakshatra[0];
                const hasFest = d.f.some((x) => x.kind !== 'व्रत');
                const pk = String(ti.paksha).includes('कृष्ण') ? (isEn ? 'Kr.' : 'कृ०') : (isEn ? 'Sh.' : 'शु०');
                const isPm = /पूर्णिमा|अमावस्या/.test(ti.name);
                const cls = [
                  'kd-c',
                  wd === 0 || hasFest ? 'kd-r' : '',
                  d.n === today ? 'kd-today' : d.n < today ? 'kd-past' : '',
                  d.n === selectedDayNum ? 'kd-sel' : '',
                ].filter(Boolean).join(' ');

                return (
                  <div
                    key={d.n}
                    className={cls}
                    style={{ '--i': ((wd0 + ix) % 7) + Math.floor((wd0 + ix) / 7) }}
                    role="gridcell"
                    tabIndex={0}
                    aria-selected={d.n === selectedDayNum}
                    onClick={() => handleCellClick(d)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleCellClick(d);
                      }
                    }}
                  >
                    <div className="kd-t">
                      <span>{hmDiff(d.r.sunrise, base)}</span>
                      <span>{hmDiff(d.r.sunset, base)}</span>
                      <span>{hmDiff(d.r.moonrise, base)}</span>
                      <span>{hmDiff(d.r.moonset, base)}</span>
                    </div>
                    <div className="kd-ti">
                      <span>
                        <MoonPhaseBadge num={ti.num} />
                        {t(d.r.lunar.amanta)} {isPm ? '' : `${pk} `}{t(ti.name)}
                      </span>
                      <span>{hmDiff(ti.endMs, base)}</span>
                    </div>
                    {d.r.tithi.length > 2 && d.r.tithi[1].endMs < d.r.nextSunrise && (
                      <div className="kd-ti kd-kshaya" title={isEn ? 'Kshaya tithi (skipped)' : 'क्षय तिथि'}>
                        <span>
                          <MoonPhaseBadge num={d.r.tithi[1].num} />
                          {isEn ? 'Kshaya: ' : 'क्ष० '}{t(d.r.tithi[1].name)}
                        </span>
                        <span>{hmDiff(d.r.tithi[1].endMs, base)}</span>
                      </div>
                    )}
                    <div className="kd-mid">
                      <SunGateBadge n={d.r.sun.gate} />
                      <span className="kd-dt">
                        <b>{d.o.d}</b>
                        <small>{t(MONH[d.o.m])}</small>
                      </span>
                    </div>
                    <div className="kd-nk">
                      <span>{t(nk.name)}</span>
                      <span>{hmDiff(nk.endMs, base)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <p className="note">
            {isEn
              ? 'Each box: top line has sunrise, sunset, moonrise, moonset. Below it, lunar month, paksha, tithi and end time. The big sun badge is the solar gate, with the Gregorian date at the right. Bottom shows nakshatra and end time.'
              : 'हर खाने में ऊपर चार समय: सूर्योदय, सूर्यास्त, चन्द्रोदय, चन्द्रास्त। उसके नीचे चान्द्र मास, पक्ष, तिथि और तिथि का अन्त। बड़ा अंक सूर्य मास का गते है, दाईं ओर अंग्रेज़ी तारीख़। सबसे नीचे नक्षत्र और नक्षत्र का अन्त। रविवार और पर्व के दिन गुलाबी।'}
          </p>

          {days.some((d) => d.f.length) && (
            <>
              <h3 className="kd-fh">{t('व्रत, पर्व एवं त्योहार')}</h3>
              <ul className="kd-fl">
                {days.filter((d) => d.f.length).map((d) => (
                  <li key={d.n}>
                    <b>{d.o.d} {t(MONH[d.o.m])}</b>
                    {d.f.map((x, fi) => (
                      <span key={fi}>
                        <span className={`tag ${x.kind === 'व्रत' ? 'v' : x.kind === 'ग्रहण' ? 'g' : 'p'}`}>{t(x.kind)}</span>
                        {t(x.name)}
                      </span>
                    ))}
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}

      {selectedDay?.r && (
        <div className="kd-detail on" role="dialog" aria-modal="true" onClick={(e) => { if (e.target === e.currentTarget) setSelectedDay(null); }}>
          <div className="kd-card" tabIndex={-1}>
            <h3 className="kd-dh">
              <span>{isEn ? 'Details for the chosen date:' : 'चुनी हुई तारीख़ का विवरण:'}</span>{' '}
              <b className="kd-dd">{selTitle}{selCity ? ` · ${selCity}` : ''}</b>
              <button type="button" className="kd-sh" onClick={() => setShareOpen(true)}>
                📤 {isEn ? 'Share' : 'साझा'}
              </button>
              <button type="button" className="kd-x" aria-label={isEn ? 'Close' : 'बन्द करें'} onClick={() => setSelectedDay(null)}>
                ✕
              </button>
            </h3>
            <div className="kd-hero">
              <div className="kd-hc">
                <SunGateBadge n={selectedDay.r.sun.gate} size="lg" />
                <span>
                  <small>{t('गते')}</small>
                  <b>{t(selectedDay.r.sun.solarMonth)} {isEn ? 'month' : 'मास'}</b>
                </span>
              </div>
              <div className="kd-hc m">
                <MoonPhaseBadge num={selectedDay.r.tithi[0].num} size="lg" />
                <span>
                  <small>{t('तिथि')}</small>
                  <b>{t(`${selectedDay.r.tithi[0].paksha} ${selectedDay.r.tithi[0].name}`)}</b>
                </span>
              </div>
            </div>
            <div className="kd-dg kd-fresh">
              <PanchangLimbs r={selectedDay.r} t={t} />
              <SolarMonthCard r={selectedDay.r} t={t} />
              <LunarMonthCard r={selectedDay.r} moonLon00={moonLonAt(selMs)} t={t} />
              <div className="kd-span2">
                <AyanaCard r={selectedDay.r} ms={selMs} t={t} />
              </div>
              <NakshatraCard nk={computeNakDetail(selectedDay.r)} t={t} />
              <Ayana3DCard r={selectedDay.r} lang={lang} t={t} />
              <FestivalsCard festivals={selectedDay.f} t={t} />
              <LearnPanchangCard r={selectedDay.r} lang={lang} t={t} />
            </div>
          </div>
        </div>
      )}

      <ShareCardModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        r={selectedDay?.r}
        mainDate={selTitle}
        cityName={selCity}
        lang={lang}
        t={t}
      />
    </section>
  );
}
