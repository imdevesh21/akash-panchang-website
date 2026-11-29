'use client';
import React, { useState, useRef, useEffect } from 'react';
import { askAkashAI } from '../api/client.js';

const SUGGESTIONS_HI = [
  'आज का शुभ मुहूर्त और राहु काल?',
  'अभी आकाश में कौन-से ग्रह दिखेंगे?',
  'अगली एकादशी या पर्व कब है?',
  'आज के वेद मन्त्र का सरल अर्थ',
];

const SUGGESTIONS_EN = [
  "Today's Shubh Muhurta & Rahu Kaal?",
  'Which planets are visible in the sky now?',
  'When is the next Ekadashi or festival?',
  "Meaning of today's Veda Mantra",
];

export default function AiAssistant({ dateStr, cityIdx, activeCity, minutes, lang, onAction, t }) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([]);
  const bodyRef = useRef(null);

  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
    }
  }, [messages, open, loading]);

  const send = async (text) => {
    const q = (text ?? input).trim();
    if (!q || loading) return;
    setInput('');
    const nextHistory = [...messages, { role: 'user', content: q }];
    setMessages(nextHistory);
    setLoading(true);
    try {
      const res = await askAkashAI({
        message: q,
        history: nextHistory.slice(-6),
        date: dateStr,
        cityIndex: cityIdx,
        lat: activeCity?.[1],
        lon: activeCity?.[2],
        cityName: activeCity?.[0],
        minutes,
        lang,
      });
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: res.reply, actions: res.actions || [], mode: res.mode },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: err.message || 'उत्तर लाने में समस्या आई।', actions: [] },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const suggestions = lang === 'en' ? SUGGESTIONS_EN : SUGGESTIONS_HI;

  return (
    <>
      <button
        type="button"
        className={`ai-fab${open ? ' on' : ''}`}
        onClick={() => setOpen((o) => !o)}
        aria-label={t('आकाश सहायक')}
      >
        ✨ {lang === 'en' ? 'Ask Akash AI' : 'आकाश सहायक'}
      </button>

      {open && (
        <aside className="ai-drawer" role="dialog" aria-label={t('आकाश सहायक')}>
          <header className="ai-head">
            <div>
              <b>✨ {lang === 'en' ? 'Akash AI Assistant' : 'आकाश सहायक (AI)'}</b>
              <small>{activeCity?.[0] ? `${t(activeCity[0])} · ${dateStr}` : dateStr}</small>
            </div>
            <button type="button" className="ai-x" onClick={() => setOpen(false)} aria-label="Close">
              ✕
            </button>
          </header>

          <div className="ai-body" ref={bodyRef}>
            {messages.length === 0 && (
              <div className="ai-empty">
                <p>
                  {lang === 'en'
                    ? 'Ask anything about today’s Panchang, Muhurta, visible planets, or upcoming festivals:'
                    : 'आज के पंचांग, शुभ मुहूर्त, आकाश के ग्रहों या आगामी पर्वों के बारे में पूछें:'}
                </p>
                <div className="ai-chips">
                  {suggestions.map((s) => (
                    <button key={s} type="button" onClick={() => send(s)}>
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((m, i) => (
              <div key={i} className={`ai-msg ${m.role}`}>
                <div className="ai-bubble">{m.content}</div>
                {m.actions && m.actions.length > 0 && (
                  <div className="ai-acts">
                    {m.actions.map((a, k) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => {
                          onAction(a);
                        }}
                      >
                        {a.label} ↗
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="ai-msg assistant">
                <div className="ai-bubble dim">{lang === 'en' ? 'Thinking…' : 'गणना कर रहा हूँ…'}</div>
              </div>
            )}
          </div>

          <form
            className="ai-form"
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={lang === 'en' ? 'Ask about Panchang or sky…' : 'पंचांग या आकाश के बारे में पूछें…'}
            />
            <button type="submit" disabled={loading || !input.trim()}>
              ➤
            </button>
          </form>
        </aside>
      )}
    </>
  );
}
