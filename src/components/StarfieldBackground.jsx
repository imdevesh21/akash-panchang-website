'use client';
import React, { useRef, useEffect } from 'react';

export default function StarfieldBackground({ slideIdx, warpDir, warpTrigger }) {
  const cvRef = useRef(null);
  const orb1Ref = useRef(null);
  const orb2Ref = useRef(null);
  const warpRef = useRef({ val: 0, dir: 1 });
  const slideRef = useRef(slideIdx);

  useEffect(() => {
    slideRef.current = slideIdx;
  }, [slideIdx]);

  useEffect(() => {
    if (warpTrigger > 0) {
      warpRef.current = { val: 1, dir: warpDir || 1 };
    }
  }, [warpTrigger, warpDir]);

  useEffect(() => {
    const cv = cvRef.current;
    if (!cv) return;
    const cx = cv.getContext('2d');
    let W = 0, H = 0, stars = [], mx = 0, my = 0, ox = 0, oy = 0, shoot = null;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const size = () => {
      const r = window.devicePixelRatio || 1;
      W = window.innerWidth;
      H = window.innerHeight;
      cv.width = W * r;
      cv.height = H * r;
      cx.setTransform(r, 0, 0, r, 0, 0);
      stars = [];
      const count = Math.min(420, (W * H) / 3600);
      const colors = ['210,222,255', '255,236,200', '170,200,255', '255,200,190'];
      for (let i = 0; i < count; i++) {
        stars.push({
          x: Math.random() * W,
          y: Math.random() * H,
          z: 0.2 + Math.random() * 0.8,
          p: Math.random() * 6.28,
          c: colors[Math.floor(Math.random() * 4)],
        });
      }
    };

    const onMove = (e) => {
      mx = e.clientX / (W || 1) - 0.5;
      my = e.clientY / (H || 1) - 0.5;
    };

    size();
    window.addEventListener('resize', size);
    window.addEventListener('pointermove', onMove);

    let rafId = 0;
    const frame = (t) => {
      ox += (mx * 40 - ox) * 0.05;
      oy += (my * 30 - oy) * 0.05;
      const idx = slideRef.current;
      const sx = idx * 70;
      cx.clearRect(0, 0, W, H);

      const wp = warpRef.current.val;
      const wd = warpRef.current.dir;
      warpRef.current.val = wp * 0.93 < 0.01 ? 0 : wp * 0.93;

      if (orb1Ref.current) orb1Ref.current.style.transform = `translate(${-idx * 26 - ox * 0.6}px, ${idx * 14 - oy * 0.6}px)`;
      if (orb2Ref.current) orb2Ref.current.style.transform = `translate(${idx * 18 + ox * 0.9}px, ${-idx * 10 + oy * 0.9}px)`;

      stars.forEach((s) => {
        const x = (((s.x - (ox + sx) * s.z) % W) + W) % W;
        const y = (((s.y - oy * s.z) % H) + H) % H;
        const a = 0.35 + 0.55 * Math.abs(Math.sin((t / 900) * s.z + s.p));
        if (wp > 0.04) {
          const L = wp * s.z * 52 * wd;
          cx.strokeStyle = `rgba(${s.c},${Math.min(0.6, a * 0.8 + wp * 0.12).toFixed(2)})`;
          cx.lineWidth = s.z * 1.1;
          cx.beginPath();
          cx.moveTo(x, y);
          cx.lineTo(x - L, y);
          cx.stroke();
        } else {
          cx.fillStyle = `rgba(${s.c},${a.toFixed(2)})`;
          cx.fillRect(x, y, s.z * 1.8, s.z * 1.8);
        }
      });

      if (!shoot && !reduce && Math.random() < 0.004) shoot = { x: Math.random() * W, y: Math.random() * H * 0.4, l: 0 };
      if (shoot) {
        shoot.x += 9;
        shoot.y += 4;
        shoot.l++;
        const g = cx.createLinearGradient(shoot.x, shoot.y, shoot.x - 90, shoot.y - 40);
        g.addColorStop(0, 'rgba(255,255,255,.9)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        cx.strokeStyle = g;
        cx.lineWidth = 1.6;
        cx.beginPath();
        cx.moveTo(shoot.x, shoot.y);
        cx.lineTo(shoot.x - 90, shoot.y - 40);
        cx.stroke();
        if (shoot.l > 60) shoot = null;
      }

      if (!reduce) rafId = requestAnimationFrame(frame);
    };

    if (reduce) frame(0);
    else rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', size);
      window.removeEventListener('pointermove', onMove);
    };
  }, []);

  return (
    <>
      <canvas ref={cvRef} className="ssstars" aria-hidden="true" />
      <div className="nebula" aria-hidden="true">
        <i ref={orb1Ref} className="orb o1" />
        <i ref={orb2Ref} className="orb o2" />
      </div>
    </>
  );
}
