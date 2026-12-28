import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { CLOUD, ROOT, runtime, settings } from '../app/config.ts';
import { UserError } from '../app/security.ts';
import { norm, type Word } from '../app/compile.ts';
import { run } from '../app/proc.ts';
import { exactWords } from './sync.ts';
import { secret } from './secrets.ts';

const MODELS = path.join(ROOT, 'voice-engine/models');
export type VoiceInfo = { id: string; provider: 'kokoro' | 'macos' | 'elevenlabs' | 'openai'; accent: string; style: string; native: string; phonemes?: 'en-us' | 'en' };
const ALL: VoiceInfo[] = [
  { id: 'heart', provider: 'kokoro', native: 'af_heart', phonemes: 'en-us', accent: 'American', style: 'female, warm and close; the most natural local voice' },
  { id: 'bella', provider: 'kokoro', native: 'af_bella', phonemes: 'en-us', accent: 'American', style: 'female, bright, energetic launch read' },
  { id: 'nicole', provider: 'kokoro', native: 'af_nicole', phonemes: 'en-us', accent: 'American', style: 'female, hushed and intimate' },
  { id: 'michael', provider: 'kokoro', native: 'am_michael', phonemes: 'en-us', accent: 'American', style: 'male, steady, trustworthy explainer' },
  { id: 'fenrir', provider: 'kokoro', native: 'am_fenrir', phonemes: 'en-us', accent: 'American', style: 'male, deep, cinematic' },
  { id: 'puck', provider: 'kokoro', native: 'am_puck', phonemes: 'en-us', accent: 'American', style: 'male, upbeat, conversational' },
  { id: 'emma', provider: 'kokoro', native: 'bf_emma', phonemes: 'en', accent: 'British', style: 'female, composed, premium' },
  { id: 'isabella', provider: 'kokoro', native: 'bf_isabella', phonemes: 'en', accent: 'British', style: 'female, light, editorial' },
  { id: 'george', provider: 'kokoro', native: 'bm_george', phonemes: 'en', accent: 'British', style: 'male, documentary authority' },
  { id: 'fable', provider: 'kokoro', native: 'bm_fable', phonemes: 'en', accent: 'British', style: 'male, storyteller' },
  { id: 'daniel', provider: 'kokoro', native: 'bm_daniel', phonemes: 'en', accent: 'British', style: 'male, crisp newsreader' },
  { id: 'ananya', provider: 'kokoro', native: 'hf_alpha', phonemes: 'en', accent: 'Indian English', style: 'female, clear, professional' },
  { id: 'kavya', provider: 'kokoro', native: 'hf_beta', phonemes: 'en', accent: 'Indian English', style: 'female, softer, friendly' },
  { id: 'arjun', provider: 'kokoro', native: 'hm_omega', phonemes: 'en', accent: 'Indian English', style: 'male, confident' },
  { id: 'vikram', provider: 'kokoro', native: 'hm_psi', phonemes: 'en', accent: 'Indian English', style: 'male, measured, corporate' },
  { id: 'rishi', provider: 'macos', native: 'Rishi', accent: 'Indian English', style: 'male, system voice, fallback' },
  { id: 'tara', provider: 'macos', native: 'Tara', accent: 'Indian English', style: 'female, system voice, fallback' },
  { id: 'lekha', provider: 'macos', native: 'Lekha', accent: 'Hindi', style: 'female, system voice, reads Devanagari' },
];
// The macOS voices exist only on a Mac.
export const VOICES = ALL.filter((v) => v.provider !== 'macos' || process.platform === 'darwin');
export const DEFAULT_VOICE = 'heart';
export function voice(id?: string, provider?: string): VoiceInfo {
  if (provider === 'elevenlabs' || provider === 'openai') return { id: id ?? '', provider, native: id ?? (provider === 'openai' ? 'alloy' : ''), accent: 'external', style: 'external' };
  const v = VOICES.find((x) => x.id === (id ?? DEFAULT_VOICE).toLowerCase());
  if (!v) throw new UserError(`Unknown voice "${id}". Available: ${VOICES.map((x) => `${x.id} (${x.accent})`).join(', ')}`);
  return v;
}
const cur: Record<string, string> = { '₹': 'rupees', '$': 'dollars', '€': 'euros', '£': 'pounds' };
export function normalise(s: string, pron: Record<string, string> = {}) {
  for (const [k, v] of Object.entries(pron)) s = s.replace(new RegExp(`(?<![\\p{L}\\p{N}])${k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'giu'), v);
  return s.replace(/([₹$€£])\s?([\d,.]*\d)\s*(k|m|bn|b|cr|crore|lakh|million|billion|thousand)?\b/gi, (_, c, n, u) => `${n.replace(/,/g, '')} ${({ k: 'thousand', m: 'million', b: 'billion', bn: 'billion', cr: 'crore' } as any)[u?.toLowerCase()] ?? u ?? ''} ${cur[c]}`)
    .replace(/(\d),(?=\d{2,3}\b)/g, '$1').replace(/%/g, ' percent').replace(/&/g, ' and ').replace(/[–—]/g, ', ').replace(/\b(AI|UI|API|SaaS|CRM|GST|UPI|SMS|KYC)\b/g, (m) => (m === 'SaaS' ? 'sass' : [...m].join('.') + '.')).replace(/\s+/g, ' ').trim();
}

/* ---------- Kokoro, on this machine ---------- */
let K: any;
async function kokoro() {
  if (K) return K;
  if (!fs.existsSync(path.join(MODELS, 'kokoro/onnx/model.onnx'))) throw new UserError('The local voice model is not installed. Run installation/install.sh');
  const { StyleTextToSpeech2Model, AutoTokenizer, Tensor, env } = await import('@huggingface/transformers');
  env.allowRemoteModels = false; env.localModelPath = MODELS;
  const { phonemize } = await import('phonemizer');
  K = { model: await StyleTextToSpeech2Model.from_pretrained('kokoro', { dtype: 'fp32', device: 'cpu' }), tok: await AutoTokenizer.from_pretrained('kokoro'), Tensor, phonemize, styles: {} };
  return K;
}
const PUNCT = /(\s*[;:,.!?¡¿—…"«»“”(){}[\]]+\s*)+/g;
async function phones(k: any, text: string, lang: string) {
  const parts: { p: boolean; t: string }[] = []; let i = 0;
  for (const m of text.matchAll(PUNCT)) { if (m.index > i) parts.push({ p: false, t: text.slice(i, m.index) }); parts.push({ p: true, t: m[0] }); i = m.index + m[0].length; }
  if (i < text.length) parts.push({ p: false, t: text.slice(i) });
  const ps = (await Promise.all(parts.map(async (x) => (x.p ? x.t : (await k.phonemize(x.t, lang)).join(' '))))).join('');
  let r = ps.replace(/ʲ/g, 'j').replace(/r/g, 'ɹ').replace(/x/g, 'k').replace(/ɬ/g, 'l').replace(/(?<=[a-zɹː])(?=hˈʌndɹɪd)/g, ' ').replace(/ z(?=[;:,.!?¡¿—…"«»“” ]|$)/g, 'z');
  if (lang === 'en-us') r = r.replace(/(?<=nˈaɪn)ti(?!ː)/g, 'di');
  return r.trim();
}
function wav(x: Float32Array, sr: number) {
  const b = Buffer.alloc(44 + x.length * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + x.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(x.length * 2, 40);
  for (let i = 0; i < x.length; i++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, x[i])) * 32767), 44 + i * 2);
  return b;
}
function trim(x: Float32Array, sr: number) {
  const th = 0.006, w = Math.round(sr * 0.01); let a = 0, b = x.length;
  const loud = (i: number) => { let m = 0; for (let j = i; j < Math.min(x.length, i + w); j++) m = Math.max(m, Math.abs(x[j])); return m > th; };
  while (a < b - w && !loud(a)) a += w; while (b - w > a && !loud(b - w)) b -= w;
  return x.slice(Math.max(0, a - w * 2), Math.min(x.length, b + w * 5));
}
async function pcm(file: string, sr = 16000) {
  const tmp = `${file}.${process.pid}.f32`;
  await run(runtime().ffmpeg, ['-y', '-v', 'error', '-i', file, '-ac', '1', '-ar', String(sr), '-f', 'f32le', tmp]);
  const b = fs.readFileSync(tmp); fs.rmSync(tmp);
  return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
}
async function speak(v: VoiceInfo, text: string, speed: number, out: string): Promise<void> {
  if (v.provider === 'kokoro') {
    const k = await kokoro();
    k.styles[v.native] ??= new Float32Array(new Uint8Array(fs.readFileSync(path.join(MODELS, 'kokoro/voices', `${v.native}.bin`))).buffer);
    const { input_ids } = k.tok(await phones(k, text, v.phonemes!), { truncation: true });
    const n = Math.min(Math.max(input_ids.dims.at(-1) - 2, 0), 509);
    const { waveform } = await k.model({ input_ids, style: new k.Tensor('float32', k.styles[v.native].slice(n * 256, (n + 1) * 256), [1, 256]), speed: new k.Tensor('float32', [speed], [1]) });
    fs.writeFileSync(out, wav(trim(waveform.data, 24000), 24000));
  } else if (v.provider === 'macos') {
    const aiff = `${out}.aiff`;
    await promisify(execFile)('/usr/bin/say', ['-v', v.native, '-r', String(Math.round(172 * speed)), '-o', aiff, '--', text]);
    await run(runtime().ffmpeg, ['-y', '-v', 'error', '-i', aiff, '-ar', '24000', '-ac', '1', out]); fs.rmSync(aiff);
  } else {
    if (!settings().network.externalVoice) throw new UserError(CLOUD ? 'Only the built-in voices are available here.' : 'External voices send your script to another company. They stay off until you allow them: in the dashboard open Settings and turn on "External voice services".');
    const key = await secret(v.provider);
    if (!key) throw new UserError(`No ${v.provider} API key is stored. Add it with: npm run secret -- set ${v.provider}`);
    const r = v.provider === 'elevenlabs'
      ? await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(v.native)}?output_format=mp3_44100_128`, { method: 'POST', headers: { 'xi-api-key': key, 'content-type': 'application/json' }, body: JSON.stringify({ text, model_id: 'eleven_multilingual_v2', voice_settings: { speed } }) })
      : await fetch('https://api.openai.com/v1/audio/speech', { method: 'POST', headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' }, body: JSON.stringify({ model: 'gpt-4o-mini-tts', voice: v.native, input: text, response_format: 'wav', speed }) });
    if (!r.ok) throw new UserError(`${v.provider} refused the request (${r.status}): ${(await r.text()).slice(0, 300)}`);
    const raw = `${out}.raw`; fs.writeFileSync(raw, Buffer.from(await r.arrayBuffer()));
    await run(runtime().ffmpeg, ['-y', '-v', 'error', '-i', raw, '-ar', '24000', '-ac', '1', out]); fs.rmSync(raw);
  }
}

/* ---------- Whisper, on this machine: word timing and reference transcripts ---------- */
let W: any;
/** One decoder step: Whisper's own guess at the spoken language. */
async function language(audio: Float32Array): Promise<string> {
  try {
    const f = await W.processor(audio.slice(0, 16000 * 30));
    const { Tensor } = await import('@huggingface/transformers'), o = await W.model({ ...f, decoder_input_ids: new Tensor('int64', BigInt64Array.from([BigInt(W.model.generation_config.decoder_start_token_id)]), [1, 1]) }), L = o.logits.data as Float32Array;
    return Object.entries(W.model.generation_config.lang_to_id as Record<string, number>).reduce((a, b) => (L[b[1]] > L[a[1]] ? b : a))[0].replace(/[<|>]/g, '');
  } catch { return 'en'; }
}
export let heardLanguage = 'en';
export async function transcribe(audio: Float32Array, lang?: string): Promise<Word[]> {
  if (!W) { const { pipeline, env } = await import('@huggingface/transformers'); env.cacheDir = path.join(MODELS, 'hf'); env.allowRemoteModels = false; W = await pipeline('automatic-speech-recognition', 'onnx-community/whisper-base_timestamped', { dtype: 'q8' } as any); }
  heardLanguage = lang ?? (await language(audio));
  const r = await W(audio, { return_timestamps: 'word', language: heardLanguage, task: 'transcribe', ...(audio.length > 16000 * 29 ? { chunk_length_s: 30, stride_length_s: 5 } : {}) });
  return (r.chunks ?? []).map((c: any) => ({ word: c.text.trim(), start: c.timestamp[0] ?? 0, end: c.timestamp[1] ?? c.timestamp[0] ?? 0 })).filter((w: Word) => w.word);
}
export const transcribeFile = async (f: string) => transcribe(await pcm(f));

/** Put the script's own words on Whisper's clock (dynamic programming over fuzzy word matches). */
export function align(script: string[], heard: Word[], dur: number): { words: Word[]; match: number } {
  const A = script.map(norm), B = heard.map((h) => norm(h.word)), n = A.length, m = B.length;
  const sim = (a: string, b: string) => { if (a === b) return 1; if (!a || !b) return 0; const d = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { let p = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const q = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; } } return 1 - d[b.length] / Math.max(a.length, b.length); };
  const S = Array.from({ length: n + 1 }, () => new Float64Array(m + 1));
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) { const s = sim(A[i - 1], B[j - 1]); S[i][j] = Math.max(S[i - 1][j], S[i][j - 1], S[i - 1][j - 1] + (s > 0.5 ? s : 0)); }
  const hit: (Word | undefined)[] = Array(n); let i = n, j = m, ok = 0;
  while (i && j) { const s = sim(A[i - 1], B[j - 1]); if (s > 0.5 && Math.abs(S[i][j] - S[i - 1][j - 1] - s) < 1e-9) { hit[i - 1] = heard[j - 1]; ok += s; i--; j--; } else if (S[i - 1][j] >= S[i][j - 1]) i--; else j--; }
  const words: Word[] = [];
  for (let k = 0; k < n; k++) {
    if (hit[k]) { words.push({ word: script[k], start: hit[k]!.start, end: hit[k]!.end }); continue; }
    let e = k; while (e < n && !hit[e]) e++;
    const t0 = words.at(-1)?.end ?? 0, t1 = hit[e]?.start ?? dur, len = script.slice(k, e).reduce((a, w) => a + w.length + 1, 0); let t = t0;
    for (; k < e; k++) { const d = ((script[k].length + 1) / len) * Math.max(0, t1 - t0); words.push({ word: script[k], start: t, end: t + d }); t += d; }
    k--;
  }
  return { words: words.map((w) => ({ word: w.word, start: +w.start.toFixed(3), end: +Math.min(dur, w.end).toFixed(3) })), match: n ? ok / n : 1 };
}
export type Spoken = { file: string; duration: number; words: Word[]; match: number; exact?: boolean };
/** One scene of narration. "[pause 0.6]" inserts silence; sentences are spoken separately so pacing stays natural. */
export async function narrate(text: string, o: { voice?: string; provider?: string; speed?: number; pronunciations?: Record<string, string> }, out: string): Promise<Spoken> {
  const v = voice(o.voice, o.provider), SR = 24000, bits: { t?: string; gap?: number }[] = [];
  for (const seg of text.split(/(\[pause\s+[\d.]+\])/i)) {
    const g = /\[pause\s+([\d.]+)\]/i.exec(seg);
    if (g) { bits.push({ gap: Math.min(5, Number(g[1])) }); continue; }
    const s = seg.trim().match(/[^.!?…]+(?:[.!?…]+(?=\s|$)["”’)]*|[.!?…](?=\S)[^.!?…]*)*/g) ?? [];
    s.map((x) => x.trim()).filter((x) => /[\p{L}\p{N}]/u.test(x)).forEach((x, i) => { if (i) bits.push({ gap: 0.26 }); bits.push({ t: x }); });
  }
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const buf: Float32Array[] = [], words: Word[] = []; let t = 0, wsum = 0, wn = 0, exact = 0, said = 0;
  for (const b of bits) {
    if (b.gap) { buf.push(new Float32Array(Math.round(b.gap * SR))); t += b.gap; continue; }
    const f = `${out}.part.wav`;
    await speak(v, normalise(b.t!, o.pronunciations), o.speed ?? 1, f);
    const x = await pcm(f, SR), sc = b.t!.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)), lo = await pcm(f), lang = v.native === 'Lekha' ? 'hi' : 'en', a = align(sc, await transcribe(lo, lang), x.length / SR);
    if (lang === 'en') { const e = await exactWords(lo, sc, lang); if (e) { a.words = e; exact++; } said++; } // Whisper says whether the voice spoke the text; WhisperX says exactly when
    fs.rmSync(f);
    a.words.forEach((w) => words.push({ word: w.word, start: +(w.start + t).toFixed(3), end: +(w.end + t).toFixed(3) }));
    wsum += a.match * sc.length; wn += sc.length; buf.push(x); t += x.length / SR;
  }
  if (!buf.length) throw new UserError('The voiceover text has no words in it');
  const all = new Float32Array(buf.reduce((n, x) => n + x.length, 0)); let p = 0; for (const x of buf) { all.set(x, p); p += x.length; }
  fs.writeFileSync(out, wav(all, SR));
  return { file: out, duration: +(all.length / SR).toFixed(3), words, match: wn ? wsum / wn : 1, exact: !!said && exact === said };
}
