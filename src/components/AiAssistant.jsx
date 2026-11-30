'use client';
import React, { useState, useRef, useEffect, useCallback } from 'react';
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

function cleanForSpeech(text) {
  return String(text || '')
    .replace(/\*\*/g, '')
    .replace(/[•·]/g, ', ')
    .replace(/\n+/g, '. ')
    .trim();
}

export default function AiAssistant({ dateStr, cityIdx, activeCity, minutes, lang, externalPrompt, onAction, t }) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([]);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [speakingIdx, setSpeakingIdx] = useState(-1);
  const [listening, setListening] = useState(false);
  const [micSupported, setMicSupported] = useState(false);
  const [ttsSupported, setTtsSupported] = useState(false);
  const [voiceNote, setVoiceNote] = useState('');

  const bodyRef = useRef(null);
  const recRef = useRef(null);
  const lastPromptIdRef = useRef(0);

  useEffect(() => {
    if (externalPrompt && externalPrompt.id && externalPrompt.id !== lastPromptIdRef.current) {
      lastPromptIdRef.current = externalPrompt.id;
      setOpen(true);
      send(externalPrompt.text);
    }
  }, [externalPrompt]);
  const sendRef = useRef(null);

  useEffect(() => {
    setMicSupported(Boolean(window.SpeechRecognition || window.webkitSpeechRecognition));
    setTtsSupported('speechSynthesis' in window);
    return () => {
      try { recRef.current?.stop(); } catch {}
      try { window.speechSynthesis?.cancel(); } catch {}
    };
  }, []);

  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
    }
  }, [messages, open, loading]);

  const stopSpeaking = useCallback(() => {
    try { window.speechSynthesis?.cancel(); } catch {}
    setSpeakingIdx(-1);
  }, []);

  const speakText = useCallback(
    (text, idx) => {
      if (!ttsSupported || !text) return;
      try {
        window.speechSynthesis.cancel();
        if (speakingIdx === idx) {
          setSpeakingIdx(-1);
          return;
        }
        const utter = new SpeechSynthesisUtterance(cleanForSpeech(text));
        const targetLang = lang === 'en' ? 'en-IN' : 'hi-IN';
        utter.lang = targetLang;
        const voices = window.speechSynthesis.getVoices();
        const match =
          voices.find((v) => v.lang.toLowerCase() === targetLang.toLowerCase()) ||
          voices.find((v) => v.lang.toLowerCase().startsWith(lang === 'en' ? 'en' : 'hi'));
        if (match) utter.voice = match;
        utter.rate = 0.98;
        utter.onend = () => setSpeakingIdx(-1);
        utter.onerror = () => setSpeakingIdx(-1);
        setSpeakingIdx(idx);
        window.speechSynthesis.speak(utter);
      } catch {
        setSpeakingIdx(-1);
      }
    },
    [ttsSupported, lang, speakingIdx]
  );

  const send = useCallback(
    async (text) => {
      const q = (text ?? input).trim();
      if (!q || loading) return;
      setInput('');
      setVoiceNote('');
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
        const newIdx = nextHistory.length;
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', content: res.reply, actions: res.actions || [], mode: res.mode },
        ]);
        if (autoSpeak && ttsSupported) {
          speakText(res.reply, newIdx);
        }
      } catch (err) {
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', content: err.message || 'उत्तर लाने में समस्या आई।', actions: [] },
        ]);
      } finally {
        setLoading(false);
      }
    },
    [input, loading, messages, dateStr, cityIdx, activeCity, minutes, lang, autoSpeak, ttsSupported, speakText]
  );

  useEffect(() => {
    sendRef.current = send;
  }, [send]);

  const toggleListen = () => {
    if (!micSupported) return;
    if (listening) {
      try { recRef.current?.stop(); } catch {}
      setListening(false);
      return;
    }
    stopSpeaking();
    setVoiceNote('');
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const rec = new SR();
    rec.lang = lang === 'en' ? 'en-IN' : 'hi-IN';
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    let finalText = '';

    rec.onstart = () => setListening(true);
    rec.onresult = (e) => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const tr = e.results[i][0].transcript;
        if (e.results[i].isFinal) finalText += tr;
        else interim += tr;
      }
      setInput((finalText || interim).trim());
    };
    rec.onerror = (e) => {
      setListening(false);
      if (e.error === 'not-allowed') {
        setVoiceNote(lang === 'en' ? 'Microphone permission denied.' : 'माइक्रोफ़ोन की अनुमति नहीं मिली।');
      } else if (e.error !== 'aborted') {
        setVoiceNote(lang === 'en' ? 'Could not hear clearly. Try again.' : 'आवाज़ साफ़ नहीं मिली, फिर बोलें।');
      }
    };
    rec.onend = () => {
      setListening(false);
      if (finalText.trim()) {
        sendRef.current?.(finalText.trim());
      }
    };
    recRef.current = rec;
    try {
      rec.start();
    } catch {
      setListening(false);
    }
  };

  const suggestions = lang === 'en' ? SUGGESTIONS_EN : SUGGESTIONS_HI;

  return (
    <>
      <button
        type="button"
        className={`ai-fab${open ? ' on' : ''}`}
        onClick={() => {
          if (open) stopSpeaking();
          setOpen((o) => !o);
        }}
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
            <div className="ai-head-acts">
              {ttsSupported && (
                <button
                  type="button"
                  className={`ai-spk${autoSpeak ? ' on' : ''}`}
                  onClick={() => {
                    if (autoSpeak) stopSpeaking();
                    setAutoSpeak((s) => !s);
                  }}
                  title={lang === 'en' ? (autoSpeak ? 'Auto-speak: ON' : 'Auto-speak: OFF') : (autoSpeak ? 'बोलकर सुनाएँ: चालू' : 'बोलकर सुनाएँ: बन्द')}
                  aria-pressed={autoSpeak}
                >
                  {autoSpeak ? '🔊' : '🔇'}
                </button>
              )}
              <button
                type="button"
                className="ai-x"
                onClick={() => {
                  stopSpeaking();
                  setOpen(false);
                }}
                aria-label="Close"
              >
                ✕
              </button>
            </div>
          </header>

          <div className="ai-body" ref={bodyRef}>
            {messages.length === 0 && (
              <div className="ai-empty">
                <p>
                  {lang === 'en'
                    ? 'Ask or speak anything about today’s Panchang, Muhurta, visible planets, or upcoming festivals:'
                    : 'आज के पंचांग, शुभ मुहूर्त, आकाश के ग्रहों या आगामी पर्वों के बारे में लिखें या बोलकर पूछें:'}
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
                <div className="ai-bubble">
                  {m.content}
                  {m.role === 'assistant' && ttsSupported && (
                    <button
                      type="button"
                      className={`ai-say${speakingIdx === i ? ' on' : ''}`}
                      onClick={() => speakText(m.content, i)}
                      title={lang === 'en' ? (speakingIdx === i ? 'Stop' : 'Listen') : (speakingIdx === i ? 'रोकें' : 'सुनें')}
                    >
                      {speakingIdx === i ? '⏹' : '🔊'}
                    </button>
                  )}
                </div>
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
            {voiceNote && <div className="ai-vnote">{voiceNote}</div>}
          </div>

          <form
            className="ai-form"
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
          >
            {micSupported && (
              <button
                type="button"
                className={`ai-mic${listening ? ' on' : ''}`}
                onClick={toggleListen}
                title={lang === 'en' ? (listening ? 'Stop listening' : 'Speak your question') : (listening ? 'सुनना बन्द करें' : 'बोलकर पूछें')}
                aria-pressed={listening}
              >
                🎙
              </button>
            )}
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                listening
                  ? lang === 'en'
                    ? 'Listening…'
                    : 'सुन रहा हूँ… बोलिए'
                  : lang === 'en'
                    ? 'Ask or tap 🎙 to speak…'
                    : 'पूछें या 🎙 दबाकर बोलें…'
              }
            />
            <button type="submit" className="ai-send" disabled={loading || !input.trim()}>
              ➤
            </button>
          </form>
        </aside>
      )}
    </>
  );
}
