import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { THEME } from './helpers.ts';
const { tools } = await import('../app/studio.ts'), st = await import('../app/store.ts'), jobs = await import('../app/jobs.ts'), pl = await import('../renderer/pipeline.ts'), qa = await import('../app/qa.ts'), { runtime } = await import('../app/config.ts'), { run } = await import('../app/proc.ts');
const call = async (n: string, a: any = {}) => { const r: any = await tools.find((t) => t.name === n)!.run({ project: 'mini', ...a }); let d = r; while (['running', 'queued'].includes(d.data?.state)) d = await tools.find((t) => t.name === 'get_render_status')!.run({ project: 'mini', job: d.data.job }); return d; };
const T = (id: string, text: string, x: any, y: any, size: number, o: any = {}) => ({ id, type: 'text', role: 'display', text, x, y, size, ...o }), S = (id: string, layers: any[], o: any = {}) => ({ id, title: id, purpose: 'test', duration: 2, background: 'background', layers, ...o });
const good = [S('one', [T('a', 'Hello there', 80, 120, 90), { id: 'r', type: 'shape', kind: 'rect', x: 80, y: 340, w: 300, h: 40, fill: 'accent', enter: { type: 'wipe-right' }, keys: { x: [[0, 0], [2, 200, 'linear']] } }]), S('two', [T('b', 'Second scene', 80, 120, 90, { swap: [{ at: 1, text: 'Changed' }] })], { background: 'accent', transition: { type: 'push', direction: 'left', duration: 0.5 } }), S('three', [T('c', 'The end', 80, 120, 90), { id: 'q', type: 'shape', kind: 'ellipse', w: 60, h: 60, anchor: 'c', fill: 'accent', follow: { d: 'M100 400C300 400 300 300 700 300', duration: 1.8 } }], { background: 'ink', layers: undefined })];
good[2].layers = [T('c', 'The end', 80, 120, 90, { color: 'background' }), { id: 'q', type: 'shape', kind: 'ellipse', w: 60, h: 60, anchor: 'c', fill: 'accent', follow: { d: 'M100 400C300 400 300 300 700 300', duration: 1.8 } }];
st.create('Mini', { objective: 'test', targetDuration: 6 } as any);
await st.update('mini', (p) => { p.cuts[p.cut] = { film: { format: { width: 960, height: 540, fps: 30 }, theme: THEME, scenes: [], audio: { voice: { provider: 'none' }, music: { mood: 'confident', bpm: 120 } } } as any, voice: {}, label: 'Main' }; });
after(() => { for (const j of jobs.jobs('mini')) if (j.state === 'running') jobs.cancel('mini', j.id); });

test('the layout check catches clipped, overlapping, hidden and unreadable text', async () => {
  await call('create_motion_graphics', { scenes: [
    S('clip', [T('w', 'This line is far too wide for it', 80, 120, 120, { swap: [{ at: 0.4, text: 'And so is this replacement line' }] })]),
    S('over', [T('x', 'First line', 80, 200, 100), T('y', 'Second line', 100, 220, 100)]),
    S('hide', [T('h', 'Hidden words', 80, 200, 100), { id: 'cover', type: 'shape', kind: 'rect', x: 300, y: 150, w: 600, h: 250, fill: 'surface' }]),
    S('dark', [{ id: 'panel', type: 'shape', kind: 'rect', x: 330, y: 150, w: 600, h: 250, fill: 'ink' }, T('d', 'Half lost words', 80, 200, 100)]),
    S('leave', [T('gone', 'Read me first', 480, 270, 90, { anchor: 'c', keys: { x: [[0, 0], [1.1, 0], [2, 1400, 'ease-in']] } })]),
  ].map((s) => ({ ...s, layers: s.layers })) });
  const s = await pl.session(st.load('mini'), undefined, () => {}); const { notes } = await qa.layoutCheck(s, st.at('mini', 'renders', 'previews', 't')); await s.close(); const txt = notes.map((n) => `${n.level} ${n.where} ${n.message}`).join('\n');
  assert.match(txt, /error clip.*outside the frame/); assert.match(txt, /advice leave.*outside the frame/); assert.doesNotMatch(txt, /error leave/); assert.match(txt, /over.*overlaps/); assert.match(txt, /hide.*partly hidden/); assert.match(txt, /dark.*low contrast/);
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

test('lit cards, gradient letters, one 3D room, pointers and motion blur are drawn', async () => {
  const sharp = (await import('sharp')).default, g = { type: 'linear', angle: 90, stops: [['#ff0000', 0], ['#0000ff', 1]] }, card = (id: string, x: number, o: any) => ({ id, type: 'shape', kind: 'rect', x, y: 300, w: 160, h: 160, anchor: 'c', radius: 20, fill: 'surface', ...o });
  await call('create_motion_graphics', { scenes: [
    S('words', [T('g', 'MMMMMM', 480, 270, 160, { anchor: 'c', fill: g })]), S('glow', [card('a', 480, { glow: { colors: ['#ff0000'], blur: 30, y: 60, opacity: 1 }, edge: { colors: ['#0000ff'], width: 8 } })]),
    S('room', [{ id: 'r', type: 'group', space: true, x: 0, y: 0, children: [card('near', 300, { z: 500, fill: '#ff0000' }), card('far', 700, { z: -900, fill: '#0000ff' })] }]),
    S('fast', [card('m', 200, { fill: '#ff0000', motionBlur: 1, keys: { x: [[0, 0], [2, 9000, 'linear']] } })]), S('still', [card('m', 480, { fill: '#ff0000', motionBlur: 1 }), { id: 'h', type: 'cursor', x: 480, y: 300, clicks: [{ at: 1 }] }], { transition: { type: 'blur' } }),
  ] });
  const s = await pl.session(st.load('mini'), undefined, () => {}), at = [30, 90, 150, 182, 270], r = await pl.stills(s, at, (f) => st.at('mini', 'renders', 'previews', 'fx', `${f}.png`.replace('.png', '.jpg')), { width: 960 }); await s.close();
  const px = async (i: number) => { const { data, info } = await sharp(r[i].file).removeAlpha().raw().toBuffer({ resolveWithObject: true }), k = info.width / 960; return (x: number, y: number) => { const o = (Math.round(y * k) * info.width + Math.round(x * k)) * info.channels; return [data[o], data[o + 1], data[o + 2]]; }; };
  const count = (p: any, f: (c: number[]) => boolean, x0 = 0, x1 = 960) => { let n = 0; for (let y = 4; y < 540; y += 4) for (let x = x0; x < x1; x += 4) if (f(p(x, y))) n++; return n; }, red = (c: number[]) => c[0] > 150 && c[1] < 90 && c[2] < 90, blue = (c: number[]) => c[2] > 150 && c[0] < 90 && c[1] < 90;
  const w = await px(0); assert.ok(count(w, red, 0, 400) > 5 && count(w, blue, 0, 400) === 0, 'letters start red'); assert.ok(count(w, blue, 560) > 5 && count(w, red, 560) === 0, 'letters end blue');
  const l = await px(1), under = l(480, 420), rim = l(403, 300); assert.ok(under[0] - under[1] > 40, `light under the card: ${under}`); assert.ok(rim[2] - rim[0] > 60, `rim: ${rim}`);
  const o = await px(2); assert.ok(count(o, red) > 2.5 * count(o, blue) && count(o, blue) > 0, 'near is larger than far');
  const f = await px(3), c = await px(4), soft = (p: any, y: number) => { let n = 0; for (let x = 0; x < 960; x += 2) { const q = p(x, y); if (q[0] - q[1] > 15 && q[0] - q[1] < 200) n++; } return n; }; assert.ok(soft(f, 300) > soft(c, 240) + 6, `smear ${soft(f, 300)} against ${soft(c, 240)}`); assert.ok(count(c, (q) => q[0] > 235 && q[1] > 235 && q[2] > 235, 470, 510) > 0, 'the hand is on the card');
});

test('an object is carried between scenes without a jump, and the camera flies through layers', async () => {
  const sharp = (await import('sharp')).default, R = (id: string, o: any) => ({ id, type: 'shape', kind: 'rect', anchor: 'c', fill: '#ff0000', ...o });
  await call('create_motion_graphics', { scenes: [
    S('from', [R('dot', { x: 160, y: 270, w: 80, h: 80, radius: 40, exit: { type: 'fade' } })], { duration: 1 }),
    S('to', [R('card', { x: 700, y: 270, w: 320, h: 240, radius: 20, fill: '#0000ff', enter: { type: 'fade' } })], { duration: 2, transition: { type: 'morph', duration: 0.8, carry: [{ from: 'dot', to: 'card' }] } }),
    S('deep', [R('back', { x: 480, y: 270, w: 200, h: 120, z: -900, fill: '#0000ff' }), R('front', { x: 480, y: 270, w: 300, h: 180, z: 200 })], { duration: 2, transition: { type: 'fly', duration: 0.6 }, camera: { z: [[0, 0], [1.6, 1000, 'linear']], focus: [[0, -900]], aperture: [[0, 8]] } }),
  ] });
  const s = await pl.session(st.load('mini'), undefined, () => {}), at = [29, 30, 34, 38, 42, 46, 50, 54, 56, 85, 110, 146], r = await pl.stills(s, at, (f) => st.at('mini', 'renders', 'previews', 'mv', `${f}.jpg`), { width: 960 }); await s.close();
  const box = async (i: number, hit: (c: number[]) => boolean) => { const { data, info } = await sharp(r[i].file).removeAlpha().raw().toBuffer({ resolveWithObject: true }); let a = 1e9, b = -1, n = 0; for (let y = 0; y < info.height; y += 3) for (let x = 0; x < info.width; x += 3) { const o = (y * info.width + x) * info.channels; if (hit([data[o], data[o + 1], data[o + 2]])) { a = Math.min(a, x); b = Math.max(b, x); n++; } } return { x: (a + b) / 2, w: b - a, n }; };
  const solid = (c: number[]) => c[1] < 110 && c[0] + c[2] > 160, path_ = await Promise.all([0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => box(i, solid)));
  assert.ok(path_.every((p) => p.n > 20), 'never disappears'); assert.ok(Math.abs(path_[1].x - path_[0].x) < 12, 'starts where it was'); for (let i = 1; i < 9; i++) assert.ok(path_[i].x >= path_[i - 1].x - 4 && path_[i].w >= path_[i - 1].w - 12, `moves one way: ${path_.map((p) => `${Math.round(p.x)}/${p.w}`)}`); assert.ok(Math.abs(path_[8].x - path_[7].x) < 12 && Math.abs(path_[8].w - path_[7].w) < 16, 'arrives without a jump'); assert.ok(Math.abs(path_[8].x - 700) < 8 && Math.abs(path_[8].w - 320) < 12);
  const red = (c: number[]) => c[0] > 150 && c[1] < 100 && c[2] < 100, blue = (c: number[]) => c[2] > 150 && c[0] < 100 && c[1] < 100; const early = await box(10, red), late = await box(11, red), far = await box(11, blue); assert.ok(early.n > 200, 'the near layer is seen first'); assert.equal(late.n, 0, 'the camera has passed it'); assert.ok(far.n > 50, 'the far layer is reached');
});
test('outlined letters and glowing rings stay empty inside', async () => {
  const sharp = (await import('sharp')).default, G = { colors: ['#ff0000', '#ff0000'], blur: 40, opacity: 0.9 };
  await call('create_motion_graphics', { scenes: [S('rim', [T('t', 'BRR', 60, 60, 300, { font: 'Geist', weight: 900, color: '#ffffff', outline: 4 }), { id: 'ring', type: 'shape', kind: 'ring', x: 480, y: 440, w: 160, h: 160, anchor: 'c', stroke: '#ffffff', strokeWidth: 4, glow: G }], { background: '#000000' })] });
  const s = await pl.session(st.load('mini'), undefined, () => {}), [r] = await pl.stills(s, [40], (f) => st.at('mini', 'renders', 'previews', 'rim', `${f}.jpg`), { width: 960 }); await s.close();
  const { data, info } = await sharp(r.file).removeAlpha().raw().toBuffer({ resolveWithObject: true }), at = (x: number, y: number) => [0, 1, 2].map((c) => data[(y * info.width + x) * info.channels + c]); let lit = 0, all = 0; for (let y = 60; y < 340; y += 2) for (let x = 60; x < 700; x += 2) { all++; if (at(x, y)[1] > 90) lit++; }
  assert.ok(lit / all > 0.01 && lit / all < 0.13, `only the rim is drawn, ${(100 * lit / all).toFixed(1)}%`); assert.ok(at(480, 440)[0] < 90, `the middle of the ring is dark, ${at(480, 440)}`); assert.ok(at(480 + 88, 440)[0] > 60, `the ring glows, ${at(480 + 88, 440)}`);
});
test('a very fast shot is not mistaken for a wrong picture', async () => {
  await call('create_motion_graphics', { scenes: [S('fast', Array.from({ length: 24 }, (_, i) => ({ id: `b${i}`, type: 'shape', kind: 'rect', x: i * 160 - 1900, y: 0, w: 80, h: 540, fill: 'ink', keys: { x: [[0, 0], [2, 1700, 'linear']] } })))] });
  const r = await call('create_video_preview'), p: any = st.load('mini').renders[0]; assert.ok(p.verified, r.text); const look = p.checks.find((c: any) => /Picture/.test(c.name)); assert.ok(Number(/difference from the design ([\d.]+)/.exec(look.detail)![1]) < 5, look.detail);
});
test('the 3D studio draws shadow, blur away from the focus, glowing letters and moving drawn parts', async () => {
  const sharp = (await import('sharp')).default, room = (o: any) => ({ id: 'set', type: 'three', x: 0, y: 0, w: 960, h: 540, look: 'white', render: { samples: 24 }, camera: { fov: 30, position: [[0, [0, 2.4, 9]]], lookAt: [[0, [0, 0.6, 0]]], ...o }, stage: { floor: 0 }, objects: [{ id: 'near', geometry: 'box', size: [1.4, 1.4, 1.4], material: { type: 'clay', color: '#d02020' }, position: [[0, [-1.3, 0.7, 1]]] }, { id: 'far', geometry: 'box', size: [1.4, 1.4, 1.4], material: { type: 'clay', color: '#2030d0' }, position: [[0, [1.8, 0.7, -4]]] }] });
  await call('create_motion_graphics', { scenes: [
    S('sharp', [room({})]), S('soft', [room({ focus: [[0, [-1.3, 0.7, 1.7]]], aperture: 5 })]),
    S('light', [T('w', 'MMMM', 480, 270, 180, { anchor: 'c', color: '#ffffff', split: 'chars', enter: { type: 'light', color: '#2060ff', duration: 0.6, stagger: 0.2 } })], { background: '#000000' }),
    S('part', [{ id: 'v', type: 'svg', x: 0, y: 0, w: 960, h: 540, markup: '<svg viewBox="0 0 960 540"><g id="p" transform="translate(600 200)"><rect width="100" height="100" fill="#ff0000"/></g></svg>', parts: [{ select: '#p', keys: { x: [[0, 0], [1, 100, 'linear']] } }] }], { background: '#ffffff' }),
  ] });
  const s = await pl.session(st.load('mini'), undefined, () => {}), r = await pl.stills(s, [30, 90, 126, 134, 170, 225], (f) => st.at('mini', 'renders', 'previews', 'st3d', `${f}.jpg`), { width: 960 }); await s.close();
  const at = async (i: number) => { const { data, info } = await sharp(r[i].file).removeAlpha().raw().toBuffer({ resolveWithObject: true }); return (x: number, y: number) => [0, 1, 2].map((c) => data[(y * info.width + x) * info.channels + c]); };
  const steep = (p: any, hit: (c: number[]) => boolean) => { let m = 0; for (let y = 120; y < 420; y += 4) for (let x = 20; x < 930; x++) { const a = p(x, y), b = p(x + 6, y); if (hit(a) || hit(b)) m = Math.max(m, Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2])); } return m; }, blue = (c: number[]) => c[2] > c[0] + 60, red = (c: number[]) => c[0] > c[2] + 60;
  const a = await at(0), b = await at(1); assert.ok(steep(b, blue) < steep(a, blue) * 0.75, `far edge ${steep(b, blue)} against ${steep(a, blue)}`); assert.ok(steep(b, red) > steep(a, red) * 0.7, `near edge ${steep(b, red)} against ${steep(a, red)}`);
  let low = 255; for (let y = 330; y < 520; y += 3) for (let x = 20; x < 940; x += 3) { const c = a(x, y); if (Math.max(...c) - Math.min(...c) < 30) low = Math.min(low, c[0]); } assert.ok(low < 215, `a shadow lies on the floor, darkest ${low}`);
  const lit = async (i: number) => { const p = await at(i); let n = 0; for (let y = 180; y < 360; y += 3) for (let x = 100; x < 860; x += 3) if (p(x, y)[0] > 200) n++; return n; }; assert.ok((await lit(2)) < (await lit(4)) * 0.6, 'letters light up one after another');
  const p = await at(5); assert.deepEqual([red(p(650, 250)), red(p(750, 250))], [false, true], `the part moved from its own place, ${p(650, 250)} ${p(750, 250)}`);
});
test('a drawn picture keeps its name when drawn again, and can be see-through', async () => {
  const sharp = (await import('sharp')).default, draw = (text: string) => call('draw_picture', { pictures: [{ id: 'label', width: 480, height: 240, background: 'transparent', layers: [T('t', text, 240, 120, 90, { anchor: 'c', color: '#ff0000' })] }] }); const a = await draw('ONE'); assert.doesNotMatch(a.text, /ERROR/); const first: any = st.load('mini').assets.find((x: any) => x.id === 'label'); assert.ok(first, a.text);
  await draw('TWO'); const p: any = st.load('mini'), now = p.assets.find((x: any) => x.id === 'label'); assert.ok(now && now.file !== first.file, 'the name points to the new drawing');
  const { data, info } = await sharp(st.at('mini', now.file)).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); assert.equal(data[3], 0, 'the corner is clear'); let ink = 0; for (let i = 3; i < data.length; i += info.channels) if (data[i] > 200) ink++; assert.ok(ink > 200, 'the letters are solid');
});
test('jobs that wait for the renderer each get their turn', async () => {
  const { CACHE } = await import('../app/config.ts'), line = `${CACHE}/render.queue`, dead = `${line}/000000000000001-999999`; fs.mkdirSync(line, { recursive: true }); fs.writeFileSync(dead, '999999');
  const r = await Promise.all([0.5, 1, 1.5].map((t) => call('view_frames', { times: [t] }))); assert.ok(r.every((x) => x.data?.state === 'done' || x.images?.length), r.map((x) => x.text.slice(0, 120)).join(' | ')); assert.ok(!fs.existsSync(dead), 'a place held by nobody is given up');
});
