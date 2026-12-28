import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { ROOT, runtime } from './config.ts';
import { run } from './proc.ts';
import { walk } from './schema.ts';
import { evidence, filmNotes, lengthNotes, themeNotes, words, type Note } from './director.ts';
import { measuredContrast, parseColor } from './images.ts';
import { stills, type Session } from '../renderer/pipeline.ts';
import type { Project } from './store.ts';

export async function spelling(texts: { where: string; text: string }[], allow: string): Promise<Note[]> {
  const { vision } = runtime(); if (!fs.existsSync(vision)) return [];
  const ok = new Set(allow.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []), joined = texts.map((t) => t.text.replace(/\*/g, '')).join('\n\n');
  const bad = JSON.parse((await run(vision, ['spell', 'en'], { input: joined })).out) as { word: string; guesses: string[] }[];
  return [...new Map(bad.map((b) => [b.word, b])).values()].filter((b) => !ok.has(b.word.toLowerCase()) && !/\d/.test(b.word) && !/^[A-Z]{2,6}s?$/.test(b.word) && b.word.length > 2).map((b) => ({ level: 'warning' as const, where: texts.find((t) => t.text.includes(b.word))?.where ?? 'text', message: `Possible misspelling "${b.word}"${b.guesses.length ? ` (did you mean ${b.guesses.join(' / ')}?)` : ''}` }));
}
export function filmText(film: any) { const out: { where: string; text: string }[] = []; for (const s of film.scenes) { walk(s.layers, (l) => { if (l.text) out.push({ where: `scene ${s.id}, layer ${l.id}`, text: l.text }); l.swap?.forEach((x: any) => out.push({ where: `scene ${s.id}, layer ${l.id}`, text: x.text })); l.data?.forEach((x: any) => out.push({ where: `scene ${s.id}, layer ${l.id}`, text: x.label })); if (l.type === 'three') l.labels?.forEach((x: any) => out.push({ where: `scene ${s.id}, layer ${l.id}`, text: x.sub ? `${x.text}. ${x.sub}` : x.text })); }); walk(s.layers, (l) => { if (l.type !== 'ui') return; const dig = (v: any, k = ''): void => { if (Array.isArray(v)) v.forEach((x) => dig(x, k)); else if (v && typeof v === 'object') Object.entries(v).forEach(([n, x]) => dig(x, n)); else if (typeof v === 'string' && /^(title|sub|text|label|note|more|tag|items|labels|columns|rows|brand|placeholder)$/.test(k) && /[a-z]{3}/i.test(v)) out.push({ where: `scene ${s.id}, layer ${l.id}`, text: v }); }; dig([l.blocks, l.sidebar]); }); if (s.voiceover?.text) out.push({ where: `scene ${s.id}, voiceover`, text: s.voiceover.text.replace(/\[pause[^\]]*\]/gi, ' ') }); } return out; }

/** Renders each scene at the moments its text has settled and checks what is really on screen. */
export async function layoutCheck(s: Session, dir: string, only?: string[]): Promise<{ notes: Note[]; frames: { frame: number; file: string; scene: string }[] }> {
  const notes: Note[] = [], fps = s.film.format.fps, { width: W, height: H } = s.film.format, want = new Map<number, string>();
  for (const c of s.film.scenes) { if (only && !only.includes(c.id)) continue; for (const u of c.duration > 3 ? [0.4, 0.68, 0.9] : [0.5, 0.88]) want.set(c.startFrame + Math.min(c.frames - 1, Math.round(c.frames * u)), c.id); }
  const r = await stills(s, [...want.keys()], (f) => path.join(dir, `f${String(f).padStart(6, '0')}.jpg`), { width: 960, probe: true }), k = Math.min(1, 960 / W), said = new Set<string>(), covered = new Map<string, number>(), whole = new Set<string>(), outside: { key: string; frame: number; where: string; message: string }[] = [];
  const inside = (b: number[]) => b[0] >= -2 && b[1] >= -2 && b[2] <= W + 2 && b[3] <= H + 2;
  const say = (level: Note['level'], where: string, message: string) => { const key = where + message.replace(/\d+(\.\d+)?/g, '#'); if (!said.has(key)) { said.add(key); notes.push({ level, where, message }); } };
  for (const f of r) {
    const vis = (f.probe ?? []).filter((x) => x.opacity > 0.55 && x.text), t = (f.frame / fps).toFixed(1);
    for (const x of vis) {
      if (inside(x.box)) whole.add(x.q + x.text);
      const where = `${x.q.replace('/', ', layer ')} at ${t}s`, [a, b, c, d] = x.box, deco = x.flags.includes('d');
      if (deco) continue;
      if (x.seen < 0.88 && !x.flags.includes('o')) { const n = (covered.get(x.q + x.text) ?? 0) + 1; covered.set(x.q + x.text, n); if (n === 2) say('error', where, `"${x.text.slice(0, 40)}" stays partly hidden behind another layer (${Math.round(x.seen * 100)}% visible)`); }
      if (!inside(x.box)) outside.push({ key: x.q + x.text, frame: f.frame, where, message: `"${x.text.slice(0, 40)}" runs outside the frame (${a},${b} to ${c},${d} in ${W}x${H})` });
      else if (Math.min(a, W - c) < W * 0.025 || Math.min(b, H - d) < H * 0.025) say('advice', where, `"${x.text.slice(0, 40)}" sits very close to the frame edge`);
      for (const part of x.parts ?? [{ box: x.box, color: undefined }]) { const col = parseColor(part.color ?? x.color); if (!col) continue; const q = await measuredContrast(f.file, part.box.map((v) => v * k), col, x.parts ? 1 : Math.max(1, Math.round((d - b) / (x.size * 1.15)))), big = x.size > Math.min(W, H) * 0.045; if (q !== undefined && q < (big ? 2.2 : 3)) say(q < 1.6 ? 'error' : 'warning', where, `"${x.text.slice(0, 40)}" has low contrast against what is behind it (${q}:1)`); }
    }
    for (let i = 0; i < vis.length; i++) for (let j = i + 1; j < vis.length; j++) { const p = vis[i], q = vis[j]; if (/[od]/.test(p.flags + q.flags) || Math.min(p.seen, q.seen) < 0.6) continue; const m = 0.12 * Math.min(p.size, q.size), w = Math.min(p.box[2], q.box[2]) - Math.max(p.box[0], q.box[0]), h = Math.min(p.box[3], q.box[3]) - Math.max(p.box[1], q.box[1]); if (w > m && h > m * 1.6) say('error', `${p.q.replace('/', ', layer ')} at ${t}s`, `"${p.text.slice(0, 30)}" overlaps "${q.text.slice(0, 30)}" (layer ${q.q.split('/')[1]})`); }
  }
  // A camera may carry words past the edge once they have been readable. Look at more moments of those scenes before calling it a fault.
  const doubt = new Set(outside.filter((o) => !whole.has(o.key)).map((o) => want.get(o.frame)!));
  if (doubt.size) { const more = s.film.scenes.filter((c) => doubt.has(c.id)).flatMap((c) => [0.12, 0.24, 0.36, 0.6, 0.76].map((u) => c.startFrame + Math.min(c.frames - 1, Math.round(c.frames * u)))); for (const f of await stills(s, [...new Set(more)], (n) => path.join(dir, `x${String(n).padStart(6, '0')}.jpg`), { width: 960, probe: true })) for (const x of f.probe ?? []) if (x.opacity > 0.55 && x.text && inside(x.box)) whole.add(x.q + x.text); }
  for (const o of outside) whole.has(o.key) ? say('advice', o.where, `${o.message}, after being fully in view. Right for a camera move; otherwise bring it back in`) : say('error', o.where, `${o.message}, and is never fully in view`);
  return { notes, frames: r.map((f) => ({ frame: f.frame, file: f.file, scene: want.get(f.frame)! })) };
}
export async function preflight(p: Project, s: Session): Promise<Note[]> {
  const f = s.cut.film, done = p.renders?.some((r: any) => r.quality === 'final' && r.verified && (r.cut ?? p.cut) === p.cut), n: Note[] = [...themeNotes(p, f.theme), ...[...filmNotes(p, f), ...lengthNotes(p, f, s.cut.from)].map((x) => (x.final && done ? { ...x, level: 'warning' as const } : x)), ...s.warnings.map((m) => ({ level: 'warning' as const, where: 'timing', message: m }))];
  n.push(...await spelling(filmText(f), `${evidence(p)} ${p.name} ${(p.brand?.vocabulary ?? []).join(' ')}`));
  const theme = new Set(Object.values(f.theme.colors).map((c) => (c as string).toLowerCase())), stray = new Set<string>();
  f.scenes.forEach((c) => walk(c.layers, (l) => { for (const k of ['color', 'fill', 'stroke']) if (typeof l[k] === 'string' && /^#/.test(l[k]) && !theme.has(l[k].toLowerCase())) stray.add(l[k]); }));
  if (stray.size > 3) n.push({ level: 'warning', where: 'colour', message: `${stray.size} colours are typed directly instead of coming from the theme (${[...stray].slice(0, 6).join(', ')}). Name them in theme.colors so the brand stays consistent.` });
  for (const c of s.film.scenes) walk(c.layers, (l) => { if (l.type !== 'text' || l.decorative || l.marquee || l.swap) return; const on = Math.min(l.until ?? c.duration, c.duration) - (l.at ?? 0), need = 0.35 + words(l.text) * 0.24; if (on < need) n.push({ level: 'warning', where: `scene ${c.id}, layer ${l.id}`, message: `On screen for ${on.toFixed(1)}s, but "${l.text.replace(/\n/g, ' ').slice(0, 40)}" takes about ${need.toFixed(1)}s to read` }); });
  return n;
}
export type FileReport = { ok: boolean; checks: { name: string; ok: boolean; detail: string }[] };
/** The file itself: decoded end to end and measured, not assumed. */
export async function verifyFile(file: string, e: { width: number; height: number; fps: number; frames: number; audio: boolean; loudness?: number; quality: string }): Promise<FileReport> {
  const { ffmpeg, ffprobe } = runtime(), checks: FileReport['checks'] = [], c = (name: string, ok: boolean, detail: string) => checks.push({ name, ok, detail });
  if (!fs.existsSync(file) || fs.statSync(file).size < 1000) return { ok: false, checks: [{ name: 'File exists', ok: false, detail: file }] };
  const [pr, dec] = await Promise.all([
    run(ffprobe, ['-v', 'error', '-count_packets', '-show_streams', '-show_format', '-of', 'json', file]).then((r) => JSON.parse(r.out)),
    run(ffmpeg, ['-hide_banner', '-nostats', '-xerror', '-i', file, '-vf', 'blackdetect=d=0.12:pix_th=0.03:pic_th=0.9995,freezedetect=n=-68dB:d=3', ...(e.audio ? ['-af', 'silencedetect=n=-55dB:d=1.5,ebur128=peak=true'] : ['-an']), '-f', 'null', '-']).then((r) => ({ ok: true, err: r.err }), (x) => ({ ok: false, err: String(x.message) })),
  ]);
  const v = pr.streams.find((s: any) => s.codec_type === 'video'), a = pr.streams.find((s: any) => s.codec_type === 'audio'), [n, d] = (v?.avg_frame_rate ?? '0/1').split('/').map(Number), frames = Number(v?.nb_read_packets ?? v?.nb_frames);
  c('Plays from start to finish', dec.ok, dec.ok ? 'Every frame decoded without errors' : dec.err.slice(-300));
  c('Resolution', v?.width === e.width && v?.height === e.height, `${v?.width}x${v?.height}`);
  c('Frame rate', Math.abs(n / d - e.fps) < 0.01, `${(n / d).toFixed(2)} fps`);
  c('Length', Math.abs(frames - e.frames) <= 1, `${frames} frames, ${(frames / e.fps).toFixed(2)}s`);
  c('Encoding', v?.codec_name === 'h264' && v?.pix_fmt === 'yuv420p', `${v?.codec_name} ${v?.profile} ${v?.pix_fmt}, ${Math.round(Number(pr.format.bit_rate) / 1000)} kbps`);
  const black = [...dec.err.matchAll(/black_start:([\d.]+) black_end:([\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])]), froz = [...dec.err.matchAll(/freeze_start: ([\d.]+)/g)].map((m) => Number(m[1])), len = e.frames / e.fps;
  // A breath of black between words is a choice; half a second of it is a fault.
  c('No black frames', black.every((b) => b[1] - b[0] <= 0.5), black.length ? (black.every((b) => b[1] - b[0] <= 0.5) ? 'Only short pauses in black: ' : '') + black.map((b) => `${b[0].toFixed(2)}–${b[1].toFixed(2)}s`).join(', ') : 'None found');
  c('No frozen picture', froz.filter((f) => f < len - 3.2).length === 0, froz.length ? `Still for over 3s from ${froz.map((f) => f.toFixed(1)).join(', ')}s` : 'Picture keeps moving');
  if (e.audio) {
    const I = Number(/I:\s+(-?[\d.]+) LUFS/.exec(dec.err.slice(dec.err.lastIndexOf('Summary:')))?.[1]), tp = Number(/Peak:\s+(-?[\d.]+) dBFS/.exec(dec.err.slice(dec.err.lastIndexOf('Summary:')))?.[1]), sil = [...dec.err.matchAll(/silence_start: (-?[\d.]+)/g)].map((m) => Number(m[1])).filter((s) => s < len - 2 && s > 0.3);
    c('Sound track', !!a, a ? `${a.codec_name} ${a.sample_rate} Hz, ${a.channels} channels` : 'Missing'); c('Loudness', Math.abs(I - (e.loudness ?? -14)) < 1.5, `${I} LUFS`); c('No audio clipping', tp <= -0.3, `True peak ${tp} dBTP`); c('No unintended silence', !sil.length, sil.length ? `Silent from ${sil.map((s) => s.toFixed(1)).join(', ')}s` : 'None over 1.5s');
  }
  return { ok: checks.every((x) => x.ok), checks };
}

/** Where the finished film rests too long. Advice, never a stop: a held breath can be the point. */
export async function pace(s: Session, file: string): Promise<Note[]> {
  const f = s.film, r = JSON.parse((await run(runtime().python, ['-I', path.join(ROOT, 'video-analysis/pace.py'), runtime().ffmpeg, file, String(f.format.width), String(f.format.height)])).out), n: Note[] = [], sc = (t: number) => f.scenes.find((x) => t >= x.start && t < x.start + x.duration)?.id ?? f.scenes.at(-1)?.id;
  for (const [a, b] of r.still as [number, number][]) if (b - a >= 0.8) n.push({ level: 'advice', where: `scene ${sc((a + b) / 2)}`, message: `Nothing moves from ${a.toFixed(1)} to ${b.toFixed(1)}s. Shorten the hold, bring the next thing in sooner, or keep the camera or the object drifting` });
  if (r.tail > 1.6) n.push({ level: 'advice', where: `scene ${f.scenes.at(-1)?.id}`, message: `The end stands still for ${r.tail.toFixed(1)}s. 0.6 to 1.4s after the last move is enough` });
  if (r.moving < 0.6 && f.duration > 6) n.push({ level: 'advice', where: 'pace', message: `The picture moves for only ${Math.round(r.moving * 100)}% of the film; overlap the moves so one starts before the last has settled` });
  return n;
}
/** Compare frames decoded from the encoded file with the design, so a colour shift or wrong picture cannot pass. */
export async function matchesDesign(s: Session, shots: { f: number; file: string }[], dir: string): Promise<{ name: string; ok: boolean; detail: string }> {
  const step = Math.max(1, Math.floor(shots.length / 4)), pick = shots.filter((_, i) => i % step === 0).slice(0, 5), want = await stills(s, pick.map((x) => x.f), (f) => path.join(dir, `d${f}.png`), { width: 960 }); let worst = 0, shift = 0, at = 0;
  const px = (f: string) => sharp(f).removeAlpha().resize(160, 160, { fit: 'fill', kernel: 'cubic' }).raw().toBuffer();
  for (const w of want) {
    const [a, b] = await Promise.all([px(w.file), px(pick.find((x) => x.f === w.frame)!.file)]); let d = 0; const bias = [0, 0, 0];
    for (let i = 0; i < a.length; i++) { const e = b[i] - a[i]; d += Math.abs(e); bias[i % 3] += e; }
    d /= a.length; const m = Math.max(...bias.map((x) => Math.abs(x / (a.length / 3)))); if (d > worst) { worst = d; at = w.frame / s.film.format.fps; } shift = Math.max(shift, m);
  }
  return { name: 'Picture and brand colours', ok: worst < 6 && shift < 5, detail: `Largest difference from the design ${worst.toFixed(1)} of 255${worst >= 6 ? ` at ${at.toFixed(1)}s` : ''}, colour shift ${shift.toFixed(1)}` };
}
