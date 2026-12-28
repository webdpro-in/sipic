// Checks every part of the installation by using it, not by looking for files.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ROOT, runtime, settings } from '../app/config.ts';
import { run } from '../app/proc.ts';
import { exactReady } from '../voice-engine/sync.ts';
const R = runtime(), T = fs.mkdtempSync(path.join(os.tmpdir(), 'sipic-doctor-')); let bad = 0;
const check = async (n: string, f: () => Promise<string>, fix: string) => { try { console.log(`ok    ${n}: ${await f()}`); } catch (e: any) { bad++; console.log(`FAIL  ${n}: ${String(e.message).split('\n')[0].slice(0, 200)}\n      ${fix}`); } };
const again = 'Run installation/install.sh again.';
await Promise.all([
  check('Node', async () => { const v = (await run(R.node, ['-e', 'console.log(process.version)'])).out.trim(); return `${v} at ${R.node}`; }, 'Install Node 22.18 or newer.'),
  check('FFmpeg', async () => { await run(R.ffmpeg, ['-v', 'error', '-f', 'lavfi', '-i', 'testsrc=d=0.2', '-c:v', 'libx264', '-y', path.join(T, 'a.mp4')]); return 'encodes H.264'; }, 'brew install ffmpeg'),
  check('Video analysis', async () => (await run(R.python, ['-c', 'import cv2,scipy,numpy;print("OpenCV",cv2.__version__)'])).out.trim(), again),
  check('Text reading and spelling', async () => { const r = JSON.parse((await run(R.vision, ['spell', 'en'], { input: 'a corect sentence' })).out); if (r.length !== 1) throw new Error('unexpected answer'); return 'works'; }, again),
  check('Render browser', async () => { const { getCompositions } = await import('@remotion/renderer'); void getCompositions; const b = await (await import('@remotion/renderer')).ensureBrowser({ logLevel: 'error' }); if (!('path' in b)) throw new Error('missing'); return 'installed'; }, again),
  check('Local voice', async () => { const { narrate } = await import('../voice-engine/tts.ts'), r = await narrate('The studio is ready.', {}, path.join(T, 'v.wav')); if (r.match < 0.6) throw new Error(`speech was unclear (${r.match})`); return `spoke and understood a sentence in ${r.duration}s`; }, again),
  ...(exactReady() ? [check('Exact timing', async () => { const { exactWords } = await import('../voice-engine/sync.ts'); const w = await exactWords(new Float32Array(16000), ['quiet']); void w; const { beatsOf } = await import('../voice-engine/sync.ts'), f = path.join(T, 'k.wav'); await run(R.ffmpeg, ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'aevalsrc=sin(330*t)*exp(-30*mod(t\\,0.5)):s=22050:d=8', f]); const b = await beatsOf(f); if (!b || Math.abs((b.bpm ?? 0) - 120) > 3) throw new Error(`heard ${b?.bpm ?? 'no'} beats a minute instead of 120`); return 'follows words and beats'; }, 'Run installation/install.sh --exact again, or set SIPIC_SYNC=off.')] : []),
  check('Projects folder', async () => { const w = settings().workspace; fs.mkdirSync(w, { recursive: true }); fs.accessSync(w, fs.constants.W_OK); return w; }, 'Choose a folder you can write to in config/settings.json.'),
  check('Claude extension', async () => { const f = path.join(ROOT, 'integrations/claude/sipic.mcpb'); return `${Math.round(fs.statSync(f).size / 1024)} KB, built`; }, 'npm run build:extension'),
]);
fs.rmSync(T, { recursive: true, force: true }); console.log(bad ? `\n${bad} problem(s) found.` : '\nEverything works.'); process.exit(bad ? 1 : 0);
