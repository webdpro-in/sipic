import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { THEME, WS } from './helpers.ts';
const { compile } = await import('../app/compile.ts'), { Film } = await import('../app/schema.ts'), sec = await import('../app/security.ts'), st = await import('../app/store.ts'), { reframe } = await import('../app/reframe.ts'), { align, normalise } = await import('../voice-engine/tts.ts'), dir = await import('../app/director.ts');
const film = (scenes: any[], o: any = {}) => Film.parse({ format: { width: 1920, height: 1080, fps: 30 }, theme: THEME, scenes, ...o });
const S = (id: string, layers: any[], o: any = {}) => ({ id, title: id, purpose: 'test', duration: 4, layers, ...o });

test('time cues resolve from words, percentages, scene end and beats', () => {
  const f = film([S('a', ['1.5', '50%', 'end-0.5', 'vo:rupee+0.2', 'vo:the#2', 'beat:2'].map((at, i) => ({ id: `l${i}`, type: 'text', text: 'x', at: i === 0 ? 1.5 : at })), { voiceover: { text: 'the rupee the end', offset: 0.5 } })], { audio: { music: { mood: 'confident', bpm: 120 } } });
  const c = compile(f, { a: { file: '', duration: 2, words: [['the', 0], ['rupee', 0.4], ['the', 0.9], ['end', 1.2]].map(([w, s]: any) => ({ word: w, start: s, end: s + 0.2 })) } } as any);
  assert.deepEqual(c.film.scenes[0].layers.map((l: any) => +l.at.toFixed(3)), [1.5, 2, 3.5, 1.1, 1.4, 1]); assert.equal(c.warnings.length, 0);
});
test('scenes without a camera compile, and a missing word is reported', () => { const c = compile(film([S('a', [{ id: 'l', type: 'text', text: 'x', at: 'vo:banana' }], { voiceover: { text: 'hello' } })]), { a: { file: '', duration: 1, words: [{ word: 'hello', start: 0, end: 1 }] } } as any); assert.match(c.warnings.join(), /never says "banana"/); });
test('unknown properties are rejected with their position', () => { assert.throws(() => film([S('a', [{ id: 'l', type: 'text', text: 'x', colour: 'red' }])]), /colour/); });
test('files outside the allowed folders are refused, including through links', () => {
  assert.throws(() => sec.importPath('/etc/passwd'), sec.UserError); assert.throws(() => sec.importPath(path.join(WS, '_in/../../../../etc/hosts')), sec.UserError);
  fs.writeFileSync('/private/tmp/sipic-outside.png', 'x'); const l = path.join(WS, '_in', 'link.png'); fs.symlinkSync('/private/tmp/sipic-outside.png', l); try { assert.throws(() => sec.importPath(l), sec.UserError); } finally { fs.rmSync('/private/tmp/sipic-outside.png'); }
  assert.throws(() => sec.within(WS, '../x')); assert.throws(() => st.dirOf('../x')); fs.writeFileSync(path.join(WS, '_in', 'ok.png'), 'x'); assert.equal(sec.importPath(path.join(WS, '_in', 'ok.png')).kind, 'image');
});
test('private network addresses are refused', async () => { for (const u of ['http://127.0.0.1/', 'http://169.254.169.254/latest', 'http://[::1]/', 'http://192.168.1.1', 'file:///etc/passwd', 'http://localhost:4870']) await assert.rejects(sec.checkUrl(u), sec.UserError, u); for (const i of ['10.0.0.1', '172.20.1.1', '::ffff:127.0.0.1', 'fd00::1']) assert.ok(sec.privateIp(i), i); assert.ok(!sec.privateIp('1.1.1.1')); });
test('SVG loses scripts, handlers and outside references', () => { const s = sec.cleanSvg('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script><g onclick="x()"><image href="https://a.b/c.png"/><path d="M0 0L1 1"/></g><foreignObject><iframe src="x"/></foreignObject></svg>'); assert.ok(/<path/.test(s)); assert.ok(!/script|onclick|https:\/\/a\.b|iframe/i.test(s), s); });
test('versions restore without losing history', async () => {
  st.create('Demo', { objective: 'x' } as any); const put = (t: string) => st.update('demo', (p) => { p.cuts[p.cut] = { film: film([S('a', [{ id: 'l', type: 'text', text: t }])]), voice: {}, label: 'm' }; return st.commit(p, t, 'test', ['a']); });
  await put('one'); await put('two'); await st.update('demo', (p) => st.restore(p, 1)); const p = st.load('demo'); assert.equal((p.cuts[p.cut].film.scenes[0].layers[0] as any).text, 'one'); assert.equal(st.versions('demo').length, 3);
});
test('two writers at once do not lose changes', async () => { st.create('Race', { objective: 'x' } as any); await Promise.all(Array.from({ length: 12 }, () => st.update('race', async (p: any) => { const n = p.count ?? 0; await new Promise((r) => setTimeout(r, 5)); p.count = n + 1; }))); assert.equal((st.load('race') as any).count, 12); });
test('a changed scene is the only one reported', () => { const a = film([S('a', [{ id: 'l', type: 'text', text: '1' }]), S('b', [{ id: 'l', type: 'text', text: '1' }])]), b = structuredClone(a); (b.scenes[1].layers[0] as any).text = '2'; assert.deepEqual(st.changedScenes(a, b), ['b']); });
test('a vertical cut keeps artwork together and type inside the frame', () => {
  const f = reframe(film([S('a', [{ id: 'k1', type: 'shape', kind: 'ellipse', x: 190, y: 540, w: 100, h: 100, anchor: 'c' }, { id: 'c', type: 'path', d: 'M190 540L1730 190', w: 1920, h: 1080 }, { id: 't', type: 'text', role: 'display', text: 'A rather long line here', x: 120, y: 1010, size: 240, anchor: 'bl' }])]), 1080, 1920, true), l: any[] = f.scenes[0].layers;
  assert.equal(l[0].type, 'group'); assert.deepEqual(l[0].children.map((x: any) => x.id), ['k1', 'c']); assert.ok(l[1].size < 100 && l[1].x + l[1].w <= 1080); Film.parse(f);
});
test('heard words align to the script and unclear speech lowers the score', () => { const h = ['you', 'have', 'sipping', 'now'].map((w, i) => ({ word: w, start: i, end: i + 0.8 })), a = align(['You', 'have', 'Sipic', 'now.'], h, 4); assert.equal(a.words.length, 4); assert.equal(a.words[3].start, 3); assert.ok(a.match < 1); assert.match(normalise('₹2 lakh', {}), /rupee/i); });
test('claims without evidence are flagged', () => { const p: any = st.load('demo'); p.facts = [{ fact: 'It exports PDF files', source: 'site' }]; const n = dir.scriptNotes(p, { beats: [{ id: 'b', role: 'feature', voiceover: 'It cuts costs by 90 percent', on_screen: '90% cheaper', evidence: 'cuts costs by 90 percent' }], target_seconds: 10 }); assert.ok(n.some((x) => x.level !== 'advice' && /evidence|support|fact|claim/i.test(x.message)), JSON.stringify(n)); });

test('the three Vercel settings files describe the same site', () => {
  const read = (d: string) => { const { buildCommand, outputDirectory, ...same } = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, '..', d, 'vercel.json'), 'utf8')); return { same, site: /SIPIC_URL=\S+/.exec(buildCommand)![0] }; };
  for (const d of ['app', 'cloud']) assert.deepEqual(read(d), read('.'));
});

test('every address of the full service is passed on by the public site, and its own pages are not', () => {
  const r = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, '..', 'vercel.json'), 'utf8')).routes.find((x: any) => /^https:/.test(x.dest ?? '')), on = new RegExp(r.src);
  for (const p of ['/connect', '/buy', '/bought', '/get/a.b', '/signin', '/signup', '/signout', '/reset', '/studio', '/studio/a-film', '/authorize', '/authorize/approve', '/token', '/register', '/revoke', '/mcp', '/api/p/a/upload', '/v/u/1/s/p/renders/final/a.mp4', '/.well-known/oauth-protected-resource/mcp', '/.well-known/oauth-authorization-server', '/sipic-plugin.zip']) assert.match(p, on);
  for (const p of ['/', '/privacy', '/terms', '/voices/a.mp3', '/connected', '/video.mp4']) assert.doesNotMatch(p, on);
});
const mt = await import('../app/match.ts');
const beat = (n: number, start: number, length: number, o: any = {}) => ({ n, start, end: start + length, length, subject: 'words', words: 'Quick brown foxes / Halvern', layout: 'centred', centre: [0.5, 0.5], box: [0.3, 0.4, 0.7, 0.6], fill: 0.05, camera: ['still'], zoom: 0, pan: [0, 0], angle: 0, soft: 0, motionShare: 0.9, change: 0.5, enters: 'grows', join: 'carried object', joinCarry: 0.8, ...o });
const video = (beats: any[], o: any = {}) => ({ beats, technical: { duration: beats.at(-1).end }, scenes: [{ text: [{ text: 'Headline', heightPct: 9, weight: 'medium' }] }], audio: { tempoBpm: 118 }, summary: { averageEmptySpace: 0.86, averageBrightness: 0.92, medianSceneSeconds: 2, palette: [{ hex: '#ffffff' }], motion: { activeShare: 0.5, eventsPerSecond: 0.7 }, ...o } });
const six = (len = 2, o: any = {}) => Array.from({ length: 6 }, (_, i) => beat(i + 1, i * len, len, i === 5 ? { ...o, join: 'end' } : o)), music = { audio: { music: { bpm: 118 } } }, shape = (id: string, o: any = {}) => ({ id, type: 'shape', kind: 'rect', w: 200, h: 100, fill: 'surface', ...o });
test('a film that does the same thing at the same pace scores full marks, a slower and flatter one does not pass', () => {
  const f = film(Array.from({ length: 6 }, (_, i) => S(`s${i}`, [shape('c')], { duration: 2 })), music), ref = video(six());
  assert.equal(mt.compareFilms(ref, video(six()), f).score, 100);
  const slow = mt.compareFilms(ref, video(Array.from({ length: 4 }, (_, i) => beat(i + 1, i * 3.7, 3.7, { join: 'cut', motionShare: 0.4, change: 0.2 }))), film(Array.from({ length: 4 }, (_, i) => S(`s${i}`, [shape('c')], { duration: 3.7 })), music));
  assert.ok(slow.score < 55, String(slow.score)); assert.ok(slow.beats.every((b) => b.length < 0.2)); assert.ok(slow.diffs.length >= 5); assert.ok(slow.diffs[0].lost >= slow.diffs[1].lost); assert.match(slow.diffs.map((d) => d.fix).join(' '), /morph/);
});
test('one unbroken move measured as two beats is read as one, but a cut inside it is not forgiven', () => {
  const ref = video([beat(1, 0, 3, { join: 'cut' }), beat(2, 3, 2, { join: 'end' })]), f = film([S('a', [shape('c')], { duration: 3 }), S('b', [shape('c')], { duration: 2 })], music), halves = (join: string) => video([beat(1, 0, 1.4, { join }), beat(2, 1.4, 1.6, { join: 'cut' }), beat(3, 3, 2, { join: 'end' })]), flow = mt.compareFilms(ref, halves('camera move'), f), cut = mt.compareFilms(ref, halves('cut'), f);
  assert.equal(flow.beats[0].length, 1); assert.deepEqual(flow.extra, []); assert.ok(flow.score > 90); assert.ok(cut.score < flow.score - 12, `${cut.score} against ${flow.score}`); assert.equal(cut.extra.length, 1);
});
test('a finishing touch counts by how much of the film uses it, not whether it appears once', () => {
  const ref = video(six()), one = film(Array.from({ length: 6 }, (_, i) => S(`s${i}`, [shape('c', i ? {} : { edge: { colors: ['accent'] } })], { duration: 2 })), music), all = film(one.scenes.map((s: any) => ({ ...s, layers: [shape('c', { edge: { colors: ['accent'] } })] })), music), e = [{ name: 'edge-light', beats: [1, 2, 3, 4, 5, 6] }], part = (f: any) => mt.compareFilms(ref, video(six()), f, { effects: e }).parts.find((p) => p.name === 'Finishing touches')!.score;
  assert.ok(part(one) < 0.25, String(part(one))); assert.equal(part(all), 1);
  const joined = film(one.scenes.map((s: any, i: number) => (i ? { ...s, transition: { type: 'morph', carry: [{ from: 'c', to: 'c' }] } } : s))); assert.ok(mt.useOf('shape-becomes-next', joined) > 0.8); assert.ok(mt.useOf('shape-becomes-next', one) === 0);
});
test('a beat plan must answer every beat with the same length, the same kind of join and new words', () => {
  const ref = six() as any[], row = (n: number, o: any = {}) => ({ ref: n, scene: `s${n}`, idea: 'A bar fills as the order moves', subject: 'object', layout: 'centred', camera: 'still', enters: 'grows', join: n === 6 ? 'end' : 'carried object', length: 2, ...o }), rows = ref.map((b) => row(b.n)), o = { words: ['Quick brown foxes', 'Halvern'], names: ['Halvern'] }, e = (r: any[], left: number[] = [], x: any = {}) => mt.planErrors(ref, r, left, { ...o, ...x }).errors.join(' ');
  assert.equal(e(rows), ''); assert.match(e(rows.slice(1)), /beat 1/); assert.match(e([row(1, { length: 3.7 }), ...rows.slice(1)]), /too long/); assert.match(e([row(1, { join: 'cut' }), ...rows.slice(1)]), /different kind of join/);
  assert.match(e([row(1, { words: 'Quick brown foxes run' }), ...rows.slice(1)]), /own words/); assert.match(e([row(1, { words: 'Better than Halvern' }), ...rows.slice(1)]), /own words/); assert.equal(e([row(1, { words: 'Orders, on time' }), ...rows.slice(1)]), '');
  assert.match(e(rows.slice(3), [1, 2, 3]), /left_out drops/); assert.equal(e(rows.slice(3), [1, 2, 3], { target: 6 }), ''); assert.match(mt.planErrors([{ ...ref[0], angle: 18 }] as any, [row(1, { join: 'end' })] as any, [], o).warnings.join(), /angle/);
});
test('every film speaks: short under music, free when asked, silent only when the user says so', () => {
  const p = (lead?: string) => ({ assets: [], reference: lead ? { lead } : undefined }) as any, l = [{ id: 't', type: 'text', text: 'x' }], long = 'one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty more', says = (q: any, f: any) => dir.filmNotes(q, f).filter((n) => /spoken words|no voice/.test(n.message)).map((n) => n.level), voiced = film([S('a', l, { voiceover: { text: long } })]), mute = film([S('a', l)]);
  for (const lead of ['music', 'voice', 'silent', undefined]) { assert.deepEqual(says(p(lead), mute), ['error'], String(lead)); assert.deepEqual(says(p(lead), film(mute.scenes, { audio: { voice: { provider: 'none' } } })), []); assert.deepEqual(says(p(lead), film([S('a', l, { voiceover: { text: 'Know before you go.' } })])), []); }
  assert.deepEqual(says(p('music'), voiced), ['error']); assert.deepEqual(says(p('voice'), voiced), []); assert.deepEqual(says(p('music'), film(voiced.scenes, { audio: { voice: { asked: true } } })), []); assert.deepEqual(says(p('music'), film([S('a', l, { duration: 30, voiceover: { text: long } })])), []);
});
test('presses, typing, cards and joins are heard on their own frame, and a written cue wins', async () => {
  const { foley, layered } = await import('../app/foley.ts'), cues = (sc: any[], o: any = {}) => foley(compile(film(sc, o)).film), of = (c: any[], t: string) => c.filter((x) => x.type === t);
  const a = S('a', [{ id: 'k', type: 'text', text: 'make a film', at: 0.5, enter: { type: 'type', duration: 0.6 } }, { id: 'h', type: 'cursor', x: 100, y: 100, clicks: [{ at: 'end-0.5' }] }, shape('c', { at: 1, enter: { type: 'pop' } })], { duration: 3 }), b = S('b', [shape('d')], { duration: 3, transition: { type: 'zoom', duration: 0.4 } });
  const c = cues([a, b]); assert.deepEqual(of(c, 'click').map((x) => x.at), [2.5]); assert.ok(of(c, 'click')[0].pan! < 0); assert.ok(of(c, 'type').length >= 8 && of(c, 'type').every((x) => x.at >= 0.5 && x.at < 1.12)); assert.deepEqual(of(c, 'pop').map((x) => x.at), [1.04]); assert.equal(of(c, 'whoosh').length, 1); assert.ok(Math.abs(of(c, 'whoosh')[0].at - 3.18) < 0.01);
  assert.equal(of(cues([{ ...a, sfx: [{ at: 2.45, type: 'tap' }] }, b]), 'click').length, 0);
  const four = [0.2, 0.3, 0.8, 0.5].map((e, i) => S(`s${i}`, [shape('x')], { duration: 4, energy: e })); assert.deepEqual(of(cues(four), 'drop').map((x) => x.at), [8]); assert.equal(of(cues(four.map((s: any, i) => (i === 1 ? { ...s, sfx: [{ at: 1, type: 'drop' }] } : s))), 'drop').length, 0);
  const d = layered([{ at: 8, type: 'drop', gain: -5 }]); assert.deepEqual(d.hush, [[7.58, 8]]); assert.deepEqual(d.cues.map((x) => x.type), ['riser', 'impact', 'click', 'shimmer']);
});
test('a film runs 40 to 60 seconds unless the user named a length, and a short reference goes round again', () => {
  const f = (n: number) => film([S('a', [shape('x')], { duration: n })]), says = (n: number, ask?: number, from?: string) => dir.lengthNotes({ assets: [], targetDuration: ask } as any, f(n), from).map((x) => x.level);
  assert.deepEqual(says(12), ['error']); assert.deepEqual(says(40), []); assert.deepEqual(says(60), []); assert.deepEqual(says(80), ['warning']); assert.deepEqual(says(12, 12), []); assert.deepEqual(says(20, 12), ['warning']); assert.deepEqual(says(12, undefined, 'main'), []);
  assert.deepEqual([mt.wantedLength(undefined, 8), mt.wantedLength(undefined, 52), mt.wantedLength(undefined, 200), mt.wantedLength(15, 200)], [40, 52, 60, 15]);
  const ref = six(), total = ref.reduce((x: number, b: any) => x + b.length, 0), long = mt.goRound(ref as any, 40); assert.equal(mt.goRound(ref as any, total), ref); assert.deepEqual(long.map((x: any) => x.n), long.map((_: any, i: number) => i + 1)); assert.ok(Math.abs(long.at(-1)!.end - 40) < 3); assert.equal(long.filter((x: any) => x.join === 'end').length, 1); assert.equal(long[6].length, ref[0].length);
});
test('a morph must name real layers, and the carried layer keeps no entrance or exit of its own', () => {
  const a = S('a', [shape('btn', { exit: { type: 'fade' } })]), b = (to: string) => S('b', [shape('card', { at: 0.5, enter: { type: 'rise' } })], { transition: { type: 'morph', carry: [{ from: 'btn', to }] } }), bad = (f: any) => dir.filmNotes({ assets: [] } as any, f).filter((n) => n.level === 'error' && /morph/.test(n.message)).length;
  assert.equal(bad(film([a, b('card')])), 0); assert.equal(bad(film([a, b('ghost')])), 1); const c = compile(film([a, b('card')])).film; assert.equal(c.scenes[0].layers[0].exit, undefined); assert.equal(c.scenes[1].layers[0].enter, undefined); assert.equal(c.scenes[1].layers[0].at, undefined);
});

test('the /sipic guides link to each other, name real tools, and their recipes are valid scenes', async () => {
  const d = path.join(import.meta.dirname, '../cloud/skill'), files = ['SKILL.md', ...fs.readdirSync(path.join(d, 'guides')).map((f) => `guides/${f}`), 'rules.md', 'formats/README.md', 'formats/new-format.md'], names = new Set([...(await import('../app/studio.ts')).tools.map((x) => x.name), 'get_upload_link']); let recipes = 0; const main = fs.readFileSync(path.join(d, 'SKILL.md'), 'utf8');
  for (const f of files) {
    const s = fs.readFileSync(path.join(d, f), 'utf8'); if (f !== 'SKILL.md') assert.ok(main.includes(`](${f})`), `SKILL.md does not link ${f}`);
    for (const [, to] of s.matchAll(/\]\(([^)]+\.md)\)/g)) assert.ok(fs.existsSync(path.join(d, path.dirname(f), to)), `${f} links to a missing ${to}`);
    for (const [, n] of s.matchAll(/`([a-z]+(?:_[a-z]+)+)`/g)) if (!['do_not_copy', 'accept_score'].includes(n)) assert.ok(names.has(n), `${f} names ${n}, which does not exist`);
    for (const [, j] of s.matchAll(/```json\n([\s\S]*?)```/g)) { recipes++; const v = film(JSON.parse(j), { audio: { voice: { provider: 'none' } } }), bad = dir.filmNotes({ assets: [] } as any, v).filter((n) => n.level === 'error'); assert.deepEqual(bad, [], `${f}: ${JSON.stringify(bad)}`); compile(v); }
  }
  assert.ok(recipes >= 8);
});
test('every format has a name, a listed page, a valid recipe and a clip, and both the guide and the plugin carry it', async () => {
  const { FORMATS_DIR, formats, seconds } = await import('../app/formats.ts'), { guide } = await import('../app/guide.ts'), { skillFiles } = await import('../cloud/plugin.ts'), site = path.join(import.meta.dirname, '../cloud/site/formats'), page = fs.readFileSync(path.join(FORMATS_DIR, 'README.md'), 'utf8'), all = formats(), packed = skillFiles().map(([n]) => n);
  assert.ok(all.length >= 16); assert.equal(new Set(all.map((f) => f.name)).size, all.length);
  for (const f of all) {
    for (const k of ['name', 'kind', 'about', 'say'] as const) assert.ok(f[k], `${f.id} has no ${k}`); assert.ok(page.includes(`[${f.name}](${f.id}.md)`), `${f.id} is not in the library page`);
    for (const h of ['**Use it for:**', '**How to recognise it:**', '## The beats', '**Look:**', '**Sound:**', '## If it comes out wrong', '## Tested recipe']) assert.ok(f.text.includes(h), `${f.id} has no ${h}`);
    const v = film(f.recipe!.scenes, { theme: f.recipe!.theme, audio: f.recipe!.audio, ...(f.recipe!.format ? { format: f.recipe!.format } : {}) }), assets = (f.recipe!.pictures ?? []).map((p) => ({ id: p.id, kind: 'image', w: p.width, h: p.height, role: p.role }));
    assert.deepEqual(dir.filmNotes({ assets } as any, v).filter((n: any) => n.level === 'error').map((n: any) => n.message), [], f.id); assert.ok(seconds(f.recipe!) <= 20, f.id);
    for (const x of ['mp4', 'jpg']) assert.ok(fs.existsSync(path.join(site, `${f.id}.${x}`)), `${f.id}.${x} is missing. Run node cloud/formats.ts clip ${f.id}`);
    assert.ok(guide('formats').includes(`- ${f.id}: `)); assert.ok(guide(undefined, f.id).includes(`# ${f.name}`)); assert.ok(packed.includes(`formats/${f.id}.md`));
  }
  assert.match(guide(undefined, 'no-such-format'), /There is no format/); assert.match(guide(undefined, 'rules'), /# The rules/); assert.ok(packed.includes('rules.md'));
});
const CAM = { position: [[0, [0, 1, 8]]] };
test('every ready object and light set-up is a valid scene, is in the guide, and own values win over a look', async () => {
  const { MODELS, LOOKS } = await import('../renderer/kit.ts'), g = (await import('../app/guide.ts')).guide('realism');
  for (const m of Object.keys(MODELS)) { film([S('a', [{ id: 'l', type: 'three', camera: CAM, objects: [{ id: 'o', model: m }] }])]); assert.ok(MODELS[m].parts({ c: '#888888', a: '#ffffff' } as any).length, m); assert.ok(g.includes(`- ${m}: `), m); }
  for (const k of Object.keys(LOOKS)) { film([S('a', [{ id: 'l', type: 'three', camera: CAM, look: k, objects: [{ id: 'o', geometry: 'sphere' }] }])]); assert.ok(g.includes(`- ${k}: `), k); }
  assert.throws(() => film([S('a', [{ id: 'l', type: 'three', camera: CAM, look: 'moonbase', objects: [{ id: 'o', geometry: 'sphere' }] }])])); assert.throws(() => film([S('a', [{ id: 'l', type: 'three', camera: CAM, objects: [{ id: 'o', model: 'spaceship' }] }])]));
});
test('3D shots count as real screens, moving light, edge light, soft focus and flights only when they are', () => {
  const E = dir.EFFECTS, L = (o: any) => film([S('a', [{ id: 'l', type: 'three', camera: CAM, objects: [{ id: 'o', model: 'laptop', ...o.object }], ...o.layer }])]), has = (n: string, o: any) => { const f = L(o); return Boolean(E[n].has(f.scenes[0].layers[0], f.scenes[0], f)); }, still = [[0, [0, 0, 8]]], far = [[0, [0, 0, 9]], [2, [0, 0, 3], 'smooth']];
  assert.ok(has('real-interface', { object: { material: { texture: 'shot' } } })); assert.ok(!has('real-interface', { object: {} }));
  assert.ok(has('fly-through', { layer: { camera: { position: far } } })); assert.ok(!has('fly-through', { layer: { camera: { position: still } } }));
  assert.ok(has('depth-of-field', { layer: { camera: { position: still, aperture: 2 } } })); assert.ok(!has('depth-of-field', { layer: { camera: { position: still, aperture: 0.2 } } }));
  assert.ok(has('edge-light', { layer: { lights: { rim: 3 } } })); assert.ok(!has('edge-light', { layer: { lights: { rim: 0.5 } } }));
  assert.ok(has('light-sweep', { layer: { lights: { spots: [{ position: [[0, [0, 3, 0]], [2, [5, 3, 0], 'smooth']] }] } } })); assert.ok(!has('light-sweep', { layer: { lights: { spots: [{ position: [[0, [0, 3, 0]]] }] } } }));
});
test('what blocks a film is listed before smaller notes', () => { const t = dir.fmt([{ level: 'advice', where: 'a', message: '1' }, { level: 'warning', where: 'b', message: '2' }, { level: 'error', where: 'c', message: '3' }]); assert.deepEqual(t.split('\n').map((x) => x.split(' ')[1]), ['ERROR', 'WARNING', 'ADVICE']); });

test('a product can form, open, change colour and name its parts, and a wrong part name is reported', async () => {
  const { filmText } = await import('../app/qa.ts'), three = (part: string) => [{ id: 'p', type: 'three', x: 0, y: 0, w: 1920, h: 1080, camera: { position: [[0, [0, 1, 8]]] }, objects: [{ id: 'shoe', model: 'shoe', form: [[0, 0], ['50%', 1, 'smooth']], apart: [['end-1', 0], ['end', 1, 'cubic-in-out']], material: { type: 'clay', color: '#ff0000', recolor: [['beat:2', '#0000ff', 0.5]] } }], labels: [{ text: 'Foam', sub: 'Soft', object: 'shoe', part, at: 'end-0.5' }] }];
  const c = compile(film([S('a', three('foam'))], { audio: { music: { mood: 'tech', bpm: 120 } } })), l: any = c.film.scenes[0].layers[0], o = l.objects[0];
  assert.deepEqual(c.warnings, []); assert.equal(o.form[1][0], 2); assert.equal(o.apart[0][0], 3); assert.equal(o.material.recolor[0][0], 1); assert.equal(l.labels[0].at, 3.5); assert.ok(filmText(c.film).some((x: any) => x.text === 'Foam. Soft'));
  assert.match(compile(film([S('a', three('engine'))])).warnings.join(), /no part "engine". It has: .*foam/);
});

const EDIT = { id: 'ed', type: 'editor', shots: [{ icon: 'speaker' }], clips: [{ at: 'end-3', track: 0, from: 0, to: 0.5, who: 'Cut', label: 'Hero' }, { at: 1, track: 4, from: 0, to: 0.4, who: 'Sound', cuts: 12, over: 0.6 }, { at: 1.5, track: 1, from: 0, to: 0.2, who: 'Product', shot: 0, on: [0.5, 0.5] }], play: 'end-1', open: [[0, 0], ['end-1', 0], ['end-0.5', 1]], children: [{ id: 'in', type: 'text', text: 'Inside', x: 960, y: 540, at: 'end-3' }] };
test('an editor builds a film inside itself', async () => {
  const { walk } = await import('../app/schema.ts'), { foley } = await import('../app/foley.ts'), c = compile(film([S('a', [EDIT])])).film, e = c.scenes[0].layers[0] as any;
  assert.equal(e.clips[0].at, 1); assert.equal(e.play, 3); assert.deepEqual(e.open.map((q: any) => q[0]), [0, 3, 3.5]); assert.equal(e.children[0].at, 1);
  const ids: string[] = []; walk(c.scenes[0].layers, (l: any) => ids.push(l.id)); assert.deepEqual(ids, ['ed', 'in'], 'the film inside is checked like any other');
  assert.throws(() => film([S('a', [{ ...EDIT, clips: [{ at: 0, track: 0, from: 0, to: 2 }] }])]), 'clips stay on the timeline');
  const s = foley(c); assert.ok(s.some((x) => x.type === 'click') && s.some((x) => x.type === 'pop')); assert.equal(s.filter((x) => x.type === 'tick').length, 12);
});
test('a cut in the middle of a spoken sentence is noticed', async () => {
  const { filmNotes } = await import('../app/director.ts'), two = (a: string, b: string) => film([{ ...S('a', [SCREEN]), voiceover: { text: a } }, { ...S('b', [SCREEN]), voiceover: { text: b } }]), hit = (a: string, b: string) => filmNotes({ assets: [], cuts: {} } as any, two(a, b)).some((x) => /spoken sentence/.test(x.message));
  assert.equal(hit('It opens the box and', 'shows every part.'), true); assert.equal(hit('It opens the box.', 'Every part shows.'), false);
});
const SCREEN = { id: 'app', type: 'ui', x: 960, y: 540, anchor: 'c', w: 440, tabs: { items: ['house', 'user'], active: 0 }, blocks: [{ kind: 'head', title: 'Today' }, { kind: 'figure', value: '$48.00', at: '25%' }, { kind: 'button', text: 'Send', press: 'end-1' }, { kind: 'row', cols: [[{ kind: 'text', text: 'Left' }], [{ kind: 'input', text: 'Hello', typeAt: '50%' }]] }] };
test('an app screen is a valid layer, its blocks follow time cues, and a wrong block is explained', async () => {
  const { filmText } = await import('../app/qa.ts'), c = compile(film([S('a', [SCREEN])])), b = (c.film.scenes[0].layers[0] as any).blocks;
  assert.deepEqual(c.warnings, []); assert.equal(b[1].at, 1); assert.equal(b[2].press, 3); assert.equal(b[3].cols[1][0].typeAt, 2); assert.ok(filmText(c.film).some((x: any) => x.text === 'Today'));
  for (const bad of [{ kind: 'hologram' }, { kind: 'figure' }, { kind: 'list', rows: [{ title: 'x', colour: 'red' }] }]) assert.throws(() => film([S('a', [{ ...SCREEN, blocks: [bad] }])]));
});
test('a word can open into a button and a layer can answer to beats or words', () => {
  const two = [{ id: 't', type: 'text', text: 'Just send it', chips: [{ word: 'send', at: 'vo:send', press: 'end-1', icon: 'send' }] }, { id: 'v', type: 'shape', kind: 'rect', w: 9, h: 9, react: { to: 'voice', scale: 0.04 } }, { id: 'b', type: 'shape', kind: 'rect', w: 9, h: 9, react: { to: 'beat', every: 2 } }];
  const c = compile(film([S('a', two, { voiceover: { text: 'just send it', offset: 0.5 } })], { audio: { music: { mood: 'tech', bpm: 120 } } }), { a: { file: '', duration: 1, words: [['just', 0], ['send', 0.3], ['it', 0.7]].map(([w, s]: any) => ({ word: w, start: s, end: s + 0.2 })) } } as any), [t, v, b] = c.film.scenes[0].layers as any[];
  assert.equal(t.chips[0].at, 0.8); assert.equal(t.chips[0].press, 3); assert.deepEqual(v.react.times, [0.5, 0.8, 1.2]); assert.deepEqual(b.react.times, [0, 1, 2, 3, 4]);
});
test("beat cues follow the user's own song, also when its tempo drifts and when it starts again", async () => {
  const { songBeat } = await import('../app/compile.ts'), song = { beats: [0.3, 0.8, 1.4, 2.1, 2.9], bpm: 100, duration: 3.5 };
  assert.equal(songBeat(song, 0, 0), 0.3); assert.equal(songBeat(song, 0, 2), 1.4); assert.equal(songBeat(song, 1, 0), 1.4); assert.ok(Math.abs(songBeat(song, 0, 0.5) - 0.55) < 1e-9); assert.ok(Math.abs(songBeat(song, 0, 5) - 3.8) < 1e-9);
  const c = compile(film([S('a', [{ id: 'l', type: 'text', text: 'x' }]), S('b', [{ id: 'm', type: 'text', text: 'x', at: 'beat:1' }])], { audio: { music: { source: 'asset', asset: 'song', mood: 'tech' } } }), undefined, { ...song, beats: Array.from({ length: 20 }, (_, i) => 0.25 + i * 0.6), duration: 12 });
  assert.ok(Math.abs((c.film.scenes[1].layers[0] as any).at - 1.05) < 1e-6, String((c.film.scenes[1].layers[0] as any).at));
});
test('a word starts where its sound starts, not where the model first noticed it', async () => {
  const { onSound } = await import('../voice-engine/sync.ts'), x = new Float32Array(32000); for (let i = 9600; i < 16000; i++) x[i] = Math.sin(i * 0.2) * 0.4;
  const [w] = onSound(x, [{ word: 'now', start: 0.75, end: 1 }]); assert.ok(Math.abs(w.start - 0.6) < 0.011, String(w.start)); assert.equal(onSound(x, [{ word: 'now', start: 0.6, end: 1 }])[0].end, 1);
});
test('the measured curves start and end where they should', async () => {
  const { ease } = await import('../app/easing.ts');
  for (const n of ['soft-land', 'snap-settle', 'whip-through', 'travel', 'accelerate', 'crash-out', 'pop-over']) { const f = ease(n as any); assert.ok(Math.abs(f(0)) < 1e-6 && Math.abs(f(1) - 1) < 1e-6, n); }
  assert.ok(ease('soft-land')(0.3) > 0.6); assert.ok(ease('accelerate')(0.5) < 0.4); assert.ok(Math.max(...Array.from({ length: 50 }, (_, i) => ease('pop-over')(i / 50))) > 1.01);
});
test('moves are compared one by one: same times score full, a late slow one is named with the fix', () => {
  const f = film(Array.from({ length: 6 }, (_, i) => S(`s${i}`, [shape('c')], { duration: 2 })), music), move = (start: number, duration = 0.4, curve = 'expo-out') => ({ start, end: start + duration, duration, strength: 1, curve }), all = [0, 1, 2, 3, 4, 5].map((i) => move(i * 2 + 0.3)), with_ = (events: any[]) => ({ ...video(six()), events }), part = (r: any) => r.parts.find((p: any) => p.name === 'Move by move');
  assert.equal(mt.compareFilms(with_(all), with_(all), f).score, 100);
  const late = mt.compareFilms(with_(all), with_(all.map((m, i) => (i === 2 ? move(4.6, 1.1, 'expo-in') : m))), f), d = late.diffs.find((x: any) => /reference beat 3/.test(x.where))!;
  assert.ok(late.score < 100); assert.ok(part(late).score < 1); assert.equal(d.scene, 's2'); assert.match(d.what, /0\.30s late, takes 1\.10s instead of 0\.40s/); assert.match(d.fix, /at 0\.30s in this scene, 0\.40s with ease expo-out/);
  assert.match(mt.compareFilms(with_(all), with_(all.filter((_, i) => i !== 4)), f).diffs.map((x: any) => x.what).join(), /Nothing in the film answers this move/);
});
