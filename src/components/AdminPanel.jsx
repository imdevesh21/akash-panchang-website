'use client';
import React, { useState } from 'react';
import { compute, IST } from '../../shared/panchangEngine.js';
import { fetchSubscribers, uploadAdminMessages, sendAdminTest, getCsvDownloadUrl } from '../api/client.js';
import { MON, VAAR, pad } from '../utils/format.js';

function clockLabel(ms, baseDay) {
  const d = new Date(ms + IST);
  const h = d.getUTCHours();
  const m = d.getUTCMinutes();
  const part = h < 4 ? 'रात' : h < 12 ? 'सुबह' : h < 16 ? 'दोपहर' : h < 19 ? 'शाम' : 'रात';
  const h12 = h % 12 || 12;
  const same = d.getUTCDate() === baseDay.d && d.getUTCMonth() === baseDay.m;
  return `${same ? '' : `${d.getUTCDate()} ${MON[d.getUTCMonth()]} को `}${part} ${h12}:${pad(m)} बजे`;
}

function buildTemplateParts(c, mantras, y, m, d) {
  const r = compute(y, m, d, c[1], c[2], 0);
  const base = { m, d };
  const t0 = r.tithi[0], t1 = r.tithi[1], k0 = r.nakshatra[0], k1 = r.nakshatra[1];
  const idx = Math.floor(Date.UTC(y, m, d) / 86400000);
  const mt = mantras[((idx % mantras.length) + mantras.length) % mantras.length];
  const wd = new Date(Date.UTC(y, m, d)).getUTCDay();
  return [
    `${VAAR[wd]}, ${d} ${MON[m]} ${y}`,
    `${t0.paksha} ${t0.name} — ${clockLabel(t0.endMs, base)} तक${t1 ? `, फिर ${t1.paksha} ${t1.name}` : ''}`,
    `${r.sun.gate} ${r.sun.solarMonth} (${r.sun.ritu} ऋतु)`,
    `${k0.name} — ${clockLabel(k0.endMs, base)} तक${k1 ? `, फिर ${k1.name}` : ''}`,
    `सूर्योदय ${clockLabel(r.sunrise, base).replace(' बजे', '')} · सूर्यास्त ${clockLabel(r.sunset, base)}`,
    `${mt.text.replace(/\n/g, ' / ')} (${mt.name})`,
    mt.bhav,
  ];
}

export default function AdminPanel({ open, onClose, cities, mantras }) {
  const [adminKey, setAdminKey] = useState(() => {
    try { return sessionStorage.getItem('pj_adm') || ''; } catch { return ''; }
  });
  const [daysCount, setDaysCount] = useState('45');
  const [testPhone, setTestPhone] = useState('');
  const [testCity, setTestCity] = useState(cities[0]?.[0] || 'मुम्बई');
  const [log, setLog] = useState('तैयार।');
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  const saveKey = (val) => {
    setAdminKey(val);
    try { sessionStorage.setItem('pj_adm', val); } catch {}
  };

  const handleList = async () => {
    setBusy(true);
    setLog('देख रहा हूँ…');
    try {
      const j = await fetchSubscribers(adminKey.trim());
      const by = {};
      j.rows.forEach((r) => { by[r.city] = (by[r.city] || 0) + 1; });
      setLog(
        `कुल सदस्य: ${j.count}\nWhatsApp चाबियाँ जुड़ी हैं: ${j.wa ? 'हाँ' : 'नहीं'}\n\nशहर-वार: ${Object.keys(by).map((c) => `${c} ${by[c]}`).join(', ')}\n\n` +
          j.rows.slice(0, 15).map((r) => `${r.phone} · ${r.name || '-'} · ${r.city}${r.lastSent ? ` · भेजा ${r.lastSent}` : ''}`).join('\n')
      );
    } catch (err) {
      setLog(err.message || 'सेवा से जुड़ नहीं पाया।');
    } finally {
      setBusy(false);
    }
  };

  const handleUpload = async () => {
    const nd = Math.max(1, Math.min(90, +daysCount || 45));
    setBusy(true);
    setLog('सदस्यों के शहर देख रहा हूँ…');
    try {
      const j = await fetchSubscribers(adminKey.trim());
      const cs = [...new Set(j.rows.map((r) => r.city))];
      if (!cs.length) {
        setLog('अभी कोई सदस्य नहीं है।');
        return;
      }
      const n = new Date(Date.now() + IST);
      const y = n.getUTCFullYear(), m = n.getUTCMonth(), d = n.getUTCDate();
      const out = [];
      for (const cn of cs) {
        const c = cities.find((x) => x[0] === cn);
        if (!c) {
          out.push(`${cn}: अज्ञात शहर, छोड़ा`);
          continue;
        }
        const days = [];
        for (let k = 0; k < nd; k++) {
          const t = new Date(Date.UTC(y, m, d + k));
          days.push({
            date: t.toISOString().slice(0, 10),
            p: buildTemplateParts(c, mantras, t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate()),
          });
        }
        const z = await uploadAdminMessages(adminKey.trim(), { city: cn, days });
        out.push(`${cn}: ${z.ok ? `${z.days} दिन रखे ✓` : 'विफल'}`);
        setLog(out.join('\n'));
      }
      setLog(`${out.join('\n')}\n\nहो गया। यह हर ${nd} दिन में एक बार दोहराना है।`);
    } catch (err) {
      setLog(err.message || 'कुछ गड़बड़ हुई।');
    } finally {
      setBusy(false);
    }
  };

  const handleTest = async () => {
    setBusy(true);
    setLog('भेज रहा हूँ…');
    try {
      const j = await sendAdminTest(adminKey.trim(), { phone: testPhone, city: testCity });
      setLog(JSON.stringify(j, null, 2));
    } catch (err) {
      setLog(err.message || 'सेवा से जुड़ नहीं पाया।');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div id="adm" style={{ position: 'fixed', inset: 0, zIndex: 70, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, overflowY: 'auto', background: 'rgba(2,3,10,.96)' }}>
      <div className="lgc">
        <h2>संचालक पैनल</h2>
        <p className="sub">सदस्य देखें, अगले दिनों के संदेश तैयार करके भेजने की जगह पर रखें, और परीक्षण संदेश भेजें।</p>
        <label htmlFor="ak">संचालक कुंजी</label>
        <input id="ak" type="text" autoComplete="off" value={adminKey} onChange={(e) => saveKey(e.target.value)} />
        <div className="lgrow">
          <button className="lgb alt" type="button" disabled={busy} onClick={handleList}>सदस्य देखें</button>
          <button className="lgb alt" type="button" onClick={() => window.open(getCsvDownloadUrl(adminKey.trim()), '_blank')}>CSV उतारें</button>
        </div>
        <label htmlFor="ad">अगले कितने दिन के संदेश तैयार करें (अधिकतम 90)</label>
        <input id="ad" type="text" inputMode="numeric" value={daysCount} onChange={(e) => setDaysCount(e.target.value)} />
        <button className="lgb" type="button" disabled={busy} onClick={handleUpload}>संदेश तैयार करके अपलोड करें</button>
        <label htmlFor="ap">परीक्षण संदेश: मोबाइल नंबर और शहर</label>
        <div className="lgp">
          <input id="ap" type="tel" maxLength={10} placeholder="10 अंक" value={testPhone} onChange={(e) => setTestPhone(e.target.value)} />
          <select id="acs" style={{ maxWidth: 140 }} value={testCity} onChange={(e) => setTestCity(e.target.value)}>
            {cities.map((c) => <option key={c[0]} value={c[0]}>{c[0]}</option>)}
          </select>
        </div>
        <button className="lgb alt" type="button" disabled={busy} onClick={handleTest}>परीक्षण भेजें</button>
        <pre className="lgm" style={{ fontSize: 12 }}>{log}</pre>
        <div className="lgx">
          <button type="button" onClick={onClose}>बन्द करें</button>
        </div>
      </div>
    </div>
  );
}
