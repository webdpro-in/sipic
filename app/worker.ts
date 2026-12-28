// One job per process. Usage: worker.ts <project> <job id>
import fs from 'node:fs';
import path from 'node:path';
import { CACHE, ROOT, runtime } from './config.ts';
import { compile } from './compile.ts';
import * as jobs from './jobs.ts';
import * as st from './store.ts';
import { run } from './proc.ts';
import { sheet, size, palette } from './images.ts';
import { UserError } from './security.ts';

const [, , slug, id] = process.argv, job = jobs.get(slug, id), A = job.args;
let last = 0;
const on = (p: number, step: string) => { const n = Date.now(); if (n - last < 250 && p < 1) return; last = n; if (jobs.get(slug, id).state === 'cancelled') process.exit(0); jobs.patch(slug, id, { progress: Math.round(Math.min(1, p) * 100) / 100, step }); };
const rel = (f: string) => path.relative(st.dirOf(slug), f);
process.on('SIGTERM', () => process.exit(143));

/** Someone who waits or renders touches their file; a process number alone can belong to another program after a restart. */
const live = (f: string) => { try { const age = Date.now() - fs.statSync(f).mtimeMs; if (age > 120_000) return false; const pid = Number(/(\d+)$/.exec(fs.readFileSync(f, 'utf8'))?.[1]); if (pid) process.kill(pid, 0); return true; } catch (e: any) { return e.code === 'EPERM'; } };
const touch = (f: string) => { try { const n = new Date(); fs.utimesSync(f, n, n); } catch { /* gone */ } };
/** One render at a time across all projects: two at once are slower than one after the other. First come, first served; a few frames may pass ahead of films that joined up to two minutes earlier. */
async function exclusive<T>(f: () => Promise<T>): Promise<T> {
  const lock = path.join(CACHE, 'render.lock'), line = path.join(CACHE, 'render.queue'), me = String(process.pid), quick = ['stills', 'pictures'].includes(job.kind) ? 120_000 : 0, ticket = path.join(line, `${String(Date.now() - quick).padStart(15, '0')}-${me}`);
  fs.mkdirSync(line, { recursive: true }); fs.writeFileSync(ticket, me);
  const first = () => { for (const t of fs.readdirSync(line).sort()) { const q = path.join(line, t); if (q === ticket) return true; if (live(q)) return false; fs.rmSync(q, { force: true }); } return true; };
  const free = () => { fs.rmSync(ticket, { force: true }); try { if (fs.readFileSync(lock, 'utf8') === me) fs.rmSync(lock); } catch { /* gone */ } };
  process.on('exit', free);
  for (;;) {
    touch(ticket); if (first()) try { fs.writeFileSync(lock, me, { flag: 'wx' }); break; } catch { if (!live(lock)) fs.rmSync(lock, { force: true }); }
    on(0, 'Waiting for another render to finish'); await new Promise((r) => setTimeout(r, 400));
  }
  fs.rmSync(ticket, { force: true }); const beat = setInterval(() => touch(lock), 5000);
  try { return await f(); } finally { clearInterval(beat); free(); }
}
const srt = (c: { start: number; end: number; text: string }[], vtt = false) => { const t = (s: number) => { const ms = Math.round(s * 1000), p = (n: number, l = 2) => String(n).padStart(l, '0'); return `${p(Math.floor(ms / 36e5))}:${p(Math.floor(ms / 6e4) % 60)}:${p(Math.floor(ms / 1000) % 60)}${vtt ? '.' : ','}${p(ms % 1000, 3)}`; }; return (vtt ? 'WEBVTT\n\n' : '') + c.map((x, i) => `${i + 1}\n${t(x.start)} --> ${t(x.end)}\n${x.text}\n`).join('\n'); };

/** Measures a video into a folder. */
const measure = (src: string, out: string, note: (p: number, m: string) => void) => { const rt = runtime(); return run(rt.python, ['-I', path.join(ROOT, 'video-analysis/analyze.py'), src, out, rt.ffmpeg, rt.ffprobe, rt.vision], { onLine: (l) => { const m = /^@@([\d.]+) (.*)/.exec(l); if (m) note(Number(m[1]), m[2]); } }); };
const kinds: Record<string, () => Promise<any>> = {
  async analyze() {
    if (A.url) {
      const { fetchVideo } = await import('../asset-engine/video.ts'), { setReference } = await import('./studio.ts'), tmp = st.at(slug, 'reference', `.link-${id}`);
      try { const v = await fetchVideo(A.url, tmp, (m) => on(0.02, m)); await setReference(slug, v.file, v.name, { url: v.url, title: v.title, author: v.author, license: A.license }, true); } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
    }
    const p = st.load(slug), src = st.at(slug, p.reference!.file), out = st.at(slug, 'analysis');
    let speech: any = null, spErr = '';
    const sp = (async () => { try { const T = await import('../voice-engine/tts.ts'); const w = await T.transcribeFile(src); const t = w.map((x) => x.word).join(' '); const real = w.filter((x) => /[\p{L}\p{N}]/u.test(x.word) && !/^[[(♪]/.test(x.word)); speech = real.length > 3 && new Set(real.map((x) => x.word.toLowerCase())).size > 3 ? { language: T.heardLanguage, text: t, words: real.length, wordsPerMinute: Math.round(real.length / Math.max(0.05, real.reduce((a, x) => a + Math.max(0, x.end - x.start), 0) / 60)), timed: w } : null; } catch (e: any) { spErr = e.message; } });
    await Promise.all([measure(src, out, (q, s) => on(q * 0.95, s)), sp()]);
    const mfile = path.join(out, 'measurements.json'), m = st.readJson<any>(mfile)!;
    if (m.technical.audio && m.audio) { const { beatsOf } = await import('../voice-engine/sync.ts'), b = await beatsOf(src); if (b?.beats.length && b.clear > 1.5) { const cuts = m.scenes.slice(1).map((s: any) => s.start), on = cuts.filter((c: number) => b.beats.some((t) => Math.abs(t - c) < 0.09)).length; Object.assign(m.audio, { tempoBpm: b.bpm, tempoSteady: b.steady, beatTimes: b.beats, bar: b.bar, sceneChangesOnBeat: cuts.length ? +(on / cuts.length).toFixed(3) : null }); } }
    m.speech = speech; if (spErr && m.technical.audio) m.speechNote = spErr;
    if (speech) for (const s of m.scenes) { const w = speech.timed.filter((x: any) => x.start >= s.start - 0.05 && x.start < s.end); s.voiceover = w.map((x: any) => x.word).join(' ') || undefined; }
    // A narrator talks through most of a film. A few heard words are singing, a shout or a mishearing.
    m.lead = !m.technical.audio || (m.audio?.silentShare ?? 0) > 0.95 ? 'silent' : speech && speech.words >= 12 && speech.words / (m.technical.duration / 60) >= 55 ? 'voice' : 'music';
    st.writeJson(mfile, m);
    const { refWords } = await import('./match.ts');
    await st.update(slug, (q) => { Object.assign(q.reference!, { analysed: true, lead: m.lead, words: refWords(m).slice(0, 200) }); });
    return { scenes: m.summary.sceneCount, beats: m.beats.length, duration: m.technical.duration };
  },
  async website() {
    const { inspectSite } = await import('../asset-engine/website.ts');
    const dir = st.at(slug, 'product-assets', 'website'), r = await inspectSite(A.url, dir, { allowLocal: A.allow_local, pages: A.pages, log: on });
    const { cleanSvg } = await import('./security.ts'), recs: any[] = [];
    for (const f of r.files) { const svg = f.file.endsWith('.svg'); if (svg) { try { fs.writeFileSync(f.file, cleanSvg(fs.readFileSync(f.file, 'utf8'))); } catch { continue; } } const s = await size(f.file).catch(() => null); if (!s) continue; const read = !svg && /website-image/.test(f.role) && fs.existsSync(runtime().vision) ? JSON.parse((await run(runtime().vision, ['ocr', f.file]).catch(() => ({ out: '[]' }))).out)[0]?.lines ?? [] : []; recs.push({ ...(read.length ? { text: read.map((l: any) => l.text).join(' ').slice(0, 1500), lines: read.length } : {}), kind: svg ? 'svg' : 'image', file: rel(f.file), name: f.name, w: s.w, h: s.h, role: f.role, hash: await st.fileHash(f.file), palette: await palette(f.file).catch(() => []), source: { type: 'product website', url: r.url } }); }
    return st.update(slug, (p) => { p.product = { ...p.product, screensAsked: !!p.product?.website, website: { ...r, files: undefined } }; return { url: r.url, title: r.title, assets: recs.map((x) => st.addAsset(p, x).id) }; });
  },
  async voice() {
    const { narrate } = await import('../voice-engine/tts.ts'), { exactReady } = await import('../voice-engine/sync.ts'), p = st.load(slug), cut = A.cut ?? p.cut, c = st.film(p, cut), v = c.film.audio?.voice ?? {}, todo = c.film.scenes.filter((s) => s.voiceover?.text?.trim() && (!A.scenes?.length || A.scenes.includes(s.id))), made: any = {}; let n = 0;
    for (const s of todo) {
      on(n++ / todo.length, `Recording "${s.title}"`);
      const o = { voice: v.voice, provider: v.provider, speed: s.voiceover!.speed ?? v.speed, pronunciations: v.pronunciations }, key = st.sha(JSON.stringify([s.voiceover!.text, o, exactReady() ? 2 : 1])), f = st.at(slug, 'audio', 'voice', `${key}.wav`), meta = f.replace('.wav', '.json');
      let r = fs.existsSync(f) ? st.readJson<any>(meta) : undefined; if (!r) { r = await narrate(s.voiceover!.text, o, f); r.file = rel(f); st.writeJson(meta, r); } made[s.id] = r;
    }
    return st.update(slug, (q) => {
      const k = st.film(q, cut), longer: string[] = [], unclear: string[] = [];
      for (const [sid, r] of Object.entries<any>(made)) { const s = k.film.scenes.find((x) => x.id === sid); if (!s) continue; k.voice[sid] = { file: r.file, duration: r.duration, words: r.words, offset: s.voiceover?.offset ?? 0.3 }; if (r.match < 0.72) unclear.push(sid); const need = +((s.voiceover?.offset ?? 0.3) + r.duration + (A.tail ?? 0.45)).toFixed(2); if (need > s.duration && A.fit !== 'keep') { longer.push(`${sid}: ${s.duration}s to ${need}s`); s.duration = need; } }
      for (const sid of Object.keys(k.voice)) if (!k.film.scenes.find((s) => s.id === sid)?.voiceover?.text?.trim()) delete k.voice[sid];
      const ver = st.commit(q, 'Voiceover recorded', 'generate_voiceover', Object.keys(made));
      return { version: ver, scenes: Object.entries<any>(made).map(([sid, r]) => ({ scene: sid, seconds: r.duration, clarity: +r.match.toFixed(2) })), extended: longer, unclear, total: +k.film.scenes.reduce((a, s) => a + s.duration, 0).toFixed(2) };
    });
  },
  async stills() {
    return exclusive(async () => {
      const pl = await import('../renderer/pipeline.ts'), qa = await import('./qa.ts'), p = st.load(slug), s = await pl.session(p, A.cut, (m) => on(0.1, m));
      try {
        const fps = s.film.format.fps, dir = st.at(slug, 'renders', 'previews', 'frames', id); on(0.3, 'Rendering frames');
        const scenes = A.scenes?.length ? s.film.scenes.filter((x) => A.scenes.includes(x.id)) : s.film.scenes; if (!scenes.length) throw new UserError(`No such scene. Scenes: ${s.film.scenes.map((x) => x.id).join(', ')}`);
        let fr: { f: number; label: string }[];
        if (A.times?.length) fr = A.times.map((t: number) => { const b = A.scenes?.length === 1 ? scenes[0].start : 0; return { f: Math.round((t + b) * fps), label: `${(t + b).toFixed(2)}s` }; });
        else { const per = A.per_scene ?? (scenes.length === 1 ? 9 : scenes.length <= 3 ? 4 : scenes.length <= 6 ? 3 : 2); fr = scenes.flatMap((x) => Array.from({ length: per }, (_, i) => { const u = per === 1 ? 0.7 : 0.12 + (0.84 * i) / (per - 1), f = x.startFrame + Math.min(x.frames - 1, Math.round(x.frames * u)); return { f, label: `${x.id}  +${((f - x.startFrame) / fps).toFixed(1)}s  (${(f / fps).toFixed(1)}s)` }; })); }
        fr = fr.slice(0, 36); const big = fr.length <= 2, r = await pl.stills(s, fr.map((x) => x.f), (f) => path.join(dir, `f${String(f).padStart(6, '0')}.jpg`), { width: big ? 1600 : 900 });
        on(0.75, 'Checking layout'); const lay = A.check === false ? { notes: [] } : await qa.layoutCheck(s, path.join(dir, 'check'), scenes.map((x) => x.id));
        const sheets: string[] = []; if (big) sheets.push(...r.map((x) => rel(x.file))); else for (let i = 0; i < r.length; i += 12) { const f = path.join(dir, `sheet-${i / 12 + 1}.jpg`); await sheet(r.slice(i, i + 12).map((x) => ({ file: x.file, label: fr.find((q) => Math.min(s.film.frames - 1, q.f) === x.frame)?.label ?? '' })), f); sheets.push(rel(f)); }
        return { sheets, notes: lay.notes, warnings: s.warnings };
      } finally { await s.close(); }
    });
  },
  /** Stills drawn with the film's own layers and kept as assets, for screens and labels on 3D objects. */
  async pictures() {
    return exclusive(async () => {
      const pl = await import('../renderer/pipeline.ts'), { importAsset } = await import('./studio.ts'), qa = await import('./qa.ts'), assets: any[] = [], notes: any[] = [];
      for (const [i, q] of A.films.entries()) {
        on(0.1 + (0.8 * i) / A.films.length, `Drawing "${q.id}"`); const p = st.load(slug), s = await pl.session({ ...p, cut: 'main', cuts: { main: { film: q.film, voice: {}, label: q.id } as any } }, 'main', (m) => on(0.1, m));
        try {
          const f = path.join(CACHE, `picture-${process.pid}-${i}.png`), last = s.film.frames - 1; await pl.stills(s, [last], () => f); notes.push(...(await qa.layoutCheck(s, path.join(CACHE, `picture-${process.pid}`), ['picture'])).notes.filter((n: any) => !(q.clear && /low contrast/.test(n.message))).map((n: any) => ({ ...n, where: `picture ${q.id}` })));
          const hash = await st.fileHash(f); // the same drawing again keeps its name; a new one takes the name over
          await st.update(slug, (w) => { const same = w.assets.find((x) => x.hash === hash && x.source?.type === 'drawn picture'), old = w.assets.find((x) => x.id === q.id && x !== same && x.source?.type === 'drawn picture'); if (old) old.id = `${q.id}-old-${old.hash.slice(0, 6)}`; if (same) same.id = q.id; });
          try { const r: any = await importAsset(slug, f, { name: `${q.id}.png`, id: q.id, role: q.role ?? 'illustration', description: q.description ?? 'Drawn for this film', source: { type: 'drawn picture', license: 'Original work' } }); assets.push(r.asset); } finally { fs.rmSync(f, { force: true }); }
        } finally { await s.close(); }
      }
      fs.rmSync(path.join(CACHE, `picture-${process.pid}`), { recursive: true, force: true }); return { assets, notes };
    });
  },
  async compare() {
    const { compareFilms, filmKey, PASS, ROUNDS, wantedLength } = await import('./match.ts'), out = st.at(slug, 'analysis', 'film'), file = st.at(slug, A.file), rf = st.at(slug, 'analysis', 'measurements.json');
    if (!st.readJson<any>(rf)?.beats?.[0]?.finish) await kinds.analyze(); // measured before beats or their look were
    const p = st.load(slug), cut = A.cut ?? p.cut, ref = st.readJson<any>(rf)!;
    fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true }); await measure(file, out, (q) => on(q * 0.85, 'Measuring this film'));
    const mine = st.readJson<any>(path.join(out, 'measurements.json'))!; on(0.9, 'Comparing beat by beat');
    const c = st.film(p, cut), rep = compareFilms(ref, mine, c.film, { effects: p.reference!.profile?.effects, leftOut: p.beatPlan?.left_out, seconds: wantedLength(p.targetDuration, ref.beats.reduce((x: number, b: any) => x + b.length, 0)) });
    const fr = (d: string, k: number) => path.join(d, 'frames', `f${String(k).padStart(6, '0')}.jpg`), rd = st.at(slug, 'analysis'), sheets: string[] = [], cells: { file: string; label: string }[] = [];
    for (const b of rep.beats) { const a = ref.beats.find((x: any) => x.n === b.ref), m = b.film && mine.beats.find((x: any) => x.n === b.film); cells.push({ file: fr(rd, a.key), label: `reference ${a.n}  ${a.start.toFixed(1)}s  ${a.length.toFixed(1)}s` }, { file: m ? fr(out, m.key) : fr(rd, a.key), label: m ? `film ${m.n}  ${m.start.toFixed(1)}s  ${m.length.toFixed(1)}s  = ${Math.round(b.score * 100)}%` : 'film: NOTHING ANSWERS THIS BEAT' }); }
    const ok = cells.filter((x) => fs.existsSync(x.file)); for (let i = 0; i < ok.length; i += 20) { const f = path.join(out, `pairs-${i / 20 + 1}.jpg`); await sheet(ok.slice(i, i + 20), f, { cols: 4 }); sheets.push(rel(f)); }
    const mf = st.at(slug, 'analysis', 'match.json'), all = st.readJson<any>(mf) ?? {}, old = all[cut], key = filmKey(c), history = [...(old?.history ?? []).filter((h: any) => h.version !== A.version), { version: A.version, score: rep.score }].slice(-12), fresh = !old || A.more_rounds, round = fresh ? 1 : old.key === key ? old.round : old.round + 1;
    // The preview must show the film as it is now, or the score would belong to an older one.
    const current = A.version === p.version || A.key === key;
    all[cut] = { key: current ? key : 'stale', version: A.version, score: rep.score, round, history, diffs: rep.diffs.slice(0, 5) }; st.writeJson(mf, all); st.writeJson(st.at(slug, 'analysis', 'film', 'report.json'), rep);
    return { ...rep, diffs: rep.diffs.slice(0, 5), pass: rep.score >= PASS, needed: PASS, round, rounds: ROUNDS, history, current, sheets, version: A.version };
  },
  preview: () => render('preview'), final: () => render('final'),
};
/** A film with a reference is finished only when it comes close enough to it, or when the user says it is good as it is. */
async function gate() {
  const p = st.load(slug), cut = A.cut ?? p.cut, c = st.film(p, cut); if (!p.reference?.analysed || c.from || A.accept_score) return;
  const { filmKey, PASS } = await import('./match.ts'), m = st.readJson<any>(st.at(slug, 'analysis', 'match.json'))?.[cut];
  if (!m || m.key !== filmKey(c)) return { blocked: true, notes: [], message: `The final render was not started: this version has not been compared with the reference${m ? ' since its last change' : ''}. Run create_video_preview, then compare_with_reference.` };
  if (m.score < PASS) return { blocked: true, score: m.score, notes: m.diffs.map((d: any) => ({ level: 'error', where: d.where, message: `${d.what} ${d.fix}` })), message: `The final render was not started: the film matches the reference ${m.score}%, and ${PASS}% is needed. Fix the differences below (round ${m.round} of 3 is done), or tell the user the score and ask if they accept it. Only if they say yes, call render_final_video with accept_score true.` };
}
async function render(quality: 'preview' | 'final') {
  { const c = st.film(st.load(slug), A.cut); if (c.film.audio?.voice?.provider !== 'none' && c.film.scenes.some((s) => s.voiceover?.text?.trim() && !c.voice[s.id])) await kinds.voice(); } // a written line is always recorded
  if (quality === 'final') { const stop = await gate(); if (stop) return stop; }
  return exclusive(async () => {
    const pl = await import('../renderer/pipeline.ts'), qa = await import('./qa.ts'), au = await import('./audio.ts'), p = st.load(slug), cut = A.cut ?? p.cut, t0 = Date.now(), s = await pl.session(p, cut, (m) => on(0.02, m));
    try {
      if (!s.film.scenes.length) throw new UserError('This cut has no scenes yet');
      const missing = s.film.scenes.filter((x) => x.voiceover?.text?.trim() && !s.cut.voice[x.id]).map((x) => x.id);
      on(0.03, 'Checking layout and spelling');
      const dir = st.at(slug, 'renders', 'previews', 'frames', id), [pre, lay] = await Promise.all([qa.preflight(p, s), qa.layoutCheck(s, dir)]), notes = [...pre, ...lay.notes];
      if (missing.length) notes.push({ level: 'error', where: 'voiceover', message: `Not recorded yet for: ${missing.join(', ')}. Run generate_voiceover.` });
      const errs = notes.filter((n) => n.level === 'error');
      if (quality === 'final' && errs.length && !A.force) return { blocked: true, notes, message: 'The final render was not started because these problems would be visible or audible in the film.' };
      const [mx, v] = await Promise.all([au.mix(p, s.film, s.cut.voice), pl.renderVideo(p, s, quality, (x, m) => on(0.08 + x * 0.8, m))]);
      on(0.9, 'Encoding');
      const base = `${slug}-${cut}-v${p.version}`, out = quality === 'final' ? st.at(slug, 'renders', 'final', `${base}.mp4`) : st.at(slug, 'renders', 'previews', `${base}.mp4`);
      await pl.assemble(v.files, mx.file, out, quality, s.film);
      on(0.95, 'Verifying the finished file');
      const k = quality === 'preview' ? Math.min(1, 540 / Math.min(s.film.format.width, s.film.format.height)) : 1, dim = await run(runtime().ffprobe, ['-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', out]).then((r) => r.out.trim().split(',').map(Number));
      const near = (a: number, b: number) => (Math.abs(a - b) <= 2 ? a : b), w = near(dim[0], Math.round(s.film.format.width * k)), h = near(dim[1], Math.round(s.film.format.height * k));
      const file = await qa.verifyFile(out, { width: quality === 'final' ? s.film.format.width : w, height: quality === 'final' ? s.film.format.height : h, fps: s.film.format.fps, frames: s.film.frames, audio: true, loudness: s.film.audio?.loudness, quality });
      const fd = path.join(dir, 'final'); fs.mkdirSync(fd, { recursive: true });
      const pick = s.film.scenes.flatMap((x) => (s.film.scenes.length > 9 ? [0.72] : [0.3, 0.75]).map((u) => ({ t: x.start + x.duration * u, l: `${x.id}  ${(x.start + x.duration * u).toFixed(1)}s` }))).slice(0, 24);
      await Promise.all(pick.map((q, i) => run(runtime().ffmpeg, ['-y', '-v', 'error', '-ss', (Math.max(0, Math.round(q.t * s.film.format.fps) - 0.5) / s.film.format.fps).toFixed(4), '-i', out, '-frames:v', '1', '-vf', 'format=rgb24', path.join(fd, `${i}.png`)]))); // taken from the encoded file, not the renderer; PNG keeps the colours exact, half a frame early so rounding can never land on the next picture
      const look = await qa.matchesDesign(s, pick.map((q, i) => ({ f: Math.round(q.t * s.film.format.fps), file: path.join(fd, `${i}.png`) })), path.join(dir, 'design')); file.checks.push(look); file.ok &&= look.ok; notes.push(...await qa.pace(s, out));
      const sheets: string[] = []; for (let i = 0; i < pick.length; i += 12) { const f = path.join(dir, `sheet-${i / 12 + 1}.jpg`); await sheet(pick.slice(i, i + 12).map((q, j) => ({ file: path.join(fd, `${i + j}.png`), label: q.l })), f); sheets.push(rel(f)); }
      let subs: string[] = []; if (s.captions.length) { subs = ['srt', 'vtt'].map((e) => out.replace(/\.mp4$/, `.${e}`)); fs.writeFileSync(subs[0], srt(s.captions)); fs.writeFileSync(subs[1], srt(s.captions, true)); }
      const { filmKey } = await import('./match.ts'), rec = { id, quality, cut, key: filmKey(s.cut), version: p.version, file: rel(out), subtitles: subs.map(rel), created: new Date().toISOString(), seconds: s.film.duration, format: s.film.format, bytes: fs.statSync(out).size, verified: file.ok, checks: file.checks, notes, audio: mx.report, rendered: v.rendered, reused: v.reused, tookSeconds: Math.round((Date.now() - t0) / 1000), sheets };
      await st.update(slug, (q) => { q.renders = [rec, ...q.renders.filter((r) => r.file !== rec.file)].slice(0, 60); });
      (await import('./report.ts')).writeReport(slug);
      if (!file.ok) throw Object.assign(new Error(`The file was rendered but failed verification: ${file.checks.filter((c) => !c.ok).map((c) => `${c.name} (${c.detail})`).join('; ')}`), { result: rec });
      return rec;
    } finally { await s.close(); }
  });
}
void compile;
try {
  jobs.patch(slug, id, { state: 'running', pid: process.pid });
  const result = await kinds[job.kind]();
  jobs.patch(slug, id, { state: 'done', progress: 1, step: 'Done', result, finished: new Date().toISOString() });
  process.exit(0);
} catch (e: any) {
  console.error(e);
  jobs.patch(slug, id, { state: 'failed', step: 'Failed', error: String(e?.message ?? e).slice(0, 2000), result: e?.result, finished: new Date().toISOString() });
  process.exit(1);
}
