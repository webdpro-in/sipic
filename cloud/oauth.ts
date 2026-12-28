// Lets Claude act for an account after its owner approves on our page (OAuth 2.1 with PKCE).
import crypto from 'node:crypto';
import type { Response } from 'express';
import type { OAuthServerProvider, AuthorizationParams } from '@modelcontextprotocol/sdk/server/auth/provider.js';
import { InvalidClientMetadataError, InvalidGrantError, InvalidTargetError, InvalidTokenError } from '@modelcontextprotocol/sdk/server/auth/errors.js';
import type { OAuthClientInformationFull, OAuthTokens } from '@modelcontextprotocol/sdk/shared/auth.js';
import { GUESTS, all, hash, now, one, random, run, sessionUser, sign, useKey } from './db.ts';
import { consentPage } from './pages.ts';

const HOUR = 3600, REFRESH = 90 * 86400;
/** Where a sign-in may return to: Claude, ChatGPT, VS Code, Cursor, or a program on the person's own computer. */
export const knownApp = (x: URL) => (['localhost', '127.0.0.1', '[::1]'].includes(x.hostname) && x.protocol === 'http:') || (x.protocol === 'https:' && !x.username && !x.port && (['claude.ai', 'claude.com'].includes(x.hostname) || (x.hostname === 'chatgpt.com' && /^\/connector[/_]/.test(x.pathname)) || (['vscode.dev', 'insiders.vscode.dev'].includes(x.hostname) && x.pathname === '/redirect') || (x.hostname === 'www.cursor.com' && x.pathname.startsWith('/agents/mcp/oauth/')))) || (x.protocol === 'cursor:' && x.hostname === 'anysphere.cursor-mcp');
export function provider(base: string, cookie: (r: any) => string | undefined): OAuthServerProvider {
  const resource = `${base}/mcp`, okTarget = (r?: URL) => { if (r && r.href.replace(/\/$/, '') !== resource) throw new InvalidTargetError('That address is not this service'); };
  const issue = (user: string, client: string, grp = random(12)): OAuthTokens => {
    const a = random(), r = random(); run('INSERT INTO tokens VALUES(?,?,?,?,?,?,NULL)', hash(a), 'access', grp, user, client, now() + HOUR); run('INSERT INTO tokens VALUES(?,?,?,?,?,?,NULL)', hash(r), 'refresh', grp, user, client, now() + REFRESH);
    return { access_token: a, token_type: 'bearer', expires_in: HOUR, refresh_token: r, scope: 'films' };
  };
  return {
    clientsStore: {
      getClient: (id) => { const c = one('SELECT info FROM clients WHERE id=?', id); return c && JSON.parse(c.info); },
      registerClient: (c) => {
        const info = c as OAuthClientInformationFull;
        // Codes may only ever be sent to an AI app we know, or to a program on the person's own computer.
        for (const u of info.redirect_uris) { if (!knownApp(new URL(u))) throw new InvalidClientMetadataError('This app cannot connect with Allow. Use an access key instead'); }
        const small = { ...info, client_name: String(info.client_name ?? 'Your app').slice(0, 60) }; run('INSERT INTO clients VALUES(?,?,?)', info.client_id, JSON.stringify(small), now()); return small;
      },
    },
    async authorize(client: OAuthClientInformationFull, p: AuthorizationParams, res: Response) {
      okTarget(p.resource); const user = sessionUser(cookie(res.req));
      if (!user && !GUESTS) { const q = new URLSearchParams({ client_id: client.client_id, redirect_uri: p.redirectUri, response_type: 'code', code_challenge: p.codeChallenge, code_challenge_method: 'S256', ...(p.state ? { state: p.state } : {}), ...(p.scopes?.length ? { scope: p.scopes.join(' ') } : {}), resource }); res.redirect(303, `/signin?next=${encodeURIComponent(`/authorize?${q}`)}`); return; }
      const box = Buffer.from(JSON.stringify({ u: user?.id ?? '', c: client.client_id, r: p.redirectUri, k: p.codeChallenge, s: p.state, e: now() + 600 })).toString('base64url');
      res.send(consentPage(user, client.client_name ?? 'Your app', new URL(p.redirectUri).hostname, `${box}.${sign(`consent:${box}`)}`));
    },
    async challengeForAuthorizationCode(client, code) { const c = one('SELECT * FROM codes WHERE hash=? AND client=? AND expires>?', hash(code), client.client_id, now()); if (!c) throw new InvalidGrantError('This sign-in has expired. Connect again.'); return c.challenge; },
    async exchangeAuthorizationCode(client, code, _v, redirect, res) {
      okTarget(res); const c = one('DELETE FROM codes WHERE hash=? AND client=? AND expires>? RETURNING *', hash(code), client.client_id, now());
      if (!c || (redirect && redirect !== c.redirect)) throw new InvalidGrantError('This sign-in has expired. Connect again.'); return issue(c.user, client.client_id);
    },
    async exchangeRefreshToken(client, token, _s, res) {
      okTarget(res); const h = hash(token), t = one("SELECT * FROM tokens WHERE hash=? AND kind='refresh' AND client=? AND expires>?", h, client.client_id, now());
      if (!t) throw new InvalidGrantError('Connect again');
      // A repeated request within a minute is a retry. Later than that, someone else may hold the old token, so the connection ends.
      if (t.spent && now() - t.spent > 60) { run('DELETE FROM tokens WHERE grp=?', t.grp); throw new InvalidGrantError('Connect again'); }
      if (!t.spent) run('UPDATE tokens SET spent=? WHERE hash=?', now(), h); return issue(t.user, client.client_id, t.grp);
    },
    async verifyAccessToken(token) {
      if (token.startsWith('sipic_')) { const k = useKey(token); if (!k) throw new InvalidTokenError('This access key does not work. Make a new one'); return { token: '', clientId: `key:${k.id}`, scopes: ['films'], expiresAt: now() + HOUR, resource: new URL(resource), extra: { user: k.user } }; }
      const t = one("SELECT * FROM tokens WHERE hash=? AND kind='access'", hash(token)); if (!t) throw new InvalidTokenError('Not signed in'); return { token: '', clientId: t.client, scopes: ['films'], expiresAt: t.expires, resource: new URL(resource), extra: { user: t.user } }; },
    async revokeToken(client, q) { const t = one('SELECT grp FROM tokens WHERE hash=? AND client=?', hash(q.token), client.client_id); if (t) run('DELETE FROM tokens WHERE grp=?', t.grp); },
  };
}
export function approve(user: string, x: { c: string; r: string; k: string; s?: string }) { const code = random(); run('INSERT INTO codes VALUES(?,?,?,?,?,NULL,?)', crypto.createHash('sha256').update(code).digest('hex'), user, x.c, x.k, x.r, now() + 300); const u = new URL(x.r); u.searchParams.set('code', code); if (x.s) u.searchParams.set('state', x.s); return u.href; }
export const connections = (user: string) => all("SELECT t.grp, c.info, MIN(t.expires) e FROM tokens t JOIN clients c ON c.id=t.client WHERE t.user=? AND t.kind='refresh' AND t.spent IS NULL AND t.expires>? GROUP BY t.grp", user, now()).map((x) => ({ id: x.grp as string, name: JSON.parse(x.info).client_name as string }));
