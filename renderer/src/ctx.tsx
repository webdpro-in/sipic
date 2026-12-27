import React, { createContext, useContext } from 'react';
import { ease } from '../../app/easing.ts';
import { FONTS } from '../../app/fonts.ts';

export type Asset = { url: string; w?: number; h?: number; kind: string; svg?: string; family?: string };
export type FilmProps = {
  film: any; assets: Record<string, Asset>; icons: Record<string, string>; captions?: { start: number; end: number; text: string }[];
  probe?: boolean; audioUrl?: string; [k: string]: unknown;
};
export const Ctx = createContext<FilmProps & { unit: number }>(null as any);
export const useFilm = () => useContext(Ctx);

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a: number, b: number, p: number) => a + (b - a) * p;

export function color(c: string | undefined, theme: any, fb = 'transparent'): string {
  if (!c) return fb;
  const [name, a] = c.split('/');
  const base = theme.colors[name.trim()];
  if (!base) return c;
  return a === undefined ? base : `color-mix(in srgb, ${base} ${Number(a)}%, transparent)`;
}
export function fill(f: any, theme: any, fb = 'transparent'): string {
  if (!f) return fb;
  if (typeof f === 'string') return color(f, theme, fb);
  const stops = f.stops.map(([c, p]: any) => `${color(c, theme)} ${p <= 1 ? p * 100 : p}%`).join(', ');
  return f.type === 'radial' ? `radial-gradient(circle at ${f.at ?? '50% 50%'}, ${stops})` : `linear-gradient(${f.angle ?? 180}deg, ${stops})`;
}
const at01 = (p: number) => (p <= 1 ? p : p / 100);
/** Colour of a gradient at u (0..1). */
export function sample(f: any, theme: any, u: number): string {
  if (typeof f === 'string') return color(f, theme);
  const s = f.stops; let i = 0; while (i + 1 < s.length - 1 && u > at01(s[i + 1][1])) i++;
  const a = at01(s[i][1]), b = at01(s[i + 1][1]); return `color-mix(in srgb, ${color(s[i + 1][0], theme)} ${(clamp((u - a) / Math.max(1e-4, b - a)) * 100).toFixed(1)}%, ${color(s[i][0], theme)})`;
}
/** Paint letters with a gradient and an optional passing light. x is where the light is, 0..1 across the word. */
export function letterPaint(f: any, theme: any, light?: { x: number; c: string }): React.CSSProperties {
  const g = typeof f === 'string' ? `linear-gradient(${color(f, theme)}, ${color(f, theme)})` : fill({ ...f, angle: f.angle ?? 90 }, theme), x = light ? light.x * 100 : 0;
  return { backgroundImage: light && x > -40 && x < 140 ? `linear-gradient(100deg, transparent ${x - 32}%, ${light.c} ${x}%, transparent ${x + 32}%), ${g}` : g, WebkitBackgroundClip: 'text', backgroundClip: 'text', WebkitTextFillColor: 'transparent', padding: '0.12em 0.03em', margin: '-0.12em -0.03em', WebkitBoxDecorationBreak: 'clone' };
}
export function shineAt(l: any, t: number, theme: any) { const s = l.shine; return s ? { p: (t - (s.at ?? (l.at ?? 0) + 0.5)) / (s.duration ?? 1.1), c: s.color ? color(s.color, theme) : `color-mix(in srgb, ${color('accent', theme)} 45%, white)` } : null; }
export const fontCss = (name?: string) => (!name ? undefined : FONTS[name] ? `"${FONTS[name].css}"` : `"${name}"`);
export function role(theme: any, r = 'body') {
  const t = theme.type;
  return t[r] ?? (r === 'heading' ? t.display : t.body);
}

/** Sample keyframes [[t, value, ease?], …]; the ease describes the move INTO that key. */
export function key(ks: any[] | undefined, t: number, fb: number, defEase?: any): number {
  if (!ks?.length) return fb;
  if (t <= ks[0][0]) return ks[0][1];
  for (let i = 1; i < ks.length; i++) {
    if (t <= ks[i][0]) {
      const [t0, v0] = ks[i - 1], [t1, v1, e] = ks[i];
      return mix(v0, v1, ease(e, defEase ?? 'cinematic')(clamp((t - t0) / Math.max(1e-4, t1 - t0))));
    }
  }
  return ks[ks.length - 1][1];
}
export function key3(ks: any[] | undefined, t: number, fb: number[]): number[] {
  if (!ks?.length) return fb;
  return [0, 1, 2].map((i) => key(ks.map((k) => [k[0], k[1][i], k[2]]), t, fb[i]));
}

export type Fx = { opacity: number; x: number; y: number; scale: number; blur: number; rotateX: number; skew: number; clip?: string; unitShift: number; draw: number; track: number };
export const FX0: Fx = { opacity: 1, x: 0, y: 0, scale: 1, blur: 0, rotateX: 0, skew: 0, unitShift: 0, draw: 1, track: 0 };

/** State of an element at progress p (0 hidden, 1 settled). */
export function fx(type: string, p: number, dist: number): Fx {
  const q = 1 - p, o = clamp(p * 1.6);
  const f = { ...FX0 };
  switch (type) {
    case 'fade': f.opacity = clamp(p); break;
    case 'rise': f.opacity = o; f.y = q * dist; break;
    case 'drop': f.opacity = o; f.y = -q * dist; break;
    case 'slide-left': f.opacity = o; f.x = q * dist; break;
    case 'slide-right': f.opacity = o; f.x = -q * dist; break;
    case 'scale': f.opacity = o; f.scale = mix(0.86, 1, p); break;
    case 'zoom-out': f.opacity = o; f.scale = mix(1.18, 1, p); break;
    case 'pop': f.opacity = clamp(p * 4); f.scale = mix(0.4, 1, p); break;
    case 'blur': f.opacity = clamp(p); f.blur = clamp(q) * dist * 0.35; f.scale = mix(1.04, 1, p); break;
    case 'wipe-right': f.clip = `inset(-20% ${clamp(q) * 100}% -20% 0)`; break;
    case 'wipe-left': f.clip = `inset(-20% 0 -20% ${clamp(q) * 100}%)`; break;
    case 'wipe-up': f.clip = `inset(${clamp(q) * 100}% -20% 0 -20%)`; break;
    case 'wipe-down': f.clip = `inset(0 -20% ${clamp(q) * 100}% -20%)`; break;
    case 'iris': f.clip = `circle(${clamp(p) * 75}% at 50% 50%)`; break;
    case 'mask-rise': f.unitShift = q * 1.35; break;
    case 'mask-drop': f.unitShift = -q * 1.35; break;
    case 'track': f.opacity = clamp(p * 1.3); f.track = q * 0.35; break;
    case 'flip': f.opacity = o; f.rotateX = q * -80; f.y = q * dist * 0.4; break;
    case 'skew-rise': f.opacity = o; f.y = q * dist * 1.4; f.skew = q * 7; break;
    case 'draw': f.draw = clamp(p); break;
    case 'light': f.opacity = clamp(p * 1.15); f.x = q * dist * 0.1; f.blur = clamp(q) * dist * 0.06; break;
    case 'type': f.opacity = p > 0 ? 1 : 0; break;
  }
  return f;
}
const DUR: Record<string, number> = { type: 0.01, pop: 0.55, draw: 1.1, fade: 0.5 };
export function animState(l: any, t: number, theme: any, unit: number, delay = 0, until?: number): Fx {
  const m = theme.motion ?? {};
  const at = l.at ?? 0;
  const e = l.enter;
  if (l.exit) {
    const d = l.exit.duration ?? m.exitDuration ?? 0.4;
    const start = l.exit.at ?? (until !== undefined ? until - d : Infinity);
    if (t > start) {
      const p = 1 - ease(l.exit.ease ?? m.exitEase, 'expo-in')(clamp((t - start - delay * 0.5) / d));
      const f = fx(l.exit.type, p, (l.exit.distance ?? 60) * unit);
      return { ...f, x: -f.x, y: -f.y, unitShift: -f.unitShift, clip: f.clip };
    }
  }
  if (!e || e.type === 'none') return FX0;
  const d = Math.max(0.001, e.duration ?? DUR[e.type] ?? m.duration ?? 0.8);
  const raw = (t - at - delay) / d;
  const p = raw <= 0 ? 0 : ease(e.ease ?? m.ease, e.type === 'pop' ? 'spring' : 'expo-out')(clamp(raw));
  return fx(e.type, p, (e.distance ?? 60) * unit);
}
export function fxStyle(f: Fx): React.CSSProperties {
  const tf = [];
  if (f.x || f.y) tf.push(`translate3d(${f.x.toFixed(3)}px, ${f.y.toFixed(3)}px, 0)`);
  if (f.scale !== 1) tf.push(`scale(${f.scale.toFixed(5)})`);
  if (f.rotateX) tf.push(`perspective(900px) rotateX(${f.rotateX}deg)`);
  if (f.skew) tf.push(`skewY(${f.skew}deg)`);
  return { opacity: f.opacity, transform: tf.length ? tf.join(' ') : undefined, filter: f.blur > 0.05 ? `blur(${f.blur.toFixed(2)}px)` : undefined, clipPath: f.clip };
}
export function hash(n: number) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
export function orderDelay(i: number, n: number, order: string | undefined, step: number) {
  switch (order) {
    case 'reverse': return (n - 1 - i) * step;
    case 'center': return Math.abs(i - (n - 1) / 2) * step;
    case 'edges': return ((n - 1) / 2 - Math.abs(i - (n - 1) / 2)) * step;
    case 'random': return hash(i + 1) * n * step;
    default: return i * step;
  }
}
