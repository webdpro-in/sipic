import React, { useMemo } from 'react';
import { Img } from 'remotion';
import { clamp, color, fill, fontCss, hash, key, mix, role, useFilm } from './ctx.tsx';
import { ease } from '../../app/easing.ts';
import { Pointer } from './Vector.tsx';

/* A film editor that builds the film in its own stage. Named cursors carry each clip to its place, the stage changes when they let go, then the stage opens to the whole frame.
   Laid out in points (1600 across when wide, 900 when tall) and scaled once. */
const CREW = ['#ff5a36', '#ffc24b', '#7ee0c0', '#b69cff', '#6cc4ff', '#ff8fb8', '#c8f169', '#ff9d5c'];
const TRACKS = ['Scenes', 'Pictures', 'Type', 'Light', 'Sound', 'Voice', 'Music'];
const io = ease('smooth'), out = ease('expo-out'), pop = ease('snap-settle');
type R = { x: number; y: number; w: number; h: number };
const mid = (r: R, u = 0.5, v = 0.5) => [r.x + r.w * u, r.y + r.h * v];

function plan(W: number, H: number, ar: number, tracks: number, bare: boolean) {
  const g = 12, top = 52, tall = H > W, rowH = tall ? 34 : 27, th = tracks * rowH + 50;
  const tl: R = { x: g, y: H - g - th, w: W - g * 2, h: th }, my = top + g, mh = tl.y - g - my;
  const side = tall || bare ? 0 : 296, st: R = { x: g + (side ? side + g : 0), y: my, w: W - g * 2 - (side ? (side + g) * 2 : 0), h: mh };
  const k = Math.min((st.w - 28) / ar, st.h - 28), sw = k * ar, stage: R = { x: st.x + (st.w - sw) / 2, y: st.y + (st.h - k) / 2, w: sw, h: k };
  const libH = Math.min(mh * 0.46, 262);
  return { g, top, tall, rowH, tl, st, stage, side, lib: { x: g, y: my, w: side, h: libH } as R, code: { x: g, y: my + libH + g, w: side, h: mh - libH - g } as R, ins: { x: W - g - side, y: my, w: side, h: mh } as R, lane: { x: tl.x + (tall ? 104 : 112), y: tl.y + 42, w: tl.w - (tall ? 118 : 126), h: tracks * rowH } as R };
}

export const EditorLayer: React.FC<{ l: any; t: number; boxW: number; boxH: number; draw: (ch: any) => React.ReactNode }> = ({ l, t, boxW, boxH, draw }) => {
  const { film: { theme }, icons, assets } = useFilm() as any;
  const W = boxH > boxW ? 900 : 1600, sc = boxW / W, H = boxH / sc, [fw, fh] = l.stage ?? [1920, 1080];
  const acc = color(l.accent ?? 'accent', theme), names: string[] = l.tracks ?? TRACKS, L = plan(W, H, fw / fh, names.length, l.side === false);
  const mono = `${fontCss((role(theme, 'mono') as any).font) ?? '"Geist Mono"'}, monospace`, sans = `${fontCss((role(theme, 'body') as any).font) ?? 'Geist'}, sans-serif`;
  const open = clamp(key(l.open, t, 0)), play = l.play ?? 1e9, t0 = l.at ?? 0, end = l._end ?? play + 8;
  const { crew, clips } = useMemo(() => {
    const crew: { name: string; c: string; ev: any[] }[] = [], clips = [...l.clips].sort((a: any, b: any) => a.at - b.at).map((c: any, i: number) => {
      let a = crew.find((x) => x.name === c.who); if (c.who && !a) crew.push(a = { name: c.who, c: c.color ? color(c.color, theme) : CREW[crew.length % CREW.length], ev: [] });
      const r: R = { x: L.lane.x + c.from * L.lane.w, y: L.lane.y + c.track * L.rowH + 3, w: Math.max(6, (c.to - c.from) * L.lane.w - 3), h: L.rowH - 6 }, it = { ...c, i, r, c: c.color ? color(c.color, theme) : a?.c ?? CREW[c.track % CREW.length] };
      a?.ev.push(it); return it;
    });
    return { crew, clips };
  }, [l, W, H]);
  const cells = l.shots ?? [], cols = 4, cw = (L.lib.w - 28 - (cols - 1) * 7) / cols, cell = (i: number): R => ({ x: L.lib.x + 14 + (i % cols) * (cw + 7), y: L.lib.y + 42 + Math.floor(i / cols) * (cw + 7), w: cw, h: cw });
  /** Where a clip is picked up and where it is let go. */
  const from = (e: any) => (L.side && cells.length && e.shot !== undefined ? mid(cell(e.shot % cells.length)) : L.side && e.i % 3 === 2 ? mid(L.ins, 0.35, 0.25 + 0.5 * hash(e.i)) : [L.st.x + L.st.w * (0.1 + 0.8 * hash(e.i + 5)), L.tl.y - 40 - 90 * hash(e.i + 9)]);
  const to = (e: any) => (e.on ? mid(L.stage, e.on[0], e.on[1]) : [e.r.x + Math.min(e.r.w * 0.5, 60), e.r.y + e.r.h * 0.6]);
  const cursor = (a: any, j: number) => {
    const home = [W * (0.25 + 0.5 * hash(j + 1)), j % 2 ? H + 60 : -60]; let p = home, hold: any, press = 0;
    for (let k = 0; k < a.ev.length; k++) {
      const e = a.ev[k], prev = a.ev[k - 1], s = prev ? prev.at + (prev.over ?? 0) + 0.06 : Math.min(t0, e.at - 1.1), drag = Math.min(0.5, Math.max(0.12, (e.at - s) * 0.55)), grab = e.at - drag, A = prev ? tail(prev, 1) : home, G = from(e), D = to(e);
      if (t < s) break;
      if (t < grab) { const wait = Math.max(s, grab - 0.6), u = clamp((t - wait) / Math.max(0.05, grab - wait)), q = io(u); p = [mix(A[0], G[0], q), mix(A[1], G[1], q) - Math.sin(u * Math.PI) * 14]; break; }
      if (t < e.at) { const u = clamp((t - grab) / drag), q = io(u); p = [mix(G[0], D[0], q), mix(G[1], D[1], q) - Math.sin(u * Math.PI) * 26]; hold = { e, u }; break; }
      p = tail(e, e.over ? clamp((t - e.at) / e.over) : 1); press = Math.max(press, 1 - clamp((t - e.at) / 0.2));
    }
    const leave = clamp((t - (Math.min(play, l.open?.find((q: any) => q[1] > 0)?.[0] ?? play) - 0.5)) / 0.5); if (leave > 0) { const q = ease('ease-in')(leave); p = [p[0] + (j % 2 ? 1 : -1) * W * 0.7 * q, p[1] + (j % 3 - 1) * 200 * q]; }
    return { p: [p[0] + Math.sin(t * 1.3 + j * 2) * 3, p[1] + Math.cos(t * 1.1 + j) * 3], hold, press, gone: leave >= 1 };
  };
  const tail = (e: any, u: number) => { const d = to(e); return e.on || !e.over ? d : [mix(e.r.x + 4, e.r.x + e.r.w, u), d[1]]; };
  const last = clips.filter((c: any) => t >= c.at).at(-1), edge = clips.reduce((m: number, c: any) => { const q = out(clamp((t - c.at) / Math.max(0.5, c.over ?? 0))); return Math.max(m, c.to * q); }, 0), playing = t >= play, head = playing ? clamp((t - play) / Math.max(0.5, end - play)) : edge, busy = crew.filter((a) => a.ev.some((e: any) => t < e.at + (e.over ?? 0) + 0.3)).length;
  const len = l.length ?? 48, tick = [1, 2, 5, 10, 30, 60].find((v) => len / v <= 11) ?? 120, secs = head * len, tc = `00:${String(Math.floor(secs)).padStart(2, '0')}:${String(Math.floor((secs % 1) * 30)).padStart(2, '0')}`;
  const Panel = (r: R, title: string, more: React.ReactNode, body: React.ReactNode) => <div style={{ position: 'absolute', left: r.x, top: r.y, width: r.w, height: r.h, borderRadius: 14, background: 'linear-gradient(#151518,#111114)', boxShadow: 'inset 0 0 0 1px #242428', overflow: 'hidden' }}><div style={{ height: 38, padding: '0 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 14, fontWeight: 600, color: '#ededf0' }}><span>{title}</span><span style={{ color: '#8d8d96', fontWeight: 500, fontSize: 13 }}>{more}</span></div>{body}</div>;
  const Ic = ({ n, s, c }: any) => (icons[n] ? <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" dangerouslySetInnerHTML={{ __html: icons[n] }} /> : null);
  const Shot = ({ q, s }: any) => <div style={{ width: s, height: s, borderRadius: s * 0.16, overflow: 'hidden', display: 'grid', placeItems: 'center', background: fill(q.fill, theme, '#222227'), boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.07)' }}>{q.image && assets[q.image] ? <Img src={assets[q.image].url} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : q.icon ? <Ic n={q.icon} s={s * 0.44} c={q.ink ? color(q.ink, theme) : '#fff'} /> : null}</div>;
  const S = L.stage, z: R = { x: mix(S.x, 0, open), y: mix(S.y, 0, open), w: mix(S.w, W, open), h: mix(S.h, H, open) }, k = Math.max(z.w / fw, z.h / fh), back = { opacity: 1 - clamp(open * 1.6), transform: `scale(${1 - 0.03 * open})`, transformOrigin: '50% 40%' };
  const lines: string[] = l.code ?? [], fit = Math.floor((L.code.h - 48) / 21), shown = clips.length ? lines.length * clamp((t - t0) / Math.max(0.5, Math.min(play, clips.at(-1).at + 0.6) - t0)) : lines.length, first = Math.max(0, Math.ceil(shown) - fit);
  const eased = last ? out(clamp((t - last.at) / 0.45)) : 0, val = (i: number) => mix(hash((last?.i ?? 0) * 7 + i), hash(((last?.i ?? 0) + 1) * 7 + i), eased), curve = ease(['expo-out', 'smooth', 'snap-settle', 'soft-land'][(last?.i ?? 0) % 4] as any);
  const wave = (n: number, seed: number) => Array.from({ length: n }, (_, i) => 0.16 + 0.84 * Math.abs(Math.sin(i * 0.31 + seed) * Math.sin(i * 0.083 + seed * 2)) * (0.45 + 0.55 * hash(i + seed * 31)));
  return <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, transform: `scale(${sc})`, transformOrigin: '0 0', fontFamily: sans, color: '#ededf0', letterSpacing: '-0.01em' }}>
    <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(90% 70% at 50% 34%, color-mix(in srgb, ${acc} 9%, #0a0a0c), #08080a 72%)` }} />
    {open < 0.7 ? <div style={{ position: 'absolute', inset: 0, ...back }}>
      <div style={{ position: 'absolute', left: 18, right: 14, top: 6, height: 50, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 16, fontWeight: 600 }}><span style={{ width: 24, height: 24, borderRadius: 7, background: acc }} />{l.title ?? 'Untitled film'}<span style={{ color: '#8d8d96', fontWeight: 500, fontSize: 14 }}>{playing ? 'Playing' : busy ? 'Building' : 'Ready'}</span></div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}><div style={{ display: 'flex' }}>{crew.map((a, i) => <span key={i} style={{ width: 26, height: 26, marginLeft: i ? -5 : 0, position: 'relative', zIndex: crew.length - i, borderRadius: 13, background: a.c, boxShadow: '0 0 0 2.5px #0b0b0d', display: 'grid', placeItems: 'center', color: '#0b0b0d', fontSize: 12.5, fontWeight: 700 }}>{a.name[0]}</span>)}</div>
          <span style={{ height: 34, padding: '0 18px', borderRadius: 17, background: acc, color: '#0b0b0d', display: 'grid', placeItems: 'center', fontSize: 14.5, fontWeight: 650 }}>Export</span></div>
      </div>
      {L.side ? <>
        {Panel(L.lib, 'Library', `${cells.length} files`, cells.slice(0, 12).map((q: any, i: number) => { const r = cell(i), hot = clips.some((e: any) => e.shot === i && t > e.at - 0.62 && t < e.at - 0.3); return <div key={i} style={{ position: 'absolute', left: r.x - L.lib.x, top: r.y - L.lib.y, borderRadius: cw * 0.16, boxShadow: hot ? `0 0 0 2.5px ${acc}` : undefined }}><Shot q={q} s={cw} /></div>; }))}
        {Panel(L.code, l.file ?? 'film.json', `${Math.ceil(shown)} lines`, <div style={{ padding: '2px 0', fontFamily: mono, fontSize: 13, lineHeight: '21px', letterSpacing: 0 }}>{lines.slice(first, Math.ceil(shown)).map((s, i) => { const n = first + i, now = n === Math.ceil(shown) - 1 && shown < lines.length, cut = now ? Math.ceil(s.length * clamp(shown - n + 0.15)) : s.length; return <div key={n} style={{ whiteSpace: 'pre', padding: '0 14px', background: now ? `color-mix(in srgb, ${acc} 20%, transparent)` : undefined }}><span style={{ color: '#5a5a63', marginRight: 12 }}>{String(n + 1).padStart(2)}</span>{s.slice(0, cut).split(/("[^"]*"?|-?\d+(?:\.\d+)?)/).map((q, m) => <span key={m} style={{ color: q[0] === '"' ? '#ffc58a' : /^-?\d/.test(q) ? '#8fd6ff' : '#b4b4bd' }}>{q}</span>)}</div>; })}</div>)}
        {Panel(L.ins, 'Motion', last?.label ?? '', <div style={{ padding: '0 14px' }}>
          <svg width={L.side - 28} height={118} style={{ borderRadius: 10, background: '#0c0c0e', display: 'block' }}>{[1, 2, 3].map((i) => <path key={i} d={`M0 ${i * 29.5}H${L.side}`} stroke="#1d1d21" />)}<path d={Array.from({ length: 41 }, (_, i) => `${i ? 'L' : 'M'}${(14 + (i / 40) * (L.side - 56)).toFixed(1)} ${(98 - curve(i / 40) * 72).toFixed(1)}`).join('')} fill="none" stroke={acc} strokeWidth={3} strokeLinecap="round" />{last ? <circle cx={14 + clamp((t - last.at) / 0.8) * (L.side - 56)} cy={98 - curve(clamp((t - last.at) / 0.8)) * 72} r={6} fill="#fff" /> : null}</svg>
          {['Position', 'Size', 'Turn', 'Light'].map((n, i) => <div key={n} style={{ display: 'flex', alignItems: 'center', height: 32, fontSize: 13.5, color: '#b4b4bd', marginTop: i ? 0 : 10 }}><span style={{ width: 74 }}>{n}</span><span style={{ flex: 1, height: 3, borderRadius: 2, background: '#2a2a2f', position: 'relative' }}><span style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${20 + val(i) * 70}%`, background: '#77777f', borderRadius: 2 }} /><span style={{ position: 'absolute', left: `${20 + val(i) * 70}%`, top: -5, width: 13, height: 13, marginLeft: -6, borderRadius: 7, background: '#fff' }} /></span></div>)}
          <div style={{ display: 'flex', gap: 9, margin: '12px 0 14px' }}>{(l.colors ?? ['accent']).map((c: string, i: number, all: string[]) => <span key={i} style={{ width: 30, height: 30, borderRadius: 9, background: color(c, theme), boxShadow: (last?.i ?? 0) % all.length === i ? '0 0 0 2px #111114, 0 0 0 4px #fff' : 'inset 0 0 0 1px rgba(255,255,255,.12)' }} />)}</div>
          {crew.slice(0, Math.max(0, Math.floor((L.ins.h - 38 - 118 - 138 - 58) / 27))).map((a) => { const n = a.ev.length, d = a.ev.reduce((s: number, e: any) => s + clamp((t - e.at + 0.5) / (0.5 + (e.over ?? 0))), 0) / n; return <div key={a.name} style={{ display: 'flex', alignItems: 'center', height: 27, fontSize: 13.5, color: d >= 1 ? '#8d8d96' : '#ededf0' }}><span style={{ width: 9, height: 9, borderRadius: 5, background: a.c, marginRight: 10 }} /><span style={{ width: 74 }}>{a.name}</span><span style={{ flex: 1, height: 4, borderRadius: 2, background: '#2a2a2f' }}><span style={{ display: 'block', height: 4, width: `${d * 100}%`, borderRadius: 2, background: a.c }} /></span></div>; })}
        </div>)}
      </> : null}
      <div style={{ position: 'absolute', left: L.st.x, top: L.st.y, width: L.st.w, height: L.st.h, borderRadius: 14, background: '#0e0e10', boxShadow: 'inset 0 0 0 1px #242428' }} />
      <div style={{ position: 'absolute', left: L.tl.x, top: L.tl.y, width: L.tl.w, height: L.tl.h, borderRadius: 14, background: 'linear-gradient(#151518,#111114)', boxShadow: 'inset 0 0 0 1px #242428' }}>
        <div style={{ position: 'absolute', left: 14, top: 9, display: 'flex', alignItems: 'center', gap: 10, fontFamily: mono, fontSize: 14.5, fontVariantNumeric: 'tabular-nums' }}><svg width={20} height={20} viewBox="0 0 20 20"><circle cx={10} cy={10} r={10} fill={acc} />{playing ? <path d="M7 6v8M13 6v8" stroke="#0b0b0d" strokeWidth={2.6} strokeLinecap="round" /> : <path d="M8 6l6 4-6 4z" fill="#0b0b0d" />}</svg>{tc}</div>
        {Array.from({ length: Math.ceil(len / tick) - 1 }, (_, i) => <span key={i} style={{ position: 'absolute', left: L.lane.x - L.tl.x + (((i + 1) * tick) / len) * L.lane.w, top: 13, fontSize: 12.5, color: '#74747d', fontFamily: mono }}>{(i + 1) * tick}s</span>)}
        {names.map((n, i) => <React.Fragment key={n}><span style={{ position: 'absolute', left: 14, top: 42 + i * L.rowH, height: L.rowH, display: 'flex', alignItems: 'center', fontSize: 13.5, color: '#a5a5ae' }}>{n}</span><span style={{ position: 'absolute', left: L.lane.x - L.tl.x, width: L.lane.w, top: 42 + i * L.rowH + 3, height: L.rowH - 6, borderRadius: 6, background: '#0d0d0f' }} /></React.Fragment>)}
      </div>
      {clips.map((c: any) => { if (t < c.at) return null; const q = t - c.at, n = c.cuts ?? 1, over = c.over ?? 0;
        if (c.kind === 'wave') { const bars = Math.floor(c.r.w / 4), u = over ? clamp(q / over) : 1; return <svg key={c.i} width={c.r.w} height={c.r.h} style={{ position: 'absolute', left: c.r.x, top: c.r.y, borderRadius: 6, background: `color-mix(in srgb, ${c.c} 16%, transparent)`, clipPath: `inset(0 ${(1 - u) * 100}% 0 0)` }}>{wave(bars, c.i + 1).map((v, i) => <rect key={i} x={i * 4 + 1} width={2.4} height={v * (c.r.h - 4)} y={(c.r.h - v * (c.r.h - 4)) / 2} rx={1.2} fill={c.c} />)}</svg>; }
        return Array.from({ length: n }, (_, i) => { const d = q - (over * i) / n; if (d < 0) return null; const p = pop(clamp(d / 0.34)), w = c.r.w / n, hot = Math.exp(-d / 0.28); return <div key={`${c.i}-${i}`} style={{ position: 'absolute', left: c.r.x + i * w, top: c.r.y, width: w - (n > 1 ? 3 : 0), height: c.r.h, borderRadius: Math.min(6, w * 0.3), background: `color-mix(in srgb, ${c.c} ${n > 1 ? 62 + 34 * hash(i + c.i) : 90}%, #111114)`, transform: `scale(${mix(1.12, 1, p)})`, boxShadow: hot > 0.03 ? `0 0 ${20 * hot}px color-mix(in srgb, ${c.c} ${60 * hot}%, transparent)` : undefined, color: '#0b0b0d', fontSize: 13.5, fontWeight: 620, display: 'flex', alignItems: 'center', gap: 6, paddingLeft: n > 1 ? 0 : 8, overflow: 'hidden', whiteSpace: 'nowrap' }}>{n > 1 ? null : c.label}</div>; }); })}
      <div style={{ position: 'absolute', left: L.lane.x + head * L.lane.w, top: L.tl.y + 30, height: L.lane.h + 14, width: 2.5, marginLeft: -1, background: '#fff', borderRadius: 2 }}><span style={{ position: 'absolute', left: -5, top: -4, width: 12.5, height: 12.5, borderRadius: 4, background: '#fff' }} /></div>
    </div> : null}
    <div style={{ position: 'absolute', left: z.x, top: z.y, width: z.w, height: z.h, overflow: 'hidden', borderRadius: 10 * (1 - open), background: '#000', boxShadow: open < 1 ? '0 24px 70px rgba(0,0,0,.55)' : undefined }}><div style={{ position: 'absolute', left: (z.w - fw * k) / 2, top: (z.h - fh * k) / 2, width: fw, height: fh, transform: `scale(${k})`, transformOrigin: '0 0' }}>{l.children.map(draw)}</div></div>
    {crew.map((a, j) => { const c = cursor(a, j); if (c.gone) return null; const e = c.hold?.e, lift = c.hold ? pop(clamp(c.hold.u * 4)) : 0; return <div key={a.name} style={{ position: 'absolute', left: c.p[0], top: c.p[1], width: 0, height: 0 }}>
      {e ? <div style={{ position: 'absolute', left: -20, top: -22, transform: `rotate(${-3 * lift}deg) scale(${mix(0.6, 1, lift)})`, filter: 'drop-shadow(0 12px 18px rgba(0,0,0,.5))' }}>{e.shot !== undefined && cells[e.shot] ? <Shot q={cells[e.shot]} s={e.on ? 74 : 46} /> : <div style={{ height: 26, minWidth: 64, padding: '0 10px', borderRadius: 7, background: a.c, color: '#0b0b0d', fontSize: 14, fontWeight: 620, display: 'flex', alignItems: 'center', whiteSpace: 'nowrap' }}>{e.label}</div>}</div> : null}
      {c.press > 0 ? <div style={{ position: 'absolute', width: 56, height: 56, margin: -28, borderRadius: 28, border: `3px solid ${a.c}`, transform: `scale(${1 - c.press * 0.8})`, opacity: c.press }} /> : null}
      <div style={{ transform: `scale(${1 - 0.14 * c.press})` }}><Pointer size={34} c={a.c} /></div>
      <div style={{ position: 'absolute', left: 19, top: 25, height: 27, padding: '0 11px', borderRadius: 9, background: a.c, color: '#0b0b0d', fontSize: 15, fontWeight: 660, display: 'flex', alignItems: 'center', whiteSpace: 'nowrap' }}>{a.name}</div>
    </div>; })}
  </div>;
};
