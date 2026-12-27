import React, { useId } from 'react';
import { Img, OffthreadVideo, useVideoConfig, Freeze } from 'remotion';
import { clamp, color, fontCss, mix, role, useFilm } from './ctx.tsx';
import { Pointer } from './Vector.tsx';
import { ease } from '../../app/easing.ts';

const Missing: React.FC<{ id: string }> = ({ id }) => { throw new Error(`Missing asset "${id}"`); };
function lum(hex: string) { const m = /^#?([0-9a-f]{6})$/i.exec(hex); if (!m) return [0, 0, 0]; const n = parseInt(m[1], 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; }

export const ImageLayer: React.FC<{ l: any; t: number; end: number }> = ({ l, t, end }) => {
  const { assets, film: { theme } } = useFilm();
  const fid = useId().replace(/:/g, '');
  const a = assets[l.asset];
  if (!a) return <Missing id={l.asset} />;
  const p = l.pan ? ease(l.pan.ease, 'linear')(clamp((t - (l.at ?? 0)) / Math.max(0.1, end - (l.at ?? 0)))) : 0;
  const v = (k: string, d: number) => (l.pan ? mix(l.pan.from[k] ?? d, l.pan.to[k] ?? d, p) : d);
  const tr = l.treatment?.type, d = lum(color(l.treatment?.dark ?? 'ink', theme)), li = lum(color(l.treatment?.light ?? 'background', theme));
  return <div style={{ width: '100%', height: '100%', overflow: 'hidden', borderRadius: l.radius ?? 0, boxShadow: l.shadow, position: 'relative' }}>
    {tr === 'duotone' ? <svg width={0} height={0} style={{ position: 'absolute' }}><filter id={fid} colorInterpolationFilters="sRGB"><feColorMatrix type="matrix" values=".3 .59 .11 0 0 .3 .59 .11 0 0 .3 .59 .11 0 0 0 0 0 1 0" /><feComponentTransfer>{['R', 'G', 'B'].map((c, i) => React.createElement(`feFunc${c}`, { key: c, type: 'table', tableValues: `${d[i]} ${li[i]}` }))}</feComponentTransfer></filter></svg> : null}
    <Img src={a.url} style={{ width: '100%', height: '100%', display: 'block', objectFit: l.fit ?? 'cover', objectPosition: l.position, transform: l.pan ? `scale(${v('scale', 1)}) translate(${v('x', 0) * 100}%, ${v('y', 0) * 100}%)` : undefined, filter: tr === 'duotone' ? `url(#${fid})` : tr === 'mono' ? `grayscale(${l.treatment.amount ?? 1})` : undefined }} />
    {tr === 'tint' ? <div style={{ position: 'absolute', inset: 0, background: color(l.treatment.dark ?? 'accent', theme), mixBlendMode: 'multiply', opacity: l.treatment.amount ?? 0.6 }} /> : null}
  </div>;
};
export const VideoLayer: React.FC<{ l: any; t: number }> = ({ l, t }) => {
  const { assets } = useFilm();
  const { fps } = useVideoConfig();
  const a = assets[l.asset];
  if (!a) return <Missing id={l.asset} />;
  const f = Math.max(0, Math.round(((l.start ?? 0) + (t - (l.at ?? 0)) * (l.rate ?? 1)) * fps));
  return <div style={{ width: '100%', height: '100%', overflow: 'hidden', borderRadius: l.radius ?? 0 }}><Freeze frame={f}><OffthreadVideo muted src={a.url} style={{ width: '100%', height: '100%', objectFit: l.fit ?? 'cover', display: 'block' }} /></Freeze></div>;
};

export const screenRadius = (l: any, theme: any, unit: number) => l.radius ?? (l.frame === 'phone' ? 54 * unit : l.frame === 'none' ? theme.radius ?? 0 : 16 * unit);
/** Real product screenshots, with a camera, highlights and a cursor that live inside the picture. */
export const ScreenLayer: React.FC<{ l: any; t: number; boxW: number; boxH?: number }> = ({ l, t, boxW, boxH }) => {
  const { assets, film: { theme }, unit } = useFilm(), { fps } = useVideoConfig();
  const a = assets[l.asset];
  if (!a) return <Missing id={l.asset} />;
  const frame = l.frame ?? 'window', bar = frame === 'browser' ? 46 * unit : frame === 'window' ? 34 * unit : 0, bez = frame === 'phone' ? 12 * unit : frame === 'tablet' ? 18 * unit : 0;
  const radius = screenRadius(l, theme, unit);
  const vw = boxW - bez * 2, imgH = (vw * (a.h ?? 9)) / (a.w ?? 16), vh = boxH ? boxH - bar - bez * 2 : imgH;
  // focus camera
  let c = { x: 0.5, y: vh / 2 / imgH, s: 1 };
  for (const f of l.focus ?? []) {
    if (t < f.at) break;
    const p = ease(f.ease ?? theme.motion?.ease, 'cinematic')(clamp((t - f.at) / Math.max(0.01, f.duration ?? 1.2)));
    c = { x: mix(c.x, f.x, p), y: mix(c.y, f.y, p), s: Math.exp(mix(Math.log(c.s), Math.log(f.scale), p)) };
  }
  const iw = vw * c.s, ih = imgH * c.s;
  const ox = clamp(vw / 2 - c.x * iw, Math.min(0, vw - iw), 0), oy = clamp(vh / 2 - c.y * ih, Math.min(0, vh - ih), 0);
  const fc = color(l.frameColor ?? 'surface', theme), ink = color('ink/60', theme);
  const on = (h: any) => { const d = 0.5, i = ease('expo-out')(clamp((t - h.at) / d)), o = h.until !== undefined ? 1 - ease('ease-in')(clamp((t - h.until + 0.3) / 0.3)) : 1; return i * o; };
  const hs = (l.highlights ?? []).map((h: any) => ({ ...h, p: on(h), style: h.style ?? 'outline' })).filter((h: any) => h.p > 0.001);
  const veil = Math.max(0, ...hs.filter((h: any) => h.style !== 'outline').map((h: any) => h.p));
  const cur = (() => {
    const cs = l.cursor; if (!cs?.length || t < cs[0].at - 0.4) return null;
    let i = 0; while (i + 1 < cs.length && t >= cs[i + 1].at) i++;
    const A = cs[i], B = cs[i + 1]; let x = A.x, y = A.y;
    if (B) { const d = Math.min(1.1, Math.max(0.05, B.at - A.at - 0.05)), p = ease('cubic-in-out')(clamp((t - (B.at - d)) / d)); x = mix(A.x, B.x, p); y = mix(A.y, B.y, p) - Math.sin(p * Math.PI) * 0.015; }
    const last = cs.filter((q: any) => q.click && t >= q.at).at(-1);
    return { x, y, press: last ? clamp((t - last.at) / 0.5) : 1, o: clamp((t - cs[0].at + 0.4) / 0.4), cx: last?.x, cy: last?.y };
  })();
  const at = { position: 'absolute' as const, left: 0, top: 0, width: iw, height: ih, maxWidth: 'none' };
  const pic = (extra: React.CSSProperties) => (a.kind === 'video' ? <Freeze frame={Math.max(0, Math.round(((l.start ?? 0) + Math.max(0, t - (l.at ?? 0)) * (l.rate ?? 1)) * fps))}><OffthreadVideo muted src={a.url} style={{ ...at, objectFit: 'fill', ...extra }} /></Freeze> : <Img src={a.url} style={{ ...at, ...extra }} />);
  return <div style={{ width: boxW, height: vh + bar + bez * 2, borderRadius: radius, background: frame === 'phone' || frame === 'tablet' ? '#0b0b0c' : fc, boxShadow: l.shadow === false ? undefined : typeof l.shadow === 'string' ? l.shadow : `0 ${2 * unit}px ${6 * unit}px rgba(0,0,0,.10), 0 ${36 * unit}px ${90 * unit}px rgba(0,0,0,.26)`, padding: bez, boxSizing: 'border-box', position: 'relative' }}>
    {bar ? <div style={{ height: bar, display: 'flex', alignItems: 'center', padding: `0 ${16 * unit}px`, gap: 8 * unit, position: 'relative' }}>
      {[0, 1, 2].map((i) => <span key={i} style={{ width: 11 * unit, height: 11 * unit, borderRadius: 99, background: color('ink/18', theme) }} />)}
      {l.label ? <span style={{ position: 'absolute', left: '50%', transform: 'translateX(-50%)', fontFamily: fontCss(role(theme, 'label').font), fontSize: 16 * unit, color: ink, ...(frame === 'browser' ? { background: color('ink/7', theme), borderRadius: 8 * unit, padding: `${5 * unit}px ${90 * unit}px` } : {}) }}>{l.label}</span> : null}
    </div> : null}
    <div style={{ position: 'relative', width: vw, height: vh, overflow: 'hidden', borderRadius: frame === 'phone' || frame === 'tablet' ? radius - bez : bar ? `0 0 ${radius}px ${radius}px` : radius }}>
      <div style={{ position: 'absolute', transform: `translate3d(${ox}px, ${oy}px, 0)`, left: 0, top: 0, width: iw, height: ih }}>
        {pic({})}
        {veil > 0 ? <div style={{ position: 'absolute', inset: 0, background: '#000', opacity: veil * 0.52 }} /> : null}
        {hs.map((h: any, i: number) => {
          const [x, y, w, hh] = h.rect, R = { left: x * iw, top: y * ih, width: w * iw, height: hh * ih }, rr = 10 * unit * Math.sqrt(c.s);
          if (h.style === 'outline') return <svg key={i} style={{ position: 'absolute', ...R, overflow: 'visible' }}><rect x={-6} y={-6} width={R.width + 12} height={R.height + 12} rx={rr} fill="none" stroke={color(h.color ?? 'accent', theme)} strokeWidth={4 * unit} pathLength={1} strokeDasharray={`${h.p} 2`} /></svg>;
          const s = h.style === 'lift' ? mix(1, h.scale ?? 1.12, h.p) : 1;
          return <div key={i} style={{ position: 'absolute', ...R, overflow: 'hidden', borderRadius: rr, opacity: clamp(h.p * 3), transform: `scale(${s})`, boxShadow: h.style === 'lift' ? `0 ${20 * unit * h.p}px ${60 * unit * h.p}px rgba(0,0,0,.45)` : undefined }}>{pic({ left: -R.left, top: -R.top })}</div>;
        })}
        {cur ? <><div style={{ position: 'absolute', left: (cur.cx ?? 0) * iw, top: (cur.cy ?? 0) * ih, width: 90 * unit, height: 90 * unit, margin: -45 * unit, borderRadius: 999, border: `${3 * unit}px solid ${color('accent', theme)}`, transform: `scale(${mix(0.2, 1, cur.press)})`, opacity: cur.press < 1 ? 1 - cur.press : 0 }} />
          <div style={{ position: 'absolute', left: cur.x * iw, top: cur.y * ih, opacity: cur.o, transform: `scale(${cur.press < 0.3 ? 0.88 : 1})` }}><Pointer kind={l.cursorStyle} size={(l.cursorStyle === 'hand' ? 58 : 44) * unit} c={l.cursorStyle === 'hand' ? color('ink', theme) : '#111'} /></div></> : null}
      </div>
    </div>
  </div>;
};
