// Accounts, sign-in sessions, Claude connections and usage. One SQLite file; secrets are stored only as hashes.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export const DATA = path.resolve(process.env.SIPIC_DATA ?? '/data');
fs.mkdirSync(DATA, { recursive: true, mode: 0o700 }); fs.chmodSync(DATA, 0o700);
export const db = new DatabaseSync(path.join(DATA, 'sipic.db'));
db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;
CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, name TEXT NOT NULL, pass TEXT NOT NULL, created INTEGER NOT NULL, films INTEGER);
CREATE TABLE IF NOT EXISTS sessions(hash TEXT PRIMARY KEY, user TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS clients(id TEXT PRIMARY KEY, info TEXT NOT NULL, created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS codes(hash TEXT PRIMARY KEY, user TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, client TEXT NOT NULL, challenge TEXT NOT NULL, redirect TEXT NOT NULL, resource TEXT, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS tokens(hash TEXT PRIMARY KEY, kind TEXT NOT NULL, grp TEXT NOT NULL, user TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, client TEXT NOT NULL, expires INTEGER NOT NULL, spent INTEGER);
CREATE INDEX IF NOT EXISTS tokens_grp ON tokens(grp);
CREATE TABLE IF NOT EXISTS usage(user TEXT NOT NULL, kind TEXT NOT NULL, at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS usage_user ON usage(user, kind, at);
CREATE TABLE IF NOT EXISTS invites(hash TEXT PRIMARY KEY, uses INTEGER NOT NULL, note TEXT, created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS keys(id TEXT PRIMARY KEY, hash TEXT UNIQUE NOT NULL, user TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, name TEXT NOT NULL, created INTEGER NOT NULL, last INTEGER, calls INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS resets(hash TEXT PRIMARY KEY, user TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires INTEGER NOT NULL);`);
export type User = { id: string; email: string; name: string; pass: string; created: number; films: number | null };
export const now = () => Math.floor(Date.now() / 1000);
export const hash = (s: string) => crypto.createHash('sha256').update(s).digest('hex');
export const random = (n = 32) => crypto.randomBytes(n).toString('base64url');
export const one = <T = any>(sql: string, ...a: any[]) => db.prepare(sql).get(...a) as T | undefined;
export const all = <T = any>(sql: string, ...a: any[]) => db.prepare(sql).all(...a) as T[];
export const run = (sql: string, ...a: any[]) => Number(db.prepare(sql).run(...a).changes);
const scrypt = (p: string, salt: Buffer) => new Promise<Buffer>((ok, no) => crypto.scrypt(p.normalize('NFKC'), salt, 32, { N: 32768, r: 8, p: 1, maxmem: 64e6 }, (e, k) => (e ? no(e) : ok(k))));
export async function hashPassword(p: string) { const s = crypto.randomBytes(16); return `${s.toString('base64')}:${(await scrypt(p, s)).toString('base64')}`; }
const DUMMY = await hashPassword(random());
/** Takes the same time whether or not the account exists. */
export async function checkPassword(email: string, p: string): Promise<User | undefined> {
  const u = one<User>('SELECT * FROM users WHERE email=?', email), [s, k] = (u?.pass ?? DUMMY).split(':').map((x) => Buffer.from(x, 'base64'));
  return crypto.timingSafeEqual(await scrypt(p, s), k) ? u : undefined;
}
/** Without sign-in, everyone who connects gets a private space of their own; nobody has to type anything. */
export const GUESTS = process.env.SIPIC_SIGNUP === 'none', isGuest = (u: { email: string }) => u.email.endsWith('@guest');
export async function newGuest() { const id = crypto.randomBytes(9).toString('hex'); run('INSERT INTO users VALUES(?,?,?,?,?,NULL)', id, `${id}@guest`, 'Guest', await hashPassword(random()), now()); fs.mkdirSync(workspace(id), { recursive: true, mode: 0o700 }); return id; }
export function newSession(user: string) { const t = random(); run('INSERT INTO sessions VALUES(?,?,?)', hash(t), user, now() + 30 * 86400); return t; }
export const sessionUser = (t?: string) => (t ? one<User>('SELECT u.* FROM sessions s JOIN users u ON u.id=s.user WHERE s.hash=? AND s.expires>?', hash(t), now()) : undefined);
export function sweep() { const n = now(); run('DELETE FROM sessions WHERE expires<?', n); run('DELETE FROM codes WHERE expires<?', n); run('DELETE FROM tokens WHERE expires<?', n); run('DELETE FROM resets WHERE expires<?', n); run('DELETE FROM clients WHERE created<? AND id NOT IN (SELECT client FROM tokens)', n - 7 * 86400); }
/** Access keys, for apps and code that cannot press Allow. The key itself is shown once and kept only as a hash. */
export const KEYS_EACH = 5;
export function newKey(user: string, name: string) { if (one<{ n: number }>('SELECT COUNT(*) n FROM keys WHERE user=?', user)!.n >= KEYS_EACH) return; const k = `sipic_${random()}`; run('INSERT INTO keys VALUES(?,?,?,?,?,NULL,0)', random(9), hash(k), user, name.replace(/\s+/g, ' ').trim().slice(0, 40) || 'My key', now()); return k; }
export const useKey = (k: string) => one<{ user: string; id: string }>('UPDATE keys SET last=?, calls=calls+1 WHERE hash=? RETURNING user, id', now(), hash(k));
export const keysOf = (user: string) => all<{ id: string; name: string; created: number; last: number | null; calls: number }>('SELECT id, name, created, last, calls FROM keys WHERE user=? ORDER BY created DESC', user);
export const dropKey = (user: string, id: string) => run('DELETE FROM keys WHERE user=? AND id=?', user, id);
export const workspace = (id: string) => path.join(DATA, 'accounts', id);
/** Guest spaces that no Claude and no browser has used for 90 days. */
export const idleGuests = () => all<{ id: string }>("SELECT id FROM users WHERE email LIKE '%@guest' AND created<? AND id NOT IN (SELECT user FROM tokens) AND id NOT IN (SELECT user FROM sessions) AND id NOT IN (SELECT user FROM usage WHERE at>?) AND id NOT IN (SELECT user FROM keys WHERE COALESCE(last, created)>?)", now() - 90 * 86400, now() - 90 * 86400, now() - 90 * 86400).map((u) => u.id);
/** One key for signing file links and forms, made on first start. */
const kf = path.join(DATA, 'signing-key'); if (!fs.existsSync(kf)) fs.writeFileSync(kf, random(48), { mode: 0o600 });
const KEY = fs.readFileSync(kf);
export const sign = (s: string) => crypto.createHmac('sha256', KEY).update(s).digest('base64url').slice(0, 27);
export const signed = (s: string, sig: string) => { const a = Buffer.from(sign(s)), b = Buffer.from(String(sig)); return a.length === b.length && crypto.timingSafeEqual(a, b); };
