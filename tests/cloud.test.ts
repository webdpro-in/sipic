// The hosted service, used the way a browser and Claude use it.
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { ROOT, runtime } from '../app/config.ts';

const data = fs.mkdtempSync(path.join(os.tmpdir(), 'sipic-cloud-')), port = 20000 + crypto.randomInt(30000), B = `http://localhost:${port}`, env = { ...process.env, SIPIC_CLOUD: '1', SIPIC_DATA: data, SIPIC_URL: B, PORT: String(port), SIPIC_WORKSPACE: undefined } as any;
let srv: ReturnType<typeof spawn>;
before(async () => { srv = spawn(process.execPath, [path.join(ROOT, 'cloud/server.ts')], { env, stdio: ['ignore', 'inherit', 'inherit'] }); for (let i = 0; i < 100; i++) { try { if ((await fetch(`${B}/healthz`)).ok) return; } catch { /* starting */ } await new Promise((r) => setTimeout(r, 100)); } throw new Error('did not start'); });
after(() => { srv.kill(); fs.rmSync(data, { recursive: true, force: true }); });
const admin = (...a: string[]) => execFileSync(process.execPath, [path.join(ROOT, 'cloud/admin.ts'), ...a], { env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
const post = (p: string, b: Record<string, string>, h: any = {}) => fetch(B + p, { method: 'POST', redirect: 'manual', headers: { 'content-type': 'application/x-www-form-urlencoded', origin: B, ...h }, body: new URLSearchParams(b) });
const ck = (r: Response) => r.headers.get('set-cookie')!.split(';')[0], json = (r: Response) => r.json() as Promise<any>;
async function account(n: string) { const invite = /code (\S+),/.exec(admin('invite'))![1], r = await post('/signup', { name: n, email: `${n}@example.com`, password: 'correct horse battery', invite }); assert.equal(r.status, 303); return ck(r); }
async function connect(cookie: string, redirect = 'https://claude.ai/api/mcp/auth_callback') {
  const reg = await json(await fetch(`${B}/register`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ client_name: 'Claude', redirect_uris: [redirect], token_endpoint_auth_method: 'none', grant_types: ['authorization_code', 'refresh_token'], response_types: ['code'] }) }));
  const v = crypto.randomBytes(32).toString('base64url'), q = new URLSearchParams({ client_id: reg.client_id, redirect_uri: redirect, response_type: 'code', code_challenge: crypto.createHash('sha256').update(v).digest('base64url'), code_challenge_method: 'S256', state: 'xyz', scope: 'films', resource: `${B}/mcp` });
  const out = await fetch(`${B}/authorize?${q}`, { redirect: 'manual' }); assert.equal(out.status, 303); assert.match(out.headers.get('location')!, /^\/signin\?next=/);
  const pg = await (await fetch(`${B}/authorize?${q}`, { headers: { cookie } })).text(), box = /name="box" value="([^"]+)"/.exec(pg)![1]; assert.match(pg, /Allow Claude to use Sipic/);
  assert.equal((await post('/authorize/approve', { box, answer: 'allow' }, { cookie, origin: 'https://evil.example' })).status, 403);
  assert.equal((await post('/authorize/approve', { box, answer: 'allow' })).status, 400);
  assert.match((await post('/authorize/approve', { box, answer: 'deny' }, { cookie })).headers.get('location')!, /error=access_denied/);
  const to = new URL((await post('/authorize/approve', { box, answer: 'allow' }, { cookie })).headers.get('location')!); assert.equal(to.origin + to.pathname, redirect); assert.equal(to.searchParams.get('state'), 'xyz');
  const tk = (b: any) => post('/token', { client_id: reg.client_id, resource: `${B}/mcp`, ...b }), code = to.searchParams.get('code')!, x = { grant_type: 'authorization_code', code, redirect_uri: redirect };
  assert.equal((await tk({ ...x, code_verifier: 'w'.repeat(43) })).status, 400); const t = await tk({ ...x, code_verifier: v }); assert.equal(t.status, 200); assert.equal((await tk({ ...x, code_verifier: v })).status, 400);
  return { ...(await json(t)), refresh: (r: string) => tk({ grant_type: 'refresh_token', refresh_token: r }) };
}
async function mcp(token: string) { const c = new Client({ name: 'claude-ai', version: '1' }); await c.connect(new StreamableHTTPClientTransport(new URL(`${B}/mcp`), { requestInit: { headers: { authorization: `Bearer ${token}` } } }) as any); return { c, call: async (name: string, a: any = {}) => { const r: any = await c.callTool({ name, arguments: a }); return { r, text: r.content.filter((x: any) => x.type === 'text').map((x: any) => x.text).join('\n') as string, err: !!r.isError }; } }; }

test('public pages work, and nothing private is reachable without signing in', async () => {
  for (const p of ['/', '/connect', '/service', '/privacy', '/terms', '/signin', '/signup', '/site.css', '/site.js', '/film.jpg', '/voices/heart.mp3']) assert.equal((await fetch(B + p)).status, 200, p);
  assert.equal((await fetch(`${B}/film.mp4`, { headers: { range: 'bytes=0-99' } })).status, 206);
  assert.equal((await fetch(`${B}/nothing`)).status, 404); assert.equal((await fetch(`${B}/studio`, { redirect: 'manual' })).status, 303); assert.equal((await fetch(`${B}/api/p/x`)).status, 401);
  for (const p of ['/../db.ts', '/%2e%2e/db.ts', '/..%2fserver.ts']) assert.equal((await fetch(B + p)).status, 404, p);
  const r = await fetch(`${B}/mcp`, { method: 'POST', body: '{}' }); assert.equal(r.status, 401); const m = /resource_metadata="([^"]+)"/.exec(r.headers.get('www-authenticate')!)![1], pr = await json(await fetch(m)); assert.equal(pr.resource, `${B}/mcp`);
  const as = await json(await fetch(`${B}/.well-known/oauth-authorization-server`)); assert.deepEqual(as.code_challenge_methods_supported, ['S256']); assert.ok(as.registration_endpoint); assert.deepEqual(pr.authorization_servers, [as.issuer]);
});
test('sign-up needs an invite, and forms refuse other sites and open redirects', async () => {
  assert.equal((await post('/signup', { name: 'x', email: 'x@example.com', password: 'long enough password', invite: 'WRONG' })).status, 400);
  const c = await account('forms'); assert.match(c, /^sipic=/);
  assert.equal((await post('/signin', { email: 'forms@example.com', password: 'wrong password' })).status, 401);
  assert.equal((await post('/signin', { email: 'forms@example.com', password: 'correct horse battery' }, { origin: 'https://evil.example' })).status, 403);
  for (const next of ['//evil.example', 'https://evil.example', '/\\evil.example']) assert.equal((await post('/signin', { email: 'forms@example.com', password: 'correct horse battery', next })).headers.get('location'), '/studio');
  const link = /(\/reset\?t=\S+)/.exec(admin('reset', 'forms@example.com'))![1]; assert.equal((await fetch(B + link)).status, 200); const r = await post('/reset', { t: link.split('t=')[1], password: 'a brand new password' }); assert.equal(r.status, 303);
  assert.equal((await fetch(`${B}/studio`, { headers: { cookie: c }, redirect: 'manual' })).status, 303); assert.match(await (await fetch(B + link)).text(), /expired/);
});
test('only known AI apps or this computer can be connected', async () => {
  const reg = (u: string) => fetch(`${B}/register`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ redirect_uris: [u] }) }).then((r) => r.status);
  assert.equal(await reg('https://evil.example/cb'), 400); assert.equal(await reg('https://claude.ai.evil.example/cb'), 400); assert.equal(await reg('http://claude.ai/cb'), 400); for (const u of ['http://localhost:3118/callback', 'https://chatgpt.com/connector_platform_oauth_redirect', 'https://chatgpt.com/connector/oauth/abc', 'https://vscode.dev/redirect', 'cursor://anysphere.cursor-mcp/oauth/callback']) assert.equal(await reg(u), 201, u);
  assert.equal((await fetch(`${B}/register`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ client_name: 'Visual Studio Code', redirect_uris: ['https://insiders.vscode.dev/redirect', 'https://vscode.dev/redirect', 'http://localhost/', 'http://127.0.0.1/', 'http://127.0.0.1:33418/'] }) })).status, 201, 'VS Code sends all its addresses at once');
  for (const u of ['https://chatgpt.com/share/x', 'https://vscode.dev/other', 'cursor://evil/oauth/callback', 'https://claude.ai:8443/cb', 'javascript:alert(1)']) assert.equal(await reg(u), 400, u);
});
test('Claude connects, works in its own account, and accounts cannot see each other', async () => {
  const [ca, cb] = await Promise.all([account('anna'), account('ben')]), [ta, tb] = await Promise.all([connect(ca), connect(cb, 'http://localhost:3118/callback')]), [a, b] = await Promise.all([mcp(ta.access_token), mcp(tb.access_token)]);
  const list = (await a.c.listTools()).tools, by = Object.fromEntries(list.map((t) => [t.name, t])); assert.ok(by.get_upload_link && !by.open_dashboard); assert.ok(!(by.import_reference_video.inputSchema.properties as any).path); assert.deepEqual((JSON.stringify(list) + a.c.getInstructions()).match(/.{40}(this computer|open_dashboard|the dashboard|new_path)/g), null); assert.deepEqual((await a.c.listPrompts()).prompts.map((p) => p.name), ['sipic']);
  await Promise.all([a.call('create_project', { name: 'Secret Lamp', objective: 'launch' }), b.call('create_project', { name: 'Bens Bike', objective: 'launch' })]);
  assert.match((await a.call('list_projects')).text, /secret-lamp/); const lb = (await b.call('list_projects')).text; assert.match(lb, /bens-bike/); assert.doesNotMatch(lb, /secret/);
  for (const slug of ['secret-lamp', '../anna', '../../accounts']) assert.ok((await b.call('get_project', { project: slug })).err, slug);
  assert.equal((await fetch(`${B}/studio/secret-lamp`, { headers: { cookie: cb } })).status, 404); assert.equal((await fetch(`${B}/studio/secret-lamp`, { headers: { cookie: ca } })).status, 200);
  assert.doesNotMatch((await a.call('create_project', { name: 'Second', objective: 'x' })).text, new RegExp(data));
  for (const url of ['http://127.0.0.1:1/x.mp4', 'http://169.254.169.254/latest/x.mp4', 'http://[::1]/x.mp4', 'file:///etc/passwd']) assert.ok((await a.call('import_reference_video', { project: 'secret-lamp', url })).err, url);
  // Files: a real video goes in; a playlist dressed as a video, another person's project and another site are refused.
  const v = path.join(data, 'in.mp4'); execFileSync(runtime().ffmpeg, ['-v', 'error', '-f', 'lavfi', '-i', 'testsrc=s=320x180:d=2:r=10', '-pix_fmt', 'yuv420p', v]);
  const up = (slug: string, cookie: string, name: string, body: any, as = 'asset', h: any = {}) => fetch(`${B}/api/p/${slug}/upload?as=${as}&name=${encodeURIComponent(name)}`, { method: 'POST', headers: { cookie, origin: B, ...h }, body });
  assert.equal((await up('secret-lamp', cb, 'a.mp4', fs.readFileSync(v))).status, 400); assert.equal((await up('secret-lamp', ca, 'a.mp4', fs.readFileSync(v), 'asset', { origin: 'https://evil.example' })).status, 403);
  assert.equal((await up('secret-lamp', ca, 'list.mp4', `#EXTM3U\n#EXT-X-TARGETDURATION:9\n#EXTINF:9,\nfile:///etc/passwd\n#EXT-X-ENDLIST\n`)).status, 400); assert.equal((await up('secret-lamp', ca, 'run.sh', 'echo')).status, 400);
  assert.equal((await up('secret-lamp', ca, 'clip.mp4', fs.readFileSync(v))).status, 200); assert.match((await a.call('get_project', { project: 'secret-lamp', part: 'assets' })).text, /clip/);
  // Links: work for their own file only.
  const id = fs.readdirSync(path.join(data, 'accounts')).find((d) => fs.existsSync(path.join(data, 'accounts', d, 'secret-lamp')))!, f = path.join(data, 'accounts', id, 'secret-lamp/renders/final/film.mp4'); fs.copyFileSync(v, f); fs.writeFileSync(path.join(path.dirname(f), 'other.mp4'), 'x');
  const e = await a.call('export_project', { project: 'secret-lamp' }), url = /http:\S+\.zip/.exec(e.text)![0]; const z = await fetch(url); assert.equal(z.status, 200); assert.match(z.headers.get('content-security-policy')!, /sandbox/); await z.arrayBuffer();
  for (const bad of [url.replace(/secret-lamp-export[^/]*$/, 'other.mp4'), url.replace(/\/v\/[0-9a-f]+/, '/v/000000000000000000'), url.replace(/\/(\d{10})\//, (_m, x) => `/${Number(x) + 99}/`)]) assert.equal((await fetch(bad)).status, 403, bad);
  // Refresh: old one works briefly for a retry, and the access is cut when the owner disconnects.
  const n = await json(await ta.refresh(ta.refresh_token)); assert.ok(n.access_token && n.refresh_token !== ta.refresh_token);
  const grp = /\/api\/connection\/([\w-]+)/.exec(await (await fetch(`${B}/studio`, { headers: { cookie: ca } })).text())![1]; await fetch(`${B}/api/connection/${grp}`, { method: 'DELETE', headers: { cookie: cb, origin: B } }); assert.equal((await ta.refresh(n.refresh_token)).status, 200);
  await fetch(`${B}/api/connection/${grp}`, { method: 'DELETE', headers: { cookie: ca, origin: B } }); await assert.rejects(a.call('list_projects')); assert.equal((await ta.refresh(n.refresh_token)).status, 400);
  // Deleting an account removes its files.
  assert.equal((await fetch(`${B}/api/account`, { method: 'DELETE', headers: { cookie: ca, origin: B, 'content-type': 'application/json' }, body: '{"password":"no"}' })).status, 400); assert.equal((await fetch(`${B}/api/account`, { method: 'DELETE', headers: { cookie: ca, origin: B, 'content-type': 'application/json' }, body: '{"password":"correct horse battery"}' })).status, 200); assert.ok(!fs.existsSync(path.join(data, 'accounts', id))); assert.match((await b.call('list_projects')).text, /bens-bike/);
});
test('the file for Claude is a valid plugin that points at this server', async () => {
  const d = path.join(data, 'plugin'), z = path.join(data, 'p.zip'); fs.mkdirSync(d); fs.writeFileSync(z, Buffer.from(await (await fetch(`${B}/sipic-plugin.zip`)).arrayBuffer())); execFileSync('unzip', ['-q', z, '-d', d]);
  assert.equal(JSON.parse(fs.readFileSync(path.join(d, '.mcp.json'), 'utf8')).mcpServers.sipic.url, `${B}/mcp`); assert.match(fs.readFileSync(path.join(d, 'skills/sipic/SKILL.md'), 'utf8'), /^---\nname: sipic\n/); assert.equal(JSON.parse(fs.readFileSync(path.join(d, '.claude-plugin/plugin.json'), 'utf8')).name, 'sipic');
});

test('without sign-in, Claude connects with one press and everyone still has a private space', async () => {
  const d2 = fs.mkdtempSync(path.join(os.tmpdir(), 'sipic-guest-')), p2 = port + 1, G = `http://localhost:${p2}`, s = spawn(process.execPath, [path.join(ROOT, 'cloud/server.ts')], { env: { ...env, SIPIC_DATA: d2, SIPIC_URL: G, PORT: String(p2), SIPIC_SIGNUP: 'none', SIPIC_JOBS_AT_ONCE: '0' }, stdio: ['ignore', 'inherit', 'inherit'] });
  try {
    for (let i = 0; i < 100; i++) { try { if ((await fetch(`${G}/healthz`)).ok) break; } catch { /* starting */ } await new Promise((r) => setTimeout(r, 100)); }
    const page = await (await fetch(`${G}/connect`)).text(); assert.match(page, /No account/); assert.doesNotMatch(page, /signup|signin|password"/); assert.equal((await fetch(`${G}/signup`, { redirect: 'manual' })).headers.get('location'), '/connect'); assert.equal((await fetch(`${G}/studio`)).status, 401);
    const cb = 'https://claude.ai/api/mcp/auth_callback', join = async (cookie = '') => {
      const reg = await json(await fetch(`${G}/register`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ client_name: 'Claude', redirect_uris: [cb], token_endpoint_auth_method: 'none' }) })), v = crypto.randomBytes(32).toString('base64url');
      const q = new URLSearchParams({ client_id: reg.client_id, redirect_uri: cb, response_type: 'code', code_challenge: crypto.createHash('sha256').update(v).digest('base64url'), code_challenge_method: 'S256', state: 's', resource: `${G}/mcp` }), pg = await fetch(`${G}/authorize?${q}`, { redirect: 'manual', headers: { cookie } }); assert.equal(pg.status, 200);
      const go = (origin: string, box: string) => fetch(`${G}/authorize/approve`, { method: 'POST', redirect: 'manual', headers: { 'content-type': 'application/x-www-form-urlencoded', origin, cookie }, body: new URLSearchParams({ box, answer: 'allow' }) }), box = /name="box" value="([^"]+)"/.exec(await pg.text())![1];
      assert.equal((await go('https://evil.example', box)).status, 403); assert.equal((await go(G, `x${box}`)).status, 400); const ok = await go(G, box), to = new URL(ok.headers.get('location')!); assert.equal(to.origin + to.pathname, cb);
      const t = await json(await fetch(`${G}/token`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: reg.client_id, grant_type: 'authorization_code', code: to.searchParams.get('code')!, redirect_uri: cb, code_verifier: v, resource: `${G}/mcp` }) }));
      const c = new Client({ name: 'claude-ai', version: '1' }); await c.connect(new StreamableHTTPClientTransport(new URL(`${G}/mcp`), { requestInit: { headers: { authorization: `Bearer ${t.access_token}` } } }) as any); return { cookie: ok.headers.get('set-cookie')?.split(';')[0], call: async (name: string, a: any = {}) => ((await c.callTool({ name, arguments: a })) as any).content.map((x: any) => x.text).join('\n') as string };
    };
    // A real browser: what it sends with the press, and whether it may go back to Claude, cannot be imitated with fetch.
    const { default: pp } = await import('puppeteer-core'), { ensureBrowser } = await import('@remotion/renderer'), br = await pp.launch({ executablePath: ((await ensureBrowser()) as any).path, headless: 'shell' as any });
    try {
      const reg = await json(await fetch(`${G}/register`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ client_name: 'Claude', redirect_uris: [cb], token_endpoint_auth_method: 'none' }) })), w = await br.newPage(); await w.setRequestInterception(true); w.on('request', (r) => void (r.url().startsWith(G) ? r.continue() : r.respond({ status: 200, contentType: 'text/html', body: 'back in Claude' })));
      await w.goto(`${G}/authorize?${new URLSearchParams({ client_id: reg.client_id, redirect_uri: cb, response_type: 'code', code_challenge: 'x'.repeat(43), code_challenge_method: 'S256', state: 's', resource: `${G}/mcp` })}`); await Promise.all([w.waitForNavigation(), w.click('button[value=allow]')]); assert.match(w.url(), /^https:\/\/claude\.ai\/api\/mcp\/auth_callback\?code=/);
    } catch (e) { await br.close(); throw e; }
    try {
    const a = await join(), b = await join(); await a.call('create_project', { name: 'Secret Lamp', objective: 'x' }); assert.match(await a.call('list_projects'), /secret-lamp/); assert.doesNotMatch(await b.call('list_projects'), /secret/);
    // A film link opened by itself: the browser must be able to play it in its own page.
    { const id = fs.readdirSync(path.join(d2, 'accounts')).find((d) => fs.existsSync(path.join(d2, 'accounts', d, 'secret-lamp')))!, f = path.join(d2, 'accounts', id, 'secret-lamp/renders/final/clip.mp4'); fs.mkdirSync(path.dirname(f), { recursive: true }); execFileSync(runtime().ffmpeg, ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'testsrc=s=320x180:d=1', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', f]);
      const code = `const { publish } = await import(${JSON.stringify(path.join(ROOT, 'cloud/tools.ts'))}), f = ${JSON.stringify(f)}, c = publish(${JSON.stringify(G)}, ${JSON.stringify(id)}); console.log(JSON.stringify([c('Final film rendered: ' + f + '\\n5s'), c({ file: f }).file]));`, [said, file] = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', code], { env: { ...env, SIPIC_DATA: d2, SIPIC_URL: G }, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })), [watch, get] = said.match(/https?:\/\/[^\s)]+/g)!; assert.equal(get, `${watch}?download`); assert.equal(new URL(file).pathname.split('/').at(-1), 'clip.mp4'); assert.doesNotMatch(file, / /);
      const v = await br.newPage(); await v.goto(watch); const size = await v.waitForFunction(() => { const x = document.querySelector('video'); return x && (x.error ? -1 : x.readyState >= 2 && x.videoWidth); }, { timeout: 8000 }).then((h: any) => h.jsonValue()).catch(() => 0); assert.equal(size, 320, 'the film plays when its link is opened'); await v.close();
      const d = await fetch(get); assert.match(d.headers.get('content-disposition')!, /attachment; filename="?clip.mp4"?/); await d.arrayBuffer(); }
    // An access key: made once on the keys page, works like a connection, and stops when it is deleted.
    { const mk = (cookie = '', origin = G) => fetch(`${G}/keys`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', origin, cookie }, body: new URLSearchParams({ name: 'My <app>' }) }), made = await mk(); assert.equal(made.status, 200); const own = made.headers.get('set-cookie')!.split(';')[0], html = await made.text(), key = /sipic_[\w-]{43}/.exec(html)![0]; assert.match(html, /My &#60;app&#62;/);
      const use = async (k: string) => { const c = new Client({ name: 'any-app', version: '1' }); await c.connect(new StreamableHTTPClientTransport(new URL(`${G}/mcp`), { requestInit: { headers: { authorization: `Bearer ${k}` } } }) as any); return ((await c.callTool({ name: 'list_projects', arguments: {} })) as any).content.map((x: any) => x.text).join('') as string; };
      assert.doesNotMatch(await use(key), /secret-lamp/, 'a key opens only its own space'); await assert.rejects(use(`${key.slice(0, -1)}${key.endsWith('A') ? 'B' : 'A'}`)); assert.equal((await mk(own, 'https://evil.example')).status, 403);
      const list = await (await fetch(`${G}/keys`, { headers: { cookie: own } })).text(); assert.ok(!list.includes(key), 'a key is shown once'); assert.match(list, /Last used/); const kid = /api\/key\/([\w-]+)/.exec(list)![1], del = (cookie: string) => fetch(`${G}/api/key/${kid}`, { method: 'DELETE', headers: { cookie, origin: G } }).then((r) => r.status);
      assert.equal(await del(a.cookie!), 400, 'nobody else can delete it'); assert.equal(await del(own), 200); await assert.rejects(use(key)); }
    const again = await join(a.cookie); assert.match(await again.call('list_projects'), /secret-lamp/, 'the same browser finds its films again');
    const url = /http:\S+key=\S+/.exec(await a.call('get_upload_link', { project: 'secret-lamp' }))![0], open = await fetch(url, { redirect: 'manual' }); assert.equal(open.status, 303); assert.equal(open.headers.get('location'), '/studio/secret-lamp');
    const cookie = open.headers.get('set-cookie')!.split(';')[0]; assert.equal((await fetch(`${G}/studio/secret-lamp`, { headers: { cookie } })).status, 200); assert.equal((await fetch(`${G}/studio/secret-lamp`, { headers: { cookie: b.cookie! } })).status, 404);
    assert.equal((await fetch(url.replace(/.$/, (x) => (x === 'A' ? 'B' : 'A')), { redirect: 'manual' })).status, 403);
    const full = await fetch(`${G}/api/p/secret-lamp/upload?as=reference&name=in.mp4`, { method: 'POST', headers: { cookie, origin: G }, body: fs.readFileSync(path.join(data, 'in.mp4')) }); assert.equal(full.status, 400); assert.match((await json(full)).error, /busy with other films/, 'one computer, one shared limit');
    assert.equal((await fetch(`${G}/api/account`, { method: 'DELETE', headers: { cookie, origin: G, 'content-type': 'application/json' }, body: '{}' })).status, 200); await assert.rejects(a.call('list_projects'));
    } finally { await br.close(); }
  } finally { s.kill(); fs.rmSync(d2, { recursive: true, force: true }); }
});

test('when the file is sold, only a buyer with a genuine payment can download it', async () => {
  // Stands in for Razorpay: hands out payment pages and remembers which are paid.
  const { createServer } = await import('node:http'), links = new Map<string, any>(), secret = 'test_secret_1', seen: any[] = [];
  const bank = createServer(async (q, r) => { let b = ''; for await (const c of q) b += c; seen.push([q.method, q.url, q.headers.authorization]); if (q.method === 'POST') { const x = JSON.parse(b), id = `plink_${links.size}`; links.set(id, { ...x, id, status: 'created', amount_paid: 0, short_url: `https://rzp.io/i/${id}` }); } const l = q.method === 'POST' ? [...links.values()].at(-1) : links.get(q.url!.split('/').pop()!); r.writeHead(l ? 200 : 404, { 'content-type': 'application/json' }).end(JSON.stringify(l ?? {})); });
  await new Promise<void>((ok) => bank.listen(0, '127.0.0.1', ok));
  const d3 = fs.mkdtempSync(path.join(os.tmpdir(), 'sipic-pay-')), p3 = port + 2, H = `http://localhost:${p3}`, s = spawn(process.execPath, [path.join(ROOT, 'cloud/server.ts')], { env: { ...env, SIPIC_DATA: d3, SIPIC_URL: H, PORT: String(p3), SIPIC_SIGNUP: 'none', RAZORPAY_KEY_ID: 'rzp_test_x', RAZORPAY_KEY_SECRET: secret, RAZORPAY_API: `http://127.0.0.1:${(bank.address() as any).port}`, SIPIC_PRICE: '9 USD' }, stdio: ['ignore', 'ignore', 'inherit'] });
  try {
    for (let i = 0; i < 100; i++) { try { if ((await fetch(`${H}/healthz`)).ok) break; } catch { /* starting */ } await new Promise((r) => setTimeout(r, 100)); }
    const get = (p: string, cookie = '') => fetch(H + p, { redirect: 'manual', headers: { cookie } }), start = async () => { const r = await fetch(`${H}/buy`, { method: 'POST', redirect: 'manual', headers: { origin: H } }); assert.equal(r.status, 303); return { to: r.headers.get('location')!, c: ck(r), l: [...links.values()].at(-1) }; };
    const page = await get('/connect'), text = await page.text(); assert.match(text, /Pay \$9 and download/); assert.doesNotMatch(text, /href="\/sipic-plugin/); assert.match(page.headers.get('content-security-policy')!, /form-action 'self' https:\/\/rzp\.io/); assert.equal((await get('/sipic-plugin.zip')).status, 303);
    const a = await start(); assert.equal(a.to, a.l.short_url); assert.deepEqual([a.l.amount, a.l.currency, a.l.callback_url], [900, 'USD', `${H}/bought`]); assert.equal((await get('/sipic-plugin.zip', a.c)).status, 303, 'not before paying');
    const back = (l: any, key: string, status = 'paid') => { const q = { razorpay_payment_id: 'pay_1', razorpay_payment_link_id: l.id, razorpay_payment_link_reference_id: l.reference_id, razorpay_payment_link_status: status }; return `/bought?${new URLSearchParams({ ...q, razorpay_signature: crypto.createHmac('sha256', key).update(`${l.id}|${l.reference_id}|${status}|pay_1`).digest('hex') })}`; };
    for (const u of [back(a.l, 'guess'), back(a.l, secret, 'created'), '/bought']) assert.equal((await get(u)).headers.get('location'), '/connect?pay=no'); assert.equal((await get('/sipic-plugin.zip', a.c)).status, 303, 'a made-up answer opens nothing');
    const good = await get(back(a.l, secret)); assert.equal(good.headers.get('location'), '/connect#get'); const zip = await get('/sipic-plugin.zip', ck(good)); assert.equal(zip.headers.get('content-type'), 'application/zip'); assert.equal(Buffer.from(await zip.arrayBuffer()).subarray(0, 2).toString(), 'PK');
    const mine = /http:\S+\/get\/[\w-]+\.[\w-]+/.exec(await (await get('/connect', ck(good))).text())![0], other = await fetch(mine, { redirect: 'manual' }); assert.equal((await get('/sipic-plugin.zip', ck(other))).status, 200, 'the private link works on another computer'); assert.equal((await fetch(`${mine}x`, { redirect: 'manual' })).status, 404);
    // Paid, but the page was closed before coming back: Razorpay is asked.
    const b = await start(); Object.assign(links.get(b.l.id), { status: 'paid', amount_paid: 900, payments: [{ payment_id: 'pay_2' }] }); assert.equal((await get('/sipic-plugin.zip', b.c)).status, 200); assert.ok(seen.every((x) => x[2] === `Basic ${Buffer.from(`rzp_test_x:${secret}`).toString('base64')}`));
  } finally { s.kill(); bank.close(); fs.rmSync(d3, { recursive: true, force: true }); }
});
