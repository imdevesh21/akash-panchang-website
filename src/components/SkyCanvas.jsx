'use client';
import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Astronomy, NAK28, moonLonAt, names } from '../../shared/panchangEngine.js';
import { BODY, DAY, NAMED, RAD, clamp, dirName, dm, hm, pad, skyColors } from '../utils/format.js';

function starColor(bv) {
  return bv < 0 ? '188,208,255' : bv < 0.45 ? '240,244,255' : bv < 0.9 ? '255,236,190' : bv < 1.3 ? '255,206,150' : '255,170,120';
}

function prec(ra, dec, yrs) {
  const dra = ((46.12 + 20.04 * Math.sin(ra) * Math.tan(dec)) * yrs) / 3600 * RAD;
  const dd = (20.04 * Math.cos(ra) * yrs) / 3600 * RAD;
  return [ra + dra, dec + dd];
}

function hillH(a) {
  const hh = Math.max(0, 0.01 + 0.009 * Math.sin(a * 3 + 1.3) + 0.006 * Math.sin(a * 7 + 0.4) + 0.003 * Math.sin(a * 17));
  return [hh, hh + Math.max(0, 0.012 + 0.01 * Math.sin(a * 2 + 0.6) + 0.005 * Math.sin(a * 5.5 + 2))];
}

function altazVec(alt, az, out) {
  const a = alt * RAD;
  const z = az * RAD;
  out[0] = Math.cos(a) * Math.sin(z);
  out[1] = Math.cos(a) * Math.cos(z);
  out[2] = Math.sin(a);
}

function sepDeg(a, b) {
  const A = [0, 0, 0];
  const B = [0, 0, 0];
  altazVec(a.alt, a.az, A);
  altazVec(b.alt, b.az, B);
  const d = A[0] * B[0] + A[1] * B[1] + A[2] * B[2];
  return Math.acos(Math.max(-1, Math.min(1, d))) / RAD;
}

export default function SkyCanvas({
  ctx,
  cityLabelStr,
  ms,
  minutes,
  skyData,
  zodiacList,
  curNakIdx,
  panchang,
  starCatalog,
  sel,
  sel2,
  onSelectBody,
  tog,
  onToggle,
  view,
  onViewChange,
  fz,
  onFzChange,
  onCenterBody,
  onUseGps,
  onNow,
  onAskAboutBody,
  t,
}) {
  const boxRef = useRef(null);
  const cvRef = useRef(null);
  const bgRef = useRef(null);
  const hitsRef = useRef([]);
  const [fs, setFs] = useState(false);
  const [pseudoFs, setPseudoFs] = useState(false);
  const [sensorOn, setSensorOn] = useState(false);
  const [sensorNote, setSensorNote] = useState('');
  const [drag3d, setDrag3d] = useState(false);

  const sensorRef = useRef({ on: false, sm: null, last: 0, iosOff: null, rawAz: 0, calOff: 0, warned: false, ev: 'deviceorientation', openBefore: undefined, fovBefore: 0 });
  const viewRef = useRef(view);
  const fzRef = useRef(fz);
  const togRef = useRef(tog);
  useEffect(() => { viewRef.current = view; }, [view]);
  useEffect(() => { fzRef.current = fz; }, [fz]);
  useEffect(() => { togRef.current = tog; }, [tog]);

  // Precessed star data
  const precessed = React.useMemo(() => {
    if (!ctx || !starCatalog) return null;
    const yrs = (Date.UTC(ctx.y, ctx.m, ctx.d, 12) - Date.UTC(2000, 0, 1, 12)) / (365.25 * DAY);
    const eps = 23.4392911 * RAD;
    const ce = Math.cos(eps);
    const se = Math.sin(eps);
    const epsD = 23.4365 * RAD;

    return {
      stars: (starCatalog.stars || []).map((s) => {
        const p = prec(s[0] * RAD, s[1] * RAD, yrs);
        return { ra: p[0], dec: p[1], mag: s[2], bv: s[3], id: s[4] };
      }),
      lineSegs: (starCatalog.lines || []).map((l) =>
        l.map((p) => {
          const q = prec(p[0] * RAD, p[1] * RAD, yrs);
          return [q[0], q[1]];
        })
      ),
      yoga: NAK28.rows.map((r) => {
        const l = r.lon * RAD;
        const b = r.lat * RAD;
        return {
          name: r.name,
          ra: Math.atan2(Math.sin(l) * Math.cos(epsD) - Math.tan(b) * Math.sin(epsD), Math.cos(l)),
          dec: Math.asin(Math.sin(b) * Math.cos(epsD) + Math.cos(b) * Math.sin(epsD) * Math.sin(l)),
        };
      }),
      eclPtT: (lt) => {
        const l = (lt - 0.0139697 * yrs) * RAD;
        return prec(Math.atan2(Math.sin(l) * ce, Math.cos(l)), Math.asin(Math.sin(l) * se), yrs);
      },
      eclPt: (lsid) => {
        const l = (lsid + 23.857092) * RAD;
        return prec(Math.atan2(Math.sin(l) * ce, Math.cos(l)), Math.asin(Math.sin(l) * se), yrs);
      },
    };
  }, [ctx?.y, ctx?.m, ctx?.d, starCatalog]);

  const drawSky = useCallback(() => {
    const cv = cvRef.current;
    if (!cv || !skyData || !ctx || !precessed) return;
    const rect = cv.getBoundingClientRect();
    const W = Math.floor(rect.width);
    const H = Math.floor(rect.height);
    if (!W || !H) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (cv.width !== W * dpr || cv.height !== H * dpr) {
      cv.width = W * dpr;
      cv.height = H * dpr;
    }
    const g = cv.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (!bgRef.current) bgRef.current = document.createElement('canvas');
    const bg = bgRef.current;
    const bgx = bg.getContext('2d');

    const tm = Astronomy.MakeTime(new Date(ms));
    const latR = ctx.lat * RAD;
    const sl = Math.sin(latR);
    const cl = Math.cos(latR);
    const lst = (((Astronomy.SiderealTime(tm) * 15 + ctx.lon) % 360) * RAD);

    const a0 = view.alt * RAD;
    const z0 = view.az * RAD;
    const VB = {
      fx: Math.cos(a0) * Math.sin(z0),
      fy: Math.cos(a0) * Math.cos(z0),
      fz: Math.sin(a0),
      rx: Math.cos(z0),
      ry: -Math.sin(z0),
      ux: -Math.sin(a0) * Math.sin(z0),
      uy: -Math.sin(a0) * Math.cos(z0),
      uz: Math.cos(a0),
      scale: tog.full ? (Math.min(W, H) / 2) * 0.93 / Math.PI * fz : H / (4 * Math.tan((view.fov * RAD) / 4)),
      cx: W / 2,
      cy: H / 2,
    };

    const PR = [0, 0, 0];
    const project = (v) => {
      const dx = v[0] * VB.rx + v[1] * VB.ry;
      const dy = v[0] * VB.ux + v[1] * VB.uy + v[2] * VB.uz;
      const dz = v[0] * VB.fx + v[1] * VB.fy + v[2] * VB.fz;
      if (tog.full) {
        const th = Math.acos(dz > 1 ? 1 : dz < -1 ? -1 : dz);
        const sn = Math.sqrt(Math.max(0, 1 - dz * dz));
        const rr = VB.scale * th;
        if (sn < 1e-9) { PR[0] = VB.cx; PR[1] = VB.cy; }
        else { PR[0] = VB.cx + (rr * dx) / sn; PR[1] = VB.cy - (rr * dy) / sn; }
        PR[2] = dz;
        return true;
      }
      if (dz < -0.92) return false;
      const k = 2 / (1 + dz);
      PR[0] = VB.cx + VB.scale * dx * k;
      PR[1] = VB.cy - VB.scale * dy * k;
      PR[2] = dz;
      return true;
    };

    const vec = (ra, dec, out) => {
      const H0 = lst - ra;
      const cd = Math.cos(dec);
      const sd = Math.sin(dec);
      out[0] = -cd * Math.sin(H0);
      out[1] = sd * cl - cd * sl * Math.cos(H0);
      out[2] = sd * sl + cd * cl * Math.cos(H0);
    };

    const V = [0, 0, 0];
    const sun = skyData.bodies[0];
    const moon = skyData.bodies[1];

    // Ground polys
    let gp = null;
    if (!tog.open) {
      const near = [], far = [];
      let ok = true;
      for (let a = 0; a < 360; a += 1.5) {
        const hz = hillH(a * RAD);
        altazVec(Math.asin(hz[0]) / RAD, a, V);
        if (!project(V)) { ok = false; break; }
        near.push([PR[0], PR[1]]);
        altazVec(Math.asin(hz[1]) / RAD, a, V);
        if (!project(V)) { ok = false; break; }
        far.push([PR[0], PR[1]]);
      }
      if (ok) {
        altazVec(-90, 0, V);
        let inside = false;
        if (project(V)) {
          const px = PR[0], py = PR[1];
          for (let i = 0, j = near.length - 1; i < near.length; j = i++) {
            if ((near[i][1] > py) !== (near[j][1] > py) && px < ((near[j][0] - near[i][0]) * (py - near[i][1])) / (near[j][1] - near[i][1]) + near[i][0]) {
              inside = !inside;
            }
          }
        }
        gp = { near, far, inside };
      }
    }

    // Background
    let night = 1;
    if (tog.open) {
      g.fillStyle = '#02030A';
      g.fillRect(0, 0, W, H);
      if (tog.full) {
        const R0 = VB.scale * Math.PI;
        const rg = g.createRadialGradient(VB.cx, VB.cy, 0, VB.cx, VB.cy, R0);
        rg.addColorStop(0, 'rgba(22,30,76,.55)');
        rg.addColorStop(1, 'rgba(6,9,26,.9)');
        g.fillStyle = rg;
        g.beginPath();
        g.arc(VB.cx, VB.cy, R0, 0, 6.2832);
        g.fill();
        g.strokeStyle = 'rgba(143,168,255,.35)';
        g.lineWidth = 1.2;
        g.stroke();
      }
    } else {
      const bw = Math.max(120, Math.ceil(W / 2.4));
      const bh = Math.max(90, Math.ceil(H / 2.4));
      if (bg.width !== bw || bg.height !== bh) { bg.width = bw; bg.height = bh; }
      const img = bgx.createImageData(bw, bh);
      const px = img.data;
      const cols = skyColors(sun.alt);
      const zc = cols[0], hc = cols[1];
      night = clamp((-sun.alt - 2) / 14, 0, 1);
      const day = clamp((sun.alt + 4) / 14, 0, 1);
      const sv = [0, 0, 0];
      altazVec(sun.alt, sun.az, sv);
      const gs = 0.6 * clamp((sun.alt + 18) / 22, 0, 1) * (sun.alt > 20 ? 0.45 : 1);
      const gcol = sun.alt < 10 ? [255, 150, 70] : [255, 238, 205];
      const ox = VB.cx / 2.4, oy = VB.cy / 2.4, s4 = VB.scale / 2.4;
      const ngp = [192.8595 * RAD, 27.1283 * RAD];
      const gc = [266.405 * RAD, -28.9362 * RAD];

      for (let j = 0; j < bh; j++) {
        for (let i = 0; i < bw; i++) {
          const X = (i - ox) / s4;
          const Y = -(j - oy) / s4;
          const r2 = X * X + Y * Y;
          const dz = (4 - r2) / (4 + r2);
          const k = (4 + r2) / 4;
          const dx = X / k, dy = Y / k;
          const x = dx * VB.rx + dy * VB.ux + dz * VB.fx;
          const y = dx * VB.ry + dy * VB.uy + dz * VB.fy;
          const z = dy * VB.uz + dz * VB.fz;
          const o = (j * bw + i) * 4;
          const hl = hillH(Math.atan2(x, y));
          let R, G, B;
          if (gp || z >= hl[1]) {
            const f = Math.pow(Math.min(1, Math.asin(Math.max(0, z)) / (Math.PI / 2)), 0.55);
            R = hc[0] + (zc[0] - hc[0]) * f;
            G = hc[1] + (zc[1] - hc[1]) * f;
            B = hc[2] + (zc[2] - hc[2]) * f;
            const cs = x * sv[0] + y * sv[1] + z * sv[2];
            const ang = Math.acos(clamp(cs, -1, 1)) / RAD;
            const gl = gs * Math.exp(-(ang * ang) / (2 * 24 * 24));
            R += (gcol[0] - R) * gl;
            G += (gcol[1] - G) * gl;
            B += (gcol[2] - B) * gl;
            if (night > 0) {
              const sd = z * sl + y * cl;
              const hh = Math.atan2(-x, z * cl - y * sl);
              const ra = lst - hh;
              const dec = Math.asin(clamp(sd, -1, 1));
              const cd = Math.cos(dec);
              const sb = sd * Math.sin(ngp[1]) + cd * Math.cos(ngp[1]) * Math.cos(ra - ngp[0]);
              const b = Math.asin(clamp(sb, -1, 1)) / RAD;
              const cg = sd * Math.sin(gc[1]) + cd * Math.cos(gc[1]) * Math.cos(ra - gc[0]);
              const dg = Math.acos(clamp(cg, -1, 1)) / RAD;
              const m = Math.exp(-(b * b) / (2 * 9 * 9)) * (0.35 + 0.9 * Math.exp(-(dg * dg) / (2 * 55 * 55))) * night * 0.2;
              R += 110 * m; G += 125 * m; B += 170 * m;
            }
          } else if (z >= hl[0]) {
            const dl2 = day * 0.8 + 0.2;
            const rimF = Math.exp(-(z - hl[0]) * 55);
            R = 8 + (hc[0] - 8) * (0.3 + 0.28 * (1 - rimF)) * dl2 + 6;
            G = 10 + (hc[1] - 10) * (0.3 + 0.28 * (1 - rimF)) * dl2 + 7;
            B = 15 + (hc[2] - 15) * (0.34 + 0.26 * (1 - rimF)) * dl2 + 10;
          } else {
            const dl = day * 0.8 + 0.2;
            const depth = Math.min(1, (hl[0] - z) * 14);
            const rim = Math.exp(-(hl[0] - z) * 140);
            R = 5 + 10 * dl * (1 - depth) + (hc[0] - 5) * 0.16 * rim * dl;
            G = 7 + 11 * dl * (1 - depth) + (hc[1] - 7) * 0.16 * rim * dl;
            B = 11 + 14 * dl * (1 - depth) + (hc[2] - 11) * 0.18 * rim * dl;
          }
          px[o] = R; px[o + 1] = G; px[o + 2] = B; px[o + 3] = 255;
        }
      }
      bgx.putImageData(img, 0, 0);
      g.imageSmoothingEnabled = true;
      g.imageSmoothingQuality = 'high';
      g.drawImage(bg, 0, 0, W, H);
    }

    const hits = [];
    const ppd = VB.scale * RAD;
    const zoomK = tog.full ? clamp(0.8 * Math.sqrt(fz), 0.8, 2.2) : clamp(Math.sqrt(100 / view.fov), 0.8, 2.2);

    const polyline = (pts, stroke, lw, dash) => {
      g.strokeStyle = stroke;
      g.lineWidth = lw;
      g.setLineDash(dash || []);
      g.beginPath();
      let pen = false, lx = 0, ly = 0;
      pts.forEach((v) => {
        if ((v[2] < -0.02 && !tog.open) || !project(v)) { pen = false; return; }
        const x = PR[0], y = PR[1];
        if (pen && (tog.full ? Math.hypot(x - lx, y - ly) > VB.scale * 1.2 : Math.abs(x - lx) > W * 0.7 || Math.abs(y - ly) > H * 0.7)) pen = false;
        if (!pen) { g.moveTo(x, y); pen = true; } else g.lineTo(x, y);
        lx = x; ly = y;
      });
      g.stroke();
      g.setLineDash([]);
    };

    const label = (txt, x, y, color, size, align) => {
      const trTxt = t(txt);
      g.font = `${size || 12}px "Noto Sans Devanagari", sans-serif`;
      g.textAlign = align || 'left';
      g.lineWidth = 3;
      g.strokeStyle = 'rgba(4,6,14,.75)';
      g.strokeText(trTxt, x, y);
      g.fillStyle = color || 'rgba(235,240,255,.92)';
      g.fillText(trTxt, x, y);
    };

    if (tog.grid) {
      for (let alt = 30; alt <= 60; alt += 30) {
        const gv = [];
        for (let a = 0; a <= 360; a += 4) { altazVec(alt, a, V); gv.push([V[0], V[1], V[2]]); }
        polyline(gv, 'rgba(120,170,255,.28)', 1);
      }
      for (let az = 0; az < 360; az += 30) {
        const gv = [];
        for (let h = 0; h <= 90; h += 5) { altazVec(h, az, V); gv.push([V[0], V[1], V[2]]); }
        polyline(gv, 'rgba(120,170,255,.28)', 1);
      }
    }

    const limit = 1.2 + 3.6 * night + (view.fov < 60 ? 0.4 : 0);
    if (night > 0.02) {
      const starsOut = [];
      precessed.stars.forEach((s) => {
        if (s.mag > limit) return;
        vec(s.ra, s.dec, V);
        if ((V[2] < -0.01 && !tog.open) || !project(V)) return;
        const x = PR[0], y = PR[1];
        if (x < -10 || y < -10 || x > W + 10 || y > H + 10) return;
        const r = (0.55 + Math.pow(Math.max(0, 5.1 - s.mag), 1.25) * 0.42) * zoomK;
        const al = clamp(night * (0.55 + (4.8 - s.mag) * 0.14), 0, 1);
        if (s.mag < 1.6) {
          const gl = g.createRadialGradient(x, y, 0, x, y, r * 4.5);
          gl.addColorStop(0, `rgba(${starColor(s.bv)},${al * 0.55})`);
          gl.addColorStop(1, `rgba(${starColor(s.bv)},0)`);
          g.fillStyle = gl;
          g.beginPath();
          g.arc(x, y, r * 4.5, 0, 6.2832);
          g.fill();
        }
        g.fillStyle = `rgba(${starColor(s.bv)},${al})`;
        g.beginPath();
        g.arc(x, y, r, 0, 6.2832);
        g.fill();
        if (NAMED[s.id] && tog.names && night > 0.3 && !tog.nak) starsOut.push([NAMED[s.id], x, y, r]);
      });
      starsOut.forEach((n) => label(n[0], n[1] + n[3] + 5, n[2] - 4, 'rgba(255,225,160,.95)', 11));
    }

    if (tog.lines && night > 0.05) {
      precessed.lineSegs.forEach((l) =>
        polyline(
          l.map((p) => { const o = [0, 0, 0]; vec(p[0], p[1], o); return o; }),
          `rgba(110,150,255,${0.38 * night})`,
          1
        )
      );
    }

    if (tog.ecl || tog.nak) {
      const ep = [];
      for (let i = 0; i <= 360; i += 2) {
        const q = precessed.eclPt(i);
        const o = [0, 0, 0];
        vec(q[0], q[1], o);
        ep.push(o);
      }
      polyline(ep, 'rgba(255,201,51,.7)', 1.4, [6, 5]);
      if (tog.ecl) {
        for (let i = 0; i < 12; i++) {
          const q0 = precessed.eclPt(i * 30);
          const o0 = [0, 0, 0];
          vec(q0[0], q0[1], o0);
          if ((o0[2] > -0.02 || tog.open) && project(o0)) {
            g.strokeStyle = 'rgba(255,201,51,.9)';
            g.lineWidth = 1.5;
            g.beginPath();
            g.moveTo(PR[0], PR[1] - 8);
            g.lineTo(PR[0], PR[1] + 8);
            g.stroke();
          }
          const q1 = precessed.eclPt(i * 30 + 15);
          const o1 = [0, 0, 0];
          vec(q1[0], q1[1], o1);
          if ((o1[2] > -0.02 || tog.open) && project(o1)) label(names.rashi[i], PR[0], PR[1] - 14, 'rgba(255,214,120,.98)', 13, 'center');
        }
      }
      if (tog.nak) {
        NAK28.bounds.forEach((nb) => {
          const qb = precessed.eclPtT(nb);
          const ob = [0, 0, 0];
          vec(qb[0], qb[1], ob);
          if ((ob[2] > -0.02 || tog.open) && project(ob)) {
            g.strokeStyle = 'rgba(170,182,245,.9)';
            g.lineWidth = 1.2;
            g.beginPath();
            g.moveTo(PR[0], PR[1] - 6);
            g.lineTo(PR[0], PR[1] + 6);
            g.stroke();
          }
        });
      }
    }

    if (tog.nak && night > 0.05) {
      precessed.yoga.forEach((y) => {
        vec(y.ra, y.dec, V);
        if ((V[2] < -0.01 && !tog.open) || !project(V)) return;
        const cur = y.name === NAK28.names[curNakIdx];
        const x = PR[0], yy = PR[1];
        g.strokeStyle = cur ? '#fff' : 'rgba(255,201,51,.9)';
        g.lineWidth = cur ? 1.8 : 1.2;
        g.beginPath();
        g.arc(x, yy, cur ? 9 : 7, 0, 6.2832);
        g.stroke();
        label(y.name, x + 11, yy - 8, cur ? '#fff' : 'rgba(255,214,120,.98)', 12);
      });
    }

    skyData.bodies.forEach((b) => {
      if (b.id === 'Sun' || b.id === 'Moon' || (b.alt < -0.5 && !tog.open)) return;
      altazVec(b.alt, b.az, V);
      if (!project(V)) return;
      const x = PR[0], y = PR[1], c = BODY[b.id][1];
      const r = (b.id === 'Venus' ? 4.2 : b.id === 'Jupiter' ? 3.8 : 3) * zoomK;
      const vis = tog.open || b.id === 'Venus' || night > 0.1 || sun.alt < 0;
      if (!vis) return;
      const gl = g.createRadialGradient(x, y, 0, x, y, r * 4);
      gl.addColorStop(0, c);
      gl.addColorStop(1, 'rgba(255,255,255,0)');
      g.globalAlpha = 0.45;
      g.fillStyle = gl;
      g.beginPath();
      g.arc(x, y, r * 4, 0, 6.2832);
      g.fill();
      g.globalAlpha = 1;
      g.fillStyle = c;
      g.beginPath();
      g.arc(x, y, r, 0, 6.2832);
      g.fill();
      if (tog.names) label(BODY[b.id][0], x + r + 5, y - 5, 'rgba(255,255,255,.95)', 12);
      hits.push({ id: b.id, x, y });
    });

    if (sun.alt > -2 || tog.open) {
      altazVec(sun.alt, sun.az, V);
      if (project(V)) {
        const sp = [PR[0], PR[1]];
        const sr = Math.max(7, 0.27 * ppd);
        const gl = g.createRadialGradient(sp[0], sp[1], 0, sp[0], sp[1], sr * 6);
        gl.addColorStop(0, 'rgba(255,224,140,.95)');
        gl.addColorStop(0.25, 'rgba(255,190,70,.35)');
        gl.addColorStop(1, 'rgba(255,190,70,0)');
        g.fillStyle = gl;
        g.beginPath();
        g.arc(sp[0], sp[1], sr * 6, 0, 6.2832);
        g.fill();
        g.fillStyle = '#FFF4C8';
        g.beginPath();
        g.arc(sp[0], sp[1], sr, 0, 6.2832);
        g.fill();
        if (tog.names) label('सूर्य', sp[0] + sr + 6, sp[1] - 6, '#FFE29A', 13);
        hits.push({ id: 'Sun', x: sp[0], y: sp[1] });
      }
    }

    if (moon.alt > -1 || tog.open) {
      altazVec(moon.alt, moon.az, V);
      if (project(V)) {
        const mp = [PR[0], PR[1]];
        const mr = Math.max(9, 0.26 * ppd);
        let ang = 0;
        altazVec(sun.alt, sun.az, V);
        if (project(V)) ang = Math.atan2(PR[1] - mp[1], PR[0] - mp[0]);
        const mg = g.createRadialGradient(mp[0], mp[1], mr, mp[0], mp[1], mr * 3.2);
        mg.addColorStop(0, 'rgba(220,230,255,.28)');
        mg.addColorStop(1, 'rgba(220,230,255,0)');
        g.fillStyle = mg;
        g.beginPath();
        g.arc(mp[0], mp[1], mr * 3.2, 0, 6.2832);
        g.fill();

        const k = Math.cos(Math.min(skyData.elong, 360 - skyData.elong) * RAD);
        g.save();
        g.translate(mp[0], mp[1]);
        g.rotate(ang);
        g.beginPath();
        g.arc(0, 0, mr, 0, 6.2832);
        g.fillStyle = '#2a3045';
        g.fill();
        g.beginPath();
        g.arc(0, 0, mr, -Math.PI / 2, Math.PI / 2, false);
        g.ellipse(0, 0, Math.max(Math.abs(k) * mr, 0.01), mr, 0, Math.PI / 2, -Math.PI / 2, k > 0);
        g.closePath();
        g.fillStyle = '#F4F6FC';
        g.fill();
        g.restore();

        if (tog.names) label('चन्द्र', mp[0] + mr + 6, mp[1] - 6, '#fff', 13);
        hits.push({ id: 'Moon', x: mp[0], y: mp[1] });
      }
    }

    if (gp) {
      const hcol = skyColors(sun.alt)[1];
      const dl3 = clamp((sun.alt + 4) / 14, 0, 1) * 0.8 + 0.2;
      const rgb = (c) => `rgb(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])})`;
      const farC = [8 + (hcol[0] - 8) * 0.46 * dl3 + 5, 10 + (hcol[1] - 10) * 0.46 * dl3 + 6, 15 + (hcol[2] - 15) * 0.5 * dl3 + 9];
      const nearC = [5 + 9 * dl3, 7 + 10 * dl3, 11 + 13 * dl3];
      const fillGround = (poly, style) => {
        g.beginPath();
        if (!gp.inside) g.rect(-50, -50, W + 100, H + 100);
        poly.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])));
        g.closePath();
        g.fillStyle = style;
        g.fill(gp.inside ? 'nonzero' : 'evenodd');
      };
      fillGround(gp.far, rgb(farC));
      fillGround(gp.near, rgb(nearC));
      g.beginPath();
      gp.near.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])));
      g.closePath();
      g.strokeStyle = `rgba(${Math.round(hcol[0])},${Math.round(hcol[1])},${Math.round(hcol[2])},${(0.35 * dl3).toFixed(2)})`;
      g.lineWidth = 1.2;
      g.stroke();
    }

    const sh = hits.find((h) => h.id === sel);
    if (sh) {
      const rr = 20;
      g.strokeStyle = 'rgba(255,255,255,.9)';
      g.lineWidth = 1.4;
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach((c) => {
        g.beginPath();
        g.moveTo(sh.x + c[0] * rr, sh.y + c[1] * (rr - 8));
        g.lineTo(sh.x + c[0] * rr, sh.y + c[1] * rr);
        g.lineTo(sh.x + c[0] * (rr - 8), sh.y + c[1] * rr);
        g.stroke();
      });
    }

    const b1s = sel2 && skyData.bodies.find((x) => x.id === sel);
    const b2s = sel2 && skyData.bodies.find((x) => x.id === sel2);
    if (b1s && b2s) {
      const sh2 = hits.find((h) => h.id === sel2);
      if (sh2) {
        const r2 = 20;
        g.strokeStyle = 'rgba(255,201,51,.95)';
        g.lineWidth = 1.4;
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach((c) => {
          g.beginPath();
          g.moveTo(sh2.x + c[0] * r2, sh2.y + c[1] * (r2 - 8));
          g.lineTo(sh2.x + c[0] * r2, sh2.y + c[1] * r2);
          g.lineTo(sh2.x + c[0] * (r2 - 8), sh2.y + c[1] * r2);
          g.stroke();
        });
      }
      const Aa = [0, 0, 0], Bb = [0, 0, 0], tv = [0, 0, 0];
      altazVec(b1s.alt, b1s.az, Aa);
      altazVec(b2s.alt, b2s.az, Bb);
      const th = Math.acos(Math.max(-1, Math.min(1, Aa[0] * Bb[0] + Aa[1] * Bb[1] + Aa[2] * Bb[2])));
      const nstep = Math.max(10, Math.min(90, Math.ceil(th / RAD / 2)));
      let prevOk = false, mid = null;
      g.save();
      g.setLineDash([6, 5]);
      g.strokeStyle = 'rgba(255,214,120,.9)';
      g.lineWidth = 1.6;
      g.shadowColor = 'rgba(255,200,80,.6)';
      g.shadowBlur = 6;
      g.beginPath();
      for (let q2 = 0; q2 <= nstep; q2++) {
        const tt = q2 / nstep;
        const wa = th < 1e-4 ? 1 - tt : Math.sin((1 - tt) * th) / Math.sin(th);
        const wb = th < 1e-4 ? tt : Math.sin(tt * th) / Math.sin(th);
        tv[0] = Aa[0] * wa + Bb[0] * wb;
        tv[1] = Aa[1] * wa + Bb[1] * wb;
        tv[2] = Aa[2] * wa + Bb[2] * wb;
        const ok = project(tv);
        if (ok) {
          if (prevOk) g.lineTo(PR[0], PR[1]);
          else g.moveTo(PR[0], PR[1]);
          if (q2 >= nstep / 2 && !mid) mid = [PR[0], PR[1]];
        }
        prevOk = ok;
      }
      g.stroke();
      g.restore();
      if (mid) label(`${sepDeg(b1s, b2s).toFixed(1)}°`, mid[0], mid[1] - 10, '#FFD27A', 15, 'center');
    }

    ['उत्तर', 'उ.पू.', 'पूर्व', 'द.पू.', 'दक्षिण', 'द.प.', 'पश्चिम', 'उ.प.'].forEach((n, i) => {
      altazVec(3.2, i * 45, V);
      if (project(V) && PR[0] > 10 && PR[0] < W - 10 && PR[1] > 10 && PR[1] < H - 10) {
        label(n, PR[0], PR[1] - 3, i % 2 ? 'rgba(200,210,240,.7)' : 'rgba(255,214,120,1)', i % 2 ? 11 : 15, 'center');
      }
    });

    if (tog.open) {
      const hz = [];
      for (let az2 = 0; az2 <= 360; az2 += 3) { altazVec(0, az2, V); hz.push([V[0], V[1], V[2]]); }
      polyline(hz, 'rgba(255,214,120,.6)', 1.3, [5, 4]);
      if (tog.full) {
        altazVec(-90, 0, V);
        if (project(V)) label('पाताल', PR[0], PR[1], 'rgba(160,175,220,.6)', 11, 'center');
        altazVec(90, 0, V);
        if (project(V)) label('शिरोबिन्दु', PR[0], PR[1] + 4, 'rgba(160,175,220,.7)', 11, 'center');
      }
    }

    hitsRef.current = hits;
  }, [skyData, ctx, ms, precessed, view, tog, fz, sel, sel2, curNakIdx, t]);

  useEffect(() => {
    const id = requestAnimationFrame(drawSky);
    return () => cancelAnimationFrame(id);
  }, [drawSky]);

  useEffect(() => {
    const cv = cvRef.current;
    if (!cv) return;
    const ro = window.ResizeObserver ? new ResizeObserver(() => drawSky()) : null;
    if (ro) ro.observe(cv);
    return () => { if (ro) ro.disconnect(); };
  }, [drawSky]);

  // Fullscreen handling
  const isFs = fs || pseudoFs;
  useEffect(() => {
    document.documentElement.classList.toggle('skyfs', isFs);
  }, [isFs]);

  useEffect(() => {
    const onFsChange = () => setFs(!!(document.fullscreenElement || document.webkitFullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('webkitfullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      document.removeEventListener('webkitfullscreenchange', onFsChange);
    };
  }, []);

  const toggleFullscreen = () => {
    const box = boxRef.current;
    if (!box) return;
    if (isFs) {
      if (pseudoFs) setPseudoFs(false);
      else (document.exitFullscreen || document.webkitExitFullscreen)?.call(document);
    } else {
      const fn = box.requestFullscreen || box.webkitRequestFullscreen;
      if (fn) {
        try {
          const r = fn.call(box);
          if (r && r.catch) r.catch(() => setPseudoFs(true));
          return;
        } catch {}
      }
      setPseudoFs(true);
    }
  };

  // Sensor mode
  const stopSensor = useCallback(() => {
    const s = sensorRef.current;
    s.on = false;
    setSensorOn(false);
    document.documentElement.classList.remove('sensoron');
    setDrag3d(false);
    setSensorNote('');
    if (s.openBefore !== undefined) {
      if (togRef.current.open !== s.openBefore) onToggle('open');
      s.openBefore = undefined;
    }
    if (s.fovBefore) {
      onViewChange((v) => ({ ...v, fov: s.fovBefore }));
      s.fovBefore = 0;
    }
  }, [onToggle, onViewChange]);

  useEffect(() => {
    if (!sensorOn) return;
    const s = sensorRef.current;
    const wrap = (d) => (((d % 360) + 540) % 360) - 180;
    const onOri = (e) => {
      const a = e.alpha, b = e.beta, c = e.gamma;
      if (a == null || b == null || c == null) return;
      s.last = Date.now();
      const ca = Math.cos(a * RAD), sa = Math.sin(a * RAD), cb = Math.cos(b * RAD), sb = Math.sin(b * RAD), cg = Math.cos(c * RAD), sg = Math.sin(c * RAD);
      let E = -(ca * sg + sa * sb * cg), N = -(sa * sg - ca * sb * cg), U = -cb * cg;
      const n = Math.hypot(E, N, U) || 1;
      E /= n; N /= n; U /= n;
      const azRel = Math.atan2(E, N) / RAD;
      let alt = Math.asin(clamp(U, -1, 1)) / RAD;
      let az = azRel;
      if (typeof e.webkitCompassHeading === 'number' && e.webkitCompassHeading >= 0) {
        const ref = Math.abs(U) < 0.7 ? azRel : Math.atan2(-sa * cb, ca * cb) / RAD;
        const off = wrap(e.webkitCompassHeading - ref);
        s.iosOff = s.iosOff === null ? off : s.iosOff + wrap(off - s.iosOff) * 0.08;
        az = azRel + s.iosOff;
        setSensorNote('');
      } else if (e.absolute === true || s.ev === 'deviceorientationabsolute') {
        setSensorNote('');
      } else if (!s.warned) {
        s.warned = true;
        setSensorNote('इस फ़ोन/ब्राउज़र में कम्पास नहीं मिला, दिशा गलत हो सकती है। सूर्य या चन्द्र की ओर फ़ोन करके “दिशा मिलाएँ” दबाएँ।');
      }
      s.rawAz = az;
      az += s.calOff;
      alt = clamp(alt, -89, 89);
      const ar = az * RAD, h = Math.cos(alt * RAD);
      const v = [h * Math.sin(ar), h * Math.cos(ar), Math.sin(alt * RAD)];
      if (!s.sm) s.sm = v;
      else {
        const k = 0.25;
        s.sm = [s.sm[0] + (v[0] - s.sm[0]) * k, s.sm[1] + (v[1] - s.sm[1]) * k, s.sm[2] + (v[2] - s.sm[2]) * k];
      }
      const nextAz = (Math.atan2(s.sm[0], s.sm[1]) / RAD + 360) % 360;
      const nextAlt = clamp(Math.asin(clamp(s.sm[2] / (Math.hypot(s.sm[0], s.sm[1], s.sm[2]) || 1), -1, 1)) / RAD, -89, 89);
      onViewChange((prev) => ({ ...prev, az: nextAz, alt: nextAlt }));
    };

    const absOK = 'ondeviceorientationabsolute' in window;
    s.ev = absOK ? 'deviceorientationabsolute' : 'deviceorientation';
    window.addEventListener(s.ev, onOri, true);
    const t1 = setTimeout(() => { if (s.on && !s.last) setSensorNote('इस उपकरण में दिशा-सेंसर नहीं मिला। यह सुविधा फ़ोन या टैबलेट पर चलती है।'); }, 2500);
    const t2 = setTimeout(() => { if (s.on && s.last) setSensorNote(''); }, 6000);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      window.removeEventListener(s.ev, onOri, true);
    };
  }, [sensorOn, onViewChange]);

  const beginSensor = () => {
    const s = sensorRef.current;
    s.on = true;
    s.sm = null;
    s.iosOff = null;
    s.calOff = 0;
    s.warned = false;
    s.last = 0;
    setSensorOn(true);
    document.documentElement.classList.add('sensoron');
    setDrag3d(true);
    onNow();
    if (togRef.current.full) onToggle('full');
    s.fovBefore = viewRef.current.fov;
    onViewChange((v) => ({ ...v, fov: 65 }));
    s.openBefore = togRef.current.open;
    if (!togRef.current.open) onToggle('open');
    if (!togRef.current.names) onToggle('names');
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          onUseGps(pos.coords.latitude, pos.coords.longitude);
          if (s.on) setSensorNote(`आपके स्थान (${pos.coords.latitude.toFixed(2)}°, ${pos.coords.longitude.toFixed(2)}°) के हिसाब से आकाश दिखाया जा रहा है।`);
          setTimeout(() => { if (s.on) setSensorNote(''); }, 4000);
        },
        () => {
          if (s.on) setSensorNote('स्थान की अनुमति नहीं मिली, चुने हुए शहर के हिसाब से आकाश दिख रहा है। दूर के शहर में दिशा/ऊँचाई कुछ डिग्री अलग हो सकती है।');
        },
        { enableHighAccuracy: false, timeout: 8000, maximumAge: 600000 }
      );
    }
    setSensorNote('अभी के असली समय का आकाश। फ़ोन आकाश की ओर करें। इस मोड में ज़ूम और खींचना बन्द है ताकि दिशा सही रहे; दिशा ठीक करनी हो तो “दिशा मिलाएँ” दबाएँ।');
  };

  const toggleSensor = () => {
    if (sensorOn) { stopSensor(); return; }
    const D = window.DeviceOrientationEvent;
    if (D && typeof D.requestPermission === 'function') {
      D.requestPermission().then((r) => {
        if (r === 'granted') beginSensor();
        else setSensorNote('सेंसर की अनुमति नहीं मिली। सेटिंग में अनुमति दें।');
      }).catch(() => setSensorNote('सेंसर की अनुमति नहीं मिली।'));
    } else beginSensor();
  };

  // Pointer drag / pinch
  const ptrRef = useRef({ pts: {}, last: null, moved: 0, pinch: 0 });
  const handlePointerDown = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    ptrRef.current.pts[e.pointerId] = [e.clientX, e.clientY];
    ptrRef.current.last = [e.clientX, e.clientY];
    ptrRef.current.moved = 0;
    ptrRef.current.pinch = 0;
  };
  const handlePointerMove = (e) => {
    const p = ptrRef.current;
    if (!p.pts[e.pointerId]) return;
    p.pts[e.pointerId] = [e.clientX, e.clientY];
    const ids = Object.keys(p.pts);
    if (ids.length === 2) {
      const a = p.pts[ids[0]], b = p.pts[ids[1]];
      const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (sensorOn) { p.pinch = 0; p.moved = 99; return; }
      if (p.pinch) {
        if (tog.full) onFzChange((f) => clamp((f * d) / p.pinch, 1, 12));
        else onViewChange((v) => ({ ...v, fov: clamp((v.fov * p.pinch) / d, 15, 150) }));
      }
      p.pinch = d;
      p.moved = 99;
      return;
    }
    const dx = e.clientX - p.last[0];
    const dy = e.clientY - p.last[1];
    p.last = [e.clientX, e.clientY];
    p.moved += Math.abs(dx) + Math.abs(dy);
    if (sensorOn) return;
    const H = e.currentTarget.getBoundingClientRect().height || 500;
    const scale = tog.full ? (Math.min(e.currentTarget.clientWidth, H) / 2) * 0.93 / Math.PI * fz : H / (4 * Math.tan((view.fov * RAD) / 4));
    const degPx = tog.full ? 1 / (scale * RAD) : (view.fov / H) * 1.05;
    onViewChange((v) => ({
      ...v,
      az: (v.az - dx * degPx + 360) % 360,
      alt: clamp(v.alt + dy * degPx, tog.open ? -89 : -10, 89),
    }));
  };
  const handlePointerUp = (e) => {
    const p = ptrRef.current;
    const wasTap = p.moved < 6 && p.pts[e.pointerId];
    delete p.pts[e.pointerId];
    p.pinch = 0;
    if (wasTap) {
      const r = e.currentTarget.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      let best = null, bd = 26;
      hitsRef.current.forEach((h) => {
        const d = Math.hypot(h.x - x, h.y - y);
        if (d < bd) { bd = d; best = h; }
      });
      if (best) onSelectBody(best.id, e.shiftKey || e.ctrlKey || e.metaKey);
    }
  };

  // Info card calculation
  const b1 = skyData?.bodies.find((x) => x.id === sel);
  const b2 = sel2 && skyData?.bodies.find((x) => x.id === sel2);
  const z1 = zodiacList?.find((x) => x.id === sel);
  const z2 = sel2 && zodiacList?.find((x) => x.id === sel2);

  return (
    <section ref={boxRef} className={`skybox${pseudoFs ? ' fsx' : ''}`} id="skybox" aria-label={t('आकाश दर्शन')}>
      <canvas
        ref={cvRef}
        id="sky"
        className={drag3d || isFs ? 'drag3d' : ''}
        tabIndex={0}
        role="img"
        aria-label={t('चुने हुए स्थान और समय का आकाश। खींचकर घुमाएँ, घुमाने वाले पहिये या दो उँगलियों से बड़ा-छोटा करें।')}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={(e) => { delete ptrRef.current.pts[e.pointerId]; ptrRef.current.pinch = 0; }}
        onWheel={(e) => {
          e.preventDefault();
          if (sensorOn) return;
          if (tog.full) onFzChange((f) => clamp(f * (e.deltaY > 0 ? 0.9 : 1.1), 1, 12));
          else onViewChange((v) => ({ ...v, fov: clamp(v.fov * (e.deltaY > 0 ? 1.1 : 0.9), 15, 150) }));
        }}
        onDoubleClick={() => onCenterBody(sel)}
        onKeyDown={(e) => {
          if (sensorOn) return;
          const k = e.key, st = view.fov / 12;
          if (k === 'ArrowLeft') onViewChange((v) => ({ ...v, az: (v.az - st + 360) % 360 }));
          else if (k === 'ArrowRight') onViewChange((v) => ({ ...v, az: (v.az + st) % 360 }));
          else if (k === 'ArrowUp') onViewChange((v) => ({ ...v, alt: clamp(v.alt + st, -10, 89) }));
          else if (k === 'ArrowDown') onViewChange((v) => ({ ...v, alt: clamp(v.alt - st, -10, 89) }));
          else if (k === '+' || k === '=') {
            if (tog.full) onFzChange((f) => clamp(f * 1.15, 1, 12));
            else onViewChange((v) => ({ ...v, fov: clamp(v.fov * 0.9, 15, 150) }));
          } else if (k === '-') {
            if (tog.full) onFzChange((f) => clamp(f / 1.15, 1, 12));
            else onViewChange((v) => ({ ...v, fov: clamp(v.fov * 1.1, 15, 150) }));
          } else return;
          e.preventDefault();
        }}
      />

      {ctx && (
        <div className="hud">
          <span>{`${t(cityLabelStr)} · ${ctx.lat.toFixed(2)}°${t(ctx.lat >= 0 ? 'उ' : 'द')} ${ctx.lon.toFixed(2)}°${t('पू')}`}</span>
          <span>{`${t(names.vaar[new Date(Date.UTC(ctx.y, ctx.m, ctx.d)).getUTCDay()])} ${ctx.y}-${pad(ctx.m + 1)}-${pad(ctx.d)} · ${hm(minutes)} IST`}</span>
          <span>
            {`${t('दिशा')} ${t(dirName(view.az))} ${Math.round(((view.az % 360) + 360) % 360)}° · ${
              tog.full ? `${t('पूरा आकाश 360° · ज़ूम ×')}${fz.toFixed(1)}` : `${t('दृश्य क्षेत्र')} ${Math.round(view.fov)}°`
            }`}
          </span>
        </div>
      )}

      {b1 && (
        <aside className={`info${b2 ? ' cmp' : ''}`} id="info" aria-live="polite">
          {b2 ? (
            <>
              <h3>
                <i style={{ background: BODY[sel][1] }} />
                {t(BODY[sel][0])} <span className="ar">↔</span> <i style={{ background: BODY[sel2][1] }} />
                {t(BODY[sel2][0])}
              </h3>
              <div className="cmpv">
                <small>{t('आकाश में दूरी')}</small>
                <b>{sepDeg(b1, b2).toFixed(2)}°</b>
                <small>
                  {dm(sepDeg(b1, b2))}
                  {sepDeg(b1, b2) < 1 ? t(' · लगभग युति') : ''}
                </small>
              </div>
              <dl>
                {z1 && z2 && (
                  <>
                    <div>
                      <dt>{t('भोगांश अन्तर')}</dt>
                      <dd>{Math.abs(((z2.sid - z1.sid + 540) % 360) - 180).toFixed(2)}°</dd>
                    </div>
                    <div>
                      <dt>{t(BODY[sel2][0])} {t('आगे (0–360°)')}</dt>
                      <dd>{((((z2.sid - z1.sid) % 360) + 360) % 360).toFixed(2)}°</dd>
                    </div>
                  </>
                )}
                <div>
                  <dt>{t(BODY[sel][0])}</dt>
                  <dd>{t('ऊँचाई')} {b1.alt.toFixed(1)}° · {b1.az.toFixed(0)}°</dd>
                </div>
                <div>
                  <dt>{t(BODY[sel2][0])}</dt>
                  <dd>{t('ऊँचाई')} {b2.alt.toFixed(1)}° · {b2.az.toFixed(0)}°</dd>
                </div>
              </dl>
              <p className="hint">{t('तीसरा छूने पर दूसरा बदल जाएगा। किसी चुने हुए पर फिर छुएँ तो वह हट जाएगा।')}</p>
            </>
          ) : (
            <>
              <h3>
                <i style={{ background: BODY[sel][1] }} />
                {t(BODY[sel][0])}
              </h3>
              <dl>
                <div>
                  <dt>{t('ऊँचाई')}</dt>
                  <dd>{b1.alt.toFixed(1)}°{b1.alt > 0 ? '' : t(' (क्षितिज के नीचे)')}</dd>
                </div>
                <div>
                  <dt>{t('दिगंश')}</dt>
                  <dd>{b1.az.toFixed(1)}° {t(dirName(b1.az))}</dd>
                </div>
                {z1 && (
                  <div>
                    <dt>{t('राशि (निरयन)')}</dt>
                    <dd>{t(names.rashi[Math.floor(z1.sid / 30)])} {dm(z1.sid % 30)}</dd>
                  </div>
                )}
                {sel === 'Moon' && (
                  <>
                    <div>
                      <dt>{t('नक्षत्र')}</dt>
                      <dd>{t(NAK28.names[curNakIdx])} · {NAK28.stars[curNakIdx]}</dd>
                    </div>
                    <div>
                      <dt>{t('प्रकाशित भाग')}</dt>
                      <dd>{Math.round(skyData.fraction * 100)}%</dd>
                    </div>
                  </>
                )}
                {sel === 'Sun' && panchang && (
                  <div>
                    <dt>{t('सूर्य मास')}</dt>
                    <dd>{t(panchang.sun.solarMonth)} · {t('गते')} {panchang.sun.gate} · {t(panchang.sun.ritu)} {t('ऋतु')}</dd>
                  </div>
                )}
              </dl>
              {tog.cmp && <p className="hint">{t('दूरी जानने के लिए दूसरा ग्रह छुएँ।')}</p>}
              {onAskAboutBody && (
                <button
                  type="button"
                  className="ai-mini"
                  style={{ marginTop: 8, width: '100%' }}
                  onClick={() => onAskAboutBody(sel, b1)}
                >
                  ✨ {t('विस्तार से जानें')}
                </button>
              )}
            </>
          )}
        </aside>
      )}

      {sensorNote && (
        <div style={{ position: 'absolute', left: '50%', top: 70, transform: 'translateX(-50%)', zIndex: 6, background: 'rgba(12,18,41,.92)', border: '1px solid #26305E', borderRadius: 10, padding: '8px 14px', fontSize: 13, maxWidth: '86%', textAlign: 'center' }}>
          {t(sensorNote)}
        </div>
      )}

      {sensorOn && (
        <button
          type="button"
          className="skylock"
          data-cal="1"
          style={{ display: 'block', right: 'auto', left: 10, bottom: 62 }}
          onClick={() => {
            const tgt = skyData && (skyData.bodies[0].alt > 3 ? skyData.bodies[0] : skyData.bodies[1].alt > 3 ? skyData.bodies[1] : null);
            if (!tgt) {
              setSensorNote('अभी सूर्य और चन्द्र दोनों क्षितिज के नीचे हैं। जब कोई दिखे, तब उसकी ओर फ़ोन करके दबाएँ।');
              return;
            }
            const wrap = (d) => (((d % 360) + 540) % 360) - 180;
            sensorRef.current.calOff = wrap(tgt.az - sensorRef.current.rawAz);
            sensorRef.current.sm = null;
            setSensorNote(`दिशा मिला ली: ${tgt === skyData.bodies[0] ? 'सूर्य' : 'चन्द्र'} की ओर।`);
            setTimeout(() => setSensorNote(''), 2500);
          }}
        >
          {t('☀ दिशा मिलाएँ')}
        </button>
      )}

      <button type="button" className={`skylock${drag3d ? ' on' : ''}`} onClick={() => setDrag3d((d) => !d)}>
        {t(drag3d ? '✋ आकाश घुमाएँ' : '☝ पेज स्क्रोल')}
      </button>

      <div className="help">{t('खींचकर घुमाएँ · ज़ूम · ग्रह छुएँ · दूरी नापने को “दो ग्रह” दबाएँ')}</div>
      <div className="toolbar" role="toolbar" aria-label={t('आकाश के विकल्प')}>
        <button id="fsbtn" type="button" aria-pressed={isFs} onClick={toggleFullscreen}>
          {t(isFs ? '✕ पूर्ण स्क्रीन बन्द' : '⛶ पूर्ण स्क्रीन')}
        </button>
        {[
          ['lines', 'तारामण्डल रेखाएँ'],
          ['ecl', 'क्रान्तिवृत्त और राशि'],
          ['nak', 'नक्षत्र'],
          ['grid', 'दिगंश जाल'],
          ['names', 'नाम'],
          ['cmp', 'दो ग्रह: दूरी'],
          ['open', 'पारदर्शी धरती'],
          ['full', 'पूरा आकाश 360°'],
        ].map(([k, lbl]) => (
          <button key={k} className="tog" aria-pressed={tog[k]} type="button" onClick={() => onToggle(k)}>
            {t(lbl)}
          </button>
        ))}
        <button id="sensor" type="button" aria-pressed={sensorOn} onClick={toggleSensor}>
          {t(sensorOn ? '📱 बन्द करें' : '📱 आकाश की ओर')}
        </button>
        <span className="sep" />
        <button className="cen" type="button" onClick={() => onCenterBody('Sun')}>{t('सूर्य ⌖')}</button>
        <button className="cen" type="button" onClick={() => onCenterBody('Moon')}>{t('चन्द्र ⌖')}</button>
      </div>
    </section>
  );
}
