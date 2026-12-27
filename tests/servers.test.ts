import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, type ChildProcess } from 'node:child_process';
import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import { WS } from './helpers.ts';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
const { ROOT } = await import('../app/config.ts'), { serve, token } = await import('../mcp-server/http.ts');
const REQUIRED = 'create_project import_reference_video inspect_reference_video get_reference_timeline get_reference_design_profile inspect_product_website import_product_assets analyze_brand_identity create_visual_direction generate_video_script generate_storyboard create_motion_graphics revise_video_scene replace_visual_asset change_brand_colors change_typography generate_voiceover update_voiceover create_video_preview render_final_video get_render_status list_projects open_dashboard'.split(' ');
const kids: ChildProcess[] = [], srv = await serve(0), port = (srv.address() as any).port; after(() => { srv.close(); srv.closeAllConnections(); kids.forEach((k) => k.kill()); });
const raw = (p: number, o: http.RequestOptions, body?: string) => new Promise<{ s: number; h: any; b: string }>((ok, no) => { const q = http.request({ host: '127.0.0.1', port: p, ...o }, (r) => { let b = ''; r.on('data', (d) => (b += d)); r.on('end', () => ok({ s: r.statusCode!, h: r.headers, b })); }); q.on('error', no); q.end(body); });
const INIT = JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 't', version: '1' } } }), JH = { 'content-type': 'application/json', accept: 'application/json, text/event-stream' };

for (const [name, t] of [['local process', () => new StdioClientTransport({ command: process.execPath, args: [path.join(ROOT, 'mcp-server/stdio.ts')], env: { ...process.env, SIPIC_WORKSPACE: WS } as any })], ['HTTP', () => new StreamableHTTPClientTransport(new URL(`http://127.0.0.1:${port}/mcp`), { requestInit: { headers: { authorization: `Bearer ${token()}` } } })]] as const)
  test(`MCP over ${name}: every required tool, and errors are readable`, async () => { const c = new Client({ name: 't', version: '1' }); await c.connect(t() as any); const l = (await c.listTools()).tools; for (const n of REQUIRED) assert.ok(l.some((x) => x.name === n), n); assert.ok(l.every((x) => x.description && x.annotations)); const r: any = await c.callTool({ name: 'get_project', arguments: { project: '../../etc' } }); assert.ok(r.isError); assert.doesNotMatch(JSON.stringify(r), /at .*\.ts:\d+/); await c.close(); });
test('MCP over HTTP refuses strangers', async () => {
  assert.equal((await raw(port, { path: '/mcp', method: 'POST', headers: JH }, INIT)).s, 401); const A = { ...JH, authorization: `Bearer ${token()}` };
  assert.equal((await raw(port, { path: '/mcp', method: 'POST', headers: { ...A, authorization: 'Bearer nope' } }, INIT)).s, 401); assert.equal((await raw(port, { path: '/mcp', method: 'POST', headers: { ...A, host: 'evil.example' } }, INIT)).s, 403); assert.equal((await raw(port, { path: '/mcp', method: 'POST', headers: { ...A, origin: 'https://evil.example' } }, INIT)).s, 403); assert.equal((await raw(port, { path: '/mcp', method: 'POST', headers: A }, INIT)).s, 200); assert.equal((srv.address() as any).address, '127.0.0.1');
});
test('the dashboard refuses strangers and never serves project internals', async () => {
  const info = path.join(WS, 'dash.json'), k = spawn(process.execPath, [path.join(ROOT, 'local-dashboard/server.ts')], { env: { ...process.env, SIPIC_DASHBOARD_INFO: info, SIPIC_DASHBOARD_PORT: '4890' }, stdio: ['ignore', 'pipe', 'inherit'] }); kids.push(k); await new Promise((r) => k.stdout!.once('data', r));
  const { port: p, token: t } = JSON.parse(fs.readFileSync(info, 'utf8')), H = { 'x-sipic': t }; const st = await import('../app/store.ts'); st.create('Dash', { objective: 'x' } as any);
  assert.equal((await raw(p, { path: '/api/projects' })).s, 401); assert.equal((await raw(p, { path: '/api/projects', headers: { ...H, host: 'evil.example' } })).s, 403); const ok = await raw(p, { path: '/api/projects', headers: H }); assert.equal(ok.s, 200); assert.match(ok.b, /Dash/); assert.match(ok.h['content-security-policy'], /default-src 'self'/);
  const login = await raw(p, { path: `/?t=${t}` }); assert.equal(login.s, 302); assert.match(login.h['set-cookie'][0], /HttpOnly; SameSite=Strict/); const cookie = login.h['set-cookie'][0].split(';')[0]; assert.equal((await raw(p, { path: '/api/settings', method: 'POST', headers: { cookie } }, '{}')).s, 403);
  for (const f of ['project-files/project.json', '..%2f..%2fpackage.json', '../../package.json', '.hidden.png']) assert.notEqual((await raw(p, { path: `/f/dash/${f}`, headers: H })).s, 200, f);
});
