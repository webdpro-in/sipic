import React, { useId, useLayoutEffect, useMemo, useRef } from 'react';
import { getLength, getPointAtLength, interpolatePath } from '@remotion/paths';
import { animState, clamp, color, fill, fontCss, fxStyle, key, mix, role, useFilm } from './ctx.tsx';
import { ease } from '../../app/easing.ts';

/** A pointer whose tip sits exactly on 0,0. */
export const Pointer: React.FC<{ kind?: string; size: number; c: string }> = ({ kind, size, c }) => <svg viewBox="0 0 24 24" width={size} height={size} style={{ position: 'absolute', left: (kind === 'hand' ? -8 / 24 : -5 / 24) * size, top: (kind === 'hand' ? -2 / 24 : -2.5 / 24) * size, overflow: 'visible', filter: `drop-shadow(0 ${size * 0.06}px ${size * 0.1}px rgba(0,0,0,.22))` }}>
  {kind === 'hand' ? <><path d="M6 14V4a2 2 0 0 1 4 0v4a2 2 0 0 1 4 .6 2 2 0 0 1 4 1.2A2 2 0 0 1 22 11v3a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-6-2.34l-3.6-3.6a2 2 0 0 1 2.84-2.82z" fill="#fff" stroke={c} strokeWidth={1.5} strokeLinejoin="round" /><path d="M10 8v3.4M14 8.6v2.8M18 9.8v1.8" stroke={c} strokeWidth={1.3} strokeLinecap="round" fill="none" /></> : <path d="M5 2.5 19.5 14l-6.6.7L9.3 21z" fill={c} stroke="#fff" strokeWidth={1.6} strokeLinejoin="round" />}
</svg>;
export const CursorLayer: React.FC<{ l: any; t: number }> = ({ l, t }) => {
  const { film: { theme } } = useFilm(), size = l.size ?? 72, last = (l.clicks ?? []).filter((q: any) => t >= q.at - 0.08).at(-1), d = last ? t - last.at : 9, press = d < 0 ? 1 + d / 0.08 : clamp(1 - d / 0.22);
  return <div style={{ position: 'relative', width: 0, height: 0 }}>
    {d >= 0 && d < 0.6 ? <div style={{ position: 'absolute', width: size * 1.6, height: size * 1.6, margin: -size * 0.8, borderRadius: 999, border: `${size * 0.05}px solid ${color('accent', theme)}`, transform: `scale(${mix(0.15, 1, ease('expo-out')(d / 0.6))})`, opacity: 1 - d / 0.6 }} /> : null}
    <div style={{ transform: `scale(${1 - 0.16 * press})` }}><Pointer kind={l.kind ?? 'hand'} size={size} c={color(l.color ?? 'ink', theme)} /></div>
  </div>;
};
const num = (v: any, ref: number, fb: number) => (v === undefined ? fb : typeof v === 'number' ? v : (parseFloat(v) / 100) * ref);
export function useBox(l: any, t: number, fw = 200, fh = 200) {
  const { film: { format } } = useFilm();
  return { w: key(l.keys?.w, t, num(l.w, format.width, fw)), h: key(l.keys?.h, t, num(l.h, format.height, fh)) };
}
const GradDef: React.FC<{ id: string; f: any }> = ({ id, f }) => {
  const { film: { theme } } = useFilm();
  const stops = f.stops.map(([c, p]: any, i: number) => <stop key={i} offset={p <= 1 ? p : p / 100} stopColor={color(c, theme)} />);
  return f.type === 'radial' ? <radialGradient id={id}>{stops}</radialGradient> : <linearGradient id={id} gradientTransform={`rotate(${(f.angle ?? 180) - 90} .5 .5)`}>{stops}</linearGradient>;
};
function poly(w: number, h: number, n: number) {
  return Array.from({ length: n }, (_, i) => { const a = -Math.PI / 2 + (i / n) * Math.PI * 2; return `${w / 2 + (Math.cos(a) * w) / 2},${h / 2 + (Math.sin(a) * h) / 2}`; }).join(' ');
}
export const ShapeLayer: React.FC<{ l: any; t: number; draw: number }> = ({ l, t, draw }) => {
  const { film: { theme } } = useFilm();
  const gid = useId().replace(/:/g, '');
  const isLine = l.kind === 'line';
  const { w, h } = useBox(l, t, isLine ? 200 : 200, isLine ? 0 : 200);
  const r = key(l.keys?.radius, t, l.radius ?? 0);
  const s0 = key(l.keys?.trimStart, t, l.trimStart ?? 0), s1 = key(l.keys?.trimEnd, t, l.trimEnd ?? 1) * draw;
  const trimmed = s0 > 0.0001 || s1 < 0.9999;
  const sw = l.strokeWidth ?? (l.stroke || isLine || l.kind === 'ring' ? 2 : 0);
  const stroke = color(l.stroke ?? (isLine || l.kind === 'ring' ? 'ink' : undefined), theme, 'none');
  const dash = trimmed ? { pathLength: 1, strokeDasharray: `${Math.max(0, s1 - s0)} 2`, strokeDashoffset: -s0 } : l.dash ? { strokeDasharray: l.dash.join(' ') } : {};
  const sp: any = { fill: 'none', stroke: s1 - s0 <= 0.0001 ? 'none' : stroke, strokeWidth: sw, strokeLinecap: l.cap ?? 'butt', ...dash };
  const grad = l.fill && typeof l.fill !== 'string';
  const box = l.kind === 'rect' || l.kind === 'ellipse';
  return <div style={{ position: 'relative', width: w, height: h }}>
    {box && l.fill ? <div style={{ position: 'absolute', inset: 0, background: l.kind === 'ellipse' ? fill(l.fill, theme).replace('(circle at', '(ellipse at') : fill(l.fill, theme), borderRadius: l.kind === 'ellipse' ? '50%' : r, boxShadow: l.shadow, opacity: l.enter?.type === 'draw' ? draw : 1 }} /> : null}
    {(sw > 0 || l.kind === 'polygon') ? <svg width={Math.max(1, w)} height={Math.max(1, h)} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
      {grad && l.kind === 'polygon' ? <defs><GradDef id={gid} f={l.fill} /></defs> : null}
      {l.kind === 'rect' ? <rect width={w} height={h} rx={r} {...sp} /> : l.kind === 'ellipse' || l.kind === 'ring' ? <ellipse cx={w / 2} cy={h / 2} rx={w / 2} ry={h / 2} transform={`rotate(-90 ${w / 2} ${h / 2})`} {...sp} />
        : isLine ? <line x1={0} y1={0} x2={w} y2={h} {...sp} /> : <polygon points={poly(w, h, l.sides ?? 3)} {...sp} fill={grad ? `url(#${gid})` : color(l.fill, theme, 'none')} strokeLinejoin="round" />}
    </svg> : null}
  </div>;
};
export const PathLayer: React.FC<{ l: any; t: number; draw: number }> = ({ l, t, draw }) => {
  const { film: { theme } } = useFilm();
  const gid = useId().replace(/:/g, '');
  const { w, h } = useBox(l, t, 400, 400);
  let d: string = l.d;
  for (let i = 0; i < (l.morph?.length ?? 0); i++) {
    const m = l.morph[i];
    if (t < m.at) break;
    const p = ease(m.ease, 'cinematic')(clamp((t - m.at) / (m.duration ?? 0.9)));
    d = p >= 1 ? m.d : interpolatePath(p, i ? l.morph[i - 1].d : l.d, m.d);
  }
  const s0 = key(l.keys?.trimStart, t, 0), s1 = key(l.keys?.trimEnd, t, 1) * draw;
  const trimmed = s0 > 0.0001 || s1 < 0.9999, stroke = color(l.stroke, theme, l.fill ? 'none' : theme.colors.ink), sw = l.strokeWidth ?? 3;
  const trim = { pathLength: 1, strokeDasharray: `${Math.max(0, s1 - s0)} 2`, strokeDashoffset: -s0 };
  const len = useMemo(() => (l.runners ? getLength(d) : 0), [d, !!l.runners]);
  const grad = l.fill && typeof l.fill !== 'string', none = s1 - s0 < 0.0001;
  return <svg viewBox={l.viewBox ?? `0 0 ${w} ${h}`} width={w} height={h} style={{ overflow: 'visible', display: 'block' }}>
    <defs>{grad ? <GradDef id={gid} f={l.fill} /> : null}{l.dash && trimmed ? <mask id={gid + 'm'} maskUnits="userSpaceOnUse" x="-9999" y="-9999" width="29999" height="29999"><path d={d} fill="none" stroke="#fff" strokeWidth={sw + 4} {...trim} /></mask> : null}</defs>
    <path d={d} fill={grad ? `url(#${gid})` : color(l.fill, theme, 'none')} fillOpacity={l.enter?.type === 'draw' ? clamp(draw * 2 - 1) : 1} stroke={none ? 'none' : stroke} strokeWidth={sw} strokeLinecap={l.cap ?? 'round'} strokeLinejoin="round"
      {...(l.dash ? { strokeDasharray: l.dash.join(' '), mask: trimmed ? `url(#${gid}m)` : undefined } : trimmed ? trim : {})} />
    {l.runners && t >= (l.runners.at ?? 0) ? Array.from({ length: l.runners.count ?? 1 }, (_, i) => {
      const per = l.runners.period ?? 3, u = ((t - (l.runners.at ?? 0)) / per + i / (l.runners.count ?? 1)) % 1;
      const pt = getPointAtLength(d, len * u);
      return pt ? <circle key={i} cx={pt.x} cy={pt.y} r={(l.runners.size ?? 10) / 2} fill={color(l.runners.color ?? 'accent', theme)} opacity={clamp(Math.min(u, 1 - u) * 12) * clamp((t - (l.runners.at ?? 0)) * 3)} /> : null;
    }) : null}
  </svg>;
};
const DRAWABLE = 'path,line,polyline,polygon,rect,circle,ellipse';
function drawEl(el: Element, p: number) {
  const list = el.matches(DRAWABLE) ? [el] : Array.from(el.querySelectorAll(DRAWABLE));
  for (const e of list as SVGElement[]) {
    e.setAttribute('pathLength', '1');
    e.style.strokeDasharray = p >= 1 ? '' : `${p} 2`;
    if (p <= 0.0001) e.style.strokeOpacity = '0'; else e.style.strokeOpacity = '';
    e.style.fillOpacity = p >= 1 ? '' : String(clamp(p * 2 - 1));
    if (p >= 1) e.removeAttribute('pathLength');
  }
}
export const SvgLayer: React.FC<{ l: any; t: number; draw: number }> = ({ l, t, draw }) => {
  const { film: { theme }, assets, unit } = useFilm();
  const ref = useRef<HTMLDivElement>(null);
  // Two drawings on one frame may both call something "a". Each keeps its own names, or they would borrow each other's gradients and masks.
  const own = `s${useId().replace(/\W/g, '')}-`, raw: string = l.markup ?? assets[l.asset]?.svg ?? '';
  const html = useMemo(() => { const ids = new Set(Array.from(raw.matchAll(/\sid=(['"])([^'"]+)\1/g), (m) => m[2])); return !ids.size ? raw : raw.replace(/(\sid=['"])([^'"]+)/g, `$1${own}$2`).replace(/(url\(['"]?#|href=['"]#)([^'")]+)/g, (m, a, b) => (ids.has(b) ? a + own + b : m)).replace(/<style[\s\S]*?<\/style>/g, (s) => s.replace(/#([\w-]+)(?=[^{}]*\{)/g, (m, b) => (ids.has(b) ? `#${own}${b}` : m))); }, [raw, own]);
  const vars = useMemo(() => Object.fromEntries(Object.entries(theme.colors).map(([k, v]) => [`--${k}`, v])), [theme]);
  useLayoutEffect(() => {
    const root = ref.current?.querySelector('svg');
    if (!root) return;
    if (!root.getAttribute('width') || l.w) root.setAttribute('width', '100%');
    if (l.h) root.setAttribute('height', '100%'); else if (l.w) root.removeAttribute('height');
    root.style.overflow = 'visible';
    if (l.enter?.type === 'draw') drawEl(root, draw);
    for (const p of l.parts ?? []) {
      let els: Element[] = [];
      // A part that was drawn in place with its own transform keeps it: the place moves to a wrapper and the animation plays inside.
      const found: Map<string, Element[]> = ((root as any).sipicParts ??= new Map());
      if (found.has(p.select)) els = found.get(p.select)!;
      else {
        try { els = Array.from(root.querySelectorAll(p.select.replace(/#(?=[\w-])/g, `#${own}`))); } catch { /* invalid selectors are rejected at submit time */ }
        for (const q of els) { const at = q.getAttribute('transform'); if (!at) continue; const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.setAttribute('transform', at); q.replaceWith(g); g.append(q); q.removeAttribute('transform'); }
        found.set(p.select, els);
      }
      els.forEach((el, i) => {
        const e = el as SVGElement;
        const f = animState({ ...p, at: p.at ?? l.at ?? 0 }, t, theme, unit, i * (p.enter?.stagger ?? 0.06), undefined);
        const k = p.keys ?? {};
        const sc = key(k.scale, t, 1) * f.scale;
        e.style.transformBox = 'fill-box';
        e.style.transformOrigin = p.origin ?? '50% 50%';
        e.style.transform = `translate(${key(k.x, t, 0) + f.x}px, ${key(k.y, t, 0) + f.y}px) rotate(${key(k.rotate, t, 0)}deg) scale(${sc * key(k.scaleX, t, 1)}, ${sc * key(k.scaleY, t, 1)})`;
        e.style.opacity = String(clamp(f.opacity * key(k.opacity, t, 1)));
        e.style.clipPath = f.clip ?? '';
        const blur = f.blur + key(k.blur, t, 0);
        e.style.filter = blur > 0.05 ? `blur(${blur}px)` : '';
        if (p.enter?.type === 'draw' || k.trimEnd) drawEl(e, f.draw * key(k.trimEnd, t, 1));
      });
    }
  });
  return <div ref={ref} style={{ ...(vars as any), color: theme.colors.ink, width: '100%', height: '100%', fontFamily: fontCss(role(theme, 'body').font) }} dangerouslySetInnerHTML={{ __html: html }} />;
};
export const IconLayer: React.FC<{ l: any; t: number; draw: number }> = ({ l, draw }) => {
  const { film: { theme }, icons } = useFilm();
  const ref = useRef<SVGSVGElement>(null);
  useLayoutEffect(() => { if (ref.current && l.enter?.type === 'draw') drawEl(ref.current, draw); });
  const s = l.size ?? (typeof l.w === 'number' ? l.w : 64);
  return <svg ref={ref} viewBox="0 0 24 24" width={s} height={s} fill="none" stroke={color(l.color ?? 'ink', theme)} strokeWidth={l.strokeWidth ?? 1.75} strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block', overflow: 'visible' }} dangerouslySetInnerHTML={{ __html: icons[l.name] ?? '' }} />;
};

export const ChartLayer: React.FC<{ l: any; t: number }> = ({ l, t }) => {
  const { film: { theme } } = useFilm();
  const gid = useId().replace(/:/g, '');
  const { w, h } = useBox(l, t, 800, 450);
  const at = l.at ?? 0, D = l.enter?.duration ?? 1.4, E = ease(l.enter?.ease, 'expo-out'), st = l.enter?.stagger ?? 0.06;
  const data = l.data as { label: string; value: number; color?: string }[], n = data.length;
  const c = color(l.color ?? 'accent', theme), track = color(l.track ?? 'muted/22', theme), muted = color('muted', theme), ink = color('ink', theme);
  const nf = new Intl.NumberFormat(l.format?.locale ?? 'en-US', { minimumFractionDigits: l.format?.decimals ?? 0, maximumFractionDigits: l.format?.decimals ?? 0 });
  const fmt = (v: number) => `${l.format?.prefix ?? ''}${nf.format(v)}${l.format?.suffix ?? ''}`;
  const fs = l.labelSize ?? Math.max(18, Math.min(w, h) * 0.05), max = l.max ?? Math.max(...data.map((d) => d.value)), min = l.min ?? Math.min(0, ...data.map((d) => d.value));
  const tx: React.CSSProperties = { fontFamily: fontCss(role(theme, 'label').font), fontSize: fs, fontWeight: 500, fontVariantNumeric: 'tabular-nums' };
  const pr = (i: number) => E(clamp((t - at - i * st) / D));
  const dim = (i: number) => (l.highlight === undefined || l.highlight === i ? 1 : 0.35);
  const col = (i: number) => (data[i].color ? color(data[i].color, theme) : c);
  const svg = (kids: React.ReactNode) => <svg width={w} height={h} style={{ overflow: 'visible', display: 'block' }}>{kids}</svg>;
  if (l.kind === 'donut') {
    const sum = data.reduce((a, d) => a + d.value, 0), sw = l.strokeWidth ?? Math.min(w, h) * 0.13, r = (Math.min(w, h) - sw) / 2, C = 2 * Math.PI * r, p = E(clamp((t - at) / D)), gap = l.gap ?? 4;
    let acc = 0;
    return svg(<g transform={`translate(${w / 2} ${h / 2}) rotate(-90)`}><circle r={r} fill="none" stroke={track} strokeWidth={sw} opacity={clamp(p * 2)} />{data.map((d, i) => {
      const a = acc / sum, b = d.value / sum; acc += d.value;
      return <circle key={i} r={r} fill="none" stroke={col(i)} strokeOpacity={dim(i)} strokeWidth={sw} strokeDasharray={`${Math.max(0, b * C * p - gap)} ${C}`} strokeDashoffset={-a * C * p} />;
    })}</g>);
  }
  if (l.kind === 'hbar') {
    const rowH = h / n, bh = Math.min(rowH * 0.42, l.gap !== undefined ? rowH - l.gap : 1e9);
    return svg(data.map((d, i) => { const p = pr(i), bw = (w * (d.value - min)) / (max - min) * p; return <g key={i} transform={`translate(0 ${i * rowH})`} opacity={clamp(p * 3)}>
      {l.labels !== false ? <text x={0} y={fs} fill={ink} fillOpacity={dim(i)} style={tx}>{d.label}</text> : null}{l.values !== false ? <text x={w} y={fs} textAnchor="end" fill={muted} style={tx}>{fmt(d.value * p)}</text> : null}
      <rect y={fs * 1.55} width={w} height={bh} rx={l.radius ?? bh / 2} fill={track} /><rect y={fs * 1.55} width={Math.max(0, bw)} height={bh} rx={l.radius ?? bh / 2} fill={col(i)} fillOpacity={dim(i)} /></g>; }));
  }
  const padB = l.labels === false ? 0 : fs * 1.9, padT = l.values ? fs * 1.8 : 0, H = h - padB - padT, Y = (v: number) => padT + H - ((v - min) / (max - min || 1)) * H;
  const base = l.baseline !== false ? <line x1={0} x2={w * E(clamp((t - at) / 0.9))} y1={Y(Math.max(min, 0))} y2={Y(Math.max(min, 0))} stroke={muted} strokeOpacity={0.5} strokeWidth={1.5} /> : null;
  if (l.kind === 'bar') {
    const slot = w / n, bw = Math.max(2, slot - (l.gap ?? slot * 0.36));
    return svg(<>{data.map((d, i) => { const p = pr(i), y0 = Y(Math.max(0, min)), y1 = Y(d.value), bh = Math.abs(y0 - y1) * p, x = i * slot + (slot - bw) / 2, r = Math.min(l.radius ?? 6, bw / 2, bh);
      return <g key={i}><path d={`M${x},${y0}v${-(bh - r)}q0,${-r} ${r},${-r}h${bw - 2 * r}q${r},0 ${r},${r}v${bh - r}z`} fill={col(i)} fillOpacity={dim(i)} />
        {l.values ? <text x={x + bw / 2} y={y0 - bh - fs * 0.6} textAnchor="middle" fill={ink} fillOpacity={clamp(p * 2 - 0.6) * dim(i)} style={tx}>{fmt(d.value * p)}</text> : null}
        {l.labels !== false ? <text x={x + bw / 2} y={h - fs * 0.35} textAnchor="middle" fill={muted} fillOpacity={clamp(p * 2)} style={tx}>{d.label}</text> : null}</g>; })}{base}</>);
  }
  const X = (i: number) => (n === 1 ? w / 2 : (i / (n - 1)) * w), pts = data.map((d, i) => [X(i), Y(d.value)]);
  let path = `M${pts[0]}`;
  for (let i = 1; i < n; i++) {
    if (l.smooth === false) { path += `L${pts[i]}`; continue; }
    // monotone cubic: smooth without inventing peaks that are not in the data
    const m = (k: number) => { if (k <= 0 || k >= n - 1) return 0; const a = (pts[k][1] - pts[k - 1][1]) / (pts[k][0] - pts[k - 1][0]), b = (pts[k + 1][1] - pts[k][1]) / (pts[k + 1][0] - pts[k][0]); return a * b <= 0 ? 0 : (2 * a * b) / (a + b); };
    const dx = (pts[i][0] - pts[i - 1][0]) / 3;
    path += `C${pts[i - 1][0] + dx},${pts[i - 1][1] + m(i - 1) * dx} ${pts[i][0] - dx},${pts[i][1] - m(i) * dx} ${pts[i]}`;
  }
  const p = ease(l.enter?.ease, 'cubic-in-out')(clamp((t - at) / D)), sw = l.strokeWidth ?? 5, hi = l.highlight ?? n - 1, tip = clamp((p - 0.85) / 0.15);
  return svg(<>{base}
    {l.kind === 'area' ? <><defs><linearGradient id={gid} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={c} stopOpacity={0.3} /><stop offset="1" stopColor={c} stopOpacity={0} /></linearGradient><clipPath id={gid + 'c'}><rect x={0} y={-50} width={w * p} height={h + 100} /></clipPath></defs><path d={`${path}L${w},${Y(Math.max(min, 0))}L0,${Y(Math.max(min, 0))}Z`} fill={`url(#${gid})`} clipPath={`url(#${gid}c)`} /></> : null}
    {p > 0.001 ? <path d={path} fill="none" stroke={c} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={`${p} 2`} /> : null}
    {tip > 0 ? <g transform={`translate(${pts[hi][0]} ${pts[hi][1]}) scale(${tip})`}><circle r={sw * 2.6} fill={c} fillOpacity={0.22} /><circle r={sw * 1.3} fill={c} /></g> : null}
    {l.values && tip > 0 ? <text x={pts[hi][0]} y={pts[hi][1] - fs * 1.1} textAnchor={hi === n - 1 ? 'end' : hi === 0 ? 'start' : 'middle'} fill={ink} fillOpacity={tip} style={{ ...tx, fontWeight: 600 }}>{fmt(data[hi].value)}</text> : null}
    {l.labels !== false ? data.map((d, i) => (n > 8 && i % Math.ceil(n / 7) && i !== n - 1 ? null : <text key={i} x={X(i)} y={h - fs * 0.35} textAnchor={i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'} fill={muted} fillOpacity={clamp(p * 3 - (i / n) * 2)} style={tx}>{d.label}</text>)) : null}
  </>);
};
export { fxStyle, mix };
