'use client';
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { IST, DAY, NAK28, sky, zodiac, nak28Index, moonLonAt } from '../shared/panchangEngine.js';
import { fetchCities, fetchMantras, fetchSkyData, fetchPanchang, fetchCurrentUser } from './api/client.js';
import { clamp, pad, cityLabel, hm } from './utils/format.js';
import { useTranslation } from './hooks/useTranslation.js';
import { useSlideSfx } from './hooks/useSlideSfx.js';

import TopBar from './components/TopBar.jsx';
import SkyCanvas from './components/SkyCanvas.jsx';
import TimeControls from './components/TimeControls.jsx';
import PanchangLimbs from './components/PanchangLimbs.jsx';
import SolarMonthCard from './components/SolarMonthCard.jsx';
import LunarMonthCard from './components/LunarMonthCard.jsx';
import AyanaCard, { YearScrubber } from './components/AyanaCard.jsx';
import { NakshatraCard, FestivalsCard } from './components/NakshatraAndFestivals.jsx';
import PlanetsTable from './components/PlanetsTable.jsx';
import DailyMantra from './components/DailyMantra.jsx';
import SolarSystemOrrery from './components/SolarSystemOrrery.jsx';
import VedicView from './components/VedicView.jsx';
import ZodiacWheelPanel from './components/ZodiacWheelPanel.jsx';
import EclipticMap2D from './components/EclipticMap2D.jsx';
import YogataraTable from './components/YogataraTable.jsx';
import RecapStrip from './components/RecapStrip.jsx';
import StarfieldBackground from './components/StarfieldBackground.jsx';
import SignupModal from './components/SignupModal.jsx';
import AdminPanel from './components/AdminPanel.jsx';
import AiAssistant from './components/AiAssistant.jsx';

const MON = ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितम्बर', 'अक्टूबर', 'नवम्बर', 'दिसम्बर'];

const SLIDE_DEFS = [
  ['आकाश', 'आज का आकाश, समय चलाएँ और ग्रह चुनें'],
  ['पंचांग', 'तिथि · वार · नक्षत्र · योग · करण'],
  ['मास', 'सौर और चान्द्र मास, गते, ऋतु'],
  ['अयन', 'उत्तरायण और दक्षिणायन'],
  ['नक्षत्र', 'आज का नक्षत्र और पर्व'],
  ['ग्रह', 'आकाश में ग्रह और आज का मन्त्र'],
  ['सौरमण्डल', 'ग्रहों की चाल: घुमाएँ और समय चलाएँ'],
  ['वैदिक दृष्टि', 'ॐ · आर्य समाज के दस नियम'],
  ['राशि चक्र', '28 नक्षत्र और राशियाँ'],
  ['2D चित्र', 'सभी ग्रह और नक्षत्र एक नक्शे में'],
  ['योगतारा', '28 नक्षत्रों के योगतारा'],
];

export default function App() {
  const router = useRouter();
  const { lang, toggleLang, t } = useTranslation();
  const { sfxOn, toggleSfx, playSfx } = useSlideSfx();

  // Remote data loaded via async/await + useState
  const [cities, setCities] = useState([]);
  const [mantras, setMantras] = useState([]);
  const [starCatalog, setStarCatalog] = useState(null);
  const [panchangRes, setPanchangRes] = useState(null);
  const [apiLoading, setApiLoading] = useState(true);
  const [apiError, setApiError] = useState('');

  // Date, city & time state (SSR-safe deterministic initializers; hydrated in useEffect)
  const [baseMs, setBaseMs] = useState(() => Date.UTC(2026, 10, 29));
  const [off, setOff] = useState(0);
  const [cityIdx, setCityIdx] = useState(0);
  const [gpsCoords, setGpsCoords] = useState(null);
  const [minutes, setMinutes] = useState(720);
  const [isLive, setIsLive] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [liveClockStr, setLiveClockStr] = useState('');

  // Sky view state
  const [sel, setSel] = useState('Moon');
  const [sel2, setSel2] = useState(null);
  const [view, setView] = useState({ az: 200, alt: 28, fov: 105 });
  const [fz, setFz] = useState(1);
  const [tog, setTog] = useState({ lines: true, ecl: true, nak: false, grid: false, names: true, cmp: false, open: false, full: false });

  // Slideshow state (SSR-safe)
  const [slideIdx, setSlideIdx] = useState(0);
  const [warp, setWarp] = useState({ dir: 1, trigger: 0 });
  const [showHint, setShowHint] = useState(true);

  // User session & admin modal state (SSR-safe)
  const [user, setUser] = useState(null);
  const [signupOpen, setSignupOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [aiPrompt, setAiPrompt] = useState(null);

  // Hydrate client-only state (clock, localStorage, hash, and real /api/auth/me session)
  useEffect(() => {
    document.documentElement.classList.add('ss');
    const n = new Date(Date.now() + IST);
    setBaseMs(Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate()));
    setMinutes(n.getUTCHours() * 60 + n.getUTCMinutes());

    try {
      const savedCity = localStorage.getItem('stl-city');
      if (savedCity !== null) setCityIdx(+savedCity);
    } catch {}

    const m = /^#s(\d+)$/.exec(window.location.hash);
    if (m) setSlideIdx(clamp(+m[1] - 1, 0, SLIDE_DEFS.length - 1));
    if (window.location.hash === '#admin') setAdminOpen(true);

    const ac = new AbortController();
    (async () => {
      try {
        const auth = await fetchCurrentUser(ac.signal);
        if (auth?.authenticated && auth.user) {
          setUser(auth.user);
          if (typeof auth.user.city === 'number') setCityIdx(auth.user.city);
        } else {
          const skip = sessionStorage.getItem('pj_skip') === '1';
          if (!skip) setSignupOpen(true);
        }
      } catch {
        // Ignore network abort
      }
    })();
    return () => ac.abort();
  }, []);

  // Bootstrap static APIs with async/await
  useEffect(() => {
    const ac = new AbortController();
    (async () => {
      try {
        const [cList, mList, skyCat] = await Promise.all([
          fetchCities(ac.signal),
          fetchMantras(ac.signal),
          fetchSkyData(ac.signal),
        ]);
        setCities(cList);
        setMantras(mList);
        setStarCatalog(skyCat);
      } catch (err) {
        if (err.name !== 'AbortError') setApiError(err.message);
      }
    })();
    return () => ac.abort();
  }, []);

  // Derived date object & formatted YYYY-MM-DD
  const dayBase = useMemo(() => {
    const d = new Date(baseMs + off * DAY);
    return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate() };
  }, [baseMs, off]);

  const dateStr = `${dayBase.y}-${pad(dayBase.m + 1)}-${pad(dayBase.d)}`;

  const activeCity = useMemo(() => {
    if (gpsCoords && cityIdx === cities.length) return ['आपका स्थान', gpsCoords.lat, gpsCoords.lon, '', 'gps'];
    return cities[cityIdx] || cities[0] || ['मुम्बई', 19.076, 72.8777, 'महाराष्ट्र'];
  }, [cities, cityIdx, gpsCoords]);

  const ctx = useMemo(
    () => ({ y: dayBase.y, m: dayBase.m, d: dayBase.d, lat: activeCity[1], lon: activeCity[2], name: activeCity[0] }),
    [dayBase, activeCity]
  );

  // Fetch Panchang from backend API whenever date or city changes
  useEffect(() => {
    if (!cities.length) return;
    const ac = new AbortController();
    setApiLoading(true);
    setApiError('');
    (async () => {
      try {
        const data = await fetchPanchang(
          {
            date: dateStr,
            lat: activeCity[1],
            lon: activeCity[2],
            cityName: activeCity[0],
          },
          ac.signal
        );
        setPanchangRes(data);
      } catch (err) {
        if (err.name !== 'AbortError') setApiError(err.message);
      } finally {
        setApiLoading(false);
      }
    })();
    return () => ac.abort();
  }, [dateStr, activeCity, cities.length]);

  const panchang = panchangRes?.panchang || null;
  const festivals = panchangRes?.festivals || [];
  const nakDetail = panchangRes?.nakDetail || null;
  const moonLon00 = panchangRes?.moonLon00 ?? 0;

  // Current instant in ms
  const ms = useMemo(() => Date.UTC(dayBase.y, dayBase.m, dayBase.d) - IST + minutes * 60e3, [dayBase, minutes]);

  // Fast client-side sky & zodiac for 60fps time scrubbing
  const skyData = useMemo(() => sky(ms, ctx.lat, ctx.lon), [ms, ctx.lat, ctx.lon]);
  const zodiacList = useMemo(() => zodiac(ms), [ms]);
  const curNakIdx = useMemo(() => nak28Index(moonLonAt(ms)), [ms]);

  const series = useMemo(() => {
    const s = [], m = [];
    const base = Date.UTC(dayBase.y, dayBase.m, dayBase.d) - IST;
    for (let i = 0; i <= 1440; i += 10) {
      const k = sky(base + i * 60e3, ctx.lat, ctx.lon);
      s.push(k.bodies[0].alt);
      m.push(k.bodies[1].alt);
    }
    return { sun: s, moon: m };
  }, [dayBase, ctx.lat, ctx.lon]);

  const dailyMantra = useMemo(() => {
    if (!mantras.length) return null;
    const n = Math.floor(Date.UTC(dayBase.y, dayBase.m, dayBase.d) / DAY);
    return mantras[((n % mantras.length) + mantras.length) % mantras.length];
  }, [mantras, dayBase]);

  // Live IST clock tick
  useEffect(() => {
    const tick = () => {
      const n = new Date(Date.now() + IST);
      setLiveClockStr(`भारतीय समय ${pad(n.getUTCHours())}:${pad(n.getUTCMinutes())}:${pad(n.getUTCSeconds())}`);
      const b = Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate());
      if (b !== baseMs) {
        setBaseMs(b);
        if (isLive) setOff(0);
        else setOff((o) => o - 1);
      } else if (isLive) {
        const mi = n.getUTCHours() * 60 + n.getUTCMinutes();
        setMinutes(mi);
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [baseMs, isLive]);

  // Time play animation
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setMinutes((m) => {
        if (m >= 1435) {
          setOff((o) => o + 1);
          return 0;
        }
        return m + 5;
      });
    }, 70);
    return () => clearInterval(id);
  }, [playing]);

  // Hash listener for #admin
  useEffect(() => {
    const onHash = () => {
      if (window.location.hash === '#admin') setAdminOpen(true);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // Hint auto-hide
  useEffect(() => {
    const tm = setTimeout(() => setShowHint(false), 9000);
    const hide = () => setShowHint(false);
    window.addEventListener('keydown', hide, { once: true });
    window.addEventListener('pointerdown', hide, { once: true });
    return () => {
      clearTimeout(tm);
      window.removeEventListener('keydown', hide);
      window.removeEventListener('pointerdown', hide);
    };
  }, []);

  const goSlide = useCallback(
    (next) => {
      const target = clamp(next, 0, SLIDE_DEFS.length - 1);
      if (target === slideIdx) return;
      const dir = target > slideIdx ? 1 : -1;
      playSfx(dir);
      setWarp((w) => ({ dir, trigger: w.trigger + 1 }));
      setSlideIdx(target);
      try { window.history.replaceState(null, '', `#s${target + 1}`); } catch {}
    },
    [slideIdx, playSfx]
  );

  // Keyboard slide navigation
  useEffect(() => {
    const onKey = (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') { goSlide(slideIdx + 1); e.preventDefault(); }
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { goSlide(slideIdx - 1); e.preventDefault(); }
      else if (e.key === 'Home') goSlide(0);
      else if (e.key === 'End') goSlide(SLIDE_DEFS.length - 1);
      else if (e.key >= '1' && e.key <= '9') goSlide(+e.key - 1);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [slideIdx, goSlide]);

  // Wheel slide change at scroll edge
  const wheelRef = useRef({ acc: 0, lock: 0, last: 0 });
  const handleStageWheel = (e) => {
    if (e.defaultPrevented || e.ctrlKey) return;
    const now = Date.now();
    const w = wheelRef.current;
    const sl = e.currentTarget.querySelector('.slide.on');
    if (!sl) return;
    if (now - w.last > 220) w.acc = 0;
    w.last = now;
    const down = e.deltaY > 0;
    const atEdge = down ? sl.scrollTop + sl.clientHeight >= sl.scrollHeight - 2 : sl.scrollTop <= 1;
    if (!atEdge) { w.acc = 0; return; }
    w.acc += e.deltaY;
    if (now < w.lock) return;
    if (Math.abs(w.acc) > 300) {
      w.acc = 0;
      w.lock = now + 1100;
      goSlide(slideIdx + (down ? 1 : -1));
    }
  };

  // Handlers
  const handleTabOrOffset = (nextOff) => {
    setPlaying(false);
    setOff(nextOff);
    const d = new Date(baseMs + nextOff * DAY);
    const b = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - IST;
    const now = Date.now();
    const live = now >= b && now < b + DAY;
    setIsLive(live);
    if (live) {
      const n = new Date(now + IST);
      setMinutes(n.getUTCHours() * 60 + n.getUTCMinutes());
    }
  };

  const handleDateInput = (val) => {
    const parts = val.split('-').map(Number);
    if (parts.length !== 3 || !parts[0]) return;
    const nextOff = Math.round((Date.UTC(parts[0], parts[1] - 1, parts[2]) - baseMs) / DAY);
    handleTabOrOffset(nextOff);
  };

  const handleCityChange = (idx) => {
    setCityIdx(idx);
    try { localStorage.setItem('stl-city', String(idx)); } catch {}
  };

  const handleSelectBody = (id, multi) => {
    if (multi || tog.cmp) {
      if (id === sel) {
        if (sel2) { setSel(sel2); setSel2(null); }
      } else if (id === sel2) {
        setSel2(null);
      } else {
        setSel2(id);
      }
    } else {
      setSel(id);
      setSel2(null);
    }
  };

  const handleCenterBody = (id) => {
    const b = skyData.bodies.find((x) => x.id === id);
    setSel(id);
    if (b) setView((v) => ({ ...v, az: b.az, alt: clamp(b.alt, 5, 70) }));
  };

  const handleToggle = (k) => {
    setTog((prev) => {
      const next = { ...prev, [k]: !prev[k] };
      if (k === 'cmp' && next.cmp) next.open = true;
      if (k === 'full' && next.full) { next.open = true; setView((v) => ({ ...v, alt: 89 })); setFz(1); }
      if (k === 'open' && !next.open) next.full = false;
      if (k === 'cmp' && !next.cmp) setSel2(null);
      return next;
    });
  };

  const handleNow = () => {
    setPlaying(false);
    setOff(0);
    const n = new Date(Date.now() + IST);
    setMinutes(n.getUTCHours() * 60 + n.getUTCMinutes());
    setIsLive(true);
  };

  const handleJump = (key) => {
    if (!panchang) return;
    setPlaying(false);
    setIsLive(false);
    const base = Date.UTC(dayBase.y, dayBase.m, dayBase.d) - IST;
    const targetMs = key === 'rise' ? panchang.sunrise : key === 'set' ? panchang.sunset : (panchang.sunrise + panchang.sunset) / 2;
    setMinutes(clamp(Math.round((targetMs - base) / 60e3), 0, 1439));
  };

  // Recap chips per slide
  const recapData = useMemo(() => {
    if (!panchang) return [];
    const tm24 = (m) => {
      const x = new Date(m + IST);
      const same = x.getUTCDate() === dayBase.d && x.getUTCMonth() === dayBase.m;
      return `${pad(x.getUTCHours())}:${pad(x.getUTCMinutes())}${same ? '' : ` (${x.getUTCDate()} ${MON[x.getUTCMonth()]})`}`;
    };
    const pv = festivals.filter((x) => x.kind !== 'व्रत').map((x) => x.name);
    const vr = festivals.filter((x) => x.kind === 'व्रत').map((x) => x.name);
    return [
      { label: 'आकाश', chips: [['दिन', `${panchang.vaar}, ${dayBase.d} ${MON[dayBase.m]} ${dayBase.y}`], ['स्थान', activeCity[0]], ['सूर्योदय', tm24(panchang.sunrise)], ['सूर्यास्त', tm24(panchang.sunset)]] },
      { label: 'पंचांग', chips: [['तिथि', `${panchang.tithi[0].paksha} ${panchang.tithi[0].name} · ${tm24(panchang.tithi[0].endMs)} तक`], ['नक्षत्र', `${panchang.nakshatra[0].name} · ${tm24(panchang.nakshatra[0].endMs)} तक`], ['योग', `${panchang.yoga[0].name} · ${tm24(panchang.yoga[0].endMs)} तक`], ['करण', panchang.karana[0].name]] },
      { label: 'मास', chips: [['गते', panchang.sun.gate], ['सौर मास', `${panchang.sun.solarMonth} · ${panchang.sun.ritu} ऋतु`], ['चान्द्र मास', `${panchang.lunar.amanta}${panchang.lunar.adhika ? ' (अधिक)' : ''} (अमान्त) · ${panchang.lunar.purnimanta} (पूर्णिमान्त)`]] },
      { label: 'अयन', chips: [['अयन', panchang.sun.ayan], ['गोल', panchang.sun.gola], ['सूर्य की क्रान्ति', `${panchang.sun.ayanInfo.dec < 0 ? '−' : ''}${Math.abs(panchang.sun.ayanInfo.dec).toFixed(1)}°`]] },
      { label: 'नक्षत्र', chips: [['नक्षत्र', panchang.nakshatra[0].name], ['पर्व', pv.length ? pv.slice(0, 2).join(' · ') : 'आज कोई विशेष पर्व नहीं'], ...(vr.length ? [['व्रत', vr.slice(0, 2).join(' · ')]] : [])] },
      { label: 'ग्रह', chips: dailyMantra ? [['आज का मन्त्र', dailyMantra.name]] : [] },
    ];
  }, [panchang, festivals, dayBase, activeCity, dailyMantra]);

  const allCities = useMemo(
    () => (gpsCoords ? [...cities, ['आपका स्थान', gpsCoords.lat, gpsCoords.lon, '', 'gps']] : cities),
    [cities, gpsCoords]
  );

  const renderSlideContent = (idx) => {
    if (apiError) return <p className="err">{apiError}</p>;
    if (!panchang && apiLoading) return <p className="err">लोड हो रहा है…</p>;
    switch (idx) {
      case 0:
        return (
          <>
            <SkyCanvas
              ctx={ctx}
              cityLabelStr={cityLabel(activeCity)}
              ms={ms}
              minutes={minutes}
              skyData={skyData}
              zodiacList={zodiacList}
              curNakIdx={curNakIdx}
              panchang={panchang}
              starCatalog={starCatalog}
              sel={sel}
              sel2={sel2}
              onSelectBody={handleSelectBody}
              tog={tog}
              onToggle={handleToggle}
              view={view}
              onViewChange={setView}
              fz={fz}
              onFzChange={setFz}
              onCenterBody={handleCenterBody}
              onUseGps={(lat, lon) => { setGpsCoords({ lat, lon }); setCityIdx(cities.length); }}
              onNow={handleNow}
              onAskAboutBody={(id, body) => {
                const msg =
                  lang === 'en'
                    ? `Tell me about ${id} right now (altitude ${body.alt.toFixed(1)}°, azimuth ${body.az.toFixed(0)}°) and its Vedic significance.`
                    : `अभी आकाश में ${body.name} (ऊँचाई ${body.alt.toFixed(1)}°, दिगंश ${body.az.toFixed(0)}°) के बारे में खगोलीय और वैदिक जानकारी दें।`;
                setAiPrompt({ id: Date.now(), text: msg });
              }}
              t={t}
            />
            <TimeControls
              minutes={minutes}
              onSetMinutes={(m) => { setPlaying(false); setIsLive(false); setMinutes(clamp(Math.round(m), 0, 1439)); }}
              playing={playing}
              onTogglePlay={() => { setIsLive(false); setPlaying((p) => !p); }}
              onJump={handleJump}
              onNow={handleNow}
              isLive={isLive}
              liveClockStr={liveClockStr}
              series={series}
              t={t}
            />
          </>
        );
      case 1:
        return <PanchangLimbs r={panchang} t={t} />;
      case 2:
        return (
          <>
            <SolarMonthCard r={panchang} t={t} />
            <LunarMonthCard r={panchang} moonLon00={moonLon00} t={t} />
          </>
        );
      case 3:
        return (
          <>
            <YearScrubber off={off} onSetOffset={handleTabOrOffset} t={t} />
            <AyanaCard r={panchang} ms={ms} t={t} />
          </>
        );
      case 4:
        return (
          <>
            <NakshatraCard nk={nakDetail} t={t} />
            <FestivalsCard festivals={festivals} t={t} />
          </>
        );
      case 5:
        return (
          <div className="cols">
            <PlanetsTable
              skyData={skyData}
              zodiacList={zodiacList}
              sel={sel}
              sel2={sel2}
              compareMode={tog.cmp}
              onPickBody={(id, multi) => {
                if (multi) handleSelectBody(id, true);
                else handleCenterBody(id);
                goSlide(0);
              }}
              t={t}
            />
            <DailyMantra
              mantra={dailyMantra}
              activeCity={activeCity}
              mantras={mantras}
              dayBase={dayBase}
              userName={user?.name || ''}
              lang={lang}
              t={t}
            />
          </div>
        );
      case 6:
        return <SolarSystemOrrery isActive={slideIdx === 6} t={t} />;
      case 7:
        return <VedicView t={t} />;
      case 8:
        return <ZodiacWheelPanel ms={ms} minutes={minutes} zodiacList={zodiacList} isActive={slideIdx === 8} t={t} />;
      case 9:
        return <EclipticMap2D ms={ms} minutes={minutes} zodiacList={zodiacList} curNakIdx={curNakIdx} t={t} />;
      case 10:
        return (
          <>
            <YogataraTable currentNak={NAK28.names[curNakIdx]} t={t} />
            <p className="foot">
              <span>{t('समय भारतीय मानक समय (IST) में हैं। सूर्य भोगांश सूर्योदय के क्षण का और चन्द्र भोगांश उस दिन 00:00 UTC का है, दोनों सायन। सूर्योदय और सूर्यास्त सूर्य बिम्ब के केन्द्र के क्षितिज (0°) पर आने के क्षण हैं। ग्रह, सूर्य और चन्द्र की स्थिति दिए गए क्षण पर ΔT के बिना ली गई है। मासों की गणना, उदय-अस्त और पर्वों के नियम स्थान के अक्षांश-देशांतर पर टिके हैं।')}</span>
              <span>{t('तारे और तारामण्डल रेखाएँ d3-celestial (हिपार्कोस सूची) से, सूर्य, चन्द्र और ग्रह astronomy-engine से। आकाशगंगा की चमक अनुमानित चित्र है। मन्त्र ')}<a href="https://xn--j2b3a4c.com/" target="_blank" rel="noopener noreferrer">{t('वेद.com')}</a> {t('से जुड़े हैं।')}</span>
            </p>
          </>
        );
      default:
        return null;
    }
  };

  return (
    <>
      <StarfieldBackground slideIdx={slideIdx} warpDir={warp.dir} warpTrigger={warp.trigger} />
      <div className="app" data-ss="1">
        <TopBar
          off={off}
          onTabChange={handleTabOrOffset}
          dateStr={dateStr}
          onDateChange={handleDateInput}
          cities={allCities}
          cityIdx={cityIdx}
          onCityChange={handleCityChange}
          user={user}
          onOpenUser={() => setSignupOpen(true)}
          onGoHome={() => {
            setSignupOpen(false);
            setAdminOpen(false);
            handleNow();
            goSlide(0);
            if (typeof window !== 'undefined' && window.location.pathname !== '/') {
              router.push('/');
            } else if (typeof window !== 'undefined' && window.location.hash) {
              window.history.replaceState(null, '', '/');
            }
          }}
          lang={lang}
          onToggleLang={toggleLang}
          t={t}
        />

        <div className="stage" onWheel={handleStageWheel}>
          {SLIDE_DEFS.map(([title, sub], i) => {
            const cls = `slide${i === slideIdx ? ' on' : ''}${i < slideIdx ? ' before' : ''}`;
            const twoCol = i === 2 || i === 4;
            return (
              <div key={title} className={cls} role="group" aria-label={t(title)}>
                <RecapStrip prevSlides={recapData.slice(0, Math.min(i, recapData.length))} t={t} />
                <div className="sstitle">
                  <b>{t(title)}</b>
                  <span>{t(sub)}</span>
                </div>
                <div className={`slide-in${twoCol ? ' two' : ''}`}>{renderSlideContent(i)}</div>
              </div>
            );
          })}
        </div>

        <nav className="slide-dock" aria-label={t('सभी स्लाइड')}>
          <button type="button" className="sd-arrow" disabled={slideIdx === 0} onClick={() => goSlide(slideIdx - 1)} aria-label={t('पिछली स्लाइड')}>◀</button>
          <div className="sd-pills">
            {SLIDE_DEFS.map(([title], i) => (
              <button
                key={title}
                type="button"
                className={`sd-pill${i === slideIdx ? ' on' : ''}`}
                onClick={() => goSlide(i)}
                title={t(title)}
              >
                {t(title)}
              </button>
            ))}
          </div>
          <button type="button" className="sd-arrow" disabled={slideIdx === SLIDE_DEFS.length - 1} onClick={() => goSlide(slideIdx + 1)} aria-label={t('अगली स्लाइड')}>▶</button>
        </nav>
      </div>

      {showHint && <div className="sshint">{t('↕ स्क्रॉल करें · ← → कुंजियाँ · स्वाइप')}</div>}

      <button
        type="button"
        className="sfxbtn"
        aria-pressed={sfxOn}
        aria-label={t(sfxOn ? 'स्लाइड की ध्वनि बन्द करें' : 'स्लाइड की ध्वनि चालू करें')}
        title={t(sfxOn ? 'स्लाइड की ध्वनि: चालू' : 'स्लाइड की ध्वनि: बन्द')}
        onClick={(e) => { e.stopPropagation(); toggleSfx(); }}
      >
        {sfxOn ? '🔊' : '🔇'}
      </button>

      <SignupModal
        open={signupOpen}
        onClose={() => setSignupOpen(false)}
        user={user}
        onSaveUser={(u) => { setUser(u); try { localStorage.setItem('pj_user', JSON.stringify(u)); } catch {} }}
        onClearUser={() => { setUser(null); try { localStorage.removeItem('pj_user'); sessionStorage.removeItem('pj_skip'); } catch {} }}
        cities={cities}
        selectedCityIdx={cityIdx}
        onSelectCity={handleCityChange}
        mantras={mantras}
        t={t}
      />

      <AdminPanel
        open={adminOpen}
        onClose={() => {
          setAdminOpen(false);
          if (window.location.hash === '#admin') window.history.replaceState(null, '', window.location.pathname + window.location.search);
        }}
        cities={cities}
        mantras={mantras}
      />

      <AiAssistant
        dateStr={dateStr}
        cityIdx={cityIdx}
        activeCity={activeCity}
        minutes={minutes}
        lang={lang}
        externalPrompt={aiPrompt}
        t={t}
        onAction={(act) => {
          if (act.type === 'slide' && typeof act.index === 'number') goSlide(act.index);
          else if (act.type === 'center' && act.bodyId) {
            handleCenterBody(act.bodyId);
            goSlide(0);
          } else if (act.type === 'jumpDate' && act.date) {
            handleDateInput(act.date);
          }
        }}
      />
    </>
  );
}
