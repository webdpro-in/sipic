// The exact clock: WhisperX for words, librosa for beats. Both are optional and stay on this computer;
// without them Sipic uses its own Whisper timing and tempo grid.
import { spawn, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ROOT, runtime } from '../app/config.ts';
import { run } from '../app/proc.ts';

export type Timed = { word: string; start: number; end: number };
export type Beats = { bpm: number | null; beats: number[]; bar: number; steady: number; clear: number; onsets: number[] };
const PY = path.join(ROOT, process.platform === 'win32' ? '.venv-sync/Scripts/python.exe' : '.venv-sync/bin/python');
export const exactReady = () => process.env.SIPIC_SYNC !== 'off' && fs.existsSync(PY) && fs.existsSync(path.join(ROOT, '.venv-sync', 'ready'));
let child: ChildProcess | undefined, n = 0, tail = '';
const waiting = new Map<number, { ok: (v: any) => void; no: (e: Error) => void }>();
function helper() {
  if (child) return child;
  const c = child = spawn(PY, ['-I', path.join(ROOT, 'voice-engine/sync.py')], { stdio: ['pipe', 'pipe', 'ignore'], env: { ...process.env, HF_HUB_OFFLINE: '1', TOKENIZERS_PARALLELISM: 'false' } });
  c.stdout!.on('data', (d) => { tail += d; const l = tail.split('\n'); tail = l.pop()!; for (const s of l) { const a = JSON.parse(s), w = waiting.get(a.id); waiting.delete(a.id); if (a.error) w?.no(new Error(a.error)); else w?.ok(a); idle(); } });
  const gone = () => { if (child === c) { child = undefined; tail = ''; } for (const w of waiting.values()) w.no(new Error('The timing helper stopped')); waiting.clear(); };
  c.on('error', gone); c.on('close', gone); c.stdin!.on('error', () => {}); return c;
}
/** An idle helper never keeps the program that uses it alive. */
function idle() { if (waiting.size || !child) return; child.unref(); (child.stdin as any).unref?.(); (child.stdout as any).unref?.(); }
function ask(q: any): Promise<any> {
  const c = helper(); c.ref(); (c.stdout as any).ref?.();
  return new Promise((ok, no) => { const id = ++n, tm = setTimeout(() => { waiting.delete(id); no(new Error('The timing helper took too long')); c.kill('SIGKILL'); }, 240_000); tm.unref(); waiting.set(id, { ok: (v) => { clearTimeout(tm); ok(v); }, no: (e) => { clearTimeout(tm); no(e); } }); c.stdin!.write(`${JSON.stringify({ ...q, id })}\n`); });
}
const temp = () => path.join(os.tmpdir(), `sipic-sync-${process.pid}-${Math.random().toString(36).slice(2)}.f32`);

/** The model marks soft first sounds late. After a silence, a word starts where the sound does. */
export function onSound(x: Float32Array, w: Timed[]): Timed[] {
  const H = 80, n = Math.floor(x.length / H), e = new Float32Array(n); for (let i = 0; i < n; i++) { let q = 0; for (let j = i * H; j < (i + 1) * H; j++) q += x[j] * x[j]; e[i] = Math.sqrt(q / H); }
  const at = (t: number) => Math.min(n - 1, Math.max(0, Math.round((t * 16000) / H))); let last = 0;
  return w.map((q) => {
    const a = at(q.start), lo = Math.max(at(last), a - 56), top = e.slice(a, Math.max(a + 1, at(q.end))).reduce((m, v) => Math.max(m, v), 0), quiet = Math.max(0.002, top * 0.06); let s = q.start;
    for (let i = a; i > lo + 2; i--) if (e[i] < quiet && e[i - 1] < quiet && e[i - 2] < quiet) { s = ((i + 1) * H) / 16000; break; }
    const r = { word: q.word, start: +Math.max(last, s).toFixed(3), end: +Math.max(q.end, s + 0.02).toFixed(3) }; last = Math.max(q.start, r.start); return r;
  });
}
/** When each word of the script is spoken. Undefined when the tools are not installed or do not agree with the script. */
export async function exactWords(audio: Float32Array, script: string[], lang = 'en'): Promise<Timed[] | undefined> {
  if (!exactReady() || !script.length) return;
  const f = temp(), dur = audio.length / 16000;
  try {
    fs.writeFileSync(f, Buffer.from(audio.buffer, audio.byteOffset, audio.byteLength));
    const r: (Timed & { score: number })[] = (await ask({ do: 'words', pcm: f, words: script, lang })).words;
    if (r.length !== script.length || r.some((w, i) => w.start < 0 || w.end < w.start || w.end > dur + 0.1 || (i && w.start < r[i - 1].start))) return;
    if (r.reduce((a, w) => a + w.score, 0) / r.length < 0.35) return; // it does not hear this text here
    return onSound(audio, r.map((w, i) => ({ word: script[i], start: w.start, end: Math.min(dur, w.end) })));
  } catch { return; } finally { fs.rmSync(f, { force: true }); }
}
/** The beats of a song or of a film's sound track, followed one by one. */
export async function beatsOf(file: string): Promise<Beats | undefined> {
  if (!exactReady()) return;
  const f = temp();
  try { await run(runtime().ffmpeg, ['-y', '-v', 'error', '-i', file, '-map', '0:a:0', '-ac', '1', '-ar', '22050', '-f', 'f32le', f]); const { id: _, ...r } = await ask({ do: 'beats', pcm: f }); return r; } catch { return; } finally { fs.rmSync(f, { force: true }); }
}
export function stopSync() { child?.kill(); }
