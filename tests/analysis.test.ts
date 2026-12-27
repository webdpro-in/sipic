import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { WS } from './helpers.ts';
const { ROOT, runtime } = await import('../app/config.ts'), { run } = await import('../app/proc.ts');
const R = runtime(), clip = path.join(WS, 'truth.mp4'), out = path.join(WS, 'a');
await run(R.python, [path.join(ROOT, 'tests/truth.py'), WS, R.ffmpeg]);
await run(R.python, [path.join(ROOT, 'video-analysis/analyze.py'), clip, out, R.ffmpeg, R.ffprobe, R.vision]);
const m = JSON.parse(fs.readFileSync(path.join(out, 'measurements.json'), 'utf8'));
test('finds every scene and how each one arrives', () => { assert.equal(m.scenes.length, 5); [0, 3, 6.3, 9.3, 12.1].forEach((t, i) => assert.ok(Math.abs(m.scenes[i].start - t) < 0.35, `scene ${i + 1} at ${m.scenes[i].start}`)); const a = m.scenes.map((s: any) => s.arrives); assert.match(a[1], /cut/); assert.match(a[2], /dissolve/); assert.match(a[3], /push left/); assert.match(a[4], /dip/); });
test('measures tempo', () => assert.ok(Math.abs(m.audio.tempoBpm - 120) < 2, String(m.audio.tempoBpm)));
test('reads the text on screen', () => { const t = m.scenes.map((s: any) => s.text.map((x: any) => x.text).join(' ')); ['Every rupee counts', 'Track it live', 'Close in seconds', 'Built for finance', 'Start today'].forEach((w, i) => assert.ok(t[i].includes(w), `${w} / ${t[i]}`)); });
test('reads background colours within a small error', () => { const h = m.scenes[2].background.hex.match(/#(..)(..)(..)/).slice(1).map((x: string) => parseInt(x, 16)); [250, 160, 60].forEach((v, i) => assert.ok(Math.abs(h[i] - v) < 9, h.join())); });

test('splits one long take into its beats and says how they join', async () => {
  const o = path.join(WS, 'b'); await run(R.python, [path.join(ROOT, 'video-analysis/analyze.py'), path.join(WS, 'take.mp4'), o, R.ffmpeg, R.ffprobe, R.vision]); const t = JSON.parse(fs.readFileSync(path.join(o, 'measurements.json'), 'utf8')), b = t.beats;
  assert.equal(b.length, 4, JSON.stringify(b.map((x: any) => [x.start, x.length, x.join]))); [0, 2, 4.1, 6].forEach((s, i) => assert.ok(Math.abs(b[i].start - s) < 0.4, `beat ${i + 1} at ${b[i].start}`)); assert.match(b[0].words, /Orders/); assert.match(b[3].words, /Delivered/); assert.equal(b[1].join, 'carried object'); assert.ok(b[2].angle > 2 && b[0].angle < 1, `angles ${b.map((x: any) => x.angle)}`); assert.ok(b[2].fill > b[1].fill * 2); assert.ok(fs.existsSync(path.join(o, 'sheets', t.sheets.beats[0])));
});
test('a video with a silent sound track is still measured', async () => {
  const f = path.join(WS, 'quiet.mp4'), o = path.join(WS, 'q'); await run(R.ffmpeg, ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'color=c=white:s=640x360:d=2', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-shortest', '-pix_fmt', 'yuv420p', f]);
  await run(R.python, [path.join(ROOT, 'video-analysis/analyze.py'), f, o, R.ffmpeg, R.ffprobe, R.vision]); assert.equal(JSON.parse(fs.readFileSync(path.join(o, 'measurements.json'), 'utf8')).audio.silentShare, 1);
});
test('every cut starts a new beat too', () => { for (const s of m.scenes) assert.ok(m.beats.some((b: any) => Math.abs(b.start - s.start) < 0.4), `scene at ${s.start}`); });
