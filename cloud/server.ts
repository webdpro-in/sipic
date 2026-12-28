// Sipic on the web: the public site, accounts, each account's films, and the address Claude connects to.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { rateLimit, ipKeyGenerator } from 'express-rate-limit';
import { mcpAuthRouter } from '@modelcontextprotocol/sdk/server/auth/router.js';
import { requireBearerAuth } from '@modelcontextprotocol/sdk/server/auth/middleware/bearerAuth.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { CACHE, ROOT, tenant, type Tenant } from '../app/config.ts';
import * as jobs from '../app/jobs.ts';
import { KINDS, UserError, checkUrl, kindOf } from '../app/security.ts';
import * as st from '../app/store.ts';
import { importAsset, setReference } from '../app/studio.ts';
import { createServer } from '../mcp-server/server.ts';
import { DATA, GUESTS, all, checkPassword, db, hash, hashPassword, idleGuests, isGuest, newGuest, newSession, now, one, run, sessionUser, signed, sweep, workspace, type User, newKey, keysOf, dropKey, KEYS_EACH } from './db.ts';
import { approve, connections, provider } from './oauth.ts';
import * as page from './pages.ts';
import { pluginZip } from './plugin.ts';
import { PAY, PRICE, bought, buy, paid } from './pay.ts';
import { cloudInstructions, cloudTools, doorOpen, link, linkOk, publish } from './tools.ts';

if (process.env.SIPIC_CLOUD !== '1') throw new Error('Start the hosted service with SIPIC_CLOUD=1');
const BASE = (process.env.SIPIC_URL ?? 'http://localhost:8080').replace(/\/$/, ''), PORT = Number(process.env.PORT ?? 8080), SECURE = BASE.startsWith('https:'), OPEN = process.env.SIPIC_SIGNUP === 'open';
const LIMIT = { films: Number(process.env.SIPIC_FILMS_PER_MONTH ?? 10), gb: Number(process.env.SIPIC_GB_PER_ACCOUNT ?? 3), projects: 40, atOnce: 2, file: 500e6, everyone: Number(process.env.SIPIC_JOBS_AT_ONCE ?? 3), perDay: Number(process.env.SIPIC_FILMS_PER_DAY ?? 40), spare: 2e9 };
const COOKIE = SECURE ? '__Host-sipic' : 'sipic', SITE = path.join(ROOT, 'cloud/site'), tmp = path.join(DATA, 'tmp');
fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true }); fs.mkdirSync(CACHE, { recursive: true });

const cookie = (q: Request) => new RegExp(`(?:^|;\\s*)${COOKIE}=([\\w-]+)`).exec(q.headers.cookie ?? '')?.[1];
const app = express(); app.disable('x-powered-by'); app.set('trust proxy', Number(process.env.SIPIC_PROXIES ?? 1));
const csp = (extra = '') => `default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:; media-src 'self'; connect-src 'self'; form-action 'self'${extra}; frame-ancestors 'none'; base-uri 'none'`;
app.use((q, r, next) => {
  r.set({ 'content-security-policy': csp(), 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin', 'permissions-policy': 'camera=(), microphone=(), geolocation=()', ...(SECURE ? { 'strict-transport-security': 'max-age=31536000' } : {}) });
  if (q.path === '/authorize') r.set({ 'content-security-policy': csp(' https://claude.ai https://claude.com https://chatgpt.com https://vscode.dev https://insiders.vscode.dev https://www.cursor.com cursor: http://localhost:* http://127.0.0.1:*'), 'referrer-policy': 'same-origin' });
  next();
});
/** Forms and page actions must come from our own pages. A browser may hide the origin as "null"; then its own same-origin mark decides, which a page cannot fake. */
const own = (q: Request, r: Response, next: NextFunction) => { const o = q.headers.origin, from = q.headers['sec-fetch-site']; if (o === 'null' ? from !== 'same-origin' : o ? o !== BASE : from && from !== 'same-origin') { r.status(403).send(page.message('That request did not come from this site', 'Go back and try again.')); return; } next(); };
const limiter = (max: number, minutes: number, key?: (q: Request) => string) => rateLimit({ windowMs: minutes * 60e3, limit: max, standardHeaders: true, legacyHeaders: false, keyGenerator: key ?? ((q) => ipKeyGenerator(q.ip ?? '')), handler: (_q, r) => void r.status(429).send(page.message('Too many tries', 'Wait a few minutes, then try again.')) });
const me = (q: Request) => sessionUser(cookie(q)), safeNext = (s: unknown) => (typeof s === 'string' && /^\/(?![/\\])[^\s\\]*$/.test(s) ? s : '/studio');
const form = express.urlencoded({ extended: false, limit: '40kb' });
const signIn = (r: Response, u: string, next: string) => { r.cookie(COOKIE, newSession(u), { httpOnly: true, secure: SECURE, sameSite: 'lax', path: '/', maxAge: 30 * 864e5 }); r.redirect(303, next); };

/* ---------- public pages ---------- */
const html = (f: (q: Request) => string) => (q: Request, r: Response) => { r.set('cache-control', 'no-cache').send(f(q)); };
app.get('/', html((q) => page.home(BASE, me(q))));  app.get('/privacy', html((q) => page.privacy(me(q), LIMIT))); app.get('/terms', html((q) => page.terms(me(q)))); app.get('/service', html((q) => page.service(BASE, me(q))));
const TICKET = SECURE ? '__Host-sipic-buy' : 'sipic-buy', held = (q: Request) => new RegExp(`(?:^|;\\s*)${TICKET}=([\\w-]+\\.[\\w-]+)`).exec(q.headers.cookie ?? '')?.[1];
const hold = (r: Response, t: string) => r.cookie(TICKET, t, { httpOnly: true, secure: SECURE, sameSite: 'lax', path: '/', maxAge: 365 * 864e5 });
app.get('/connect', limiter(120, 10), async (q, r) => {
  const t = PAY ? held(q) : undefined, ok = !!t && await paid(t);
  if (PAY) r.set('content-security-policy', csp(' https://rzp.io https://*.razorpay.com')); r.set('cache-control', 'no-store').send(page.connect(BASE, me(q), PAY ? { price: PRICE, get: ok ? `${BASE}/get/${t}` : undefined, back: q.query.pay === 'no' } : undefined));
});
app.post('/buy', form, own, limiter(10, 15), async (q, r) => {
  if (!PAY || await paid(held(q))) return void r.redirect(303, '/connect');
  try { const b = await buy(BASE); hold(r, b.ticket); r.redirect(303, b.url); } catch (e: any) { console.error('payment page', e.message); r.status(502).send(page.message('The payment page did not open', 'Nothing was charged. Try again in a minute.')); }
});
app.get('/bought', limiter(30, 15), (q, r) => { const t = bought(q.query); if (t) hold(r, t); r.redirect(303, t ? '/connect#get' : '/connect?pay=no'); });
/** The buyer's own link: opens on any computer. */
app.get('/get/:ticket', limiter(30, 15), async (q, r) => { if (!await paid(q.params.ticket)) return void r.status(404).send(page.message('This link does not work', 'Check that you copied all of it.')); hold(r, String(q.params.ticket)); r.redirect(303, '/connect#get'); });
app.get('/sipic-plugin.zip', async (q, r) => { if (PAY && !await paid(held(q))) return void r.redirect(303, '/connect'); r.set({ 'content-type': 'application/zip', 'content-disposition': 'attachment; filename="sipic.zip"', 'cache-control': 'no-cache' }).send(pluginZip(BASE)); });
app.get('/healthz', (_q, r) => { one('SELECT 1'); r.json({ ok: true }); });
app.get('/robots.txt', (_q, r) => { r.type('text').send('User-agent: *\nDisallow: /studio\nDisallow: /v/\nDisallow: /authorize\n'); });
app.get('/favicon.ico', (_q, r) => r.redirect(301, '/mark.svg'));
app.use(express.static(SITE, { maxAge: '1h', index: false }));

/* ---------- accounts ---------- */
if (GUESTS) app.use(['/signin', '/signup', '/reset'], (_q, r) => r.redirect(303, '/connect'));
app.get('/signin', html((q) => page.signIn(safeNext(q.query.next)))); app.get('/signup', html((q) => page.signUp(safeNext(q.query.next), !OPEN)));
app.post('/signin', form, own, limiter(20, 15), limiter(10, 15, (q) => `e:${String(q.body?.email).toLowerCase().slice(0, 200)}`), async (q, r) => {
  const next = safeNext(q.body.next), email = String(q.body.email ?? '').trim().toLowerCase(), u = await checkPassword(email, String(q.body.password ?? '').slice(0, 200));
  if (!u) return void r.status(401).send(page.signIn(next, 'That email and password do not match.', email)); signIn(r, u.id, next);
});
app.post('/signup', form, own, limiter(10, 60), async (q, r) => {
  const b = q.body, next = safeNext(b.next), email = String(b.email ?? '').trim().toLowerCase(), name = String(b.name ?? '').trim().slice(0, 60), pw = String(b.password ?? ''), bad = (m: string) => void r.status(400).send(page.signUp(next, !OPEN, m, { email, name, invite: String(b.invite ?? '') }));
  if (!name) return bad('Enter your name.'); if (!/^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 200) return bad('Enter a valid email address.'); if (pw.length < 10 || pw.length > 200) return bad('Use a password with at least 10 characters.');
  const code = hash(String(b.invite ?? '').trim().toUpperCase()), id = crypto.randomBytes(9).toString('hex'), pass = await hashPassword(pw);
  if (!OPEN && !one('SELECT 1 FROM invites WHERE hash=? AND uses>0', code)) return bad('That invite code is not valid.');
  if (one('SELECT 1 FROM users WHERE email=?', email)) return bad('An account with that email already exists. Sign in instead.');
  db.exec('BEGIN IMMEDIATE'); try { if (!OPEN && !run('UPDATE invites SET uses=uses-1 WHERE hash=? AND uses>0', code)) throw new UserError('That invite code is not valid.'); run('INSERT INTO users VALUES(?,?,?,?,?,NULL)', id, email, name, pass, now()); db.exec('COMMIT'); } catch (e: any) { db.exec('ROLLBACK'); return bad(e instanceof UserError ? e.message : 'That did not work. Try again.'); }
  fs.mkdirSync(workspace(id), { recursive: true, mode: 0o700 }); signIn(r, id, next === '/studio' ? '/connect' : next);
});
app.post('/signout', form, own, (q, r) => { run('DELETE FROM sessions WHERE hash=?', hash(cookie(q) ?? '')); r.clearCookie(COOKIE, { path: '/', secure: SECURE, httpOnly: true, sameSite: 'lax' }); r.redirect(303, '/'); });
const reset = (t: unknown) => one<{ user: string }>('SELECT user FROM resets WHERE hash=? AND expires>?', hash(String(t ?? '')), now());
app.get('/reset', html((q) => (reset(q.query.t) ? page.reset(String(q.query.t)) : page.message('This link has expired', 'Ask for a new one.'))));
app.post('/reset', form, own, limiter(10, 60), async (q, r) => {
  const x = reset(q.body.t), pw = String(q.body.password ?? ''); if (!x) return void r.status(400).send(page.message('This link has expired', 'Ask for a new one.')); if (pw.length < 10 || pw.length > 200) return void r.status(400).send(page.reset(String(q.body.t), 'Use a password with at least 10 characters.'));
  // A new password also signs out every browser and disconnects every Claude.
  run('UPDATE users SET pass=? WHERE id=?', await hashPassword(pw), x.user); for (const t of ['resets', 'sessions', 'tokens', 'codes']) run(`DELETE FROM ${t} WHERE user=?`, x.user); signIn(r, x.user, '/studio');
});

/* ---------- limits ---------- */
export function sizeOf(d: string): number { let n = 0; try { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) n += sizeOf(f); else if (e.isFile()) n += fs.statSync(f).size; } } catch { /* removed meanwhile */ } return n; }
const filmsUsed = (u: string) => one<{ n: number }>("SELECT COUNT(*) n FROM usage WHERE user=? AND kind='final' AND at>?", u, now() - 30 * 86400)!.n, allowed = (u: User) => u.films ?? LIMIT.films;
const diskLeft = () => { const s = fs.statfsSync(DATA); return s.bavail * s.bsize; };
/** Work in progress for everyone together: this computer can only do so much at once. */
const runningNow = () => all<{ user: string }>('SELECT DISTINCT user FROM usage WHERE at>?', now() - 7200).reduce((n, { user }) => n + (fs.existsSync(workspace(user)) ? tenant.run({ id: user, workspace: workspace(user) }, () => st.list().flatMap((p) => jobs.jobs(p.slug)).filter((j) => j.state === 'running' || j.state === 'queued').length) : 0), 0);
function tenantOf(u: User): Tenant {
  return { id: u.id, workspace: workspace(u.id), guard: (kind) => {
    if (diskLeft() < LIMIT.spare) throw new UserError('Sipic has no room for new work right now. Try again later.');
    if (runningNow() >= LIMIT.everyone) throw new UserError('Sipic is busy with other films. Wait a minute, then try this step again.');
    if (kind === 'final' && one<{ n: number }>("SELECT COUNT(*) n FROM usage WHERE kind='final' AND at>?", now() - 86400)!.n >= LIMIT.perDay) throw new UserError('Sipic has made all the final films it can today. Previews still work; try the final again tomorrow.');
    const busy = st.list().flatMap((p) => jobs.jobs(p.slug)).filter((j) => j.state === 'running' || j.state === 'queued').length;
    if (busy >= LIMIT.atOnce) throw new UserError(`${busy} jobs are already running on this account. Wait for one to finish; get_render_status shows progress.`);
    if (sizeOf(workspace(u.id)) > LIMIT.gb * 1e9) throw new UserError(`This account is using its full ${LIMIT.gb} GB. The user can delete old projects at ${BASE}/studio`);
    if (kind === 'final' && filmsUsed(u.id) >= allowed(u)) throw new UserError(`This account has made its ${allowed(u)} final films for the last 30 days. Previews still work.`);
    run('INSERT INTO usage VALUES(?,?,?)', u.id, kind, now());
  } };
}
const as = <T>(u: User, f: () => T): T => tenant.run(tenantOf(u), f);

/* ---------- Claude ---------- */
const auth = provider(BASE, cookie), meta = `${BASE}/.well-known/oauth-protected-resource/mcp`;
// Claude's servers share a few addresses, so the per-address limits here are far above what one person needs.
app.use(mcpAuthRouter({ provider: auth, issuerUrl: new URL(BASE), resourceServerUrl: new URL(`${BASE}/mcp`), scopesSupported: ['films'], resourceName: 'Sipic', clientRegistrationOptions: { clientSecretExpirySeconds: 0, rateLimit: { windowMs: 36e5, max: 600 } }, tokenOptions: { rateLimit: { windowMs: 9e5, max: 5000 } }, authorizationOptions: { rateLimit: { windowMs: 9e5, max: 60 } } }));
const guestLimit = limiter(12, 60);
app.post('/authorize/approve', form, own, (q, r, next) => (GUESTS && !me(q) ? guestLimit(q, r, next) : next()), async (q, r) => {
  const u = me(q), [box, sig] = String(q.body.box ?? '').split('.'); let x: any; try { if (signed(`consent:${box}`, sig ?? '')) x = JSON.parse(Buffer.from(box, 'base64url').toString()); } catch { /* handled below */ }
  if (!x || x.e < now() || (u ? x.u !== u.id && !(GUESTS && !x.u) : !GUESTS || x.u)) return void r.status(400).send(page.message('This request has expired', 'Go back to Claude and press Connect again.'));
  if (q.body.answer !== 'allow') { const z = new URL(x.r); z.searchParams.set('error', 'access_denied'); if (x.s) z.searchParams.set('state', x.s); return void r.redirect(303, z.href); }
  if (u) return void r.redirect(303, approve(u.id, x)); const id = await newGuest(); signIn(r, id, approve(id, x));
});
const TOOLS = cloudTools(BASE);
app.post('/mcp', requireBearerAuth({ verifier: auth, resourceMetadataUrl: meta, expectedResource: `${BASE}/mcp` } as any), limiter(240, 1, (q) => `u:${(q as any).auth.extra.user}`), express.json({ limit: '4mb' }), async (q, r) => {
  const u = one<User>('SELECT * FROM users WHERE id=?', (q as any).auth.extra.user); if (!u) return void r.status(401).end();
  await as(u, async () => { const s = createServer({ tools: TOOLS, instructions: cloudInstructions, clean: publish(BASE, u.id), website: BASE }), t = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true }); r.on('close', () => { void t.close(); void s.close(); }); await s.connect(t as any); await t.handleRequest(q as any, r, q.body); });
});
app.get('/mcp', (q, r, next) => { if (/text\/html/.test(q.headers.accept ?? '')) r.redirect(303, '/service'); else next(); }); // someone opened the address in a browser
app.all('/mcp', (_q, r) => void r.status(405).set('allow', 'POST').json({ jsonrpc: '2.0', id: null, error: { code: -32000, message: 'Use POST' } }));

/* ---------- finished files, by signed link ---------- */
const send = (r: Response, root: string, rel: string, dl: boolean) => {
  // Anything an account uploaded is served as inert data, never as a page of this site.
  const e = path.extname(rel).toLowerCase(), film = e === '.mp4';
  // A browser shows a film in a page of its own making. Under sandbox that page has no origin, so it may not load the very film it is for.
  r.set({ 'content-security-policy': `default-src 'none'; media-src 'self'; img-src 'self' data:; style-src 'unsafe-inline'${film ? '' : '; sandbox'}`, 'cache-control': 'private, max-age=3600', 'x-robots-tag': 'noindex' }); if (dl || !['.mp4', '.jpg', '.png', '.vtt', '.webp'].includes(e)) r.attachment(path.basename(rel));
  r.sendFile(rel, { root, dotfiles: 'deny' }, (x: any) => { if (x && !r.headersSent) r.status(404).type('html').send(page.message('File not found', 'It may have been deleted.')); });
};
app.get('/v/:user/:exp/:sig/*path', (q, r) => { const { user, exp, sig } = q.params as any, rel = ([] as string[]).concat((q.params as any).path).join('/'); if (!/^[0-9a-f]{18}$/.test(user) || !linkOk(user, exp, sig, rel)) return void r.status(403).send(page.message('This link has expired', GUESTS ? 'Ask Claude for a new one.' : 'Sign in to Sipic to open your films again.')); send(r, workspace(user), rel, 'download' in q.query); });

/* ---------- the account's own pages ---------- */
const need = (q: Request, r: Response, next: NextFunction) => { const u = me(q); if (!u) { if (q.path.startsWith('/api/')) r.status(401).json({ error: 'Sign in again' }); else if (GUESTS) r.status(401).send(page.message('Open this from Claude', 'Ask Claude for your Sipic films page. It gives you a private link.')); else r.redirect(303, `/signin?next=${encodeURIComponent(q.originalUrl)}`); return; } r.set('cache-control', 'no-store'); (q as any).me = u; next(); };
const view = (u: User, slug: string) => { const p = st.load(slug), js = jobs.jobs(slug).slice(0, 5); return { slug, name: p.name, updated: p.updated, reference: p.reference && { name: p.reference.name, ready: p.reference.analysed }, scenes: p.cuts[p.cut]?.film.scenes.length ?? 0, assets: p.assets.map((a) => ({ id: a.id, kind: a.kind, name: a.name })), docs: (p.product?.documents ?? []).map((d: any) => d.name),
  job: js.filter((j) => j.state === 'running' || j.state === 'queued').map((j) => ({ kind: j.kind, step: j.step, progress: j.progress }))[0], films: [...new Map(p.renders.filter((x) => x.verified && fs.existsSync(st.at(slug, x.file))).map((x) => [x.file, x])).values()].sort((a, b) => b.created.localeCompare(a.created)).slice(0, 12).map((x) => ({ url: link(BASE, u.id, slug, x.file), subs: (x.subtitles ?? []).filter((s: string) => s.endsWith('.srt')).map((s: string) => link(BASE, u.id, slug, s))[0], quality: x.quality, cut: x.cut, version: x.version, seconds: x.seconds, w: x.format.width, h: x.format.height, mb: x.bytes / 1e6, created: x.created })) }; };
app.get(['/studio', '/studio/:slug'], (q, r, next) => { if (!GUESTS || !q.query.key) return next(); const u = doorOpen(q.query.key); if (!u || !one('SELECT 1 FROM users WHERE id=?', u)) return void r.status(403).send(page.message('This link has expired', 'Ask Claude for a new one.')); signIn(r, u, q.path); });
const keyPage = (r: Response, u: User | undefined, x: { made?: string; error?: string } = {}) => r.set('cache-control', 'no-store').status(x.error ? 400 : 200).send(page.keys(BASE, u, u ? keysOf(u.id) : [], { ...x, max: KEYS_EACH, films: u ? filmsUsed(u.id) : 0, allowed: u ? allowed(u) : LIMIT.films, gb: LIMIT.gb }));
app.get('/keys', limiter(120, 10), (q, r) => { const u = me(q); if (!u && !GUESTS) return void r.redirect(303, '/signin?next=/keys'); keyPage(r, u); });
app.post('/keys', form, own, (q, r, next) => (GUESTS && !me(q) ? guestLimit(q, r, next) : next()), async (q, r) => {
  let u = me(q); if (!u && !GUESTS) return void r.redirect(303, '/signin?next=/keys');
  if (!u) { const id = await newGuest(); r.cookie(COOKIE, newSession(id), { httpOnly: true, secure: SECURE, sameSite: 'lax', path: '/', maxAge: 30 * 864e5 }); u = one<User>('SELECT * FROM users WHERE id=?', id)!; }
  const made = newKey(u.id, String(q.body?.name ?? '')); keyPage(r, u, made ? { made } : { error: `You can have ${KEYS_EACH} keys. Delete one you do not use.` });
});
app.get('/studio', need, (q: any, r) => as(q.me, () => { const l = st.list().map((p) => view(q.me, p.slug)); r.send(page.studio(q.me, l, { films: filmsUsed(q.me.id), max: allowed(q.me), gb: sizeOf(workspace(q.me.id)) / 1e9, maxGb: LIMIT.gb, connections: connections(q.me.id), keys: keysOf(q.me.id).length })); }));
app.get('/studio/:slug', need, (q: any, r) => as(q.me, () => { try { r.send(page.project(q.me, view(q.me, q.params.slug), Object.values(KINDS).flat())); } catch { r.status(404).send(page.message('Project not found', 'It may have been deleted.', q.me)); } }));
const api = (f: (q: any, r: Response) => any) => [need, own, async (q: any, r: Response) => { try { r.json((await as(q.me, () => f(q, r))) ?? { ok: true }); } catch (e: any) { if (!(e instanceof UserError)) console.error(e); if (!r.headersSent) r.status(400).json({ error: e instanceof UserError ? publish(BASE, q.me.id)(e.message) : 'That did not work. Try again.' }); } }];
app.get('/api/p/:slug', ...api((q) => view(q.me, q.params.slug)));
app.post('/api/p/:slug/link', express.json({ limit: '10kb' }), ...api(async (q) => { st.load(q.params.slug); const url = String(q.body?.url ?? '').slice(0, 2000); await checkUrl(url); return { job: jobs.start(q.params.slug, 'analyze', { url }).id }; }));
app.post('/api/p/:slug/upload', ...api(async (q) => {
  const slug = q.params.slug; st.load(slug); const name = path.basename(String(q.query.name ?? '')).replace(/[^\p{L}\p{N}. _()-]/gu, '_').slice(-120), kind = kindOf(name); if (!kind) throw new UserError(`${name} is not a supported file type`); if (q.query.as === 'reference' && kind !== 'video') throw new UserError('The reference must be a video');
  const room = Math.min(LIMIT.file, LIMIT.gb * 1e9 - sizeOf(workspace(q.me.id))); if (Number(q.headers['content-length'] ?? 0) > room) throw new UserError(room < LIMIT.file ? 'There is not enough space left on this account' : 'Files over 500 MB are not supported');
  const f = path.join(tmp, `${crypto.randomBytes(9).toString('hex')}${path.extname(name).toLowerCase()}`), w = fs.createWriteStream(f); let n = 0;
  try {
    for await (const d of q) { n += d.length; if (n > room) throw new UserError('That file is too large'); if (!w.write(d)) await new Promise((k) => w.once('drain', k)); } await new Promise<void>((ok, no) => w.end((e: any) => (e ? no(e) : ok()))); if (!n) throw new UserError('That file is empty');
    if (q.query.as === 'reference') { await setReference(slug, f, name, {}, true); return { job: jobs.start(slug, 'analyze').id }; } const x: any = await importAsset(slug, f, { name, move: true }); return { asset: x.asset?.id ?? x.doc };
  } finally { w.destroy(); fs.rmSync(f, { force: true }); }
}));
const stopJobs = (slug: string) => jobs.jobs(slug).forEach((j) => jobs.cancel(slug, j.id));
app.delete('/api/p/:slug', ...api((q) => { const d = st.dirOf(q.params.slug); st.load(q.params.slug); stopJobs(q.params.slug); fs.rmSync(d, { recursive: true, force: true }); }));
app.delete('/api/connection/:id', ...api((q) => { run('DELETE FROM tokens WHERE grp=? AND user=?', q.params.id, q.me.id); }));
app.delete('/api/key/:id', ...api((q) => { if (!dropKey(q.me.id, q.params.id)) throw new UserError('That key is already gone.'); }));
app.delete('/api/account', express.json({ limit: '2kb' }), ...api(async (q, r) => { if (!isGuest(q.me) && !(await checkPassword(q.me.email, String(q.body?.password ?? '')))) throw new UserError('That password is not right'); st.list().forEach((p) => stopJobs(p.slug)); run('DELETE FROM users WHERE id=?', q.me.id); run('DELETE FROM usage WHERE user=?', q.me.id); fs.rmSync(workspace(q.me.id), { recursive: true, force: true }); r.clearCookie(COOKIE, { path: '/', secure: SECURE, httpOnly: true, sameSite: 'lax' }); }));

app.use((q, r) => void r.status(404).send(page.message('Page not found', 'Check the address, or start from the home page.', me(q))));
app.use((e: any, _q: Request, r: Response, _n: NextFunction) => { if (!(e.status < 500)) console.error(e); if (!r.headersSent) r.status(e.status ?? 500).send(page.message('Something went wrong', 'Try again in a moment.')); });
const tidy = () => { sweep(); for (const id of idleGuests()) { run('DELETE FROM users WHERE id=?', id); fs.rmSync(workspace(id), { recursive: true, force: true }); } }; tidy(); setInterval(tidy, 36e5).unref();
/** Temporary render frames are not worth keeping: films, scripts and versions are. */
setInterval(() => { for (const u of all<{ id: string }>('SELECT id FROM users')) { const w = workspace(u.id); if (!fs.existsSync(w)) continue; for (const p of fs.readdirSync(w)) { const d = path.join(w, p, 'renders/previews/frames'); if (fs.existsSync(d)) for (const x of fs.readdirSync(d)) { const f = path.join(d, x); if (Date.now() - fs.statSync(f).mtimeMs > 2 * 864e5) fs.rmSync(f, { recursive: true, force: true }); } } } }, 6 * 36e5).unref();
const srv = app.listen(PORT, () => console.log(`Sipic is ready at ${BASE} (port ${PORT}), ${GUESTS ? 'no sign-in needed' : `sign-up is ${OPEN ? 'open' : 'by invite'}`}`)); srv.requestTimeout = 30 * 60e3;
for (const s of ['SIGTERM', 'SIGINT'] as const) process.on(s, () => { srv.close(() => process.exit(0)); setTimeout(() => process.exit(0), 5000).unref(); });
