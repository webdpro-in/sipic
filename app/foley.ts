// Sound effects nobody has to ask for: every press, keystroke, card and flight in a film gets its sound, on its own frame.
import type { Compiled } from './compile.ts';
export type Cue = { at: number; type: string; gain: number; pan?: number; v?: number; auto?: boolean; file?: string };
const FAMILY: Record<string, string> = { whoosh: 'air', 'whoosh-soft': 'air', 'whoosh-low': 'air', whip: 'air', slide: 'air', riser: 'air', swell: 'air', click: 'press', tap: 'press', pop: 'press', glass: 'press', impact: 'hit', 'sub-drop': 'hit', drop: 'hit', type: 'keys', tick: 'keys', scroll: 'keys', shimmer: 'bright', chime: 'bright' };
const FAST: Record<string, [string, number]> = { zoom: ['whoosh', -9], fly: ['whoosh-low', -13], whip: ['whip', -8], push: ['whoosh', -10], cover: ['whoosh', -11], split: ['whoosh', -11], bars: ['whip', -12], morph: ['whoosh-soft', -8], blur: ['whoosh-soft', -10], wipe: ['whoosh-soft', -10], reveal: ['whoosh-soft', -10], iris: ['whoosh-soft', -9] };
const far = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** Cues found by looking at what moves. A cue somebody wrote by hand always wins over one found here. */
export function foley(film: Compiled): Cue[] {
  const W = film.format.width, out: Cue[] = [], written: Cue[] = film.scenes.flatMap((s) => (s.sfx ?? []).map((x: any) => ({ at: s.start + x.at, type: x.type ?? 'tick', gain: 0 }))), last = film.scenes.length - 1;
  film.scenes.forEach((s, i) => {
    const end = s.start + s.duration, add = (at: number, type: string, gain: number, x?: number, v?: number) => { const t = s.start + at; if (t < 0 || t > end - 0.02) return; out.push({ at: +t.toFixed(3), type, gain, auto: true, ...(typeof x === 'number' ? { pan: +Math.max(-0.45, Math.min(0.45, (x / W - 0.5) * 0.8)).toFixed(2) } : {}), ...(v !== undefined ? { v } : {}) }); };
    const tr = s.transition, f = i ? FAST[tr?.type] : undefined; if (f) add((tr.duration ?? 0.6) * 0.45, f[0], f[1]);
    const run = (from: number, len: number, n: number, type: string, gain: number, ease: number) => { for (let k = 0; k < n; k++) add(from + len * (k / n) ** ease, type, gain - (k % 3) * 1.5, undefined, k); };
    let bright = false;
    const walk = (l: any, dx: number, t0: number) => {
      const at = Math.max(t0, l.at ?? 0), x = typeof l.x === 'number' ? dx + l.x : undefined, e = l.enter, wide = typeof l.w === 'number' && l.w >= W * 0.85;
      for (const c of l.type === 'cursor' ? l.clicks ?? [] : []) add(c.at, 'click', -5, x);
      for (const c of l.type === 'screen' ? l.cursor ?? [] : []) if (c.click) add(c.at, 'click', -5);
      if (l.type === 'editor') { for (const c of l.clips) { const px = W * (0.1 + 0.8 * c.from); if (c.cuts > 1) run(c.at, c.over ?? 0.4, Math.min(c.cuts, 14), 'tick', -9, 1); else if (c.who) add(c.at, c.on ? 'pop' : 'click', c.on ? -6 : -8, px); } const o = l.open?.findIndex((q: any) => q[1] > 0) ?? -1; if (o > 0) add((l.open[o - 1][0] + l.open[o][0]) / 2, 'whoosh-low', -9); }
      if (l.decorative) return;
      if (l.type === 'text' && e?.type === 'type') { const n = [...String(l.text).replace(/\s/g, '')].length, len = e.duration ?? Math.max(0.3, n * 0.05); run(at, len, Math.min(n, Math.floor(len / 0.052), 60), 'type', -4, 1); }
      else if (l.type === 'number' || l.type === 'chart') { const len = l.duration ?? 1.2; run(at, len, Math.min(18, Math.round(len * 12)), 'tick', -6, 1.7); }
      else if (e?.type === 'pop' || (e?.type === 'scale' && /spring|back/.test(String(e.ease ?? '')))) add(at + 0.04, 'pop', -11, x);
      else if (!wide && l.type !== 'text' && ['slide-left', 'slide-right', 'flip', 'rise', 'drop'].includes(e?.type) && (e.distance ?? 80) > 60) add(at + 0.1, 'slide', -4, x);
      else if (e?.type === 'light' && !bright) { bright = true; add(at + 0.1, 'shimmer', -19, x); }
      if (l.type === 'three') { const p = l.camera?.position ?? []; for (let k = 1; k < p.length; k++) { const d = p[k][0] - p[k - 1][0]; if (typeof d === 'number' && d > 0.25 && d < 2.5 && far(p[k][1], p[k - 1][1]) / d > 2.6) add((p[k][0] + p[k - 1][0]) / 2, 'whoosh-low', -14); } }
      for (const c of l.children ?? []) walk(c, x ?? dx, at);
    };
    for (const l of s.layers) walk(l, 0, 0);
    const z = s.camera?.z; if (z) for (let k = 1; k < z.length; k++) if (Math.abs(z[k][1] - z[k - 1][1]) > 500 && z[k][0] - z[k - 1][0] < 2.5) add((z[k][0] + z[k - 1][0]) / 2, 'whoosh-low', -13);
    if (i === last && i && film.duration > 6) { const t = s.layers.filter((l: any) => l.type === 'text').map((l: any) => l.at ?? 0).sort((a: number, b: number) => a - b)[0]; if (t !== undefined) { add(t, 'sub-drop', -15); add(t + 0.12, 'chime', -19); } }
  });
  // The build: a rise, half a breath of silence, then the turn of the film lands. Once per film, where the energy jumps the most.
  if (film.duration > 12 && !written.some((c) => c.type === 'drop' || c.type === 'riser')) {
    let best = 0.2, k = 0; film.scenes.forEach((s, i) => { const j = i ? (s.energy ?? 0.5) - (film.scenes[i - 1].energy ?? 0.5) : 0; if (s.start > 3 && i < last && j > best) { best = j; k = i; } }); if (k) out.push({ at: +film.scenes[k].start.toFixed(3), type: 'drop', gain: -5, auto: true });
  }
  const keep: Cue[] = [];
  for (const c of out.sort((a, b) => a.at - b.at)) {
    const fam = FAMILY[c.type]; if (written.some((w) => FAMILY[w.type] === fam && Math.abs(w.at - c.at) < (fam === 'keys' ? 0.35 : 0.22))) continue;
    if (keep.some((k) => k.at > c.at - (fam === 'keys' ? 0.045 : 0.16) && FAMILY[k.type] === fam)) continue; keep.push(c);
  }
  return keep;
}
/** A drop is a rise that ends in silence, then a low hit with a bright edge on top. */
export function layered(cues: Cue[]): { cues: Cue[]; hush: [number, number][] } {
  const hush: [number, number][] = [], out: Cue[] = [];
  for (const c of cues) { if (c.type !== 'drop' || c.file) { out.push(c); continue; } const g = c.gain; if (c.at > 2.2) { out.push({ ...c, type: 'riser', at: c.at - 0.42, gain: g - 3 }); hush.push([+(c.at - 0.42).toFixed(3), c.at]); } out.push({ ...c, type: 'impact', gain: g }, { ...c, type: 'click', gain: g - 7 }, { ...c, type: 'shimmer', gain: g - 11 }); }
  return { cues: out, hush };
}
