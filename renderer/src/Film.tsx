import React, { useId, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { AbsoluteFill, Html5Audio, cancelRender, continueRender, delayRender, useCurrentFrame, useVideoConfig } from 'remotion';
import type { Asset, FilmProps } from "./ctx.tsx";
import { Ctx, FX0, animState, clamp, color, fill, fontCss, fxStyle, hash, key, mix, role, useFilm } from './ctx.tsx';
import { NumberLayer, TextLayer } from './Text.tsx';
import { ChartLayer, CursorLayer, IconLayer, PathLayer, ShapeLayer, SvgLayer, useBox } from './Vector.tsx';
import { ImageLayer, ScreenLayer, VideoLayer, screenRadius } from './Media.tsx';
import { UiLayer } from './Ui.tsx';
import { EditorLayer } from './Editor.tsx';
import { ShaderLayer, ThreeLayer } from './Gl.tsx';
import { getLength, getPointAtLength, getTangentAtLength } from '@remotion/paths';
import { ease } from '../../app/easing.ts';
import { transitionSpan } from '../timing.ts';

const css = (v: any) => (typeof v === 'number' ? `${v}px` : v);
const ANCH: Record<string, [number, number]> = { tl: [0, 0], t: [50, 0], tr: [100, 0], l: [0, 50], c: [50, 50], r: [100, 50], bl: [0, 100], b: [50, 100], br: [100, 100] };
const LEN = new Map<string, number>(), plen = (d: string) => { let n = LEN.get(d); if (n === undefined) LEN.set(d, n = getLength(d)); return n; };
/** Position and heading of a layer that travels along a path. */
function along(f: any, t: number) {
  const q = ease(f.ease ?? 'cinematic')(clamp((t - (f.at ?? 0)) / (f.duration ?? 1.5))), u = clamp((f.from ?? 0) + ((f.to ?? 1) - (f.from ?? 0)) * q), n = plen(f.d) * u, p = getPointAtLength(f.d, n), g = f.orient ? getTangentAtLength(f.d, n) : null;
  return { x: p?.x ?? 0, y: p?.y ?? 0, r: g ? (Math.atan2(g.y, g.x) * 180) / Math.PI : 0 };
}
const SELF_ENTER = new Set(['text', 'number', 'chart']); // these animate their own parts

const BOXED = new Set(['shape', 'image', 'screen', 'video']);
/** Coloured light under a layer and a gradient rim around it. */
/** Lets a layer melt away towards its sides, like a panel sinking into the dark. */
const softEdge = (f: any): React.CSSProperties => { const g = [f.bottom ? `linear-gradient(to top, transparent, #000 ${f.bottom * 100}%)` : '', f.top ? `linear-gradient(to bottom, transparent, #000 ${f.top * 100}%)` : '', f.left ? `linear-gradient(to right, transparent, #000 ${f.left * 100}%)` : '', f.right ? `linear-gradient(to left, transparent, #000 ${f.right * 100}%)` : ''].filter(Boolean).join(', '); return g ? { maskImage: g, maskComposite: 'intersect' } : {}; };
const Lit: React.FC<{ l: any; t: number; children: React.ReactNode }> = ({ l, t, children }) => {
  const { film: { theme }, unit } = useFilm(), g = l.glow, e = l.edge, boxed = BOXED.has(l.type) && l.kind !== 'line' && l.kind !== 'polygon';
  const gs = l.type === 'shape' ? l.glass : undefined;
  const cs = (c: string[]) => (c.length > 1 ? c : [c[0], c[0]]).map((x) => color(x, theme)).join(', ');
  // A line drawing glows along its line, never across its empty middle.
  if (g && l.type === 'shape' && (l.kind === 'ring' || (!l.fill && l.stroke))) { const b = g.blur ?? 48 * unit, o = (g.opacity ?? 0.5) * 100, sh = (c: string, r: number) => `drop-shadow(0 ${g.y ?? 0}px ${r}px color-mix(in srgb, ${color(c, theme)} ${o}%, transparent))`; children = <div style={{ width: '100%', height: '100%', filter: `${sh(g.colors[0], b / 14)} ${sh(g.colors[0], b / 5)} ${sh(g.colors[1] ?? g.colors[0], b / 2)}` }}>{children}</div>; if (!e) return <>{children}</>; return <Lit l={{ ...l, glow: undefined }} t={t}>{children}</Lit>; }
  if (!boxed) return g ? <div style={{ width: '100%', height: '100%', filter: `drop-shadow(0 ${g.y ?? 24 * unit}px ${(g.blur ?? 48 * unit) / 2}px color-mix(in srgb, ${color(g.colors[0], theme)} ${(g.opacity ?? 0.5) * 100}%, transparent))` }}>{children}</div> : <>{children}</>;
  const r = l.kind === 'ellipse' || l.kind === 'ring' ? '50%' : l.type === 'screen' ? screenRadius(l, theme, unit) : key(l.keys?.radius, t, l.radius ?? 0), sp = g?.spread ?? 0;
  return <div style={{ position: 'relative', width: '100%', height: '100%' }}>
    {g ? <div style={{ position: 'absolute', inset: -sp, borderRadius: r, background: `linear-gradient(90deg, ${cs(g.colors)})`, filter: `blur(${g.blur ?? 48 * unit}px)`, transform: `translateY(${g.y ?? 30 * unit}px)`, opacity: g.opacity ?? 0.45 }} /> : null}
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>{children}</div>
    {gs ? <><div style={{ position: 'absolute', inset: 0, borderRadius: r, background: `radial-gradient(120% 130% at ${(gs.from?.[0] ?? 0.2) * 100}% ${(gs.from?.[1] ?? -0.1) * 100}%, ${color(gs.light ?? 'ink/30', theme)} 0%, transparent 62%), ${color(gs.tint ?? 'ink/6', theme)}` }} /><div style={{ position: 'absolute', inset: 0, borderRadius: r, boxShadow: `inset 0 ${1.2 * unit}px ${1 * unit}px ${color(gs.rim ?? 'ink/50', theme)}, inset 0 0 ${26 * unit}px ${color(gs.light ?? 'ink/30', theme)}`, opacity: 0.55 }} /></> : null}
    {e ? <div style={{ position: 'absolute', inset: 0, borderRadius: r, padding: e.width ?? 3 * unit, background: `linear-gradient(${e.angle ?? 120}deg, ${cs(e.colors)})`, mask: 'linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)', pointerEvents: 'none' }} /> : null}
  </div>;
};
/** What a camera shutter would smear at this moment, as blur along x and y in the layer's own axes. */
function smear(l: any, t: number, w: number, h: number, at: (t: number) => number[], k: number): [number, number] {
  const H = 1 / 120, a = at(t - H), b = at(t + H), d = b.map((v, i) => v - a[i]), rz = (-b[2] * Math.PI) / 180, c = Math.cos(rz), s = Math.sin(rz), rad = Math.PI / 180;
  const x = Math.abs(d[0] * c - d[1] * s) + Math.abs(d[2]) * rad * h * 0.3 + Math.abs(d[4]) * rad * w * 0.3 + Math.abs(d[5]) * w * 0.25, y = Math.abs(d[0] * s + d[1] * c) + Math.abs(d[2]) * rad * w * 0.3 + Math.abs(d[3]) * rad * h * 0.3 + Math.abs(d[5]) * h * 0.25;
  return [Math.min(80, x * 0.29 * k), Math.min(80, y * 0.29 * k)];
}
/** 1 on the beat or word, falling away after it. A quick rise keeps it from popping. */
const pulse = (r: any, t: number) => { if (!r?.times?.length) return 0; let v = 0; for (const q of r.times) { const d = t - q; if (d < -0.05) break; if (d < 1.5) v = Math.max(v, d < 0 ? 1 + d / 0.05 : Math.exp(-d / (r.decay ?? 0.18))); } return v; };
export const LayerView: React.FC<{ l: any; t: number; end: number; tag?: string; room?: boolean; dim?: number }> = React.memo(({ l, t, end, tag, room, dim = 1 }) => {
  const mid = useId().replace(/:/g, '');
  const { film: { theme, format }, unit } = useFilm();
  const until = l.until;
  const box = useBox(l, t, l.type === 'screen' ? 1000 : l.type === 'ui' ? (l.device === 'desktop' ? 1200 : 420) : 400, ['group', 'editor'].includes(l.type) ? format.height : 300);
  if (t < (l.at ?? 0) - 1e-6 || (until !== undefined && t >= until)) return null;
  const k = l.keys ?? {}, a = ANCH[l.anchor ?? 'tl'];
  const own = SELF_ENTER.has(l.type), exitEnd = until ?? end;
  let f = own && l.type !== 'chart' ? FX0 : l.type === 'chart' ? animState({ ...l, enter: undefined }, t, theme, unit, 0, exitEnd) : animState(l, t, theme, unit, 0, exitEnd);
  const fo = l.follow ? along(l.follow, t) : { x: 0, y: 0, r: 0 };
  const rx = key(k.rotateX, t, l.rotateX ?? 0), ry = key(k.rotateY, t, l.rotateY ?? 0), rz = fo.r + key(k.rotate, t, l.rotate ?? 0) + (l.react?.rotate ?? 0) * pulse(l.react, t), pu = pulse(l.react, t), s = key(k.scale, t, l.scale ?? 1) * (1 + (l.react?.scale ?? 0) * pu);
  const sx = s * key(k.scaleX, t, 1), sy = s * key(k.scaleY, t, 1), dx = fo.x + key(k.x, t, 0), dy = fo.y + key(k.y, t, 0) + (l.react?.y ?? 0) * pu, blur = (l.blur ?? 0) * (k.blur ? 0 : 1) + key(k.blur, t, 0);
  // Frosted glass only sees what is behind it while nothing around it is faded or filtered, so its group hands fading down to the children.
  const pane = l.type === 'shape' && !!l.glass, frosty = l.type === 'group' && !l.space && l.children.some((c: any) => c.type === 'shape' && c.glass);
  const op = (l.opacity ?? 1) * (l.react?.rest === undefined ? 1 : mix(l.react.rest, 1, pu)) * key(k.opacity, t, 1) * (frosty ? 1 : dim) * (pane ? f.opacity : 1), dz = key(k.z, t, l.z ?? 0), space = l.type === 'group' && l.space, mb = space || frosty || pane ? 0 : l.motionBlur ?? theme.motion?.motionBlur ?? 0;
  if (op <= 0.0005) return null;
  const tf = [`translate(${-a[0]}%, ${-a[1]}%)`];
  if (dx || dy) tf.push(`translate3d(${dx}px, ${dy}px, 0)`);
  if (!room && (rx || ry || dz || space)) tf.push(`perspective(${l.perspective ?? 1800 * unit}px)`);
  if (dz) tf.push(`translateZ(${dz}px)`);
  if (rx || ry) tf.push(`rotateX(${rx}deg) rotateY(${ry}deg)`);
  if (rz) tf.push(`rotate(${rz}deg)`);
  if (sx !== 1 || sy !== 1) tf.push(`scale(${sx}, ${sy})`);
  const c = l.clip, clip = c ? (c.shape === 'circle' ? 'circle(50%)' : c.shape === 'path' ? `path("${c.d}")` : `inset(0 round ${c.radius ?? 0}px)`) : undefined;
  const sized = !['text', 'number', 'icon', 'shape', 'path', 'screen', 'ui', 'cursor'].includes(l.type);
  const full = l.type === 'group' || l.type === 'editor' || l.type === 'shader' || l.type === 'three' || l.type === 'image' || l.type === 'video';
  const W = l.w ?? (full ? '100%' : undefined), H = l.h ?? (full ? '100%' : undefined);
  const autoImg = l.type === 'image' && l.w !== undefined && l.h === undefined;
  const lw = l.w === undefined && full ? format.width : box.w, lh = l.h === undefined && full ? format.height : box.h;
  let body: React.ReactNode;
  switch (l.type) {
    case 'text': body = <TextLayer l={l} t={t} until={exitEnd} />; break;
    case 'number': body = <NumberLayer l={l} t={t} until={exitEnd} />; break;
    case 'shape': body = <ShapeLayer l={l} t={t} draw={f.draw} />; break;
    case 'path': body = <PathLayer l={l} t={t} draw={f.draw} />; break;
    case 'svg': body = <SvgLayer l={l} t={t} draw={f.draw} />; break;
    case 'icon': body = <IconLayer l={l} t={t} draw={f.draw} />; break;
    case 'image': body = <ImageLayer l={l} t={t} end={exitEnd} />; break;
    case 'screen': body = <ScreenLayer l={l} t={t} boxW={box.w} boxH={l.h === undefined ? undefined : box.h} />; break;
    case 'ui': body = <UiLayer l={l} t={t} boxW={box.w} boxH={l.h === undefined ? undefined : box.h} />; break;
    case 'editor': body = <EditorLayer l={{ ...l, _end: exitEnd }} t={t} boxW={lw} boxH={lh} draw={(ch) => <LayerView key={ch.id} l={ch} t={t} end={end} tag={tag} />} />; break;
    case 'video': body = <VideoLayer l={l} t={t} />; break;
    case 'cursor': body = <CursorLayer l={l} t={t} />; break;
    case 'chart': body = <ChartLayer l={l} t={t} />; break;
    case 'shader': body = <ShaderLayer l={l} t={t} w={lw} h={lh} />; break;
    case 'three': body = <ThreeLayer l={l} t={t} w={lw} h={lh} tag={tag} />; break;
    case 'group': body = l.children.map((ch: any) => <LayerView key={ch.id} l={ch} t={t} end={end} tag={tag} room={!!l.space} dim={frosty ? op * f.opacity * dim : 1} />); break;
    case 'cloner': body = <ClonerLayer l={l} t={t} end={end} tag={tag} />; break;
  }
  if (l.glow || l.edge || l.glass) body = <Lit l={l} t={t}>{body}</Lit>;
  const [mx, my] = mb ? smear(l, t, lw, lh, l._at ?? ((q: number) => { const e = own ? FX0 : animState(l, q, theme, unit, 0, exitEnd), g = l.follow ? along(l.follow, q) : { x: 0, y: 0, r: 0 }; return [g.x + key(k.x, q, 0) + e.x, g.y + key(k.y, q, 0) + e.y, g.r + key(k.rotate, q, l.rotate ?? 0), key(k.rotateX, q, l.rotateX ?? 0) + e.rotateX, key(k.rotateY, q, l.rotateY ?? 0), key(k.scale, q, l.scale ?? 1) * e.scale]; }), mb) : [0, 0], blurred = mx + my > 0.8;
  const inner = space ? { transformStyle: 'preserve-3d' as const } : { ...fxStyle(f), ...(pane || frosty ? { opacity: undefined } : {}), ...(pane ? { transform: undefined } : {}) };
  if (pane) tf.push(fxStyle(f).transform as string ?? '');
  const isText = l.type === 'text' || l.type === 'number';
  const masked = f.unitShift ? { clipPath: 'inset(0)' } : null;
  return <div data-layer={l.id} data-kind={l.type} {...(isText ? { 'data-q': `${tag ?? ''}/${l.id}`, 'data-flags': `${l.allowOverlap ? 'o' : ''}${l.decorative || l.marquee ? 'd' : ''}` } : {})}
    style={{ position: 'absolute', left: css(l.x ?? 0), top: css(l.y ?? 0), width: k.w ? box.w : sized || isText ? css(W) : undefined, height: k.h ? box.h : sized ? (autoImg ? undefined : css(H)) : undefined, opacity: frosty ? undefined : op, transform: tf.join(' '), filter: [blurred ? `url(#${mid})` : '', blur > 0.05 ? `blur(${blur}px)` : ''].join(' ').trim() || undefined, transformStyle: space ? 'preserve-3d' : undefined, mixBlendMode: l.blend as any, clipPath: clip, ...(l.glass && l.type === 'shape' ? { backdropFilter: `blur(${l.glass.blur ?? 22 * unit}px) saturate(1.35)`, borderRadius: l.kind === 'ellipse' ? '50%' : key(k.radius, t, l.radius ?? 0) } : {}), ...(l.fadeOut ? softEdge(l.fadeOut) : {}) }}>
    <div style={{ width: '100%', height: '100%', ...inner, ...masked }}>{masked ? <div style={{ width: '100%', height: '100%', transform: `translateY(${clamp(f.unitShift, -1, 1) * 100}%)` }}>{body}</div> : body}</div>
    {blurred ? <svg width={0} height={0} style={{ position: 'absolute' }}><filter id={mid} x="-60%" y="-60%" width="220%" height="220%" colorInterpolationFilters="sRGB"><feGaussianBlur stdDeviation={`${mx.toFixed(2)} ${my.toFixed(2)}`} /></filter></svg> : null}
  </div>;
});
const ClonerLayer: React.FC<{ l: any; t: number; end: number; tag?: string }> = ({ l, t, end, tag }) => {
  const [nx, ny] = l.count, n = nx * ny, st = l.stagger ?? 0.03, out = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const ix = j * nx + i, cx = i - (nx - 1) / 2, cy = j - (ny - 1) / 2;
    const d = l.order === 'column' ? i * ny + j : l.order === 'center' ? Math.hypot(cx, cy) * 1.6 : l.order === 'diagonal' ? i + j : l.order === 'random' ? hash(ix + 3) * n * 0.6 : ix;
    const ang = (ix / n) * Math.PI * 2 - Math.PI / 2, R = l.radiusPx ?? 200;
    const pos = l.layout === 'radial' ? { left: Math.cos(ang) * R, top: Math.sin(ang) * R } : { left: cx * l.gap[0], top: cy * l.gap[1] };
    const child = l.accent?.indices.includes(ix) ? { ...l.child, ...l.accent.patch } : l.child;
    out.push(<div key={ix} style={{ position: 'absolute', ...pos }}><LayerView l={{ anchor: 'c', ...child, id: `${child.id}-${ix}` }} t={t - d * st} end={end} tag={tag} /></div>);
  }
  return <>{out}</>;
};

/** Where a layer sits in the frame at a moment: centre, size, corner radius and turn, with the scene's camera already applied. */
function poseOf(l: any, s: any, t: number, F: any, unit: number, assets: any, theme: any) {
  const px = (v: any, full: number, d = 0) => (typeof v === 'string' ? (parseFloat(v) / 100) * full : v ?? d), k = l.keys ?? {}, a = ANCH[l.anchor ?? 'tl'], fo = l.follow ? along(l.follow, t) : { x: 0, y: 0, r: 0 }, as = assets[l.asset], isText = l.type === 'text' || l.type === 'number';
  let w = key(k.w, t, px(l.w, F.width, NaN)), h = key(k.h, t, px(l.h, F.height, NaN));
  if (isText) { const r = role(theme, l.role ?? (l.type === 'number' ? 'display' : undefined)), size = l.size ?? 48, x = (document.createElement('canvas').getContext('2d'))!, ls = String(l.text ?? `${l.prefix ?? ''}${l.to}${l.suffix ?? ''}`).replace(/\*/g, '').split('\n'); x.font = `${l.weight ?? r.weight ?? 400} ${size}px ${fontCss(l.font ?? r.font)}`; const tw = Math.max(...ls.map((q) => x.measureText(q).width + q.length * size * (l.tracking ?? r.tracking ?? 0))); if (Number.isNaN(w)) w = tw; h = ls.length * size * (l.leading ?? r.leading ?? 1.1); }
  if (Number.isNaN(w)) w = l.size ?? (l.type === 'screen' ? 1000 : ['group', 'image', 'video'].includes(l.type) ? F.width : 200);
  if (Number.isNaN(h)) h = l.type === 'screen' && as ? (w * (as.h ?? 9)) / (as.w ?? 16) + (l.frame === 'browser' ? 46 : l.frame === 'phone' || l.frame === 'tablet' || l.frame === 'none' ? 0 : 34) * unit : l.type === 'image' && as?.w ? (w * as.h) / as.w : l.size ?? (l.type === 'group' ? F.height : l.type === 'shape' && l.kind === 'line' ? 4 : 200);
  const sc = key(k.scale, t, l.scale ?? 1), sx = sc * key(k.scaleX, t, 1), sy = sc * key(k.scaleY, t, 1), r0 = l.kind === 'ellipse' || l.kind === 'ring' ? Math.min(w, h) / 2 : l.type === 'screen' ? screenRadius(l, theme, unit) : key(k.radius, t, l.radius ?? 0);
  let x = px(l.x, F.width) + fo.x + key(k.x, t, 0) - (a[0] / 100) * w + w / 2, y = px(l.y, F.height) + fo.y + key(k.y, t, 0) - (a[1] / 100) * h + h / 2, rz = fo.r + key(k.rotate, t, l.rotate ?? 0), z = 1;
  const c = s.camera, d = l.depth ?? 1;
  if (c && d) { const cs = Math.pow(key(c.scale, t, 1), d) * dolly(c, l, t, unit).k, cr = key(c.rotate, t, 0) * d, q = (cr * Math.PI) / 180, X = x - F.width / 2 - key(c.x, t, 0) * d, Y = y - F.height / 2 - key(c.y, t, 0) * d; x = F.width / 2 + cs * (X * Math.cos(q) - Y * Math.sin(q)); y = F.height / 2 + cs * (X * Math.sin(q) + Y * Math.cos(q)); rz += cr; z = cs; }
  return { x, y, w: w * sx * z, h: h * sy * z, r: r0 * Math.min(sx, sy) * z, rx: key(k.rotateX, t, l.rotateX ?? 0) + (c && d ? key(c.rotateX, t, 0) : 0), ry: key(k.rotateY, t, l.rotateY ?? 0) + (c && d ? key(c.rotateY, t, 0) : 0), rz, o: (l.opacity ?? 1) * key(k.opacity, t, 1), w0: w, h0: h };
}
type Pose = ReturnType<typeof poseOf>;
const between = (a: Pose, b: Pose, p: number): Pose => { const m = (k: keyof Pose) => mix(a[k], b[k], p), g = (k: keyof Pose) => (a[k] > 0 && b[k] > 0 ? Math.exp(mix(Math.log(a[k]), Math.log(b[k]), p)) : m(k)); return { x: m('x'), y: m('y'), w: g('w'), h: g('h'), r: m('r'), rx: m('rx'), ry: m('ry'), rz: m('rz'), o: 1, w0: 1, h0: 1 }; };
/** One object on its way from its place in the last scene to its place in this one. Both looks share every position, size, corner and angle, so the eye sees a single thing change. */
const Carried: React.FC<{ from: any; to: any; prev: any; cur: any; t: number; d: number; e: any }> = ({ from, to, prev, cur, t, d, e }) => {
  const { assets, unit, film: { theme, format } } = useFilm(), at = (q: number) => between(poseOf(from, prev, prev.duration + q, format, unit, assets, theme), poseOf(to, cur, q, format, unit, assets, theme), ease(e ?? [0.45, 0, 0.1, 1])(clamp(q / d)));
  const P = at(t), p = ease('ease-in-out')(clamp(t / d)), A = poseOf(from, prev, prev.duration + t, format, unit, assets, theme), B = poseOf(to, cur, t, format, unit, assets, theme), solid = BOXED.has(to.type) && to.kind !== 'line' && to.kind !== 'ring' && to.kind !== 'polygon' && (to.type !== 'shape' || !!to.fill) && (to.opacity ?? 1) > 0.95;
  const speed = (q: number) => { const v = at(clamp(q, 0, d)); return [v.x, v.y, v.rz, v.rx, v.ry, Math.sqrt(Math.max(1, v.w * v.h)) / Math.sqrt(Math.max(1, P.w * P.h))]; };
  const put = (l: any, N: Pose, o: number, tt: number) => {
    const box = BOXED.has(l.type) && l.kind !== 'line' && l.kind !== 'ring' && l.kind !== 'polygon', { follow: _f, enter: _e, exit: _x, until: _u, at: _a, ...rest } = l, keep = l.type === 'path' || l.type === 'svg' ? { trimStart: l.keys?.trimStart, trimEnd: l.keys?.trimEnd } : {};
    const q: any = { ...rest, ...(l === from && l.glow ? { glow: { ...l.glow, opacity: (l.glow.opacity ?? 0.45) * (1 - p) } } : {}), id: `${l.id}`, x: P.x, y: P.y, anchor: 'c', rotateX: P.rx, rotateY: P.ry, rotate: P.rz, opacity: 1, depth: 0, z: 0, decorative: true, keys: Object.fromEntries(Object.entries(keep).filter(([, v]) => v)), _at: speed, ...(box ? { w: P.w, h: P.h, scale: 1, radius: P.r, ...(l.kind === 'ellipse' ? { kind: 'rect' } : {}) } : { scale: Math.sqrt((P.w * P.h) / Math.max(1, N.w0 * N.h0)) }) };
    return o > 0.001 ? <AbsoluteFill key={l.id + (l === from ? '-a' : '-b')} style={{ opacity: o }}><LayerView l={q} t={tt} end={1e6} tag="carried" /></AbsoluteFill> : null;
  };
  return <>{put(from, A, solid ? (p >= 0.995 ? 0 : 1) * A.o : A.o * (1 - clamp((p - 0.3) / 0.45)), prev.duration + t)}{put(to, B, clamp(solid ? (p - 0.1) / 0.75 : (p - 0.35) / 0.45) * B.o, t)}</>;
};
/** How a camera that moves forward changes a layer: its size on screen, and how far out of focus it is. */
function dolly(c: any, l: any, t: number, unit: number) {
  const P = 1800 * unit, z = l.z ?? 0, cz = key(c?.z, t, 0), near = P - (z + cz), k = near > 1 ? (P - Math.min(z, P * 0.98)) / near : 1e3;
  const ap = c?.aperture || c?.focus ? key(c?.aperture, t, 10) : 0, blur = Math.min(60, (ap * unit * Math.abs(z - key(c?.focus, t, 0))) / 300);
  return { k, blur, o: near < P * 0.22 ? clamp((near - P * 0.07) / (P * 0.15)) : 1 }; // a layer the camera passes through fades just before it would fill the lens
}
/** lens: an extra camera a join adds on top; it moves near layers more than far ones. */
export const SceneView: React.FC<{ s: any; t: number; bare?: boolean; only?: (id: string) => boolean; lens?: { s: number; blur: number; o: string } }> = ({ s, t, bare, only, lens }) => {
  const { film: { theme, format }, unit } = useFilm();
  const c = s.camera, cx = key(c?.x, t, 0), cy = key(c?.y, t, 0), cs = key(c?.scale, t, 1), cr = key(c?.rotate, t, 0);
  const crx = key(c?.rotateX, t, 0), cry = key(c?.rotateY, t, 0);
  return <AbsoluteFill style={{ background: bare ? undefined : fill(s.background ?? 'background', theme), overflow: bare ? undefined : 'hidden' }}>
    {s.layers.map((l: any) => {
      if (only && !only(l.id)) return null;
      const d = l.depth ?? 1;
      const v = <LayerView key={l.id} l={l} t={t} end={s.duration} tag={s.id} />;
      if (!d || (!c && !lens)) return v;
      const y = c ? dolly(c, l, t, unit) : { k: 1, blur: 0, o: 1 }, turn = crx || cry ? `perspective(${1800 * unit}px) rotateX(${crx * Math.min(1, d)}deg) rotateY(${cry * Math.min(1, d)}deg) ` : '', b = y.blur + (lens?.blur ?? 0) * Math.max(0.6, d);
      const w = <div key={l.id} style={{ position: 'absolute', inset: 0, transformOrigin: `${format.width / 2}px ${format.height / 2}px`, mixBlendMode: l.blend as any, opacity: y.o < 1 ? y.o : undefined, filter: b > 0.3 ? `blur(${b.toFixed(2)}px)` : undefined, transform: `${turn}scale(${Math.pow(cs, d) * y.k}) rotate(${cr * d}deg) translate3d(${-cx * d}px, ${-cy * d}px, 0)` }}>{v}</div>;
      return lens ? <div key={l.id} style={{ position: 'absolute', inset: 0, transformOrigin: lens.o, transform: `scale(${Math.pow(lens.s, 0.7 + 0.3 * d + (l.z ?? 0) / 900)})` }}>{w}</div> : w;
    })}
  </AbsoluteFill>;
};
const DEF_EASE: Record<string, string> = { fade: 'ease-in-out', dip: 'ease-in-out', reveal: 'cinematic', whip: 'expo-in-out', zoom: 'cinematic', fly: 'expo-in-out' };

const Stage: React.FC<{ i: number; t: number }> = ({ i, t }) => {
  const { film, film: { theme, format } } = useFilm();
  const { fps } = useVideoConfig();
  const s = film.scenes[i], prev = film.scenes[i - 1], tr = s.transition, d = transitionSpan(s, fps) / fps;
  const cur = <SceneView s={s} t={t} />;
  if (!prev || !d || t >= d) return cur;
  const old = <SceneView s={prev} t={prev.duration + t} />, raw = clamp(t / d), p = clamp(ease(tr.ease, DEF_EASE[tr.type] ?? 'cinematic')(raw), -0.2, 1.2), q = 1 - p;
  const dir = tr.direction ?? 'left', ax = dir === 'left' || dir === 'right' ? 'X' : 'Y', sg = dir === 'left' || dir === 'up' ? 1 : -1;
  const L = (k: string, node: React.ReactNode, st: React.CSSProperties = {}) => <AbsoluteFill key={k} style={{ overflow: 'hidden', ...st }}>{node}</AbsoluteFill>;
  const mv = (v: number) => ({ transform: `translate${ax}(${v}%)` });
  const pc = clamp(p);
  switch (tr.type) {
    case 'fade': return <>{L('a', old)}{L('b', cur, { opacity: pc })}</>;
    case 'dip': return <>{raw < 0.5 ? L('a', old) : L('b', cur)}<AbsoluteFill style={{ background: color(tr.color ?? 'ink', theme), opacity: raw < 0.5 ? ease('ease-in')(raw * 2) : 1 - ease('ease-out')(raw * 2 - 1) }} /></>;
    case 'push': return <>{L('a', old, mv(-p * 100 * sg))}{L('b', cur, mv(q * 100 * sg))}</>;
    case 'cover': return <>{L('a', old, { ...mv(-pc * 22 * sg), filter: `brightness(${1 - pc * 0.35})` })}{L('b', cur, mv(q * 100 * sg))}</>;
    case 'reveal': return <>{L('b', cur, mv(q * 18 * sg))}{L('a', old, mv(-p * 100 * sg))}</>;
    case 'wipe': { const c = clamp(q) * 100, cl = dir === 'left' ? `inset(0 0 0 ${c}%)` : dir === 'right' ? `inset(0 ${c}% 0 0)` : dir === 'up' ? `inset(${c}% 0 0 0)` : `inset(0 0 ${c}% 0)`; return <>{L('a', old)}{L('b', cur, { clipPath: cl })}</>; }
    case 'iris': { const [ox, oy] = tr.origin ?? [0.5, 0.5], R = Math.hypot(Math.max(ox, 1 - ox) * format.width, Math.max(oy, 1 - oy) * format.height); return <>{L('a', old)}{L('b', cur, { clipPath: `circle(${pc * R}px at ${ox * 100}% ${oy * 100}%)` })}</>; }
    case 'zoom': { const o = `${(tr.origin?.[0] ?? 0.5) * 100}% ${(tr.origin?.[1] ?? 0.5) * 100}%`; return <>{L('b', cur, { transform: `scale(${mix(0.82, 1, p)})`, transformOrigin: o })}{L('a', old, { transform: `scale(${mix(1, 2.6, p)})`, transformOrigin: o, opacity: 1 - clamp((pc - 0.25) / 0.5) })}</>; }
    case 'whip': { const sp = Math.sin(Math.PI * pc) * 70, id = `whip${i}`; return <><svg width={0} height={0} style={{ position: 'absolute' }}><filter id={id} x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation={ax === 'X' ? `${sp} 0` : `0 ${sp}`} /></filter></svg><AbsoluteFill style={{ filter: sp > 0.5 ? `url(#${id})` : undefined }}>{L('a', old, mv(-p * 100 * sg))}{L('b', cur, mv(q * 100 * sg))}</AbsoluteFill></>; }
    case 'blur': { const u = 40 * (format.width / 1920), a = clamp(raw * 2), b = clamp(raw * 2 - 0.7); return <><AbsoluteFill style={{ background: fill(s.background ?? 'background', theme) }} />{L('b', cur, { filter: b < 1 ? `blur(${(1 - b) * u}px)` : undefined, transform: `scale(${mix(1.06, 1, ease('expo-out')(raw))})` })}{a < 1 ? L('a', old, { opacity: 1 - a * a, filter: `blur(${a * u}px)`, transform: `scale(${mix(1, 1.12, a)})` }) : null}</>; }
    case 'morph': {
      const pairs = (tr.carry ?? []).map((c: any) => ({ from: prev.layers.find((l: any) => l.id === c.from), to: s.layers.find((l: any) => l.id === c.to) })).filter((c: any) => c.from && c.to), go = new Set(pairs.map((c: any) => c.from.id)), come = new Set(pairs.map((c: any) => c.to.id)), u = format.width / 1920;
      const out = 1 - ease('ease-in-out')(clamp(raw / 0.5)), into = ease('ease-out')(clamp((raw - 0.3) / 0.6)), first = Math.min(...pairs.map((c: any) => s.layers.indexOf(c.to))), atop = prev.layers.slice(Math.max(0, ...pairs.map((c: any) => prev.layers.indexOf(c.from)))).map((l: any) => l.id), under = new Set(s.layers.slice(0, Math.max(0, first)).map((l: any) => l.id)), wrap = (k: string, n: React.ReactNode, o: number, b: number) => (o > 0.002 ? <AbsoluteFill key={k} style={{ opacity: o, filter: b > 0.3 ? `blur(${b}px)` : undefined }}>{n}</AbsoluteFill> : null);
      return <AbsoluteFill style={{ overflow: 'hidden' }}><AbsoluteFill style={{ background: fill(prev.background ?? 'background', theme) }} /><AbsoluteFill style={{ background: fill(s.background ?? 'background', theme), opacity: ease('ease-in-out')(raw) }} />
        {wrap('old', <SceneView s={prev} t={prev.duration + t} bare only={(id) => !go.has(id) && !atop.includes(id)} />, out, (1 - out) * 10 * u)}
        {wrap('under', <SceneView s={s} t={t} bare only={(id) => under.has(id)} />, into, (1 - into) * 8 * u)}
        {pairs.map((c: any) => <Carried key={c.to.id} {...c} prev={prev} cur={s} t={t} d={d} e={tr.ease} />)}
        {wrap('atop', <SceneView s={prev} t={prev.duration + t} bare only={(id) => !go.has(id) && atop.includes(id)} />, 1 - clamp(raw / 0.3), clamp(raw / 0.3) * 10 * u)}
        {wrap('over', <SceneView s={s} t={t} bare only={(id) => !under.has(id) && !come.has(id)} />, into, 0)}</AbsoluteFill>;
    }
    case 'fly': {
      const o = `${(tr.origin?.[0] ?? 0.5) * 100}% ${(tr.origin?.[1] ?? 0.5) * 100}%`, u = format.width / 1920, a = clamp(p / 0.62), b = clamp((p - 0.3) / 0.7);
      return <AbsoluteFill style={{ overflow: 'hidden' }}><AbsoluteFill style={{ background: fill(prev.background ?? 'background', theme) }} /><AbsoluteFill style={{ background: fill(s.background ?? 'background', theme), opacity: clamp(p) }} />
        {b > 0 ? <AbsoluteFill style={{ opacity: clamp(b * 2.2) }}><SceneView s={s} t={t} bare lens={{ s: Math.exp(mix(Math.log(0.34), 0, b)), blur: (1 - b) * 16 * u, o }} /></AbsoluteFill> : null}
        {a < 1 ? <AbsoluteFill style={{ opacity: 1 - clamp((a - 0.55) / 0.45) }}><SceneView s={prev} t={prev.duration + t} bare lens={{ s: Math.exp(a * Math.log(5)), blur: a * a * 26 * u, o }} /></AbsoluteFill> : null}</AbsoluteFill>;
    }
    case 'split': { const c = clamp(q) * 50; return <>{L('a', old)}{L('b', cur, { clipPath: ax === 'X' ? `inset(0 ${c}%)` : `inset(${c}% 0)` })}</>; }
    case 'bars': { const n = 6, b = Array.from({ length: n }, (_, k) => { const x = clamp((raw - (k / n) * 0.3) / 0.7), a = ease('expo-in-out')(clamp(x * 2)), z = ease('expo-in-out')(clamp(x * 2 - 1)); return <div key={k} style={{ position: 'absolute', left: 0, right: 0, top: `${(k / n) * 100}%`, height: `${100 / n + 0.2}%`, background: color(tr.color ?? 'accent', theme), transformOrigin: z > 0 ? (sg > 0 ? '0 0' : '100% 0') : sg > 0 ? '100% 0' : '0 0', transform: `scaleX(${z > 0 ? 1 - z : a})` }} />; }); return <>{raw < 0.58 ? L('a', old) : L('b', cur)}{b}</>; }
  }
  return cur;
};

const Grain: React.FC<{ k: number; frame: number }> = ({ k, frame }) => {
  const url = useMemo(() => { const c = document.createElement('canvas'); c.width = c.height = 320; const x = c.getContext('2d')!, d = x.createImageData(320, 320); let s = 1234567; for (let i = 0; i < d.data.length; i += 4) { s = (s * 1664525 + 1013904223) >>> 0; d.data[i] = d.data[i + 1] = d.data[i + 2] = s >>> 24; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); return c.toDataURL(); }, []);
  const f = Math.floor(frame / 2);
  return <AbsoluteFill style={{ backgroundImage: `url(${url})`, backgroundPosition: `${hash(f) * 320}px ${hash(f + 99) * 320}px`, opacity: k * 0.16, mixBlendMode: 'overlay' }} />;
};
const Captions: React.FC<{ t: number }> = ({ t }) => {
  const { film: { theme, format, audio }, captions } = useFilm();
  const c = captions?.find((x) => t >= x.start && t < x.end), s = audio?.subtitles;
  if (!s?.burn || !c) return null;
  const size = s.size ?? Math.round(Math.min(format.width, format.height) * 0.036);
  return <div data-q="captions/caption" data-flags="" style={{ position: 'absolute', left: '8%', right: '8%', top: css(s.y ?? '88%'), transform: 'translateY(-50%)', textAlign: 'center', textWrap: 'balance', fontFamily: fontCss(role(theme, 'body').font), fontWeight: 600, fontSize: size, lineHeight: 1.45, color: color(s.color, theme, '#fff') }}><span data-w="" style={{ background: color(s.background, theme, 'rgba(0,0,0,.72)'), padding: '0.18em 0.55em', borderRadius: '0.3em', boxDecorationBreak: 'clone', WebkitBoxDecorationBreak: 'clone' } as any}>{c.text}</span></div>;
};

/** Block rendering until exactly the fonts this film uses are ready. */
function useFonts(film: any, assets: Record<string, Asset>) {
  const [ok, set] = useState(false);
  const [h] = useState(() => delayRender('fonts'));
  useEffect(() => {
    const want = new Set<string>();
    const add = (font?: string, w = 400, it = false) => { if (font) want.add(`${it ? 'italic ' : ''}${w} 48px ${fontCss(font)}`); };
    for (const r of Object.values(film.theme.type) as any[]) { add(r.font, r.weight ?? 400, r.italic); add(r.font, 500); }
    const em = film.theme.emphasis; if (em) add(em.font ?? film.theme.type.display.font, em.weight ?? 400, em.italic);
    const walk = (ls: any[]) => ls.forEach((l) => { if (l.type === 'text' || l.type === 'number') { const r = role(film.theme, l.role ?? (l.type === 'number' ? 'display' : undefined)); add(l.font ?? r.font, l.weight ?? r.weight ?? 400, l.italic ?? r.italic); const e = { ...em, ...l.emphasis }; if (l.text?.includes('*')) add(e.font ?? l.font ?? r.font, e.weight ?? l.weight ?? r.weight ?? 400, e.italic); } if (l.children) walk(l.children); if (l.child) walk([l.child]); });
    film.scenes.forEach((s: any) => walk(s.layers)); walk(film.overlays ?? []);
    const text = 'Hamburgefonstiv 0123456789₹€$ नमस्ते —’“”';
    (async () => {
      for (const a of Object.values(assets)) if (a.kind === 'font' && a.family) { const f = new FontFace(a.family, `url(${a.url})`, { weight: '100 900' }); await f.load(); document.fonts.add(f); }
      const r = await Promise.all([...want].map((w) => document.fonts.load(w, text).then((x) => [w, x.length] as const)));
      const miss = r.filter(([w, n]) => !n && !Object.values(assets).some((a) => a.family && w.includes(a.family)));
      if (miss.length) throw new Error(`Font not available: ${miss.map((m) => m[0]).join('; ')}`);
      await document.fonts.ready; set(true); requestAnimationFrame(() => continueRender(h));
    })().catch((e) => cancelRender(e));
  }, []);
  return ok;
}
const Probe: React.FC<{ frame: number }> = ({ frame }) => {
  useLayoutEffect(() => {
    const h = delayRender('probe');
    requestAnimationFrame(() => {
      const out = Array.from(document.querySelectorAll<HTMLElement>('[data-q]')).map((e) => {
        let o = 1; for (let n: HTMLElement | null = e; n; n = n.parentElement) o *= Number(getComputedStyle(n).opacity);
        const kids = Array.from(e.querySelectorAll<HTMLElement>('[data-w]')).map((x) => { let q = 1; for (let n: HTMLElement | null = x.querySelector('span span') ?? x; n && n !== e; n = n.parentElement) q *= Number(getComputedStyle(n).opacity); const r = x.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom, q] as const; });
        const r = e.getBoundingClientRect(), b = kids.length ? [Math.min(...kids.map((k) => k[0])), Math.min(...kids.map((k) => k[1])), Math.max(...kids.map((k) => k[2])), Math.max(...kids.map((k) => k[3]))] : [r.left, r.top, r.right, r.bottom];
        if (kids.length) o *= Math.max(...kids.map((k) => k[4]));
        // How much of the words is really on top: a colour field wiping over them, or a clip, hides them from the viewer.
        let seen = 0, tried = 0; for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) {
          const px = b[0] + ((i + 0.5) / 9) * (b[2] - b[0]), py = b[1] + ((j + 0.5) / 3) * (b[3] - b[1]); if (px < 0 || py < 0 || px >= innerWidth || py >= innerHeight) continue; tried++;
          for (const n of document.elementsFromPoint(px, py)) { if (n === e || e.contains(n)) { seen++; break; } if (n.contains(e)) continue; if (/^(IMG|CANVAS|VIDEO)$/i.test(n.tagName) || (n instanceof HTMLElement && /^rgb\(|^color\(srgb [^/]+\)$/.test(getComputedStyle(n).backgroundColor) && Number(getComputedStyle(n).opacity) > 0.9)) break; }
        }
        const vis = tried ? seen / tried : 1; if (vis < 0.2) o = 0;
        // A word that has opened into a button has its own ground and colour: measure it and the plain words apart.
        const own = Array.from(e.querySelectorAll<HTMLElement>('[data-chip]')), at = (x: HTMLElement) => { const r = x.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map((v) => Math.round(v)); }, rest = own.length ? Array.from(e.querySelectorAll<HTMLElement>('[data-w]:not([data-chip])')).sort((p, q) => q.offsetWidth - p.offsetWidth)[0] : undefined;
        const parts = own.length ? [...(rest ? [{ box: at(rest) }] : []), ...own.filter((x) => x.dataset.chip).map((x) => ({ box: at(x), color: x.dataset.chip }))] : undefined;
        const box = e.offsetWidth, cs = getComputedStyle((e.querySelector('[data-line]') as HTMLElement) ?? (e.firstElementChild?.firstElementChild as HTMLElement) ?? e);
        return { q: e.dataset.q, flags: e.dataset.flags, text: e.innerText.replace(/\s+/g, ' ').trim().slice(0, 200), box: b.map((v) => Math.round(v)), opacity: +o.toFixed(3), seen: +vis.toFixed(2), color: cs.color, size: parseFloat(cs.fontSize), weight: cs.fontWeight, over: Math.round(b[2] - b[0] - box), parts };
      });
      console.log('SIPIC_PROBE' + JSON.stringify({ frame, out }));
      continueRender(h);
    });
  }, [frame]);
  return null;
};
export const Film: React.FC<FilmProps> = (props) => {
  const frame = useCurrentFrame(), { fps } = useVideoConfig(), { film } = props;
  const ready = useFonts(film, props.assets);
  const unit = Math.min(film.format.width, film.format.height) / 1080;
  const ctx = useMemo(() => ({ ...props, unit }), [props, unit]);
  if (!ready || !film.scenes.length) return <AbsoluteFill style={{ background: film.theme.colors.background }} />;
  let i = film.scenes.length - 1;
  while (i > 0 && frame < film.scenes[i].startFrame) i--;
  const t = frame / fps;
  return <Ctx.Provider value={ctx as any}><AbsoluteFill style={{ background: color('background', film.theme) }}>
    <Stage key={film.scenes[i].id} i={i} t={(frame - film.scenes[i].startFrame) / fps} />
    {film.overlays?.map((l: any) => <LayerView key={l.id} l={l} t={t} end={film.duration} tag="overlay" />)}
    {film.theme.vignette ? <AbsoluteFill style={{ background: `radial-gradient(ellipse at center, transparent 52%, rgba(0,0,0,${film.theme.vignette * 0.6}))` }} /> : null}
    {film.theme.grain ? <Grain k={film.theme.grain} frame={frame - film.scenes[i].startFrame} /> : null}
    <Captions t={t} />
    {props.audioUrl ? <Html5Audio src={props.audioUrl} /> : null}
    {props.probe ? <Probe frame={frame} /> : null}
  </AbsoluteFill></Ctx.Provider>;
};
