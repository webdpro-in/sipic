// Turns the authored film into the resolved film the renderer and the mixer consume:
// every time expression becomes a number, every scene gets an absolute start.
import type { FilmT } from './schema.ts';
import { MODELS } from '../renderer/kit.ts';

export type Word = { word: string; start: number; end: number };
export type VoiceClip = { file: string; duration: number; words: Word[]; offset: number };
export type VoiceMap = Record<string, VoiceClip>;

/** A label must point at something that exists; better said before the film is drawn. */
function checkLabels(layers: any[], ctx: { where: string; warn: (m: string) => void }) {
  for (const l of layers) {
    if (l.children) checkLabels(l.children, ctx); if (l.type !== 'three') continue;
    for (const q of l.labels ?? []) {
      if (!q.object) continue; const o = l.objects.find((x: any) => x.id === q.object), at = `${ctx.where}, layer ${l.id}, label "${q.text}"`;
      if (!o) { ctx.warn(`${at}: there is no object "${q.object}"`); continue; } if (!q.part) continue;
      const names = o.model ? [...new Set(MODELS[o.model].parts({ c: '#888888', a: '#888888' }).map((p) => p.name).filter(Boolean))] : [];
      if (!names.includes(q.part)) ctx.warn(`${at}: no part "${q.part}". It has: ${names.join(', ') || 'no named parts'}`);
    }
  }
}

/** A song the user brought: its beats were followed one by one, because a recording rarely keeps a perfect tempo or starts on one. */
export type Song = { beats: number[]; bpm: number | null; bar?: number; duration: number };
export function songBeat(s: Song, from: number, n: number): number {
  const b = s.beats, at = (i: number) => { const r = Math.floor(i / b.length); return b[i - r * b.length] + r * s.duration; }; // a short song starts again
  let i = 0; while (at(i) < from - 0.02) i++;
  const k = Math.floor(n), u = n - k; return at(i + k) + (u ? u * (at(i + k + 1) - at(i + k)) : 0);
}
/** The beats of the user's own song, found when it was imported. */
export const songOf = (p: { assets: any[] }, film: any): Song | undefined => { const a = film.audio?.music?.source === 'asset' ? p.assets.find((x) => x.id === film.audio.music.asset) : undefined; return a?.beats?.length ? { beats: a.beats, bpm: a.bpm ?? null, bar: a.bar, duration: a.duration } : undefined; };
export const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]/gu, '');

export function resolveTime(e: number | string | undefined, ctx: { duration: number; start: number; bpm: number; song?: Song; voice?: VoiceClip; where?: string; warn?: (m: string) => void }, fallback = 0): number {
  if (e === undefined) return fallback;
  if (typeof e === 'number') return e;
  const m = /^(.*?)([+-]\d+(?:\.\d+)?)?$/.exec(e)!;
  let head = m[1], off = m[2] ? Number(m[2]) : 0;
  if (head === '') return off;
  if (head === 'start') return off;
  if (head === 'end') return ctx.duration + off;
  if (head.endsWith('%')) return (parseFloat(head) / 100) * ctx.duration + off;
  if (head.startsWith('beat:')) {
    const beat = 60 / ctx.bpm, n = Number(head.slice(5));
    if (ctx.song?.beats.length) return songBeat(ctx.song, ctx.start, n) - ctx.start + off;
    const first = Math.ceil(ctx.start / beat - 1e-6) * beat - ctx.start; // beats live on the film's grid, not the scene's
    return first + n * beat + off;
  }
  if (head.startsWith('vo:')) {
    const [w, nth] = head.slice(3).split('#');
    const want = w.trim().split(/\s+/).map(norm).filter(Boolean);
    let left = nth ? Number(nth) : 1;
    const ws = ctx.voice?.words ?? [];
    for (let i = 0; i + want.length <= ws.length; i++) {
      if (want.every((x, j) => norm(ws[i + j].word) === x) && --left === 0) return ctx.voice!.offset + ws[i].start + off;
    }
    ctx.warn?.(ctx.voice ? `${ctx.where}: the voiceover never says "${w}"${nth ? ` (#${nth})` : ''}; using 40% of the scene instead` : `${ctx.where}: word cues are approximate until generate_voiceover has run`);
    return ctx.duration * 0.4 + off;
  }
  return Number(head) + off;
}

/** The moments a layer answers to: the beats of the music, or the words of the narrator, in the scene's own time. */
function pulses(r: any, ctx: any): number[] {
  if (r.to === 'voice') return (ctx.voice?.words ?? []).map((w: Word) => +(ctx.voice.offset + w.start).toFixed(3));
  const out: number[] = [], every = r.every ?? 1; for (let n = 0; n < 2000; n++) { const t = resolveTime(`beat:${n}`, ctx); if (t > ctx.duration) break; if (ctx.song || every === 1 ? n % every === 0 : Math.round((ctx.start + t) / (60 / ctx.bpm)) % every === 0) out.push(+t.toFixed(3)); } return out;
}
const TIME_KEYS = new Set(['at', 'until', 'markAt', 'press', 'typeAt', 'flip', 'play']);
function resolveIn(node: any, ctx: any): any {
  if (Array.isArray(node)) return node.map((n) => resolveIn(n, ctx));
  if (!node || typeof node !== 'object') return node;
  const out: any = {};
  for (const [k, v] of Object.entries(node)) {
    if (v === undefined) continue;
    if (TIME_KEYS.has(k) && k !== 'at' || (k === 'at' && (typeof v === 'number' || (typeof v === 'string' && node.stops === undefined)))) out[k] = resolveTime(v as any, ctx);
    else if (k === 'keys' || k === 'camera' && !(v as any)?.position) out[k] = Object.fromEntries(Object.entries(v as any).map(([p, ks]) => [p, (ks as any[]).map((q) => [resolveTime(q[0], ctx), q[1], q[2]])]));
    else if (k === 'params') out[k] = (v as any[]).map((p) => (Array.isArray(p) ? p.map((q: any) => [resolveTime(q[0], ctx), q[1], q[2]]) : p));
    else if (['position', 'rotation', 'scale', 'lookAt', 'focus', 'to', 'power', 'spread', 'swap', 'form', 'apart', 'recolor', 'reaccent', 'scroll', 'open'].includes(k) && Array.isArray(v) && Array.isArray(v[0])) out[k] = (v as any[]).map((q) => [resolveTime(q[0], ctx), q[1], q[2]]);
    else if (k === 'react') out[k] = { ...(v as any), times: pulses(v, ctx) };
    else out[k] = resolveIn(v, ctx);
  }
  return out;
}

export type Compiled = Omit<FilmT, 'scenes' | 'overlays'> & { scenes: any[]; overlays: any[]; duration: number; frames: number; bpm: number };

export function compile(film: FilmT, voice: VoiceMap = {}, song?: Song): { film: Compiled; warnings: string[] } {
  const warnings: string[] = [];
  const own = film.audio?.music?.source === 'asset' && song?.beats.length ? song : undefined, bpm = film.audio?.music?.bpm ?? own?.bpm ?? 100, fps = film.format.fps;
  let start = 0;
  // An object that is carried between scenes neither leaves the first nor arrives in the second: the join moves it.
  const carried = (i: number, layers: any[]) => { const go = new Set(film.scenes[i + 1]?.transition?.type === 'morph' ? film.scenes[i + 1].transition!.carry?.map((c) => c.from) : []), come = new Set(film.scenes[i].transition?.type === 'morph' ? film.scenes[i].transition!.carry?.map((c) => c.to) : []); return !go.size && !come.size ? layers : layers.map((l) => { const o = { ...l }; if (go.has(l.id)) { delete o.exit; delete o.until; } if (come.has(l.id)) { delete o.enter; delete o.at; } return o; }); };
  const scenes = film.scenes.map((s, i) => {
    const frames = Math.max(1, Math.round(s.duration * fps));
    const duration = frames / fps;
    const v = voice[s.id] ? { ...voice[s.id], offset: s.voiceover?.offset ?? 0.3 } : undefined;
    const ctx = { duration, start: start / fps, bpm, song: own, voice: v, where: `scene ${s.id}`, warn: (m: string) => { if (!warnings.includes(m)) warnings.push(m); } };
    checkLabels(s.layers, ctx);
    const r = resolveIn({ layers: carried(i, s.layers), camera: s.camera, sfx: s.sfx ?? [] }, ctx);
    const out = { ...s, ...r, duration, frames, startFrame: start, start: start / fps, transition: s.transition ?? { type: 'cut' } };
    if (v) {
      const end = v.offset + v.duration;
      if (end > duration + 0.02) warnings.push(`scene ${s.id}: voiceover runs ${(end - duration).toFixed(2)}s past the scene end`);
    }
    start += frames;
    return out;
  });
  const total = start / fps;
  const overlays = resolveIn(film.overlays ?? [], { duration: total, start: 0, bpm, song: own, where: 'overlays' });
  return { film: { ...film, scenes, overlays, duration: total, frames: start, bpm }, warnings };
}
