'use client';
import React from 'react';

export function SunGateBadge({ n, size = '' }) {
  return (
    <span className={`sun${size ? ` ${size}` : ''}`}>
      <i className="cor" />
      <i className="disc" />
      <b>{n}</b>
    </span>
  );
}

export function MoonPhaseBadge({ num, size = '' }) {
  const th = num === 15 ? 180 : num === 30 ? 0 : (num - 0.5) * 12;
  const R = 9;
  let lit = null;

  if (num === 15) {
    lit = <circle cx="10" cy="10" r="9" className="lit" />;
  } else if (num !== 30 && num >= 1 && num <= 29) {
    const rx = Math.abs(Math.cos((th * Math.PI) / 180)) * R;
    const up = th < 180;
    const sweep1 = up ? 1 : 0;
    const sweep2 = up ? (th < 90 ? 0 : 1) : th > 270 ? 1 : 0;
    lit = <path className="lit" d={`M10 1A9 9 0 0 ${sweep1} 10 19A${rx.toFixed(2)} 9 0 0 ${sweep2} 10 1Z`} />;
  }

  return (
    <svg className={`mo${size ? ` ${size}` : ''}`} viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      <circle className="dk" cx="10" cy="10" r="9" />
      {lit}
    </svg>
  );
}
