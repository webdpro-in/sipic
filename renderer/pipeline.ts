import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { bundle } from '@remotion/bundler';
import { openBrowser, renderMedia, renderStill, selectComposition, ensureBrowser } from '@remotion/renderer';
import { CACHE, ROOT, runtime } from '../app/config.ts';
import { compile, songOf, type Compiled } from '../app/compile.ts';
import { walk } from '../app/schema.ts';
import { at, film as getCut, sha, type Project } from '../app/store.ts';
import { within } from '../app/security.ts';
import { run } from '../app/proc.ts';
import { transitionSpan } from './timing.ts';

const SRC = ['renderer/src', 'renderer/timing.ts', 'renderer/kit.ts', 'app/easing.ts', 'app/fonts.ts'];
function engineHash() {
  const h = crypto.createHash('sha256');
  const add = (p: string) => { const f = path.join(ROOT, p); if (fs.statSync(f).isDirectory()) fs.readdirSync(f).sort().forEach((x) => add(path.join(p, x))); else h.update(p).update(fs.readFileSync(f)); };
  SRC.forEach(add);
  return h.digest('hex').slice(0, 12);
}
export const ENGINE = engineHash();
export async function getBundle(log = (_: string) => {}) {
  const out = path.join(CACHE, `bundle-${ENGINE}`);
  if (fs.existsSync(path.join(out, 'ready'))) return out;
  log('Preparing the renderer');
  const tmp = `${out}.${process.pid}`;
  await bundle({ entryPoint: path.join(ROOT, 'renderer/src/index.tsx'), outDir: tmp, publicDir: null, onProgress: () => {}, rootDir: ROOT, webpackOverride: (c: any) => ({ ...c, cache: false }) } as any);
  fs.writeFileSync(path.join(tmp, 'ready'), '');
  if (fs.existsSync(path.join(out, 'ready'))) fs.rmSync(tmp, { recursive: true }); else { fs.rmSync(out, { recursive: true, force: true }); fs.renameSync(tmp, out); }
  for (const f of fs.readdirSync(CACHE)) if (/^bundle-[0-9a-f]{12}$/.test(f) && f !== path.basename(out) && Date.now() - fs.statSync(path.join(CACHE, f)).mtimeMs > 864e5) fs.rmSync(path.join(CACHE, f), { recursive: true, force: true });
  return out;
}
export const MIME: Record<string, string> = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.m4v': 'video/mp4', '.mov': 'video/quicktime', '.webm': 'video/webm', '.mkv': 'video/x-matroska', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.otf': 'font/otf', '.json': 'application/json', '.vtt': 'text/vtt', '.srt': 'text/plain' };
export function sendFile(req: http.IncomingMessage, res: http.ServerResponse, f: string, headers: Record<string, string> = {}) {
  let st: fs.Stats; try { st = fs.statSync(f); } catch { res.writeHead(404).end(); return; }
  if (!st.isFile()) { res.writeHead(404).end(); return; }
  const h: Record<string, any> = { 'content-type': MIME[path.extname(f).toLowerCase()] ?? 'application/octet-stream', 'accept-ranges': 'bytes', 'x-content-type-options': 'nosniff', ...headers };
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? '');
  if (m && (m[1] || m[2])) {
    const a = m[1] ? Number(m[1]) : Math.max(0, st.size - Number(m[2])), b = m[1] && m[2] ? Math.min(Number(m[2]), st.size - 1) : st.size - 1;
    if (a > b || a >= st.size) { res.writeHead(416, { 'content-range': `bytes */${st.size}` }).end(); return; }
    res.writeHead(206, { ...h, 'content-range': `bytes ${a}-${b}/${st.size}`, 'content-length': b - a + 1 });
    if (req.method === 'HEAD') res.end(); else fs.createReadStream(f, { start: a, end: b }).on('error', () => res.destroy()).pipe(res);
  } else { res.writeHead(200, { ...h, 'content-length': st.size }); if (req.method === 'HEAD') res.end(); else fs.createReadStream(f).on('error', () => res.destroy()).pipe(res); }
}
/** Serves only the listed assets, on loopback, behind a random path, for the life of one render. */
async function assetServer(files: Record<string, string>) {
  const key = crypto.randomBytes(18).toString('hex');
  const s = http.createServer((q, r) => { const m = /^\/([0-9a-f]+)\/([\w-]+)\.\w+$/.exec((q.url ?? '').split('?')[0]); if (!m || m[1] !== key || !files[m[2]]) { r.writeHead(404).end(); return; } sendFile(q, r, files[m[2]], { 'access-control-allow-origin': '*', 'cross-origin-resource-policy': 'cross-origin' }); });
  await new Promise<void>((ok) => s.listen(0, '127.0.0.1', ok));
  return { base: `http://127.0.0.1:${(s.address() as any).port}/${key}`, close: () => { s.closeAllConnections(); s.close(); } };
}
let ICONS: Record<string, string> | undefined;
export function iconList() { return fs.readdirSync(path.join(ROOT, 'node_modules/lucide-static/icons')).filter((f) => f.endsWith('.svg')).map((f) => f.slice(0, -4)); }
export function icon(name: string) {
  ICONS ??= {};
  if (!/^[a-z0-9-]+$/.test(name)) return undefined;
  if (!(name in ICONS)) { const f = path.join(ROOT, 'node_modules/lucide-static/icons', `${name}.svg`); if (!fs.existsSync(f)) return undefined; ICONS[name] = fs.readFileSync(f, 'utf8').replace(/<!--[\s\S]*?-->/g, '').replace(/^[\s\S]*?<svg[^>]*>|<\/svg>\s*$/g, '').trim(); }
  return ICONS[name];
}
export function captionsOf(film: Compiled, voice: any) {
  const out: { start: number; end: number; text: string }[] = [], max = film.format.width >= film.format.height ? 42 : 26;
  for (const s of film.scenes) {
    const v = voice[s.id]; if (!v?.words?.length) continue;
    const off = s.start + (s.voiceover?.offset ?? 0.3);
    let cur: any[] = [];
    const push = () => { if (cur.length) out.push({ start: off + cur[0].start, end: off + cur.at(-1).end + 0.12, text: cur.map((w) => w.word).join(' ') }); cur = []; };
    for (const w of v.words) { const len = cur.reduce((n, x) => n + x.word.length + 1, 0); if (cur.length && (len + w.word.length > max || /[.!?]$/.test(cur.at(-1).word) || (/[,;:]$/.test(cur.at(-1).word) && len > max * 0.55))) push(); cur.push(w); }
    push();
  }
  for (let i = 0; i + 1 < out.length; i++) out[i].end = Math.min(out[i].end, out[i + 1].start);
  return out;
}
export function buildProps(p: Project, cutName?: string) {
  const cut = getCut(p, cutName);
  const { film, warnings } = compile(cut.film, cut.voice, songOf(p, cut.film));
  const ids = new Set<string>(), icons: Record<string, string> = {};
  const use = (n: string) => { const s = icon(n); if (!s) throw new Error(`Unknown icon "${n}"`); icons[n] = s; }, see = (l: any) => { for (const k of [l.asset, ...(l.objects ?? []).flatMap((o: any) => [o.material?.texture, ...(o.material?.swap ?? []).map((q: any) => q[1])])]) if (k) ids.add(k); if (l.type === 'editor') for (const q of l.shots ?? []) { if (q.image) ids.add(q.image); if (q.icon) use(q.icon); } if (l.type === 'ui') { const dig = (v: any, name = '') => { if (Array.isArray(v)) v.forEach((x) => dig(x, name)); else if (v && typeof v === 'object') Object.entries(v).forEach(([n, x]) => dig(x, n)); else if (typeof v === 'string') { if (name === 'image') ids.add(v); else if (['icon', 'sendIcon', 'actions', 'tools'].includes(name)) use(v); } }; dig([l.blocks, l.sidebar]); (l.tabs?.items ?? []).forEach(use); if (JSON.stringify(l.blocks).includes('"input"')) use('arrow-up'); } for (const c of l.chips ?? []) { if (c.image) ids.add(c.image); if (c.icon) { const s = icon(c.icon); if (!s) throw new Error(`Unknown icon "${c.icon}" in layer ${l.id}`); icons[c.icon] = s; } } if (l.type === 'icon') { const s = icon(l.name); if (!s) throw new Error(`Unknown icon "${l.name}" in layer ${l.id}`); icons[l.name] = s; } };
  film.scenes.forEach((s) => walk(s.layers, see)); walk(film.overlays, see);
  p.assets.filter((a) => a.kind === 'font').forEach((a) => ids.add(a.id));
  const used = [...ids].map((id) => { const a = p.assets.find((x) => x.id === id); if (!a) throw new Error(`The film uses asset "${id}", which is not in the project`); const f = at(p.slug, a.file); if (!fs.existsSync(f)) throw new Error(`Asset file is missing: ${a.file}`); return a; });
  return { film, warnings, used, icons, captions: captionsOf(film, cut.voice), cut };
}
export type Session = Awaited<ReturnType<typeof session>>;
export async function session(p: Project, cutName: string | undefined, log: (s: string) => void) {
  await ensureBrowser({ onBrowserDownload: () => { log('Downloading the render browser'); return { version: null, onProgress: () => {} } as any; } } as any);
  const serveUrl = await getBundle(log);
  const b = buildProps(p, cutName);
  const srv = await assetServer(Object.fromEntries(b.used.map((a) => [a.id, at(p.slug, a.file)])));
  const chromiumOptions = { gl: (process.platform === 'darwin' ? 'angle' : 'swangle') as 'angle' | 'swangle' };
  const browser = await openBrowser('chrome', { chromiumOptions });
  const assets = Object.fromEntries(b.used.map((a) => [a.id, { url: `${srv.base}/${a.id}${path.extname(a.file)}`, w: a.w, h: a.h, kind: a.kind, family: a.family, svg: a.kind === 'svg' ? fs.readFileSync(at(p.slug, a.file), 'utf8') : undefined }]));
  const inputProps: any = { film: b.film, assets, icons: b.icons, captions: b.captions };
  const composition = await selectComposition({ serveUrl, id: 'film', inputProps, puppeteerInstance: browser, chromiumOptions, logLevel: 'error' });
  return { ...b, serveUrl, browser, chromiumOptions, inputProps, composition, close: async () => { srv.close(); await browser.close({ silent: true } as any).catch(() => {}); } };
}
export type ProbeItem = { q: string; flags: string; text: string; box: number[]; opacity: number; seen: number; color: string; size: number; weight: string; over: number; parts?: { box: number[]; color?: string }[] };
/** Render single frames. With probe, also report where every text layer really landed. */
export async function stills(s: Session, frames: number[], outFor: (f: number) => string, o: { width?: number; probe?: boolean } = {}) {
  const res: { frame: number; file: string; probe?: ProbeItem[] }[] = [], q = [...new Set(frames.map((f) => Math.min(s.film.frames - 1, Math.max(0, Math.round(f)))))];
  const scale = Math.min(1, (o.width ?? s.film.format.width) / s.film.format.width);
  const one = async () => {
    for (let f = q.shift(); f !== undefined; f = q.shift()) {
      let probe: ProbeItem[] | undefined; const file = outFor(f);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      const props = { ...s.inputProps, probe: !!o.probe }; // Remotion renders composition.props, not inputProps
      await renderStill({ composition: { ...s.composition, props }, serveUrl: s.serveUrl, output: file, frame: f, inputProps: props, imageFormat: file.endsWith('.png') ? 'png' : 'jpeg', ...(file.endsWith('.png') ? {} : { jpegQuality: 88 }), scale, puppeteerInstance: s.browser, chromiumOptions: s.chromiumOptions, logLevel: 'error', timeoutInMilliseconds: process.platform === 'darwin' ? 60000 : 180000, onBrowserLog: (l) => { if (l.text.startsWith('SIPIC_PROBE')) probe = JSON.parse(l.text.slice(11)).out; } });
      if (o.probe && !probe) throw new Error(`Frame ${f} could not be measured, so its layout was not checked`);
      res.push({ frame: f, file, probe });
    }
  };
  await Promise.all(Array.from({ length: process.platform !== 'darwin' && JSON.stringify(s.film.scenes).includes('"type":"three"') ? 2 : 4 }, one));
  return res.sort((a, b) => a.frame - b.frame);
}
type Chunk = { a: number; b: number; key: string; label: string; scenes: string[] };
/** Split the film at scene bodies and transitions. A chunk's key covers everything that can change its pixels and nothing else. */
export function chunks(s: { film: Compiled; used: Project['assets']; captions: any[] }, quality: string): Chunk[] {
  const { film, used, captions } = s, fps = film.format.fps, out: Chunk[] = [];
  const pix = (x: any) => ({ d: x.duration, bg: x.background, cam: x.camera, layers: x.layers });
  const refs = (ls: any[]) => { const r = new Set<string>(); walk(ls, (l) => [l.asset, ...(l.objects ?? []).flatMap((o: any) => [o.material?.texture, ...(o.material?.swap ?? []).map((q: any) => q[1])])].forEach((k) => k && r.add(used.find((a) => a.id === k)!.hash))); return [...r]; };
  film.scenes.forEach((sc, i) => {
    const t = i ? transitionSpan(sc, fps) : 0, parts = [];
    if (t) parts.push({ a: sc.startFrame, b: sc.startFrame + t, tr: true });
    if (sc.frames > t) parts.push({ a: sc.startFrame + t, b: sc.startFrame + sc.frames, tr: false });
    for (const q of parts) {
      const t0 = q.a / fps, t1 = q.b / fps, prev = q.tr ? film.scenes[i - 1] : null;
      const ov = film.overlays.filter((l) => (l.at ?? 0) < t1 && (l.until ?? Infinity) > t0);
      const caps = film.audio?.subtitles?.burn ? captions.filter((c) => c.start < t1 && c.end > t0).map((c) => [c.text, +(c.start - t0).toFixed(3), +(c.end - t0).toFixed(3)]) : [];
      const key = sha(JSON.stringify([ENGINE, quality, film.format, film.theme, pix(sc), q.a - sc.startFrame, q.b - q.a, prev && [pix(prev), sc.transition], ov.length ? [ov, q.a, film.duration] : 0, caps, caps.length ? film.audio?.subtitles : 0, refs([...sc.layers, ...(prev?.layers ?? []), ...ov]), used.filter((a) => a.kind === 'font').map((a) => a.hash)]));
      out.push({ a: q.a, b: q.b, key, label: q.tr ? `Transition into ${sc.title}` : sc.title, scenes: prev ? [prev.id, sc.id] : [sc.id] });
    }
  });
  return out;
}
export async function renderVideo(p: Project, s: Session, quality: 'preview' | 'final', on: (pr: number, step: string) => void) {
  const cs = chunks(s, quality), dir = at(p.slug, 'animations', 'chunks');
  fs.mkdirSync(dir, { recursive: true });
  const f = (c: Chunk) => path.join(dir, `${quality}-${c.key}.mp4`), todo = cs.filter((c) => !fs.existsSync(f(c))), total = todo.reduce((n, c) => n + c.b - c.a, 0) || 1;
  // Without a graphics chip one 3D frame already uses every core, so drawing several at once only slows it down.
  const slow = process.platform !== 'darwin', deep = (c: Chunk) => s.film.scenes.some((x) => c.scenes.includes(x.id) && JSON.stringify(x.layers).includes('"type":"three"'));
  const prog = new Map<string, number>(), minSide = Math.min(s.film.format.width, s.film.format.height), scale = quality === 'preview' ? Math.min(1, 540 / minSide) : 1;
  for (const c of todo) {
    const tmp = f(c).replace(/\.mp4$/, `.${process.pid}.tmp.mp4`);
    await renderMedia({
      composition: s.composition, serveUrl: s.serveUrl, inputProps: s.inputProps, codec: 'h264', outputLocation: tmp, frameRange: [c.a, c.b - 1], muted: true, scale, concurrency: Math.min(slow && deep(c) ? 1 : 7, os.availableParallelism()), puppeteerInstance: s.browser, chromiumOptions: s.chromiumOptions,
      imageFormat: quality === 'final' ? 'png' : 'jpeg', ...(quality === 'final' ? {} : { jpegQuality: 85 }), crf: quality === 'final' ? 10 : 21, x264Preset: quality === 'final' ? 'medium' : 'veryfast', pixelFormat: 'yuv420p', colorSpace: 'bt709', logLevel: 'error', timeoutInMilliseconds: slow ? 180000 : 60000, overwrite: true,
      onProgress: ({ renderedFrames }: any) => { prog.set(c.key, renderedFrames); on([...prog.values()].reduce((a, b) => a + b, 0) / total, `Rendering "${c.label}"`); },
    } as any);
    fs.renameSync(tmp, f(c)); prog.set(c.key, c.b - c.a);
  }
  return { files: cs.map(f), rendered: todo.map((c) => c.label), reused: cs.length - todo.length };
}
export async function assemble(files: string[], audio: string | undefined, out: string, quality: 'preview' | 'final', film: Compiled) {
  const { ffmpeg } = runtime(), list = `${out}.txt`, tmp = `${out}.tmp.mp4`;
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(list, files.map((f) => `file '${f.replace(/'/g, `'\\''`)}'`).join('\n'));
  const v = ['-c:v', 'libx264', '-preset', quality === 'final' ? 'slow' : 'veryfast', '-crf', quality === 'final' ? '16' : '23', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-r', String(film.format.fps), '-g', String(film.format.fps * 2), '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv'];
  const a = audio ? ['-map', '1:a', '-c:a', 'aac', '-b:a', quality === 'final' ? '320k' : '160k', '-ar', '48000'] : [];
  try { await run(ffmpeg, ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', list, ...(audio ? ['-i', audio] : []), '-map', '0:v', ...a, ...v, '-frames:v', String(film.frames), '-t', (film.frames / film.format.fps).toFixed(5), '-movflags', '+faststart', tmp]); fs.renameSync(tmp, out); }
  finally { fs.rmSync(list, { force: true }); fs.rmSync(tmp, { force: true }); }
}
