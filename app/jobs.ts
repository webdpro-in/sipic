// Long work runs in its own process, so a chat timeout or an app restart never kills a render.
import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { CLOUD, ROOT, runtime, settings, tenant } from './config.ts';
import { at, readJson, writeJson } from './store.ts';
import { UserError } from './security.ts';

export type Job = { id: string; slug: string; kind: string; args: any; state: 'queued' | 'running' | 'done' | 'failed' | 'cancelled'; progress: number; step: string; pid?: number; created: string; finished?: string; result?: any; error?: string };
const dir = (slug: string) => at(slug, 'project-files', 'jobs');
const file = (slug: string, id: string) => { if (!/^[a-z]+-[0-9a-f]{8}$/.test(id)) throw new UserError(`"${id}" is not a job id`); return path.join(dir(slug), `${id}.json`); };
const alive = (pid?: number) => { if (!pid) return false; try { process.kill(pid, 0); return true; } catch { return false; } };

export function start(slug: string, kind: string, args: any = {}): Job {
  tenant.getStore()?.guard?.(kind);
  const j: Job = { id: `${kind.replace(/[^a-z]/g, '')}-${crypto.randomBytes(4).toString('hex')}`, slug, kind, args, state: 'queued', progress: 0, step: 'Starting', created: new Date().toISOString() };
  writeJson(file(slug, j.id), j);
  const log = fs.openSync(path.join(dir(slug), `${j.id}.log`), 'a');
  const p = spawn(runtime().node, [path.join(ROOT, 'app/worker.ts'), slug, j.id], { cwd: ROOT, detached: true, stdio: ['ignore', log, log], env: { ...process.env, ELECTRON_RUN_AS_NODE: undefined, ...(CLOUD ? { SIPIC_WORKSPACE: settings().workspace } : {}) } as any });
  fs.closeSync(log);
  p.on('error', (e) => patch(slug, j.id, { state: 'failed', error: String(e.message) }));
  if (p.pid) patch(slug, j.id, { pid: p.pid });
  p.unref();
  return get(slug, j.id);
}
export function patch(slug: string, id: string, d: Partial<Job>) { const f = file(slug, id), j = readJson<Job>(f)!; writeJson(f, { ...j, ...d }); }
export function get(slug: string, id: string): Job {
  const j = readJson<Job>(file(slug, id));
  if (!j) throw new UserError(`No job "${id}" in ${slug}`);
  if ((j.state === 'running' || (j.state === 'queued' && Date.now() - Date.parse(j.created) > 15000)) && !alive(j.pid)) {
    const again = readJson<Job>(file(slug, id))!; // it may have finished between the two checks
    if (again.state !== 'running' && again.state !== 'queued') return again;
    return { ...again, state: 'failed', error: again.error ?? `The worker stopped unexpectedly. Log: ${path.join(dir(slug), id + '.log')}` };
  }
  return j;
}
export function jobs(slug: string): Job[] {
  if (!fs.existsSync(dir(slug))) return [];
  return fs.readdirSync(dir(slug)).filter((f) => f.endsWith('.json')).map((f) => get(slug, f.slice(0, -5))).sort((a, b) => b.created.localeCompare(a.created));
}
export function cancel(slug: string, id: string) {
  const j = get(slug, id);
  if (j.state !== 'running' && j.state !== 'queued') return j;
  patch(slug, id, { state: 'cancelled', finished: new Date().toISOString(), step: 'Cancelled' });
  if (j.pid) try { process.kill(-j.pid, 'SIGTERM'); } catch { /* already gone */ }
  return get(slug, id);
}
export async function wait(j: Job, seconds: number): Promise<Job> {
  const end = Date.now() + seconds * 1000;
  for (;;) { const c = get(j.slug, j.id); if (c.state !== 'queued' && c.state !== 'running') return c; if (Date.now() > end) return c; await new Promise((r) => setTimeout(r, 300)); }
}
