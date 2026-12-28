import fs from 'node:fs';
import path from 'node:path';
import { ROOT, runtime } from './config.ts';
import type { Compiled, VoiceMap } from './compile.ts';
import { at, readJson, sha, writeJson, fileHash, type Project } from './store.ts';
import { run } from './proc.ts';
import { foley, layered, type Cue } from './foley.ts';

/** Music follows the story: a scene's energy sets how full the arrangement is. */
export function energyOf(film: Compiled): [number, number][] {
  const n = film.scenes.length, out: [number, number][] = [];
  film.scenes.forEach((s, i) => { const u = n > 1 ? i / (n - 1) : 0.5, e = s.energy ?? (i === n - 1 ? 0.5 : 0.3 + 0.5 * Math.min(1, u * 1.35)), ramp = Math.min(0.6, s.duration / 3); out.push([+(s.start + (i ? ramp : 0)).toFixed(3), e], [+(s.start + s.duration - 0.05).toFixed(3), e]); });
  return out;
}
export async function mix(p: Project, film: Compiled, voice: VoiceMap): Promise<{ file: string; report: any }> {
  const a = film.audio ?? {}, asset = (id: string) => { const r = p.assets.find((x) => x.id === id); if (!r) throw new Error(`Missing audio asset "${id}"`); return at(p.slug, r.file); };
  const how = a.effects ?? 'auto', written: Cue[] = film.scenes.flatMap((s) => (s.sfx ?? []).map((x: any) => ({ at: +(s.start + x.at).toFixed(3), type: x.type ?? (x.asset ? undefined : 'tick'), file: x.asset ? asset(x.asset) : undefined, gain: x.gain ?? 0, pan: x.pan })));
  const { cues, hush } = layered(how === 'none' ? [] : how === 'written' ? written : [...written, ...foley(film)]);
  const m = a.music ?? {}, plan: any = {
    duration: film.duration, bpm: film.bpm, loudness: a.loudness ?? -14, ffmpeg: runtime().ffmpeg,
    voice: film.scenes.filter((s) => voice[s.id] && s.voiceover?.text).map((s) => ({ file: at(p.slug, voice[s.id].file), at: s.start + (s.voiceover.offset ?? 0.3), gain: a.voice?.gain ?? 0 })),
    music: { ...m, seed: m.seed ?? parseInt(sha(p.slug).slice(0, 6), 16), hush, source: m.source ?? 'generated', file: m.asset ? asset(m.asset) : undefined, energy: energyOf(film) },
    sfx: cues.sort((x, y) => x.at - y.at),
  };
  const files = [...plan.voice.map((v: any) => v.file), plan.music.file, ...plan.sfx.map((s: any) => s.file)].filter(Boolean), hs = await Promise.all([...new Set<string>(files)].map(fileHash));
  const key = sha(JSON.stringify([plan, hs, fs.readFileSync(path.join(ROOT, 'voice-engine/sound.py'), 'utf8')])), out = at(p.slug, 'audio', `mix-${key}.wav`), rep = out.replace('.wav', '.json');
  if (fs.existsSync(out) && fs.existsSync(rep)) return { file: out, report: readJson(rep) };
  const pf = at(p.slug, 'audio', `plan-${key}.json`), tmp = out.replace('.wav', '.tmp.wav');
  writeJson(pf, { ...plan, out: tmp });
  try { const { out: o } = await run(runtime().python, ['-I', path.join(ROOT, 'voice-engine/sound.py'), pf], { timeout: 300000 }); fs.renameSync(tmp, out); const r = JSON.parse(o.trim().split('\n').at(-1)!); writeJson(rep, r); return { file: out, report: r }; }
  finally { fs.rmSync(pf, { force: true }); fs.rmSync(tmp, { force: true }); }
}
