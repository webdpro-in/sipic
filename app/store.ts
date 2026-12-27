import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { settings } from './config.ts';
import { UserError, within } from './security.ts';
import type { FilmT } from './schema.ts';
import type { VoiceMap } from './compile.ts';

export const DIRS = ['reference', 'product-assets', 'analysis', 'brand', 'storyboard', 'scripts', 'images', 'illustrations', 'audio', 'animations', 'renders/previews', 'renders/final', 'project-files'];
export type AssetRec = { id: string; kind: string; file: string; name: string; w?: number; h?: number; duration?: number; role?: string; description?: string; source: { type: string; url?: string; license?: string; licenseUrl?: string; attribution?: string; provider?: string }; hash: string; added: string; family?: string };
export type Cut = { film: FilmT; voice: VoiceMap; label: string; approved?: string[]; from?: string };
export type Project = {
  slug: string; name: string; created: string; updated: string; objective: string; audience?: string; description?: string; targetDuration?: number; platforms?: string[];
  reference?: { file: string; name: string; analysed: boolean; profile?: any; source?: any; lead?: 'music' | 'voice' | 'silent'; words?: string[]; names?: string[] }; beatPlan?: any; product?: any; brand?: any; direction?: any; script?: any; storyboard?: any;
  assets: AssetRec[]; cuts: Record<string, Cut>; cut: string; version: number; renders: any[];
};
export const sha = (s: string | Buffer) => crypto.createHash('sha256').update(s).digest('hex').slice(0, 20);
export async function fileHash(f: string) { const h = crypto.createHash('sha256'); for await (const c of fs.createReadStream(f)) h.update(c); return h.digest('hex').slice(0, 20); }
export const slugify = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48);

const SLUG = /^[a-z0-9][a-z0-9-]{0,60}$/;
export function dirOf(slug: string) { if (!SLUG.test(slug)) throw new UserError(`"${slug}" is not a project id`); return path.join(settings().workspace, slug); }
export const at = (slug: string, ...p: string[]) => within(dirOf(slug), path.join(...p));
const pj = (slug: string) => at(slug, 'project-files', 'project.json');

export function write(f: string, data: string | Buffer) { fs.mkdirSync(path.dirname(f), { recursive: true }); const t = `${f}.${process.pid}.${crypto.randomBytes(3).toString('hex')}.tmp`; fs.writeFileSync(t, data); fs.renameSync(t, f); }
export const writeJson = (f: string, d: unknown) => write(f, JSON.stringify(d, null, 2));
export const readJson = <T = any>(f: string): T | undefined => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return undefined; } };

export function list(): { slug: string; name: string; updated: string; version: number }[] {
  const w = settings().workspace;
  if (!fs.existsSync(w)) return [];
  return fs.readdirSync(w).filter((d) => SLUG.test(d) && fs.existsSync(pj(d))).map((d) => load(d)).map(({ slug, name, updated, version }) => ({ slug, name, updated, version })).sort((a, b) => b.updated.localeCompare(a.updated));
}
export function load(slug: string): Project {
  const p = readJson<Project>(pj(slug));
  if (!p) { const l = SLUG.test(slug) ? list().map((x) => x.slug) : []; throw new UserError(`No project "${slug}". ${l.length ? `Existing projects: ${l.join(', ')}` : 'Create one with create_project.'}`); }
  return p;
}
export function create(name: string, o: Partial<Project>): Project {
  const base = slugify(name) || 'project';
  let slug = base, i = 2;
  while (fs.existsSync(dirOf(slug))) slug = `${base}-${i++}`;
  for (const d of DIRS) fs.mkdirSync(at(slug, d), { recursive: true });
  const now = new Date().toISOString();
  const p: Project = { slug, name, created: now, updated: now, objective: '', assets: [], cuts: {}, cut: 'main', version: 0, renders: [], ...o };
  writeJson(pj(slug), p);
  return p;
}
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** Serialise writers: the MCP server, dashboard and workers are separate processes. */
export async function update<T>(slug: string, f: (p: Project) => T | Promise<T>): Promise<T> {
  load(slug);
  const lock = at(slug, 'project-files', '.lock');
  for (let i = 0; ; i++) {
    try { fs.writeFileSync(lock, String(process.pid), { flag: 'wx' }); break; } catch {
      const pid = Number(fs.existsSync(lock) ? fs.readFileSync(lock, 'utf8') : 0);
      let alive = false; try { if (pid) { process.kill(pid, 0); alive = true; } } catch { /* stale */ }
      if (pid && !alive) fs.rmSync(lock, { force: true });
      if (i > 400) throw new Error('The project is busy; try again');
      await sleep(25);
    }
  }
  try { const p = load(slug); const r = await f(p); p.updated = new Date().toISOString(); writeJson(pj(slug), p); return r; } finally { fs.rmSync(lock, { force: true }); }
}

/* ---------- versions ---------- */
export type Version = { n: number; at: string; label: string; tool: string; cut: string; changed: string[]; snapshot: Pick<Project, 'direction' | 'script' | 'storyboard' | 'cuts' | 'cut' | 'beatPlan'> };
const vfile = (slug: string, n: number) => at(slug, 'project-files', 'versions', `${String(n).padStart(4, '0')}.json`);
export function changedScenes(a: FilmT | undefined, b: FilmT): string[] {
  if (!a) return b.scenes.map((s) => s.id);
  const m = new Map(a.scenes.map((s) => [s.id, JSON.stringify(s)]));
  const c = b.scenes.filter((s) => m.get(s.id) !== JSON.stringify(s)).map((s) => s.id);
  if (JSON.stringify(a.theme) !== JSON.stringify(b.theme)) c.push('(theme)');
  if (JSON.stringify(a.audio) !== JSON.stringify(b.audio)) c.push('(audio)');
  for (const s of a.scenes) if (!b.scenes.some((x) => x.id === s.id)) c.push(`(removed ${s.id})`);
  return c;
}
/** Call inside update(). Every accepted change becomes a restorable version. */
export function commit(p: Project, label: string, tool: string, changed: string[] = []) {
  p.version = Math.max(p.version, ...versions(p.slug).map((v) => v.n), 0) + 1;
  const { direction, script, storyboard, cuts, cut, beatPlan } = p;
  writeJson(vfile(p.slug, p.version), { n: p.version, at: new Date().toISOString(), label, tool, cut, changed, snapshot: { direction, script, storyboard, cuts, cut, beatPlan } } satisfies Version);
  return p.version;
}
export function versions(slug: string): Omit<Version, 'snapshot'>[] {
  const d = at(slug, 'project-files', 'versions');
  if (!fs.existsSync(d)) return [];
  return fs.readdirSync(d).filter((f) => f.endsWith('.json')).sort().map((f) => { const { snapshot: _s, ...v } = readJson<Version>(path.join(d, f))!; return v; });
}
export function restore(p: Project, n: number) {
  const v = readJson<Version>(vfile(p.slug, n));
  if (!v) throw new UserError(`There is no version ${n}`);
  Object.assign(p, structuredClone(v.snapshot));
  return commit(p, `Restored version ${n} (${v.label})`, 'restore_version', v.changed);
}
export function film(p: Project, cut = p.cut): Cut {
  const c = p.cuts[cut];
  if (!c) throw new UserError(Object.keys(p.cuts).length ? `No cut "${cut}". Cuts: ${Object.keys(p.cuts).join(', ')}` : 'This project has no motion graphics yet. Use create_motion_graphics first.');
  return c;
}
export function addAsset(p: Project, a: Omit<AssetRec, 'id' | 'added'> & { id?: string }): AssetRec {
  const same = p.assets.find((x) => x.hash === a.hash && x.kind === a.kind);
  if (same) { Object.assign(same, { role: a.role ?? same.role, description: a.description ?? same.description }); return same; }
  const base = slugify(a.id ?? path.parse(a.name).name) || a.kind;
  let id = base, i = 2; while (p.assets.some((x) => x.id === id)) id = `${base}-${i++}`;
  const r: AssetRec = { ...a, id, added: new Date().toISOString() };
  p.assets.push(r);
  return r;
}
