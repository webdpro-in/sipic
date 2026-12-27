import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { THEME } from './helpers.ts';
const { tools } = await import('../app/studio.ts'), st = await import('../app/store.ts'), jobs = await import('../app/jobs.ts'), pl = await import('../renderer/pipeline.ts'), qa = await import('../app/qa.ts'), { runtime } = await import('../app/config.ts'), { run } = await import('../app/proc.ts');
const call = async (n: string, a: any = {}) => { const r: any = await tools.find((t) => t.name === n)!.run({ project: 'mini', ...a }); let d = r; while (['running', 'queued'].includes(d.data?.state)) d = await tools.find((t) => t.name === 'get_render_status')!.run({ project: 'mini', job: d.data.job }); return d; };
const T = (id: string, text: string, x: any, y: any, size: number, o: any = {}) => ({ id, type: 'text', role: 'display', text, x, y, size, ...o }), S = (id: string, layers: any[], o: any = {}) => ({ id, title: id, purpose: 'test', duration: 2, background: 'background', layers, ...o });
const good = [S('one', [T('a', 'Hello there', 80, 120, 90), { id: 'r', type: 'shape', kind: 'rect', x: 80, y: 340, w: 300, h: 40, fill: 'accent', enter: { type: 'wipe-right' }, keys: { x: [[0, 0], [2, 200, 'linear']] } }]), S('two', [T('b', 'Second scene', 80, 120, 90, { swap: [{ at: 1, text: 'Changed' }] })], { background: 'accent', transition: { type: 'push', direction: 'left', duration: 0.5 } }), S('three', [T('c', 'The end', 80, 120, 90), { id: 'q', type: 'shape', kind: 'ellipse', w: 60, h: 60, anchor: 'c', fill: 'accent', follow: { d: 'M100 400C300 400 300 300 700 300', duration: 1.8 } }], { background: 'ink', layers: undefined })];
good[2].layers = [T('c', 'The end', 80, 120, 90, { color: 'background' }), { id: 'q', type: 'shape', kind: 'ellipse', w: 60, h: 60, anchor: 'c', fill: 'accent', follow: { d: 'M100 400C300 400 300 300 700 300', duration: 1.8 } }];
st.create('Mini', { objective: 'test' } as any);
await st.update('mini', (p) => { p.cuts[p.cut] = { film: { format: { width: 960, height: 540, fps: 30 }, theme: THEME, scenes: [], audio: { music: { mood: 'confident', bpm: 120 } } } as any, voice: {}, label: 'Main' }; });
after(() => { for (const j of jobs.jobs('mini')) if (j.state === 'running') jobs.cancel('mini', j.id); });

test('the layout check catches clipped, overlapping, hidden and unreadable text', async () => {
  await call('create_motion_graphics', { scenes: [
    S('clip', [T('w', 'This line is far too wide for it', 80, 120, 120, { swap: [{ at: 0.4, text: 'And so is this replacement line' }] })]),
    S('over', [T('x', 'First line', 80, 200, 100), T('y', 'Second line', 100, 220, 100)]),
    S('hide', [T('h', 'Hidden words', 80, 200, 100), { id: 'cover', type: 'shape', kind: 'rect', x: 300, y: 150, w: 600, h: 250, fill: 'surface' }]),
    S('dark', [{ id: 'panel', type: 'shape', kind: 'rect', x: 330, y: 150, w: 600, h: 250, fill: 'ink' }, T('d', 'Half lost words', 80, 200, 100)]),
  ].map((s) => ({ ...s, layers: s.layers })) });
  const s = await pl.session(st.load('mini'), undefined, () => {}); const { notes } = await qa.layoutCheck(s, st.at('mini', 'renders', 'previews', 't')); await s.close(); const txt = notes.map((n) => `${n.level} ${n.where} ${n.message}`).join('\n');
  assert.match(txt, /clip.*outside the frame/); assert.match(txt, /over.*overlaps/); assert.match(txt, /hide.*partly hidden/); assert.match(txt, /dark.*low contrast/);
});
test('a clean film renders, is verified, and a revision re-renders only its own scene', async () => {
  const made = await call('create_motion_graphics', { scenes: good }); assert.doesNotMatch(made.text, /ERROR/);
  const a = await call('create_video_preview'); const p = st.load('mini'), r: any = p.renders[0]; assert.ok(r?.verified, a.text); assert.ok(r.checks.length >= 12); assert.deepEqual(r.notes.filter((n: any) => n.level === 'error'), []); assert.ok(fs.statSync(st.at('mini', r.file)).size > 5000);
  await call('revise_video_scene', { scene: 'three', reason: 'test', set: { background: 'accent' } }); await call('create_video_preview'); const q: any = st.load('mini').renders[0]; assert.ok(q.verified); assert.ok(q.reused >= 1 && q.rendered.length < r.rendered.length && !q.rendered.includes('one'), `${q.rendered} rendered, ${q.reused} reused`);
});
test('a damaged file fails verification', async () => {
  const r: any = st.load('mini').renders[0], src = st.at('mini', r.file), bad = st.at('mini', 'renders', 'previews', 'bad.mp4'); await run(runtime().ffmpeg, ['-y', '-v', 'error', '-i', src, '-vf', "drawbox=t=fill:c=black:enable='between(t,2,3)'", '-af', 'volume=0', bad]);
  const v = await qa.verifyFile(bad, { width: 960, height: 540, fps: 30, frames: 180, audio: true, quality: 'preview' }); assert.ok(!v.ok); const f = v.checks.filter((c) => !c.ok).map((c) => c.name).join(); assert.match(f, /black/i); assert.match(f, /Loudness|silence/i);
  fs.writeFileSync(bad, fs.readFileSync(src).subarray(0, 9000)); const w = await qa.verifyFile(bad, { width: 960, height: 540, fps: 30, frames: 180, audio: true, quality: 'preview' }).catch(() => ({ ok: false })); assert.ok(!w.ok);
});
test('one text style can be changed alone', async () => { const { z } = await import('zod'), t = tools.find((x) => x.name === 'change_typography')!; const a: any = z.object(t.input).parse({ project: 'mini', type: { display: { font: 'Fraunces', weight: 500 } } }); await t.run(a); const th: any = st.load('mini').cuts.main.film.theme.type; assert.equal(th.display.font, 'Fraunces'); assert.equal(th.body.font, 'Geist'); });
