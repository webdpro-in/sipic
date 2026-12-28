import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Img } from 'remotion';
import { animState, clamp, color, fill, fontCss, fxStyle, letterPaint, orderDelay, role, sample, shineAt, useFilm } from './ctx.tsx';
import { ease } from '../../app/easing.ts';

type Seg = { t: string; em: boolean };
type Word = { segs: Seg[]; line: number; em: boolean };
/** "Every *rupee* counts" -> words with emphasis flags. Marked phrases stay together so the mark is continuous. */
export function parse(text: string, keepPhrase: boolean): Word[][] {
  return text.split('\n').map((ln, li) => {
    const words: Word[] = [];
    let em = false, cur: Seg[] = [], buf = '';
    const flush = () => { if (buf) cur.push({ t: buf, em }); buf = ''; };
    const end = () => { flush(); if (cur.length) words.push({ segs: cur, line: li, em: cur.some((s) => s.em) }); cur = []; };
    for (const ch of ln) {
      if (ch === '*') { flush(); em = !em; } else if (/\s/.test(ch) && ch !== '\u00a0' && !(em && keepPhrase)) end(); else buf += ch;
    }
    end();
    return words;
  });
}
export function textStyle(l: any, theme: any): React.CSSProperties {
  const r = role(theme, l.role);
  const size = l.size ?? 48;
  const cs = l.case ?? r.case;
  return {
    fontFamily: `${fontCss(l.font ?? r.font)}, "Noto Sans Devanagari Variable", sans-serif`, fontSize: size, fontWeight: l.weight ?? r.weight ?? 400,
    letterSpacing: `${l.tracking ?? r.tracking ?? 0}em`, lineHeight: l.leading ?? r.leading ?? 1.15, fontStyle: (l.italic ?? r.italic) ? 'italic' : undefined,
    textTransform: cs === 'upper' ? 'uppercase' : cs === 'lower' ? 'lowercase' : undefined, color: l.fill ? sample(l.fill, theme, 0.35) : color(l.color, theme, theme.colors.ink),
    textAlign: l.align ?? 'left', fontKerning: 'normal', fontOpticalSizing: 'auto', textRendering: 'geometricPrecision', WebkitFontSmoothing: 'antialiased',
  };
}
const MASK = 'inset(-0.18em -0.4em -0.24em -0.4em)';

export const TextLayer: React.FC<{ l: any; t: number; until?: number }> = ({ l, t, until }) => {
  const { film: { theme }, unit } = useFilm();
  const em = { ...(theme.emphasis ?? {}), ...(l.emphasis ?? {}) };
  const hasMark = em.mark && em.mark !== 'none';
  const lines = useMemo(() => parse(l.text, hasMark), [l.text, hasMark]);
  const type = l.enter?.type ?? 'none';
  const lit = type === 'light', litC = lit ? color(l.enter.color ?? 'accent', theme) : '', litD = l.enter?.duration ?? 0.7;
  const split = l.split ?? (type === 'type' || lit ? 'chars' : type === 'mask-rise' || type === 'mask-drop' ? 'lines' : 'none');
  const ref = useRef<HTMLDivElement>(null);
  const [rows, setRows] = useState<number[]>([]);
  const [shrink, setShrink] = useState(1);
  const base = textStyle(l, theme);
  useLayoutEffect(() => {
    if (!ref.current) return;
    if (l.fit) {
      const need = Math.max(...Array.from(ref.current.querySelectorAll<HTMLElement>('[data-line]')).map((e) => e.scrollWidth)), have = ref.current.clientWidth;
      if (need > have + 1 && shrink === 1) setShrink(have / need);
    }
    if (split === 'lines') {
      let last = -1e9, row = -1;
      const r = Array.from(ref.current.querySelectorAll<HTMLElement>('[data-w]')).map((e) => { if (Math.abs(e.offsetTop - last) > 4) { row++; last = e.offsetTop; } return row; });
      if (r.join() !== rows.join()) setRows(r);
    }
  });
  if (l.marquee) return <Marquee l={l} t={t} style={base} />;
  if (l.swap) return <Swap l={l} t={t} style={base} />;

  const step = l.enter?.stagger ?? (split === 'chars' ? (type === 'type' ? 0.045 : lit ? 0.028 : 0.018) : split === 'lines' ? 0.1 : theme.motion?.stagger ?? 0.05);
  const total = split === 'chars' ? lines.flat().reduce((n, w) => n + w.segs.reduce((a, s) => a + [...s.t].length, 0), 0) : split === 'lines' ? (rows.at(-1) ?? 0) + 1 : lines.flat().length;
  const masked = type.startsWith('mask') || l.exit?.type?.startsWith('mask');
  const unitFx = (i: number) => animState(l, t, theme, unit, orderDelay(i, total, l.enter?.order, step), until);
  const whole = split === 'none' ? animState(l, t, theme, unit, 0, until) : null;
  const emStyle: React.CSSProperties = { color: em.color ? color(em.color, theme) : undefined, fontFamily: em.font ? fontCss(em.font) : undefined, fontStyle: em.italic ? 'italic' : undefined, fontWeight: em.weight, };
  const markP = ease('expo-out')(clamp((t - (em.markAt ?? (l.at ?? 0) + 0.55)) / 0.7));

  const sh = shineAt(l, t, theme), paintOf = (e: boolean) => (e ? em.fill ?? (em.color ? (sh ? em.color : undefined) : l.fill) : l.fill) ?? (sh ? l.color ?? 'ink' : undefined);
  // A gradient runs through the whole line, not through each word again.
  const run = split === 'none' && !!l.fill && !sh && !l.outline && !lines.flat().some((w) => w.em);
  const inner = (s: Seg, k: React.Key, body: React.ReactNode, word = 0) => { const p = split === 'chars' || run ? undefined : paintOf(s.em); return <span key={k} style={{ ...(s.em ? emStyle : {}), ...(s.em && em.fill ? { color: sample(em.fill, theme, 0.35) } : {}), ...(p ? letterPaint(p, theme, sh ? { x: sh.p * 1.8 - 0.4 - word * 0.22, c: sh.c } : undefined) : {}) }}>{body}</span>; };
  const charTint = (e: boolean, i: number) => { const p = paintOf(e); if (!p) return undefined; const u = (i + 0.5) / Math.max(1, total), c = sample(p, theme, u), k = sh ? clamp(1 - Math.abs(sh.p * 1.6 - 0.3 - u) / 0.2) : 0; return k > 0.01 ? `color-mix(in srgb, ${sh!.c} ${(k * 100).toFixed(1)}%, ${c})` : c; };
  let wi = 0, ci = 0; const seen: Record<string, number> = {};
  const renderWord = (w: Word, k: number) => {
    const idx = split === 'lines' ? rows[wi] ?? 0 : wi;
    wi++;
    let body: React.ReactNode;
    if (split === 'chars') {
      body = w.segs.map((s, si) => inner(s, si, [...s.t].map((ch, j) => {
        let tint = charTint(s.em, ci); const n = ci, f = unitFx(ci++);
        if (lit) { const u = clamp((t - (l.at ?? 0) - orderDelay(n, total, l.enter?.order, step)) / litD), g = 1 - clamp((u - 0.3) / 0.7); if (g > 0.004) tint = `color-mix(in oklab, ${litC} ${(g * 100).toFixed(1)}%, ${tint ?? (s.em && em.color ? color(em.color, theme) : base.color)})`; }
        const c = <span key={j} style={{ display: 'inline-block', ...(tint ? { color: tint } : {}), ...fxStyle(f), ...(f.unitShift ? { transform: `translateY(${f.unitShift}em)` } : {}) }}>{ch}</span>;
        return masked ? <span key={j} style={{ display: 'inline-block', clipPath: MASK }}>{c}</span> : c;
      })));
    } else {
      const segs = w.segs.map((s, si) => inner(s, si, s.t, wi - 1));
      if (split === 'none') body = segs;
      else {
        const f = unitFx(idx);
        body = <span style={{ display: 'inline-block', ...fxStyle(f), ...(f.unitShift ? { transform: `translateY(${f.unitShift * parseFloat(String(base.lineHeight))}em)` } : {}) }}>{segs}</span>;
      }
    }
    const plainWord = w.segs.map((s) => s.t).join(''), said = plainWord.replace(/[^\p{L}\p{N}'’&-]/gu, ''), nth = (seen[said] = (seen[said] ?? 0) + 1), chip = l.chips?.find((c: any) => { const [q, n] = c.word.split('#'); return q === said && Number(n ?? 1) === nth; });
    if (chip) return <Chip key={k} c={chip} t={t} at={chip.at ?? l.at ?? 0} tail={plainWord.slice(plainWord.indexOf(said) + said.length)} said={said} base={base} clip={masked && split !== 'chars' ? MASK : undefined}>{body}</Chip>;
    const mark = w.em && hasMark ? <Mark kind={em.mark} p={markP} c={color(em.markColor ?? 'accent', theme)} /> : null;
    return <span key={k} data-w="" style={{ display: 'inline-block', position: 'relative', whiteSpace: 'pre', clipPath: masked && split !== 'chars' && !mark ? MASK : undefined }}>
      {em.mark === 'highlight' ? mark : null}<span style={{ position: 'relative' }}>{body}</span>{em.mark !== 'highlight' ? mark : null}
    </span>;
  };
  const f0 = whole, body = lines.map((ws, i) => { const row = ws.length ? ws.map((w, k) => [k ? ' ' : null, renderWord(w, k)]) : '\u00a0'; return <div key={i} data-line="">{run ? <span style={{ display: 'inline-block', ...letterPaint(l.fill, theme) }}>{row}</span> : row}</div>; });
  return (
    <div ref={ref} style={{ ...base, fontSize: (l.size ?? 48) * shrink, whiteSpace: l.fit ? 'nowrap' : undefined, ...(f0 ? fxStyle(f0) : {}), ...(f0?.track ? { letterSpacing: `calc(${base.letterSpacing} + ${f0.track}em)`, whiteSpace: 'nowrap' } : {}),
      textWrap: l.w ? 'balance' : undefined, width: l.w === undefined ? 'max-content' : undefined }}>
      {l.outline ? <Outline id={l.id} w={l.outline} c={String(base.color)}>{body}</Outline> : body}
    </div>
  );
};
/** A word that opens into a piece of interface while the sentence makes room for it. */
const Chip: React.FC<{ c: any; t: number; at: number; tail: string; said: string; base: React.CSSProperties; clip?: string; children: React.ReactNode }> = ({ c, t, at, tail, said, base, clip, children }) => {
  const { film: { theme }, assets, icons } = useFilm(), r = useRef<HTMLSpanElement>(null), o = useRef<HTMLSpanElement>(null), [m, setM] = useState([0, 0]);
  useLayoutEffect(() => { const a = r.current?.offsetWidth ?? 0, b = o.current?.offsetWidth ?? 0; if (a !== m[0] || b !== m[1]) setM([a, b]); });
  const D = c.duration ?? 0.42, u = clamp((t - at) / D), p = ease('snap-settle')(u), g = ease('pop-over')(u), hit = c.press === undefined ? 0 : t < c.press ? 0 : t < c.press + 0.09 ? (t - c.press) / 0.09 : Math.exp(-(t - c.press - 0.09) / 0.12), as = c.image ? assets[c.image] : undefined, swap = !!(c.text || as), ink = color(c.color, theme, theme.colors.background), size = parseFloat(String(base.fontSize)) || 48;
  const pad = as ? 0 : 0.34, w = as ? (c.w ?? 1.4) * size : 0, out = swap ? clamp(p * 2.2) : 0;
  const width = !m[0] ? undefined : `calc(${(1 - p) * m[0] + p * (as ? w : swap ? m[1] : m[0])}px + ${(2 * pad + (c.icon ? 0.86 : 0)) * p}em)`;
  return <span data-w="" data-chip={u > 0 ? String(as ? '' : ink) : undefined} style={{ display: 'inline-block', position: 'relative', whiteSpace: 'pre', clipPath: u > 0 ? undefined : clip, width: u > 0 ? width : undefined, margin: u > 0 ? `0 ${0.1 * p}em` : undefined, transform: hit ? `scale(${1 - 0.07 * hit})` : undefined }}>
    {u > 0 ? <span style={{ position: 'absolute', inset: '-0.05em 0', borderRadius: `${c.radius ?? 0.36}em`, overflow: 'hidden', opacity: clamp(p * 3), transform: `scale(${0.88 + 0.12 * g})`, background: as ? undefined : fill(c.fill ?? 'accent', theme), boxShadow: as ? undefined : `inset 0 0.035em 0 rgba(255,255,255,.34), inset 0 -0.03em 0 rgba(0,0,0,.14), 0 0.1em 0.3em -0.06em rgba(0,0,0,.35)${c.stroke ? `, inset 0 0 0 0.03em ${color(c.stroke, theme)}` : ''}`, filter: hit ? `brightness(${1 + 0.18 * hit})` : undefined }}>{as ? <Img src={as.url} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : null}</span> : null}
    {c.icon && u > 0 ? <svg viewBox="0 0 24 24" fill="none" stroke={ink} strokeWidth={2.3} strokeLinecap="round" strokeLinejoin="round" style={{ position: 'absolute', left: `${pad * 0.86}em`, top: '50%', width: '0.7em', height: '0.7em', opacity: clamp(p * 1.6 - 0.4), transform: `translateY(-50%) scale(${0.4 + 0.6 * g})` }} dangerouslySetInnerHTML={{ __html: icons[c.icon] }} /> : null}
    <span ref={r} style={{ position: 'relative', display: 'inline-block', opacity: 1 - out, left: swap ? 0 : `${(pad + (c.icon ? 0.86 : 0)) * p}em`, color: u > 0 && !swap ? `color-mix(in oklab, ${ink} ${clamp(p * 1.4) * 100}%, currentColor)` : undefined }}>{u > 0 ? said : children}</span>
    {c.text ? <span ref={o} style={{ position: 'absolute', left: `${(pad + (c.icon ? 0.86 : 0)) * p}em`, top: 0, whiteSpace: 'pre', color: ink, opacity: u > 0 ? clamp(p * 2 - 0.7) : 0 }}>{c.text}</span> : null}
    {u > 0 && tail ? <span style={{ position: 'absolute', left: '100%', top: 0 }}>{tail}</span> : null}
  </span>;
};
/** The rim of the finished letters. A plain stroke would also show the overlaps inside variable fonts. */
const Outline: React.FC<{ id: string; w: number; c: string; children: React.ReactNode }> = ({ id, w, c, children }) => { const f = `rim-${id}`, r = Math.max(1, w / 2); return <><svg width="0" height="0" style={{ position: 'absolute' }}><filter id={f} x="-10%" y="-20%" width="120%" height="140%" colorInterpolationFilters="sRGB"><feMorphology in="SourceAlpha" operator="dilate" radius={r} result="a" /><feMorphology in="SourceAlpha" operator="erode" radius={Math.max(0.5, w - r)} result="b" /><feComposite in="a" in2="b" operator="out" result="r" /><feFlood floodColor={c} /><feComposite in2="r" operator="in" /></filter></svg><div style={{ filter: `url(#${f})` }}>{children}</div></>; };
const Mark: React.FC<{ kind: string; p: number; c: string }> = ({ kind, p, c }) => {
  if (kind === 'highlight') return <span style={{ position: 'absolute', inset: '0.06em -0.12em 0.02em', background: c, transform: `scaleX(${p})`, transformOrigin: '0 50%' }} />;
  if (kind === 'box') return <svg style={{ position: 'absolute', left: '-0.18em', top: '-0.02em', width: 'calc(100% + 0.36em)', height: '104%', overflow: 'visible' }}><rect width="100%" height="100%" fill="none" stroke={c} strokeWidth="0.045em" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} /></svg>;
  return <span style={{ position: 'absolute', left: 0, right: 0, [kind === 'strike' ? 'top' : 'bottom']: kind === 'strike' ? '54%' : '0.02em', height: '0.055em', background: c, transform: `scaleX(${p})`, transformOrigin: '0 50%' } as any} />;
};
const plain = (s: string) => s.replace(/\*/g, '');
const Swap: React.FC<{ l: any; t: number; style: React.CSSProperties }> = ({ l, t, style }) => {
  const { film: { theme }, unit } = useFilm();
  const items = [{ at: l.at ?? 0, text: l.text }, ...l.swap];
  const D = 0.6;
  let k = 0;
  while (k + 1 < items.length && t >= items[k + 1].at) k++;
  const p = k === 0 ? 1 : ease(theme.motion?.ease, 'expo-out')(clamp((t - items[k].at) / D));
  const f = k === 0 ? animState({ ...l, enter: l.enter ?? { type: 'fade' } }, t, theme, unit) : null;
  return <div style={{ ...style, display: 'inline-grid', justifyItems: style.textAlign === 'center' ? 'center' : style.textAlign === 'right' ? 'end' : 'start', clipPath: 'inset(-0.1em -0.3em -0.16em)', whiteSpace: 'nowrap', width: 'max-content', ...(f ? fxStyle(f) : {}) }}>
    {items.map((it, i) => <span key={i} {...(i === k ? { 'data-w': '' } : {})} style={{ gridArea: '1/1', visibility: i === k || (i === k - 1 && p < 1) ? 'visible' : 'hidden', transform: i === k ? `translateY(${(1 - p) * 125 + (f?.unitShift ?? 0) * 100}%)` : i === k - 1 ? `translateY(${-p * 125}%)` : undefined }}><span style={l.fill ? letterPaint(l.fill, theme) : undefined}>{plain(it.text)}</span></span>)}
  </div>;
};
const Marquee: React.FC<{ l: any; t: number; style: React.CSSProperties }> = ({ l, t, style }) => {
  const r = useRef<HTMLSpanElement>(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => { const n = r.current?.offsetWidth ?? 0; if (n && n !== w) setW(n); });
  const { film } = useFilm();
  const n = w ? Math.ceil((film.format.width * 1.5) / w) + 2 : 3;
  const s = w ? ((t * l.marquee) % w + w) % w : 0;
  return <div style={{ ...style, whiteSpace: 'pre', transform: `translateX(${-s}px)`, width: 'max-content' }}>{Array.from({ length: n }, (_, i) => <span key={i} ref={i ? undefined : r} style={{ display: 'inline-block', ...(l.fill ? letterPaint(l.fill, film.theme) : {}) }}>{plain(l.text)}{'\u2003'}</span>)}</div>;
};
export const NumberLayer: React.FC<{ l: any; t: number; until?: number }> = ({ l, t, until }) => {
  const { film: { theme }, unit } = useFilm();
  const at = l.at ?? 0, d = l.duration ?? 1.4;
  const v = (l.from ?? 0) + (l.to - (l.from ?? 0)) * ease(l.ease, 'expo-out')(clamp((t - at) / d));
  const nf = new Intl.NumberFormat(l.locale ?? 'en-US', { minimumFractionDigits: l.decimals ?? 0, maximumFractionDigits: l.decimals ?? 0 });
  const s = (x: number) => `${l.prefix ?? ''}${nf.format(x)}${l.suffix ?? ''}`;
  const st = textStyle({ role: 'display', ...l }, theme);
  const f = animState(l, t, theme, unit, 0, until);
  return <div style={{ ...st, ...fxStyle(f), fontVariantNumeric: 'tabular-nums', display: 'inline-grid', whiteSpace: 'nowrap', width: 'max-content', clipPath: f.unitShift ? MASK : fxStyle(f).clipPath }}>
    <span style={{ gridArea: '1/1', visibility: 'hidden' }}>{s(l.to)}</span><span style={{ gridArea: '1/1', textAlign: l.align ?? 'left', transform: f.unitShift ? `translateY(${f.unitShift}em)` : undefined }}><span style={l.fill ? letterPaint(l.fill, theme) : undefined}>{s(v)}</span></span>
  </div>;
};
