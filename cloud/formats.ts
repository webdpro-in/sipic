// Draws the recipes of the format library, to check them and to make the clips on the public site.
// node cloud/formats.ts look <format> [seconds ...]   a contact sheet in cache/formats
// node cloud/formats.ts clip [format ...]             finished clips in cloud/site/formats
import fs from 'node:fs';
import path from 'node:path';
import { CACHE, ROOT, runtime } from '../app/config.ts';
process.env.SIPIC_WORKSPACE = path.join(CACHE, 'formats');
const [, , mode, ...rest] = process.argv, { formatIds, readFormat } = await import('../app/formats.ts'), st = await import('../app/store.ts'), { tools } = await import('../app/studio.ts'), pl = await import('../renderer/pipeline.ts'), qa = await import('../app/qa.ts'), { run } = await import('../app/proc.ts'), { sheet } = await import('../app/images.ts');
/** The moment that shows a format best, as a part of its length, where the usual one falls on a join or a close-up. */
const POSTER: Record<string, number> = { 'built-live': 0.285, 'interface-tour': 0.93, 'desk-dive': 0.27, 'app-launch': 0.42 };
const OUT = path.join(ROOT, 'cloud/site/formats'), tool = (n: string) => tools.find((t) => t.name === n)!;
async function call(n: string, a: any) { let r: any = await tool(n).run(a); while (['running', 'queued'].includes(r.data?.state)) r = await tool('get_render_status').run({ project: a.project, job: r.data.job }); return r; }
export async function build(id: string) {
  const r = readFormat(id).recipe!, slug = `f-${id}`;
  if (!fs.existsSync(st.dirOf(slug))) st.create(`f ${id}`, { objective: 'format' } as any);
  const theme = r.theme, format = { width: 1920, height: 1080, fps: 30, ...r.format };
  await st.update(slug, (p) => { p.cuts[p.cut] = { film: { format, theme, scenes: [], audio: r.audio } as any, voice: {}, label: 'Main' }; });
  const pf = st.at(slug, 'pictures.json'), want = JSON.stringify([r.pictures, theme]), have = fs.existsSync(pf) ? fs.readFileSync(pf, 'utf8') : '';
  if (r.pictures?.length && want !== have) { const d = await call('draw_picture', { project: slug, pictures: r.pictures }); if (d.data?.state === 'failed') throw new Error(d.text); if (/ERROR/i.test(d.text)) console.log(d.text); fs.writeFileSync(pf, want); }
  await st.update(slug, (p) => { p.targetDuration = Math.max(3, r.scenes.reduce((n: number, x: any) => n + x.duration, 0)); }); // a recipe is the core of a film, not a whole one
  const m = await tool('create_motion_graphics').run({ project: slug, scenes: r.scenes, audio: r.audio }) as any; if (/ERROR/.test(m.text)) console.log(m.text);
  return slug;
}
if (mode === 'look') {
  const [id, ...t] = rest, slug = await build(id), p = st.load(slug), s = await pl.session(p, undefined, () => {}), fps = s.film.format.fps;
  const at = t.length ? t.map(Number) : Array.from({ length: 9 }, (_, i) => (s.film.duration * (i + 0.35)) / 9), dir = path.join(CACHE, 'formats', 'looks'); fs.mkdirSync(dir, { recursive: true });
  const r = await pl.stills(s, at.map((x) => x * fps), (f) => path.join(dir, `${id}-${f}.jpg`), { width: t.length === 1 ? 1600 : 760 }), { notes } = await qa.layoutCheck(s, path.join(dir, 'check')); await s.close();
  const out = path.join(dir, `${id}.jpg`); if (r.length === 1) fs.copyFileSync(r[0].file, out); else await sheet(r.map((x) => ({ file: x.file, label: `${(x.frame / fps).toFixed(1)}s` })), out, { cols: 3 });
  console.log(out); for (const n of notes) console.log(n.level, n.where, n.message);
} else if (mode === 'clip') {
  fs.mkdirSync(OUT, { recursive: true });
  for (const id of rest.length ? rest : formatIds()) {
    const slug = await build(id), r = await call('render_final_video', { project: slug }), f = st.load(slug).renders.find((x: any) => x.quality === 'final' && x.verified) as any;
    if (r.data?.state === 'failed' || !f) { console.log(id, 'FAILED', r.text); process.exitCode = 1; continue; }
    const src = st.at(slug, f.file), wide = (readFormat(id).recipe!.format?.width ?? 1920) > (readFormat(id).recipe!.format?.height ?? 1080), size = wide ? 'scale=960:-2' : 'scale=540:-2', ff = runtime().ffmpeg, len = st.film(st.load(slug)).film.scenes.reduce((n, s) => n + s.duration, 0);
    await run(ff, ['-y', '-v', 'error', '-i', src, '-vf', `${size}:flags=lanczos`, '-c:v', 'libx264', '-preset', 'veryslow', '-crf', '25', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', path.join(OUT, `${id}.mp4`)]);
    await run(ff, ['-y', '-v', 'error', '-ss', (len * (POSTER[id] ?? 0.62)).toFixed(2), '-i', src, '-frames:v', '1', '-vf', `${size}:flags=lanczos`, '-q:v', '4', path.join(OUT, `${id}.jpg`)]);
    console.log(id, `${len.toFixed(1)}s`, `${Math.round(fs.statSync(path.join(OUT, `${id}.mp4`)).size / 1024)} KB`);
  }
} else throw new Error('Say look or clip');
process.exit();
