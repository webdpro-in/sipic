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
  for (const p of ['/connect', '/signin', '/signup', '/signout', '/reset', '/studio', '/studio/a-film', '/authorize', '/authorize/approve', '/token', '/register', '/revoke', '/mcp', '/api/p/a/upload', '/v/u/1/s/p/renders/final/a.mp4', '/.well-known/oauth-protected-resource/mcp', '/.well-known/oauth-authorization-server', '/sipic-plugin.zip']) assert.match(p, on);
  for (const p of ['/', '/privacy', '/terms', '/voices/a.mp3', '/connected', '/video.mp4']) assert.doesNotMatch(p, on);
});
test('a film is compared with its reference on what is measured and on its finishing touches', () => {
  const m = (h: number, w: string, o: any = {}) => ({ scenes: [{ text: [{ text: 'Headline', heightPct: h, weight: w }] }], audio: { tempoBpm: 118 }, summary: { averageEmptySpace: 0.86, averageBrightness: 0.92, medianSceneSeconds: 2.4, palette: [{ hex: '#ffffff' }], motion: { activeShare: 0.5, eventsPerSecond: 0.7 }, ...o } });
  const f = film([S('a', [{ id: 't', type: 'text', text: 'Light words', fill: { type: 'linear', stops: [['ink', 0], ['accent', 1]] } }, { id: 'c', type: 'shape', kind: 'rect', w: 200, h: 100, fill: 'surface', edge: { colors: ['accent'] } }])], { audio: { music: { bpm: 118 } } }), off = (x: any) => x.filter((q: any) => !q.ok).map((q: any) => q.name);
  assert.deepEqual(off(dir.matchReference(m(9, 'medium'), m(10, 'medium'), f, ['gradient-text', 'edge-light'])), []);
  assert.deepEqual(off(dir.matchReference(m(9, 'regular'), m(20, 'heavy', { averageEmptySpace: 0.4 }), f, ['soft-glow', 'gradient-text'])), ['Headline size', 'Headline weight', 'Empty space', 'soft glow']);
});
test('a film without a narrator is pointed out unless that was the wish', () => { const p = { assets: [] } as any, l = [{ id: 't', type: 'text', text: 'x' }], says = (f: any) => dir.filmNotes(p, f).some((n) => /no narrator/.test(n.message)); assert.ok(says(film([S('a', l)]))); assert.ok(!says(film([S('a', l, { voiceover: { text: 'Hello' } })]))); assert.ok(!says(film([S('a', l)], { audio: { voice: { provider: 'none' } } }))); });
