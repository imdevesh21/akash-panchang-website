'use client';
import { useState, useRef, useCallback, useEffect } from 'react';

export function useSlideSfx() {
  const [sfxOn, setSfxOn] = useState(true);
  const actxRef = useRef(null);
  const nbufRef = useRef(null);

  useEffect(() => {
    try {
      if (localStorage.getItem('pj_sfx') === 'off') setSfxOn(false);
    } catch {}
  }, []);

  const getCtx = useCallback(() => {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    if (!actxRef.current) actxRef.current = new C();
    if (actxRef.current.state === 'suspended') actxRef.current.resume();
    return actxRef.current;
  }, []);

  const playSfx = useCallback(
    (dir = 1) => {
      if (!sfxOn || document.hidden) return;
      try {
        const c = getCtx();
        if (!c || c.state === 'closed') return;
        const tm = c.currentTime;
        const up = dir > 0;
        if (!nbufRef.current) {
          nbufRef.current = c.createBuffer(1, Math.floor(c.sampleRate * 1.4), c.sampleRate);
          const d = nbufRef.current.getChannelData(0);
          for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1;
        }
        const n = c.createBufferSource();
        n.buffer = nbufRef.current;
        const bp = c.createBiquadFilter();
        bp.type = 'bandpass';
        bp.Q.value = 1.1;
        const g = c.createGain();
        bp.frequency.setValueAtTime(up ? 280 : 2200, tm);
        bp.frequency.exponentialRampToValueAtTime(up ? 2200 : 280, tm + 0.95);
        g.gain.setValueAtTime(0.0001, tm);
        g.gain.exponentialRampToValueAtTime(0.07, tm + 0.28);
        g.gain.exponentialRampToValueAtTime(0.0001, tm + 1.15);
        n.connect(bp);
        bp.connect(g);
        g.connect(c.destination);
        n.start(tm);
        n.stop(tm + 1.3);

        [
          [up ? 523.25 : 784, 0.14, 0.035],
          [up ? 783.99 : 523.25, 0.22, 0.026],
          [up ? 1046.5 : 392, 0.3, 0.014],
        ].forEach((f) => {
          const o = c.createOscillator();
          const og = c.createGain();
          o.type = 'sine';
          o.frequency.value = f[0];
          og.gain.setValueAtTime(0.0001, tm + f[1]);
          og.gain.exponentialRampToValueAtTime(f[2], tm + f[1] + 0.05);
          og.gain.exponentialRampToValueAtTime(0.0001, tm + f[1] + 1.4);
          o.connect(og);
          og.connect(c.destination);
          o.start(tm + f[1]);
          o.stop(tm + f[1] + 1.5);
        });
      } catch {}
    },
    [sfxOn, getCtx]
  );

  useEffect(() => {
    const unlock = () => {
      if (sfxOn) getCtx();
    };
    const evs = ['pointerdown', 'keydown', 'touchend'];
    evs.forEach((ev) => window.addEventListener(ev, unlock, { capture: true, passive: true }));
    return () => evs.forEach((ev) => window.removeEventListener(ev, unlock, { capture: true }));
  }, [sfxOn, getCtx]);

  const toggleSfx = useCallback(() => {
    setSfxOn((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('pj_sfx', next ? 'on' : 'off');
      } catch {}
      if (next) {
        getCtx();
      }
      return next;
    });
  }, [getCtx]);

  return { sfxOn, toggleSfx, playSfx };
}
