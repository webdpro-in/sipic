// Local dashboard. Loopback only, random session token, no external requests.
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { build } from 'esbuild';
import { CACHE, ROOT, saveSettings, settings } from '../app/config.ts';
import { UserError, KINDS, checkUrl, kindOf } from '../app/security.ts';
import * as st from '../app/store.ts';
import * as jobs from '../app/jobs.ts';
import { buildProps, sendFile } from '../renderer/pipeline.ts';
import { mix } from '../app/audio.ts';
import { importAsset, setReference, tools } from '../app/studio.ts';

const TOKEN = crypto.randomBytes(24).toString('base64url'), OUT = path.join(CACHE, 'dashboard'), DEV = process.argv.includes('--rebuild');
async function ui() { fs.mkdirSync(OUT, { recursive: true }); await build({ entryPoints: { app: path.join(ROOT, 'local-dashboard/src/app.tsx') }, bundle: true, outdir: OUT, format: 'esm', target: 'es2022', jsx: 'automatic', minify: true, loader: { '.woff2': 'file', '.woff': 'file', '.svg': 'dataurl' }, define: { 'process.env.NODE_ENV': '"production"' }, assetNames: 'a/[name]-[hash]', publicPath: '/ui', logLevel: 'error' }); }
const read = (q: http.IncomingMessage, max = 2e6) => new Promise<any>((ok, no) => { let n = 0; const b: Buffer[] = []; q.on('data', (d) => { n += d.length; if (n > max) { no(new UserError('Request too large')); q.destroy(); } b.push(d); }); q.on('end', () => { try { ok(b.length ? JSON.parse(Buffer.concat(b).toString()) : {}); } catch { no(new UserError('Bad request')); } }); q.on('error', no); });
const HTML = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sipic</title><link rel="icon" href="/ui/mark.svg"><link rel="stylesheet" href="/ui/app.css"></head><body><div id="root"></div><script type="module" src="/ui/app.js"></script></body></html>`;
const CSP = "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob: data:; font-src 'self' data:; connect-src 'self' data: blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";

async function api(q: http.IncomingMessage, u: URL): Promise<any> {
  const [, , a, slug, what, arg] = u.pathname.split('/').map(decodeURIComponent), M = q.method;
  if (a === 'ping') return { ok: true };
  if (a === 'projects') return st.list().map((p) => { const x = st.load(p.slug), r = x.renders[0]; return { ...p, scenes: x.cuts[x.cut]?.film.scenes.length ?? 0, poster: r?.sheets?.[0] ?? null }; });
  if (a === 'settings') { if (M === 'POST') { const b = await read(q), n: any = {}; if (['assistant', 'local-only'].includes(b.privacy)) n.privacy = b.privacy; if (b.network) n.network = { ...settings().network, ...Object.fromEntries(Object.entries(b.network).filter(([k, v]) => ['websites', 'assetSearch', 'externalVoice'].includes(k) && typeof v === 'boolean')) }; saveSettings(n); } const { workspace, importRoots, privacy, network } = settings(); return { workspace, importRoots, privacy, network }; }
  if (a !== 'p' || !slug) throw new UserError('Not found');
  const p = st.load(slug);
  if (!what) return { ...p, versions: st.versions(slug), jobs: jobs.jobs(slug).slice(0, 12), folder: st.dirOf(slug) };
  if (what === 'jobs') return jobs.jobs(slug).slice(0, 12);
  if (what === 'reference') return st.readJson(st.at(slug, 'analysis', 'measurements.json')) ?? null;
  if (what === 'film') { const c = arg || p.cut, b = buildProps(p, c); return { film: b.film, warnings: b.warnings, icons: b.icons, captions: b.captions, voice: b.cut.voice, approved: b.cut.approved ?? [], assets: Object.fromEntries(b.used.map((x) => [x.id, { url: `/f/${slug}/${x.file}`, w: x.w, h: x.h, kind: x.kind, family: x.family, svg: x.kind === 'svg' ? fs.readFileSync(st.at(slug, x.file), 'utf8') : undefined }])) }; }
  if (what === 'mix' && M === 'POST') { const b = buildProps(p, arg || p.cut), m = await mix(p, b.film, b.cut.voice); return { url: `/f/${slug}/${path.relative(st.dirOf(slug), m.file)}`, report: m.report }; }
  if (what === 'run' && M === 'POST') { const allowed = ['create_video_preview', 'render_final_video', 'restore_version', 'select_cut', 'approve_scenes', 'cancel_job', 'export_project', 'generate_voiceover']; if (!allowed.includes(arg)) throw new UserError('Not available here'); const t = tools.find((x) => x.name === arg)!, b = { ...(await read(q)), project: slug }; if (arg === 'create_video_preview' || arg === 'render_final_video') { const j = jobs.start(slug, arg === 'render_final_video' ? 'final' : 'preview', { cut: b.cut }); return { text: 'Started', data: { job: j.id } }; } return t.run(b); }
  if (what === 'reveal' && M === 'POST') { const { spawn } = await import('node:child_process'); spawn('/usr/bin/open', ['-R', st.at(slug, String((await read(q)).file ?? 'project-report.md'))], { stdio: 'ignore' }); return { ok: true }; }
  if (what === 'link' && M === 'POST') { const url = String((await read(q)).url ?? ''); await checkUrl(url); return { job: jobs.start(slug, 'analyze', { url }).id }; }
  if (what === 'upload' && M === 'POST') {
    const name = path.basename(u.searchParams.get('name') ?? '').replace(/[^\p{L}\p{N}. _()-]/gu, '_'), as = u.searchParams.get('as'), kind = kindOf(name); if (!kind) throw new UserError(`${name} is not a supported file. Use ${Object.values(KINDS).flat().join(' ')}`);
    const tmp = path.join(CACHE, `up-${crypto.randomBytes(8).toString('hex')}${path.extname(name)}`), w = fs.createWriteStream(tmp); let n = 0;
    try { for await (const d of q) { n += d.length; if (n > 4e9) throw new UserError('Files over 4 GB are not supported'); if (!w.write(d)) await new Promise((r) => w.once('drain', r)); } await new Promise<void>((ok, no) => w.end((e: any) => (e ? no(e) : ok()))); if (as === 'reference') { if (kind !== 'video') throw new UserError('The reference must be a video'); await setReference(slug, tmp, name, {}, true); return { job: jobs.start(slug, 'analyze').id }; } const r: any = await importAsset(slug, tmp, { name, move: true }); return { asset: r.asset?.id ?? r.doc }; } finally { w.destroy(); fs.rmSync(tmp, { force: true }); }
  }
  throw new UserError('Not found');
}
const srv = http.createServer(async (q, r) => {
  const port = (srv.address() as any).port, u = new URL(q.url ?? '/', `http://127.0.0.1:${port}`), json = (c: number, d: any) => r.writeHead(c, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(d));
  r.setHeader('content-security-policy', CSP); r.setHeader('referrer-policy', 'no-referrer'); r.setHeader('x-content-type-options', 'nosniff');
  if (![`127.0.0.1:${port}`, `localhost:${port}`].includes(q.headers.host ?? '')) return void json(403, { error: 'Wrong host' });
  const ck = /(?:^|;\s*)sipic=([\w-]+)/.exec(q.headers.cookie ?? '')?.[1], tok = u.searchParams.get('t'), ok = (x?: string | string[] | null) => typeof x === 'string' && x.length === TOKEN.length && crypto.timingSafeEqual(Buffer.from(x), Buffer.from(TOKEN));
  if (u.pathname === '/' && ok(tok)) return void r.writeHead(302, { 'set-cookie': `sipic=${TOKEN}; HttpOnly; SameSite=Strict; Path=/`, location: '/' }).end();
  if (!ok(ck) && !ok(q.headers['x-sipic'])) return void r.writeHead(401, { 'content-type': 'text/html' }).end('<p style="font:16px system-ui;margin:3em">This session has expired. Ask Claude to open the Sipic dashboard, or run <code>npm run studio</code>.</p>');
  if (q.method !== 'GET' && q.method !== 'HEAD' && !q.headers['x-sipic-ui'] && !ok(q.headers['x-sipic'])) return void json(403, { error: 'Missing header' }); // custom header blocks cross-site forms
  try {
    if (u.pathname === '/') return void r.writeHead(200, { 'content-type': 'text/html', 'cache-control': 'no-store' }).end(HTML);
    if (u.pathname === '/ui/mark.svg') return sendFile(q, r, path.join(ROOT, 'local-dashboard/mark.svg'));
    if (u.pathname.startsWith('/ui/')) { const f = path.resolve(OUT, '.' + decodeURIComponent(u.pathname.slice(3))); if (!f.startsWith(OUT + path.sep)) return void r.writeHead(404).end(); return sendFile(q, r, f, { 'content-type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.css') ? 'text/css' : 'font/woff2', 'cache-control': 'no-cache' }); }
    if (u.pathname.startsWith('/f/')) { const [, , slug, ...rest] = u.pathname.split('/').map(decodeURIComponent), rel = rest.join('/'); if (rel.split('/').some((x) => x.startsWith('.')) || !(['image', 'svg', 'video', 'audio', 'font'].includes(kindOf(rel) ?? '') || /\.(vtt|srt)$/.test(rel))) return void r.writeHead(404).end(); return sendFile(q, r, st.at(slug, rel), { 'cache-control': 'private, max-age=60', ...(rel.endsWith('.svg') ? { 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox" } : {}) }); }
    if (u.pathname.startsWith('/api/')) return void json(200, await api(q, u));
    r.writeHead(404).end();
  } catch (e: any) { if (!(e instanceof UserError)) console.error(e); if (!r.headersSent) json(e instanceof UserError ? 400 : 500, { error: e.message }); }
});
if (DEV || !fs.existsSync(path.join(OUT, 'app.js')) || ['local-dashboard/src', 'renderer/src'].some((d) => fs.readdirSync(path.join(ROOT, d)).some((f) => fs.statSync(path.join(ROOT, d, f)).mtimeMs > fs.statSync(path.join(OUT, 'app.js')).mtimeMs))) await ui();
const listen = (port: number, tries = 10): Promise<number> => new Promise((ok, no) => { srv.once('error', (e: any) => (e.code === 'EADDRINUSE' && tries ? listen(port + 1, tries - 1).then(ok, no) : no(e))); srv.listen(port, '127.0.0.1', () => ok(port)); });
const port = await listen(settings().dashboardPort), info = process.env.SIPIC_DASHBOARD_INFO ?? path.join(CACHE, 'dashboard.json');
fs.writeFileSync(info, JSON.stringify({ port, token: TOKEN, pid: process.pid }), { mode: 0o600 });
if (process.argv.includes('--open')) (await import('node:child_process')).spawn('/usr/bin/open', [`http://127.0.0.1:${port}/?t=${TOKEN}`], { stdio: 'ignore' });
console.log(`Sipic dashboard: http://127.0.0.1:${port}/?t=${TOKEN}`);
for (const s of ['SIGINT', 'SIGTERM'] as const) process.on(s, () => { if (st.readJson<any>(info)?.pid === process.pid) fs.rmSync(info, { force: true }); process.exit(0); });
