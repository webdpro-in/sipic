// Streamable HTTP transport for MCP clients that cannot launch a local process. Loopback only, bearer token required.
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { ROOT, settings } from '../app/config.ts';
import { createServer } from './server.ts';

const tf = path.join(ROOT, 'config', 'mcp-http-token');
export function token() { if (!fs.existsSync(tf)) { fs.mkdirSync(path.dirname(tf), { recursive: true }); fs.writeFileSync(tf, crypto.randomBytes(32).toString('base64url'), { mode: 0o600 }); } return fs.readFileSync(tf, 'utf8').trim(); }
const same = (a: string, b: string) => { const x = crypto.createHash('sha256').update(a).digest(), y = crypto.createHash('sha256').update(b).digest(); return crypto.timingSafeEqual(x, y); };
export function serve(port = settings().mcpPort) {
  const live = new Map<string, StreamableHTTPServerTransport>(), tok = token();
  const srv = http.createServer(async (q, r) => {
    const no = (c: number, m: string) => { r.writeHead(c, { 'content-type': 'application/json', ...(c === 401 ? { 'www-authenticate': 'Bearer' } : {}) }).end(JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32000, message: m } })); };
    const real = (srv.address() as any)?.port;
    if (![`127.0.0.1:${real}`, `localhost:${real}`].includes(q.headers.host ?? '')) return no(403, 'Wrong host'); // stops DNS rebinding
    if (q.headers.origin && !/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(q.headers.origin)) return no(403, 'Browser origins are not allowed');
    if (!same(q.headers.authorization ?? '', `Bearer ${tok}`)) return no(401, 'A bearer token is required');
    if (new URL(q.url ?? '/', 'http://x').pathname !== '/mcp') return no(404, 'The endpoint is /mcp');
    try {
      const sid = q.headers['mcp-session-id'] as string | undefined; let t = sid ? live.get(sid) : undefined;
      if (sid && !t) return no(404, 'Unknown session');
      if (!t) { if (q.method !== 'POST') return no(400, 'Start with an initialize request'); if (live.size > 30) live.delete(live.keys().next().value!); t = new StreamableHTTPServerTransport({ sessionIdGenerator: () => crypto.randomUUID(), onsessioninitialized: (id) => { live.set(id, t!); } }); t.onclose = () => { if (t!.sessionId) live.delete(t!.sessionId); }; await createServer().connect(t as any); }
      await t.handleRequest(q, r);
    } catch (e: any) { console.error(e); if (!r.headersSent) no(500, 'Internal error'); }
  });
  return new Promise<http.Server>((ok, bad) => { srv.on('error', bad); srv.listen(port, '127.0.0.1', () => ok(srv)); });
}
if (import.meta.url === `file://${process.argv[1]}`) { const s = await serve(); console.log(`Sipic MCP over HTTP: http://127.0.0.1:${(s.address() as any).port}/mcp\nToken file: ${tf}`); }
